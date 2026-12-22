# Devpost submission text: Early Warning

Paste these fields into the Devpost form. The items marked *(human)* are filled in at submission time.

Devpost does not render Mermaid. Where a diagram appears below, insert the matching PNG from `submission/diagrams/` (`user-flow.png`, `architecture.png`, `agent-drafts.png`) with the editor's image button. Add the first two to the image gallery as well.

**Image gallery:** the seven screenshots in `submission/gallery/`, in their numbered order, with the captions in `submission/gallery/README.md`. They are real frames of the demo site (cropped to the app, with no account names), and a real MCP client run.

- **Project name:** Early Warning
- **Tagline:** Hackers find your router before you do.
- **Category:** Apps for Specialized Industries (manufacturing: makers of connected products)
- **Bonus prize:** Best Marketplace published app (the form takes one). The app also has a Rovo agent and MCP tools.
- **Video:** *(human: YouTube link)*
- **Install link:** [Install Early Warning (production)](https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira)
- **Repository:** *(human: link, if published)*

---

## Inspiration

Since 11 September 2026, every maker of connected products sold in the EU has had a new duty. Under Article 14 of the Cyber Resilience Act, an actively exploited vulnerability in one of their products means:
- an early warning to ENISA within 24 hours of becoming aware;
- a notification within 72 hours;
- a final report once the fix is out.

Fines reach €15 million or 2.5% of worldwide turnover (Art 64(2)).

At a 50-to-500-person router or gateway maker, this lands on one product security lead, often also the head of firmware. Their day looks like this:
1. Watch the exploited lists. 178 CVEs were added to ENISA's EUVD exploited list between 11 Sep and 21 Dec 2026.
2. For each one, work out by hand whether any shipped firmware contains it: which kernel, which branch, whether the vulnerable code is even built in.
3. If a customer reports compromised devices, decide when the company became aware.
4. Type everything into ENISA's Single Reporting Platform, which has no API.

As one practitioner put it, the record of "what you knew, when you knew it, and why you decided" is what defends the decision. That record usually lives in someone's inbox.

In our research run, we checked the 156 vulnerabilities that CISA KEV added between 11 Sep and 18 Dec 2026 against 13 real OpenWrt firmware SBOMs. Five touched the Linux kernel in those images. In four of them, the vulnerable code was not shipped or not reachable. Only one, CVE-2026-52910, really mattered, and it hit 10 of the 13 images. The work is mostly noise, and it starts at the worst moment: after the alarm, under the clock.

CRA trackers already exist that run the clocks after a person qualifies a case. Early Warning moves the investigation before that point, so the case opens with the answer already there, and it gives a build engineer's agent a release gate over MCP.

## What it does

Early Warning moves the investigation before the clock and keeps the legal decisions with a person.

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

- **The overnight check.**
  - Every night it reads the EUVD exploited list (CISA KEV and EU KEV) and checks each new entry against the SBOM of every firmware version you ship. The firmware versions live in Assets.
  - It opens a Jira Service Management case only when shipped firmware is in range. On our demo site on 21 Dec 2026, the check went from reading the lists to five open cases in under 7 seconds.
