# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.37](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.37)
are published. Preview 8.38 is untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current correction · 2.0.0-alpha.8.40

- [PR 5](https://github.com/Ilia-Shakeri/Stackplore/pull/5) passed all eight checks and merged into `v2/next` at `667d9a3`. The [original failures](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52491966120) were contrast and two incident timeouts. [Integration verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480924) passed all eight jobs and all 12 real desktop journeys.
- **8.39 remains untagged.** [Balanced load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52502480901) on Intel Xeon Platinum 8573C failed the 10% limit. Off/idle/active p95 was 38/40/49 ms. All 80 active reads overlapped generation. Server p95 was 24/24/28 ms, with current metrics at 24/27/33 ms.
- On `fix/inventory-cache-probe`, avoid the unconditional active-resource lookup on healthy inventory and current metric requests. Preserve source-wide cache truth on empty filtered pages, partial captures and permission denial. Test query counts and behavior against PostgreSQL. No migration, API, timing or workload change.
- Local Go 1.26.12 checks on the PostgreSQL, observation and HTTP packages passed vet and 208 top-level tests. 163 skipped locally, including the new database test. The hosted job requires a disposable database before that test runs.
- Require focused tests, all eight checks, a fresh load comparison and soak, exact-tag verification, publication and a disposable installation before feature work resumes.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Merged** — browser contrast and processor fixes · **In progress** — load regression · **Pending** — acceptance levels and release gate · larger evaluation set · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- The balanced profile missed the 10% relative limit. Preserve that result. The next increment must define both acceptance levels and close the version 3 gate before changing release criteria.
- Expand the development set from 12 pairs and 18 attacks. Prove install, 1.0.3 upgrade, backup, restore and rollback. Replace obsolete README images.
- No decision needed now. Ask ilia before a candidate, main merge or stable tag. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
