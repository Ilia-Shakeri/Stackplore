# Alpha.8.5 verification record

Published checkpoint **2.0.0-alpha.8.5**, schema 22. Immutable tag `v2.0.0-alpha.8.5`
identifies `6014a273c7fb6cbb57f31b8951e08607bd04da2d`. All eight
[source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46489952525)
and all eight [exact-tag jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46494788110)
passed. The [release job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46494788511)
published the [signed prerelease](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.5)
with 39 uploaded assets. [Publication record](published-release.json).

The [independent hosted verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46500119362)
downloaded the Linux amd64 and PostgreSQL archives from that release. Both
matched the signed manifest and exact-tag provenance. The guest and normal
authentication smoke passed using those downloads and the owned database
fixture. The published Linux archive SHA-256 matches the archive used in the
native recovery rehearsal. [Integrity receipt](published-linux.json) and
[native receipt](published-native.json).

The existing `compose-install` and
`helm-install` jobs each test normal installation and then enable the pinned
profile with its loopback processor unavailable.

Both installations must deny assistant history while disabled. After
enablement, a signed-in administrator must be able to read normal resources
and history. A synthetic request must fail without a published answer. The
database settlement must record the failed request without uncertain usage.
Readiness, the authenticated session and resource reads must remain available
after the processor failure.

At `4f35d09`, the [Compose job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46488278111/job/142093821133)
passed the baseline and unavailable-processor checks. In the
[Helm job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46488278111/job/142093821320),
the chart installed and readiness passed. The HTML probe hit HTTP 404
because the trusted loopback proxy requires a verified forwarded client.
The corrected probe uses the same fixed authority and forwarded client
headers as the authenticated fixture.

At `6014a27`, both the [Compose job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46489952525/job/142099733315)
and the [Helm job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46489952525/job/142099733238)
passed their full installation checks and the enabled-profile outage probe.
During the test, the pinned processor endpoint had no listener. The normal
authenticated session and synthetic resource remained readable after the run
failed. The fixture port forwards and private credentials were removed.
The [signed package trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46490920548)
passed security scanning and [all eight Linux recovery checks](native-recovery-601.json).

The [load job at `4f35d09`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46488278149/job/142113554262)
completed all 160 comparison reads with full generation overlap on the
four-CPU Intel Xeon 8573C runner. Feature-off/on p95 was 37/188 ms, outside
the 10% ceiling. Its [receipt](load-4f-summary.json) preserves the failed
capacity result separately from the container outage proof.
The [independent soak job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46488278149/job/142113554318)
passed at the same `4f35d09` source. It measured 3,600,020 ms, completing
100 read/interface cycles, 8,000 scoped reads, 200 health checks and 126
resource samples within limits. Final database waits, queued, active and
uncertain runs were zero. [Soak receipt](read-soak-4f-summary.json).

The [exact-tag load run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46497285395)
at `6014a27` also completed all 160 reads with full overlap. Its off/on
p95 was 32/57 ms (78.125% regression) on four CPUs. The acceptance
limit remains 10%. [Exact-tag receipt](load-601-tag-summary.json).

Hosting, workload and acceptance evidence is recorded in the
[stable checklist](../../v2/stable-release-checklist.md). A running processor
inside either container deployment still needs its own receipt.

## فارسی

این نسخه رفتار Compose و Helm را هنگام روشن بودن قابلیت و نبود پردازشگر
می‌سنجد. سلامت و خواندن عادی باید برقرار بماند. درخواست آزمایشی باید امن
شکست بخورد و نتیجه‌ای چاپ نشود. رسید پردازشگر فعال در کانتینر جداست.
