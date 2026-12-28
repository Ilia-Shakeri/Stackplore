import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { isAbsolute, resolve } from 'node:path';
import { createRequire } from 'node:module';
import process from 'node:process';
import { createInterface } from 'node:readline';
import { hostedAssistantProfile } from './hosted-assistant-profile.mjs';
import { startHostedProcessorObserver } from './hosted-processor-observer.mjs';
import { readOwnedResources, validateResourceSamples } from './stage9-resources.mjs';
import { assertCPUSet } from './stage9-cpu.mjs';
import { createServerTiming } from './stage9-workload.mjs';

if (
  process.env.SP_STAGE9_WORKLOAD !== undefined &&
  (process.env.SP_STAGE9_WORKLOAD !== 'true' ||
    process.env.GITHUB_ACTIONS !== 'true' ||
    process.env.RUNNER_ENVIRONMENT !== 'github-hosted' ||
    process.env.GITHUB_WORKFLOW !== 'stage9-workload')
)
  throw new Error('Hosted workload runner required');

const root = resolve(import.meta.dirname, '..');
const assistantProfile = hostedAssistantProfile(process.env);
const profileEnabled = assistantProfile.STACKPLORE_ASSISTANT_ENABLED === 'true';
const featureComparison =
  process.env.SP_STAGE9_WORKLOAD === 'true' && process.env.SP_STAGE9_SOAK !== 'true';
if (featureComparison && !profileEnabled) throw new Error('Hosted comparison profile required');
const admin = new globalThis.URL(process.env.SP_BROWSER_ADMIN_URL ?? '');
if (admin.protocol !== 'postgresql:' || !['127.0.0.1', 'localhost'].includes(admin.hostname))
  throw new Error('Browser gate requires an explicit disposable loopback PostgreSQL administrator');
const runID = `${Date.now()}_${process.pid}`;
const workRoot = process.env.SP_BROWSER_WORK_ROOT ?? resolve(root, '.tmp');
if (!isAbsolute(workRoot)) throw new Error('Browser scratch directory must be absolute');
const work = resolve(workRoot, `stackplore_browser_${runID}`);
await mkdir(work, { recursive: true, mode: 0o700 });
const privateEnvironment = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) =>
      !key.startsWith('STACKPLORE_') &&
      (!key.startsWith('SP_BROWSER_') || key === 'SP_BROWSER_EXECUTABLE'),
  ),
);
const pgEnvironment = {
  ...privateEnvironment,
  PGHOST: admin.hostname,
  PGPORT: admin.port || '5432',
  PGUSER: decodeURIComponent(admin.username),
  PGPASSWORD: decodeURIComponent(admin.password),
  PGDATABASE: admin.pathname.slice(1),
};
function sql(command) {
  const result = spawnSync('psql', ['--no-psqlrc', '--set', 'ON_ERROR_STOP=on', '-c', command], {
    env: pgEnvironment,
    encoding: 'utf8',
    timeout: 110_000,
  });
  if (result.status !== 0)
    throw new Error(
      result.error?.code === 'ETIMEDOUT'
        ? 'Disposable browser database command timed out'
        : 'Disposable browser database command failed',
    );
}

async function recordHostedDatabase(databaseName, mode) {
  const query = `SELECT json_build_object(
    'runs', COALESCE((SELECT json_agg(row_to_json(r)) FROM (
      SELECT goal, state, tool_calls, inference_calls, usage_unknown, usage_conservative
      FROM public.assistant_runs ORDER BY created_at_us LIMIT 8
    ) r), '[]'::json),
    'steps', COALESCE((SELECT json_agg(row_to_json(s)) FROM (
      SELECT kind, state, units, maximum_units
      FROM public.assistant_steps ORDER BY started_at_us LIMIT 32
    ) s), '[]'::json)
  )`;
  const result = spawnSync(
    'psql',
    ['--no-psqlrc', '--set', 'ON_ERROR_STOP=on', '--tuples-only', '--no-align', '-c', query],
    {
      env: { ...pgEnvironment, PGDATABASE: databaseName, PGOPTIONS: '-c statement_timeout=3000' },
      encoding: 'utf8',
      timeout: 5000,
      maxBuffer: 16_384,
    },
  );
  let snapshot = { status: 'unavailable' };
  if (result.status === 0) {
    try {
      snapshot = { status: 'observed', ...JSON.parse(result.stdout) };
    } catch {
      // No SQL error, row identity or private payload is emitted.
    }
  }
  await writeFile(
    resolve(root, '.tmp', `hosted-database-${mode}.json`),
    `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, ...snapshot })}\n`,
    { mode: 0o600 },
  );
}

