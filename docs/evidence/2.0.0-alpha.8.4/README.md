# Alpha.8.4 verification record

Candidate version **2.0.0-alpha.8.4**, schema 22.
Maintainer builds and tests use GitHub Actions.

| Scope | Proof |
| --- | --- |
| Published Linux amd64 | [Run 46437280083](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46437280083) on verifier `7ef9f7d` passed against published `v2.0.0-alpha.8.2` at `01b8cfc`. The [integrity receipt](published-alpha-8.2-linux.json) ties both archives to the signed manifest. The [native receipt](published-alpha-8.2-native.json) records guest and normal authentication modes and owned database removal. |
| Load | The [prior Intel shared-CPU test](../2.0.0-alpha.8.3/attempt-0f692cd-load.json) measured 38/55 ms. The [AMD follow-up](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46440245871/job/141923400671) at `34f92d6` measured 55/68 ms with full overlap. With matched desktop views and no in-window diagnostic SQL, [the next run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46441756478) at `17f5764` measured 86/95 ms (10.47%), still outside the 10% limit. [Baseline](load-17-disabled.json) and [enabled measurements](load-17-enabled.json). |
| Real processor lifecycle | All three [transport cycles](real-transport-d77.json) passed on `d77eb7c`, including authenticated replay, explicit cancellation (4–51 ms), restart during a separate active run and owned cleanup. The [job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46438466086/job/141916731932) failed in the separate formatter step. Its hosted formatting patch is applied. Browser and 100-cycle gates remain open. |
| Upgrade and schema 22 recovery | The [signed package trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444826542) passed all eight native checks at `acb7f2e`. The [receipt](native-recovery-acb.json) confirms rollback before migration 18 committed, restart to schema 22, separate-target restore, generation 0 → 1, denial of the old session and fresh login. The [earlier seven-check receipt](native-recovery-d77.json) covers an earlier branch-built archive. |

See the [stable acceptance checklist](../../v2/stable-release-checklist.md)
for the full requirements, including independent evaluation, a pilot, 100
real lifecycle cycles and independent acceptance of stable release assets.

The full transport workflow uses ten independently initialized installations
with ten cycle pairs each. Its summary binds all shards to one hosted run,
attempt and source. The browser reconnect and pilot receipts are separate.
The [first full attempt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46440976830)
verified [100/100 runtime cycles](real-transport-81-full-attempt.json) at
`81d28e4`. The longest cancellation was 350 ms. The overall workflow
failed on shard 1's formatter step. All 12 jobs in the
[full run at `17f5764`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46441806938)
then passed. Its [receipt](real-transport-17-full.json) confirms 100/100
cycles and a slowest cancellation of 281 ms.

The [lower-priority experiment at `acb7f2e`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444826904)
collected 42/60 ms in the English off/on samples, then the Persian incident
hit the 40-second deadline. The benchmark rejected the browser gate before
accepting the load. The next run returns to niceness 10, with the same
workload and threshold.

The [processor job at `acb7f2e`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444774511/job/141939390282)
recorded a guide citation in both facts and gaps for the English viewer.
The answer was withheld. The [diagnostic receipt](guide-rejection-acb.json)
contains only section kinds and counts. The candidate constrains guides to
hypotheses and next checks during generation and final validation.
The [public development evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444774233)
recorded 70 completed and two rejected observations of 72. The English
instruction change is now limited to guide requests.

## فارسی

امضا، هش و اجرای بستهٔ منتشرشدهٔ alpha.8.2 روی میزبان پاس شد. سه چرخهٔ
لغو، اتصال دوباره و راه‌اندازی در آزمون HTTP پاس شد. اصلاح قالب از
همان گردش دریافت شد. پشتیبان زنده و بازیابی طرح ۲۲ در پایگاه جدا هم
پاس شد. نشست قدیمی رد شد و ورود تازه کار کرد.
