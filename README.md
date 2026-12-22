# Early Warning

**A vulnerability desk in Jira Service Management for makers of connected products under the EU Cyber Resilience Act (CRA).**

*Hackers find your router before you do.*

The app was called CRA Desk until 21 Dec 2026. The repository, app ID and project keys keep the old name.

```mermaid
%%{init: {"theme":"base","flowchart":{"wrappingWidth":260},"themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Helvetica, Arial","background":"#FFFFFF","primaryColor":"#E9F2FE","primaryBorderColor":"#1868DB","primaryTextColor":"#292A2E","textColor":"#292A2E","secondaryColor":"#F8F8F8","tertiaryColor":"#FFFFFF","lineColor":"#505258","edgeLabelBackground":"#FFFFFF","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEE1","titleColor":"#505258"}}}%%
flowchart TD
    subgraph investigate["Investigate. No legal clock has started"]
        direction LR
        check["Every night, Early Warning checks new exploited CVEs against your firmware SBOMs"]
        report["A customer reports compromised devices. Early Warning suggests the report as evidence"]
        decide["You confirm the suggested decisions: affected or not affected"]
        aware["You record awareness of exploitation, which starts the Article 14 clocks"]
        check -- "opens a case" --> decide
        report --> decide
        decide --> aware
    end
    subgraph file["Report and fix, under the clock"]
        direction LR
        draft["Early Warning prepares the SRP fields with sources, and the Rovo agent drafts the text"]
        submit["You submit on ENISA's reporting platform and record the reference"]
        gate["A build agent asks Early Warning over MCP: may the fixed firmware ship?"]
        fix["Engineering releases the fix in Jira. The final-report clock starts"]
        draft --> submit --> gate --> fix
    end
    investigate --> file

    classDef app fill:#E9F2FE,stroke:#1868DB,color:#292A2E,rx:8px,ry:8px
    classDef person fill:#FFF5DB,stroke:#E06C00,color:#292A2E,rx:8px,ry:8px
    class check,report,draft,gate app
    class decide,aware,submit,fix person
    style investigate fill:#F8F8F8,stroke:#DDDEE1,color:#505258
    style file fill:#F8F8F8,stroke:#DDDEE1,color:#505258
```

*Blue: what Early Warning does. Yellow: what a person does ("you" is the product security lead). No legal clock runs until a person records awareness.*

Every night, Early Warning checks newly exploited vulnerabilities from CISA KEV and ENISA's EU list against the software bill of materials (SBOM) of each firmware version you ship. When one touches your firmware, it opens a case with a verdict per version, and the case shows its evidence. When a person records that a vulnerability is exploited in their product, Early Warning:
- runs the Article 14 clocks;
- prepares the fields of ENISA's Single Reporting Platform (SRP), with a Rovo agent drafting the narrative text;
- starts the final-report clock when the fix is released in Jira.

Other agents can ask it over MCP whether a firmware build may ship.

> Early Warning helps you prepare and track CRA Article 14 notifications. It is not legal advice. It does not submit anything to ENISA: the SRP has no API, and people submit there. Awareness, "not affected" and every submission are recorded by a person.

**How to use it end to end:** [USAGE-E2E.md](USAGE-E2E.md) covers installing, every screen, the Rovo agent, MCP, the triggers, resetting the demo, limits and troubleshooting, checked on the production installation.

Built for Atlassian Codegeist 2026 on Forge. The film script is in [submission/DEMO-SCRIPT.md](submission/DEMO-SCRIPT.md), the judge steps in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md) and the architecture in [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md).

## What it does

