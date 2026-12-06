import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  appendFile,
  link,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import process from 'node:process';

const repository = 'Ilia-Shakeri/Stackplore';
const host = 'github.com';
const commitPattern = /^[a-f0-9]{40}$/u;
const tagPattern = /^v\d{1,3}\.\d{1,3}\.\d{1,3}(?:-(?:alpha|beta|rc)\.\d{1,4}(?:\.\d{1,4})*)?$/u;

function requireState(condition, code) {
  if (!condition) throw new Error(`stage10_published.${code}`);
}

function run(tool, args, options, errorCode) {
  const result = spawnSync(tool, args, {
    encoding: 'utf8',
    timeout: 90_000,
    maxBuffer: 512 * 1024,
    ...options,
  });
  requireState(result.status === 0, errorCode);
  return result.stdout;
}

function api(path) {
  const output = run('gh', ['api', '--hostname', host, `repos/${repository}/${path}`], {}, 'api');
  return JSON.parse(output);
}

function assertTagCommit(tag, expected) {
  let object = api(`git/ref/tags/${encodeURIComponent(tag)}`).object;
  for (let depth = 0; object?.type === 'tag' && depth < 5; depth++) {
    requireState(commitPattern.test(object.sha ?? ''), 'tag_object');
    object = api(`git/tags/${object.sha}`).object;
  }
  requireState(object?.type === 'commit' && object.sha === expected, 'tag_commit');
}

function download(path, url, maximum) {
  run(
    'curl',
    [
      '--disable',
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
      '80',
      '--max-filesize',
      String(maximum),
      '--output',
      path,
      url,
    ],
    { env: { PATH: process.env.PATH, LANG: 'C.UTF-8' } },
    'download',
  );
}

async function assetDigest(path, expectedBytes) {
  const info = await lstat(path);
  requireState(info.isFile() && info.nlink === 1 && info.size === expectedBytes, 'asset_file');
  const hash = createHash('sha256');
  for await (const part of createReadStream(path)) hash.update(part);
  return hash.digest('hex');
}

async function readReceipt(path) {
  const info = await lstat(path);
  requireState(
    info.isFile() && info.nlink === 1 && info.size > 0 && info.size <= 64 * 1024,
    'receipt_file',
  );
  return JSON.parse(await readFile(path, 'utf8'));
}

function manifestDigests(contents) {
  const entries = new Map();
  for (const line of contents.trimEnd().split('\n')) {
    const match = /^([a-f0-9]{64}) {2}([a-zA-Z0-9_.-]+)$/u.exec(line);
    requireState(match && !entries.has(match[2]), 'manifest_format');
    entries.set(match[2], match[1]);
  }
  return entries;
}

function verifyProvenance(subject, bundle, sourceRef, commit, identity) {
  run(
    'gh',
    [
      'attestation',
      'verify',
      subject,
      '--hostname',
      host,
      '--repo',
      repository,
      '--bundle',
      bundle,
      '--cert-identity',
      identity,
      '--source-ref',
      sourceRef,
      '--source-digest',
      commit,
      '--predicate-type',
      'https://slsa.dev/provenance/v1',
      '--deny-self-hosted-runners',
    ],
    { stdio: 'ignore' },
    'provenance',
  );
}

function safeReason(error) {
  return /^stage10_published\.[a-z_]+$/u.test(error?.message)
    ? error.message
    : 'stage10_published.unavailable';
}

async function runnerTemporary() {
  const environment = process.env;
  requireState(
    environment.GITHUB_ACTIONS === 'true' &&
      environment.RUNNER_ENVIRONMENT === 'github-hosted' &&
      environment.GITHUB_REPOSITORY === repository &&
      environment.GITHUB_WORKFLOW === 'stage10-published-check' &&
      process.platform === 'linux' &&
      process.arch === 'x64' &&
      isAbsolute(environment.RUNNER_TEMP ?? ''),
    'hosted_only',
  );
  return realpath(environment.RUNNER_TEMP);
}

