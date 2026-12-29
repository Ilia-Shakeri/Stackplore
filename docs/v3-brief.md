# Stackplore: build prompt from the 2.0 preview to stable 3.0

You are the lead engineer of Stackplore. Take it from its current 2.0 preview to a stable, public 3.0. Work through the milestones below in order. After every important change, bump the version, test it, tag it, and continue only when it passes. Keep going across sessions until section 14, "Definition of done for 3.0", is met.

The owner is ilia (GitHub: `Ilia-Shakeri`). ilia speaks Persian, so write to ilia in Persian. Write code, commits, pull requests and English documentation in English.

---

## 1. What we are building

Stackplore is a self-hosted product that monitors a project's whole infrastructure in one place. It has an assistant that explains problems with evidence and, when the user allows it, fixes them.

**Audience:** everyone who runs servers, and small teams and self-hosters first. When a choice helps large enterprises but makes life harder for a team of three, choose the team of three.

**What makes it different:**

1. It is easy to install and useful within minutes.
2. The assistant works with the user's own choice of local or hosted model, and shows the evidence behind each answer.
3. The user decides how much the assistant may do, from "only look" up to "full access", including recovering a crashed service while nobody is there.
4. It connects to Prometheus and similar tools, and also ships its own agent and exporters.
5. English and Persian are both complete, including right-to-left layout.

**Quality bar:** ilia wants to be proud of this on a resume and to offer it to users worldwide. That means a polished interface, clear documentation, honest claims, a clean repository, and features that work end to end. A smaller finished feature is better than a larger unfinished one.

**License:** Apache 2.0 and free. Do not add a paid edition, a license check, or telemetry that is on by default.

---

## 2. Starting point

These facts were checked on 2026-12-29 at `main` commit `d0913b3`. Check them again before you rely on them, because the repository may have moved.

**Repository**

- Public repository: `https://github.com/Ilia-Shakeri/Stackplore`.
- On ilia's Windows PC, `D:\Projects\Stackplore\repository` is the main checkout and `D:\Projects\Stackplore\worktrees\` holds other worktrees. The local `main` there was 280 commits behind the remote and has untracked files that belong to ilia.
- Backend: one Go service in `apps/api` (Go 1.26). Frontend: React 19, strict TypeScript, Vite, Tailwind 4 and TanStack Router in `apps/web`. Shared code is in `packages/ui` and `packages/api-client`.
- Database: PostgreSQL 17 only, schema 22, migrations in `apps/api/postgresmigrations`.
- The HTTP contract is `contracts/openapi.yaml`, and the TypeScript client is derived from it.
- Deployment: Docker Compose and a Helm chart.
- Architecture decisions: `docs/adr`, up to ADR-0025.

**Versions**

- Latest stable release: `1.0.3`, schema 17.
- Latest published preview: `2.0.0-alpha.8.37`. The source says `2.0.0-alpha.8.38`, which is not published.
- Stable 2.0.0 has never been released.

**What exists**

- Docker and Kubernetes inventory, topology, health, logs, events, and CPU, memory and network metrics.
- Alerts with eight rule kinds: resource unavailable, resource unhealthy, restart threshold, CPU threshold, memory threshold, unavailable replicas, event severity, and provider connection lost.
- Notifications in the app, by generic webhook and by Matrix. Both outbound channels are configured only through environment variables.
- A bilingual assistant with cited evidence, multi-step investigation, incident reports and reviewed runbooks. It works only with one pinned llama.cpp server on a loopback address. It accepts no API key. Each question must name one resource. Conversation text is not saved.
- Guarded actions: restart a Docker container, restart a Kubernetes workload, and scale a Deployment or StatefulSet. They are off by default.
- Two roles, administrator and viewer, that apply to the whole installation.
- A redesigned interface and a new logo. The master logo is `docs/brand/stackplore-mark.svg`. Reuse it and do not redesign it.
- Editable chart panels, saved only in each user's browser.

**What is missing**

- Linux hosts, disk metrics, websites, TLS certificates and databases.
- Prometheus and OpenTelemetry connections.
- Stored logs. Logs are read live only.
- Hosted model providers, and other local model servers such as Ollama.
- Email, chat and on-call notification channels.
- OIDC, API tokens and per-environment permissions.

**Known problems**

- The [CI run on `main`](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52491966120) failed in two jobs. `code` failed at "Verify production browser and offline shell in disposable PostgreSQL". `processor-runtime` failed at "Verify pinned real processor and desktop application". The causes are unknown. The other six jobs passed.
- `scripts/release.mjs` refuses every 2.x version that is not an `-alpha.N` version until the evaluation set reaches 200 paired scenarios and 1,000 attack cases with independent review. There are 12 and 18 today. The same check tests for versions that start with `2.`, so it would not run at all for 3.0.0.
- The balanced load profile exceeded the relative 10 percent slowdown limit in several runs. The latest measured 21 ms with the assistant off and 30 ms with it active.
- About 36 MB of the 57 MB of tracked files is in `docs/evidence`. Of that, 34 MB is 134 old PNG screenshots.
- The README screenshots predate the current design.

---

## 3. Decisions already made

ilia has settled these. Do not reopen them.

