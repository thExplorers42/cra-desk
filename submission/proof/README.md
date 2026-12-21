# Proof files

All runs were on the shared demo site, development environment, on 21 Dec 2026. Site host and e-mail addresses are masked.

| File | What it shows |
|---|---|
| `golden-journey-2026-12-21.txt` | `scripts/golden-journey.sh` on a fresh install: all 10 steps PASS in 46 s. The steps run from the customer report to the final-report clock and a not-affected close. |
| `forge-logs-golden-journey-2026-12-21.txt` | `forge logs` for that run. It shows every action the Rovo agent and MCP clients use (`find-cases`, `draft-srp-fields`, `save-field-draft`, `release-gate`, `list-deadlines`), the version-released trigger and the reminders, with no errors or warnings. These calls came through the development harness, which calls the same functions. |
| `demo-reset-2026-12-21.txt` | `scripts/demo-reset.sh`: ownership check, uninstall, delete, reinstall, setup and demo load. Five cases opened: 178 exploited CVEs added since 2026-09-11 were checked against 7 firmware versions. |

Still to add by a person (BLOCKERS.md 1 and 2): `forge logs` lines from a real Rovo chat (`draft-srp-fields`, `save-field-draft`) and from a real MCP client (`release-gate`, `list-deadlines`), saved here after the film's takes 6 and 8.

Tests: `cd app && npm test` gives 71 pass, 0 fail (engine, drafts, ADF and the UI render smoke test). `forge lint` reports no issues.
