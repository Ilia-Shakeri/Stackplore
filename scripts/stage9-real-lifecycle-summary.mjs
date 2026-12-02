import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import {
  assertHostedProcessorEnvironment,
  hostedProfileIdentity,
} from './check-hosted-processor-linux.mjs';

assertHostedProcessorEnvironment(process.platform, process.env);
const {
  GITHUB_EVENT_NAME: event,
  GITHUB_RUN_ATTEMPT: attempt,
  GITHUB_RUN_ID: run,
  GITHUB_SHA: source,
  GITHUB_WORKFLOW: workflow,
  SP_STAGE9_TRANSPORT_MATRIX_RESULT: matrixResult,
} = process.env;
if (
  workflow !== 'stage9-lifecycle' ||
  event !== 'workflow_dispatch' ||
  !/^[0-9]{1,20}$/u.test(run ?? '') ||
  !/^[0-9]{1,10}$/u.test(attempt ?? '')
)
  throw new Error('stage9_real_lifecycle.aggregate_scope');

const shardCount = 10;
const cyclesPerShard = 10;
const expectedShards = Array.from({ length: shardCount }, (_, index) => index + 1);
const container = (shard) => 'stage9-real-lifecycle-a' + attempt + '-s' + shard;
const input = resolve(import.meta.dirname, '..', '.tmp', 'stage9-lifecycle-shards');
const output = resolve(input, '..', 'stage9-real-lifecycle-summary.json');

async function readMetadata(shard, file) {
  const location = resolve(input, container(shard), file);
  const info = await lstat(location);
  if (!info.isFile() || info.nlink !== 1 || info.size < 1 || info.size > 64 * 1024)
    throw new Error('stage9_real_lifecycle.aggregate_file');
  return JSON.parse(await readFile(location, 'utf8'));
}

function validProcessor(receipt) {
  return (
    receipt?.source_revision === source &&
    receipt.status === 'passed' &&
    receipt.phase === 'complete' &&
    receipt.platform === 'linux-x64' &&
    receipt.stopped === true &&
    receipt.postgres_stopped === true &&
    Object.entries(hostedProfileIdentity).every(([key, value]) => receipt[key] === value)
  );
}

function validTransport(receipt, shard) {
  return (
    receipt?.schema_version === 1 &&
    receipt.source_revision === source &&
    receipt.run_id === run &&
    receipt.run_attempt === attempt &&
    receipt.platform === 'linux-x64' &&
    receipt.shard === shard &&
    receipt.status === 'passed' &&
    receipt.cleanup === true &&
    receipt.release_accepted === false &&
    receipt.planned_cycles === cyclesPerShard &&
    receipt.completed_cycles === cyclesPerShard &&
    Array.isArray(receipt.cases) &&
    receipt.cases.length === cyclesPerShard &&
    receipt.cases.every(
      (cycle, index) =>
        cycle?.index === (shard - 1) * cyclesPerShard + index + 1 &&
        cycle.transport_reconnect === true &&
        cycle.cancelled === true &&
        cycle.restarted === true &&
        cycle.abrupt_restart === true &&
        Number.isInteger(cycle.abrupt_recovery_ms) &&
        cycle.abrupt_recovery_ms >= 0 &&
        cycle.abrupt_recovery_ms <= 55_000 &&
        Number.isInteger(cycle.cancel_ms) &&
        cycle.cancel_ms >= 0 &&
        cycle.cancel_ms <= 2000,
    )
  );
}

const available = await readdir(input, { withFileTypes: true }).catch(() => []);
const expectedNames = new Set(expectedShards.map(container));
const unexpected = available.filter(
  (entry) => !entry.isDirectory() || !expectedNames.has(entry.name),
);
const directories = new Set(
  available.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
);
const shards = [];
for (const shard of expectedShards) {
  if (!directories.has(container(shard))) {
    shards.push({ shard, status: 'unavailable', verified_cycles: 0 });
    continue;
  }
  try {
    const transport = await readMetadata(shard, 'stage9-real-lifecycle.json');
    const processor = await readMetadata(shard, 'hosted-processor.json');
    if (!validTransport(transport, shard) || !validProcessor(processor)) {
      shards.push({ shard, status: 'invalid', verified_cycles: 0 });
      continue;
    }
    const latencies = transport.cases.map((cycle) => cycle.cancel_ms);
    const abruptRecoveries = transport.cases.map((cycle) => cycle.abrupt_recovery_ms);
    shards.push({
      shard,
      status: 'passed',
      verified_cycles: cyclesPerShard,
      fastest_cancel_ms: Math.min(...latencies),
      slowest_cancel_ms: Math.max(...latencies),
      slowest_abrupt_recovery_ms: Math.max(...abruptRecoveries),
    });
  } catch {
    shards.push({ shard, status: 'unavailable', verified_cycles: 0 });
  }
}

const verifiedCycles = shards.reduce((count, shard) => count + shard.verified_cycles, 0);
const passed =
  matrixResult === 'success' &&
  unexpected.length === 0 &&
  verifiedCycles === shardCount * cyclesPerShard;
const summary = {
  schema_version: 1,
  source_revision: source,
  run_id: run,
  run_attempt: attempt,
  scope:
    'Real hosted HTTP transport and graceful and abrupt recovery across isolated installations',
  status: passed ? 'passed' : 'failed',
  planned_cycles: shardCount * cyclesPerShard,
  verified_cycles: verifiedCycles,
  release_accepted: false,
  unexpected_artifacts: unexpected.length,
  shards,
};

await mkdir(resolve(output, '..'), { recursive: true });
await writeFile(output, JSON.stringify(summary, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
if (!passed) {
  process.stderr.write('stage9_real_lifecycle.aggregate_failed\n');
  process.exitCode = 1;
}
