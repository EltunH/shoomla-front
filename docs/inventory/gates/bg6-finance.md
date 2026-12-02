# Gate: bg6-finance (group gate BG6, round 1)

Date: 2026-12-02
Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`
(Sahib, Quba Bağı; Operator kamran@ for the export money rule), 1280 (and 390 for the FC1 box, FC5 nits); app
http://localhost:5173 `/finance?tab=income|opex|cash|cost-price|capex|shipments|storage-lots|write-offs` with every
drawer, dialog and card the rows name, plus `/materials` › Tara, `/plantings` › Sezonlar, `/orchards`, `/field-work`,
Reyestr › İşçilər / Müştərilər / Sistem girişi & Rollar (role editor), widths 1280 / 390, roles sahib, muhasib,
menecer, aqronom, operator, baxis, sezonbaxis, teskilat, bos, yeni, and «Bütün bağlar» as sahib, muhasib, teskilat,
bos. Contract `api/openapi.json` request bodies (`out/E-oa-bodies.txt`). Scripts `scripts/parity/gates/bg6/` (prefix
A FC1 / FC5, B FC2 / FC4, C FC3 / BW8j9 exports, D BW7 / roles / Kamran, E BW8j1-BW8j4, F BW8j5-BW8j8), outputs in
`out/`; every run took the two machine browser locks through `lock.mjs` (`bg2/r2/lock.mjs`), one script at a time per
checker. Failures and delays were injected through the page's own MSW worker (`worker.use`) or a wrapped fetch:
`page.route` does not see what the service worker answers.
Result: fail

Round 1 ran as six parallel checkers under one gate agent. Counts: 6 bug, 4 risk, 29 nit, 3 q. The orchestrator
re-read the code behind every bug (`IncomeDrawer.tsx:871-881`, `VoidExpenseDialog.tsx:50-58`,
`mocks/handlers/finance.ts:95-101` with `mocks/fixtures.ts:108-124`, the `readOnlyRole` grep, Q572
`MORNING_QUESTIONS.md:3128-3134`) and the key output lines.

Every prototype measurement below comes from a live run unless it says «code» or «map». «not verified» marks what no
checker ran. Owner rules applied: Q611 (Operator amounts with money off) not reported; «Bütün bağlar» view only
(OQ-2 c); Escape / outside click closing a modal is the app rule (OQ-18 / OQ-24); a blank «Cavab:» = «Tövsiyəm»
accepted (`docs/questions/open-2026-11-23.md:10`).

## 1. finance-date-fix-fc1.md

Checked: P:3444, P:3454-3467, P:16085-16104, P:7572-7587, P:7757 (re-read); prototype live 1280 / 390
(`out/A-fc1-proto-*.txt`); app MS-002 / MS-001 / MS-003 / MS-006 / MS-021 / MS-029 / MA-002 / GS-001 / GS-002 details,
readers, roles, «Bütün bağlar», failed saves (`out/A-fc1-*.txt`).
Result: pass

Holds (measured): box #f8fafc, 1px #f1f5f9, radius 10, padding 11px 13px, margin-top 12; title 11px / 700 #94a3b8;
input 136×35, 12.5px, border #e2e8f0, radius 9; hint 10.5px #94a3b8; box 812×102 (proto 812×103); 390 card 350, box
302×134 (proto the same); no button untouched / after Tab / same date / empty; «Tarixi saxla» 97×33 12.5px / 700
#16a34a; payment line 11.5px #b91c1c with a disabled #cbd5e1 button (`cursor:not-allowed`, app rule), payment day and
earlier days green, 2099 green; lock line for old date locked, new date = lock day, and over the payment line; lock day

- 1 green; incoming beh does not limit (Q379 a); 500 / 423 R-52 / 422 / network: button disabled, `aria-busy`,
  spinner, one PATCH on a second click, own toast per code, draft kept, button enabled again, modal open; double click one
  PATCH, one toast «Tarix yeniləndi: 01.10.2026» (Q371 a), modal stays with the new date; Bağla clears the draft.
  Readers after a fix: Məsrəf order, Kassa journal, Gəlir, Sərmayə, the 2026 total (4 381,50 → 4 081,50 ₼ when MS-003
  moves to 2025), Maya explain «03.10.2026 · MS-001», party detail, load card, payable, wage MS-037 (work line stays),
  `fin` export. Roles: Sahib, Mühasib box (save ok); Baxış, Menecer none; Operator / Aqronom no Maliyyə; «Bütün bağlar»
  none (Q372 a); void MS-006 and purchase MA-002 the no-edit text; wage MS-021 and sale GS-001 the box.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                                                                        | app                                                                             |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| G-1 | risk     | The record detail is 880 wide from 960 px up whatever its content; the prototype widens to 880 only when the card has 5 or more children, so a record with fewer blocks stays 700 (salary row MS-111 700×523, box 632; FC1 L-7). No row of FC1 or the detail inventories covers the rule. Not measured live in the app: the seed has no salary record (search «maaş» empty, `out/A-fc1-app-roles-1280.txt`); MS-021 is 880×696. | P:3444 `max-width:700px`, P:59; map `Finance Record Detail Logic.md` live MS-111 | `ExpenseDetailDialog.tsx:44-46` (`grows` unconditional)                         |
| G-2 | nit      | Stale refs: `ExpenseDetailDialog.tsx:120-121`, `:136-139`, `:132-134` (now about `:17-19`, `:128-135`, `:298-300`); `finance.ts:3977-3978`, `:3887`, `:4117` (now `dateFixOf` `:5237`, PATCH `:5739`).                                                                                                                                                                                                                          | —                                                                                | inventory lines 60-62, 69, 146, 155                                             |
| G-3 | nit      | AN-108 still says «not yet: the date block shows disabled «tezliklə» (17g)»; the box is built on the mock.                                                                                                                                                                                                                                                                                                                      | —                                                                                | `docs/API_NEEDS.md:121`; `out/A-fc1-app-base-1280.txt` (input enabled)          |
| G-4 | nit      | «Left» / «Not verified live» still lists Maya explain «Tarix» and the shipment card; both are now seen live.                                                                                                                                                                                                                                                                                                                    | —                                                                                | `out/A-fc1-readers-expense-1280.txt` E-2, `out/A-fc1-readers-sale-1280.txt` S-1 |

Not verified: a custom role given Maliyyə write (Q372 a; the mock PATCH guards fixed WRITERS); the lock dialog's
open-works check after a date fix; the audit row (no audit store); an impossible date (native input); the 390 box
height with a refusal line; teskilat «Bütün bağlar» (its farms have no Məsrəf records; covered by sahib).

## 2. finance-income-tara-fc2.md

Checked: P:5883-5914, P:15561-15565, P:15654, P:15688-15724 (code and live, `out/B-tara-proto-1280.txt`); app
«Yeni gəlir» 1280 / 390, save path, readers, roles (`out/B-tara-*.txt`).
Result: pass

Holds (measured): box off 744×47, on 744×170 (proto the same); #f8fafc, border #e2e8f0, radius 10, padding 12px 14px;
switch 36×20 #16a34a / #cbd5e1; label 12.5px / 600 #334155 with the P:5887 text; type options «Plastik yeşik, Taxta
palet, Bim», count 78 wide «say», «Qayıdır» 59×28 #16a34a / «Qayıtmır» #b45309 11px / 700, «anbarda: 43»; 390 342×80 /
342×253, overflow 0. Count '' / 0 / −1 save disabled, no text; 2.5, 0.001, 43 ok; 44 and 99999 «Anbarda bu qədər
yoxdur.» 11px / 600 #dc2626; Tab without typing nothing; «Qayıtmır» empty no line (Q373 a), 3 → «Qalıq dəyəri: 9 ₼…»,
2.5 → «7,50 ₼»; delete every row keeps the switch on, save disabled; off / on keeps a typed line (P:15700); Şamaxı
types «Plastik yeşik, Bim», «anbarda: 50»; service income no switch. Save: 500 toast, drawer and lines kept, save
enabled; 422 `taraLines` its text; delayed save disabled, `aria-busy`, spinner, three clicks one POST with
`taraLines [{tt-f1-box,2000,true},{tt-f1-pallet,1000,false}]`; toast «GS-008 — gəlir qeyd olundu». Readers: Quba 684 →
681, Bakı Marketləri 35 → 37, TA-036 / TA-035 journal, TA-036 value 15 ₼ no money record, no Məsrəf row (Q453 b),
Kassa +20 ₼ only. Roles: Mühasib block; Menecer, Baxış, Aqronom, Operator no «Yeni gəlir»; yeni@ / teskilat@ the amber
«Tara növü yoxdur …» 11.5px / 600 #b45309; «Bütün bağlar» no «Yeni gəlir».

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                               | prototype                                         | app                                                          |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------ |
| G-5 | nit      | T-11, B-6, the final T-11 row and AN-122 still say Q464 a («no figure», `lines[].value` dropped); the app shows the backend residual (Q464 re-decided b, `MORNING_QUESTIONS.md:1916-1918`). Behaviour right, text stale. Measured «Qalıq dəyəri: 9 ₼» (`out/B-tara-block-1280.txt` B-6).                                                              | P:15694-15695                                     | `IncomeDrawer.tsx:1276-1296`; `docs/API_NEEDS.md:135`        |
| G-6 | nit      | T-17 (auto «Qablaşdırma» expense) and the expense half of T-18 say `api-need AN-90` but are deliberately not built (owner Q453 b); status should be `deferred` Q453 b, and the «Readers» / «Build» paragraphs still describe MS-062 and «Say balansı köhnə qaldı». Measured: no «Export tarası» / GS-008 Məsrəf row (`out/B-tara-save-1280.txt` R-3). | P:15718, P:15721-15723                            | `mocks/handlers/finance.ts:3223-3245`                        |
| G-7 | nit      | The same type on two lines (owner Q380) has no behaviour-table line, only a note on T-10. App 23 + 23 of 43 flags the second line and disables save; proto 15 + 15 of 20 passes (each row alone).                                                                                                                                                     | P:15565, P:15691; `out/B-tara-proto-1280.txt` P-5 | `out/B-tara-block-1280.txt` E; mock `finance.ts:2988-2993`   |
| G-8 | nit      | On a drawer farm change the app drops the typed count and restarts at the new farm's first type; the prototype keeps the count and flags it over «anbarda: 0». T-21 / B-14 say neither; no owner answer or behaviour line for the reset (no data is written either way).                                                                              | P:15688-15690; `out/B-tara-proto-1280.txt` P-6    | `IncomeDrawer.tsx:625-626`; `out/B-tara-block-1280.txt` B-14 |
| G-9 | nit      | Built refs drifted: T-1 / T-20 `IncomeDrawer.tsx:1072-1075` (now the dueReason input; block at `:1165-1167`), T-19 `:449-452`, T-22 `permissions.ts:5` (WRITERS at `:14`).                                                                                                                                                                            | —                                                 | the files as cited                                           |

Not verified: prototype at 390 (builder's `s3-fc/out/fc2-proto-390-block.txt` not rerun); a tara sale void on either
side; the «Göndərmə» receipt detail (locator timeout; journal and balances measured); PHI / lot blocks with tara.

## 3. finance-exports-fc3.md

Checked: P:274-276, P:4976-4984, P:5732-5737, P:7871, P:8572, P:12556, P:13752-13755, P:14229-14284, P:17127-17129;
prototype live 1280 as Sahib and Operator (`out/C-proto-1280.txt`); app every Maliyyə tab, `/orchards`, `/field-work`,
`/materials`, 1280 / 390, roles sahib, muhasib (money off via the role editor), baxis, aqronom, operator (default and
Maliyyə «Baxır», money off), yeni (`out/C-app-*.txt`); 31 downloaded CSVs opened (kept outside the repo).
Result: pass

Holds (measured): initial type `fin` on Gəlir / Məsrəf / Kassa / Sərmayə / Göndərmələr / Saxlama lotları, `maya` on
Maya, `ziyan` on Ziyan (P:17129); 10 types for Sahib; drawer 560×900 (proto 560×900), 390×900 at 390, overflow 0; hint
12px #475569 on #f8fafc, border #e2e8f0, radius 10, padding 10px 13px (P:5735); Escape keeps it on both sides. Hints
fin 45 / maya 4 / mayaiz 36 on Quba, fin 52 with «Bağ» under «Bütün bağlar» (Q374 a), each equal to the file's rows;
`audit` «… gözlənilir (AN-174).», «İxrac et» disabled. Files: BOM, every value quoted, `;`, CRLF, no trailing newline,
heads equal P:14277 / P:14250 / P:14251; decimal comma without grouping («67,50»), newest first, «aktiv» / «ləğv» with
void rows, purchase note «5 L × 52 ₼», payment «qismən (qalıq 250)»; mayaiz percent left out for a whole share
(P:12556); yeni@ header only, «· 0 sətir». Edges: double click one `/v1/exports`; in flight «İxrac et» disabled,
`aria-busy`, spinner, «Ləğv et» disabled, Escape / outside click keep it; file 500 / 404 / network → «Fayl hazırlanmadı
— yenidən cəhd edin.», drawer open, button enabled again; count 500 → «— sətir», file still goes (Q606 a); slow count
«Sətirlər sayılır…» with the button disabled. Money rule (2239f166): Operator «Baxır» money off offers `ziyan, fw,
anbar, cilame, tabel`, Ziyan file without «Dəyər (₼)» (prototype Operator file the same, P:14234); Mühasib money off
offers `ziyan, anbar, kvartal`, kvartal without «İcarə haqqı (₼/ha)», anbar without «Qiymət (₼/vahid)»; fin / maya /
mayaiz / audit with `farmId=f1` answer 403 FORBIDDEN_SCOPE for those roles and Aqronom. Q131 b: Baxış all 10 types
(Q375 a), default Operator `fw, anbar, cilame, tabel` (kvartal direct call 403), Aqronom no Maliyyə.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                     | prototype                                        | app                                    |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------- |
| G-10 | nit      | B-15 expects «drawer stays» on an outside click; the app closes it (`out/C-app-files-1280.txt` «B-15 outside click keeps it: false»). Known app rule OQ-18 / OQ-24; the row should say so.                                                                                                                                                  | keeps it, `out/C-proto-1280.txt`; P:4976, P:4978 | `ExportDrawer.tsx:88`                  |
| G-11 | nit      | E-14 / B-13 still say a failed count shows an ErrorState and blocks the file; since BW8j9 D-j1 it shows «— sətir» and the file goes (Q606 a), measured «J9-4 preview 500» then a 45-row file (`out/C-app-edges-1280.txt`). Behaviour right, rows stale.                                                                                     | —                                                | `ExportDrawer.tsx:101-102`, `:139-145` |
| G-12 | nit      | Stale figures and refs: Quba `maya` 3 rows in the build note, measured 4 after seed 78e37adc; the «money column drop … not verified» line is now verified (`out/C-app-roles-1280.txt`, `out/C-app-j9-1280.txt`); E-9 `exports.ts:92-93` is now `src/mocks/handlers/exports.ts:112-113`, E-1 `FinanceView.tsx:229-241` now about `:233-247`. | P:14250                                          | inventory lines 65, 126, 142-148       |

Not verified: prototype at 390 (P:8572 `width:100%` by code); the header «İxrac» button box; formula-safe cells live
(no seeded value starts with = + - @; `exports.ts:136-140` by code); an «Anbar transferi» fin row live (no valued
transfer in the seed; test `financeExportsFc3.test.tsx:146`); Mühasib default type count (code only). Each drawer open
sends `/exports/preview` twice in dev (likely StrictMode, `src/main.tsx:29`, not checked in a production build).

## 4. finance-weights-tons-fc4.md

Checked: P:8212 (`qtyKgStr` and its 18 call sites), P:12346, P:12376, P:12396, P:12435, P:12445, P:12512, P:15814,
P:15816, P:15828; prototype live 1280 (`out/B-weights-proto-1280.txt`); app lots, lot card, close dialog, lot form,
Göndərmələr, chips and options 1280 / 390 (`out/B-weights-app-*.txt`); `out/B-qtykg-calc.txt` (formatter without a
browser).
Result: pass

Holds (measured): LT-002 «1,5 t / 1,5 t», LT-001 «300 kq / 300 kq»; LT-002 card sort table «1 500 kq / 0 kq / 1 500 kq»,
production «1 500 kq × 0,2845 ₼/kq», QALIQ «satılıb 0 kq / 1,5 t»; close dialog «Qalıq Golden 1 500 kq … (dəyər ~426,75
₼)»; lot form «Cəmi» 2,5 → «2,5 kq», 999 → «999 kq», 999,99 → «999,99 kq», 1000 → «1 t», 1234,567 → «1,23 t», 999999 →
«1 000 t» (OQ-15 grouping), 0 no sum, «sərbəst» texts in kq; saved LT-003 999,99 kq «999,99 kq»; Göndərmələr «Çəki»
GS-002 «2 t», GS-001 «1,2 t», GS-004 «300 kq»; chips «LT-002 · 05.10.2026 · Alma · 1,5 t», «GS-002 · … · 2 t»; 1280 and
390 identical, overflow 0. Seed 78e37adc consistent: LT-002 1 500 × 0,2845 = 426,75 ₼, GS-002 569 + 200 = 769 ₼.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                            | prototype                                                                                                | app                                                                                                                          |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| G-13 | nit      | At 999,995 - 999,999 kq the lot form sum reads «Cəmi: 1 000 kq» (a kq figure at 1 000, OQ-15 says tons); the prototype sum rounds first and shows «Cəmi: 1 t». The prototype list cell `qtyKgStr(999.995)` also gives «1000 kq», so only the form sum differs. No behaviour line (B-4 stops at 999 994 g).                                                                                                                         | P:12376 then P:8212; `out/B-weights-proto-1280.txt` «F qty «999.995»: Cəmi: 1 t»; `out/B-qtykg-calc.txt` | `src/shared/lib/format.ts:88-91` (checks `gram >= 1 000 000` before rounding); `out/B-weights-app-1280.txt` / `-390.txt` W-8 |
| G-14 | nit      | Built refs drifted: W-1 `StorageLotsView.tsx:144` / W-2 `:148` (cells `:152` / `:158`), W-3 `StorageLotDialog.tsx:196-198`, W-5 `:245-251`, W-6 `:155` (sort cells `:255-261`), W-7 `:430-432` (`:442`), W-8 `StorageLotForm.tsx:550` («Cəmi» `:626`), W-9 `:528-533` (`:604-607`), W-10 `ShipmentsView.tsx:227` (`:234`), W-11 `records.ts:115` (`:127`, `:146`), W-12 `ShipmentLinks.tsx:52` → `:53`, `LotLinks.tsx:42` → `:49`. | —                                                                                                        | the files as cited                                                                                                           |
| G-15 | nit      | W-6 final note «1 500 kq × 0,4064 ₼/kq» is stale after seed 78e37adc; measured «1 500 kq × 0,2845 ₼/kq — canlı sort-maya».                                                                                                                                                                                                                                                                                                         | —                                                                                                        | `StorageLotDialog.tsx:163`; `out/B-weights-app-1280.txt`                                                                     |

Not verified: prototype at 390; lot and shipment weights under «Bütün bağlar» in the app. W-7 and W-12 come from
`out/B-weights-app-1280-run1.txt` (first script version; the final script no longer has those steps).

## 5. finance-nits-fc5.md

Checked: P:1453, P:4050-4059, P:17027, P:9136, P:10947, P:9391, P:3237-3258, P:6755-6757, P:16918, P:8684, P:16758,
P:16791, P:13776; prototype live 1280 / 390 (`out/A-fc5-proto-*.txt`); app 1280 / 390 and 960 / 959 for the Maya line
detail (`out/A-fc5-*.txt`).
Result: pass

Holds (measured): N-1 positive margin #f0fdf4 / #dcfce7, 11px / 600 and 18px / 700 #15803d (proto the same); a loss
sale «−26 193,96 ₼» on #fef2f2 / #fecaca #dc2626; the prototype's owner-data margin «−893 743,50 ₼» is green at 1280
and 390, so OQ-4 a is a deliberate deviation (closes the inventory's «not verified»). N-3 / N-4 salary texts word for
word with P:4058, early box «Dekabr 2026 hələ bitməyib — …» on both, no box for 2026-10; N-5 no «təsdiqlənmiş» (Q376
a); N-6 «köhnə qeyd (ödəniş izlənmir)» (Q377 a); N-7 «Bu filtrə uyğun qeyd yoxdur» 12.5px #64748b on Məsrəf, Sərmayə,
Gəlir (Q378 a); N-8 «LƏĞV EDİLİB — Səhv yazılıb»; N-9 Maya line detail 880×483 at 1280 and 960, 520 at 959, 350×551 at
390 (proto 880 / 350); N-10 note 11.5px #94a3b8 only for Məhsul and Digər on both; N-11 Ziyan «İxrac», «Yeni», Baxış
no «Yeni»; N-12 en keys present, `npm run i18n:check` «en: ok (4558 keys, parity with az)».

| id   | severity | finding                                                                                                                                                                                                      | prototype | app                                |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ---------------------------------- |
| G-16 | nit      | Stale figures after seed 78e37adc: margin «1 665,39 ₼» is now «1 976,54 ₼»; the loss sale gives «−26 193,96 ₼», not «−36 228,61 ₼».                                                                          | —         | `out/A-fc5-app-1280.txt` B-1 / B-3 |
| G-17 | nit      | Stale refs: `MayaExplain.tsx:538` (now `:606-608`), `WriteOffRecordDialog.tsx:444-448` (`:542-546`), `MovementDialog.tsx:72` (`:83-87`), `CapexView.tsx:106-110` (`:112-116`), `FinanceView.tsx:45` (`:46`). | —         | grep 2026-12-02                    |

Not verified: a margin of exactly 0; salary month 2027-01 (2026-12, the current month, was tested).

## 6. bw7-all-farms-finance.md

Checked: P:285-286, P:16623, P:16791, P:16812, P:7871 (code); maps `Finance Tabs Logic.md` §3 / §4 / live checks,
`Finance Kassa Logic.md` §3-§6, `Finance Period Lock Logic.md` §1-§4; builder's `s3-bw/out/bw7-proto-1280.txt` (the
prototype was not re-run live); app every Maliyyə tab and Kassa section, party balance, nisyə items, record detail,
load card, lot card, cashbook detail, lock dialog, «+ İlkin qalıq», Reyestr İşçilər / Müştərilər / role editor, 1280
(sahib also 390), roles sahib, muhasib, menecer, aqronom, operator, baxis, sezonbaxis, teskilat, bos
(`out/D-*.txt`).
Result: fail

Holds (measured): under «Bütün bağlar» (sahib, teskilat, bos, muhasib at 1280; sahib at 390) every tab has 0
primaries, 0 danger ×, 0 «Ödə» / «Ödəniş al» / «Təsdiqlə» / «Kassanı say» / «Qaytar» / «+ İlkin qalıq»; «Maaş hesabla»
disabled (W-12), «Dəyiş» hidden (W-17), «İlkin sərmayə» «bütün bağların cəmi — …»; no «Tarixi düzəlt»; load card no «+
Xərc əlavə et», reminder disabled, no «Göndərməni sonlandır»; lot card no «+ Xərc əlavə et» / «Yekunlaşdır»; party
balance and nisyə items no «Ödə»; lock dialog 0 date inputs, «Bağla» only, each farm's lock; notice
`finance.allFarmsNotice` 984×41 (362×78 at 390) for writers only (A-18, A-20); overflow 0; no write request sent.
Back on one farm without a reload every write control returns (sahib Quba: «Yeni gəlir» 5 ×, «Yeni məsrəf», «Maaş
hesabla», 15 «Ödə», 8 ×, Kassa 2 «Təsdiqlə», «Kassanı say», 7 ×, «Sərmayə əlavə et», «Dəyiş», 3 ×, «Yeni satış
(göndərmə)», «Yeni lot», Ziyan «Yeni» and 3 «₼ dəyər», card buttons; teskilat / bos theirs). Roles on one farm: muhasib
= sahib less «Dəyiş» and the purchase ×; menecer wage «Ödə» only plus the purchase × (G-21); aqronom / operator no
Maliyyə (P map §4); baxis / sezonbaxis no write control. «Silə bilər» (5bddf3bc): muhasib × income 5, opex 5, capex 1,
cash 7 → toggle off 0 / 0 / 0 / 0 and 403 FORBIDDEN_SCOPE on all six void routes → toggle on 5 / 5 / 1 / 7 again.
Kamran (e55ed71a): Verəcək — kənar «Kamran Əliyev · İşçi · son ödəniş — · 1 600 ₼» with «Ödə» (with «Quba Bağı ·»
under «Bütün bağlar», same at 390) from `/v1/balances/employees` `balance:160000`; İşçilər detail «Balans −1 600 ₼ —
veriləcək»; delete dialog «Açıq balans var: −1 600 ₼ …», «Sil» disabled; not in Bu gün (opening has no due date) nor
Alacaq.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | prototype          | app                                                                                                                                                                                                                                                                  |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-18 | bug      | The mock gives organisation Owners another organisation's money under «Bütün bağlar». `farmsOf` treats an empty `farmIds` as every mock farm (`FARMS` = Quba + Şamaxı) instead of the user's own `farms`, while the fixture says an empty `farmIds` means «every orchard of the organisation, here the `farms` listed». bos@ (only the empty Test Bağı) and teskilat@ (Sezon + Böyük) see the Sahib's figures: «Satış gəliri 6 120 ₼», «Ümumi məsrəf 4 491,50 ₼», «Bu gün 945 ₼ / 4 300 ₼», Göndərmələr «Gəlir 5 670 ₼», MS-002 «Box Pak MMC», LT-002 «Mənbə bağ Quba Bağı»; their lock dialog lists only their own farms. A-21 (the empty state for bos@) is unreachable (DoD point 5). | n-a (mock scope)   | `src/mocks/handlers/finance.ts:95-101`; `src/mocks/fixtures.ts:108-124`; `out/D-allfarms-bos-1280.txt` lines 4-14, `out/D-allfarms-teskilat-1280.txt`                                                                                                                |
| G-19 | bug      | Maliyyə shows no view-only role banner for a «Baxır» role: baxis@ and sezonbaxis@ have none on any of the 8 tabs or the Kassa sections (`roleBanner:no`), while every other module shows `common.readOnlyRole`. The prototype shows it (P:285-286, `roBannerHas` P:16791; map `Finance Tabs Logic.md:86`, live :163 «custom Baxış: … the view-only banner»). Recorded only as deviation RE5-D6 and in BW7 «Corrections», with no owner answer: a cut without an owner answer.                                                                                                                                                                                                            | P:285-286, P:16791 | `FinanceView.tsx` has no `readOnlyRole` callout (grep finds it in Land, ParcelDetail, Materials, FieldWork, Plantings, Irrigation, Catalog, Parties only); `docs/inventory/drafts/registry-role-editor-re.md:614`; `out/D-allroles-1280.txt`, `out/D-roles-1280.txt` |
| G-20 | risk     | Right after sign-in, bos@ (f3) and teskilat@ (f4) get 403 FORBIDDEN_SCOPE on `GET /v1/fin-categories`, `/v1/employees` and `/v1/users/cash-persons` (×2) for their own farm, with console errors; after a reload none, and «Yeni məsrəf» loads (`out/D-org403-1280.txt`, whose RELOAD lines are the script's own reloads). sahib@ none. Root cause not found; the farmId is inferred from request order; whether the pickers stay errored for the session is not verified.                                                                                                                                                                                                               | n-a                | mock `guard` `src/mocks/session.ts:220-262`; `out/D-allfarms-bos-1280.txt`, `out/D-allfarms-teskilat-1280.txt`                                                                                                                                                       |
| G-21 | q        | Menecer sees a void × on purchase rows in Sərmayə (MA-004, MA-007) that opens «Maliyyə qeydini ləğv et? … Ləğv et». It comes from the Materiallar rights (Tam + «Silə bilər»), while AC-7 says the Menecer writes no other finance record; the prototype has no Menecer (map §4) and no owner answer names the case. Choices: a) keep (a purchase void is a Materiallar write); b) hide the purchase × in Maliyyə for a role without a Maliyyə write. Default a.                                                                                                                                                                                                                         | map §4             | `ExpenseTable.tsx:179-186` (`canVoidPurchase`); `out/D-toggle-1280.txt`                                                                                                                                                                                              |
| G-22 | nit      | Stale control names: W-1 «Yeni sərmayə» (app «Sərmayə əlavə et»); W-21 / A-12 «Yekunlaşdır» / «Yenidən aç» on the load card (app «Göndərməni sonlandır»). The builder's regex in `scripts/parity/s3-bw/bw7-app.mjs` matches neither, so its before / after runs did not cover W-1 Sərmayə or W-21; this gate's run covers both (hidden under «Bütün bağlar», shown on Quba, `out/D-allfarms-sahib-390.txt`).                                                                                                                                                                                                                                                                             | —                  | inventory lines 54, 74, 131; `ShipmentCard.tsx:304-314`                                                                                                                                                                                                              |
| G-23 | nit      | Two «Silə bilər» × cannot be reached live: the seed has no deletable (MANUAL) Ziyan row and no confirmed opening balance on Quba; only the mock's 403 for those routes was checked. A seed row would make them reachable (DoD point 5; RE-G31 notes the Ziyan part).                                                                                                                                                                                                                                                                                                                                                                                                                     | —                  | `damageRows.ts:136`; `OpeningBalanceDialog.tsx:425`                                                                                                                                                                                                                  |

Not verified: teskilat@ / bos@ at 390; role sweeps and the toggle at 390; the İşçilər detail at 390; prototype re-run
live; why MA-006 has no × for any role.

## 7. bw8j-finance-exports.md

### 7a. BW8j1 - BW8j4 (kassa, balances, payments, record lists and writes)

Checked: every row J1-1 .. J4-20 against `api/openapi.json` bodies (`out/E-oa-bodies.txt`), app `/finance?tab=cash,
opex, capex, income` 1280 / 390 as sahib (Quba and «Bütün bağlar»), menecer, baxis; prototype live 1280 (Kassa drawer
«mexaric», Kassa sayımı, supplier «Ödə», payment void, `out/E-proto-1280.txt`); Q550-Q572, Q594-Q600
(`MORNING_QUESTIONS.md:2869-3135`, `:3495-3600`) (`out/E-*.txt`).
Result: fail

Holds (measured): `GET /v1/accounts/cash`, `/accounts/cashbook?farmId=f1&page=1&limit=25`, chips `kind=PAYMENT_IN`
plus `/summary` (Q551 b), search `q` from 2 letters; opening read `/cash-operations?…op=OPENING&status=CONFIRMED…`;
CASH_OUT / CASH_IN / TRANSFER bodies inside openapi, `debt` only when on (Q594 b); amount '', 0, abc, -5, 1,234 save
disabled, «0,5» → 50; note required for «Məxaric» (proto the same); 500 toast, drawer stays; 409 OVERDRAFT callout;
403 R-53 field error; double click one POST, disabled, `aria-busy`, spinner, Escape kept in flight; preview 404 no
callout, save enabled (D-j1); count «1 234,50» → `countedAmount: 123450`, 422 field error, 201 letters «Ən çox 200
simvol yazın»; voids KS / payment / count to their own routes with `{farmId, reason}` (Q552 b), 201 letters refused in
the kassa void, 409 / 422 / 423 texts; «Bütün bağlar» `farmId=all`, 0 write buttons. Balances reads, supplier /
customer / crew (Q556 b) / employee payment bodies, Kamran on Verəcək 1 600 ₼; Menecer «Ödə» only on Kamran and the
crews. Record lists `kind=EXPENSE&group=PAYABLE|REST` (Q558 b), detail and pickers reads, CAPEX and INCOME reads.
Expense «0,5» → 50, 422 R-07f then `lateReason`; split ranges parsed, preview 404 → CƏMİ «—», `amount` left out (Q561
b); sale `saleType` / `destCountry` / `destMarket`, R-44 text; Q600 a reason field without a preview; other income 404
toast; voids `/events/…/cancel`, `/purchases/…/void`; date fix `PATCH …/business-date {businessDate}`; drawer 700 at
1280, full width at 390, overflow 0.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | prototype                                                                   | app                                                                                                        |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| G-24 | bug      | Owner Q572 a (forms stop at 200 letters with a field error) is not built in the record void dialog: a 201-letter reason keeps «Ləğv et» enabled with no error, posts `/v1/finance/events/ev-ms-002/cancel {"farmId":"f1","reason":"rrr…"}` and the mock accepts it («MS-002 ləğv olundu»), off the contract (`VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO` reason maxLength 200). The kassa void dialog does enforce it. Q572 «Built: hələ yox», «Cavab:» blank = a accepted. | payment void accepts 201 letters (`out/E-proto-1280.txt`); Q572 a overrides | `VoidExpenseDialog.tsx:58` (only `>= MIN_REASON`); `out/E-q572-1280.txt`; `MORNING_QUESTIONS.md:3128-3134` |
| G-25 | bug      | Q572 a not built on the payment note: 250 letters stay in «Qeyd» with save enabled and no error at 1280 and 390 (openapi `CreatePaymentRequestDTO.note` maxLength 200).                                                                                                                                                                                                                                                                                                            | «Qeyd» has no limit                                                         | `PaymentDialog.tsx:490-496`; `out/E-j2-1280.txt:18`, `out/E-j2-390.txt` «note 250»                         |
| G-26 | bug      | Q572 a not built on the sale note: 250 letters are sent, the mock answers 422 VALIDATION and the app shows only «Xəta baş verdi. Yenidən cəhd edin.» without naming the field (openapi sale note maxLength 200).                                                                                                                                                                                                                                                                   | not checked                                                                 | `IncomeDrawer.tsx:1317-1330`, `:498`; `out/E-j4-1280.txt`, `out/E-j4-390.txt` «local sale»                 |
| G-27 | q        | `shipReminderDays` (pending, BR-67) goes into every sale body, a local cash sale included (default 30). If the backend whitelist refuses unknown keys (section 1, Q494 a), every sale fails 422 until BR-67, the case Q594 b solved for `debt`. Choices: a) keep sending it on every sale; b) send it only when the user sets or changes the reminder. Default b (mirrors Q594 b, keeps Q563 b).                                                                                   | —                                                                           | `IncomeDrawer.tsx:507-510`; `out/E-j4-1280.txt` bodies `"shipReminderDays":30`                             |
| G-28 | risk     | J4-19 (a paid sale whose cash is spent → 409 OVERDRAFT → its text) works only when the 409 carries `details.balance`; without it the app shows the generic toast and keeps the dialog. The mock sends `balance` (`handlers/finance.ts:5885`); openapi does not define it and the backend was not checked.                                                                                                                                                                          | —                                                                           | `records.ts:83-90`, `VoidExpenseDialog.tsx:81-84`; `out/E-j4-1280.txt` «OVERDRAFT toasts / dialog»         |
| G-29 | nit      | J2-6 and «BW8j2 built» say `/balances/today` is no longer called; Q596 b (built later, `MORNING_QUESTIONS.md:3524-3546`) calls it again: `GET /v1/balances/today?farmId=f1` at sign-in, `?farmId=all` under «Bütün bağlar».                                                                                                                                                                                                                                                        | —                                                                           | inventory :485, :509; `out/E-j2-1280.txt`                                                                  |
| G-30 | nit      | «BW8j4 built» says the late-due reason comes from the preview only (Q600 default b), but Q600 is built a (`MORNING_QUESTIONS.md:3594-3596`); «BW8j1 built» says «Q594 asks whether to send it only when on», but Q594 b is built.                                                                                                                                                                                                                                                  | —                                                                           | inventory :437, :682; `out/E-j4-*.txt`, `out/E-j1a-*.txt`                                                  |
| G-31 | nit      | The date-fix PATCH answered 404 (pending BR-58) shows «Qeyd tapılmadı.» (record not found): the record exists, the route is missing; the other-income 404 names the pending route instead.                                                                                                                                                                                                                                                                                         | —                                                                           | `ExpenseDetailDialog.tsx` DateFix → `writeErrorText`; `out/E-j4-390.txt` «404 toasts»                      |
| G-32 | nit      | The cash-operation 409 OVERDRAFT callout reuses the payment text «Kassa qalığı bu arada dəyişib — ödəniş qalıqdan artıqdır» on a «Məxaric»; the prototype names the operation («bundan artıq çıxarmaq / köçürmək olmaz»).                                                                                                                                                                                                                                                          | map P:6115-6117                                                             | `CashOperationDrawer.tsx:530-538`; `out/E-j1a-390.txt`                                                     |
| G-33 | nit      | Count «0,555»: save stays disabled with only «Sayılan məbləği yazın», no reason; the prototype rounds and shows «Əskik: −5 184,44 ₼».                                                                                                                                                                                                                                                                                                                                              | `out/E-proto-1280.txt` «counted «0,555»»                                    | `CashCountDialog.tsx:52-53` (`isMoney` 2 decimals); `out/E-j1b-*.txt`                                      |

Not verified: J2-12 Manager overpay 403 text; J3-9 page 2 (seed under 100 rows); J3-10 summary 404 (cached read);
J4-4 `objectGroup`, J4-5 links, J4-11 `lotTakes`, J4-12 beh `advance`, J4-14 `taraLines` (FC2 run covers its body),
J4-13 reminder value; prototype at 390; backend RBAC lines, OVERDRAFT `details`, unknown-key refusal (no backend clone).

### 7b. BW8j5 - BW8j8 (maya, shipments and lots, salaries, Ziyan)

Checked: every row J5-1 .. J8-17; P:11974-11990, P:12705, P:13627, P:13715, P:13793-13794, P:13885, P:6631,
P:16226-16255 (map); prototype live 1280 (Maya, Gəlir, Göndərmələr, Saxlama lotları, Ziyan, Maaş hesabla,
`out/F-proto-1280.txt`); app `/finance?tab=cost-price|income|shipments|storage-lots|opex|write-offs`, `/plantings` ›
Sezonlar, 1280 / 390, roles sahib (Quba and «Bütün bağlar»), muhasib, menecer, baxis, teskilat, aqronom
(`out/F-*.txt`); Q565-Q569, Q601-Q605 in `MORNING_QUESTIONS.md`.
Result: fail

Holds (measured): seed 78e37adc consistent on every reader: Maya Alma 6 000 kq · 1 750 ₼ · 0,2917, Golden 5 000 kq ·
1 422 ₼ · 0,2845, Fuji 1 000 kq · 0,3280, Redhaven 4 000 kq · 175 ₼ · 0,0437; kvartal cells; explain head «1 422,28 ₼ ·
YIĞIM 5 000 kq · 0,2845»; product balance Golden 5 000 / 3 200 / 1 800 kq; Sezonlar «mayaya: 6 t · 1 750 ₼»; load card
GS-002 769 ₼, net +731 ₼, 48,7 %; lots at 0,2845; Gəlir «Canlı maya 0,2917 ₼/kq … satılan 3,2 t». Reads: seasons, one
read per open season of `/finance/maya`, `/maya/forecast`, `/income-summary`, `/product-balance`; explain and
categories with `seasonId&varietyId`; salaries `month=2026-11`; damage journal and `/summary`; load card; lots. Bodies
inside openapi (forecast PUT `expectedGram` / null, reminder, close, reopen, purchase lot, own lot pending route,
salary with `earlyReason`, damage entry, disposal, cancel). Edge sets on lot, salary, Ziyan, forecast, reminder,
close / reopen and the Ziyan × at both widths: disabled + `aria-busy` + spinner in flight, double click one POST, the
same `clientUuid` on a retry; reminder '' / 0 / 0.4 toast, 12.6 → 13, same value nothing; 409 / 422 / 423 texts; lot
empty / 0 / abc / -5 / price 0 disabled; salary invalid amounts, reason on a change, Escape kept, preview 404 «2 işçi ·
—» save enabled, 422 `rows[0].paidNow` «… maksimum 500 ₼», 409 DUPLICATE marks the row; Ziyan reason ≥ 3, unit with a
quantity, 422 / 409 texts. Roles: Mühasib forecast and reminder, no close / reopen / «Yekunlaşdır», «Maaş hesabla»;
Menecer and Baxış inputs disabled, no «Yeni lot», no Ziyan «Yeni», no salaries read (Q603); «Bütün bağlar» no forecast
input, no «Yeni lot», no close or reminder. Overflow 0.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype                                                                                     | app                                                                                                                                                                                        |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-34 | bug      | J6-17 is not built as written: the sale drawer takes its lot options only from the pending `POST /v1/finance/sales/preview` field `lots`; it never sends the row's `GET /v1/finance/lots?farmId&varietyId&on=<sale day>` nor `/storage-lots/options`. With the preview failing (404, today's real backend, BR-08) the «Lotdan götür» switch disappears, so a sale cannot take from a lot, against D-j1 («the form stays usable»). Measured: Golden 200 kq «lot switch count: 1» with LT-004 / LT-001; preview 404 and 210 kq «switch 0 lot text NONE»; no `/finance/lots?…varietyId` or `/storage-lots/options` request. Test `contractBW8j6.test.tsx:581-610` checks only a `/finance/lots?farmId=f1` read. | lot block P:15566-15625, computed from the lots                                               | `IncomeDrawer.tsx:871-881` (`isSale && shown?.lots`), `:203` (`usePurchaseLotsQuery(farmId)` without `varietyId` / `on`); `schemas.ts:1067-1090`; `out/F-ship-lot-app-390.txt:105`, `:111` |
| G-35 | risk     | Salary modal 640 wide at 1280 in the app; the prototype is 880 (≥ 960 px with ≥ 5 children). Measured both sides; no BW8j7 or FC5 row covers the width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `out/A-fc5-proto-1280.txt` «salary card 880x765»; P:4050 + P:59; `Finance Salary Logic.md:51` | `SalaryDialog.tsx:275` (`width="list"`, no `grows`); `out/A-fc5-app-1280.txt` «640x630»                                                                                                    |
| G-36 | q        | «Satış xülasəsi» shows two costs for the same 3,2 t of Golden: the headline applies the blended fruit maya (0,2917 × 3,2 t = «Maya dəyəri 933,46 ₼», «Xalis marja 1 976,54 ₼») while the per-season variety table on the same screen (Q601 a) uses 0,2845 («satılanın mayası 910,26 ₼»; 2 910 − 910,26 = 1 999,74). Both come from the backend reads (`/income-summary?farmId=f1`, pending BR-64, beside the per-season reads); no frontend math. Choices: a) keep both, the headline as the prototype's blend; b) headline cost = the backend's Σ variety `costOfSold`; c) label the headline «orta maya ilə». Default a (as built); checker's recommendation b.                                            | P:12705 one blended line; no variety table                                                    | `out/F-maya-app-1280.txt` J5-10                                                                                                                                                            |
| G-37 | nit      | BW8j5 built text says «Golden 0,4064 ₼/kq»; live 0,2845 everywhere after 78e37adc.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | —                                                                                             | inventory :745                                                                                                                                                                             |
| G-38 | nit      | The Ziyan future-date refusal (422 `3.0.9-3`) reads «Ödəniş tarixi gələcəkdə ola bilməz.»; a damage record is not a payment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | —                                                                                             | `WriteOffRecordDialog.tsx:255` (`finance.payment.errors.futureDate`); `out/F-sal-ziyan-app-*.txt` «422 date»                                                                               |
| G-39 | nit      | Validation and conflict refusals end in the generic «Xəta baş verdi. Yenidən cəhd edin.» (invites a retry that fails again): forecast 422 `3.8.5-forecast` (J5-13, the only text), salary 409 DUPLICATE and 422 row refusal (J7-12, beside the right row text), lot 422 and 409 OVERDRAFT (beside the callout).                                                                                                                                                                                                                                                                                                                                                                                              | —                                                                                             | `MayaForecast.tsx:85`, `SalaryDialog.tsx:254`, `StorageLotForm.tsx:257`; `out/F-*-app-*.txt`                                                                                               |
| G-40 | nit      | A failed forecast preview (404) shows «— — hesablanmadı»; J5-14 and D-j1 say «—» only, as the other BW8j forms do.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | —                                                                                             | `MayaForecast.tsx:166-167`; `out/F-maya-app-*.txt` «preview 404 row»                                                                                                                       |
| G-41 | nit      | Stale citations: Q605 cites P:13715 for «Silmək stoku GERİ QAYTARMIR» (text at P:13885; P:13715 is the Ziyan header comment); J8-16 cites «P:13627 (code comment schemas.ts:181)» (P:13627 is `lossTitle`; the jump is P:13793-13794, markup P:6631; `schemas.ts:181` has no such comment).                                                                                                                                                                                                                                                                                                                                                                                                                  | P:13885, P:13793                                                                              | `MORNING_QUESTIONS.md` Q605; inventory :892                                                                                                                                                |
| G-42 | nit      | Under «Bütün bağlar» opening GS-002 reads `GET /v1/finance/events/ev-gs-002?farmId=all` (J3-16 / J6-3 say the row's farm; BR-05 covers `all`); the pending shipment row has no `farmId` and the card then reads `farmId=f1`; the own-lot detail `GET /v1/finance/storage-lots/lot-001` sends no `farmId` (its close / reopen do).                                                                                                                                                                                                                                                                                                                                                                            | —                                                                                             | `ShipmentsView.tsx:196`, `financeApi.ts:540`; `out/F-ship-lot-app-*.txt`                                                                                                                   |

Not verified: J5-4 (no unpriced case in the seed), J5-5 (closed season «Mayaya bax»), J5-19 / J6-8 server 403s (UI
only), J6-9 closer name, J6-14 lot preview 404 live, J7-15 «Bu gün» salary groups, J8-11 value PUT, J8-14 Ziyan under
«Bütün bağlar», J8-16 detail jump, the sale drawer's Golden option text after 78e37adc, prototype at 390.

### 7c. BW8j9 (exports) and the export parts of sections 1-9, 11-14

Checked with section 3 (`out/C-app-j9-1280.txt`, `out/C-app-edges-1280.txt`).
Result: pass

Holds (measured): J9-2 / J9-8 kvartal from `GET /v1/parcels/export?farmId=f1` (BOM, quoting, CRLF), no
`/exports?type=kvartal`; J9-11 «Bütün bağlar» `farmId=all`, 8 rows; J9-5 tabel `/exports?type=tabel&month=2026-12`
(Q571 b); J9-12 Ziyan filters on the request, ranges empty 3 rows, from > to 3 rows with «Aralıq tərsdir» (P:13754),
same day 1, from only 1; drift #8 / #9 `pending` BR-09 (`src/mocks/contractDrift.ts:749-758`); AN-115, AN-307,
AN-195, BR-09 exist. No findings.

Not verified: J9-14 / J9-15 on the kvartal `apiFile` path (measured on `/exports` only); J9-7 `cilame` live (not in
`BUILT_EXPORTS` by code); the real backend 403 / 422 notes.

## Wall time

Gate agent 02:29 - 04:10 (about 1 h 41 min, to the report commit). Six checkers ran in parallel (62 to 94 min each). Printed lock waits:
A 1 794 s, B 1 664 s, C 1 266 s, D 2 059 s, E 3 447 s, F 2 325 s, orchestrator smoke 30 s (12 585 s in all); about
9 500 s more went to runs killed at the 595-600 s timeout while still waiting for the lock (A 3, B 3, C 2, D 3, F 2
runs), which printed nothing. The two machine locks, shared with the BG5 gate, were the main cost.

Process slips of the checkers (no file changed): one read-only `node -e` (C), one failed read-only `python -c` (F), one
stray empty `python -` heredoc stopped with TaskStop (A).

Overall: fail
