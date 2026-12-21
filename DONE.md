# DONE: cra-desk

CRA Desk is built, deployed and verified on the demo site. The submission kit is drafted. What is left needs a person: enabling the MCP tools, a signed-in browser for Rovo and the visual check, the film, the install link and the Devpost form. Those steps are listed at the end.

## Definition of done (SHARED-BRIEF §7)

| Item | State | Proof |
|---|---|---|
| A fresh install runs the golden journey without errors | **Done** | `submission/proof/golden-journey-2026-12-21.txt`: all 10 steps PASS in 46 s on the fresh install. `submission/proof/forge-logs-golden-journey-2026-12-21.txt` has no errors or warnings. The fresh install itself is `submission/proof/demo-reset-2026-12-21.txt`. |
| `forge lint` clean | **Done** | "No issues found" on the final code (21 Dec 2026, 04:32 UTC). |
| Every bonus target demonstrably works | **Backend proven; real-client proof is a human step** | Each action the Rovo agent and the MCP tools use ran on the site with `ok` in `forge logs` (draft-srp-fields, save-field-draft, release-gate, list-deadlines, find-cases, get-case, check-exposure). They ran through the development harness, which calls the same functions. A real Rovo chat needs a signed-in browser, and real MCP calls need an admin to enable the tools. Both are BLOCKERS.md 1 and 2, and both happen during film takes 6 and 8. |
| UI pass complete | **Done in code; visual check is a human step** | The UI Kit components and wording were reviewed. The render smoke test clicks every button: 76 panel paths and 6 admin paths, from fixtures captured from the real backend, with no console errors. A screenshot pass needs a signed-in browser (BLOCKERS.md 4). |
| Submission kit drafted | **Done** | `README.md` and, in `submission/`: `JUDGE-INSTALL.md`, `DEVPOST.md`, `DEMO-SCRIPT.md`, `ARCHITECTURE.md`, `architecture.svg`/`.png`, `skills/cra-desk-release-gate/SKILL.md` and `proof/`. |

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
| 04:32 | `scripts/forge.sh lint` and `npm test` on the final code | No issues found; 71 pass, 0 fail |
| 04:31 | `scripts/forge.sh deploy -e production` | Production version 2.0.0 deployed, ready for an installation link. It is not installed anywhere. |

Earlier in the build (STATUS.md history and DECISIONS.md):
- A first fresh-install test.
- Every panel flow on the old install.
- Live checks of check-exposure against the NVD/CVE egress, find-cases, get-case and list-deadlines.

## Current demo site state

Fresh, kept for the film:
- CRA-1 to CRA-5 are open and need assessment.
- The two demo customers exist in the CRA service desk. No customer report has been raised yet; the film raises it live.
- The development app is installed. The MCP tools are off until an admin enables them.

## Human steps left (in order)

1. **Enable the MCP tools** on the demo site (BLOCKERS.md 1). Connect Claude Code to `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`.
2. **Show the CRA case panel for all work items** on CRA-5 (BLOCKERS.md 3), and look over the screens (BLOCKERS.md 4).
3. **Record the film** by following `submission/DEMO-SCRIPT.md` (runbook takes 1–10). Takes 6 and 8 are the real Rovo and MCP calls: save their `forge logs` lines in `submission/proof/` (BLOCKERS.md 2 and 1). Then:
   - choose the voice and music, edit to under 3:00, and write `AUDIT.md` with the disclosures;
   - do the stranger test;
   - upload to YouTube (public or unlisted), using the upload description in DEMO-SCRIPT.md.
4. **Share the installation link.** In the developer console (Forge app CRA Desk, then Distribution), enable sharing and copy the link into `submission/JUDGE-INSTALL.md` and `submission/DEVPOST.md`. Production is already deployed. After any later code change, run `scripts/forge.sh deploy -e production` again.
5. **Repository.** If the repo is to be public: create the remote and push, choose a licence for the code (the two agent skills are already MIT), and link it in DEVPOST.md. Earlier commits contain this Mac's local paths in the scripts; the current tree does not.
6. **Devpost form:**
   - paste `submission/DEVPOST.md` (category: Apps for Specialized Industries; bonus prizes: Best app with Atlassian MCP and Best Agents);
   - add the video and install links;
   - review the AI-assistance paragraph;
   - submit before **2026-12-22 20:00 UTC**.
7. **No Marketplace submission** (not allowed by the build rules).

To start over at any point, run `scripts/demo-reset.sh` (about 5 minutes), then redo steps 1 and 2.
