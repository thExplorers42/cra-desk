# Early Warning: the simple script (about 2 minutes)

This replaces the voice-over in [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md). Prep, reset, retakes and the YouTube text are still there.

Film the rows from top to bottom. Each step sets up the next one.

| # | Say | Show and do |
|---|---|---|
| 1 | "Hey, I'm [name]. Imagine I'm in charge of security at a company that makes internet routers. This morning a customer wrote to us: our routers were hacked. Is it your software?" | You on camera, then the [email](shoot-props/email.html). Hold on "Is our firmware affected", then scroll once to Anke's message. |
| 2 | "So I ask the team. The wiki is out of date, and the person who built that version is on a train. Nobody knows." | The [group chat](shoot-props/chat.html), scrolling |
| 3 | "And I have to hurry. Once we know hackers are using a hole in our product, EU law gives us 24 hours to send a warning." | The [spreadsheet](shoot-props/tracker.csv). Move the pointer between the two Branch Router 3.0 rows. |
| 4 | "That's why we built Early Warning. It lives inside Jira, and we've submitted it to the Atlassian Marketplace." | The [banner](marketplace/banner-1120x548.png), full screen |
| 5 | "Here's the same message in Jira. Early Warning has already matched it to a case." | CRA-6: scroll to the **CRA case** panel. Hold on "May be evidence for CRA-5". Don't click. |
| 6 | "Every night, it checks the holes hackers are using against the list of parts inside our software. Red means that version has the hole. Green means it doesn't. The answer was here before the customer wrote." | CRA-5: **CRA case** panel, **Exposure** tab. Hold on the red and green map. |
| 7 | "I ask our Rovo agent to work the case with me. It makes a plan, and asks me before every change: link the customer's message, mark which versions are affected, and plan the fix." | **Ask Rovo** → **Early Warning analyst** → type `Work this case with me, step by step.` When the plan appears, type `The plan is right. Go ahead with your steps: link the report, record the suggested decisions, then plan the fixes.` Click **Confirm selected** on each card. |
| 8 | "But only I can say that we know. So I start the clock." | Reload CRA-5. **Record awareness** → leave **Branch Router** ticked → **Record awareness and start the clocks**. Hold on the countdown. |
| 9 | "The warning is already filled in from the case. I check it, and send it to the EU myself." | **Notifications** tab → under Early warning, **Prepare**. Scroll slowly, then close it. |
| 10 | "Meanwhile, our engineers have a new version. Their AI assistant asks Early Warning, through Atlassian's MCP server: does this one still have a hole that hackers are using? It passes." | Claude Code: type `We want to ship Branch Router 3.1. Ask the Early Warning release gate whether it may ship.` Approve the call. Hold on PASS. |
| 11 | "So we release it." | CRA2 → **Releases** → **Branch Router 3.1** → **Release**. If asked, choose "Ignore unresolved work items". |
| 12 | "And now I can answer the customer. Early Warning drafts it from the case: yes, you're affected, and here's the update that fixes it. I check it, and send it." | Wait up to 2 minutes, then reload CRA-6. **Answer the customer** → check that the draft says "update to firmware 3.1, which fixes it" → **Send to customer**. Hold on the reply. |
| 13 | "Early Warning. Hackers find your router before you do." | The [end card](shoot-props/card-end.png) |

**If Rovo is slow or skips a step:** in CRA-6 click **Link as evidence**. In CRA-5 click **Review and confirm** → **Record these decisions**, then **Fix** tab → Branch Router → **Plan the fix** → **Create task in CRA2**. Cut the waiting in the edit.

**Can't be undone in the app:** rows 11 and 12. Film them last. Row 10 can be filmed at any time.
