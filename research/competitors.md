# Competitors: tools that do parts of the CRA vulnerability desk

Compiled on 2026-12-21. **Verified** means I read the vendor's own page or listing today. **Snippet** means I saw only a search-result summary. **Known** means general product knowledge that I did not re-check today; confirm it before quoting it in the video or the submission.

Columns: **Clocks**: does it track the Article 14 24 h, 72 h and final-report deadlines? **ENISA draft**: does it prepare the SRP early-warning, notification and final-report content? **Intake**: does it receive outside reports (CVD)? **In Jira**: does it run inside Jira or JSM?

## 0. The one that matters most: Clearlane CRA, already on the Atlassian Marketplace

**"Cyber Resilience Act (CRA): SBOM & Vulnerability Management" by Clearlane Apps.** Jira Cloud, Forge ("Runs on Atlassian"). Version 3.29.0, released 2026-12-15. No reviews yet. Also listed for Isolated Cloud. Verified: https://marketplace.atlassian.com/apps/1921641504/cyber-resilience-act-cra-sbom-vulnerability-management and https://clearlaneapps.com/cra/

What it does, from its own pages:
- **Clocks: yes.** "A signed qualification records awareness; the 24 h, 72 h and final report clocks follow." The final report is due 14 days after a fix, or one month after the notification for an incident. JQL fields include `craNextDue` and `craOverdue`.
- **ENISA draft: yes, as fields to paste.** "For each report, the app prepares every field with the platform's own label and length limit, marks what is required, and lets you copy them one by one or all at once. Clearlane CRA never submits anything on your behalf."
- **SBOM, per version: yes.** It imports CycloneDX or SPDX JSON per version. A search such as "lodash <4.17.21", "xz-utils 5.6.0" or a purl checks version ranges, and "one click opens a case for all the versions found". It also records products, CRA class, Member States and support periods, and warns about versions on the market without an SBOM.
- **Scanner input: yes.** It adds a CRA panel to Snyk, Dependabot, GitHub, Mend, Trivy, Grype and Sonatype work items.
- **Intake: yes, as of v3.29.0.** "Name the projects where reports arrive (for instance a service project with a portal form) and an owner. Each new work item there opens a case within the hour, with the date the reporter should hear back."
- **Advisory and evidence:** a CSAF 2.0 advisory, an Art. 14(8) user notice and a PDF evidence file with electronic signatures, kept 10 years per Art. 13(13). The UI is in English, French and German.
- **Rovo: yes, but read-only.** "It answers from the app's own records ... and it only reads: it never changes anything." "Clearlane adds no AI model of its own."
- **Reminders: daily email only.** "Each owner gets one reminder e-mail a day from Jira."
- A sister app covers NIS2 incident reporting. One founder runs the company (Maxime Ragionieri).

