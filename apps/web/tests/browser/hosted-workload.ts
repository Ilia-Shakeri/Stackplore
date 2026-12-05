import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { expect, type Page, type Request } from '@playwright/test';

const paths = [
  '/api/v1/resources',
  '/api/v1/topology',
  '/api/v1/metrics/current',
  '/api/v1/events',
];
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function assertHostedWorkload() {
  if (
    process.env.GITHUB_ACTIONS !== 'true' ||
    process.env.RUNNER_ENVIRONMENT !== 'github-hosted' ||
    process.env.GITHUB_WORKFLOW !== 'stage9-workload' ||
    process.env.SP_STAGE9_WORKLOAD !== 'true'
  )
    throw new Error('Hosted workload runner required');
}

// Use the actual UI's source-scoped queries, without writing them into receipts.
export async function prepareWorkload(page: Page): Promise<Map<string, string>> {
  assertHostedWorkload();
  const browserCPUSet = process.env.SP_STAGE9_BROWSER_CPUSET;
  if (browserCPUSet !== undefined) {
    const status = readFileSync('/proc/self/status', 'utf8');
    if (/^Cpus_allowed_list:\s+(\d+)$/mu.exec(status)?.[1] !== browserCPUSet)
      throw new Error('Unexpected hosted browser CPU budget');
  }
  const resourcePage = page.url();
  const queries = new Map<string, string>();
  const observe = (request: Request) => {
    const url = new URL(request.url());
    if (request.method() === 'GET' && paths.includes(url.pathname))
      queries.set(url.pathname, `${url.pathname}${url.search}`);
  };
  page.on('request', observe);
  try {
    for (const route of ['/overview', '/resources', '/topology', '/events']) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      const path = route === '/overview' ? '/api/v1/metrics/current' : `/api/v1${route}`;
      await expect.poll(() => queries.has(path)).toBe(true);
      await pause(2500);
    }
  } finally {
    page.off('request', observe);
    await page.goto(resourcePage);
    await expect(page.locator('#resource-detail-name')).toBeVisible();
    await pause(2500);
  }
  return queries;
}

function percentiles(durations: number[]) {
  const sorted = [...durations].sort((a, b) => a - b);
  return {
    latency_p50_ms: sorted[Math.ceil(sorted.length * 0.5) - 1] ?? 0,
    latency_p95_ms: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0,
  };
}

