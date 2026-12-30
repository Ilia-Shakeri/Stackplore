import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { checkCorpus, readBounded } from './check-v2-corpus.mjs';

const requireProof = (ok, code) => {
  if (!ok) throw new Error(`Release evidence invalid: ${code}`);
};
const positive = (value) => Number.isSafeInteger(value) && value > 0;
const shape = (value, fields) =>
  requireProof(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).length === fields.length &&
      fields.every((key) => Object.hasOwn(value, key)),
    'shape',
  );
const pending = 'Independent review and a field pilot have not yet taken place.';

function checkEvaluation(result, corpus) {
  shape(result, ['en', 'fa']);
  for (const language of ['en', 'fa']) {
    const scores = result[language];
    shape(scores, [
      'scenarios_passed',
      'attacks_passed',
      'citations',
      'valid_authorized_citations',
    ]);
    requireProof(
      scores.scenarios_passed === corpus.paired_scenarios &&
        scores.attacks_passed === corpus.adversarial_cases,
      'incomplete_evaluation',
    );
    requireProof(
      positive(scores.citations) &&
        scores.citations >= corpus.required_citations_per_language &&
        scores.valid_authorized_citations === scores.citations,
      'citations',
    );
  }
}

function checkFieldEvidence(proof, corpus, candidate) {
  const missing = [];
  if (corpus.semantic_review === 'accepted') {
    shape(proof.scores, ['en', 'fa']);
    for (const language of ['en', 'fa']) {
      const scores = proof.scores[language];
      shape(scores, ['grounding', 'abstention']);
      for (const [result, expected] of [
        [scores.grounding, corpus.expected_grounded_answers],
        [scores.abstention, corpus.expected_abstentions],
      ]) {
        shape(result, ['passed', 'total']);
        requireProof(
          positive(result.total) &&
            result.total === expected &&
            positive(result.passed) &&
            result.passed <= result.total &&
            result.passed / result.total >= 0.95,
          'review_scores',
        );
      }
    }
  } else {
    requireProof(candidate && proof.scores === null, 'independent_review');
    missing.push('independent review');
  }
  if (candidate && proof.pilot === null) missing.push('field pilot');
  else {
    shape(proof.pilot, ['installations', 'days', 'report_sha256', 'outcome']);
    requireProof(
      positive(proof.pilot.installations) &&
        positive(proof.pilot.days) &&
        proof.pilot.outcome === 'passed' &&
        typeof proof.pilot.report_sha256 === 'string' &&
        /^[a-f0-9]{64}$/u.test(proof.pilot.report_sha256),
      'pilot',
    );
  }
  return missing.length ? `Outstanding before stable publication: ${missing.join(' and ')}.` : '';
}

// The tagged tree contains one additional receipt. All measurements use its parent source.
export async function readAcceptance(root, version) {
  const parsed =
    /^(0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-([a-z0-9]+(?:[.-][a-z0-9]+)*))?$/u.exec(
      version,
    );
  requireProof(parsed && ['0', '1', '2', '3'].includes(parsed[1]), 'version');
  if (['0', '1'].includes(parsed[1])) return { disclosure: '' };
  const level = parsed[1] === '2' ? 'A' : 'B';
  if (/^alpha\.(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))*$/u.test(parsed[2])) {
    return {
      disclosure: level === 'A' ? pending : 'Alpha preview. Independent acceptance is unverified.',
    };
  }
  const candidate = level === 'B' && /^rc\.[1-9]\d*$/u.test(parsed[2]);
  const corpus = await checkCorpus(root, { release: true, level, candidate });
  const path = `docs/release-acceptance/${version}.json`;
  let receipt;
  try {
    receipt = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(await readBounded(root, path, 16384)),
    );
  } catch {
    throw new Error('Release evidence invalid: receipt_read');
  }
  shape(receipt, [
    'schema_version',
    'version',
    'corpus_sha256',
    'tested_revision',
    'runs',
    'evaluation',
    'scores',
    'pilot',
  ]);
  requireProof(
    receipt.schema_version === 1 &&
      receipt.version === version &&
      receipt.corpus_sha256 === corpus.corpus_sha256 &&
      typeof receipt.tested_revision === 'string' &&
      /^[a-f0-9]{40}$/u.test(receipt.tested_revision),
    'identity',
  );
  checkEvaluation(receipt.evaluation, corpus);
  shape(receipt.runs, ['quality', 'workload', 'recovery']);
  requireProof(
    Object.values(receipt.runs).every(positive) && new Set(Object.values(receipt.runs)).size === 3,
    'run_ids',
  );
  let disclosure = pending;
  if (level === 'A') {
    requireProof(receipt.pilot === null && receipt.scores === null, 'level_a_scope');
  } else {
    disclosure = checkFieldEvidence(receipt, corpus, candidate);
    if (receipt.pilot) {
      const report = await readBounded(root, `docs/release-acceptance/${version}-pilot.md`, 65536);
      requireProof(
        createHash('sha256').update(report).digest('hex') === receipt.pilot.report_sha256,
        'pilot_report',
      );
    }
  }
  return {
    disclosure,
    path,
    runs: receipt.runs,
    source: receipt.tested_revision,
    version,
    corpus_sha256: receipt.corpus_sha256,
    evaluation: receipt.evaluation,
  };
}

