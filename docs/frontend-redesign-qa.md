# Frontend redesign acceptance and visual evidence

The release rubric totals 100 points. Score the exact revision in the
hosted browser suite against the released baseline. Award points only for observations verified
on the relevant revision. A design score above 95 requires 96 points or
more, with no unresolved blocker affecting a core workflow, accessibility
or data accuracy.

## Preview 8.38 follow-up

The [December desktop run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/52473751323)
at `ca0afef` passed the browser checks. The English dark and Persian light
monitoring captures showed matching repeated-color strokes and legend keys.
At 1280 pixels the English chart started below 700 pixels and the scale
showed a plural unit at one core. The follow-up puts the desktop heading,
description and stream state on one row, and formats the unit consistently
in the scale, readout and table. The original score and gallery below
describe the earlier revision.

## Capture matrix

| View | Before | After | Capture settings |
| --- | --- | --- | --- |
| Overview and topology | Baseline canonical browser archive | Canonical browser archive | Guest fixture; English and Persian; light and dark; viewport 1280 × 900 |
| Monitoring dashboard | Tracked baseline images | Workspace interface archive | Signed-in synthetic fixture; English and Persian; light and dark; viewport 1280 × 960 |
| Command palette and About | Baseline canonical browser archive | Canonical browser archive | Guest fixture; English and Persian; light and dark; viewport 1280 × 900 |
| Resources, logs, events, alerts, notifications, search, monitoring, insights, assistant and help | | Workspace interface archive | Guest fixture; English and Persian; light and dark; viewport 1280 × 900 |
| Setup, sign-in, assistant workspace and preferences | | Workspace interface archive | Synthetic installation; English and Persian; light and dark; viewport 1280 × 960 |

The baseline browser workflow tested source
`940f9ff5b9ef5fcc926f2ca8861fe23f378affae` for `2.0.0-alpha.8.32`.
[Baseline CI run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459429) ·
[Baseline guest archive](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47520459429/artifacts/15932814194) ·
[Retained baseline guest images](images/frontend-glass/before) ·
[Baseline authenticated dashboard images](images/2.0.0-alpha.8.32)

The nine baseline guest PNGs were extracted from a ZIP whose SHA-256
matched the Actions artifact digest
`cbd3f00a5ff3e98645410f000d320d005a54163aa92b1f189e6b834fcce4bb68`.
Five baseline captures share identical bytes with the [retained preview images](images/2.0.0-alpha.8.19). The gallery reuses those files.

Record the after commit, workflow run, artifact links and any capture
differences with the published report. Compare screenshots at the same
viewport, route, theme, locale and fixture role. The empty baseline cells
refer to after-only coverage. Review the images themselves at desktop
scale as well as the browser receipt. Sign-in and setup captures require
blank fixture forms. The hosted archive is temporary, so retain selected
verified PNGs alongside the published report.

## Comparison gallery

These are full-page captures. Open an image for readable scale. Guest
comparisons use the same scenario, locale, viewport and theme. The dashboard
uses the same signed-in synthetic scenario.

| View | Before | After |
| --- | --- | --- |
| Overview, English, dark | [![Overview before](images/2.0.0-alpha.8.19/overview-en-1280-dark.png)](images/2.0.0-alpha.8.19/overview-en-1280-dark.png) | [![Overview after](images/frontend-glass/after/overview-en-1280-dark.png)](images/frontend-glass/after/overview-en-1280-dark.png) |
| Topology, Persian, light | [![Persian topology before](images/2.0.0-alpha.8.19/topology-fa-1280-light.png)](images/2.0.0-alpha.8.19/topology-fa-1280-light.png) | [![Persian topology after](images/frontend-glass/after/topology-fa-1280-light.png)](images/frontend-glass/after/topology-fa-1280-light.png) |
| Dashboard, English, dark | [![Dashboard before](images/2.0.0-alpha.8.32/dashboard-en-1280-dark.png)](images/2.0.0-alpha.8.32/dashboard-en-1280-dark.png) | [![Dashboard after](images/frontend-glass/after/dashboard-en-1280-dark.png)](images/frontend-glass/after/dashboard-en-1280-dark.png) |
| Command palette, English, dark | [![Command palette before](images/2.0.0-alpha.8.19/command-palette-en-1280-dark.png)](images/2.0.0-alpha.8.19/command-palette-en-1280-dark.png) | [![Command palette after](images/frontend-glass/after/command-palette-en-1280-dark.png)](images/frontend-glass/after/command-palette-en-1280-dark.png) |

