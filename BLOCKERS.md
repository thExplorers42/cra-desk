# Blockers and human-only steps: cra-desk

Each entry: what is blocked, why only a human can do it, exact steps. Status as of 21 Dec 2026, 09:00 UTC.

## 1. Enable the MCP tools for CRA Desk (site admin): done on the demo site
- **Status:** done at about 07:00 UTC on 21 Dec by the coordinator, for the development installation on the demo site. Real MCP client calls are in `submission/proof/forge-logs-mcp-client-2026-12-21.txt`. The setting is per installation: `scripts/demo-reset.sh` keeps the installation, so it survives (checked at 08:31 UTC after three resets); only `scripts/demo-reset.sh --reinstall` turns it off. **Do not run `--reinstall`** before the film and the submission are done.
- **Why human:** it is a site-wide admin setting with no API for apps.
- **Steps (also what a judge does, on their own site, for the production app):**
  1. Go to admin.atlassian.com, then Apps, then Sites, then the site.
  2. Open Connected apps, then CRA Desk, then View app details. On our demo site the development installation is listed as "CRA Desk (development)"; a judge who installs with the distribution link sees "CRA Desk".
  3. Under "Expose tools to MCP-compatible apps", choose Enable tools, then Enable.
- **Then:** connect an MCP client to `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c` and sign in with OAuth. On the development installation the tools carry the suffix `_development` (`release-gate_development`); on a production installation they have the plain names.

## 2. Rovo chat run of the "CRA Desk analyst" agent: done
- **Status:** done at 07:33–07:39 UTC on 21 Dec in the shared signed-in browser: the agent explained CRA-5 with sources, drafted v21, v24 and v25, and saved them after Rovo's "Please review" card was confirmed. Transcript and `forge logs` lines: `submission/proof/rovo-chat-2026-12-21.md`. Every call carried the person in `context.principal`.
- **For the film (runbook take 6):** the same prompts work. Drafting needs an open notification, so record awareness on CRA-5 first.

## 3. Show the CRA case panel for all work items (Jira admin, once, optional)
- **Why:** a Forge issue panel is added per work item by its button. Admins can choose "Show for all work items" so agents never have to add it. Without it, each case still shows its state in the "CRA status" field in the work item's details, and "CRA next deadline" once a clock runs.
- **Steps:**
  1. Open CRA-5.
  2. Click the CRA case button under the summary (the shield-and-clock icon).
  3. In the panel's "..." menu, choose "Show for all work items".
- `scripts/demo-reset.sh` recreates the projects, so check the panel after each reset.

## 4. A clean install on a second site (P0-2 of REVIEW-FINAL.md): not done, gap logged
- **What is missing:** a judge's path on a site that never had CRA Desk: install production with the distribution link, then walk `submission/JUDGE-INSTALL.md` exactly.
- **Why it was not done:** there is one demo site for this account, and provisioning or deactivating sites is not allowed. On this site, uninstalling the development installation to test a fresh install would turn off the MCP tools setting (entry 1), which the coordinator asked to keep. Production (2.4.0) has no installation anywhere yet.
- **What was verified instead, on 21 Dec 2026:**
  - The fresh-install path on the development environment this morning: uninstall, reinstall, Set up, Load demo product line (`submission/proof/demo-reset-2026-12-21.txt`), then the full journey 10/10 PASS.
  - Three keep-install resets with the final code (08:25, 08:29 and 08:36 UTC): projects and the Assets schema deleted and created again by Set up, five cases opened each time, with the same keys as JUDGE-INSTALL.md.
  - The full journey on the final code: 10/10 PASS in 63 s (`submission/proof/golden-journey-2026-12-21-v5.27.txt`).
  - Production 2.4.0 was deployed from the same code as development 5.27.0. It has no environment variables, so the test harness answers 404 there.
- **Exact human steps to close the gap (about 15 minutes):**
  1. Take a site with Jira Service Management Standard, Premium or Enterprise and Rovo that has never had CRA Desk, for example a teammate's Forge demo site.
  2. Install CRA Desk with the production distribution link (developer console › CRA Desk › Distribution). Accept the scopes.
  3. Follow `submission/JUDGE-INSTALL.md` from the top, word for word: Set up, Load demo product line, the five checks, the Rovo prompts, and the MCP section with entry 1 above for that site.
  4. Note any step whose words do not match the screen, and anything that fails, in `DONE.md`.
  5. Uninstall from that site afterwards if it is someone else's.

## 5. Demo video, install link, Devpost
- **Why human:** uploading, publishing and submitting are outward-facing steps reserved for the user.
- **Prepared:**
  - the submission kit in `submission/`: judge install steps, Devpost text, the 3-minute script, architecture and flow diagrams;
  - the gallery in `submission/gallery/`: seven cropped real frames with captions, no account names;
  - proof of the real Rovo and MCP runs in `submission/proof/`.
- **Still human:** the production distribution link for the Devpost "Install link", the film upload, and the Devpost form.
