# JUDGING-PLAN.md: working backwards from the five criteria

## Targets (decided 2026-12-21; logged in DECISIONS.md)

- **Category: Apps for Specialized Industries.** The category text covers "healthcare, finance, manufacturing, automotive, or other fields". CRA Desk serves manufacturers of connected devices, a regulated manufacturing duty that has applied since 11 Sep 2026. It is not a generic software-team tool: the logic is firmware, SBOMs, kernel modules, EU Member States and SRP filings.
- **Bonus 1: Best app with Atlassian MCP (`rovo:mcp`).** External agents use the desk:
  - a firmware CI agent calls **`cra_release_gate`** with a build's SBOM before release. Shipping without known exploitable vulnerabilities is an essential requirement (Annex I Part I(2)(a)), and "known" means listed in public databases (Guidance para 233);
  - any MCP client can ask **`cra_check_exposure`** ("are we affected by CVE X?").

  An open-source `SKILL.md` for third-party agents ships in the repo.
- **Bonus 2: Best Agents (`rovo:agent` + reusable `rovo:skill` + `rovo:action`).** The "CRA Desk analyst" agent:
  - explains cases;
  - drafts SRP sections and customer replies with sources;
  - records decisions only after a person confirms.

  Its actions and skill can be reused by other agents.
- **Not targeted:**
  - **Teamwork Graph**: no natural object type for vulnerabilities or SBOMs; forcing it would be a gimmick.
  - **Marketplace prize**: requires a listing or review ticket, which the build rules forbid us to create. We still do the Marketplace-readiness polish: privacy note, icons, docs, `app.rovo` metadata.

**Known competition (do not claim "first").**
- Clearlane's "Cyber Resilience Act (CRA): SBOM & Vulnerability Management" Jira app (v3.29.0, 15 Dec 2026) runs Art 14 clocks after a person qualifies a case, and its Rovo agent is read-only (research/competitors.md).
- Among 1,392 indexed hackathon entries, the nearest are "R155 Desk" (automotive vulnerability triage) and "Advisory Range Check".

Our difference is **who does the investigation and when**. Every exploited CVE is checked against every shipped firmware version overnight, including whether the vulnerable code is shipped at all. That happens before anyone notices, so the legal clock (which only a person may start) starts with the answer already there.

## Criterion by criterion

### 1. Technological Implementation (20%, also the tie-breaker)
**What the judge does:**
- installs from the link;
- opens *Apps → CRA Desk setup* and clicks **Set up demo** (creates the CRA service project, the firmware project, an Assets schema with 3 products, 7 firmware versions and their real components);
- clicks **Check now**.

Within a minute, real exploited CVEs appear as cases.

**Why it scores:**
- **Not a wrapper.** Four live public sources (CISA KEV, ENISA EUVD, NVD 2.0, CVE.org) are joined against per-version SBOMs, with:
  - version-range logic for per-branch kernel fixes, letter suffixes, wildcards and snapshot versions;
  - a code-presence analysis (kernel files → subsystems → shipped module packages).

  90 tests (`npm test`); the engine tests run on real records.
- **Deep, native integration:**
  - JSM service project, request types, queue page and issue panel;
  - Assets objects (schema, types, references);
  - Jira Software versions: the release event starts the final-report clock;
  - Forge custom fields for queue columns and JQL;
  - scheduled trigger and async consumer;
  - Rovo agent, actions and skill;
  - `rovo:mcp`.
- **Human gates:**
  - awareness is recorded by a person;
  - "not affected" decisions, SRP submissions and customer replies are confirmed by a person;
  - every AI output is editable and shows its source.
- **Robustness:**
  - NVD backlog → falls back to CNA data;
  - CNA/NVD disagreement → flagged, not hidden;
  - components without CPE → counted and shown as "not checked";
  - rate limits → backoff;
  - idempotent setup and sync.
- **Proof:** `forge logs` lines for the scheduled sync, every MCP tool call and every agent action. An architecture slide.

### 2. Design (20%)
**What the judge sees:**
- **The first screen answers the main question.** The queue page "CRA overview" shows:
  - what is due next (clock, stage, named filer);
  - which firmware versions are exposed (versions × open cases);
  - when the last check ran.
- **The case panel** in the agent view has three calm sections:
  1. *Exposure*: a table per firmware version (verdict, rule, fix, code presence);
  2. *Decision*: confirm a suggestion, plan the fix, or record awareness;
  3. *Notifications*: stage cards with due times, copy-ready SRP fields and a record of each submission.
