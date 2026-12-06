# Inventory: the party-less payable debt on the dashboard and per orchard in Kassa (group OA, slice OA2)

Status: draft (built 2026-12-06, group OA; group gate `docs/inventory/gates/oa-group.md` Result: pass in round 1 (0 bug / 0 risk / 4 nit); G-1 / G-2 fixed in OAF `ca047770`, G-3 / G-4 kept, see the gate report)
Gate: docs/inventory/gates/oa-group.md
Scope: the owner's 2026-12-06 answers (`docs/questions/ff.md`) Q674 b and Q684 b; Q675 a stays (`scripts/parity/oa/BUILD-BRIEF.md`).

- Q674 b: the dashboard «Verəcək» total also counts the open party-less credit debt (BR-98 «partyFix», a tara purchase
  on credit without a supplier, Q593 a), as Kassa «Verəcək — kənar» does since FF1 (Q648 b).
- Q684 b: in «Bütün bağlar» the Kassa «Verəcək — kənar» list shows one «Təchizatçısız» line per orchard with the
  orchard name, as the party rows (P:8317 `kk = party + '|' + farm`, P:8325 `touch(r.party || '—', …, _fmOf(r.farm))`).

Prototype, live (owner data, Sahib, `scripts/parity/oa/oa2-proto.mjs` → `scripts/parity/oa/out/oa2-proto.txt`): a
party-less credit tara purchase of 3 units on Quba Bağı (9 ₼, TA-034) and 5 on Şamaxı Bağı (1 750 ₼, TA-035).

- Dashboard Quba Bağı «Verəcək» 94 559 → 94 568 ₼ (+9), its «kənar tərəflər» line the same, «Olacaq pul» −76 859 →
  −76 868 ₼ (−9). «Bütün bağlar» 132 789 → 134 548 ₼ (+1 759), kənar 126 184 → 127 943 ₼, «Olacaq pul» −44 082 →
  −45 841 ₼. The «—» row is inside `_supp` (P:8703, map `wiki/prototype/Dashboard Logic.md:98`, B2 `:105`), so the
  total, the kənar line and «Olacaq pul» (H2, P:8708) all move.
- Kassa «Bütün bağlar» (1280 and 390): two «—» rows, «— | Təchizatçı | Şamaxı Bağı · son ödəniş 06.12.2026 | 1 750 ₼ |
  Ödə» (place 8, by amount) and «— | Təchizatçı | Quba Bağı · son ödəniş 06.12.2026 | 9 ₼ | Ödə» (34 of 35); the sub
  «{orchard} · son ödəniş …» as the party rows'. Card «Verəcək — kənar» 127 943 ₼. Overflow 0 at both widths. At 390 the
  Quba row is 360x79 (the sub wraps to two lines, 217x38).
- The answers keep the app's own choices of FF1: «Təchizatçısız» for «—», no «Ödə» (Q648 b), the lines last and only on
  «Hamısı» / «Təchizatçı» (Q675 a), «son hərəkət —» (AN-346, BR-118: no date from the backend).

Backend (read only, HEAD `cdf45683`): `dashboard.service.ts:91-99` `payable = { parties: parties.owedByFarms, employees,
wages }`, `total` their sum, `expected = cash + receivableTotal − payableTotal`; the DTO
(`dashboard-summary-response.dto.ts:32-44`) defines `parties` as «the parties above zero on GET /v1/balances». The
party-less debt has no party, so it is in none of them. `GET /v1/balances/summary` is not built (FF1 inventory, smoke 422).

Decision for the contract (my call, the brief leaves it open): keep `payable.parties` as defined; the backend adds
`payable.noParty` (int64 ≥ 0) and counts it in `payable.total` and so in `expected` (BR-157). The card and the kənar line
already show `payable.total`, so the app needs no code for Q674: it shows the backend figure. The Kassa breakdown is
`payableNoPartyByFarm: [{ farmId, amount }]` on `GET /v1/balances/summary` (BR-158), only orchards with an open debt,
in the scope's orchard order; the orchard name comes from the user's orchards, the way the party rows get theirs
(`useBalancesQuery`, `useFinanceQueries.ts:358-372`).