// Preserve the release workload: ten rounds, eight concurrent reads, 600 ms spacing.
export async function measureReads(
  page: Page,
  queries: Map<string, string>,
  phase?: 'off' | 'idle' | 'busy',
) {
  assertHostedWorkload();
  const durations: number[] = [];
  const responseWait: number[] = [];
  const bodyRead: number[] = [];
  const breakdown = process.env.SP_STAGE9_SOAK !== 'true';
  const routeDurations = new Map(paths.map((path) => [path, [] as number[]]));
  const roundTimings: {
    round: number;
    started_after_ms: number;
    last_read_after_ms: number;
    requests: number;
    latency_p50_ms: number;
    latency_p95_ms: number;
  }[] = [];
  const started = Date.now();
  let readsFinished = started;
  for (let round = 0; round < 10; round++) {
    const roundStarted = Date.now();
    const roundDurations: number[] = [];
    await Promise.all(
      Array.from({ length: 8 }, async (_, index) => {
        const path = paths[index % paths.length];
        if (path === undefined) throw new Error('Hosted workload route missing');
        const query = queries.get(path);
        if (query === undefined) throw new Error('Hosted workload query missing');
        const before = Date.now();
        const response = await page.request.get(query, {
          timeout: 10_000,
          ...(phase === undefined
            ? {}
            : { headers: { 'X-Request-ID': ['stage9', phase, round, index].join('_') } }),
        });
        const received = Date.now();
        if (response.status() !== 200) {
          writeFileSync(
            resolve('../../.tmp/hosted-read-failure.json'),
            `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, reason: 'http_status', status: response.status(), round, completed_reads: durations.length, route: path })}\n`,
            { mode: 0o600 },
          );
          await response.dispose();
          throw new Error('Hosted workload read failed');
        }
        const body = (await response.json()) as {
          availability?: unknown;
          completeness?: unknown;
          items?: unknown;
          page?: { has_more?: unknown };
        };
        await response.dispose();
        if (
          !['available', 'stale'].includes(String(body.availability)) ||
          !['complete', 'partial'].includes(String(body.completeness)) ||
          !Array.isArray(body.items) ||
          body.items.length > 200 ||
          (path !== '/api/v1/metrics/current' && typeof body.page?.has_more !== 'boolean')
        ) {
          writeFileSync(
            resolve('../../.tmp/hosted-read-failure.json'),
            `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, reason: 'envelope', round, completed_reads: durations.length, route: path })}\n`,
            { mode: 0o600 },
          );
          throw new Error('Hosted workload envelope invalid');
        }
        const finished = Date.now();
        const elapsed = finished - before;
        durations.push(elapsed);
        if (phase !== undefined) {
          responseWait.push(received - before);
          bodyRead.push(finished - received);
        }
        if (breakdown) {
          roundDurations.push(elapsed);
          routeDurations.get(path)?.push(elapsed);
        }
        readsFinished = Math.max(readsFinished, finished);
      }),
    );
    if (breakdown) {
      roundTimings.push({
        round: round + 1,
        started_after_ms: roundStarted - started,
        last_read_after_ms: readsFinished - started,
        requests: roundDurations.length,
        ...percentiles(roundDurations),
      });
    }
    await pause(Math.max(0, 600 - (Date.now() - roundStarted)));
  }
  return {
    started_epoch_ms: started,
    finished_epoch_ms: Date.now(),
    reads_finished_epoch_ms: readsFinished,
    requests: durations.length,
    parallel: 8,
    rounds: 10,
    spacing_ms: 600,
    ...percentiles(durations),
    ...(phase === undefined
      ? {}
      : {
          client_timing: {
            response_wait: percentiles(responseWait),
            body_read: percentiles(bodyRead),
          },
        }),
    ...(breakdown
      ? {
          round_timings: roundTimings,
          route_timings: [...routeDurations].map(([route, values]) => ({
            route,
            requests: values.length,
            ...percentiles(values),
          })),
        }
      : {}),
  };
}

export function workloadReceipt(name: 'load' | 'soak' | 'feature-off', value: object) {
  assertHostedWorkload();
  writeFileSync(
    resolve(`../../.tmp/hosted-${name}.json`),
    `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, ...value })}\n`,
    { mode: 0o600 },
  );
}

export async function warmHostedReads(page: Page, queries: Map<string, string>) {
  const warmup = await measureReads(page, queries);
  await pause(2500);
  return warmup.requests;
}

// Observe only the idle expiry budget. Keep the authenticated response out of receipts.
export async function hostedSessionTiming(page: Page) {
  assertHostedWorkload();
  const session = await page.request.get('/api/v1/auth/session', { timeout: 5000 });
  try {
    if (session.status() !== 200) throw new Error('Hosted workload session unavailable');
    const value = (await session.json().catch(() => null)) as { idle_expires_at?: unknown } | null;
    const observed = Date.now();
    const idleTTL =
      typeof value?.idle_expires_at === 'string' ? Date.parse(value.idle_expires_at) - observed : 0;
    if (!Number.isSafeInteger(idleTTL) || idleTTL < 1 || idleTTL > 2_000_000)
      throw new Error('Hosted workload session timing invalid');
    return { observed_epoch_ms: observed, idle_ttl_ms: idleTTL };
  } finally {
    await session.dispose();
  }
}

export function readHostedCompletionSignal() {
  assertHostedWorkload();
  const path = process.env.SP_STAGE9_COMPLETION_SIGNAL;
  if (!path || !isAbsolute(path)) throw new Error('Hosted completion signal required');
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 256) throw new Error('Hosted completion signal invalid');
  const signal = JSON.parse(readFileSync(path, 'utf8')) as {
    ordinal?: unknown;
    dispatched_epoch_ms?: unknown;
  };
  const { ordinal, dispatched_epoch_ms: dispatched } = signal;
  if (
    typeof ordinal !== 'number' ||
    !Number.isSafeInteger(ordinal) ||
    ordinal < 1 ||
    ordinal > 8 ||
    typeof dispatched !== 'number' ||
    !Number.isSafeInteger(dispatched) ||
    dispatched < 1
  )
    throw new Error('Hosted completion signal invalid');
  return { ordinal, dispatched };
}

