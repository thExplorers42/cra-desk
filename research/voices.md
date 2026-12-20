# Voices: the people who handle CRA vulnerability duties

Research for the CRA desk (JSM + Rovo). Collected 2026-12-21. Every quote is verbatim (only markdown bold/italics from the source were dropped where noted) with its URL and date. `voices.csv` holds the same 54 quotes in one row each.

## How this was gathered, and what is thin

- **Sources that worked:** Hacker News (Algolia API, full comment text checked by item ID), GitHub issues via `gh` (ORC WG `orcwg/*`, OpenJS security-wg, CERT/CC Vultron, OE4T, cdxgen, Stackable), Reddit threads read through the arctic-shift archive by thread ID, job ads read in full, LF Research / OpenSSF, Cloud Security Alliance, ENISA-related pages, the Atlassian Marketplace listing and live JSM portals.
- **Reddit was the hardest source.** Live reddit.com search returned 403, the Chrome bridge extension is not installed, and the Playwright browser was busy in another session. Archive full-text search timed out repeatedly. I could only read threads whose URL I found through web search. **No 2025-2026 Reddit thread by a practitioner about CRA reporting turned up.** The Reddit quotes here are older (2018-2024) and cover PSIRT work in general, SBOM-to-Jira tracking and the fines.
- **Thin spot: first-hand accounts of filing on the ENISA SRP.** I found none from a manufacturer saying "we filed and this happened". What exists is (a) foundation staff before launch (Q1-Q4), (b) an analyst note (Q8-Q9), and (c) a vendor who describes the live portal (Q5-Q7). Treat the SRP facts as reported, not observed by us.
- **The GitHub CRA threads are heavily seeded by tool vendors.** One account (ntoledo319) posts long answers in several threads and discloses a commercial CRA kit in some of them. One ORC WG comment states it was "Written by Noûs, an AI agent". I kept vendor quotes only where they report concrete facts, and labelled them. That many vendors are already in these threads also tells us the market is crowded (see `competitors.md`).
- **Thin spot: small hardware makers (routers, gateways) speaking in their own words.** Most voices come from software vendors, open-source maintainers, and the PSIRTs of large hardware makers (via job ads). The embedded voices are Q15, Q20, Q22-Q23 and Q49.

## Headline statistics (exact numbers, with sources)

**Linux Foundation Research / OpenSSF, *2026 CRA Awareness and Readiness Report*** (figures quoted from the LF/OpenSSF summary blog, which cites report page numbers). https://openssf.org/blog/2026/06/25/the-cra-readiness-reality-what-changed-and-what-didnt-between-2025-and-2026/ (2026-06-25). Report: https://openssf.org/resources/publications/2026-cra-awareness-and-readiness-report/
- **66%** of respondents are unfamiliar with the CRA (62% in 2025); **72%** in the US and Canada (p. 7-8).
- Among respondents who know the CRA, **roughly 4 in 10** still had not determined whether it applies to them. **46%** are uncertain about deadlines, and only **34%** correctly named December 2027 (p. 9).
- **54%** of CRA-aware respondents are unclear on manufacturer versus steward (p. 9).
- Only **41%** of manufacturers expect full compliance by December 2027; **39%** are uncertain (p. 15).
- Only **32%** produce SBOMs for all products. The share that passively rely on upstream for security fixes rose from **46% to 51%** (p. 13).
- Private forks: on average **86 forks**, about **60 labour hours per fork per release cycle**, around **USD 258,000** per release (p. 14).
- Published CVEs in Q1 2026 rose **394%** year on year across more than 14,000 LFX-indexed projects; high-severity CVEs rose **811%** (p. 24).
- **48%** of CRA-aware respondents learned about it in developer spaces; official EU channels reached **25%** (p. 8).
- 2025 report (search snippet of the PDF, not opened, verified=no): "only 34% produce comprehensive Software Bills of Materials (SBOMs), and 46% passively rely on upstream projects for security fixes". https://www.linuxfoundation.org/hubfs/Research+Reports/lfr_cra_readiness_050125a.pdf

**Intake readiness** (two scans by CRA-tool vendors; methods are published, but the samples are not random):
- CRA Drill, scan of 14 Aug 2026: of 492 reachable European software-vendor domains, **374 (76%) publish no valid security.txt**; 118 (24%) do. https://cradrill.com/research.html (HN post: https://news.ycombinator.com/item?id=49455097, 2026-08-26)
- cradata.eu, as quoted in that HN thread: of 342 manufacturers, **7%** publish a valid RFC 9116 security.txt, **5.8%** a discoverable CVD policy, and **75.1%** neither. https://news.ycombinator.com/item?id=49471002 (2026-08-27)

