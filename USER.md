# USER.md: who CRA Desk is for

Evidence lives in `research/voices.md` (54 verbatim quotes with URLs), `research/competitors.md` and `research/legal.md`. Quote numbers below (Q1, Q9 …) point into `voices.md`.

## 1. The user

**Product security lead at an EU maker of connected devices**: routers, gateways, access points, industrial controllers. Typically a company of 50 to 500 people whose firmware is built on embedded Linux (OpenWrt, Yocto, Buildroot).

Real job titles for this work, from 2026 job ads:
- "Product Security Incident Response Manager" (NXP, J1): "Own the process by generating and managing PSIRT JIRA tickets for validated vulnerabilities." (Q46)
- "PSIRT Engineer / Vulnerability Manager" (Lenovo ISG, J2): "Escalate actively exploited and critical vulnerabilities and support CRA notification and reporting requirements".
- "Product Security Engineer – PSIRT" (CalAmp, connected-device maker, J5): "Familiarity with … the EU Cyber Resilience Act (CRA)".
- "Product Security Incident Response Program Manager" (Omnissa, J3): "Experience with Jira Service Management and Confluence."

At smaller makers there is no PSIRT. The head of firmware engineering or the quality/compliance manager does this work on top of a day job.

From 11 Sep 2026 this person is usually also one of the company's **Assigned Representatives** on ENISA's Single Reporting Platform (SRP). Each manufacturer has one primary and up to twenty secondary representatives, each with a personal EU Login with MFA (legal.md §9). As an OpenJS contributor put it, the credentials "cannot be shared as they're tied to official personal EU accounts" (Q1).

**Secondary users**
- The **firmware engineering lead**, who ships the fix.
- **Support agents**, who answer customers asking "are we affected?".
- The **managing director**, who wants to know nothing was missed.

## 2. Their day today, step by step

| # | Step | Tools they actually use | Time sink |
|---|---|---|---|
| 1 | Watch for newly exploited vulnerabilities: CISA KEV additions, ENISA EUVD's exploited list, linux-cve-announce, vendor advisories | email alerts, RSS, browser tabs | Daily. KEV alone added 156 entries between 11 Sep and 18 Dec 2026 (our count from catalog 2026.12.18). |
| 2 | **"Are we affected?"** For each hit: which firmware versions ship the component? Which version is in each? Is that version inside the affected range, given per-branch backports? Is the vulnerable code even compiled in? | spreadsheet of products and versions, SBOM files on a build server, the kernel `.config`, NVD and cve.org pages | **Hours per CVE.** Ranges are per branch (5.15.210, 6.6.143, 6.12.94 …). Kernel features are optional modules. "there are _many_ wrongly matched CVEs" (Q22). |
| 3 | Decide and record: not affected (and why), or affected (which versions, which fix) | Jira ticket, Confluence page, email | The reasoning is rarely written down. "a written record of what you knew, when you knew it, and why you decided to file or not to file is what defends the decision either way." (Q31) |
| 4 | If affected: get engineering to plan a fix release | Jira Software | Chasing: "staying on top them to make sure they're working on fixes" (Q45) |
| 5 | If there is evidence the vulnerability is exploited **in their product** (a customer, a CSIRT or telemetry reports it): decide when the company became aware, then file the early warning within 24 h, the notification within 72 h, and the final report within 14 days after the fix is available | SRP web form (manual, English only, no API), calendar reminders | "a 24-hour early-warning window leaves comparatively little room to detect an alert, route it to an approver, and manually transcribe technical detail into a web form" (Q9). The SRP's own 72 h counter is wrong (Q7, legal.md §9). |
| 6 | Make sure a named, MFA-enabled representative is reachable, including at weekends | phone, chat | "you need >=2 people provisioned so weekend/holiday 24h windows don't block on one person's MFA" (Q6) |
| 7 | Inform affected users (Art 14(8)) and answer customers who ask "are we affected by CVE X?" | email, support desk | Job ads list it as a duty: "Answer customer and field 'am I impacted by CVE X' inquiries using SBOM, scanner, and threat intelligence data." (Q18) |

## 3. Where it hurts most

1. **Step 2 is the bottleneck, and it is mostly noise.** We ran all 156 KEV entries added between 11 Sep and 18 Dec 2026 against 13 real OpenWrt firmware SBOMs (`scripts/prototype.mjs`). Five touch the Linux kernel in those images.
   - In **3 of the 5**, the vulnerable code sits in a kernel module that none of the images ship (ebtables, AF_ALG, kTLS).
   - In **1**, it is reachable only through IPsec, which none of the images ship.
   - Only **CVE-2026-52910** (BPF reuseport, core networking) is in every kernel. It hits 10 of the 13 images.

   A person finds this out by reading CNA records, kernel configs and package lists for each image. "SBOM … was nothing but an ingredients list and in some cases a CVE dump attached. This is not helpful for anyone who actually triages software." (Q14) "For firmware, those identifiers do not come for free, and choosing them badly produces either silence or floods of false positives." (Q20)

