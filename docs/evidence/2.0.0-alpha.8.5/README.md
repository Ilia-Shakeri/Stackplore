# Alpha.8.5 verification record

Candidate **2.0.0-alpha.8.5**, schema 22. The existing `compose-install` and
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
headers as the authenticated fixture. The Helm outage test awaits a fresh run.

Hosting, workload and acceptance evidence is recorded in the
[stable checklist](../../v2/stable-release-checklist.md). A running processor
inside either container deployment still needs its own receipt.

## فارسی

این نسخه رفتار Compose و Helm را هنگام روشن بودن قابلیت و نبود پردازشگر
می‌سنجد. سلامت و خواندن عادی باید برقرار بماند. درخواست آزمایشی باید امن
شکست بخورد و نتیجه‌ای چاپ نشود. رسید پردازشگر فعال در کانتینر جداست.
