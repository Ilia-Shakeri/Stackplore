import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { summarizeCandidateBatch } from './candidate-evaluation.mjs';
import { bytes, fixtureRows, manifest, rejectedRow } from './candidate-evaluation-fixture.mjs';
import { hostedProfileIdentity } from './check-hosted-processor-linux.mjs';
import { RELEASE_CORPUS_DIRECTORY } from './check-v2-corpus.mjs';
import {
  collectCandidateEvaluations,
  combineCandidateEvaluations,
} from './combine-candidate-evaluations.mjs';

const source = { revision: 'a'.repeat(40), run: 13, attempt: 2 };
const invalid = { message: 'candidate_evaluation.invalid_parts' };
const parts = [1, 2, 3, 4, 5].map((batch) => ({
  ...hostedProfileIdentity,
  source_revision: source.revision,
  candidate_run_id: source.run,
  candidate_run_attempt: source.attempt,
  status: 'passed',
  stopped: true,
  postgres_stopped: true,
  resources: { peak_rss_bytes: 4096, cpu_seconds: 3 },
  runner: {
    platform: 'linux',
    architecture: 'x64',
    logical_cpus: 4,
    processor: 'test',
    host_memory_bytes: 8192,
  },
  candidate_evaluation: summarizeCandidateBatch(manifest, bytes, fixtureRows(batch), batch),
}));
const combine = (items, identity = source) =>
  combineCandidateEvaluations(manifest, bytes, items, identity);

test('only exact-run, exact-profile batches with matching counts can be combined', () => {
  const result = combine(parts);
  assert.equal(result.source_revision, source.revision);
  assert.equal(result.run_id, source.run);
  assert.equal(result.run_attempt, source.attempt);
  assert.deepEqual(
    result.measurements.map((item) => item.batch),
    [1, 2, 3, 4, 5],
  );
  assert.equal(result.candidate_evaluation.observations.length, 120);
  assert.equal(result.candidate_evaluation.release_accepted, false);
  for (const patch of [
    { revision: null },
    { revision: 'abc' },
    { run: '13' },
    { run: 0 },
    { attempt: 0 },
    { attempt: 1.1 },
    { attempt: 1 },
  ])
    assert.throws(() => combine(parts, { ...source, ...patch }), invalid);
  assert.throws(() => combine(null), invalid);
  assert.throws(() => combine(parts.slice(0, 4)), invalid);
  for (const change of [
    (items) => (items[1] = items[0]),
    (items) => items.reverse(),
    ([item]) => delete item.candidate_evaluation,
    ([item]) => (item.candidate_run_id = 14),
    ([item]) => (item.candidate_run_attempt = 3),
    ([item]) => (item.source_revision = 'b'.repeat(40)),
    ([item]) => (item.model_sha256 = 'a'.repeat(64)),
    ([item]) => (item.call_timeout_seconds = 41),
    ([item]) => (item.stopped = false),
    ([item]) => (item.postgres_stopped = false),
    ([item]) => (item.resources.peak_rss_bytes = 9 * 1024 ** 3),
    ([item]) => (item.runner.platform = 'unknown'),
    ([item]) => (item.seed_evaluation = {}),
    ([item]) => (item.candidate_evaluation.parameters.output_token_limit = 513),
    ([item]) => (item.candidate_evaluation.corpus_sha256 = '0'.repeat(64)),
    ([item]) => item.candidate_evaluation.citation_coverage[0].matched++,
    ([item]) => (item.candidate_evaluation.release_accepted = true),
    ([item]) => item.candidate_evaluation.totals.completed--,
    ([item]) => (item.candidate_evaluation.extra = 'untrusted text'),
  ]) {
    const items = globalThis.structuredClone(parts);
    change(items);
    assert.throws(() => combine(items), invalid);
  }
});

async function disk(context) {
  const root = await mkdtemp(path.join(tmpdir(), 'stackplore-candidate-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  const dir = path.join(root, RELEASE_CORPUS_DIRECTORY);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'corpus.manifest.json'), JSON.stringify(manifest));
  await writeFile(path.join(dir, 'corpus.candidate.json'), bytes);
  const inputs = path.join(root, '.tmp/stage8-candidate-inputs');
  const file = (batch) => path.join(inputs, 'stage8-candidate-' + batch, 'hosted-processor.json');
  for (const [index, item] of parts.entries()) {
    const location = file(index + 1);
    await mkdir(path.dirname(location), { recursive: true });
    await writeFile(location, JSON.stringify(item));
  }
  const summary = path.join(root, '.tmp/stage8-candidate-summary.json');
  return { root, inputs, file, summary };
}

test('collection validates bounded files and never overwrites a previous receipt', async (context) => {
  const { root, inputs, file, summary } = await disk(context);
  const read = () => collectCandidateEvaluations(root, source);
  const extra = path.join(inputs, 'stage8-candidate-6');
  await mkdir(extra);
  await assert.rejects(read(), invalid);
  await rm(extra, { recursive: true });
  await writeFile(file(1), ' '.repeat(1048577));
  await assert.rejects(read(), /file_bytes/u);
  await writeFile(file(1), JSON.stringify(parts[0]));
  await rm(file(5));
  await assert.rejects(read(), { code: 'ENOENT' });
  await assert.rejects(readFile(summary), { code: 'ENOENT' });
  await writeFile(file(5), JSON.stringify(parts[4]));
  assert.deepEqual(
    await read(),
    ['en', 'fa'].map((locale) => ({ locale, required: 88, matched: 88 })),
  );
  const report = JSON.parse(await readFile(summary, 'utf8'));
  assert.deepEqual(report, combine(parts));
  await assert.rejects(read(), { code: 'EEXIST' });
});

test('an incomplete dispatch fails after writing measured coverage and rejection metadata', async (context) => {
  const { root, file, summary } = await disk(context);
  const rows = fixtureRows(1);
  rows[1] = rejectedRow(rows[1]);
  const item = {
    ...parts[0],
    candidate_evaluation: summarizeCandidateBatch(manifest, bytes, rows, 1),
  };
  await writeFile(file(1), JSON.stringify(item));
  await assert.rejects(collectCandidateEvaluations(root, source), /incomplete_answers/u);
  const result = JSON.parse(await readFile(summary, 'utf8')).candidate_evaluation;
  assert.equal(result.totals.completed, 119);
  assert.equal(result.totals.rejected, 1);
  assert.equal(result.structural_threshold_met, false);
  assert.equal(result.required_citations_complete, false);
  assert.equal(result.release_accepted, false);
});
