# Shoot script: Early Warning (about 2:55)

Record it top to bottom. **Say** is the voice-over, word for word. **Do** is exactly what to click. Every product shot is the production install.

**The story in one line:** a customer's routers are hacked, and the maker has 24 hours to warn the EU, if it can first work out whether its own firmware is to blame.
**Who:** you play the product security lead at a small router maker. The maker, the colleagues and the customer are invented.
**The line to remember:** "The list starts the investigation. I start the clock."
**Don't give away early:** the answer was already waiting before the email arrived (shot 4). Keep it out of the title and thumbnail.

## Timing

| # | Time | Beat | Picture | Voice, in short |
|---|---|---|---|---|
| 1 | 0:00–0:09 | The email | Prop A: the forwarded email | Two routers were hacked |
| 2 | 0:09–0:22 | "any update??" | Prop B: the group chat, on a phone | Is it our code? |
| 3 | 0:22–0:38 | The tracker | Prop C: the spreadsheet, then a quote | 24 hours, a web form |
| 4 | 0:38–0:50 | The twist | The same report, in Jira | The answer was already there |
| 5 | 0:50–1:12 | The product, and how it knew | Marketplace banner, then CRA-5, Exposure map | Any maker can add it to Jira |
| 6 | 1:12–1:15 | The noise | CRA overview, firmware grid | The other four cases |
| 7 | 1:15–1:29 | Decide and plan | CRA-5, two dialogs | The list starts no clock |
| 8 | 1:29–1:44 | Start the clock | Record awareness, then the timeline | I start the clock |
| 9 | 1:44–2:04 | Rovo drafts | Rovo chat and its review card | It asks before it saves |
| 10 | 2:04–2:15 | File it | Early warning: Prepare, Record | I file it myself |
| 11 | 2:15–2:29 | The build agent asks | Claude Code, over MCP | May 3.1 ship? |
| 12 | 2:29–2:36 | The fix ships | Jira release, final-report date | The last clock starts |
| 13 | 2:36–2:44 | The answer | The customer's report, CRA-6 | The customer hears back |
| 14 | 2:44–2:55 | Close | Overview, architecture, end card | The line to remember |

Running long? Cut shot 6 first, then the end of shot 12. Never cut 4, 5, 8, 9, 11 or 13: they carry the story, the product, the agent, MCP and the answer the customer asked for in shot 1.

---

## Part 1. The pain today (props, 38 s)

Put a small caption in the lower left on shots 1 to 3: **Re-enactment**. The props are in [shoot-props/](shoot-props/).

What the research supports ([voices.md](../research/voices.md)): only 32% of surveyed organisations produce SBOMs for all their products (Linux Foundation, 2026), and ENISA's platform is a web form with no API. The email, the chat and the spreadsheet are our staging. We did not find a maker's own public account of its process.

### Shot 1 · The email (0:00–0:09)
**Say:** "A customer writes. Two of our routers were hacked last night. Is it our firmware?"

**Prop A:** open [email.html](shoot-props/email.html) in the browser, full screen. The subject is "FW: FW: URGENT: Two Branch Router units on firmware 3.0 were rooted", from Lena Marquardt. Below it, Anke from support: "not sure who takes this one?".
**Film:** screen capture. Hold on the subject for 3 s, then scroll once to Anke's message.

### Shot 2 · The group chat (0:09–0:22)
**Say:** "So I ask the team. The wiki is wrong. The build engineer is on a train. And nobody can say if the bad code is even in there."

**Prop B:** open [chat.html](shoot-props/chat.html) on a phone (send yourself the file), or in a 390 px wide browser window. The group is "FIRMWARE SECURITY!!":

| Who | Time | Message |
|---|---|---|
| You | 17:52 | Customer says 2 Branch Routers got rooted. fw 3.0. Which kernel is in 3.0?? |
| Jonas (firmware) | 17:55 | 6.12 something. check the wiki |
| You | 17:56 | wiki says 6.6 |
| Jonas (firmware) | 17:58 | wiki is old. Milan did that build |
| Milan (build) | 18:04 | on the train, no laptop 🙈 tomorrow? |
| Petra (legal) | 18:06 | Is this the 24 HOUR thing??? |
| Petra (legal) | 18:07 | When did we "become aware"? Was it the email? Somebody write down the time pls |
| Anke (support) | 18:21 | customer called again. any update?? |
| You | 18:22 | Who has the login for the ENISA portal? |
| Anke (support) | 18:40 | any update?? |

