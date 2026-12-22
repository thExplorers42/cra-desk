# Image gallery

Upload these to the Devpost image gallery in this order, with the captions below. Devpost suggests a 3:2 ratio; each image is at most 0.5 MB.

The product images are real frames of the production installation on the demo site, taken on 21 and 22 Dec 2026. They are cropped to the app: no account name or avatar, no other apps' spaces in the sidebar, no JSM SLA panel. Image 7 is a real terminal run, typeset for legibility. `node scripts/gallery/build.mjs` builds the Devpost and Marketplace images from these files.

| File | Caption | State of the site |
|---|---|---|
| `01-exposure-cra5.png` | The case opens with the answer: four shipped firmware versions are in range of CVE-2026-52910, two already include the fix, and the vulnerable code is core networking, built into every kernel. A person decides each version. | Fresh: right after Set up and Load example products. |
| `02-exposure-noise-cra1.png` | The noise, removed: for CVE-2026-53266 the vulnerable code is ebtables, and no ebtables module is in any SBOM. Early Warning suggests "not affected" with the evidence and names the kernel option to confirm. | Fresh. |
| `03-rovo-answer.png` | The Early Warning analyst, a Rovo agent, explains the case version by version and names its source for each verdict. | During the journey (awareness recorded for the Branch Router). |
| `04-rovo-confirm.png` | Asked to save its drafts, the agent waits for Rovo's own confirmation card. Nothing is saved until the person confirms. | Same. |
| `05-notifications.png` | One notification per product. The early warning and the notification run from the awareness time a person recorded; the final report waits for the fix. | Same. |
| `06-overview.png` | The CRA overview in the service project: what is due next, what is waiting, and every exposure case with the shipped firmware it affects. | Same. |
| `08-deadline-clock.png` | The countdown to the early warning, and the timeline of all three Article 14 stages. | Same. |
| `09-report-fields.png` | The early warning, field by field, with the source of each text. Used in the Marketplace listing, not on Devpost. | Same. |
| `07-mcp-release-gate.png` | Over MCP, a build engineer's agent asks before a release. Branch Router 3.1's full SBOM passes; 3.0 fails on three exploited kernel CVEs, each with its fixed version. | Real MCP client run on the production installation, 13:58 UTC. |
| `10-customer-reply.png` | The reply to the customer, drafted from the recorded decisions and the fix. A person edits and sends it. | After Branch Router 3.1 was released, 22 Dec. |

Notes:
- Image 7 shows the production installation, so the tool is `release-gate`, as a judge sees it (on a development installation Forge MCP adds the suffix `_development`; the same calls there at 08:39 UTC gave identical answers). The text in the image is the unchanged transcript in `submission/proof/mcp-release-gate-transcript-2026-12-21.txt`, and `forge logs` for both calls is at its end.
- Images 3 to 6 and 8 show the state after `scripts/golden-journey.sh --stop-after 5` and a real Rovo chat. Images 1 and 2 were taken after `scripts/demo-reset.sh`, which is the state the demo film starts from.
- The diagrams for the story are in `submission/diagrams/` (`user-flow.png`, `architecture.png`, `agent-drafts.png`).
