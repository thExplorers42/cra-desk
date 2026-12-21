# CRA Desk: install and try it (about 15 minutes)

## What you need
- An Atlassian Cloud site with **Jira**, **Jira Service Management with Assets** and **Rovo**. A Forge demo site works (`forge site provision`: Jira, JSM and Rovo with demo data). A free Cloud developer site does not include Rovo, so use a demo site to try the agent.
- Site admin rights. Setup creates two projects and an Assets schema; enabling MCP tools is an admin setting.
- For the MCP part: an MCP client such as Claude Code, Claude Desktop, Cursor or VS Code.

## 1. Install
1. Open the install link: **(install link, added when the app is shared)**.
2. Choose your site and approve the permissions. The app reads and writes Jira work items, JSM request types and Assets objects. It reads four public vulnerability feeds (CISA, ENISA EUVD, NVD and cve.org).

## 2. Set up (about 30 seconds)
1. In Jira, open **Settings (⚙) › Marketplace apps**, then choose **CRA Desk** in the sidebar's **Apps** list. (The app's **Get started** link opens the same page.)
2. Click **Set up CRA Desk**. The project keys default to **CRA** (the service project for exposure cases) and **CRA2** (firmware fix tasks and releases). Change them if your site already uses these keys. Setup creates:
   - the JSM service project, its internal request type "Exposure case", and the fields "CRA status" and "CRA next deadline" on the case screen;
   - the software project for firmware fixes;
   - the Assets schema "CRA Desk products".
3. Click **Load demo product line** (about 20 seconds). It adds a fictional maker's 3 products and 7 firmware versions to Assets. Each version carries the components of a real OpenWrt release SBOM. It then runs the first check against the live exploited lists: about 1,900 exploited CVEs, about 180 of them added since 11 Sep 2026. Five touch the demo firmware, so five cases open.

If a step says "CRA Desk is still starting on this site: its job queue is not ready yet", wait a minute and click again. New installs need a minute or two.

## 3. Show the case panel on every work item (once)
Open any case, for example **CRA-5**. Click the **CRA case** button under the summary. In the panel's **…** menu, choose **Show for all work items**.

The case also shows JSM's own SLAs, which every new service project gets ("Time to first response", "Time to resolution"). They are not CRA deadlines; CRA Desk's clocks are in its panel, in the "CRA next deadline" field and on the CRA overview. If they distract, remove them in the CRA project under **Space settings › SLAs** (Jira now calls projects spaces).

## 4. The journey in five minutes
1. **Overview.** Open the **CRA vulnerability desk** project, then **Queues › Apps › CRA overview**. You see:
   - due next: nothing yet ("Clocks start only when someone records awareness on a case");
   - the five exposure cases;
   - the firmware you ship, with its open cases;
   - when the last check ran.
2. **The case.** Open **CRA-5** (CVE-2026-52910).
   - The **Exposure** tab gives every firmware version with its verdict, the rule and source, and the fixed version on its kernel branch.
   - The **Fix** tab shows that Branch Router 3.1 already contains the fix.
   - **History** shows that the check opened the case and that no legal clock has started.
3. **The noise.** Open **CRA-1**. It is "suggested not affected": the vulnerable code (ebtables) is not shipped in any of the firmware. The evidence names the missing module and the kernel option to confirm.
4. **A customer report.** In the CRA project, click **Create**, choose the request type **Report a bug** (any request type works), and paste:
   - Summary: `Two Branch Router units on firmware 3.0 were rooted`
   - Description: `Two of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root. The national CERT bulletin mentions a Linux kernel flaw that is being exploited (CVE-2026-52910). Is our firmware affected?`

   Within a few seconds, the CRA case panel on the new request says **May be evidence for CRA-5**. Click **Link as evidence**.
