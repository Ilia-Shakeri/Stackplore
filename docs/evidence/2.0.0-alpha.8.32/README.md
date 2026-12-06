# Alpha.8.32 desktop and load evidence

Source `940f9ff5b9ef5fcc926f2ca8861fe23f378affae` passed all eight
verification jobs. The browser used Chromium, a signed-in synthetic
installation, and a 1,280 × 960 viewport. The four full-page images come
from the same browser gate.

| Locale | Dark | Light |
| --- | --- | --- |
| English | [Dashboard](../../images/2.0.0-alpha.8.32/dashboard-en-1280-dark.png) | [Dashboard](../../images/2.0.0-alpha.8.32/dashboard-en-1280-light.png) |
| فارسی | [داشبورد](../../images/2.0.0-alpha.8.32/dashboard-fa-1280-dark.png) | [داشبورد](../../images/2.0.0-alpha.8.32/dashboard-fa-1280-light.png) |

The browser verified resource selection, full chart restoration, navigation
to the first observation with the keyboard, escape clearing, and theme
switching. The screenshots show actual synthetic observations with their
partial coverage labels.

[Source verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459429) · [Full interface artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459429/artifacts/15933062892)

## Balanced load on Intel

The same source `940f9ff` ran the unchanged balanced workload on
Intel Xeon 6975P-C. It completed all 80 off and 80 active reads with
full overlap and both language checks. End-to-end p95 was 23 ms off,
23 ms enabled idle and 50 ms active. API handler p95 was 13, 14 and 24 ms
respectively. The 117.39 percent end-to-end increase failed the 10 percent
ceiling.

The processor used logical CPUs 0 and 1. The API, database and browser
used CPUs 2 and 3. The reported sibling pairs were 0/2 and 1/3, so the
two groups shared both guest-visible cores. The one-thread
[foreground-priority result from alpha.8.31](../2.0.0-alpha.8.31/README.md)
is a separate allocation. Scheduler counters were disabled. The result
does not isolate the contribution of each worker and scheduling change.

[Balanced workload and retained receipts](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459438)

## Foreground-priority load on the exact tag

The separate run on tagged source `5011158b7d13cfce7998f8854ddc5dabf2c96a3d`
used the same Intel Xeon 6975P-C CPU model. It gave one logical CPU to the
processor, two to the API and PostgreSQL, and one to the browser. The
original ceiling, per-call deadlines, full overlap and bilingual checks
all remained in force.

| Measurement | Off | Enabled idle | Generating |
| --- | ---: | ---: | ---: |
| End-to-end p95 | 36 ms | 85 ms | 25 ms |
| API handler p95 | 13 ms | 15 ms | 17 ms |

End-to-end p95 fell by 30.56 percent against feature off. Every one of
the 80 busy requests overlapped one real generation, with 160 total
requests in the off/on decision. This passes the hosted load gate for
the reported allocation. Independent quality and operator pilot
acceptance remain open.

[Tagged workload and full receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47526333342/artifacts/15935641722)

## One-hour read and interface soak

The balanced soak job from `940f9ff` ran on Intel Xeon 6975P-C for
3,600,002 ms. It completed 100 cycles, 8,000 reads, 200 health checks and
100 cleared views. The highest read p95 of any cycle was 156 ms. Resource
checks passed across 126 samples. The application, database and processor
ran throughout the read and interface workload.

[One-hour soak receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459438/artifacts/15936852132)

## Published Linux archive and provenance

[GitHub release 470355795](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.32)
published 39 assets from `5011158b7d13cfce7998f8854ddc5dabf2c96a3d`.
The [exact tag verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47524159841)
and [release package scans](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47524159889)
passed. The separate verifier checked public downloads, the manifest,
signatures and checksums. It started the downloaded Linux amd64 archive
with the verified PostgreSQL image in guest and normal modes.

| Asset | SHA-256 |
| --- | --- |
| `stackplore_2.0.0-alpha.8.32_linux_amd64.tar.gz` | `25fc93a16a7e1b1e5f3fb0d08ca180f9a02921d720b288020548632196e0ca74` |
| `stackplore_2.0.0-alpha.8.32_postgres_image.tar.gz` | `606203bca1a6add35e59fdc31b9f072df993a5475f94ae46c12cacab97f32380` |

- [Download, signature and checksum receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47526570795/artifacts/15935421726)
- [Independent native startup receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47526570795/artifacts/15935875549)
