# Devpost submission text: CRA Desk

Paste these fields into the Devpost form. The items marked *(human)* are filled in at submission time.

- **Project name:** CRA Desk
- **Tagline:** The EU Cyber Resilience Act vulnerability desk in Jira Service Management. The list starts the investigation; you start the clock.
- **Category:** Apps for Specialized Industries (manufacturing: makers of connected products)
- **Bonus prizes:** Best app with Atlassian MCP; Best Agents
- **Video:** *(human: YouTube link)*
- **Install link:** *(human: the distribution link)*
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

We ran the 156 vulnerabilities that CISA KEV added between 11 Sep and 18 Dec 2026 against 13 real OpenWrt firmware SBOMs. Five touched the Linux kernel in those images. In four of them, the vulnerable code was not shipped or not reachable. Only one, CVE-2026-52910, really mattered, and it hit 10 of the 13 images. The work is mostly noise, and it starts at the worst moment: after the alarm, under the clock.

## What it does

CRA Desk moves the investigation before the clock and keeps the legal decisions with a person.

- **The overnight check.**
  - Every night it reads the EUVD exploited list (CISA KEV and EU KEV) and checks each new entry against the SBOM of every firmware version you ship. The firmware versions live in Assets.
  - It opens a Jira Service Management case only when shipped firmware is in range. On our demo site, the check went from reading the lists to five open cases in 8 seconds.
- **A verdict per firmware version, with its evidence.**
  - Each verdict gives the rule ("6.12.71 is below the 6.12.94 fix on the 6.12 branch"), its source (the CNA's CVE record or NVD) and the fixed release on each kernel branch.
  - For Linux kernel CVEs, a code-presence check says whether the vulnerable code ships at all. For example: "no ebtables module package is in the SBOM; confirm CONFIG_BRIDGE_NF_EBTABLES is not built in".
  - Components that cannot be checked are counted and shown, never passed silently.
- **Suggestions a person confirms.** CRA Desk suggests the VEX decision for each version, and a person confirms it in one dialog. It also suggests which firmware already contains the fix.
- **Customer reports become evidence.**
  - A request that names the CVE or product and describes exploitation ("two Branch Router units on firmware 3.0 were rooted") is suggested as evidence for the matching case.
  - Linking it records it but does not start any clock.
- **The clocks start only when a person says so.**
  - Being on an exploited list does not start the Article 14 clocks. Exploitation in your own product does (Commission Guidance paras 213 and 218).
  - A person records when they became aware. CRA Desk then runs the early warning (24 h), the notification (72 h) and the final report (14 days after the fix).
  - It uses calendar hours in your time zone and sends reminders 6 h and 1 h before each deadline, and when one is overdue.
  - The fields "CRA status" and "CRA next deadline" work in queues and JQL.
- **SRP fields, ready to copy.**
  - Every field of each stage comes in the SRP glossary's order, drafted from the case's facts, each with its source.
  - The **CRA Desk analyst** Rovo agent drafts the narrative fields. Its drafts are labelled, editable and revertable.
  - A person submits on the SRP and records the reference. CRA Desk never submits anything.
- **The fix closes the loop.**
  - "Plan fix" creates a version and a task in the firmware project.
  - Releasing that version in Jira records the fix as available and starts the final-report clock.
- **A release gate.** Any SBOM, or a recorded firmware version, can be checked against every exploited CVE before release. It is available on the admin page, in Rovo, and as an MCP tool for build agents.
- **History on every case.** Every suggestion, decision, deadline, draft and submission is recorded with who and when.

## How we built it (technology requirement)

CRA Desk is a Forge app (`nodejs24.x`, UI Kit with native rendering). It integrates with Jira Service Management, Assets, Jira and Rovo:

| Forge module | Use |
|---|---|
| `jira:adminPage` | Setup, demo product line, firmware and SBOM upload, organisation and SRP representatives, release gate, data sources |
| `jiraServiceManagement:queuePage` | "CRA overview": due next, exposure cases, firmware × open cases |
| `jira:issuePanel` | "CRA case": Exposure, Fix, Notifications, Evidence and History tabs; evidence suggestions on reports |
| `jira:customField` × 2 | "CRA status" and "CRA next deadline" for queues and JQL |
| `scheduledTrigger` × 2 | Nightly check, hourly reminders |
| `trigger` × 2 | Work item created (evidence), version released (fix available) |
| `consumer` (Forge queue) | Setup, demo load, checks, index refresh, firmware upload |
| `rovo:agent`, `rovo:skill`, `action` × 8 | The CRA Desk analyst agent, its Article 14 triage skill and its actions |
| `rovo:mcp` | Six read-only tools for any MCP client |

Setup creates everything it needs:
- a JSM service project (customer service template) with an internal "Exposure case" request type;
- a Jira software project for fix tasks and releases;
- an Assets schema for products, firmware versions and SBOM components.

The legal and matching logic lives in a pure engine with no Forge imports, tested with 71 tests against real CVE records, NVD answers and OpenWrt SBOMs. The tests include a render test that clicks every button of the panel. A scripted end-to-end check (`scripts/golden-journey.sh`) runs the whole journey on a live site in 46 seconds.

Outbound calls are GET requests to four public sources: CISA, ENISA EUVD, NVD and cve.org. No customer data leaves Atlassian.

## Bonus: Best app with Atlassian MCP

CRA Desk's `rovo:mcp` module exposes six read-only tools:
- `release-gate`
- `check-exposure`
- `list-deadlines`
- `get-case`
- `find-cases`
- `draft-srp-fields`

The useful client is not a chat window: it is the **firmware team's build agent**. Before a release is tagged, it sends the build's SBOM to `release-gate` and gets pass, review or fail. The answer comes with the exploited vulnerabilities found, their fixed versions, and what could not be checked. Shipping without known exploitable vulnerabilities is an essential requirement of the CRA (Annex I Part I(2)(a)), so the gate belongs in CI, not in a person's memory.

We ship an open-source **`SKILL.md` for third-party agents** (`submission/skills/cra-desk-release-gate/SKILL.md`, MIT). It tells any MCP-capable agent:
- how to find the SBOM in OpenWrt, Yocto or Buildroot output;
- how to call the gate and act on each result;
- to exit non-zero in CI;
- never to call a build "compliant" or record awareness.

In the film, the firmware team's agent asks "may Branch Router 3.1 ship?". The gate answers PASS: 13 identified products (46 packages) checked against 1,896 exploited CVEs, and 84 packages without an identifier not checked. Releasing the version in Jira then starts the final-report clock on the security lead's case.

**Judges:** the MCP tools are off by default on each site. An admin enables them in admin.atlassian.com under Apps › Sites › your site › Connected apps › CRA Desk › Enable tools. The endpoint is `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`.

## Bonus: Best Agents

The **CRA Desk analyst** (`rovo:agent`) works on the same facts as the case panel:
- it explains a case version by version, with sources (`get-case`);
- it answers "is Edge Gateway 4.1 affected by CVE-2026-52910?" from the live CVE record (`check-exposure`);
- it lists what is due (`list-deadlines`);
- it drafts the SRP narrative fields (general information, severity, impact, user actions) from the case's facts (`draft-srp-fields`);
- it saves drafts only after the person says so (`save-field-draft`).

The drafts appear in the case panel with an **Agent draft** label and the source "Drafted by the CRA Desk analyst agent; check it". The person can edit them (relabelled as theirs) or revert them.

The agent's **reusable `rovo:skill`**, *cra-article-14-triage*, encodes the triage method:
- one line per version with the rule and source;
- code-presence evidence with its confidence;
- "what would make it reportable" rather than "you must report".

Other agents can use the skill and the eight actions.

**Guard rails:**
- The agent never records awareness or a submission, and never claims compliance or that anything was sent to ENISA.
- It records a decision only when asked, through an action the person sees.

## Challenges we ran into

- **Reading the law precisely.**
  - "Awareness" is not "listed in KEV". The final report for an exploited vulnerability counts from the fix, not from the notification.
  - Deadlines are calendar hours. We modelled the two timestamps the Commission Guidance implies (signal and awareness) and computed from the legal trigger rather than mirroring the SRP's own counters, which differ (ENISA SRP FAQ Q26).
- **Kernel version ranges.** The kernel CNA publishes a fixed version per stable branch. NVD sometimes gives one coarse range. We use the CNA's ranges first, cross-check with NVD, and flag disagreements.
- **"Is the code even there?"** We map a CVE's program files to kernel subsystems, and those to OpenWrt module packages (checked against OpenWrt's own package definitions). The result is a suggestion with evidence, never a silent "not affected".
- **Platform details found on a live site:**
  - Jira hides app fields that are not on a screen, so setup adds them, but only to screens the project owns.
  - The default JSM automation reopens resolved requests on any comment, so CRA Desk never comments on closed work items.
  - Forge queues refuse pushes for a minute after a deploy, so pushes are retried with a plain message.

