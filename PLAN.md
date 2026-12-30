# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.44](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.44)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.46

- [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11) collects the changes on `v2/next` for review. Keep main unchanged pending approval. Published 8.44 passed [Linux installation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52694998627) and [recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) with matching archive digests. The separate 8.44 soak comparison missed the former limit at 94 to 105 ms.
- [PR 10](https://github.com/Ilia-Shakeri/Stackplore/pull/10) merged at `f3bb599`. [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715407) passed all eight jobs, including the Linux symlink test. [Measurement](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715455) completed 120 public responses and 72 seed responses. Required coverage was 87/88 in English and 85/88 in Persian. [Load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715309) passed 240 reads at 28/47/30 ms p95 off/idle/active. Check the separate soak before tagging 8.45.
- On `fix/evidence-gap-citations`, ask for supporting records on both sides of comparisons and for documented access or availability gaps. Keep guides separate. Preserve uncited gaps when no evidence exists. Never add citations on behalf of the processor. Run manual checks together at the end of the change, then compare both languages on the same public cases. A structurally complete answer can still omit a source.
- [PR 12](https://github.com/Ilia-Shakeri/Stackplore/pull/12) also aligns HTTP and client checks with the gateway. Only hypotheses and next checks may cite guides. Verify mixed citations and gaps without any references.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — full scenario measurements · **In progress** — missing citations · **Pending** — attack, assertion and authorization checks · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

## Open gates and decisions

- Keep reporting the 10% comparison. Use the existing absolute 2.x fixture limits for new runs only. Neither the load fixture nor the smoke journeys prove reference-scale performance.
- Both READMEs now show the [hosted monitoring view](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52700715407) with synthetic data. Reconcile both languages, attacks, assertions and authorized citations with the generated [receipt](docs/release-acceptance/README.md). Structural results alone cannot qualify. Repeat install, 1.0.3 upgrade, backup, restore and rollback on the release revision.
- No decision needed now. Ask ilia before a candidate, main merge or stable tag. Raise independent review and field pilots when 2.4 starts. Keep planned features separate from published behavior.
