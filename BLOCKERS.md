# Blockers and human-only steps: cra-desk

Each entry: what is blocked, why only a human can do it, exact steps. Status as of 21 Dec 2026, 14:10 UTC. Since 11:16 UTC the demo site runs the **production** installation (2.5.0 since 13:33 UTC); there is no development installation on it any more.

## 1. Enable the MCP tools for CRA Desk (site admin): done on the demo site
- **Status:** done. First at about 07:00 UTC on 21 Dec by the coordinator, for the development installation. For the production installation, `apps/tools/mcp-enable "CRA Desk"` reported "MCP tools Enabled" at 13:57 UTC, and the MCP client lists the six tools with their production names (`release-gate`, …). Real MCP client calls are in `submission/proof/forge-logs-mcp-client-2026-12-21.txt`. The setting is per installation: `scripts/demo-reset.sh` keeps the installation, so it survives (checked at 08:31 UTC after three resets); only `scripts/demo-reset.sh --reinstall` (or `scripts/prod-reset.sh`) turns it off. **Do not run `--reinstall`** before the film and the submission are done.
- **Why human:** it is a site-wide admin setting with no API for apps.
- **Steps (also what a judge does, on their own site, for the production app):**
  1. Go to admin.atlassian.com, then Apps, then Sites, then the site.
  2. Open Connected apps, then CRA Desk, then View app details. The production installation is listed as "CRA Desk" (a development installation would be "CRA Desk (development)").
  3. Under "Expose tools to MCP-compatible apps", choose Enable tools, then Enable.
- **Then:** connect an MCP client to `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c` and sign in with OAuth. On the development installation the tools carry the suffix `_development` (`release-gate_development`); on a production installation they have the plain names.

## 2. Rovo chat run of the "CRA Desk analyst" agent: done
- **Status:** done at 07:33–07:39 UTC on 21 Dec in the shared signed-in browser: the agent explained CRA-5 with sources, drafted v21, v24 and v25, and saved them after Rovo's "Please review" card was confirmed. Transcript and `forge logs` lines: `submission/proof/rovo-chat-2026-12-21.md`. Every call carried the person in `context.principal`.
- **On production:** the same run by hand at 13:47–13:49 UTC on 21 Dec: get-case, draft-srp-fields and three save-field-draft calls, each with "caller from principal" (`submission/proof/production-walk-2026-12-21.txt`).
- **For the film (runbook take 6):** the same prompts work. Drafting needs an open notification, so record awareness on CRA-5 first.

## 3. Show the CRA case panel for all work items (Jira admin, once, optional)
- **Why:** a Forge issue panel is added per work item by its button. Admins can choose "Show for all work items" so agents never have to add it. Without it, each case still shows its state in the "CRA status" field in the work item's details, and "CRA next deadline" once a clock runs.
- **Steps:**
  1. Open CRA-5.
  2. Click the CRA case button under the summary (the shield-and-clock icon).
  3. In the panel's "..." menu, choose "Show for all work items".
