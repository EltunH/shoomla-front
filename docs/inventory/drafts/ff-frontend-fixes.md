# Inventory: frontend fixes before the backend handoff (FF1, items X, a, b, c, d of FINAL-2026-12)

Status: draft
Scope: `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff» (commit 5496864f), items FF-X-1 .. FF-X-4,
FF-a-1 .. FF-a-3, FF-b-1 .. FF-b-6, FF-c-1 .. FF-c-4, FF-d-1 .. FF-d-5. Each row below is one behaviour: input /
action -> expected -> source. Tests are the files named in the row, each seen red before the code.

## Behaviour table

| row  | item   | input / action                                                                                                                                                                                                                                                                                                                                                                                                                         | expected                                                                                 | source                                    | test                             |
| ---- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------- |
| FF-3 | FF-X-3 | a read leaves out a hidden money key (work line `wageShare`, detail `wageTotal` / `workers[].rate`, list `crew[].rate` / `total`, plan preview `wageTotal` / `shares` / `lineTotals`, complete preview `piece.amount` / `perHead` / `rowAmounts`, `driverPay.rate` / `amount`, entry `financeRecords[].amount` / `driverPay.rate` / `amount`, field record `lossValue`, tara receipt `value` / `moneyRecord`, search FINANCE `amount`) | the parse passes and the screen gets null («—»; `rowAmounts` an empty list), as for null | FINAL-2026-12 «Money read» item 1, FF-X-3 | `src/test/ffAbsentMoney.test.ts` |
