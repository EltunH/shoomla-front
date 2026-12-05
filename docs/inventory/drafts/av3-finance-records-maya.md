# AV3 - finance record detail (fuel «Təsvir», no ×, sale lines), transfer sub, movement «Bağla», payment / void padding; Maya «Sezonları idarə et», Xərc-izahat filter colour

Gate: docs/inventory/gates/av-group.md
Status: draft (built 2026-12-05, group AV; group gate `docs/inventory/gates/av-group.md` Result: pass in round 1 (0 bug / 0 risk / 6 nit); nits handled in AVF or kept, see the gate report)

Slice AV3 of group AV (`scripts/parity/av/BUILD-BRIEF.md`). Rows of `docs/AUDIT_2026-11-03.md` (M-12, M-14, M-15, M-20,
M-22, M-23, Y-11, Y-12), measured in `docs/inventory/drafts/av-not-verified-b.md` (live outputs
`scripts/parity/av/out/b-*.txt`). No owner question for these rows: each takes the prototype's measured value; the
«Bütün bağlar» half of M-20 is owner-decided view only (OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`).

## Rows

| id   | what                                                                                                                        | P:line                                | app file                                                                                                             | ending                                    |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| M-12 | record detail of a fuel purchase: «Təsvir — Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)» after «Status» | P:16057, P:8217-8222, map :48         | `ExpenseDetailDialog.tsx:106`, `schemas.ts:1597`, `types.ts:687`, `useFinanceQueries.ts:875`, mock `finance.ts:5435` | built (mock) + api-need AN-384 / BR-155   |
| M-14 | record detail head: tile + title, no close button                                                                           | P:3445, map :30                       | `ExpenseDetailDialog.tsx:42`, `Modal.tsx:304` (new per-use `closeButton` prop, default on)                           | built                                     |
| M-15 | sale detail: no «Ödənilib» / «QALIQ» lines, no FIFO note, no FIFO share line (debts = expense / capex only)                 | P:16044 `fdAlloc`, map :36-37, :53-54 | `ExpenseDetailDialog.tsx:74-75`, `:218`                                                                              | built                                     |
| M-20 | transfer «Digər bağ» sub before a pick «— · qalıq 0 ₼»; «Bütün bağlar» Haradan / Haraya                                     | P:6088-6095                           | `CashOperationDrawer.tsx:433`                                                                                        | built (sub); n-a («Bütün bağlar», OQ-2 c) |
| M-22 | movement detail «Bağla» 74.4 × 36, 13.5px / 600, padding 9px 18px (party detail already equal)                              | P:3409                                | `MovementDialog.tsx:105`                                                                                             | built                                     |
| M-23 | payment and void cards: 22px side padding below 960 px                                                                      | P:3262, P:3995                        | `PaymentDialog.tsx:283`, `VoidExpenseDialog.tsx:125`                                                                 | built                                     |
| Y-11 | «Sezonları idarə et» 141.5 × 30, 11.5px / 700, padding 7px 11px                                                             | P:1577                                | `CostPriceView.tsx:301`                                                                                              | built                                     |
| Y-12 | Xərc-izahat filters text rgb(15,23,42) (`text-ink`); the page's first select stays rgb(51,65,85) 12px                       | P:1688-1691                           | `MayaExplain.tsx:217-271` (at the use; the shared `FILTER_CONTROL` stays)                                            | built                                     |

M-12 shape: the prototype prints a fixed scope text for a fuel-stock record (`finScopeStr`, P:8217-8222). The app keeps
the text in `az.json` / `en.json` and reads one nullable flag `fuelStock` on `GET /v1/finance/events/{id}` (the expense
the fuel purchase wrote, `POST /v1/fuel-moves/purchases`). The mock sets it from its own fuel moves (the expense
`ev-fuel-{move}` of a purchase, `mocks/handlers/fuel.ts:558-575`); a hand-written expense in the Yanacaq category is not
fuel stock (no line). The real backend sends no flag today: no line (AN-384, BR-155). The flag is applied in the detail
query's `select` (`useFinanceQueries.ts`): `recordRows.ts` (the mapper) is an EOL-only modified file this slice may not
edit.

M-15 live: the prototype owner data has no partly collected sale: all 10 nisyə / void sales opened (GS-011 .. GS-001,
`av3-proto-1280.txt` SALE 0-9): no «Ödənilib», no «QALIQ», no FIFO note, no payments box on any. The partial state is
taken from the map (§3: the debt lines only for «owed not retro not void» expense / capex and credit purchases; §2: the
FIFO note and share for debts) and P:16044 (`fdAlloc` for debts). The status line «qismən alınıb» stays.

## Behaviour table

Mock seed (Quba Bağı, sahib@): sale GS-002 «qismən alınıb» (1 500 ₼, 200 ₼ in), expense MS-002, cash movements, Maya
seasons Alma 2026 / 2025. Prototype: owner data, Sahib (`b-proto-*.txt`, `av3-proto-*.txt`).

| #   | row  | input / action                                                   | expected (prototype)                                                                                                     | source                                 |
| --- | ---- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| 1   | M-12 | detail of a fuel purchase's expense                              | line «Təsvir» = «Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)» right after «Status», before «Qeyd»    | P:16057, `b-proto-1280-rec-close.txt`  |
| 2   | M-12 | detail of a hand-written Yanacaq expense (no fuel move)          | no «Təsvir» line                                                                                                         | P:16057 (`fdRec.fuelStock` only)       |
| 3   | M-12 | real backend (no `fuelStock`)                                    | no «Təsvir» line, the rest unchanged                                                                                     | AN-384                                 |
| 4   | M-14 | any record detail, 1280 / 390                                    | head = tile 34 × 34 + title; 0 buttons; head 45 tall, line under it; footer «Bağla» 75.7 × 39 stays; Escape still closes | P:3445, `av3-proto-*.txt` REC head     |
| 5   | M-15 | sale GS-002 «qismən alınıb»                                      | Status «qismən alınıb»; no «Ödənilib», no «QALIQ», no FIFO note, no «Qeyd seçilmədən edilən ödənişlərdən …» share line   | P:16044, map §2-3                      |
| 6   | M-15 | expense MS-002 partly paid                                       | «Ödənilib» / «QALIQ» / FIFO note stay (unchanged)                                                                        | map §3                                 |
| 7   | M-20 | Kassa → «Kassa əməliyyatı» → Köçürmə, no farm picked             | sub «— · qalıq 0 ₼» 11px / 600 rgb(148,163,184)                                                                          | P:6088-6095, `b-proto-1280.txt` CASHOP |
| 8   | M-20 | pick Şamaxı Bağı                                                 | sub «Şamaxı Bağı · qalıq {backend balance}» (unchanged)                                                                  | P:6095                                 |
| 9   | M-22 | Kassa movement detail, footer «Bağla», 1280 / 390                | 74.4 × 36, 13.5px / 600, padding 9px 18px, rgb(51,65,85)                                                                 | P:3409, `b-proto-1280-rec-close.txt`   |
| 10  | M-23 | Məsrəf «Ödə» card at 390                                         | padding 22px at the sides (1280: 34px, unchanged)                                                                        | P:3262, `b-proto-390.txt` PAD          |
| 11  | M-23 | Məsrəf «Ləğv et» card at 390                                     | padding 22px at the sides (1280: 34px)                                                                                   | P:3995, `b-proto-390.txt` PAD          |
| 12  | Y-11 | Maya head «Sezonları idarə et», 1280 / 390                       | 141.5 × 30, 11.5px / 700, padding 7px 11px, rgb(51,65,85)                                                                | P:1577, `b-proto-*.txt` MAYA           |
| 13  | Y-12 | Xərc-izahat kvartal / sort / tip / search (and the app's season) | text rgb(15,23,42) 12.5px; the page's first select («Bağ növü üzrə süz») rgb(51,65,85) 12px unchanged                    | P:1688-1691, `b-proto-*.txt` MAYA      |
| 14  | Y-12 | Gəlir / Ziyan / Göndərmələr filters (shared `FILTER_CONTROL`)    | unchanged                                                                                                                | brief (change at the use)              |

## Tests to write first (`src/test/av3FinanceRecordsMaya.test.tsx`)

1. M-12: a fuel purchase (a mock fuel move + its `ev-fuel-{move}` expense) → detail has «Təsvir» with the scope text,
   the row right after «Status»; a hand-written Yanacaq expense → no «Təsvir» (rows 1-2).
2. M-14: the record detail has one «Bağla» button (the footer), none in the head (row 4).
3. M-15: GS-002 detail: «qismən alınıb», no «Ödənilib», no «QALIQ», no FIFO note (row 5).
4. M-20: transfer drawer before a pick shows «— · qalıq 0 ₼» (row 7).
5. M-22: the movement detail footer «Bağla» has `px-[18px] py-[9px] text-[13.5px]` (row 9; geometry live).
6. M-23: the payment and void cards have `max-lg:px-[22px]` (rows 10-11; geometry live).
7. Y-11: «Sezonları idarə et» has `px-[11px] text-[11.5px] font-bold` (row 12; geometry live).
8. Y-12: the Xərc-izahat kvartal / type selects and the search / sort inputs have `text-ink`, not `text-ink-2` (row 13).

## Build evidence

Tests: `src/test/av3FinanceRecordsMaya.test.tsx`, 7 tests, all 7 seen red before the code
(`scripts/parity/av/out/av3-red.txt`: M-12 missing key, M-14 two «Bağla», M-15 status matcher (see below), M-20 sub not
found, M-22 / M-23 / Y-11 classes), green after (`av3-green.txt`). Not evidence on their own: (a) M-15 was first written
for «qismən alınıb», but GS-002 is OWED in the unit seed; the test was changed to «alınacaq (nisyə)» and not re-run red
before the code (the live run checks the partial state: `av3-before-1280.txt` lines «Ödənilib», «QALIQ», FIFO note →
`av3-after-1280.txt` none); (b) the M-20 matcher was changed to a non-breaking-space-safe one after the red run and not
re-run red (before the code the sub was «—», `av3-before-*.txt`); (c) the M-23 void half was never reached red (the pay
half failed first). The Y-11 icon assertion (14px, `text-brand-600`) was added after the live run found the 13px grey
icon, seen red alone (`av3-red-icon.txt`), then green. Neighbour suites: `finance.test.tsx`, `financeTermF2g2`,
`bg6FixFinanceLimits`, `registryStaffRs1Gaps`, `contractBW8j1`, `contractBW8c4`: 212 passed (`av3-finance-tests.txt`).
Full vitest once (shared `Modal`, mock `finance.ts` changed): 329 files, 5040 passed, 1 failed
(`av3-full-vitest.txt`): `financeIncomeLotTake.test.tsx` «I-1, I-2, I-4, I-6, I-11 …» (6.8 s, while a build and a
commit hook ran beside it); the file alone: 16 passed (`av3-lottake-rerun.txt`); it reads the income drawer's lot hint,
nothing this slice changed. i18n parity ok (`av3-i18n.txt`), typecheck and lint clean (`av3-typecheck.txt`,
`av3-lint.txt`).

Commits: `b7212122` chore(budget); `50b47b55` fix(finance) code + tests (pre-commit verify:fast green,
`av3-commit-code.txt`).

Bundle: app 804.4 KB measured against 804.3 (`av3-bundle.txt`) → `b7212122` chore(budget) 804.5; after the icon fix the
pre-commit bundle check read app 804.5 / 804.5 (passes at the limit; `av3-commit-budget.txt`). Mock 344.4 / 344.4.

Live, prototype 8090 (owner data, Sahib) vs app mock 5173 (sahib@); prototype `b-proto-*.txt`, `av3-proto-1280.txt`,
`av3-proto-390.txt`, `av3-proto-maya.txt`; app before `av3-before-1280.txt` / `-390.txt`, after `av3-after-1280.txt` /
`-390.txt`, `av3-after2-maya.txt` (after the icon fix):

| row  | width | prototype                                                                           | app before                                                           | app after                                                                                                             |
| ---- | ----- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| M-12 | both  | MS-095: «Təsvir» after «Status», before «Qeyd»                                      | no line                                                              | YN-AV3 (fuel move + `ev-fuel-` expense): «Təsvir» after «Status», 13px / 600 rgb(15,23,42); YN-AV4 (no move): no line |
| M-14 | 1280  | head 632 × 45: tile 34 × 34 at 324, title at 367; 0 buttons                         | tile, title 550 wide, × 28 × 28 at 928                               | head 632 × 45: tile 34 × 34 at 324, title at 368 (588 wide); 0 buttons                                                |
| M-14 | 390   | head 302 × 45: tile at 44, title at 87; 0 buttons                                   | × 28 × 28 at 318                                                     | head 302 × 45: tile at 44, title at 88; 0 buttons                                                                     |
| M-15 | both  | 10 sales (no partial one in the owner data): no «Ödənilib» / «QALIQ» / FIFO note    | GS-002 «qismən alınıb»: «Ödənilib 200 ₼», «QALIQ 1 300 ₼», FIFO note | GS-002 «qismən alınıb»: none of the three; its payments box stays (targeted receipt)                                  |
| M-20 | both  | «— · qalıq 0 ₼» 11px / 600 rgb(148,163,184)                                         | «—»                                                                  | «— · qalıq 0 ₼» 11px / 600 rgb(148,163,184); after a pick «Şamaxı Bağı · qalıq 3 000 ₼»                               |
| M-22 | both  | 74.4 × 36, 13.5px / 600, 9px 18px                                                   | 65 × 34, 13px, 8px 14px                                              | 74.4 × 36, 13.5px / 600, 9px 18px: equal                                                                              |
| M-23 | 390   | pay / void card padding 0 22px (inner)                                              | 16px 24px                                                            | 16px 22px (pay head at 42, void head at 42); 1280 unchanged 26px 34px                                                 |
| Y-11 | both  | button 141.5 × 30, 11.5px / 700, 7px 11px; icon 14 × 14 rgb(22,163,74), gap 6       | 145.7 × 31, 12px / 600, 7px 12px; icon 13 grey                       | 141.5 × 30, 11.5px / 700, 7px 11px; icon 14 × 14 rgb(22,163,74), gap 6: equal                                         |
| Y-12 | both  | kvartal / sort / tip / search rgb(15,23,42) 12.5px; first select rgb(51,65,85) 12px | all rgb(51,65,85)                                                    | Sezon / Kvartal / sort / tip / search rgb(15,23,42) 12.5px; first select unchanged                                    |

Other `Modal` callers after the new `closeButton` option (`av3-after-modal-callers.txt`, 1280 / 390): the lot card
(`list`) keeps its × 28 × 28; the party detail (`confirm`) has none, as before.

Residuals (not fixed, reason):

- M-14: the title starts 1px later than the prototype's (368 vs 367; 88 vs 87): the shared `Modal` head gap is 10px,
  the prototype's 9px here; outside these rows (every list / form card would move).
- M-15: the partly collected sale state is not in the owner data; compared with the map and P:16044.
- M-12: the prototype's record text (MS-095) is owner data; the app state is a fuel purchase added to the in-page mock
  db by the probe (the mock seed has no fuel purchase).
- Y-12: the app's Xərc-izahat «Sezon» select (two seasons) has no prototype twin; it takes the row's colour.

Real backend 5180 (`av3-real.txt`, one Sahib login, in-app navigation, no write): Məsrəf fuel record YN-006 (a real
fuel purchase): no × in the head, no «Təsvir» (no `fuelStock` yet, AN-384); sale GS-001 (retro) head without ×, no FIFO
note; pay card 16px 22px at 390 (26px 34px at 1280), void card the same; transfer sub «— · qalıq 0 ₼» 11px / 600;
movement «Bağla» 74.4 × 36, 13.5px / 600, 9px 18px; «Sezonları idarə et» 141.5 × 30, icon 14 × 14 rgb(22,163,74);
Xərc-izahat Kvartal / sort / tip / search rgb(15,23,42) at 1280 and 390.
