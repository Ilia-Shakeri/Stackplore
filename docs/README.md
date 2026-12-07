# Stackplore documentation

[Project README](../README.md) · [شروع فارسی](../README.fa.md) · [معرفی تصویری محصول](product-introduction.fa.md)

The application has two release tracks. Use the guides at the selected tag for installation and operating commands.

| Track | Release | Verification |
| --- | --- | --- |
| Stable | [`v1.0.3`](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3), schema 17 | [Published proof](evidence/1.0.3/published-release.json) · [evidence and scope](evidence/1.0.3/README.md) |
| Version 2 preview | [`v2.0.0-alpha.8.35`](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.35), schema 22 | [Published evidence](evidence/2.0.0-alpha.8.35/README.md) · [Design and browser captures](frontend-redesign-qa.md) |

The version 2 stable path still needs capacity acceptance, independent response review and pilot evidence. The 8.32 foreground-priority profile passed the active Intel load threshold. Its balanced profile exceeded that threshold. [Stable release checklist](v2/stable-release-checklist.md) · [deployment rehearsal and capacity](v2/stage9-preparation.md)

## Use the product

| Task | English | فارسی |
| --- | --- | --- |
| Learn the interface and follow an incident | [Illustrated user guide](user-guide.md) | [راهنمای تصویری](user-guide.fa.md) |
| Explore the synthetic demo | [Guest and deterministic scenario](demo.md) | [مهمان و سناریوی نمونه](demo.fa.md) |
| Use desktop workspaces and help | [Desktop workspaces](desktop-workspaces.md) | [فضاهای کاری دسکتاپ](desktop-workspaces.fa.md) |
| Read observations, trends, logs and topology | [Exploration](exploration.md) | [بررسی مشاهده‌ها](exploration.fa.md) |
| Understand source coverage, collection and retention | [Observations and sources](observations.md) | [مشاهده‌ها و منبع](observations.fa.md) |
| Manage alert rules, notifications and delivery | [Alerts and notifications](alerts-notifications.md) | [هشدار و اعلان](alerts-notifications.fa.md) |
| Set display preferences and review account options | [Settings](settings.md) | [تنظیمات](settings.fa.md) |

[Desktop redesign evidence](frontend-redesign-qa.md) includes the
before/after screenshots, verified browser scope and design review.

## Install and operate

| Task | English | فارسی |
| --- | --- | --- |
| Pick an install path and configure the service | [Deployment](operations/deployment.md) · [Configuration](configuration.md) | [استقرار](operations/deployment.fa.md) · [پیکربندی](configuration.fa.md) |
| Set up or recover an administrator | [Account recovery](operations/account-recovery.md) | [راه‌اندازی و بازیابی حساب](operations/account-recovery.fa.md) |
| Connect Docker or Kubernetes with scoped access | [Docker](docker-provider.md) · [Kubernetes](kubernetes-provider.md) | [Docker](docker-provider.fa.md) · [Kubernetes](kubernetes-provider.fa.md) |
| Monitor and diagnose | [Monitoring](operations/monitoring.md) · [Troubleshooting](operations/troubleshooting.md) | [پایش](operations/monitoring.fa.md) · [عیب‌یابی](operations/troubleshooting.fa.md) |
| Back up, restore, upgrade or roll back | [Backup and restore](operations/backup-restore.md) · [Upgrade and rollback](operations/upgrade-rollback.md) | [پشتیبان و بازیابی](operations/backup-restore.fa.md) · [ارتقا و بازگشت](operations/upgrade-rollback.fa.md) |
| Review guarded changes or respond to an incident | [Guarded actions](operations/guarded-actions.md) · [Incident response](operations/incident-response.md) | [عملیات کنترل‌شده](operations/guarded-actions.fa.md) · [پاسخ به رخداد](operations/incident-response.fa.md) |
| Verify signed artifacts | [Artifact verification](operations/release.md) | [بررسی بستهٔ انتشار](operations/release.fa.md) |

[PostgreSQL image policy](../deploy/postgres-image.json) · [Security model](security.md) · [Private security reporting](../SECURITY.md)

## Smart Assistant and Smart Analysis

These version 2 preview features require the operator to enable and configure the processor. Workflows use the requesting account and selected source, resource and evidence. The linked guides describe consent, retention and what can be reopened.

- [Investigation and selected-resource workflows](v2/investigation.md) · [Resource conversation](v2/resource-conversation.md)
- [Incident workflow](v2/incident-workflows.md) · [History, evidence and reports](v2/incident-history.md) · [Metadata export](v2/history-export.md)
- [Reviewed runbooks and approval](v2/runbook-approval.md) · [Corpus authority](v2/runbooks.md)
- [Native processor installation](v2/local-processor.md) · [راهنمای پردازشگر](v2/local-processor.fa.md) · [Gateway contract](v2/local-profile.md)
- [Durable runtime](v2/runtime.md) · [راهنمای زمان اجرا](v2/runtime.fa.md) · [Evidence policy](v2/evidence-policy.md) · [سیاست شاهد](v2/evidence-policy.fa.md)

## Build and integrate

- [Specification](../SPEC.md) · [Architecture](architecture.md) · [Architecture decisions](adr/README.md) · [Canonical HTTP contract](../contracts/openapi.yaml)
- [Development](development.md) · [Project guide](../PROJECT_GUIDE.md) · [Testing](testing.md) · [Hosted validation](v2/hosted-validation.md) · [Browser evidence](v2/browser-evidence.md)
- [Contributing](../CONTRIBUTING.md) · [Code of conduct](../CODE_OF_CONDUCT.md) · [Conventions](conventions.md) · [Brand assets and theme](brand.md)
- [Release procedure](operations/release.md#maintainer-sequence) · [Changelog](../CHANGELOG.md) · [License](../LICENSE) · [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Review and plan

- [Product review and priorities](product-review.md) · [بازبینی فارسی](product-review.fa.md)
- [Version 2 roadmap](roadmap-v2.md) · [نقشهٔ راه فارسی](roadmap-v2.fa.md) · [Implementation and receipt ledger](v2/implementation.md)
- [Stage 8 hardening and evaluation](v2/stage8-readiness.md) · [Stage 9 deployment rehearsal](v2/stage9-preparation.md) · [Stable checklist](v2/stable-release-checklist.md)
- [Codebase audit](codebase-audit.md) · [Historical release receipts](evidence/) · [1.0.2 evidence](evidence/1.0.2/README.md) · [1.0.1 evidence](evidence/1.0.1/README.md)

For implementation decisions, follow the current accepted decisions, specification and contract. Historical release evidence keeps its original revision, test scope and outcome.
