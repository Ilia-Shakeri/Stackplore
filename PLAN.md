# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.37](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.37)
are published. Preview 8.38 is untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.39

- Base `origin/main` at `d0913b3`. Integrate `fix/preview-ci` into `v2/next` only after review and green checks.
- [Main verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52491966120) failed in two jobs. Both languages showed dark text on dark backgrounds after a reduced-motion theme change. Both incident calls closed at 39,998 ms after seven successful reads. [Baseline check](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52497371311).
- Make reduced-motion theme changes immediate and stop the full-screen background from animating continuously. Preserve gradients, focus feedback, entry motion and the 40-second deadline. Check both locales and themes, especially inherited form colors and the real desktop journeys.
- Local checks passed on Node 24.18.0 with the frozen lockfile. Six focused web suites passed (111 tests), as did `test:release` (71), changed-file formatting, `lint:web`, `typecheck`, `check:locales`, `check:contracts`, `check:docs`, `check:version` and `check:runtime-images`. Full hosted checks remain open.
- Require focused checks, eight verification jobs, integration checks, exact tag, publication and a disposable install. Compare live timings with the failing receipt. Keep failures visible.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **In progress** — browser contrast and processor timeouts from main · **Pending** — acceptance levels and release gate · larger evaluation set · install, upgrade and restore tests · release candidate · stable |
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
