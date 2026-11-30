# Documentation

Published **2.0.0-alpha.8.5** passes hosted Compose and Helm checks for the
enabled profile with the processor unavailable, and all eight source and
exact-tag jobs.
[Scope and receipts](evidence/2.0.0-alpha.8.5/README.md).

Published **2.0.0-alpha.8.4**, schema 22, at `3472da6`. All eight source
and exact-tag jobs passed. Read/interface soak, transport, native recovery
and independent downloaded archive verification have source-bound receipts.
[Scope and receipts](evidence/2.0.0-alpha.8.4/README.md).

Tagged **2.0.0-alpha.8.3**, schema 22, at `9533bba`: the session renewal fix
passes all eight source jobs. The Linux native upgrade and rollback passed
with the branch-built archive. [Scope and load results](evidence/2.0.0-alpha.8.3/README.md).

Tagged **2.0.0-alpha.8.2**, schema22, at `01b8cfc`: all eight source jobs,
72/72 structural development observations, 800/800 repeated service-boundary
observations and signed package/security trial pass. Compact private reference
metadata preserves facts and fixes a measured incident deadline failure; current
owning snapshot reads make browser receipts reliable. Exact-tag/publication have
their own live gates. Independent quality, load, soak and pilot acceptance remain
open. [Current evidence](evidence/2.0.0-alpha.8.2/README.md).

Tagged **2.0.0-alpha.8.1** at `2732f13` adds measured public-seed evaluation,
processor RSS/CPU metadata and named fault receipts. All eight source jobs,
three measurement passes and signed trial pass; exact-tag/publication have
separate live receipts. Independent quality and whole-stage acceptance remain open.
[Current evidence](evidence/2.0.0-alpha.8.1/README.md),
[stage8](v2/stage8-readiness.md), [stage9 preparation](v2/stage9-preparation.md).

Current stage8 preparation: **2.0.0-alpha.8**, schema22, immutable tag at `ec866ca`.
Actual corpus-review receipt validation and a non-alpha publication floor pass
all eight source jobs and signed package/security trial. Exact-tag and public
publication have their [own live receipts](evidence/2.0.0-alpha.8/README.md).
[Roadmap, schema and remaining acceptance](v2/stage8-readiness.md).

Published selected-document assistance checkpoint: **2.0.0-alpha.7.3**, schema22, immutable source `20daeeb`. All eight source jobs, all eight exact-tag jobs, signed package/security trial and public publication pass. Independent quality, pilot and stable acceptance remain open. See [handoff design](adr/0023-selected-document-guidance.md) and [exact receipts](evidence/2.0.0-alpha.7.3/README.md).
[Reviewed approval/search and private desktop page](v2/runbook-approval.md).
[Reviewed-document source, exact-tag and publication receipts](evidence/2.0.0-alpha.7/README.md).
[Selected metadata export preparation](v2/history-export.md).
[Selected history/report integration](v2/incident-history.md) records its bounds;
[the ledger](v2/implementation.md) separates pending and published checkpoints.

[Reviewed document authority](adr/0021-reviewed-document-authority.md) defines exact approval, audience, restore and read fences. Authored corpus/search work is separate from immutable private-history receipts and stable acceptance.

- [Desktop workspaces — 2.0.0-alpha.6.1](desktop-workspaces.md)
- [صفحه‌های جدا برای کار دسکتاپ](desktop-workspaces.fa.md)

Published selected-history checkpoint: **2.0.0-alpha.6.2**, schema19;
[source, tag and signed publication receipts](evidence/2.0.0-alpha.6.2/README.md).
Private-history checkpoint: **2.0.0-alpha.6.3** on isolated `v2/runbooks-prep`;
[desktop workspaces](desktop-workspaces.md) and [incident workflow](v2/incident-workflows.md);
[stage ledger](v2/implementation.md), [hosted-only validation](v2/hosted-validation.md),
[English runtime guide](v2/runtime.md), [راهنمای اجرا](v2/runtime.fa.md).
Stable2.0, quality, new-runtime branch measurement and pilot acceptance remain open.

[معرفی فارسی محصول با تصویر](product-introduction.fa.md)


Corrective **1.0.3** is published and independently accepted, schema **17**, immutable `v1.0.3` at `656581cf05d4774358d5644a6e1af3c69a210f81`. [Public acceptance](evidence/1.0.3/published-release.json) binds the exact source and artifacts. Main CI [39235362032](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/39235362032), tag CI [39238088634](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/39238088634), signed trial [39235380836](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/39235380836) and publication [39238088607](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/39238088607) passed; independent checks verified 39 public files, 30 checksum entries, 31 provenance subjects and 7 SBOM attestations. Release 417182030 was published at 2026-10-19T10:51:50Z. The 9 stages are complete within the recorded scope; review 9/10. Customer installation, provider rights, receiver delivery and capacity require separate operator proof.
Historical released source and receipts below retain their original scope.

