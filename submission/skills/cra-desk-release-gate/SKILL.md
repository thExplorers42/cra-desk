---
name: cra-desk-release-gate
description: Before a firmware release is tagged, shipped or published, ask Early Warning (an Atlassian Forge app, over MCP) whether the build contains an actively exploited vulnerability, and report what could not be checked. Use when a user, or a coding agent working for a build engineer, is about to release firmware or another product with digital elements, asks "may this build ship?", "is version X affected by CVE-Y?", or "which CRA deadlines are due?", and the Early Warning MCP tools are connected.
license: MIT
metadata:
  app: cra-desk
  mcp-server: https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c
---

# Early Warning release gate

Early Warning keeps a company's firmware versions and their SBOMs in Jira Service Management Assets. It checks them against the exploited-vulnerability lists (CISA KEV and ENISA's EU list), with version ranges from the CVE records of the CNAs and from NVD. This skill uses its MCP tools to stop a build that ships a known exploited vulnerability, and to say plainly what the check could not see.

## Setup (once)

1. A site admin enables the tools: admin.atlassian.com, then **Apps › Sites ›** the site **› Connected apps › Early Warning › View app details**. Under "Expose tools to MCP-compatible apps", choose **Enable tools**.
2. Add the remote MCP server `https://mcp.atlassian.com/forge/8b82e05d-d44b-4004-9b05-4ef5263cfb8c` to your client and sign in with your Atlassian account (OAuth). For Claude Code: `claude mcp add --transport http cra-desk <url>`, then `/mcp`. Early Warning answers with what that account can see in Jira: the gate needs access to the firmware project or the service project, and case details need the service project.
3. The tools: `release-gate`, `check-exposure`, `list-deadlines`, `get-case`, `find-cases` and `draft-srp-fields`. All of them only read.

## Gate a build

1. **Find the SBOM of the build** (CycloneDX 1.2–1.6 or SPDX 2.x JSON). Prefer the SBOM produced by this build over a recorded version, because it is what will ship. Look in the build output. Examples: OpenWrt writes `*.bom.cdx.json` next to the images in `bin/targets/<target>/<subtarget>/`. Yocto's `create-spdx-2.2` class writes SPDX 2.2 JSON to the image deploy directory (SPDX 3 is not read). For Buildroot, generate CycloneDX from `make show-info`.
2. **Call `release-gate`:**
   - with `{"sbom": "<the JSON text>"}`, and optionally `"product": "<name and version>"` to name the build in the answer;
   - or, when the user names a firmware version that Early Warning already records, with `{"product": "<product>", "version": "<version>"}`.
3. **Act on `result`:**
   - `pass`: say the build may ship as far as exploited vulnerabilities go. Quote the `summary`, including how many packages were **not checked** (no CPE in the SBOM) and how many exploited CVEs have no product data yet. Never call a build "secure", "compliant" or "certified".
   - `review`: do not ship yet. List each item in `review` (CVE, component, reason). These are matches the data cannot settle on its own, for example a vendor-specific version. Ask the product security lead to decide in Early Warning.
   - `fail`: stop the release. List each finding: CVE, component and version, `explanation`, `fixedIn`, and `onListSince`. Suggest updating the component to the fixed version. If the release must go ahead, that is the security lead's decision, not yours.
4. **When you run the release script for the user,** stop it on `fail` and `review` (exit non-zero), and print the summary and the findings, so the log records what was checked. The MCP connection signs in a person; a pipeline with no person signed in cannot call these tools today.

## Other questions

- "Is version X affected by CVE-Y?": call `check-exposure` with `cveId` (and `product`, `version`). Give the verdict per version, with its rule and source.
- "What is due?": call `list-deadlines`. Deadlines exist only where a person in Early Warning recorded awareness of exploitation. Being on an exploited list does not start a CRA Article 14 clock.
- "What happened on case CRA-5?": call `get-case`.

## Never

- Never record or claim awareness, reportability or "not affected". People decide those in Jira, in the CRA case panel.
- Never say anything was submitted to ENISA. Early Warning prepares notifications, and people submit them on ENISA's Single Reporting Platform.
- Never invent CVE IDs, versions, dates or fixed versions. Facts come from the tools.
- Do not treat a `pass` as proof that nothing is vulnerable. It covers exploited vulnerabilities in the identified components only.