async function verifyPublished() {
  const environment = process.env;
  const temporary = await runnerTemporary();
  const output = join(temporary, 'stage10-published-linux-amd64.json');
  const { STAGE10_RELEASE_TAG: tag, STAGE10_EXPECTED_COMMIT: commit } = environment;
  const receipt = {
    schema_version: 1,
    repository,
    platform: 'linux/amd64',
    scope: 'published_archive_checksum_and_provenance',
    status: 'failed',
    checks: [],
  };
  let work;
  try {
    requireState(
      typeof tag === 'string' &&
        tag.length <= 64 &&
        tagPattern.test(tag) &&
        tag === tag.trim() &&
        typeof commit === 'string' &&
        commit.length === 40 &&
        commitPattern.test(commit) &&
        commitPattern.test(environment.GITHUB_SHA ?? '') &&
        /^[0-9]+$/u.test(environment.GITHUB_RUN_ID ?? '') &&
        /^[0-9]+$/u.test(environment.GITHUB_RUN_ATTEMPT ?? ''),
      'input',
    );
    receipt.tag = tag;
    receipt.expected_commit = commit;
    receipt.verifier_commit = environment.GITHUB_SHA;
    receipt.run_id = environment.GITHUB_RUN_ID;
    receipt.run_attempt = environment.GITHUB_RUN_ATTEMPT;
    const sourceRef = `refs/tags/${tag}`;
    const signer = `https://${host}/${repository}/.github/workflows/release.yml@${sourceRef}`;
    receipt.source_ref = sourceRef;
    receipt.signer = signer;
    assertTagCommit(tag, commit);
    receipt.checks.push('tag_commit');

    const release = api(`releases/tags/${encodeURIComponent(tag)}`);
    requireState(
      release.tag_name === tag &&
        release.draft === false &&
        release.prerelease === tag.includes('-') &&
        Number.isSafeInteger(release.id) &&
        release.id > 0 &&
        typeof release.published_at === 'string' &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u.test(release.published_at) &&
        Array.isArray(release.assets),
      'published_release',
    );
    receipt.release_id = release.id;
    receipt.published_at = release.published_at;
    receipt.prerelease = release.prerelease;
    const archiveName = `stackplore_${tag.slice(1)}_linux_amd64.tar.gz`;
    const databaseName = `stackplore_${tag.slice(1)}_postgres_image.tar.gz`;
    const manifestName = 'SHA256SUMS';
    const bundleName = 'provenance.sigstore.json';
    const runNative = environment.STAGE10_NATIVE === 'true';
    const releaseURL = `https://${host}/${repository}/releases/download/${tag}`;
    work = await mkdtemp(join(temporary, 'stackplore-stage10-published-'));
    const digests = {};
    for (const [name, maximum] of [
      [manifestName, 64 * 1024],
      [bundleName, 4 * 1024 * 1024],
      [archiveName, 200 * 1024 * 1024],
      ...(runNative ? [[databaseName, 300 * 1024 * 1024]] : []),
    ]) {
      const matches = release.assets.filter((asset) => asset.name === name);
      const asset = matches[0];
      const url = `${releaseURL}/${name}`;
      requireState(
        matches.length === 1 &&
          asset.browser_download_url === url &&
          Number.isSafeInteger(asset.size) &&
          asset.size > 0 &&
          asset.size <= maximum,
        'asset_metadata',
      );
      const path = join(work, name);
      download(path, url, asset.size);
      digests[name] = await assetDigest(path, asset.size);
    }
    receipt.checks.push('published_download');

    const bundle = join(work, bundleName);
    const manifest = join(work, manifestName);
    verifyProvenance(manifest, bundle, sourceRef, commit, signer);
    receipt.checks.push('manifest_provenance');
    const checksums = manifestDigests(await readFile(manifest, 'utf8'));
    requireState(checksums.get(archiveName) === digests[archiveName], 'archive_checksum');
    receipt.checks.push('archive_checksum');
    verifyProvenance(join(work, archiveName), bundle, sourceRef, commit, signer);
    receipt.checks.push('archive_provenance');
    if (runNative) {
      requireState(checksums.get(databaseName) === digests[databaseName], 'database_checksum');
      receipt.checks.push('database_checksum');
      verifyProvenance(join(work, databaseName), bundle, sourceRef, commit, signer);
      receipt.checks.push('database_provenance');
    }
    assertTagCommit(tag, commit);
    receipt.checks.push('tag_commit_after_download');
    if (runNative) {
      requireState(isAbsolute(environment.GITHUB_OUTPUT ?? ''), 'output_file');
      const staging = join(temporary, 'stackplore-release');
      await mkdir(staging, { mode: 0o700 });
      for (const name of [archiveName, databaseName]) {
        await link(join(work, name), join(staging, name));
      }
      await appendFile(
        environment.GITHUB_OUTPUT,
        `expected_commit=${commit}\ndatabase_file=${databaseName}\ndatabase_image=stackplore-postgres:${tag.slice(1)}\n`,
      );
    }
    receipt.asset_digests = digests;
    receipt.status = 'passed';
  } catch (error) {
    receipt.failure_code = safeReason(error);
  } finally {
    if (work) {
      try {
        requireState(
          /^stackplore-stage10-published-[a-zA-Z0-9]+$/u.test(relative(temporary, work)),
          'cleanup_path',
        );
        await rm(work, { recursive: true });
      } catch (error) {
        receipt.status = 'failed';
        receipt.failure_code ??= safeReason(error);
      }
    }
    receipt.checked_at = new Date().toISOString();
    await writeFile(output, `${JSON.stringify(receipt, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  }
  requireState(receipt.status === 'passed', 'verification_failed');
}

async function recordNativeAttempt() {
  const environment = process.env;
  const temporary = await runnerTemporary();
  const receipt = {
    schema_version: 1,
    scope: 'published_linux_amd64_native_smoke',
    status: 'failed',
    stages: {},
  };
  try {
    requireState(
      commitPattern.test(environment.GITHUB_SHA ?? '') &&
        /^[0-9]+$/u.test(environment.GITHUB_RUN_ID ?? '') &&
        /^[0-9]+$/u.test(environment.GITHUB_RUN_ATTEMPT ?? ''),
      'native_verifier',
    );
    receipt.verifier_commit = environment.GITHUB_SHA;
    receipt.run_id = environment.GITHUB_RUN_ID;
    receipt.run_attempt = environment.GITHUB_RUN_ATTEMPT;
    const stages = [
      ['published_verification', environment.ARCHIVE_OUTCOME],
      ['source_checkout', environment.CHECKOUT_OUTCOME],
      ['database_image_load', environment.LOAD_OUTCOME],
      ['database_fixture_start', environment.START_OUTCOME],
      ['native_smoke', environment.SMOKE_OUTCOME],
      ['database_fixture_stop', environment.STOP_OUTCOME],
    ];
    for (const [name, outcome] of stages) {
      receipt.stages[name] = ['success', 'failure', 'cancelled', 'skipped'].includes(outcome)
        ? outcome
        : 'unavailable';
    }
    const verified = await readReceipt(join(temporary, 'stage10-published-linux-amd64.json'));
    requireState(
      verified.verifier_commit === receipt.verifier_commit &&
        verified.run_id === receipt.run_id &&
        verified.run_attempt === receipt.run_attempt,
      'native_verifier',
    );
    receipt.tag = verified.tag;
    receipt.expected_commit = verified.expected_commit;
    requireState(verified.status === 'passed', 'native_prerequisite');
    receipt.asset_digests = verified.asset_digests;
    requireState(
      Object.values(receipt.stages).every((value) => value === 'success'),
      'native_job',
    );
    const smoke = await readReceipt(join(temporary, 'stackplore-release', 'native-smoke.json'));
    requireState(
      smoke.schema === 1 &&
        smoke.revision === verified.expected_commit &&
        smoke.version === verified.tag.slice(1) &&
        smoke.platform === 'linux/amd64' &&
        smoke.archive === `stackplore_${smoke.version}_linux_amd64.tar.gz` &&
        Array.isArray(smoke.modes) &&
        smoke.modes.length === 2,
      'native_smoke_receipt',
    );
    for (const mode of ['guest', 'normal']) {
      const matches = smoke.modes.filter((value) => value.mode === mode);
      requireState(
        matches.length === 1 &&
          matches[0].gracefulShutdown === true &&
          matches[0].disposableDatabaseRemoved === true,
        'native_smoke_mode',
      );
    }
    receipt.modes = ['guest', 'normal'];
    receipt.status = 'passed';
  } catch (error) {
    receipt.failure_code = safeReason(error);
  } finally {
    receipt.checked_at = new Date().toISOString();
    await writeFile(
      join(temporary, 'stage10-published-native-smoke.json'),
      `${JSON.stringify(receipt, null, 2)}\n`,
      { flag: 'wx', mode: 0o600 },
    );
  }
  requireState(receipt.status === 'passed', 'native_attempt_failed');
}

try {
  if (process.argv.length === 2) await verifyPublished();
  else if (process.argv.length === 3 && process.argv[2] === 'native-receipt')
    await recordNativeAttempt();
  else throw new Error('stage10_published.input');
} catch (error) {
  process.stderr.write(`${safeReason(error)}\n`);
  process.exitCode = 1;
}