5. **Decide.** On CRA-5, click **Review and confirm suggestions**, then **Record these decisions**. The summary now says "Affected. No legal clock has started."
6. **Plan the fix.** Click **Plan the fix**, then **Plan fix in CRA2** (Branch Router, firmware 3.1), then **Create task in CRA2**. This creates a CRA2 version and a task.
7. **Start the clocks.** Click **Record awareness of exploitation**. Branch Router is preselected because the report names it. Read the deadlines in the warning box, then click **Record awareness and start the clocks**. The summary shows "Early warning due: 23 h 59 min left".
8. **Prepare and record.** Open the **Notifications** tab, then **Early warning › Prepare**. The SRP fields come in the SRP's own order, drafted from the case, each with its source. Close the dialog, then use **Record** with any reference, for example `DEMO-EW-0001`.
9. **Release the fix.** Open **CRA2 › Releases › Branch Router 3.1 › Release**. Back on CRA-5, the final report is now due 14 days after the release. The History tab shows every step, with who did it and when.

Every consequential step asks for confirmation and can be undone: **Undo** a decision, **Withdraw** a notification, **Undo** a submission, **Revert** a field.

## 5. The Rovo agent: "CRA Desk analyst"
Open Rovo chat, choose **CRA Desk analyst** (or open it from CRA-5), and try:
- `Explain CRA-5.` The agent uses get-case and gives the verdict per version, with sources.
- `Is Edge Gateway 4.1 affected by CVE-2026-52910?` This uses check-exposure, which reads the live CVE record.
- After step 7: `Draft the general information, severity and impact fields for the Branch Router vulnerability notification on CRA-5.` The agent uses draft-srp-fields and shows the drafts. Answer `Save them.` and it calls save-field-draft. In the panel, those fields now carry the **Agent draft** label, which you can edit or revert.
- `Which CRA notification deadlines are due next?` This uses list-deadlines.

The agent never records awareness or decides on its own, and never claims anything was submitted to ENISA.

## 6. The MCP tools: for build agents and other AI clients
1. **Enable the tools (admin, once per site).** Go to admin.atlassian.com, then **Apps › Sites ›** your site **› Connected apps › CRA Desk › View app details**. Under "Expose tools to MCP-compatible apps", choose **Enable tools**, then **Enable**.
2. **Connect a client** to `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`. For example, in Claude Code:
   ```bash
   claude mcp add --transport http cra-desk https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c
   ```
   Then run `/mcp`, sign in, and choose your site.
3. **Ask:**
   - `Before we ship Branch Router 3.1, ask CRA Desk's release gate whether it may ship.` This calls release-gate and answers PASS: no exploited vulnerability in its 13 identified products (46 packages), and it says that 84 packages without an identifier were not checked.
   - `Which CRA notification deadlines are due next?` This calls list-deadlines.
   - `Is Branch Router 3.0 affected by CVE-2026-52910?` This calls check-exposure.

The tools are check-exposure, release-gate, list-deadlines, get-case, find-cases and draft-srp-fields. They are read-only; writing stays in Jira and in Rovo, where a person confirms. For an agent that checks builds in CI, a ready-made skill file is in [`submission/skills/cra-desk-release-gate/SKILL.md`](skills/cra-desk-release-gate/SKILL.md) (MIT).

## 7. Your own firmware (optional)
Open **Settings (⚙) › Marketplace apps › CRA Desk**, then **Product line › Add firmware version**. Upload a CycloneDX or SPDX JSON SBOM, choose the product, version, status and markets, then click **Add and check**. The **Release gate** tab checks an SBOM without saving it.

## Clean up
Uninstalling CRA Desk removes its stored cases and settings. The projects (CRA, CRA2) and the Assets schema "CRA Desk products" stay, and you can delete them in Jira settings and Assets.

## Troubleshooting
| You see | Do |
|---|---|
| "job queue is not ready yet" | Wait a minute after install or upgrade, then click again. |
| No CRA case panel on a work item | Step 3, or open the **CRA case** button on that work item. |
| No CRA case panel on a new request | CRA Desk found no open case it matches: the request names no CVE or product of an open case. Link it from the case's **Evidence** tab (**Link a report as evidence**). |
| MCP client lists no CRA Desk tools | Step 6.1 (tools are off by default on each site). |
| A check finds nothing new | It only opens cases for exploited CVEs added since the start date (**Organisation** tab, default 11 Sep 2026). Use **Check now** on the overview after adding firmware. |

CRA Desk helps prepare and track CRA Article 14 notifications. It is not legal advice and does not submit anything to ENISA.
