# Alpha.8.4 verification record

Checkpoint **2.0.0-alpha.8.4**, schema 22. Immutable tag
`v2.0.0-alpha.8.4` identifies `3472da6ed9f8b650ec444585496e378836411676`.
All eight [source jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481134612)
and all eight [exact-tag jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46485480341)
passed. The [release job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46485480465)
published the [signed public prerelease](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.4)
with 39 uploaded assets. [Publication record](published-release.json).
Maintainer builds and tests use GitHub Actions.

| Scope | Proof |
| --- | --- |
| Published Linux amd64 | A [separate hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46491408964) downloaded the public alpha.8.4 archives, checked the signed manifest and exact-tag provenance, then passed guest and normal authentication smoke with the released PostgreSQL image. [Integrity](published-linux.json) and [native smoke](published-native.json). The [earlier alpha.8.2 integrity](published-alpha-8.2-linux.json) and [native receipt](published-alpha-8.2-native.json) remain available. |
| Load | The [prior Intel shared-CPU test](../2.0.0-alpha.8.3/attempt-0f692cd-load.json) measured 38/55 ms. The [AMD follow-up](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46440245871/job/141923400671) at `34f92d6` measured 55/68 ms with full overlap. With matched desktop views and no in-window diagnostic SQL, [the next run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46441756478) at `17f5764` measured 86/95 ms (10.47%), still outside the 10% limit. [Baseline](load-17-disabled.json) and [enabled measurements](load-17-enabled.json). |
| 60-minute read/interface soak | The [soak on the tagged source](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481134637/job/142068886051) passed at `3472da6`. It measured 3,600,022 ms, 100 cycles, 8,000 reads, 200 health checks, 100 cleared views and 126 resource samples within limits. The slowest per-cycle p95 was 137 ms. Final waits, queued, active and uncertain runs were zero. [Exact-source receipt](read-soak-347-summary.json) and [earlier run](read-soak-acb-summary.json). |
| Real processor lifecycle | All three [transport cycles](real-transport-d77.json) passed on `d77eb7c`, including authenticated replay, explicit cancellation (4–51 ms), restart during a separate active run and owned cleanup. The [job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46438466086/job/141916731932) failed in the separate formatter step. Its hosted formatting patch is applied. Browser and 100-cycle gates remain open. |
| Upgrade and schema 22 recovery | The [signed package trial](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481227943) passed all eight native checks and security scans at `3472da6`. The [receipt](native-recovery-347.json) confirms rollback before migration 18 committed, restart to schema 22, separate-target restore, generation 0 → 1, denial of the old session and fresh login. The tested Linux archive's SHA-256 matches the separately downloaded release asset. The [earlier eight-check](native-recovery-acb.json) and [seven-check](native-recovery-d77.json) receipts cover separate branch-built archives. |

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
The [full run on the tagged source](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46484926315)
passed all 12 jobs at `3472da6`. It verified another 100/100 cycles, with a
slowest cancellation of 90 ms. [Exact-source receipt](real-transport-347-full.json).

The [lower-priority experiment at `acb7f2e`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444826904)
collected 42/60 ms in the English off/on samples, then the Persian incident
hit the 40-second deadline. The benchmark rejected the browser gate before
accepting the load. The next run returns to niceness 10, with the same
workload and threshold.
The [sibling 4-CPU load run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444774218/job/141970492850)
reached all 160 off/on comparison reads and full generation overlap.
Feature-off/on p95 was 33/74 ms (2.242). It also exceeded the 10% limit.
The passing soak in that workflow uses the separate 3+1 CPU profile.

At `3472da6`, the [manual load run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481228882)
and [branch-push load job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481134637/job/142068886004)
each completed 160 comparison reads with full generation overlap. Feature-off/on
p95 was 26/49 ms and 25/53 ms respectively on four-CPU Intel Xeon 6975P-C
runners. Both failed the 10% ceiling. The [comparison receipt](load-347-comparisons.json)
preserves both ratios, the route and round percentiles, and owned cleanup.
This allocation is insufficient for measured hosted load acceptance.

The [processor job at `acb7f2e`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444774511/job/141939390282)
recorded a guide citation in both facts and gaps for the English viewer.
The answer was withheld. The [diagnostic receipt](guide-rejection-acb.json)
contains only section kinds and counts. The candidate constrains guides to
hypotheses and next checks during generation and final validation.
The [public development evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46444774233)
recorded 70 completed and two rejected observations of 72. The English
instruction change is now limited to guide requests.

At `3472da6`, the [hosted browser job](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481134612)
passed all four reviewed-guide journeys with exact quote, exact citation and
authorized witness reopen. The [browser receipt](guide-browser-347.json)
records English and Persian for administrator and viewer roles.
The [new public development run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/46481134749)
completed [72/72 structurally valid observations](development-347-quality.json).
Independent grounding and holdout scoring remain open.

## فارسی

امضا، هش و اجرای بستهٔ منتشرشدهٔ alpha.8.4 روی میزبان پاس شد. صد چرخهٔ
لغو، اتصال دوباره و راه‌اندازی در آزمون HTTP پاس شد. پشتیبان زنده و
بازیابی طرح ۲۲ هم در پایگاه جدا پاس شد. نشست قدیمی رد شد و ورود تازه کار کرد.
