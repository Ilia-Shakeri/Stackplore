# Desktop workspaces

The version 2 preview separates tasks into pages. This guide covers the
2.0.0-alpha.8.47 candidate interface on schema 22. Use the backup and rollback
procedure when upgrading an earlier installation. The stable checklist
tracks capacity, independent quality review and the operator pilot.
[Upgrade and rollback](operations/upgrade-rollback.md) · [Stable checklist](v2/stable-release-checklist.md)

The background stays still while you work. With reduced motion enabled in
your operating system, text and form colors switch immediately with the theme.

During an outage, a source can show stale inventory even when your search
matches nothing. The status covers all active resources for that source.
If only retired resources remain, inventory is unavailable. Denied or
unsupported access never reveals cached resources.

| Page | Purpose | Bounds and behavior |
| --- | --- | --- |
| `/overview` | Current-source totals, health and next workspace | One source card; no metric-history, event or inventory read |
| `/monitoring` | One trend at a time | `monitor=cpu`, `memory`, `restarts`, `receive` or `send`; validated URL values, existing time range and freshness states |
| `/monitoring?monitor=dashboard` | Existing personalized dashboard | Same five panel IDs and per-account browser storage; no server or cross-device synchronization |
| `/insights` | Environments, loaded consumers and recent events | Existing bounded observations, at most five consumers per metric and ten event previews; full lists remain on their own pages |
| `/assistant` | Smart Assistant | Authenticated source and resource choice, ten resources per page and at most ten cursor pages before refining search |
| `/help` | Task guides and support | One `help_topic` at a time: `start`, `monitoring`, `assistant` or `security`; guide body makes no backend request |

The sidebar, page navigation and command palette expose the new destinations.
Links retain the selected source. Metric and help-topic URLs support direct
entry and normal browser navigation. Monitoring keeps the current observation
clock, refresh coalescing, explicit partial/unavailable states and data tables.
The optional My dashboard view can be longer because it deliberately displays
several selected panels; it is not the default monitoring or home page.

The desktop rail groups infrastructure, investigation and account tools.
A parent remains marked on resource details and related assistant and
settings pages. Monitoring puts the selected source beside the time range
and gives each metric a labeled icon tab. Select a series in the legend
or move the sample control by keyboard. The legend preserves every
resource's exact observation at the selected timestamp.
The dashboard editor uses labeled eye and width icons with a pressed state.
The arrow icons move panels earlier or later. The topology toolbar has
separate controls for zoom, fit, full screen and each pan direction.
[Illustrated workflow](user-guide.md#monitor-and-customize) · [Design evidence](frontend-redesign-qa.md)

### Take a layout to a second browser

1. Open **Monitoring → My dashboard → Customize dashboard**. Select
   **Layout code** and copy the whole value. Save a copy of the destination
   layout first if you want to restore it later.
2. Open the same editor in the other browser. Paste the code and select
   the check mark or press Enter. The X discards edits before applying.
3. Check panel order, visibility and width. A code can hide every panel.
   Use **Restore panels** to recover. If storage is blocked, copy the new
   code before leaving the page.

The code contains five panel IDs and two flags per panel. It carries no
account, source, time range, access rights or observations. No background
sync runs. Each browser retains its own changes.

Repeated chart colors use distinct stroke patterns for up to ten traces per
color. In forced colors there are ten patterns total. Select a resource to
isolate it. Topology lists use extra columns when space permits, with the
same reading order and 50-item pages.

## Smart Assistant

Choose a source, find a resource by name, then choose one resource. The page
fetches that resource again and verifies its source and identity before mounting
the existing conversation panel. The panel starts expanded; entering the page,
choosing a resource or typing a question never submits a question automatically.
The existing explicit submission, goal/window choice, log consent, report and
fresh citation controls remain in the shared resource panel. The resource-detail
entry point remains available.

Changing resource, source or leaving unmounts the old view and aborts outstanding
reads. The question and volatile conversation are not copied into URLs or saved
settings. A late read for an old selection cannot mount its conversation. A
foreign-source response is rejected. Resource choices replace a page instead of
appending an endless list; cursor history is bounded to ten pages. The guest demo
shows an explicit unavailable notice and makes no private assistant request.
An authenticated installation still needs an operator-enabled profile.

Selecting a resource moves keyboard focus to its verified heading. Choosing
another resource returns focus to the name-search input, without carrying over
the question. Repeating a submitted search restarts page one even if its text
has not changed.

## Help and support

The built-in guide covers getting started, metric selection and browser-local
dashboards, resource-scoped investigation, and account/privacy basics. It links
to the relevant workspaces. Reporting a problem opens the public repository issue
tracker in a separate tab with opener/referrer isolation. The interface asks
users to remove credentials and private data before sharing; no support address
or response-time promise is invented.

## Validation

All execution is hosted. Required checks include direct URLs in both languages,
short overview height and absence of hidden history requests, one default metric,
retained dashboard editing, help-topic selection, bounded resource pages,
foreign/late resource rejection, guest restrictions, and no automatic admission.
The real browser fixture types a temporary question, changes selection, returns
and verifies a cleared input with zero submissions. Existing real processor,
report/citation, ownership, migration, offline, provider and packaging gates remain.
The established eight-route timing receipt keeps its existing scope; the new
workspace flows add functional checks, not unmeasured capacity claims.

The browser matrix also runs accessibility and horizontal-overflow checks on all
four new pages after reinjecting the test checker on each full navigation. The
canonical archive retains 32 profile screenshots. The separate workspace
artifact includes signed dashboards and the other design captures. A hosted step
validates the generated canonical archive with the consumer, while Windows runs
its synthetic regression suite. The versioned consumer preserves six jobs for
immutable alpha.0, seven for alpha.1–3, and requires the real processor as the
eighth job from alpha.4 onward. Numeric preview patches such as alpha.6.1 are
validated without allowing malformed or arbitrary tags. Fetch-mode final-browser
acceptance retains its existing main-only identity requirement; hosted preview
archive validation proves structure, with source/tag identity handled by the
verification and release workflows.

Fresh source, tag and package receipts must identify the exact revision before a
preview release is accepted. A green interface preview is not stable-2.0 acceptance.
