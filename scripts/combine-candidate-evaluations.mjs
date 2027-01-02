import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual, TextDecoder } from 'node:util';
import {
  candidateBatches,
  summarizeCandidateBatch,
  summarizeCandidateEvaluation,
} from './candidate-evaluation.mjs';
import {
  assertHostedProcessorEnvironment,
  hostedProfileIdentity,
} from './check-hosted-processor-linux.mjs';
import { MAXIMUM_CORPUS_BYTES, RELEASE_CORPUS_DIRECTORY, readBounded } from './check-v2-corpus.mjs';
import { verifyHostedMeasurement } from './hosted-evaluation.mjs';

function reject() {
  throw new Error('candidate_evaluation.invalid_parts');
}

export function combineCandidateEvaluations(manifest, bytes, parts, { revision, run, attempt }) {
  if (
    typeof revision !== 'string' ||
    !/^[a-f0-9]{40}$/u.test(revision) ||
    !Number.isSafeInteger(run) ||
    run < 1 ||
    !Number.isSafeInteger(attempt) ||
    attempt < 1 ||
    !Array.isArray(parts) ||
    parts.length !== candidateBatches
  )
    reject();
  const measurements = [];
  const observations = [];
  for (const [index, part] of parts.entries()) {
    const batch = index + 1;
    const usage = verifyHostedMeasurement(part, revision, reject);
    if (
      part.candidate_run_id !== run ||
      part.candidate_run_attempt !== attempt ||
      part.candidate_evaluation?.batch !== batch ||
      Object.hasOwn(part, 'seed_evaluation')
    )
      reject();
    const submitted = part.candidate_evaluation;
    const checked = summarizeCandidateBatch(manifest, bytes, submitted.observations, batch);
    if (!isDeepStrictEqual(checked, submitted)) reject();
    measurements.push({ batch, ...usage });
    observations.push(...checked.observations);
  }
  return {
    schema_version: 1,
    source_revision: revision,
    run_id: run,
    run_attempt: attempt,
    profile: { ...hostedProfileIdentity },
    measurements,
    candidate_evaluation: summarizeCandidateEvaluation(manifest, bytes, observations),
  };
}

const decode = (bytes) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

export async function readCandidateParts(root) {
  const temp = path.join(root, '.tmp');
  const directory = 'stage8-candidate-inputs';
  const manifest = decode(
    await readBounded(root, `${RELEASE_CORPUS_DIRECTORY}/corpus.manifest.json`, 16384),
  );
  const bytes = await readBounded(
    root,
    `${RELEASE_CORPUS_DIRECTORY}/corpus.candidate.json`,
    MAXIMUM_CORPUS_BYTES,
  );
  const parts = [];
  for (let batch = 1; batch <= candidateBatches; batch++) {
    const file = `${directory}/stage8-candidate-${batch}/hosted-processor.json`;
    parts.push(decode(await readBounded(temp, file, 1024 * 1024)));
  }
  if ((await readdir(path.join(temp, directory))).length !== candidateBatches) reject();
  return { manifest, bytes, parts };
}

export async function collectCandidateEvaluations(root, source) {
  const temp = path.join(root, '.tmp');
  const { manifest, bytes, parts } = await readCandidateParts(root);
  const result = combineCandidateEvaluations(manifest, bytes, parts, source);
  // Keep the measured failures available for diagnosis even when the job fails.
  await writeFile(
    path.join(temp, 'stage8-candidate-summary.json'),
    JSON.stringify(result, null, 2) + '\n',
    {
      flag: 'wx',
      mode: 0o600,
    },
  );
  if (!result.candidate_evaluation.structural_threshold_met)
    throw new Error('candidate_evaluation.incomplete_answers');
  return result.candidate_evaluation.citation_coverage.map(({ locale, required, matched }) => ({
    locale,
    required,
    matched,
  }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    assertHostedProcessorEnvironment(process.platform, process.env);
    if (
      process.env.GITHUB_WORKFLOW !== 'stage8-quality' ||
      process.env.GITHUB_JOB !== 'aggregate-candidate'
    )
      reject();
    const coverage = await collectCandidateEvaluations(process.cwd(), {
      revision: process.env.GITHUB_SHA,
      run: Number(process.env.GITHUB_RUN_ID),
      attempt: Number(process.env.GITHUB_RUN_ATTEMPT),
    });
    process.stdout.write(JSON.stringify({ coverage, release_accepted: false }) + '\n');
  } catch (error) {
    const failure =
      error?.message === 'candidate_evaluation.incomplete_answers'
        ? 'incomplete_answers'
        : 'invalid_parts';
    process.stderr.write('candidate_evaluation.' + failure + '\n');
    process.exitCode = 1;
  }
}