function workloadDatabase(databaseName) {
  const query = `SELECT json_build_object(
    'waiting_connections', (SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND state='active' AND wait_event IS NOT NULL),
    'queued_runs', (SELECT count(*) FROM assistant_runs WHERE state='queued'),
    'active_runs', (SELECT count(*) FROM assistant_runs WHERE state NOT IN ('completed','failed','cancelled','expired','interrupted','uncertain')),
    'uncertain_runs', (SELECT count(*) FROM assistant_runs WHERE usage_unknown),
    'total_runs', (SELECT count(*) FROM assistant_runs)
  )`;
  const result = spawnSync(
    'psql',
    ['--no-psqlrc', '--set', 'ON_ERROR_STOP=on', '--tuples-only', '--no-align', '-c', query],
    {
      env: { ...pgEnvironment, PGDATABASE: databaseName, PGOPTIONS: '-c statement_timeout=3000' },
      encoding: 'utf8',
      timeout: 5000,
      maxBuffer: 4096,
    },
  );
  if (result.status !== 0) throw new Error('workload_database_unavailable');
  const value = JSON.parse(result.stdout);
  if (Object.values(value).some((count) => !Number.isSafeInteger(count) || count < 0 || count > 64))
    throw new Error('workload_database_invalid');
  return value;
}
const binary = resolve(work, process.platform === 'win32' ? 'server.exe' : 'server');
const build = spawnSync(
  'go',
  ['-C', resolve(root, 'apps/api'), 'build', '-o', binary, './cmd/server'],
  {
    env: privateEnvironment,
    stdio: 'inherit',
    timeout: 180_000,
  },
);
if (build.status !== 0) throw new Error('Browser server build failed');
const version = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8')).version;
const requireWeb = createRequire(resolve(root, 'apps/web/package.json'));
const cli = resolve(requireWeb.resolve('@playwright/test/package.json'), '..', 'cli.js');
const requestedModes = (process.env.SP_BROWSER_MODES ?? 'guest,normal-en,normal-fa').split(',');
if (
  requestedModes.length === 0 ||
  requestedModes.some((mode) => !['guest', 'normal-en', 'normal-fa'].includes(mode)) ||
  new Set(requestedModes).size !== requestedModes.length
)
  throw new Error('Browser gate mode is invalid');
