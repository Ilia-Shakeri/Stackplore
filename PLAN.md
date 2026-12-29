# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.42](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.42)
are published. Previews 8.38–8.40 are untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.43

- [PR 6](https://github.com/Ilia-Shakeri/Stackplore/pull/6) shipped in preview 8.42 at `1f0c601`. All eight jobs passed on [integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52539665465) and [tag](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52629936544), including real PostgreSQL inventory checks. [Publication](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52629936454) shipped 39 assets. [Published Linux amd64](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52636340424) passed provenance, checksums, guest and normal smoke, and PostgreSQL cleanup.
- [Workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52539665462) passed the absolute limits with 240 reads, plus 100 soak cycles, 8,000 reads and 200 health checks. Off/idle/active p95 was 37/47/41 ms. The old comparison failed at +10.8%. The separate soak diagnostic also missed at 78 to 91 ms. No speedup established.
- On `feat/level-a-corpus`, `node scripts/check-v2-corpus.mjs --level-a` verified the separate [public candidate](tests/fixtures/assistant/release/corpus.manifest.json). It has 60 bilingual scenarios, 200 adversarial cases and 88 required citations per language. The original 12 pairs and 18 attacks remain unchanged. The strict `--release` probe correctly refused this smaller dataset.
- Local `pnpm` checks passed for format, lint, types, docs, version, images, locales, contracts, both datasets and all 76 release tests. The corpus and workload suites passed 66 of 67 on Windows. Creating a file symlink returned `EPERM`. Require the unchanged link test on hosted Linux before integration.
- Keep the 40-second processor budget and the historical three development passes. A full evaluator must independently cover all cases, citations, attack effects and assertions before an approved candidate can publish.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules and inventory reads · **In progress** — larger evaluation set · **Pending** — full automated evaluation · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- Keep reporting the 10% comparison. Use the existing absolute 2.x fixture limits for new runs only. Neither the load fixture nor the smoke journeys prove reference-scale performance.
- Run the full candidate set in bounded batches. Reconcile both languages, attacks, assertions and authorized citations with the generated [receipt](docs/release-acceptance/README.md). The seed-only workflow cannot qualify. Prove install, 1.0.3 upgrade, backup, restore and rollback. Replace obsolete README images.
- No decision needed now. Ask ilia before a candidate, main merge or stable tag. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
