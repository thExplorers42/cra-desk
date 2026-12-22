# Early Warning: how to use it, end to end

Every step in this guide was run on the **production installation of Early Warning (version 2.6.0; the screens were redesigned and the app renamed from CRA Desk to Early Warning later that day, and the changed screens were checked again on the redesigned version)** on our demo site on 21 Dec 2026, by hand in a browser, unless a step says otherwise. Quoted text is what the screens said. Times are from that run, in CET (the demo organisation's time zone) or UTC where marked. The screenshots come from `submission/gallery/`. They were taken earlier the same day on the development installation, which runs the same screens.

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

*Blue: what Early Warning does. Yellow: what a person does. No legal clock runs until a person records awareness.*

## 1. Who uses it, and what for

The product security team of a company that sells connected products in the EU, such as routers, gateways and access points. Early Warning tells them within a day whether a newly exploited vulnerability touches firmware they ship, helps them decide per firmware version, and keeps the EU Cyber Resilience Act (CRA) Article 14 reporting clocks, with the fields for ENISA's Single Reporting Platform (SRP) prepared from the case.

## 2. Install

### What the site needs
- **Jira** and **Jira Service Management Standard, Premium or Enterprise.** Early Warning keeps products, firmware versions and SBOM components in **Assets**, which those plans include. On a site without Assets, setup says so and creates nothing.
- **Rovo**, for the agent. A Forge demo site has it; a free Cloud developer site does not.
- **Site admin rights**: setup creates two projects and an Assets schema, and switching on MCP tools is an admin setting.

### Install the app
1. Open the installation link: [Install Early Warning (production)](https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira). A developer can also install from source (README.md, "Develop").
2. Choose the site and approve the permissions. Early Warning reads and writes Jira work items, JSM request types and Assets objects, and it reads four public vulnerability sources (CISA, ENISA EUVD, NVD and cve.org) with GET requests. Nothing about your products or cases leaves Atlassian.

### First-run setup (about a minute)
1. In Jira, open **Settings (⚙) › Marketplace apps**, then **Early Warning** in the sidebar's **Apps** list. The app's **Get started** link opens the same page.
2. Click **Set up Early Warning**. The project keys default to **CRA** and **CRA2**; change them if your site uses them. Setup creates:
   - the JSM service project **CRA vulnerability desk (CRA)** for exposure cases, its internal request type "Exposure case", and the fields **CRA status** and **CRA next deadline** on the case screen;
   - the software project **CRA firmware releases (CRA2)** for fix tasks and firmware versions;
   - the Assets schema **Early Warning products (CRAD)**.

   When it finishes, it says: "Early Warning is ready. Add your products next." JSM also gives every new service project two SLAs of its own, "Time to first response" and "Time to resolution". They are not CRA deadlines; remove them under Space settings › SLAs if they distract.
3. Click **Load example products** (22 s on our site). It adds a fictional maker's 3 products and 7 firmware versions to Assets, each with the components of a real OpenWrt release SBOM. It then runs the first check against the live exploited lists. On 21 Dec 2026 it said: "5 cases opened. 178 newly exploited CVEs checked against 7 firmware versions."

If a button answers "Early Warning is still starting on this site: its job queue is not ready yet", wait a minute and click again. New installs need a minute or two.

### Switch on the MCP tools (site admin, once per installation)
**admin.atlassian.com › Apps › Sites ›** your site **› Connected apps › Early Warning › View app details ›** "Expose tools to MCP-compatible apps" **› Enable tools › Enable.**
The switch belongs to the installation: uninstalling and installing again turns it off. On our site, `apps/tools/mcp-enable "Early Warning"` reported the tools Enabled at 16:05 UTC on 21 Dec 2026 (the app was then called CRA Desk).

## 3. Every screen and action, in the order you meet them

Steps marked **(not verified on production)** were not run on the production installation for this guide; the rest were.

The first time you open the admin page, the CRA overview or a case, a short tour (three or four cards) explains the screen. **Skip** or **Done** closes it for good; **Take the tour** replays it. Early Warning remembers this per person.

### 3.1 The admin page: Settings (⚙) › Marketplace apps › Early Warning
Five tabs:
- **Overview:** how many exploited CVEs were read, how many are new since your start date and how many touch your firmware; a chart of exploited CVEs added per month; links to the workspace; **Check now** and **Open cases**.
- **Product line:** each firmware version with its status, EU markets, Linux kernel and Assets object, then a chart of how many packages in each SBOM can be checked. **Add firmware version** opens a dialog: product, version, status, markets and an SBOM file (CycloneDX or SPDX JSON, read in your browser and checked before upload), then **Add and check** **(not verified on production)**.
- **Organisation:** manufacturer, main establishment, the time zone for deadlines, the **SRP representatives** (cases with a running clock are assigned to the primary, reminders mention both), and the date from which exploited vulnerabilities are checked (11 Sep 2026, when Article 14 reporting applies). **Save** **(not verified on production)**.
- **Release gate:** drop a build's SBOM to check it against every known exploited vulnerability **(upload not verified on production; the same check over MCP was)**.
- **Data sources:** the exploited-vulnerability index, **Refresh now** **(not verified on production)**, the recent checks, and the source notices.

### 3.2 The CRA overview: CRA vulnerability desk › Queues › Apps › CRA overview
![The CRA overview](submission/gallery/06-overview.png)
- **Four tiles:** the next deadline, cases to assess, cases in reporting, and how many shipped firmware versions are exposed. **Open CRA-5** goes to the case that needs you first.
- **Deadlines** (once a clock runs): a timeline per notification, to scale, from awareness to the final report. Each deadline shows the time left and the due date. Click one to open its case.
- **Cases:** each case with its status, next deadline and the date it was listed as exploited.
- **Exposure by firmware:** firmware versions against open cases, coloured by how each version stands. A dash means the version is outside the affected range.
- **Check now** runs the check at once.

### 3.3 An exposure case: CRA-5, CVE-2026-52910
Early Warning opens a JSM work item and writes its description: "Early Warning opened this case because CVE-2026-52910 is listed by CISA KEV (added 2026-12-09) and touches firmware you ship. No legal clock has started…", then each firmware version's verdict and the suggestion "4 of 6 shipped versions affected. A person confirms every decision in the CRA case panel." The **CRA status** field shows "Needs assessment".

Click **CRA case** under the summary to open the panel (once per work item, or **Show for all work items** in its ••• menu). The top shows the state, a progress tracker with the steps of this case (here Decide, Fix, Close) and one card with the next action: "4 versions to decide", with **Review and confirm** and **Decide per version**. Its tabs:

![The Exposure tab of CRA-5](submission/gallery/01-exposure-cra5.png)
- **Exposure:** one line on top ("4 in range · 2 have the fix · 1 not shipped yet"), why the code is present ("net/core/filter.c is core networking, which is built into every Linux kernel"), a map of products and versions coloured by result, then one row for each version a person decides: the fixed kernel, the suggested decision and **Decide**.
- **Fix:** per product, the affected versions, the upstream fix and which version already contains it ("Branch Router 3.1 already contains the fix"), with **Plan the fix** and **Record fix available**.
- **Notifications:** empty until awareness is recorded.
- **Evidence:** linked reports, and **Link a report as evidence**. A linked report that waits for a reply has **Answer the customer**.
- **History:** every step with when and who, starting with "Opened by the Early Warning check … No legal clock has started."

### 3.4 The noise: CRA-1, CVE-2026-53266
![The Exposure tab of CRA-1](submission/gallery/02-exposure-noise-cra1.png)
"Suggested: not affected (vulnerable code not present) for the 4 shipped versions in range." The Exposure tab says once: "net/bridge/netfilter/ebt_snat.c is ebtables (bridge firewall); no ebtables (bridge firewall) module package is in the SBOM. Confirm CONFIG_BRIDGE_NF_EBTABLES is not built in (=y) in the firmware kernel configuration." **Review and confirm** lists "• Edge Gateway 3.4: not affected (vulnerable code not present)" and the three others; **Record these decisions** sets the CRA status to "Not affected" (verified at 16:50 UTC). **Close case** then asks "Close this case?" and moves the work item to Done (verified at 13:5x UTC); **Reopen case** **(not verified on production)**.

### 3.5 A customer's report
A customer raises a request in the portal, or an agent creates one in the CRA project (**Create › Report a bug**). For this guide it was raised for a demo customer with `scripts/demo-customers.mjs report`:
- Summary: `Two Branch Router units on firmware 3.0 were rooted`
- Description: `Two of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root. The national CERT bulletin mentions a Linux kernel flaw that is being exploited (CVE-2026-52910). Is our firmware affected?`

Within seconds, the request's CRA case panel says: "May be evidence for CRA-5 (CVE-2026-52910). This report mentions CVE-2026-52910; names Branch Router (affected firmware Branch Router 2.8, Branch Router 3.0); describes exploitation ("exploited", "rooted", "compromised"). Linking it does not start a clock." Choose **Link as evidence** (or **Dismiss**, or link it to another case). It then says "Linked as evidence to the exposure case CRA-5."

### 3.6 Decide
On CRA-5, **Review and confirm** opens "Confirm the suggested decisions. These decisions will be recorded in your name. You can undo each one.", listing "• Edge Gateway 3.4: affected" and the other three. **Record these decisions**: the card changes to the next action: record awareness when a report is linked as evidence, otherwise plan the fix. Each decision has **Undo** on the Exposure tab; **Decide per version** sets one version at a time.

### 3.7 Plan the fix
**Plan the fix** opens the Fix tab. **Plan the fix** for Branch Router opens "Plan the fix for Branch Router. Creates a linked task in CRA2 with the fix version "Branch Router 3.1". Releasing that version records the fix as available." **Create task in CRA2** creates the CRA2 task (CRA2-1) and the version "Branch Router 3.1". If a fix ships outside Jira, **Record fix available** records the date instead **(not verified on production)**.

### 3.8 Record awareness: the clocks start
**Record awareness** opens "Record awareness": the type (actively exploited vulnerability, Art 14(2), or severe incident, Art 14(4)), **Aware since** (now, in Europe/Berlin, editable to an earlier time), the products ("Preselected: Branch Router, named in the linked evidence"; one SRP notification per product), what the awareness is based on, and when the exploitation occurred if known. Before you confirm it shows the deadlines: "Early warning: due 22 Dec 2026 at 17:20 CET · Vulnerability notification: due 24 Dec 2026 at 17:20 CET · Final report: waiting for a corrective or mitigating measure to become available". **Record awareness and start the clocks**: the card counts down ("Early warning: 23 h 59 min left"), and a timeline shows every deadline to scale. The CRA status and CRA next deadline fields update, the overview lists the stages, and the case is assigned to the primary SRP representative if one is set.

### 3.9 Notifications: prepare, submit on the SRP, record
![The Notifications tab](submission/gallery/05-notifications.png)
One notification per product, with its stages: early warning, vulnerability notification and final report. **Prepare** opens the SRP fields in the order of the SRP glossary (v1.7), each with its value and source, for example "General information · Required · Exploited-list description, CVE record and Assets" and "Corrective or mitigating measures taken · Fix task CRA2-1", with **Edit** per field and a link **Open the SRP** (verified at 16:42 UTC). You copy the values into the SRP yourself. **Record submission** then asks whether it was submitted on the SRP or covered by another submission, when, the SRP reference (for example `DEMO-EW-0001`) and a note; **Undo** reverses it, and **Withdraw** removes a notification before anything is submitted **(Record submission, Undo and Withdraw not verified on production; they ran through the same backend in the development journey, `submission/proof/golden-journey-2026-12-21-v5.27.txt`)**.

### 3.10 Release the fix in Jira
Open **CRA2 › Releases › Branch Router 3.1**, then **Release** (choose "Ignore unresolved work items" if the task is still open). Early Warning records the fix as available, starts the final-report clock and marks Branch Router 3.1 as on the market. Verified twice on production: by hand at 13:54 UTC, and as the admin through Jira's REST API at 16:53 UTC. Afterwards the final report was due "4 Jan 2027, 17:53 CET (16:53 UTC)", 14 days after the release.

### 3.11 Answer the customer
On a linked report (CRA-6), or on the case's **Evidence** tab, **Answer the customer** opens a draft made only from what is recorded on the case: "Branch Router firmware 2.8 and 3.0 are affected by CVE-2026-52910" and, once the fix is available, "update to firmware 3.1, which fixes it". Before anything is decided it says that you are still checking. Under the text it lists its sources and what is still missing, such as interim advice. Edit it, then **Send to customer**: it becomes a public reply on the request, an internal note on the case says who sent it, and History records it. A sent reply cannot be taken back.

![The reply to the customer, drafted from the case](submission/gallery/10-customer-reply.png)

## 4. The Rovo agent "Early Warning analyst"

Open Rovo chat (**Ask Rovo** at the top of Jira), choose **Early Warning analyst** in the agent list, and ask. Its conversation starters are the same questions.

![The agent explains a case with sources](submission/gallery/03-rovo-answer.png)

| Prompt | What it does | Verified |
|---|---|---|
| `Explain the case for CVE-2026-52910.` | Calls get-case and gives the verdict per version, each with its source. | On development, 07:33 UTC (`submission/proof/rovo-chat-2026-12-21.md`); get-case on production over MCP |
| `Is Edge Gateway 4.1 affected by CVE-2026-52910?` | Calls check-exposure, which reads the live CVE record. | On development; check-exposure on production over MCP |
| `Draft the general information, severity and impact fields for the Branch Router vulnerability notification on the CVE-2026-52910 case.` | Calls draft-srp-fields and shows the drafts with their sources. Needs an open notification, so record awareness first. | **On production**, 13:47 UTC |
| `Save them.` | Rovo shows its own confirmation card; after you confirm, it calls save-field-draft for each field. | **On production**, 13:49 UTC: v21, v24 and v25 saved |
| `Which CRA notification deadlines are due next?` | Calls list-deadlines. | list-deadlines on production over MCP (section 5) |

![Rovo asks before the agent saves anything](submission/gallery/04-rovo-confirm.png)

- **It can:** work a case step by step (link the report, record the decisions, plan the fix), explain a case, check exposure, list deadlines, find cases, run the release gate, draft SRP fields, save a confirmed draft, and record a decision when you ask it to (with a VEX justification for "not affected").
- **A person confirms:** every write. Linking a report, recording a decision, planning a fix and saving a draft change data, so Rovo asks before running them. Saved drafts carry the **Agent draft** label in the panel's Prepare dialog, where you can **Edit** or **Revert** them; a decision made through the agent is labelled so and has **Undo**.
- **It never:** records awareness, decides on its own, or claims anything was submitted to ENISA. Case answers follow your own Jira access.

## 5. MCP: for a build engineer's agent and other AI clients

**Endpoint:** `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`. Any MCP client that speaks streamable HTTP with OAuth works: Claude Code, Claude Desktop, Cursor, VS Code or MCP Inspector.

1. A site admin switches the tools on first (section 2).
2. Connect, for example in Claude Code:
   ```bash
   claude mcp add --transport http cra-desk https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c
   ```
   Then run `/mcp`, sign in with your Atlassian account (OAuth 2.1) and choose your site.
3. Ask in plain words. The client picks the tool.

**The six tools** (production names; a development installation adds the suffix `_development`). They only read: writing stays in Jira and in Rovo, where a person confirms.

| Tool | What it answers |
|---|---|
| `release-gate` | May this build ship? From a build's SBOM (CycloneDX or SPDX JSON) or a recorded product and version: pass, review or fail, each finding with its fixed version. |
| `list-deadlines` | The open Article 14 stages across all cases, earliest first. |
| `check-exposure` | Is a firmware version affected by a CVE? One row per version, with the rule and its source. |
| `get-case` | A whole case: the vulnerability, each version's verdict and decision, the fix plan, notifications and evidence. |
| `find-cases` | Cases by CVE, product or state. |
| `draft-srp-fields` | The SRP fields of a notification stage, in the SRP's order, with each value's source. |

Each call runs with the signed-in person's Jira permissions: case tools need access to the CRA project, product tools to CRA2. Someone without access gets "You need access to CRA in Jira".

**Example, run on production at 16:32 UTC on 21 Dec 2026.** "Which CRA notification deadlines are due next?" called `list-deadlines` and answered:
```json
{
  "timeZone": "Europe/Berlin",
  "due": [
    { "case": "CRA-5", "cveId": "CVE-2026-52910", "product": "Branch Router", "stage": "Early warning",
      "due": "22 Dec 2026, 17:20 CET (16:20 UTC)", "timeLeft": "23 h 47 min left", "overdue": false },
    { "case": "CRA-5", "cveId": "CVE-2026-52910", "product": "Branch Router", "stage": "Vulnerability notification",
      "due": "24 Dec 2026, 17:20 CET (16:20 UTC)", "timeLeft": "2 days 23 h left", "overdue": false }
  ],
  "waiting": [
    { "case": "CRA-5", "cveId": "CVE-2026-52910", "product": "Branch Router", "stage": "Final report",
      "waitingFor": "a corrective or mitigating measure to become available" }
  ],
  "note": "Deadlines are calculated from the awareness time recorded on each case. You remain responsible for deciding and submitting on the ENISA Single Reporting Platform."
}
```
In the same minute, `release-gate` for `{"product": "Branch Router", "version": "3.0"}` answered "FAIL: 3 exploited vulnerabilities affect this build: CVE-2026-46300, CVE-2026-52910, CVE-2026-53362", fixed in kernel 6.12.91, 6.12.94 and 6.12.95, with CVE-2026-31431 and CVE-2026-53266 to review ("in range, but vulnerable code not present is likely"). Branch Router 3.1's full SBOM passes: see gallery image 7.

![The release gate over MCP: Branch Router 3.1's SBOM passes, 3.0 fails](submission/gallery/07-mcp-release-gate.png)

The gate compares versions only, so it errs on the safe side: it can list a CVE that a case suggests is not affected because of how the kernel is built (CVE-2026-46300 on Branch Router 3.0). A ready-made skill for a coding agent that runs the release script is in [`submission/skills/cra-desk-release-gate/SKILL.md`](submission/skills/cra-desk-release-gate/SKILL.md).

Over MCP the signed-in person is the caller, so an unattended CI pipeline with nobody signed in cannot call it today. The gate is for a build engineer's agent.

## 6. What happens without anyone clicking

| What | When | What it does | Seen on production |
|---|---|---|---|
| **Report created** (`avi:jira:created:issue`, filter `ignoreSelf: true`) | A person creates a work item | Reads a new request in the CRA project. If it names the CVE of an open case, or a product and firmware version that case affects, it puts a suggestion on the request's CRA case panel ("May be evidence for …"), adds an internal comment saying so, and notes it in the case's History. Words such as "exploited" or "compromised" make the suggestion stronger. If two cases match equally on product and version alone, it does not guess. It never links, decides or starts a clock by itself. | CRA-6 at 16:12 UTC: "report CRA-6: suggested as evidence for CRA-5" |
| **Version released** (`avi:jira:released:version`) | A person releases a version in CRA2 | Records the fix as available for that product on every case planned with that version, starts the final-report clock (14 days), and marks the firmware version as on the market in Assets. | 13:54 UTC: "version released Branch Router 3.1: CRA-5 (Branch Router), final report clock started" |
| **Hourly reminders** (scheduled, every hour) | Every hour | For a stage due within 6 hours, within 1 hour, or overdue, it adds an internal comment on the case that mentions the SRP representatives chosen on the admin page (the backup only from 1 hour). Jira then notifies them. It also turns "due" into "overdue" in the CRA status. | Every hour at :20 UTC, for example 16:20: "reminders: 0 sent for 0 cases with running clocks" |
| **New case notice** | A check opens a case | Adds an internal comment that mentions the primary representative chosen on the admin page, so Jira notifies them. Cases that only touch the example products notify nobody. | 22 Dec, about 01:46 UTC, with a test product: one internal comment on each of 4 new cases |
| **Nightly check** (scheduled, once a day) | Once every 24 hours | Rebuilds the exploited-vulnerability index from NVD, then runs the check. It opens a case only when a newly exploited vulnerability touches firmware you ship, and updates open cases. | Yes: it ran on production on 21 Dec at 22:37 UTC (admin page, trigger "scheduled"; 0 new cases) |
| **Job queue** (Forge async events) | Set up, Load example products, Check now, Refresh now, Add firmware version | Runs the long work in the background; the page shows progress and the result. | Every job in this guide |

**The `ignoreSelf` behaviour.** Forge drops events that Early Warning causes itself from the report trigger. That is intended: the work items Early Warning creates (exposure cases, CRA2 fix tasks) are not customer reports and must not be read as evidence. Nothing Early Warning does waits for one of its own events: each panel action, agent action and job writes its result directly. Early Warning has no trigger for status changes, and it never releases a version itself. We checked every path by hand on production on 21 Dec 2026: [`submission/proof/production-walk-2026-12-21.txt`](submission/proof/production-walk-2026-12-21.txt).

**Never automatic:** recording awareness, deciding "affected" or "not affected", submitting to the SRP, answering a customer, and closing a case. A person does each one, and each can be undone in Early Warning except a sent reply.

## 7. Reset and demo data

**The demo data.** **Load example products** adds a fictional maker (3 products, 7 firmware versions, the real OpenWrt release SBOMs) to Assets and runs the first check. `scripts/demo-customers.mjs` creates two fictional JSM customers with plus-addressed variants of the admin's own address (no real people) and can raise the demo report.

**Back to the starting state on your own site:**
1. Uninstall Early Warning (Settings › Apps › Manage apps). This clears its stored cases, notifications and settings, and turns the MCP switch off.
2. Delete the projects CRA and CRA2 (Settings › Spaces, then empty the trash) and the Assets schema "Early Warning products" (CRAD).
3. Install again, then **Set up Early Warning**, **Load example products** and switch the MCP tools on (section 2).

What it touches: only Early Warning's own projects, its Assets schema and its storage. Before deleting, `scripts/demo-reset.sh` checks that CRA and CRA2 carry Early Warning's own project property and that CRAD is "Early Warning products"; it stops if not.

**On our demo site (for developers):** `scripts/demo-reset.sh --yes --reinstall` does steps 1 to 3 on the production installation and then prints the browser steps (Set up, Load example products, MCP switch). The faster `scripts/demo-reset.sh --yes` keeps the installation and its MCP switch, but it clears storage through the test harness, which needs the key `CRA_HARNESS_KEY`: development has it, production does not. Production carried the key only during filming on 21 Dec 2026 (BLOCKERS.md 5) and once more for a few minutes at about 17:00 UTC, for the final reset of the demo site.

## 8. Limits and known gaps

- **No Forge LLM.** Early Warning makes no Forge LLM calls, so the Forge LLM spending cap that all installations share does not apply: a judge's run uses none of it. The Rovo agent's answers come from Rovo's own model and count towards the site's Rovo usage.
- **The lists are live.** Each check reads that day's exploited lists, so counts and cases change over time. Case keys depend on the order cases open: on a fresh site on 21 Dec 2026, CRA-1 to CRA-5 were CVE-2026-53266, CVE-2025-39964, CVE-2025-39682, CVE-2026-46300 and CVE-2026-52910. Find a case by its CVE if your keys differ.
- **Dates and time zones.** Deadlines are calendar hours from the awareness time a person records (24 hours, 72 hours, 14 days after a fix for the final report), shown in the organisation's time zone (Europe/Berlin by default). Early Warning does not extend deadlines for weekends or holidays; the CRA does not address them. This is not legal advice.
- **No SRP submission.** ENISA's Single Reporting Platform has no API. Early Warning prepares the fields and records what a person submitted.
- **SBOM coverage.** Only components with a CPE are matched (14 to 59 of 116 to 135 packages per demo firmware version); the rest are counted as not checked. 29 exploited CVEs had no product data in NVD yet on 21 Dec 2026.
- **Code presence is a suggestion.** "Vulnerable code not present" comes from the module packages in the SBOM; the case names the kernel option to confirm, and a person confirms it.
- **The release gate compares versions only** (section 5).
- **MCP needs a signed-in person** (OAuth), so it serves a build engineer's agent, not an unattended pipeline.
- **The case panel** appears per work item until an admin chooses "Show for all work items" once (section 3).
- **Not yet done:** a clean install on a second site with the installation link (BLOCKERS.md 4), and the link itself (section 2). 

## 9. Troubleshooting

| You see | Do |
|---|---|
| "Early Warning is still starting on this site: its job queue is not ready yet" | Wait a minute after installing, then click again. |
| "This site has no Assets …" when you set up | Assets comes with JSM Standard, Premium and Enterprise. Nothing was created; use a site with one of those plans and click **Set up Early Warning** again. |
| No CRA case panel on a work item | Click the **CRA case** button under the summary; to keep it on every case, choose **Show for all work items** in the panel's ••• menu. |
| The MCP client lists no Early Warning tools | Switch the tools on (section 2). Uninstalling and installing again turns the switch off. |
| A tool or the agent answers "You need access to CRA in Jira" | The client or Rovo is signed in as someone without access to the project. Sign in with an account that has it. |
| No suggestion on a new request | Early Warning found nothing that ties it to an open case (no CVE, product or firmware of an open case). Link it from the case's **Evidence** tab (**Link a report as evidence**). |