let exitCode = 0;
const modes = featureComparison ? ['normal-en-off', ...requestedModes] : requestedModes;
for (const mode of modes) {
  const guest = mode === 'guest';
  const featureOff = mode === 'normal-en-off';
  const realAssistant = profileEnabled && !featureOff;
  const locale = mode === 'normal-fa' ? 'fa' : 'en';
  const ownedDatabase = `stackplore_browser_${runID}_${mode.replaceAll('-', '_')}`;
  const database = new globalThis.URL(admin);
  database.pathname = `/${ownedDatabase}`;
  let serverPort;
  const workerOverride = resolve(work, 'public-worker-update.js');
  const proof = guest ? '' : randomBytes(32).toString('base64url');
  const completionSignal =
    featureComparison && mode === 'normal-en' ? resolve(work, 'completion-signal.json') : undefined;
  let server;
  let proxy;
  let observer;
  let startupReason = 'unknown';
  let created = false;
  let failure;
  let sampleResources;
  let resourceTimer;
  let resourcePending = Promise.resolve();
  let resourceError = false;
  const resourceSamples = [];
  const serverTiming =
    featureComparison && locale === 'en'
      ? createServerTiming(featureOff ? ['off'] : ['idle', 'busy'])
      : undefined;
  try {
    if (realAssistant) observer = await startHostedProcessorObserver(process.env, completionSignal);
    sql(`CREATE DATABASE ${ownedDatabase}`);
    created = true;
    if (guest) {
      const evidence = resolve(root, 'docs/evidence', version);
      await mkdir(evidence, { recursive: true });
      await writeFile(
        resolve(evidence, 'browser-measurements.json'),
        `${JSON.stringify({ version, startedAt: new Date().toISOString(), fixture: 'Disposable loopback PostgreSQL and synthetic guest data.' }, null, 2)}\n`,
      );
      proxy = createServer(async (incoming, outgoing) => {
        if (incoming.method === 'GET' && incoming.url === '/sw.js') {
          try {
            const script = await readFile(workerOverride);
            outgoing.writeHead(200, {
              'Content-Type': 'application/javascript',
              'Cache-Control': 'no-cache',
              'Service-Worker-Allowed': '/',
            });
            outgoing.end(script);
            return;
          } catch {
            /* No override means the production worker passes through unchanged. */
          }
        }
        const upstream = request(
          {
            hostname: '127.0.0.1',
            port: serverPort,
            method: incoming.method,
            path: incoming.url,
            headers: incoming.headers,
          },
          (response) => {
            outgoing.writeHead(response.statusCode ?? 502, response.headers);
            response.pipe(outgoing);
          },
        );
        upstream.on('error', () => {
          if (!outgoing.headersSent) outgoing.writeHead(502);
          outgoing.end();
        });
        incoming.on('aborted', () => upstream.destroy());
        outgoing.on('close', () => upstream.destroy());
        incoming.pipe(upstream);
      });
      proxy.maxConnections = 32;
      await new Promise((done, reject) => {
        proxy.once('error', reject);
        proxy.listen(0, '127.0.0.1', done);
      });
    }
    // Let the OS select a free loopback port just before starting each owned server.
    const reservation = createServer();
    await new Promise((done, reject) => {
      reservation.once('error', reject);
      reservation.listen(0, '127.0.0.1', done);
    });
    serverPort = reservation.address().port;
    const origin = `http://127.0.0.1:${guest ? proxy.address().port : serverPort}`;
    await new Promise((done) => reservation.close(done));
    server = spawn(binary, [], {
      cwd: root,
      env: {
        ...privateEnvironment,
        STACKPLORE_ENVIRONMENT: 'test',
        STACKPLORE_HTTP_ADDRESS: `127.0.0.1:${serverPort}`,
        STACKPLORE_PUBLIC_ORIGIN: origin,
        STACKPLORE_DATABASE_URL: database.toString(),
        STACKPLORE_DATA_DIRECTORY: resolve(work, `${mode}-runtime`),
        ...(featureOff ? { STACKPLORE_ASSISTANT_ENABLED: 'false' } : assistantProfile),
        ...(observer === undefined ? {} : { STACKPLORE_ASSISTANT_ORIGIN: observer.origin }),
        ...(guest
          ? {
              STACKPLORE_DEMO_DEPLOYMENT: 'true',
              STACKPLORE_GUEST_DEMO: 'true',
              STACKPLORE_DEMO_DATA_DIRECTORY: resolve(work, 'guest'),
            }
          : {
              STACKPLORE_SETUP_BOOTSTRAP_PROOF: proof,
              STACKPLORE_SETUP_BOOTSTRAP_EXPIRES_AT: new Date(Date.now() + 30 * 60_000)
                .toISOString()
                .replace(/\.\d{3}Z$/u, 'Z'),
            }),
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    server.stderr.on('data', (chunk) => {
      for (const line of chunk.toString('utf8').slice(0, 16_384).split('\n')) {
        try {
          const record = JSON.parse(line);
          if (typeof record.reason === 'string' && /^[a-z_]{1,64}$/u.test(record.reason))
            startupReason = record.reason;
        } catch {
          /* Startup output stays private; only a bounded reason code may escape. */
        }
      }
    });
    if (serverTiming !== undefined)
      createInterface({ input: server.stderr, crlfDelay: Infinity }).on(
        'line',
        serverTiming.record,
      );
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null)
        throw new Error(`Disposable browser server exited before readiness (${startupReason})`);
      try {
        ready = (
          await globalThis.fetch(`${origin}/readyz`, {
            signal: globalThis.AbortSignal.timeout(1000),
          })
        ).ok;
        if (ready) break;
      } catch {
        /* Startup has a bounded retry window. */
      }
      await new Promise((done) => globalThis.setTimeout(done, 200));
    }
    if (!ready) throw new Error('Disposable browser server not ready');
    if (process.env.SP_STAGE9_WORKLOAD === 'true' && locale === 'en') {
      assertCPUSet(
        await readFile(`/proc/${server.pid}/status`, 'utf8'),
        process.env.SP_STAGE9_APPLICATION_CPUSET,
      );
    }
    if (process.env.SP_STAGE9_WORKLOAD === 'true' && mode === 'normal-en') {
      const processorPID = Number(process.env.SP_STAGE9_PROCESSOR_PID);
      const started = Date.now();
      sampleResources = async () => {
        try {
          if (resourceSamples.length >= 180) throw new Error('resource_samples');
          const [application, processor] = await Promise.all([
            readOwnedResources(server.pid),
            readOwnedResources(processorPID),
          ]);
          const database = workloadDatabase(ownedDatabase);
          resourceSamples.push({
            elapsed_ms: Date.now() - started,
            application,
            processor,
            database,
          });
        } catch {
          resourceError = true;
        }
      };
      await sampleResources();
      if (!featureComparison) {
        const sample = sampleResources;
        resourceTimer = globalThis.setInterval(() => {
          resourcePending = resourcePending.then(sample);
        }, 30_000);
        resourceTimer.unref();
      }
    }
    const browserCPUSet = process.env.SP_STAGE9_BROWSER_CPUSET;
    const testArgs = [cli, 'test', '--config', 'playwright.config.ts'];
    if (browserCPUSet !== undefined) {
      if (
        process.env.SP_STAGE9_WORKLOAD !== 'true' ||
        !/^(0|[1-9][0-9]{0,3})$/u.test(browserCPUSet) ||
        process.env.SP_STAGE9_APPLICATION_CPUSET?.split(',').includes(browserCPUSet)
      )
        throw new Error('Hosted browser CPU budget is invalid');
      testArgs.unshift('-c', browserCPUSet, process.execPath);
    }
    const testCommand = browserCPUSet === undefined ? process.execPath : 'taskset';
    const test = spawn(testCommand, testArgs, {
      cwd: resolve(root, 'apps/web'),
      env: {
        ...privateEnvironment,
        SP_BROWSER_ORIGIN: origin,
        SP_BROWSER_VERSION: version,
        SP_BROWSER_MODE: guest ? 'guest' : 'normal',
        SP_BROWSER_LOCALE: locale,
        SP_BROWSER_RESULTS: `../../.tmp/browser-results${guest ? '' : `-${mode}`}.json`,
        SP_BROWSER_OUTPUT: resolve(work, 'test-results', mode),
        ...(realAssistant ? { SP_BROWSER_REAL_ASSISTANT: 'true' } : {}),
        ...(process.env.SP_STAGE9_WORKLOAD === 'true' ? { SP_STAGE9_WORKLOAD: 'true' } : {}),
        ...(process.env.SP_STAGE9_SOAK === 'true' ? { SP_STAGE9_SOAK: 'true' } : {}),
        ...(browserCPUSet === undefined ? {} : { SP_STAGE9_BROWSER_CPUSET: browserCPUSet }),
        ...(featureOff ? { SP_STAGE9_FEATURE_OFF: 'true' } : {}),
        ...(completionSignal ? { SP_STAGE9_COMPLETION_SIGNAL: completionSignal } : {}),
        ...(guest ? { SP_BROWSER_WORKER_OVERRIDE: workerOverride } : {}),
        ...(guest ? {} : { SP_BROWSER_BOOTSTRAP_PROOF: proof }),
      },
      stdio: 'inherit',
    });
    const result = await new Promise((done) => {
      test.on('exit', (code) => done(code ?? 1));
      test.on('error', () => done(1));
    });
    if (result !== 0) exitCode = 1;
    if (featureOff) {
      const baseline = workloadDatabase(ownedDatabase);
      if (baseline.total_runs !== 0) throw new Error('Hosted feature-off baseline admitted work');
    }
  } catch (error) {
    failure = error;
  } finally {
    if (sampleResources !== undefined) {
      if (resourceTimer !== undefined) globalThis.clearInterval(resourceTimer);
      await resourcePending;
      // The controlled load pair needs no synchronous diagnostic SQL during browser reads.
      if (featureComparison) await sampleResources();
      let summary = { status: 'failed' };
      try {
        const measured = validateResourceSamples(
          resourceSamples,
          process.env.SP_STAGE9_SOAK === 'true',
        );
        const database = workloadDatabase(ownedDatabase);
        if (
          database.queued_runs !== 0 ||
          database.active_runs !== 0 ||
          database.uncertain_runs !== 0 ||
          resourceError
        ) {
          exitCode = 1;
        } else summary = { ...measured, final_database: database };
      } catch {
        exitCode = 1;
      }
      await writeFile(
        resolve(root, '.tmp/hosted-resources.json'),
        `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, ...summary, sampling: featureComparison ? 'before_and_after_browser' : 'periodic', observations: resourceSamples })}\n`,
        { mode: 0o600 },
      );
    }
    if (proxy) {
      proxy.closeAllConnections();
      await new Promise((done) => proxy.close(done));
    }
    if (server && server.exitCode === null && server.signalCode === null) {
      server.kill();
      await new Promise((done) => {
        server.once('exit', done);
        globalThis.setTimeout(done, 5000).unref();
      });
      if (server.exitCode === null && server.signalCode === null) {
        server.kill('SIGKILL');
        await new Promise((done) => {
          server.once('exit', done);
          globalThis.setTimeout(done, 5000).unref();
        });
      }
      if (server.exitCode === null && server.signalCode === null) {
        exitCode = 1;
        if (failure === undefined) failure = new Error('Owned browser server cleanup failed');
      }
    }
    if (serverTiming !== undefined) {
      const metadata = {
        source_revision: process.env.GITHUB_SHA,
        ...serverTiming.summary(),
      };
      const name = featureOff ? 'hosted-server-timing-off.json' : 'hosted-server-timing-on.json';
      await writeFile(resolve(root, '.tmp', name), JSON.stringify(metadata) + '\n', {
        mode: 0o600,
      });
    }
    if (created) {
      if (realAssistant) {
        try {
          await recordHostedDatabase(ownedDatabase, mode);
        } catch {
          process.stderr.write('Hosted aggregate database metadata unavailable.\n');
        }
      }
      try {
        sql(`DROP DATABASE ${ownedDatabase} WITH (FORCE)`);
      } catch (error) {
        if (failure === undefined) failure = error;
        else process.stderr.write('Disposable browser database cleanup also failed.\n');
      }
    }
    if (observer) {
      await observer.stop();
      await writeFile(
        resolve(root, '.tmp', `hosted-inference-${mode}.json`),
        `${JSON.stringify({ source_revision: process.env.GITHUB_SHA, calls: observer.snapshot(), stopped: true })}\n`,
        { mode: 0o600 },
      );
    }
  }
  if (failure !== undefined) throw failure;
}
process.exitCode = exitCode;