- **A verdict per firmware version, with its evidence.**
  - Each verdict gives the rule ("6.12.71 is below the 6.12.94 fix on the 6.12 branch"), its source (the CNA's CVE record or NVD) and the fixed release on each kernel branch.
  - For Linux kernel CVEs, a code-presence check says whether the vulnerable code ships at all. For example: "no ebtables module package is in the SBOM; confirm CONFIG_BRIDGE_NF_EBTABLES is not built in".
  - Components that cannot be checked are counted and shown, never passed silently.
- **Suggestions a person confirms.** Early Warning suggests the VEX decision for each version, and a person confirms it in one dialog. It also suggests which firmware already contains the fix.
- **Customer reports become evidence.**
  - A request that names the CVE or product and describes exploitation ("two Branch Router units on firmware 3.0 were rooted") is suggested as evidence for the matching case.
  - Linking it records it but does not start any clock.
- **The clocks start only when a person says so.**
  - Being on an exploited list does not start the Article 14 clocks. Exploitation in your own product does (Commission Guidance paras 213 and 218).
  - A person records when they became aware. Early Warning then runs the early warning (24 h), the notification (72 h) and the final report (14 days after the fix).
  - It uses calendar hours in your time zone and sends reminders 6 h and 1 h before each deadline, and when one is overdue.
  - The fields "CRA status" and "CRA next deadline" work in queues and JQL.
- **SRP fields, ready to copy.**
  - Every field of each stage comes in the SRP glossary's order, drafted from the case's facts, each with its source.
  - The **Early Warning analyst** Rovo agent drafts the narrative fields. Its drafts are labelled, editable and revertable.
  - A person submits on the SRP and records the reference. Early Warning never submits anything.
- **The fix closes the loop.**
  - "Plan the fix" creates a version and a task in the firmware project.
  - Releasing that version in Jira records the fix as available and starts the final-report clock.
- **A release gate.** Any SBOM, or a recorded firmware version, can be checked against every exploited CVE before release. It is available on the admin page, in Rovo, and as an MCP tool for build agents.
- **History on every case.** Every suggestion, decision, deadline, draft and submission is recorded with who and when.

## How we built it (technology requirement)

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

Early Warning is a Forge app (`nodejs24.x`, UI Kit with native rendering). It integrates with Jira Service Management, Assets, Jira and Rovo:

| Forge module | Use |
|---|---|
| `jira:adminPage` | Setup, demo product line, firmware and SBOM upload, organisation and SRP representatives, release gate, data sources |
| `jiraServiceManagement:queuePage` | "CRA overview": due next, exposure cases, firmware × open cases |
| `jira:issuePanel` | "CRA case": Exposure, Fix, Notifications, Evidence and History tabs; evidence suggestions on reports |
| `jira:customField` × 2 | "CRA status" and "CRA next deadline" for queues and JQL |
| `scheduledTrigger` × 2 | Nightly check, hourly reminders |
| `trigger` × 2 | Work item created (evidence), version released (fix available) |
| `consumer` (Forge queue) | Setup, demo load, checks, index refresh, firmware upload |
| `rovo:agent`, `rovo:skill`, `action` × 8 | The Early Warning analyst agent, its Article 14 triage skill and its actions |
| `rovo:mcp` | Six read-only tools for any MCP client |

Setup creates everything it needs:
- a JSM service project (customer service template) with an internal "Exposure case" request type;
- a Jira software project for fix tasks and releases;
- an Assets schema for products, firmware versions and SBOM components.

The legal and matching logic lives in a pure engine with no Forge imports, tested with 111 tests against real CVE records, NVD answers and OpenWrt SBOMs. The tests include a render test that clicks every button of the panel. A scripted end-to-end check (`scripts/golden-journey.sh`) runs the whole journey on a live site in about a minute, checking every step.

Outbound calls are GET requests to four public sources: CISA, ENISA EUVD, NVD and cve.org. No customer data leaves Atlassian.

## Bonus: Best Marketplace published app

Since 11 September 2026, every maker of connected products sold in the EU has 24 hours to send an early warning once it learns that a flaw in its product is being exploited. The fines reach EUR 15 million or 2.5% of turnover (CRA, Art 64). The duty is new, it repeats, and it belongs to one person: the product security lead. That person is our buyer.

- **Listed as a paid app.** Atlassian does not let a licensed app be shared by install link, so the listing is a separate copy with its own app id, built by one script from the same code. Judges keep the free install link.
- **A licence that fails safely.** When a subscription ends the app becomes read-only. Cases, deadlines and drafts stay readable, and reminders for clocks that already run keep coming: we never switch off a legal deadline.
- **Built for a buyer's security review.** No server of ours, no customer data leaving Atlassian, four named hosts for public data, and a permission check before every change.
- **Priced to start small.** Free for up to 3 Jira Service Management agents, then from $3 per agent a month, falling with size.
- **Listing kit:** texts, images, pricing and the security answers are in [submission/marketplace/](https://github.com/thexplorers42/cra-desk/blob/main/submission/marketplace/LISTING.md).

Submitted to the Atlassian Marketplace on 22 December 2026, pending approval. Review ticket: [ECOHELP-201245](https://ecosystem.atlassian.net/browse/ECOHELP-201245). The copy under Marketplace review is the version before the customer reply and new-case mention; both ship in its next version.

## Also: a Rovo agent that works the case

The **Early Warning analyst** (`rovo:agent`) works a case with a person, one confirmed step at a time:
- it reads the case and shows a plan that says which steps it can take and which only the person can (`get-case`);
- it links the customer's report (`link-evidence`), records the decision for each product (`record-decision`), then creates the fix task and the firmware version in Jira (`plan-fix`);
- Rovo asks the person to confirm each write, and each write returns what is still open.

It also answers and drafts, from the same facts as the case panel:
- it explains a case version by version, with sources (`get-case`);
- it answers "is Edge Gateway 4.1 affected by CVE-2026-52910?" from the live CVE record (`check-exposure`);
- it lists what is due (`list-deadlines`);
- it drafts the SRP narrative fields (general information, severity, impact, user actions) from the case's facts (`draft-srp-fields`);
- it saves drafts only after the person says so (`save-field-draft`).

The drafts appear in the case panel with an **Agent draft** label and the source "Drafted by the Early Warning analyst agent; check it". The person can edit them (relabelled as theirs) or revert them.

The agent answers only with what the person asking can see in Jira: every action checks the caller's permissions first.

**Run for real, on production.** On 22 Dec 2026 the agent worked the CVE-2026-52910 case in Rovo chat. It showed its plan, and after three confirmed review cards the customer report was linked, three decisions were recorded and the fix task was created. `forge logs` shows each call made as that person (`submission/proof/rovo-chat-production-2026-12-22.md`).

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Atlassian Sans, Segoe UI, Helvetica Neue, Helvetica, Arial","background":"#FFFFFF","primaryColor":"#E9F2FE","primaryBorderColor":"#1868DB","primaryTextColor":"#292A2E","textColor":"#292A2E","secondaryColor":"#F8F8F8","tertiaryColor":"#FFFFFF","lineColor":"#505258","edgeLabelBackground":"#FFFFFF","clusterBkg":"#F8F8F8","clusterBorder":"#DDDEE1","titleColor":"#505258","actorBkg":"#E9F2FE","actorBorder":"#1868DB","actorTextColor":"#292A2E","actorLineColor":"#DDDEE1","signalColor":"#505258","signalTextColor":"#292A2E","noteBkgColor":"#FFF5DB","noteBorderColor":"#E06C00","noteTextColor":"#292A2E"}}}%%
sequenceDiagram
    actor Lead as Product security lead
    participant Agent as Rovo agent<br/>Early Warning analyst
    participant App as Early Warning
    Lead->>Agent: Draft the general information, severity and impact fields<br/>for the Branch Router notification on CRA-5
    Agent->>App: draft-srp-fields (read only)
    App-->>Agent: the case's facts, each with its source
    Agent-->>Lead: proposed text for each field, with sources
    Lead->>Agent: Save them.
    Agent->>App: save-field-draft, once per field
    App-->>Agent: saved as Agent draft
    Lead->>App: opens Notifications in the CRA case panel
    App-->>Lead: fields labelled Agent draft, to edit or revert
    Note over Lead,App: The agent cannot record awareness or a submission. A person submits on ENISA's SRP.
```

The agent's **reusable `rovo:skill`**, *cra-article-14-triage*, encodes the triage method:
- one line per version with the rule and source;
- code-presence evidence with its confidence;
- "what would make it reportable" rather than "you must report".

A second skill, *work-exposure-case*, holds the order of the work and the rule for each step.

**Built for other agents too.** The ten actions are ordinary `action` modules with described inputs. `get-case` and the three case writes return `openSteps`: each open step, who takes it, and the action with its inputs filled in. Another agent can follow that list without knowing the process.

**Guard rails:**
- The agent never records awareness or a submission, and never claims compliance or that anything was sent to ENISA.
- It writes only after the person confirms Rovo's review card. A decision has Undo in the case panel.

## Also: Atlassian MCP

Early Warning's `rovo:mcp` module exposes six read-only tools:
- `release-gate`
- `check-exposure`
- `list-deadlines`
- `get-case`
- `find-cases`
- `draft-srp-fields`

The useful client is not a chat window: it is the **build engineer's coding agent** (Claude Code, Cursor, VS Code), signed in to the site as that engineer. Before a release is tagged, it sends the build's full SBOM (CycloneDX or SPDX JSON, about 17 KB for an OpenWrt image) to `release-gate` and gets pass, review or fail in about a second. The answer comes with the exploited vulnerabilities found, their fixed versions, and what could not be checked. Shipping without known exploitable vulnerabilities is an essential requirement of the CRA (Annex I Part I(2)(a)), so the gate belongs in the release step, not in a person's memory.

The MCP server signs a person in with OAuth, so the agent works with that person's access, and Early Warning checks it on every call with Jira's own permissions: the case tools need access to the CRA service project, the gate and check-exposure need CRA or the firmware project CRA2. A pipeline with no person signed in is not something Forge MCP offers today, so we do not claim one.

**Run for real, on production.** On 22 Dec 2026 an MCP client signed in with OAuth 2.1 called all six tools through the Forge MCP endpoint. The gate took a full 17 KB OpenWrt SBOM and answered PASS for Branch Router 3.1, and FAIL for 3.0 with three exploited kernel CVEs and the version that fixes each. `forge logs` shows every call arriving as the signed-in person (`submission/proof/mcp-client-production-2026-12-22.txt`). The same actions refused to answer a JSM customer who cannot see the projects.

We ship an open-source **`SKILL.md` for third-party agents** (`submission/skills/cra-desk-release-gate/SKILL.md`, MIT). It tells any MCP-capable agent:
- how to find the SBOM in OpenWrt, Yocto or Buildroot output;
- how to call the gate and act on each result;
- to stop the release on fail or review (a non-zero exit when it runs the release script);
- never to call a build "compliant" or record awareness.

In the film, the firmware team's agent asks "may Branch Router 3.1 ship?". On 21 Dec 2026 the gate answered PASS: 13 identified products (46 packages) checked against 1,896 exploited CVEs, and 84 packages without an identifier not checked. The gate reads the live lists, so a vulnerability listed tomorrow can turn the same build into a fail; that is why the agent asks before each release. Releasing the version in Jira then starts the final-report clock on the security lead's case.

**Judges:** the MCP tools are off by default on each site. An admin enables them in admin.atlassian.com under Apps › Sites › your site › Connected apps › Early Warning › View app details, then under "Expose tools to MCP-compatible apps" Enable tools › Enable. The endpoint is `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`.

## Challenges we ran into

- **Reading the law precisely.**
  - "Awareness" is not "listed in KEV". The final report for an exploited vulnerability counts from the fix, not from the notification.
  - Deadlines are calendar hours. We modelled the two timestamps the Commission Guidance implies (signal and awareness) and computed from the legal trigger rather than mirroring the SRP's own counters, which differ (ENISA SRP FAQ Q26).
- **Kernel version ranges.** The kernel CNA publishes a fixed version per stable branch. NVD sometimes gives one coarse range. We use the CNA's ranges first, cross-check with NVD, and flag disagreements.
- **"Is the code even there?"** We map a CVE's program files to kernel subsystems, and those to OpenWrt module packages (checked against OpenWrt's own package definitions). The result is a suggestion with evidence, never a silent "not affected".
- **Platform details found on a live site:**
  - Jira hides app fields that are not on a screen, so setup adds them, but only to screens the project owns.
  - The default JSM automation reopens resolved requests on any comment, so Early Warning never comments on closed work items.
  - Forge queues refuse pushes for a minute after a deploy, so pushes are retried with a plain message.

## Accomplishments that we're proud of

- The whole journey runs on a fresh install, checked step by step by a script: report, evidence, decisions, fix plan, awareness, SRP fields, agent draft, submission, release gate, Jira release, final-report clock, reminders.
- Real data end to end: live exploited lists, real CVE records, and real OpenWrt SBOMs.
- Every AI output shows its source and can be edited and reverted, and every consequential step asks a person first.

## What we learned

The valuable automation here is not writing the report; it is doing the investigation early. On the demo product line (7 firmware versions, 6 of them shipped), the 178 vulnerabilities added to ENISA's EUVD exploited list between 11 Sep and 21 Dec 2026 opened five cases, and in four of those the vulnerable code was not shipped or not reachable. Once the answer is ready before the question arrives, the 24-hour clock becomes a manageable task.

## What's next

- Yocto and Buildroot SBOM conventions beyond OpenWrt (kernel config upload to confirm code presence automatically).
- A per-product security advisory page in Confluence, generated from the case.
- A signed web trigger for unattended build pipelines, next to the MCP tools that act for a signed-in person.
- Approval of the Marketplace listing, which is submitted and pending.

## Built with

Atlassian Forge, Jira Service Management, Assets, Jira, Rovo (agents, skills, actions), Forge MCP (`rovo:mcp`), UI Kit, Forge KVS, Forge queues, Node.js 24, CISA KEV, ENISA EUVD, NVD API 2.0, CVE Program records, OpenWrt SBOMs (CycloneDX).

## Try it

Install with the link above, then follow `submission/JUDGE-INSTALL.md`:
1. Set up.
2. Load example products.
3. Open the case for CVE-2026-52910 (CRA-5 on a fresh site; the lists are live, so the guide names cases by CVE).

You need Jira Service Management Standard, Premium or Enterprise, because Early Warning keeps products and SBOMs in Assets (on a site without it, setup says so and creates nothing), and Rovo for the agent. A Forge demo site (`forge site provision`) has both; free Cloud developer sites do not include Rovo. To use the MCP tools, an admin must enable them first (see above).

Early Warning helps prepare and track CRA Article 14 notifications. It is not legal advice and does not submit anything to ENISA. The demo maker, its products and customers are fictional; the firmware contents and vulnerability data are real.

## AI assistance

*(human: review and adjust)* This entry was built with an AI coding agent (Claude Code), directed by the entrant: research, code, tests, documents and diagrams. Libraries used: the Forge SDKs, React, esbuild and react-test-renderer. The diagrams are written in Mermaid and exported with mermaid-cli. No pre-existing project code was used. The commit history shows the build.
