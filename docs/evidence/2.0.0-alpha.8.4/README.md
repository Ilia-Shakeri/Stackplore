# Alpha.8.4 verification record

Candidate version **2.0.0-alpha.8.4**, schema 22.
Maintainer builds and tests use GitHub Actions.

| Scope | Proof |
| --- | --- |
| Published Linux amd64 | [Run 46437280083](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46437280083) on verifier `7ef9f7d` passed against published `v2.0.0-alpha.8.2` at `01b8cfc`. The [integrity receipt](published-alpha-8.2-linux.json) ties both archives to the signed manifest. The [native receipt](published-alpha-8.2-native.json) records guest and normal authentication modes and owned database removal. |
| Real processor lifecycle | Three real transport cycles are planned. Each must prove post-dispatch cancellation, authenticated replay after disconnect, and a graceful application restart during separate work. Awaiting the hosted receipt. |
| Schema 22 backup and restore | The native release trial must run the candidate storage tool, take a live backup and restore it into a separate database. Awaiting the hosted receipt. |

See the [stable acceptance checklist](../../v2/stable-release-checklist.md)
for the full requirements, including independent evaluation, a pilot, 100
real lifecycle cycles and independent acceptance of stable release assets.

## فارسی

امضا، هش و اجرای بستهٔ منتشرشدهٔ alpha.8.2 روی میزبان پاس شد. این نسخه
سه چرخهٔ واقعی لغو، اتصال دوباره و راه‌اندازی و بازیابی طرح ۲۲ را برای
تست آماده می‌کند. نتیجهٔ هر بخش باید به کامیت و اجرای خودش وصل شود.
