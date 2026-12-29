# Design system

Look: an exam paper. Ink on paper, ruled tables, answer-sheet bubbles.

## Tokens (tailwind.config.js)

| Token | Value | Use |
|---|---|---|
| `ink` | #1B2340 | Text, sidebar, heavy rules |
| `primary-600` | #2F45C5 | The one main action on a screen, links |
| `mark` | #FFD54A | Highlighter: selected answer, timer, top ranks |
| `paper` / `line` / `muted` | #F2F4F7 / #D8DCE6 / #565E77 | Background, borders, secondary text |
| `pass` / `wait` / `fail` | green / amber / red | Status only, always with a word |

Type: Bricolage Grotesque for headings, Atkinson Hyperlegible for everything else.

## Components

- CSS classes (`app/globals.css`): `btn-primary|secondary|quiet|danger`, `input-field`, `label`, `hint`, `error-text`, `link`, `panel`, `table-wrap` + `table`, `bubble`.
- React (`components/ui.tsx`): `PageHeader`, `Figures`, `Badge`, `EmptyState`, `Spinner`, `SearchInput`, `Tabs`, `Modal`, `Sheet`.

## Rules

- One primary button per screen.
- Lists of records are tables. No grids of stat cards; use `Figures`.
- No gradients, emoji icons or hover zoom.
- Sentence case. Buttons say what happens ("Send invitations").
- Empty states say what to do next. Never claim something happened if it did not.
