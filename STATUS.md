# STATUS: cra-desk

**Phase:** done (DONE.md). The human steps are listed there and in BLOCKERS.md. Earlier: 8 (submission kit). Phases 5 and 6 are done and verified on the demo site. Phase 7 (UI pass) is done in code and covered by the render smoke test; the visual check in a browser is a human step (BLOCKERS.md 4).

**Verified on the demo site (development environment, app version 5.14.0):**
- **Fresh install** (`scripts/demo-reset.sh`, 21 Dec 04:13–04:18 UTC): uninstall, delete CRA/CRA2/CRAD after an ownership check, reinstall, setup, demo load. 3 products, 7 firmware versions, 1,896 exploited CVEs read, 178 since 2026-09-11, 5 cases opened. The check took 8 s from reading the lists to the fifth case.
- **Golden journey** (`scripts/golden-journey.sh`, 21 Dec 04:05 UTC, on the earlier fresh install): all 10 steps PASS in 46 s, with no errors or warnings in `forge logs`. The steps:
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
- **Tests:** 71 pass (`cd app && npm test`): engine, drafts, ADF, and the UI render smoke test with 76 + 6 click paths.
- **Lint:** `forge lint` reports no issues.

**Current demo site state (keep for the film):** fresh after `scripts/demo-reset.sh` at 04:18 UTC.
- CRA-1 to CRA-5 are open and need assessment. There is no customer report yet; the film raises it live.
- MCP tools must be enabled again by an admin (BLOCKERS.md 1).

**Submission kit (`submission/`):**
- [x] DEMO-SCRIPT.md: story brief, beats and shots, recording runbook, disclosures.
- [x] README.md (repo root of the app)
- [x] JUDGE-INSTALL.md
- [x] DEVPOST.md (category and both bonus write-ups)
- [x] ARCHITECTURE.md + architecture.svg/png
- [x] Open-source agent skill for third-party MCP clients (`submission/skills/cra-desk-release-gate/SKILL.md`)
- [x] proof/ (golden journey, its forge logs, demo reset)
- [x] DONE.md
- Production deployed (2.0.0); sharing the install link is a human step.

**Dev tools:**
- `scripts/harness.sh <op>`: the test harness. Its ops include status, panel, action, overview, reminders and queue-ping.
- `scripts/job.sh <type>`: starts a job and waits for it.
- `scripts/golden-journey.sh`: the end-to-end check.
- `scripts/demo-reset.sh`: back to the fresh demo state.
- Keys and URLs are in `.secrets/` (git-ignored, never printed).

**Buddy watch:**
- MCL (shi) resumed itself at the 04:40 UTC reset and is running. No action was needed.
- Next check about 05:25 UTC.

**Now (optional polish):** a local Atlaskit preview of the three screens, from real backend answers. It follows the coordinator's 04:10 note: the agent browser cannot open the demo site yet. With it I can look at the screens and fix what looks off. Next comes a one-command screenshot script for the real site, for when the browser is signed in.

_Last updated: 2026-12-21 04:41 UTC_
