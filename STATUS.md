# STATUS: cra-desk

**Phase:** 4 done (USER.md, DATA.md, JUDGING-PLAN.md, SPEC.md written). Starting phase 5 (build end to end).

**What works:**
- **Engine** (`app/src/engine`: version, cpe, sbom, match, exposure). 24 tests pass on real CVE records, NVD records and OpenWrt SBOMs (`cd app && npm test`).
- **`scripts/prototype.mjs`** runs the engine over all 13 real SBOMs × the 156 KEV entries since 11 Sep 2026. It finds 5 kernel CVEs: 1 present everywhere (CVE-2026-52910, 10 of 13 images), 3 "code not present", and 1 "not in execute path".
- **Forge app registered** ("CRA Desk", app id 8b82e05d-…), deployed to development and installed on the demo site (Jira).
- **Spike:** the app reads Assets through `requestJira` as the app (HTTP 200).

**Next (phase 5):**
1. deadlines.js, drafts.js, triage.js, gate.js with tests
2. setup flow: projects CRA/CRA2, Assets schema, demo product line
3. sync (EUVD + KEV + NVD + CVE.org) → cases
4. issue panel, queue page, admin page
5. triggers (issue created, version released) and reminders
6. Rovo agent, actions and skill
7. MCP tools

**Blockers:** none.

**Buddy watch:** MCL (machine-change-log) checked 23:35 and 23:57 UTC. It hit shi's limit at 23:29, resumed on shi at 23:43 and is running.

_Last updated: 2026-12-21 (00:00 UTC)_
