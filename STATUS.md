# STATUS: cra-desk

**Phase:** done (DONE.md). The human steps are listed there and in BLOCKERS.md. Phases 5 to 8 are done and verified on the demo site. Since then: a UI pass with a local Atlaskit preview, a real-browser pass in the shared signed-in Safari window (fixes listed in DECISIONS.md and DONE.md), Mermaid diagrams in the README and the Devpost text, and a faster demo reset that keeps the MCP setting.

**Verified on the demo site (development environment, app version 5.23.0; the golden journey last ran in full on 5.20.0, and steps 1–5 on 5.22.0):**
- **Fresh install** (`scripts/demo-reset.sh --reinstall`, 21 Dec 04:13–04:18 UTC): uninstall, delete CRA/CRA2/CRAD after an ownership check, reinstall, setup, demo load. 3 products, 7 firmware versions, 1,896 exploited CVEs read, 178 since 2026-09-11, 5 cases opened. The check took 8 s from reading the lists to the fifth case.
- **Golden journey** (`scripts/golden-journey.sh`): all 10 steps PASS with no errors or warnings in `forge logs`, four times today: 04:05 on the fresh install (46 s), 04:53 on 5.15.0, 05:12 on 5.19.0 after the keep-install reset (52 s), and 05:31 on the final code, 5.20.0 (50 s). `--stop-after N` stops after a step, to look at a state in between. The steps:
  1. The case for CVE-2026-52910 is open: 4 of 6 shipped versions affected.
  2. A demo customer's report is suggested as evidence.
  3. The evidence is linked and the decisions recorded.
  4. The fix is planned (CRA2 version and task).
  5. Awareness is recorded (24 h / 72 h clocks).
  6. 18 early-warning fields are drafted with none missing; the agent actions draft and save v21.
  7. The early warning is recorded (ref DEMO-EW-0001).
  8. The release gate passes Branch Router 3.1, and the Jira release starts the final-report clock (14 days).
  9. A reminder is sent; the overview and list-deadlines show the 2 open stages.
  10. A not-affected case is confirmed and closed (Done / Done).
- **Demo reset that keeps the installation** (`scripts/demo-reset.sh`, five runs from 05:10 to 05:33 UTC): clears the app's storage through the harness instead of uninstalling, so an admin's MCP tools setting stays. Same 5 cases as the fresh install, in 75–95 s.
- **Tests:** 80 pass (`cd app && npm test`): engine, drafts, ADF, fix plan, and the UI render smoke test (70 + 70 + 33 + 6 buttons clicked, including a case whose final report waits for the fix), plus the awareness dialog the first time and for another product.
- **Lint:** `forge lint` reports no issues on the final code (06:08 UTC).
- **Production:** 2.3.0 deployed at 06:22 UTC with the same code as development 5.23.0; not installed anywhere. Sharing the install link is a human step.

**Current demo site state (keep for the film):** fresh after `scripts/demo-reset.sh` at 06:12 UTC.
- CRA-1 to CRA-5 are open and need assessment. No clock is running, CRA2 has no tasks, and there is no customer report yet; the film raises it live.
- The MCP tools are off until an admin enables them (BLOCKERS.md 1). Resets no longer turn them off.

**UI check:**
- Local: `node scripts/preview/render.mjs && node scripts/preview/shoot.mjs` draws all 31 screens and dialogs with the real Atlaskit components from real resolver output (`app/test/fixtures/ui/`, captured 04:56 UTC after a journey, and at 05:26 UTC while the final report waited for the fix). All were looked over; the fixes are in DECISIONS.md.
- Live: done in the shared signed-in Safari window, 05:40–06:12 UTC (DONE.md, "Real-browser pass"). It found and fixed: the admin page missing from Jira settings (now Settings › Marketplace apps › CRA Desk), the awareness dialog offering a product whose clocks already ran, and date pickers in the browser's US format. JSM's default SLAs on cases are documented for judges and the film. Screenshots are in `.dev/browser/` (git-ignored).
- `node scripts/preview/site-shots.mjs` still takes the live screens from a signed-in Chrome profile.

**Submission kit (`submission/`):**
- [x] DEMO-SCRIPT.md: story brief, beats and shots, recording runbook, disclosures.
- [x] README.md (repo root of the app)
- [x] JUDGE-INSTALL.md
- [x] DEVPOST.md (category and both bonus write-ups)
- [x] ARCHITECTURE.md + architecture.svg/png
- [x] Diagrams (`submission/diagrams/`): user flow under the README pitch, architecture in "How it works", the same in DEVPOST.md, and an agent sequence diagram. Mermaid, checked with mermaid-cli 12.2.
- [x] Open-source agent skill for third-party MCP clients (`submission/skills/cra-desk-release-gate/SKILL.md`)
- [x] proof/ (golden journeys, their forge logs, both kinds of demo reset)
- [x] DONE.md

**Dev tools:**
- `scripts/harness.sh <op>`: the test harness. Its ops include status, panel, action, overview, reminders, queue-ping and wipe-storage.
- `scripts/job.sh <type>`: starts a job and waits for it.
- `scripts/golden-journey.sh`: the end-to-end check. It changes the demo state, so run `scripts/demo-reset.sh` after it.
- `scripts/demo-reset.sh [--reinstall]`: back to the fresh demo state.
- `scripts/capture-ui-fixtures.sh CRA-5 CRA-6 CRA-1` (after a journey), `--assess CRA-5` (on a fresh state), `--affected CRA-5` (after `golden-journey.sh --stop-after 4`) and `--waiting CRA-5` (after `--stop-after 7`): recapture the UI fixtures.
- `scripts/preview/`: the local Atlaskit preview and the live screenshot script (dev only).
- Keys and URLs are in `.secrets/` (git-ignored, never printed).

**Buddy watch:**
- MCL (shi) resumed itself at the 04:40 UTC reset. Checked at 05:21 and 06:25 UTC: running, no action needed.
- CRA is ending its turn now (coordinator, to free account capacity). Rotation is shi → yog → mon → sau; vik is not used.

_Last updated: 2026-12-21 06:30 UTC_
