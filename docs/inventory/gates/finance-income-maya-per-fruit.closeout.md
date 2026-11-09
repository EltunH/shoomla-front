# Closeout: finance-income-maya-per-fruit

Date: 2026-11-09
Result: closed

Round 2 (`finance-income-maya-per-fruit.md`) confirmed G-1 and G-2 fixed and left R2-1 (bug) and R2-2 (nit). The builder
fixed both with a test seen red first and re-ran the gate's own script.

| id   | fix file:line                                                                                                           | test name                                                                                                                  |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/mocks/handlers/finance.ts:3525 (round 1 fix `11251cb`, owner Q70 a; confirmed in round 2)                           | Q54 a + Q70 a: the live maya per fruit; … ; Q70 a: a fruit sold without a harvest fact …                                   |
| G-2  | src/mocks/handlers/finance.ts:3508 (round 1 fix `11251cb`, owner Q71 a; confirmed in round 2)                           | Q71 a: under «Bütün bağlar» one clause per orchard × fruit                                                                 |
| R2-1 | src/mocks/handlers/finance.ts:3500 (a sale belongs to its fruit); seed GS-003 «Üzüm — Mədrəsə» src/mocks/finance.ts:459 | Q54 a closeout R2-1: a sale of a sort without harvest belongs to its fruit, which has a maya (red: 3,2 t instead of 3,7 t) |
| R2-2 | inventory refs and test names re-pointed                                                                                | none: docs                                                                                                                 |

Live after the fix (`scripts/parity/gate-s2/r2/income-r2.mjs`): 1280 and 390 «gala own»: «Maya dəyəri 1 624,60 ₼»,
«Xalis marja 1 235,40 ₼», amber line «0,3 t satışın (Armud) …» only (the values round 2 derived); 1280 «seed all»:
«Canlı maya: Quba Bağı · Alma 0,4391 ₼/kq · satılan 3,2 t», amber «5,3 t satışın (Quba Bağı · Armud, Şamaxı Bağı · Üzüm) …».
Not verified (round 2 list): a zero maya shown as «0,0000» or «—» (no owner answer; no seed state has a harvest with no
cost).
