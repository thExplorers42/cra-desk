# CRA Desk

**A vulnerability desk in Jira Service Management for makers of connected products under the EU Cyber Resilience Act (CRA).**

Every night, CRA Desk checks newly exploited vulnerabilities from CISA KEV and ENISA's EU list against the software bill of materials (SBOM) of each firmware version you ship. When one touches your firmware, it opens a case with a verdict per version, and the case shows its evidence. When a person records that a vulnerability is exploited in their product, CRA Desk:
- runs the Article 14 clocks;
- prepares the fields of ENISA's Single Reporting Platform (SRP), with a Rovo agent drafting the narrative text;
- starts the final-report clock when the fix is released in Jira.

Other agents can ask it over MCP whether a firmware build may ship.

> CRA Desk helps you prepare and track CRA Article 14 notifications. It is not legal advice. It does not submit anything to ENISA: the SRP has no API, and people submit there. Awareness, "not affected" and every submission are recorded by a person.

Built for Atlassian Codegeist 2026 on Forge. The film script is in [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md), the judge steps in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) and the architecture in [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md).

## What it does

| Step in the product security lead's day | What CRA Desk does | Who decides |
|---|---|---|
| A vulnerability is added to an exploited list | The nightly check reads the EUVD exploited list (CISA KEV and EU KEV) and matches every new entry against each firmware version's SBOM in Assets. | – |
| "Are we affected?" | Opens one case per vulnerability that touches shipped firmware. Each version gets a verdict with its rule ("6.12.71 is below the 6.12.94 fix on the 6.12 branch"), its source (the CNA's CVE record or NVD) and a flag when the two disagree. For Linux kernel CVEs it checks whether the vulnerable code ships at all (kernel files to subsystems to module packages), and it counts the components it could not check. | A person confirms each suggested decision (VEX status and justification). |
| A customer reports compromised devices | New requests in the service project are matched to open cases (CVE named, product named, signs of exploitation) and suggested as evidence. | A person links or dismisses. |
| The legal clock | After a person records awareness, it computes the Art 14 deadlines in calendar hours and the case's time zone. Actively exploited vulnerabilities get an early warning in 24 h, a notification in 72 h and a final report 14 days after the fix is available. Severe incidents get 24 h, 72 h, then one month after the notification. It sends reminders 6 h and 1 h before each deadline, and when it is overdue. "CRA status" and "CRA next deadline" fields feed queues and JQL. | Only a person records awareness. Being on a list does not start a clock. |
| Filing on the SRP | Drafts every SRP field of each stage in the order of the SRP glossary, from the case's facts. The Rovo agent drafts the narrative fields (general information, severity, impact, user actions). Every field shows its source; agent drafts are labelled and can be edited or reverted. | A person submits on the SRP and records the reference. |
| Shipping the fix | "Plan fix" creates a version and a task in the firmware project. Releasing that version in Jira records the fix as available and starts the final-report clock. The release gate checks a build's SBOM against every exploited CVE. | Engineering releases; anyone can run the gate. |

Every step lands in the case's History, with who and when.

## How it is built on Atlassian

| Module | Where it appears | Purpose |
|---|---|---|
| `jira:adminPage` "CRA Desk" | Apps › CRA Desk (also the app's Get started and Configure page) | Set up, demo product line, firmware versions and SBOM upload, organisation and SRP representatives, release gate, data sources |
| `jiraServiceManagement:queuePage` "CRA overview" | Service project › Queues › Apps | What is due next, exposure cases, firmware × open cases |
| `jira:issuePanel` "CRA case" | On exposure cases and customer reports | Exposure, Fix, Notifications, Evidence and History tabs; evidence suggestions on reports |
| `jira:customField` × 2 | Case view, queues, JQL | "CRA status", "CRA next deadline" |
| `scheduledTrigger` × 2 | – | Nightly check; hourly reminders |
| `trigger` × 2 | – | Work item created (evidence suggestions); version released (fix available) |
| `consumer` (Forge queue) | – | Long jobs: setup, demo load, checks, index refresh, firmware upload |
| `rovo:agent` "CRA Desk analyst" + `rovo:skill` | Rovo chat | Explains cases, checks exposure, drafts notification text with sources, saves drafts only when asked |
| `action` × 8 | Rovo agent and MCP | check-exposure, release-gate, list-deadlines, get-case, find-cases, draft-srp-fields, save-field-draft, record-decision |
| `rovo:mcp` "CRA Desk" | Any MCP client | Six of the actions as MCP tools (all but the two that write) |
| Assets | Assets › CRA Desk products (CRAD) | Products, firmware versions, SBOM components |
| Jira Service Management project | CRA (customer service template) | Exposure cases, customer reports, the request type "Exposure case" |
| Jira Software project | CRA2 (Kanban) | Fix tasks and firmware release versions |

UI Kit only (`render: native`), Forge KVS for case documents, runtime nodejs24.x.

## Install and try it (on a Jira Service Management site with Assets and Rovo)

The full judge walkthrough, including enabling the MCP tools, is in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md). Short version:
1. Install from the distribution link.
2. Go to **Apps › CRA Desk** and click **Set up CRA Desk**. The keys default to CRA and CRA2; choose others if those are taken.
3. Click **Load demo product line**. It adds 3 products and 7 firmware versions built from real OpenWrt SBOMs, then runs the first check. On our demo site the whole load took 20 s, and the check took 8 s from reading the lists to the fifth case.
4. Open **CRA vulnerability desk › Queues › Apps › CRA overview**, then case CRA-5.

## Develop

Prerequisites:
- Node.js 24 (this repo pins it with mise: `mise.toml`);
- Forge CLI 16 or later, logged in (`forge login`);
- a Jira Service Management site with Assets where you are a site admin.

```bash
cd app
npm install
forge register            # gives the app your own id in manifest.yml
forge deploy -e development
forge install -e development --site <your-site>.atlassian.net --product jira
npm test                  # 78 tests: version ranges, SBOM parsing, code presence, deadlines, drafts, ADF, UI render
```

Then follow the install steps above. `forge lint` should report no issues.

### The development harness (optional, development environment only)

The scripts in `scripts/` drive the real backend on a site without a browser. They read `FORGE_EMAIL`, `FORGE_API_TOKEN` and `FORGE_TEST_SITE` from the file named by `CRA_DESK_ENV` (default: `../../codegeist-context/.env` from this folder) and never print them. Everything they print has the site host and e-mail addresses masked.
- `src/backend/harness.js` is a web trigger. It answers 404 unless the encrypted variable `CRA_HARNESS_KEY` (32 or more characters) is set and the caller sends it in a header. Put a random value in `.secrets/harness.key` (for example `openssl rand -hex 24`), then set it with `forge variables set -e development --encrypt --read-secret-value CRA_HARNESS_KEY < .secrets/harness.key`. Never set it in production.
- `forge webtrigger create -f test-harness ...` gives the URL; keep it in `.secrets/url-test-harness`. `.secrets/` is git-ignored.
- `scripts/harness.sh <op> '<json>'` calls one operation (status, panel, action, overview, reminders, queue-ping …).
- `scripts/job.sh <setup|demo|check|refresh-index>` starts a job and waits for it.
- `scripts/golden-journey.sh` runs the whole journey on the site and checks every step (passed in 46 s on a fresh install). `--stop-after N` leaves the site as it is after step N.
- `scripts/demo-reset.sh` puts the site back to the state right after installing and loading the demo, in about 2 minutes. It first checks that CRA, CRA2 and the CRAD schema are CRA Desk's own. It clears the app's storage through the harness and keeps the installation, so an admin's MCP tools setting stays. `--reinstall` uninstalls and reinstalls instead (the true fresh-install test, about 5 minutes).
- `scripts/demo-customers.mjs [report]` creates two fictional JSM customers with plus-addressed variants of the admin's own address, and can raise the demo report.
- `scripts/capture-ui-fixtures.sh CRA-5 CRA-6 CRA-1` saves what the resolvers really return for each screen into `app/test/fixtures/ui/`, with account ids, hosts and e-mails replaced. The UI tests render from these files. `--assess CRA-5` captures a new case, and `--waiting CRA-5` a case whose final report waits for the fix (after `golden-journey.sh --stop-after 7`).

### Looking at the screens without a browser (optional)

The UI Kit screens can be drawn locally with the real Atlaskit components, from the saved resolver output above. Nothing is sent anywhere.

```bash
npm --prefix scripts/preview install       # Atlaskit, esbuild and playwright-core (dev only)
node scripts/preview/render.mjs             # renders each screen and dialog to .dev/ui/*.json
node scripts/preview/shoot.mjs              # draws them with Atlaskit in headless Chrome: .dev/shots/*.png
```

The frame around each screen (the issue column width, the page title) only imitates Jira, so use the shots for layout and wording, not as a final picture. For the real thing, `node scripts/preview/site-shots.mjs [CRA-5]` opens the site in a browser profile that is already signed in (set `CRA_DESK_BROWSER_PROFILE`) and saves the case panel, admin page and CRA overview to `.dev/site-shots/`. It stops with a clear message if the profile is not signed in or is open in another browser.

### Repository layout

```
app/
  manifest.yml          Forge modules, scopes, egress
  src/engine/           pure logic, unit-tested: SBOM parsing, CPE and version matching, code presence,
                        deadlines, SRP field drafts, case state, release gate, ADF
  src/backend/          Forge functions: resolvers, jobs, triggers, Rovo actions, Assets and Jira calls, harness
  src/frontend/         UI Kit: admin page, CRA overview, CRA case panel
  skills/               Rovo skill (cra-article-14-triage, MIT)
  prompts/              Rovo agent prompt
  test/                 node:test suites and real fixtures (CVE records, NVD answers, OpenWrt SBOMs)
scripts/                development scripts (above)
submission/             film script, judge install, Devpost text, architecture, agent skill for MCP clients
USER.md DATA.md SPEC.md JUDGING-PLAN.md DECISIONS.md   research and design records
```

## Data sources and licences

Full details, checked on 21 Dec 2026, are in [DATA.md](DATA.md).

| Source | Use | Terms |
|---|---|---|
| CISA Known Exploited Vulnerabilities catalog | Exploitation signal and descriptions | CC0 1.0 |
| ENISA EUVD exploited list and records | The EU signal (CISA KEV and EU KEV), EUVD IDs for SRP field v20 | ENISA legal notice: reproduction authorised with acknowledgement. No endorsement implied. |
| NVD CVE API 2.0 | CPE configurations, CVSS | **This product uses the NVD API but is not endorsed or certified by the NVD.** |
| CVE Program records (cveawg.mitre.org) | CNA version ranges per kernel branch, program files | CVE Terms of Use; © The MITRE Corporation (notice in `app/test/fixtures/NOTICE.md`) |
| OpenWrt release SBOMs | Real firmware contents for the fictional demo maker | Unmodified build metadata from downloads.openwrt.org, attributed |

The demo maker (Nordhafen Networks GmbH), its products, version numbers, markets and customers are fictional and labelled as such. Outbound calls are GET requests for public vulnerability data only (`manifest.yml` › `external.fetch`). No customer data leaves Atlassian.

## Limits

- **SBOM coverage.** Only components with a CPE are matched (14 to 59 of 116 to 145 per demo image). The rest are counted and shown as not checked. OpenWrt's per-target SBOMs can miss device-specific packages (openwrt/openwrt#26626).
- **Code presence is a suggestion.** "Vulnerable code not present" comes from shipped module packages. The case says which kernel option to confirm, and a person confirms it.
- **Matching.** Matching covers the Linux kernel (per-branch fixes from the kernel CNA) and CPE-identified packages with NVD ranges, including letter-suffix versions such as OpenSSH 9.8p1. Vulnerabilities without product data in NVD yet are counted as not analysed.
- **Law.** Deadlines follow Art 14 as calendar hours from the awareness time a person records (Commission Guidance C/2026/6013 paras 213, 217 and 218). Weekend and holiday handling is not addressed by the CRA; CRA Desk does not extend deadlines. This is not legal advice.
- **No SRP submission.** The SRP has no API. CRA Desk prepares the fields and records what was submitted.
