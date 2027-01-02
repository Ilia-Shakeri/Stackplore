# ADR-0033: Choose a direct observation or a section list before writing

- Date: 2027-01-02
- Status: Accepted design. Hosted checks pending.
- Extends [ADR-0032](0032-observation-citation-order.md). Private wire only.

## Evidence

[8.52](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226)
completed all 72 seed calls and 119/120 candidate responses. A question
about a trend from one reading ended uncertain after 40,040 ms. The
receipt contains no partial text. It cannot show how the request would
have ended. Some completed answers used three to five sections even for
a single record. The longest completed response took 30,986 ms.

Both languages passed 200 synthetic policy cases each. All 173 citations
used were authorized. One English and two Persian references were missing.
Only 65 reviews returned a verdict. No control pair passed.

## Decision

For a group of verified flat observations, choose the response shape before
writing. A direct object has exactly one kind, its own source list and text.
It closes at the end of the text. For a request needing multiple sections,
retain the original list with all 12 slots. Both variants use the same
closed section definition and the same citation set. The model must choose
the sources. Multiple relevant records may support one answer.

Expand a direct object to a one-element list only after a complete
generation. Reject mixed or ambiguous forms, unknown or repeated keys,
unowned references and invalid sections. Preserve text, tokens and order.
No post-generation pruning, invented references or follow-up calls.
A missing measurement can support a gap. It cannot establish a trend
or a cause.

## Boundaries and checks

Keep the pinned model, answer and review budgets, original rubric, access
checks and all inputs. No choice depends on a fixture, question wording,
provider name, synthetic marker or locale. Inventory quotations, guidance,
tools and arbitrary text keep their existing grammars.

Check the exact on-wire schema, maximum list, malformed and incomplete
responses, bilingual multi-source round trips and fallback isolation.
A short answer can omit support. Measure that explicitly alongside the
72 seed and 120 candidate responses. The same technical controls and
independent qualification requirements still apply.
