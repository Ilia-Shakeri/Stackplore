import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { isLegalMaterialName } from './legal-file-name.mjs';
import { releaseNotes } from './release-notes.mjs';
import {
  qualityArtifactName,
  readAcceptance,
  verifyAcceptanceRuns,
} from './release-acceptance.mjs';
import { writeTestCandidate } from './corpus-test-fixture.mjs';
import {
  checkDatabaseImageMetadata,
  checkDatabasePin,
  checkDatabaseScanIdentity,
  checkDatabaseSbomIdentity,
  checkReleaseScan,
  createDatabaseImageMetadata,
} from './release-scan.mjs';

const script = path.join(import.meta.dirname, 'release.mjs');
const checkpointVersions = ['2.0.0-alpha.1', '2.0.0-beta.2', '2.0.0-rc.3', '2.0.0'];
const evidenceSource = 'a'.repeat(40);
const pilotReport = 'Synthetic report for a disposable test only.';
async function candidateEvidence(root, version, reviewed = false) {
  const large = version.startsWith('3.');
  const pairs = large ? 200 : 60;
  const attacks = large ? 1000 : 200;
  const { manifest } = await writeTestCandidate(root, { pairs, attacks, reviewed });
  const evaluation = {
    scenarios_passed: pairs,
    attacks_passed: attacks,
    citations: pairs,
    valid_authorized_citations: pairs,
  };
  const scores = { grounding: { passed: 171, total: 180 }, abstention: { passed: 20, total: 20 } };
  const proof = {
    schema_version: 1,
    version,
    corpus_sha256: manifest.sha256,
    tested_revision: evidenceSource,
    runs: { quality: 21, workload: 22, recovery: 23 },
    evaluation: { en: evaluation, fa: { ...evaluation } },
    scores: reviewed ? { en: scores, fa: globalThis.structuredClone(scores) } : null,
    pilot: reviewed
      ? {
          installations: 2,
          days: 14,
          report_sha256: createHash('sha256').update(pilotReport).digest('hex'),
          outcome: 'passed',
        }
      : null,
  };
  const directory = path.join(root, 'docs/release-acceptance');
  await mkdir(directory, { recursive: true });
  if (reviewed) await writeFile(path.join(directory, version + '-pilot.md'), pilotReport);
  const save = (data) => writeFile(path.join(directory, version + '.json'), JSON.stringify(data));
  await save(proof);
  return { proof, save };
}

const qualityArtifacts = 'actions/runs/21/artifacts?per_page=100';
function qualityReport(receipt, attempt = 1) {
  return {
    version: receipt.version,
    source_revision: receipt.tested_revision,
    corpus_sha256: receipt.corpus_sha256,
    run_id: receipt.runs.quality,
    run_attempt: attempt,
    evaluation: receipt.evaluation,
  };
}

function evidenceResponses(version, receipt) {
  const source = evidenceSource;
  const success = { status: 'completed', conclusion: 'success' };
  const replies = {
    [`compare/${source}...${'1'.repeat(40)}?per_page=1`]: {
      status: 'ahead',
      merge_base_commit: { sha: source },
      files: [{ filename: `docs/release-acceptance/${version}.json`, status: 'added' }],
    },
  };
  const measure = 'Measure real application load or one-hour read and interface soak';
  for (const [id, workflow, steps] of [
    [
      21,
      'stage8-quality.yml',
      {
        aggregate: [
          'Verify release scenarios, attacks and authorized citations',
          ...(receipt ? ['Bind qualified results to this attempt'] : []),
        ],
      },
    ],
    [
      22,
      'stage9-workload.yml',
      { 'real-application (load)': [measure], 'real-application (soak)': [measure] },
    ],
    [
      23,
      'release.yml',
      {
        package: [
          'Execute extracted Linux amd64 archive against disposable PostgreSQL',
          'Rehearse native upgrade and rollback from published 1.0.3',
        ],
      },
    ],
  ]) {
    replies[`actions/runs/${id}`] = {
      id,
      head_sha: source,
      path: '.github/workflows/' + workflow,
      event: 'workflow_dispatch',
      run_attempt: 1,
      ...success,
    };
    const jobs = Object.entries(steps).map(([name, labels]) => ({
      name,
      head_sha: source,
      run_id: id,
      ...success,
      steps: labels.map((name) => ({ name, ...success })),
    }));
    replies[`actions/runs/${id}/attempts/1/jobs?per_page=100`] = { total_count: jobs.length, jobs };
  }
  if (receipt) {
    replies[qualityArtifacts] = {
      total_count: 1,
      artifacts: [
        {
          id: 101,
          name: qualityArtifactName(qualityReport(receipt)),
          size_in_bytes: 4096,
          expired: false,
          workflow_run: { id: 21, head_sha: source },
        },
      ],
    };
  }
  return replies;
}

test('published notes pin repository document links to the exact source revision', () => {
  const revision = 'a'.repeat(40);
  const changelog =
    '# Changes\n\n## [1.2.3] - date\n\n[Receipt](docs/evidence/1.2.3/README.md#scope) and [Runbook](./docs/operations/release.md). [External](https://example.org/page)\n\n## [1.2.2] - old\nEarlier text';
  const notes = releaseNotes(changelog, '1.2.3', 'example/project', revision);
  assert.ok(
    notes.includes(
      `](https://github.com/example/project/blob/${revision}/docs/evidence/1.2.3/README.md#scope)`,
    ),
  );
  assert.ok(
    notes.includes(
      `](https://github.com/example/project/blob/${revision}/docs/operations/release.md)`,
    ),
  );
  assert.ok(notes.includes('](https://example.org/page)'));
  assert.ok(!notes.includes('Earlier text'));
  assert.throws(() => releaseNotes(changelog, '1.2.4', 'example/project', revision), /missing/);
});

