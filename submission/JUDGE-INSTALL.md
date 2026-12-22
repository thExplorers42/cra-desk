# Early Warning: install and try it (about 15 minutes)

## What you need
- An Atlassian Cloud site with **Jira**, **Jira Service Management Standard, Premium or Enterprise**, and **Rovo** for the agent. Early Warning keeps your products, firmware versions and SBOM components in **Assets**, which those JSM plans include and the Free plan does not. On a site without Assets, setup says so and creates nothing.
- A Forge demo site works (`forge site provision` gives Jira, JSM with Assets, and Rovo, with demo data). A free Cloud developer site has no Rovo, so use a demo site to try the agent.
- Site admin rights. Setup creates two projects and an Assets schema; enabling MCP tools is an admin setting.
- For the MCP part: an MCP client such as Claude Code, Claude Desktop, Cursor, VS Code or MCP Inspector.

**The lists are live.** Early Warning reads today's exploited-vulnerability lists, so what you see depends on the day. This guide names each case by its CVE, with the key it had on a fresh site on 21 Dec 2026 in brackets. A vulnerability listed later opens a case with a later key, so the keys below normally stay the same; if you chose other project keys, yours differ.

## 1. Install
1. Open the install link: [Install Early Warning (production)](https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira).
2. Choose your site and approve the permissions. The app reads and writes Jira work items, JSM request types and Assets objects. It reads four public vulnerability feeds (CISA, ENISA EUVD, NVD and cve.org).

## 2. Set up (about 30 seconds)
1. In Jira, open **Settings (⚙) › Marketplace apps**, then choose **Early Warning** in the sidebar's **Apps** list. (The app's **Get started** link opens the same page.)
2. Click **Set up Early Warning**. The project keys default to **CRA** (the service project for exposure cases) and **CRA2** (firmware fix tasks and releases). Change them if your site already uses these keys. Setup creates:
   - the JSM service project, its internal request type "Exposure case", and the fields "CRA status" and "CRA next deadline" on the case screen;
   - the software project for firmware fixes;
   - the Assets schema "Early Warning products".

   When it finishes, it says that JSM's own SLAs on the new project are not CRA deadlines (see step 3).
3. Click **Load example products** (about 20 seconds). It adds a fictional maker's 3 products and 7 firmware versions to Assets. Each version carries the components of a real OpenWrt release SBOM. It then runs the first check against the live exploited lists: about 1,900 exploited CVEs, about 180 of them added since 11 Sep 2026. At least five touch the demo firmware (five on 21 Dec 2026), and each opens a case.

If a step says "Early Warning is still starting on this site: its job queue is not ready yet", wait a minute and click again. New installs need a minute or two.

## 3. Show the case panel on every work item (once)
Open any case, for example the one for **CVE-2026-52910** (CRA-5). Click the **CRA case** button under the summary. In the panel's **…** menu, choose **Show for all work items**. Without this, each case still shows its state in the **CRA status** and **CRA next deadline** fields.

The case also shows JSM's own SLAs, which every new service project gets ("Time to first response", "Time to resolution"). They are not CRA deadlines; Early Warning's clocks are in its panel, in the "CRA next deadline" field and on the CRA overview. If they distract, remove them in the CRA project under **Space settings › SLAs** (Jira now calls projects spaces).

## 4. The journey in five minutes
1. **Overview.** Open the **CRA vulnerability desk** project, then **Queues › Apps › CRA overview**. You see:
   - due next: nothing yet ("Clocks start only when someone records awareness on a case");
   - the exposure cases, each with its CVE;
   - the firmware you ship, with its open cases;
   - when the last check ran.
2. **The case.** Open the case for **CVE-2026-52910** (CRA-5).
   - The **Exposure** tab starts with one line ("4 in range · 2 have the fix · 1 not shipped yet") and gives each firmware version a short verdict. Point at a verdict to read its rule and source.
   - The **Fix** tab shows that Branch Router 3.1 already contains the fix.
   - **History** shows that the check opened the case and that no legal clock has started.
3. **The noise.** Open the case for **CVE-2026-53266** (CRA-1). It is "suggested not affected": the vulnerable code (ebtables) is not shipped in any of the firmware. The Exposure tab says so once, above the version map, and names the kernel option to confirm.
4. **A customer report.** In the CRA project, click **Create**, choose the request type **Report a bug** (any request type works), and paste:
   - Summary: `Two Branch Router units on firmware 3.0 were rooted`
   - Description: `Two of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root. The national CERT bulletin mentions a Linux kernel flaw that is being exploited (CVE-2026-52910). Is our firmware affected?`

   Within a few seconds, the CRA case panel on the new request says **May be evidence for** the CVE-2026-52910 case. Click **Link as evidence**.
