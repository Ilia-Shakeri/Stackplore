# Alpha.8.31 Intel foreground load evidence

Source `25c52785df858c5c2194c00ea1c74ad46a95c711` ran the opt-in
`read-priority` profile on Intel Xeon 6975P-C. Linux exposed four logical
CPUs in two sibling pairs, 0/2 and 1/3. The job assigned CPU 0 to the
processor, CPUs 1 and 2 to the application and PostgreSQL, and CPU 3 to
Chromium. Runner-visible cgroup v2 CPU bandwidth was unbounded and
scheduler statistics were disabled. This allocation still used sibling
threads on the same guest-visible cores.

| Measurement | Off | Enabled idle | Generating |
| --- | ---: | ---: | ---: |
| End-to-end p95 | 29 ms | 24 ms | 27 ms |
| API handler p95 | 11 ms | 14 ms | 15 ms |

The feature-off/active comparison passed with a 6.90 percent reduction in
p95. All 80 busy reads overlapped one actual generation. English and
Persian browser checks passed. The enabled-idle/active diagnostic
increased by 12.5 percent. Both comparisons used the same limits and
request schedule. These results are for the hosted one-thread processor
profile and the exact source above.

[Hosted load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47518579384) · [Load artifacts](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47518579384#artifacts)

Earlier 6975P-C failures used different CPU allocations. The evidence
supports testing concurrent CPU placement as a contributor alongside the
removed worker database work. A same-host comparison of the old and new
worker paths is still needed to isolate their effect. Stable release
acceptance also requires the supported installation profile, independent
quality evaluation and the operator pilot. [Acceptance](../../v2/stable-release-checklist.md)
