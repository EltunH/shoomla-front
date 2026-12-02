# Inventory: finance - text, colour and width nits of the finance tabs (group FC, slice FC5, audit group D + F-9, D-18)

Status: draft
Scope: group FC, slice FC5: F-9 (`docs/AUDIT_2026-11-03.md:335`), F-13 (`:454`), F-14 (`:455`), F-6 (`:450`), C-2
(`:476`), C-3 (`:477`), M-21 (`:468`), Y-6 (`:472`), F2-03 (`:483`), F2-09 (`:489`), and the docs row D-18 (`:346`).
Not here: M-17 (materials, bulk-price meta «{farm} anbarı», `docs/OWNER_QUESTIONS_2026-11-03.md:446`): it belongs to
the Materials map (`wiki/prototype/Materials Stock Dialogs Logic.md`) and to A4 candidate 3 slice LF4
(`docs/inventory/drafts/A4-open-2026-11-19.md` §6), and its place figure needs a materials mock change; left for LF4.
Owner answers: F-9 OQ-4 a «for F-9 show a negative margin in red» (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, `:219`);
D-18 «fix the wiki text» (`:454`). The others are group D nits (audit «COPY»: follow the prototype) unless a question
below says otherwise.
Maps: `wiki/prototype/Finance Income Logic.md` (margin card), `Finance Salary Logic.md:56-57`, `Finance Expenses Logic.md`
§5 (`:91-96`), `Finance Investment Logic.md` §3-§4 (`:48-68`), `Finance Cashbook Logic.md:93`, `Finance Maya Explain
Logic.md` §5 (`:103-104`), `Finance Ziyan Dialogs Logic.md:79`, `Finance Ziyan Logic.md` §8 (`:178-179`). Prototype
lines re-read 2026-11-19 (two map lines are off by one against the file: salary info is P:4058, map says P:4059; the
early text is P:17027, map says P:17026).
Gate: docs/inventory/gates/bg6-finance.md

## Live runs (2026-11-19)

Prototype: the maps' own live checks (2026-11-07 / 2026-11-08, cited per row) plus `fc1-proto` / `fc4-proto` above; no
new FC5 prototype script (every row is a fixed text, a fixed colour or a width the maps measured). App:
`node scripts/parity/s3-fc/fc-app-today.mjs 1280` / `390`, `out/fc-app-today-*.txt`.

- A-1 F-9: Gəlir «Xalis marja 1 665,39 ₼» (1 976,54 ₼ after seed 78e37adc, gate BG6 G-16), box #f0fdf4, figure #15803d (`IncomeCards.tsx:103-108`); the mock's Quba margin
  is positive, so the negative state is not reachable today.
- A-2 F-13 / F-14: salary dialog «Noyabr 2026 maaşları», early box «Bu ay hələ bitməyib — …» (`SalaryDialog.tsx:279-282`,
  az `finance.salary.early` `az.json:4094`); info `az.json:4092`.
- A-3 F-6: Məsrəf status options «Status — hamısı, veriləcək, qismən, ödənilib, ləğv, köhnə qeyd» (`RecordFilterBar.tsx:8`).
- A-4 C-2: Sərmayə options «… ləğv, köhnə qeyd (ödəniş izlənmir)» (`CapexView.tsx:38-39`).
- A-5 C-3: Sərmayə search «zzzzqq» → «Bu filtrə uyğun qeyd yoxdur» (`CapexView.tsx:106-110`); the same key on Məsrəf and
  Gəlir (`ExpenseTable.tsx:70`, `IncomeView.tsx:217`).
- A-6 Y-6: Maya line detail «MS-030 · Əmək (avto — iş haqqı)» 520 × 498 at 1280 (350 × 551 at 390) (`MayaExplain.tsx:538`
  `width="large"` = `max-w-[520px]`, `src/shared/ui/Modal.tsx:17`).
- A-7 F2-09: Ziyan header «İxrac», «Yeni qeyd» (`FinanceView.tsx:45`, az `finance.writeOffForm.new` `az.json:3524`).
- A-8 F2-03: the journal-only note shows for Texnika, İnfrastruktur, Məhsul and Digər (`WriteOffRecordDialog.tsx:444-448`).
- A-9 M-21: a void movement with a reason «LƏĞV EDİLİB — Səhv yazılıb»; a null reason renders «LƏĞV EDİLİB — »
  (`MovementDialog.tsx:72`, az `finance.movement.void` `az.json:3255`; code read, no null-reason row in the mock).

