# Inventory: finance - Maya, a variety or kvartal click scrolls to Xərc-izahat (owner Q55 b)

Status: in_progress
Prototype: P:12008 (the click sets `myKv` / `mySort`, no scroll)
Owner answer: Q55 b (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): scroll to the card

Scope: the two «explain» clicks of the Maya tab (a sort row of the fruit table, a kvartal / sort cell of the kvartal
table; one handler `explain` in `src/features/finance/components/CostPriceView.tsx`) filter Xərc-izahat and now bring
its card into view. Not here: the «Maya izahatına bax ›» link from Əkmələr (opens the tab with `?variety=`, the page
starts at the top; unchanged), the filters themselves (P:12008, built).

Logic source: `wiki/prototype/Finance Maya Logic.md` §5 (sort rows) and §6 (kvartal table).

| id  | element                                                                | prototype         | status   | ref | gap           |
| --- | ---------------------------------------------------------------------- | ----------------- | -------- | --- | ------------- |
| I-1 | Sort row click: filters as before, then Xərc-izahat scrolled into view | P:12008 no scroll | building |     | owner Q55 b   |
| I-2 | Kvartal table explain click: the same                                  | P:12008 no scroll | building |     | same handler  |
| I-3 | Reduced motion: the jump is instant, not smooth                        | -                 | building |     | accessibility |
| I-4 | Fruit row click (open / close the sorts) does not scroll               | P:12008           | built    |     | must stay     |

## Behaviour table

| row     | input / action                              | expected result                                                        | source  | test |
| ------- | ------------------------------------------- | ---------------------------------------------------------------------- | ------- | ---- |
| for I-1 | open «Alma», click «Golden»                 | Xərc-izahat filtered to Golden and its card scrolled into view (start) | Q55 b   |      |
| for I-1 | click the same sort again                   | same filter, scrolls again (no toggle)                                 | P:12008 |      |
| for I-2 | kvartal table, click «1-ci kvartal» explain | filtered to that kvartal, card in view                                 | Q55 b   |      |
| for I-3 | `prefers-reduced-motion: reduce`            | `behavior: 'auto'`                                                     | -       |      |
| for I-4 | click the «Alma» fruit row                  | the sorts open, no scroll                                              | P:12008 |      |
| edge    | 390 px                                      | the card top visible under the sticky header                           | -       |      |
