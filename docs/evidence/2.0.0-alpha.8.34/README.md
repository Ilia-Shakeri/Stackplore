# Alpha.8.34 redesign and security patch

This preview carries the desktop redesign from alpha.8.33. The release
scanner rejected the old dependency pin before publishing alpha.8.33
packages. Alpha.8.34 pins `cross-spawn` 7.1.2, from the same major
version, to address CVE-2026-137197.

- [Maintainer advisory](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f)
- [Earlier failed package scan](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47644418607)
- [Desktop redesign review, screenshots and scope](../../frontend-redesign-qa.md)
- [Browser and workload evidence recorded on the redesign sources](../2.0.0-alpha.8.33/README.md)
- [User guide](../../user-guide.md) · [راهنمای تصویری](../../user-guide.fa.md)

The pictures use the hosted alpha.8.33 browser capture. The dependency
pin in alpha.8.34 is a packaging change. The exact patch tag has its
own browser, installer, scan and package checks.


The alpha.8.34 install checks caught a stale lockfile checksum in the
web license inventory. Its packages were held. Alpha.8.35 keeps the
security patch and refreshes the inventory checksum.
[Alpha.8.34 tag checks](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47647527978) · [Alpha.8.35 evidence](../2.0.0-alpha.8.35/README.md)
