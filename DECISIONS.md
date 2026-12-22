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

### 2026-12-21: Case documents live in app storage; a small marker property rides on the work item
- **Why:** issue properties are capped at 32 KB, and a case with several notifications, drafts and a 150-entry history can grow past that.
- **How:** the case document is stored under `cdoc:<issueId>`. The `cra-desk` issue property holds only kind, CVE, state, status text and next deadline. It drives the case panel's display condition.
- **Mirrored fields:** the app fields "CRA status" and "CRA next deadline" mirror the case for queues and JQL.

### 2026-12-21: Clock arithmetic in the organisation's time zone; the earlier instant on a DST overlap
- **Why:** deadlines are calendar hours from awareness (Art 14). People type wall-clock times. When the clocks go back, 02:30 happens twice, so we take the earlier instant, which gives the earlier, safe deadline. A time in the spring-forward gap moves forward. Invalid dates are refused.

### 2026-12-21: One notification per product; awareness records "affected" decisions; withdrawal undoes them
- **Why:**
  - The SRP form is per product.
  - Recording awareness is a statement that the product is affected.
  - A withdrawal (allowed only before anything was submitted) must leave the case as it was, so it removes only the decisions the awareness made (source "awareness").
- **Guards:**
  - Awareness before 11 Sep 2026 is refused (guidance C/2026/6013 para 217).
  - Future times are refused.
  - A duplicate awareness for the same type and product is refused.

### 2026-12-21: Corrective measure per product, recorded by releasing the CRA2 version
- **Why:** the AEV final report is due 14 days after a corrective or mitigating measure is available (Art 14(2)(c)), and the fix ships per product line.
- **How:**
  - "Plan fix" creates the version "<product> <version>" and a task in CRA2.
  - Releasing that version (event `avi:jira:released:version`) records the time on the case, starts the final-report clock and marks the firmware "On the market" in Assets.

### 2026-12-21: The Rovo agent may draft only narrative SRP fields; people confirm everything else
- **Why:** dates, identifiers, product facts and decisions must come from records, not a model.
- **How:**
  - The agent can draft only `AGENT_DRAFTABLE` fields (summary, general information, measures, impact).
  - Drafts are labelled "Agent draft", show who asked for them, and can be reverted.
  - `record-decision` and `save-field-draft` are UPDATE actions, which Rovo confirms with the person before they run.

### 2026-12-21: Report scanner thresholds
- **Scoring:**
  - CVE mention: +10.
  - Product and affected version: +4.
  - Product only: +1.
  - Exploitation words: +2 (only together with another signal).
- **Thresholds:**
  - A score of 5 or more is a suggestion.
  - A score of 12 or more is "strong".
  - A tie below 10 gives no suggestion, because the scanner will not guess between cases.
- **Why:** a customer often names the product and firmware but not the CVE. A suggestion is only an internal comment and a panel hint. A person links the evidence.

### 2026-12-21: No comments on closed work items
- **Why:** verified on the site: the default JSM automation reopens a resolved request when anyone comments, even internally, and it runs after the transition.
- **How:**
  - Closing a case records the closure in the case history and the "CRA status" field only.
  - The version-release trigger and evidence links skip comments on closed or resolved work items.
  - Close sets a resolution when the transition offers one.

### 2026-12-21: The app fields go on the case view screen, but only on screens the CRA project owns
- **Why:** verified on the site: Jira stored the "CRA status" value but hid it until the field was on a screen.
- **How:** setup adds both fields to the view screen of the case issue type only if three checks pass:
  - the issue type screen scheme is used by CRA alone;
  - the screen scheme is used by that scheme alone;
  - the screen name starts with "CRA: ".
- **Otherwise:** setup reports a manual step and changes nothing.

### 2026-12-21: Development test harness (web trigger), inert in production
- **Why:**
  - There is no browser session for the agent, and the golden journey still has to be tested on the real site.
  - The harness calls the same backend functions as the admin page, panel, overview and Rovo.
- **Safety:**
  - It answers 404 unless `CRA_HARNESS_KEY` (32 or more characters, encrypted) is set. It is set in the development environment (and, for the film day only, in production: see "Production carries the harness key during filming").
  - The caller must send the same key in a header (timing-safe compare).
  - Production never gets the variable.

### 2026-12-21: Demo customers use plus-addressed variants of the admin's own address
- **Why:** the rules forbid e-mail to real people. JSM sends notifications to customers.
- **How:**
  - `scripts/demo-customers.mjs` creates two fictional customers whose addresses are `<admin>+cra-demo-N@<admin domain>`, so mail reaches only the admin's inbox.
  - It raises the demo report on behalf of customer 1.
  - It never prints an address.