## Accomplishments that we're proud of

- The whole journey runs on a fresh install, checked step by step by a script: report, evidence, decisions, fix plan, awareness, SRP fields, agent draft, submission, release gate, Jira release, final-report clock, reminders.
- Real data end to end: live exploited lists, real CVE records, and real OpenWrt SBOMs.
- Every AI output shows its source and can be edited and reverted, and every consequential step asks a person first.

## What we learned

The valuable automation here is not writing the report; it is doing the investigation early. Of 178 newly exploited vulnerabilities, five touched our demo firmware, and in four of those the vulnerable code was not shipped or not reachable. Once the answer is ready before the question arrives, the 24-hour clock becomes a manageable task.

## What's next

- Yocto and Buildroot SBOM conventions beyond OpenWrt (kernel config upload to confirm code presence automatically).
- Customer replies ("are we affected by CVE X?") drafted from the same verdicts, with the Article 14(8) user information.
- A per-product security advisory page in Confluence, generated from the case.
- A Marketplace listing.

## Built with

Atlassian Forge, Jira Service Management, Assets, Jira, Rovo (agents, skills, actions), Forge MCP (`rovo:mcp`), UI Kit, Forge KVS, Forge queues, Node.js 24, CISA KEV, ENISA EUVD, NVD API 2.0, CVE Program records, OpenWrt SBOMs (CycloneDX).

## Try it

Install with the link above, then follow `submission/JUDGE-INSTALL.md`:
1. Set up.
2. Load demo product line.
3. Open CRA-5.

You need a site with Rovo for the agent: a Forge demo site (`forge site provision`); free Cloud developer sites do not include Rovo. To use the MCP tools, an admin must enable them first (see above).

CRA Desk helps prepare and track CRA Article 14 notifications. It is not legal advice and does not submit anything to ENISA. The demo maker, its products and customers are fictional; the firmware contents and vulnerability data are real.

## AI assistance

*(human: review and adjust)* This entry was built with an AI coding agent (Claude Code), directed by the entrant: research, code, tests and documents. Libraries used: the Forge SDKs, React, esbuild and react-test-renderer. No pre-existing project code was used. The commit history shows the build.
