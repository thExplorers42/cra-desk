# Early Warning architecture

![Early Warning: how it fits together](architecture.png)

The source is [architecture.svg](architecture.svg) (hand-drawn, editable). Simpler Mermaid versions of the user flow and of this picture are at the top of the README and in its "How it works" section; their sources and PNG copies are in [diagrams/](diagrams/).

## One vulnerability, end to end

1. **The check.** It runs every night through a `scheduledTrigger`, right after firmware is added, and on **Check now**. It runs as a job on a Forge queue (`src/backend/sync.js`).
   1. It reads the ENISA EUVD exploited list and the CISA KEV catalog, and merges them into one signal per CVE (date added, listed by, EUVD ID).
   2. It keeps the CVEs added since the start date (11 Sep 2026, when Article 14 began to apply).
   3. It finds the CVEs that name a product the firmware ships. A stored exploited-CVE index maps CPE `vendor:product` to CVEs and their NVD version ranges: 1,896 CVEs and 3,818 products, refreshed from NVD. Indexing avoids one NVD call per CVE, and CVEs not yet indexed are looked up directly, within NVD's rate limit.
   4. For each hit, it fetches the CNA's CVE record. `src/engine/match.js` then gives a verdict for every firmware version:
      - the CNA's per-branch ranges come first (the kernel CNA publishes the fixed version for each stable branch);
      - NVD configurations cross-check them and are the fallback;
      - a disagreement is flagged, not hidden.
   5. For Linux kernel CVEs, `src/engine/exposure.js` maps the record's `programFiles` to kernel subsystems. It then looks for the module packages that ship them in the SBOM, which gives "vulnerable code not present" or "not in execute path" with the evidence and the kernel option to confirm.
   6. If shipped firmware is in range, it opens one case per CVE: a JSM work item with the request type "Exposure case", an ADF description and the "CRA status" field. The case document is stored in Forge KVS. A later check updates verdicts and keeps the decisions. Cases open oldest listing first (on the same day, highest CVE ID first), so a CVE listed later never takes an earlier key.
2. **Evidence.** The `avi:jira:created:issue` trigger scores each new request in the service project against open cases: the CVE named, the product or version named, words of exploitation (`src/engine/evidence.js`). It stores a suggestion on the report and on the case.
3. **Decisions.** In the CRA case panel (a UI Kit resolver), a person confirms the suggested VEX decisions, plans the fix (a CRA2 version plus a task) and records awareness. `src/engine/casework.js` applies each change to the case document and appends a History entry. `src/backend/cases.js` mirrors it to Jira: the fields, an internal comment while the case is open, and the transitions.
4. **Clocks.** `src/engine/deadlines.js` computes the stages from the awareness time a person recorded. It uses calendar hours and wall-clock time in the organisation's time zone; across a DST change it takes the earlier instant.
   - Actively exploited vulnerability: 24 h, 72 h, and a final report 14 days after the fix is available.
   - Severe incident: 24 h, 72 h, and one month after the notification.

   An hourly trigger sends reminders 6 h and 1 h before each deadline, and when it is overdue, as internal comments that mention the SRP representatives.
5. **Fields.** `src/engine/drafts.js` builds every SRP field of a stage in glossary order, from the case's facts. Each field has a source line, and a person's edits are labelled. The Rovo agent reads the facts with `draft-srp-fields` and writes narrative fields with `save-field-draft`; those carry an "Agent draft" label and can be reverted.
6. **Fix.** Releasing the CRA2 version (`avi:jira:released:version`) records the fix as available for that product and starts the final-report clock. It also marks the firmware as on the market.
7. **Gate.** `release-gate` (`src/engine/gate.js`) checks any SBOM, or a recorded firmware version, against the whole exploited index. It answers pass, review or fail, and counts what it could not check. It is used on the admin page, by the Rovo agent and over MCP.
8. **Access.** Rovo actions and MCP tools run as the app, so every call is first checked against the Jira permissions of the person asking (`src/engine/access.js`, one bulk `POST /rest/api/3/permissions/check`). Case data needs Browse in the service project; the gate and the exposure check also answer someone who can browse only the firmware project (a build engineer), without case data; saving a draft or a decision needs Edit in the service project. A call with no person gets nothing. Real Rovo chat and MCP calls carry the person in `context.principal` (submission/proof/).

### The agent drafts, a person decides

The Rovo agent reads the case through actions and writes only narrative field drafts, and only when the person asks:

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

## Design choices that matter