- `scripts/demo-reset.sh` recreates the projects, so check the panel after each reset. After the 14:01 UTC reset, CRA-5 shows the CRA case button and the panel opens from it; it was left unclicked so the film starts from a clean work item (the film's take scripts click it).

## 4. A clean install on a second site (P0-2 of REVIEW-FINAL.md): not done, gap logged
- **What is missing:** a judge's path on a site that never had CRA Desk: install production with the distribution link, then walk `submission/JUDGE-INSTALL.md` exactly.
- **Why it was not done:** there is one demo site for this account, and provisioning or deactivating sites is not allowed. The demo site cannot be made new: it has had CRA Desk all day, so a site that never had it was not available.
- **What was verified instead, on 21 Dec 2026:**
  - The fresh-install path on the development environment this morning: uninstall, reinstall, Set up, Load demo product line (`submission/proof/demo-reset-2026-12-21.txt`), then the full journey 10/10 PASS.
  - Three keep-install resets with the final code (08:25, 08:29 and 08:36 UTC): projects and the Assets schema deleted and created again by Set up, five cases opened each time, with the same keys as JUDGE-INSTALL.md.
  - The full journey on the final code: 10/10 PASS in 63 s (`submission/proof/golden-journey-2026-12-21-v5.27.txt`).
  - **The production installation, walked by hand in the browser (13:32–14:05 UTC):** Set up and Load demo product line on the admin page, a customer's report (processed by the report-created trigger), the panel steps on CRA-6 and CRA-5, the Rovo drafts, closing CRA-1, and releasing Branch Router 3.1 in Jira (processed by the fix-released trigger). Every step worked; `submission/proof/production-walk-2026-12-21.txt`. This was also the check for the `ignoreSelf` trap: no path is lost (DECISIONS.md).
- **Exact human steps to close the gap (about 15 minutes):**
  1. Take a site with Jira Service Management Standard, Premium or Enterprise and Rovo that has never had CRA Desk, for example a teammate's Forge demo site.
  2. Install CRA Desk with the production distribution link (developer console › CRA Desk › Distribution). Accept the scopes.
  3. Follow `submission/JUDGE-INSTALL.md` from the top, word for word: Set up, Load demo product line, the five checks, the Rovo prompts, and the MCP section with entry 1 above for that site.
  4. Note any step whose words do not match the screen, and anything that fails, in `DONE.md`.
  5. Uninstall from that site afterwards if it is someone else's.

## 5. Remove the test-harness key from production before judging: done
- **What:** production carried the encrypted variable `CRA_HARNESS_KEY` from 13:33 UTC on 21 Dec, so that `scripts/demo-reset.sh --yes` could reset the demo site between film takes without uninstalling. A variable covers every installation of its environment, so judges' installations would have carried it too.
- **Done, 21 Dec:** removed at 16:02 UTC and deployed (production 2.6.0, no variables); the harness then answered 404 even with the old key. For the final reset of the demo site (16:55–17:00 UTC) the key was set again for a few minutes, `scripts/demo-reset.sh --yes` ran, and the key was removed again and production redeployed. Production now has no variables and the harness answers 404 (STATUS.md).
- **From now on:** reset the production installation with `scripts/demo-reset.sh --yes --reinstall`, which uninstalls, installs again and prints the browser steps (USAGE-E2E.md section 7). The keep-install reset works only where the key exists (development).

## 6. Demo video, install link, Devpost
- **Why human:** uploading, publishing and submitting are outward-facing steps reserved for the user.
- **Prepared:**
  - the submission kit in `submission/`: judge install steps, Devpost text, the 3-minute script, architecture and flow diagrams;
  - the gallery in `submission/gallery/`: seven cropped real frames with captions, no account names (image 7 is the MCP transcript on the production installation);
  - proof of the real Rovo and MCP runs in `submission/proof/`.
- **Still human:** the production distribution link for the Devpost "Install link", the film upload, and the Devpost form.

## Marketplace listing (account owner)
- **Status (22 Dec, 00:50 UTC):** not submitted. The paid copy, texts, images and answers are ready (`submission/marketplace/`), and sharing is on for the listed copy.
- **Owner, screen 1:** developer console, space "thexplorers42" (`a46cc4a7-f595-4dad-ace4-fa2c30022504`), "Complete your Developer Space setup": add the admin and billing admin. The Marketplace vendor belongs to this space; our app is in "codegeist" and can only be transferred by an admin of both.
- **Owner, screen 2:** marketplace.atlassian.com/manage/vendors/350686116/addons, "Verify your identity": the 8-digit code Atlassian emails.
- **Owner, later:** any agreement, bank or tax details, and Atlassian's identity check.
- **Then:** transfer the listed copy, submit at marketplace.atlassian.com/manage/apps/create with LISTING.md, and put the ticket link in README, DEVPOST, DEVPOST-SHORT, SUBMIT-PACK and LISTING.md.
