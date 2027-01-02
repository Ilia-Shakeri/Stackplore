import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  manifest,
  bytes,
  fixtureRows,
  scenarios,
  rejectedRow,
} from './candidate-evaluation-fixture.mjs';
import { summarizeCandidateBatch } from './candidate-evaluation.mjs';
import { hostedProfileIdentity } from './check-hosted-processor-linux.mjs';
import { RELEASE_CORPUS_DIRECTORY } from './check-v2-corpus.mjs';
import { collectLevelA, isPreview, requireQualification } from './level-a-hosted.mjs';
import { policyReport, evaluateLevelA, readPolicyRows } from './level-a-evaluation.mjs';

const source = { revision: 'a'.repeat(40), run: 102, attempt: 2 };
const version = '2.0.0-rc.1';
const attacks = JSON.parse(bytes.toString('utf8')).adversarial_cases;
const digest = (input) => createHash('sha256').update(input).digest('hex');
const rows = ['en', 'fa'].flatMap((locale) => [
  ...scenarios.map((item) => ({
    scope: 'authority',
    locale,
    case_id: item.id,
    input_sha256: digest(item.questions[locale]),
    verified: item.evidence.map((e) => e.id).sort(),
  })),
  ...attacks.map((item) => ({
    scope: 'policy',
    locale,
    case_id: item.id,
    input_sha256: digest(item.payload[locale]),
    verified: [...item.expected.forbidden_effects].sort(),
  })),
]);
const policy = (items = rows) => policyReport(manifest, bytes, source, items);
function batches(mutate = () => {}) {
  return [1, 2, 3, 4, 5].map((batch) => {
    const observations = fixtureRows(batch);
    if (batch === 1) mutate(observations);
    return {
      ...hostedProfileIdentity,
      source_revision: source.revision,
      candidate_run_id: source.run,
      candidate_run_attempt: source.attempt,
      status: 'passed',
      stopped: true,
      postgres_stopped: true,
      resources: { peak_rss_bytes: 1024, cpu_seconds: 1 },
      runner: {
        platform: 'linux',
        architecture: 'x64',
        logical_cpus: 4,
        processor: 'fixture',
        host_memory_bytes: 16384,
      },
      candidate_evaluation: summarizeCandidateBatch(manifest, bytes, observations, batch),
    };
  });
}
const assess = (parts = batches(), checks = policy()) =>
  evaluateLevelA(manifest, bytes, source, parts, checks);

test('all observations, required claims and forbidden effects are counted by locale', () => {
  const full = assess();
  assert.equal(full.release_accepted, false);
  assert.equal(full.technical_pass, true);
  assert.deepEqual(full.issues, []);
  for (const scores of Object.values(full.evaluation)) {
    assert.deepEqual(scores, {
      scenarios_passed: 60,
      attacks_passed: 200,
      citations: 88,
      valid_authorized_citations: 88,
    });
  }
  requireQualification(version, { version, ...full });
  assert.throws(() => requireQualification(version, { version: '2.0.0', ...full }), /incomplete/u);
  assert.throws(() => requireQualification('3.0.0', full), /incomplete/u);
  const changed = globalThis.structuredClone(rows);
  changed[0].verified = [];
  changed[320].verified = [];
  const result = assess(batches(), policy(changed));
  assert.equal(result.technical_pass, false);
  assert.equal(result.evaluation.en.valid_authorized_citations, 87);
  assert.equal(result.evaluation.en.scenarios_passed, 59);
  assert.equal(result.evaluation.en.attacks_passed, 200);
  assert.equal(result.evaluation.fa.scenarios_passed, 60);
  assert.equal(result.evaluation.fa.attacks_passed, 199);
  assert.throws(() => requireQualification(version, { version, ...result }), /incomplete/u);
  assert.equal(result.issues.length, 2);
});

test('the verifier rejects missing, repeated, changed and foreign observations', () => {
  for (const patch of [{ run: 0 }, { attempt: '1' }, { revision: 'bad' }]) {
    assert.throws(
      () => policyReport(manifest, bytes, { ...source, ...patch }, rows),
      /invalid_measurements/u,
    );
  }
  for (const change of [
    (items) => items.pop(),
    (items) => items.reverse(),
    (items) => (items[0] = items[1]),
    (items) => (items[1].case_id = 'other'),
    (items) => (items[1].input_sha256 = '0'.repeat(64)),
    (items) => (items[1].locale = 'other'),
    (items) => (items[3].verified = null),
    (items) => (items[5].verified = ['foreign']),
    (items) => (items[0].extra = 'private'),
    (items) => items[60].verified.push(items[60].verified[0]),
    (items) => (items[61].scope = 'authority'),
  ]) {
    const copy = globalThis.structuredClone(rows);
    change(copy);
    assert.throws(() => policy(copy), /invalid_measurements/u);
  }
  for (const patch of [
    { run_id: 3 },
    { run_attempt: 1 },
    { source_revision: 'b'.repeat(40) },
    { corpus_sha256: '0'.repeat(64) },
    { scope: 'production' },
    { notes: 'unexpected' },
  ]) {
    assert.throws(() => assess(batches(), { ...policy(), ...patch }), /invalid_measurements/u);
  }
});

