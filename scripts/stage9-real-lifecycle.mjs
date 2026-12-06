import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { basename, dirname, isAbsolute, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { hostedAssistantProfile } from './hosted-assistant-profile.mjs';
import {
  assertHostedObserverEnvironment,
  startHostedProcessorObserver,
} from './hosted-processor-observer.mjs';

const shardInput = process.env.SP_STAGE9_REAL_LIFECYCLE_SHARD;
const shard = Number(shardInput);
const cycles = shard === 0 ? 3 : 10;
const root = resolve(import.meta.dirname, '..');
const source = process.env.GITHUB_SHA;
const temporary = process.env.RUNNER_TEMP;
assertHostedObserverEnvironment(process.env);
if (
  process.platform !== 'linux' ||
  process.env.GITHUB_WORKFLOW !== 'stage9-lifecycle' ||
  process.env.SP_STAGE9_REAL_LIFECYCLE !== 'true' ||
  !/^(?:[0-9]|10)$/u.test(shardInput ?? '') ||
  process.env.GITHUB_EVENT_NAME !== (shard === 0 ? 'push' : 'workflow_dispatch') ||
  !isAbsolute(temporary ?? '')
)
  throw new Error('stage9_real_lifecycle.hosted_scope');

function check(condition, code) {
  if (!condition) throw new Error('stage9_real_lifecycle.' + code);
}

async function until(read, timeout, code) {
  const deadline = Date.now() + timeout;
  do {
    const value = await read();
    if (value) return value;
    await delay(50);
  } while (Date.now() < deadline);
  throw new Error('stage9_real_lifecycle.' + code);
}

function run(command, args, environment) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: environment,
    timeout: command === 'go' ? 150_000 : 5000,
    maxBuffer: 64 * 1024,
    encoding: 'utf8',
  });
  check(result.status === 0, command === 'go' ? 'build' : 'fixture');
  return result.stdout.trim();
}

async function freePort() {
  const socket = createServer();
  const listening = once(socket, 'listening');
  socket.listen(0, '127.0.0.1');
  await listening;
  const port = socket.address().port;
  await new Promise((done, reject) => socket.close((error) => (error ? reject(error) : done())));
  return port;
}

