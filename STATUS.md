# STATUS: cra-desk

**Phase:** 5 (build end to end on the demo site). The backend runs on the site; the case-panel flows are being tested next.

**What works (verified on the demo site, development environment, app version 5.x):**
- Setup job: creates the JSM project **CRA** and the software project **CRA2**, the internal request type "Exposure case", and the Assets schema "CRA Desk products" (CRAD). It also shows the app fields on the CRA case view screen. Re-running it is idempotent.
- Demo load: 3 products and 7 firmware versions in Assets from real OpenWrt SBOMs. It then runs the check: 1896 exploited CVEs, 178 since 2026-09-11, 5 touch the firmware.
  - Cases **CRA-1 to CRA-4**: CVE-2026-53266, CVE-2025-39964, CVE-2025-39682, CVE-2026-46300, each "suggested not affected".
  - Case **CRA-5**: CVE-2026-52910, 4 of 6 shipped versions affected.
- App field "CRA status" shows on the work items (the value was stored but hidden until the fields were added to the screen).
- Engine unit tests: 65 pass (`cd app && npm test`).
- `forge lint`: clean, apart from the expected MAJOR_VERSION_RULE approval on scope changes.

**How to test without a browser:**
- Run `scripts/harness.sh <op> '<json>'`. Ops: status, config, org, job, job-status, overview, panel (fn + issueKey + payload), action (name + payload), reminders, doc, sync, reporting, push-debug.
- Run `scripts/job.sh <type>` to start a job and wait for it.
- The key and the web trigger URL are in `.secrets/` (git-ignored, never printed).

**Next:**
1. Panel flows on CRA-5 through the harness:
   - decide;
   - plan the fix (CRA2 version and task);
   - record awareness;
   - draft and the agent draft (actions);
   - record a submission;
   - release the CRA2 version (trigger);
   - reminders.
2. Close CRA-1 to CRA-4 as not affected.
3. Customer report in CRA (scripts/demo-customers.mjs, plus-addressed demo customers) → the issue-created trigger suggests CRA-5 → link the evidence.
4. Rovo agent and MCP tools: confirm they are listed and that actions log in `forge logs`.
5. DECISIONS.md and BLOCKERS.md updates; commit.
6. Phase 6 (fresh install), phase 7 (UI pass in a browser), phase 8 (submission kit), then DONE.md.

**Known platform quirk:**
- `Queue.push` sometimes returns "400 Bad Request" for a minute or two after a deploy.
- Retrying later works.
- Seen 4 times; no code fix needed yet. Watch for it in the fresh-install test.

**Blockers:** none (human steps go in BLOCKERS.md).

**Buddy watch:**
- MCL (shi) stopped at 00:35 on shi's limit, which resets at 04:40 UTC.
- No target account exists: yog has 3 threads and vik is reserved until 05:05.
- The first check after 04:40 resumes MCL on shi.
- Last checked 03:23 UTC.

_Last updated: 2026-12-21 03:25 UTC_
