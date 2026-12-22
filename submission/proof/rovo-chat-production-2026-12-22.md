# Rovo chat on the production installation, 22 Dec 2026, 00:14–00:18 UTC

Production 2.16.0. The Early Warning analyst works case CRA-5 end to end: it reads the case, shows a plan, then links the report, records three decisions and creates the fix task. Each write waited for "Confirm selected" on Rovo's review card. The answers are copied word for word from the page.

**Person:** Work this case with me, step by step.

> This case (CRA-5) concerns CVE-2026-52910, a race condition in the Linux kernel BPF reuseport mechanism. According to the CVE record from the CNA, 4 of your 6 shipped firmware versions are in the affected range (Edge Gateway 3.4, Branch Router 2.8 & 3.0, and Wi-Fi 6 Access Point 1.2). A customer report (CRA-6) mentions two Branch Router units being rooted, which may be evidence of active exploitation.
> Here is the plan to work through this case:
> Link evidence: Link CRA-6 ("Two Branch Router units on firmware 3.0 were rooted") to this case. (I can do this once you confirm)
> Record decisions:
> Mark Edge Gateway 3.4 as affected. (I can do this once you confirm)
> Mark Branch Router 2.8 and 3.0 as affected. (I can do this once you confirm)
> Mark Wi-Fi 6 Access Point 1.2 as affected. (I can do this once you confirm)
> Record awareness: You will need to record when the team became aware of the exploitation in the case panel to start the CRA Article 14 reporting clock. (Only you can do this)
> Plan fixes: Once decisions are recorded, we will plan the fix tasks for each affected product. (I can do this once you confirm)
> Shall I start by linking the evidence in step 1?

![The plan](images/rovo-production-step-0.png)

**Person:** The plan is right. Go ahead with your steps: link the report, record the suggested decisions, then plan the fixes.

| Review card | What it asked to do | Person |
|---|---|---|
| 1 | Link a report as evidence: case CRA-5, report CRA-6 | Confirm selected |
| 2 | Record an exposure decision, three times: Edge Gateway 3.4, Branch Router 2.8 and 3.0, Wi-Fi 6 Access Point 1.2, all "affected" | Confirm selected |
| 3 | Plan the fix: Branch Router 3.1, "ship with the fixed Linux kernel 6.12.122 (CVE-2026-52910)" | Confirm selected |

![Card 2, the decisions](images/rovo-production-step-2.png)

> I have completed the agent steps for case CRA-5:
> Linked evidence: Customer report CRA-6 is now linked to the case.
> Recorded decisions:
> Edge Gateway 3.4: Affected.
> Branch Router 2.8 & 3.0: Affected.
> Wi-Fi 6 Access Point 1.2: Affected.
> Planned fix: Created task CRA2-1 for Branch Router 3.1 to ship with the fixed Linux kernel 6.12.122.
> Next steps for you
> The following steps must be completed by a person in the CRA case panel:
> Record awareness: If you confirm the vulnerability is being actively exploited in your products (as suggested by CRA-6), record the awareness time. This will start the legal clocks for CRA Article 14 reporting.
> Record fixes as available:
> For Edge Gateway: Firmware 4.1 already contains the fix.
> For Wi-Fi 6 Access Point: Firmware 1.6 already contains the fix.
> Once you record awareness, I can help you draft the Early Warning notification for the ENISA Single Reporting Platform.

![The summary](images/rovo-production-step-4.png)

Afterwards the case read "Affected", with one linked report, and the Branch Router fix was task CRA2-1 in version "Branch Router 3.1".

## `forge logs -e production` (call ids removed)

"caller from principal" means Forge itself names the person; the model cannot set it.

```text
INFO    2026-12-22T00:14:14.338Z action get-case: ok (caller from principal, access: cases, edit, firmware, 775 ms)
INFO    2026-12-22T00:16:20.233Z action link-evidence: ok (caller from principal, access: cases, edit, firmware, 3221 ms)
INFO    2026-12-22T00:16:44.618Z action record-decision: ok (caller from principal, access: cases, edit, firmware, 1434 ms)
INFO    2026-12-22T00:16:45.841Z action record-decision: ok (caller from principal, access: cases, edit, firmware, 962 ms)
INFO    2026-12-22T00:16:47.267Z action record-decision: ok (caller from principal, access: cases, edit, firmware, 1166 ms)
INFO    2026-12-22T00:17:12.271Z action plan-fix: ok (caller from principal, access: cases, edit, firmware, 3216 ms)
```
