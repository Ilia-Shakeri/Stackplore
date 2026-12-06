import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { isAbsolute, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

const oldVersion = '1.0.3';
const oldRevision = '656581cf05d4774358d5644a6e1af3c69a210f81';
// The independent 1.0.3 published-release receipt records this exact digest.
const oldManifestDigest = '5f67f8cfc7236b2e808c3b87864fb38ebc169466d6e5c93a2d890999238f8bdd';
const oldRelease = 'https://github.com/Ilia-Shakeri/Stackplore/releases/download/v1.0.3';
const maxArchive = 200 * 1024 * 1024;
const oldLedgerCount = 17;
const candidateLedgerCount = 22;
const storageFailureReasons = new Set([
  'backup_rejected',
  'canceled',
  'database_unavailable',
  'invalid_arguments',
  'invalid_configuration',
  'invalid_options',
  'migration_rejected',
  'operation_failed',
  'ownership_unavailable',
  'restore_rejected',
  'tool_unavailable',
]);

function requireState(condition, code) {
  if (!condition) throw new Error(`stage9_recovery.${code}`);
}

function runCommand(executable, args, options) {
  return spawnSync(executable, args, {
    encoding: 'utf8',
    maxBuffer: 128 * 1024,
    timeout: 20_000,
    ...options,
  });
}

function command(executable, args, options = {}) {
  const result = runCommand(executable, args, options);
  requireState(result.status === 0, 'tool_failed');
  return result.stdout.trim();
}

function storageFailure(result, operation) {
  if (result.error?.code === 'ETIMEDOUT') return 'command_timeout';
  for (const line of (result.stderr ?? '').split('\n')) {
    if (line.length > 4096) continue;
    try {
      const entry = JSON.parse(line);
      if (
        entry?.level === 'ERROR' &&
        ((entry.msg === 'storage command failed' && entry.operation === operation) ||
          entry.msg === 'storage command denied') &&
        storageFailureReasons.has(entry.reason)
      ) {
        return entry.reason;
      }
    } catch {
      // Only the published storage executable's fixed structured reason can leave memory.
    }
  }
  return 'unclassified';
}

async function digest(path, maximum) {
  const file = await lstat(path);
  requireState(file.isFile() && file.nlink === 1 && file.size > 0 && file.size <= maximum, 'file');
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

function download(environment, name, path, maximum) {
  command(
    'curl',
    [
      '--fail',
      '--silent',
      '--location',
      '--max-redirs',
      '4',
      '--proto',
      '=https',
      '--proto-redir',
      '=https',
      '--connect-timeout',
      '10',
      '--max-time',
      '90',
      '--max-filesize',
      String(maximum),
      '--output',
      path,
      `${oldRelease}/${name}`,
    ],
    { env: environment, timeout: 95_000 },
  );
}

async function extractTools(environment, work, archive, version) {
  const prefix = `stackplore_${version}_linux_amd64`;
  const names = ['server', 'storage'];
  const members = names.map((name) => `${prefix}/stackplore-${name}`);
  for (const member of members) {
    const listing = command('tar', ['-tvzf', archive, '--', member], { env: environment });
    requireState(listing.startsWith('-') && !listing.includes('\n'), 'archive_member');
  }
  command(
    'tar',
    ['-xzf', archive, '-C', work, '--no-same-owner', '--no-same-permissions', '--', ...members],
    { env: environment },
  );
  for (const member of members) {
    const file = await lstat(join(work, member));
    requireState(file.isFile() && file.nlink === 1 && (file.mode & 0o111) !== 0, 'archive_tool');
  }
  return Object.fromEntries(names.map((name, index) => [name, join(work, members[index])]));
}

async function allocateOrigin() {
  const listener = createServer();
  await new Promise((done, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', done);
  });
  const port = listener.address().port;
  await new Promise((done, reject) => listener.close((error) => (error ? reject(error) : done())));
  return { host: `127.0.0.1:${port}`, url: `http://127.0.0.1:${port}` };
}

function startServer(executable, work, environment, databaseURL, origin, proof) {
  const child = spawn(executable, [], {
    cwd: work,
    env: {
      ...environment,
      STACKPLORE_ENVIRONMENT: 'test',
      STACKPLORE_HTTP_ADDRESS: origin.host,
      STACKPLORE_PUBLIC_ORIGIN: origin.url,
      STACKPLORE_DATABASE_URL: databaseURL.toString(),
      STACKPLORE_DATA_DIRECTORY: join(work, 'runtime'),
      STACKPLORE_HTTP_SHUTDOWN_TIMEOUT: '3s',
      ...(proof
        ? {
            STACKPLORE_SETUP_BOOTSTRAP_PROOF: proof,
            STACKPLORE_SETUP_BOOTSTRAP_EXPIRES_AT: new Date(Date.now() + 300_000)
              .toISOString()
              .replace(/\.\d{3}Z$/u, 'Z'),
          }
        : {}),
    },
    stdio: 'ignore',
  });
  const done = new Promise((accept) => {
    child.once('exit', (code) => accept({ code }));
    child.once('error', () => accept({ code: null }));
  });
  return { child, done };
}

async function stopServer(server) {
  if (server.child.exitCode !== null || server.child.signalCode !== null) return false;
  server.child.kill('SIGTERM');
  const outcome = await Promise.race([server.done, delay(5000, null, { ref: false })]);
  if (outcome === null) {
    server.child.kill('SIGKILL');
    await Promise.race([server.done, delay(5000, null, { ref: false })]);
  }
  return outcome?.code === 0;
}

async function waitForProbe(probe, matches, code) {
  const deadline = Date.now() + 10_000;
  do {
    const result = probe();
    if (matches(result)) return result;
    await delay(125);
  } while (Date.now() < deadline);
  throw new Error(`stage9_recovery.${code}`);
}

const interruptionLockClass = 0x53503931;
const interruptionTrigger = 'stackplore_stage9_hold_migration';

async function interruptMigration({
  container,
  environment,
  db,
  sql,
  start,
  targetVersion,
  snapshot,
}) {
  requireState(/^stage9_recovery_[a-f0-9]{16}_installed$/u.test(db), 'interrupt_target');
  requireState(
    Number.isInteger(targetVersion) &&
      targetVersion > oldLedgerCount &&
      targetVersion <= candidateLedgerCount,
    'interrupt_version',
  );
  const label = 'stackplore-stage9-migration-barrier';
  const lockClass = 0x53544143;
  const migrationLock = 0x4b504c52;
  const runtimeLock = 0x4b52554e;
  const locks = `WITH fixture_locks AS (
    SELECT * FROM pg_locks
    WHERE database = (SELECT oid FROM pg_database WHERE datname = current_database())
  ), ledger_locks AS (
    SELECT pid, mode, granted FROM fixture_locks
    WHERE locktype = 'advisory' AND classid = ${interruptionLockClass}::oid
      AND objid = ${targetVersion}::oid AND objsubid = 2
  ), activity AS (
    SELECT * FROM pg_stat_activity WHERE datname = current_database()
  ), barrier AS (
    SELECT l.pid FROM ledger_locks l JOIN activity a USING (pid)
    WHERE l.granted AND l.mode = 'ExclusiveLock' AND a.application_name = '${label}'
      AND a.client_addr IS NULL AND a.xact_start IS NOT NULL
  ), owner_locks AS (
    SELECT l.pid, l.objid FROM fixture_locks l
    WHERE l.locktype = 'advisory' AND l.granted AND l.mode = 'ExclusiveLock'
      AND l.classid = ${lockClass}::oid AND l.objsubid = 1
      AND l.objid IN (${migrationLock}::oid, ${runtimeLock}::oid)
  )`;
  const probe = (query) => sql(db, `${locks} ${query}`, { timeout: 3000 });
  const pid = /^[1-9]\d{0,9}$/u;
  const pidPair = /^[1-9]\d{0,9}:[1-9]\d{0,9}$/u;

  // Poll for the real disconnect even while PostgreSQL waits inside the transaction.
  sql('postgres', `ALTER DATABASE ${db} SET client_connection_check_interval = '100ms'`);
  const holder = spawn(
    'docker',
    [
      'exec',
      '--interactive',
      '--user',
      'postgres',
      '--env',
      `PGAPPNAME=${label}`,
      container,
      'psql',
      '--no-psqlrc',
      '--quiet',
      '--set',
      'ON_ERROR_STOP=on',
      '--dbname',
      db,
    ],
    { env: environment, stdio: ['pipe', 'ignore', 'ignore'] },
  );
  const holderDone = new Promise((accept) => {
    holder.once('exit', (code) => accept({ code }));
    holder.once('error', () => accept({ code: null }));
  });
  holder.stdin.on('error', () => {});
  let candidate;
  let rollbackChecked = false;
  try {
    holder.stdin.write(`BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL idle_in_transaction_session_timeout = '45s';
SELECT pg_advisory_xact_lock(${interruptionLockClass}, ${targetVersion});
`);
    const holderPid = await waitForProbe(
      () => probe('SELECT pid FROM barrier'),
      (result) => pid.test(result),
      'interrupt_barrier',
    );
    candidate = start();
    const observed = await waitForProbe(
      () =>
        probe(`SELECT waiting.pid || ':' || runtime.pid
          FROM ledger_locks waiting JOIN activity a USING (pid)
          JOIN owner_locks migrating USING (pid)
          CROSS JOIN owner_locks runtime JOIN activity r ON r.pid = runtime.pid
          WHERE NOT waiting.granted AND waiting.mode = 'ExclusiveLock'
            AND migrating.objid = ${migrationLock}::oid AND runtime.objid = ${runtimeLock}::oid
            AND a.application_name = 'stackplore-api' AND a.client_addr IS NOT NULL
            AND r.application_name = 'stackplore-api' AND r.client_addr IS NOT NULL
            AND runtime.pid <> waiting.pid AND a.state = 'active' AND a.backend_xid IS NOT NULL
            AND a.wait_event_type = 'Lock' AND a.query LIKE 'INSERT INTO schema_migrations%'
            AND pg_blocking_pids(waiting.pid) = ARRAY[${holderPid}::integer]
            AND (SELECT count(*) FROM barrier WHERE pid = ${holderPid}) = 1`),
      (result) => pidPair.test(result),
      'interrupt_waiter',
    );
    const [migrationPid, runtimePid] = observed.split(':');
    const before = snapshot();
    requireState(before.ledger.length === targetVersion - 1, 'interrupt_ledger');
    requireState(candidate.child.kill('SIGKILL'), 'interrupt_signal');
    const ended = await Promise.race([candidate.done, delay(5000, null, { ref: false })]);
    requireState(ended && candidate.child.signalCode === 'SIGKILL', 'interrupt_exit');
    await waitForProbe(
      () =>
        probe(`SELECT count(*) FROM barrier WHERE pid = ${holderPid}
          AND NOT EXISTS (SELECT 1 FROM owner_locks)
          AND NOT EXISTS (SELECT 1 FROM activity WHERE application_name = 'stackplore-api'
            OR pid IN (${migrationPid}, ${runtimePid}))`),
      (result) => result === '1',
      'interrupt_connections',
    );
    const after = snapshot();
    requireState(after.ledger.join('\n') === before.ledger.join('\n'), 'interrupt_ledger');
    requireState(after.relations === before.relations, 'interrupt_relations');
    rollbackChecked = true;
    return after.ledger;
  } finally {
    if (candidate && candidate.child.exitCode === null && candidate.child.signalCode === null) {
      candidate.child.kill('SIGKILL');
      await Promise.race([candidate.done, delay(5000, null, { ref: false })]);
    }
    holder.stdin.end('ROLLBACK;\n');
    const stopped = await Promise.race([holderDone, delay(3000, null, { ref: false })]);
    if (!stopped) {
      holder.kill('SIGKILL');
      await Promise.race([holderDone, delay(3000, null, { ref: false })]);
    }
    sql('postgres', `ALTER DATABASE ${db} RESET client_connection_check_interval`);
    requireState(!rollbackChecked || stopped?.code === 0, 'interrupt_barrier_stop');
  }
}

async function ready(server, origin) {
  for (let attempt = 0; attempt < 90; attempt++) {
    requireState(server.child.exitCode === null && server.child.signalCode === null, 'server_exit');
    try {
      const response = await globalThis.fetch(`${origin.url}/readyz`, {
        redirect: 'error',
        signal: globalThis.AbortSignal.timeout(750),
      });
      await response.body?.cancel();
      if (response.status === 200) return;
    } catch {
      // The freshly started private fixture may need more time to bind.
    }
    await delay(250);
  }
  throw new Error('stage9_recovery.readiness');
}

function browser(origin) {
  const cookies = new Map();
  return async (path, { status = 200, body, proof } = {}) => {
    const response = await globalThis.fetch(`${origin.url}/api/v1${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Origin: origin.url,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(proof ? { 'X-Stackplore-Preauth': proof } : {}),
        ...(cookies.size
          ? {
              Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '),
            }
          : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: 'error',
      signal: globalThis.AbortSignal.timeout(5000),
    });
    try {
      requireState(response.status === status, 'http_status');
      for (const header of response.headers.getSetCookie()) {
        const pair = /^([a-zA-Z0-9_-]+)=([a-zA-Z0-9_.-]*)(?:;|$)/u.exec(header);
        requireState(pair && pair[2].length <= 512, 'cookie');
        if (pair[2]) cookies.set(pair[1], pair[2]);
        else cookies.delete(pair[1]);
      }
      if (status === 401) return undefined;
      const chunks = [];
      let size = 0;
      if (response.body) {
        for await (const chunk of response.body) {
          size += chunk.length;
          requireState(size <= 64 * 1024, 'http_size');
          chunks.push(chunk);
        }
      }
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } finally {
      await response.body?.cancel();
    }
  };
}

async function main() {
  requireState(
    process.env.GITHUB_ACTIONS === 'true' &&
      process.env.RUNNER_ENVIRONMENT === 'github-hosted' &&
      process.env.GITHUB_WORKFLOW === 'release' &&
      process.platform === 'linux' &&
      process.arch === 'x64' &&
      isAbsolute(process.env.RUNNER_TEMP ?? ''),
    'hosted_only',
  );
  const { GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt, GITHUB_SHA: revision } = process.env;
  const container = process.env.SP_RELEASE_POSTGRES_CONTAINER;
  requireState(
    /^[0-9]+$/u.test(run ?? '') &&
      /^[0-9]+$/u.test(attempt ?? '') &&
      /^[a-f0-9]{40}$/u.test(revision ?? '') &&
      /^[a-f0-9]{64}$/u.test(container ?? ''),
    'identity',
  );
  const admin = new globalThis.URL(process.env.SP_RELEASE_ADMIN_URL ?? '');
  requireState(
    admin.protocol === 'postgresql:' &&
      admin.hostname === '127.0.0.1' &&
      admin.port === '5432' &&
      admin.pathname === '/postgres' &&
      admin.username === 'postgres' &&
      /^[a-f0-9]{48}$/u.test(admin.password) &&
      admin.search === '?sslmode=disable' &&
      !admin.hash,
    'database',
  );
  const environment = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    LANG: 'C.UTF-8',
    TZ: 'UTC',
  };
  const docker = (args, options = {}) => command('docker', args, { env: environment, ...options });
  const ownership = docker([
    'inspect',
    '--format',
    '{{.Name}} {{index .Config.Labels "stackplore.test-owner"}} {{(index (index .NetworkSettings.Ports "5432/tcp") 0).HostIp}} {{(index (index .NetworkSettings.Ports "5432/tcp") 0).HostPort}}',
    container,
  ]);
  requireState(
    ownership ===
      `/stackplore-release-postgres-${run}-${attempt} ${run}-${attempt}-release 127.0.0.1 5432`,
    'fixture_owner',
  );

  const root = resolve(import.meta.dirname, '..');
  const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  requireState(/^2\.\d+\.\d+(?:-[a-z0-9.-]+)?$/u.test(version), 'version');
  const temporary = await realpath(process.env.RUNNER_TEMP);
  const outcomePath = join(temporary, 'native-recovery.json');
  const work = await mkdtemp(join(temporary, 'stackplore-native-recovery-'));
  const id = randomBytes(8).toString('hex');
  const databasePrefix = `stage9_recovery_${id}`;
  const privateDir = `/tmp/${databasePrefix}`;
  const incoming = `${privateDir}/previous.dump`;
  const previousStorage = `${privateDir}/previous-storage`;
  const candidateBackup = `${privateDir}/candidate.dump`;
  const candidateStorage = `${privateDir}/candidate-storage`;
  const sql = (database, statement, options = {}) => {
    requireState(
      typeof database === 'string' && /^[a-z0-9_]+$/u.test(database),
      'fixture_database',
    );
    return docker(
      [
        'exec',
        '--user',
        'postgres',
        container,
        'psql',
        '--no-psqlrc',
        '--set',
        'ON_ERROR_STOP=on',
        '--tuples-only',
        '--no-align',
        '--dbname',
        database,
        '-c',
        statement,
      ],
      options,
    );
  };
  const databases = [];
  const database = (name) => {
    const db = `${databasePrefix}_${name}`;
    sql('postgres', `CREATE DATABASE ${db}`);
    databases.push(db);
    const url = new globalThis.URL(admin);
    url.pathname = `/${db}`;
    return { db, url };
  };
  const ledger = ({ db }) =>
    sql(
      db,
      `SELECT version||':'||filename||':'||encode(checksum_sha256,'hex')||':'||applied_at FROM schema_migrations ORDER BY version`,
    ).split('\n');
  const storage = (executable, { url }, operation, flag, archive) => {
    const result = runCommand(
      'docker',
      [
        'exec',
        '--user',
        'postgres',
        '--env',
        'STACKPLORE_DATABASE_URL',
        container,
        executable,
        operation,
        flag,
        archive,
      ],
      { env: { ...environment, STACKPLORE_DATABASE_URL: url.toString() }, timeout: 120_000 },
    );
    if (result.status !== 0) {
      receipt.storage_failure = { operation, reason: storageFailure(result, operation) };
      throw new Error('stage9_recovery.storage_failed');
    }
  };

  const receipt = {
    schema_version: 1,
    revision,
    version,
    source_archive_revision: oldRevision,
    source_archive_version: oldVersion,
    source_manifest_sha256: oldManifestDigest,
    platform: 'linux/amd64',
    status: 'failed',
    checks: [],
    started_at: new Date().toISOString(),
  };
  let stage = 'download';
  let privateDirCreated = false;
  let activeServer;
  let rollback;
  let restoredCandidate;
  try {
    const manifest = join(work, 'SHA256SUMS');
    const oldName = 'stackplore_1.0.3_linux_amd64.tar.gz';
    const previousArchive = join(work, oldName);
    const candidateArchive = join(
      temporary,
      'stackplore-release',
      `stackplore_${version}_linux_amd64.tar.gz`,
    );
    download(environment, 'SHA256SUMS', manifest, 64 * 1024);
    requireState((await digest(manifest, 64 * 1024)) === oldManifestDigest, 'previous_manifest');
    const entries = (await readFile(manifest, 'utf8'))
      .split('\n')
      .filter((line) => line.endsWith(`  ${oldName}`));
    requireState(
      entries.length === 1 && /^[a-f0-9]{64} {2}/u.test(entries[0]),
      'previous_archive_entry',
    );
    download(environment, oldName, previousArchive, maxArchive);
    receipt.source_archive_sha256 = await digest(previousArchive, maxArchive);
    requireState(receipt.source_archive_sha256 === entries[0].slice(0, 64), 'previous_archive');
    receipt.candidate_archive_sha256 = await digest(candidateArchive, maxArchive);
    const old = await extractTools(environment, work, previousArchive, oldVersion);
    const current = await extractTools(environment, work, candidateArchive, version);
    receipt.checks.push('both_archives_verified_and_extracted');

    stage = 'previous_setup';
    docker(['exec', '--user', 'postgres', container, 'mkdir', '-m', '700', privateDir]);
    privateDirCreated = true;
    docker(['cp', old.storage, `${container}:${previousStorage}`]);
    const installed = database('installed');
    const origin = await allocateOrigin();
    const request = browser(origin);
    const password = `Recovery-8-${randomBytes(32).toString('base64url')}!`;
    const proof = randomBytes(32).toString('base64url');
    const login = { login_name: 'recovery_fixture', password };
    const checkVersion = async (expected, client = request) => {
      const settings = await client('/settings/application');
      requireState(
        settings.application_version === expected &&
          settings.mutation_mode?.enabled === false &&
          settings.mutation_mode?.docker_write_enabled === false &&
          settings.mutation_mode?.kubernetes_write_enabled === false,
        'application_version',
      );
    };
    const launch = async (tool, target, bootstrapProof) => {
      activeServer = startServer(tool, work, environment, target.url, origin, bootstrapProof);
      await ready(activeServer, origin);
    };
    const stop = async () => {
      requireState(await stopServer(activeServer), 'server_stop');
      activeServer = undefined;
    };
    const signIn = async (client) => {
      const preflight = await client('/auth/preflight', {
        status: 201,
        body: { purpose: 'login' },
      });
      await client('/auth/login', { proof: preflight.preauth_proof, body: login });
    };
    await launch(old.server, installed, proof);
    const setup = await request('/auth/preflight', { status: 201, body: { purpose: 'setup' } });
    await request('/setup', {
      status: 201,
      proof: setup.preauth_proof,
      body: {
        ...login,
        display_name: 'Recovery fixture',
        bootstrap_proof: proof,
      },
    });
    await request('/auth/session');
    await checkVersion(oldVersion);
    const baselineLedger = ledger(installed);
    requireState(baselineLedger.length === oldLedgerCount, 'previous_ledger');
    receipt.checks.push('published_previous_release_ready_with_schema17');

    stage = 'previous_backup';
    storage(previousStorage, installed, 'backup', '--destination', incoming);
    await stop();
    receipt.checks.push('previous_release_live_backup_and_graceful_stop');

    stage = 'upgrade_interruption';
    const relationInventory = () =>
      sql(
        installed.db,
        `SELECT relname || ':' || relkind::text FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public' ORDER BY relname`,
      );
    const previousRelations = relationInventory();
    const snapshot = () => ({ ledger: ledger(installed), relations: relationInventory() });
    const interruptedLedgers = [];
    receipt.interrupted_migrations = [];
    sql(
      installed.db,
      `CREATE FUNCTION public.${interruptionTrigger}() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          PERFORM pg_advisory_xact_lock(${interruptionLockClass}, NEW.version::integer);
          RETURN NEW;
        END;
      $$;
      CREATE TRIGGER ${interruptionTrigger} BEFORE INSERT ON public.schema_migrations
        FOR EACH ROW EXECUTE FUNCTION public.${interruptionTrigger}()`,
    );
    try {
      for (
        let targetVersion = oldLedgerCount + 1;
        targetVersion <= candidateLedgerCount;
        targetVersion++
      ) {
        const preserved = await interruptMigration({
          container,
          environment,
          db: installed.db,
          sql,
          start: () => startServer(current.server, work, environment, installed.url, origin),
          targetVersion,
          snapshot,
        });
        requireState(
          preserved.slice(0, oldLedgerCount).join('\n') === baselineLedger.join('\n'),
          'interrupt_previous_ledger',
        );
        if (targetVersion === oldLedgerCount + 1)
          requireState(relationInventory() === previousRelations, 'interrupt_previous_relations');
        interruptedLedgers.push(preserved);
        receipt.interrupted_migrations.push(targetVersion);
      }
    } finally {
      sql(
        installed.db,
        `DROP TRIGGER ${interruptionTrigger} ON public.schema_migrations;
         DROP FUNCTION public.${interruptionTrigger}()`,
      );
    }

    stage = 'upgrade';
    await launch(current.server, installed);
    await request('/auth/session');
    await checkVersion(version);
    const upgradedLedger = ledger(installed);
    requireState(
      upgradedLedger.length === candidateLedgerCount &&
        upgradedLedger
          .slice(0, oldLedgerCount)
          .every((entry, index) => entry === baselineLedger[index]) &&
        interruptedLedgers.every((preserved) =>
          preserved.every((entry, index) => entry === upgradedLedger[index]),
        ),
      'upgraded_ledger',
    );
    await stop();
    receipt.checks.push('candidate_schema22_and_preserved_previous_ledger_and_session');
    receipt.checks.push('five_interrupted_migrations_roll_back_and_restart_with_preserved_session');

    stage = 'rollback_create';
    rollback = database('rollback');
    stage = 'rollback_restore';
    storage(previousStorage, rollback, 'restore', '--source', incoming);
    stage = 'rollback_ledger';
    requireState(ledger(rollback).join('\n') === baselineLedger.join('\n'), 'rollback_ledger');
    stage = 'rollback_sessions';
    const restored = sql(
      rollback.db,
      `SELECT restore_generation || ':' || (SELECT count(*) FROM sessions) FROM installation_metadata WHERE singleton_id=1`,
    );
    requireState(restored === '1:0', 'rollback_generation');
    stage = 'rollback_relaunch';
    await launch(old.server, rollback);
    await request('/auth/session', { status: 401 });
    await signIn(request);
    await checkVersion(oldVersion);
    await request('/auth/session');
    await stop();
    receipt.checks.push('separate_restore_target_revokes_previous_session_and_accepts_fresh_login');

    stage = 'candidate_backup_launch';
    docker(['cp', current.storage, `${container}:${candidateStorage}`]);
    const candidateRequest = browser(origin);
    await launch(current.server, installed);
    await signIn(candidateRequest);
    await candidateRequest('/auth/session');
    await checkVersion(version, candidateRequest);
    requireState(ledger(installed).join('\n') === upgradedLedger.join('\n'), 'candidate_ledger');
    const restoreState = ({ db }) =>
      sql(
        db,
        `SELECT restore_generation || ':' || (SELECT count(*) FROM sessions) FROM installation_metadata WHERE singleton_id=1`,
      );
    const sourceState = /^(\d{1,3}):([1-9]\d{0,2})$/u.exec(restoreState(installed));
    requireState(sourceState, 'candidate_backup_session');
    const recovery = {
      ledger_rows: upgradedLedger.length,
      source_restore_generation: Number(sourceState[1]),
      source_session_rows: Number(sourceState[2]),
    };
    receipt.candidate_backup_restore = recovery;

    stage = 'candidate_backup_live';
    storage(candidateStorage, installed, 'backup', '--destination', candidateBackup);
    await candidateRequest('/auth/session');
    await stop();
    recovery.online_backup = true;

    stage = 'candidate_restore_target';
    restoredCandidate = database('candidate_restore');
    requireState(
      restoredCandidate.db !== installed.db && restoredCandidate.db !== rollback.db,
      'candidate_target',
    );
    recovery.separate_target = true;
    stage = 'candidate_restore';
    storage(candidateStorage, restoredCandidate, 'restore', '--source', candidateBackup);
    stage = 'candidate_restore_ledger';
    requireState(
      ledger(restoredCandidate).join('\n') === upgradedLedger.join('\n'),
      'candidate_restore_ledger',
    );
    recovery.ledger_matches = true;
    receipt.checks.push('candidate_schema22_online_backup_and_matching_separate_restore');

    stage = 'candidate_restore_sessions';
    const expectedGeneration = recovery.source_restore_generation + 1;
    requireState(
      restoreState(restoredCandidate) === `${expectedGeneration}:0`,
      'candidate_restore_generation',
    );
    recovery.restored_generation = expectedGeneration;
    recovery.restored_session_rows = 0;

    stage = 'candidate_restore_relaunch';
    await launch(current.server, restoredCandidate);
    await candidateRequest('/auth/session', { status: 401 });
    recovery.previous_session_denied = true;
    await signIn(candidateRequest);
    await candidateRequest('/auth/session');
    await checkVersion(version, candidateRequest);
    await stop();
    recovery.fresh_login = true;
    receipt.checks.push('candidate_restore_advances_generation_revokes_session_and_accepts_login');
    receipt.status = 'passed';
  } catch (error) {
    receipt.failed_stage = stage;
    receipt.failure_code = safeError(error);
    const failedRestore =
      stage === 'rollback_restore'
        ? rollback
        : stage === 'candidate_restore'
          ? restoredCandidate
          : undefined;
    if (failedRestore) {
      try {
        const shape = sql(
          failedRestore.db,
          `SELECT concat_ws(':',
            (SELECT count(*) FROM information_schema.tables
              WHERE table_schema='public' AND table_type='BASE TABLE'),
            (to_regclass('public.schema_migrations') IS NOT NULL)::integer,
            (to_regclass('public.sessions') IS NOT NULL)::integer)`,
        );
        const match = /^(\d{1,3}):([01]):([01])$/u.exec(shape);
        requireState(match, 'rollback_shape');
        const facts = {
          table_count: Number(match[1]),
          migration_ledger_present: match[2] === '1',
          sessions_present: match[3] === '1',
        };
        receipt.restore_failure_target = facts;
        if (facts.migration_ledger_present) {
          const count = sql(failedRestore.db, 'SELECT count(*) FROM public.schema_migrations');
          if (/^\d{1,3}$/u.test(count)) facts.migration_rows = Number(count);
        }
        if (facts.sessions_present) {
          const count = sql(failedRestore.db, 'SELECT count(*) FROM public.sessions');
          if (/^\d{1,3}$/u.test(count)) facts.session_rows = Number(count);
        }
      } catch {
        receipt.restore_failure_target ??= { status: 'unavailable' };
      }
    }
  } finally {
    let cleaned = true;
    if (activeServer && !(await stopServer(activeServer))) cleaned = false;
    for (const db of databases) {
      try {
        sql('postgres', `DROP DATABASE ${db} WITH (FORCE)`);
      } catch {
        cleaned = false;
      }
    }
    if (privateDirCreated) {
      try {
        docker([
          'exec',
          '--user',
          'postgres',
          container,
          'rm',
          '-f',
          '--',
          incoming,
          previousStorage,
          candidateBackup,
          candidateStorage,
        ]);
        docker(['exec', '--user', 'postgres', container, 'rmdir', '--', privateDir]);
      } catch {
        cleaned = false;
      }
    }
    try {
      requireState(
        /^stackplore-native-recovery-[a-zA-Z0-9]+$/u.test(relative(temporary, work)),
        'cleanup_path',
      );
      await rm(work, { recursive: true });
    } catch {
      cleaned = false;
    }
    receipt.cleanup = cleaned ? 'passed' : 'failed';
    if (!cleaned) receipt.status = 'failed';
    receipt.finished_at = new Date().toISOString();
    await writeFile(outcomePath, `${JSON.stringify(receipt, null, 2)}\n`, {
      flag: 'wx',
      mode: 0o600,
    });
  }
  requireState(receipt.status === 'passed', 'rehearsal_failed');
}

function safeError(error) {
  return /^stage9_recovery\.[a-z_]+$/u.test(error?.message)
    ? error.message
    : 'stage9_recovery.unavailable';
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${safeError(error)}\n`);
  process.exitCode = 1;
}
