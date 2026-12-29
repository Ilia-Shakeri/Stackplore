# ADR-0026: Verify each integration increment before publication

- Status: Accepted
- Date: 2026-12-29
- Owners: Project maintainers

## Context

The previous no-push rule and hosted-only preparation instructions belong to
earlier worktrees. A passing pull request and its merge can have different
results even with identical trees. The public release must identify the
revision that actually passed.

## Decision

Start from the remote main branch in a separate worktree. Submit one short
branch per increment to `v2/next`. Before 3.x development, add `v3/**` to
verification and switch integration to `v3/next`. Allow focused local checks
with the locked toolchain. Keep processor runs, deployment rehearsals and
release verification on disposable hosted runners.

The maintainer authorizes pushes to these development branches, pull requests,
green integration merges and annotated alpha tags. Require explicit permission
for main merges, candidates and stable releases. Preserve existing tags,
worktrees, user data and history. This does not grant access to live providers
or permit paid resources.

## Consequences

### Benefits

Each published alpha has a tested source and a public artifact check.

### Costs and risks

Verification repeats on the integration and tag revisions. A failure at any
step blocks the next increment. Fix broken releases under a new version.

## Alternatives considered

Direct pushes to main lose the review boundary. Tagging the pull request head
misses changes introduced during the merge.

## Implementation and verification

Check the full diff, tests, manifests, release notes and required pull request
jobs. Check the merged revision before tagging it. Verify the exact tag,
publication and installed behavior on disposable infrastructure. Record open
failures in the [live plan](../../PLAN.md).

## References

- [Delivery brief](../v3-brief.md)
- [Hosted verification](../v2/hosted-validation.md)