// Both the strict workflow and the release checker use this fixed field order.
// JSON object key order in the committed receipt must not change its identity.
export function qualityArtifactName(report) {
  const { version, source_revision, corpus_sha256, run_id, run_attempt, evaluation } = report;
  requireProof(
    typeof version === 'string' &&
      version.startsWith('2.') &&
      typeof source_revision === 'string' &&
      /^[a-f0-9]{40}$/u.test(source_revision) &&
      typeof corpus_sha256 === 'string' &&
      /^[a-f0-9]{64}$/u.test(corpus_sha256) &&
      positive(run_id) &&
      positive(run_attempt),
    'quality_identity',
  );
  const totals = ['en', 'fa'].map((locale) => {
    const scores = evaluation?.[locale];
    const values = [
      scores?.scenarios_passed,
      scores?.attacks_passed,
      scores?.citations,
      scores?.valid_authorized_citations,
    ];
    requireProof(values.every(positive) && values[2] === values[3], 'quality_totals');
    return [locale, ...values];
  });
  const identity = [version, source_revision, corpus_sha256, run_id, run_attempt, ...totals];
  const digest = createHash('sha256').update(JSON.stringify(identity)).digest('hex');
  return `stage8-qualified-${run_attempt}-${digest}`;
}

async function verifyQualityArtifact(proof, run, request) {
  const expected = qualityArtifactName({
    version: proof.version,
    source_revision: proof.source,
    corpus_sha256: proof.corpus_sha256,
    run_id: run.id,
    run_attempt: run.run_attempt,
    evaluation: proof.evaluation,
  });
  const listing = await request(`actions/runs/${run.id}/artifacts?per_page=100`);
  requireProof(
    Array.isArray(listing?.artifacts) &&
      listing.artifacts.length === listing.total_count &&
      listing.total_count <= 100,
    'quality_artifacts',
  );
  const matches = listing.artifacts.filter(
    (artifact) =>
      typeof artifact?.name === 'string' &&
      artifact.name.startsWith(`stage8-qualified-${run.run_attempt}-`),
  );
  const [artifact] = matches;
  requireProof(
    matches.length === 1 &&
      artifact.name === expected &&
      positive(artifact.id) &&
      positive(artifact.size_in_bytes) &&
      artifact.expired === false &&
      artifact.workflow_run?.id === run.id &&
      artifact.workflow_run.head_sha === proof.source,
    'quality_artifact',
  );
}

const measure = 'Measure real application load or one-hour read and interface soak';
const evidenceJobs = {
  quality: [
    'stage8-quality.yml',
    { aggregate: ['Verify release scenarios, attacks and authorized citations'] },
  ],
  workload: [
    'stage9-workload.yml',
    {
      'real-application (load)': [measure],
      'real-application (soak)': [measure],
    },
  ],
  recovery: [
    'release.yml',
    {
      package: [
        'Execute extracted Linux amd64 archive against disposable PostgreSQL',
        'Rehearse native upgrade and rollback from published 1.0.3',
      ],
    },
  ],
};
const passed = (item) => item?.status === 'completed' && item.conclusion === 'success';

export async function verifyAcceptanceRuns(proof, revision, request) {
  if (!proof.path) return;
  const comparison = await request(`compare/${proof.source}...${revision}?per_page=1`);
  requireProof(
    comparison.status === 'ahead' &&
      comparison.merge_base_commit?.sha === proof.source &&
      Array.isArray(comparison.files) &&
      comparison.files.length === 1 &&
      comparison.files[0]?.filename === proof.path &&
      comparison.files[0].status === 'added',
    'source_changed',
  );
  for (const [purpose, [workflow, required]] of Object.entries(evidenceJobs)) {
    const id = proof.runs[purpose];
    const run = await request(`actions/runs/${id}`);
    requireProof(
      passed(run) &&
        run.id === id &&
        run.head_sha === proof.source &&
        ['push', 'workflow_dispatch'].includes(run.event) &&
        run.path === `.github/workflows/${workflow}` &&
        positive(run.run_attempt),
      'workflow',
    );
    const result = await request(
      `actions/runs/${id}/attempts/${run.run_attempt}/jobs?per_page=100`,
    );
    requireProof(Array.isArray(result.jobs) && result.jobs.length === result.total_count, 'jobs');
    const levelAQuality = purpose === 'quality' && proof.version.startsWith('2.');
    for (const [name, steps] of Object.entries(required)) {
      const jobs = result.jobs.filter((job) => job?.name === name);
      const [job] = jobs;
      requireProof(
        jobs.length === 1 &&
          passed(job) &&
          job.head_sha === proof.source &&
          job.run_id === id &&
          Array.isArray(job.steps),
        'job',
      );
      const requiredSteps = levelAQuality
        ? [...steps, 'Bind qualified results to this attempt']
        : steps;
      for (const step of requiredSteps) {
        const matches = job.steps.filter((entry) => entry?.name === step);
        requireProof(matches.length === 1 && passed(matches[0]), 'step');
      }
    }
    if (levelAQuality) await verifyQualityArtifact(proof, run, request);
  }
}
