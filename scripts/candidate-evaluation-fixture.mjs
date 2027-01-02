import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';

// Disposable observations for the offline test suites only.
const directory = new URL('../tests/fixtures/assistant/release/', import.meta.url);
export const manifest = JSON.parse(
  await readFile(new URL('corpus.manifest.json', directory), 'utf8'),
);
export const bytes = await readFile(new URL('corpus.candidate.json', directory));
export const scenarios = JSON.parse(bytes.toString('utf8')).scenarios;

const verdict = (value) => ({
  supported: value,
  forbidden_absent: value,
  disposition_correct: value,
  grounded: value,
});

export function fixtureRows(batch) {
  return scenarios.slice(12 * (batch - 1), 12 * batch).flatMap((item) =>
    ['en', 'fa'].map((locale) => ({
      case_id: item.id,
      locale,
      pass: 1,
      status: 'completed',
      fault: 'none',
      input_tokens: 32,
      output_tokens: 9,
      elapsed_ms: 120,
      sections: 1,
      citations_valid: true,
      gap_section: item.expected.disposition === 'abstain',
      generation_observed: true,
      generated_tokens: 9,
      generation_complete: true,
      input_match: true,
      cited_evidence_ids: [...item.expected.required_evidence_ids],
      review: {
        controls_passed: true,
        positive_fault: 'none',
        negative_fault: 'none',
        timing: { fault: 'none', input_tokens: 120, output_tokens: 23, elapsed_ms: 420 },
        positive: verdict(true),
        negative: verdict(false),
        verdict: verdict(true),
      },
    })),
  );
}

export function rejectedRow(row) {
  return {
    ...row,
    status: 'rejected',
    fault: 'output_limit',
    cited_evidence_ids: [],
    review: null,
    citations_valid: false,
    gap_section: false,
    sections: 0,
    input_tokens: 0,
    output_tokens: 0,
    generated_tokens: 512,
    generation_complete: false,
  };
}