2. **Nobody knows what "actively exploited" means for them.** "there is no authoritative EU feed that says 'this CVE is actively exploited'" (Q29), and "is the _exploitation observed_ meant for any deployment (KEV is sufficient indicator)? Or exploitation against _your_ system?" (Q32). The Commission Guidance answers this:
   - a component vulnerability is reportable only if it is exploited **in the maker's product** (para 218);
   - awareness means "a reasonable degree of certainty" after a prompt initial assessment (para 213).

   So a KEV hit is a signal to assess, not an automatic report.

3. **The 24 h clock depends on specific people.** SRP accounts are personal and limited (Q1, Q6). Filing is a manual web form with no API (Q5, Q8, Q10).

4. **The trail is the defence.** Q31 again: what you knew, when, and why. A missed deadline can be fined up to EUR 15 000 000 or 2.5 % of turnover (Art 64(2)). Micro and small enterprises are exempt only for the 24 h early warning (Art 64(10)(a)).

5. **Customers trust NVD more than the maker.** "We need to be able to say 'our product is not affected by this vulnerability' and we need our customers to trust us." (Q28)

6. **SBOMs are incomplete in practice.** OpenWrt's own release SBOMs are per target and miss device-specific packages. In openwrt/openwrt issue #26626 (2026-11-11), a reporter wrote: "The Wi-Fi driver and the QCA988X firmware are exactly the parts a user of the SBOM most needs for vulnerability tracking." Any tool must say what it could not check, not imply a clean result. "the intersection silently returns nothing and looks exactly like a clean result" (Q30).

## 4. What they would pay or fight for

- **Never missing a deadline**, because of the fines, but mostly because of the reputational cost of being the maker a CSIRT has to chase.
- **Getting hours back from step 2.** A trustworthy "not affected, and here is why" for most hits, with the evidence attached.
- **A defensible record.** Signal time, awareness time, who decided, why, what was submitted, and when.
- **Staying inside the tools they already use.** Practitioners already track this in Jira:
  - "PSIRT JIRA tickets" (Q46)
  - "We track it in Jira" (Q16)
  - live JSM vulnerability-disclosure portals at device makers such as Datamars (voices.md, "Evidence that PSIRTs use Jira / JSM")

  On r/jira, a consultant advised: "Go either for Assets (either with JSM or a dedicated App)" (Q53).

## 5. The "finally" moment

> Monday, 08:30. Over the weekend CISA added five Linux kernel vulnerabilities to KEV. The CRA queue already has five cases.
>
> - **Three** say *"Vulnerable code not present: ebtables / AF_ALG / kTLS is not shipped in any of your firmware versions"* and show the module list they checked. Each closes with one click as a recorded "not affected" decision.
> - **One** says *"Reachable only through IPsec, which you don't ship"* and asks you to confirm.
> - **One** says *"Affects 4 of your 6 firmware versions in 9 EU countries"*. It names the fixed kernel for each branch and the firmware that already contains it, and a fix ticket is one click away.
>
> On Tuesday a customer writes in: their branch routers on firmware 3.0 were rooted. The case is already there. You record when you became aware. The early warning is drafted field by field in the SRP's order, with the Member States filled in from Assets. Your backup representative is named on it. The final-report clock starts by itself the day engineering releases firmware 3.1.

The investigation is finished before the legal clock starts. The person only makes the decisions only a person may make.

## 6. Design consequences: remove steps, add almost nothing new

| Today | With CRA Desk |
|---|---|
| Step 1: watch feeds by hand | A nightly job reads CISA KEV and ENISA EUVD (exploited). Nothing to watch. |
| Step 2: hours per CVE in spreadsheets, configs and NVD pages | The case opens with the verdict per firmware version. Each verdict cites its rule (CNA range, NVD range), flags disagreements, and suggests code presence or absence from the SBOM's kernel modules. |
| Step 3: reasoning not written down | One click records the decision (CSAF/VEX vocabulary) with its evidence and author, on the Jira issue. |
| Step 4: chasing engineering | "Plan fix" creates a linked ticket in the firmware project with the fixed upstream versions. Releasing the Jira version records that the fix is available. |
| Step 5: SRP fields typed from memory under time pressure | Drafts for each stage in SRP Glossary v1.7 order with length limits. Each value shows its source. Deadlines are computed from the awareness time you enter, not from the SRP's counter. |
| Step 6: hoping someone is reachable | Named representatives (primary, backup) are set once. The filing task goes to whoever is on duty and escalates to the backup before the deadline. |
| Step 7: answering customers one by one | The Rovo agent answers "are we affected by CVE X?" from the recorded decisions. A person approves every reply. |

**What the user does that is new:** set up once (products and SBOMs into Assets, two representatives). After that, only decisions:
- confirm "not affected";
- plan the fix;
- record awareness;
- record each SRP submission.

**What the app never does:**
- decide awareness;
- submit anything to ENISA;
- claim compliance.
