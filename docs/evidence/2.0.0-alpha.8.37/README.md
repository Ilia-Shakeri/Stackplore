# Alpha.8.37 desktop controls

[Preview 472066799](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.37)
contains 39 files from `60f737fbc9557de27a2cf9e6a4495d0ced4a48a6` on schema 22.
The earlier [8.36 release](https://github.com/Ilia-Shakeri/Stackplore/releases/tag/v2.0.0-alpha.8.36)
introduced icon menus and corrected the Persian dark-theme contrast.
The 8.37 release adds named dashboard and topology controls.

## GitHub Actions

- [Source verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47783390660)
  and [tag verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47787494013)
  passed, including Chromium, providers, active Compose and Helm.
- [Lifecycle](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47787494036)
  and [packaging, scans and signing](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47787493876)
  passed on the tag.
- [Independent public download check](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52386199795)
  verified checksums and provenance, ran the Linux amd64 archive against the
  signed PostgreSQL image, then removed the disposable database.
- [Source workload](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47783391016)
  passed the hour-long soak. The load job failed at the protocol step and
  produced no p95 result. A [later rebuild](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52386225112)
  stopped when the Alpine index stopped serving the pinned database packages.
  Use the signed archive to reproduce the test of these exact bytes.

## Public file digests

| File | SHA-256 |
| --- | --- |
| `stackplore_2.0.0-alpha.8.37_linux_amd64.tar.gz` | `856e597227352a99676f1a19672c7cbbe3329a6abdc58d911f232aeadd4e3f57` |
| `stackplore_2.0.0-alpha.8.37_postgres_image.tar.gz` | `555ecd6230a36a3612e25f6084c244ad43ff0659525e9be7b5f3eef1382678bf` |
| `SHA256SUMS` | `b84a7eaed6ad0a80c150d5ded458add7c58724c34c7a6b2cb5987a6655141310` |

The later [compiler findings](../../../SECURITY.md) apply to the previous
toolchain. Check [release acceptance](../../v2/stable-release-checklist.md)
before choosing a deployment version.
