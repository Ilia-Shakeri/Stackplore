<div align="center">

<img src="apps/web/public/brand/stackplore-mark-192.webp" alt="Stackplore" width="88">

# Stackplore

Self-hosted infrastructure monitoring and incident investigation.

[فارسی](README.fa.md) · [Illustrated user guide](docs/user-guide.md) · [Documentation](docs/README.md) · [Releases](https://github.com/Ilia-Shakeri/Stackplore/releases)

</div>

Stackplore brings Docker and Kubernetes inventory, topology, health, metrics, events and alerts into one web workspace. Operators can start from a symptom, find the affected resource and open the available evidence. Stackplore ships with English and Persian interfaces, light and dark themes, and a synthetic guest scenario for evaluation.

[![Stackplore overview in desktop dark mode, showing synthetic service health and recent activity](docs/images/2.0.0-alpha.8.19/overview-en-1280-dark.png)](docs/user-guide.md)

*Overview from the published `v2.0.0-alpha.8.19` preview. The capture uses synthetic data and was taken in Chromium by the hosted browser job. [Image source and scope](docs/images/2.0.0-alpha.8.19/README.md).*

## What you can do

| Workspace | Use it to |
| --- | --- |
| Inventory and topology | Filter resources by source or environment, see observed relationships, and open resource details. |
| Monitoring and alerts | Review resource health and available samples, customize the desktop dashboard in the version 2 preview, and review alerts, notifications and delivery status. |
| Incident investigation | Correlate snapshots, time windows, events and authorized evidence. Use the optional Smart Assistant and Smart Analysis in the version 2 preview. |
| Administration | Configure sources, manage accounts, inspect audit records, and review operating policy. Use guarded infrastructure actions only for supported operations with the required role and approval. |

Docker and Kubernetes differ in collection coverage, permissions and supported actions. Use the least privileges described for each source. The main exploration flow reads observed data. Collection gaps, stale data and denied reads have their own states. [Docker provider](docs/docker-provider.md) · [Kubernetes provider](docs/kubernetes-provider.md) · [Guarded actions](docs/operations/guarded-actions.md)

## Choose a release

| Track | Version | Evidence |
| --- | --- | --- |
| Stable | [1.0.3](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v1.0.3), database schema 17 | Independently verified public artifacts. [Release receipt](docs/evidence/1.0.3/README.md) |
| Version 2 preview | [2.0.0-alpha.8.32](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.32), database schema 22 | Exact-tag browser, active Compose and Helm checks, and independent Linux amd64 download and startup. [Release evidence](docs/evidence/2.0.0-alpha.8.32/README.md) |

Stable version 2 acceptance remains open. The active-processor capacity gate failed on the Intel runner for the 8.20 performance checkpoint and the separate 8.26 browser-core experiment. Independent response review and a field pilot are pending. Each installation also needs its own provider-permission, alert-delivery, recovery and capacity checks. [Stable checklist](docs/v2/stable-release-checklist.md) · [Capacity and deployment evidence](docs/v2/stage9-preparation.md)

## Start with Docker Compose

The following path builds the stable release from source and binds the web app to loopback. You need Git, Docker with Compose v2, and network access for build inputs. Review the deployment guide for supported platforms and available prebuilt Linux amd64 archives.

1. Check out the stable tag and copy the environment example.

   ~~~sh
   git clone --branch v1.0.3 --depth 1 https://github.com/Ilia-Shakeri/Stackplore.git
   cd Stackplore
   cp deploy/compose.env.example .env
   ~~~

   On PowerShell, the copy command is `Copy-Item deploy/compose.env.example .env`.
2. Edit `.env`. Set a strong local database password and use the URL-encoded form of the same password in `STACKPLORE_COMPOSE_DATABASE_URL`. Generate the short-lived administrator setup proof and expiry in the same shell. [First setup commands for PowerShell and POSIX](docs/operations/account-recovery.md#first-setup-beyond-loopback)
3. Start the stack and wait for the API and PostgreSQL to be ready.

   ~~~sh
   docker compose up --build -d
   docker compose ps
   ~~~

4. Open `http://localhost:8080/setup` and create the first administrator using the setup proof. Clear both proof variables from the shell, then run `docker compose up -d --force-recreate api`. Sign in and follow the provider guide for the source you want to connect.
5. Stop with `docker compose down`. Named database and runtime-key volumes persist. Preserve both when planning backups and upgrades.

For a tour with synthetic data, follow the [isolated guest demo](docs/demo.md). For TLS, Helm, verified archives or an existing database, use the instructions at your chosen tag. [Stable deployment guide](https://github.com/Ilia-Shakeri/Stackplore/blob/v1.0.3/docs/operations/deployment.md) · [Upgrade and rollback](docs/operations/upgrade-rollback.md) · [Artifact verification](docs/operations/release.md)

See the [desktop dashboard in light and dark themes](docs/user-guide.md#monitor-and-customize)
for the current version 2 chart preview.

## Documentation

| I want to | Start here |
| --- | --- |
| Learn the interface | [Illustrated guide](docs/user-guide.md) · [راهنمای تصویری](docs/user-guide.fa.md) |
| Connect a source or configure alerts | [Source settings](docs/observations.md) · [Alerts and notifications](docs/alerts-notifications.md) · [Account and display settings](docs/settings.md) |
| Run and support an installation | [Operator guides](docs/README.md#install-and-operate) · [Troubleshooting](docs/operations/troubleshooting.md) |
| Build an integration or contribute | [Architecture](docs/architecture.md) · [HTTP contract](contracts/openapi.yaml) · [Contributing](CONTRIBUTING.md) |
| Check release status or next work | [Changelog](CHANGELOG.md) · [Version 2 delivery ledger](docs/v2/implementation.md) · [Product review in Persian](docs/product-review.fa.md) |

## Support and license

For general bugs, [open a GitHub issue](https://github.com/Ilia-Shakeri/Stackplore/issues/new) with the version, deployment mode, expected result and sanitized steps. For vulnerabilities, follow the [private reporting policy](SECURITY.md). Keep credentials, customer data, logs with sensitive fields and backup contents out of public reports.

Stackplore is licensed under [Apache License 2.0](LICENSE). See the [third-party notices](THIRD_PARTY_NOTICES.md) for bundled components.
