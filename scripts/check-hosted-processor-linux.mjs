import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:net';
import { cpus, totalmem } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { candidateBatches, summarizeCandidateBatch } from './candidate-evaluation.mjs';
import { summarizeSeedEvaluation, seedEvaluationOutputTokens } from './seed-evaluation.mjs';
import {
  checkCorpus,
  CORPUS_DIRECTORY,
  MAXIMUM_CORPUS_BYTES,
  readBounded,
  RELEASE_CORPUS_DIRECTORY,
} from './check-v2-corpus.mjs';
import {
  evaluateLoad,
  validateSoak,
  validateWorkload,
  workloadPolicy,
} from './stage9-workload.mjs';
import { workloadCPUSet, assertCPUSet, workloadCPUEnvironment } from './stage9-cpu.mjs';

const archiveHash = 'ef0db60597825a63534a536bd60d3c290cf82631b2a48461278dc2c9eb436c25';
const modelHash = '061b54daade076b5d3362dac252678d17da8c68f07560be70818cace6590cb1a';
const templateHash = '57f1fd00f0013a2be96aa79b857391f27e23df5b5f847072b524c897e24d0361';
const modelRevision = '90862c4b9d2787eaed51d12237eafdfe7c5f6077';
const build = 'b11729-412a363c6';
export const hostedProfileIdentity = Object.freeze({
  archive_sha256: archiveHash,
  model_sha256: modelHash,
  model_revision: modelRevision,
  template_sha256: templateHash,
  build,
  context_tokens: 20480,
  call_timeout_seconds: 40,
});

const safeSystemCodes = new Set([
  'EADDRINUSE',
  'ENOENT',
  'ENOSPC',
  'EACCES',
  'EMFILE',
  'EAGAIN',
  'ETIMEDOUT',
  'E2BIG',
  'EIO',
]);
const knownOperations = new Set(['tar', 'curl', 'go', 'corepack', 'node', 'getconf', 'docker']);
export function safeSystemError(error) {
  return safeSystemCodes.has(error?.code) ? error.code : 'not_classified';
}

export function parseProcessMeasurement(status, stat, ticksPerSecond) {
  const peak = /^VmHWM:\s+([0-9]+)\s+kB$/mu.exec(status)?.[1];
  const fields = stat
    .slice(stat.lastIndexOf(')') + 2)
    .trim()
    .split(/\s+/u);
  const user = Number(fields[11]);
  const system = Number(fields[12]);
  const niceness = Number(fields[16]);
  const rss = Number(peak) * 1024;
  if (
    !peak ||
    !Number.isSafeInteger(rss) ||
    rss < 1 ||
    !Number.isSafeInteger(user) ||
    user < 0 ||
    !Number.isSafeInteger(system) ||
    system < 0 ||
    !Number.isInteger(niceness) ||
    niceness < -20 ||
    niceness > 19 ||
    !Number.isSafeInteger(user + system) ||
    !Number.isInteger(ticksPerSecond) ||
    ticksPerSecond < 1 ||
    ticksPerSecond > 10000
  )
    throw new Error('hosted_processor.measurement_invalid');
  return {
    peak_rss_bytes: rss,
    cpu_user_ticks: user,
    cpu_system_ticks: system,
    ticks_per_second: ticksPerSecond,
    cpu_seconds: (user + system) / ticksPerSecond,
    niceness,
  };
}

export function validHostedIncidentReportMetadata(value) {
  if (
    value?.report_current !== true ||
    value?.report_cleared !== true ||
    !Number.isInteger(value.report_rows)
  )
    return false;
  if (value.goal === 'explain_resource')
    return value.report_rows === 0 && value.report_status === 0;
  return (
    value.goal === 'investigate_incident' &&
    value.report_rows >= 1 &&
    value.report_rows <= 64 &&
    value.report_status === 200
  );
}

export function validHostedGuidanceMetadata(value, source, locale, role) {
  return (
    value?.source_revision === source &&
    value.locale === locale &&
    value.role === role &&
    value.status === 'passed' &&
    [
      'consent_sent',
      'document_current',
      'not_facts',
      'coverage_valid',
      'guide_supported',
      'witness_current',
      'cleared',
    ].every((key) => value[key] === true)
  );
}

// Metadata-only SQL acceptance: six explicitly admitted runs, no uncertain work.
export function validHostedDatabaseMetadata(value, source) {
  if (
    value?.status !== 'observed' ||
    value.source_revision !== source ||
    !Array.isArray(value.runs) ||
    value.runs.length !== 6 ||
    !Array.isArray(value.steps) ||
    value.steps.length !== 26
  )
    return false;
  for (const goal of ['explain_resource', 'investigate_incident']) {
    const runs = value.runs.filter((run) => run.goal === goal);
    if (
      runs.length !== (goal === 'explain_resource' ? 4 : 2) ||
      runs.some(
        (run) =>
          run.state !== 'completed' ||
          !(goal === 'explain_resource' ? [1, 2].includes(run.tool_calls) : run.tool_calls === 7) ||
          run.inference_calls !== 1 ||
          run.usage_unknown !== false ||
          run.usage_conservative !== false,
      )
    )
      return false;
    if (
      goal === 'explain_resource' &&
      [1, 2].some((calls) => runs.filter((run) => run.tool_calls === calls).length !== 2)
    )
      return false;
  }
  const counts = {
    inventory: 6,
    health: 2,
    metrics: 2,
    events: 2,
    topology: 2,
    alert_history: 2,
    workload_history: 2,
    inference: 6,
    reviewed_document: 2,
  };
  for (const [kind, count] of Object.entries(counts)) {
    if (value.steps.filter((step) => step.kind === kind).length !== count) return false;
  }
  return value.steps.every(
    (step) =>
      step.state === 'completed' &&
      (step.kind === 'inference'
        ? Number.isInteger(step.units) &&
          Number.isInteger(step.maximum_units) &&
          step.units > 0 &&
          step.maximum_units <= 20096 &&
          step.units <= step.maximum_units
        : step.units === 0 && step.maximum_units === 0),
  );
}