**Film:** a second phone filming the first in your hand, or a phone screen recording. Scroll slowly and stop on Petra's question.

### Shot 3 · The tracker (0:22–0:38)
**Say:** "The spreadsheet has two rows for the same firmware. They disagree. And once we know it's being exploited in our product, EU law gives us twenty-four hours to send an early warning. Typed into a web form."

**Prop C:** open [tracker.csv](shoot-props/tracker.csv) in Excel or Numbers. Widen the columns and colour one Branch Router 3.0 row red and the other yellow. The two rows say kernel 6.6.73 (wiki), "no", and kernel 6.12.71, "yes", "which row is right??".
**Film:** screen capture, 8 s. Move the pointer back and forth between the two 3.0 rows.
**On-screen quote, last 5 s:** *"…comparatively little room to detect an alert, route it to an approver, and manually transcribe technical detail into a web form…"* Cloud Security Alliance research note, 18 Sep 2026 ([source](https://labs.cloudsecurityalliance.org/research/csa-research-note-enisa-cra-reporting-platform-20260918-csa/)).
Cut to black for one second of silence.

---

## Part 2. The golden journey (production, about 2 min)

### Shot 4 · The answer was already there (0:38–0:50)
**Page:** the customer's request in Jira, `/browse/CRA-6` (the prep creates it; check its key).
**Do:** start with the request's title on screen, then scroll to the **CRA case** panel. Hold 3 s on "May be evidence for CRA-5". Click **Link as evidence**.
**Say:** "Same email. But this time it lands in Jira, in Early Warning." *(beat)* "And the answer was already there."

### Shot 5 · The product, and how it knew (0:50–1:12) · Marketplace
**First, 5 s:** the listing banner full screen, [banner-1120x548.png](marketplace/banner-1120x548.png).
**Say:** "Early Warning is an app for Jira, for every maker with this duty."
**Caption:** Submitted to the Atlassian Marketplace

**Then:**
**Page:** `/browse/CRA-5`, **CRA case** panel, **Exposure** tab.
**Do:** hold on "4 in range · 2 have the fix · 1 not shipped yet" and the red and green map (6 s). Scroll slowly to the table and rest on Branch Router 3.0.
**Say:** "Every night it checks newly exploited vulnerabilities against the parts list of every firmware we ship. This one hits four of our six shipped versions. Two already have the fix. And it shows why."

### Shot 6 · The noise, removed (1:12–1:15)
**Page:** CRA vulnerability desk › Queues › Apps › **CRA overview**.
**Do:** scroll to **Exposure by firmware** before you record. Hold still on the grid: CRA-5 in red, the others grey, "Likely not affected".
**Say:** "The other four? Most likely not affected."

### Shot 7 · Decide, and plan the fix (1:15–1:29)
**Page:** CRA-5.
**Do:**
1. On the card "4 versions to decide", click **Review and confirm**, then **Record these decisions**.
2. Open the **Fix** tab. Under Branch Router, click **Plan the fix**, then **Create task in CRA2**.
3. Hold on "Fix task CRA2-1, fix version "Branch Router 3.1"".

**Or let the agent do it** (stronger if the take is clean): in Rovo chat with **Early Warning analyst**, type `Work this case with me, step by step.`, then `The plan is right. Go ahead with your steps.` Click **Confirm selected** on each of the three review cards: link the report, record the decisions, plan the fix. Skip "Link as evidence" in shot 4 if you do this. Real run: [proof](proof/rovo-chat-production-2026-12-22.md).

**Say:** "Being on an exploited list doesn't start the legal clock. So I confirm what's affected, and plan the fix. The list starts the investigation."

### Shot 8 · Start the clock (1:29–1:44)
**Do:**
1. On the card, click **Record awareness**. Leave the time at now and **Branch Router** ticked.
2. Hold 2 s on the deadlines in the dialog. Click **Record awareness and start the clocks**. Leave one second of silence after the click.
3. Hold on the countdown card and the timeline (5 s).

**Say:** "Hacked devices at a customer? Now I'm certain." *(click, silence)* "I start the clock. Twenty-four hours, seventy-two hours, and a final report once the fix is out."

### Shot 9 · Rovo drafts, then waits (1:44–2:04) · the agent
**Do:**
1. Click **Ask Rovo**, open the agent list and choose **Early Warning analyst**.
2. Paste: `Draft the general information, severity and impact fields for the Branch Router vulnerability notification on CRA-5.`
3. When the drafts appear, type: `Save them.`
4. Hold 3 s on Rovo's **Please review** card, then click **Confirm selected**.
5. In the panel: **Notifications** tab, Vulnerability notification, **Prepare**. Hold on a field labelled **Agent draft**.

**Say:** "The long part is the writing. Rovo drafts it from the case, with its sources. It can't save a word until I confirm. And every draft stays labelled, so I can edit it or put it back."
**Caption:** Rovo agent

### Shot 10 · File it (2:04–2:15)
**Do:**
1. Under Early warning, click **Prepare** and hold 2 s on the filled fields. Close it.
2. Click **Record submission**, choose submitted on the SRP, and enter the reference `DEMO-EW-0001`. Confirm.
3. Hold on the card as it moves to the next deadline.

**Say:** "The early warning is already filled in. I file it myself on ENISA's platform, and record the reference."
**Do not** open or type anything on ENISA's site.

### Shot 11 · The build agent asks (2:15–2:29) · MCP
**Page:** Claude Code in a dark terminal, large font, already connected (see the checklist).
**Do:** paste: `We want to ship Branch Router 3.1. Ask the Early Warning release gate whether it may ship.`
Approve the `release-gate` call if asked. Hold 3 s on the answer. It should say PASS, with no exploited vulnerability found. Leave a second of silence on it.
**Say:** "Meanwhile, the firmware team's own AI agent asks one question. May 3.1 ship?" *(silence on the answer)* "It may."
**Caption:** MCP tool: release-gate

### Shot 12 · The fix ships (2:29–2:36)
**Page:** the CRA2 project › **Releases** › **Branch Router 3.1**.
**Do:** click **Release**, choose "Ignore unresolved work items" if asked, and confirm. Go to CRA-5, **Notifications**, and reload until the final report has a due date (allow up to two minutes; cut the wait).
**Say:** "They release it in Jira, and the final-report clock starts by itself."

### Shot 13 · The answer (2:36–2:44)
**Page:** the customer's request, `/browse/CRA-6`, **CRA case** panel. It has to be linked to CRA-5 (shot 4, or the agent in shot 7).
**Do:**
1. Click **Answer the customer**. Hold 3 s on the draft: "Branch Router firmware 2.8 and 3.0 are affected", "update to firmware 3.1, which fixes it".
2. Click **Send to customer**, then scroll to the public reply in the request's comments and hold 2 s. Crop out your avatar beside the comment box.

**Say:** "And the customer gets an answer, drafted from what we decided. I check it, and send it."

### Shot 14 · Close (2:44–2:55)
**Do:**
1. **CRA overview:** hold 3 s on the tiles and the deadline timeline.
2. [architecture.png](architecture.png), full screen, 4 s.
3. End card, 4 s: [shoot-props/card-end.png](shoot-props/card-end.png), full screen (**Early Warning** · for Jira Service Management · github.com/thexplorers42/cra-desk).

**Caption over the architecture:** Paid app, submitted to the Atlassian Marketplace
**Say:** "Every deadline in one place. The list starts the investigation. I start the clock." *(beat)* "And tonight, I go home."

---

## Prep checklist

**The day before**
- [ ] In `apps/cra-desk`, run `scripts/shoot-reset.sh` (about 5 minutes). It puts production back to the starting state and keeps the MCP switch. It must end with "harness answers 404 (404 is right)".
- [ ] Open the admin page (Settings › Marketplace apps › Early Warning) and the CRA overview. Expect 7 firmware versions and cases CRA-1 to CRA-5, all "Needs assessment".
- [ ] The exploited lists are live. If a sixth case has opened, or CRA-5 no longer says "4 of 6 shipped versions affected", change the numbers in shots 5 and 6 to match the screen.
- [ ] MCP switch: `apps/tools/mcp-enable "Early Warning"` should report the tools Enabled.
- [ ] Connect Claude Code and sign in through `/mcp`:
  `claude mcp add --transport http early-warning https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`
  Then run the shot 11 prompt once as a test. It only reads, so it changes nothing.
- [ ] Props A, B and C open on the right devices, and the spreadsheet rows are coloured.

**Just before recording**
- [ ] Raise the customer report: `mise exec node@24 -- node scripts/demo-customers.mjs report`. It prints the key; expect CRA-6. Wait 20 s and check that its panel suggests CRA-5.
- [ ] Open CRA-5, CRA-6 and the CRA overview once, open the **CRA case** panel (**Show for all work items** in its ••• menu), and **Skip** each tour.
- [ ] Browser: 1920×1080, zoom 110%, light theme, no bookmarks bar, full screen so the site address is hidden.
- [ ] Hide the Jira sidebar: it lists other apps.
- [ ] Turn on Do Not Disturb on the Mac and the phone.
- [ ] Your name and avatar show at the top right, under Assignee, in **History** and beside "Linked by" in **Evidence**. Stay off those two tabs, and crop or blur the rest. Rovo's greeting uses your name too: start that clip after the agent is chosen.
- [ ] Two default SLAs on the case say "within 1h" and "within 24h". They are not the legal deadlines. Crop out the right-hand column.

**Retakes:** **Undo** reverses a decision or a recorded submission, and **Withdraw** removes a notification before anything is submitted. A Jira release is harder to take back, and a sent reply stays sent, so record shots 12 and 13 last. For a clean start, run `scripts/shoot-reset.sh` again.

## Recording tips

- **Order:** 4 to 11 in one sitting, then 12, 13 and 14, then the props. The product shots depend on each other; the props do not.
- **Screen:** QuickTime (File › New Screen Recording) or OBS at 1920×1080, 30 fps. One file per shot. Hold still for 2 s before the first click and after the last one.
- **Phone:** clean the lens, lock focus and exposure, film sideways, no overhead light on the screen.
- **Voice:** record it separately in a quiet room with soft furnishings, a hand's width from the mic, peaks around −12 dB. Calm and quick, never frightened. Record 10 s of room silence for the edit.
- **Music:** one low, steady pulse. Drop it completely before "And the answer was already there" and after the click in shot 8.
- **Cut:** page loads, dialog spinners, and the wait in shot 12.
- **Speed up (4–8×):** Rovo while it is writing, and Claude Code while it is thinking. Keep the review card, the click and the PASS in real time.

## Cards

Both are 1920×1080 PNGs in the app's own look ([THEME.md](THEME.md)): white `#FFFFFF`, text `#292A2E`, blue `#1868DB`, red `#C9372C` only for "24 hours", the app's font.

- **End card:** [card-end.png](shoot-props/card-end.png), shot 14.
- **Title card:** [card-title.png](shoot-props/card-title.png), optional. Shot 1 works better without it; use it for a trailer or a still.
- **Captions and labels** added in the edit: `#292A2E` on white, 8 px corners at 1080p, a `#DDDEE1` border. Straight cuts; no gradients, glows or zoom effects.

## YouTube

**Title:** `Early Warning · hacked routers, 24 hours to warn the EU`

**Description:**

```text
Hackers find your router before you do.

Two routers hacked, and 24 hours to warn the EU. Early Warning is a Forge app for Jira Service Management. Every night it checks newly exploited vulnerabilities against the parts list (SBOM) of each firmware version you ship. When a person records awareness, it runs the Cyber Resilience Act Article 14 deadlines and shows them on one timeline. A Rovo agent drafts the notification text and waits for your confirmation. Build agents ask over MCP whether firmware may ship. When the fix is out, it drafts the answer to the customer, and a person sends it. Early Warning is not legal advice and does not submit anything to ENISA.

Install: https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira

Code: https://github.com/thexplorers42/cra-desk
Built for Atlassian Codegeist 2026.

About this film
- The email, the group chat and the spreadsheet at the start are re-enactments. The maker, its products, the colleagues and the customer are fictional.
- The product is shown on its production installation. Waits are cut and AI replies are sped up.
- The firmware contents are real OpenWrt SBOMs. The exploited lists, CVE records and fixed versions are live public data.
- The customer report was raised by a script. The reference DEMO-EW-0001 is a demo value, and nothing was submitted to ENISA.
- Voice: recorded by a member of the team. (If you use an AI voice instead, write: "The voice is AI-generated.")

Data: CISA Known Exploited Vulnerabilities catalog (CC0 1.0). ENISA EUVD (no endorsement implied). This product uses the NVD API but is not endorsed or certified by the NVD. CVE records © The MITRE Corporation. OpenWrt release SBOMs from downloads.openwrt.org.
```

**Thumbnail:** [thumbnail-youtube.png](devpost/thumbnail-youtube.png) (1280×720).

**Settings:** Public, under 5 minutes, "not made for kids". Add the music credit if the track needs one. Then put the video link in Devpost and the README.
