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

## Decision

When a request has a verified inventory binding and no guide, every
private `facts` section must choose a `field` before generating any text.

- `resource_id` quotes one authorized inventory record using one matching
  observation handle. It cannot carry text.
- `statement` carries literal text and its citations. Remove the type
  marker before canonical validation. Never change the text.
- Other section kinds retain their text and citations without a field.

A guide or a request without a binding keeps its existing grammar.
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
