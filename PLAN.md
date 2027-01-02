# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.45](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.45)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.49

- Merge the preview through [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11) after green integration. The maintainer approved the main merge and requested a full test on the resulting commit. RC and stable publication require separate approval.
- The [8.44 recovery rehearsal](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) passed eight checks. The [8.45 published archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52716959439) passed identity, provenance and startup checks in both modes. Keep 8.46–8.48 untagged. Preserve the [8.46 output ceiling](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394) and [8.47 investigation timeout](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847) results.
- [PR 14](https://github.com/Ilia-Shakeri/Stackplore/pull/14) merged at `995bdc7`. [Integration](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777316) passed eight jobs. [Evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777414) measured 120/120 responses, 400/400 policy checks and 175 authorized citations. Required coverage was 88/88 English and 86/88 Persian. Both control pairs failed. No scenario qualified for publication.
- [8.48 workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336) passed load and 8,000 soak reads. Read p95 was 29 ms off, 29 ms idle and 32 ms active. The 10.34% increase missed the retired relative limit. The final Persian viewer journey failed exact resource matching.
- [Quote the ID](docs/adr/0028-verified-resource-quotations.md) only from one cited, authorized inventory record. Reject invalid selections and conflicting literals. Verify both languages, permissions, the same exact browser match and the full workload. Keep the 40-second deadline, 512-token generation limit and CPU allocation intact.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — scenario, policy and citation checks · **In progress** — exact resource quotations · **Pending** — grader calibration, missing references, release-source install, upgrade and restore tests · release candidate · stable |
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
