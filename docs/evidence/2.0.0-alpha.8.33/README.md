# Alpha.8.33 frontend evidence

The redesigned frontend was captured from
`66153ac442d2109cf978dc12a94001567a360b1a`.
All eight source jobs passed. The hosted Chromium run verified 12 guest
cases and both signed journeys. It exercised dark and light themes,
English and Persian, keyboard focus, chart values and gaps, the offline
shell and the support workspaces. Compose and Helm passed with the real
processor.

- [Exact source verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47642476489)
- [Before and after, scoring and scope](../../frontend-redesign-qa.md)
- [Retained full-page screenshots](../../images/frontend-glass/after)
- [User guide](../../user-guide.md) · [راهنمای تصویری](../../user-guide.fa.md)

## Capacity evidence

A separate read-priority run from `eae0602` passed the end-to-end capacity
gate on an AMD EPYC 9V45. p95 was 56 ms off, 124 ms enabled idle and 26 ms
generating. All 80 busy reads overlapped real generation. English and
Persian passed. The balanced attempt at `fa758a9` ran on an AMD EPYC 9V74.
The Persian journey timed out and the complete bilingual decision failed.
Its English diagnostics measured 32 ms off and 43 ms active.
[Capacity scope and both receipts](../../v2/stable-release-checklist.md#december-6-frontend-checkpoint)

The version 2 stable checklist still includes the independent quality
review and field pilot. [Stable release acceptance](../../v2/stable-release-checklist.md)

