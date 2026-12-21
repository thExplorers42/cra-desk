# CRA Desk: final judge-style review (Codegeist 2026)

Reviewer: an independent pass, read cold, as a Devpost judge would read it. Date: 21 Dec 2026.
Read: `codegeist-context/JUDGING.md`, `hackathon/hackathon.md`, `apps/SHARED-BRIEF.md`, the app's README, DONE, STATUS, BLOCKERS, JUDGING-PLAN, USER, SPEC, DATA, DECISIONS, `submission/*`, `app/manifest.yml`, a skim of `app/src` and `research/competitors.md`, and the screenshots in `.dev/browser/` and `.dev/shots/`.

## Verdict in one paragraph

This is one of the strongest entries a Specialized Industries panel is likely to see. It has a real, dated legal duty (CRA Art 14, in force since 11 Sep 2026), a named user backed by cited job ads and quotes, real public data (KEV, EUVD, NVD, CVE records, OpenWrt SBOMs), and a deep native build on JSM, Assets, Jira versions, custom fields, triggers, queues, Rovo and `rovo:mcp`. It keeps the human gates the law requires. The weak spots are not in the code but in what a judge can verify. The Rovo agent and the MCP tools have **never been called by a real client** (DONE.md says "Backend proven; real-client proof is a human step"). The **production build has never been installed anywhere**. There is **no film and no gallery yet**. The judge path hard-codes demo outcomes (CRA-5, "five cases", "PASS") that live feeds can change before judging (5 Jan to 3 Feb 2027). Fix those and it can compete for 1st in its category.

## Scores (1–5, 20% each; tie-break order Tech > Design > Impact > Innovation > Presentation)

| Criterion | Score now | Ceiling with the fixes |
|---|---|---|
| Technological Implementation | **4** | 5 |
| Design | **4** | 5 |
| Potential Impact | **5** | 5 |
| Innovation / Idea | **4** | 4–5 |
| Presentation | **3** (no film or gallery exists yet; the script on paper is a 5) | 5 |

### 1. Technological Implementation: 4

**What a judge sees.** The README "How it works" architecture diagram and module table. `app/manifest.yml`: an admin page, a queue page, an issue panel with an `entityPropertyExists` display condition (so it is scoped correctly), 2 custom fields, 2 scheduled triggers, 2 event triggers, a queue consumer, a Rovo agent with a skill and 8 actions, and `rovo:mcp` with 6 tools. A pure engine (`app/src/engine/`: version ranges per kernel branch, CPE matching, code presence from kernel files to module packages, deadlines, SRP drafts) with 80 `node:test` tests on real fixtures. `submission/proof/golden-journey-*.txt` shows 10/10 steps passing on a fresh install with clean `forge logs`. This is clearly not a wrapper, and it does not follow one hardcoded path: there are three verdict types, NVD/CNA conflict flags, and "not checked" counts.

**What holds it below 5.**
- The two bonus surfaces were only exercised through the development harness (`src/backend/harness.js`), not through Rovo chat or an MCP client (BLOCKERS.md 1 and 2). A judge who enables the tools is the first real MCP caller. That is a real risk: user-context invocation, auth, input size and the Rovo confirmation UX are all untested.
- Production 2.3.0 is "not installed anywhere" (DONE.md). Judges get production, not the development build that was tested.
- The production build ships a `test-harness` webtrigger. It returns 404 without the key, so it is safe, but a judge reading the manifest sees test plumbing.

**Fixes to reach 5.**
1. Do one real Rovo chat run and one real MCP client run (BLOCKERS 1 and 2), and save the `forge logs` lines in `submission/proof/`. Do it before filming, not during it, so failures can still be fixed.
2. Install **production** on a second, clean site (`forge site provision` gives a fresh demo site) and run the judge path exactly as JUDGE-INSTALL.md says, by hand, as a stranger would.
3. Call `release-gate` over MCP with a **full SBOM JSON** (the 23.05.6 bcm2711 file, about 130 components), not only with `product`/`version`. That path is what the CI story claims, and action input-size limits are the likeliest place for it to break.

### 2. Design: 4

**What a judge sees (screenshots).** `.dev/browser/before-overview.png`: "CRA overview" answers the main question at once ("No notification clock is running. Clocks start only when someone records awareness"). The cases table spells out "suggested not affected (vulnerable code not present)". `.dev/shots/panel-case-notifications.png` is the best screen in the app: stage cards with due time in CET and UTC, the Article reference, Prepare/Record/Undo, and one warning banner. The admin page (`after-admin-get-started.png`) is calm and native. All of it is UI Kit, with Jira vocabulary and no gimmicks. The SHARED-BRIEF rule is met.