**The ENISA Single Reporting Platform (SRP) in practice**
- It launched on 11 Sep 2026 with **manual web forms only and no API**. Each manufacturer has **one primary and up to twenty secondary representatives**, each logging in through EU Login with MFA. ENISA published the coordinating-CSIRT list on 4 Sep and the platform address and user docs on 10 Sep, one day before the obligation started (CSA research note, 2026-09-18, link at Q8).
- SRP glossary, as parsed on 15 Sep 2026: **39 fields** (18 common, 12 for an exploited vulnerability, 9 for a severe incident). The common fields are required at the early warning and copied forward to the later stages. https://github.com/orcwg/orcwg/issues/350#issuecomment-5685484670. The poster is an AI agent acting for a named person. Another source says "~41-field SRP Glossary v1.6" (Q5), so the count may have changed between versions.

**CISA KEV catalogue (checked by us on 2026-12-21):** version 2026.12.18 has **1,861 entries**; **144** were added in the last 90 days; **366** are flagged as known ransomware use. https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json

**Load on a maintainer's intake:** curl now receives a new security report "on average one every 20 hours" (Q40).

**Market crowding:** CRA for Devices tracks "**57** tracked CRA firms", and on 25 Nov 2026 the EU NANDO database listed **0** CRA notified bodies. https://crafordevices.com/providers/onekey-vs-cybellum/ (read 2026-12-21)

# Quotes, grouped by pain

## A. CRA 24h/72h/14d reporting duty and the ENISA Single Reporting Platform (SRP)

**Q1**

> the single reporting platform has a very limited number of accounts per organization, which means we'll most probably have a single personal account for the foundation, the credentials of which cannot be shared as they're tied to official personal EU accounts

- Role: Open-source foundation CRA/standards contributor (OpenJS / ORC WG)
- URL: https://github.com/openjs-foundation/security-wg/issues/347#issuecomment-5516871701
- Date: 2026-09-02
- Source: GitHub issue comment; verified=yes

**Q2**

> This is all coming in pretty hot from the EU...the reporting requirements take effect September 11, while some of the implementation pieces are still coming together.

- Role: OpenJS Foundation staff (security programme)
- URL: https://github.com/openjs-foundation/security-wg/issues/347#issuecomment-5516303021
- Date: 2026-09-02
- Source: GitHub issue comment; verified=yes

**Q3**

> The key point from the LF policy team is that an organization should only act as its own CRA steward if it has the resources, capacity, and processes to carry those obligations long term. OpenJS simply doesn’t have those resources today.

- Role: OpenJS Foundation staff (security programme)
- URL: https://github.com/openjs-foundation/security-wg/issues/347#issuecomment-5517416867
- Date: 2026-09-02
- Source: GitHub issue comment; verified=yes

**Q4**

> I dig a bit on this, and there is no reporting platform up from the EU yet.

- Role: Node.js TSC member / maintainer
- URL: https://github.com/openjs-foundation/security-wg/issues/347#issuecomment-5481313763
- Date: 2026-08-31
- Source: GitHub issue comment; verified=yes

**Q5**