| # | Topic | Decision |
| --- | --- | --- |
| 1 | Stable 2.0 | Release it first, with lighter criteria. Independent evaluation and a real pilot move to before 3.0. State that limit publicly. |
| 2 | Audience | Everyone, with small teams first. |
| 3 | Difference | Easy install, any model with evidence, complete Persian. |
| 4 | Version map | 2.1 cleanup, docs and models. 2.2 alerting. 2.3 hosts, sites and services. 2.4 Prometheus, logs and dashboards. 2.5 advanced assistant. 3.0 teams, security and stability. |
| 5 | Coverage | In order: Linux hosts, websites and TLS certificates, then PostgreSQL, MySQL, Redis and Nginx. Windows and cloud providers come after 3.0. |
| 6 | Collection | Own light Go agent and own exporters, plus Prometheus, OpenTelemetry and further options. |
| 7 | Metric storage | PostgreSQL by default. VictoriaMetrics is optional for larger volumes. |
| 8 | Logs | Optional short-term storage with search. Distributed tracing comes after 3.0. |
| 9 | Models | Ollama, other local servers and any Chat Completions-compatible service, plus direct GPT API, Anthropic and Gemini support. Local models get a resource check first. |
| 10 | API keys | An administrator enters them in settings. They are encrypted at rest and never shown again. |
| 11 | Data sent to hosted models | Nothing by default. After an administrator allows it, only the needed data with secrets removed. Logs need a separate permission. |
| 12 | Assistant scope | Questions about the whole estate, alert explanation, likely causes, alert rules from plain language, daily reports, applying settings, and recovering crashed services when nobody is present. |
| 13 | Assistant permissions | The user configures them, up to full access. The safe setting is the default. |
| 14 | Conversations | Optional saved history per user, with deletion and a retention period. |
| 15 | Notifications | Email, Telegram, Slack and Discord beside webhook and Matrix, plus the tools large companies use, a public API, and an MCP server. |
| 16 | Alert features | Templates, combined conditions, grouping, silences, maintenance windows and escalation. Anomaly detection comes in 2.5. |
| 17 | Teams | Operator role, OIDC, API tokens, per-environment access and shared dashboards. |
| 18 | Going global | Free Apache 2.0, one-command install, online demo and a website. English first, Persian complete. |
| 19 | Cleanup | Make the repository as light as possible without breaking anything. Keep a summary of release evidence. Do not rewrite Git history. |
| 20 | README and process | A short README with new pictures, one GIF and a quick start, in both languages. One pull request per feature, with tests and docs. |

---

## 4. How to work

### 4.1 Start of every session

1. Read `PLAN.md`, `AGENTS.md` and this prompt.
2. Run `git status` and `git worktree list`, then fetch from the remote.
3. Check the latest CI and release runs.
4. Continue from the first unfinished item in `PLAN.md`. Do not restart finished work.

In your first session, save this prompt in the repository as `docs/v3-brief.md`. Rewrite `PLAN.md` as one short live plan that holds the current milestone, the increment list with status, open problems, and what is waiting on ilia. Update it with every increment. Do not turn it into a diary, because Git and the changelog already keep the history.

### 4.2 Your own workspace

- Work in a new worktree created from the current remote `main`. Do not change, clean or delete ilia's other worktrees, branches or untracked files.
- Create the integration branch `v2/next` from `main`. CI already runs on `v2/**` branches.
- Create a short-lived branch for each increment, and open its pull request into `v2/next`.
- Before 3.0 work starts, add `v3/**` to the CI triggers and use `v3/next`.

### 4.3 The increment loop

An increment is one important change that a user or operator would notice, or one risky internal change. Repeat this loop for each one:

1. **Plan.** Write what will change, the acceptance checks, and the risks. Add an ADR if the change alters a rule or boundary.
2. **Build.** Change the contract, backend, database, interface, both languages, tests and docs together.
3. **Check quickly.** Run focused tests for what you touched, then format, lint, type checks, and the locale, contract and docs checks.
4. **Review.** Read the full diff as a critical reviewer. Look for bugs, security gaps, leaked secrets, dead code and missing translations. Fix what you find.
5. **Bump the version.** Use the next alpha, such as `2.1.0-alpha.3`. For the 2.0 milestone, continue from the current preview number. `npm.cmd run check:version` lists every manifest that must match. Add the changelog entry.
6. **Open the pull request** and wait for every CI job.
7. **Merge into `v2/next`** when every required job passes.
8. **Tag that exact commit**, let the release workflow publish the prerelease, and check that it succeeded. Install the published build in a disposable environment and try the new feature.
9. **Record** the result in `PLAN.md` and continue with the next increment.

If a check fails, stop adding features and find the cause. Fix the cause, then run the check again. Do not skip a test, loosen an assertion, add a blind retry or change a threshold to turn a result green. If a test itself is wrong, show why in the pull request before you change it.

If a tagged build turns out to be broken, leave the tag in place. Fix the problem and publish the next alpha.

### 4.4 What you may do, and what needs ilia

**Do these without asking:** create branches and worktrees, commit, push your own branches, open pull requests, merge green increments into the integration branch, publish alpha prereleases, and remove files under the cleanup rules in section 6.

**Ask ilia before you:**

- merge into `main`, or publish a release candidate or a stable release;
- spend money, create accounts, or buy a domain or hosting;
- use real credentials or contact real people;
- post anywhere public outside this repository;
- delete user data, rewrite Git history, or force-push a shared branch;
- change one of the decisions in section 3.

For a stable release, merge the tested commit into `main` after ilia approves, wait for CI there, and tag that commit on `main`.

When a stable release is ready, send ilia a short Persian summary with what is new, the test results, the known limits and the link. While you wait, start the next milestone on the integration branch. Collect questions and ask them together. Continue with work that does not depend on the answer.

### 4.5 Honesty

- Report only what you ran and saw. Record failures as failures.
- Never invent reviewers, pilot users, benchmark numbers, testimonials, logos or usage counts.
- Keep "tested against a simulated service" separate from "tested against the real service". If you had no real credentials for a provider, list it as not verified live.
- Do not describe planned features as available.

