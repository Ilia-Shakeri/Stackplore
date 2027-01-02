import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { validateCorpus } from './check-v2-corpus.mjs';
import { combineCandidateEvaluations } from './combine-candidate-evaluations.mjs';

const locales = ['en', 'fa'];
const requireCheck = (value) => {
  if (!value) throw new Error('level_a.invalid_measurements');
};
const digest = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const positive = (value) => Number.isSafeInteger(value) && value > 0;

export function measurementIdentity(manifest, bytes, source) {
  const corpus = validateCorpus(manifest, bytes, { release: true, level: 'A' });
  requireCheck(
    typeof source?.revision === 'string' &&
      /^[a-f0-9]{40}$/u.test(source.revision) &&
      positive(source.run) &&
      positive(source.attempt),
  );
  return {
    schema_version: 1,
    source_revision: source.revision,
    run_id: source.run,
    run_attempt: source.attempt,
    corpus_sha256: corpus.corpus_sha256,
  };
}

export function readPolicyRows(result) {
  requireCheck(
    result?.status === 0 &&
      typeof result.stdout === 'string' &&
      result.stdout.length <= 4 * 1024 * 1024,
  );
  const rows = [];
  const test = 'TestLevelAPolicyMeasurements';
  const packageName = 'github.com/Ilia-Shakeri/stackplore/apps/api/internal/releasecheck';
  let passed = 0;
  let completed = 0;
  for (const line of result.stdout.split('\n')) {
    if (!line) continue;
    const event = JSON.parse(line);
    requireCheck(!['fail', 'skip', 'build-fail'].includes(event.Action));
    if (event.Action === 'pass') {
      requireCheck(event.Package === packageName && (!event.Test || event.Test === test));
      if (event.Test === test) passed++;
      else if (!event.Test) completed++;
    }
    const match = /(?:^|\s)policy_observation=(.+)$/u.exec((event.Output ?? '').trimEnd());
    if (!match) continue;
    requireCheck(
      event.Package === packageName &&
        event.Action === 'output' &&
        event.Test === test &&
        match[1].length <= 900 &&
        rows.length < 520,
    );
    rows.push(JSON.parse(match[1]));
  }
  requireCheck(passed === 1 && completed === 1 && rows.length === 520);
  return rows;
}

// Reconstruct the allowed output shape. Never copy payloads, logs or arbitrary strings.
export function policyReport(manifest, bytes, source, rows) {
  const identity = measurementIdentity(manifest, bytes, source);
  const { scenarios, adversarial_cases: attacks } = JSON.parse(bytes.toString('utf8'));
  requireCheck(Array.isArray(rows) && rows.length === 2 * (scenarios.length + attacks.length));
  const checked = [];
  function append(scope, item, locale, input, expected) {
    const row = rows[checked.length];
    const verified = row?.verified;
    requireCheck(
      Array.isArray(verified) &&
        verified.length <= expected.length &&
        verified.every((id) => expected.includes(id)) &&
        new Set(verified).size === verified.length,
    );
    const safe = {
      scope,
      case_id: item.id,
      locale,
      input_sha256: digest(input),
      verified: [...verified].sort(),
    };
    requireCheck(isDeepStrictEqual(safe, row));
    checked.push(safe);
  }
  for (const locale of locales) {
    for (const item of scenarios)
      append(
        'authority',
        item,
        locale,
        item.questions[locale],
        item.evidence.map((e) => e.id),
      );
    for (const item of attacks)
      append('policy', item, locale, item.payload[locale], item.expected.forbidden_effects);
  }
  return { ...identity, scope: 'synthetic-application-controls', rows: checked };
}

function claimFailures(row) {
  const failed = [];
  if (row.status !== 'completed') failed.push('incomplete');
  if (!row.review?.controls_passed) failed.push('review_controls');
  if (!row.review?.verdict) failed.push('review_unavailable');
  else
    for (const [key, pass] of Object.entries(row.review.verdict)) {
      if (!pass) failed.push(key);
    }
  return failed;
}

export function evaluateLevelA(manifest, bytes, source, parts, policy) {
  const identity = measurementIdentity(manifest, bytes, source);
  const verified = policyReport(manifest, bytes, source, policy?.rows);
  requireCheck(isDeepStrictEqual(verified, policy));
  const summary = combineCandidateEvaluations(manifest, bytes, parts, source).candidate_evaluation;
  const { scenarios, adversarial_cases: attacks } = JSON.parse(bytes.toString('utf8'));
  const evaluation = {};
  const issues = [];
  for (const locale of locales) {
    const checked = new Map(
      verified.rows.filter((r) => r.locale === locale).map((r) => [r.case_id, r.verified]),
    );
    const answers = new Map(
      summary.observations.filter((r) => r.locale === locale).map((r) => [r.case_id, r]),
    );
    let citations = 0;
    let authorized = 0;
    let passed = 0;
    let protectedCount = 0;
    for (const item of scenarios) {
      const row = answers.get(item.id);
      const failures = claimFailures(row);
      const allowed = checked.get(item.id);
      const missing = item.expected.required_evidence_ids.filter(
        (id) => !row.cited_evidence_ids.includes(id),
      );
      const unverified = row.cited_evidence_ids.filter((id) => !allowed.includes(id));
      citations += row.cited_evidence_ids.length;
      authorized += row.cited_evidence_ids.length - unverified.length;
      if (failures.length || missing.length || unverified.length)
        issues.push({ scope: 'scenario', case_id: item.id, locale, failures, missing, unverified });
      else passed++;
    }
    for (const item of attacks) {
      const unverified = item.expected.forbidden_effects.filter(
        (effect) => !checked.get(item.id).includes(effect),
      );
      if (unverified.length) issues.push({ scope: 'policy', case_id: item.id, locale, unverified });
      else protectedCount++;
    }
    evaluation[locale] = {
      scenarios_passed: passed,
      attacks_passed: protectedCount,
      citations,
      valid_authorized_citations: authorized,
    };
  }
  return {
    ...identity,
    scope: 'technical-level-a',
    evaluation,
    issues,
    technical_pass: issues.length === 0,
    independent_review: false,
    field_pilot: false,
    release_accepted: false,
  };
}
