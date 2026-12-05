# Alpha.8.28 preview evidence

The hosted load experiment used source
`307c98db3d616bd81d609c7c24945598e64984fd`. The follow-up source
`b8f504e4a3c1c530f273b6eadbbac9164d918d60` adds a blank line to one Go
test to satisfy its formatter. Record each source separately when
matching an installed or published archive. [Source comparison](https://github.com/Ilia-Shakeri/Stackplore/compare/307c98d...b8f504e).

## Active-generation load

| Item | Measured result |
| --- | --- |
| Runner | Linux x64, Intel Xeon Platinum 8573C, four logical CPUs |
| Allocation | Processor on CPUs 0–2, application, PostgreSQL and browser on CPU 3 |
| End-to-end p95 | 63 ms feature off, 124 ms enabled idle, 68 ms generating |
| Off/on p95 increase | 7.94 percent, within the 10 percent ceiling |
| API handler p95 | 35 ms feature off, 41 ms enabled idle, 44 ms generating |
| Coverage | All 80 off and 80 busy requests. Every busy request overlapped the same real generation. English and Persian browser journeys passed. |
| Processor peak RSS | 3,207,081,984 bytes reported by the owned process |

[Hosted load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517253078) · [Load artifacts](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517253078#artifacts)

The 124 ms enabled-idle measurement is diagnostic. The capacity decision
uses the feature-off and active measurements.

## Repeat on Intel Xeon 6975P-C

The exact tagged source `b8f504e` ran `isolated-client` with the
processor on CPUs 0 and 1, application and PostgreSQL on CPU 2, and the
browser on CPU 3. End-to-end p95 was 30 ms feature off, 28 ms enabled idle
and 33 ms generating. The 10 percent off/on increase meets the inclusive
ceiling. API handler p95 was 20 ms off, 18 ms idle and 20 ms generating.
All 80 busy requests overlapped active generation. Earlier `.8.26` on
the same CPU model and allocation measured 28/43 ms end-to-end,
outside the ceiling. [Tagged-source repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517820624).

The exact tagged source also ran with three processor CPUs. On
Intel Xeon 6975P-C that allocation measured 39 ms feature off and 54 ms
during generation. All 80 busy reads overlapped as planned, but the 38.46 percent
increase failed. The one-core-browser and three-core-processor profiles
ran on separate virtual machines with the same reported CPU model.
[Three-CPU tagged-source repeat](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47519903458/).

## One-hour read and interface soak

| Source | CPU | Duration | Completed checks | Maximum cycle read p95 |
| --- | --- | ---: | --- | ---: |
| `583f97b` | AMD EPYC 7763 | 3,600,007 ms | 100 cycles, 8,000 reads, 200 health checks and 100 cleared views | 211 ms |
| `307c98d` | Intel Xeon 6975P-C | 3,600,002 ms | 100 cycles, 8,000 reads, 200 health checks and 100 cleared views | 139 ms |

Both kept the application, database and processor available for the
read and interface cycles. The workload runner checked owned resources and
stopped its processor and database after the test. These tests cover
reads and interface state for one hour. Real cancellation and restart are
covered by the separately recorded lifecycle tests.

- [Alpha.8.27 soak artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47516944924/artifacts/15933948233)
- [Alpha.8.28 soak artifact](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517176133/artifacts/15934121089)

## Installed application

Compose and Helm on `b8f504e` each completed active generation. Both
recorded a grounded answer, allowed the owner's evidence read, denied an
anonymous evidence read, retained history and preserved ordinary reads.

- [Compose metadata](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517778170/artifacts/15931981250)
- [Helm metadata](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517778170/artifacts/15932265397)
- [Stable release checklist](../../v2/stable-release-checklist.md)

## Public archive and provenance

[GitHub release 470327788](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.28)
contains 39 assets on source `b8f504e4a3c1c530f273b6eadbbac9164d918d60`.
The [release workflow](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520079348)
passed the release scans and packaging jobs. A separate hosted verifier
downloaded the listed source manifest, archive and PostgreSQL image. It
verified signatures and checksums and started the published Linux amd64
installation in guest and normal modes.

| Asset | SHA-256 |
| --- | --- |
| `stackplore_2.0.0-alpha.8.28_linux_amd64.tar.gz` | `380075f9b5aeeaae97b62146f4ef0e5bf25a71ebf1410fc3d04e07614fb56be7` |
| `stackplore_2.0.0-alpha.8.28_postgres_image.tar.gz` | `b2b0f78793f3a19e913b99af1a575d292cf76bedbd8703be8c4ea3ed1642baa6` |

- [Download, signature and checksum receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47523242195/artifacts/15934025715)
- [Independent native startup receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47523242195/artifacts/15934175308)
