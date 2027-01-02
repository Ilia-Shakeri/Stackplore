# ADR-0028: Quote a resource ID from a single authorized observation

- Status: Accepted design, hosted verification pending
- Date: 2026-12-30
- Scope: Private local processor output
- Extends [ADR-0019](0019-request-local-citation-handles.md) and [ADR-0024](0024-compact-observation-reference-metadata.md)

## Context

The [8.48 load and soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336)
completed both load journeys and 100 soak cycles. In the following Persian
viewer journey, a 46-byte value failed the exact resource identity check.
The final dispatch completed in 15,205 ms with one fact and one citation.
The receipt excludes text. It cannot locate the change between generation
and display. Keep the failed job and the exact comparison.

## Decision

Only an inventory witness checked against the selected resource and current
source, versions, range and recovery generation may bind its resource ID.
The inference request carries this value as server metadata. The gateway
checks the literal record and citation against it, seals a detached binding
before calling the backend and clears the binding on consumption. A guide,
user question, log line, other read or unknown record cannot grant a binding.

Keep the full literal value in the authorized evidence. When a guide is
present, retain the original document prompt and schema without field
selection. [The first run](https://github.com/Ilia-Shakeri/Stackplore/pull/15#issuecomment-8221067699)
showed that extra inventory instructions could disrupt a Persian guide
quotation even when the citation was correct. For observation-only requests a local processor
may explicitly select one field in place of transcribing an opaque identifier.
The private section must have exactly three fields. Its kind must be
`facts`, its field must be `resource_id` and its citations array must contain
one eligible observation handle. No free text, additional keys, other fields
or mixed citations are allowed in this form. Never include the expected value
in the question, instructions or generation schema.

Resolve that selection from the same counted request. Apply the existing
reference checks, serialized byte limit, canonical decoding and current
authorization. Reject a conflicting standalone resource ID. Never edit a
literal, guess the nearest identifier, scan prose for replacement tokens,
issue a second request or read another provider. Ordinary replies still
use text. The public contract, stored evidence and billing units stay intact.

## Verification and limits

Test original evidence, detached authority, invalid records, mixed output,
unknown handles, role revocation and cleanup. Keep the English and Persian
administrator and viewer journeys and the 40-second deadline. A diagnostic
may identify the private section form and count citations. It may never
store the generated value, handle or answer text.

This prevents a selected resource field from drifting during transcription.
It does not prove that every natural-language assertion is supported. The
[publication rules](0027-release-acceptance.md) still require every case.

[ADR-0030](0030-inventory-fact-selection.md) requires an explicit selector
for prose facts as well as field quotations on eligible inventory requests.
