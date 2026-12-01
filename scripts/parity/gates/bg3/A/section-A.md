# Gate BG3 round 1 - checker A section draft (LF1, LF2, land-detail-cells)

Start: Tue Dec 1 21:36:44 AST 2026
End: Tue Dec 1 22:14 AST 2026 (wall time about 38 min, of it about 20 min waiting for the shared browser lock)

Scripts (all browsers through `scripts/parity/gates/bg3/lock.mjs`): `scripts/parity/gates/bg3/A/A-lf1-app.mjs`,
`A-lf1-proto.mjs`, `A-lf2-app.mjs`, `A-lf2-proto.mjs`, `A-cells-app.mjs`, `A-cells-proto.mjs`, `A-extra-app.mjs`.
Outputs: `scripts/parity/gates/bg3/A/out/` (file per script and width). Prototype: `sources/agri FMS.dc.html` with
`agri-data-2026-11-03.json` (the prototype file is unchanged since `4111b596`, 2026-11-03). App: MSW mock on 5173.

## 1. land-term-toggle-lf1.md

Checked: P:34 (`.agri-ghost:hover`), P:486-495, P:7572-7585, P:8823-8843, P:10830; app `/orchards`, `/orchards/f1k1`,
`/plantings`, `/field-work`, `/registry/config`; 1280 and 390; roles sahib@, menecer@, muhasib@, aqronom@, baxis@,
operator@, yeni@ (empty orchard), «Bütün bağlar»; prototype Sahib, qa-baxis@qa.az, «Test», «Bütün bağlar». Out files
`A-lf1-app-1280.txt`, `A-lf1-app-390.txt`, `A-lf1-proto-1280.txt`, `A-lf1-proto-390.txt`, `A-extra-app-1280.txt` (T-1).
Code `src/features/land/components/TermToggle.tsx`, `LandView.tsx:45`, `src/features/registry/permissions.ts:29`,
`src/test/landTermToggleLf1.test.tsx`.
Result: fail

