# Inventory: the date on the per-orchard «Təchizatçısız» lines (group OA, slice OA5)

Status: draft (built 2026-12-06, group OA; group gate `docs/inventory/gates/oa-group.md` Result: pass in round 1 (0 bug / 0 risk / 4 nit); G-1 / G-2 fixed in OAF `ca047770`, G-3 / G-4 kept, see the gate report)
Gate: docs/inventory/gates/oa-group.md
Scope: a follow-up of OA2 (owner Q684 b, `docs/questions/ff.md`). BR-158 (`docs/backend/DOC2-2026-12.md` «BR-158»,
`docs/backend/w9/BACKEND_REQUESTS.md` «BR-158») asks each `payableNoPartyByFarm` item of `GET /v1/balances/summary` to
carry `lastDate: "YYYY-MM-DD"`, the newest `businessDate` of that orchard's open party-less OWED records (BR-118's date
for one orchard; the prototype keeps one `lastIso` per party | farm row, P:8317, P:8325). OA2 left the sub line
«{orchard} · son hərəkət —»; OA5 makes the app read the key.

App before OA5: `PayablesSection.tsx:217-221` prints `lastMovement` with `date: '—'` on every party-less line; schema
`schemas.ts:457-459` items `{ farmId, amount }`; mock `handlers/finance.ts:6982-6984` items without a date. The party
rows print `t('finance.balances.lastMovement', { date: formatDate(lastMovementDate) | '—' })` (`PayablesSection.tsx:196-198`).

Single-orchard scope stays as it is: one Σ line from `payableNoParty`, «son hərəkət —». Its date is BR-118's
`payableNoPartyLastDate`, which the backend has not named for certain yet; not read in this slice (brief: unchanged).

Element rows: 6 (built 5, api-need 1).

| id    | element                                                                                                                                                           | prototype / source       | status   | ref                                                            |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- | -------------------------------------------------------------- |
| OA5-1 | Schema: each `payableNoPartyByFarm` item takes `lastDate` (`YYYY-MM-DD`), optional and nullable                                                                   | BR-158                   | built    | `schemas.ts` `balanceSummarySchema`; test O5-1, O5-2, O5-3     |
| OA5-2 | «Bütün bağlar» line sub «{orchard} · son hərəkət {date}» with the party rows' date format and words, when `lastDate` is sent                                      | P:8325 `lastIso`; Q646 a | built    | `PayablesSection.tsx`; test O5-1; live 1280 / 390              |
| OA5-3 | `lastDate` null or absent → «son hərəkət —» (today's view)                                                                                                        | BR-158; OA2-7            | built    | test O5-2, O5-3                                                |
| OA5-4 | Mock `/balances/summary` sends `lastDate` per item from its own records (newest `businessDate` of the open party-less OWED records); a paid record does not count | BR-158, BR-118 «Meaning» | built    | mock `handlers/finance.ts` `noPartyLastDate`; test O5-5        |
| OA5-5 | Real backend: no `/balances/summary` (422 today), so no `lastDate`                                                                                                | OA2-10                   | api-need | AN-387, BR-158                                                 |
| OA5-6 | A line whose `farmId` is not among the user's orchards: the orchard name prints «—» (the missing-value rule), «— · son hərəkət {date}», never an empty name       | gate OA G-2              | built    | `PayablesSection.tsx`; test O5-6 (not reachable with the seed) |

## Behaviour table

| #    | input / action                                                                                  | expected result                                                                                        | source           |
| ---- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------- |
| O5-1 | «Bütün bağlar», items f1 90 000 `lastDate` 2026-11-20, f2 110 000 `lastDate` 2026-11-05         | «Quba Bağı · son hərəkət {formatDate 2026-11-20}», «Şamaxı Bağı · son hərəkət {formatDate 2026-11-05}» | P:8325; BR-158   |
| O5-2 | «Bütün bağlar», items with `lastDate: null`                                                     | «Quba Bağı · son hərəkət —» (the schema takes null, no error state)                                    | BR-158           |
| O5-3 | «Bütün bağlar», items without the key                                                           | «Quba Bağı · son hərəkət —» (OA2 O2-1 unchanged)                                                       | OA2-7            |
| O5-4 | orchard f1 picked, `payableNoPartyByFarm` [f1 `lastDate` 2026-11-20]                            | one line, «son hərəkət —», no orchard name (scope unchanged)                                           | FF1-2; brief     |
| O5-5 | mock, f1: open party-less OWED 2026-11-10 and 2026-11-20, a paid one 2026-11-28; f2: 2026-11-05 | `/balances/summary?farmId=all` items f1 `lastDate` 2026-11-20, f2 2026-11-05                           | BR-118 «Meaning» |
| O5-6 | 1280 / 390 live (mock, Sahib, «Bütün bağlar», seeded lines)                                     | sub «{orchard} · son hərəkət dd.mm.yyyy» as the party rows, overflow 0                                 | live             |

## Tests to write first

`src/test/oa5NoPartyLastDate.test.tsx`: O5-1 .. O5-5 (O5-2 .. O5-4 pin today's view and may be green before the code).
`src/test/oa2KassaDashboardNoParty.test.tsx` O2-8 / O2-9 read the mock, which now sends `lastDate`: their expectations
change to the date.

## Build evidence

- Tests: `src/test/oa5NoPartyLastDate.test.tsx` 5 tests. Red before the code: `scripts/parity/oa/out/oa5-red.txt`
  (2 failed: O5-1, O5-5; O5-2, O5-3, O5-4 green before the code, they pin today's view: zod already strips the unknown
  key and accepts null in it). Green: `scripts/parity/oa/out/oa5-green.txt` (oa5 + oa2 + ff1, 20 / 20; oa2 O2-8 / O2-9
  now expect the date). Typecheck `out/oa5-typecheck.txt` exit 0. Full vitest once (shared mock `handlers/finance.ts`):
  `scripts/parity/oa/out/oa5-full-vitest.txt`.
- App mock live (`scripts/parity/oa/oa5-app.mjs` → `out/oa5-app-mock.txt`), Sahib, seed f1 400 (2026-11-10) + 500
  (2026-11-20) open, 700 (2026-11-28) paid, f2 1 100 (2026-11-05) open: f1 one line «Təchizatçısız | Təchizatçı | son
  hərəkət — | 9 ₼» (scope unchanged); «Bütün bağlar» the last two rows «Təchizatçısız | Təchizatçı | Quba Bağı · son
  hərəkət 20.11.2026 | 9 ₼» and «… Şamaxı Bağı · son hərəkət 05.11.2026 | 11 ₼» (the paid 28.11 record does not
  count), the date as the party row «Göylərdən … Şamaxı Bağı · son hərəkət 25.10.2026». 1280: rows 982x59, sub 11px
  rgb(148,163,184), overflow 0. 390: rows 360x59 (the sub does not wrap), overflow 0.
- Real backend: not run. `GET /v1/balances/summary` answers 422 today (OA2 `out/oa2-app-real.txt`), so no line and no
  `lastDate` can be seen there (OA5-5, AN-387, BR-158).
