# Marketplace listing: Early Warning

Everything the submission form asks for, ready to paste. Character limits are Atlassian's ([source](https://developer.atlassian.com/platform/marketplace/building-your-presence-on-marketplace/)); each text is inside them. Images are in this folder.

| Field | Value |
|---|---|
| Listed app | `13910e07-5839-460f-bd87-829f50f53eb4` (`app-id.txt`), a separate copy with licensing on. The judges' install link belongs to another app id and does not change. |
| App key | com.thexplorers42.early-warning |
| App name (60) | Early Warning: CRA Vulnerability Desk for Jira |
| Tagline (130) | Hackers find your router before you do. |
| Summary (250) | For makers of connected products sold in the EU. Matches exploited vulnerabilities to the SBOM of every firmware you ship, then runs the 24-hour, 72-hour and final-report deadlines of the Cyber Resilience Act. A person makes every decision. |
| Compatible with | Jira Cloud. Needs Jira Service Management with Assets (Standard, Premium or Enterprise). Rovo is optional, for the agent. |
| Categories | Security & Compliance; IT Support & Helpdesk (pick the closest the form offers) |
| Payment model | Paid via Atlassian, 30-day free trial |
| Logo | `logo-144.png` |
| Banner | `banner-1120x548.png` |
| Documentation | https://github.com/thexplorers42/cra-desk/blob/main/USAGE-E2E.md |
| Support | https://github.com/thexplorers42/cra-desk/blob/main/SUPPORT.md |
| Issue tracker | https://github.com/thexplorers42/cra-desk/issues |
| Privacy policy | https://github.com/thexplorers42/cra-desk/blob/main/PRIVACY.md |
| Security policy | https://github.com/thexplorers42/cra-desk/blob/main/SECURITY.md |
| End user terms | Atlassian's [standard end-user agreement](https://www.atlassian.com/licensing/marketplace/end-user-agreement-v1) |
| Source | Public, MIT: https://github.com/thexplorers42/cra-desk |

## Highlights

| # | Title (50) | Summary (220) | Image | Caption (220) |
|---|---|---|---|---|
| 1 | Know if it is yours before anyone asks | Every night, newly exploited vulnerabilities are checked against the SBOM of each firmware version. A case opens with a verdict per version, the rule behind it and its source. | `highlight-1-exposure.png` | One exploited kernel flaw, three products: four shipped versions are in range, two already have the fix. |
| 2 | Run the legal clocks from the right moment | Being on an exploited list starts nothing. When a person records awareness, the 24-hour, 72-hour and final-report deadlines run in calendar hours, with reminders. | `highlight-2-clocks.png` | Every running deadline on one timeline. The final report waits until the fix ships. |
| 3 | Hand over a report that is already drafted | Each field of ENISA's reporting form is prepared from the case, with its source. Edit it, or let the Rovo agent draft the long parts. You submit it yourself and record the reference. | `highlight-3-report.png` | The early-warning fields in the platform's own order, each with where the text came from. |

Each highlight also has a 580 × 330 crop: `highlight-N-…-cropped.png`.

## More details (1000)

> Since 11 September 2026, anyone who makes a product with software for the EU market must send an early warning within 24 hours of learning that a vulnerability in it is being exploited. Missing the reporting duties can cost up to EUR 15 million or 2.5% of worldwide turnover (Cyber Resilience Act, Art 64).
>
> Early Warning gives the product security lead one desk for it, inside Jira:
> • Imports CycloneDX and SPDX SBOMs into Assets
> • Checks CISA KEV and ENISA's exploited list every night
> • Suggests "not affected" when the vulnerable code is not in your build, and names what to confirm
> • Creates the fix task, and starts the final-report clock when you release that version in Jira
> • Lets build agents ask "may this firmware ship?" over MCP
> • Keeps a full history: who decided what, when and why
>
> No customer data leaves Atlassian. Early Warning helps you prepare and track notifications. It does not submit them for you and it is not legal advice.

## Pricing (USD per month, per Jira Service Management agent)

Saved on the listing on 22 Dec 2026. Atlassian adds the bands up, and a year costs ten months.

| Agents | Price per agent |
|---|---|
| Up to 3 | Free |
| 1 to 15 (teams of 4 or more) | $3.00 |
| 16 to 100 | $1.50 |
| 101 to 250 | $1.00 |
| 251 to 1,000 | $0.40 |
| Above 1,000 | $0.10 |

- A team of 15 agents pays $45 a month; 100 agents pay $172.50. The buyer is the product security lead, who already owns this duty by law.
- Only Jira Service Management agents are billed, not every Jira user.
- These are our own numbers, not benchmarked against other listings. They can be changed later.
- When a licence ends, the app becomes read-only: cases, deadlines and drafts stay readable, and reminders for clocks that already run keep coming.

## First release

- **Release summary (80):** First release: SBOM matching, CRA deadlines, report drafts, Rovo agent, MCP
- **Release notes:** Nightly exploited-vulnerability check, cases per vulnerability, Article 14 clocks and reminders, report field drafts, release gate, Rovo agent with 10 actions, 6 read-only MCP tools.

## Notes for the reviewer (paste into the ticket)

> Install on a site with Jira Service Management and Assets. Open Jira settings › Marketplace apps › Early Warning, choose Set up, then Load example products. This creates a service project, a firmware project and an Assets schema with three example products built from real OpenWrt SBOMs, and opens five exposure cases. The steps are in the documentation link. No third-party account is needed.

## Who does what

- **Ready:** the listed copy is deployed to production, and installs and enforces its licence in development ([screenshot](../proof/images/marketplace-copy-unlicensed.png), 22 Dec 2026: without a licence the app stays readable and refuses changes; Atlassian blocks production installs of a licensed app until the listing is approved); texts, images and answers are in this folder.
- **Needs the account owner:** bank and tax details for payouts, and the **owner** answers in the Privacy & Security tab. Exact screens: `BLOCKERS.md`.
- **Submitted** 22 Dec 2026, 01:09 UTC, version 2.3.0, pending approval. Review ticket: [ECOHELP-201245](https://ecosystem.atlassian.net/browse/ECOHELP-201245).
