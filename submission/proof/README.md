# Proof files

All runs were on the shared demo site, development environment, on 21 Dec 2026. Site host and e-mail addresses are masked.

| File | What it shows |
|---|---|
| `golden-journey-2026-12-21.txt` | `scripts/golden-journey.sh` on a fresh install: all 10 steps PASS in 46 s. The steps run from the customer report to the final-report clock and a not-affected close. |
| `forge-logs-golden-journey-2026-12-21.txt` | `forge logs` for that run. It shows every action the Rovo agent and MCP clients use (`find-cases`, `draft-srp-fields`, `save-field-draft`, `release-gate`, `list-deadlines`), the version-released trigger and the reminders, with no errors or warnings. These calls came through the development harness, which calls the same functions. |
| `demo-reset-2026-12-21.txt` | `scripts/demo-reset.sh --reinstall` (then the only mode): ownership check, uninstall, delete, reinstall, setup and demo load. Five cases opened: 178 exploited CVEs added since 2026-09-11 were checked against 7 firmware versions. |
| `demo-reset-keep-install-2026-12-21.txt` | `scripts/demo-reset.sh` as it works now: the same ownership check, then the app's storage cleared through the development harness instead of an uninstall, so the installation and an admin's MCP tools setting stay. Same five cases as the fresh install, in 95 s. |
| `golden-journey-2026-12-21-v5.19.txt`, `forge-logs-golden-journey-2026-12-21-v5.19.txt` | The journey on development 5.19.0, on the state that reset left: 10/10 PASS in 52 s. The logs cover the reset and the journey with no errors or warnings. |
| `golden-journey-2026-12-21-v5.20.txt`, `forge-logs-golden-journey-2026-12-21-v5.20.txt` | The journey on the final code (development 5.20.0; production 2.2.0 is the same code): 10/10 PASS in 50 s, no errors or warnings. The logs show each agent and MCP action, the report trigger, the version-released trigger and the reminders. |

Still to add by a person (BLOCKERS.md 1 and 2): `forge logs` lines from a real Rovo chat (`draft-srp-fields`, `save-field-draft`) and from a real MCP client (`release-gate`, `list-deadlines`), saved here after the film's takes 6 and 8.

Tests: `cd app && npm test` gives 80 pass, 0 fail (engine, drafts, ADF and the UI render smoke test). `forge lint` reports no issues.
