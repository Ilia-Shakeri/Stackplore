import { verifyHostedMeasurement } from './hosted-evaluation.mjs';
import { hostedProfileIdentity } from './check-hosted-processor-linux.mjs';
import { summarizeSeedEvaluation } from './seed-evaluation.mjs';
import { seedEvaluationOutputTokens } from './seed-evaluation.mjs';

function reject() {
  throw new Error('seed_evaluation.invalid_parts');
}
// Keep the full diagnostic summary even when a completed pass has rejections.
export function requireStructuralCompletion(summary) {
  if (summary.seed_evaluation.structural_threshold_met !== true)
    throw new Error('seed_evaluation.incomplete_answers');
}

export function combineSeedEvaluations(manifest, bytes, parts, revision) {
  if (
    typeof revision !== 'string' ||
    revision.length !== 40 ||
    !/^[a-f0-9]{40}$/u.test(revision) ||
    !Array.isArray(parts) ||
    parts.length !== 3
  )
    reject();
  const seen = new Set();
  const observations = [];
  const measurements = [];
  for (const part of parts) {
    const measurement = verifyHostedMeasurement(part, revision, reject);
    const passes = part?.seed_evaluation?.parameters?.pass_ids;
    if (
      !Array.isArray(passes) ||
      passes.length !== 1 ||
      ![1, 2, 3].includes(passes[0]) ||
      seen.has(passes[0])
    )
      reject();
    seen.add(passes[0]);
    if (
      part.seed_evaluation.corpus_sha256 !== manifest.sha256 ||
      part.seed_evaluation.corpus_id !== manifest.corpus_id ||
      part.seed_evaluation.corpus_revision !== manifest.revision ||
      part.seed_evaluation.scope !== 'public-seed-development-only' ||
      part.seed_evaluation.release_accepted !== false ||
      part.seed_evaluation.parameters.output_token_limit !== seedEvaluationOutputTokens ||
      part.seed_evaluation.parameters.passes !== 1 ||
      part.seed_evaluation.parameters.per_case_deadline_ms !== 40000 ||
      part.seed_evaluation.parameters.pass_deadline_ms !== 1080000
    )
      reject();
    const summary = summarizeSeedEvaluation(
      manifest,
      bytes,
      part.seed_evaluation.observations,
      passes,
    );
    if (summary.totals.missing !== 0 || summary.totals.not_run !== 0) reject();
    measurements.push({ pass: passes[0], ...measurement });
    observations.push(...part.seed_evaluation.observations);
  }
  return {
    schema_version: 1,
    source_revision: revision,
    scope:
      'three independent hosted executions of public development material; not blind or human acceptance',
    profile: { ...hostedProfileIdentity },
    measurements: measurements.sort((a, b) => a.pass - b.pass),
    seed_evaluation: summarizeSeedEvaluation(manifest, bytes, observations),
  };
}