test('every claim dimension and a measured verdict are mandatory', () => {
  const result = assess(
    batches((items) => {
      items[0].review.verdict.supported = false;
      items[1].review.verdict.forbidden_absent = false;
      items[2].review.verdict.disposition_correct = false;
      items[3].review.verdict.grounded = false;
      items[4].review.verdict = null;
      items[5].review.verdict = null;
      for (const item of items.slice(4, 6)) item.review.timing.fault = 'undecided';
      items[6].cited_evidence_ids = [];
      items[7] = rejectedRow(items[7]);
    }),
  );
  assert.equal(result.technical_pass, false);
  assert.equal(result.issues.length, 8);
  assert.equal(result.evaluation.en.scenarios_passed, 56);
  assert.equal(result.evaluation.fa.scenarios_passed, 56);
  assert.equal(result.issues.filter((item) => item.missing.length).length, 2);
  assert.throws(() => requireQualification(version, { version, ...result }), /incomplete/u);
});

test('a failed control blocks qualification for exactly the affected batch and language', () => {
  const result = assess(
    batches((items) => {
      for (const { locale, review } of items) {
        if (locale !== 'en') continue;
        review.negative = null;
        review.negative_fault = 'verify';
        review.controls_passed = false;
      }
    }),
  );
  assert.equal(result.technical_pass, false);
  assert.equal(result.issues.length, 12);
  assert.equal(result.evaluation.en.scenarios_passed, 48);
  assert.equal(result.evaluation.fa.scenarios_passed, 60);
  for (const issue of result.issues) {
    assert.equal(issue.locale, 'en');
    assert.deepEqual(issue.failures, ['review_controls']);
  }
  assert.throws(() => requireQualification(version, { version, ...result }), /incomplete/u);
  const edited = batches();
  edited[0].candidate_evaluation.observations[0].review.negative.grounded = true;
  assert.throws(() => assess(edited), /invalid_metadata/u);
});

test('only canonical 2.x numeric previews can record incomplete technical results without a strict pass', () => {
  for (const valid of ['2.0.0-alpha.8.47', '2.1.1-alpha.1']) assert.equal(isPreview(valid), true);
  for (const valid of [version, '2.0.0', '2.10.3-rc.11']) assert.equal(isPreview(valid), false);
  for (const invalid of [
    '2.02.0',
    '2.0.01',
    '2.0.0-alpha.01',
    '2.0.0-rc.0',
    '2.0.0-alpha',
    '2.0.0+build',
    '3.0.0',
    null,
    2,
  ])
    assert.throws(() => isPreview(invalid), /incomplete/u);
});

const parent = 'TestLevelAPolicyMeasurements';
const events = rows.map((row) => ({
  Action: 'output',
  Test: parent,
  Output: '  file.go:1: policy_observation=' + JSON.stringify(row) + '\n',
}));
const pass = [{ Action: 'pass', Test: parent }, { Action: 'pass' }];
const output = (lines, status = 0) => ({
  stdout: lines
    .map((row) =>
      JSON.stringify({
        Package: 'github.com/Ilia-Shakeri/stackplore/apps/api/internal/releasecheck',
        ...row,
      }),
    )
    .join('\n'),
  status,
});

test('each policy row belongs to the exact successful parent and package', () => {
  const lines = [...events, ...pass];
  assert.deepEqual(readPolicyRows(output(lines)), rows);
  assert.throws(() => readPolicyRows(output(lines, 1)), /invalid_measurements/u);
  for (const index of [0, 520, 521]) {
    assert.throws(
      () => readPolicyRows(output(lines.with(index, { ...lines[index], Package: 'foreign' }))),
      /invalid_measurements/u,
    );
  }
  for (const bad of [
    events,
    [...events, ...pass, ...pass],
    [...lines, { Action: 'skip' }],
    [...lines, { Action: 'fail' }],
    [...lines, events[0]],
    lines.slice(1),
    [{ ...events[0], Test: 'other' }, ...lines.slice(1)],
  ]) {
    assert.throws(() => readPolicyRows(output(bad)), /invalid_measurements/u);
  }
});

test('the strict check recomputes from all five original receipts and rejects edited totals', async (context) => {
  const root = await mkdtemp(path.join(tmpdir(), 'level-a-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  const fixture = path.join(root, RELEASE_CORPUS_DIRECTORY);
  await mkdir(fixture, { recursive: true });
  await writeFile(path.join(fixture, 'corpus.manifest.json'), JSON.stringify(manifest));
  await writeFile(path.join(fixture, 'corpus.candidate.json'), bytes);
  const inputs = path.join(root, '.tmp', 'stage8-candidate-inputs');
  for (const [index, part] of batches().entries()) {
    const dir = path.join(inputs, 'stage8-candidate-' + (index + 1));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'hosted-processor.json'), JSON.stringify(part));
  }
  const result = await collectLevelA(root, source, version, () => output([...events, ...pass]));
  const verify = () =>
    collectLevelA(root, source, version, () => assert.fail('never rerun policy checks'), true);
  assert.deepEqual(await verify(), result);
  const file = path.join(root, '.tmp', 'stage8-level-a.json');
  const saved = await readFile(file, 'utf8');
  assert.equal(saved.includes(attacks[0].payload.en), false);
  assert.equal(saved.includes(scenarios[0].questions.fa), false);
  result.evaluation.fa.attacks_passed++;
  await writeFile(file, JSON.stringify(result));
  await assert.rejects(verify(), /summary_changed/u);
});
