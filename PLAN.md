# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.41](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.41)
are published. Previews 8.38–8.40 are untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.42

- Preview 8.41 at `db1d583` includes [PR 5](https://github.com/Ilia-Shakeri/Stackplore/pull/5) and [PR 7](https://github.com/Ilia-Shakeri/Stackplore/pull/7). [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52515381404) and [tag](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52528079505) passed eight jobs each including the Linux link test. [Publication](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52528079551) shipped 39 assets. [Signed Linux amd64 install](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52534114666) passed guest and normal smoke tests and database cleanup. Offline Chrome fixtures used the matching embedded styles in English and Persian at 360 and 1280 px.
- [Load and soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52515381176) passed the [absolute limits](docs/adr/0027-release-acceptance.md) with 240 measured reads, 100 cycles, 8,000 soak reads and 200 health checks. Off/idle/active p95 was 27/45/30 ms. The old off-to-active limit failed at +11.1%. The separate soak diagnostic also missed at 98 to 132 ms. No production capacity claim.
- Reconcile [PR 6](https://github.com/Ilia-Shakeri/Stackplore/pull/6) with 8.41. Avoid a redundant inventory probe on healthy reads. Verify query counts and source-wide cache state on PostgreSQL for filtered, denied, partial, retired and disconnected data. No migration or API change. The [previous branch comparison](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52506918015) failed at 30 to 43 ms.
- Before publication require the focused database checks, all eight jobs on the new head and integration revision, fresh load and soak, exact-tag verification and a signed disposable install.
- Local `go test -count=1` on postgres, observation and httpapi passed 208 top-level tests. 163 skipped without external fixtures, including the new PostgreSQL case. `go vet ./...`, `test:release` (75), formatting, type checks, manifests, runtime images, locales, contracts and documentation passed.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts and release rules · **In progress** — inventory reads · **Pending** — larger evaluation set · install, upgrade and restore tests · release candidate · stable |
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