### 2026-12-21: Storage keys encode firmware keys
- **Why:** Forge KVS keys allow only letters, digits and `: . _ - #` and spaces. Firmware keys are `<product-slug>@<version>`, with a free-text version.
- **How:** other characters are written as `#<hex>#`, which is reversible and unique.

### 2026-12-21: The CRA project uses the JSM "Customer service" template, and cases use the Bug work type
- **Why:**
  - The fresh-install test picked "New Feature" for cases from the customer service template's work types, which reads wrongly in queues.
  - The IT service templates answered 400 on this site, and the customer service template (`simplified-external-service-desk`) worked. It also fits customers reporting a problem with a product.
- **How:**
  - Setup tries the customer service template first, then the IT templates.
  - The case work type is the first that exists of Bug, Task, Support and "Submit a request or incident".

### 2026-12-21: Job queue pushes are retried, then fail with a plain message
- **Why:** for one to three minutes after a deploy or install, `Queue.push` answers 400 `{"errorMessage":"No consumer found"}`. `@forge/events` shows that only as "400 Bad Request". This was seen several times on the demo site, and the raw answer came from the harness `push-debug` op.
- **How:**
  - Pushes are retried after 1, 2, 3 and 5 s on 400, 429 and 5xx answers.
  - If all retries fail, the job is marked failed with "CRA Desk is still starting on this site: its job queue is not ready yet. Try again in a minute." instead of an error code.
  - `scripts/demo-reset.sh` waits for the queue with the harness `queue-ping` op before it starts the setup.

### 2026-12-21: Recording awareness preselects the products the evidence names
- **Why:** the notification duty is per product where the vulnerability is exploited (Guidance para 218; one SRP notification per product). The customer report names one product. Preselecting every affected product invited a person to start clocks for products nobody has seen exploited.
- **How:**
  - The dialog preselects affected products whose name appears in a linked report's summary or excerpt, and says so.
  - With no product named, it preselects all of them, as before.
  - The person can change the selection either way.

### 2026-12-21: A scripted golden journey and a guarded demo reset
- **Why:**
  - The definition of done asks for the golden journey on a fresh install.
  - The film needs a clean, repeatable starting state for retakes.
- **How:**
  - `scripts/golden-journey.sh` runs every step through the development harness and checks each answer. It covers report, evidence, decisions, fix plan, awareness, fields, agent draft, submission, release gate, Jira release, reminders, overview, and a not-affected close. It passed on the fresh install in 46 s.
  - `scripts/demo-reset.sh` reinstalls the app and deletes only CRA, CRA2 and the CRAD schema. It deletes them only after checking that they carry CRA Desk's own markers (the project property role and the schema name), and stops otherwise. Then it runs setup and the demo load.

### 2026-12-21: The demo reset keeps the installation
- **Why:** the MCP tools switch is set per installation and has no API. With an uninstall in every reset, the user had to go back to admin.atlassian.com after each reset, including between film takes.
- **How:**
  - The development harness gained `wipe-storage`, which deletes every key the app stored (settings, firmware, the exploited index, cases, drafts, jobs). It needs `"confirm": "wipe"` and, like the whole harness, answers 404 in production.
  - `scripts/demo-reset.sh` now clears the storage, then deletes CRA, CRA2 and CRAD after the same ownership check, then runs setup and the demo load. It takes about 2 minutes instead of 5.
  - `--reinstall` keeps the old way (uninstall and reinstall) for the true fresh-install test.
  - Checked on the site: the reset produced the same five cases as the fresh install, and the golden journey passed on that state (10/10, 52 s, no errors in forge logs).
  - A storage query can still list a key deleted a moment ago, and the batch delete then refuses it. A plain delete, which accepts a missing key, settles those keys.

### 2026-12-21: Check the screens locally with the real Atlaskit components
- **Why:** the agent browser cannot open the demo site (HUMAN-TODO 1), and the coordinator asked for a local check with the real components and real resolver output meanwhile.
- **How:**
  - `scripts/preview/render.mjs` renders each screen and dialog from the saved resolver output (`app/test/fixtures/ui/`, captured from the site and masked) with the UI test doubles, and saves the element tree.
  - `scripts/preview/shoot.mjs` draws that tree with Atlaskit components in headless Chrome, at the width of the Jira issue column (680 px) or a settings page. The frame only imitates Jira, so it is for layout and wording.
  - `scripts/preview/site-shots.mjs` takes the live screenshots once the browser is signed in. It copies only the session (cookies, local storage, preferences) into a temporary profile, so the agent browser can stay open, and deletes the copy afterwards.
  - It is development-only and git-ignores its `node_modules` and output (`.dev/`).