Open the [retained after gallery](images/frontend-glass/after) for more
English and Persian views, including [light dashboard](images/frontend-glass/after/dashboard-fa-1280-light.png),
[setup](images/frontend-glass/after/setup-en-1280-light.png),
[sign-in](images/frontend-glass/after/login-en-1280-dark.png),
[display preferences](images/frontend-glass/after/preferences-fa-1280-dark.png),
[alerts](images/frontend-glass/after/guest-alerts-fa-1280-light.png),
[help](images/frontend-glass/after/guest-help-en-1280-dark.png)
and [Smart Assistant](images/frontend-glass/after/assistant-workspace-en-1280-dark.png).

## Design choices

Translucent window chrome, cards and overlays share Stackplore's blue and
cyan brand palette in both themes. Thin separators and opaque inputs keep
controls readable. Grouped destinations, labeled icons and the unchanged
page URLs keep the main tasks easy to find. Right-to-left views keep their
reading direction and isolate mixed-language resource and event text.

Monitoring uses time axes with metric units, an exact-sample crosshair and a
legend that carries the current value. Color is paired with labels, and
high-contrast mode distinguishes traces with strokes. Lines stop at missing
coverage, and every loaded observation remains available in a table. The
time-series axes and legend take cues from Grafana's published
documentation. [Time series reference](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/time-series/)

## Scoring rubric

| Area | Points | Required evidence |
| --- | ---: | --- |
| Layout and visual finish | 20 | Four points each for navigation and page hierarchy, cohesive surfaces, legible density, balanced empty states and consistent chart-to-page integration. Use before/after inspection. |
| Desktop and language fit | 18 | Six points each for desktop fit without clipping, English and Persian navigation with stable technical text, and responsive control behavior. Check screenshots and route width assertions. |
| Accessibility | 24 | Eight points each for zero violations in the automated route samples, keyboard and focus journeys, and visual legibility with contrast, forced-color and reduced-effects checks. |
| Monitoring and data fidelity | 20 | Four points each for meaningful scales and units, accurate gaps, clear series distinctions, pointer and keyboard inspection, and a usable full data table. Check charts against fixture observations and chart tests. |
| Core workflows | 12 | Four points each for sign-in and preferences, core navigation including search, and existing resource, alert and assistant workflows. Use the hosted functional suite. |
| Traceable delivery | 6 | Two points each for exact revision and run links, genuine comparison captures, and updated bilingual documentation. |

For each iteration, keep a score, links to the reviewed evidence and the
remaining defects. Fix defects and repeat the same checks when the score
falls below 96. Evidence applies to the hosted Chromium fixtures.

## Iterations