Holds (measured): the row is equal on both sides at 1280 (984x26 at x 266, justify end, gap 8, mb 10) and 390 (362x26
at x 14); label 10.5px / 700 rgb(148,163,184), letter-spacing 0.315px; buttons 78x26 «Kvartal» / 82x26 «Seksiya»,
11.5px / 700 rgb(51,65,85), padding 5px 10px, white, border rgb(226,232,240), radius 8, icon 11 px rgb(148,163,184),
title «Bölgənizdə fərqli deyilirsə — dəyişin» (T-1 .. T-5, T-19). Also on the empty orchard (yeni@: «Kvartal / Seksiya»
buttons; prototype «Test» shows the row). B-1 «Kvartal» → «Parsel», one PATCH, toast «Yadda saxlanıldı», every land
text renames (subtitle, «Parsel əlavə et», KPI, header «PARSEL», summaries, row labels); B-2 back to «Kvartal»; B-3
double click = one PATCH (`patches 1`), both buttons disabled + `aria-busy` + spinner while it runs; B-4 «Seksiya» →
«Blok»; B-5 a custom «Sahə» typed in Tənzimləmələr shows on the land button and in every text («4 sahə · …»); B-6 a click
on «Sahə» → «Kvartal»; B-7 a blank name → base «Kvartal»; B-8 no toggle on the detail; readers after the toggle
(Əkmələr «4 parsel», «Parsel siyahısı»; Sahə işləri «Parsel: hamısı», header «PARSEL»; Tənzimləmələr chips) follow;
B-10 «Bütün bağlar» shows «Bağ seçin — hər bağın öz dəyəri» (Q392 a); B-11 Baxış / Mühasib / Aqronom see the two names
as text; B-12 Operator has no land module (lands on «Sahə işləri»); no page scroll (1280 / 390). Prototype: click →
«Parsel» + toast; qa-baxis click → «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», labels unchanged.
B-9 (per orchard): my run is not conclusive because Şamaxı is seeded «Parsel / Blok» (`src/mocks/fixtures.ts:268-269`);
Quba kept its own value after the orchard switch, and the per-orchard read is `useFarmSettingsQuery(farmId)`
(`TermToggle.tsx:28`, `useTerm.ts:21`) with test «B-9: a toggle on Quba leaves Şamaxı its own…» - accepted on code +
test, not re-proven live.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-1 | risk | Stale rows contradict the app: build rows T-15 / T-16 say the toggle follows `landPermissions` (writers Sahib **and Menecer**) and «Not verified» says «closed in the build: `lf1-app-1280.txt` B-11 menecer (two live buttons)». Today the toggle reads `canWriteSettings` (Sahib only, Q340 b, BW4 `e750c820`): menecer@ sees the two names as plain text, no buttons, at 1280 and 390. The behaviour is the owner's answer (and test «Menecer reads the names as text by default (Q340 b, BW4)»), only the inventory is wrong; header line 21 already says «the toggle reads `canWriteSettings`», so the file contradicts itself. Fix: T-15 «a non-writer (`canWriteSettings` false: Menecer, Mühasib, Baxış, Aqronom; archived farm)», T-16 writers «Sahib (Q340 b)», «Not verified» Manager line rewritten. | P:7579-7585 (only a view-level role is refused; a Menecer would write) | `TermToggle.tsx:60`, `registry/permissions.ts:29`; `A-lf1-app-1280.txt` / `-390.txt` «B-11 menecer@shoomla.az»: `SPAN Kvartal`, `SPAN Seksiya` |
| A-2 | nit | Hover state missing on the buttons: the prototype buttons are `agri-ghost` with `:hover{filter:brightness(0.955)}`; live hover gives `filter brightness(0.955)` in the prototype and `filter none` in the app. The inventory T-3 row has no hover line. | P:34, P:492-493; `A-lf1-proto-1280.txt` / `-390.txt` «P-0 hover l2» | `TermToggle.tsx:76` (no `hover:` class; the app uses `hover:brightness-[0.955]` elsewhere, e.g. `SidebarNav.tsx:153`); `A-lf1-app-1280.txt` «B-0 hover l2» |
| A-3 | nit | Owner answers recorded as open / pending: header «Open: Q392, Q393 (`docs/questions/leftovers-lf.md`)» and «Build … Q392 a, Q393 a (owner answers pending)». Answered: Q392 a (`docs/questions/open-2026-11-23.md:94` «Cavab:a»), Q393 a (`docs/questions/OPEN-2026-11-19.md:1746`), equal to the build. | - | inventory lines 23, 91; T-14, T-15 status cells «Q392 (open)», «Q393 (open)» |
| A-4 | nit | Stale line refs in the `ref` column: T-1 `LandView.tsx:43` (now :45), T-2 `TermToggle.tsx:12` (label now :89-92), T-3 / T-4 `:18-25` (buttons now :68-85), T-6 `:9` (`useTerm` now :27), T-12 `SettingsView.tsx:197-223` (term row now `termRow` ~:216-240), T-9 / T-17 `SettingControls.tsx:298` / `:285` (now :299 / :286). | - | files as cited |

## 2. land-live-trees-lf2.md

Checked: P:759-851, P:10680, P:10854-10900 (live list and detail, Quba Bağı); app `/orchards` (Quba, Şamaxı, «Bütün
bağlar»), `/orchards/f1k1`, `f1k2`, `f1k3`, `f1k4`, `f2k3`, `f2k4`; a loss voided on the f1k1 row card (B-10); 1280 and
390; roles sahib@, aqronom@, baxis@, muhasib@, yeni@ (empty), sezon@, teskilat@. Out files `A-lf2-app-1280.txt`,
`A-lf2-app-390.txt`, `A-lf2-proto-1280.txt`, `A-lf2-proto-390.txt`. Code `LandKpis.tsx:63-67`, `ParcelTable.tsx:115-122`,
`:24`, `OrchardSummary.tsx:37`, `ParcelCardList.tsx:44-50`, `ParcelAttributes.tsx:228-235`; i18n parity
`npm run i18n:check` «en: ok (4553 keys)».
Result: pass

