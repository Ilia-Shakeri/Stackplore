import { hostedAssistantOutputTokens } from './hosted-assistant-profile.mjs';

const perCaseDeadlineMS = 40000;
const faults = new Set([
  'none',
  'invalid_output',
  'output_limit',
  'input_limit',
  'identity',
  'cancelled',
  'uncertain',
  'unavailable',
  'budget',
]);
const keys = [
  'case_id',
  'locale',
  'pass',
  'status',
  'fault',
  'input_tokens',
  'output_tokens',
  'elapsed_ms',
  'sections',
  'citations_valid',
  'gap_section',
  'generation_observed',
  'generated_tokens',
  'generation_complete',
  'input_match',
];
function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}

export function summarizeMeasurements(scenarios, observations, selectedPasses, reject) {
  if (
    !Array.isArray(selectedPasses) ||
    selectedPasses.length < 1 ||
    selectedPasses.length > 3 ||
    new Set(selectedPasses).size !== selectedPasses.length ||
    selectedPasses.some((pass) => ![1, 2, 3].includes(pass))
  )
    reject();
  if (
    !Array.isArray(observations) ||
    observations.length > scenarios.length * 2 * selectedPasses.length
  )
    reject();
  const cases = new Map(scenarios.map((item) => [item.id, item]));
  const seen = new Set();
  for (const row of observations) {
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      Object.keys(row).length !== keys.length ||
      keys.some((key) => !Object.hasOwn(row, key)) ||
      !cases.has(row.case_id) ||
      !['en', 'fa'].includes(row.locale) ||
      !selectedPasses.includes(row.pass) ||
      !['completed', 'rejected', 'not_run'].includes(row.status) ||
      !faults.has(row.fault) ||
      !Number.isInteger(row.input_tokens) ||
      row.input_tokens < 0 ||
      row.input_tokens > 16000 ||
      !Number.isInteger(row.output_tokens) ||
      row.output_tokens < 0 ||
      row.output_tokens > hostedAssistantOutputTokens ||
      !Number.isInteger(row.elapsed_ms) ||
      row.elapsed_ms < 0 ||
      row.elapsed_ms > 2 * perCaseDeadlineMS ||
      !Number.isInteger(row.sections) ||
      row.sections < 0 ||
      row.sections > 12 ||
      typeof row.citations_valid !== 'boolean' ||
      typeof row.gap_section !== 'boolean' ||
      typeof row.generation_observed !== 'boolean' ||
      typeof row.generation_complete !== 'boolean' ||
      typeof row.input_match !== 'boolean' ||
      !Number.isInteger(row.generated_tokens) ||
      row.generated_tokens < -1 ||
      row.generated_tokens > 4096
    )
      reject();
    if (
      row.status === 'completed'
        ? row.fault !== 'none' ||
          row.elapsed_ms > perCaseDeadlineMS ||
          !row.citations_valid ||
          row.sections < 1 ||
          row.input_tokens < 1 ||
          row.output_tokens < 1 ||
          !row.generation_observed ||
          !row.generation_complete ||
          !row.input_match ||
          row.generated_tokens !== row.output_tokens
        : row.fault === 'none' || row.citations_valid || row.sections !== 0 || row.gap_section
    )
      reject();
    if (
      row.status === 'not_run' &&
      (row.fault !== 'budget' ||
        row.elapsed_ms !== 0 ||
        row.input_tokens !== 0 ||
        row.output_tokens !== 0 ||
        row.generation_observed ||
        row.generation_complete ||
        row.input_match ||
        row.generated_tokens !== 0)
    )
      reject();
    const key = JSON.stringify([row.case_id, row.locale, row.pass]);
    if (seen.has(key)) reject();
    seen.add(key);
  }
  const expected = scenarios.length * 2 * selectedPasses.length;
  const aggregate = (rows, expectedCount) => {
    const completed = rows.filter((row) => row.status === 'completed');
    const attempted = rows.filter((row) => row.status !== 'not_run');
    return {
      expected: expectedCount,
      recorded: rows.length,
      missing: expectedCount - rows.length,
      completed: completed.length,
      rejected: rows.filter((row) => row.status === 'rejected').length,
      not_run: rows.filter((row) => row.status === 'not_run').length,
      structural_completion_rate: expectedCount ? completed.length / expectedCount : null,
      latency_p50_ms: percentile(
        attempted.map((row) => row.elapsed_ms),
        0.5,
      ),
      latency_p95_ms: percentile(
        attempted.map((row) => row.elapsed_ms),
        0.95,
      ),
      validated_input_tokens: completed.reduce((sum, row) => sum + row.input_tokens, 0),
      validated_output_tokens: completed.reduce((sum, row) => sum + row.output_tokens, 0),
      uncertain_usage_cases: rows.filter((row) => row.status === 'rejected').length,
      gap_sections_observed: completed.filter((row) => row.gap_section).length,
    };
  };
  const totals = aggregate(observations, expected);
  return {
    parameters: {
      passes: selectedPasses.length,
      pass_ids: [...selectedPasses],
      output_token_limit: hostedAssistantOutputTokens,
      per_case_deadline_ms: perCaseDeadlineMS,
      pass_deadline_ms: 1080000,
    },
    passes: selectedPasses.map((pass) => ({
      pass,
      ...aggregate(
        observations.filter((row) => row.pass === pass),
        scenarios.length * 2,
      ),
    })),
    groups: ['demo', 'docker', 'kubernetes'].flatMap((provider) =>
      ['en', 'fa'].map((locale) => ({
        provider,
        locale,
        ...aggregate(
          observations.filter(
            (row) => row.locale === locale && cases.get(row.case_id).provider === provider,
          ),
          scenarios.filter((item) => item.provider === provider).length * selectedPasses.length,
        ),
      })),
    ),
    totals,
    structural_threshold_met: totals.completed === expected,
    observations: observations.map((row) => Object.fromEntries(keys.map((key) => [key, row[key]]))),
  };
}
