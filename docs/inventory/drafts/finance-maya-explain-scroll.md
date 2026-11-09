# Inventory: finance - Maya, a variety or kvartal click scrolls to Xərc-izahat (owner Q55 b)

Status: in_progress
Prototype: P:12008 (the click sets `myKv` / `mySort`, no scroll)
Owner answer: Q55 b (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): scroll to the card

Scope: the two «explain» clicks of the Maya tab (a sort row of the fruit table, a kvartal / sort cell of the kvartal
table; one handler `explain` in `src/features/finance/components/CostPriceView.tsx`) filter Xərc-izahat and now bring
its card into view. Not here: the «Maya izahatına bax ›» link from Əkmələr (opens the tab with `?variety=`, the page
starts at the top; unchanged), the filters themselves (P:12008, built).

Logic source: `wiki/prototype/Finance Maya Logic.md` §5 (sort rows) and §6 (kvartal table).

| id  | element                                                                | prototype         | status | ref                                                   | gap           |
| --- | ---------------------------------------------------------------------- | ----------------- | ------ | ----------------------------------------------------- | ------------- |
| I-1 | Sort row click: filters as before, then Xərc-izahat scrolled into view | P:12008 no scroll | built  | src/features/finance/components/CostPriceView.tsx:78  | owner Q55 b   |
| I-2 | Kvartal table explain click: the same                                  | P:12008 no scroll | built  | src/features/finance/components/CostPriceView.tsx:78  | same handler  |
| I-3 | Reduced motion: the jump is instant, not smooth                        | -                 | built  | src/features/finance/components/CostPriceView.tsx:81  | accessibility |
| I-4 | Fruit row click (open / close the sorts) does not scroll               | P:12008           | built  | src/features/finance/components/CostPriceView.tsx:162 | must stay     |

## Behaviour table

| row     | input / action                              | expected result                                                        | source  | test                                                                                                                                          |
| ------- | ------------------------------------------- | ---------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1 | open «Alma», click «Golden»                 | Xərc-izahat filtered to Golden and its card scrolled into view (start) | Q55 b   | Q55 b: a variety or kvartal explain click brings Xərc-izahat into view …                                                                      |
| for I-1 | click the same sort again                   | same filter, scrolls again (no toggle)                                 | P:12008 | Q55 b: a variety or kvartal explain click brings Xərc-izahat into view …                                                                      |
| for I-2 | kvartal table, click «1-ci kvartal» explain | filtered to that kvartal, card in view                                 | Q55 b   | same (kvartal row)                                                                                                                            |
| for I-3 | `prefers-reduced-motion: reduce`            | `behavior: 'auto'`                                                     | -       | Q55 b: with reduced motion the jump is instant                                                                                                |
| for I-4 | click the «Alma» fruit row                  | the sorts open, no scroll                                              | P:12008 | Q55 b: a variety … (no scroll after the fruit row click)                                                                                      |
| edge    | 390 px                                      | the card top visible under the sticky header                           | -       | live: scripts/parity/s2/maya-scroll.mjs 390 (title at 91 px, bar ends at 60; `scroll-mt` src/features/finance/components/MayaExplain.tsx:105) |

Tests: `src/test/finance.test.tsx` «Q55 b: a variety or kvartal explain click …» and «Q55 b: with reduced motion …» red
before the code 2026-11-08 (no scroll call), green after; the earlier Xərc-izahat tests stay green. jsdom has no
`scrollIntoView`: `src/test/setup.ts` adds an empty one for the other tests. Live 2026-11-09
(`scripts/parity/s2/maya-scroll.mjs`): 1280 and 390, fruit row click scrollY 0; sort click and kvartal row click put the
«Xərc-izahat» title at 91 px, under the 60 px sticky bar.

Tests: `src/test/finance.test.tsx` «Q55 b: a variety or kvartal explain click …» and «Q55 b: with reduced motion …» red
before the code 2026-11-08 (no scroll call), green after; the earlier Xərc-izahat tests stay green. jsdom has no
`scrollIntoView`: `src/test/setup.ts` adds an empty one for the other tests. Live 2026-11-09
(`scripts/parity/s2/maya-scroll.mjs`): 1280 and 390, fruit row click scrollY 0; sort click and kvartal row click put the
«Xərc-izahat» title at 91 px, under the 60 px sticky bar.
