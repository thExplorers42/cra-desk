# Demo film: story brief, script and shot list (Early Warning)

The film for Devpost: under 3:00, story first, recorded by a person on the demo site. Nothing is uploaded by the agent.
Written with the story-first-demo-film method; hand it to the recording and editing step (hackathon-demo-video).

**Project in one line (checked against the code):** Early Warning checks every newly exploited vulnerability (CISA KEV and ENISA's EU list) against the software bill of materials of each firmware version a maker ships. It opens a Jira Service Management case with a verdict per version and the evidence for it. When a person records that the vulnerability is exploited in their product, it runs the EU Cyber Resilience Act Article 14 clocks (24 h early warning, 72 h notification, final report after the fix). It also prepares the SRP fields, with a Rovo agent drafting the narrative text. Other agents can ask it, over MCP, whether a firmware build may ship. A person confirms every decision.

## The six answers

1. **Whose moment?** A product security lead at a 120-person router maker, on a Friday at ten to six. A customer writes that two routers were rooted. The feeling is the stomach-drop of a legal clock that might have just started, before they even know whether it is their firmware.
2. **Why do today's options fail them?** The investigation starts when the clock does. For every exploited vulnerability someone checks each shipped firmware version by hand (which kernel, which branch, is the vulnerable code even built in?), and 178 were added to the exploited lists since September. Then the SRP is a web form with no API.
3. **The one reframing insight:** "The list starts the investigation. I start the clock." Being on an exploited list is not a reporting duty. Exploitation in your own product is, from the moment you are aware (Commission Guidance paras 213 and 218). So the slow part can run every night, ahead of time, and the person keeps the one decision the law gives them.
4. **What makes it real?** Real data on screen:
   - the live exploited lists (1,896 CVEs read; 178 added since 11 Sep 2026);
   - real OpenWrt SBOMs;
   - the real kernel CVE record with per-branch fixed versions;
   - the app's own words in the panel ("Affected. No legal clock has started.").

   One measured number: on the demo site the check goes from reading the lists to the fifth case in under 8 seconds (submission/proof/demo-load-steps-2026-12-21.txt). The voice-over leaves it out, to make room for the code-presence line right after the twist.
5. **The one strong example, start to finish:** CVE-2026-52910 on the Branch Router.
   1. The customer report is matched to the case.
   2. Four affected versions are confirmed, and the fix is planned.
   3. Awareness is recorded, and the clocks start.
   4. Rovo drafts the notification text, and the person edits it.
   5. The early warning is filed by hand and recorded.
   6. The firmware team's agent passes the 3.1 build through the release gate over MCP.
   7. The Jira release starts the final-report clock.

   **Payoff:** every deadline is on one page, owned and on time.
6. **How does the person end?** They go home on a Friday night with the early warning filed and every next step dated. Closing line: "The list starts the investigation. I start the clock. And tonight, I go home."

## Choices

- **Hook shape:** a lived moment, first person, cold open (the customer report). The twist, that the answer was already waiting, is held for 0:42.
- **Register and music:** tense alertness that turns into calm control, then quiet relief.
  - Music: a low, steady pulse (about 70–80 bpm) with sparse synth or piano, and no drums.
  - It drops out for one second at the twist and resolves warm under the last line.
  - Use licensed music only, for example from the YouTube Audio Library, and log the licence in AUDIT.md.
- **Voice:**
  - Female, deep, calm and serious, but not frightened: a professional who has done this before. Clear English, natural rather than performed. A light European accent fits, since the maker is German.
  - Why: the register is controlled tension rather than fear. The user's earlier note on a similar film asked for "deeper, more intense, serious-but-not-terrified".
  - Do not show or say the narrator's name. The site's real user appears in the History tab and the field labels.
- **Narration share:** about 60% of the runtime. The product's own words carry the rest: hold on the panel's messages long enough to read them. Leave three silences:
  - the twist (0:42);
  - the "Record awareness and start the clocks" click (1:50);
  - the release-gate answer (2:34).
- **Tech in the story:** yes, lightly, because the judges score use of the platform and the bonus prizes need the agent and the MCP tool visibly at work.
  - The voice-over names Rovo and Jira once each.
  - Four small captions on real frames name the pieces: "Jira Service Management", "Assets", "Rovo agent", "MCP tool".
  - No architecture talk in the film; that goes in the Devpost text.
- **Nearest reference:**
  - From the Aevy short: the first-person lived moment, one insight, and an ending on the person's choice.
  - From the Maga demo: a sourced scale number (178) and the second point of view arriving late (the firmware team's build agent at 2:26).
- **Real-world footage (optional):**
  - 3 s of an office at dusk or a desk with a laptop before the first frame;
  - 2 s of the laptop lid closing at the end.
  - If it cannot be filmed, open straight on the queue.
- **Length target:** 2:50 (hard limit 3:00). The story needs the full example through to the final-report clock. Nothing after 2:58.

## Beats → shots

Times are targets. Every picture is a real frame of the demo site or of a real public page. Captions sit under the frame, never on a blank card.

| # | Beat | Line (voice-over) | Picture (record on purpose) | Sound |
|---|---|---|---|---|
| 1 | The moment (0:00–0:09) | "Friday. Ten to six. A customer writes: two of our routers have been rooted." | JSM queue of **CRA vulnerability desk**, agent view. The new request "Two Branch Router units on firmware 3.0 were rooted" from Lena Marquardt (Stadtwerke Elbtal) is at the top. Hold. | Room tone, a keystroke. One soft notification sound as the request appears. |
| 2 | The stakes (0:09–0:21) | "Under the EU Cyber Resilience Act, if a vulnerability is exploited in our product, ENISA gets an early warning within twenty-four hours. Weekend or not." | The request opened: the customer's own words, readable, and the created time. | The pulse enters, low. |
| 3 | Why it fails today (0:21–0:42) | "Before I warn anyone, I need to know if it's ours. Since September, a hundred and seventy-eight vulnerabilities have joined the exploited lists. Each one means checking every firmware we ship, by hand: which kernel, which branch, is the code even built in?" | Three real frames, 5–6 s each: (a) ENISA's EUVD exploited-vulnerabilities list in the browser, caption "178 exploited vulnerabilities added since 11 Sep 2026 · ENISA EUVD"; (b) a real OpenWrt SBOM (OpenWrt 23.05.6 bcm27xx/bcm2711, 131 components; the Edge Gateway 3.4 firmware) scrolling in an editor; (c) the CVE-2026-52910 record on cve.org at its per-branch fixed versions (5.15.210, 6.6.143, 6.12.94). | Pulse continues. |
| 4 | The twist (0:42–0:51) | *(1 s silence)* "This time, the answer was already there." | Back on the request: the **CRA case** panel shows "May be evidence for CRA-5 (CVE-2026-52910)": "This report mentions CVE-2026-52910; names Branch Router (affected firmware Branch Router 2.8, Branch Router 3.0); describes exploitation … Linking it records it on the case; it does not start any clock." Click **Link as evidence**. | Music out for the silence, back softer. |
| 5 | How it knew (0:51–1:10) | "Overnight, Early Warning checked each new entry against the bills of materials of our firmware. This one hits four of our six shipped versions, and the code is built in: core networking. It knows which build has the fix." | CRA-5. **History** tab, oldest row: "Opened by the Early Warning check: CVE-2026-52910 is on the exploited list (CISA KEV, added 2026-12-09) and touches firmware you ship. No legal clock has started." (with last night's time). Then the **Exposure** tab: hold on its first two lines, "4 in range · 2 have the fix · 1 not shipped yet" and "Code presence, for every version in range: net/core/filter.c is core networking, which is built into every Linux kernel.", under "the code is built in"; then one row per firmware version (Branch Router 3.0: kernel 6.12.71, In range, Fixed in kernel 6.12.94). Then the **Fix** tab: "Branch Router 3.1 already contains the fix". Caption once: "Firmware and SBOMs in Assets · cases in Jira Service Management". | Pulse. |
| 6 | The noise, removed (1:10–1:22) | "The other four? The vulnerable code isn't in our builds, or can't be reached. It names the missing module, and waits for me to confirm." | Queue page **CRA overview**: the Exposure cases table with CRA-1 to CRA-4 "suggested not affected (vulnerable code not present)". Then CRA-1 (CVE-2026-53266), Exposure tab: "4 in range without the vulnerable code · 2 have the fix · 1 not shipped yet", and "Code presence, for every version in range: net/bridge/netfilter/ebt_snat.c is ebtables (bridge firewall); no ebtables (bridge firewall) module package is in the SBOM. Confirm CONFIG_BRIDGE_NF_EBTABLES is not built in …" | Pulse. |
| 7 | The insight (1:22–1:37) | "Being on a list doesn't start the legal clock. Exploitation in our product does. The list starts the investigation. I start the clock." | CRA-5 summary: **Review and confirm suggestions**, then the dialog "Confirm the suggested decisions" (four versions affected), then **Record these decisions**. The summary now reads "Affected. No legal clock has started. Being on an exploited list does not start the Article 14 clocks…". Under the last words: **Plan the fix**, then **Plan fix in CRA2**, then **Create task in CRA2**. The Fix tab shows "Fix task CRA2-1, fix version "Branch Router 3.1". Not released yet." | Pulse thins. |
| 8 | The decision (1:37–1:52) | "Rooted devices at a customer: that's certainty enough for me. I record it, and from this minute, the clocks run." | **Record awareness of exploitation**: the dialog with "Actively exploited vulnerability" and Aware since = now. Products: Branch Router ticked ("Preselected: Branch Router, named in the linked evidence"). The basis is prefilled from the report. The warning box reads "The clocks will run from this time: Early warning: due … Vulnerability notification: due …". Click **Record awareness and start the clocks** *(silence)*. The summary shows "Early warning due: 23 h 59 min left". | A click; then the pulse steps up a little. |
| 9 | The agent (1:52–2:12) | "The early warning is drafted from the case. For the full notification, I ask Rovo. It drafts from the case's facts and names its sources. I change what I'd say differently. It stays labelled, and I can put it back." | Rovo chat with **Early Warning analyst**, prompt typed (see runbook take 6). The answer shows the drafts with sources; type "Save them." Then the panel: Vulnerability notification, **Prepare**: fields v21, v24 and v25 with the **Agent draft** lozenge and "Drafted by the Early Warning analyst agent; check it". **Edit** one sentence, then **Save**: the lozenge becomes **Edited**, "by" the user. Caption: "Rovo agent". | Pulse; keyboard. |
| 10 | Filing, by hand (2:12–2:26) | "Then I file it myself, on ENISA's platform, and note the reference. Under an hour after I knew." | Early warning, **Prepare**: the filled fields, then **Open the ENISA Single Reporting Platform**, which opens ENISA's real sign-in page (hold 2 s, nothing typed). Back to **Record**: "Submitted on the SRP", SRP reference `DEMO-EW-0001`, then **Record**. The card shows "Submitted … · ref DEMO-EW-0001", and the banner moves to "Vulnerability notification due: 2 days 23 h left". | Pulse. |
| 11 | The second point of view (2:26–2:44) | "When our firmware team is ready to ship 3.1, their build agent asks Early Warning one question: may it ship?" *(silence on the answer)* "It may. They release it in Jira, and the final-report clock starts by itself." | A terminal or IDE with an MCP client connected to Early Warning. The agent calls **release-gate** for Branch Router 3.1, and the answer reads "PASS: no exploited vulnerability found. 13 identified products (46 packages) checked against 1896 exploited CVEs … 84 packages without a CPE were not checked." Caption: "MCP tool". A real run to copy: submission/proof/mcp-release-gate-transcript-2026-12-21.txt (on the development install the tool is called `release-gate_development`). Then Jira **CRA2 › Releases › Branch Router 3.1 › Release**. Then CRA-5 Notifications: "Final report: Due … 13 days 23 h left". | Silence on the PASS; the pulse resolves. |
| 12 | Payoff (2:44–2:58) | "Every deadline in one place. Every decision with a name and a time." *(beat)* "The list starts the investigation. I start the clock. And tonight, I go home." | **CRA overview**: Due next shows "Vulnerability notification · Branch Router · CRA-5 · 2 days 23 h left" and "Final report · 13 days 23 h left". Then CRA-5 **History** with the user's avatar on each row. Optional real shot: the laptop lid closes. End title over the last real frame: "Early Warning · for Jira Service Management". | Warm resolve; room tone; the lid closing. |

Spoken words: about 315, roughly 2:15 at a calm 140 words a minute, which leaves about 35 s for silences and real sound. No beat runs faster than about 125 words a minute.

## Recording runbook (exact steps on the demo site)

**The evening before:**
1. Run `scripts/demo-reset.sh` (about 2 minutes). The case history then genuinely shows the case opened the night before ("Last night Early Warning checked…").
2. If an admin has not yet enabled the MCP tools, do it now: BLOCKERS.md step 1. The reset keeps the installation, so once enabled they stay enabled.
3. Open CRA-5 and make sure the CRA case panel shows. If it does not, use **Show for all work items** (BLOCKERS.md step 3).
4. JSM gives every new service project two default SLAs, and the case view shows them ("Time to first response within 1h", "Time to resolution within 24h"). On camera, "24h" next to the 24-hour early warning invites confusion. Remove both in the CRA project under **Space settings › SLAs** (the reset recreates the project, so do it after each reset), or keep that part of the case view out of frame.

**Browser:**
- Signed-in Chrome, 1920×1080, Jira in English, light theme, zoom 110%.
- Hide the bookmarks bar and turn off notifications.
- In your Atlassian profile, set the time zone to Europe/Berlin, so Jira's own times match the case.

**MCP client** for take 9. Any client works, for example Claude Code:
- Run `claude mcp add --transport http cra-desk https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`.
- Then run `/mcp` to sign in and choose the demo site.
- Use a dark terminal with a large font.

**Takes, in this order** (each take is one or more beats). Times on screen are real: do takes 4 to 7 within one hour so that "under an hour after I knew" stays true.

| Take | Beats | Do |
|---|---|---|
| 1 | 1, 2 | Have the CRA queue open. From a terminal, run `mise exec node@24 -- node scripts/demo-customers.mjs report` in `apps/cra-desk`. Refresh the queue when the request appears, then open it. |
| 2 | 4 | On the new request: wait for the CRA case panel suggestion (up to 20 s after the request), then **Link as evidence**. |
| 3 | 5, 6 | CRA-5: History, then Exposure (scroll slowly through the 7 rows), then Fix. Then the CRA overview queue page, then CRA-1 Exposure. |
| 4 | 7 | CRA-5: **Review and confirm suggestions**, then **Record these decisions**. Then **Plan the fix**, **Plan fix in CRA2** (Branch Router, firmware 3.1) and **Create task in CRA2**. |
| 5 | 8 | **Record awareness of exploitation**. Leave the time at now and Branch Router ticked, then click **Record awareness and start the clocks**. |
| 6 | 9 | Open Rovo chat, choose **Early Warning analyst** and type: `Draft the general information, severity and impact fields for the Branch Router vulnerability notification on CRA-5.` Read the answer, then type `Save them.` Back in CRA-5, go to Notifications, then Vulnerability notification, then **Prepare**, and edit one sentence of field v21. |
| 7 | 10 | Notifications, then Early warning, then **Prepare**. Click **Open the ENISA Single Reporting Platform**, hold 2 s and close the tab. Then **Record**: Submitted on the SRP, reference `DEMO-EW-0001`. |
| 8 | 11 (first half) | In the MCP client, type: `Before we ship Branch Router 3.1, ask Early Warning's release gate whether it may ship.` Hold on the PASS answer. |
| 9 | 11 (second half), 12 | Jira: the **CRA2** project, then **Releases**, **Branch Router 3.1**, **Release** (today). Back in CRA-5, Notifications shows the final report due. Then the CRA overview, then CRA-5 History. |
| 10 | 3 | The real web frames: the EUVD exploited list (`euvd.enisa.europa.eu`), the SBOM file `data/raw/openwrt/23.05.6-bcm27xx-bcm2711.bom.cdx.json` in an editor (or download it from `https://downloads.openwrt.org/releases/23.05.6/targets/bcm27xx/bcm2711/openwrt-23.05.6-bcm27xx-bcm2711.bom.cdx.json`), and `https://www.cve.org/CVERecord?id=CVE-2026-52910`. |

**Proof to keep, for the bonus prizes:** right after takes 6 and 8, run `scripts/forge.sh logs -e development --since 30m | grep -E "action (draft-srp-fields|save-field-draft|release-gate|get-case|list-deadlines)"`. Save the output in `submission/proof/`. The lines show that the Rovo agent and the MCP client really called the app.

**Retakes:** the product's own undo covers most retakes:
- **Undo** a decision;
- **Withdraw** a notification before anything is submitted;
- **Undo** a recorded submission;
- **Revert** a field.

For a clean slate, run `scripts/demo-reset.sh` again (about 2 minutes) and check step 3 of the evening before. The MCP tools stay enabled.

## Disclosures (upload text and AUDIT.md, never in the film)

- **Voice and music:** *(fill in after the cut: AI voice tool and voice name, or the human narrator; music track, source and licence.)*
- **Scripted input:**
  - The customer report is raised by `scripts/demo-customers.mjs` on behalf of a demo customer account.
  - The Rovo and MCP prompts are typed from this script.
  - The SRP reference `DEMO-EW-0001` is a demo value. Nothing was submitted to ENISA; the SRP page shown is its public sign-in page.
- **Time:** the film tells one Friday evening and a later release. Every step was recorded in one session on *(date)*, and the times on screen are the real recording times.
- **Staged:**
  - The "Friday, ten to six" framing.
  - The narrator is a dramatised product security lead.
  - The firmware team's build agent is an MCP client run by the person recording.
- **Sample data:** Nordhafen Networks GmbH, its products, firmware version numbers and markets, and the customer (Lena Marquardt, Stadtwerke Elbtal) are fictional. The firmware contents are real OpenWrt release SBOMs (downloads.openwrt.org). The exploited-vulnerability lists, CVE records, fixed versions and counts are real data that the app read live.

**Upload description (draft):**

> Early Warning is a Forge app for Jira Service Management that helps EU product makers prepare and track Cyber Resilience Act Article 14 vulnerability notifications. Every night it checks newly exploited vulnerabilities (CISA KEV, ENISA EUVD) against the SBOM of each firmware version in Assets and opens a case with a verdict per version. People decide awareness and submit on ENISA's Single Reporting Platform; Early Warning runs the clocks, a Rovo agent drafts the text, and an MCP tool lets build agents ask whether firmware may ship. It is not legal advice and does not submit anything to ENISA.
>
> In this film: a fictional maker and customer, real OpenWrt SBOMs and real exploited-vulnerability data; the SRP reference is a demo value and nothing was submitted to ENISA; steps recorded in one session; *(voice and music credits)*. Built for Atlassian Codegeist 2026.

## Sources for what the film says

| Claim | Source |
|---|---|
| Early warning within 24 hours of awareness | CRA (Regulation (EU) 2024/2847) Art 14(2)(a): "in any event within 24 hours". |
| "Weekend or not" | Art 14(2)(a) has no working-day exception. See research/legal.md §10, which treats the deadline as calendar hours. |
| Being on a list is not the trigger; exploitation in the product is; awareness means a reasonable degree of certainty | Commission Guidance C/2026/6013, paras 213 and 218 (research/legal.md). |
| 178 added to the exploited lists since September | ENISA EUVD exploited list (KEV dump), entries added on or after 11 Sep 2026, read by the app on 21 Dec 2026. It is in the job log ("178 exploited CVEs added since 2026-09-11") and the CRA overview footer. |
| Four of six shipped versions; fixed release per branch | CRA-5 on the demo site; CVE record CVE-2026-52910 (kernel CNA), fixed in 5.15.210, 6.6.143 and 6.12.94. |
| The code is built in: core networking | CRA-5 Exposure tab: "Code presence, for every version in range: net/core/filter.c is core networking, which is built into every Linux kernel." The CVE record names net/core/filter.c; the subsystem map is in src/engine/exposure.js. |
| The other four not shipped or not reachable | CRA-1 to CRA-4 code-presence evidence: ebtables, AF_ALG and kTLS modules not in the SBOMs; ESP not shipped for CVE-2026-46300 (DATA.md §3). |
| Release gate PASS for Branch Router 3.1 | `release-gate` answer on the demo site, 21 Dec 2026: scripts/golden-journey.sh step 8a, and a real MCP client with the full SBOM (submission/proof/mcp-release-gate-transcript-2026-12-21.txt). |

## Stranger test (fill in after the cut)

- [ ] Problem felt within ~10 s (rooted routers, a 24-hour clock)?
- [ ] One repeatable line ("The list starts the investigation. I start the clock.")?
- [ ] One example seen through to its payoff (report, awareness, early warning, fix release, final-report clock), without gaps?
- [ ] Twist still a surprise at 0:42 (nothing in the title, thumbnail or first lines gives it away)? Suggested title: "Friday, ten to six | Early Warning".
- [ ] Every on-screen claim matches the product (check the frames against the beats table)?
- [ ] Checked by ear (speech-to-text of the final mix) and frames looked at across the whole film?
- [ ] Not yet listened to by a human: *(say so plainly until someone has)*.
