# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.45](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.45)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.47

- [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11) collects the changes for main. The maintainer approved merging #13 into integration and #11 into main once checks pass. Run the full suite on the final main commit. Published 8.44 passed [Linux installation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52694998627) and [recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) with matching archive digests. The [8.45 archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52716959439) passed all eight identity and provenance checks plus native startup in guest and normal modes.
- [8.45 measurements](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455) completed 120 public responses and 72 seed responses. Required coverage was 87/88 in English and 85/88 in Persian. [Load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715309) passed 240 reads at 28/47/30 ms p95 off/idle/active. The one-hour soak passed 100 cycles, 8,000 reads and 200 health checks. Its 98 to 126 ms idle-to-active comparison missed the former 10% limit.
- [PR 12](https://github.com/Ilia-Shakeri/Stackplore/pull/12) passed [eight checks](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52710212519) and merged at `530ecc8`. Keep 8.46 untagged. [Quality](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394) failed at 119/120 answers. One Persian calculation hit the token limit. Coverage was 88/88 English and 85/88 Persian. [First 8.47 measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713641635) reproduced the limit. The grader returned 102 verdicts, with no calibrated batch. Require concise results, citations through the last observation and individual control flags. No retry or relaxed threshold.
- On `feat/level-a-verification`, score the generated answers separately and bind bilingual results to the corpus, revision and hosted attempt. Run `stage8-quality` on the tested source. Inspect all [technical findings](docs/v2/evaluation.md#reading-the-level-a-report). A failed control, missing citation or unverified effect blocks qualification.
- Local checks passed with pinned tools. `go -C apps/api test` across releasecheck, provider/inference and inference included 520 synthetic policy and access observations. `node --test` passed 104 focused checks. The panel passed 20 tests. Formatting, lint, docs, versions, runtime images, locale parity, corpus and contracts passed. The first type check rejected a possibly empty test response. The corrected web type check passed. After revising the controls, 29 focused script tests passed. Concurrent local fixture preparation missed its one-second deadline. The provider package passed in isolation with the same deadline. Keep the hosted parallel check separate.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — full scenario measurements · **In progress** — missing citations, attack, assertion and authorization checks · **Pending** — release-source install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- Keep reporting the 10% comparison. Use the existing absolute 2.x fixture limits for new runs only. Neither the load fixture nor the smoke journeys prove reference-scale performance.
- Both READMEs now show the [hosted monitoring view](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715407) with synthetic data. Reconcile both languages, attacks, assertions and authorized citations with the generated [receipt](docs/release-acceptance/README.md). Structural results alone cannot qualify. Repeat install, 1.0.3 upgrade, backup, restore and rollback on the release revision.
- No decision needed now. Ask ilia before a candidate or stable tag. Approval for #11 applies only to this merge. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
