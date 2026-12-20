# Decisions log: cra-desk

Each entry: date, decision, why, alternatives rejected.

### 2026-12-21: The legal clock starts at a human-recorded awareness time, not at the KEV match
- **Why:**
  - Commission Guidance C/2026/6013 para 213: awareness means "a reasonable degree of certainty" after a prompt initial assessment.
  - Para 218: a third-party component vulnerability is reportable only if it is exploited **in the maker's product**.
  - A KEV listing is not a legal trigger (no CRA, guidance or FAQ text mentions KEV; legal.md §11).
  - Starting the 24 h clock automatically on a KEV match would tell users something false and train them to ignore it.
- **What we do instead:**
  - The nightly check opens the case and finishes the investigation (*signal received*, automatic).
  - A person records *awareness determined*. It may be back-dated to when it happened.
  - Only that starts the clocks.
- **Rejected:**
  - The brief's "the clock starts itself" via JSM SLAs. It was legally inaccurate, and JSM SLAs cannot be back-dated.

### 2026-12-21: Deadlines are computed by the app and shown in a Forge custom field, not JSM SLAs
- **Why:**
  - No public REST API configures JSM SLAs, so judges would face a manual setup step.
  - SLA timers start at the transition time, not at the awareness time the law uses.
  - The AEV final report runs from "a corrective or mitigating measure is available", which no SLA condition models.
  - The SRP's own counters are wrong (ENISA FAQ Q26).
- **How:**
  - `deadlines.js` (calendar hours) computes the deadlines.
  - The *CRA next deadline* datetime custom field serves queue columns and JQL.
- **Rejected:** SLA-based clocks (they can be documented as an optional extra).

### 2026-12-21: Real public data; the only synthetic layer is the maker
- **Real:** CISA KEV (CC0), ENISA EUVD exploited list, NVD 2.0 (attribution notice), CVE JSON 5 records (MITRE licence), and 13 real OpenWrt release SBOMs.
- **Synthetic, labelled everywhere:** the maker "Nordhafen Networks GmbH (fictional)", its product names, the version-to-image mapping, EU markets and the customer's report. No web search found a company of that name.
- **Rejected:** generated SBOMs. Real OpenWrt SBOMs carry the real problems (per-target scope, kmod CPEs, snapshot versions such as hostapd `2025.08.26~ca266cc2`) that make the product credible.

### 2026-12-21: Two range sources, CNA first for the kernel, conflicts shown
- **Why:**
  - The Linux kernel CNA publishes exact per-branch fixed versions (semver). NVD sometimes lags or is coarse, and some CNAs are coarse (CVE-2024-1086 CNA: 3.15 ≤ v < 6.8).
  - Q30 warns that silent empty joins look like clean results.
- **Rule:**
  - A semver-typed CNA record wins; otherwise NVD.
  - When both give a verdict and they disagree, the case shows a conflict flag.
  - Versions that cannot be ordered (snapshots, hashes) give "unknown", never "not affected".

### 2026-12-21: Code-presence suggestions from kernel module packages
- **Why:** In the real data, 4 of the 5 KEV kernel CVEs since 11 Sep 2026 that touch the 13 images are in subsystems the images don't ship (ebtables, AF_ALG, kTLS) or reach only through one (IPsec). That noise is the users' biggest time sink (Q14, Q22).
- **How:** CVE `programFiles` → subsystem table → module package names in the SBOM. Names were verified against OpenWrt's `package/kernel/linux/modules/*.mk`.
- **Guardrails:**
  - The output is a suggestion (VEX justification wording) with the evidence and the kernel option to confirm (`=y` would build it in without a package).
  - A person confirms.
  - Core files (net/core, kernel/, mm/ …) always count as present.

### 2026-12-21: Category Specialized Industries; bonuses MCP + Agents; no Teamwork Graph; no Marketplace prize
- **Why:**
  - The duty is specific to manufacturers of connected products. Specialized Industries lists "manufacturing, automotive".
  - MCP fits a real external-agent use: a firmware CI pipeline asks for a release gate, an essential requirement in Annex I Part I(2)(a).
  - The Rovo agent drafts and explains.
  - Teamwork Graph has no natural vulnerability/SBOM object, so forcing it would be a gimmick.
  - The Marketplace prize needs a listing, and the build rules forbid us to create one.

### 2026-12-21: Watch EUVD (CISA KEV + EU KEV) as the exploited signal, CISA KEV for descriptions
- **Why:**
  - The EUVD KEV dump (no auth) has 1,896 entries: 32 are EU-KEV-only, and 178 were added since 11 Sep 2026.
  - It supplies the EUVD ID that SRP field v20 asks for.
  - Practitioners complain there is no EU exploited feed (Q29). There is one, and we use it.

### 2026-12-21: Accept losing the "Runs on Atlassian" badge
- **Why:** Matching needs public catalogues (CISA, ENISA, NVD, CVE.org) fetched from the backend. We only send GETs for public data; no customer data leaves Atlassian. The app is explicit about this on the setup page.

### 2026-12-21: Inventory in Assets (verified working from Forge), with a compact copy in KVS for matching
- **Why:**
  - Practitioners advise Assets for this kind of tracking (Q53).
  - Assets makes products, firmware and components visible to agents, Automation and the portal; competitors keep it in private app storage (competitors.md gap 3).
- **Spike:** a May 2026 developer-community thread reported Assets 401 from Forge. Our spike on the demo site returned **200** for `requestJira(/rest/servicedeskapi/assets/workspace)` and `requestJira(/jsm/assets/workspace/{id}/v1/objectschema/list)` as the app.
- **KVS copy:** keeps the nightly match fast and independent of Assets query limits.

### 2026-12-21: CRA = JSM service desk for cases and reports; CRA2 = firmware engineering (Jira Software)
- **Why:**
  - PSIRT intake and case work happen in JSM (live JSM CVD portals at device makers; job ads name JSM).
  - Fixes and releases happen in Jira Software.
  - A version release in CRA2 is the "corrective measure available" event that starts the AEV final-report clock.
- **Request types:** the app adds only an internal "Exposure case" type. Request types created by API are not on the portal (no portal group; JSM API docs), so customers use the template's own portal request types and email.

### 2026-12-21: UI Kit only; Forge runtime nodejs24.x; engine as pure ESM modules
- **Why:**
  - It feels native, which is required by the product rules.
  - The engine is unit-tested without Forge.
  - `"type": "module"` at package level broke `@forge/resolver` interop in the webpack bundle, so only `src/engine/package.json` sets it.

### 2026-12-21: Positioning against Clearlane CRA (Marketplace, 15 Dec 2026)
- **Why:** A Jira CRA app with clocks after a signed qualification, SRP field drafts and SBOM search already exists.
- **Our difference:**
  - who does the investigation and when (overnight, before anyone notices);
  - code presence;
  - EU KEV;
  - Assets;
  - an agent that drafts;
  - MCP release gate.
- **Rule:** we never claim to be the first CRA app for Jira.
