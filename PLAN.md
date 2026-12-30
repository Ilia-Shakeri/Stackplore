# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.45](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.45)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.48

- The maintainer approved merging the preview through [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11). Resolve the failed load job, verify integration, then run the full suite on the final main commit. RC and stable publication require separate approval.
- The [8.45 Linux archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52716959439) passed identity, provenance and startup checks in both modes. Keep 8.46 and 8.47 untagged. The [8.46 run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394) lost a response at the output ceiling. [PR 13](https://github.com/Ilia-Shakeri/Stackplore/pull/13) fixed that observed failure and merged at `212d1bf`.
- [8.47 integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238953) passed eight jobs. [Evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238936) completed 120/120 responses and 400/400 synthetic policy cases. All 174 used citations passed access checks. Required coverage was 88/88 English and 85/88 Persian. Both control pairs failed. No scenario qualified for publication.
- [8.47 load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847) failed in both languages on the seven-read investigation. On `fix/compact-investigation-input`, reduce repeated headers and matching quality metadata. Check the original resource and guide identities, access, empty and stale records, full load and soak. Keep the 40-second deadline, 512-token generation limit and CPU allocation intact.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — scenario, policy and citation checks · **In progress** — investigation deadlines · **Pending** — grader calibration, missing references, release-source install, upgrade and restore tests · release candidate · stable |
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