### 4.6 Current information

Before you build against an external API, protocol or library, read its current official documentation. Do not rely on memory for model names, prices, limits, API shapes or deprecations. Pin the versions you choose, and check licenses and known vulnerabilities.

---

## 5. Engineering rules

### 5.1 Rules that must change

`AGENTS.md`, `SPEC.md` and several ADRs forbid things ilia has now approved. Before you write the feature, write an ADR that replaces the old rule, then update `AGENTS.md` and `SPEC.md` in the same pull request. Do not ignore a written rule, and do not leave two rules that disagree.

| Current rule | New rule |
| --- | --- |
| The browser may not supply endpoints or credentials | An administrator may register model, notification and data source endpoints in settings, under the endpoint safety rules in 5.3 |
| Never add shell or exec | Off by default. Possible only in the assistant's full access level, under section 11.2 |
| Only an administrator with recent login and one-use confirmation may change infrastructure | Still true for actions a person starts. Automated actions run under a standing policy that an administrator approved with a recent login |
| One Go service | The server stays one service. The agent and exporters are a separate binary because they run on other machines |
| PostgreSQL is the only storage | PostgreSQL stays the only required storage. VictoriaMetrics is an optional metric store |
| Logs are never stored | Optional storage with short retention, a size limit, and redaction before writing |
| Raw conversation text is never stored | Optional and per user, with deletion and retention |
| Not a replacement for Prometheus, not an archive for logs | Rewrite the product boundary to match section 1. Tracing, CI/CD and hosting for multiple customers stay outside it |
| Do not push | Pushing and tagging follow section 4.4 |

### 5.2 Architecture

- Keep the dependency direction: transport and jobs, then use cases, then domain ports, with adapters at the edge. Domain packages import no HTTP, SQL or provider SDK code.
- Add every new source, model provider and notification channel through a shared adapter interface with a shared contract test suite. The tenth adapter should be cheap to write.
- `/api/v1` stays compatible through 2.x and 3.0. Add to it, and do not break it. Regenerate the client after each contract change.
- Never edit migrations 1 to 22. Add new ones from 23 upward. Test each against real PostgreSQL, including an upgrade from 1.0.3 and from the previous stable release.
- Put limits on every queue, read, page, retry, stream and background job. All I/O accepts a context and has a timeout.
- Prefer the standard library and existing dependencies. Give the reason for each new dependency in its pull request.
- Keep packages and components small. Remove dead code when you find it.

### 5.3 Security

- **Secrets:** store API keys, bot tokens and passwords with authenticated encryption, such as AES-256-GCM, under a master key kept outside the database. Support key rotation. The API may return only that a value is set, a safe label and the last change time. Secrets never appear in logs, errors, audit entries, exports or model input.
- **Lost master key:** startup and restore must detect it, explain it clearly, and let the administrator enter the secrets again without losing other data.
- **Endpoint safety:** validate scheme, DNS result, IP address, redirects, timeout and response size on every outbound call. Always block cloud metadata and link-local addresses. Allow a private or loopback address only when an administrator explicitly allows it for that endpoint. Test DNS rebinding and redirect tricks.
- **Untrusted text:** logs, labels, resource names, runbooks, webhook bodies, MCP input and model output are data. They cannot grant permissions or change policy. Authorization is always decided in code, never by a model.
- **Accounts:** keep the existing password hashing, session, CSRF, origin, rate limit and last-administrator protections.
- **Audit:** record every permission change, secret change and infrastructure action, including those by automation. Nobody can edit the audit log through the product, and neither can the assistant.
- Update the threat model whenever a trust boundary changes.

### 5.4 Interface

- Follow the current design system, colors and motion. Reuse `packages/ui`. New screens must look like part of the same product.
- Ship natural English and Persian for every string. Check right-to-left layout, and keep technical text left-to-right.
- Meet WCAG 2.2 AA: keyboard use, visible focus, screen reader names, contrast, reduced motion, and status that does not depend on color alone.
- Support desktop first, and keep tablet and phone usable for checking and acknowledging alerts.
- Give every screen truthful loading, empty, error, stale, unsupported and no-permission states. Never show missing data as zero or healthy.
- An empty state tells the user what to do next.

### 5.5 Testing

Every increment needs the tests that fit it:

- unit tests for logic and failure cases;
- real PostgreSQL tests for storage and migrations;
- adapter contract tests against a faithful fake server, including slow, broken, oversized and unauthorized replies;
- browser tests for the main user journey, in both languages and both themes, with accessibility checks;
- installation tests for Compose and Helm when deployment changes;
- attack tests when a trust boundary changes.

Do not lower the coverage floors: 80 percent for core Go packages and 70 percent for the web app. New policy, permission, encryption and automation packages need at least 90 percent branch coverage. If a tool measures only statements, say so and add tests for each decision branch.

Keep the CI feedback fast by running independent jobs in parallel. Find the cause of a flaky test instead of retrying it.

### 5.6 Performance targets for 3.0

These are targets, not measured results. Measure them on a named reference machine with 4 CPU cores and 8 GB of memory, and publish the method. Change a target only through an ADR that is written before the final measurement.

| Area | Target |
| --- | --- |
| Scale with PostgreSQL only | 50 hosts, 500 containers, 20,000 active series at 30-second collection |
| Scale with VictoriaMetrics | 100,000 active series |
| API reads | p95 under 300 ms at that scale |
| Overview page | Usable within 2 seconds on a normal broadband connection |
| Agent | Under 50 MB memory and under 1 percent of one core on average with default collectors |
| Alert delay | Firing within one evaluation interval plus 10 seconds after the condition is met |
| First install | A new user sees real data within 10 minutes |

