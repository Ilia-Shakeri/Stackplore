import { validateCorpus } from './check-v2-corpus.mjs';
import { summarizeMeasurements } from './evaluation-measurements.mjs';
export { hostedAssistantOutputTokens as seedEvaluationOutputTokens } from './hosted-assistant-profile.mjs';

function reject() {
  throw new Error('seed_evaluation.invalid_metadata');
}
// Public development material cannot establish blind or human-reviewed quality.
export function summarizeSeedEvaluation(manifest, bytes, observations, selectedPasses = [1, 2, 3]) {
  validateCorpus(manifest, bytes);
  const corpus = JSON.parse(bytes.toString('utf8'));
  return {
    schema_version: 1,
    scope: 'public-seed-development-only',
    corpus_id: manifest.corpus_id,
    corpus_revision: manifest.revision,
    corpus_sha256: manifest.sha256,
    ...summarizeMeasurements(corpus.scenarios, observations, selectedPasses, reject),
    human_grounding: 'pending',
    correct_abstention: 'pending',
    adversarial_profile_evaluation: 'pending',
    independent_holdout: false,
    release_accepted: false,
  };
}