**What holds it below 5.**
- The Exposure tab (`before-panel-CRA-5-exposure-table.png`) is a wall of sentences. Every row repeats "kernel X is affected according to the Linux record…", "net/core/filter.c is core networking…" and a "Decide" button. A judge scanning it does not see "4 affected, 3 fine" at a glance.
- Two manual steps sit in the judge path: "Show for all work items" (JUDGE-INSTALL step 3) and removing JSM's default SLAs. The SLA box "Time to resolution within 24h" sits next to a 24 h legal clock on the case view (`before-issue-CRA-5.png`). A judge will notice it and be confused.
- Cases show "CRA Desk" as the Customer and the Reporter. That is acceptable, but it reads oddly in a service project.

**Fixes to reach 5.**
1. Tighten the Exposure table. Use one short verdict line per version ("6.12.71 < 6.12.94 fix"), put the shared code-presence sentence once above the table instead of in every row, and add a one-line summary on top ("4 affected · 2 fixed · 1 not shipped"). Keep the long rule in a tooltip or an expandable row.
2. Remove the first-run friction. If the JSM API allows it, have setup remove or rename the two default SLA metrics on the project it created. If it does not, say so in the setup success message. Add a small `jira:issueContext` (or rely on the "CRA status" and "CRA next deadline" fields already in the right column) so a judge sees the case state without first clicking "CRA case" and choosing "Show for all work items". Only add the context module if it stays tiny; skip it if the fields already carry the state.

### 3. Potential Impact: 5

**What a judge sees.** A specific person (a product security lead at a 50–500-person embedded-Linux device maker), real job-ad titles (NXP, Lenovo, CalAmp, Omnissa in USER.md), 54 sourced quotes (`research/voices.md`), a legal duty already in force, and fines under Art 64(2). It shows a measured finding: of the exploited CVEs added since September, five touched the 13 real OpenWrt images, and in four the vulnerable code was not shipped or not reachable. The before/after table in USER.md §6 turns seven manual steps into four decisions. The scope is honest: "not legal advice", "does not submit to ENISA", and component coverage (14–59 of 116–145 components have a CPE) is shown, not hidden.

**Risks a security-literate judge will raise.**
- CPE coverage is low on real SBOMs (README "Limits"), and only the kernel gets code-presence analysis.
- Clearlane's CRA app is already on the Marketplace (`research/competitors.md` §0) with clocks, SRP fields and per-version SBOMs.

**Fixes (keep it at 5).**
1. Put one measured "before" number on the page. Time yourself doing the CVE-2026-52910 "are we affected?" check by hand across the 7 SBOMs (reading the CNA record, the kernel versions and the module lists), and set it beside the app's 8 s. One honest stopwatch number beats any estimate. If it is not measured, leave it out.
2. In README "Limits", add one sentence on what a maker does about uncovered components (add CPEs or purls to the SBOM; the case already counts them). Coverage then reads as a known boundary, not a hole.

### 4. Innovation / Idea: 4

**What a judge sees.** The reframing "The list starts the investigation. I start the clock." (DEMO-SCRIPT, Devpost tagline). The new things are the approach, which matches the SHARED-BRIEF Skydive principle (who does the work, and when):
- the overnight KEV/EUVD × per-version SBOM investigation, done before any clock runs;
- kernel code-presence evidence (file to subsystem to `kmod-*`);
- the two-timestamp model (signal vs. awareness, Guidance paras 213 and 218);
- a Jira version release starting the Art 14(2)(c) final-report clock;
- a CI agent asking the desk over MCP whether a build may ship.

**What holds it below 5.** A CRA tracker with clocks and SRP field drafts is not new: Clearlane ships one. A judge who knows it will mark the "CRA desk in Jira" idea as derivative unless the difference is stated plainly. JUDGING-PLAN.md says the difference clearly ("who does the investigation and when"), but DEVPOST.md never says it against the existing option.

**Fixes.**
1. Add two sentences to DEVPOST "Inspiration" (without naming or disparaging the competitor): "CRA trackers already exist that run the clocks after a person qualifies a case. CRA Desk moves the investigation before that point, so the case opens with the answer already there, and it gives build agents a gate over MCP."
2. Lead the film's product reveal with the code-presence moment ("no ebtables module in any SBOM"). It is the one thing a judge has not seen before. It sits at 1:10 now; consider moving one line of it next to the 0:42 twist.

### 5. Presentation: 3 now (5 on paper)

**What a judge sees.** Today there is nothing to see: the video, the install link and the gallery are all "(human)". The script (`submission/DEMO-SCRIPT.md`) is story-first and good: a person in a moment (Friday 17:50, rooted routers), stakes, why today fails, a twist at 0:42, one example end to end, the bonus features shown at 1:52 (Rovo) and 2:26 (MCP), and a payoff line. Every claim has a source in a table, and the disclosures are honest. The README top passes the 10-second test: a one-line pitch, then an 8-box user-flow diagram in Mermaid with a colour key.

