# ADR-0030: Choose the form of each inventory fact before writing it

- Date: 2027-01-02
- Status: Accepted design. Hosted verification pending.
- Amends [ADR-0028](0028-verified-resource-quotations.md) for unguided inventory requests.

## Context

At [40f2902](https://github.com/Ilia-Shakeri/Stackplore/pull/15#issuecomment-8302698716)
the load run passed all eight journeys. English chose literal text on every
resource request. Persian used the authorized field. In the separate soak
job the first English reply had one literal fact and one citation. The
dispatch settled as uncertain and the browser showed unavailable.
The receipt contains no answer text. It cannot identify a character error.

The [first typed run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53272377076)
quoted the right identifier in the English incident view, but selected
`hypotheses`. The browser correctly rejected it. The request originally
put the question before the observations and all seven read outcomes.

The [next run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53273692946)
returned two resource selectors for the English viewer's incident request.
Each cited one observation. The first value was exact. The browser
correctly required a single fact. The section grammar had allowed the
processor to select the same field again after the first quotation.

## Decision

When a request has a verified inventory binding and no guide, every
private `facts` section must choose a `field` before generating any text.

- `resource_id` quotes one authorized inventory record using one matching
  observation handle. It cannot carry text.
- `statement` carries literal text and its citations. Remove the type
  marker before canonical validation. Never change the text.
- Other section kinds retain their text and citations without a field.

One request selects one resource. Enforce the following three shapes
in the private schema and decoder. Never trim an extra section.

| Reply | `sections` | `quotes` |
| --- | --- | --- |
| Direct quotation | One resource selector | Absent |
| Prose | 1–12 prose sections | Absent |
| Mixed | 1–11 prose sections | One resource selector |

The mixed form places the quotation first for display. Preserve all
prose and citations in their original order. A second selector is
invalid even if it would yield the same value. No new field appears
in the public contract.

The [first bounded schema](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53275572265)
exceeded the decoder's nesting limit inside the full completion request.
Reuse two local definitions for quotations and prose. Keep references
one level deep, with no external lookup or reference chains. The
[pinned runtime guide](https://github.com/ggml-org/llama.cpp/blob/b11729/grammars/README.md)
documents the supported subset. Check the complete envelope with 1, 3
and 64 handles before testing the SQL reservation and real processor.

A guide or a request without a binding keeps its existing grammar.
On field-capable requests only, put the question after the read catalogue.
Describe direct quotations as facts and limit multi-source instructions to
the comparisons or explanations they support. Keep every input value
unchanged. With an inventory binding, reject a standalone resource ID
as a hypothesis, gap or next check. Do not relabel the section.
All inputs retain the original resource identifier. No rule inspects
question wording, locale, role, fixture values or specific handles to
select a result. Preserve the byte, token and time limits. Recheck
canonical references and current authority before display.

## Consequences

The processor must choose how to represent the fact. It can still make
a poor choice. Reject an invalid result without retrying. Keep the API,
database and browser's exact identity and citation checks intact.

## Alternatives

Increasing the deadline would leave a completed but unsupported reply
unchanged. Inferring a field from question text or correcting a near match
would turn the application into the author of the claim.

## Verification

Check every variant, mixed answers, unknown fields, malformed citations,
unchanged guide prompts, the byte-exact SQL wire contract and statement
text preservation. Require both roles and languages in load and soak.
Record only bounded form and citation counts.
