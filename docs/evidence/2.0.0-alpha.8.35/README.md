# Alpha.8.35 desktop redesign and security patch

This preview includes the alpha.8.33 frontend redesign, actual before and
after photos, and the bilingual guides. It keeps the alpha.8.34
`cross-spawn` 7.1.2 security pin and refreshes the lockfile checksum in the
web license inventory. The earlier release attempts and their failed gates
remain linked.

- [Frontend review, 97/100, and screenshots](../../frontend-redesign-qa.md)
- [Security advisory](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f)
- [Earlier security and packaging receipts](../2.0.0-alpha.8.34/README.md)
- [User guide](../../user-guide.md) · [راهنمای تصویری](../../user-guide.fa.md)

The front-end screenshots record the alpha.8.33 Chromium fixture.
The patch tag has separate installation, browser and release checks.

## Exact tag verification

`v2.0.0-alpha.8.35` identifies
`340927f58d141924e06b47873e8f19782288b98a`.
All eight required jobs passed on the tag, including Docker, Kubernetes,
Compose, Helm, the real processor and the hosted Chromium gate.
[Exact-tag verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47647900985) ·
[Browser evidence](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47647900985/artifacts/15986779971) ·
[Workspace screenshots](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47647900985/artifacts/15987841325)

## Public downloads

[GitHub prerelease 471177704](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.35)
published 39 assets. The release workflow passed the Linux amd64 startup
check, vulnerability and secret scans, checksum verification, and signed
provenance and component inventories.
[Build, scan and publication](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47647901086) ·
[Independent verification of the public downloads](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47650966906)

| Public asset | SHA-256 |
| --- | --- |
| `stackplore_2.0.0-alpha.8.35_linux_amd64.tar.gz` | `7278bd36bcd09f3ad2fa833ced353af2a42af2b1b01299720c60f69a85bc80c9` |
| `stackplore_2.0.0-alpha.8.35_postgres_image.tar.gz` | `9fd12aaea3151f223bd197c6d7855de253d43179843c5e57b24a0a8ef286a6aa` |
| `SHA256SUMS` | `fce7f00bd78825523aa6e480068ea9a938f7bc976e334c80be0e2e2b79f951f1` |

