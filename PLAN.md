# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.37](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.37)
are published. Previews 8.38–8.40 are untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.41

- [Main verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52491966120) failed contrast and processor deadlines. [PR 5](https://github.com/Ilia-Shakeri/Stackplore/pull/5) fixed both on `v2/next` with [8/8 green](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480924) at `667d9a3`. All 12 journeys passed. Incident calls took 14.8–16.0 s against the unchanged 40 s limit. Main remains unchanged.
- [PR 6](https://github.com/Ilia-Shakeri/Stackplore/pull/6) removed one inventory read and passed [8/8](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506919529), including real PostgreSQL. Hold that branch separately. The balanced workload failed its former 10% limit on [Intel](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480901) and [AMD](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506918015). No speedup established.
- Apply [ADR-0027](docs/adr/0027-release-acceptance.md) in `fix/release-acceptance`. Inspect false positives, mismatched revisions and partial runs. Require focused tests, eight verification jobs, fresh workload and soak, exact-tag checks, publication and disposable installation. Reconcile PR 6 with the tested policy before integrating it.
- Local `pnpm run test:release` passed 75/75. `test:v2-corpus` suites plus the workload summary passed 60/61. Windows denied symlink creation in the unchanged link test. Verify that case on Linux. Formatting, `lint:web`, `typecheck`, `go vet ./...`, versions, images, docs, locales and contracts passed.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Verified on integration** — browser contrast and processor timeouts · **In progress** — acceptance levels and release gate · **Pending** — larger evaluation set · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- Keep reporting the 10% comparison. Use the existing absolute 2.x fixture limits for new runs only. Neither the load fixture nor the smoke journeys prove reference-scale performance.
- Expand from 12 pairs and 18 attacks to 60 and 200. Run real evaluations in bounded shards. Reconcile both languages, attacks, assertions and authorized citations with the generated [receipt](docs/release-acceptance/README.md). The seed-only workflow cannot qualify. Prove install, 1.0.3 upgrade, backup, restore and rollback. Replace obsolete README images.
- No decision needed now. Ask ilia before a candidate, main merge or stable tag. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