**What it does not show (based only on its public pages; a free trial would settle these):**
1. **The clock does not start itself.** The flow begins when a person opens a scanner or report work item and qualifies it ("Qualify and sign"). The pages never mention a scheduled watch of CISA KEV or EUVD against the stored SBOMs that opens a case without a human noticing first.
2. **No paging for a 24-hour clock.** One email a day cannot protect a 24 h deadline over a weekend. Nothing mentions JSM SLAs, on-call schedules or escalation to the named SRP representatives.
3. **The SBOM inventory lives in app storage.** Nothing places it in JSM Assets, so service agents, Automation and other apps cannot see it.
4. **The Rovo agent only reads.** It does not draft the early-warning narrative, the user notice or a customer reply, and it does not answer "which shipped versions contain libX < 2.3?" as an MCP tool for other agents.
5. **Customers cannot self-serve "am I affected by CVE X?"** through a portal. (Omnissa's job ad lists this as a PSIRT duty, voices Q18.)

**Implication for us:** the brief's core features (three clocks, ENISA fields, SBOM per version, JSM intake, a Rovo agent) are already on the Marketplace, released six days ago. A hackathon entry must clearly be the **"the clock starts itself"** product, not a second copy of this one.

## 1. CRA compliance and reporting platforms (outside Jira)

| Tool | What it does | Clocks | ENISA draft | Intake | In Jira | Evidence |
|---|---|---|---|---|---|---|
| **CVD Portal** (cvdportal.com) | Whitelabel CVD portal for EU manufacturers: security.txt, triage team, acknowledgment SLA, CSAF advisory, "How do I file an Article 14 report?", auditor evidence package, and a CRA Module A conformity path. Partner/reseller programme. | Yes (early-warning docs) | Prepares; "You file it on the ENISA Single Reporting Platform (SRP)" | **Yes (core)** | No (standalone SaaS, also on Azure Marketplace) | Verified docs index: https://docs.cvdportal.com/cvd/early-warning. Price per CRA for Devices: "EUR 99 to EUR 1,499 per month billed annually". Founder on HN: https://news.ycombinator.com/item?id=48898139 |
| **sbomify** | SBOM platform. "Drafts the 24-hour early warning, the 72-hour notification and the final report from the data you already hold, and flags known-exploited vulnerabilities. sbomify does not submit reports for you." | Likely | **Yes** | Not seen | No | Verified: https://sbomify.com/guides/cra-obligations/ |
| **Cybeats (SBOM Studio)** | SBOM management; its CRA page says SBOM Studio "prepares your Article 14 reports". | Snippet | Snippet: yes | Not seen | No | Snippet: https://www.cybeats.com/eu-cra |
| **ONEKEY** (PwC-backed, Düsseldorf) | Firmware binary analysis plus a CRA "Compliance Wizard" (also EN 18031 and IEC 62443-4-2). Says SRP submission "must currently still be completed manually" and recommends pre-drafted 24 h and 72 h templates. | Not seen | Templates / preparation | No | No | Verified: onekey.com SRP resource page (link in voices Q10) |
| **Cybellum** | Product security platform covering several regulations (CRA, ISO 21434, FDA) "complete with structured CRA reporting templates". | Not seen | Templates | No | No | Via CRA for Devices comparison (read today): https://crafordevices.com/providers/onekey-vs-cybellum/ |
| **Finite State** | Firmware/binary SCA and SBOM for connected devices; blog on "CRA Vulnerability Management: Requirements, Deadlines & Tools". | Unknown | Unknown | No | No (Known: has Jira ticketing integration; not re-checked) | Snippet: https://finitestate.io/blog/iot-cra-compliance-vulnerability-response |
| **RunSafe Security** | Build-time SBOMs for embedded code plus runtime exploit mitigation ("reducing the exploitability of software that cannot be immediately patched"). | No | No | No | No | Snippet: https://runsafesecurity.com/blog/cra-readiness-embedded-product-teams/ |
| **NetRise, Keysight, Vigilant Ops** | Known: NetRise does firmware/asset binary analysis; Keysight does device security testing; Vigilant Ops does SBOM for medical devices. No CRA reporting feature found. | Unknown | Unknown | No | No | Known, not re-checked |
| **CRA Drill** (cradrill.com) | A "7-minute readiness drill", a security.txt generator, and the 76% no-security.txt study. | Exercise only | No | No | No | Verified: https://cradrill.com/research.html |
| **Toledo Technologies CRA kit** | Paid Art. 14 templates, a clock worksheet and an SRP runbook. A free `cra-watch` CLI and GitHub Action screen SBOMs against OSV × CISA KEV. The vendor posts in ORC WG, Vultron and Stackable issue threads. | Worksheet | Templates | No | No | https://github.com/CERTCC/Vultron/issues/7352#issuecomment-7718273333 |
| **"CRA Compliance Kit – EU Cyber Resilience Act in One Pip Install"** | Python package / website. | Unknown | Unknown | No | No | HN post 2026-07-20: https://news.ycombinator.com/item?id=48978143 (link https://starcaller.uk/cra-compliance/, not opened) |
| **CRACompliance.pl** | Polish CRA SaaS, "from PLN 499 net per month". | Unknown | Unknown | Unknown | No | Via CRA for Devices (read today) |
| **CRA MCP servers** (CRAVigil; CRA-Switch) | MCP servers submitted to registries in Dec 2026: "EU Cyber Resilience Act Art. 14 SBOM & KEV/EUVD Checks" and "EU CRA Article 14 & OpenVEX MCP Server". | No | No | No | No (any MCP client) | Titles only: https://github.com/chatmcp/mcpso/issues/10087, https://github.com/cline/mcp-marketplace/issues/4584 |
| **CERT/CC Vultron** (open source) | A coordinated-disclosure case protocol. It is planning "A vendor under the EU Cyber Resilience Act meets its reporting obligations from within a Vultron case" for 2027Q1. | Planned | Planned (CSAF projection) | Yes (CVD cases) | No | https://github.com/CERTCC/Vultron/issues/7268, /7352 |
| **nanobom** (open-source SBOM tool) | Open issue: "Help teams meet the CRA reporting deadlines for exploited vulnerabilities". | Planned | ? | No | No | https://github.com/AlixANNERAUD/nanobom/issues/113 (2026-12-20) |

CRA for Devices counts "57 tracked CRA firms" (read 2026-12-21). Expect more by judging day.

## 2. SBOM and vulnerability monitoring

| Tool | What it does | Clocks | ENISA draft | Intake | In Jira |
|---|---|---|---|---|---|
| **OWASP Dependency-Track** | Open source. Ingests CycloneDX SBOMs per project *version*, monitors NVD/OSV/GitHub advisories, supports VEX and audit decisions. Embedded teams use it (voices Q22-Q23). | No | No | No | Pushes findings to Jira (Known); excentia sells a Marketplace "Dependency Track" connector (https://marketplace.atlassian.com/apps/1229166/dependency-track) |
| **Anchore** (Syft, Grype, Enterprise) | SBOM generation and scanning; Enterprise adds policy and reporting (Known). | No | No | No | Integrations (Known) |
| **Snyk** | Developer SCA/SAST with Jira issue creation (Known). Clearlane reads Snyk work items. | No | No | No | Integration, not native |
| **FOSSA** | Licence and SCA, SBOM export (Known). | No | No | No | Integration (Known) |
| **Sonatype IQ** | SCA/SBOM; a practitioner recommends it for tracking, saying "IQ has a Jira integration." (r/devops, 2022-12-22) | No | No | No | Integration |

None of these tools treats the CRA clock as something it owns. They produce findings. Turning a finding into a regulatory case is left to a person or a downstream tool.

## 3. Disclosure / bug-bounty platforms

| Tool | What it does | Clocks | ENISA draft | Intake | In Jira |
|---|---|---|---|---|---|
| **HackerOne** | VDP and bug bounty with managed triage. A practitioner said: "HackerOne is not intended as a replacement for a PSIRT front desk, but many companies use it as such." (https://news.ycombinator.com/item?id=43867745, 2025-05-02). curl's security.txt contact is HackerOne. | No (Known) | No | **Yes** | Jira integration (Known) |
| **Intigriti** (EU), **YesWeHack** (EU), **Bugcrowd** | VDP and bug bounty with triage. The EU vendors market CRA/NIS2 VDP alignment (Known, not re-checked). | No | No | **Yes** | Jira integrations (Known) |

These platforms fill the "front door" but stop at the validated report. They have no view of product versions, no SBOM and no regulator clock.

## 4. Atlassian Marketplace apps (security disclosure, SBOM, vulnerabilities)

- **Clearlane CRA**: see section 0. It is the only CRA-specific app I found. A Marketplace search for "SBOM" (239 loose matches) put it first, and none of the other results were related.
- **Dependency Track** (excentia): brings Dependency-Track findings into Jira. No CRA features.
- **AppSOC for Jira Security** and **Security Scanner for Jira**: from search titles, these appear to be about the security of the Jira instance or of AppSec findings, not product PSIRT work (snippet; not opened).
- **Plain JSM, no app:** live PSIRT/CVD portals at Datamars, psirt-kdg and hcm-psirt (see voices.md) show makers already building intake on out-of-the-box JSM request types.

## 5. The gap: what nobody does that a Jira/JSM-native desk could

Clearlane covers most of the brief, so the gap is narrow. These are the gaps visible in public material:

1. **Nobody inside Jira starts the clock automatically.** sbomify, cra-watch and CRAVigil flag KEV matches *outside* Jira. Clearlane runs the clocks *inside* Jira, but a human qualification has to start them. No one combines a daily KEV/EUVD × per-version SBOM watch that **opens the case, lists the affected shipped versions and starts the JSM SLA clocks** before anyone notices. Voices: no EU "actively exploited" feed (Q29); a KEV-to-scanner join that silently comes back empty looks clean (Q30); the 24 h window is too short to detect, route and transcribe (Q9).
2. **Nobody escalates by phone or pager to the named SRP filer.** SRP accounts are personal, limited and MFA-bound (Q1, Q6). Clearlane sends one email a day. A JSM-native desk can use JSM SLAs plus on-call/alerting so that the specific primary and secondary SRP representatives get paged on a Saturday.
3. **Nobody keeps the SBOM in JSM Assets.** If product versions and components are Assets objects, then Automation, agents, the service portal and the Teamwork Graph can all answer "which shipped versions contain X?", instead of one app's private storage.
4. **Nobody drafts with the agent and keeps a human approver.** The SRP has no API (Q5, Q8, Q10), so the winning step is a complete, pre-written early warning (field by field, in SRP glossary order) plus the Art. 14(8) user notice, both drafted by Rovo and approved by a person. Clearlane's agent is read-only. ONEKEY and Cybellum offer static templates.
5. **Nobody records the "actively exploited?" decision in a way that defends it.** That means KEV, EPSS and vendor-advisory evidence, GHSA/OSV-to-CVE alias resolution, and the awareness timestamp and reasoning, all in one record (Q31-Q33). Clearlane's signed qualification is partly this. Making it the centre of the case, fed by evidence, is still open.
6. **Nobody answers customers on a portal from the SBOM.** "Am I impacted by CVE X" (Q18) could be a JSM portal request that the agent answers from Assets, with a VEX "not affected" justification (Q28).

**Honest recommendation:** Build the demo around gap 1 plus gap 2: a KEV match at 02:00 on a Saturday opens the case, finds the affected firmware versions in Assets, starts the SLA and pages the named SRP filer, who then approves a Rovo-drafted early warning. Gaps 4 and 3 support that story. Present intake (JSM portal) and CSAF as table stakes, not as differentiators, because Clearlane and CVD Portal already ship them. Do not claim to be "the first CRA app for Jira".
