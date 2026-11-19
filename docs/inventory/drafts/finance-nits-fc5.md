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
Gate: docs/inventory/gates/finance-fc.md

## Live runs (2026-11-19)

Prototype: the maps' own live checks (2026-11-07 / 2026-11-08, cited per row) plus `fc1-proto` / `fc4-proto` above; no
new FC5 prototype script (every row is a fixed text, a fixed colour or a width the maps measured). App:
`node scripts/parity/s3-fc/fc-app-today.mjs 1280` / `390`, `out/fc-app-today-*.txt`.

- A-1 F-9: Gəlir «Xalis marja 1 665,39 ₼», box #f0fdf4, figure #15803d (`IncomeCards.tsx:103-108`); the mock's Quba margin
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

| row  | input / action                                        | prototype / owner result               | P:line            |
| ---- | ----------------------------------------------------- | -------------------------------------- | ----------------- |
| B-1  | margin −892 286,50                                    | red (OQ-4 a)                           | P:1453, OQ-4 a    |
| B-2  | margin 0                                              | green                                  | P:1453            |
| B-3  | margin 1 665,39                                       | green                                  | P:1453, A-1       |
| B-4  | margin missing (no maya)                              | the app's existing «—» / uncosted note | `IncomeCards.tsx` |
| B-5  | salary dialog «ⓘ necə işləyir» open                   | the full five-clause text              | P:4058            |
| B-6  | salary month = this month, a row ticked               | «Noyabr 2026 hələ bitməyib — …»        | P:17027           |
| B-7  | salary month = a past month                           | no early box                           | P:17027           |
| B-8  | salary month = a future month                         | early box with that month's name       | P:17027           |
| B-9  | void movement with reason «Səhv yazılıb»              | «LƏĞV EDİLİB — Səhv yazılıb»           | P:9391            |
| B-10 | void movement with no reason                          | «LƏĞV EDİLİB»                          | P:9391            |
| B-11 | Maya line detail at 1280 / 960 / 959 / 390            | 880 / 880 / 520 cap / 350              | P:59, P:38        |
| B-12 | Ziyan category Məhsul / Digər                         | journal-only note                      | P:16918           |
| B-13 | Ziyan category Material / Texnika / İnfrastruktur     | no journal-only note                   | P:16918           |
| B-14 | Ziyan tab header                                      | «İxrac», «Yeni»                        | P:16758           |
| B-15 | Ziyan header «Yeni» for Baxış                         | hidden (write only)                    | P:16791           |
| B-16 | Məsrəf / Sərmayə status filters, Sərmayə empty search | per Q376 / Q377 / Q378                 | P:9136, P:10947   |

## Open questions (in `docs/questions/finance-fc.md`)

- Q376 F-6 «təsdiqlənmiş» on Məsrəf; Q377 C-2 «köhnə qeyd (ödəniş izlənmir)» on Sərmayə; Q378 C-3 empty-result text.

## Not verified live

The negative-margin colour in the prototype (owner data margin −892 286,50 ₼ green: audit 2026-11-03 measurement, not
re-opened today); the salary dialog for a past or future month in the prototype; a void movement with no reason in
either app.