Holds (measured): KPI label «Ümumi ağac» 11.5px / 500 rgb(100,116,139) on both sides (L-1); value = live trees (Quba
mock 15 446; prototype 18 262 on the owner data). Ledger header «AĞAC» 10.5px / 700 rgb(148,163,184), right-aligned
(prototype `text-align right`; app `flex justify-end`, `ParcelTable.tsx:24`), no title (L-3, L-4). Ledger cell 13px / 700
rgb(21,128,61) right on both sides (L-5); the app adds «tutum ≈5 880» 10.5px / 600 rgb(148,163,184) under the number only
when `isBelowCapacity` (f1k1 5 710 / 5 880; Şamaxı 1 350 / 1 800, 0 / 800), cell 84x30, row 53 = prototype row 982x53
(Q394 b, Q402 a). Summaries carry the live figure («4 kvartal · 11,1 ha · 15 446 ağac», groups «3 kvartal · 9,7 ha ·
14 526 ağac», «1 kvartal · 1,4 ha · 920 ağac»; L-6, L-7). Phone cards 362x107 on both sides, chip «5 710 ağac» 11.5px /
700 rgb(21,128,61) = prototype «5 925 ağac» 11.5px / 700 rgb(21,128,61); the grey «tutum ≈5 880» chip only on the
below-capacity card (L-8). Detail «Ölçü»: full f1k2 «4,0 ha · 6 000 ağac · 60 cərgə», partial f1k1 «3,9 ha · 5 710
ağac · tutum ≈5 880 · 84 cərgə», unplanted f2k4 «0,6 ha · 0 ağac · tutum ≈800 · 20 cərgə» (prototype «0,1 ha · 580
ağac · tutum ≈665 · 4 cərgə», «3,9 ha · 5 925 ağac · 84 cərgə»; L-9 .. L-11). B-10: voiding the 150 Fuji loss on f1k1
moves the detail to «5 860 ağac» without capacity, the KPI and the summary to 15 596, the row loses «tutum». B-7 yeni@
KPI «0». B-8 «Bütün bağlar» sections per orchard, KPI 42 018 after the void. B-12 Aqronom, Baxış, Mühasib see the same
figures. sezon@ / teskilat@: «0 ağac» groups shown as «0», never «—». No page scroll at 1280 / 390.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-5 | nit | Owner answers recorded as open / pending: header «Open: Q394», build «Q394 b (owner answer pending)»; Q394 b is answered (`docs/questions/open-2026-11-23.md:116` «Cavab:b»), Q402 a and Q403 a too (`MORNING_QUESTIONS.md:1786`, `:1795`, owner 2026-11-30). Equal to the build. | - | inventory lines 6, 21, 77; L-3, L-15 status «Q394 (open)» |
| A-6 | nit | Stale «now» refs in the draft table: L-1 `LandKpis.tsx:52` (now :65), L-5 `ParcelTable.tsx:111` (now :116-122), L-8 `ParcelCardList.tsx:42` (now :44-50), L-9 `ParcelAttributes.tsx:205` (now :228-235). The build table names the files without lines. | - | files as cited |

Not verified: the KPI value font (20px / 700, L-2) was not measured on either side today; L-13 (archived kvartals left out)
only by the test `landLiveTreesLf2` L-13; B-10 on the prototype side (no loss written there, as the inventory says).

## 3. land-detail-cells.md

The file says in its header that it was split on 2026-11-14 into `land-detail-cells-b15a.md` .. `-b15d.md`, which
replace it; those were gated in `docs/inventory/gates/land-b14d-b15.md` (round 2 «Result: fail») and closed in
`land-b14d-b15.closeout.md` («Result: closed»). Since then `ParcelAttributes.tsx` changed in LF2 (`ccdb5755`), BW8e1
(`b21ca7fe`), BW8e2 (`fd07e009`, lease on the backend contract), FX2 (`ab3ae823`) and IR1 (`da9f65e5`, the irrigation
page), so every row was re-run on today's app.

Checked: P:545-564, P:584-600, P:611-634, P:10680-10746 (prototype live: Quba «Alma bağı · 1-ci / 2-ci / 4-cü
kvartal», QA-SEZON «Alma bağı · 2-ci kvartal», timeline of Quba 1-ci, qa-baxis@qa.az); app `/orchards/f1k1`, `f1k2`,
`f1k3`, `f1k4`, `f2k1`, `f2k3`, `f2k4`, «Bütün bağlar» f1k1, the «Bu sezon su» link; 1280 and 390; roles sahib@,
menecer@, baxis@, muhasib@, aqronom@. Out files `A-cells-app-1280.txt`, `A-cells-app-390.txt`, `A-cells-proto-1280.txt`,
`A-extra-app-1280.txt`.
Result: pass

