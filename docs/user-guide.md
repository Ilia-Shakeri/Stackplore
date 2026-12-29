# Stackplore user guide

[راهنمای فارسی](user-guide.fa.md) · [Documentation index](README.md) · [Design evidence](frontend-redesign-qa.md)

Use Stackplore to find a service, inspect what was observed, follow an alert, and open the evidence behind an investigation. This guide describes the version 2 preview. Check **About** in your installation before following a preview feature. The screenshots show synthetic data from the `v2.0.0-alpha.8.33` hosted checks. [Capture scope](frontend-redesign-qa.md)

- [Get started](#get-started)
- [Explore an environment](#explore-an-environment)
- [Monitor and customize](#monitor-and-customize)
- [Follow alerts and notifications](#follow-alerts-and-notifications)
- [Investigate with Smart Assistant](#investigate-with-smart-assistant)
- [Set preferences and get help](#set-preferences-and-get-help)

## Get started

1. Ask your operator for the installation address and your account. Operators can use the [deployment guide](operations/deployment.md), [version 2 compatibility notes](v2/prerelease-compatibility.md), and [first setup and recovery guide](operations/account-recovery.md).
2. For a fresh normal installation, open `/setup` to create the first administrator. If setup requires a short-lived ownership proof, obtain it from the operator through a private channel. Stackplore has no default account. For an existing installation, open `/login` and sign in with your own account.
3. Open **Overview** and use its **Infrastructure source** picker. Confirm the name, its availability, and when data was last observed before using the results. Configured sources can still be unreachable.
4. Read the source health summary on **Overview** (`/overview`), then open the workspace for your task.

![Overview of a synthetic Stackplore source with its health and observation summary](images/frontend-glass/after/overview-en-1280-dark.png)

*Overview in the `v2.0.0-alpha.8.33` guest check at 1280 pixels, dark theme.*

| Access | What you can do |
| --- | --- |
| Guest demonstration | Explore an isolated synthetic estate and use local display preferences. Guest access has no real provider access, account administration, or private investigation. |
| Viewer | Read authorized sources and their data, set display preferences, and use enabled, permitted assistant features. |
| Administrator | Do the authorized reads, manage accounts, registered source availability, alert rules, and applicable settings, and open protected audit history. Default infrastructure access is read-only. |

A normal signed-in installation can also expose a synthetic **Demo** source. Selecting it keeps the current account and permissions. The separately configured [guest demo](demo.md) needs its own storage and reports synthetic data throughout. A good practice exercise is to open **Checkout** in the demo, compare its health, event and firing alert, and inspect the related log line.

<details>
<summary>See the sign-in screen</summary>

![Blank Stackplore sign-in screen in the desktop dark theme](images/frontend-glass/after/login-en-1280-dark.png)

</details>

## Explore an environment

1. Use **Browse environments** in the header to select an observed environment. The selection follows **Resources**, **Search**, **Events**, and **Topology**. Other pages keep their own scope. Switching source clears dependent selections.
2. Open **Resources** (`/resources`) or **Search** (`/search`). Filter by the fields available on the page and open one resource to inspect its identity, health, and retained metric observations. A copied resource URL still requires the recipient's own access.
3. Open **Topology** (`/topology`) for observed relationships. Use the zoom, fit, full-screen and pan icons to move around the graph. Switch to its list alternative to read relationships without using the graph. Check relation types before treating two resources as dependent.
4. Use **Events** (`/events`) for recorded changes and **Logs** (`/logs`) for bounded lines from an authorized resource. Keep the same source, resource and time range when comparing them. In Logs, pause the live view to read in place and choose a container when the source supports it.
5. Check the observation timestamp and any partial, stale, unsupported, unavailable or denied state. Views can load one page at a time. A readable empty page, an unavailable source and a capped result call for different conclusions.

<details>
<summary>Show the topology screenshot</summary>

![Topology graph for the synthetic checkout scenario, with labeled nodes and relationship controls](images/frontend-glass/after/topology-en-1280-light.png)

</details>

*Topology of the synthetic checkout scenario in the `v2.0.0-alpha.8.33` guest check at 1280 pixels, light theme.*

### Quick navigation

Use **Ctrl+K** or **Command+K** to find a page by name or path. Use the arrow keys and **Enter** to open it, or **Escape** to close the palette. Supported source and view filters appear in the URL. Share links through a private channel when they include internal resource identifiers.

![Command palette with a page search box and a list of destinations](images/frontend-glass/after/command-palette-en-1280-dark.png)

*Command palette in the `v2.0.0-alpha.8.33` guest check at 1280 pixels, dark theme.*

Events apply text, severity and environment filters before paging. Log display filters apply to loaded lines. An authorized log download separately reads matching, policy-redacted server pages within the export limit. See [filters, paging, log controls and export limits](exploration.md) and [collection, freshness and retention](observations.md).

## Monitor and customize

1. In **Monitoring** (`/monitoring`), choose **CPU**, **Memory**, **Restarts**, **Received bytes**, or **Sent bytes** and set the time range. The selected metric and range stay in the URL.
2. Use the chart and its data table together. Each line refers to one resource and its actual observation times. Restart and network values are counters in their displayed units. **Insights** (`/insights`) ranks consumers within the loaded observations. Use the matching full workspace for more rows.
3. Choose **My dashboard** (`/monitoring?monitor=dashboard`), then **Customize dashboard**. Toggle **Show panel**, set **Full width**, or use **Move earlier** and **Move later**. **Reset layout** restores the defaults. If all panels are hidden, choose **Restore panels**. Drag the handle at the top of a panel to move it. The pencil button opens **Edit panel**, where a live preview shows the visualization, colors, line style, calculation, decimals and thresholds before you save.
4. From `v2.0.0-alpha.8.22`, a live refresh within the same account, source and time range keeps the editor and keyboard focus in place. Layouts use browser storage for the current account, with separate guest storage. They contain layout choices and stay on that browser. If storage is blocked, the changes last for the visit and Stackplore shows a save notice.
5. In preview 8.38, copy **Layout code** to move a layout to another browser. Paste the code in its editor and select the check mark. [What moves with the layout](desktop-workspaces.md#take-a-layout-to-a-second-browser)

<details>
<summary>Show the English dashboard in both themes</summary>

![Stackplore desktop monitoring in dark mode, with the CPU and memory plots and their resource legends](images/frontend-glass/after/dashboard-en-1280-dark.png)

![Stackplore desktop monitoring in light mode, with the same authorized data and dashboard layout](images/frontend-glass/after/dashboard-en-1280-light.png)

</details>

*The signed-in synthetic desktop check at a 1,280-pixel viewport. These captures show the charts and shell in both themes. [Capture and test evidence](frontend-redesign-qa.md).*

Starting in `v2.0.0-alpha.8.21`, the chart labels show the requested start and end. It draws lines only where consecutive observation coverage connects. Isolated dots are individual samples. Use the data table for exact timestamps and look for partial or stale coverage notices. A stale sample retains its real time. Missing metrics remain unavailable, and a partial response cannot establish a source-wide or fleet-wide total. More details are in the [workspace guide](desktop-workspaces.md). For application health, private metrics scraping and operator response, see [operations monitoring](operations/monitoring.md).

In `v2.0.0-alpha.8.29`, move the pointer over a plotted sample or tap it to
inspect its value, time and resource. With the keyboard, focus **Browse
observations** and use the arrow keys, **Home** or **End**. Press **Escape**
to clear the crosshair. If the chart shows several resources, choose one
in the legend to inspect it, then choose **All series** to restore the
comparison. The data table keeps all observations regardless of the plotted
series selection. The scale uses the metric unit and marks gaps in time by
leaving the line open.

The desktop shell groups navigation by task. Icon buttons keep accessible
names, and the header includes the command palette, locale and theme.
Monitoring places the source and time controls together. The chart legend
shows each resource's latest loaded value, or its observed value at the
cursor's exact timestamp. A dash means the resource has no observation
at that time. The legend uses compact numbers. The data table gives each
loaded sample with its full value and timestamp. The interface follows browser
settings for reduced motion, higher contrast and reduced transparency.

See the [before-and-after review](frontend-redesign-qa.md) for the tested
browser views and the scope of the accessibility and visual checks.

## Follow alerts and notifications

1. Open **Alerts** (`/alerts`) for the selected source. Inspect an alert's resource, state, and available evidence, then compare the matching metric and event window. The state filter applies to alerts loaded in the current view.
2. An administrator can acknowledge a firing alert. Acknowledgement records that someone saw the alert. Check subsequent observations and the alert state for recovery.
3. Administrators manage alert rules under **Settings → Notifications** (`/settings/notifications`). New rules load the effective initial window and pending-time settings. Review them before saving, especially for intermittent signals. The source stays fixed on an existing rule. To use a different source, create a rule for that source.
4. Open the header notification center (`/notifications`) for recorded delivery outcomes available to your role. An administrator can request a protected test for an operator-configured webhook or Matrix receiver. Choose the configured adapter and use the current password. A queued test needs a terminal outcome and a receiver-side check before you treat it as delivered.

Alert evaluation depends on fresh observations covering the rule window. A gap can make the result unknown. Restart rules count observed increases during the configured window. See [alert evaluation, acknowledgement and delivery](alerts-notifications.md).

<details>
<summary>See the Alerts workspace</summary>

![Alerts workspace with a source, status filter and synthetic alert rows](images/frontend-glass/after/guest-alerts-en-1280-dark.png)

</details>

## Investigate with Smart Assistant

A signed-in installation needs an operator-enabled assistant profile. Use **Smart Assistant** (`/assistant`) or open the assistant panel from a resource's details. See [processor setup](v2/local-processor.md) for the operator path.

<details>
<summary>See the assistant resource picker</summary>

![Signed-in workspace with the resource search and links to history and reviewed documents](images/frontend-glass/after/assistant-workspace-en-1280-dark.png)

</details>

### Submit one scoped question

1. Choose a source and resource. Search by resource name if needed. Check the verified resource heading before submitting.
2. Choose **Explain resource** for a short explanation or **Investigate resource** for an incident report. Pick an **Evidence window**. Resource selection and typing leave submission up to you.
3. Enter a question about the selected resource. For example, ask which observations in the selected window support a restart and which signals are missing. Keep passwords, tokens and private configuration out of the question.
4. For a 5- or 15-minute investigation, opt in to policy-filtered local logs only if you need them. The checkbox starts clear. Review its state again after changing the window, resource, or session. Reviewed document guidance uses separate consent and cannot accompany log consent.
5. Choose **Send question** once. Use **Read current result** if live status ends. For an unknown submission, use the explicit same-request retry offered by the panel, or **Stop and clear text**.

### Read the report and open a witness

1. Check **Read coverage** before reading the answer. Note which families were available, which had gaps, and where a bounded read left additional data outside the result.
2. After an investigation returns, choose **View incident report**. Read the time basis and quality flags on the timeline, then compare supporting and contrary observations for each possible explanation. A readable empty alert or replica history is different from one the run could not read.
3. Choose **Check resource evidence** or the report's witness control. Stackplore checks current permission before opening the witness and focuses its timeline row when applicable. If the witness is unavailable, take a fresh authorized reading before acting.
4. Close the report to clear it from the view. Answers and reports are temporary. Changing resource or session, leaving, cancelling, or expiry clears the conversation view. Suggested checks require your own decision and separate action.

The report ranks possible explanations for display. Use the cited observations to verify each claim and leave the cause open if evidence is incomplete. See [investigation coverage](v2/investigation.md) and [selected incident history](v2/incident-history.md).

### Find a past run or approved operating notes

- **My run history** (`/assistant/history`) shows your account's retained run metadata for the last seven days. Filter by status, open a currently authorized resource to start a new question when ready, or select up to ten rows on the current page and choose **Download selected metadata**. The download rechecks access and selection. A moved or expired row requires a refresh and new selection. Questions, answers, reports, evidence text and session details stay out of the file. Keep downloaded files private. [Export fields and lifecycle](v2/history-export.md).
- **Reviewed documents** (`/assistant/runbooks`) searches the exact interface language and your authorized collections. Opening an entry rechecks approval and access. To use a document in a question, choose it on the resource panel, inspect the excerpt and consent explicitly. The selected revision must permit local assisted processing. A document citation opens that exact currently approved revision. [Approval, search and selected guidance](v2/runbook-approval.md).
- Administrators use **Review and approve** to load the current catalog, submit the next collection revision, review exact text, readership and recorded usage rights, and confirm with the current password. Editing invalidates the two-minute preview. Replacement, revocation or restore invalidates earlier references. If confirmation is interrupted, inspect the current catalog before making a new preview. [Document import example and recovery](v2/runbook-approval.md#import-replacement-and-recovery).

From `v2.0.0-alpha.8.24`, **Previous page** and **Next page** fetch the selected results again. If a page fails to load after a brief connection issue, use the same control to retry. If access or the search cursor changed, run a fresh search.

From `v2.0.0-alpha.8.25`, closing a reviewed document returns keyboard focus to its result or the matching results heading.

## Set preferences and get help

- Open the **Language** icon for **English** or **فارسی**. Open the **Theme** icon for **Light**, **Dark**, or **System**. In **Settings → Preferences** (`/settings/preferences`), choose a calendar, digit style and 12- or 24-hour clock. Persian uses right-to-left layout. Display settings change the format of observation times while preserving the underlying instant. Browser storage keeps local display choices.
- Use **Tab** to move through controls, the skip link to reach main content, and the chart tables or topology list for data without the visual view. The desktop workspace follows the browser's reduced-motion preference. Change your password or sign out from the account menu.
- In **Settings → Connections** (`/settings/connections`), administrators can enable or disable an operator-registered source. Review the exact source, version and effect on collection before entering the current password. Disabled sources retain stored observations as stale and block live log reads. The operator owns provider endpoints, credentials and profiles. [Source management and retention](observations.md).
- In **Settings → General**, administrators can preview permission-gated policy changes, masked configuration export and eligible-history cleanup. For account management open **Settings → Users** and for protected history open **Audit**. Fixed infrastructure write actions, if explicitly enabled for the installation, have their own preview, current permission, recent authentication, confirmation and audit. [Settings](settings.md) · [Guarded actions](operations/guarded-actions.md).

<details>
<summary>See the display preferences</summary>

![Display preferences for language, theme, calendar, digit style and clock](images/frontend-glass/after/preferences-en-1280-light.png)

</details>

| What you see | What to do |
| --- | --- |
| Source missing, stale or unavailable | If Overview or Monitoring says the source in the link is unavailable, choose an available source. Check the selected source and the last observation time. Ask your operator to check the registered profile and collection health. |
| Access denied | Check the account, source and resource. Ask an administrator to verify the permission for that read. |
| A read fails | Use **Try again** where offered. A write or test-delivery response with an unknown outcome calls for checking current state before any retry. |
| Assistant result or witness expired | The old text cannot be recovered from history. Reopen the resource and submit a new question only if needed. |
| Offline page | Reconnect and open the app again. In a secure context the production offline shell can show its public offline page. Private data requires a live authenticated session. |
| You need to report a problem | Open **Help** (`/help`). Record the version, page, expected result, safe error code and request ID. Remove credentials, tokens, private resource names, logs and configuration before posting publicly. Use the [private security reporting route](../SECURITY.md) for a suspected security issue. |

For further help see [troubleshooting](operations/troubleshooting.md), [account recovery](operations/account-recovery.md), and the [full documentation index](README.md).
