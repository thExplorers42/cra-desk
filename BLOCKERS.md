# Blockers and human-only steps: cra-desk

Each entry: what is blocked, why only a human can do it, exact steps.

## 1. Enable the MCP tools for CRA Desk (site admin)
- **Blocks:** the Best MCP bonus proof (MCP client calls in `forge logs`).
- **Why human:** it is a site-wide admin setting with no API for apps.
- **Steps:**
  1. Go to admin.atlassian.com, then Apps, then Sites, then the demo site.
  2. Open Connected apps, then CRA Desk (development), then View app details.
  3. Under "Expose tools to MCP-compatible apps", choose Enable tools, then Enable.
- **Then:**
  1. Connect an MCP client, such as Claude Code or Claude Desktop, to `https://mcp.atlassian.com/v1/mcp` (OAuth sign-in in the browser).
  2. Call `list-deadlines`, then `release-gate` with `{"product":"Branch Router","version":"3.1"}`.
  3. Check that `scripts/forge.sh logs -e development --since 15m` shows `action list-deadlines: ok` and `action release-gate: ok`.

## 2. Rovo chat run of the "CRA Desk analyst" agent (any licensed user)
- **Blocks:** the Best Agents bonus proof (a real Rovo invocation in `forge logs`).
- **Why human:** Rovo chat needs a signed-in browser. This agent has only an API token, and the Playwright profile is not signed in.
- **Steps:**
  1. Open the demo site and go to Jira, CRA-5.
  2. Open Rovo chat, choose "CRA Desk analyst" and ask: "What is due next on CRA-5, and can you draft the general information for the Branch Router notification?"
  3. Confirm the save when Rovo asks.
  4. Check that `scripts/forge.sh logs -e development --since 15m` shows `action list-deadlines`, `action draft-srp-fields` and `action save-field-draft`.

## 3. Show the CRA case panel for all work items (Jira admin, once)
- **Why:** a Forge issue panel is added per work item by its button. Admins can choose "Show for all work items" so agents never have to add it.
- **Steps:**
  1. Open CRA-5.
  2. Click the CRA case button under the summary (the shield-and-clock icon).
  3. In the panel's "..." menu, choose "Show for all work items".

## 4. UI check and screenshots (any signed-in user)
- **Blocks:** the visual part of the UI pass and the Devpost gallery.
- **Why human:** no signed-in browser is available to the agent (see 2).
- **Screens:**
  - Jira admin page "CRA Desk": the tabs Overview, Product line, Organisation, Release gate and Data sources.
  - CRA service project: Queues, then Apps, then "CRA overview".
  - CRA-5: the CRA case panel tabs.
  - CRA-6: the report panel.
- **Note:** the data behind every screen is verified through the test harness and the render smoke test.

## 5. Demo video, install link, Devpost
- **Why human:** uploading, publishing and submitting are outward-facing steps reserved for the user.
- **Prepared:** the submission kit in `submission/` (README, judge install steps, Devpost text, 3-minute script, architecture diagram).
