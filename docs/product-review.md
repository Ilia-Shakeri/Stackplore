# Stackplore product review

Reviewed on 7 December 2026. The review covers onboarding and accounts,
Docker and Kubernetes observation, monitoring and alerts, investigation,
release gates, and the documentation and asset inventory. The baseline is
the published 8.35 preview and its hosted receipts. Findings marked as
release gates require evidence from the intended deployment.

## December 29 follow-up

Preview 8.38 adds explicit [layout transfer](desktop-workspaces.md#take-a-layout-to-a-second-browser)
between browsers. The code only carries panel preferences. Account sync and
conflict handling remain out of scope. Chart legends now match repeated-color
strokes and retain them during focus. The topology list uses the available
width without changing its page limit. See [Stage 9](v2/stage9-preparation.md)
for both timed-out processor attempts and the separate passing soak.

## Release decision

Keep 1.0.3 as the stable line and 2.x as a preview. The preview already
supports a credible workflow from a failing signal to an authorized piece
of evidence. Prove that workflow with an operator before adding more
dashboard or investigation features. [Release evidence](evidence/2.0.0-alpha.8.37/README.md)
· [Stable acceptance](v2/stable-release-checklist.md)

## Findings and priorities

| Priority | Area | Finding | Acceptance for the next change |
| --- | --- | --- | --- |
| P0 | Capacity | The balanced Intel profile missed the 10% active-work ceiling. The foreground-priority result applies to one allocation. | Pin the supported CPU allocation, rerun the off/on comparison on each declared profile, and attach the end-to-end p95, overlap and resource receipts. |
| P0 | Field acceptance | No opted-in pilot or operator sign-off is recorded. Public Linux startup uses disposable data. | Run one Docker and one Kubernetes pilot with a real receiver and restore rehearsal. Record rollout scope, recovery time, delivery outcome and operator sign-off. |
| P0 | Smart Assistant and Smart Analysis | Independent response scoring and a sealed holdout remain open. Hosted development journeys exercise the workflow with controlled evidence. | Use the versioned corpus protocol, blind review and held-out runs. Publish redacted counts, authorization and abstention results for each supported profile. |
| P1 | Dashboard | Layout follows the account inside one browser. Device changes and browser storage resets can lose the setup. | Test demand for shared or cross-device views. Any persistence proposal must prove account isolation, safe defaults, and conflict handling. |
| P1 | Charts and topology | Dense chart strokes can look similar, and the expanded topology list can be long. | Retain exact values and the table. Test distinguishable traces and group the topology list without losing searchable relationships or keyboard access. |
| P1 | Release guide | Two current-looking procedures repeated historical claims and disagreed on required jobs and where to run checks. | Use one release runbook, keep old evidence on its exact revision, and link the current artifact receipt from both languages. |
| P2 | Docs link checker | The old check dropped fragments, so renamed headings could pass verification. | The source now checks local Markdown sections, including same-page links, duplicate headings, explicit IDs and Persian text. |
| P2 | Toolbar | Wide language and theme selects competed with breadcrumbs. The account trigger also changed shape by breakpoint. | Use named icon triggers with explicit choices and a selected state. Cover both directions, keyboard dismissal and small headers in hosted checks. |

[Capacity receipts](v2/stage9-preparation.md) · [Dashboard scope](desktop-workspaces.md)
· [Visual review](frontend-redesign-qa.md) · [Link checker](../scripts/check-docs.mjs)

## Hosted follow-up

The first icon-menu browser run caught a Persian dark-mode contrast
failure after opening the theme popup from a scrolled investigation.
The follow-up removes scroll locking for preference menus, respects
reduced motion, and checks panel contrast after the popup has closed.
The investigation panel now sets its own opaque surface and theme text
color so reading contrast has a fixed base. [First failed run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47764698492)
· [Contrast rerun before the surface fix](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47768937036)

The color receipt found that two timestamps used light-mode ink on the
dark panel at 1.14:1. Technical values now read the active theme ink
directly. The hosted test checks those computed colors and then runs the
same accessibility audit. [Color receipt](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47775184788/job/146480649452)
· [Passing 8.36 branch verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47777762856)

The next control pass adds named icons for graph zoom and pan, list paging,
and dashboard visibility, width and panel order. Chart legends keep the
series name next to its visual marker so dense plots stay readable.
The first follow-up run exposed a checkbox-only browser selector. The
browser journey now activates each named toggle with Space and verifies
its pressed state and the visible panel layout.
[First 8.37 hosted run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47782088446)

## Product measures

Track the time from a firing alert to the first opened evidence, by role and
provider. Also record abandoned investigations, whether live data was available,
and receiver-side delivery. A pilot can use those counts to decide whether
chart-to-event links or shared dashboards save more time.

## Documentation and asset cleanup

The product review and visual evidence replace the old planning and design
stubs. The release procedure lives in the operator runbook. Identical screenshot
files share one retained path in the comparison gallery. The earlier reports
are available from their [recorded source revision](https://github.com/Ilia-Shakeri/Stackplore/tree/ed09aea06ca91cf2e49abaa70d7b3bc526afcbe5/docs).

[بازبینی فارسی](product-review.fa.md) · [Documentation index](README.md)