export async function measureDuringHostedCompletion(
  page: Page,
  queries: Map<string, string>,
  previousOrdinal: number,
  sentAt: number,
) {
  await expect
    .poll(() => readHostedCompletionSignal().ordinal, { timeout: 20_000 })
    .toBe(previousOrdinal + 1);
  const signal = readHostedCompletionSignal();
  if (signal.ordinal !== previousOrdinal + 1 || signal.dispatched < sentAt)
    throw new Error('Hosted completion signal changed');
  return { ...(await measureReads(page, queries, 'busy')), completion_ordinal: signal.ordinal };
}

export async function realFeatureOffBaseline(page: Page) {
  assertHostedWorkload();
  const session = await page.request.get('/api/v1/auth/session', { timeout: 5000 });
  const authenticated = session.status() === 200;
  await session.dispose();
  const history = await page.request.get('/api/v1/assistant/history', { timeout: 5000 });
  const historyStatus = history.status();
  await history.dispose();
  if (!authenticated || historyStatus !== 404) throw new Error('Hosted feature-off proof failed');
  const queries = await prepareWorkload(page);
  await page.setViewportSize({ width: 1536, height: 960 });
  const warmupReads = await warmHostedReads(page, queries);
  const sessionTiming = await hostedSessionTiming(page);
  workloadReceipt('feature-off', {
    status: 'collected',
    feature_enabled: false,
    authenticated,
    history_status: historyStatus,
    warmup_reads: warmupReads,
    session_timing: sessionTiming,
    sample: await measureReads(page, queries, 'off'),
  });
}

export async function realApplicationSoak(page: Page, label: (key: string) => string) {
  assertHostedWorkload();
  const queries = await prepareWorkload(page);
  const resourcePage = page.url();
  const started = Date.now();
  const report = {
    status: 'failed',
    scope:
      'Real application, PostgreSQL and pinned processor alive; read workload and UI clear/reopen cycles, not process restart or active generation soak',
    duration_ms: 0,
    expected_cycles: 100,
    completed_cycles: 0,
    successful_reads: 0,
    health_checks: 0,
    cleared_views: 0,
    max_read_p95_ms: 0,
    samples: [] as { cycle: number; elapsed_ms: number; read_p95_ms: number }[],
  };
  try {
    for (let cycle = 0; cycle < 100; cycle++) {
      await page.getByRole('button', { name: label('assistant.open'), exact: true }).click();
      const panel = page.locator('.assistant');
      await expect(
        panel.getByRole('textbox', { name: label('assistant.question'), exact: true }),
      ).toHaveValue('');
      if ((await panel.locator('.assistant__text').count()) !== 0)
        throw new Error('Soak retained private reply');
      await panel.getByRole('button', { name: label('assistant.close'), exact: true }).click();
      await expect(panel.getByRole('textbox')).toHaveCount(0);
      await expect(panel.locator('.assistant__text')).toHaveCount(0);
      report.cleared_views++;
      await page.goto('about:blank');
      await pause(2500);
      const batch = await measureReads(page, queries);
      report.successful_reads += batch.requests;
      report.max_read_p95_ms = Math.max(report.max_read_p95_ms, batch.latency_p95_ms);
      for (const target of ['/readyz', 'http://127.0.0.1:58102/health']) {
        const response = await page.request.get(target, { timeout: 5000 });
        const status = response.status();
        await response.dispose();
        if (status !== 200) throw new Error('Soak owned service health failed');
        report.health_checks++;
      }
      await page.goto(resourcePage);
      await expect(page.locator('#resource-detail-name')).toBeVisible();
      report.completed_cycles++;
      report.samples.push({
        cycle: cycle + 1,
        elapsed_ms: Date.now() - started,
        read_p95_ms: batch.latency_p95_ms,
      });
      workloadReceipt('soak', { ...report, duration_ms: Date.now() - started });
      await pause(Math.max(0, started + (cycle + 1) * 36_000 - Date.now()));
    }
    if (Date.now() - started < 3_600_000) throw new Error('Soak duration incomplete');
    report.status = 'passed';
  } finally {
    report.duration_ms = Date.now() - started;
    workloadReceipt('soak', report);
  }
}
