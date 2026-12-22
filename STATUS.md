# STATUS: cra-desk

**DONE** (22 Dec 2026, 01:52 UTC, production 2.24.0): Early Warning. 111 tests pass. New: "Answer the customer" (a public reply that a person sends) and a mention of the primary representative on new cases, both checked on production. The Marketplace copy (2.3.0, in review) does not have these two yet. UI polish passed on production in light mode; dark mode was not checked. Demo site reset to its starting state; the test-harness key is removed (harness answers 404). Rovo and MCP were re-run on production (`submission/proof/`).

**Still open, owner only:** the Marketplace listing is submitted and pending approval ([ECOHELP-201245](https://ecosystem.atlassian.net/browse/ECOHELP-201245)); the payout details and the Privacy & Security answers are in BLOCKERS.md. The film is the owner's to record from `submission/SHOOT-SCRIPT.md`. Older entries below keep the old name.

**Phase:** done (DONE.md). The final judge review (REVIEW-FINAL.md) was worked through on 21 Dec, 06:40–09:00 UTC: DONE.md, "Final review pass". The human steps are listed there and in BLOCKERS.md. Phases 5 to 8 are done and verified on the demo site. Since then: a UI pass with a local Atlaskit preview, a real-browser pass in the shared signed-in Safari window (fixes listed in DECISIONS.md and DONE.md), Mermaid diagrams in the README and the Devpost text, and a faster demo reset that keeps the MCP setting. On 21 Dec, 13:32–14:05 UTC, the **production** installation was walked by hand for the `ignoreSelf` check (DONE.md, "Production walk").

**Verified on the demo site (development 5.27.0 until 11:16 UTC; since then the production installation, 2.5.0 since 13:33 UTC, which differs from 5.27.0 only in a code comment):**
- **Golden journey** (`scripts/golden-journey.sh`): 10/10 PASS in 63 s on the final code at 08:32 UTC, with the access check enforced and no errors or warnings in `forge logs`. Earlier today: 46 s on the fresh install (04:05), 52 s and 50 s after keep-install resets.
- **Real clients:** an MCP client signed in with OAuth 2.1 called all six tools (07:00–07:06, 08:31, 08:39 UTC), including the gate with a full 17 KB SBOM; a Rovo chat with the CRA Desk analyst explained CRA-5 and saved three drafts after Rovo's confirmation card (07:33–07:39). Every call: `caller from principal`, access check passed. Proof in `submission/proof/`.
- **Access check:** a JSM customer and a call without a person are refused; the admin is allowed (07:07 UTC).
- **Demo reset that keeps the installation:** three runs (08:25, 08:29, 08:36 UTC). Since the case-order fix (5.27.0) the keys match JUDGE-INSTALL.md: CRA-1 CVE-2026-53266, CRA-2 CVE-2025-39964, CRA-3 CVE-2025-39682, CRA-4 CVE-2026-46300, CRA-5 CVE-2026-52910. The first check takes under 7 s from reading the lists to the fifth case.
- **Production walk by hand (13:32–14:05 UTC):** Set up and Load demo product line on the admin page, a customer's report (processed by the report-created trigger), the panel steps, the Rovo drafts, closing a case, and a version release in Jira (processed by the fix-released trigger). No path is lost to `ignoreSelf`. The MCP tools are enabled for the production installation and listed with production names. CRA Desk makes no Forge LLM calls, so a judge run uses none. Proof: `submission/proof/production-walk-2026-12-21.txt`.
- **Tests:** 90 pass (`cd app && npm test`): engine, access rules, drafts, ADF, fix plan, the Exposure tab summary, and the UI render smoke test (70 + 70 + 33 + 6 buttons clicked).
- **Lint:** `forge lint` reports no issues on the final code (08:27 and 14:08 UTC).

**Current demo site state (21 Dec, about 17:00 UTC):** reset to the starting state with `scripts/demo-reset.sh --yes` on the production installation (the key was set for a few minutes for this, then removed and production redeployed).
- CRA-1 to CRA-5 are open and need assessment. No clock is running, CRA2 has no tasks, and there is no customer report.
- Production has no environment variables; the test harness answers 404. The MCP tools stay enabled for the production installation (the reset keeps the installation).
- Further resets of production: `scripts/demo-reset.sh --yes --reinstall` (uninstall, install, then the browser steps it prints).

**UI check:**
- Local: `node scripts/preview/render.mjs && node scripts/preview/shoot.mjs` draws the screens with the real Atlaskit components from real resolver output (`app/test/fixtures/ui/`).
- Live: real-browser passes in the shared signed-in Safari window (05:40–06:12 and 07:20–08:40 UTC). The gallery (`submission/gallery/`) comes from the second.

**Submission kit (`submission/`):**
- [x] DEMO-SCRIPT.md: story brief, beats and shots, recording runbook, disclosures.
- [x] README.md (repo root of the app)
- [x] JUDGE-INSTALL.md
- [x] DEVPOST.md (category and both bonus write-ups)
- [x] ARCHITECTURE.md + architecture.svg/png
- [x] Diagrams (`submission/diagrams/`): user flow under the README pitch, architecture in "How it works", the same in DEVPOST.md, and an agent sequence diagram. Mermaid, checked with mermaid-cli 12.2.
- [x] Open-source agent skill for third-party MCP clients (`submission/skills/cra-desk-release-gate/SKILL.md`)
- [x] proof/ (golden journeys and their forge logs, both kinds of demo reset, the real MCP client and Rovo chat runs, the access check, the demo-load timing)
- [x] gallery/ (seven captioned images: six cropped real frames and a real MCP run)
- [x] DONE.md

**Dev tools:**
- `scripts/harness.sh <op>`: the test harness. Its ops include status, panel, action, overview, reminders, queue-ping and wipe-storage.
- `scripts/job.sh <type>`: starts a job and waits for it.
- `scripts/golden-journey.sh`: the end-to-end check. It changes the demo state, so run `scripts/demo-reset.sh` after it.
- `scripts/demo-reset.sh [--reinstall]`: back to the fresh demo state.
- `scripts/capture-ui-fixtures.sh CRA-5 CRA-6 CRA-1` (after a journey), `--assess CRA-5` (on a fresh state), `--affected CRA-5` (after `golden-journey.sh --stop-after 4`) and `--waiting CRA-5` (after `--stop-after 7`): recapture the UI fixtures.
- `scripts/preview/`: the local Atlaskit preview and the live screenshot script (dev only).
- Keys and URLs are in `.secrets/` (git-ignored, never printed).

_Last updated: 2026-12-21 09:00 UTC_
