# Third-Party Notices

Stackplore bundles the following font packages for local, offline use. Their
licenses remain separate from the project's Apache License 2.0.

The Go service also links the runtime modules listed below. Their licenses
remain separate from the project's Apache License 2.0.

## Go runtime modules

The Go service runtime links the modules below. License copies match the
pinned module versions. Development-only transitive test tools are not shipped
in the service binary. Font notices remain below.

| Module                           | Version        | License      | Copy                                                                                                                                      |
| -------------------------------- | -------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `github.com/go-chi/chi/v5`       | `5.3.1`        | MIT          | [License](apps/api/licenses/chi-LICENSE.txt)                                                                                              |
| `github.com/moby/moby/client`    | `0.6.2`        | Apache-2.0   | [Exact module license](apps/api/licenses/moby-client-LICENSE.txt), [module source](https://pkg.go.dev/github.com/moby/moby/client@v0.6.2) |
| `github.com/moby/moby/api`       | `1.56.1`       | Apache-2.0   | [Exact module license](apps/api/licenses/moby-api-LICENSE.txt), [module source](https://pkg.go.dev/github.com/moby/moby/api@v1.56.1)      |
| `github.com/containerd/errdefs`  | `1.0.0`        | Apache-2.0   | [Exact module license](apps/api/licenses/containerd-errdefs-LICENSE.txt)                                                                  |
| `k8s.io/api`                     | `0.37.1`       | Apache-2.0   | [Exact module license](apps/api/licenses/kubernetes-api-LICENSE.txt)                                                                      |
| `k8s.io/apimachinery`            | `0.37.1`       | Apache-2.0   | [Exact module license](apps/api/licenses/kubernetes-apimachinery-LICENSE.txt)                                                             |
| `k8s.io/client-go`               | `0.37.1`       | Apache-2.0   | [Exact module license](apps/api/licenses/kubernetes-client-go-LICENSE.txt)                                                                |
| `k8s.io/metrics`                 | `0.37.1`       | Apache-2.0   | [Exact module license](apps/api/licenses/kubernetes-metrics-LICENSE.txt)                                                                  |
| `github.com/jackc/pgx/v5`        | `5.10.0`       | MIT          | [License](apps/api/licenses/pgx-LICENSE.txt)                                                                                              |
| `github.com/jackc/pgpassfile`    | `1.0.0`        | MIT          | [License](apps/api/licenses/pgpassfile-LICENSE.txt)                                                                                       |
| `github.com/jackc/pgservicefile` | `5a60cdf6a761` | MIT          | [License](apps/api/licenses/pgservicefile-LICENSE.txt)                                                                                    |
| `github.com/jackc/puddle/v2`     | `2.2.2`        | MIT          | [License](apps/api/licenses/puddle-LICENSE.txt)                                                                                           |
| `golang.org/x/crypto`            | `0.57.0`       | BSD 3-Clause | [License](apps/api/licenses/golang-x-crypto-BSD-3-Clause.txt)                                                                             |
| `golang.org/x/sys`               | `0.48.0`       | BSD 3-Clause | [License](apps/api/licenses/golang-x-sys-BSD-3-Clause.txt)                                                                                |
| `golang.org/x/sync`              | `0.23.0`       | BSD 3-Clause | [License](apps/api/licenses/golang-x-sync-LICENSE.txt)                                                                                    |
| `golang.org/x/text`              | `0.42.0`       | BSD 3-Clause | [License](apps/api/licenses/golang-x-text-LICENSE.txt)                                                                                    |

## Complete linked Go module inventory

The [generated manifest](apps/api/licenses/modules/manifest.json) records the
union of external modules linked by `cmd/server`, `cmd/operator` and
`cmd/storage` for Linux/amd64 and Windows/amd64 with `CGO_ENABLED=0`. It includes
transitive modules, exact versions, module checksums, target membership and
repository-relative license material paths with SHA-256 hashes. The files are
byte-for-byte copies of the pinned upstream module's LICENSE, NOTICE, COPYING,
COPYRIGHT and PATENTS materials, including nested materials and LICENSES
directories. Existing direct-dependency copies above remain available.

The manifest records the exact root LICENSE from the distribution named by its
`toolchain.version`, copied for the linked standard library as
[Go distribution license](apps/api/licenses/modules/go-toolchain/LICENSE).
This inventory covers external Go modules for those command builds and that
Go distribution license. Tests, JavaScript packages, fonts and container images
have separate scopes; the manifest does not claim to inventory them.

After bootstrap, `npm run check:go-notices` verifies both target graphs, pinned
versions, upstream material sets and every copied file hash without downloading
modules. `npm run derive:go-notices` regenerates the manifest and exact copies
from the populated local module cache. Keep generated material outside text
formatting so upstream license bytes remain intact.

Git also preserves these copied legal files without line-ending conversion or
whitespace cleanup. Upstream trailing spaces and blank lines are intentional
copies. The generated manifest keeps the repository's normal text checks;
its SHA-256 entries identify the exact legal file bytes.

## PostgreSQL database image

The separate `stackplore-postgres` Linux amd64 image derives from the official
PostgreSQL 17.11 Alpine image fixed in [database policy](deploy/postgres-image.json).
It preserves that engine and entrypoint and rebuilds the unchanged `gosu` 1.19
source with Go 1.26.12 to replace its vulnerable older standard library.

The [PostgreSQL COPYRIGHT](deploy/licenses/postgresql/COPYRIGHT) is an exact copy
from [REL_17_11](https://github.com/postgres/postgres/blob/REL_17_11/COPYRIGHT),
SHA-256 `3d6af92ff8a4c2cdf69afb1cf44edea727922f5cd0cf8b5f72b11cdecac8fdfd`.
The image keeps it under `/usr/share/licenses/stackplore-postgres/postgresql/`.
Its neighboring license directories preserve the exact gosu Apache-2.0 license,
Go distribution LICENSE/PATENTS, and the LICENSE/NOTICE/PATENTS materials present
in the pinned `github.com/moby/sys/user@v0.1.0` and `golang.org/x/sys@v0.1.0`
modules. These are separate from the application's linked-module inventory.
The [Dockerfile](deploy/Dockerfile.postgres) records the precise copy operations;
source commit and tar checksum are fixed by the database policy.

`database.spdx.json` inventories the complete shipped database image, including
its inherited Alpine packages and rebuilt Go helper. The database archive has
its own signed SBOM, distinct from the application image and native archives.
OS package licenses and source references retain their upstream terms; consult
the inventory and the corresponding [Alpine package sources](https://gitlab.alpinelinux.org/alpine/aports)
for the exact installed versions. This document is not a replacement license
for inherited packages or a claim that the application Go manifest covers them.

## Frontend production package inventory

The [frontend manifest](apps/web/public/licenses/packages/manifest.json) records
the installed external package graph reachable from production dependencies,
installed optional dependencies and installed peers of `apps/web`, `packages/ui`
and `packages/api-client`. It records exact package versions, declared license
metadata, installed `package.json` hashes, the lockfile hash, legal-file paths
and SHA-256 hashes. The production web build includes these legal copies under
`/licenses/packages/`; native archives preserve the repository-relative paths.

`node scripts/check-web-notices.mjs` verifies that graph and the exact installed
upstream legal material without network access. `--write` regenerates the
manifest and copies after a reviewed locked install. Missing full legal text
fails and requires explicit review. This graph can include installed peers whose
code is removed by bundling; it is not a claim that every inventoried package
contributes code to every shipped chunk. Build-only roots, Go modules and
container system packages have separate scopes.

One explicit supplement is distinguished in the manifest. The published
`react-remove-scroll-bar@2.3.8` package and README declare MIT and identify Anton
Korzunov, but contain no full license text. The matching upstream author's
[LICENSE at commit 7301c160](https://github.com/theKashey/react-remove-scroll-bar/blob/7301c160fda44cb8cf2b9fdfde61efad35736196/LICENSE)
was added on 2025-05-21, after that package's 2024-12-15 publication. Its exact
bytes are supplied as reviewed additional attribution and recorded with their
source commit and hash; they are not represented as a file shipped in the 2024
package. The supplement is bound to that exact package version and installed
manifest hash. It does not permit a fallback for other missing license files.

## Urbanist

- Package: `@fontsource-variable/urbanist` version `5.3.0`
- Package source:
  <https://www.npmjs.com/package/@fontsource-variable/urbanist>
- Font source: <https://github.com/coreyhu/Urbanist>
- Copyright: Copyright 2021 The Urbanist Project Authors
- License: SIL Open Font License, Version 1.1
- License copy:
  [apps/web/public/licenses/fonts/urbanist-OFL-1.1.txt](apps/web/public/licenses/fonts/urbanist-OFL-1.1.txt)

## Vazirmatn

- Package: `@fontsource-variable/vazirmatn` version `5.3.0`
- Package source:
  <https://www.npmjs.com/package/@fontsource-variable/vazirmatn>
- Font source: <https://github.com/rastikerdar/vazirmatn>
- Copyright: Copyright 2015 The Vazirmatn Project Authors
- License: SIL Open Font License, Version 1.1
- License copy:
  [apps/web/public/licenses/fonts/vazirmatn-OFL-1.1.txt](apps/web/public/licenses/fonts/vazirmatn-OFL-1.1.txt)
