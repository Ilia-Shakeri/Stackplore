import { describe, expect, it } from 'vitest';
import { parseAssistantRunResponse } from './assistant-response';
import { assistantReadyFixture, assistantRunId } from './assistant-fixture.test-support';

describe('selected guide answer boundary', () => {
  const guidanceFixture = () => {
    const base = assistantReadyFixture();
    const resource = base.citations[0];
    if (resource === undefined) throw new Error('Missing fixture');
    const reference = {
      corpus_id: 'ops',
      version: 2,
      digest: 'a'.repeat(64),
      document_id: 'guide',
      locale: 'en',
      generation: 0,
    };
    const guide = {
      ...resource,
      id: `ev_${'d'.repeat(64)}`,
      kind: 'document',
      document_reference: reference,
    };
    const ready = {
      ...base,
      citations: [resource, guide],
      coverage: ['inventory', 'reviewed_document'].map((tool) => ({
        tool,
        availability: 'available',
        completeness: 'complete',
        records: 1,
        more_available: false,
      })),
      answer: {
        sections: [
          ...base.answer.sections,
          { kind: 'next_checks', text: 'Review the selected guidance.', citations: [guide.id] },
        ],
      },
    };
    const parseSection = (kind: string, citations: string[]) =>
      parseAssistantRunResponse(
        {
          ...ready,
          answer: {
            sections: [{ kind, text: 'Review the selected guidance.', citations }],
          },
        },
        assistantRunId,
      );
    const guideCitations = [[guide.id], [resource.id, guide.id], [guide.id, resource.id]];
    return { ready, resource, guide, reference, parseSection, guideCitations };
  };

  it.each(['facts', 'gaps'])('rejects guide citations in %s, even with evidence', (kind) => {
    const { parseSection, guideCitations } = guidanceFixture();
    for (const ids of guideCitations) expect(() => parseSection(kind, ids)).toThrow();
  });

  it.each(['hypotheses', 'next_checks'])('allows guide citations in %s', (kind) => {
    const { parseSection, guideCitations } = guidanceFixture();
    for (const ids of guideCitations) expect(parseSection(kind, ids).content_state).toBe('ready');
  });

  it('allows gaps with or without observed evidence and requires evidence for facts', () => {
    const { parseSection, resource } = guidanceFixture();
    expect(parseSection('gaps', []).content_state).toBe('ready');
    expect(parseSection('gaps', [resource.id]).content_state).toBe('ready');
    expect(() => parseSection('facts', [])).toThrow();
  });

  it('requires exact coverage and a closed document reference', () => {
    const { ready, resource, guide, reference } = guidanceFixture();
    const parsed = parseAssistantRunResponse(ready, assistantRunId);
    expect(parsed.content_state).toBe('ready');
    expect(() =>
      parseAssistantRunResponse({ ...ready, coverage: ready.coverage.slice(0, 1) }, assistantRunId),
    ).toThrow();
    expect(() =>
      parseAssistantRunResponse(
        {
          ...ready,
          citations: [
            resource,
            { ...guide, document_reference: { ...reference, href: 'https://unapproved.invalid' } },
          ],
        },
        assistantRunId,
      ),
    ).toThrow();
  });
});