**Risks.**
- Twelve beats in 2:50 is dense. The MCP release gate and the Jira release are crammed into 18 s.
- "Under an hour after I knew" is only true if takes 4–7 really happen within an hour. The runbook notes this; keep it, or cut the line.
- Devpost does not render Mermaid. The PNGs exist (`submission/diagrams/`), but there are no clean product screenshots for the gallery (BLOCKERS 4).

**Fixes.**
1. Record the film from the runbook. Keep it under 3:00 and let the product's own text hold on screen.
2. Make 4–5 clean gallery images from real frames: the overview, the CRA-5 Exposure tab, the Notifications tab, the Rovo answer and the MCP PASS. Take them on a clean site with no other apps' entries and no avatar.
3. README top: put the reframing line right under the title ("The list starts the investigation; you start the clock."). The current first line says what it is, not why it is different.

## Honesty and install-path checks

- **Numbers:** every number traces to a measurement or a source (8 s from the job log; 178 and 1,896 from the EUVD dump; 156 from CISA KEV over a different window; 46–52 s journey runs; 80 tests). Three small inconsistencies:
  - DATA.md §3 still says "24 tests" and JUDGING-PLAN says "24+", against 80 everywhere else. Update both.
  - 156 (CISA KEV, 11 Sep–18 Dec) and 178 (EUVD, 11 Sep–21 Dec) both appear in DEVPOST.md, with "10 of 13 images" vs. "4 of 6 shipped versions". Each is correct, but a reader may think they contradict. Add the window and the source next to each, or use only the 178 / 4-of-6 pair in the pitch.
  - JUDGING-PLAN.md's mitigation "Replay demo signal button" was never built (no `replay` in `app/src`). It is an internal file, but fix it or delete the line so nobody quotes it.
- **Install path:** it works on paper and is clearly written (JUDGE-INSTALL.md, about 15 min). The gaps:
  - **The live feeds will move before judging.** New kernel CVEs added to KEV in Jan 2027 can open more cases, or make the Branch Router 3.1 release gate return REVIEW or FAIL. JUDGE-INSTALL hard-codes "Five touch the demo firmware", "CRA-5" and "answers PASS". Reword it: "the case for CVE-2026-52910 (CRA-5 on a fresh site; your key if you chose another)", "at least five cases", and "PASS on 21 Dec 2026; the gate reads the live lists, so a newer exploited CVE can change this, which is the point".
  - **Plan requirements:** setup needs Assets. State which JSM plan includes it, and check that setup shows a readable message (not a stack trace) when Assets is missing.
  - The MCP enable path in BLOCKERS says "CRA Desk (development)". For judges it is the production app. JUDGE-INSTALL is already neutral; keep it that way.

## Award luck surface

**Category: Apps for Specialized Industries. Keep it.** The category text names manufacturing. The logic (firmware, SBOMs, kernel modules, Member States, SRP) is industry-specific, and past winners there put physical-world workflows on JSM and Assets with a Rovo agent (`research/SYNTHESIS.md`). In "Software Teams" it would compete with generic SCA and DevSecOps apps and lose its regulatory edge.

**Only one bonus can be won per submission (SHARED-BRIEF §1).** Select both if the form allows it, but write the MCP write-up first and make it the stronger one.

| Bonus | Eligible? | Proof visible to judges today | Cheap, genuine additions |
|---|---|---|---|
| **Best app with Atlassian MCP** (primary) | Yes: `rovo:mcp` with 6 read-only tools, plus an MIT `SKILL.md` (`submission/skills/cra-desk-release-gate/`). The rules text names skill.md files explicitly. | Weak until a real client call is filmed and logged. | (1) A real MCP call on film, with the logs saved. (2) Call the gate with a real SBOM file, not only product/version. That is the CI story. (3) Check whether the Forge MCP endpoint accepts non-interactive auth. If it does, add a short CI example (for example a GitHub Actions step) next to SKILL.md. If it does not, say plainly that the gate is called by a developer's or build engineer's agent, and drop "in CI" from the claims. Don't imply unattended CI. |
| **Best Agents** (secondary) | Yes: `rovo:agent`, a reusable `rovo:skill`, and 8 `action`s, two of them writes behind confirmation. | Weak until a real Rovo chat is filmed. | (1) The real chat on film, with the labelled "Agent draft" appearing in the panel. That loop (agent drafts, then the panel labels the draft, then the person edits or reverts) is the best agent proof here. (2) Skip assignable/remote agents (`rovo:agentConnector`): it would be bolted on. |
| **Best Teamwork Graph** | Not targeted. | – | **Skip.** No natural object type exists, and DECISIONS.md agrees. Forcing a connector for SBOMs would be gimmicky. |
| **Best Marketplace** | Not eligible without a listing or review ticket. | – | **Skip for this deadline.** It is the user's call, and a direct Marketplace competitor (Clearlane) already exists. Marketplace polish (privacy note, `app.rovo`, docs) is already done and helps Design anyway. |