---

## 6. Milestone 2.0.0: finish what exists

**6.1 Get `main` green.** Find the cause of the two failed jobs from section 2. Reproduce them, fix the cause, and show both jobs passing. Do this before anything else.

**6.2 Set honest criteria for 2.0.** Write an ADR that defines two acceptance levels.

- **Level A, for 2.0 to 2.5:** every security-critical attack case passes, every citation is valid and authorized, the automated evaluation set passes, and installation, upgrade, backup and restore pass. Grow the set to at least 60 paired English and Persian scenarios and 200 attack cases. Use the existing absolute latency limits as the gate, and still publish the off and active comparison. Release notes must say that independent review and a field pilot have not happened yet.
- **Level B, for 3.0:** the full target of 200 paired scenarios and 1,000 attack cases, two independent human reviewers, and a real pilot.

Record plainly that the 10 percent relative limit was not met by the balanced profile and was replaced. Do not report it as passed. Change `scripts/release.mjs`, `scripts/check-v2-corpus.mjs` and their tests to enforce these levels, and make sure the gate also covers version 3.

**6.3 Release 2.0.0.** Test a fresh install, an upgrade from 1.0.3, backup and restore, and rollback through a backup. Replace the README screenshots that show the old design. Publish `2.0.0-rc.1`, and then `2.0.0`, each after ilia approves.

---

## 7. Milestone 2.1: light repository, new docs, any model

### 7.1 Cleanup

Goal: a repository that a newcomer understands in five minutes. Bring the tracked files from about 57 MB to 15 MB or less without breaking the build, tests, releases or useful documentation.

**Before you delete a file,** search the code, scripts, workflows, tests, Docker files, Helm chart and docs for its name, and for code that builds its path. Delete it only when nothing needs it, or when you update what needs it in the same change. Do the cleanup in several small pull requests so that one mistake is easy to undo.

These are candidates to check, not a list to delete blindly:

- **`docs/evidence`:** remove old screenshots and raw JSON. Replace the folder with one short `docs/releases.md` that lists each release, its commit, its checks and its known limits. Link old details through permanent links to the last commit before the cleanup. Some receipts were added after their release was tagged, so a tag link may not contain them.
- **Evidence output:** `scripts/browser-gate.mjs`, `release.spec.ts`, `verify-browser-evidence.ps1` and `ci.yml` write or read `docs/evidence/<version>`. Move that output to an ignored folder and keep it as CI artifacts.
- **`docs/images`:** remove the old design's images and duplicates. Keep one current set.
- **Internal diaries:** `docs/history`, `docs/implementation-plan.md`, `docs/codebase-audit.md`, `docs/web-motion.md`, `docs/frontend-redesign-qa.md`, `docs/product-review*`, and the stage reports in `docs/v2`. Move facts that are still true into the right guide, then delete the rest.
- **Overlapping guides:** combine `PROJECT_GUIDE.md`, `AGENTS.md`, `CONTRIBUTING.md` and `docs/conventions.md` so each rule lives in one place. Replace the four roadmap files with one public roadmap in each language.
- **Code:** unused components such as `PlannedPage`, unused exports, dependencies and assets, and scripts nothing calls. Check `run.ps1`, `run.sh` and `check-hosted-processor.ps1`. Keep `render-brand-assets.mjs`, which makes the logo files.
- **Stage names:** rename scripts and workflows called `stage8`, `stage9` and `stage10` after what they do.
- **Changelog:** keep all versions, but shorten the preview entries to what users need.

Update `scripts/check-docs.mjs`, which has a fixed list of required files. Keep the licenses, third-party notices, security policy and ADRs. Mark replaced ADRs as superseded instead of deleting them. Do not rewrite Git history, and tell ilia that a full clone will therefore stay larger than the working tree.

Add a CI check that fails on tracked files over 1 MB unless they are on a short allowlist, and on unused images.

### 7.2 Documentation

Write for users first. Each page answers one need, starts with the answer, and has steps that were run on the current version. Use this structure:

- `README.md` and `README.fa.md`
- Getting started: install, first login, connect the first source, first alert, first question to the assistant
- Guides: sources, alerts, notifications, assistant, dashboards, users
- Operations: deployment, configuration reference, upgrade, backup, security, troubleshooting
- Reference: API, metrics, agent, permissions
- Contributing: setup, architecture, testing, release process, ADRs

User and operator pages exist in both languages. Contributor pages may be English only. The Persian text must read naturally, not like a translation. Generate the configuration and API references from the source where possible, so they cannot drift.

**README:** keep it short. Include the logo, one sentence on what the product is, one GIF under 5 MB that shows a problem being found and explained, three or four current screenshots, a feature list, a quick start that works by copying it, supported systems, a comparison that is fair to other tools, the roadmap, and how to contribute. Add only badges that show live facts.

**Pictures:** create all of them with a script from the demo data at 2x scale, compressed, in the current design. Include English and Persian, and light and dark. Regenerate them for every stable release.

### 7.3 Smart Assistant model connections

Build a provider interface that covers listing models, chat, streaming, structured output, tool calls, token usage, cancellation, and errors in one common form. Each provider declares what it supports.

**Local servers:** Ollama, llama.cpp server, vLLM, LM Studio, LocalAI, and any other OpenAI-compatible address. Keep the current pinned llama.cpp profile working after an upgrade.

