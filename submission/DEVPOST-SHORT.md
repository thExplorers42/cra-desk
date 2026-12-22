# Early Warning
Hackers find your router before you do.

## The problem

Since 11 September 2026, EU law gives router makers 24 hours to send a warning once they learn hackers are using a hole in their product. Finding out which versions have that hole is slow work, and today it starts after the alarm.

## What it does

- Every night, it checks newly exploited security holes against the parts list of each firmware version (the software inside the router).
  ![A case listing each firmware version with a verdict: in range or not affected](devpost/gallery-1-answer-first.png)
- It spots false alarms, when the risky code doesn't seem to be in your product, and a person makes the final call.
  ![A case suggesting "not affected" because the risky code is not in the parts list](devpost/gallery-2-noise-removed.png)
- The 24-hour and 72-hour countdowns start only when a person says "we know".
  ![Countdowns for the early warning and the 72-hour notification, with the final report waiting for a fix](devpost/gallery-3-clocks.png)
- An AI helper in Rovo, Atlassian's assistant, explains the case, links the customer's report, records your decisions, plans the fix and drafts the text. It asks before every change.
  ![The Rovo agent explaining a case, and a review card shown before it saves a draft](devpost/gallery-4-rovo-agent.png)
- When you know the answer, it drafts the reply to the customer who asked. A person checks it and sends it.
  ![A drafted reply that names the affected firmware and the update that fixes it](devpost/gallery-7-customer-reply.png)
- Other AI tools can ask "is this firmware safe to ship?" and get pass, review or fail.
  ![A terminal where one firmware version passes and another fails with three known holes](devpost/gallery-5-mcp-release-gate.png)

The products shown are made up; the firmware contents and security data are real.

## How it's built

It is a Forge app (Atlassian's app platform) that works inside Jira Service Management, Assets, Jira and Rovo. It reads public lists of security holes; a person sends the final report to the EU by hand.

![How people, Atlassian products, the app and public security data connect](devpost/diagram-architecture.png)

## Try it

- [Install the app](https://developer.atlassian.com/console/install/8b82e05d-d44b-4004-9b05-4ef5263cfb8c?signature=AYABeEG8HeUob3itSeVXmAmfP4AAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBgb9Gk5aGrNTNIsLpHU5ixQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLDJgUBYaugLBUbuAAIBEIA77wi4DJVTGK%2FU2FdShtMR%2Bvqxni4S8OuttHfUfxJ7AdlQotVp56UhqrDZetcyViFYZfqzyJ3KCZa%2BjGQAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE777NFbzbbYYzFlZlF9xDRAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMVgkY1VzL1O1mbhU4AgEQgDs%2BOO7jGURifDkh7NjFG001csh%2BxT05B8gzYAl18jBqJOYor9YfPYTtA2s%2BXG0VyYM5z4UC1hdrikySEQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAd5S6ocdzQ940yw9f0zXxSUAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzEYH82RQKaIW%2BzKXcCARCAO3%2BqQkt639CwGj0b1JoSxyZyLdAVyZmZQeTTcGkSaIRwAg9Xv8sLuGfV%2F3CI3pnp14v2GxejNX70prWeAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIcPaat5gMLIyHRVIEKolWH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADL1IVo2aJ053zYmUookDUfF5PbhynSvkDWnLkz3QhyO5pvZh7UJhzZqwh4PQPWY5fAFRx6v28PQ9FfmF2WqHlzHYP0%3D&product=jira)
- [Code on GitHub](https://github.com/thexplorers42/cra-desk)
- To let other AI tools use it (over MCP, a standard way for them to connect): admin.atlassian.com → Apps → Sites → your site → Connected apps → Early Warning → View app details → Expose tools to MCP-compatible apps → Enable tools → Enable.
- [Step-by-step guide for judges](https://github.com/thexplorers42/cra-desk/blob/main/submission/JUDGE-INSTALL.md)

## Category and bonus

Category: Apps for Specialized Industries. Bonus prize: Best Marketplace published app. EU law makes this a paid job for every maker of connected products, so a licensed copy is submitted to the Atlassian Marketplace and pending approval. Review ticket: [ECOHELP-201245](https://ecosystem.atlassian.net/browse/ECOHELP-201245). The copy under Marketplace review is the version before the customer reply and new-case mention; both ship in its next version.
