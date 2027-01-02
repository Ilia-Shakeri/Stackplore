# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.45](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.45)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.50

- [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11) brings the 2.0 preview to main. The maintainer approved the merge after integration checks and requested a full test on the resulting commit. RC and stable publication require separate approval.
- [8.44 recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) passed eight checks. The [8.45 signed archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52716959439) passed both startup modes. Keep 8.46–8.49 untagged. Preserve the [8.46 output limit](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394), [8.47 timeout](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847) and [8.48 identity failure](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336).
- [PR 15](https://github.com/Ilia-Shakeri/Stackplore/pull/15) merged at `40f2902`. [8.49 load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349048) passed with p95 of 24/37/32 ms off/idle/active. The 33.3% increase missed the retired 10% comparison. The soak job failed on the first English dispatch. Require [typed inventory facts](docs/adr/0030-inventory-fact-selection.md) and keep the exact comparisons.
- [8.49 evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349157) recorded 120/120 responses, 400/400 policy cases and 176 authorized citations. Required coverage was 88/88 English and 87/88 Persian. Only 80 verdicts returned. Failed controls blocked every scenario. [Conceal expected decisions](docs/adr/0029-blinded-claim-review.md) during scoring, record bounded faults, and request supporting health and causal observations.
- Preserve the 8.50 failures for [wrong section kind](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53272377076), [two resource selectors](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53273692946) and [wire depth](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53275572265). Put the question last and use one bounded quote with shared schema definitions. Verify both languages and roles, the 40-second and 512-token limits, load and one-hour soak. Check controls and citations separately before qualification.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — scenario, policy and citation checks · **In progress** — typed resource quotations and grading controls · **Pending** — full citation and verdict acceptance, release-source install, upgrade and restore tests · release candidate · stable |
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