Holds (measured): grid 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16 (390: 324 at 33,318, 154 / 154) on both
sides; label 11px / 400 rgb(148,163,184), value 13px / 600 rgb(15,23,42) mt 2. Cell order Sortlar, Ölçü, Seksiya,
Aralıq, Sıxlıq · bar ili, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], [Su mənbəyi], [Bu sezon su], Suvarma, Yaradan
on both sides (I-1). B-1 f1k1 «~1 515 ağac/ha · bar ili: 2020», «Yaradan —»; B-2 f2k4 «~1 250 ağac/ha · bar ili: əkmə
yoxdur»; B-6 f1k1 «Göl №1, Göl №2», f1k3 «Göl №2», f2k1 no cell; B-7 f1k2 «4 saat | 1 suvarma · sezon 01.01.2026-dən»,
f1k3 «2,5 saat»; link 188x31 (390: 154x45), hours 13px / 600 rgb(3,105,161), sub 11px / 400 rgb(100,116,139), title
«Göllər bölməsinə keç» = prototype; B-9 the link opens `/irrigation?tab=journal` («Suvarma & Göllər», tabs «Suvarma
qrafiki / Jurnal / Göllər»; the tab is read from `?tab=` at `IrrigationView.tsx:24`); Mühasib gets text, no link
(Q115 b), Sahib / Menecer / Baxış / Aqronom the link. B-10 f1k2 «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik ·
müqavilə: 1 Mart 2021 → 1 Mart 2031»; B-11 f2k1 «(müqavilə 5,6 ha)» with the warning 215x124 (390: 154x178) 12px / 400
rgb(146,64,14) on rgb(255,251,235), border rgb(253,230,138), radius 8, padding 7px 10px, mt 6, line 18px = prototype
QA-SEZON 2-ci. B-19 .. B-23 «Sahədəki materiallar · 4 qeyd» 445x40 (390: 324x40), closed first, 13px / 700
rgb(51,65,85), caret 180deg open, the hint text, rows 445x55 (390: 324x95) with «Anbara qaytar» 109x36 and «Yararsız»
73x36 in the prototype colours; a head double click leaves it open. B-24 .. B-28 return dialog 430x371 (390: 350x372),
«» and «0» no red line, «-5» → «5», «99999» → «Maksimumdan çoxdur — 8 400 metr-dən artıq qaytarıla bilməz.», Escape and
outside click keep it open, «İmtina» closes, reopen prefills 8 400, a double click on the confirm writes once (toast
«Anbara qaytarıldı — 5 metr yenidən istifadəyə hazırdır», 8 400 → 8 395, still «4 qeyd»). B-33 .. B-36 loss dialog
«Yararsız — ziyan, yoxsa maya?», «Tam miqdarın dəyəri (FIFO): 2 400 ₼ — …» on Tros, confirm «Seçin» rgb(203,213,225)
not-allowed, its click → «Seçin: ziyan, yoxsa maya.»; «Ziyan» on → «Ziyan yaz» rgb(180,83,9). B-40 .. B-48 «Tarixçə | 16
hadisə · struktur, əkmə, itki, sahə işləri, yığım», chips «Hamısı · 16 / Sahə işləri · 8 / Əkmə & itki · 5 / Struktur ·
3» 36 high, 15 rows newest first with dots (#7c3aed field work, #d97706 harvest, #dc2626 loss, #16a34a planting),
«Daha çox göstər (1 qalıb)» 445x44 (390: 324x44) → 16; a chip double click keeps it on; the next kvartal (f1k3, SPA)
opens with the timeline open and «Əkmə & itki» kept (Q116 a); B-46 f2k3 «Sahə işləri · 0» → «Bu süzgəcdə hadisə
yoxdur.» 12px rgb(148,163,184) padding 6px 0. B-18 / B-31 / B-53 Baxış, Mühasib, Aqronom and «Bütün bağlar»: every
cell, the list without buttons (rows 445x49), the timeline. No page scroll anywhere (1280 / 390).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-7 | nit | Rows as written that are false today and are NOT among the header's seven corrections (the split files carry the right text): I-7 / B-9 «to build, Q115 default a … placeholder page today» (owner answered Q115 **b**, `MORNING_QUESTIONS.md:1181`; built: link only for roles with the irrigation module, to `/irrigation?tab=journal`, now a real page); I-15 «the mock refuses a non-orphan today (409)» (a non-orphan return works live: Məftil 8 400 → 8 395); «Open owner questions» Q115 / Q116 «New» (answered 2026-11-14: b / a) and «Q102 (open, default a)» (answered a, `MORNING_QUESTIONS.md:1042`, and it is the empty-card question; OQ-25 a is the rule that covers the buttons); «Observed, out of range» «Ölçü … app «3,9 ha · tutum 5 880 ağac»» (since LF2 «3,9 ha · 5 710 ağac · tutum ≈5 880 · 84 cərgə»). Superseded by `land-detail-cells-b15a.md` / `-b15b.md` and LF2; the parent is kept only as history, so nit (a pointer «superseded, see b15a..d» on these rows would stop a misread). | P:10701 | `ParcelAttributes.tsx:153-158`; `A-extra-app-1280.txt` Q115 rows; `A-cells-app-1280.txt` «M after return», «C f1k1» |
| A-8 | nit | Rows corrected only by the header note, still wrong in the table as written: I-2 «density digits without a thousands space» (app «~1 515», «~3 333»; header (5)); I-39 and every «Aqronom is sent to the list» row (Aqronom stays on `/orchards/f1k1` and reads every cell, list and timeline; header (4), LND-27); B-20 seed rows «cərgə 1–84» (live «8 400 metr · bütün kvartal», «1 200 metr · bütün kvartal»; header (1)). Listed so the gate report names them; no action beyond A-7's pointer. | P:10683, live «~1515», «~5682» | `A-cells-app-1280.txt` «C f1k1», «R aqronom@shoomla.az url: /orchards/f1k1», «M open» |

Not verified: the 2 % edge of the warning, a decimal fee «120,5», density «—», a locked-period loss and the paging of 31
events are test-only rows (as the split files say), not re-run live; the Jurnal tab's active colour after the link was
not measured (the tab param is read in code).

## Withdrawn

- LF1: Menecer reads the names as text while the prototype would let a Menecer write (P:7579-7585) - owner Q340 b
  (`docs/questions/registry-staff-settings-rs.md:733`, BW4 `e750c820`); only the doc is wrong (A-1).
- LF1: «Bütün bağlar» shows a text in place of the prototype's writable buttons - Q392 a (`open-2026-11-23.md:94`).
- LF1: view roles get text, not the prototype's button + refusal toast - Q393 a (`OPEN-2026-11-19.md:1746`), OQ-25 a.
- LF1: the term is per orchard, the prototype's is one value for the user - N5 a (`MORNING_QUESTIONS.md:85`).
- LF2: «tutum ≈N» in the ledger row and the phone card (prototype: detail only) - Q394 b, Q402 a (second line).
- LF2: KPI «Ümumi ağac» replaces Q119 a «Ağac (tutum)» - Q403 a.
- Cells: «~1 515», «Cərgə 2,2 m», «120 ₼» az-AZ number format where the prototype prints «~1515», «2.2» - header
  correction (5), `wiki/overview/Code Conventions.md:249`; «Aralıq» is out of this inventory's range.
- Cells: «Seksiya bölgüsü yoxdur · 300 m» where the prototype says «Seksiyasız · 300 m» (QA-SEZON 2-ci, Quba 2-ci) - not
  in this inventory's rows; the term texts are F1 / Q128 (`docs/inventory/land-term-list-f1a2.md`, gate `followups-f1`).
- Cells: field-material buttons hidden for view roles and under «Bütün bağlar» (the prototype shows them and refuses)
  - OQ-25 a (`docs/OWNER_QUESTIONS_2026-11-03.md:46`), OQ-2 c.
- Cells: «Bu sezon su» plain text for Mühasib - Q115 b.
- Cells: the loss dialog is 880x453 (390: 350x542) against the prototype's 880x430 / 350x519 - listed nit G-8 of
  `land-b14d-b15` (height follows the text).
- Cells: no «Yadda saxlanıldı» toast before the loss toasts (P:10261) - I-22 n-a, B9b gate G-11 decision.

## Owner questions

None new. Every deviation found maps onto an existing answer (list above).
