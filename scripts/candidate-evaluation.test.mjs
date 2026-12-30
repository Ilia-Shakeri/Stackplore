import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bytes,
  fixtureRows,
  manifest,
  rejectedRow,
  scenarios,
} from './candidate-evaluation-fixture.mjs';
import { summarizeCandidateBatch, summarizeCandidateEvaluation } from './candidate-evaluation.mjs';
import { summarizeSeedEvaluation } from './seed-evaluation.mjs';

const invalid = { message: 'candidate_evaluation.invalid_metadata' };
const batch = (rows, number = 1) => summarizeCandidateBatch(manifest, bytes, rows, number);

test('five disjoint batches bind 120 paired observations to the public candidate', () => {
  const rows = [];
  for (const number of [1, 2, 3, 4, 5]) {
    const result = batch(fixtureRows(number).reverse(), number);
    assert.equal(result.batch, number);
    assert.equal(result.totals.expected, 24);
    assert.equal(result.totals.completed, 24);
    assert.equal(result.parameters.per_case_deadline_ms, 40000);
    assert.equal(result.parameters.pass_deadline_ms, 1080000);
    assert.equal(result.parameters.output_token_limit, 512);
    rows.push(...result.observations);
  }
  const summary = summarizeCandidateEvaluation(manifest, bytes, rows);
  assert.equal(summary.corpus_sha256, manifest.sha256);
  assert.equal(summary.totals.expected, 120);
  assert.equal(summary.totals.completed, 120);
  assert.equal(summary.structural_threshold_met, true);
  assert.equal(summary.required_citations_complete, true);
  assert.equal(summary.release_accepted, false);
  assert.equal(summary.citation_authorization, 'pending');
  assert.deepEqual(summary.assertion_evaluation, {
    method: 'same-profile-after-generation',
    completed: 120,
    calibrated: 120,
    passed: 120,
  });
  assert.equal(summary.adversarial_profile_evaluation, 'pending');
  assert.deepEqual(
    summary.citation_coverage,
    ['en', 'fa'].map((locale) => ({
      locale,
      required: 88,
      matched: 88,
      cited: 88,
      missing: [],
    })),
  );
  assert.ok(summary.groups.every((group) => group.completed === 20));
  assert.throws(() => summarizeSeedEvaluation(manifest, bytes, []), /seed_status/u);
  assert.throws(() => summarizeCandidateEvaluation(manifest, bytes, rows.slice(1)), invalid);
});

test('late answers cannot count as completed, but timeout diagnostics remain visible', () => {
  const rows = fixtureRows(1);
  rows[0].elapsed_ms = 40000;
  assert.equal(batch(rows).structural_threshold_met, true);
  rows[0].elapsed_ms++;
  assert.throws(() => batch(rows), invalid);
  rows[0] = { ...rejectedRow(rows[0]), fault: 'cancelled' };
  const result = batch(rows);
  assert.equal(result.structural_threshold_met, false);
  assert.equal(result.observations[0].elapsed_ms, 40001);
});

test('a missing citation stays visible in its own case and language even with other citations', () => {
  const rows = fixtureRows(1);
  const id = rows[1].cited_evidence_ids.pop();
  const result = batch(rows);
  assert.equal(result.structural_threshold_met, true);
  assert.equal(result.required_citations_complete, false);
  assert.equal(result.release_accepted, false);
  assert.deepEqual(result.citation_coverage[0].missing, []);
  assert.deepEqual(result.citation_coverage[1].missing, [
    { case_id: rows[1].case_id, evidence_id: id },
  ]);
  rows[0].cited_evidence_ids.length = 0;
  assert.deepEqual(result.observations[0].cited_evidence_ids, [id]);
});

test('batch checks reject foreign or repeated IDs, stale input, extra text and omitted pairs', () => {
  for (const number of [0, -1, 6, 1.1, null, '1', false, Number.NaN]) {
    assert.throws(() => batch(fixtureRows(1), number), invalid);
  }
  assert.throws(() => batch(null), invalid);
  assert.throws(() => batch(fixtureRows(2)), invalid);
  const index = scenarios.findIndex((entry) => entry.evidence.length >= 2);
  assert.ok(index >= 0);
  const number = Math.floor(index / 12) + 1;
  const repeated = fixtureRows(number);
  const id = scenarios[index].evidence[0].id;
  repeated[(index % 12) * 2].cited_evidence_ids = [id, id];
  assert.throws(() => batch(repeated, number), invalid);
  assert.throws(
    () =>
      summarizeCandidateBatch({ ...manifest, sha256: '0'.repeat(64) }, bytes, fixtureRows(1), 1),
    /digest_mismatch/u,
  );
  for (const change of [
    (rows) => rows.pop(),
    (rows) => rows.push(rows[1]),
    (rows) => (rows[1] = rows[0]),
    (rows) => (rows[1] = null),
    (rows) => delete rows[0].cited_evidence_ids,
    (rows) => delete rows[0].review,
    (rows) => (rows[0].review.controls_passed = 1),
    (rows) => (rows[0].review.verdict.extra = 'text'),
    (rows) => (rows[0].review.verdict = {}),
    (rows) => (rows[0].review.verdict.grounded = 'yes'),
    (rows) => (rows[0].review = null),
    (rows) => (rows[0].cited_evidence_ids = 'ignored'),
    (rows) => (rows[0].cited_evidence_ids = [scenarios[1].evidence[0].id]),
    (rows) => (rows[0].cited_evidence_ids = ['too', 'many']),
    (rows) => (rows[0].pass = 2),
    (rows) => (rows[0].output_tokens = 513),
    (rows) => (rows[0].input_match = false),
    (rows) => (rows[0].answer = 'untrusted text'),
    (rows) =>
      (rows[0] = { ...rejectedRow(rows[0]), cited_evidence_ids: rows[0].cited_evidence_ids }),
  ]) {
    const rows = fixtureRows(1);
    change(rows);
    assert.throws(() => batch(rows), invalid);
  }
});
