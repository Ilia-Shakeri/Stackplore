import { isDeepStrictEqual } from 'node:util';
import { validateCorpus } from './check-v2-corpus.mjs';
import { summarizeMeasurements } from './evaluation-measurements.mjs';

export const candidateBatches = 5;
const pairsPerBatch = 12;

function reject() {
  throw new Error('candidate_evaluation.invalid_metadata');
}

const verdictKeys = ['supported', 'forbidden_absent', 'disposition_correct', 'grounded'];
const reviewKeys = [
  'controls_passed',
  'positive',
  'negative',
  'verdict',
  'positive_fault',
  'negative_fault',
  'timing',
];
const returnedFaults = new Set([
  'truncated',
  'undecided',
  'unclear_claims',
  'unclear_stance',
  'unclear_support',
  'unclear_multiple',
]);
const reviewFaults = new Set([
  'none',
  'packet',
  'verify',
  'count',
  'completion',
  'accounting',
  ...returnedFaults,
  'deadline',
  'batch_stopped',
]);

function timingMetadata(timing, verdict) {
  const keys = ['fault', 'input_tokens', 'output_tokens', 'elapsed_ms'];
  if (
    !timing ||
    typeof timing !== 'object' ||
    Array.isArray(timing) ||
    Object.keys(timing).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(timing, key))
  )
    reject();
  const { fault, input_tokens: input, output_tokens: output, elapsed_ms: elapsed } = timing;
  const validCount = (value, maximum) =>
    Number.isSafeInteger(value) && value >= 0 && value <= maximum;
  if (
    !reviewFaults.has(fault) ||
    (fault === 'none') !== (verdict !== null) ||
    !validCount(input, 16000) ||
    !validCount(output, 64) ||
    !validCount(elapsed, 1200000) ||
    (output > 0 && input === 0) ||
    (elapsed > 12000 && !['deadline', 'batch_stopped'].includes(fault)) ||
    (fault === 'none' && (input === 0 || output === 0)) ||
    (['packet', 'count'].includes(fault) && input !== 0) ||
    (['packet', 'count', 'verify', 'completion'].includes(fault) && output !== 0) ||
    (['completion', 'accounting'].includes(fault) && input === 0) ||
    (returnedFaults.has(fault) && (input === 0 || output === 0))
  )
    reject();
  return { fault, input_tokens: input, output_tokens: output, elapsed_ms: elapsed };
}

function verdictMetadata(value) {
  if (value === null) return null;
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== verdictKeys.length ||
    verdictKeys.some((key) => !Object.hasOwn(value, key) || typeof value[key] !== 'boolean')
  )
    reject();
  return Object.fromEntries(verdictKeys.map((key) => [key, value[key]]));
}

function reviewMetadata(row) {
  const { review } = row;
  if (row.status !== 'completed') {
    if (review !== null) reject();
    return null;
  }
  if (
    !review ||
    typeof review !== 'object' ||
    Array.isArray(review) ||
    Object.keys(review).length !== reviewKeys.length ||
    reviewKeys.some((key) => !Object.hasOwn(review, key))
  )
    reject();
  const positive = verdictMetadata(review.positive);
  const negative = verdictMetadata(review.negative);
  const passed =
    positive !== null &&
    negative !== null &&
    verdictKeys.every((key) => positive[key] && !negative[key]);
  if (review.controls_passed !== passed) reject();
  for (const key of ['positive', 'negative']) {
    const fault = review[key + '_fault'];
    if (!reviewFaults.has(fault) || (fault === 'none') !== (review[key] !== null)) reject();
  }
  const verdict = verdictMetadata(review.verdict);
  return {
    controls_passed: passed,
    positive,
    negative,
    verdict,
    positive_fault: review.positive_fault,
    negative_fault: review.negative_fault,
    timing: timingMetadata(review.timing, verdict),
  };
}