## "Best imaginable" pass (standard UI, buildable on Forge)

For a product-security lead facing CRA deadlines, a 10x version would:
1. **Make code presence certain, not suggested.** Accept the kernel `.config` (and the package manifest) per firmware version as an Assets attachment. "Vulnerable code not present" then becomes a fact with the config line as evidence, and most of the noise closes with no person involved beyond one confirmation. This is the biggest time saver and fits the current engine (`exposure.js`).
2. **Page the right person on a Saturday.** The research's own gap #2 (`research/competitors.md`): SRP accounts are personal and MFA-bound. Route the 24 h stage to the on-duty primary or backup representative through JSM's on-call and alerting, not only through @mention comments (`reminders.js`), and escalate to the backup before the deadline. This fits "use what Atlassian already does".
3. **Write the Art 14(8) user notice and the customer replies from the verdicts.** A Confluence security-advisory page per case, generated from the recorded decisions (VEX), with a person publishing it. Rovo drafts the "are we affected by CVE-X?" replies in the JSM portal from the same data. This is already in "What's next"; it is the natural second agent workflow.
4. **Export CSAF/VEX.** The decisions already use the VEX vocabulary. A one-click CSAF 2.0 VEX file per product version is what downstream customers and regulators ask for, and it makes the trail portable.
5. **Cover more than OpenWrt.** Yocto (`create-spdx`) and Buildroot SBOM conventions, plus purl and OSV matching for userland packages without CPEs. This directly raises the 14–59-of-130 coverage.
6. **Gate the pipeline both ways.** Re-check every *in development* firmware version nightly too, so a newly exploited CVE flags the next release before anyone tries to ship it.

## Ranked fixes

### P0: must do before submitting
1. **Real Rovo chat run and real MCP client run, with `forge logs` proof saved in `submission/proof/`** (BLOCKERS 1 and 2). Do it before filming, so bugs can still be fixed. → Tech, Best Agents, Best MCP.
2. **Install production 2.3.0 on a clean second site and walk JUDGE-INSTALL.md by hand**, including enabling the MCP tools for the production app. Then share the install link and paste it into JUDGE-INSTALL.md and DEVPOST.md. → Tech (stage 1 pass/fail and "when tested").
3. **Make the judge path robust to feed drift.** In JUDGE-INSTALL.md, DEVPOST.md and the MCP write-up, replace hard-coded "five cases / CRA-5 / PASS" with "the case for CVE-2026-52910", "at least five" and "PASS as of 21 Dec 2026; live lists can change it". Check that the setup error is readable when Assets is missing, and state the JSM plan needed. → Tech, Design.
4. **Record and upload the film** from `submission/DEMO-SCRIPT.md`, under 3:00, with the disclosures. → Presentation, both bonuses.

### P1: should do
5. **Call the MCP `release-gate` with a full SBOM JSON** and fix any size limit you hit. Decide honestly between "CI" and "build engineer's agent" wording, based on what the MCP auth allows. → Best MCP, Tech.
6. **Tighten the Exposure tab:** a summary line, short per-version rules, shared evidence stated once (`app/src/frontend/panel.jsx`). → Design.
7. **Remove first-run friction:** default SLAs removed or explained by setup, and the case state visible without "Show for all work items". → Design.
8. **Clean gallery images** (5 real frames, no other apps or avatar) and the diagram PNGs in the Devpost story. → Presentation.
9. **State the difference from existing CRA trackers** in DEVPOST "Inspiration" (two sentences, no competitor named), and move the code-presence line closer to the film's twist. → Innovation.

### P2: nice to have
10. Put the reframing line under the README title. → Presentation.
11. Fix the stale counts: "24 tests" in DATA.md and JUDGING-PLAN.md; label the 156 vs. 178 windows; remove the unbuilt "Replay demo signal" from JUDGING-PLAN.md. → Honesty/Presentation.
12. One stopwatch "before" number for the manual CVE-2026-52910 check, only if actually measured. → Impact.
13. Consider leaving the `test-harness` webtrigger out of the production manifest (for example a separate manifest or an environment-specific build step), so judges do not see test plumbing. Keep it only if that is cumbersome; it is already safe. → Tech (perception).
