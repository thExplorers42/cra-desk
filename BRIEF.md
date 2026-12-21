# Idea brief: EU Cyber Resilience Act vulnerability desk for product makers
- **Folder:** apps/cra-desk
- **Assigned Jira project keys:** CRA (plus CRA2 if needed)
- **Likely category:** Specialized Industries (connected products from manufacturing, automotive or medtech makers), or Software Teams. Decide.

## The pain
The EU Cyber Resilience Act's reporting obligations apply from **11 Sep 2026**. A maker of a product with digital elements must report an actively exploited vulnerability:
- an early warning within **24 h**
- a notification within **72 h**
- a final report at **14 days**

Reports go through ENISA's single reporting platform. The Act's main obligations apply from 11 Dec 2027.

Makers also need a way for outsiders to report vulnerabilities, and must know which of their products contain an affected component, which requires a software bill of materials (SBOM).
- **Verify every legal detail** against the official text on EUR-Lex: Regulation (EU) 2024/2847, Articles 13–14, and the applicability dates.

Evidence files:
- The shared Codegeist research pack (not part of this repository): `codegeist-context/research/round3/d-specialized-industries/` SUMMARY.md, forcing.md, voices.csv
- Practitioner complaints are thin. The pressure is legal, so look for more real practitioner discussion: PSIRT teams, product security, r/cybersecurity, OpenSSF, Eclipse ORC WG.

## Pitch line (video only)
"Your products have ingredients. When one goes bad, the law gives you 24 hours. We tell you in one minute, with the report already written."

## Starting direction
**Reimagined:** the clock starts itself; nobody has to notice.
1. **Product versions and their components (SBOM)** live in Assets, or in another registry if Assets is not usable. Verify on the demo site.
2. **A daily scheduled check matches CISA's KEV catalogue** (known exploited vulnerabilities, CC0) against the components. On a match:
   - it creates the case
   - it shows the affected products/versions
   - it starts the 24h / 72h / 14d clocks (JSM SLAs)
   - it pre-drafts the report content for a human to approve
3. **A JSM portal for outside researchers** to report vulnerabilities (coordinated vulnerability disclosure).
4. **The fix is tracked to the release.** Bitbucket only if natural.
5. **A Rovo agent and MCP tools.** For example, "Which shipped products contain libX < 2.3?"

## Real data leads
- **CISA KEV:** JSON and CSV, CC0.
- **NVD / OSV:** CVE and package data.
- **Real public SBOMs** (CycloneDX/SPDX) of open-source firmware and products, e.g. OpenWrt or projects that publish SBOMs. Verify the licences.

## Award fit
- **Category:** to be decided.
- **Bonus:** Best Agents and MCP are natural. Teamwork Graph only if genuine.

## Watch out
- Don't overbuild a full vulnerability-management platform. One golden journey: a KEV match leads to a clock, then the report, then the fix.
- Don't claim legal compliance. The app assists people; it does not certify anything.