### 2026-12-21: UI fixes found with the local preview
- **State labels** in the case panel and overview are short ("Reporting"); the stage is already shown elsewhere. The long label was cut off at the lozenge's width.
- **Narrow columns** show the person without the word "by", and the tables set column widths, so names no longer break letter by letter.
- **Lozenges and button groups** are aligned to the start of their cell instead of stretching.
- **Times in the case history** use the site's time zone ("since 21 Dec 2026, 05:54 CET (04:54 UTC)"), never a raw ISO timestamp.
- **Report excerpts** drop a leading greeting ("Hello,") and cut at a word boundary.
- **Optional date fields** say "Date" instead of Atlaskit's sample date.
- **The admin page** does not repeat its title: Jira already shows it above the page.
- **Plan fix** prefills the firmware version only when it is one being built (in development). It names that build's kernel ("ship with the fixed Linux kernel 6.12.122"). Otherwise it names the fixed versions for the product's affected firmware (one per kernel branch). Before, it suggested the version already on the market, and a fix from the wrong branch.
- **A stage without a deadline** says what it waits for in one sentence, and the case panel says where to record it: "Waiting for a corrective or mitigating measure to become available. Record it on the Fix tab, or release the fixed version in Jira." The engine gives only the phrase ("a corrective or mitigating measure to become available"), so it reads the same after "waiting for" in the overview, the awareness dialog, the Jira comment and the agent's answers. Before, the text ended "Record it when it is", next to a Record button that records the final report instead.

### 2026-12-21: Fixes from the real-browser pass (signed-in Safari)
- **The admin page is listed in Jira settings.** A `jira:adminPage` used as the app's Get started and Configure page is not listed in the settings sidebar, and Jira's "Manage apps" now sends admins to admin.atlassian.com. So a judge had no visible way in, and the README's "Apps › CRA Desk" did not exist. The manifest now declares the same page a second time (`cra-desk-settings`, without `useAsConfig`/`useAsGetStarted`), which Jira lists under **Settings › Marketplace apps › Apps › CRA Desk**. The admin resolvers' guard accepts both module keys. Checked in the browser: the entry is there and the page loads its data.
- **Awareness for another product.** When one product's clocks already ran, the dialog still preselected that product (the report named it), so confirming failed in the backend; it also prefilled the basis from that product's report. It now shows the product as "(clocks already running)" and does not let it be chosen. It preselects only products that evidence names and that can still be chosen, and prefills the basis only from evidence about them. With nothing named, it preselects every affected product the first time and none when adding a product. Two UI tests cover the first awareness and adding a product.
- **Dates and times in pickers** follow the app instead of the browser locale: "21 Dec 2026" and "07:10" (24-hour), with weeks starting on Monday. A US browser showed "12/21/2026" and "7:01 AM" right above "due 22 Dec 2026 at 07:01 CET", which is ambiguous for EU users.
- **JSM's default SLAs** ("Time to first response within 1h", "Time to resolution within 24h") appear on every case, because each new service project gets them. They are JSM's, not CRA clocks, and "24h" next to the 24-hour early warning invites confusion. JSM's public API can read SLAs but not change them, and they can be useful on customer reports. So the judge guide and the film runbook say how to remove them (**Space settings › SLAs**) instead of the app doing it.

### 2026-12-21: Diagrams in Mermaid
- **Why:** the user asked for diagrams where a reader looks first, which GitHub renders from the Markdown itself.
- **What:** a user-flow diagram under the README's one-line pitch, an architecture diagram in "How it works", and the same two in the Devpost text. A sequence diagram of the agent drafting while a person decides is in the Devpost "Best Agents" section and in ARCHITECTURE.md. The sources are `submission/diagrams/*.mmd`, with SVG and PNG copies for the Devpost gallery and the film; Devpost does not render Mermaid.
- **Choices:**
  - The flow uses the UI's own words and has eight boxes. Blue boxes are what CRA Desk does and yellow ones what a person does. It is split at the point where a person records awareness, because nothing before it starts a legal clock.
  - The architecture shows only what runs. There is no Forge LLM box: the app does not call one. The Rovo agent runs on Rovo, and the drafts' facts come from the app's actions. Thick arrows mark where a person decides, the dotted one the hand submission on the SRP.
  - Labels avoid characters that break Mermaid (no semicolons, no `#`), and wide boxes come from a `wrappingWidth` directive in the diagram, so GitHub draws them the same way. Every block in README.md, DEVPOST.md and ARCHITECTURE.md was rendered with mermaid-cli 12.2 (Mermaid 11) without errors.

