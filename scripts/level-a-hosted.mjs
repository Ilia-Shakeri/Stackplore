import { spawnSync } from 'node:child_process';
import { appendFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, TextDecoder } from 'node:util';
import { assertHostedProcessorEnvironment } from './check-hosted-processor-linux.mjs';
import { readBounded } from './check-v2-corpus.mjs';
import { readCandidateParts } from './combine-candidate-evaluations.mjs';
import { evaluateLevelA, policyReport, readPolicyRows } from './level-a-evaluation.mjs';
import { qualityArtifactName } from './release-acceptance.mjs';

const readJSON = async (root, file) =>
  JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(await readBounded(root, file, 1024 * 1024)),
  );
const save = (root, file, value) =>
  writeFile(path.join(root, file), JSON.stringify(value, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  });
const policyFile = 'stage8-policy-observations.json';
const resultFile = 'stage8-level-a.json';

export function policyProcess(root, env) {
  const childEnv = {};
  for (const name of [
    'PATH',
    'LANG',
    'HOME',
    'TMPDIR',
    'GOROOT',
    'GOPATH',
    'GOCACHE',
    'GOMODCACHE',
    'USERPROFILE',
    'LOCALAPPDATA',
    'SYSTEMROOT',
    'TEMP',
    'TMP',
  ]) {
    if (env[name]) childEnv[name] = env[name];
  }
  return spawnSync(
    'go',
    [
      '-C',
      'apps/api',
      'test',
      './internal/releasecheck',
      '-run',
      '^TestLevelAPolicyMeasurements$',
      '-count=1',
      '-timeout=4m',
      '-json',
    ],
    {
      cwd: root,
      env: { ...childEnv, GOPROXY: 'off', GOTOOLCHAIN: 'local', GOENV: 'off' },
      encoding: 'utf8',
      timeout: 255000,
      maxBuffer: 4 * 1024 * 1024,
    },
  );
}

export function isPreview(version) {
  if (
    typeof version !== 'string' ||
    version.length > 80 ||
    !/^2\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:rc\.[1-9]\d*|alpha(?:\.(?:0|[1-9]\d*))+))?$/u.test(
      version,
    )
  )
    throw new Error('level_a.incomplete');
  return version.includes('-alpha.');
}

export function requireQualification(version, report) {
  isPreview(version);
  if (
    report?.version !== version ||
    report.technical_pass !== true ||
    !Array.isArray(report.issues) ||
    report.issues.length !== 0
  )
    throw new Error('level_a.incomplete');
}

export async function collectLevelA(root, source, version, run, verify = false) {
  isPreview(version);
  const { manifest, bytes, parts } = await readCandidateParts(root);
  const temp = path.join(root, '.tmp');
  const policy = verify
    ? await readJSON(temp, policyFile)
    : policyReport(manifest, bytes, source, readPolicyRows(run()));
  const report = { version, ...evaluateLevelA(manifest, bytes, source, parts, policy) };
  if (verify) {
    if (!isDeepStrictEqual(report, await readJSON(temp, resultFile)))
      throw new Error('level_a.summary_changed');
    requireQualification(version, report);
  } else {
    await save(temp, policyFile, policy);
    await save(temp, resultFile, report);
  }
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const env = process.env;
    const mode = process.argv[2];
    assertHostedProcessorEnvironment(process.platform, env);
    if (
      env.GITHUB_JOB !== 'aggregate' ||
      env.GITHUB_WORKFLOW !== 'stage8-quality' ||
      !['measure', 'verify'].includes(mode) ||
      process.argv.length !== 3
    )
      throw new Error('level_a.scope');
    const root = process.cwd();
    const { version } = await readJSON(root, 'package.json');
    const source = {
      run: Number(env.GITHUB_RUN_ID),
      attempt: Number(env.GITHUB_RUN_ATTEMPT),
      revision: env.GITHUB_SHA,
    };
    const report = await collectLevelA(
      root,
      source,
      version,
      () => policyProcess(root, env),
      mode === 'verify',
    );
    if (mode === 'measure') {
      // Numeric previews still report every discrepancy. Only the strict
      // verification step can qualify a release receipt.
      await appendFile(
        env.GITHUB_OUTPUT,
        'strict=' + String(!isPreview(version) || report.technical_pass) + '\n',
      );
    } else {
      await appendFile(env.GITHUB_OUTPUT, 'artifact=' + qualityArtifactName(report) + '\n');
    }
    process.stdout.write(
      JSON.stringify({
        evaluation: report.evaluation,
        issues: report.issues.length,
        technical_pass: report.technical_pass,
        release_accepted: false,
      }) + '\n',
    );
  } catch (error) {
    process.stderr.write(
      (error?.message === 'level_a.incomplete'
        ? 'level_a.incomplete'
        : 'level_a.invalid_evidence') + '\n',
    );
    process.exitCode = 1;
  }
}