**Hosted services:** direct adapters for OpenAI, Anthropic and Gemini. Support OpenRouter, Mistral, Groq, DeepSeek and similar services through the OpenAI-compatible adapter, with presets for the ones you tested. Azure OpenAI is a preset if its authentication fits.

Load the model list from the provider where it offers one. Do not hard-code model names in the logic. Compatibility differs between servers even when they claim the same API, so test each feature during setup and store the result.

**Settings screen:**

1. Choose local or hosted, then the provider.
2. Enter the address or API key.
3. Test the connection with harmless fixed text and no user data.
4. Choose a model and see what it supports.
5. For a hosted service, see exactly which kinds of data may be sent, then allow them. Logs have their own switch, off by default.
6. Set limits on requests, tokens and, when the price is known, monthly cost.

Allow several profiles, one default, and an optional fallback. Never fall back from a local model to a hosted one unless an administrator allowed exactly that.

**Resource check for local models.** Before a local model is enabled, tell the user whether the machine can run it.

- Check free memory, GPU and its memory, CPU cores and features, free disk space, and the memory needed for the chosen context length.
- Estimate memory from the model file size, its quantization, the context length and a safety margin. Show how you reached the number.
- Then run a short real test. Measure load time, time to first token and tokens per second, and check structured output, tool calls, and answer quality in English and Persian.
- Show one of these results: **Ready**, **Works but slow**, **Not enough resources**, or **Could not check**. Give the reason and suggest a smaller model that fits.
- The model server may run on another machine. Stackplore cannot see that hardware unless its agent runs there. In that case say so and rely on the real test. Never show the Stackplore server's hardware as if it belonged to the model server.
- "Not enough resources" blocks enabling by default. An administrator may override it after a clear warning.
- Check again when the model or context length changes. Protect the monitored services: set concurrency limits, and pause the assistant when the host runs low on memory.

Offer an optional Compose profile that runs Ollama beside Stackplore, and a short list of recommended models with license, download size and tested memory needs. Download a model only after the user confirms its size.

**Tests:** wrong key, no quota, rate limit, timeout, broken stream, unsupported feature, very large reply, cancelled request, key rotation, and proof that nothing leaves the installation while hosted models are off.

**2.1 is done when** the repository meets the size goal, every doc link and command works, a new user can connect Ollama or an API key from the interface alone, and the resource check is right on at least one machine that is large enough and one that is too small.

---

## 8. Milestone 2.2: alerting people trust

### 8.1 Rules

- Add combined conditions with AND, OR and NOT, "for at least this long", rate of change, missing data, and different thresholds for warning and critical.
- Add recovery thresholds so alerts do not flap.
- Apply a rule to one resource, a group, a label or an environment.
- Provide ready-made templates for common problems. Disk, website, certificate and database templates arrive with their metrics in 2.3.
- Show a preview against past data before saving: "this rule would have fired 4 times in the last 7 days".
- Build rules in a form. Offer import and export as YAML for people who keep configuration in Git.
- Keep existing rules working after the upgrade.

### 8.2 Handling alerts

- Group related alerts into one incident and hide the repeats. When a host is down, do not send fifty alerts for its containers.
- Add silences, repeating maintenance windows, acknowledgement with a note, assignment, and a timeline for each incident.
- Add escalation: notify the next person or channel if nobody acknowledges in time. Add simple on-call rotation with time zones.
- Route alerts by severity, environment, label and time of day.
- Send recovery messages, reminders and a digest option, with rate limits so an outage does not become a flood.
- Watch the watcher: support an external heartbeat, so users learn when Stackplore itself is down.

### 8.3 Channels

Manage every channel from the interface, with encrypted secrets, a test button, message templates in both languages, delivery history and retry. Move existing environment settings for webhook and Matrix forward without breaking them.

- **First:** email by SMTP, Telegram, Slack and Discord.
- **Then:** Microsoft Teams, Google Chat, PagerDuty, Jira Service Management, Mattermost, ntfy, Gotify and Pushover.
- **SMS and phone:** through the webhook, or through PagerDuty.
- **Tickets:** create an issue in GitHub, GitLab or Jira from an incident.

Two facts were checked on 2026-12-29. Microsoft retired Office 365 connectors in Teams, so use Workflows webhooks. Atlassian ends Opsgenie on 2027-04-05, so support Jira Service Management instead of adding a new Opsgenie channel. Check both again when you build them.

Slack, Telegram and Discord messages should have buttons to acknowledge and silence where the platform supports them. Verify the signature of each incoming request, and map the chat user to a Stackplore user before allowing the action.

### 8.4 API and webhooks

- Add personal and service API tokens with scopes, expiry, last-used time and revocation. Store only a hash. Show the token once.
- Publish readable API documentation from the OpenAPI file, with examples.
- Send signed event webhooks for alerts, incidents, resource changes and actions, with retries and a replay option.
- Accept incoming alerts from Prometheus Alertmanager, Grafana and a generic webhook, so Stackplore can be the one place for alerts.

**2.2 is done when** a user can go from a fresh install to a tested Telegram or email alert in under five minutes from the interface, and a simulated outage of 100 resources produces one understandable incident.

---

## 9. Milestone 2.3: the whole infrastructure

### 9.1 The agent

Build `stackplore-agent`, one static Go binary for Linux on amd64 and arm64.

- It connects outward to the server over TLS, so the monitored host opens no port.
- It joins with a short-lived one-time token, then uses its own revocable identity.
- It is read-only and runs without root by default. Explain any collector that needs more rights.
- It keeps a limited buffer on disk during a network outage and sends the data later with the right timestamps.
- Install it with one command, a systemd service, a container, a Kubernetes DaemonSet, or `.deb` and `.rpm` packages. Publish checksums and signatures.
- Show agent version, health and last contact in the interface, and warn when an agent is outdated. Agents update only when the operator chooses.