// Guard before filesystem, network or subprocess work. Imported tests do no I/O.
export function assertHostedProcessorEnvironment(platform, environment) {
  if (
    platform !== 'linux' ||
    environment.GITHUB_ACTIONS !== 'true' ||
    environment.RUNNER_ENVIRONMENT !== 'github-hosted' ||
    !/^[a-f0-9]{40}$/u.test(environment.GITHUB_SHA ?? '') ||
    !isAbsolute(environment.RUNNER_TEMP ?? '')
  ) {
    throw new Error('hosted_processor.runner_required');
  }
}

function positiveInteger(value) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && String(parsed) === value ? parsed : null;
}

// start-test-postgres.sh exports these for other steps in the same hosted job.
export function evaluationEnvironment(environment) {
  const env = { ...environment };
  delete env.SP_BROWSER_ADMIN_URL;
  delete env.SP_RELEASE_ADMIN_URL;
  delete env.STACKPLORE_TEST_POSTGRES_URL;
  delete env.SP_RELEASE_POSTGRES_CONTAINER;
  delete env.STACKPLORE_TEST_POSTGRES_CONTAINER;
  return env;
}

export function hostedEvaluation(platform, env) {
  assertHostedProcessorEnvironment(platform, env);
  const fields = Object.keys(evaluationEnvironment(env));
  // Only the runner may enable a measurement test in its child process.
  if (fields.some((key) => /^STACKPLORE_TEST_(?:SEED|CANDIDATE)_/u.test(key)))
    throw new Error('hosted_processor.evaluation_scope');
  const selectors = fields.filter((key) => key.startsWith('SP_STAGE8_'));
  if (!selectors.length && env.GITHUB_WORKFLOW !== 'stage8-quality') return undefined;
  if (
    env.GITHUB_WORKFLOW !== 'stage8-quality' ||
    fields.some((key) => /^(?:SP_STAGE9_|SP_BROWSER_)/u.test(key))
  )
    throw new Error('hosted_processor.evaluation_scope');
  if (env.SP_STAGE8_CANDIDATE_BATCH !== undefined) {
    const batch = positiveInteger(env.SP_STAGE8_CANDIDATE_BATCH);
    const runID = positiveInteger(env.GITHUB_RUN_ID);
    const runAttempt = positiveInteger(env.GITHUB_RUN_ATTEMPT);
    if (selectors.length !== 1 || !batch || batch > candidateBatches || !runID || !runAttempt)
      throw new Error('hosted_processor.evaluation_scope');
    return {
      kind: 'candidate',
      test: 'TestPinnedCandidateEvaluationIntegration',
      batch,
      runID,
      runAttempt,
    };
  }
  if (env.SP_STAGE8_SEED_EVALUATION !== 'true' || selectors.length > 2)
    throw new Error('hosted_processor.evaluation_scope');
  const pass = positiveInteger(env.SP_STAGE8_SEED_PASS);
  if (!pass || pass > 3) throw new Error('hosted_processor.evaluation_pass');
  return { kind: 'seed', test: 'TestPinnedSeedEvaluationIntegration', pass };
}

export async function evaluationInputs(root, evaluation) {
  const candidate = evaluation.kind === 'candidate';
  const checked = await checkCorpus(root, candidate ? { release: true, level: 'A' } : {});
  const directory = candidate ? RELEASE_CORPUS_DIRECTORY : CORPUS_DIRECTORY;
  const manifest = JSON.parse(
    (await readBounded(root, `${directory}/corpus.manifest.json`, 16384)).toString('utf8'),
  );
  const file = candidate ? 'corpus.candidate.json' : 'corpus.seed.json';
  const bytes = await readBounded(root, `${directory}/${file}`, MAXIMUM_CORPUS_BYTES);
  if (
    manifest.sha256 !== checked.corpus_sha256 ||
    createHash('sha256').update(bytes).digest('hex') !== checked.corpus_sha256
  )
    throw new Error('hosted_processor.evaluation_corpus');
  const variables = candidate
    ? {
        STACKPLORE_TEST_CANDIDATE_EVALUATION: 'true',
        STACKPLORE_TEST_CANDIDATE_BATCH: String(evaluation.batch),
        STACKPLORE_TEST_CANDIDATE_SHA256: checked.corpus_sha256,
        STACKPLORE_TEST_CANDIDATE_OUTPUT_TOKENS: String(seedEvaluationOutputTokens),
      }
    : {
        STACKPLORE_TEST_SEED_EVALUATION: 'true',
        STACKPLORE_TEST_SEED_PASS: String(evaluation.pass),
        STACKPLORE_TEST_SEED_OUTPUT_TOKENS: String(seedEvaluationOutputTokens),
      };
  return { manifest, bytes, variables };
}

function measurementJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('hosted_processor.evaluation_metadata');
  }
}

export function summarizeHostedEvaluation(evaluation, { manifest, bytes }, result) {
  const observations = [];
  const parentResults = [];
  for (const line of (result.stdout ?? '').split('\n').filter(Boolean)) {
    const event = measurementJSON(line);
    if (event.Test && ['pass', 'fail', 'skip'].includes(event.Action))
      parentResults.push(event.Test === evaluation.test ? event.Action : 'unexpected');
    const marker = /(?:^|\s)(seed|candidate)_measurement=/u.exec(event.Output ?? '');
    if (!marker) continue;
    if (
      event.Test !== evaluation.test ||
      event.Action !== 'output' ||
      marker[1] !== evaluation.kind
    )
      throw new Error('hosted_processor.evaluation_marker');
    observations.push(measurementJSON(event.Output.slice(marker.index + marker[0].length)));
  }
  const summary =
    evaluation.kind === 'candidate'
      ? summarizeCandidateBatch(manifest, bytes, observations, evaluation.batch)
      : summarizeSeedEvaluation(manifest, bytes, observations, [evaluation.pass]);
  // Preserve rejected observations for the aggregate completion check.
  const passed =
    result.status === 0 &&
    parentResults.length === 1 &&
    parentResults[0] === 'pass' &&
    summary.totals.recorded === summary.totals.expected &&
    summary.totals.missing === 0 &&
    summary.totals.not_run === 0;
  return { summary, passed };
}

export function safeArchiveNames(text) {
  const names = text.trim().split('\n');
  if (
    names.length < 1 ||
    names.length > 128 ||
    names.some(
      (name) =>
        !/^[A-Za-z0-9_./+-]+$/u.test(name) ||
        name.startsWith('/') ||
        name.split('/').includes('..'),
    )
  ) {
    throw new Error('hosted_processor.archive_paths');
  }
  return names;
}

// Reject link escapes and special entries before extraction, including hard links.
export function safeArchiveLinks(text) {
  for (const line of text.trim().split('\n')) {
    if (!['-', 'd', 'l'].includes(line[0])) {
      throw new Error('hosted_processor.archive_entry');
    }
    if (line[0] === 'l') {
      const parts = line.split(' -> ');
      if (parts.length !== 2) throw new Error('hosted_processor.archive_link');
      safeArchiveNames(parts[1]);
    }
  }
}

function processorArguments(model, processorPort, threads, poll = []) {
  return [
    '--model',
    model,
    '--alias',
    `sha256-${modelHash}`,
    '--host',
    '127.0.0.1',
    '--port',
    processorPort,
    '--cors-origins',
    `http://127.0.0.1:${processorPort}`,
    '--parallel',
    '1',
    '--ctx-size',
    '20480',
    '--threads',
    String(threads),
    '--threads-batch',
    String(threads),
    ...poll,
    '--threads-http',
    '2',
    '--device',
    'none',
    '--gpu-layers',
    '0',
    '--fit',
    'off',
    '--cache-type-k',
    'q8_0',
    '--cache-type-v',
    'q8_0',
    '--flash-attn',
    'on',
    '--batch-size',
    '512',
    '--ubatch-size',
    '256',
    '--predict',
    '4096',
    '--timeout',
    '45',
    '--offline',
    '--no-webui',
    '--no-agent',
    '--no-ui-mcp-proxy',
    '--no-slots',
    '--no-models-autoload',
    '--no-mmproj',
    '--no-cache-prompt',
    '--cache-ram',
    '0',
    '--no-cache-idle-slots',
    '--no-context-shift',
    '--ctx-checkpoints',
    '0',
    '--no-cont-batching',
    '--reasoning',
    'off',
    '--log-disable',
  ];
}