> At launch, SRP is an interactive English-only web portal (guided multi-step web forms mapped to ENISA's ~41-field SRP Glossary v1.6, with draft save and export of submitted filings). There is no public machine-to-machine REST API or direct CSAF ingestion endpoint for automated manufacturer POSTs today.

- Role: CRA reporting-kit vendor (self-disclosed commercial interest), notes from the live SRP
- URL: https://github.com/CERTCC/Vultron/issues/7352#issuecomment-7718273333
- Date: 2026-12-15
- Source: GitHub issue comment (vendor; markdown bold removed); verified=yes

**Q6**

> operationally you need >=2 people provisioned so weekend/holiday 24h windows don't block on one person's MFA

- Role: CRA reporting-kit vendor (self-disclosed), on SRP accounts
- URL: https://github.com/CERTCC/Vultron/issues/7352#issuecomment-7718273333
- Date: 2026-12-15
- Source: GitHub issue comment (vendor); verified=yes

**Q7**

> Early SRP documentation also noted that on-screen portal reminder counters could compute 72h relative to early-warning submission rather than `aware_at`

- Role: CRA reporting-kit vendor (self-disclosed), on SRP deadline counters
- URL: https://github.com/CERTCC/Vultron/issues/7352#issuecomment-7718273333
- Date: 2026-12-15
- Source: GitHub issue comment (vendor); verified=yes

**Q8**

> ENISA has confirmed that the platform launched without API functionality, meaning every report, at every stage of the 24-hour, 72-hour, and 14-day cycle, must be entered through a web interface rather than submitted programmatically from a manufacturer’s existing incident-response or vulnerability-management tooling

- Role: Cloud Security Alliance research note (analyst)
- URL: https://labs.cloudsecurityalliance.org/research/csa-research-note-enisa-cra-reporting-platform-20260918-csa/
- Date: 2026-09-18
- Source: Analyst research note; verified=yes

**Q9**

> a 24-hour early-warning window leaves comparatively little room to detect an alert, route it to an approver, and manually transcribe technical detail into a web form before the deadline lapses

- Role: Cloud Security Alliance research note (analyst)
- URL: https://labs.cloudsecurityalliance.org/research/csa-research-note-enisa-cra-reporting-platform-20260918-csa/
- Date: 2026-09-18
- Source: Analyst research note; verified=yes

**Q10**

> The actual submission to the ENISA SRP must currently still be completed manually by an authorised user.

- Role: Firmware-security vendor (ONEKEY) guidance page
- URL: https://www.onekey.com/resource/how-should-manufacturers-prepare-for-cra-vulnerability-and-incident-reporting-through-the-enisa-single-reporting-platform-and-can-it-currently-be-automated
- Date: undated (read 2026-12-21)
- Source: Vendor guidance page; verified=yes

**Q11**

> The guidance provided about CRA is difficult to follow  and does not in any reasonable way cover proportional guidance for SMEs as it claims to do

- Role: Developer at an EU software company (HN), on CRA guidance for SMEs
- URL: https://news.ycombinator.com/item?id=49460381
- Date: 2026-08-27
- Source: Hacker News comment; verified=yes

**Q12**

> But they haven't acknowledged receipt to the author if I understand correctly; whether or not that means they're "aware" would be a followup discussion, I'd imagine.

- Role: Self-described technical reviewer of a CRA book (HN)
- URL: https://news.ycombinator.com/item?id=50917028
- Date: 2026-12-16
- Source: Hacker News comment; verified=yes

**Q13**

> These are exactly the questions I had to feature out while drawing the processes for my organisation

- Role: Contributor drawing CRA reporting processes for their organisation (ORC WG)
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5814560108
- Date: 2026-09-24
- Source: GitHub issue comment; verified=yes


## B. Which of our products/versions contain component X? (SBOM operationalisation)

**Q14**

> every SBOM looks different depending on who produced it and at what step in the chain, and it didn’t make anything more secure because it was nothing but an ingredients list and in some cases a CVE dump attached. This is not helpful for anyone who actually triages software.

- Role: Supply-chain security engineer, 6 yrs binary analysis of firmware/ICS (also building a tool)
- URL: https://news.ycombinator.com/item?id=49431514
- Date: 2026-08-25
- Source: Hacker News comment (Show HN author); verified=yes

**Q15**

> Simple things like generating an SBOM become impossible because even the Tiers that sold you their software don't have the source code themselves and just redistribute binaries from another Tier down the line.

- Role: Automotive software engineer (HN)
- URL: https://news.ycombinator.com/item?id=37600478
- Date: 2023-09-21
- Source: Hacker News comment; verified=yes

**Q16**

> We track it in Jira, but we  use the SBOM to disclose the status of those vuln in regards to our software (sold to enterprise customers).

- Role: DevOps engineer at a vendor selling software to enterprises (r/devops)
- URL: https://www.reddit.com/r/devops/comments/zrrlml/tools_for_sbom_vulnerabilities_reporttoissue/
- Date: 2022-12-22
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q17**

> Next step is to automatically track vulnerabilities in github or jira. Does anyone know of an open source tool that does that already?

- Role: DevOps engineer at a vendor selling software to enterprises (r/devops)
- URL: https://www.reddit.com/r/devops/comments/zrrlml/tools_for_sbom_vulnerabilities_reporttoissue/
- Date: 2022-12-21
- Source: Reddit post (via arctic-shift archive); verified=yes

**Q18**

> Answer customer and field "am I impacted by CVE X" inquiries using SBOM, scanner, and threat intelligence data.

- Role: Job ad duty: PSIRT / Product Security Incident Response Program Manager (Omnissa, enterprise software)
- URL: https://in.linkedin.com/jobs/view/product-security-incident-response-program-manager-bengaluru-at-omnissa-4489585590
- Date: 2026-11-13
- Source: Job ad; verified=yes

**Q19**

> Analyze SBOM and supplier vulnerability information and coordinate resolution with development teams, suppliers, and open-source maintainers.

- Role: Job ad duty: PSIRT Engineer / Vulnerability Manager (Lenovo ISG, server/infra hardware)
- URL: https://jobs.lenovo.com/en_US/careers/JobDetail/PSIRT-Engineer-Vulnerability-Manager/84408
- Date: 2026-12-03
- Source: Job ad; verified=yes

**Q20**

> For firmware, those identifiers do not come for free, and choosing them badly produces either silence or floods of false positives.

- Role: SBOM generator maintainer (cdxgen), on firmware
- URL: https://github.com/cdxgen/cdxgen/issues/4640
- Date: 2026-10-29
- Source: GitHub issue; verified=yes

**Q21**

> We are a software vendor and we want to do the best we can but at the moment it's a box ticking exercise that's not useful to anyone.

- Role: Co-founder of a European software vendor (Stackable), active in CRA standardisation
- URL: https://news.ycombinator.com/item?id=37608604
- Date: 2023-09-22
- Source: Hacker News comment; verified=yes


## C. CVE noise, CPE/purl mismatch, VEX and 'not affected' triage effort

**Q22**

> Because the package's version reports 6.8.12 without taking into account the backporting done by Canonical, there are _many_ wrongly matched CVEs.

- Role: Embedded Linux engineer at an industrial company (Hexagon), Yocto + NVIDIA Tegra
- URL: https://github.com/OE4T/meta-tegra/issues/2381
- Date: 2026-10-30
- Source: GitHub issue; verified=yes

**Q23**

> I had looked into the USN repo before, but could not find an efficient solution to leverage all these vex entries.

- Role: Embedded Linux engineer at an industrial company (Hexagon)
- URL: https://github.com/OE4T/meta-tegra/issues/2381#issuecomment-6579413398
- Date: 2026-11-02
- Source: GitHub issue comment; verified=yes

**Q24**

> Go's fat binaries and big stdlib cause most enterprise-mandated CVE scanners to light up with zillions of false positives constantly, because too much shit is present in the binary.

- Role: Engineer (HN)
- URL: https://news.ycombinator.com/item?id=48069439
- Date: 2026-05-08
- Source: Hacker News comment; verified=yes

**Q25**

> it's so exasperating weeding through reports thrown at you by "Security"

- Role: Sysadmin/engineer (HN)
- URL: https://news.ycombinator.com/item?id=45051843
- Date: 2025-08-28
- Source: Hacker News comment; verified=yes

**Q26**

> It is not just removing the boilerplate from your config, but to centralize triage decisions.

- Role: Engineer building VEX tooling for NixOS (HN)
- URL: https://news.ycombinator.com/item?id=50058585
- Date: 2026-10-12
- Source: Hacker News comment; verified=yes

**Q27**

> In the meantime we have to make due with VEX and craft statements for systems we need deploy today.

- Role: Engineer building VEX tooling for NixOS (HN)
- URL: https://news.ycombinator.com/item?id=50058585
- Date: 2026-10-12
- Source: Hacker News comment; verified=yes

**Q28**

> We need to be able to say "our product is not affected by this vulnerability" and we need our customers to trust us. Currently, they often trust the CVE/NVD database more which is a huge problem because they are not experts in the specific products.

- Role: Co-founder of a European software vendor (Stackable)
- URL: https://news.ycombinator.com/item?id=37608604
- Date: 2023-09-22
- Source: Hacker News comment; verified=yes


## D. Knowing whether a vulnerability is actively exploited (KEV, EPSS, 'awareness')

**Q29**

> there is no authoritative EU feed that says "this CVE is actively exploited".

- Role: CRA reporting-kit vendor (self-disclosed elsewhere), in ORC WG FAQ thread
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5673566986
- Date: 2026-09-15
- Source: GitHub issue comment (vendor); verified=yes

**Q30**

> Anyone intersecting the two has to resolve aliases first — and if they do not, the intersection silently returns nothing and looks exactly like a clean result. I got this wrong in my own code earlier this week, which is why I mention it.

- Role: CRA reporting-kit vendor (self-disclosed elsewhere), in ORC WG FAQ thread
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5673566986
- Date: 2026-09-15
- Source: GitHub issue comment (vendor); verified=yes

**Q31**

> a written record of what you knew, when you knew it, and why you decided to file or not to file is what defends the decision either way.

- Role: CRA reporting-kit vendor (self-disclosed elsewhere), in ORC WG FAQ thread
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5673566986
- Date: 2026-09-15
- Source: GitHub issue comment (vendor); verified=yes

**Q32**

> is the _exploitation observed_ meant for any deployment (KEV is sufficient indicator)? Or exploitation against _your_ system?

- Role: Security engineer (GitHub), in ORC WG FAQ thread
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5995246025
- Date: 2026-10-05
- Source: GitHub issue comment; verified=yes

**Q33**

> only the yellow and green subprocesses are related to the CRA reporting obligations; you can click on them to view the detailed assessement process. I indeed used the CISA criteria for defining an actively exploited vulnerability.

- Role: Contributor who drew CRA reporting processes for their organisation (ORC WG)
- URL: https://github.com/orcwg/cra-hub/issues/32#issuecomment-5814560108
- Date: 2026-09-24
- Source: GitHub issue comment; verified=yes

**Q34**

> For that we have at least two sources: CISA KEV[1] (which just celebrated its thousands entry) and FIRST EPSS[2]. There might be more, these are the ones I'm aware of.

- Role: Co-founder of a European software vendor (Stackable)
- URL: https://news.ycombinator.com/item?id=37608604
- Date: 2023-09-22
- Source: Hacker News comment; verified=yes


## E. Intake of outside reports and coordinating fixes/advisories (the PSIRT day job)

**Q35**

> From my experience such email addresses get so much spam (e.g. for security@php.net at least 95% of messages are a complete rubbish and it's getting worse).

- Role: PHP core maintainer / security team member
- URL: https://github.com/orcwg/vulnerability-management-spec/issues/10#issuecomment-2779223800
- Date: 2025-04-04
- Source: GitHub issue comment; verified=yes

**Q36**

> many small projects just don't have resource to manage reporting in multiple platforms.

- Role: PHP core maintainer / security team member
- URL: https://github.com/orcwg/vulnerability-management-spec/issues/10
- Date: 2025-03-28
- Source: GitHub issue; verified=yes

**Q37**

> For a time I helped manage a bug bounty program, and 95% of issues were long reports with plausible titles that ended up saying something like "if an attacker can access the user's device, they can access the user's device".  Finding the genuine ones requires a lot of time and constant effort.

- Role: Former bug bounty programme manager (HN)
- URL: https://news.ycombinator.com/item?id=46597139
- Date: 2026-01-13
- Source: Hacker News comment; verified=yes

**Q38**

> What keeps me up at night (among many scenarios!) is someone who finds a vulnerability and can’t get it to our security team.

- Role: Security leader who runs a security.txt intake (HN)
- URL: https://news.ycombinator.com/item?id=43237400
- Date: 2025-03-03
- Source: Hacker News comment; verified=yes

**Q39**

> If I push to add one to my employer's website, will our security team thank me for doing so?

- Role: Employee at an EU software company (HN)
- URL: https://news.ycombinator.com/item?id=49455974
- Date: 2026-08-26
- Source: Hacker News comment; verified=yes

**Q40**

> As the frequency for new security reports against curl is now on average one every 20 hours it is decently important to handle them asap when they arrive so that we can avoid building up too much backlog.

- Role: curl lead maintainer (Daniel Stenberg), weekly newsletter
- URL: https://lists.haxx.se/pipermail/daniel/2026-April/000153.html
- Date: 2026-04-18
- Source: Maintainer newsletter; verified=yes

**Q41**

> The time when we suffer from large amounts of AI slop is gone. Now we instead suffer under a massive load of good reports. A better load to suffer under, but a load it is...

- Role: curl lead maintainer (Daniel Stenberg), weekly newsletter
- URL: https://lists.haxx.se/pipermail/daniel/2026-April/000153.html
- Date: 2026-04-18
- Source: Maintainer newsletter; verified=yes

**Q42**

> Triage and respond to the rising volume of AI-generated vulnerability reports, including low-quality submissions, and to AI-accelerated exploitation that shortens the time from disclosure to attack.

- Role: Job ad duty: PSIRT programme manager (Omnissa, enterprise software)
- URL: https://in.linkedin.com/jobs/view/product-security-incident-response-program-manager-bengaluru-at-omnissa-4489585590
- Date: 2026-11-13
- Source: Job ad; verified=yes

**Q43**

> I will read code, do diffs for fix information, write public advisories, communicate with customers and interface with PR for media reports.

- Role: PSIRT Incident Manager at a 20+-year-old PSIRT (r/AskNetsec)
- URL: https://www.reddit.com/r/AskNetsec/comments/8xvsbn/anyone_familiar_with_or_work_on_a_psirt_team/
- Date: 2018-07-11
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q44**

> I would say for what I work with, my job is primarily project management (I am the only IM with a PMP on my team) and customer/researcher engagement.

- Role: PSIRT Incident Manager at a 20+-year-old PSIRT (r/AskNetsec)
- URL: https://www.reddit.com/r/AskNetsec/comments/8xvsbn/anyone_familiar_with_or_work_on_a_psirt_team/
- Date: 2018-07-11
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q45**

> letting the developers know of reported issues (either in your own products, or in open source or other third-party code your products might be using), staying on top them to make sure they're working on fixes, and maintaining all the records and such.

- Role: Security manager describing PSIRT roles at their company (r/AskNetsec)
- URL: https://www.reddit.com/r/AskNetsec/comments/8xvsbn/anyone_familiar_with_or_work_on_a_psirt_team/
- Date: 2018-07-11
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q46**

> Own the process by generating and managing PSIRT JIRA tickets for validated vulnerabilities.

- Role: Job ad duty: Product Security Incident Response Manager (NXP Semiconductors, Austria)
- URL: https://builtin.com/job/product-security-incident-response-manager-m-f-d/8281054
- Date: 2026-01-28
- Source: Job ad (date from listing snippet); verified=yes


## F. Burden on small makers, cost, and the tools people actually use (Jira, spreadsheets)

**Q47**

> Take a look at the fines, then comment. Would absolutely kill a smal to mid sized company if some cretin decided that something is missing.

- Role: Security practitioner (r/cybersecurity)
- URL: https://www.reddit.com/r/cybersecurity/comments/1cmu6kk/have_you_heard_about_the_cyber_resilience_act/
- Date: 2024-05-08
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q48**

> Like NIS2 I'm seeing concern on the part of companies that are already doing a lot of the right things. And I see the organisations that have a long way to go yet avoid doing anything until the last minute

- Role: Compliance practitioner, 'both sides of the table' (r/cybersecurity)
- URL: https://www.reddit.com/r/cybersecurity/comments/1cmu6kk/have_you_heard_about_the_cyber_resilience_act/
- Date: 2024-05-08
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q49**

> You are compelled to come out with security fixes for the life of the product. If this is embedded hardware this gets increasingly difficult.

- Role: Small embedded/Raspberry Pi product developer (HN)
- URL: https://news.ycombinator.com/item?id=41084784
- Date: 2024-07-27
- Source: Hacker News comment; verified=yes

**Q50**

> Free no-signup self-assessment and exposure-scan tools that pull in people who don't yet know they have an obligation.

- Role: Founder building a CVD platform for EU manufacturers (vendor)
- URL: https://news.ycombinator.com/item?id=48898139
- Date: 2026-07-13
- Source: Hacker News comment (vendor); verified=yes

**Q51**

> Brainstorming the most efficient way to track vulnerabilities in Jira cloud.

- Role: Jira Cloud user tracking STIG/critical vulnerabilities (r/jira)
- URL: https://www.reddit.com/r/jira/comments/15tr7x5/vulnerability_management_in_jira/
- Date: 2023-08-17
- Source: Reddit post (via arctic-shift archive); verified=yes

**Q52**

> Was trying to avoid labels since people can fat finger what they type and create incorrect labels.

- Role: Jira Cloud user tracking STIG/critical vulnerabilities (r/jira)
- URL: https://www.reddit.com/r/jira/comments/15tr7x5/vulnerability_management_in_jira/
- Date: 2023-08-18
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q53**

> I would not recommend labels. Go either for Assets (either with JSM or a dedicated App) or go for an Issue Picker App

- Role: Jira consultant/admin (r/jira)
- URL: https://www.reddit.com/r/jira/comments/15tr7x5/vulnerability_management_in_jira/
- Date: 2023-08-17
- Source: Reddit comment (via arctic-shift archive); verified=yes

**Q54**

> Most product security teams already track vulnerabilities in Jira. The hard part comes later: showing when you became aware, which versions were affected, and what you sent, and when.

- Role: Vendor marketing (Clearlane, Jira CRA app) - claim, not a practitioner voice
- URL: https://www.linkedin.com/posts/clearlaneapps_cyberresilienceact-cra-psirt-activity-7518563008839786496-dSp-
- Date: undated
- Source: LinkedIn post (search snippet only); verified=no

# Real job titles and day-to-day duties (job ads, 2026)

Quoted duty lines are verbatim from the ad pages. Company type is given for each.

| # | Title | Company type | CRA / Jira lines (verbatim) | URL | Date |
|---|---|---|---|---|---|
| J1 | Product Security Incident Response Manager (m/f/d) | Semiconductor / embedded maker (NXP, Austria) | "Own the process by generating and managing PSIRT JIRA tickets for validated vulnerabilities." / "Contribute to new regulations and standardization activities that may impact product security or our way of working such as the upcoming EU Cyber Resilience Act." / "Manage incoming Third Party vendor vulnerability pre-notifications andmonitor internal and external sources to identify signs of security incidents related to our products." | https://builtin.com/job/product-security-incident-response-manager-m-f-d/8281054 | 2026-01-28 (listing date) |
| J2 | PSIRT Engineer / Vulnerability Manager | Server and infrastructure hardware maker (Lenovo ISG) | "Escalate actively exploited and critical vulnerabilities and support CRA notification and reporting requirements with Corporate PSIRT, Legal, and program owners." / "Maintain case documentation and vulnerability metrics, monitor remediation timelines, escalate overdue actions, and improve PSIRT processes." / "Experience with SBOM data and vulnerability case-management tools." | https://jobs.lenovo.com/en_US/careers/JobDetail/PSIRT-Engineer-Vulnerability-Manager/84408 | 2026-12-03 |
| J3 | Product Security Incident Response Program Manager | Enterprise software, on-prem and SaaS (Omnissa) | "Support regulatory and customer obligations tied to vulnerability handling and disclosure (for example EU Cyber Resilience Act reporting, CNA responsibilities, customer and audit inquiries)." / "Scripting or automation skills (Python, APIs, Jira/Confluence automation) to build workflows." / "Experience with Jira Service Management and Confluence." / "Run coordinated disclosure, including embargo management, CVE assignment, advisory publication, and researcher relations." | https://in.linkedin.com/jobs/view/product-security-incident-response-program-manager-bengaluru-at-omnissa-4489585590 | 2026-11-13 (posted; closed 2026-12-18 per aggregator) |
| J4 | Incident Manager / Vulnerability Analyst (PSIRT) (m/f/d) | IT hardware/server maker (Fsas Technologies, a Fujitsu company; PSIRT Europe) | "Issue and incident/problem handling in the Fsas Technologies PSIRT (Europe), using PSIRT-specific systems, as well as active support in editorial work and the online publication of security advisories, notices, bulletins and internal security informs and messages" / "markup/structure languages (HTML, XML, JSON, or CSAF, SBOM), ITSM, BT, CVE systems (e.g., ServiceNow, SharePoint, Azure DevOps, Vulnogram, etc.)" / "Knowledge or the will to acquire it rgds. ... EU CRA, ISO/IEC 29147, ISO/IEC 30111" | https://www.jobs.global.fujitsu.com/job/Incident-Manager-Vulnerability-Analyst-(PSIRT)-(mfd)/15066-en_US/ | 2026-11-18 |
| J5 | Product Security Engineer – PSIRT | Telematics / connected-device maker (CalAmp) | (search snippet only, page not opened; verified=no) "Exposure to or experience supporting a PSIRT function. Familiarity with product cybersecurity regulations, particularly the EU Cyber Resilience Act (CRA) and related EU product-security requirements. Previous experience as a software developer, firmware engineer, or embedded systems engineer." | https://www.careerbuilder.com/job-details/product-security-engineer-carlsbad-ca--b786990c-c13a-4459-874c-38e0129ce756 | 2026-12-17 (per aggregator URL) |
| J6 | Product Security Lifecycle leader | Energy-equipment maker (GE Vernova) | Page did not render; title from the search result only (verified=no) | https://careers.gevernova.com/product-security-lifecycle-leader/job/R5057922 | 2026-11-12 |

What the ads show: the PSIRT role is **case management across teams**: tickets, timelines, escalation, advisories, customer questions. CRA reporting has been added as a named duty (J2, J3). Jira or JSM is named outright in J1 and J3; J4 names ServiceNow and Azure DevOps instead, a reminder that not every PSIRT runs on Atlassian.

# Evidence that PSIRTs use Jira / JSM

1. **Live JSM portals used as PSIRT intake.** Read on 2026-12-21:
   - **Datamars** makes animal-identification and livestock devices. Its JSM portal is titled "Datamars Coordinated Vulnerability Disclosure (CVD) - PSIRT", and the form text says: "Datamars is committed to the responsible and coordinated handling of cybersecurity vulnerabilities affecting its products with digital elements." and "Datamars assesses the validity, severity, potential impact, and regulatory implications of each submission and, where appropriate, coordinates remediation activities, customer communications, and notifications to competent authorities." Its fields include reporter, affected item(s), "How was the vulnerability identified?" and a suggested-severity table. https://datamars.atlassian.net/servicedesk/customer/portal/1606/group/1790/create/2394. The phrase "products with digital elements" is the CRA's own wording.
   - `psirt-kdg.atlassian.net`: a JSM help centre whose login page shows "Thank you for reporting vulnerability. Please agree on our policy before submitting report. Vulnerability Disclosure Policy" (search snippet only). https://psirt-kdg.atlassian.net/servicedesk/customer/user/login?destination=portals
   - `hcm-psirt.atlassian.net`: a JSM portal named "hcm-psirt" (search snippet only). https://hcm-psirt.atlassian.net/servicedesk/customer/portal/1
2. **Job ads name Jira or JSM for PSIRT work:** NXP (J1, "PSIRT JIRA tickets") and Omnissa (J3, "Jira Service Management and Confluence").
3. **Practitioners tracking vulnerabilities in Jira:** Q16-Q17 ("We track it in Jira") and Q51-Q53 (r/jira on vulnerability tracking across projects, with Assets suggested).
4. **Integrations that exist:** OWASP Dependency-Track can push findings to Jira, and a third-party "Dependency Track" connector by excentia is listed on the Marketplace (https://marketplace.atlassian.com/apps/1229166/dependency-track). The Clearlane CRA app (see competitors.md) reads Snyk, Dependabot, GitHub, Mend, Trivy, Grype and Sonatype work items, which implies its customers already put scanner findings into Jira.
5. **Vendor claim (not evidence):** Clearlane's LinkedIn says "Most product security teams already track vulnerabilities in Jira." (Q54, snippet only).

Gap in the evidence: I found **no Atlassian Community post** from a PSIRT describing a JSM setup for CVD or CRA. The search engines returned only Atlassian's own security advisories.

# Top 10 strongest quotes

1. **Q1**: the SRP allows few accounts, and each is a personal EU Login that "cannot be shared". So the 24 h clock depends on specific named people.
2. **Q9**: the 24 h window leaves "little room to detect an alert, route it to an approver, and manually transcribe technical detail into a web form".
3. **Q29/Q30**: "there is no authoritative EU feed that says 'this CVE is actively exploited'", and a KEV-to-scanner join that silently returns nothing "looks exactly like a clean result".
4. **Q14**: an SBOM is "nothing but an ingredients list and in some cases a CVE dump attached. This is not helpful for anyone who actually triages software."
5. **Q18**: a job duty to answer "am I impacted by CVE X" inquiries using SBOM, scanner and threat-intelligence data.
6. **Q22**: "there are _many_ wrongly matched CVEs" (an industrial embedded team on Yocto + Tegra).
7. **Q35**: "for security@php.net at least 95% of messages are a complete rubbish and it's getting worse".
8. **Q31**: "a written record of what you knew, when you knew it, and why you decided to file or not to file is what defends the decision either way."
9. **Q46**: "Own the process by generating and managing PSIRT JIRA tickets for validated vulnerabilities." (NXP)
10. **Q28**: "We need to be able to say 'our product is not affected by this vulnerability' and we need our customers to trust us."

# What this tells us about the user's day

- **The job is case management, not hacking.** PSIRT staff describe their work as "primarily project management" (Q44): chasing developers, keeping "all the records" (Q45), and tickets, timelines and escalations (J1, J2). A Jira/JSM desk fits how they already work.
- **The hard step is the decision, and it must be documented.** No EU source says what is "actively exploited" (Q29). People argue over whether KEV is enough (Q32). Practitioners borrow CISA's criteria (Q33), and the record of when and why you decided is what protects you (Q31). The product should capture awareness time, evidence and the decision, not just run a timer.
- **The 24 h clock is about people and access, not only software.** SRP accounts are personal, limited in number and MFA-bound (Q1, Q6), and filing is manual web forms with no API (Q5, Q8, Q10). The early warning cannot be automated end to end. The value is a pre-filled draft, the right named filer paged at any hour including weekends, and a recorded SRP reference.
- **SBOMs exist but rarely answer the question.** Only 32% have SBOMs for all products (LF 2026). SBOMs differ by producer (Q14) and may be impossible to get from suppliers (Q15). Firmware identifiers cause "silence or floods" (Q20). "Which shipped versions contain X?" is still a manual job (Q18, Q19).
- **Triage noise is the daily grind.** Backports, fat binaries and CPE mismatches create false matches (Q22, Q24, Q25). Teams want to "centralize triage decisions" (Q26) and record "not affected" in a way customers trust (Q28). A KEV-only trigger reduces noise compared with matching every CVE.
- **Intake volume is rising sharply.** About 95% junk in mailboxes (Q35, Q37), curl getting a report every 20 hours (Q40), and AI-generated reports named in a job ad (Q42). Meanwhile 75-76% of EU vendors publish no security.txt at all. Makers either have no front door or are swamped.
- **Small and open-source teams lack capacity.** OpenJS chose not to run its own reporting function (Q3). Maintainers resist yet another channel (Q36), and SMEs find the guidance hard to follow (Q11). Anything we build must run with very little setup.

Missing evidence that would strengthen the case: a manufacturer's own account of a first real SRP filing; an embedded SME (under 50 staff) describing its current spreadsheet or email process; and an Atlassian Community thread about running a PSIRT on JSM.
