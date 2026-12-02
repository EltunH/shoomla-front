# Closeout: BF group gate (after round 2)

Date: 2026-12-02
Result: closed

Round 1 (`c2e87905`, 32 min) found 4 bug / 6 risk; round 2 (18:24-18:44, 20 min, worker-deep) confirmed every round 1
fix and found two new risks (G-22, G-23). Per `docs/process/PARITY_GATE.md` «Round limit» 3 the builder closes them
with fix + test (red before, green after); there is no round 3. One row per bug / risk of the report; the nits stay
listed in the report (G-1 .. G-3, G-6 .. G-8, G-10 .. G-12, G-14, G-21, G-24 .. G-26).

| id   | fix                                                                                                                            | test                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-4  | src/features/finance/components/ExpenseDetailDialog.tsx:97 (`64c8c2eb`)                                                        | bf3TaraCreditParty «gate BF G-4: with the supplier block open …», «gate BF G-4: on an archived farm …»                                                             |
| G-5  | docs/inventory/drafts/bf3-q631-tara-credit.md:30, :60 (`f16b1285`; owner question Q648)                                        | doc finding: round 2 re-checked the prototype live (`scripts/parity/gates/bf/out/R2-*.txt`), fixed                                                                 |
| G-9  | src/shared/api/queryClient.ts:24-31 (`79385f95`, `10242f6d`)                                                                   | bfGateR1AlertsFinance «a successful write marks every alert read stale …», «booking the oldest pending salary month drops its row …»                               |
| G-13 | src/mocks/alerts.ts:250 `debtAlerts`, :306 `financeAlerts` (`85e9eee8`)                                                        | bfGateR1AlertsFinance «G-13: the «Maliyyə» alerts equal the module reads» (12 tests)                                                                               |
| G-15 | src/mocks/alerts.ts:503 `rowsAlerts` (`eb39c89c`)                                                                              | bfGateR1AlertsField «G-15: «N cərgə sortsuz» per kvartal …» (3 tests)                                                                                              |
| G-16 | src/mocks/alerts.ts:523 `attendanceAlerts` (`eb39c89c`)                                                                        | bfGateR1AlertsField «G-16: the attendance rows from the attendance records …» (4 tests)                                                                            |
| G-17 | src/mocks/alerts.ts:573 `sprayAlerts` (`eb39c89c`)                                                                             | bfGateR1AlertsField «G-17: PHI, re-entry and wash windows from the completed sprays …» (4 tests)                                                                   |
| G-18 | src/mocks/alerts.ts:662 (`eb39c89c`)                                                                                           | bfGateR1AlertsField «closing the f1 Alma season drops Sİ-019 «doza kənarı» and the summary count»                                                                  |
| G-19 | src/mocks/alerts.ts:598 `taraAlerts` (`eb39c89c`)                                                                              | bfGateR1AlertsField «G-19: «tara N gündür kənarda» from the tara balances» (3 tests)                                                                               |
| G-20 | src/mocks/alerts.ts:618 `fuelAlerts` (`eb39c89c`)                                                                              | bfGateR1AlertsField «G-20: «yanacaq minimum həddən aşağıdır» from the tank balance» (2 tests)                                                                      |
| G-22 | src/shared/api/queryClient.ts:28 (`10242f6d`)                                                                                  | bfGateR1AlertsFinance «gate BF G-22: the logout (an «auth» mutation) does not re-read the alerts with the ended session»                                           |
| G-23 | src/mocks/alerts.ts:483 `leaseAlerts`, :573 `sprayAlerts` (`10242f6d`; vault 3.13 #15, #22; Q649 withdrawn: the vault decides) | bfGateR1AlertsField «gate BF G-23: … a spray on a kvartal archived later still raises its four windows», «… keeps its lease row and drops its «cərgə sortsuz» row» |

Checks after the closeout fixes: the alerts, lease, logout and query client test files 29 / 597 green; the BF fix
suites 89 / 89; pre-commit `verify:fast` green (bundle app 727.9 / 727.9 KB, mock 317.1 / 320 KB). The full suite and
`npm run e2e` run in the pre-push hook of the group push.