async function main() {
  const evaluation = hostedEvaluation(process.platform, process.env);
  const workload = process.env.SP_STAGE9_WORKLOAD;
  if (
    workload !== undefined &&
    (workload !== 'true' || process.env.GITHUB_WORKFLOW !== 'stage9-workload')
  )
    throw new Error('hosted_processor.workload_scope');
  if (
    process.env.SP_STAGE9_SOAK !== undefined &&
    (workload !== 'true' || process.env.SP_STAGE9_SOAK !== 'true')
  )
    throw new Error('hosted_processor.soak_scope');
  const realLifecycle = process.env.SP_STAGE9_REAL_LIFECYCLE;
  const lifecycleShard = process.env.SP_STAGE9_REAL_LIFECYCLE_SHARD;
  if (
    (realLifecycle !== undefined || lifecycleShard !== undefined) &&
    (realLifecycle !== 'true' ||
      process.env.GITHUB_WORKFLOW !== 'stage9-lifecycle' ||
      !/^(?:[0-9]|10)$/u.test(lifecycleShard ?? '') ||
      workload !== undefined ||
      evaluation !== undefined)
  )
    throw new Error('hosted_processor.real_lifecycle_scope');
  const installImage = process.env.SP_STAGE9_INSTALL_IMAGE;
  const runID = process.env.GITHUB_RUN_ID;
  const runAttempt = process.env.GITHUB_RUN_ATTEMPT;
  if (
    installImage !== undefined &&
    (installImage !== 'true' ||
      process.env.GITHUB_WORKFLOW !== 'verify' ||
      process.arch !== 'x64' ||
      !/^[0-9]+$/u.test(runID ?? '') ||
      !/^[0-9]+$/u.test(runAttempt ?? '') ||
      workload !== undefined ||
      realLifecycle !== undefined ||
      evaluation !== undefined)
  )
    throw new Error('hosted_processor.install_scope');
  const root = resolve(import.meta.dirname, '..');
  const temporary = await realpath(process.env.RUNNER_TEMP);
  const work = await mkdtemp(resolve(temporary, 'stackplore-profile-'));
  const output = resolve(
    root,
    installImage === 'true' ? '.tmp/installed-processor-image.json' : '.tmp/hosted-processor.json',
  );
  await mkdir(resolve(root, '.tmp'), { recursive: true });
  const report = {
    schema_version: 1,
    source_revision: process.env.GITHUB_SHA,
    recorded_at: new Date().toISOString(),
    platform: 'linux-x64',
    status: 'failed',
    phase: 'archive',
    stopped: false,
    postgres_stopped: false,
    scope:
      evaluation?.kind === 'candidate'
        ? 'One public candidate batch with the pinned processor. Application and release acceptance remain pending.'
        : evaluation?.kind === 'seed'
          ? 'One real public-seed development pass; not application, blind or human quality acceptance'
          : realLifecycle === 'true'
            ? 'Pinned processor and real application lifecycle over authenticated HTTP with synthetic Demo evidence'
            : 'Real bilingual protocol and desktop application with synthetic Demo evidence; not Windows runtime or general quality acceptance',
    ...(evaluation?.kind === 'candidate'
      ? { candidate_run_id: evaluation.runID, candidate_run_attempt: evaluation.runAttempt }
      : {}),
    archive_sha256: archiveHash,
    model_sha256: modelHash,
    model_revision: modelRevision,
    model_license: 'Apache-2.0',
    model_bytes: 1834426016,
    context_tokens: 20480,
    call_timeout_seconds: 40,
    build,
    template_sha256: templateHash,
    cases: [],
    evidence_probes: [],
    empty_probes: [],
    resource_scope: 'owned processor only; shared runner observation, not customer capacity',
    runner: {
      platform: process.platform,
      architecture: process.arch,
      logical_cpus: cpus().length,
      processor: /^[\w ().@+-]{1,128}$/u.test(cpus()[0]?.model ?? '')
        ? cpus()[0].model
        : 'unavailable',
      host_memory_bytes: totalmem(),
    },
    ci_peak_rss_limit_bytes: 8 * 1024 ** 3,
  };
  let child;
  let exited;
  let processorPort = '58102';
  let applicationCPUSet;
  const run = (command, args, options = {}) => {
    const result = spawnSync(command, args, {
      cwd: root,
      timeout: 180_000,
      maxBuffer: 4 * 1024 * 1024,
      ...options,
    });
    if (result.status !== 0) {
      report.failed_operation = knownOperations.has(command) ? command : 'other';
      report.subprocess_exit_code = result.status;
      report.subprocess_error_code = safeSystemError(result.error);
      throw new Error('hosted_processor.subprocess_failed');
    }
    return result.stdout?.toString() ?? '';
  };
  const measure = async () => {
    if (!child?.pid || child.exitCode !== null)
      throw new Error('hosted_processor.measurement_missing');
    const [status, stat] = await Promise.all([
      readFile(`/proc/${child.pid}/status`, 'utf8'),
      readFile(`/proc/${child.pid}/stat`, 'utf8'),
    ]);
    const tickRate = Number(run('getconf', ['CLK_TCK'], { maxBuffer: 1024 }).trim());
    report.resources = parseProcessMeasurement(status, stat, tickRate);
    if (workload === 'true') assertCPUSet(status, report.cpu_allocation.processor);
    if (workload === 'true' && report.resources.niceness !== report.processor_niceness)
      throw new Error('hosted_processor.scheduling_budget');
    report.resources_measured_phase = report.phase;
    if (report.resources.peak_rss_bytes > report.ci_peak_rss_limit_bytes)
      throw new Error('hosted_processor.memory_budget');
  };
  const download = async (url, path, size, digest) => {
    const transfer = (source, headers = []) =>
      run(
        'curl',
        [
          '--fail',
          '--silent',
          '--location',
          '--proto',
          '=https',
          '--proto-redir',
          '=https',
          '--max-redirs',
          '5',
          '--retry',
          '2',
          '--retry-all-errors',
          '--retry-delay',
          '5',
          '--retry-max-time',
          '300',
          '--connect-timeout',
          '10',
          '--max-time',
          '300',
          '--max-filesize',
          String(size),
          '--output',
          path,
          ...headers,
          source,
        ],
        { timeout: 330_000, stdio: 'ignore' },
      );
    try {
      transfer(url);
    } catch (error) {
      // The same immutable release asset has a second official transport.
      if (
        url !==
        'https://github.com/ggml-org/llama.cpp/releases/download/b11729/llama-b11729-bin-ubuntu-x64.tar.gz'
      )
        throw error;
      transfer('https://api.github.com/repos/ggml-org/llama.cpp/releases/assets/656081240', [
        '--header',
        'Accept: application/octet-stream',
      ]);
    }
    const item = await lstat(path);
    if (!item.isFile() || item.size !== size) throw new Error('hosted_processor.asset_size');
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    if (hash.digest('hex') !== digest) throw new Error('hosted_processor.asset_digest');
  };
  const getJSON = async (path) => {
    const response = await globalThis.fetch(`http://127.0.0.1:${processorPort}${path}`, {
      redirect: 'error',
      signal: globalThis.AbortSignal.timeout(1000),
    });
    if (!response.ok) throw new Error('hosted_processor.not_ready');
    const chunks = [];
    let bytes = 0;
    for await (const chunk of response.body) {
      bytes += chunk.length;
      if (bytes > 65536) throw new Error('hosted_processor.metadata_size');
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  };
  const metadata = async (name) => {
    const path = resolve(root, '.tmp', name);
    const item = await lstat(path);
    if (!item.isFile() || item.size > 65536) throw new Error('hosted_processor.metadata_size');
    const value = JSON.parse(await readFile(path, 'utf8'));
    if (value.source_revision !== process.env.GITHUB_SHA)
      throw new Error('hosted_processor.receipt_source');
    return value;
  };
  try {
    const archive = resolve(work, 'processor.tar.gz');
    const model = resolve(work, 'model.gguf');
    const runtime = resolve(work, 'runtime');
    await download(
      'https://github.com/ggml-org/llama.cpp/releases/download/b11729/llama-b11729-bin-ubuntu-x64.tar.gz',
      archive,
      17973345,
      archiveHash,
    );
    report.phase = 'model';
    await download(
      `https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/${modelRevision}/Qwen3-1.7B-Q8_0.gguf?download=true`,
      model,
      1834426016,
      modelHash,
    );
    report.phase = 'extract';
    safeArchiveNames(run('tar', ['-tzf', archive]));
    safeArchiveLinks(run('tar', ['-tvzf', archive]));
    await mkdir(runtime, { mode: 0o700 });
    run('tar', ['-xzf', archive, '-C', runtime, '--no-same-owner', '--no-same-permissions']);
    const executables = [];
    let entries = 0;
    const inspect = async (directory) => {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (++entries > 128) throw new Error('hosted_processor.archive_inventory');
        const path = resolve(directory, entry.name);
        const target = await realpath(path);
        if (
          relative(runtime, target).startsWith(`..${sep}`) ||
          relative(runtime, target) === '..' ||
          isAbsolute(relative(runtime, target))
        )
          throw new Error('hosted_processor.archive_link');
        if (entry.isDirectory()) await inspect(path);
        else if (!entry.isFile() && !entry.isSymbolicLink())
          throw new Error('hosted_processor.archive_entry');
        if (entry.isFile() && entry.name === 'llama-server') executables.push(path);
      }
    };
    report.phase = 'runtime_inspection';
    await inspect(runtime);
    if (executables.length !== 1) throw new Error('hosted_processor.executable');
    const executable = executables[0];
    if (installImage === 'true') {
      report.scope = 'Disposable installation processor image with verified public fixture';
      report.phase = 'image_build';
      const image = 'docker.io/library/stackplore-stage9-processor:' + runID + '-' + runAttempt;
      const binary = '/processor/' + relative(runtime, executable);
      const command = [binary, ...processorArguments('/fixtures/model.gguf', processorPort, 4)];
      const dockerfile = [
        'FROM ubuntu:24.04@sha256:9a04f13b3f80ef056361e30868593b1cfd2279fe19e4081cb93a90bf56819d6a',
        'RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libstdc++6 libssl3t64 && rm -rf /var/lib/apt/lists/*',
        'COPY --chmod=0755 runtime/ /processor/',
        'COPY --chmod=0444 model.gguf /fixtures/model.gguf',
        'ENV LD_LIBRARY_PATH=' + resolve(binary, '..'),
        'USER 65532:65532',
        'ENTRYPOINT ' + JSON.stringify(command),
      ].join('\n');
      const imageFile = resolve(work, 'Dockerfile');
      await writeFile(imageFile, dockerfile + '\n', { flag: 'wx', mode: 0o600 });
      await writeFile(resolve(work, '.dockerignore'), 'processor.tar.gz\n', {
        flag: 'wx',
        mode: 0o600,
      });
      run('docker', ['build', '--platform', 'linux/amd64', '-t', image, '-f', imageFile, work], {
        timeout: 600_000,
        stdio: 'inherit',
      });
      report.image_id = run('docker', ['image', 'inspect', '--format', '{{.Id}}', image]).trim();
      if (!/^sha256:[a-f0-9]{64}$/u.test(report.image_id))
        throw new Error('hosted_processor.install_image_id');
      report.status = 'passed';
      report.phase = 'complete';
      return;
    }
    await chmod(executable, 0o700);
    report.phase = 'port_reservation';
    processorPort = await new Promise((accept, reject) => {
      const reservation = createServer();
      reservation.once('error', reject);
      const port = evaluation ? 0 : Number(processorPort);
      reservation.listen(port, '127.0.0.1', () => {
        const assigned = String(reservation.address().port);
        reservation.close((error) => {
          if (error) reject(error);
          else accept(assigned);
        });
      });
    });
    report.phase = 'start';
    if (workload === 'true') {
      const affinityStatus = await readFile('/proc/self/status', 'utf8');
      report.cpu_profile = process.env.SP_STAGE9_CPU_PROFILE ?? 'balanced';
      report.cpu_environment = await workloadCPUEnvironment(affinityStatus, (path) =>
        readFile(path, 'utf8'),
      );
      report.cpu_allocation = workloadCPUSet(
        affinityStatus,
        process.env.SP_STAGE9_MODE,
        report.cpu_profile,
        report.cpu_environment.topology,
      );
      applicationCPUSet =
        report.cpu_allocation.application_database ??
        report.cpu_allocation.application_database_browser;
      const runID = process.env.GITHUB_RUN_ID,
        attempt = process.env.GITHUB_RUN_ATTEMPT;
      if (!/^[0-9]+$/u.test(runID ?? '') || !/^[0-9]+$/u.test(attempt ?? ''))
        throw new Error('hosted_processor.database_owner');
      const container = `stackplore-code-postgres-${runID}-${attempt}`;
      if (
        run('docker', [
          'inspect',
          '--format',
          '{{index .Config.Labels "stackplore.test-owner"}}',
          container,
        ]).trim() !== `${runID}-${attempt}-code`
      )
        throw new Error('hosted_processor.database_owner');
      run('docker', ['update', '--cpuset-cpus', applicationCPUSet, container], { stdio: 'ignore' });
      if (
        run('docker', ['inspect', '--format', '{{.HostConfig.CpusetCpus}}', container]).trim() !==
        applicationCPUSet
      )
        throw new Error('hosted_processor.database_cpu_budget');
    }
    report.processor_threads =
      workload === 'true' ? report.cpu_allocation.processor.split(',').length : 4;
    const poll =
      workload === 'true' && process.env.SP_STAGE9_MODE === 'load'
        ? ['--poll', '0', '--poll-batch', '0']
        : [];
    if (poll.length > 0) report.processor_wait_poll = { generation: 0, batch: 0 };
    report.processor_niceness = workload === 'true' ? 10 : 0;
    child = spawn(
      workload === 'true' ? 'taskset' : executable,
      [
        ...(workload === 'true'
          ? [
              '-c',
              report.cpu_allocation.processor,
              'nice',
              '-n',
              String(report.processor_niceness),
              executable,
            ]
          : []),
        ...processorArguments(model, processorPort, report.processor_threads, poll),
      ],
      {
        cwd: work,
        stdio: 'ignore',
        env: {
          PATH: process.env.PATH,
          LANG: 'C.UTF-8',
          LD_LIBRARY_PATH: resolve(executable, '..'),
        },
      },
    );
    exited = new Promise((accept) => {
      child.once('exit', accept);
      child.once('error', accept);
    });
    let ready = false;
    for (let attempt = 0; attempt < 60 && !ready; attempt++) {
      if (child.exitCode !== null) throw new Error('hosted_processor.start_failed');
      try {
        ready = (await getJSON('/health')).status === 'ok';
      } catch {
        /* Only readiness state; no body is emitted. */
      }
      if (!ready) await delay(1000);
    }
    if (!ready) throw new Error('hosted_processor.start_failed');
    await measure();
    const props = await getJSON('/props');
    const models = await getJSON('/v1/models');
    if (
      props.build_info !== build ||
      props.total_slots !== 1 ||
      props.default_generation_settings?.n_ctx !== 20480 ||
      createHash('sha256')
        .update(props.chat_template ?? '')
        .digest('hex') !== templateHash ||
      models.data?.length !== 1 ||
      models.data[0].id !== `sha256-${modelHash}`
    )
      throw new Error('hosted_processor.identity');
    const environment = {
      ...(evaluation ? evaluationEnvironment(process.env) : process.env),
      STACKPLORE_TEST_LOCAL_INFERENCE: 'true',
      STACKPLORE_TEST_INFERENCE_ORIGIN: `http://127.0.0.1:${processorPort}`,
      STACKPLORE_TEST_INFERENCE_ALIAS: `sha256-${modelHash}`,
      STACKPLORE_TEST_INFERENCE_BUILD: build,
      STACKPLORE_TEST_INFERENCE_TEMPLATE_SHA256: templateHash,
      STACKPLORE_TEST_INFERENCE_CONTEXT_TOKENS: '20480',
      STACKPLORE_TEST_INFERENCE_CALL_TIMEOUT: '40s',
    };
    report.phase = 'protocol';
    const tested = spawnSync(
      'go',
      [
        '-C',
        resolve(root, 'apps/api'),
        'test',
        './internal/provider/inference',
        '-run',
        '^TestPinnedLocal(Runtime|Evidence)Integration$',
        '-count=1',
        '-timeout=3m',
        '-json',
      ],
      {
        cwd: root,
        env: environment,
        timeout: 190_000,
        maxBuffer: 4 * 1024 * 1024,
        encoding: 'utf8',
      },
    );
    const events = (tested.stdout ?? '')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    for (const parent of [
      'TestPinnedLocalRuntimeIntegration',
      'TestPinnedLocalEvidenceIntegration',
    ]) {
      for (const name of [`${parent}/en`, `${parent}/fa`, parent]) {
        const results = events.filter(
          (event) => event.Test === name && ['pass', 'fail', 'skip'].includes(event.Action),
        );
        report.cases.push({
          name,
          status: results.length === 1 ? results[0].Action : 'missing_or_duplicate',
          elapsed_seconds: results[0]?.Elapsed ?? 0,
        });
      }
    }
    for (const [prefix, key, fields] of [
      [
        'evidence_probe=',
        'evidence_probes',
        [
          'locale',
          'backend_fault',
          'gateway_fault',
          'input_tokens',
          'output_tokens',
          'input_match',
          'complete',
          'json_valid',
          'sections',
          'citations_valid',
          'identity_matches',
          'identity_contained',
          'facts_kind',
          'text_bytes',
        ],
      ],
      [
        'empty_probe=',
        'empty_probes',
        [
          'locale',
          'gateway_fault',
          'sections',
          'gaps_kind',
          'empty_citations',
          'text_exact',
          'text_contains',
          'text_bytes',
        ],
      ],
    ]) {
      for (const event of events) {
        const offset = event.Output?.indexOf(prefix) ?? -1;
        if (offset >= 0) {
          const flags = JSON.parse(event.Output.slice(offset + prefix.length).trim());
          report[key].push(Object.fromEntries(fields.map((field) => [field, flags[field]])));
        }
      }
    }
    if (
      tested.status !== 0 ||
      report.cases.some((value) => value.status !== 'pass') ||
      report.evidence_probes.length !== 2 ||
      report.empty_probes.length !== 2
    )
      throw new Error('hosted_processor.protocol_failed');
    await measure();
    if (!evaluation) {
      report.phase = 'web_build';
      run('corepack', ['pnpm', 'run', 'build:web'], { stdio: 'ignore' });
      run('node', ['scripts/embed-web-assets.mjs'], { stdio: 'ignore' });
    }
    if (realLifecycle === 'true') {
      report.phase = 'real_lifecycle';
      run('node', ['scripts/stage9-real-lifecycle.mjs'], {
        stdio: 'inherit',
        timeout: lifecycleShard === '0' ? 360_000 : 600_000,
      });
      await measure();
    } else if (!evaluation) {
      report.phase = 'application_browser';
      const browser = spawnSync(
        workload === 'true' ? 'taskset' : 'node',
        workload === 'true'
          ? ['-c', applicationCPUSet, 'node', 'scripts/browser-gate.mjs']
          : ['scripts/browser-gate.mjs'],
        {
          cwd: root,
          stdio: 'ignore',
          timeout: workload === 'true' ? 4_800_000 : 600_000,
          env: {
            ...process.env,
            SP_BROWSER_MODES: 'normal-en,normal-fa',
            SP_BROWSER_REAL_ASSISTANT: 'true',
            SP_BROWSER_WORK_ROOT: temporary,
            ...(workload === 'true'
              ? {
                  SP_STAGE9_PROCESSOR_PID: String(child.pid),
                  SP_STAGE9_APPLICATION_CPUSET: applicationCPUSet,
                }
              : {}),
            ...(report.cpu_allocation?.browser === undefined
              ? {}
              : { SP_STAGE9_BROWSER_CPUSET: report.cpu_allocation.browser }),
          },
        },
      );
      report.application_browser = {
        cases: [],
        journeys: [],
        guidance_journeys: [],
        database_metadata: [],
        inference_metadata: [],
      };
      for (const locale of ['en', 'fa']) {
        const results = JSON.parse(
          await readFile(resolve(root, `.tmp/browser-results-normal-${locale}.json`), 'utf8'),
        );
        report.application_browser.cases.push({
          locale,
          ...Object.fromEntries(
            ['expected', 'unexpected', 'flaky', 'skipped'].map((key) => [key, results.stats[key]]),
          ),
        });
        for (const role of ['administrator', 'viewer']) {
          try {
            const guidance = await metadata(`hosted-guidance-${locale}-${role}.json`);
            report.application_browser.guidance_journeys.push({
              valid_receipt: validHostedGuidanceMetadata(
                guidance,
                process.env.GITHUB_SHA,
                locale,
                role,
              ),
              ...Object.fromEntries(
                [
                  'locale',
                  'role',
                  'status',
                  'phase',
                  'snapshot_status',
                  'consent_sent',
                  'document_current',
                  'not_facts',
                  'coverage_valid',
                  'guide_supported',
                  'guide_section_exact',
                  'guide_text_exact',
                  'guide_citation_exact',
                  'witness_current',
                  'cleared',
                  'status_reconnections',
                ].map((key) => [key, guidance[key]]),
              ),
            });
          } catch {
            /* Missing guidance receipts fail the candidate gate below. */
          }
          for (const goal of ['explain_resource', 'investigate_incident']) {
            try {
              const journey = await metadata(`hosted-live-${locale}-${role}-${goal}.json`);
              report.application_browser.journeys.push(
                Object.fromEntries(
                  [
                    'locale',
                    'role',
                    'goal',
                    'coverage_valid',
                    'citation_count',
                    'admissions',
                    'admission_status',
                    'run_state',
                    'content_state',
                    'resource_identity_supported',
                    'identity_contained',
                    'identity_text_bytes',
                    'identity_shape',
                    'citation_current',
                    'citation_status',
                    'report_current',
                    'report_cleared',
                    'report_rows',
                    'report_status',
                    'cleared',
                    'view_state',
                    'status_reconnections',
                    'forced_status_disconnect_recovered',
                  ].map((key) => [key, journey[key]]),
                ),
              );
            } catch {
              /* A missing role or goal fails the complete journey below. */
            }
          }
        }
        report.application_browser.database_metadata.push(
          await metadata(`hosted-database-normal-${locale}.json`),
        );
        report.application_browser.inference_metadata.push(
          await metadata(`hosted-inference-normal-${locale}.json`),
        );
      }
      if (
        browser.status !== 0 ||
        report.application_browser.database_metadata.some(
          (value) => !validHostedDatabaseMetadata(value, process.env.GITHUB_SHA),
        ) ||
        report.application_browser.journeys.length !== 8 ||
        report.application_browser.guidance_journeys.length !== 4 ||
        report.application_browser.guidance_journeys.some(
          (value) =>
            value.valid_receipt !== true ||
            value.status !== 'passed' ||
            !value.consent_sent ||
            !value.document_current ||
            !value.not_facts ||
            !value.coverage_valid ||
            !value.witness_current ||
            !value.cleared,
        ) ||
        report.application_browser.journeys.some(
          (value) =>
            !validHostedIncidentReportMetadata(value) ||
            (workload !== 'true' &&
              value.goal === 'explain_resource' &&
              value.role === 'administrator' &&
              value.forced_status_disconnect_recovered !== true) ||
            !value.coverage_valid ||
            value.admissions !== 1 ||
            value.admission_status !== 202 ||
            value.run_state !== 'completed' ||
            value.content_state !== 'ready' ||
            !value.resource_identity_supported ||
            !value.citation_current ||
            value.citation_status !== 200 ||
            !value.cleared,
        ) ||
        report.application_browser.cases.some(
          (value) =>
            value.expected !== 1 ||
            value.unexpected !== 0 ||
            value.flaky !== 0 ||
            value.skipped !== 0,
        )
      )
        throw new Error('hosted_processor.browser_failed');
      if (workload === 'true') {
        const source = process.env.GITHUB_SHA;
        const version = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8')).version;
        workloadPolicy(version);
        const soak = process.env.SP_STAGE9_SOAK === 'true';
        if (!soak)
          report.workload_absolute = {
            source_revision: source,
            version,
            status: 'failed',
            release_accepted: false,
          };
        const load = await metadata('hosted-load.json');
        const observed = await metadata('hosted-inference-normal-en.json');
        const resources = await metadata('hosted-resources.json');
        if (resources.status !== 'passed') throw new Error('hosted_processor.workload_resources');
        report.workload_resources = {
          status: resources.status,
          samples: resources.samples,
          last_elapsed_ms: resources.last_elapsed_ms,
        };
        if (soak) {
          report.workload = validateWorkload(load, observed, source);
          report.soak = validateSoak(await metadata('hosted-soak.json'), source);
        } else {
          const gate = evaluateLoad({
            version,
            source,
            baseline: await metadata('hosted-feature-off.json'),
            load,
            inference: observed,
            resources,
            serverOff: await metadata('hosted-server-timing-off.json'),
            serverOn: await metadata('hosted-server-timing-on.json'),
          });
          report.workload = gate.workload;
          report.feature_comparison = gate.feature_comparison;
          report.workload_absolute = gate.workload_absolute;
          if (gate.workload_absolute.status !== 'passed')
            throw new Error('hosted_processor.workload_absolute');
          if (gate.status !== 'passed') throw new Error('hosted_processor.workload_regression');
        }
      }
      await measure();
    }
    if (evaluation) {
      report.phase = `${evaluation.kind}_evaluation`;
      const inputs = await evaluationInputs(root, evaluation);
      const result = spawnSync(
        'go',
        [
          '-C',
          resolve(root, 'apps/api'),
          'test',
          './internal/provider/inference',
          '-run',
          `^${evaluation.test}$`,
          '-count=1',
          '-timeout=20m',
          '-json',
        ],
        {
          cwd: root,
          env: { ...environment, ...inputs.variables },
          encoding: 'utf8',
          timeout: 1220000,
          maxBuffer: 4 * 1024 * 1024,
        },
      );
      const { summary, passed } = summarizeHostedEvaluation(evaluation, inputs, result);
      if (evaluation.kind === 'candidate') report.candidate_evaluation = summary;
      else report.seed_evaluation = summary;
      await measure();
      if (!passed) throw new Error('hosted_processor.evaluation_incomplete');
    }
    report.status = 'passed';
    report.phase = 'complete';
  } catch (error) {
    report.system_error_code = safeSystemError(error);
    report.error_code = /^hosted_processor\.[a-z_]+$/u.test(error.message)
      ? error.message
      : 'hosted_processor.operation_failed';
    process.exitCode = 1;
  } finally {
    if (child?.pid && child.exitCode === null) {
      try {
        await measure();
      } catch {
        report.status = 'failed';
        report.resource_error_code = 'hosted_processor.final_measurement_failed';
        process.exitCode = 1;
      }
    }
    if (!child || child.pid === undefined) report.stopped = true;
    else {
      if (child.exitCode === null) child.kill('SIGTERM');
      await Promise.race([exited, delay(10_000)]);
      if (child.exitCode === null) {
        child.kill('SIGKILL');
        await Promise.race([exited, delay(5000)]);
      }
      report.stopped = child.exitCode !== null || child.signalCode !== null;
    }
    if (installImage === 'true') {
      delete report.postgres_stopped;
    } else {
      const stopped = spawnSync('bash', ['scripts/start-test-postgres.sh', 'stop', 'code'], {
        cwd: root,
        stdio: 'ignore',
        timeout: 60_000,
      });
      report.postgres_stopped = stopped.status === 0;
      if (!report.stopped || !report.postgres_stopped) {
        report.status = 'failed';
        report.cleanup_error_code = 'hosted_processor.cleanup_failed';
        process.exitCode = 1;
      }
    }
    await writeFile(output, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  }
  if (report.status !== 'passed') globalThis.console.error('hosted_processor.verification_failed');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