test('checkpoint notes select the exact prerelease section and immutable source links', () => {
  const revision = 'b'.repeat(40);
  const changelog = checkpointVersions
    .map((version) => `## [${version}]\n\n${version} [Scope](docs/v2/scope.md).\n`)
    .join('\n');
  for (const version of checkpointVersions) {
    const notes = releaseNotes(changelog, version, 'example/project', revision);
    assert.ok(notes.startsWith(`## [${version}]\n`));
    assert.equal((notes.match(/^## \[/gmu) ?? []).length, 1);
    assert.ok(
      notes.includes(`https://github.com/example/project/blob/${revision}/docs/v2/scope.md`),
    );
  }
});

test('legal inventory retains notices and excludes similarly named source files', () => {
  for (const name of ['LICENSE', 'LICENCE', 'COPYING', 'NOTICE.txt', 'OFL.txt', 'LICENSE-MIT']) {
    assert.equal(isLegalMaterialName(name), true, name);
  }
  for (const name of [
    'copyright.mjs',
    'copyright.cjs',
    'copyright.jsx',
    'copyright.mts',
    'copyright.cts',
    'copyright.tsx',
    'license.json',
    'notice.css',
    'patents.go',
    'ofl.wasm',
    'index.js',
  ]) {
    assert.equal(isLegalMaterialName(name), false, name);
  }
});

const fixture = async (context, { version = '1.2.3' } = {}) => {
  const root = await mkdtemp(path.join(tmpdir(), 'stackplore-release-test-'));
  context.after(() => {
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.match(path.basename(root), /^stackplore-release-test-[a-z0-9]+$/iu);
    return rm(root, { recursive: true, force: true });
  });
  await writeFile(path.join(root, 'package.json'), JSON.stringify({ version }));
  await mkdir(path.join(root, 'deploy'));
  await writeFile(
    path.join(root, 'deploy/postgres-image.json'),
    JSON.stringify({ ...databasePin, runtime_image: `stackplore-postgres:${version}` }),
  );
  const directory = path.join(root, 'stackplore-release');
  await mkdir(directory);
  const run = (command, extra = {}, hook) =>
    spawnSync(
      process.execPath,
      [...(hook ? ['--import', pathToFileURL(hook).href] : []), script, command],
      {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          RUNNER_TEMP: root,
          GITHUB_REPOSITORY: 'example/project',
          GITHUB_SHA: '1'.repeat(40),
          GITHUB_REF_TYPE: 'branch',
          GITHUB_REF_NAME: 'main',
          GH_TOKEN: '',
          ...extra,
        },
      },
    );
  return { root, directory, run };
};

test('checksums hash payloads and exclude signature bundles and the manifest itself', async (context) => {
  const { directory, run } = await fixture(context);
  await writeFile(path.join(directory, 'payload.tar.gz'), 'release payload');
  await writeFile(path.join(directory, 'provenance.sigstore.json'), 'bundle');
  await writeFile(path.join(directory, 'SHA256SUMS'), 'old manifest');
  const result = run('checksums');
  assert.equal(result.status, 0, result.stderr);
  const expected = `${createHash('sha256').update('release payload').digest('hex')}  payload.tar.gz\n`;
  assert.equal(await readFile(path.join(directory, 'SHA256SUMS'), 'utf8'), expected);
  assert.equal(run('checksums').status, 0);
  assert.equal(await readFile(path.join(directory, 'SHA256SUMS'), 'utf8'), expected);
});

test('an unexpected directory prevents checksum publication', async (context) => {
  const { directory, run } = await fixture(context);
  await mkdir(path.join(directory, 'unexpected'));
  const result = run('checksums');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unexpected release artifact/);
});

test('branch and mismatched tags fail before any publication API request', async (context) => {
  const { run } = await fixture(context);
  for (const extra of [{}, { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.4' }]) {
    const result = run('publish', extra);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /matching version tag/);
  }
});

test('matching tag refuses an incomplete artifact set before calling the API', async (context) => {
  const { run } = await fixture(context);
  const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /required release artifact is missing/);
});

test('v2 beta, release candidates and stable publication require corpus evidence before network', async (context) => {
  for (const version of ['2.0.0-beta.1', '2.0.0-rc.1', '2.0.0', '2.1.0', '2.0.0-preview.1']) {
    const { root, run } = await fixture(context, { version });
    const hook = path.join(root, 'no-network.mjs');
    await writeFile(hook, "globalThis.fetch = () => { throw new Error('unexpected_network'); };\n");
    for (const command of ['check-ci', 'publish']) {
      const result = run(command, { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: `v${version}` }, hook);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /corpus invalid: manifest_read/u);
      assert.doesNotMatch(result.stderr, /unexpected_network/u);
    }
    await mkdir(path.join(root, 'tests/fixtures/assistant/release'), { recursive: true });
    for (const name of ['corpus.manifest.json', 'corpus.seed.json']) {
      await writeFile(
        path.join(root, 'tests/fixtures/assistant/release', name),
        await readFile(path.join(import.meta.dirname, '../tests/fixtures/assistant', name)),
      );
    }
    const seeded = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: `v${version}` }, hook);
    assert.notEqual(seeded.status, 0);
    assert.match(seeded.stderr, /corpus invalid: release_status/u);
    assert.doesNotMatch(seeded.stderr, /unexpected_network/u);
  }
});

