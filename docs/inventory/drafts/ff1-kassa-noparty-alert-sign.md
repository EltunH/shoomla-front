# Inventory: Kassa party-less debt line (Q648 b) and the alert balance sign (group FF, slice FF1)

Status: draft (group gate `docs/inventory/gates/ff-group.md` passed 2026-12-03 in round 2, nits R2-1 fixed, R2-2 answered in the question files; built 2026-12-03: `ff01aeae`, `6512d632`, budget `3e2c4955`; own live run `scripts/parity/ff/out/ff1-live.md`)
Gate: docs/inventory/gates/ff-group.md
Scope: group FF (`task_plan.md` «Phase FF», FF1): two app follow-ups of backend document 1
(`docs/backend/FINAL-2026-12.md` «FF-g-7», «FF-h-1»).

- FF-g-7 (owner Q648 b, 2026-12-03, `docs/questions/bf.md:205-220`; FINAL OD-g-6 `:51-53`, `:252-261`, BR-98 Kassa
  `:7684-7697`, summary table `:5948`, `:5955-5956`): the open party-less credit debt (a tara purchase on credit
  without a supplier, Q593 a; BR-98 «partyFix») counts in Kassa «Verəcək — kənar» (`payableExternal`) and shows as one
  line «Təchizatçısız — {Σ}» without «Ödə». The backend gives the Σ as `payableNoParty` (int64 qəpik, ≥ 0) on
  `GET /v1/balances/summary`. Built today: a (no line, the card total without it).
- FF-h-1 (FINAL `:446-451`, AN-327 table `:7952`): `debt_due_today_in` carries `balance` in the wire sign (positive =
  the farm owes the party); the backend raises the code only for a party that owes the farm
  (`Shoomla Backend/src/modules/finance/services/balance.service.ts:175` `owing = parties.filter(balance < 0)`), so the
  value is negative. The app prints the balance branch only when `balance > 0` (`src/features/alerts/alertText.ts:116-124`)
  and never prints a wire-signed value.

Prototype:

- Kassa payables row markup P:2149-2158 (row: name `b.party` 13px 600 #0f172a, sub 11px #94a3b8 with type chip, amount
  13.5px 700 #0369a1, «Ödə» button); the ledger P:8325 `touch(r.party||'—', … 'Təchizatçı' …)`: a party-less unpaid
  expense / capex is a row «—» of type «Təchizatçı», sorted with the others by amount, with «Ödə». Live
  `scripts/parity/gates/bf/out/A-bf3-proto.txt:10` (owner export, K1 after a 9 ₼ party-less tara purchase): `"—",
"Təchizatçı", "son ödəniş 02.12.2026", "9 ₼", "Ödə"`. The owner's answer b keeps the line but without «Ödə» and names
  it «Təchizatçısız».
- Dashboard «Verəcək» `_supp` P:8703 sums the same ledger rows (the «—» row included). Q648 b names only Kassa: Q674.
- Alert A9 P:14670: `_nq>0 ? 'alacaq: '+fmt(_nq) : 'qalıq borc: '+fmt(max(0,b.balance))+' (balans)'`; the prototype
  balance is positive when the party owes the farm (the opposite of the wire sign). Map `wiki/prototype/Alerts Logic.md:77`.

Real backend (2026-12-03): `GET /v1/balances/summary` is not built (smoke `scripts/parity/backend/out/smoke.txt:21`,
422 «uuid is expected»: the path falls into `/balances/:partyId`); the Kassa cards show «—» and no line. The alert payload
has no `balance` key (`balance.service.ts:182`: `amountOpen` only), so the balance branch is not reachable on the real
backend; the mock follows the backend there (no `balance`).

App before FF1 (2026-12-03, before `ff01aeae`; FF gate G-3: kept as the starting point, not today's state):

- `src/features/finance/components/PayablesSection.tsx:25-204` (rows `:157-200`, empty text `:148-152`, type chips
  `:69-87`), reads `useBalancesQuery(side PAYABLE)`; the card total `BalanceSections.tsx:136-140` reads
  `figures.payableExternal` of `useBalanceSummaryQuery`; the section gets no summary prop (`BalanceSections.tsx:156`).
- `src/features/finance/schemas.ts:431-444` `balanceSummarySchema` has no `payableNoParty`.
- Mock `src/mocks/handlers/finance.ts:6866-6892` summary: `payableExternal` = Σ of the negative party rows only; the
  party-less OWED records (`takesParty`, `:841-848`) count nowhere.
- `alertText.ts:116-124`, test `src/test/bf2bAlertsFinance.test.tsx:156-161` asserts the old sign (`balance: 1_240_000`).

Element rows: 16 (built 14, api-need 1, deferred 1).

| id     | element                                                                                                                                                   | prototype / source                         | status   | ref                                                                                                      |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------- |
| FF1-1  | Summary schema takes optional `payableNoParty` (int ≥ 0)                                                                                                  | FINAL `:5955-5956`                         | built    | `schemas.ts:441`; test «B-2, B-3»                                                                        |
| FF1-2  | Kassa «Verəcək — kənar» list: line «Təchizatçısız» with `money(payableNoParty)` when > 0, after the rows                                                  | Q648 b; P:8325; P:2149-2158 row style      | built    | `PayablesSection.tsx:204-218`; test «B-1»; live mock B-1, B-8                                            |
| FF1-3  | The line has no «Ödə» button                                                                                                                              | Q648 b                                     | built    | `PayablesSection.tsx:219-231` (inert, aria-hidden copy for width only, `6512d632`); test «B-1»           |
| FF1-4  | Sub line: type chip «Təchizatçı» (the prototype type of the «—» row)                                                                                      | P:8325 `'Təchizatçı'`                      | built    | `PayablesSection.tsx:210-214`; test «B-1»                                                                |
| FF1-5  | `payableNoParty` 0, absent or the summary failed → no line                                                                                                | FINAL `:445` (until the backend ships)     | built    | `PayablesSection.tsx:55-57`; test «B-2, B-3»; live real backend 422                                      |
| FF1-6  | Type chip «Hamısı» or «Təchizatçı» → line shown; any other type picked → hidden                                                                           | P:8325 type; Q675                          | built    | `PayablesSection.tsx:57`; test «B-4, B-5»; live mock                                                     |
| FF1-7  | No party rows but a line → the empty text «Seçilmiş bağda açıq verəcək yoxdur.» is not shown                                                              | P:2148 `apEmpty`                           | built    | `PayablesSection.tsx:154`; test «B-6» (not reachable live: the mock always has party rows)               |
| FF1-8  | Sort «Məbləğ» / «Tarix» and the date range do not move or hide the line (last row)                                                                        | Q675 (backend list is paged by the server) | built    | `PayablesSection.tsx:204` (after the rows); test «B-7»; live mock                                        |
| FF1-9  | «Bütün bağlar»: one line, Σ over the scope, no orchard prefix                                                                                             | FINAL `:5956` «scope's»                    | built    | mock `finance.ts:6866-6891`; test «B-10»; live mock 20 ₼                                                 |
| FF1-10 | Card «Verəcək — kənar» total = the backend `payableExternal` (the mock now includes the party-less Σ)                                                     | OD-g-6                                     | built    | `BalanceSections.tsx:136-140` (unchanged, reads the backend figure); test «B-8»; live mock +9 ₼          |
| FF1-11 | Mock: `payableExternal` += Σ party-less OWED, `payableNoParty` = that Σ; writing the party (PATCH) moves it to the party (`payableNoParty` 0, total same) | FINAL `:7696-7697`                         | built    | mock `handlers/finance.ts:6866-6891`; test «B-8, B-9»; live mock B-9                                     |
| FF1-12 | i18n az / en for the line text                                                                                                                            | CLAUDE.md                                  | built    | `az.json:4242`, `en.json:4242`; test «FF1-12»; `npm run i18n:check` ok                                   |
| FF1-13 | Alert `debt_due_today_in`: `amountOpen` 0 / null and `balance < 0` → «qalıq borc: {abs} (balans) — …»                                                     | P:14670; AN-327; FF-h-1                    | built    | `alertText.ts:117-124`; test bf2b «F-6 .. F-9»; not reachable live (no `balance` key on mock or backend) |
| FF1-14 | Alert `debt_due_today_in`: `balance ≥ 0` or null → the `amountOpen` text («alacaq: …»), as built                                                          | FINAL `:450-451`                           | built    | `alertText.ts:119`; test bf2b «F-6 .. F-9»                                                               |
| FF1-15 | Line sub text «son hərəkət —» after the chip (FF gate G-1)                                                                                                | P:2153, P:8325 `lastIso`; Q646 a           | api-need | `PayablesSection.tsx:212-213`; AN-346, BR-118 (the backend gives only the Σ); test «B-1 …»               |
| FF1-16 | «Bütün bağlar»: one line per orchard with the orchard prefix (prototype keys rows by party \| farm, P:8317; FF gate G-2)                                  | P:8317                                     | deferred | owner Q684 (default a: one line, the scope Σ, as built; b needs a per-farm key, BR)                      |

## Behaviour table

| #    | input / action                                                  | expected result                                                            | source          |
| ---- | --------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------- |
| B-1  | summary `payableNoParty: 90_000`, Hamısı                        | last row «Təchizatçısız», chip «Təchizatçı», «900 ₼» (text-info), no «Ödə» | Q648 b, P:2149  |
| B-2  | `payableNoParty: 0`                                             | no line                                                                    | Q648 b          |
| B-3  | key absent (real backend today) / summary 422                   | no line, rows as before                                                    | FINAL `:445`    |
| B-4  | pick «İşçi / briqada» chip                                      | line hidden; back to «Hamısı» → shown                                      | P:8325, Q675    |
| B-5  | pick «Təchizatçı» chip                                          | line shown                                                                 | P:8325          |
| B-6  | party rows empty, `payableNoParty` 90_000                       | no empty text, the line alone                                              | P:2148          |
| B-7  | sort «Tarix», then a date range                                 | line stays last                                                            | Q675            |
| B-8  | mock: tara purchase on credit without supplier 900 qəpik        | card total +9 ₼, line «Təchizatçısız 9 ₼»                                  | FINAL `:7696`   |
| B-9  | mock: write its supplier S (detail «Tərəf» fix)                 | line gone, card total same, S row +9 ₼                                     | FINAL `:7697`   |
| B-10 | «Bütün bağlar» with one party-less debt on each of two orchards | one line, Σ of both                                                        | FINAL `:5956`   |
| B-11 | alert `amountOpen: 0, balance: -1_240_000`                      | «qalıq borc: 12 400 ₼ (balans) — müştəriyə xatırlat / «Ödəniş al»»         | P:14670, AN-327 |
| B-12 | alert `amountOpen: null, balance: -50`                          | «qalıq borc: 0,50 ₼ (balans) — …»                                          | P:14670         |
| B-13 | alert `amountOpen: 0, balance: 1_240_000` (wire: the farm owes) | the `amountOpen` text «alacaq: 0 ₼ — …», never the balance                 | FINAL `:450`    |
| B-14 | alert `amountOpen: 30_000, balance: -1_240_000`                 | «alacaq: 300 ₼ — …»                                                        | P:14670 `_nq>0` |
| B-15 | alert `amountOpen: 0, balance: null`                            | «alacaq: 0 ₼ — …» (as built)                                               | FINAL `:451`    |