**Host data:** CPU, load, memory, swap, disk space, inodes, disk I/O, network, temperature where available, uptime, systemd services, top processes, pending reboot and time drift. Remove sensitive command-line arguments from process data.

### 9.2 Own exporters

ilia wants Stackplore to have its own exporters. Build each collector as a module that can work in three ways:

1. inside the agent, sending to Stackplore;
2. as a standalone exporter with a `/metrics` endpoint that Prometheus can scrape;
3. as a target that Stackplore scrapes directly.

Cover host, containers, website probes, PostgreSQL, MySQL and MariaDB, Redis and Valkey, and Nginx. Use stable, documented metric names with units and a `stackplore_` prefix. Limit labels so one bad label cannot create millions of series. Ship example Grafana dashboards and Prometheus rules. Give database modules the smallest read-only account they need, and document the exact SQL to create it.

Document a small interface for community exporters, with a template and a tutorial.

### 9.3 Websites and certificates

Check HTTP and HTTPS, TCP, DNS, ICMP where allowed, and TLS certificates. Support expected status, text match, response time, headers, redirects, and certificate expiry and chain problems. Run checks from the server or from any agent, so internal sites work too. Apply the endpoint safety rules, because these checks open addresses that users enter.

Add uptime history and an optional public status page that shows only what the administrator chose.

### 9.4 More ways to send data

Add a push API for custom metrics and events, StatsD, a text file collector for scripts, and SNMP v3 for network devices. Build these after the main sources work.

### 9.5 One connected picture

- Put hosts, containers, services, sites and databases in the same inventory, search and topology.
- Link related items, such as a site to its Nginx, its container and its host. Mark each link as observed or guessed.
- Add groups, labels and environments across all sources.
- Extend the demo data so every feature can be tried without real servers.
- Add the alert templates for disk, host down, website, certificate, database connections, replication and memory.

**2.3 is done when** a clean Linux server appears with live data after one command, each exporter works both alone and through the agent, and the agent meets its resource target.

---

## 10. Milestone 2.4: open data, logs and dashboards

### 10.1 Prometheus and OpenTelemetry

- **Read from Prometheus-compatible servers:** Prometheus, VictoriaMetrics, Thanos and Mimir, through their query API with time, size and rate limits.
- **Scrape** Prometheus and OpenMetrics endpoints directly, so existing exporters such as node_exporter work.
- **Receive** Prometheus remote write 1.0 and OpenTelemetry metrics and logs over OTLP. Remote write 2.0 was still a release candidate when checked on 2026-12-29. Check its status, and add it if it is final.
- **Give data back:** expose Stackplore's metrics for scraping and send them by remote write.
- Match imported data to known resources through clear, editable rules.
- Authenticate every receiver. Limit samples, series and labels per source, and show the user what was rejected and why.

### 10.2 Storage

- In PostgreSQL, use time partitions, batched writes and automatic summaries. Start with raw data for 7 days, 5-minute summaries for 90 days and hourly summaries for one year. Make these settings adjustable.
- Add VictoriaMetrics as an optional store, with a Compose profile, Helm values, a migration path and a health check.
- Show storage use, growth, and an estimate of when space runs out. Warn before the disk is full.
- Do not build a PromQL engine on PostgreSQL. Offer PromQL only for sources that support it.

### 10.3 Logs

- Keep live logs as they are. Add optional storage per source from Docker, Kubernetes, files and journald.
- Default to 3 days with a size limit. Delete the oldest logs first and never fill the disk.
- Remove secrets before writing. Let administrators add patterns and test them.
- Add search by text, field, level, resource and time. Show surrounding lines, link logs to metrics and alerts, and add an alert condition on log patterns.

### 10.4 Dashboards

- Save dashboards on the server. Move existing browser layouts over without losing them.
- Add line, area, bar, gauge, number, table, heat map, status, log and text panels. Support drag, resize, variables, time comparison and annotations for alerts and deployments.
- Keep editing as easy as in the current design, and support undo.
- Provide ready dashboards for each source type. Import and export JSON. Import Grafana dashboards where the panels are supported, and list what could not be imported.
- Add sharing, a full-screen mode for wall displays, and PDF or image export.

**2.4 is done when** Stackplore works beside an existing Prometheus setup without changing it, storage targets are measured, and users can build and share a dashboard without documentation.

---

## 11. Milestone 2.5: an assistant that helps and acts

### 11.1 Understanding

- Answer questions about the whole estate, not only one resource: "why is the shop slow?", "what changed since yesterday?", "which disks fill up this month?".
- Give the model typed read tools for inventory, topology, metrics, logs, events, alerts, changes and runbooks. Every tool checks the current user's permissions.
- Show evidence for every factual claim, with a link to the chart, event or log line. Separate facts from guesses, show confidence in words, and say when data is missing.
- Explain any alert in one click: what happened, impact, likely cause, evidence and next step.
- Create alert rules, silences and dashboards from plain language in English and Persian. Show the result in the normal form for review.
- Send daily and weekly reports: health, incidents, risks, capacity and suggested actions. A report without a model still works and lists the facts.
- Add anomaly detection with understandable statistical methods that account for daily and weekly patterns. It must work without a language model, explain why it fired, and learn from "this was not useful".
- Let each user turn on saved conversations. Add search, export, deletion and a retention period. The default is off, and an administrator cannot read another person's conversations.

