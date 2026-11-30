# Alpha.8.4 verification record

Candidate version **2.0.0-alpha.8.4**, schema 22.
Maintainer builds and tests use GitHub Actions.

| Scope | Proof |
| --- | --- |
| Published Linux amd64 | [Run 46437280083](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46437280083) on verifier `7ef9f7d` passed against published `v2.0.0-alpha.8.2` at `01b8cfc`. The [integrity receipt](published-alpha-8.2-linux.json) ties both archives to the signed manifest. The [native receipt](published-alpha-8.2-native.json) records guest and normal authentication modes and owned database removal. |
| Load | The [prior shared-CPU test](../2.0.0-alpha.8.3/attempt-0f692cd-load.json) exceeded the off/on p95 limit. The new test uses matched desktop views and session samples, retains bounded per-route and per-round timings, and avoids synchronous diagnostic probes during measured reads. |
| Real processor lifecycle | All three [transport cycles](real-transport-d77.json) passed on `d77eb7c`, including authenticated replay, explicit cancellation (4–51 ms), restart during a separate active run and owned cleanup. The [job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46438466086/job/141916731932) failed in the separate formatter step. Its hosted formatting patch is applied. Browser and 100-cycle gates remain open. |
| Schema 22 backup and restore | The [signed package trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46438510658) passed all seven native checks at `d77eb7c`. The [receipt](native-recovery-d77.json) confirms live backup, exact ledger, generation 0 → 1, zero restored sessions, denial of the old session, fresh login and cleanup. This used the branch-built candidate archive. |

See the [stable acceptance checklist](../../v2/stable-release-checklist.md)
for the full requirements, including independent evaluation, a pilot, 100
real lifecycle cycles and independent acceptance of stable release assets.

The full transport workflow uses ten independently initialized installations
with ten cycle pairs each. Its summary binds all shards to one hosted run,
attempt and source. The browser reconnect and pilot receipts are separate.

## فارسی

امضا، هش و اجرای بستهٔ منتشرشدهٔ alpha.8.2 روی میزبان پاس شد. سه چرخهٔ
لغو، اتصال دوباره و راه‌اندازی در آزمون HTTP پاس شد. اصلاح قالب از
همان گردش دریافت شد. پشتیبان زنده و بازیابی طرح ۲۲ در پایگاه جدا هم
پاس شد. نشست قدیمی رد شد و ورود تازه کار کرد.