5. **Decide.** On that case, click **Review and confirm**, then **Record these decisions**. The case moves on to its next step.
6. **Fix.** Open the **Fix** tab, then **Plan the fix** (Branch Router, firmware 3.1), then **Create task in CRA2**. This creates a CRA2 version and a task.
7. **Start the clocks.** Click **Record awareness**. Branch Router is preselected because the report names it. Read the deadlines, then click **Record awareness and start the clocks**. The case now counts down ("Early warning: 23 h 59 min left") and shows a timeline of every deadline.
8. **Prepare and record.** Open the **Notifications** tab, then **Early warning › Prepare**. The SRP fields come in the SRP's own order, drafted from the case, each with its source. Close the dialog, then use **Record submission** with any reference, for example `DEMO-EW-0001`.
9. **Release the fix.** Open **CRA2 › Releases › Branch Router 3.1 › Release**. Back on the case, the final report is now due 14 days after the release. The History tab shows every step, with who did it and when.
10. **Answer the customer.** Open the customer report from step 4 and click **Answer the customer**. The draft names the affected firmware and the update that fixes it. Edit it if you like, then **Send to customer** posts it as a public reply.

Every consequential step asks for confirmation and can be undone: **Undo** a decision, **Withdraw** a notification, **Undo** a submission, **Revert** a field. The exception is a sent reply to a customer.

## 5. The Rovo agent: "Early Warning analyst"
Open Rovo chat, choose **Early Warning analyst** (or open it from the case), and try:
- `Work this case with me, step by step.` from the CVE-2026-52910 case, after you create the report in step 4 and instead of clicking through steps 5 and 6. The agent shows a plan, links the customer report, records the suggested decisions and plans the fixes. Rovo asks you to confirm each change.
- `Explain the case for CVE-2026-52910.` The agent uses get-case and gives the verdict per version, with sources.
- `Is Edge Gateway 4.1 affected by CVE-2026-52910?` This uses check-exposure, which reads the live CVE record.
- After step 7: `Draft the general information, severity and impact fields for the Branch Router vulnerability notification on the CVE-2026-52910 case.` The agent uses draft-srp-fields and shows the drafts. Answer `Save them.` and it calls save-field-draft. In the panel, those fields now carry the **Agent draft** label, which you can edit or revert.
- `Which CRA notification deadlines are due next?` This uses list-deadlines.

The agent never records awareness or decides on its own, and never claims anything was submitted to ENISA. It answers with what you can see in Jira: case questions need access to the CRA project.

## 6. The MCP tools: for a build engineer's agent and other AI clients
1. **Enable the tools (admin, once per site).** Go to admin.atlassian.com, then **Apps › Sites ›** your site **› Connected apps › Early Warning › View app details**. Under "Expose tools to MCP-compatible apps", choose **Enable tools**, then **Enable**.
2. **Connect a client** to `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c`. For example, in Claude Code:
   ```bash
   claude mcp add --transport http cra-desk https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c
   ```
   Then run `/mcp`, sign in with your Atlassian account, and choose your site. The tools then work with your own access to CRA and CRA2.
3. **Ask:**
   - `Before we ship Branch Router 3.1, ask Early Warning's release gate whether it may ship.` This calls release-gate. On 21 Dec 2026 it answered PASS: no exploited vulnerability in its 13 identified products (46 packages), and 84 packages without an identifier not checked. The gate reads the live lists, so a vulnerability listed later can change the answer. That is the point of asking before each release.
   - `Which CRA notification deadlines are due next?` This calls list-deadlines.
   - `Is Branch Router 3.0 affected by CVE-2026-52910?` This calls check-exposure.

The tools are check-exposure, release-gate, list-deadlines, get-case, find-cases and draft-srp-fields. They only read; writing stays in Jira and in Rovo, where a person confirms. A build engineer's agent can send the build's full SBOM (CycloneDX or SPDX JSON) to release-gate; a ready-made skill file for that is in [`submission/skills/cra-desk-release-gate/SKILL.md`](skills/cra-desk-release-gate/SKILL.md) (MIT).

## 7. Your own firmware (optional)
Open **Settings (⚙) › Marketplace apps › Early Warning**, then **Product line › Add firmware version**. Upload a CycloneDX or SPDX JSON SBOM, choose the product, version, status and markets, then click **Add and check**. The **Release gate** tab checks an SBOM without saving it.

## Clean up
Uninstalling Early Warning removes its stored cases and settings. The projects (CRA, CRA2) and the Assets schema "Early Warning products" stay, and you can delete them in Jira settings and Assets. Installing again and running setup reuses them.

## Troubleshooting
| You see | Do |
|---|---|
| "This site has no Assets …" when you set up | Assets comes with JSM Standard, Premium and Enterprise. Nothing was created; use a site with one of these plans (a Forge demo site has it) and click **Set up Early Warning** again. |
| "job queue is not ready yet" | Wait a minute after install or upgrade, then click again. |
| No CRA case panel on a work item | Step 3, or open the **CRA case** button on that work item. |
| No CRA case panel on a new request | Early Warning found no open case it matches: the request names no CVE or product of an open case. Link it from the case's **Evidence** tab (**Link a report as evidence**). |
| A case key in this guide is a different case on your site | Find the case by its CVE in the CRA overview's case list. |
| MCP client lists no Early Warning tools | Step 6.1 (tools are off by default on each site). |
| A tool answers "You need access to CRA in Jira" | The client or Rovo is signed in as someone who cannot see that project. Sign in with an account that can. |
| A check finds nothing new | It only opens cases for exploited CVEs added since the start date (**Organisation** tab, default 11 Sep 2026). Use **Check now** on the overview after adding firmware. |

Early Warning helps prepare and track CRA Article 14 notifications. It is not legal advice and does not submit anything to ENISA.