| Step in the product security lead's day | What Early Warning does | Who decides |
|---|---|---|
| A vulnerability is added to an exploited list | The nightly check reads the EUVD exploited list (CISA KEV and EU KEV) and matches every new entry against each firmware version's SBOM in Assets. | – |
| "Are we affected?" | Opens one case per vulnerability that touches shipped firmware and mentions the primary representative (not for the example products). Each version gets a verdict with its rule ("6.12.71 is below the 6.12.94 fix on the 6.12 branch"), its source (the CNA's CVE record or NVD) and a flag when the two disagree. For Linux kernel CVEs it checks whether the vulnerable code ships at all (kernel files to subsystems to module packages), and it counts the components it could not check. | A person confirms each suggested decision (VEX status and justification). |
| A customer reports compromised devices | New requests in the service project are matched to open cases (CVE named, product named, signs of exploitation) and suggested as evidence. | A person links or dismisses. |
| "Is our firmware affected?", asks that customer | "Answer the customer" drafts a reply from the recorded decisions and the fix, and shows what it is based on. It goes out as a public reply on the request. | A person edits and sends it. |
| The legal clock | After a person records awareness, it computes the Art 14 deadlines in calendar hours and the case's time zone. Actively exploited vulnerabilities get an early warning in 24 h, a notification in 72 h and a final report 14 days after the fix is available. Severe incidents get 24 h, 72 h, then one month after the notification. It sends reminders 6 h and 1 h before each deadline, and when it is overdue. "CRA status" and "CRA next deadline" fields feed queues and JQL. | Only a person records awareness. Being on a list does not start a clock. |
| Filing on the SRP | Drafts every SRP field of each stage in the order of the SRP glossary, from the case's facts. The Rovo agent drafts the narrative fields (general information, severity, impact, user actions). Every field shows its source; agent drafts are labelled and can be edited or reverted. | A person submits on the SRP and records the reference. |
| Shipping the fix | "Plan the fix" creates a version and a task in the firmware project. Releasing that version in Jira records the fix as available and starts the final-report clock. The release gate checks a build's SBOM against every exploited CVE. It compares versions only, so it errs on the safe side: it can flag a CVE that a case suggests is not affected because of how the kernel is built (CVE-2026-46300 on Branch Router 3.0). | Engineering releases; anyone can run the gate. |

Every step lands in the case's History, with who and when.

## Bonus: Best Marketplace published app

Makers of connected products must now warn the EU within 24 hours, by law, and the fines reach EUR 15 million. That is a duty with a named owner and a budget, so Early Warning is built to be sold:

- **A separate paid copy** is registered for the Marketplace and deployed ([submission/marketplace/](submission/marketplace/)). `scripts/marketplace.sh` builds it from this code with licensing on and the test harness removed. The install link in this README stays free for judges and testers.
- **A licence that fails safely.** When it ends, nothing new can be recorded, but cases, deadlines and drafts stay readable and reminders for running clocks keep coming.
- **Ready for a security review:** no server of ours, no customer data leaving Atlassian, and every change checks the person's own Jira permissions first.

Submitted to the Atlassian Marketplace on 22 December 2026, pending approval. Review ticket: [ECOHELP-201245](https://ecosystem.atlassian.net/browse/ECOHELP-201245). The copy under Marketplace review is the version before the customer reply and new-case mention; both ship in its next version.

Price: free for up to 3 Jira Service Management agents, then from $3 per agent a month, falling with size.

## Extra: a Rovo agent that works the case

The **Early Warning analyst** (`rovo:agent`) works a case with you in Rovo chat. It reads the case, shows a plan, links the customer report, records the decisions and creates the fix task. Rovo asks you to confirm every write.

- **10 actions other agents can call.** Six read and four write (`link-evidence`, `record-decision`, `plan-fix`, `save-field-draft`). Each checks your Jira access first.
- **The app says what is next.** `get-case` and the three case writes return `openSteps`: what is open, who does it, and which action with which inputs. An agent does not have to know the process.
- **2 reusable skills** ([app/skills/](app/skills/)): `work-exposure-case` and `cra-article-14-triage`.
- **Some steps have no action on purpose.** Recording awareness and recording a submission start or end legal clocks, so only a person can do them, in the case panel.

A real run on production: [submission/proof/rovo-chat-production-2026-12-22.md](submission/proof/rovo-chat-production-2026-12-22.md).

## How it works

```mermaid
%%{init: {"theme":"base","flowchart":{"wrappingWidth":230},"themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Helvetica, Arial","background":"#FFFFFF","primaryColor":"#E9F2FE","primaryBorderColor":"#1868DB","primaryTextColor":"#292A2E","textColor":"#292A2E","secondaryColor":"#F8F8F8","tertiaryColor":"#FFFFFF","lineColor":"#505258","edgeLabelBackground":"#FFFFFF","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEE1","titleColor":"#505258"}}}%%
flowchart LR
    subgraph people["People"]
        cust["Customers report problems in the portal"]
        lead["Product security lead"]
        eng["Firmware team"]
        agents["Build agents and AI clients"]
    end
    subgraph atl["Atlassian"]
        jsm["Jira Service Management, project CRA: exposure cases and customer reports"]
        assets["Assets, schema CRAD: products, firmware versions, SBOM components"]
        cra2["Jira, project CRA2: fix tasks and firmware versions"]
        rovo["Rovo agent Early Warning analyst: drafts with sources, saves only when asked"]
        mcp["MCP server of the app: 6 read-only tools"]
    end
    subgraph forge["Early Warning, a Forge app"]
        actions["10 actions for Rovo, 6 of them also MCP tools"]
        jobs["Jobs on a Forge queue: setup, checks, firmware upload"]
        ui["UI Kit: admin page, CRA overview, CRA case panel"]
        engine["Engine: SBOM matching, Article 14 deadlines, SRP field drafts, release gate"]
        kvs[("Forge KVS: case documents, CVE index")]
        triggers["Triggers: nightly check, hourly reminders, work item created, version released"]
    end
    srp["ENISA Single Reporting Platform: a web form, no API"]
    feeds["Public data, read only: CISA KEV, ENISA EUVD, NVD, cve.org"]

    cust --> jsm
    lead == "decides in the CRA case panel" ==> jsm
    lead == "asks in Rovo chat" ==> rovo
    lead -. "submits by hand" .-> srp
    eng -- "plans and releases fixes" --> cra2
    agents -- "may this build ship?" --> mcp
    jsm <-- "events, cases" --> forge
    assets <-- "firmware, SBOMs" --> forge
    cra2 -- "version released" --> forge
    rovo -- "actions" --> forge
    mcp -- "tools" --> forge
    feeds -- "read nightly" --> forge

    classDef person fill:#FFF5DB,stroke:#E06C00,color:#292A2E,rx:8px,ry:8px
    classDef outside fill:#FFFFFF,stroke:#7D818A,color:#292A2E,rx:8px,ry:8px,stroke-dasharray: 5 4
    classDef product fill:#F8F8F8,stroke:#7D818A,color:#292A2E,rx:8px,ry:8px
    classDef app fill:#E9F2FE,stroke:#1868DB,color:#292A2E,rx:8px,ry:8px
    class cust,lead,eng person
    class agents,srp,feeds outside
    class jsm,assets,cra2,rovo,mcp product
    class triggers,jobs,ui,actions,engine,kvs app
    style people fill:#FFFFFF,stroke:#DDDEE1,color:#505258
    style atl fill:#FFFFFF,stroke:#DDDEE1,color:#505258
    style forge fill:#FFFFFF,stroke:#1868DB,color:#1868DB
```

*Thick arrows: a person decides. Dotted arrow: done by hand, outside Atlassian. Yellow: people. Grey: Atlassian products. Blue: the parts of the Forge app. Dashed: systems outside Atlassian. Public data is only read; no customer data leaves Atlassian.*

The diagram sources and PNG copies are in [submission/diagrams/](submission/diagrams/). A more detailed picture, and one vulnerability followed end to end, are in [submission/ARCHITECTURE.md](submission/ARCHITECTURE.md).

| Module | Where it appears | Purpose |
|---|---|---|
| `jira:adminPage` "Early Warning" (one page, declared twice) | Settings (⚙) › Marketplace apps › **Early Warning** in the sidebar's Apps list; the same page is the app's Get started and Configure page | Set up, demo product line, firmware versions and SBOM upload, organisation and SRP representatives, release gate, data sources |
| `jiraServiceManagement:queuePage` "CRA overview" | Service project › Queues › Apps | What is due next, exposure cases, firmware × open cases |
| `jira:issuePanel` "CRA case" | On exposure cases and customer reports | Exposure, Fix, Notifications, Evidence and History tabs; evidence suggestions and "Answer the customer" on reports |
| `jira:customField` × 2 | Case view, queues, JQL | "CRA status", "CRA next deadline" |
| `scheduledTrigger` × 2 | – | Nightly check; hourly reminders |
| `trigger` × 2 | – | Work item created (evidence suggestions); version released (fix available) |
| `consumer` (Forge queue) | – | Long jobs: setup, demo load, checks, index refresh, firmware upload |
| `rovo:agent` "Early Warning analyst" + `rovo:skill` | Rovo chat | Explains cases, checks exposure, drafts notification text with sources, saves drafts only when asked |
| `action` × 8 | Rovo agent and MCP | check-exposure, release-gate, list-deadlines, get-case, find-cases, draft-srp-fields, save-field-draft, record-decision |
| `rovo:mcp` "Early Warning" | Any MCP client | Six of the actions as MCP tools (all but the two that write) |
| Assets | Assets › Early Warning products (CRAD) | Products, firmware versions, SBOM components |
| Jira Service Management project | CRA (customer service template) | Exposure cases, customer reports, the request type "Exposure case" |
| Jira Software project | CRA2 (Kanban) | Fix tasks and firmware release versions |

UI Kit only (`render: native`), Forge KVS for case documents, runtime nodejs24.x.

The Rovo actions and MCP tools read and write as the app, so every call first checks the person asking against their own Jira permissions, in one bulk permission check: case tools need access to the service project, the release gate and check-exposure need the service or the firmware project, and the two actions that write need permission to edit cases. A call that carries no account gets nothing. Early Warning answers only with what that person can already see in Jira.

## Install and try it (Jira Service Management Standard, Premium or Enterprise, for Assets; Rovo for the agent)

The full judge walkthrough, including enabling the MCP tools, is in [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md). Short version:
1. Install from [Install Early Warning (production)](https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira).
2. Open **Settings (⚙) › Marketplace apps**, choose **Early Warning** in the sidebar's Apps list and click **Set up Early Warning**. The keys default to CRA and CRA2; choose others if those are taken.
3. Click **Load example products**. It adds 3 products and 7 firmware versions built from real OpenWrt SBOMs, then runs the first check against the live lists. On our demo site on 21 Dec 2026 the whole load took 20 s, and the check took 8 s from reading the lists to the fifth case. A vulnerability listed later can add a case.
4. Open **CRA vulnerability desk › Queues › Apps › CRA overview**, then the case for CVE-2026-52910 (CRA-5 on a fresh site).

On a site without Assets (JSM Free), setup stops before it creates anything and says which plans include Assets.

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
npm test                  # 111 tests: version ranges, SBOM parsing, code presence, deadlines, drafts, ADF, UI render
```

Then follow the install steps above. `forge lint` should report no issues.

- **Rovo.** The agent needs a site with Rovo. A Forge demo site (`forge site provision`) has Jira, JSM with Assets, and Rovo; a free Cloud developer site has no Rovo.
- **MCP tools.** They are off on each site until a site admin enables them: admin.atlassian.com › **Apps › Sites ›** your site **› Connected apps › Early Warning › View app details**, then under "Expose tools to MCP-compatible apps" choose **Enable tools**, then **Enable**. Your server address is `https://mcp.atlassian.com/forge/<app id>`, where `<app id>` is the part after `app/` in `app.id` of `app/manifest.yml` (written by `forge register`).
- **No other configuration.** The app itself needs no API keys or environment variables: the vulnerability feeds it reads are public. Only the optional test harness below uses a variable and a local `.env` file.

### The test harness (optional, for the developer's own site)

The scripts in `scripts/` drive the real backend on a site without a browser. They read `FORGE_EMAIL`, `FORGE_API_TOKEN` and `FORGE_TEST_SITE` from the file named by `CRA_DESK_ENV` (default: `../../codegeist-context/.env` from this folder) and never print them. Everything they print has the site host and e-mail addresses masked.
- `src/backend/harness.js` is a web trigger. It answers 404 unless the encrypted variable `CRA_HARNESS_KEY` (32 or more characters) is set and the caller sends it in a header. Put a random value in `.secrets/harness.key` (for example `openssl rand -hex 24`), then set it with `forge variables set -e development --encrypt --read-secret-value CRA_HARNESS_KEY < .secrets/harness.key`. A variable covers every installation of its environment, so leave production without it. (Our demo site ran the production build with the key for one day, to reset the site between film takes; it is removed before judging, BLOCKERS.md 5.)
- `forge webtrigger create -f test-harness ...` gives the URL for one installation; keep it in `.secrets/url-test-harness`. `.secrets/` is git-ignored. The scripts use the environment named in `.secrets/forge-env` (default `development`), or `CRA_FORGE_ENV`.
- `scripts/harness.sh <op> '<json>'` calls one operation (status, panel, action, overview, reminders, queue-ping …).
- `scripts/job.sh <setup|demo|check|refresh-index>` starts a job and waits for it.
- `scripts/golden-journey.sh` runs the whole journey on the site and checks every step (passed in 46 s on a fresh install, and in 63 s on the final code). `--stop-after N` leaves the site as it is after step N.
- `scripts/demo-reset.sh` puts the site back to the state right after installing and loading the demo, in about 2 minutes. It first checks that CRA, CRA2 and the CRAD schema are Early Warning's own. It clears the app's storage through the harness and keeps the installation, so an admin's MCP tools setting stays. `--reinstall` uninstalls and reinstalls instead (the true fresh-install test, about 5 minutes).
- `scripts/demo-customers.mjs [report]` creates two fictional JSM customers with plus-addressed variants of the admin's own address, and can raise the demo report.
- `scripts/capture-ui-fixtures.sh CRA-5 CRA-6 CRA-1` saves what the resolvers really return for each screen into `app/test/fixtures/ui/`, with account ids, hosts and e-mails replaced. The UI tests render from these files. `--assess CRA-5` captures a new case, `--affected CRA-5` an affected case with evidence and no clocks yet (after `golden-journey.sh --stop-after 4`), and `--waiting CRA-5` a case whose final report waits for the fix (after `golden-journey.sh --stop-after 7`).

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
submission/diagrams/    user flow and architecture: Mermaid sources, SVG and PNG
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
- **Law.** Deadlines follow Art 14 as calendar hours from the awareness time a person records (Commission Guidance C/2026/6013 paras 213, 217 and 218). Weekend and holiday handling is not addressed by the CRA; Early Warning does not extend deadlines. This is not legal advice.
- **No SRP submission.** The SRP has no API. Early Warning prepares the fields and records what was submitted.

## AI assistance

This project was built with an AI coding agent (Claude Code), directed by the entrant: research, code, tests, documents and diagrams. Libraries: the Forge SDKs and React in the app; esbuild and react-test-renderer for the tests. The diagrams are written in Mermaid. No pre-existing project code was used; the commit history shows the build.

## License

MIT, see [LICENSE](LICENSE). Data from the sources above keeps its own terms.