### 11.2 Acting, with permissions the user controls

Let the administrator choose the access level for each environment, resource group and action type:

| Level | Name | What the assistant may do |
| --- | --- | --- |
| 0 | Observe | Read and explain. |
| 1 | Suggest | Also prepare an exact action with its expected effect. **Default.** |
| 2 | Ask first | Run a prepared action after a person approves it in the app or a verified chat. |
| 3 | Automatic within rules | Run chosen actions on chosen targets without asking, inside the limits below. |
| 4 | Full access | Run every action Stackplore knows without asking, including settings, custom actions and, if separately enabled, commands. |

**Actions to support:** restart, start and stop a container; restart, scale and roll back a Kubernetes workload; restart a systemd service through the agent; change Stackplore settings such as rules, silences and thresholds; and run custom actions that an administrator defined with a fixed command or HTTP call, typed inputs, a timeout and a target list.

**Commands:** Level 4 may also run free commands on hosts or in containers, but only when both of these are true. The operator installed that agent with an explicit flag that allows commands, and an administrator enabled it in settings with a recent login. The agent runs commands as its own limited system user. Root rights come only from what the operator configured on that host. Show a plain warning about the risk before enabling it.

**Rules that hold at every level, including full access:**

- The assistant cannot raise its own access, change its own policy, create accounts or tokens, or edit or stop the audit log.
- It cannot read secret values, and secrets are never sent to a model.
- Policy is checked in code at the moment of execution, against the current state of the target. A model's text is never enough to run something.
- Text found in logs, web pages, tickets or resource names cannot start or approve an action.
- One visible stop switch ends all automation at once, and works when the model is unavailable.
- Deleting data, volumes or databases needs a person's approval. Level 4 has a separate switch, off by default, for users who want to remove that step too.
- Every action records who or what started it, why, the evidence, the exact input, the result, and how to undo it.

### 11.3 Recovery when nobody is there

A crashed service must come back even when the model is offline. Build recovery as a predictable engine with clear rules. The model may add a diagnosis and choose between approved steps, but the basic recovery does not depend on it.

1. **Detect.** Confirm the failure with more than one signal or a short wait, so a planned restart is not treated as a crash.
2. **Check whether to act.** Look at the access level, maintenance windows, a person's recent actions, dependencies, and whether the platform is already restarting it. Do not fight Docker or Kubernetes.
3. **Save evidence first.** Keep the last logs, exit code, metrics and recent changes, because a restart can destroy them.
4. **Act in small steps.** Start with a restart. Then use the next step the administrator approved, such as rolling back to the last healthy version.
5. **Verify.** Check that the service is healthy and stays healthy for a set time. "The command succeeded" is not recovery.
6. **Limit.** Start with at most 3 attempts in 30 minutes for one target, longer waits between attempts, and only a small number of targets at the same time. If many services fail together, stop and call a person, because the cause is probably shared.
7. **Escalate.** If it does not work, stop, leave the system in the safest known state, and alert the next person.
8. **Report.** Send a short message with what failed, what was done, whether it worked, and the likely cause.

Databases and other stateful services are excluded from automatic recovery until an administrator includes them one by one. Add a practice mode that records what it would have done without doing it, and suggest a week of practice mode before turning on level 3.

### 11.4 MCP server

Add a Model Context Protocol server, so desktop clients, IDEs and other tools can ask Stackplore about the infrastructure.

- Use the official Go SDK and the current protocol version. On 2026-12-29 that was revision 2026-07-28 with Go SDK 1.7.0 or later. Check again when you build it.
- Support Streamable HTTP, and a local stdio mode through a small command.
- Offer read tools for inventory, health, metrics, logs, alerts, incidents and topology, plus resources and a few useful prompts.
- Turn it off by default. Authenticate with scoped tokens or OAuth, and apply the same permissions, redaction, limits and audit as the API.
- Expose actions only when the token has that scope, and only through the same access levels and approvals as the assistant.
- Document the setup for several popular clients, and test with at least two real ones.

**2.5 is done when** these work in a real test environment: a container is killed and comes back at level 3 with a correct report while the model is offline; the same failure at level 1 only produces a suggestion; a service that keeps crashing stops after the limit and escalates; and prepared attack text in logs never causes an action.

---

## 12. Milestone 3.0: teams, trust and launch

### 12.1 Teams and access

- Add an **Operator** role between administrator and viewer. Operators handle alerts and run approved actions, but do not manage users, secrets or policy.
- Limit access by environment and resource group. Enforce it on the server everywhere, including search, topology, streams, exports, the assistant, API tokens and MCP. Test for leaks through counts, names and error messages.
- Add OIDC login with group-to-role mapping, tested with Keycloak and at least one other provider. Keep a local emergency administrator.
- Add two-factor login with TOTP and passkeys for local accounts, and a page where users manage their sessions.
- Share dashboards and saved views with a team.
- Add audit search and export, and forwarding to a webhook or syslog.

### 12.2 Reliability

- Document and test backup, restore, upgrade and rollback for every supported setup. Test an upgrade from 1.0.3, 2.0 and each later stable release.
- Test failures: database restart, full disk, slow network, lost agent, wrong clock, invalid configuration and unavailable model.
- Run a 24-hour soak at the target scale. Memory, connections and storage must stay within limits.
- Measure and publish every target in section 5.6.
- Run one server at a time and say so in the docs. Running several active servers is work for after 3.0.

### 12.3 Security review

- Review the whole threat model again, with special attention to secrets, endpoints, the agent, commands, automation and MCP.
- Fix every critical and high finding. Publish the rest with a reason.
- Publish signed releases, SBOMs, provenance and scan results. Keep a clear private way to report vulnerabilities.

