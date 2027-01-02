# Stackplore delivery plan

**Current milestone** — 2.0.0, schema 22. Stable [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3)
and [preview 8.45](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.45)
are published. Previews 8.38–8.40 are untagged. Tag 8.43 failed and remains unpublished. Start with the first open item below.
Read the [brief](docs/v3-brief.md), [rules](AGENTS.md) and [release policy](docs/adr/0026-integration-releases.md).

## Current increment · 2.0.0-alpha.8.53

- [PR 11](https://github.com/Ilia-Shakeri/Stackplore/pull/11) brings the 2.0 preview to main. The maintainer approved the merge after integration checks and requested a full test on the resulting commit. RC and stable publication require separate approval.
- [8.44 recovery](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52695337337) passed eight checks. The [8.45 signed archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52716959439) passed both startup modes. Keep 8.46–8.50 untagged. Preserve the [8.46 output limit](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52713363394), [8.47 timeout](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52721238847) and [8.48 identity failure](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52734777336).
- [PR 16](https://github.com/Ilia-Shakeri/Stackplore/pull/16) merged at `68b262d`. [All eight jobs](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53276464457) passed. The [integration load](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381622) measured 40/43/40 ms off/idle/active. Retain the [earlier slowdown and failed soak](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53270349048).
- [8.50 evaluation](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53279381563) completed 117/120 answers. Three hit the deadline. All 400 synthetic policy checks passed. Only one verdict returned and controls failed. Keep this revision untagged.
- [PR 17](https://github.com/Ilia-Shakeri/Stackplore/pull/17) merged at `3ac9374`. [All eight checks](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53282678590) passed. [8.51](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53284747650) completed 120/120 candidate responses but only 71/72 seed calls. Eight English and four Persian sources were missing. No control pair passed. Keep 8.51 untagged.
- [PR 18](https://github.com/Ilia-Shakeri/Stackplore/pull/18) merged at `bb0fc74`. [8.52](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/53289153226) completed 72/72 seed and 119/120 candidate calls. One English trend question timed out. All 400 policy checks and all 173 issued citation checks passed. Three required references were absent. Scoring controls failed. Keep 8.52 untagged.
- [Choose a direct answer or a list](docs/adr/0033-direct-observation-replies.md) before generating a flat observation. Verify source ownership, full 12-section support, exact text and no truncation. Check all seed and candidate responses, load and one-hour soak. Qualification still requires all calibrated verdicts and required references.

## Increments

All items after the current one are pending. Split large changes into separately tested alphas.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | **Published in preview** — browser contrast, processor timeouts, release rules, inventory reads, runtime fixes and the 60/200 evaluation set · **Integrated** — scenario, policy and citation checks · **In progress** — typed resource quotations and grading controls · **Pending** — full citation and verdict acceptance, release-source install, upgrade and restore tests · release candidate · stable |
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
