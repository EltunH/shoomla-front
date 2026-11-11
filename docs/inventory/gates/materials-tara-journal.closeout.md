# Closeout: materials-tara-journal

Date: 2026-11-11
Result: closed

Round 2 (`materials-tara-journal.md`) failed on G-5 and the new G-21 (the round 1 `sections` card dropped the prototype's
card frame, so the Tara detail cards sat 34px wide of it at 1280), G-9 (the money link not reachable live), the new G-17
(a voided money record linked) and G-19 (the round 1 scope fix kept a receipt without an orchard side to its type's
farm; the prototype shows it in every farm). Each fixed with a test seen red; the nits G-18 (rows 41 high), G-20
(`farmId` outside the scope refused) and G-22 (I-3 note) fixed. Re-run: the three Tara test files (55 passed),
`npm run verify`, `npm run e2e`, `scripts/parity/s3-b11/gate-journal-r2-cards.mjs` (receipt 580 × 537, header 67,
footer 66; location 520 × 312, as the prototype), `r1-journal-cells.mjs` (41).

| id   | fix file:line                                                                                                                             | test name                                                                                                                    |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| G-1  | `src/features/materials/components/TaraJournal.tsx` body cells 10px 8px (`bb3c284`), 41 high after R2 G-18                                | G-1, G-7: the journal cells have the 10px 8px padding; «Daha çox göstər» is 9px 18px, 12.5px / 700                           |
| G-2  | `src/mocks/handlers/tara.ts` and `src/features/materials/components/TaraBalance.tsx` fold I / İ / ı / i (`bb3c284`), confirmed by round 2 | G-2: the search folds I / İ / ı / i to one letter («BIM» finds «Bim», P:11582)                                               |
| G-3  | `src/features/materials/components/TaraJournal.tsx` spaces are no filter (`bb3c284`), confirmed by round 2                                | G-3: a search of spaces only is no filter: no «Filtri təmizlə» (P:11576, P:11765)                                            |
| G-4  | `src/features/materials/components/TaraJournal.tsx` the page size kept on a filter change (`bb3c284`), confirmed by round 2               | G-4: a filter change keeps the page size; «Filtri təmizlə» resets it (P:11758-11765)                                         |
| G-6  | `src/features/materials/components/TaraJournal.tsx` the key `flex-none`, 14px gap (`bb3c284`), confirmed by round 2                       | G-5, G-6: the receipt detail uses the sectioned card; the key never shrinks                                                  |
| G-7  | `src/features/materials/components/TaraJournal.tsx` the more button 9px 18px, 12.5px / 700 (`bb3c284`), confirmed by round 2              | G-1, G-7: the journal cells have the 10px 8px padding; «Daha çox göstər» is 9px 18px, 12.5px / 700                           |
| G-8  | `src/mocks/tara.ts` TA-033 / TA-034 (`bb3c284`), confirmed by round 2 (no balance moved)                                                  | G-8: the seed has a transfer back: the «Qaytarma» chip and «Qaytarma (bağlararası)»                                          |
| G-10 | `src/mocks/handlers/tara.ts` receipt farm scope, `total` per scope, 403 on the detail (`bb3c284`), the list rule refined in G-19 / G-20   | G-10: a user sees only the receipts of the farms in their scope                                                              |
| G-5  | `src/shared/ui/Modal.tsx:132` the card frame kept (round 1 `bb3c284` dropped it)                                                          | G-5, G-21: the sectioned card keeps the card rules: 26px 34px from 960 px, header bottom and footer top 10px (P:37-39, P:56) |
| G-21 | `src/shared/ui/Modal.tsx:132` the same frame for the location detail                                                                      | G-5, G-21: the sectioned card keeps the card rules: 26px 34px from 960 px, header bottom and footer top 10px (P:37-39, P:56) |
| G-9  | `src/mocks/finance.ts` MS-002 names «(TA-006)»: the link is live                                                                          | G-9: the seed links TA-006 to its packaging expense MS-002                                                                   |
| G-17 | `src/mocks/handlers/tara.ts:295` a voided record is skipped                                                                               | G-17: a voided money record is no link (P:8209 `finAct`)                                                                     |
| G-19 | `src/mocks/handlers/tara.ts:247` a receipt without an orchard side shows in every farm the user may read                                  | G-19: a receipt without an orchard side shows in every farm the user may read (P:11578-11579)                                |

Nits kept in the report: G-11 (no busy sign on a slow filter change), G-12 (the filter bar #f8fafc, the prototype #fafbfc).
