# SPEC.md: CRA Desk

**One line:** CRA Desk checks every newly exploited vulnerability against every firmware version you ship, before anyone has to notice. If one is exploited in your product, the 24 h / 72 h / final-report notifications are already prepared and tracked inside Jira Service Management.

**Never claims compliance.** UI and docs say: "helps you prepare and track CRA Article 14 notifications", "deadlines are calculated from the awareness time you enter", "you remain responsible for deciding and submitting".

## 1. Golden journey (what the video shows, in order)

| # | Who | What happens | Where |
|---|---|---|---|
| 0 | Admin, once | **Set up**: creates (or reuses) the service project **CRA**, the firmware project **CRA2**, and the Assets schema **CRA Desk products**. **Load demo product line** adds 3 products, 7 firmware versions (6 on the market, 1 in development) and their components from the real OpenWrt SBOMs. The admin sets the manufacturer, the main-establishment Member State and the two SRP representatives. | Admin page |
| 1 | Nobody | **Nightly check** (or *Check now*). Reads the EUVD exploited list (CISA KEV + EU KEV) and CISA KEV. For new entries: NVD configurations, then CVE records for candidates. The engine produces a verdict per firmware version, plus code presence. Each CVE that touches a shipped component becomes one **Exposure case** (JSM request, internal request type) with summary, evidence and suggestions. Its *CRA status* is "Needs assessment". **No legal clock starts.** | Scheduled trigger → async consumer |
| 2 | Product security lead | Opens the queue: 5 cases. Three say *Suggested: not affected (vulnerable code not present)* with the module evidence. **Confirm** records the decision per firmware version (VEX status + justification, editable) and resolves the case. | Queue → issue panel |
| 3 | Lead | CVE-2026-52910: *4 of 6 shipped versions affected*. The table shows the rule, the fixed kernel per branch, and the successor firmware that already contains the fix (Edge Gateway 4.1, AP 1.6). **Plan fix** creates a CRA2 task "Branch Router 3.1: move to OpenWrt 25.12.7 (kernel 6.12.122)" with fix version *Branch Router 3.1*, linked to the case. | Issue panel |
| 4 | Customer | Reports on the portal (or by email) that branch routers on firmware 3.0 were rooted, with an exploit binary found. The app notices the CVE / product / firmware mentioned and **suggests** linking it to the case (internal comment). | JSM portal → product trigger |
| 5 | Lead | **Link as evidence**, then **Record awareness**: type (actively exploited vulnerability / severe incident), awareness date-time (can be earlier than now), basis, products in scope. The clocks start: early warning due awareness + 24 h, notification + 72 h, final report "14 days after a fix is available" (pending). The case is assigned to the primary SRP representative. *CRA next deadline* is set for the queue column and JQL. | Issue panel (confirmation modal) |
| 6 | Representative | Opens the **Early warning** card: SRP fields in Glossary v1.7 order, values with sources, length checks, copy buttons, and a link to the SRP portal. Submits on the SRP by hand, then **Record submission** (time, SRP reference). The next stage is now due. The Rovo agent can draft the narrative fields (v21 general information, v24/v25 severity and impact) with sources. | Issue panel, Rovo chat |
| 7 | Firmware CI (agent) | Before releasing 3.1, the pipeline's agent calls the MCP tool **`cra_release_gate`** with the build SBOM (real OpenWrt 25.12.7 ramips SBOM). It returns **pass**: no exploited vulnerability among the 13 identified products (46 packages; 32 of them are kernel modules carrying the kernel CPE). The 84 packages without an identifier are listed as not checked. | MCP client → `rovo:mcp` |
| 8 | Engineering | Releases version *Branch Router 3.1* in CRA2. A release event records **corrective measure available** on the linked case. Final report due = release + 14 days. The Art 14(8) user notice is drafted. | `avi:jira:released:version` trigger |
| 9 | Lead | Records the notification and final-report submissions. The case closes with a complete, timestamped trail: signal, decision, awareness, submissions, fix. | Issue panel |

**Secondary journey (agent):** a support agent asks Rovo "Is Edge Gateway 4.1 affected by CVE-2026-52910?". The agent calls `check-exposure` and drafts a reply: "not affected: kernel 6.6.144 includes the fix released in 6.6.143", with sources. The person sends it.

**Reminders:** an hourly job reminds the assignee and the backup representative (Jira notification plus an internal comment) when a stage is due within 6 h and again within 1 h, unless it has been recorded as submitted.

## 2. Screens (Forge UI Kit only, Atlassian language)

1. **Admin page "CRA Desk"** (`jira:adminPage`). Sections:
   - *Status* (what exists, last check);
   - *Organisation* (manufacturer name, main-establishment Member State, SRP representatives: primary and backup user pickers);
   - *Projects* (service project, firmware project);
   - *Product line* (Load demo product line; firmware table with component counts and "identified" ratios; Add firmware version with SBOM file picker);
   - *Data sources* (Check now, last results, attribution notices including the NVD notice).
2. **Queue page "CRA overview"** (`jiraServiceManagement:queuePage`), in the CRA project sidebar. It answers the main question first:
   - **Due next**: stage, case, due time, time left, filer;
   - **Open exposure**: firmware versions × open cases, with status lozenges;
   - **Last check**: time, counts, Check now.
