# DONE: cra-desk

CRA Desk is built, deployed and verified on the demo site, including a pass over its real screens in a signed-in browser, a real Rovo chat and a real MCP client signed in with OAuth. The submission kit is drafted, with diagrams, a gallery of real frames and the proof files. The final judge review (REVIEW-FINAL.md) was worked through on 21 Dec; what changed is in "Final review pass" below. What is left needs a person: the film, the install link, the Devpost form, and a clean install on a second site. Those steps are listed at the end.

## Definition of done (SHARED-BRIEF §7)

| Item | State | Proof |
|---|---|---|
| A fresh install runs the golden journey without errors | **Done** | `submission/proof/golden-journey-2026-12-21.txt`: all 10 steps PASS in 46 s on the fresh install. `submission/proof/forge-logs-golden-journey-2026-12-21.txt` has no errors or warnings. The fresh install itself is `submission/proof/demo-reset-2026-12-21.txt`. After the faster reset that keeps the installation (`demo-reset-keep-install-2026-12-21.txt`): `golden-journey-2026-12-21-v5.19.txt`, 10/10 PASS in 52 s. On development 5.20.0: `golden-journey-2026-12-21-v5.20.txt`, 10/10 PASS in 50 s. On the final code (development 5.27.0, which production 2.5.0 runs with one comment changed), with the access check enforced: `golden-journey-2026-12-21-v5.27.txt`, 10/10 PASS in 63 s, with 0 errors in `forge-logs-golden-journey-2026-12-21-v5.27.txt`. On the production installation the whole path was walked by hand in the browser (`production-walk-2026-12-21.txt`). A fresh install on a second site is still to do (BLOCKERS.md 4). |
| `forge lint` clean | **Done** | "No issues found" on the final code (21 Dec 2026, 08:27 UTC, before the development 5.27.0 and production deploys, and again at 14:08 UTC). |
| Every bonus target demonstrably works | **Done, with real clients** | **MCP:** a real MCP client signed in with OAuth 2.1 called all six tools through `https://mcp.atlassian.com/forge/8b82e05d-…` (07:00–07:06 UTC, and again at 08:31 and 08:39 after resets), including `release-gate` with a full 17 KB SBOM: `submission/proof/forge-logs-mcp-client-2026-12-21.txt`, `mcp-client-answers-2026-12-21.json`, `mcp-release-gate-transcript-2026-12-21.txt`. **Agents:** a real Rovo chat with the CRA Desk analyst explained CRA-5 with sources and saved three drafts after Rovo's confirmation card: `submission/proof/rovo-chat-2026-12-21.md`. Every call arrived with the person in `context.principal` and passed the access check. |
| UI pass complete | **Done, in the real Jira as well** | A real-browser pass in the signed-in Safari window (05:40–06:12 UTC; see "Real-browser pass" below) found and fixed three things: the admin page was not listed in Jira settings, the awareness dialog offered a product whose clocks already ran, and the date pickers followed the browser's US format. Before that, the UI Kit components and wording were reviewed. The render smoke test clicks every button (70 on a case whose clocks run, 70 while the final report waits for the fix, 33 on a new case, 6 on the admin page), from fixtures captured from the real backend, with no console errors. Every screen and dialog (31) was also drawn locally with the real Atlaskit components from that real resolver output and looked over: that found and fixed truncated state labels, names broken letter by letter in narrow columns, stretched lozenges and buttons, a raw timestamp in the history, a sample date in an empty date field, a repeated page title, a plan-fix dialog that suggested the wrong firmware and kernel, and a waiting final report whose "Record it when it is" sat next to the wrong Record button. `node scripts/preview/site-shots.mjs` takes the same screens from a signed-in Chrome profile. |
| Submission kit drafted | **Done** | `README.md` (with a user-flow diagram under the pitch and an architecture diagram in "How it works") and, in `submission/`: `JUDGE-INSTALL.md`, `DEVPOST.md` (the same diagrams, and an agent sequence diagram), `DEMO-SCRIPT.md`, `ARCHITECTURE.md`, `architecture.svg`/`.png`, `diagrams/` (Mermaid sources with SVG and PNG copies), `skills/cra-desk-release-gate/SKILL.md`, `gallery/` (seven captioned images: six cropped real frames and a real MCP run) and `proof/`. Every Mermaid block renders with mermaid-cli 12.2 without errors. |

