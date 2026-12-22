# Privacy & Security tab and security questionnaire

Answers follow the code as deployed. Items marked **owner** are statements the account owner must confirm.

## Privacy & Security tab

| Question | Answer |
|---|---|
| Stores end-user data outside Atlassian? | No |
| Processes end-user data outside Atlassian? | No |
| Logs end-user data? | Yes, inside Forge only: case keys, product and firmware version names, and the text of a decision made through the agent. Never names, emails or account IDs of people. |
| Remote REST APIs? | No |
| Shares end-user data with third parties? | No |
| Data residency | Yes: all data is in Forge storage, Jira and Assets, which follow the site's residency settings. |
| Keeps data after uninstall? | No app-side copy: Forge deletes the app's storage. Work items and Assets objects stay on the customer's site. |
| Custom retention period? | No |
| Privacy enhancing technologies? | No |
| GDPR role | Not a controller. Processor for account IDs and case text the customer enters. **owner** confirms |
| CCPA role | Service provider. **owner** |
| DPA | None yet. **owner** |
| Moves EEA data outside the EEA? | Not by the app; the site's Atlassian residency settings apply. |
| Security contact | **owner**: company email address |
| CAIQ Lite, compliance certifications | None |
| Asks for passwords, API tokens or PATs? | No |

### Why each permission

| Scope | Why |
|---|---|
| read:jira-work, write:jira-work | Read reports; create cases, comments, fix tasks and versions |
| read:jira-user | Pick the people who report to ENISA; check the caller's permissions |
| manage:jira-configuration, manage:jira-project | Set up the two projects, the request type screens and the two custom fields |
| read/write:servicedesk-request, read/write:requesttype | Open exposure cases as service requests and create their request type |
| read:project-version | Know when the firmware version with the fix is released |
| read/write:cmdb-schema, type, attribute, object; read:cmdb-icon, config | Keep products, firmware versions and SBOM components in Assets |
| storage:app | Case documents, deadlines and drafts |

Outbound addresses, all GET requests for public data, no customer data sent: www.cisa.gov, euvdservices.enisa.europa.eu, services.nvd.nist.gov, cveawg.mitre.org. A CVE ID is the only thing in a request.

## Forge security questionnaire

| # | Answer |
|---|---|
| 1 | Yes, user interactions. 1a: No. The app acts as itself, so cases keep one consistent record, and checks the person first (3). |
| 2 | No Forge remote |
| 3 | Yes. Every change in the panel, every overview read and every Rovo or MCP call first asks Jira's permission API what that person may do (`app/src/backend/permissions.js`, `app/src/engine/access.js`). If the check fails, nothing runs. |
| 4 | No web triggers in the listed copy |
| 5 | No display conditions |
| 6 | No data egress. Public data is read over HTTPS from four named hosts, no wildcards. |
| 7 | Yes, least privilege; see the table above |
| 8 | No credentials or personal data in logs. They do contain case keys, product and version names, and decision text. |
| 9 | Yes. SBOMs are parsed as JSON with size and format checks; CVE IDs, keys, dates and choices are matched against fixed patterns or lists; Jira paths are built with Forge's `route`; the UI is UI Kit, which escapes text. |
| 10 | Yes. `npm audit --omit=dev`: 0 vulnerabilities on 22 Dec 2026. Keeping them up to date: **owner** |
| 11, 12 | No credentials collected |
| 13 | No secrets in code, URLs or the repository |
| 14 | Yes: SCA (npm audit) |
| 15, 16, 17 | **owner** |

## Personal data declaration (developer console, Distribution)

**No.** The app stores Atlassian account IDs as references and no names, email addresses or other profile data; names are read from Jira when shown. Atlassian staff on the developer community: "Atlassian does not consider the Account ID alone to be personal data", and a display name is. Linked reports are copied as the customer wrote them, so the privacy policy names that text.