3. **Issue panel "CRA case"** (`jira:issuePanel`, CRA project). Sections:
   - **Exposure**: DynamicTable per firmware version with verdict lozenge, rule text, fixed in, code presence, decision;
   - **Decision**: confirm suggestion, mark affected, plan fix, record awareness;
   - **Notifications**: stage cards with due/left/submitted, SRP fields and Record submission;
   - **Trail**: append-only log.

   On customer requests it shows "Suggested case: CRA-12" with *Link as evidence*.
4. **Custom fields** (`jira:customField`, read-only, set by the app): **CRA status** (text) and **CRA next deadline** (datetime). They serve as queue columns and JQL, e.g. `"CRA next deadline" < 24h`.

Every state is designed: empty, loading, partial-data warning, error with a plain sentence, and "nothing found" with what was not checked.

## 3. Atlassian pieces

| Piece | Use |
|---|---|
| JSM service project (CRA) | Exposure cases (internal request type), customer and researcher reports (template request types on the portal plus the email channel), queues |
| Jira Software project (CRA2) | Fix tasks and firmware releases (versions). The release event drives the final-report clock. |
| Assets | Schema "CRA Desk products": **Product** → **Firmware version** (status, EU markets, kernel, source image, SBOM summary) → **Component** (name, version, CPE, purl, licence). Visible to agents, portal, Automation and Rovo. |
| Forge storage (KVS) | Settings, sync state, compact per-firmware component index for matching, CVE cache, CVE → case map |
| Issue properties | `cra-case` on each case: verdicts, decisions, awareness, stages, trail |
| Scheduled triggers | Daily check; hourly reminders |
| Async events (`@forge/events`) | Long jobs: demo load, SBOM import, check |
| Product triggers | `avi:jira:created:issue` (evidence suggestion), `avi:jira:released:version` (fix available) |
| Rovo agent "CRA Desk analyst" + `rovo:skill` + actions | Explain cases, check exposure, draft SRP fields and customer replies; record decisions only through confirmed UPDATE actions |
| `rovo:mcp` "CRA Desk" | `cra_check_exposure`, `cra_release_gate`, `cra_list_deadlines`, `cra_get_case` |
| External fetch (backend) | www.cisa.gov, euvdservices.enisa.europa.eu, services.nvd.nist.gov, cveawg.mitre.org (GET only, public data) |

## 4. Engine (pure JS, unit-tested, no Forge imports)

| Module | Job |
|---|---|
| `version.js` | Version ordering for kernels, letter suffixes, pre-releases and wildcards; refuses to order snapshots |
| `cpe.js` | CPE 2.2/2.3 parsing, `vendor:product` keys |
| `sbom.js` | CycloneDX / SPDX JSON → components; kernel version |
| `match.js` | NVD configurations + CVE JSON 5 CNA blocks → explained verdicts, fixed version per branch, conflict flag |
| `exposure.js` | Kernel `programFiles` → subsystem → shipped module packages → code-presence suggestion (VEX justification) |
| `deadlines.js` | AEV and SI clocks from awareness, fix-available and submission times; calendar hours; next deadline |
| `drafts.js` | SRP Glossary v1.7 fields per stage, with value, source, requirement and length limit |
| `triage.js` | Case summary, per-firmware rows, overall suggestion |
| `gate.js` | Release gate: SBOM × exploited list → pass/fail with findings and blind spots |

## 5. What is NOT built (on purpose)

- **No submission to ENISA.** The SRP has no API (ENISA FAQ Q15). We prepare, copy and record.
- **No legal decisions.** The app never decides awareness, reportability or "not affected" on its own. It suggests with evidence, and a person confirms.
- **No JSM SLA configuration.** There is no API for it, and SLAs cannot be back-dated to an earlier awareness time. App-computed deadlines in a custom field instead.
- **No paging integration** (JSM Operations / on-call). It's a next step; reminders use Jira notifications.
- **No binary analysis or SBOM generation.** We read the SBOMs you have and say what they cannot tell us.
- **No code-presence analysis for user-space components.** Kernel modules only; everything else says "not assessed".
- **No CSAF document export or PDF evidence pack** in this version (VEX vocabulary is used for decisions).
- **No Confluence advisory publishing, Teamwork Graph, or Marketplace listing.**
- **No custom portal UI.** The JSM portal and email channel are used as they are.

## 6. Acceptance checks (must pass on a fresh install)

1. Setup on an empty site creates the projects, the schema and the demo product line in under 2 minutes, and can be re-run without duplicates.
2. *Check now* creates cases for the exploited CVEs that touch the demo firmware (5 on 21 Dec 2026), each with correct verdicts:
   - CVE-2026-52910: Edge Gateway 3.4, Branch Router 2.8, Branch Router 3.0 and AP 1.2 affected; Edge Gateway 4.1 and AP 1.6 not affected.
   - The three module cases are suggested "vulnerable code not present".
3. Record awareness → due times exactly +24 h / +72 h. Releasing the fix version → final report due exactly release + 14 days. Recording all submissions closes the clocks.
4. `forge logs` shows the scheduled check, a Rovo action call and an MCP tool call.
5. `forge lint` is clean; `npm test` is green.
