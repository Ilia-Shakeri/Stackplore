# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.44](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.44)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.45

- [PR 9](https://github.com/Ilia-Shakeri/Stackplore/pull/9) fixed the Alpine package conflict and the dashboard theme and layout failures. [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52662513618) and [tag](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52684076469) passed all eight jobs at `845bd1f`. [Publication](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52684076455) shipped 39 files. The [Linux install](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52694998627) verified provenance, checksums, both application modes and database cleanup. The signed server contained all five locally tested stylesheets.
- [Load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52662513715) passed 240 reads with p95 of 31/38/29 ms off/idle/active. The one-hour soak passed 100 cycles, 8,000 reads and 200 health checks. Its separate idle-to-active comparison missed the former limit at 94 to 105 ms.
- [Linux recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) passed all eight checks. The archive digest matched published 8.44. The 1.0.3 upgrade preserved the schema 17 history and session. Each interrupted migration from 18 to 22 rolled back and restarted. Separate restores rejected prior sessions and allowed a fresh login. Repeat on the release revision.
- On `feat/candidate-measurements`, run both languages of all 60 public scenarios through the pinned gateway in five bounded batches. Preserve the three seed passes, 40-second calls, 512-token output limit and 18-minute batch budget. Reject missing, repeated, foreign or mismatched results. Retain safe metadata only. Show required citation coverage and missing IDs separately from the semantic and authorization checks still needed for a release.
- Local gateway tests, 28 measurement checks and 82 release checks passed. Windows denied creation of the symlink fixture. Require the unchanged link test on Linux and inspect the hosted candidate summary before tagging.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **In progress** — full scenario measurements · **Pending** — attack, assertion and authorization checks · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- Keep reporting the 10% comparison. Use the existing absolute 2.x fixture limits for new runs only. Neither the load fixture nor the smoke journeys prove reference-scale performance.
- Reconcile both languages, attacks, assertions and authorized citations with the generated [receipt](docs/release-acceptance/README.md). Structural results alone cannot qualify. Repeat install, 1.0.3 upgrade, backup, restore and rollback on the release revision. Replace obsolete README images.
- No decision needed now. Ask ilia before a candidate, main merge or stable tag. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
