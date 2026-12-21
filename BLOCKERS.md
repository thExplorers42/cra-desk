# Blockers and human-only steps: cra-desk

Each entry: what is blocked, why only a human can do it, exact steps.

## 1. Enable the MCP tools for CRA Desk (site admin)
- **Blocks:** the Best MCP bonus proof (MCP client calls in `forge logs`).
- **Why human:** it is a site-wide admin setting with no API for apps. It is set per installation. `scripts/demo-reset.sh` keeps the installation, so the setting survives it; only `scripts/demo-reset.sh --reinstall` turns it off.
- **Steps:**
  1. Go to admin.atlassian.com, then Apps, then Sites, then the demo site.
  2. Open Connected apps, then CRA Desk (development), then View app details.
  3. Under "Expose tools to MCP-compatible apps", choose Enable tools, then Enable.
- **Then (also take 8 of the film runbook):**
  1. Connect an MCP client to this app's own endpoint, `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`. In Claude Code, run `claude mcp add --transport http cra-desk <that URL>`, then `/mcp` to sign in with OAuth and choose the demo site.
  2. Ask: "Before we ship Branch Router 3.1, ask CRA Desk's release gate whether it may ship." Then ask: "Which CRA notification deadlines are due next?"
  3. Check that `scripts/forge.sh logs -e development --since 15m` shows `action release-gate: ok` and `action list-deadlines: ok`. Save that output in `submission/proof/`.

## 2. Rovo chat run of the "CRA Desk analyst" agent (any licensed user)
- **Blocks:** the Best Agents bonus proof (a real Rovo invocation in `forge logs`).
- **Why human:** Rovo chat needs a signed-in browser. This agent has only an API token, and the Playwright profile is not signed in.
- **When:** during the film recording (runbook take 6), after awareness is recorded on CRA-5. Drafting needs an open notification, and the fresh demo state has none.
- **Steps:**
  1. Open CRA-5, open Rovo chat and choose "CRA Desk analyst".
  2. Ask: "Draft the general information, severity and impact fields for the Branch Router vulnerability notification on CRA-5." Read the drafts, then answer "Save them."
  3. Also ask one conversation starter, such as "Explain this exposure case".
  4. Check that `scripts/forge.sh logs -e development --since 15m` shows `action get-case`, `action draft-srp-fields` and `action save-field-draft`. Save that output in `submission/proof/`.
- **Without a film:** on CRA-5, record awareness in the CRA case panel first (Notifications, then Record awareness), then do the steps above. Run `scripts/demo-reset.sh` afterwards to get the film's starting state back.

## 3. Show the CRA case panel for all work items (Jira admin, once)
- **Why:** a Forge issue panel is added per work item by its button. Admins can choose "Show for all work items" so agents never have to add it.
- **Steps:**
  1. Open CRA-5.
  2. Click the CRA case button under the summary (the shield-and-clock icon).
  3. In the panel's "..." menu, choose "Show for all work items".

## 4. UI check and screenshots (any signed-in user)
- **Status (21 Dec, 06:12 UTC):** the UI check is done. A signed-in Safari window was shared with the agents, and the real screens were checked there; what was found and fixed is in DONE.md, "Real-browser pass". What is left is only the Devpost gallery: screenshots without other apps' entries or the account's avatar, best taken during the film.
- **Blocks:** the Devpost gallery.
- **Why human:** the shared window shows other apps' entries and the account's avatar, so its screenshots are not for the submission.
- **Once the agent browser is signed in to the demo site (HUMAN-TODO 1):** run `node scripts/preview/site-shots.mjs` (after `npm --prefix scripts/preview install`). It saves the CRA-5 case panel, the admin page and the CRA overview to `.dev/site-shots/`. It works on a temporary copy of the browser's session, so the agent browser can stay open.
- **Until then:** every screen and dialog is drawn locally with the real Atlaskit components from saved resolver output: `node scripts/preview/render.mjs && node scripts/preview/shoot.mjs` (README, Develop).
- **Screens:**
  - Jira admin page "CRA Desk" (Settings › Marketplace apps › CRA Desk): the tabs Overview, Product line, Organisation, Release gate and Data sources.
  - CRA service project: Queues, then Apps, then "CRA overview".
  - CRA-5: the CRA case panel tabs.
  - CRA-6: the report panel.
- **Note:** the data behind every screen is verified through the test harness and the render smoke test.

## 5. Demo video, install link, Devpost
- **Why human:** uploading, publishing and submitting are outward-facing steps reserved for the user.
- **Prepared:** the submission kit in `submission/` (README, judge install steps, Devpost text, 3-minute script, architecture diagram).