test('the public Level A corpus alone cannot authorize either release command', async (context) => {
  const version = '2.0.0-rc.1';
  const { root, run } = await fixture(context, { version });
  const target = 'tests/fixtures/assistant/release';
  await mkdir(path.join(root, target), { recursive: true });
  for (const name of ['corpus.manifest.json', 'corpus.candidate.json']) {
    await writeFile(
      path.join(root, target, name),
      await readFile(path.join(import.meta.dirname, '..', target, name)),
    );
  }
  const hook = path.join(root, 'no-network.mjs');
  await writeFile(hook, "globalThis.fetch = () => { throw new Error('unexpected_network'); };\n");
  for (const command of ['check-ci', 'publish']) {
    const result = run(command, { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v' + version }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Release evidence invalid: receipt_read/u);
    assert.doesNotMatch(result.stderr, /unexpected_network/u);
  }
});

test('only numeric alphas may omit the corpus at both 2.x and 3.x release boundaries', async (context) => {
  for (const version of [
    '3.0.0',
    '3.0.0-rc.1',
    '3.1.0-alpha.preview',
    '2.0.0-alpha.8.bad',
    '3.0.0-alpha.01',
    '03.0.0',
    '4.0.0-alpha.1',
  ]) {
    const { run } = await fixture(context, { version });
    for (const command of ['check-ci', 'publish']) {
      const result = run(command, { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v' + version });
      assert.notEqual(result.status, 0);
      assert.match(
        result.stderr,
        /corpus invalid: manifest_read|Release evidence invalid: version/u,
      );
    }
  }
  const version = '3.0.0-alpha.1';
  const { run, hook } = await verificationFixture(context, { version });
  const result = run('check-ci', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v' + version }, hook);
  assert.equal(result.status, 0, result.stderr);
});

test('both release commands reject absent or mismatched results before network', async (context) => {
  const version = '2.5.0';
  const { root, run } = await fixture(context, { version });
  const { proof, save } = await candidateEvidence(root, version);
  const tag = { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v' + version };
  await rm(path.join(root, 'docs/release-acceptance', version + '.json'));
  for (const command of ['check-ci', 'publish'])
    assert.match(run(command, tag).stderr, /receipt_read/u);
  for (const [reason, change] of [
    ['identity', (p) => (p.version = '2.5.1')],
    ['identity', (p) => (p.corpus_sha256 = '0'.repeat(64))],
    ['incomplete_evaluation', (p) => p.evaluation.fa.attacks_passed--],
    ['incomplete_evaluation', (p) => p.evaluation.en.scenarios_passed++],
    ['citations', (p) => p.evaluation.fa.valid_authorized_citations--],
    [
      'citations',
      (p) => (p.evaluation.fa.citations = p.evaluation.fa.valid_authorized_citations = 59),
    ],
    [
      'citations',
      (p) => (p.evaluation.en.citations = p.evaluation.en.valid_authorized_citations = 0),
    ],
    ['run_ids', (p) => (p.runs.recovery = p.runs.workload)],
    ['level_a_scope', (p) => (p.pilot = true)],
    ['shape', (p) => (p.extra = true)],
  ]) {
    const next = globalThis.structuredClone(proof);
    change(next);
    await save(next);
    await assert.rejects(readAcceptance(root, version), new RegExp(reason));
  }
});

test('release proof binds every successful step to the tested source and one additional receipt', async (context) => {
  const version = '2.0.0';
  const { root } = await fixture(context, { version });
  const { proof: receipt } = await candidateEvidence(root, version);
  const proof = await readAcceptance(root, version);
  const key = (id) => `actions/runs/${id}/attempts/1/jobs?per_page=100`;
  for (const [reason, change] of [
    ['source_changed', (r) => Object.values(r)[0].files.push({ filename: 'package.json' })],
    ['source_changed', (r) => (Object.values(r)[0].status = 'diverged')],
    ['workflow', (r) => (r['actions/runs/21'].head_sha = 'c'.repeat(40))],
    ['workflow', (r) => (r['actions/runs/21'].path = '.github/workflows/ci.yml')],
    ['workflow', (r) => (r['actions/runs/22'].conclusion = 'failure')],
    ['jobs', (r) => r[key(22)].jobs.pop()],
    ['job', (r) => (r[key(22)].jobs[1].name = 'real-application (load)')],
    ['step', (r) => (r[key(23)].jobs[0].steps[1].conclusion = 'skipped')],
    ['step', (r) => (r[key(21)].jobs[0].steps[0].name = 'Development seed only')],
    ['step', (r) => (r[key(21)].jobs[0].steps[1].conclusion = 'skipped')],
  ]) {
    const responses = evidenceResponses(version, receipt);
    change(responses);
    await assert.rejects(
      verifyAcceptanceRuns(proof, '1'.repeat(40), async (key) => responses[key]),
      new RegExp(reason),
    );
  }
});

test('Level A binds both languages and the exact quality attempt to one live artifact', async (context) => {
  const version = '2.0.0-rc.1';
  const { root } = await fixture(context, { version });
  const { proof: receipt, save } = await candidateEvidence(root, version);
  const proof = await readAcceptance(root, version);
  const report = qualityReport(receipt);
  const expected = qualityArtifactName(report);
  assert.match(expected, /^stage8-qualified-1-[a-f0-9]{64}$/u);
  const reordered = Object.fromEntries(Object.entries(report.evaluation.fa).reverse());
  assert.equal(
    qualityArtifactName({ ...report, evaluation: { fa: reordered, en: report.evaluation.en } }),
    expected,
  );
  const verify = (replies, checked = proof) =>
    verifyAcceptanceRuns(checked, '1'.repeat(40), async (key) => replies[key]);
  const original = evidenceResponses(version, receipt);
  await verify(original);
  for (const patch of [
    { version: '2.0.0' },
    { corpus_sha256: 'e'.repeat(64) },
    { source_revision: 'f'.repeat(40) },
    { run_id: 24 },
    { run_attempt: 2 },
  ]) {
    assert.notEqual(qualityArtifactName({ ...report, ...patch }), expected);
  }
  for (const locale of ['en', 'fa']) {
    const changed = globalThis.structuredClone(receipt);
    changed.evaluation[locale].citations++;
    changed.evaluation[locale].valid_authorized_citations++;
    await save(changed);
    await assert.rejects(
      verify(original, await readAcceptance(root, version)),
      /quality_artifact/u,
    );
  }
  for (const change of [
    (listing) => (listing.total_count = 2),
    (listing) => {
      listing.artifacts = [];
      listing.total_count = 0;
    },
    (listing) => (listing.artifacts[0].expired = true),
    (listing) => (listing.artifacts[0].size_in_bytes = 0),
    (listing) => (listing.artifacts[0].workflow_run.id = 24),
    (listing) => (listing.artifacts[0].workflow_run.head_sha = 'f'.repeat(40)),
    (listing) => (listing.artifacts[0].name = 'stage8-technical-results'),
    (listing) => (listing.artifacts[0].name = qualityArtifactName(qualityReport(receipt, 2))),
    (listing) => {
      listing.artifacts.push({ ...listing.artifacts[0], id: 102 });
      listing.total_count++;
    },
  ]) {
    const replies = globalThis.structuredClone(original);
    change(replies[qualityArtifacts]);
    await assert.rejects(verify(replies), /quality_artifact/u);
  }
  const rerun = globalThis.structuredClone(original);
  rerun['actions/runs/21'].run_attempt = 2;
  rerun['actions/runs/21/attempts/2/jobs?per_page=100'] =
    rerun['actions/runs/21/attempts/1/jobs?per_page=100'];
  await assert.rejects(verify(rerun), /quality_artifact/u);
  rerun[qualityArtifacts].artifacts.push({
    ...rerun[qualityArtifacts].artifacts[0],
    id: 103,
    name: qualityArtifactName(qualityReport(receipt, 2)),
  });
  rerun[qualityArtifacts].total_count++;
  await verify(rerun);
});

test('3.x stable requires a reviewed holdout, qualifying scores in each language and the pilot report', async (context) => {
  const version = '3.0.0';
  const { root, run, hook } = await verificationFixture(context, { version });
  const tag = { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v' + version };
  await candidateEvidence(root, version);
  for (const command of ['check-ci', 'publish'])
    assert.match(run(command, tag, hook).stderr, /release_review_pending/u);
  const { proof, save } = await candidateEvidence(root, version, true);
  for (const [reason, change] of [
    ['shape', (p) => (p.pilot = null)],
    ['pilot', (p) => (p.pilot.installations = 0)],
    ['pilot_report', (p) => (p.pilot.report_sha256 = '0'.repeat(64))],
    ['review_scores', (p) => (p.scores.en.grounding.passed = 170)],
    ['review_scores', (p) => (p.scores.fa.grounding = { passed: 1, total: 1 })],
    ['review_scores', (p) => (p.scores.fa.abstention.passed = 18)],
    ['review_scores', (p) => (p.scores.fa.abstention.total = 0)],
  ]) {
    const next = globalThis.structuredClone(proof);
    change(next);
    await save(next);
    await assert.rejects(readAcceptance(root, version), new RegExp(reason));
  }
  await save(proof);
  const result = run('check-ci', tag, hook);
  assert.equal(result.status, 0, result.stderr);
});

test('numeric alpha checkpoints keep technical publication gates without claiming corpus acceptance', async (context) => {
  const { run } = await fixture(context, { version: '2.0.0-alpha.8' });
  const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v2.0.0-alpha.8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /required release artifact is missing/u);
  assert.doesNotMatch(result.stderr, /corpus invalid/u);
});

test('metadata records exact source and supported build targets without credentials', async (context) => {
  const { directory, run } = await fixture(context);
  const result = run('metadata', { GH_TOKEN: 'fixture-value-never-recorded' });
  assert.equal(result.status, 0, result.stderr);
  const raw = await readFile(path.join(directory, 'release.json'), 'utf8');
  const metadata = JSON.parse(raw);
  assert.equal(metadata.revision, '1'.repeat(40));
  assert.equal(metadata.version, '1.2.3');
  assert.equal(metadata.targets.length, 5);
  assert.equal(metadata.images.length, 2);
  assert.equal(metadata.images[1].archive, 'stackplore_1.2.3_postgres_image.tar.gz');
  assert.equal(metadata.images[1].image, databasePin.runtime_image);
  assert.doesNotMatch(raw, /fixture-value-never-recorded/);
});

test('checkpoint versions traverse the actual manifest checker and reject a stable-image mismatch', async (context) => {
  const source = await readFile(path.join(import.meta.dirname, 'check-version.mjs'), 'utf8');
  for (const version of checkpointVersions) {
    const { root } = await fixture(context, { version });
    await Promise.all(
      [
        'scripts',
        'apps/api/internal/config',
        'apps/web',
        'packages/ui',
        'packages/api-client',
        'contracts',
        'deploy/helm/stackplore',
      ].map((directory) => mkdir(path.join(root, directory), { recursive: true })),
    );
    await Promise.all([
      writeFile(path.join(root, 'scripts/check-version.mjs'), source),
      writeFile(
        path.join(root, 'apps/api/internal/config/audit_policy.go'),
        `package config\nconst ApplicationVersion = "${version}"\n`,
      ),
      ...['apps/web', 'packages/ui', 'packages/api-client'].map((directory) =>
        writeFile(path.join(root, directory, 'package.json'), JSON.stringify({ version })),
      ),
      writeFile(path.join(root, 'contracts/openapi.yaml'), `info:\n  version: ${version}\n`),
      writeFile(
        path.join(root, 'deploy/helm/stackplore/Chart.yaml'),
        `version: ${version}\nappVersion: '${version}'\n`,
      ),
      writeFile(
        path.join(root, 'deploy/helm/stackplore/values.yaml'),
        `api:\n  image:\n    tag: '${version}'\n`,
      ),
      writeFile(path.join(root, 'CHANGELOG.md'), `## [${version}]\n`),
    ]);
    const run = () =>
      spawnSync(process.execPath, ['scripts/check-version.mjs'], {
        cwd: root,
        encoding: 'utf8',
        timeout: 10_000,
        windowsHide: true,
      });
    const accepted = run();
    assert.equal(accepted.status, 0, `${version}: ${accepted.stderr}`);
    if (version.includes('-')) {
      await writeFile(
        path.join(root, 'deploy/postgres-image.json'),
        JSON.stringify({ ...databasePin, runtime_image: 'stackplore-postgres:2.0.0' }),
      );
      const mismatch = run();
      assert.notEqual(mismatch.status, 0);
      assert.match(mismatch.stderr, /Database runtime image version drift/u);
    }
  }
});

const verificationFixture = async (
  context,
  { moved = false, missing = false, version = '1.2.3', listing } = {},
) => {
  const fixtureData = await fixture(context, { version });
  const jobs = [
    'code',
    'deploy',
    'compose-install',
    'helm-install',
    'docker-provider',
    ...(missing ? [] : ['kubernetes-provider']),
    'processor-tool',
    'processor-runtime',
  ].map((name) => ({ name, status: 'completed', conclusion: 'success' }));
  const jobListing = listing ?? { total_count: jobs.length, jobs };
  const hook = path.join(fixtureData.root, 'mock-github.mjs');
  const receipt =
    version.startsWith('2.') && !version.includes('-alpha.')
      ? (await candidateEvidence(fixtureData.root, version)).proof
      : undefined;
  await writeFile(
    hook,
    `
    import assert from 'node:assert/strict';
    globalThis.fetch = async (url) => {
      const replies = ${JSON.stringify(evidenceResponses(version, receipt))};
      const key = url.replace('https://api.github.com/repos/example/project/','');
      if (Object.hasOwn(replies,key)) return Response.json(replies[key]);
      const path = new URL(url).pathname;
      let result;
      if (path.endsWith('/git/ref/tags/v${version}')) result = {object:{type:'tag',sha:'2'.repeat(40)}};
      else if (path.endsWith('/git/tags/'+'2'.repeat(40))) result = {object:{type:'commit',sha:'${moved ? '3' : '1'}'.repeat(40)}};
      else if (path.endsWith('/actions/workflows/ci.yml/runs')) result = {workflow_runs:[
        {id:4,head_sha:'1'.repeat(40),head_branch:'main',status:'completed',conclusion:'success'},
        {id:5,head_sha:'1'.repeat(40),head_branch:'v${version}',status:'completed',conclusion:'success',html_url:'https://github.com/example/project/actions/runs/5'}
      ]};
      else {
        assert.ok(path.endsWith('/actions/runs/5/jobs'), 'must use exact tag run');
        result = ${JSON.stringify(jobListing)};
      }
      return new Response(JSON.stringify(result),{status:200,headers:{'Content-Type':'application/json'}});
    };
  `,
  );
  return { ...fixtureData, hook };
};

test('annotated matching tag requires its own complete successful verification run', async (context) => {
  const { run, hook } = await verificationFixture(context);
  const result = run('check-ci', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /actions\/runs\/5/);
});

test('moved annotated tag and missing exact-tag provider check keep publication closed', async (context) => {
  for (const options of [{ moved: true }, { missing: true }]) {
    const { run, hook } = await verificationFixture(context, options);
    const result = run('check-ci', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, options.moved ? /no longer identifies/ : /required exact-tag/);
  }
});

test('current checkpoint accepts exactly eight unique completed successful jobs', async (context) => {
  const version = '2.0.0-alpha.4';
  const complete = () => ({
    total_count: 8,
    jobs: [
      'processor-tool',
      'kubernetes-provider',
      'docker-provider',
      'helm-install',
      'compose-install',
      'deploy',
      'code',
      'processor-runtime',
    ].map((name) => ({ name, status: 'completed', conclusion: 'success' })),
  });
  const cases = [
    ['complete-reordered', true, () => {}],
    [
      'missing-processor-runtime',
      false,
      (listing) => {
        listing.jobs.pop();
        listing.total_count--;
      },
    ],
    [
      'skipped-processor-runtime',
      false,
      (listing) => {
        listing.jobs.at(-1).conclusion = 'skipped';
      },
    ],
    [
      'failed-processor-runtime',
      false,
      (listing) => {
        listing.jobs.at(-1).conclusion = 'failure';
      },
    ],
    [
      'incomplete-processor-runtime',
      false,
      (listing) => {
        listing.jobs.at(-1).status = 'in_progress';
      },
    ],
    [
      'missing-processor-tool',
      false,
      (listing) => {
        listing.jobs.shift();
        listing.total_count--;
      },
    ],
    [
      'duplicate-name',
      false,
      (listing) => {
        listing.jobs[1].name = 'processor-tool';
      },
    ],
    [
      'extra-job',
      false,
      (listing) => {
        listing.jobs.push({ name: 'unreviewed', status: 'completed', conclusion: 'success' });
        listing.total_count++;
      },
    ],
    [
      'unlisted-extra',
      false,
      (listing) => {
        listing.total_count++;
      },
    ],
    [
      'skipped-processor-tool',
      false,
      (listing) => {
        listing.jobs[0].conclusion = 'skipped';
      },
    ],
    [
      'failed-processor-tool',
      false,
      (listing) => {
        listing.jobs[0].conclusion = 'failure';
      },
    ],
    [
      'incomplete-processor-tool',
      false,
      (listing) => {
        listing.jobs[0].status = 'in_progress';
      },
    ],
    [
      'missing-status',
      false,
      (listing) => {
        delete listing.jobs[0].status;
      },
    ],
    [
      'wrong-case',
      false,
      (listing) => {
        listing.jobs[0].name = 'Processor-tool';
      },
    ],
    [
      'missing-total',
      false,
      (listing) => {
        delete listing.total_count;
      },
    ],
    [
      'string-total',
      false,
      (listing) => {
        listing.total_count = '8';
      },
    ],
  ];
  for (const [name, accepted, mutate] of cases) {
    await context.test(name, async (context) => {
      const listing = complete();
      mutate(listing);
      const { run, hook } = await verificationFixture(context, { version, listing });
      const result = run(
        'check-ci',
        { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: `v${version}` },
        hook,
      );
      if (accepted) {
        assert.equal(result.status, 0, result.stderr);
      } else {
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, /required exact-tag verification job did not pass/u);
      }
    });
  }
});

test('native archive smoke refuses unsupported platform or absent owned storage before I/O', () => {
  const result = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, 'release-smoke.mjs')],
    {
      encoding: 'utf8',
      env: { ...process.env, RUNNER_TEMP: '' },
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /requires Linux amd64|requires owned runner temporary storage/);
});

test('native and image scan gates require all shipped binaries, OS inventory and Go SBOM packages', () => {
  const packages = {
    packages: [
      {
        externalRefs: [
          { referenceType: 'purl', referenceLocator: 'pkg:golang/example.org/module@v1.0.0' },
        ],
      },
    ],
  };
  const result = (extension = '') =>
    ['server', 'storage', 'operator'].map((name) => ({
      Class: 'lang-pkgs',
      Type: 'gobinary',
      Target: `usr/local/bin/stackplore-${name}${extension} (gobinary)`,
    }));
  assert.doesNotThrow(() => checkReleaseScan({ Results: result() }, packages));
  assert.doesNotThrow(() =>
    checkReleaseScan({ Results: result('.exe') }, packages, { extension: '.exe' }),
  );
  assert.doesNotThrow(() =>
    checkReleaseScan({ Results: [result()[0], { Class: 'os-pkgs', Type: 'alpine' }] }, packages, {
      image: true,
    }),
  );
  for (const Results of [[], result().slice(0, 2)])
    assert.throws(() => checkReleaseScan({ Results }, packages), /every shipped Go executable/);
  assert.throws(
    () =>
      checkReleaseScan({ Results: [{ Class: 'os-pkgs', Type: 'alpine' }] }, packages, {
        image: true,
      }),
    /every shipped Go executable/,
  );
  assert.throws(
    () => checkReleaseScan({ Results: result() }, packages, { image: true }),
    /operating-system package/,
  );
  assert.throws(
    () => checkReleaseScan({ Results: result() }, { packages: [] }),
    /Go module package URLs/,
  );
  assert.throws(
    () =>
      checkReleaseScan(
        { Results: [...result(), { Vulnerabilities: [{ Severity: 'HIGH' }] }] },
        packages,
      ),
    /blocking vulnerability/,
  );
});

const databasePin = {
  schema_version: 1,
  image: `postgres:17.11-alpine@sha256:${'a'.repeat(64)}`,
  version: '17.11',
  server_version_num: 170011,
  platform: 'linux/amd64',
  minimum_native_tools: '17.11',
  runtime_image: 'stackplore-postgres:1.2.3',
  gosu_version: '1.19',
  gosu_source_commit: 'd'.repeat(40),
  gosu_source_sha256: 'f'.repeat(64),
  gosu_build_go: '1.26.12',
};
const databaseInventory = {
  spdxVersion: 'SPDX-2.3',
  SPDXID: 'SPDXRef-DOCUMENT',
  name: databasePin.runtime_image,
  packages: [
    {
      name: databasePin.runtime_image,
      SPDXID: 'SPDXRef-ContainerImage-fixture',
      primaryPackagePurpose: 'CONTAINER',
      annotations: [
        { comment: `ImageID: sha256:${'e'.repeat(64)}` },
        { comment: `Reference: ${databasePin.runtime_image}` },
      ],
    },
    {
      name: 'alpine',
      SPDXID: 'SPDXRef-OperatingSystem-fixture',
      primaryPackagePurpose: 'OPERATING-SYSTEM',
      versionInfo: '3.23.6',
    },
    {
      name: 'busybox',
      SPDXID: 'SPDXRef-Package-fixture',
      versionInfo: '1.37.0-r30',
      externalRefs: [
        {
          referenceType: 'purl',
          referenceLocator: 'pkg:apk/alpine/busybox@1.37.0-r30?arch=x86_64',
        },
      ],
    },
    {
      name: 'usr/local/bin/gosu',
      SPDXID: 'SPDXRef-Application-gosu',
      primaryPackagePurpose: 'APPLICATION',
      annotations: [{ comment: 'Type: gobinary' }],
    },
    {
      name: 'stdlib',
      SPDXID: 'SPDXRef-Package-stdlib',
      versionInfo: 'v1.26.12',
      externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:golang/stdlib@v1.26.12' }],
    },
  ],
  relationships: [
    {
      spdxElementId: 'SPDXRef-DOCUMENT',
      relatedSpdxElement: 'SPDXRef-ContainerImage-fixture',
      relationshipType: 'DESCRIBES',
    },
    {
      spdxElementId: 'SPDXRef-ContainerImage-fixture',
      relatedSpdxElement: 'SPDXRef-OperatingSystem-fixture',
      relationshipType: 'CONTAINS',
    },
    {
      spdxElementId: 'SPDXRef-OperatingSystem-fixture',
      relatedSpdxElement: 'SPDXRef-Package-fixture',
      relationshipType: 'CONTAINS',
    },
    {
      spdxElementId: 'SPDXRef-ContainerImage-fixture',
      relatedSpdxElement: 'SPDXRef-Application-gosu',
      relationshipType: 'CONTAINS',
    },
    {
      spdxElementId: 'SPDXRef-Application-gosu',
      relatedSpdxElement: 'SPDXRef-Package-stdlib',
      relationshipType: 'DEPENDS_ON',
    },
  ],
};
const databaseInspection = [
  {
    Os: 'linux',
    Architecture: 'amd64',
    Id: `sha256:${'b'.repeat(64)}`,
    RepoDigests: [`postgres@sha256:${'a'.repeat(64)}`],
  },
];
const databaseIndex = {
  manifests: [
    { digest: `sha256:${'c'.repeat(64)}`, platform: { os: 'linux', architecture: 'amd64' } },
  ],
};
const databaseRuntimeInspection = [
  {
    Os: 'linux',
    Architecture: 'amd64',
    Id: `sha256:${'e'.repeat(64)}`,
    RepoTags: [databasePin.runtime_image],
  },
];
const databaseMetadata = ({
  inspection = databaseInspection,
  index = databaseIndex,
  runtime = databaseRuntimeInspection,
  probe = 'postgres (PostgreSQL) 17.11\n',
  gosuProbe = '1.19 (go1.26.12 on linux/amd64; gc)\n',
} = {}) => createDatabaseImageMetadata(databasePin, inspection, index, runtime, probe, gosuProbe);
const databaseReport = () => ({
  ArtifactName: databasePin.runtime_image,
  Metadata: { ImageID: databaseRuntimeInspection[0].Id, OS: { Family: 'alpine', Name: '3.23.6' } },
  Results: [
    {
      Class: 'os-pkgs',
      Type: 'alpine',
      Packages: [{ Identifier: { PURL: 'pkg:apk/alpine/busybox@1.37.0-r30?arch=x86_64' } }],
    },
    {
      Class: 'lang-pkgs',
      Type: 'gobinary',
      Target: 'usr/local/bin/gosu',
      Packages: [
        { Name: 'stdlib', Version: 'v1.26.12', Identifier: { PURL: 'pkg:golang/stdlib@v1.26.12' } },
      ],
    },
  ],
});

test('database gate requires Alpine scan and package URLs without inventing Go executable coverage', () => {
  assert.doesNotThrow(() =>
    checkReleaseScan(databaseReport(), databaseInventory, { database: true }),
  );
  for (const Results of [
    [],
    [{ Class: 'os-pkgs', Type: 'debian' }],
    [{ Class: 'lang-pkgs', Type: 'gobinary' }],
  ]) {
    assert.throws(
      () => checkReleaseScan({ Results }, databaseInventory, { database: true }),
      /operating-system package/,
    );
  }
  for (const packages of [
    [],
    [
      {
        externalRefs: [
          { referenceType: 'purl', referenceLocator: 'pkg:golang/example.org/module@v1.0.0' },
        ],
      },
    ],
  ]) {
    assert.throws(
      () => checkReleaseScan(databaseReport(), { packages }, { database: true }),
      /Alpine package URLs/,
    );
  }
  for (const Severity of ['HIGH', 'CRITICAL']) {
    const report = databaseReport();
    report.Results[0].Vulnerabilities = [{ Severity }];
    assert.throws(
      () => checkReleaseScan(report, databaseInventory, { database: true }),
      /blocking vulnerability/,
    );
  }
});

test('database pin binds the official version, digest, platform and native tool floor', () => {
  assert.doesNotThrow(() => checkDatabasePin(databasePin));
  for (const change of [
    { image: databasePin.image.replace('postgres:', 'other/postgres:') },
    { image: 'postgres:17.11-alpine' },
    { image: databasePin.image.replace('17.11', '17.6') },
    { platform: 'linux/arm64' },
    { server_version_num: 170006 },
    { minimum_native_tools: '17.6' },
  ])
    assert.throws(() => checkDatabasePin({ ...databasePin, ...change }), /policy/);
});

test('database receipt binds the pulled upstream index, platform and actual compiled engine version', () => {
  const metadata = databaseMetadata();
  assert.equal(metadata.image, databasePin.runtime_image);
  assert.equal(metadata.upstream_image, databasePin.image);
  assert.equal(metadata.upstream_platform_manifest_digest, databaseIndex.manifests[0].digest);
  assert.equal(metadata.upstream_config_digest, databaseInspection[0].Id);
  assert.equal(metadata.config_digest, databaseRuntimeInspection[0].Id);
  for (const probe of [
    'postgres (PostgreSQL) 17.6',
    'psql (PostgreSQL) 17.11',
    'postgres (PostgreSQL) 17.11\nextra',
  ]) {
    assert.throws(() => databaseMetadata({ probe }), /approved engine version/);
  }
  for (const change of [
    { Os: 'windows' },
    { Architecture: 'arm64' },
    { Id: 'invalid' },
    { RepoDigests: [`postgres@sha256:${'d'.repeat(64)}`] },
  ]) {
    assert.throws(
      () => databaseMetadata({ inspection: [{ ...databaseInspection[0], ...change }] }),
      /pinned upstream image/,
    );
  }
  assert.throws(() => databaseMetadata({ index: { manifests: [] } }), /pinned upstream image/);
  for (const change of [
    { network: 'default' },
    { read_only: false },
    { user: '0:0' },
    { exit_code: 1 },
    { no_new_privileges: false },
  ]) {
    assert.throws(
      () =>
        checkDatabaseImageMetadata(
          { ...metadata, runtime_probe: { ...metadata.runtime_probe, ...change } },
          databasePin,
        ),
      /approved engine version/,
    );
  }
  assert.doesNotThrow(() => checkDatabaseScanIdentity(databaseReport(), metadata));
  for (const report of [
    { ...databaseReport(), ArtifactName: 'postgres:17.6-alpine' },
    {
      ...databaseReport(),
      Metadata: { ImageID: `sha256:${'d'.repeat(64)}`, OS: { Family: 'alpine' } },
    },
    {
      ...databaseReport(),
      Metadata: { ImageID: metadata.config_digest, OS: { Family: 'debian' } },
    },
  ])
    assert.throws(() => checkDatabaseScanIdentity(report, metadata), /probed image configuration/);
});

test('database derivative requires the approved gosu source, compiler and actual binary inventory', () => {
  for (const gosuProbe of [
    '1.19 (go1.24.6 on linux/amd64; gc)',
    '1.19 (go1.26.9 on linux/amd64; gc)',
    '1.18 (go1.26.12 on linux/amd64; gc)',
    '1.19 (go1.26.12 on linux/arm64; gc)',
  ]) {
    assert.throws(() => databaseMetadata({ gosuProbe }), /approved engine version/);
  }
  for (const runtime of [
    databaseInspection,
    [{ ...databaseRuntimeInspection[0], RepoTags: ['unrelated:latest'] }],
    [{ ...databaseRuntimeInspection[0], Architecture: 'arm64' }],
  ]) {
    assert.throws(() => databaseMetadata({ runtime }), /built derivative image/);
  }
  for (const alter of [
    (metadata) => {
      metadata.gosu_probe.go_version = '1.24.6';
    },
    (metadata) => {
      metadata.gosu_probe.go_version = '1.26.9';
    },
    (metadata) => {
      metadata.gosu_probe.network = 'default';
    },
    (metadata) => {
      metadata.build_inputs.gosu_source_commit = '0'.repeat(40);
    },
    (metadata) => {
      metadata.build_inputs.gosu_source_sha256 = '0'.repeat(64);
    },
    (metadata) => {
      metadata.config_digest = metadata.upstream_config_digest;
    },
  ]) {
    const metadata = databaseMetadata();
    alter(metadata);
    assert.throws(
      () => checkDatabaseImageMetadata(metadata, databasePin),
      /approved engine version/,
    );
  }
  for (const alter of [
    (report) => {
      report.Results.pop();
    },
    (report) => {
      report.Results[1].Packages = [];
    },
    (report) => {
      report.Results[1].Packages[0].Version = 'v1.24.6';
    },
    (report) => {
      report.Results[1].Packages[0].Identifier.PURL = 'pkg:golang/stdlib@v1.24.6';
    },
  ]) {
    const report = databaseReport();
    alter(report);
    assert.throws(
      () => checkDatabaseScanIdentity(report, databaseMetadata()),
      /approved Go standard library/,
    );
  }
});

test('database SPDX binds the container root, config digest, document and OS package graph', () => {
  const metadata = databaseMetadata();
  assert.doesNotThrow(() =>
    checkDatabaseSbomIdentity(databaseInventory, metadata, databaseReport()),
  );
  for (const alter of [
    (sbom) => {
      sbom.name = 'unrelated:latest';
    },
    (sbom) => {
      sbom.packages[0].name = 'unrelated:latest';
    },
    (sbom) => {
      sbom.packages[0].annotations[0].comment = `ImageID: sha256:${'d'.repeat(64)}`;
    },
    (sbom) => {
      sbom.packages[0].annotations[1].comment = 'Reference: unrelated:latest';
    },
    (sbom) => {
      sbom.relationships.shift();
    },
    (sbom) => {
      sbom.relationships[0].relatedSpdxElement = 'SPDXRef-unrelated';
    },
    (sbom) => {
      sbom.relationships.splice(1, 1);
    },
    (sbom) => {
      sbom.relationships.pop();
    },
    (sbom) => {
      sbom.packages[1].versionInfo = '3.22.0';
    },
    (sbom) => {
      sbom.packages[2].externalRefs[0].referenceLocator = 'pkg:apk/alpine/busybox@1.0';
    },
    (sbom) => {
      sbom.packages.push({
        ...sbom.packages[2],
        SPDXID: 'SPDXRef-orphan',
        externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:apk/alpine/orphan@1.0' }],
      });
    },
  ]) {
    const sbom = globalThis.structuredClone(databaseInventory);
    alter(sbom);
    assert.throws(
      () => checkDatabaseSbomIdentity(sbom, metadata, databaseReport()),
      /Database SPDX/,
    );
  }
  const report = databaseReport();
  delete report.Results[0].Packages;
  assert.throws(
    () => checkDatabaseSbomIdentity(databaseInventory, metadata, report),
    /package inventory/,
  );
});

test('database SPDX traverses transitive OS dependencies and terminates dependency cycles', () => {
  const sbom = globalThis.structuredClone(databaseInventory);
  const report = databaseReport();
  for (const name of ['libapk', 'musl']) {
    const purl = `pkg:apk/alpine/${name}@1.0?arch=x86_64`;
    sbom.packages.push({
      name,
      SPDXID: `SPDXRef-Package-${name}`,
      versionInfo: '1.0',
      externalRefs: [{ referenceType: 'purl', referenceLocator: purl }],
    });
    report.Results[0].Packages.push({ Identifier: { PURL: purl } });
  }
  const dependencyStart = sbom.relationships.length;
  sbom.relationships.push(
    {
      spdxElementId: 'SPDXRef-Package-fixture',
      relatedSpdxElement: 'SPDXRef-Package-libapk',
      relationshipType: 'DEPENDS_ON',
    },
    {
      spdxElementId: 'SPDXRef-Package-libapk',
      relatedSpdxElement: 'SPDXRef-Package-musl',
      relationshipType: 'DEPENDS_ON',
    },
    {
      spdxElementId: 'SPDXRef-Package-musl',
      relatedSpdxElement: 'SPDXRef-Package-fixture',
      relationshipType: 'DEPENDS_ON',
    },
  );
  assert.doesNotThrow(() => checkDatabaseSbomIdentity(sbom, databaseMetadata(), report));
  sbom.relationships.splice(dependencyStart, 1);
  assert.throws(
    () => checkDatabaseSbomIdentity(sbom, databaseMetadata(), report),
    /package inventory/,
  );
});

test('source-built gosu retains its versionless main PURL while Go dependencies require versions', () => {
  const sbom = globalThis.structuredClone(databaseInventory);
  const report = databaseReport();
  const additions = [
    ['github.com/tianon/gosu', null, 'pkg:golang/github.com/tianon/gosu'],
    ['github.com/moby/sys/user', 'v0.1.0', 'pkg:golang/github.com/moby/sys/user@v0.1.0'],
    ['golang.org/x/sys', 'v0.1.0', 'pkg:golang/golang.org/x/sys@v0.1.0'],
  ];
  for (const [index, [name, version, purl]] of additions.entries()) {
    const id = `SPDXRef-Package-source-${index}`;
    sbom.packages.push({
      name,
      SPDXID: id,
      ...(version ? { versionInfo: version } : {}),
      externalRefs: [{ referenceType: 'purl', referenceLocator: purl }],
    });
    sbom.relationships.push({
      spdxElementId: 'SPDXRef-Application-gosu',
      relatedSpdxElement: id,
      relationshipType: 'DEPENDS_ON',
    });
    report.Results[1].Packages.push({
      Name: name,
      ...(version ? { Version: version } : {}),
      Identifier: { PURL: purl },
    });
  }
  assert.equal(report.Results[1].Packages.length, 4);
  assert.doesNotThrow(() => checkDatabaseSbomIdentity(sbom, databaseMetadata(), report));
  assert.doesNotThrow(() => checkDatabaseScanIdentity(report, databaseMetadata()));
  for (const invalidPurl of [
    'pkg:golang/github.com/moby/sys/user',
    'pkg:golang/github.com/moby/sys/user@',
  ]) {
    const changedSbom = globalThis.structuredClone(sbom);
    const changedReport = globalThis.structuredClone(report);
    changedSbom.packages.find(
      (entry) => entry.name === 'github.com/moby/sys/user',
    ).externalRefs[0].referenceLocator = invalidPurl;
    changedReport.Results[1].Packages.find(
      (entry) => entry.Name === 'github.com/moby/sys/user',
    ).Identifier.PURL = invalidPurl;
    assert.throws(
      () => checkDatabaseSbomIdentity(changedSbom, databaseMetadata(), changedReport),
      /gosu inventory/,
    );
  }
  for (const alter of [
    (changed) => {
      changed.packages = changed.packages.filter(
        (entry) => entry.name !== 'github.com/tianon/gosu',
      );
    },
    (changed) => {
      changed.packages.find((entry) => entry.name === 'stdlib').externalRefs[0].referenceLocator =
        'pkg:golang/stdlib@v1.24.6';
    },
    (changed) => {
      changed.packages.find(
        (entry) => entry.name === 'github.com/tianon/gosu',
      ).externalRefs[0].referenceLocator = 'pkg:golang/example.org/other';
    },
  ]) {
    const changed = globalThis.structuredClone(sbom);
    alter(changed);
    assert.throws(
      () => checkDatabaseSbomIdentity(changed, databaseMetadata(), report),
      /gosu inventory/,
    );
  }
});

const completeReleaseFixture = async (context, { version = '1.2.3' } = {}) => {
  const data = await verificationFixture(context, { version });
  const expected = [
    'SHA256SUMS',
    'provenance.sigstore.json',
    'release.json',
    'native-smoke.json',
    'dependency-scan.json',
    'image-scan.json',
    'database-image-scan.json',
    'database.spdx.json',
    'database-image.json',
    `stackplore_${version}_postgres_image.tar.gz`,
    'postgres-image-sbom.sigstore.json',
    'secret-scan.json',
    'image-id.txt',
    'source.spdx.json',
    `stackplore-${version}.tgz`,
    `stackplore_${version}_source.tar.gz`,
    `stackplore_${version}_image.tar.gz`,
    `stackplore_${version}_image.spdx.json`,
    'image-sbom.sigstore.json',
    ...['linux_amd64', 'linux_arm64', 'windows_amd64', 'darwin_amd64', 'darwin_arm64'].flatMap(
      (target) => [
        `stackplore_${version}_${target}.tar.gz`,
        `stackplore_${version}_${target}.scan.json`,
        `stackplore_${version}_${target}.spdx.json`,
        `${target.replace('_', '-')}-sbom.sigstore.json`,
      ],
    ),
  ];
  assert.equal(expected.length, 39);
  assert.equal(expected.filter((name) => name.endsWith('-sbom.sigstore.json')).length, 7);
  assert.equal(expected.filter((name) => !name.endsWith('.sigstore.json')).length, 31);
  await Promise.all(
    expected.map((name) => writeFile(path.join(data.directory, name), 'fixture payload')),
  );
  const pin = { ...databasePin, runtime_image: `stackplore-postgres:${version}` };
  const runtime = [{ ...databaseRuntimeInspection[0], RepoTags: [pin.runtime_image] }];
  const report = { ...databaseReport(), ArtifactName: pin.runtime_image };
  const inventory = globalThis.structuredClone(databaseInventory);
  inventory.name = pin.runtime_image;
  inventory.packages[0].name = pin.runtime_image;
  inventory.packages[0].annotations[1].comment = `Reference: ${pin.runtime_image}`;
  await writeFile(path.join(data.root, 'deploy/postgres-image.json'), JSON.stringify(pin));
  await writeFile(
    path.join(data.directory, 'database-image.json'),
    JSON.stringify(
      createDatabaseImageMetadata(
        pin,
        databaseInspection,
        databaseIndex,
        runtime,
        'postgres (PostgreSQL) 17.11\n',
        '1.19 (go1.26.12 on linux/amd64; gc)\n',
      ),
    ),
  );
  await writeFile(path.join(data.directory, 'database-image-scan.json'), JSON.stringify(report));
  await writeFile(path.join(data.directory, 'database.spdx.json'), JSON.stringify(inventory));
  await writeFile(path.join(data.root, 'CHANGELOG.md'), `## [${version}]\n\nRelease fixture.\n`);
  assert.equal(data.run('metadata', { GITHUB_REF: `refs/tags/v${version}` }).status, 0);
  assert.equal(data.run('checksums').status, 0);
  const hook = `${await readFile(data.hook, 'utf8')}
    import { appendFile } from 'node:fs/promises';
    const verificationFetch = globalThis.fetch;
    globalThis.fetch = async (url, options = {}) => {
      const target = new URL(url);
      if (target.hostname === 'uploads.github.com') {
        assert.equal(target.pathname, '/repos/example/project/releases/6/assets');
        await appendFile(${JSON.stringify(path.join(data.root, 'uploads.jsonl'))}, JSON.stringify(target.searchParams.get('name'))+'\\n');
        return new Response('{}', {status:201});
      }
      if (target.pathname.endsWith('/releases')) {
        if (options.method !== 'POST') return Response.json([]);
        await appendFile(${JSON.stringify(path.join(data.root, 'creation.jsonl'))}, options.body+'\\n');
        return Response.json({
          id:6, upload_url:'https://uploads.github.com/repos/example/project/releases/6/assets{?name,label}',
          html_url:'https://github.com/example/project/releases/tag/v${version}'
        });
      }
      if (target.pathname.endsWith('/releases/6')) {
        assert.equal(options.method, 'PATCH'); assert.deepEqual(JSON.parse(options.body), {draft:false});
        await appendFile(${JSON.stringify(path.join(data.root, 'finalized.jsonl'))}, options.body+'\\n');
        return Response.json({});
      }
      return verificationFetch(url, options);
    };
  `;
  await writeFile(data.hook, hook);
  return { ...data, expected };
};

test('release API failures identify the operation and quota without echoing upstream text', async (context) => {
  const { root, run } = await fixture(context);
  const hook = path.join(root, 'rejected-release-api.mjs');
  await writeFile(
    hook,
    `globalThis.fetch = async () => Response.json({message:'private upstream material'}, {status:403,headers:{'x-ratelimit-remaining':'0'}});`,
  );
  const result = run('check-ci', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Operation: verify_tag; reason: rate_limited/u);
  assert.ok(!result.stderr.includes('private upstream material'));
});

test('publication accepts exactly 39 assets with all database receipts and archive covered by checksums', async (context) => {
  const { root, run, hook, expected } = await completeReleaseFixture(context);
  const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
  assert.equal(result.status, 0, result.stderr);
  const uploaded = (await readFile(path.join(root, 'uploads.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.deepEqual(uploaded.sort(), expected.sort());
  const manifest = await readFile(path.join(root, 'stackplore-release/SHA256SUMS'), 'utf8');
  assert.equal(manifest.trim().split('\n').length, 30);
});

test('publication retains a draft if the verified tag moves during asset upload', async (context) => {
  const { root, run, hook, expected } = await completeReleaseFixture(context);
  await writeFile(
    hook,
    `${await readFile(hook, 'utf8')}
    const pinnedFetch = globalThis.fetch;
    let assetUploads = 0;
    globalThis.fetch = async (url, options = {}) => {
      const target = new URL(url);
      if (assetUploads > 0 && target.pathname.endsWith('/git/tags/'+'2'.repeat(40))) {
        return Response.json({object:{type:'commit',sha:'3'.repeat(40)}});
      }
      const reply = await pinnedFetch(url, options);
      if (target.hostname === 'uploads.github.com') assetUploads++;
      return reply;
    };
  `,
  );
  const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /tag no longer identifies this source revision/u);
  const uploaded = (await readFile(path.join(root, 'uploads.jsonl'), 'utf8')).trim().split('\n');
  assert.equal(uploaded.length, expected.length);
  await assert.rejects(readFile(path.join(root, 'finalized.jsonl'), 'utf8'), { code: 'ENOENT' });
});

test('alpha, beta and candidate publication preserve exact asset names and stay prereleases', async (context) => {
  for (const version of [...checkpointVersions, '3.0.0-rc.1', '3.0.0']) {
    const { root, directory, run, hook, expected } = await completeReleaseFixture(context, {
      version,
    });
    if (version.startsWith('3.')) await candidateEvidence(root, version, version === '3.0.0');
    const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: `v${version}` }, hook);
    assert.equal(result.status, 0, `${version}: ${result.stderr}`);
    const uploaded = (await readFile(path.join(root, 'uploads.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.deepEqual(uploaded.sort(), [...expected].sort());
    const creations = (await readFile(path.join(root, 'creation.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.equal(creations.length, 1);
    assert.equal(creations[0].tag_name, `v${version}`);
    assert.equal(Object.hasOwn(creations[0], 'target_commitish'), false);
    assert.equal(creations[0].draft, true);
    assert.equal(creations[0].prerelease, version.includes('-'));
    if (version.startsWith('2.'))
      assert.match(
        creations[0].body,
        /Independent review and a field pilot have not yet taken place/u,
      );
    if (version === '3.0.0-rc.1')
      assert.match(
        creations[0].body,
        /Outstanding before stable publication: independent review and field pilot/u,
      );
    if (version === '3.0.0') assert.doesNotMatch(creations[0].body, /Outstanding|not yet/u);
    const metadata = JSON.parse(await readFile(path.join(directory, 'release.json'), 'utf8'));
    assert.equal(metadata.version, version);
    assert.equal(metadata.ref, `refs/tags/v${version}`);
    assert.deepEqual(
      metadata.images.map(({ image, archive }) => ({ image, archive })),
      [
        { image: `stackplore-api:${version}`, archive: `stackplore_${version}_image.tar.gz` },
        {
          image: `stackplore-postgres:${version}`,
          archive: `stackplore_${version}_postgres_image.tar.gz`,
        },
      ],
    );
    const manifest = await readFile(path.join(directory, 'SHA256SUMS'), 'utf8');
    assert.equal(manifest.trim().split('\n').length, 30);
    assert.ok(manifest.includes(`  stackplore-${version}.tgz\n`));
    assert.ok(manifest.includes(`  stackplore_${version}_windows_amd64.tar.gz\n`));
  }
});

test('candidate publication refuses mixed version names and mismatched stable tags before upload', async (context) => {
  const version = '2.0.0-rc.1';
  for (const mismatch of ['artifact', 'metadata', 'tag']) {
    const { root, directory, run, hook } = await completeReleaseFixture(context, { version });
    if (mismatch === 'artifact') {
      await rm(path.join(directory, `stackplore-${version}.tgz`));
      await writeFile(path.join(directory, 'stackplore-2.0.0.tgz'), 'wrong checkpoint');
      assert.equal(run('checksums').status, 0);
    } else if (mismatch === 'metadata') {
      const metadata = JSON.parse(await readFile(path.join(directory, 'release.json'), 'utf8'));
      metadata.version = '2.0.0';
      await writeFile(path.join(directory, 'release.json'), JSON.stringify(metadata));
      assert.equal(run('checksums').status, 0);
    }
    const result = run(
      'publish',
      { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: mismatch === 'tag' ? 'v2.0.0' : `v${version}` },
      hook,
    );
    assert.notEqual(result.status, 0);
    assert.match(
      result.stderr,
      /required release artifact|exact tagged source|matching version tag/u,
    );
    await assert.rejects(readFile(path.join(root, 'creation.jsonl')), { code: 'ENOENT' });
    await assert.rejects(readFile(path.join(root, 'uploads.jsonl')), { code: 'ENOENT' });
  }
});

test('publication rejects missing, tampered or mismatched database evidence before upload', async (context) => {
  for (const filename of [
    'database-image-scan.json',
    'database.spdx.json',
    'database-image.json',
    'stackplore_1.2.3_postgres_image.tar.gz',
    'postgres-image-sbom.sigstore.json',
  ]) {
    const { directory, run, hook } = await completeReleaseFixture(context);
    await rm(path.join(directory, filename));
    const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /required release artifact is missing/);
  }
  for (const refreshManifest of [false, true]) {
    const { directory, run, hook } = await completeReleaseFixture(context);
    const metadata = databaseMetadata();
    metadata.runtime_probe.output = 'postgres (PostgreSQL) 17.6';
    await writeFile(path.join(directory, 'database-image.json'), JSON.stringify(metadata));
    if (refreshManifest) assert.equal(run('checksums').status, 0);
    const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, refreshManifest ? /approved engine version/ : /checksum mismatch/);
  }
});

test('publication rejects unrelated or disconnected database SPDX after checksum recomputation', async (context) => {
  for (const alter of [
    (sbom) => {
      sbom.name = 'unrelated:latest';
    },
    (sbom) => {
      sbom.packages[0].annotations[0].comment = `ImageID: sha256:${'d'.repeat(64)}`;
    },
    (sbom) => {
      sbom.relationships = [];
    },
    (sbom) => {
      sbom.packages[2].externalRefs[0].referenceLocator = 'pkg:apk/alpine/busybox@1.0';
    },
    (sbom) => {
      sbom.packages.splice(3);
      sbom.relationships.splice(3);
    },
    (sbom) => {
      sbom.packages[4].externalRefs[0].referenceLocator = 'pkg:golang/stdlib@v1.24.6';
    },
  ]) {
    const { root, directory, run, hook } = await completeReleaseFixture(context);
    const sbom = globalThis.structuredClone(databaseInventory);
    alter(sbom);
    await writeFile(path.join(directory, 'database.spdx.json'), JSON.stringify(sbom));
    assert.equal(run('checksums').status, 0);
    const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Database SPDX/);
    await assert.rejects(readFile(path.join(root, 'uploads.jsonl')), { code: 'ENOENT' });
  }
});

test('publication rejects freshly checksummed wrong gosu compiler or build-source metadata', async (context) => {
  for (const alter of [
    (metadata) => {
      metadata.gosu_probe.output = '1.19 (go1.24.6 on linux/amd64; gc)';
    },
    (metadata) => {
      metadata.build_inputs.gosu_source_commit = '0'.repeat(40);
    },
  ]) {
    const { root, directory, run, hook } = await completeReleaseFixture(context);
    const metadata = databaseMetadata();
    alter(metadata);
    await writeFile(path.join(directory, 'database-image.json'), JSON.stringify(metadata));
    assert.equal(run('checksums').status, 0);
    const result = run('publish', { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v1.2.3' }, hook);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /approved engine version/);
    await assert.rejects(readFile(path.join(root, 'uploads.jsonl')), { code: 'ENOENT' });
  }
});
