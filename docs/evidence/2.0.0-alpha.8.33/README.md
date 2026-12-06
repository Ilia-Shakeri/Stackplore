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

## Tagged source

The docs and captures are included in tag `v2.0.0-alpha.8.33` at
`635f37f8bc40dccf5e8449effc866e27bcfb6766`.
The tag passed all eight verification jobs, including the browser and
active Compose and Helm. [Exact-tag checks](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47644418557)

The tagged package built and started on the runner. The dependency
scan stopped publication after reporting high-severity CVE-2026-137197
in `cross-spawn` 7.1.0. The tag records the source checked in that run.
The next preview pins the patched dependency at 7.1.2.
[Failed package scan](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47644418607) · [Security patch](../2.0.0-alpha.8.34/README.md)

## Capacity evidence

A separate read-priority run from `eae0602` passed the end-to-end capacity
gate on an AMD EPYC 9V45. p95 was 56 ms off, 124 ms enabled idle and 26 ms
generating. All 80 busy reads overlapped real generation. English and
Persian passed. The balanced attempt at `fa758a9` ran on an AMD EPYC 9V74.
The Persian journey timed out and the complete bilingual decision failed.
Its English diagnostics measured 32 ms off and 43 ms active.
[Capacity scope and both receipts](../../v2/stable-release-checklist.md#december-6-frontend-checkpoint)

The one-hour read and interface soak from `fa758a9` passed on Intel Xeon
Platinum 8573C. It completed 100 cycles, 8,000 reads, 200 health checks and
100 cleared views. Its maximum cycle read p95 was 164 ms.
[One-hour soak receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832503/artifacts/15985602914)

The version 2 stable checklist still includes the independent quality
review and field pilot. [Stable release acceptance](../../v2/stable-release-checklist.md)