- **Two timestamps, kept apart.** *Signal received* is automatic: the vulnerability appeared on a list. *Awareness determined* is a person's decision, with a reasonable degree of certainty, that it is exploited in their product (Commission Guidance C/2026/6013 paras 213 and 218). Only the second starts a clock, so the slow investigation can run before anyone is under one.
- **Per product.** There is one notification per product where the vulnerability is exploited. The awareness dialog preselects the products that the linked evidence names. When a case already has clocks running for a product, adding another product shows that one as "clocks already running" and does not offer it again.
- **The final report counts from the fix, not from the notification.** For an actively exploited vulnerability, Art 14(2)(c) counts the final report from when a corrective measure is available. The SRP's own counters do not (ENISA SRP FAQ Q26), so Early Warning computes from the legal trigger.
- **A pure engine.** Matching, version logic, code presence, deadlines, drafts, case state and the gate live in `src/engine/` with no Forge imports. They are tested with `node:test` against real CVE records, NVD answers and OpenWrt SBOMs. The backend is thin glue around them.
- **The case document is the source of truth.** The case lives in KVS. The Jira work item carries a marker entity property (which drives the panel's display condition) and two custom fields for queues and JQL.
- **Human gates and reversibility.**
  - Every consequential action is a confirmation dialog.
  - Decisions, fix records and submissions can be undone; a notification can be withdrawn before anything is submitted; fields can be reverted.
  - Everything is kept in History.
  - The agent may draft and, when asked, record a decision through an action. It cannot record awareness or a submission.
- **Polite to Jira.** No comments on closed work items: the default JSM automation reopens a resolved request on any comment. Setup and checks are idempotent. Projects and the schema carry ownership markers that are checked before reuse.
- **Robustness.**
  - Queue pushes are retried in the minute after a deploy, when the platform answers "No consumer found".
  - NVD rate limits are respected, and the CNA record is used alone when NVD is slow.
  - Components without a CPE are counted, never silently passed.
  - ADF is validated by a structural check in the tests.
- **Answers only what the person can already see.** Agent and MCP answers follow the caller's Jira permissions (step 8 above), and a refusal says which project access is missing.
- **Data protection.** Egress is GET requests to four public hosts (`inScopeEUD: false`). No user or customer data leaves Atlassian, and storage is app storage only. The test harness answers 404 unless an encrypted key is set and sent with each call. The key belongs in development only. On 21 Dec 2026 it was also set in production for one day, so our own demo site could be reset between film takes; it is removed before judging (BLOCKERS.md 5).

## Where things are

| Concern | Files |
|---|---|
| SBOM parsing, CPE, versions | `src/engine/sbom.js`, `cpe.js`, `version.js`, `match.js` |
| Code presence (kernel) | `src/engine/exposure.js` |
| Case state, decisions, awareness, History | `src/engine/casework.js`, `src/backend/cases.js`, `src/backend/panel.js` |
| Deadlines and reminders | `src/engine/deadlines.js`, `src/backend/reminders.js` |
| SRP fields and drafts | `src/engine/drafts.js` |
| Evidence suggestions | `src/engine/evidence.js`, `src/backend/events.js` |
| Release gate | `src/engine/gate.js`, `src/backend/actions.js` |
| Access check for agent and MCP calls | `src/engine/access.js`, `src/backend/actions.js` |
| Feeds and the exploited index | `src/backend/sources.js`, `src/engine/kevindex.js`, `src/backend/sync.js` |
| Jira, JSM, Assets setup | `src/backend/setup.js`, `src/backend/assets.js`, `src/backend/productline.js` |
| UI | `src/frontend/admin.jsx`, `overview.jsx`, `panel.jsx`, `common.jsx` |
| Rovo agent and skill | `manifest.yml` (`rovo:agent`, `rovo:skill`, `action`), `prompts/analyst-prompt.md`, `skills/cra-article-14-triage/SKILL.md` |
| MCP | `manifest.yml` (`rovo:mcp`), `submission/skills/cra-desk-release-gate/SKILL.md` |

## How it was verified

- `npm test`: 107 tests. They cover the engine on real records, the access rules, the drafts, ADF validity, the fix plan, and a UI render smoke test that clicks every button of the panel (70 on a case whose clocks run, 70 while the final report waits for the fix, 33 on a new case) and the admin page (6), from fixtures captured from the real backend.
- `scripts/golden-journey.sh`: the whole journey on the demo site, every step checked. It passed in 46 s on a fresh install, and in 63 s on the final code (development 5.27.0; production 2.5.0 differs from it only in a code comment), both on 21 Dec 2026.
- Real clients: a Rovo chat with the Early Warning analyst (an explanation with sources, then three field drafts saved after Rovo's own confirmation card) and an MCP client signed in with OAuth 2.1 calling every tool, including the gate with a full SBOM. The `forge logs` lines are in submission/proof/.
- `scripts/demo-reset.sh`: clear the app's storage, delete, setup and demo load, about 2 minutes, keeping the installation (and so the admin's MCP tools setting). `--reinstall` uninstalls and reinstalls instead, about 5 minutes. On a fresh install the check went from reading the lists to five open cases in 8 s.
- `forge lint`: no issues. `forge logs` shows each action as `action <name>: ok (caller from principal, access: cases, edit, firmware, <ms>)`, or `action <name>: refused (caller from …, access: none)` when the person may not make the call.
