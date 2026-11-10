# Closeout: finance-income-lot-take

Date: 2026-11-11
Result: closed

Round 2 (`finance-income-lot-take.md`) failed on one new bug, G-18: after a decimal sale the lot list and the lot card
rounded the rest («498 kq» for 497,5). Fixed with a red / green test; the G-19 nit (unescaped pipes in the AN-111 row,
which also carried an older broken purchase cell) fixed. Re-run: `financeIncomeLotTake.test.tsx` (16 passed),
`npm run verify`, `npm run e2e`, `scripts/parity/s3-b8/app.mjs` at 1280 and 390.

| id   | fix file:line                                                                                                                       | test name                                                                                                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| G-1  | `src/features/finance/components/IncomeLotBlock.tsx:111` switch prefill, off keeps the lines (`e235279`), confirmed live by round 2 | G-1, G-7: the switch prefills the newest lot with min(sale, rest); off keeps the lines, on shows them again |
| G-2  | `IncomeLotBlock.tsx:182`, `:199`, `IncomeDrawer.tsx:711` exact rests (`e235279`), confirmed by round 2                              | G-2: a lot rest with decimals stays exact in the options, «qalıq:» and the stock line                       |
| G-3  | `src/features/finance/lotTake.ts:19` the purchase lot comes back (`e235279`), confirmed by round 2                                  | G-3: a lot-only sort puts the first purchase lot back when its last line is removed                         |
| G-4  | `IncomeLotBlock.tsx:133` the lot-only text inside the box (`e235279`), measured by round 2                                          | - (style, measured live 1280 / 390)                                                                         |
| G-5  | `IncomeLotBlock.tsx:11` line control styles (`e235279`), measured by round 2                                                        | - (style, measured live 1280 / 390)                                                                         |
| G-7  | `src/mocks/handlers/finance.ts:2030` lots newest created first (`e235279`), confirmed by round 2                                    | G-1, G-7: the switch prefills the newest lot with min(sale, rest); off keeps the lines, on shows them again |
| G-8  | deferred: inventory I-18, owner question Q83 (default: clear on a sort change)                                                      | - (no code change; the default is the current behaviour)                                                    |
| G-10 | `docs/API_NEEDS.md` AN-111 17r-4 contract, AN-122 points to it (`e235279`); row pipes fixed (G-19)                                  | - (doc)                                                                                                     |
| G-11 | `src/mocks/handlers/finance.ts:3757` record detail `lotTakes` (`e235279`), confirmed live by round 2                                | G-11: the record detail names the lots the sale took                                                        |
| G-18 | `src/features/finance/components/StorageLotsView.tsx:148`, `StorageLotDialog.tsx` sold / left with `formatKgExact`                  | G-18: the lot list and the lot card keep a decimal remainder (P:12396, P:12426, P:12435)                    |

Nits kept in the report: G-17 (decimal comma), G-20 (the prototype rounds the lot sum and rest to 0,01 and counts
«0.0001»), G-21 (clearing the lot back to «— lot seç» keeps kq «0»), G-22 (help text margin 7 against 8, the sum-over
line height). G-6, G-12 .. G-16 closed in round 1.