| Candidate | Finding | Correction |
| --- | --- | --- |
| `1857156` | The system and explicit dark styles failed the palette parity test. | Compare whitespace-normalized CSS values and align the pre-paint script, active theme, manifest and offline shell with the new palette. |
| `deaa0c2` | Browser proof helper returned a void value. Source review also found a narrow-toolbar collision, inactive parent navigation on nested pages, and a legend that could mark hidden observations missing. | Use a block body for the browser callback, test header geometry at 360/1024/1280, preserve the account name, expose nested location, keep exact values in the legend and distinguish traces in forced colors. |
| `90db65f` | The sidebar role query used a Playwright-only option in a unit test, blocking application builds. | Use the Testing Library role query option; keep exact role-name matching. |
| `fae4492` | The first visual review scored 80/100. All eight guest profiles passed, but the offline test expected the old palette and both light setup audits detected contrast. Direct Help links ran together. Resource scope inputs shared a label, and the source and range controls were misaligned. | Compare the new offline colors, switch primary button ink and fill together, space Help actions, give each scope field a distinct localized label, and align monitoring controls. Improve the density of the guest notice and preserve safe axe element hints. |
| `35a439f` | The second review scored 87/100. All 12 guest checks passed. Both signed journeys stopped at the history table density check. Direct Assistant and Alerts entries lacked shared exploration styles, and dashboard and Help action icons broke across lines. Desktop search copy clipped and an English event sentence showed reversed punctuation in Persian. | Load shared form and pager styles from their shared component, restore accessible table spacing, group Assistant action links, align icons, shorten the toolbar hint and isolate event text direction. |
| `f766403` | The hosted container build caught an import from a package outside this application's dependencies. Source review also found that panel checkboxes did not announce the panel title. | Use the shared icon exports. Associate each panel option with its title and verify the accessible descriptions in the signed browser journey. |
| `a35816c` | Both live browser journeys stopped before recording a run. The new checkbox check requested a label from the route messages, which the test fixture had not loaded. | Include the route catalog in both signed browser tests, including real-processor verification. |
| `fa758a9` | The third visual review scored 93/100. Thirteen browser cases passed. The English signed-in dashboard hit a contrast violation on the navigation label immediately after switching to dark. The real processor, Compose and Helm passed. | Change navigation and button text and fill in the same frame. Keep border and shadow feedback. |
| `eae0602` | Both dashboard themes passed. The English Assistant check caught a contrast issue on the transparent clear action. All 12 guest cases and the Persian signed journey passed. | Give the clear action its own surface. Drive both Assistant audits with the visible theme control, with the panel in view. Keep the same accessibility criteria. |

[Second review run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47634659001) · [Second review captures](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47634659001/artifacts/15981574088)

[Third review run](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832592) · [Third review captures](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47638832592/artifacts/15983344167)

## Hosted acceptance

The after captures are from source
`66153ac442d2109cf978dc12a94001567a360b1a`, version
`2.0.0-alpha.8.33`. All eight verification jobs passed. Chromium
completed 14 browser cases, including signed English and Persian flows,
and validated the canonical archive. The add-on workspace archive covers
60 full-page desktop captures. It includes blank authentication forms,
the dashboard, the assistant workspace, preferences and guest exploration.
The test scope includes keyboard and focus checks, default and explicit
themes, forced colors, reduced transparency and the offline shell.

| Actions artifact | SHA-256 |
| --- | --- |
| [Canonical browser evidence](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47642476489/artifacts/15984987889) | `e53108b71bd569134160f0fba70d702f007d93a23c1d542a08a43b8b468f0f84` |
| [Workspace interface evidence](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47642476489/artifacts/15985013013) | `45c295f0bb1813779967d6092b01b28feba254fe6bc418e1fc6747cd32495490` |

The final visual review scored **97/100**, after the recorded scores of
80, 87 and 93. No core workflow, accessibility or data-accuracy blocker
remained in the hosted run.

| Area | Final score | Observation |
| --- | ---: | --- |
| Layout and visual finish | 19/20 | The expanded topology list is long, and the single Alerts status filter uses the full desktop column. |
| Desktop and language fit | 17/18 | English Preferences shortens its breadcrumb at 1280 pixels. The complete page heading and selected tab stay visible. |
| Accessibility | 24/24 | Both signed and all guest cases passed their checks. The samples cover focus, contrast and reduced-effects behavior. |
| Monitoring and data fidelity | 19/20 | Dense traces can look similar. Series selection and tables keep individual readings available. |
| Core workflows | 12/12 | The hosted browser completed the signed and guest journeys. |
| Traceable delivery | 6/6 | Exact source, verified archives, raw galleries and bilingual guides are linked. |

The gallery retains 25 after images and links 13 before images.
Review scope is hosted Chromium with synthetic guest and signed-in data.
[Exact source verification](https://github.com/Ilia-Shakeri/Stackplore/actions/runs/47642476489)