The version-2 stage-zero prerelease is **2.0.0-alpha.0**, immutable source
`eb86ab7554db555f023c1de72c3119acf101226a`, schema **17**. Its
[evidence](evidence/2.0.0-alpha.0/README.md) separates local, hosted and public
consumer checks. The [active ledger](v2/implementation.md) tracks the remaining
stages; [unaccepted preparation](v2/preparation-status.md) has a different source
and automatically applies schema 18. The retained development working tree must
use disposable data; use the verified release or a clean exact-source export for
alpha.0 execution. The alpha.1 candidate now has actual bilingual local-profile
protocol proof; its [evidence](evidence/2.0.0-alpha.1/README.md) distinguishes
that proof, temporary resource isolation, failed full gates and remaining
checkpoint acceptance.

نسخهٔ `alpha.0` فقط گام صفر است؛ پایان نسخهٔ ۲ نیست. رسیدها و کد آماده‌سازی
جدا هستند. درخت کار، مهاجرت ۱۸ دارد؛ فقط دادهٔ تست به آن وصل شود.

## Historical 1.0.2 acceptance

Start with the [English overview](../README.md) or [Persian overview](../README.fa.md).
The [roadmap](roadmap.md) ([فارسی](roadmap.fa.md)) gives delivery order;
the [evidence plan](implementation-plan.md) states what actually passed.
The accepted corrective release is **1.0.2**, immutable `v1.0.2` at
`376ed0379900ab870dd8eb8af6b55ef3e5ec389b`, schema **17**. All **nine stages**
are complete; architecture/code and release review score **9/10**. Full local D,
all six exact-source main/tag jobs, signed trial/publication and independent
public checksum/provenance/SBOM/archive checks pass. Failed first tag/browser
and blocked-release attempts retain their outcomes; unchanged-tag retry passed.
[Published proof and runtime limits](evidence/1.0.2/published-release.json).

The immutable 1.0.1 source and its [published receipt](evidence/1.0.1/published-release.json)
retain their original results and scope. Those older checks do not certify a different source. Customer production and air-gapped installation require separate
operator evidence.

The unsafe 0.9.0 database default is superseded; immutable 1.0.0 remains
withheld. Failed intermediate trials and transport attempts keep their original
outcomes alongside real passing subchecks. [Final review](evidence/1.0.1/final-review.md).

