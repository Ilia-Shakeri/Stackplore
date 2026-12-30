# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.42](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.42)
are published. Previews 8.38–8.40 are untagged. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.44

- [PR 8](https://github.com/Ilia-Shakeri/Stackplore/pull/8) added the [public candidate](tests/fixtures/assistant/release/corpus.manifest.json) with 60 pairs, 200 attacks and 88 required citations per language. [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52643766704) passed all eight jobs at `62e4d87`, including the Linux link test. The [development runs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52643766205) completed 72 structural checks on the original seed only. The full evaluation remains open.
- [Load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52643766142) passed 240 reads with p95 of 36/33/38 ms off/idle/active. The one-hour soak passed 100 cycles, 8,000 reads and 200 health checks. Its separate idle-to-active comparison missed the former limit at 61 to 111 ms.
- [Tag 8.43](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52654207378) failed during image builds when Alpine superseded both musl revisions. [Publication stopped](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52654207431). Preserve the tag. On `fix/alpine-runtime-pins`, update both musl packages together for each Alpine branch. Require exact pins in each final stage, fresh hosted builds, signed release checks and disposable installation.
- Local `node --test scripts/runtime-images.test.mjs` passed 10 checks, including stale pins, moved installs and extra stages. `pnpm run test:release` passed all 77 tests. Formatting, lint, types, version, images, locales, contracts, docs and both corpus checks passed. Static checks cannot establish upstream availability.
- [PR 9](https://github.com/Ilia-Shakeri/Stackplore/pull/9) restored both hosted builds. Its [browser check](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52655262572/job/162950046362) caught low contrast on five dashboard links while switching to light mode. Remove the delayed text change and check both themes in both languages without delaying the accessibility audit.
- Reproduced the five low-contrast links at 60 ms in local Chromium with synthetic responses. The expanded dock also pushed Alerts into the search field at 1280 and 1366 px. Check both dock states, keyboard focus and both writing directions on the compiled dashboard.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules and inventory reads · **In progress** — evaluation set and runtime package repair · **Pending** — full automated evaluation · install, upgrade and restore tests · release candidate · stable |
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