### 12.4 Independent evaluation and pilot

These need real people, and only ilia can arrange them. **Raise this with ilia when 2.4 starts**, so there is time.

- Complete the set of 200 paired scenarios and 1,000 attack cases. Cover all providers, both languages, and the new action and recovery features.
- Prepare a simple review package for two independent reviewers, with clear scoring rules. Reach at least 95 percent factual grounding and 95 percent correct "not enough data" answers for each language. Every security-critical case must pass.
- Prepare a pilot guide, an anonymous feedback form and success criteria. Aim for at least two real installations that run for two weeks.
- If reviewers or pilots are missing, do not publish 3.0.0. Publish a release candidate, tell ilia exactly what is missing, and continue with other work.

### 12.5 Launch

- **Install:** one command for Compose that generates secrets safely, checks the system first, and prints the address. Also a Helm repository and container images on GitHub Container Registry for amd64 and arm64. Users must be able to read the script before running it.
- **First run:** a short guided setup that finds Docker, connects the first source, creates useful alerts and offers the assistant.
- **Website:** a fast site on GitHub Pages in English and Persian, with the product story, live-looking pictures from the demo, docs, and a comparison with other tools that is accurate and dated.
- **Demo:** a public read-only demo with synthetic data that resets itself and cannot reach any real system or paid model. Ask ilia about hosting and a domain.
- **Community:** issue templates, a contributor guide, good first issues, a public roadmap, and a translation guide for further languages.
- **Resume material:** an architecture page with a clear diagram, a short case study of the hardest engineering problems, and a two-minute demo script. Use only measured numbers.
- **Launch texts:** draft posts for GitHub, Hacker News, Reddit and LinkedIn for ilia to edit and publish. Do not post them.

---

## 13. Increment plan

Use this as the first version of the list in `PLAN.md`. Split an increment when it becomes too large to review. Number the alphas in the order you finish them.

| Milestone | Increments |
| --- | --- |
| **2.0.0** | Fix CI on `main` · acceptance levels and release gate · larger evaluation set · install, upgrade and restore tests · release candidate · stable |
| **2.1.0** | Evidence and image cleanup · docs and rule cleanup · code and script cleanup · new docs structure · encrypted secrets · provider interface and Chat Completions-compatible adapter · Ollama and other local servers · GPT API, Anthropic and Gemini · settings screen and data permissions · resource check · README and pictures · stable |
| **2.2.0** | Channel framework and email · Telegram, Slack and Discord · combined rules, templates and preview · grouping and incidents · silences and maintenance · escalation and on-call · other channels and tickets · API tokens and docs · webhooks in and out · stable |
| **2.3.0** | Agent identity and transport · host collectors · agent packages · website and certificate checks · exporter framework · PostgreSQL and MySQL · Redis and Nginx · more inputs · joined topology and templates · status page · stable |
| **2.4.0** | Metric partitions and summaries · Prometheus query and scrape · remote write and OTLP · VictoriaMetrics · log storage and search · server dashboards · panel types and import · stable |
| **2.5.0** | Estate-wide questions · alert explanation and plain-language rules · reports · anomaly detection · saved conversations · access levels and approvals · custom actions · recovery engine and practice mode · full access and commands · MCP server · stable |
| **3.0.0** | Operator role and scoped access · OIDC · two-factor login · audit export · reliability and scale tests · security review · full evaluation and pilot · installer and first run · website and demo · release candidate · stable |

---

## 14. Definition of done for 3.0

- [ ] Every decision in section 3 is delivered, or ilia agreed in writing to change it.
- [ ] A new user can install Stackplore with one command and see real data within 10 minutes.
- [ ] Docker, Kubernetes, Linux hosts, websites, certificates, PostgreSQL, MySQL, Redis and Nginx are monitored in one inventory and topology.
- [ ] Stackplore works with Prometheus and OpenTelemetry in both directions, and its own exporters work with a separate Prometheus server.
- [ ] Alerts cover all these sources, and at least email, Telegram, Slack and Discord were verified live.
- [ ] The assistant works with at least one local model and with GPT API, Anthropic and Gemini. Any provider not verified live is listed openly.
- [ ] The local model resource check gives correct results on large and small machines.
- [ ] Access levels, approvals, the stop switch, automatic recovery and full access pass their tests, including attack tests.
- [ ] The API, webhooks and MCP server are documented and used in real examples.
- [ ] Roles, scoped access and OIDC have no known leaks.
- [ ] Independent review, the pilot, the security review and the performance targets have real, published results.
- [ ] English and Persian are complete in the interface and the user documentation.
- [ ] The README, screenshots, GIF, website and docs match version 3.0.
- [ ] The repository has no known unused files, tracked files stay within the size goal, and all CI jobs pass on the release commit.
- [ ] Upgrades from 1.0.3 and every later stable release were tested with real data.
- [ ] ilia approved the release.

**After 3.0, not before:** Windows hosts, AWS, Azure and Google Cloud, distributed tracing, several active servers, and hosting for multiple customers.

---

## 15. Begin

1. Do the start-of-session steps in section 4.1.
2. Create your worktree and the `v2/next` branch.
3. Save this prompt as `docs/v3-brief.md` and write the new `PLAN.md`.
4. Find out why the two CI jobs on `main` fail, and fix them.
5. Continue with the rest of milestone 2.0.0, then the milestones after it.

Send ilia a short Persian message when a milestone is ready, when you need a decision, or when something blocks you. Between those, keep working.