| Need                                                       | Document                                                                                                                                                                                                                                              |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product scope and completion rules                         | [Specification](../SPEC.md)                                                                                                                                                                                                                           |
| Current gaps and review coverage                           | [Codebase audit](codebase-audit.md)                                                                                                                                                                                                                   |
| Version 2 design, stages and actual gate status            | [Roadmap](roadmap-v2.md), [نقشهٔ نسخهٔ ۲](roadmap-v2.fa.md), [active ledger](v2/implementation.md); accepted design is separate from shipped behavior                                                                                                 |
| Native local processor and stage-1 protocol proof          | [Operator guide](v2/local-processor.md), [راهنمای محلی](v2/local-processor.fa.md), [gateway contract](v2/local-profile.md), [candidate evidence](evidence/2.0.0-alpha.1/README.md)                                                                    |
| Current user journeys                                      | [User guide](user-guide.md), [راهنمای کاربر](user-guide.fa.md)                                                                                                                                                                                        |
| Paginated exploration, time correlation, logs and topology | [Exploration](exploration.md), [بررسی مشاهده‌ها](exploration.fa.md)                                                                                                                                                                                   |
| Deterministic scenario and isolated guest mode             | [Demonstration](demo.md), [نمونه و مهمان](demo.fa.md)                                                                                                                                                                                                 |
| System boundaries                                          | [Architecture](architecture.md), [decisions](adr/README.md)                                                                                                                                                                                           |
| Supplied logos, compressed assets and interface colors     | [Artwork inventory and theme](brand.md)                                                                                                                                                                                                               |
| Threat model and private reporting                         | [Security model](security.md), [policy](../SECURITY.md)                                                                                                                                                                                               |
| Local tools and commands                                   | [Development](development.md)                                                                                                                                                                                                                         |
| Runtime names, defaults and bounds                         | [Configuration](configuration.md), [پیکربندی](configuration.fa.md)                                                                                                                                                                                    |
| Collection, source toggles and retention                   | [Observations](observations.md), [مشاهده‌ها](observations.fa.md)                                                                                                                                                                                      |
| Restricted Docker access and runtime facts                 | [Docker provider](docker-provider.md), [فراهم‌کنندهٔ Docker](docker-provider.fa.md)                                                                                                                                                                   |
| Namespace authority and Kubernetes runtime facts           | [Kubernetes provider](kubernetes-provider.md), [فراهم‌کنندهٔ Kubernetes](kubernetes-provider.fa.md)                                                                                                                                                   |
| Guarded operations and credential-reference rotation       | [Guarded actions](operations/guarded-actions.md), [عملیات زیرگیت](operations/guarded-actions.fa.md)                                                                                                                                                   |
| Application settings, data cleanup and browser preferences | [Settings](settings.md), [تنظیمات](settings.fa.md)                                                                                                                                                                                                    |
| Alert evidence, durable streams and outbound delivery      | [Alerts and notifications](alerts-notifications.md), [هشدار و اعلان](alerts-notifications.fa.md)                                                                                                                                                      |
| Proof levels and test gates                                | [Testing](testing.md)                                                                                                                                                                                                                                 |
| Accepted stable correction                                 | [1.0.3 public proof](evidence/1.0.3/published-release.json), [evidence](evidence/1.0.3/README.md)                                                                                                                                                     |
| Version-2 stage-zero prerelease                            | [alpha.0 evidence](evidence/2.0.0-alpha.0/README.md), [active ledger](v2/implementation.md), [separate preparation](v2/preparation-status.md)                                                                                                         |
| Historical accepted correction                             | [1.0.2 public proof](evidence/1.0.2/published-release.json), [evidence](evidence/1.0.2/README.md), [fresh audit](evidence/1.0.2/fresh-audit.md)                                                                                                       |
| Historical accepted correction                             | [1.0.1 release](evidence/1.0.1/README.md), [review](evidence/1.0.1/final-review.md), [rejected image receipt](evidence/1.0.1/failed-database-image.json)                                                                                              |
| Historical checkpoint receipts                             | [0.4 evidence](evidence/0.4.0/README.md), [0.5 evidence](evidence/0.5.0/README.md), [superseded 0.9 evidence](evidence/0.9.0/README.md), [withheld 1.0.0](evidence/1.0.0/README.md), [canceled publication](evidence/1.0.0/publication-withheld.json) |
| Approved PostgreSQL server/client baseline                 | [Database image policy](../deploy/postgres-image.json), [patch-upgrade guidance](operations/upgrade-rollback.md#postgresql-17-patch-baseline), [راهنمای ارتقای وصله](operations/upgrade-rollback.fa.md)                                               |
| Install and first administrator                            | [Deployment](operations/deployment.md), [نصب](operations/deployment.fa.md), [Setup/recovery](operations/account-recovery.md), [راه‌اندازی/بازیابی](operations/account-recovery.fa.md)                                                                 |
| Protect and recover data                                   | [Backup/restore](operations/backup-restore.md), [پشتیبان/بازیابی](operations/backup-restore.fa.md), [upgrade/rollback](operations/upgrade-rollback.md), [ارتقا/برگشت](operations/upgrade-rollback.fa.md)                                              |
| Diagnose and monitor                                       | [Troubleshooting](operations/troubleshooting.md), [عیب‌یابی](operations/troubleshooting.fa.md), [Monitoring](operations/monitoring.md), [پایش](operations/monitoring.fa.md)                                                                           |
| Preserve evidence and recover from an incident             | [Incident response](operations/incident-response.md), [پاسخ به رخداد](operations/incident-response.fa.md)                                                                                                                                             |
| Tag, package, sign and verify a version                    | [Release procedure](releasing.md), [artifact verification](operations/release.md), [بسته و بررسی انتشار](operations/release.fa.md), [changelog](../CHANGELOG.md)                                                                                      |
| HTTP models, routes and limits                             | [Canonical OpenAPI](../contracts/openapi.yaml)                                                                                                                                                                                                        |
| Contribute and review changes                              | [Contribution](../CONTRIBUTING.md), [project guide](../PROJECT_GUIDE.md), [conventions](conventions.md)                                                                                                                                               |
| License and bundled notices                                | [License](../LICENSE), [third-party notices](../THIRD_PARTY_NOTICES.md)                                                                                                                                                                               |

Historical ADRs and phase records explain earlier decisions. Superseded SQLite
content is not an installation option. Only current accepted ADRs and current
evidence determine supported behavior. Missing target checks stay explicit.

This inventory includes the specification, delivery/audit/evidence plans,
architecture/ADRs, threat model/security policy, developer/contribution guides,
canonical API contract, test/coverage/runtime matrix, configuration and provider
references, bilingual product tutorials, deployment/setup/recovery, native
backup/restore, upgrade/rollback, monitoring/troubleshooting/incident response,
release/signature verification, changelog and license/notices. English/Persian
operational entry points above cover the same implemented behavior; exact test
receipts retain their original language and immutable historical scope.

## Development resource conversation

The default-off alpha.4 [selected-resource guide](v2/resource-conversation.md)
describes the owning English/Persian view, privacy, expiry, explicit recovery
and citation checks. Its [development evidence](evidence/2.0.0-alpha.4/README.md)
separates controlled browser fixtures from real processor and release gates.

The [incident workflow design](v2/incident-workflows.md) records stage-6 behavior,
bounded architecture, failure taxonomy and independent quality requirements.
Its report contract and desktop workflow remain candidates pending complete
hosted verification and independent quality acceptance.
