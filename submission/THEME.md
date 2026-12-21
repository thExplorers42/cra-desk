# Theme for diagrams, slides and video cards

Early Warning runs in Jira and uses Atlassian's design tokens, so every visual outside the app uses the same ones. The values are the light theme as it renders in the app (`app/src/timeline/style.css`, `app/src/frontend/common.jsx`).

## Colours

| Use | Hex | Token |
|---|---|---|
| Background | `#FFFFFF` | elevation.surface |
| Quiet panel, group | `#F8F8F8` | elevation.surface.sunken |
| Text, headings | `#292A2E` | color.text |
| Second line, arrows | `#505258` | color.text.subtle |
| Small notes | `#6B6E76` | color.text.subtlest |
| Hairline border | `#DDDEE1` | color.border, on white |
| Strong neutral border | `#7D818A` | color.border.bold |
| **Early Warning**: brand, links, the app's boxes | `#1868DB` on `#E9F2FE` | color.border.brand, color.background.information |
| **A person acts** | `#E06C00` on `#FFF5DB` | color.border.warning, color.background.warning |
| Deadline, overdue, fail | `#C9372C` on `#FFECEB` | color.background.danger.bold, color.background.danger |
| Done, pass | `#4C6B1F` on `#EFFFD6` | color.text.success, color.background.success |

## Type and shape

- Font: `'Atlassian Sans', ui-sans-serif, -apple-system, 'Segoe UI', sans-serif`. Atlassian Sans loads inside Jira; elsewhere the system font stands in. Headings are weight 653, body 400. Code is `ui-monospace, Menlo, monospace`.
- In Mermaid use `Atlassian Sans, Segoe UI, Helvetica Neue, Helvetica, Arial`. Mermaid drops a font value that contains a hyphen or a quote.
- Corners: 8 px on boxes, 12 px on large cards, both at 1× size. Borders: 1 px. Padding: 16 px.

## Do

- White background, one blue, plenty of space.
- Blue means the app and amber means a person. Outside systems are white with a dashed border; Atlassian products are grey.
- Red only for a deadline or a failure.
- Sentence case. Put words next to a colour, never colour alone.

## Don't

- No gradients, tilted screenshots, glows or heavy shadows.
- No Mermaid default purple or grey, and no old palette (`#0C66E4`, `#172B4D`).
- No Atlassian logo and no EU flag. The app's shield icon is the only mark.

## Where it is applied

- Mermaid in README, USAGE-E2E, DEVPOST, ARCHITECTURE and `diagrams/*.mmd`: `node scripts/theme-diagrams.mjs`
- Devpost images and the film's cards: `node scripts/gallery/build.mjs`
- `architecture.svg`: colours are in its `<style>` block.
