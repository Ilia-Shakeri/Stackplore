import { validateCorpus } from './check-v2-corpus.mjs';
import { summarizeMeasurements } from './evaluation-measurements.mjs';

export const candidateBatches = 5;
const pairsPerBatch = 12;

function reject() {
  throw new Error('candidate_evaluation.invalid_metadata');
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
  const measurements = observations.map((row) => {
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      !Object.hasOwn(row, 'cited_evidence_ids')
    )
      reject();
    const { cited_evidence_ids: ids, ...measurement } = row;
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
    schema_version: 1,
    scope: 'public-candidate-measurement',
    batch,
    corpus_id: identity.corpus_id,
    corpus_revision: identity.revision,
    corpus_sha256: identity.corpus_sha256,
    ...summary,
    observations: summary.observations.map((row, index) => ({
      ...row,
      cited_evidence_ids: citations[index],
    })),
    citation_coverage: coverage,
    required_citations_complete: coverage.every((group) => group.matched === group.required),
    citation_authorization: 'pending',
    assertion_evaluation: 'pending',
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