## Elements

| id   | element                                                                                                                                                                                                                              | prototype                                                       | status | ref                                                              | plan / app today                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| N-1  | F-9 «Xalis marja» negative: red (owner OQ-4 a); zero and positive stay green #15803d on #f0fdf4 / #dcfce7                                                                                                                            | P:1453 (always green), OQ-4 a                                   | built  | src/features/finance/components/IncomeCards.tsx:103-108          | change: margin < 0 → figure and label `text-danger`, box danger tint / border (builder decision, owner said «red»)                        |
| N-2  | F-9 seed: a farm whose sales margin is negative                                                                                                                                                                                      | audit «−892 286,50 ₼» (owner data)                              | built  | src/mocks/handlers/finance.ts:4331                               | mock seed change (a farm or season with cost above sales) so `income-summary` answers a negative margin (Definition of done 5)            |
| N-3  | F-13 salary info: «Maaş işçinin öz bağının kassasına bağlıdır: … Məbləği yalnız bu ay üçün dəyişə bilərsiniz — kart dəyişmir, səbəb məcburidir. Eyni ay ikinci dəfə hesablanmır. Ümumi bağ xərcidir — mayaya çəki payı ilə bölünür.» | P:4058                                                          | built  | src/features/finance/components/SalaryDialog.tsx:276             | text change (az + en): «— kart dəyişmir, səbəb məcburidir.» + the last two sentences; backend facts hold (`3.08-finance.md:61` dedup 409) |
| N-4  | F-14 early box: «{Ay YYYY} hələ bitməyib — maaşı əvvəlcədən yazırsınız. Səbəb məcburidir (məs. …).» (the dialog's month, e.g. «Noyabr 2026»)                                                                                         | P:17027, map live `Finance Salary Logic.md:115`                 | built  | src/features/finance/components/SalaryDialog.tsx:282             | text change: month name instead of «Bu ay» (the dialog title already has it)                                                              |
| N-5  | F-6 Məsrəf status list «veriləcək, qismən, ödənilib, təsdiqlənmiş, ləğv, köhnə qeyd» («təsdiqlənmiş» matches demo rows only)                                                                                                         | P:9136                                                          | built  | src/features/finance/components/RecordFilterBar.tsx:8            | Q376                                                                                                                                      |
| N-6  | C-2 Sərmayə list «veriləcək, qismən, ödənilib, ləğv» + «köhnə qeyd (ödəniş izlənmir)» (value `təsdiqlənmiş`) only when a row has no status chip (demo rows)                                                                          | P:10947                                                         | built  | src/features/finance/components/CapexView.tsx:38-39              | Q377                                                                                                                                      |
| N-7  | C-3 Sərmayə table: no empty-result text (head only); Gəlir has none either (`Finance Income Logic.md:146`)                                                                                                                           | P:3209-3227                                                     | built  | src/features/finance/components/CapexView.tsx:106-110            | Q378                                                                                                                                      |
| N-8  | M-21 movement detail «Status» «LƏĞV EDİLİB» + « — {reason}» only when a reason exists                                                                                                                                                | P:9391                                                          | built  | src/features/finance/components/MovementDialog.tsx:72            | change: no « — » without a reason (two keys or a conditional)                                                                             |
| N-9  | Y-6 Maya line detail: inline `max-width:520px`, ≥ 5 children → 880 wide at ≥ 960 px; 350 at 390                                                                                                                                      | P:3237-3258, P:59, map `:103-104`                               | built  | src/features/finance/components/MayaExplain.tsx:538              | change: `grows` (880 from 960 px), as the record detail (`ExpenseDetailDialog.tsx:37-39`)                                                 |
| N-10 | F2-03 journal-only note only for Məhsul and Digər (`zyNotMat` = not material, not Texnika, not İnfrastruktur)                                                                                                                        | P:6755-6757, P:16918                                            | built  | src/features/finance/components/WriteOffRecordDialog.tsx:444-448 | change: `!isMaterial && !isMachinery && category !== 'INFRASTRUCTURE'`                                                                    |
| N-11 | F2-09 Ziyan header button «Yeni» (`actionMap.maliyye` has no ziyan → fallback «Yeni»); the empty text keeps «+ Yeni qeyd»                                                                                                            | P:8684, P:16758, P:13776, map live `Finance Ziyan Logic.md:218` | built  | src/features/finance/components/FinanceView.tsx:45               | change: a header key «Yeni»; `writeOffForm.new` stays where other texts use it; update the five tests that click it                       |
| N-12 | D-18 wiki: «no demo lots in the prototype (`s.userLots`)» is wrong (owner data: 10 lots, LT-008 / LT-007 / LT-001 on Quba, W-1 of FC4)                                                                                               | live `out/fc4-proto-1280-all.txt`                               | n-a    | docs row: wiki/modules/Finance.md:254 (and `wiki/log.md:458`)    | docs-only fix in the wiki ingest of the group; not a UI element                                                                           |

## Behaviour table (tests red first)

| row  | input / action                                            | prototype / owner result                         | P:line            |
| ---- | --------------------------------------------------------- | ------------------------------------------------ | ----------------- |
| B-1  | margin −892 286,50                                        | red (OQ-4 a)                                     | P:1453, OQ-4 a    |
| B-2  | margin 0                                                  | green                                            | P:1453            |
| B-3  | margin 1 976,54 (was 1 665,39 before seed 78e37adc)       | green                                            | P:1453, A-1       |
| B-4  | margin missing (no maya)                                  | the app's existing «—» / uncosted note           | `IncomeCards.tsx` |
| B-5  | salary dialog «ⓘ necə işləyir» open                       | the full five-clause text                        | P:4058            |
| B-6  | salary month = this month, a row ticked                   | «Noyabr 2026 hələ bitməyib — …»                  | P:17027           |
| B-7  | salary month = a past month                               | no early box                                     | P:17027           |
| B-8  | salary month = a future month                             | early box with that month's name                 | P:17027           |
| B-9  | void movement with reason «Səhv yazılıb»                  | «LƏĞV EDİLİB — Səhv yazılıb»                     | P:9391            |
| B-10 | void movement with no reason                              | «LƏĞV EDİLİB»                                    | P:9391            |
| B-11 | Maya line detail at 1280 / 960 / 959 / 390                | 880 / 880 / 520 cap / 350                        | P:59, P:38        |
| B-12 | Ziyan category Məhsul / Digər                             | journal-only note                                | P:16918           |
| B-13 | Ziyan category Material / Texnika / İnfrastruktur         | no journal-only note                             | P:16918           |
| B-14 | Ziyan tab header                                          | «İxrac», «Yeni»                                  | P:16758           |
| B-15 | Ziyan header «Yeni» for Baxış                             | hidden (write only)                              | P:16791           |
| B-16 | Məsrəf / Sərmayə status filters, Sərmayə empty search     | per Q376 / Q377 / Q378                           | P:9136, P:10947   |
| B-17 | «Maaş hesabla» modal at 1280 / 960 / 959 / 390 (BG6 G-35) | 880 / 880 / 640 / full width (gate live 880×765) | P:4050, P:59      |

## Open questions (in `docs/questions/finance-fc.md`)

- Q376 F-6 «təsdiqlənmiş» on Məsrəf; Q377 C-2 «köhnə qeyd (ödəniş izlənmir)» on Sərmayə; Q378 C-3 empty-result text.

## Not verified live

The negative-margin colour in the prototype (owner data margin −892 286,50 ₼ green: audit 2026-11-03 measurement, not
re-opened today); the salary dialog for a past or future month in the prototype; a void movement with no reason in
either app.

## Build (2026-11-19, commit 5521bf8; docs in the group's docs commit)

Final status per element row: built 11 (N-1 .. N-11), n-a 1 (N-12, docs), api-need 0, coming-soon 0, deferred 0.

| id   | final | note                                                                                                                                                                                                                         |
| ---- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N-1  | built | `IncomeCards.tsx`: margin < 0 → box `border-danger-border bg-danger-tint`, label and figure `text-danger`; 0, positive and «—» stay green                                                                                    |
| N-2  | built | no seed change: the backend's margin goes negative once the cost of the sold weight passes the sales; reachable by a write (live: a Fuji sale 100 000 kq × 0,01 ₼ → «−36 228,61 ₼»; test: a 50 000 ₼ Golden-targeted Məsrəf) |
| N-3  | built | `finance.salary.info` = P:4058 text (az; en the same sense)                                                                                                                                                                  |
| N-4  | built | `finance.salary.early` «{{month}} {{year}} hələ bitməyib — …» with the dialog month (P:17027)                                                                                                                                |
| N-5  | built | as built, no «təsdiqlənmiş» (owner Q376 a)                                                                                                                                                                                   |
| N-6  | built | as built, «köhnə qeyd (ödəniş izlənmir)» always (Q377 a)                                                                                                                                                                     |
| N-7  | built | as built, «Bu filtrə uyğun qeyd yoxdur» on the three tables (Q378 a)                                                                                                                                                         |
| N-8  | built | `MovementDialog.tsx`: `finance.movement.voidNoReason` «LƏĞV EDİLİB» without a reason                                                                                                                                         |
| N-9  | built | `MayaExplain.tsx` line detail `grows`: 880 at 1280 and 960, 520 at 959, 350 at 390 (live)                                                                                                                                    |
| N-10 | built | `WriteOffRecordDialog.tsx`: note only when not Material, Texnika, İnfrastruktur                                                                                                                                              |
| N-11 | built | `FinanceView.tsx` header key `finance.tabs.write-offs.action` «Yeni» / «New»; `writeOffForm.new` (now unused) removed from az / en, five tests click the header key                                                          |
| N-12 | n-a   | `wiki/modules/Finance.md:254` rewritten from a live prototype run (`out/fc5-proto-1280-lots.txt`: Quba LT-008, LT-007, LT-001 «3 t / 1,3 t»; «Bütün bağlar» up to LT-010); `wiki/log.md:458` stays (append-only log)         |

Map P:lines fixed: `wiki/prototype/Finance Salary Logic.md` info P:4059 → P:4058, early box P:4060 → P:4059 and
P:17026 → P:17027, values P:17026 → P:17026-17027. Seen but not fixed (not in this draft's list, checked by `sed` on
2026-11-19): the same map's card P:4051 (file P:4050), month P:4055 (P:4054), close P:4056 (P:4055) and persons
P:4095-4100 (file P:4091-…) look shifted too; a map lint should re-read that table.

Tests (seen red first): `src/test/financeNitsFc5.test.tsx` 11 tests. Red: B-1 `toHaveClass("border-danger-border
bg-danger-tint")`, B-5 info text not found, B-6 «Noyabr 2026 hələ bitməyib — …» not found, B-10 «LƏĞV EDİLİB» not found,
B-11 `expected '… max-w-[520px]' to contain 'lg:w-[min(880px,92vw)]'`, B-14 no button «Yeni», B-12 `expected <p …> to be
null` (re-seen red with the old condition put back). Green from the start (guards of unchanged behaviour): B-2 .. B-4,
B-9, B-15, B-16.

Live (`node scripts/parity/s3-fc/fc5-app.mjs {1280|390|960|959}`, `scripts/parity/s3-fc/out/fc5-app-*.txt`): margin
«1 665,39 ₼» rgb(240,253,244) / rgb(21,128,61), after the loss sale «−36 228,61 ₼» rgb(254,242,242) / rgb(220,38,38)
(after seed 78e37adc the gate BG6 measured «1 976,54 ₼» and «−26 193,96 ₼», G-16);
info and early texts as above, past month no box; line detail 880 × 483 (1280, 960), 520 × 478 (959), 350 × 551 (390);
Ziyan header «İxrac», «Yeni»; note on PRODUCE / OTHER only; Baxış no «Yeni»; status lists unchanged.

Left: none in the rows. Not verified live: a void movement with no reason (the app's void needs a reason of 3+ chars,
so only legacy or backend data has none; covered by the test); the prototype's negative-margin colour (audit
measurement only).