App before OA2: dashboard card value and kənar line `payable.total` (`DebtsYearRow.tsx:104-120`); mock
`handlers/finance.ts:6873-6884` `payable` without the party-less debt. Kassa one line from `payableNoParty`
(`PayablesSection.tsx:58-62`, `:195-224`); mock summary `:6973-6988` the Σ only.

Element rows: 10 (built 8, api-need 2).

| id     | element                                                                                                                                     | prototype / source                  | status   | ref                                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| OA2-1  | Mock dashboard summary: `payable.total` (and so `expected`) counts the scope's party-less debt; `payable.noParty` carries it                | Q674 b; P:8703, P:8708; live D1 / A | built    | mock `handlers/finance.ts:901` `noPartyOwed`, `:6888`; test O2-5, O2-7                                  |
| OA2-2  | Dashboard «Verəcək» card value and the «kənar tərəflər» line = the backend `payable.total` (no app sum)                                     | Q674 b; Q665 c; live D1 / A         | built    | `DebtsYearRow.tsx:104-120` (unchanged); test O2-6; live `oa2-app-mock.txt` D0 / D1                      |
| OA2-3  | «Olacaq pul» = the backend `expected` (moves with the debt)                                                                                 | P:8708 H2; live D1 −9 ₼             | built    | mock `:6890-6907`; test O2-6; live D0 / D1                                                              |
| OA2-4  | Real backend: today's `payable.total` without the debt stays as sent                                                                        | brief: the app shows what is sent   | api-need | AN-386, BR-157                                                                                          |
| OA2-5  | Summary schema takes optional `payableNoPartyByFarm` [{ farmId, amount }]                                                                   | Q684 b                              | built    | `schemas.ts:457`; test O2-1                                                                             |
| OA2-6  | Mock `/balances/summary`: `payableNoPartyByFarm` per scope orchard with an open debt; `payableNoParty` their Σ                              | Q684 b; P:8317                      | built    | mock `:6981-6996`; test O2-8                                                                            |
| OA2-7  | «Bütün bağlar» with the breakdown: one line per orchard, sub «Təchizatçı · {orchard} · son hərəkət —», its amount, no «Ödə», after the rows | P:8317, P:8325; Q648 b; Q675 a      | built    | `PayablesSection.tsx:58-75`, `:208-240`; test O2-1, O2-9, ff1 B-10; live A 1280 / 390                   |
| OA2-8  | No breakdown (the real backend today) or one orchard picked: one line, the Σ, no orchard name (as FF1)                                      | Q684 b brief; FF1-2, FF1-9          | built    | `PayablesSection.tsx:66-72`; test O2-2, O2-3 (green before the code: they pin today's view); live K1 f1 |
| OA2-9  | Type chip other than «Hamısı» / «Təchizatçı» hides every line                                                                               | Q675 a                              | built    | `PayablesSection.tsx:74-75`; test O2-4; live C                                                          |
| OA2-10 | Real backend: no `payableNoPartyByFarm` (no summary route at all today)                                                                     | FF1-5                               | api-need | AN-387, BR-158                                                                                          |

## Behaviour table

| #     | input / action                                                        | expected result                                                                                                                          | source                 |
| ----- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| O2-1  | «Bütün bağlar», summary `payableNoPartyByFarm` f1 90 000 / f2 110 000 | two lines «Təchizatçısız», «Quba Bağı · son hərəkət —» 900 ₼, «Şamaxı Bağı · …» 1 100 ₼; chip «Təchizatçı»; no button; the last two rows | P:8317, Q684 b, Q675 a |
| O2-2  | «Bütün bağlar», only `payableNoParty` 200 000                         | one line 2 000 ₼, no orchard name                                                                                                        | brief (today's view)   |
| O2-3  | orchard f1 picked, breakdown [f1 90 000]                              | one line, «son hərəkət —», no orchard name                                                                                               | FF1-2                  |
| O2-4  | «Bütün bağlar», pick «Müştəri», then «Hamısı»                         | lines hidden, then both back                                                                                                             | Q675 a                 |
| O2-5  | mock, f1: party-less credit purchase 900 qəpik                        | `/balances/summary` `payableNoParty` 900; `/dashboard/summary` `payable.total` +900                                                      | live D1 +9 ₼           |
| O2-6  | same                                                                  | `expected` −900; dashboard card value = the new `payable.total`                                                                          | P:8708, live D1        |
| O2-7  | mock «Bütün bağlar»: 900 on f1, 1 100 on f2                           | dashboard `payable.total` +2 000                                                                                                         | live A +1 759 ₼        |
| O2-8  | same, `/balances/summary?farmId=all`                                  | `payableNoParty` 2 000, `payableNoPartyByFarm` [f1 900, f2 1 100]                                                                        | P:8317                 |
| O2-9  | same, Kassa «Bütün bağlar»                                            | lines «Quba Bağı · …» 9 ₼ and «Şamaxı Bağı · …» 11 ₼                                                                                     | P:8317                 |
| O2-10 | 1280 / 390 live                                                       | line style as the party rows (FF1), sub «{orchard} · son hərəkət —», overflow 0                                                          | live A 1280 / 390      |

## Tests to write first

`src/test/oa2KassaDashboardNoParty.test.tsx`: O2-1 .. O2-9 (O2-2 and O2-3 pin today's behaviour and may be green
before the code). `src/test/ff1KassaNoParty.test.tsx` B-10 pins Q684 a (one line in «Bütün bağlar»): it changes to the
per-orchard lines with the answer.

## Build evidence

- Tests: `src/test/oa2KassaDashboardNoParty.test.tsx` 7 tests (O2-1 .. O2-9) and the changed ff1 B-10. Red before the
  code: `scripts/parity/oa/out/oa2-red.txt` (6 failed: O2-1, O2-4, O2-5/6, O2-7, O2-8/9, ff1 B-10; O2-2 and O2-3 green
  before the code, they pin today's view). Green: `scripts/parity/oa/out/oa2-green.txt` (oa2 + ff1 + ds3, 27 / 27).
  Full vitest once (shared mock `handlers/finance.ts`): `scripts/parity/oa/out/oa2-full-vitest.txt` 334 files, 5072 / 5072.
- Prototype live: `scripts/parity/oa/out/oa2-proto.txt` (above).
- App mock live (`scripts/parity/oa/oa2-app.mjs mock` → `out/oa2-app-mock.txt`), Sahib, seed 900 on f1 + 1 100 on f2:
  dashboard f1 «Verəcək» 10 425 → 10 434 ₼ (+9, the «kənar» line the same), «Olacaq pul» 23 115 → 23 106 ₼ (−9), as
  the prototype's +9 / −9; Kassa f1 one line «Təchizatçısız | Təchizatçı | son hərəkət — | 9 ₼», 8 of 8, no orchard
  name. «Bütün bağlar» dashboard 10 505 ₼ = Kassa card 10 505 ₼; Kassa the last two rows «Təchizatçısız | Təchizatçı |
  Quba Bağı · son hərəkət — | 9 ₼» (9 of 10) and «… Şamaxı Bağı · … | 11 ₼» (10 of 10). 1280: rows 982x59, pad 11px
  18px, name 13px / 600, sub 11px rgb(148,163,184) gap 6px, chip as the party rows', amount 13.5px / 700 rgb(3,105,161),
  the same as the prototype «—» row and the party row «Göylərdən» (982x61, its sub carries the schedule chip). 390:
  rows 360x59 (the sub does not wrap; the prototype Quba row wraps to 360x79 because its date text is longer),
  overflow 0 on Kassa and the dashboard. Chips: «İşçi» → 0 lines, «Təchizatçı» → 2, «Hamısı» → 2.
- Real backend (`out/oa2-app-real.txt`, one login, no reload): `/dashboard/summary` 200 `payable {total 84000, parties
80000, employees 0, wages 4000}` shown as sent (840 ₼); `/balances/summary` 422 (f1 and `all`): no line, card «—»;
  «Bütün bağlar» the same; overflow 0 at 390.
- Difference left by the answers: the prototype sorts the «—» rows by amount among the party rows with «Ödə»; the app
  keeps them last without «Ödə» (Q675 a, Q648 b).
- Commits: `f7b57fd4` chore(budget) mock 344.6 KB (measured 344.5), `1870350b` code. Bundle: app 805.4 / 805.4 KB, mock
  344.5 / 344.6 KB, finance chunk 239.9 / 245 KB (`out/oa2-bundle.txt` before the raise).
