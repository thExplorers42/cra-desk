# UI upgrade (22 Dec 2026)

Goal: each screen is understood in one glance, looks like an established Atlassian app, and explains itself once (a tour), not on every visit.

## What UI Kit offers, and what fits Early Warning
Read: the UI Kit component index and the pages for charts, ProgressTracker, Frame, Tile, EmptyState, Modal, Popup, DynamicTable, Box and XCSS; manifest permissions; atlassian.design on onboarding. (The design site has no data-visualisation page today: it answers 404.)

| Component | Finding | Used for |
|---|---|---|
| ProgressTracker | Labels of 1–2 words, at most six steps, `onClick` per step | Where a case is in its own process |
| BarChart, HorizontalStackBarChart | `colorPalette` maps a category to a colour; responsive width, fixed height | Exploited CVEs added per month; SBOM coverage per firmware |
| Donut/PieChart | Shares of a whole | Not used: five cases read faster as numbers |
| Frame | One per module; loads a bundled HTML/JS resource; talks to the app through the bridge Events API; bundled CSS and JS need **no** manifest permission (inline CSS would) | The Article 14 deadline timeline, which UI Kit cannot draw |
| Box + XCSS | Colour tokens and % widths, no absolute positioning | Stat tiles and the exposure map |
| Tile | A small square for emoji or images, not a stat card | Not used |
| Onboarding guidance | 3–4 steps, two lines each, a way out at every step | The first-run tour |

No new scopes, egress or content permissions. The timeline ships its own CSS and JS files.

## Screen by screen

| Screen | One glance | Before | After |
|---|---|---|---|
| Case panel, top | Where is this case, what do I do now, how long do I have? | Up to three message boxes of prose with link actions | State, **ProgressTracker**, one **next step** card with one primary button, and the **timeline** once clocks run |
| Case panel › Exposure | Which versions are hit? | One sentence and a tall table | **Exposure map** (product × version, coloured), then a compact table for decisions |
| Case panel › Notifications | What is filed, what is next? | Rule text on every row | The timeline above; rows with status, due time and two buttons; the rule is a tooltip |
| CRA overview | What is due, and what needs me? | Lozenges, then tables | Four **stat tiles**, the **timeline** across cases, cases, then firmware × case **exposure matrix** |
| Admin › Overview | Is it working, and what does it filter out? | A paragraph of numbers | **Funnel tiles** (exploited CVEs → since start date → touch your firmware) and a **bar chart** per month |
| Admin › Product line | How much of each SBOM can be matched? | "46 of 130" as text | **Stacked bar chart** per firmware version, then the table |
| Admin › Release gate | May this build ship? | A lozenge and a sentence | A coloured verdict with counts, then the findings |

## Product feel
- Removed: "demo" wording, repeated disclaimers, and paragraphs that explain the app on every visit.
- Kept, one quiet line: the footer of the CRA overview ("Not legal advice"), and the NVD notice its API terms require (Data sources).
- Kept where a wrong click has legal effect: one sentence in the Record awareness dialog.

## First-run tour
- Three or four short cards at the top of each screen, with step dots, Back, Next and Skip. In tabbed screens each step opens the tab it describes.
- Shown once per person and screen. Forge storage remembers it under the person's account id; uninstalling deletes it.
- **Take the tour** replays it.

## Rules
Every number comes from the app's own data. A chart without data is not drawn. Behaviour, permissions and data are unchanged.