- **Native look:**
  - Forge UI Kit only; Atlassian lozenges, tables, section messages and modals;
  - plain Jira language: issue, request type, field, queue;
  - no gimmick names.
- **Every state designed:** empty (no SBOMs yet → "Add a firmware version"), loading, error ("NVD did not answer; using the CVE record only"), and "nothing found" spelled out as "no exploited vulnerabilities match the 14 identified components; 116 components have no identifier and were not checked".

### 3. Potential Impact (20%)
**Named user and real pain (USER.md):**
- the product security lead at an EU connected-device maker;
- job ads from NXP, Lenovo, CalAmp and Omnissa;
- 54 cited practitioner quotes;
- the law has applied since 11 Sep 2026: fines up to EUR 15 M / 2.5 % (Art 64(2)); the 24 h window (Art 14(2)(a)); the SRP has no API (ENISA FAQ Q15).

**Measured, not invented:**
- 156 KEV entries since 11 Sep 2026 × 13 real OpenWrt firmware SBOMs → 5 kernel CVEs touch them;
- for 4 of the 5 the vulnerable code is not shipped or not reachable (suggested with evidence);
- 1 (CVE-2026-52910) affects 10 of 13 images and names the fixed version per branch;
- we will time the end-to-end check on the demo site and quote that number.

**Before and after** (the USER.md table): 7 manual steps become 4 decisions.

### 4. Innovation (20%)
**One moment judges haven't seen, in the first 30 s:** an exploited Linux kernel CVE lands overnight. By morning the case already says which firmware versions contain it, and that in three other cases the vulnerable code isn't even shipped (no ebtables, AF_ALG or kTLS module in the SBOM), with the evidence.

**The approach shift (Skydive question: who does the work, and when?):**
- **Before:** the work starts after the alarm, under a 24 h clock.
- **After:** the investigation runs ahead of time, and the person only makes the decisions the law reserves for them.

**Faithful to the law.** We model the two timestamps the Commission Guidance implies:
- *signal received* (automatic);
- *awareness determined* (a person; para 213).

The final-report clock starts from the Jira release that makes the fix available (Art 14(2)(c)), not from the 72 h report. SRP counters get this wrong (ENISA FAQ Q26).

**Agents talk to agents.** The firmware pipeline's agent asks the desk (MCP) whether a build may ship.

### 5. Presentation (20%)
**A 3-minute, story-first video** (script in the submission kit):
1. **A person in a moment:** Monday 08:30, a product security lead at a router maker. Five kernel CVEs were added to KEV over the weekend.
2. **The pain:** under the CRA, hours of "are we affected?" for each CVE, and a 24 h clock if one is exploited in their product.
3. **The shift:** the desk has already done it.
4. **Proof on real data:**
   - CVE-2026-52910;
   - real OpenWrt SBOMs;
   - real fixed versions;
   - a customer's exploitation report → awareness → early-warning draft → recorded submission → fix release starts the final-report clock;
   - a CI agent's release gate passes the new firmware.
5. **The payoff:** "the investigation is done before the clock starts".

**Supporting material:**
- the end-to-end flow inside the first 2 minutes (judges need not watch past 5);
- an architecture slide;
- the README runs from a fresh clone;
- the submission notes a demo site with Rovo and how to enable the MCP tools.

## Risks to scoring and mitigations

| Risk | Mitigation |
|---|---|
| The judge's site has no CRA data | One-click demo setup with real SBOMs, idempotent, under a minute. Documented manual path for a judge's own SBOM. |
| Live feeds change by judging day | The demo CVEs stay in KEV, and the sync is incremental. JUDGE-INSTALL.md names cases by CVE and gives counts and keys as of 21 Dec 2026. A fresh site opens cases oldest listing first, so a CVE listed later never takes an earlier key. |
| MCP tools off by default | Submission and setup page say how to enable them (Admin → Apps → Sites → the site → Connected apps → CRA Desk → View app details → Enable tools). |
| A legal claim the judges see as overreach | Only the wording from legal.md §12. 13: "helps you prepare and track CRA Article 14 notifications"; never "compliant", never "submits to ENISA". |
| A shallow-wrapper perception | The video shows varied inputs: three different verdict types; a second CVE (OpenSSH, letter-suffix versions); a coarse CNA range overruled by NVD with the conflict flagged. |