## What was built

A Forge app for Jira Service Management. Every night it checks newly exploited vulnerabilities (CISA KEV, ENISA EUVD) against each shipped firmware version's SBOM in Assets, and opens a case with a verdict per version and the evidence. When a person records awareness of exploitation in their product, it:
- runs the CRA Article 14 clocks;
- drafts the SRP fields (the Rovo agent drafts the narrative ones);
- starts the final-report clock when the fix is released in Jira.

Build agents can ask its MCP release gate whether firmware may ship.

The pieces:
- Modules: admin page, queue page, issue panel, 2 custom fields, 2 scheduled triggers, 2 event triggers, a queue consumer, a Rovo agent with a skill and 8 actions, and `rovo:mcp` with 6 tools.
- Real data: live exploited lists, CVE records and NVD, and real OpenWrt SBOMs for a fictional maker.
- Rules kept:
  - People confirm every consequential step.
  - Every AI draft shows its source and can be edited and reverted.
  - Nothing claims compliance or submits to ENISA.

## Commands run and results (21 Dec 2026, UTC)

| When | Command | Result |
|---|---|---|
| 04:05 | `cd app && npm test` | 71 pass, 0 fail |
| 04:05 | `scripts/golden-journey.sh` | 10/10 PASS in 46 s. CRA-5: 4 of 6 shipped versions affected. CRA-7 suggested and linked. CRA2-1 planned. Early warning due +24 h. 18 EW fields, none missing. v21 saved as an agent draft. EW recorded (DEMO-EW-0001). Release gate PASS for Branch Router 3.1. Version released, final report due +14 days. 1 reminder. CRA-1 closed Done/Done. |
| 04:07 | `scripts/forge.sh logs … \| grep -E "^(ERROR\|WARN)"` | none |
| 04:08 | `scripts/forge.sh lint` | No issues found |
| 04:08, 04:16 | `scripts/forge.sh deploy -e development` | 5.13.0, 5.14.0 deployed |
| 04:13–04:18 | `scripts/demo-reset.sh --yes` | Ownership checked, uninstalled, deleted, reinstalled, set up, demo loaded: 1,896 exploited CVEs read, 178 since 2026-09-11, 5 cases. The check took 8 s from reading the lists to the fifth case. |
| 04:32 | `scripts/forge.sh lint` and `npm test` | No issues found; 71 pass, 0 fail |
| 04:31 | `scripts/forge.sh deploy -e production` | Production version 2.0.0 deployed, ready for an installation link. It is not installed anywhere. |
| 04:53 | deploy development, `scripts/golden-journey.sh` | 5.15.0 (UI fixes from the local preview); 10/10 PASS, forge logs 0 errors. |
| 05:05–05:10 | deploy development | 5.16.0 to 5.19.0: wording of the "waiting for" lines; the storage reset in the development harness. |
| 05:10–05:12 | `scripts/demo-reset.sh --yes` (keeps the installation) | Ownership checked, storage cleared, CRA/CRA2/CRAD deleted, set up, demo loaded: the same 5 cases as the fresh install, in 95 s. |
| 05:12–05:13 | `scripts/golden-journey.sh` | 10/10 PASS in 52 s on that state; forge logs 05:10–05:13: 0 errors or warnings. |
| 05:14–05:15 | `scripts/demo-reset.sh --yes` | Back to the film's starting state (30 stored keys cleared, 5 cases, all need assessment). |
| 05:20 | `scripts/forge.sh deploy -e production` | Production 2.1.0: the same code as development 5.19.0. Not installed anywhere. |
| 05:21–05:28 | `scripts/golden-journey.sh --stop-after 7`, `scripts/capture-ui-fixtures.sh --waiting CRA-5`, `scripts/demo-reset.sh` (twice, around a deploy of 5.20.0) | Fixtures of a case whose final report waits for the fix; the wording fix for that state (DECISIONS.md); back to the film state. |
| 05:28, 05:34 | `npm test`; `scripts/forge.sh lint` | 78 pass, 0 fail; no issues found |
| 05:31 | `scripts/forge.sh deploy -e production` | Production 2.2.0: the same code as development 5.20.0. Not installed anywhere. |
| 05:31–05:32 | `scripts/golden-journey.sh` on 5.20.0 | 10/10 PASS in 50 s; forge logs: 0 errors or warnings. |
| 05:32–05:33 | `scripts/demo-reset.sh --yes` | Back to the film's starting state: CRA-1 to CRA-5 need assessment. |
| 05:38–05:40 | `npm test`; deploy development; `scripts/demo-reset.sh --yes` | 79 pass; 5.21.0 (the awareness dialog fix); back to the film state. |
| 05:40–06:12 | Real-browser pass with `apps/tools/look`, `js` and `shot` in the shared Safari window | See "Real-browser pass" below. Screenshots in `.dev/browser/` (git-ignored). |
| 05:53 | `scripts/forge.sh lint`, `npm test`, deploy development | No issues; 79 pass; 5.22.0 (the admin page listed in Jira settings). |
| 05:58 | `scripts/golden-journey.sh --stop-after 5` | Steps 1–5 PASS in 29 s, so that Branch Router's clocks run for the awareness check. |
| 06:08 | `scripts/forge.sh lint`, `npm test`, deploy development | No issues; 79 pass; 5.23.0 (date and time pickers in the app's format). |
| 06:10–06:12 | `scripts/demo-reset.sh --yes` | Back to the film state: 30 stored keys cleared, 5 cases opened, all need assessment. |
| 06:14–06:20 | mermaid-cli 12.2 on `submission/diagrams/*.mmd`, README.md, DEVPOST.md and ARCHITECTURE.md | 3 diagrams, 6 embedded blocks, all rendered without errors. |
| 06:22 | `scripts/forge.sh deploy -e production` | Production 2.3.0: the same code as development 5.23.0. Not installed anywhere. |
| 06:23 | `npm test` | 80 pass, 0 fail (a test for the first awareness dialog was added). |

Earlier in the build (STATUS.md history and DECISIONS.md):
- A first fresh-install test.
- Every panel flow on the old install.
- Live checks of check-exposure against the NVD/CVE egress, find-cases, get-case and list-deadlines.

## Real-browser pass (21 Dec 2026, 05:40–06:12 UTC)

In the shared, signed-in Safari window, driven only through `apps/tools` (the window was never brought to the front). Every flow opened its page first, because other threads use the same window between flows.

| Screen | What it looked like | Action |
|---|---|---|
| CRA-5 issue view | The **CRA case** button sits under the summary next to the other apps' buttons; the panel opens natively with the tabs, "Needs assessment" and "4 versions to decide". The Exposure table, Fix tab (the right primary button per product) and History (times in CET) read well. | None |
| CRA overview queue page | Due next, cases and firmware read well; the title is shown once. | None |
| Admin page | Renders well from Get started and Configure, but Jira lists it nowhere: the sidebar's Apps list did not have it, `/jira/settings/apps/<app>/<env>` was a 404, and "Manage apps" now points to admin.atlassian.com. The docs said "Apps › CRA Desk", which did not exist. | **Fixed (5.22.0):** a second admin page module. CRA Desk is now under Settings › Marketplace apps › Apps and loads its data there. README, JUDGE-INSTALL and `site-shots.mjs` use the real routes. |
| Awareness for another product (after journey step 5) | Before 5.21.0 the dialog preselected Branch Router, whose clocks already ran, and prefilled the basis from its report; confirming would fail. | **Fixed (5.21.0)** and checked live: Branch Router is "(clocks already running)" and cannot be chosen, nothing is preselected, the basis is empty. |
| Date and time pickers | "12/21/2026" and "7:01 AM" from the browser's locale, above "due 22 Dec 2026 at 07:01 CET". | **Fixed (5.23.0)** and checked live: "21 Dec 2026" and "07:10". |
| Case view, right column | JSM's default SLAs ("Time to first response within 1h", "Time to resolution within 24h") show on every case. Not CRA clocks, but "24h" invites confusion on camera. | Documented: JUDGE-INSTALL step 3 and the film runbook say how to remove them (Space settings › SLAs). |

Before and after screenshots are in `.dev/browser/` (`before-*.png`, `after-*.png`). They are git-ignored and not for the submission, because they show other apps' entries and the account's avatar.

## Final review pass (REVIEW-FINAL.md, 21 Dec 2026, 06:40–09:00 UTC)

| Item | State | What changed |
|---|---|---|
| P0-1 Real Rovo chat and MCP client runs, with `forge logs` | **Done** | MCP: the coordinator enabled the tools and signed in an MCP client with OAuth; every tool answered (proof files above). Rovo: the analyst agent explained CRA-5 with sources, then drafted v21, v24 and v25 and saved them after Rovo's "Please review" card was confirmed. All calls show `caller from principal`. |
| P0-2 Clean install on a second site | **Gap, logged** | One site only, and uninstalling here would turn off the MCP setting. Verified instead: the reinstall path this morning, three keep-install resets and the full journey on the final code. Exact human steps: BLOCKERS.md 4. |
| P0-3 A judge path that survives live feeds | **Done** | JUDGE-INSTALL.md names cases by CVE, with keys and counts "on 21 Dec 2026"; no promise of PASS. Cases open oldest listing first (same day: highest CVE ID first), so later listings never take an earlier key; the keys held in the last two of today's three resets, after the tie-break fix. Set up checks for Assets first and says which JSM plans include it, creating nothing otherwise. The JSM plan is in README, JUDGE-INSTALL and DEVPOST. |
| P0-4 Film | Skipped | The coordinator handles the film. |
| P1-5 Gate with a full SBOM; CI or agent | **Done** | The gate answered a 17 KB OpenWrt SBOM over real MCP in under a second (PASS, 1.2 KB answer). The wording is now "a build engineer's agent", because Forge MCP signs in a person; an unattended pipeline is in "What's next". With an SBOM, `product` names the build in the answer. |
| P1-6 Tighter Exposure tab | **Done** | A summary line, the shared code-presence reason once, short verdicts with the rule on hover, "Suggested: affected" with the reasoning on hover. |
| P1-7 First-run friction | **Done** | Set up's message explains JSM's SLAs and where to remove them; the admin overview says where the panel is. The "CRA status" field already shows the state in the work item's details (seen in the browser), so no issue context module. |
| P1-8 Gallery | **Done** | `submission/gallery/`: CRA-5 and CRA-1 Exposure tabs, the Rovo answer and its confirmation card, the Notifications tab, the CRA overview, and the MCP gate run. Cropped: no names, avatar, other apps, SLA panel or cookie banner. |
| P1-9 Difference from CRA trackers; code presence near the twist | **Done** | Two sentences in DEVPOST's Inspiration. In the film, beat 5 now says "the code is built in: core networking" over the Exposure tab, about ten seconds after the twist; every beat stays under 125 words a minute. |
| P2-10 Reframing line under the README title | **Done** | "The list starts the investigation; you start the clock." |
| P2-11 Stale counts | **Done** | 90 tests everywhere; the 156 (research run) and 178 (demo window) counts are labelled; the unbuilt "Replay demo signal" is gone from JUDGING-PLAN.md. |
| P2-12 Stopwatch "before" number | Skipped | Not measured, so not claimed. |
| P2-13 Harness web trigger in production | Kept | It answers 404 without its key (DECISIONS.md). Production carries the key for the film's resets until BLOCKERS.md 5 removes it. |
| Also | **Done** | Agent and MCP answers now follow the caller's Jira permissions (DECISIONS.md); a JSM customer and a call without a person are refused (`submission/proof/access-check-2026-12-21.txt`). |

Commands run in this pass (UTC):

| When | Command | Result |
|---|---|---|
| about 06:45–07:05 | `scripts/forge.sh deploy -e development` (5.24.0, 5.25.0, 5.26.0) | The access check, first logging only, then enforced; the gate's product label. |
| 07:00–07:06 | MCP client (`apps/tools/mcp-client`) against the Forge MCP endpoint | All six tools answered; `caller from principal` on every call. |
| 07:07 | `scripts/harness.sh action` as a JSM customer, without an account, and as the admin | Refused, refused, allowed (`access-check-2026-12-21.txt`). |
| 07:33–07:39 | Rovo chat in the shared browser; `scripts/golden-journey.sh --stop-after 5` before the drafting run | The explanation, then three drafts saved after confirmation; journey steps 1–5 PASS. |
| 07:40–08:20 | `apps/tools/with-browser` captures, batched | The frames for the gallery. |
| 08:25 | `scripts/demo-reset.sh --yes` | Five cases, but CRA-1 and CRA-2 swapped against the docs (the KEV-file tie-break), so the tie-break changed. |
| 08:27 | `npm test`, `forge lint`, deploy development 5.27.0 | 90 pass; no issues; deployed. |
| 08:29 | `scripts/demo-reset.sh --yes` | Five cases with the documented keys (CRA-1 is CVE-2026-53266, CRA-5 is CVE-2026-52910). |
| 08:31 | MCP client: find-cases, release-gate (full SBOM), release-gate (3.0) | 5 cases; PASS; FAIL with three CVEs. The MCP setting survived the reset. |
| 08:32–08:33 | `scripts/golden-journey.sh` | 10/10 PASS in 63 s, no errors or warnings. |
| about 08:35 | `scripts/forge.sh deploy -e production` | Production 2.4.0, the same code as development 5.27.0. No variables in production then. |
| 08:36 | `scripts/demo-reset.sh --yes` | Back to the film's starting state. The first check: lists to fifth case in under 7 s (`demo-load-steps-2026-12-21.txt`). |
| 08:38–08:39 | Browser captures of the fresh Exposure tabs; the MCP transcript for gallery image 7 | Clean frames; PASS and FAIL. |

## Production walk and the `ignoreSelf` check (21 Dec 2026, 13:32–14:05 UTC)

The SHARED-BRIEF warned that a trigger with `ignoreSelf: true` drops events the app causes itself, and that only a hand walk of the production install shows it. CRA Desk's `report-created` trigger uses it. The demo site already ran the production installation (the coordinator switched it at 11:16 UTC), so every path where CRA Desk creates or changes a work item was walked there by hand in the browser. Proof: `submission/proof/production-walk-2026-12-21.txt` (steps, `forge logs`, Jira REST before and after).

| Path | Who causes the event | Trigger involved | Result on production |
|---|---|---|---|
| Set up, then Load demo product line (admin page, by hand) | CRA Desk creates CRA-1 to CRA-5 | `report-created` skips them, as intended: it handles customers' reports, not cases | Five cases with the documented keys; nothing needed the trigger |
| A customer's report (CRA-6) | A person (raised on behalf of demo customer 1, as in the film) | `report-created` | Processed: "suggested as evidence for CRA-5" |
| Link as evidence, Record these decisions, Record awareness, Plan fix (CRA2-1 and version Branch Router 3.1) | CRA Desk | None: each action writes its result directly | All worked; clocks started; CRA2-1 created |
| Rovo drafts (get-case, draft-srp-fields, save-field-draft x3) | CRA Desk, for the person in Rovo | None | Saved, each call "caller from principal" |
| Close case on CRA-1 (a status move) | CRA Desk | None: CRA Desk has no trigger for status changes | Done, resolution Done, CRA status Closed |
| Release Branch Router 3.1 in Jira | A person | `fix-released` (no `ignoreSelf` filter) | Processed: "final report clock started" |

- **Result:** no path is lost to `ignoreSelf`; no code change was needed (DECISIONS.md).
- **MCP on production:** `apps/tools/mcp-enable "CRA Desk"` reported "MCP tools Enabled" (13:57 UTC). The MCP client lists the six tools with production names, and the release gate gave the same PASS and FAIL as on development. Gallery image 7 and its transcript are now this production run.
- **Forge LLM quota:** CRA Desk makes no Forge LLM calls (no `@forge/llm`, no LLM module), so one judge run makes 0 and there is no billing step. JUDGE-INSTALL's Rovo section has five chat turns; Rovo runs them with its own model, outside the app's Forge LLM quota.
- **To make the reset work on production** without uninstalling (which would turn the MCP switch off), the test-harness key was set in production and production deployed as 2.5.0 (13:33 UTC). The scripts now follow `.secrets/forge-env` (now `production`). The key must be removed once the film is final: BLOCKERS.md 5.
- **Left in the film's starting state:** `scripts/demo-reset.sh --yes` at 13:59–14:01 UTC; Jira REST then showed CRA-1 to CRA-5 open, "Needs assessment", no deadline, no links, and no CRA2 work items. The CRA case button is on CRA-5, unclicked.

| When (UTC) | Command | Result |
|---|---|---|
| 13:32 | `scripts/forge.sh variables set -e production --encrypt CRA_HARNESS_KEY`, then deploy production | 2.5.0 |
| 13:38–13:39 | `forge webtrigger create` (production), `scripts/harness.sh status`, `wipe-storage` | Harness answers on production; 29 keys deleted |
| 13:39–14:00 | The hand walk above, in the shared browser | Every step worked |
| 13:57 | `apps/tools/mcp-enable "CRA Desk"`; MCP client `list` and two `release-gate` calls | Enabled; six tools; PASS, FAIL |
| 13:59–14:01 | `scripts/demo-reset.sh --yes` | The film's starting state |
| 14:08 | `npm test`, `scripts/forge.sh lint` | 90 pass; no issues |

## Current demo site state

Fresh (reset at 14:01 UTC on 21 Dec, on the production installation), kept for the film:
- CRA-1 to CRA-5 are open and need assessment, with the keys in JUDGE-INSTALL.md. No clock is running and CRA2 has no tasks.
- The two demo customers exist in the CRA service desk. No customer report has been raised yet; the film raises it live.
- The production app (2.5.0) is installed and its MCP tools are enabled. `scripts/demo-reset.sh` keeps the installation, so they stay enabled; do not run `--reinstall`.
- Production has the test-harness key, which the reset needs, until BLOCKERS.md 5 removes it after the film.
- JSM's default SLAs are still on the CRA project; remove them before recording if wanted (DEMO-SCRIPT runbook, step 4).

## Human steps left (in order)

1. **Show the CRA case panel for all work items** on CRA-5 (BLOCKERS.md 3). Optionally remove JSM's default SLAs from the CRA project (DEMO-SCRIPT runbook, step 4).
2. **Record the film** by following `submission/DEMO-SCRIPT.md` (runbook takes 1–10). Takes 6 and 8 are the Rovo chat and the MCP gate; both have run for real already (`submission/proof/`). Then:
   - choose the voice and music, edit to under 3:00, and write `AUDIT.md` with the disclosures;
   - do the stranger test;
   - upload to YouTube (public or unlisted), using the upload description in DEMO-SCRIPT.md.
3. **Share the installation link.** In the developer console (Forge app CRA Desk, then Distribution), enable sharing and copy the link into `submission/JUDGE-INSTALL.md` and `submission/DEVPOST.md`. Production 2.5.0 is deployed with the final code; first remove the test-harness key from production (BLOCKERS.md 5). After any later code change, run `scripts/forge.sh deploy -e production --non-interactive` again.
4. **A clean install on a second site** with that link, walking `submission/JUDGE-INSTALL.md` word for word (BLOCKERS.md 4).
5. **Repository.** If the repo is to be public: create the remote and push, choose a licence for the code (the two agent skills are already MIT), and link it in DEVPOST.md. Earlier commits contain this Mac's local paths in the scripts; the current tree does not.
6. **Devpost form:**
   - paste `submission/DEVPOST.md` (category: Apps for Specialized Industries; bonus prizes: Best app with Atlassian MCP first, then Best Agents);
   - upload the gallery in `submission/gallery/` in order, with its captions;
   - add the video and install links;
   - review the AI-assistance paragraph;
   - submit before **2026-12-22 20:00 UTC**.
7. **No Marketplace submission** (not allowed by the build rules).

To start over at any point, run `scripts/demo-reset.sh` (about 2 minutes), then check step 1. The MCP tools stay enabled because the reset keeps the installation; only `scripts/demo-reset.sh --reinstall` (the true fresh-install test, about 5 minutes) turns them off.