function httpClient(origin) {
  const cookies = new Map();
  const request = async (path, options = {}) => {
    const { body, headers, method = 'GET', status = 200, signal } = options;
    const response = await globalThis.fetch(origin + path, {
      method,
      redirect: 'error',
      signal: signal ?? globalThis.AbortSignal.timeout(3000),
      headers: {
        Origin: origin,
        Accept: 'application/json',
        Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; '),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (response.status !== status) await response.body?.cancel();
    check(response.status === status, 'http_status');
    for (const raw of response.headers.getSetCookie()) {
      const pair = /^([a-zA-Z0-9_-]{1,64})=([a-zA-Z0-9_-]{0,256})(?:;|$)/u.exec(raw);
      check(pair, 'cookie');
      if (pair[2]) cookies.set(pair[1], pair[2]);
      else cookies.delete(pair[1]);
    }
    return response;
  };
  return {
    request,
    async json(path, options) {
      const response = await request(path, options);
      const reader = response.body?.getReader();
      check(reader, 'http_body');
      const chunks = [];
      let size = 0;
      try {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          size += chunk.value.byteLength;
          check(size <= 128 * 1024, 'http_size');
          chunks.push(Buffer.from(chunk.value));
        }
        return JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } finally {
        await reader.cancel().catch(() => {});
      }
    },
  };
}

function statusStream(http, id, after = 0) {
  const controller = new globalThis.AbortController();
  const signal = globalThis.AbortSignal.any([
    controller.signal,
    globalThis.AbortSignal.timeout(20_000),
  ]);
  const opened = http.request('/api/v1/assistant/runs/' + id + '/events', {
    headers: {
      Accept: 'text/event-stream',
      ...(after ? { 'Last-Event-ID': String(after) } : {}),
    },
    signal,
  });
  return {
    opened,
    close: () => controller.abort(),
    async read(target) {
      const response = await opened;
      check(response.headers.get('content-type')?.startsWith('text/event-stream'), 'stream_type');
      check(response.headers.get('cache-control') === 'no-store', 'stream_cache');
      const reader = response.body?.getReader();
      check(reader, 'stream_body');
      const decoder = new globalThis.TextDecoder();
      let pending = '';
      let sequence = after;
      let size = 0;
      try {
        for (;;) {
          const chunk = await reader.read();
          check(!chunk.done, 'stream_end');
          size += chunk.value.byteLength;
          check(size <= 64 * 1024, 'stream_size');
          pending += decoder.decode(chunk.value, { stream: true });
          for (let next = pending.indexOf('\n\n'); next !== -1; next = pending.indexOf('\n\n')) {
            const frame = pending.slice(0, next);
            pending = pending.slice(next + 2);
            if (frame.startsWith(':')) continue;
            const message =
              /^id: ([1-9][0-9]{0,2})\nevent: assistant\.status\.v1\ndata: (.+)$/u.exec(frame);
            check(message, 'stream_frame');
            const data = JSON.parse(message[2]);
            const seq = Number(message[1]);
            check(
              data.run_id === id &&
                data.sequence === seq &&
                data.version === seq &&
                seq > sequence &&
                (sequence === 0 || seq === sequence + 1) &&
                Object.keys(data).length === 5,
              'stream_sequence',
            );
            sequence = seq;
            if (data.state === target) return sequence;
          }
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    },
  };
}

const output = resolve(root, '.tmp', 'stage9-real-lifecycle.json');
const report = {
  schema_version: 1,
  source_revision: source,
  run_id: process.env.GITHUB_RUN_ID,
  run_attempt: process.env.GITHUB_RUN_ATTEMPT,
  platform: 'linux-x64',
  scope: 'Hosted transport and graceful and abrupt owned application recovery',
  status: 'failed',
  shard,
  planned_cycles: cycles,
  completed_cycles: 0,
  release_accepted: false,
  cleanup: false,
  cases: [],
};
const startedAt = Date.now();
const baseEnvironment = {
  HOME: process.env.HOME,
  PATH: process.env.PATH,
  LANG: 'C.UTF-8',
  TZ: 'UTC',
};
let server;
let exit;
let observer;
let dropDatabase;
let workRoot;
let work;
let phase = 'fixture';
try {
  const runID = process.env.GITHUB_RUN_ID;
  const attempt = process.env.GITHUB_RUN_ATTEMPT;
  check(/^[0-9]+$/u.test(runID ?? '') && /^[0-9]+$/u.test(attempt ?? ''), 'fixture_owner');
  const owner = run(
    'docker',
    [
      'inspect',
      '--format',
      '{{index .Config.Labels "stackplore.test-owner"}}',
      'stackplore-code-postgres-' + runID + '-' + attempt,
    ],
    baseEnvironment,
  );
  check(owner === runID + '-' + attempt + '-code', 'fixture_owner');

  const admin = new globalThis.URL(process.env.SP_BROWSER_ADMIN_URL ?? '');
  check(
    admin.protocol === 'postgresql:' &&
      admin.hostname === '127.0.0.1' &&
      admin.port === '5432' &&
      admin.username === 'postgres' &&
      /^[a-f0-9]{48}$/u.test(admin.password) &&
      admin.pathname === '/stackplore_test' &&
      !admin.hash &&
      admin.search === '?sslmode=disable',
    'fixture_endpoint',
  );
  const databaseName = 'stackplore_lifecycle_' + randomBytes(8).toString('hex');
  const database = new globalThis.URL(admin);
  database.pathname = '/' + databaseName;
  const pgEnvironment = {
    ...baseEnvironment,
    PGHOST: admin.hostname,
    PGPORT: admin.port,
    PGUSER: decodeURIComponent(admin.username),
    PGPASSWORD: decodeURIComponent(admin.password),
    PGOPTIONS: '-c statement_timeout=3000',
  };
  const sql = (database, command) =>
    run('psql', ['--no-psqlrc', '-v', 'ON_ERROR_STOP=1', '-At', '-c', command], {
      ...pgEnvironment,
      PGDATABASE: database,
    });
  sql('postgres', 'CREATE DATABASE ' + databaseName);
  dropDatabase = () => sql('postgres', 'DROP DATABASE ' + databaseName + ' WITH (FORCE)');
  const counters = () =>
    JSON.parse(
      sql(
        databaseName,
        "SELECT json_build_object('total',(SELECT count(*) FROM assistant_runs),'terminal',(SELECT count(*) FROM assistant_runs WHERE state IN ('cancelled','interrupted','uncertain') AND lease_owner IS NULL AND usage_unknown),'running_steps',(SELECT count(*) FROM assistant_steps WHERE state='running'),'unknown_reservations',(SELECT count(*) FROM assistant_usage_ledger WHERE state='unknown'),'held_reservations',(SELECT count(*) FROM assistant_usage_ledger WHERE state='held'))",
      ),
    );

  const port = await freePort();
  const origin = 'http://127.0.0.1:' + port;
  workRoot = await realpath(temporary);
  work = await mkdtemp(resolve(workRoot, 'stackplore-real-lifecycle-'));
  const binary = resolve(work, 'server');
  const setupProof = randomBytes(32).toString('base64url');
  const profile = hostedAssistantProfile({
    ...process.env,
    SP_BROWSER_REAL_ASSISTANT: 'true',
    SP_BROWSER_MODES: 'normal-en,normal-fa',
  });
  observer = await startHostedProcessorObserver(process.env);
  const applicationEnvironment = {
    ...baseEnvironment,
    ...profile,
    STACKPLORE_ENVIRONMENT: 'test',
    STACKPLORE_HTTP_ADDRESS: '127.0.0.1:' + port,
    STACKPLORE_PUBLIC_ORIGIN: origin,
    STACKPLORE_DATABASE_URL: database.toString(),
    STACKPLORE_DATA_DIRECTORY: resolve(work, 'runtime'),
    STACKPLORE_ASSISTANT_ORIGIN: observer.origin,
    STACKPLORE_SETUP_BOOTSTRAP_PROOF: setupProof,
    STACKPLORE_SETUP_BOOTSTRAP_EXPIRES_AT: new Date(Date.now() + 30 * 60_000)
      .toISOString()
      .replace(/\.\d{3}Z$/u, 'Z'),
  };
  phase = 'build';
  run('go', ['-C', 'apps/api', 'build', '-o', binary, './cmd/server'], {
    ...baseEnvironment,
    ...(process.env.GOCACHE ? { GOCACHE: process.env.GOCACHE } : {}),
    ...(process.env.GOMODCACHE ? { GOMODCACHE: process.env.GOMODCACHE } : {}),
  });
  const start = async () => {
    server = spawn(binary, [], { cwd: work, env: applicationEnvironment, stdio: 'ignore' });
    exit = new Promise((done) => {
      server.once('exit', (code, signal) => done({ code, signal }));
      server.once('error', () => done({ code: null, signal: 'spawn_error' }));
    });
    await until(
      async () => {
        check(server.exitCode === null && server.signalCode === null, 'application_exit');
        try {
          const response = await globalThis.fetch(origin + '/readyz', {
            redirect: 'error',
            signal: globalThis.AbortSignal.timeout(800),
          });
          await response.body?.cancel();
          return response.ok;
        } catch {
          return false;
        }
      },
      20_000,
      'application_ready',
    );
  };
  const stop = async (abrupt) => {
    check(server.kill(abrupt ? 'SIGKILL' : 'SIGTERM'), 'application_signal');
    const stopped = await Promise.race([exit, delay(20_000, undefined, { ref: false })]);
    const acknowledged = abrupt
      ? stopped?.code === null && stopped.signal === 'SIGKILL'
      : stopped?.code === 0 && stopped.signal === null;
    check(acknowledged, 'application_stop');
  };

  phase = 'setup';
  await start();
  const http = httpClient(origin);
  const preflight = await http.json('/api/v1/auth/preflight', {
    method: 'POST',
    status: 201,
    body: { purpose: 'setup' },
  });
  check(/^[A-Za-z0-9_-]{43}$/u.test(preflight.preauth_proof ?? ''), 'setup_proof');
  await http.json('/api/v1/setup', {
    method: 'POST',
    status: 201,
    headers: { 'X-Stackplore-Preauth': preflight.preauth_proof },
    body: {
      login_name: 'lifecycle_operator',
      display_name: 'Lifecycle Operator',
      password: 'Lifecycle-7-' + randomBytes(32).toString('base64url') + '!',
      bootstrap_proof: setupProof,
    },
  });
  const session = await http.json('/api/v1/auth/session');
  check(/^[A-Za-z0-9_-]{43}$/u.test(session.csrf_proof ?? ''), 'session_proof');
  const auth = { 'X-Stackplore-CSRF': session.csrf_proof };
  const sourceList = await http.json('/api/v1/sources');
  const demo = sourceList.find((item) => item.provider === 'demo' && item.synthetic === true);
  check(/^[A-Za-z][A-Za-z0-9_-]{0,127}$/u.test(demo?.id ?? ''), 'source_identity');
  const resource = await until(
    async () => {
      const data = await http.json('/api/v1/resources?limit=20');
      return data.items?.find(
        (item) =>
          item.kind === 'demo.service' && item.synthetic === true && item.source_id === demo.id,
      );
    },
    20_000,
    'resource',
  );
  check(/^r1_[A-Za-z0-9_-]{43}$/u.test(resource.id ?? ''), 'resource_identity');

  const runPath = '/api/v1/assistant/runs';
  async function admit() {
    const receipt = await http.json(runPath, {
      method: 'POST',
      status: 202,
      headers: { ...auth, 'Idempotency-Key': randomBytes(32).toString('hex') },
      body: {
        source_id: resource.source_id,
        resource_id: resource.id,
        window_minutes: 15,
        locale: 'en',
        question: 'Explain this resource using only known evidence and show material gaps.',
      },
    });
    check(/^ar_[a-f0-9]{64}$/u.test(receipt.run?.id ?? ''), 'run_identity');
    return receipt.run.id;
  }

  const assertNoContent = (reply, states) => {
    check(
      states.includes(reply.run?.state) &&
        reply.run?.usage_uncertain === true &&
        reply.content_state !== 'ready' &&
        !Object.hasOwn(reply, 'answer') &&
        !Object.hasOwn(reply, 'citations'),
      'unexpected_result',
    );
  };
  const dispatch = (index) =>
    until(
      () => {
        const call = observer.snapshot()[index];
        return call?.dispatched_epoch_ms && call.fault === 'unfinished';
      },
      10_000,
      'completion_dispatch',
    );
  const closeObserved = (index) =>
    until(
      () => {
        const call = observer.snapshot()[index];
        return call?.fault === 'client_closed' && call.complete === false && call;
      },
      2000,
      'completion_cancel',
    );

  const restart = async (ordinal, abrupt) => {
    const interrupted = await admit();
    await dispatch(ordinal);
    const started = Date.now();
    await stop(abrupt);
    await closeObserved(ordinal);
    await start();
    const recovered = await until(
      async () => {
        const reply = await http.json(runPath + '/' + interrupted);
        return ['interrupted', 'uncertain'].includes(reply.run?.state) && reply;
      },
      35_000,
      'restart_recovery',
    );
    assertNoContent(recovered, ['interrupted', 'uncertain']);
    await http.json('/api/v1/auth/session');
    return Date.now() - started;
  };

  for (let index = 0; index < cycles; index++) {
    const cycle = {
      index: Math.max(0, shard - 1) * cycles + index + 1,
      transport_reconnect: false,
      cancelled: false,
      restarted: false,
      abrupt_restart: false,
    };
    report.cases.push(cycle);
    phase = 'cancel';
    const cancelled = await admit();
    const stream = statusStream(http, cancelled);
    let resumeAfter;
    try {
      resumeAfter = await stream.read('running');
      await dispatch(3 * index);
    } finally {
      stream.close();
    }
    const resumed = statusStream(http, cancelled, resumeAfter);
    try {
      await resumed.opened;
      const cancelStarted = Date.now();
      const cancel = await http.json(runPath + '/' + cancelled + '/cancel', {
        method: 'POST',
        headers: auth,
      });
      check(cancel.run?.state === 'cancelled', 'cancel_state');
      const closed = await closeObserved(3 * index);
      cycle.cancel_ms = closed.finished_epoch_ms - cancelStarted;
      check(cycle.cancel_ms >= 0 && cycle.cancel_ms <= 2000, 'cancel_deadline');
      await resumed.read('cancelled');
      const reply = await http.json(runPath + '/' + cancelled);
      assertNoContent(reply, ['cancelled']);
      cycle.transport_reconnect = true;
      cycle.cancelled = true;
    } finally {
      resumed.close();
    }

    phase = 'graceful_restart';
    await restart(3 * index + 1, false);
    cycle.restarted = true;
    phase = 'abrupt_restart';
    cycle.abrupt_recovery_ms = await restart(3 * index + 2, true);
    check(cycle.abrupt_recovery_ms <= 55_000, 'abrupt_recovery_deadline');
    cycle.abrupt_restart = true;

    phase = 'settlement';
    const state = counters();
    const total = 3 * (index + 1);
    check(
      state.total === total &&
        state.terminal === total &&
        state.running_steps === 0 &&
        state.unknown_reservations === total &&
        state.held_reservations === 0,
      'run_counts',
    );
    check(observer.snapshot().length === total, 'unexpected_dispatch');
    report.completed_cycles++;
  }
  report.status = 'passed';
} catch (error) {
  report.failure_phase = phase;
  report.failure_code = /^stage9_real_lifecycle\.[a-z_]+$/u.test(error?.message ?? '')
    ? error.message
    : 'stage9_real_lifecycle.operation';
} finally {
  let clean = true;
  if (server?.pid !== undefined && server.exitCode === null && server.signalCode === null) {
    server.kill('SIGTERM');
    if (!(await Promise.race([exit, delay(20_000, undefined, { ref: false })]))) {
      server.kill('SIGKILL');
      clean = (await Promise.race([exit, delay(5000, undefined, { ref: false })])) !== undefined;
    }
  }
  const stopOwned = [
    observer && (() => observer.stop()),
    dropDatabase,
    clean &&
      work &&
      (() => {
        check(
          dirname(work) === workRoot &&
            /^stackplore-real-lifecycle-[A-Za-z0-9]+$/u.test(basename(work)),
          'cleanup_path',
        );
        return rm(work, { recursive: true });
      }),
  ];
  for (const action of stopOwned.filter(Boolean)) {
    try {
      await action();
    } catch {
      clean = false;
    }
  }
  report.cleanup = clean;
  if (!clean) report.status = 'failed';
  report.elapsed_ms = Date.now() - startedAt;
  await mkdir(resolve(root, '.tmp'), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
if (report.status !== 'passed') {
  process.stderr.write('stage9_real_lifecycle.verification_failed\n');
  process.exitCode = 1;
}