### 2026-12-21: Agent and MCP answers follow the caller's Jira permissions
- **Why:** Rovo actions and MCP tools run as the app, which can read every case. Without a check, anyone who can reach the agent or the MCP endpoint on the site (a JSM customer included) could read case details. The final review (REVIEW-FINAL.md) asked to make the agent answer with what the person can see.
- **What:**
  - `src/engine/access.js` holds the rules, tested on their own: case data needs Browse in the service project; the release gate and the exposure check also answer someone who can browse only the firmware project (a build engineer), without case data; saving a field draft or a decision needs Edit in the service project; a call without a person gets nothing.
  - `src/backend/actions.js` asks Jira once per call (`POST /rest/api/3/permissions/check`, as the app, for the caller's account id) and refuses with a sentence that names the missing project access.
  - It was first deployed logging only (5.24.0), to confirm on real calls where the person arrives. Real Rovo chat and MCP calls both carry them in `context.principal`; then it was enforced (5.25.0).
- **Rejected:** reading as the user (`asUser`) instead. The case documents live in app storage, which has no per-user permissions, so a permission check up front is the gate either way.

### 2026-12-21: Cases open oldest listing first; same day, highest CVE ID first
- **Why:** the judge guide and the film name cases by key. A CVE listed after our demo day must not take an earlier key on a judge's fresh site, and the order must not depend on how a feed sorts its file.
- **What:** `oldestListedFirst` in `src/engine/triage.js`. A first version broke same-day ties by the CISA KEV file order; on the live run that swapped CRA-1 and CRA-2 against the keys in the film and the docs, so ties now go by CVE ID, highest first (numeric), which gives the keys the film shows.

### 2026-12-21: Over MCP, the gate is for a build engineer's agent, not CI
- **Why:** the Forge MCP endpoint signs in a person with OAuth 2.1. A pipeline with no person signed in cannot call it today, so "CI" would be a claim we cannot show.
- **What:** DEVPOST, JUDGE-INSTALL and the release-gate SKILL.md speak of the build engineer's coding agent, which runs the release script and stops it on fail or review. An unattended pipeline (a signed web trigger) is in "What's next". With an SBOM, `product` only names the build in the answer.

### 2026-12-21: A shorter Exposure tab
- **What:** one summary line on top ("4 in range · 2 have the fix · 1 not shipped yet"); the code-presence reason said once when it holds for every version in range; a short verdict per row ("Fixed in kernel 6.12.94") with the full rule on hover; "Suggested: affected" with the reasoning on hover, next to Decide. The footer says "Point at a verdict to read its rule."
- **Why:** the review found the tab repeated the same long sentence on every row. The rule and source are still one hover away, and the History keeps them.

### 2026-12-21: First-run friction, without an issue context module
- **What:** Set up's success message explains that JSM's two default SLAs are not CRA deadlines and where to remove them; the admin overview says where the CRA case button is and how to keep the panel open on every case. Set up checks for Assets before it creates anything and says plainly which plans include it.
- **Rejected:** a `jira:issueContext` module for the case state. In the real browser the "CRA status" field already shows in the work item's details ("Needs assessment"), and "CRA next deadline" once a clock runs, so a second place would repeat it.

### 2026-12-21: Gallery from real frames; the MCP image typeset from a real transcript
- **What:** seven images in `submission/gallery/`: six crops of real screenshots from the shared signed-in browser (no account name or avatar, no other apps' spaces, no SLA panel, no cookie banner) and one MCP client run.
- **Why the MCP image is typeset:** a screenshot of a terminal window would mean bringing another app to the front on the user's screen. The transcript is from a real run (08:39 UTC, with its `forge logs` lines in `submission/proof/`), and the image shows that text unchanged.

### 2026-12-21: The film says "the code is built in" right after the twist
- **What:** beat 5 now says "and the code is built in: core networking", over the Exposure tab's code-presence line, about ten seconds after "This time, the answer was already there." It drops "It took eight seconds" to keep every beat under 125 words a minute. The measured time (under 8 s from reading the lists to the fifth case) stays in DEVPOST with its proof.
- **Why:** code presence is the part no other tool does, and the review found it arrived too late (1:10), after the twist had passed.

### 2026-12-21: The test harness web trigger stays in the production manifest
- **Why:** Forge has one manifest for all environments; leaving the module out of production needs a build step that makes production differ from what was tested, the day before the deadline. The harness answers 404 unless its key is set, and production has no variables. ARCHITECTURE.md says so. (Updated at 14:10 UTC: production carries the key for the film's resets until BLOCKERS.md 5 removes it; see the entry below.)

### 2026-12-21: `ignoreSelf` stays on `report-created`; no code change after the production walk
- **Question (SHARED-BRIEF update):** a trigger with `ignoreSelf: true` drops events the app causes itself. Does CRA Desk lose any path on production?
- **Answer, from a hand walk of the production installation (13:32–14:05 UTC, `submission/proof/production-walk-2026-12-21.txt`):** no.
  - `report-created` exists to read a customer's report and suggest the case it may be evidence for. The work items CRA Desk creates itself (exposure cases, CRA2 fix tasks) must not be read as reports, so skipping them is the point of the filter. Without it, each new case would be matched against the open cases, and against itself.
  - Every change CRA Desk makes (cases, evidence links, decisions, awareness and its clocks, the fix task and version, drafts, closing a case) writes its result in the same call. None waits for a trigger.
  - CRA Desk has no trigger for status changes, so moving a case to Done cannot be dropped.
  - `fix-released` has no `ignoreSelf` filter, and CRA Desk never releases a version itself: a person does, in Jira, and that event was processed.
- **Rejected:** removing `ignoreSelf` "to be safe". The trigger would then read every case the nightly check opens as if it were a report.

### 2026-12-21: Production carries the harness key during filming
- **Why:** since 11:16 UTC the demo site runs the production installation, as a judge gets it. Resetting it without the harness means uninstalling, which turns the admin's MCP tools switch off and needs set-up in the browser again, between film takes.
- **What:** `CRA_HARNESS_KEY` set in production (encrypted, from `.secrets/harness.key`) and production deployed as 2.5.0; a production web trigger URL created for the demo site's installation only. `scripts/forge-install.sh`, `scripts/demo-reset.sh` and the harness scripts use the environment in `.secrets/forge-env` (now `production`), or `CRA_FORGE_ENV`.
- **Risk and limit:** a variable covers every installation of its environment. The harness still needs a URL, which only the developer can create with the Forge CLI, and the secret key, so no one else can reach it. It is still more than production should carry, so it is removed once the film is final: BLOCKERS.md 5 (unset, redeploy, check for 404).
- **Rejected:** a code change that limits the harness to one site, the day before the deadline, with a film recording on the same build.

### 2026-12-21: UI upgrade, and the app renamed to Early Warning
- **Why:** the user wanted screens that read in one glance and look like an established Marketplace app, and chose the new name.
- **What:** tiles, a progress tracker, a deadline timeline, an exposure map, two charts and a first-run tour (UI-UPGRADE.md). Demo wording is gone from the seeded data; its provenance stays in the README. The new name is in the manifest, the screens, the Rovo agent, the MCP server, the Assets schema, the docs and the developer console (`scripts/rename-app.mjs`). Module keys, scopes, the app ID, the repository and the project keys are unchanged, so no reinstall was needed.
- **Name against the legal term:** "early warning" is also the first Article 14 stage. The app is always written "Early Warning"; the stage is "Early warning" with its deadline or status next to it.
- **Older records** (proof, reviews, earlier decisions) keep the name CRA Desk.

### 2026-12-22: Polish pass: one primary action per screen
- **What:** the next-step card holds the only primary button; tables list only what a person decides; the deadline table became dates on the timeline; one colour per meaning (submission/THEME.md).

### 2026-12-22: The agent works a case step by step
- **What:** new actions `link-evidence` and `plan-fix`, a `work-exposure-case` skill, and `openSteps` in the answers of `get-case` and the case writes, so any agent can see what is next and who does it.
- **Limit kept:** recording awareness or a submission has no action. Those start or end legal clocks.

### 2026-12-22: Lead bonus is Best Marketplace published app, with a separate paid copy
- **Why:** the user's decision. Atlassian does not allow a licensed app to be shared by install link, so one app cannot serve both judges and buyers.
- **What:** `scripts/marketplace.sh` builds the listed copy (own app id, licensing on, no test harness). An inactive licence makes it read-only; reminders for running clocks continue.
- **Rejected:** licensing the current app, which would break the judges' install link.

### 2026-12-22: Panel and overview check the person's Jira permissions
- **Why:** the app writes as itself, and preparing the security answers showed that the panel relied on Jira showing it only to people who can see the work item. Someone with view-only access could have recorded a decision.
- **What:** every panel change needs edit access to the case project (planning a fix also create access in the firmware project); the overview needs browse access. The Rovo and MCP actions already did this.