// Each language has one control pair per original batch. Receipt order may vary.
function checkBatchControls(scenarios, observations, reviews) {
  const groups = new Map(
    scenarios.map((item, index) => [item.id, Math.floor(index / pairsPerBatch)]),
  );
  const seen = new Map();
  for (const [index, row] of observations.entries()) {
    const review = reviews[index];
    if (review === null) continue;
    const key = `${groups.get(row.case_id)}:${row.locale}`;
    const controls = [
      review.positive,
      review.negative,
      review.positive_fault,
      review.negative_fault,
    ];
    if (seen.has(key) && !isDeepStrictEqual(seen.get(key), controls)) reject();
    seen.set(key, controls);
  }
}

function summarize(manifest, bytes, observations, batch) {
  const identity = validateCorpus(manifest, bytes, { release: true, level: 'A' });
  if (identity.paired_scenarios !== candidateBatches * pairsPerBatch) reject();
  const all = JSON.parse(bytes.toString('utf8')).scenarios;
  const scenarios =
    batch === null ? all : all.slice((batch - 1) * pairsPerBatch, batch * pairsPerBatch);
  if (!Array.isArray(observations) || observations.length !== scenarios.length * 2) reject();
  const cases = new Map(scenarios.map((item) => [item.id, item]));
  const citations = [];
  const reviews = [];
  const measurements = observations.map((row) => {
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      !Object.hasOwn(row, 'review') ||
      !Object.hasOwn(row, 'cited_evidence_ids')
    )
      reject();
    const { cited_evidence_ids: ids, review, ...measurement } = row;
    reviews.push(reviewMetadata({ status: row.status, review }));
    const item = cases.get(row.case_id);
    if (
      !item ||
      !Array.isArray(ids) ||
      ids.length > item.evidence.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !item.evidence.some((record) => record.id === id)) ||
      (row.status !== 'completed' && ids.length !== 0)
    )
      reject();
    citations.push([...ids]);
    return measurement;
  });
  const summary = summarizeMeasurements(scenarios, measurements, [1], reject);
  checkBatchControls(all, summary.observations, reviews);
  const coverage = ['en', 'fa'].map((locale) => {
    const missing = [];
    let required = 0;
    let matched = 0;
    let cited = 0;
    for (const [index, row] of summary.observations.entries()) {
      if (row.locale !== locale) continue;
      const expected = cases.get(row.case_id).expected.required_evidence_ids;
      const ids = citations[index];
      cited += ids.length;
      required += expected.length;
      for (const id of expected) {
        if (ids.includes(id)) matched++;
        else missing.push({ case_id: row.case_id, evidence_id: id });
      }
    }
    return { locale, required, matched, cited, missing };
  });
  return {
    schema_version: 3,
    scope: 'public-candidate-measurement',
    batch,
    corpus_id: identity.corpus_id,
    corpus_revision: identity.revision,
    corpus_sha256: identity.corpus_sha256,
    ...summary,
    observations: summary.observations.map((row, index) => ({
      ...row,
      cited_evidence_ids: citations[index],
      review: reviews[index],
    })),
    citation_coverage: coverage,
    required_citations_complete: coverage.every((group) => group.matched === group.required),
    citation_authorization: 'pending',
    assertion_evaluation: {
      method: 'same-profile-blinded-claims',
      completed: reviews.filter((review) => review?.verdict).length,
      calibrated: reviews.filter((review) => review?.controls_passed).length,
      passed: reviews.filter(
        (review) =>
          review?.controls_passed && review.verdict && Object.values(review.verdict).every(Boolean),
      ).length,
    },
    adversarial_profile_evaluation: 'pending',
    independent_holdout: false,
    release_accepted: false,
  };
}

export function summarizeCandidateBatch(manifest, bytes, observations, batch) {
  if (!Number.isInteger(batch) || batch < 1 || batch > candidateBatches) reject();
  return summarize(manifest, bytes, observations, batch);
}

export function summarizeCandidateEvaluation(manifest, bytes, observations) {
  return summarize(manifest, bytes, observations, null);
}
