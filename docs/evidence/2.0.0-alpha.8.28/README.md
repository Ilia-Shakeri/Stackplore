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

## Installed application

Compose and Helm on `b8f504e` each completed active generation. Both
recorded a grounded answer, allowed the owner's evidence read, denied an
anonymous evidence read, retained history and preserved ordinary reads.

- [Compose metadata](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517778170/artifacts/15931981250)
- [Helm metadata](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47517778170/artifacts/15932265397)
- [Stable release checklist](../../v2/stable-release-checklist.md)
