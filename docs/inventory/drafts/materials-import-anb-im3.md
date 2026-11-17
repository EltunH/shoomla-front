# Inventory: materials - header «İmport», opening stock `anb` «Anbar ilkin qalığı — «köhnə qeyd» kimi» (group IM, slice IM3, audit M-04)

Status: built (2026-11-17, slice IM3: tests, live run, AN-200; awaiting the IM group gate)
Scope: group IM (`task_plan.md:654-660`), slice IM3: audit M-04 (`docs/AUDIT_2026-11-03.md:250`), owner N6 a
(`MORNING_QUESTIONS.md:86`: old-record imports are built against the mock now, format from the prototype templates,
missing parts filed as AN). Only what `anb` adds or changes in the shared import modal «S6»: the header button on
«Materiallar & Anbar», the title / info texts, the field config and synonyms, the row rules and their texts, the
duplicate rules, the save effects and the template. The shared frame (paste box, file input, header switch, mapping box,
preview list, badges, «Bağla», «Yaz — N qeyd» style, Escape / outside click, failed requests) is inventoried in
`docs/inventory/drafts/registry-import-modal-im1a.md` and `docs/inventory/drafts/registry-import-save-im1b.md`; rows
here name that shared part only where `anb` changes it. Out of scope: «İxrac» (built, `docs/inventory/materials-export.md`),
the field-work import `fwj` (IM4).
Prototype: P:271-273 (header button), P:17117, P:17123, P:17125-17126 (bindings: label, info, `impHdrImpOn`,
`impHdrImpGo`), P:4641-4689 (modal markup, shared), P:9409 (synonyms), P:9421 (`anb` config), P:9428-9451 (parse,
header, mapping, row frame, shared), P:9476-9483 (`anb` row rules), P:9522-9525 (save count, no-farm toast),
P:9558-9564 (`anb` write, audit, toast, close), P:9567-9574 (preview, template, file, shared); helpers P:7638 (`_pFarm`),
P:7754-7757 (`lockIso`, `lockBad`), P:7977 (`_todayIso`), P:8379-8382 (`_pnum`, `nn`), P:8147 + P:7117-7120 +
P:7642-7643 (`regMaterials`: base catalogue + the farm's user catalogue, minus deactivated), P:8063-8066 (`matCatMap`,
`matCropOf`), P:7871 (`canSeeMoney`), P:7579-7585 (central write gate), P:7506-7516 (stock order: no date = oldest).
Maps: `wiki/prototype/Materials Stock Logic.md` §11 (`:206-229`), live checks `:255-278`, `wiki/prototype/Registry Import Logic.md` §3.
Sources: no anbar template in `sources/import-sablonlar/` (seven files, none for stock; `4-materiallar.csv` is the
catalogue template `Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi`, the Registry «Materiallar» import, not this
one); the prototype's own «Nümunə şablon» is the format (P:9572-9573). Wiki: `sources/wiki/Decisions.md:12` (owner
27.10: «import = siyahılar + İLKİN QALIQLAR», «v1: + Anbar ilkin qalıq importu»), `sources/wiki/Backend Handoff.md:571`
(«`userMaterials` qeydi `buy:null, imp:1, qty0`»).
Gate: docs/inventory/gates/<IM group gate>.md (one group gate, group run order)
API: AN-200 (new at build, `docs/API_NEEDS.md`), replacing AN-165 and the draft placeholders AN-new-anb-1 .. 6.

## Live runs (2026-11-17)

Scripts `scripts/parity/s3-im/anb-proto.mjs` (prototype, owner data `agri-data-2026-11-03.json`, Sahib unless named)
and `scripts/parity/s3-im/anb-app.mjs` (app, MSW); outputs in `scripts/parity/s3-im/out/`:
`anb-proto-1280.txt` (head, rules, save, many, all), `anb-proto-1280-{lock,roles,ting,file,save}.txt`,
`anb-proto-390.txt` (head, rules, save, many; the «Bütün bağlar» part failed at 390: the phone farm switcher click timed
out), `anb-app-1280.txt`, `anb-app-390.txt`.

### Prototype, observed (live)

- Header, Quba Bağı 1280, Anbar tab: «İmport» 93×34 at 980,98 (border #e2e8f0, #334155, 13px / 600, padding 8px 14px,
  title «CSV faylından və ya Excel-dən yapışdırmaqla gətir»), «İxrac» 83×34 at 1084,98, «Alış» 73×34 at 1177,98. Tara
  tab: «İmport» 93×34 at 911,98, «İxrac» at 1014, «Yeni tara qəbzi» 143×34 at 1107; «İmport» on Tara opens the same
  `anb` modal (H3). 390: «İmport» 93×36 at 14,151, «İxrac» 83×36 at 117,151, «Alış» / «Yeni tara qəbzi» 166×36 at
  210,151.
- Roles: QA-S Baxış (QA-SEZON, view on Materiallar, money read) sees «İmport» 93×34 at 1064,98 and «İxrac»; Operator
  (qa-operator, kamran) «İxrac» only (no money, P:17125); Mühasib (test@, qa-muhasib) and Aqronom: no «Materiallar» nav.
  Menecer: no login in the owner data (not verified).
- «Bütün bağlar» (1280): «İmport», «İxrac», «Alış» shown; paste → every row «XƏTA … — əvvəl yuxarıdan bağ seçin»,
  «Yaz — 0 qeyd» #cbd5e1 not-allowed, a click does nothing (no toast, modal open).
- Empty modal: 720×388 at 280,256 (390: 350×582), overlay rgba(15,23,42,.42) z 70; texts «İmport — Anbar ilkin qalığı —
  «köhnə qeyd» kimi», the shared sub line, «Nümunə şablon (CSV)», «İlk sətir başlıqdır», the shared empty note, «Bağla»,
  «Yaz — 0 qeyd». Escape and a click outside keep it open; «Bağla» closes.
- Template: `import-sablon-anb.csv`, bytes `efbbbf` (BOM), text «Material;Miqdar;Qiymət (₼/vahid);Qeyd» + LF, no sample
  row.
- Paste of 22 rows (R1/R2): card 880×733 (390: 350×792), mapping «Material *» → «Sütun 1 — Material», «Miqdar *» →
  «Sütun 2 — Miqdar», «Qiymət (₼/vahid)» → «Sütun 3 — Qiymət (₼/vahid)», «Qeyd» → «Sütun 4 — Qeyd»; counts «9 yeni · 0
  yeniləmə · 0 baza (keçilir) · 0 dəyişiksiz · 13 xəta»; save «Yaz — 9 qeyd» #16a34a; info line (only with rows) «Hər
  sətir anbara bir partiya kimi düşür (aktiv bağ). Kassa, borc və məsrəf YARANMIR — «Köhnə qeyd» alışı ilə eyni. Material
  əvvəlcə Reyestr → Materiallar-da olmalıdır. Qiymət boşdursa partiya qiymətsiz qalır (maya üçün sonra «Toplu qiymət
  ver»). XƏTA sətirləri yazılmır — qalanlar yazılır.» Rows verbatim:
  «2 YENİ Parsinka (stolba) · 10 · 7 · köhnə dəftər», «3 XƏTA Parsinka (stolba) · 10 · 7 — faylda təkrar sətir» (typed
  «parsinka (STOLBA)»), «4 XƏTA Parsinka (stolba) · 10 · 7 · başqa qeyd — faylda təkrar sətir» (typed «10,0;7.00»),
  «5 XƏTA Yoxdur · 5 — material kataloqda yoxdur: «Yoxdur» — əvvəl Reyestr → Materiallar», «6 XƏTA … · 0 · 1 — miqdar
  0-dan böyük olmalıdır», «7 XƏTA Parsinka (stolba) · 1 — miqdar 0-dan böyük olmalıdır» (empty qty), «8 XƏTA … · -3 —
  «Miqdar» rəqəm deyil», «9 XƏTA … · abc — «Miqdar» rəqəm deyil», «10 YENİ Anker · 3.5» (typed «3,5»), «11 XƏTA Anker ·
  3.5 — faylda təkrar sətir» (typed «3.5»), «12 YENİ Tros · 1000 · 0.8» (typed «1 000;0,8»), «13 YENİ Tros · 12» (typed
  «12abc»), «14 XƏTA Məftil · 2 · -1 — «Qiymət (₼/vahid)» rəqəm deyil», «15 YENİ Məftil · 2 · 0», «16 XƏTA 5 — material
  kataloqda yoxdur: «» — …» (empty name), «17 YENİ Test derman · 1.5 · 2.25 · qeyd», «18 XƏTA meftil · 4 — material
  kataloqda yoxdur: «meftil» …» (no ə/e folding), «19 XƏTA Ting (alma) · 5 — … «Ting (alma)» …» (a seed stock name, not
  a catalogue name), «20 XƏTA QA-S Bel · 1 — …» (another farm's catalogue), «21 YENİ Gripler · 1» (typed «1.000»), «22
  YENİ Gripler · 1.234» (typed «1,234»), «23 YENİ Əlcək · 2 · 1» (typed «əlcək»: the catalogue spelling is shown).
- Header switch off (R4): row 1 «Material · Miqdar · Qiymət (₼/vahid) · Qeyd — «Miqdar» rəqəm deyil»; mapping by
  position, options «Sütun 1» … without names. Price mapped to «— yoxdur» (R5): price dropped from every line, row 3/4
  still «faylda təkrar sətir».
- Tab paste «Qeyd⇥Miqdar⇥Ad⇥Price» (R6): Material → «Sütun 3 — Ad», Qiymət → «Sütun 4 — Price», Qeyd → «Sütun 1 — Qeyd»;
  «2 YENİ Anker · 4 · 2 · x». Comma delimiter with quotes (R7): «3 YENİ Tros · 3.5» from `"3,5"`. Header only or blank
  text (R8/R9): the empty note, «Yaz — 0 qeyd».
- 70 body rows, every tenth unknown (M1): 43 rows listed (first 40 + the 3 later XƏTA), last «71 XƏTA Yoxdur 70 · 1 — …»,
  «63 yeni · … · 7 xəta», «Yaz — 63 qeyd».
- Save (S0-S7, double click on «Yaz — 2 qeyd»): toast «İmport: 2 yeni, 0 yeniləndi» (success style), modal closed, two
  records written once: `{id 'pmi{t}-0', name 'Parsinka (stolba)', unit 'ədəd', qty 10, qty0 10, state 'anbarda', farm
'f1', loc 'Quba Bağı anbarı', price '7 ₼/ədəd', buy null, imp 1, note 'köhnə dəftər'}` and `{… 'Anker', qty 3.5, qty0
3.5, price '—', no note}`; userMaterials 66 → 68; audit `{module 'Materiallar & Anbar', action 'import', diff 'Anbar
ilkin qalığı — «köhnə qeyd» kimi — CSV/paste: 2 yeni · 0 yeniləndi · 0 baza-keçildi · 0 dəyişiksiz · 1 xəta', rol
'Sahib'}`. Stock list: «Parsinka (stolba) | 3 yer | Transfer | Sayım | 2 010 ədəd» (was 2 000; the 10 merged into the
  existing location row «Quba Bağı anbarı | 7 ₼/ədəd | 33 ədəd»), new «Anker | 1 yer | Transfer | Sayım | 3.5 ədəd» with
  «Quba Bağı anbarı | — | 3.5 ədəd».
- Same file again (S8): «2 DƏYİŞİKSİZ Parsinka (stolba) · 10 · 7 · başqa» (the note is not part of the rule), «3
  DƏYİŞİKSİZ Anker · 3.5 · 0» (price 0 = no price), «4 YENİ Anker · 3.5 · 1», «5 YENİ Parsinka (stolba) · 10» (no price
  ≠ 7); «Yaz — 2 qeyd».
- Ting (T1-T3, QA-SEZON): «QA-S Ting Alma M9;5;2» → record with `crop 'Alma'`, `loc 'QA-SEZON anbarı'`, `price '2
₼/ədəd'`; «Parsinka (stolba)» (base catalogue) accepted on every farm.
- Closed period (L1/L2, `cfgLockByFarm.f1 = 2099-01-01` seeded, the same value the lock form saves, see
  `scripts/parity/fin-a/tabs-lock.mjs:207-213`): every row «— bu günün tarixi bağlı dövrdədir», also «Yoxdur;abc» (the
  lock check runs before number and catalogue), «Yaz — 0 qeyd».
- Baxış save (O qa-baxis): preview «2 YENİ Parsinka (stolba) · 10», «3 YENİ QA-S Bel · 2»; «Yaz — 2 qeyd» → toast «Rolunuz
  bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (warning style), modal CLOSED, nothing written, audit «rədd edildi /
  YALNIZ BAXIR rejimində yazı cəhdi — bloklandı».
- File (F1/F2): a CSV with BOM and CRLF read into the box without BOM / CR; same preview as a paste.

### App before IM3 (live)

- No «İmport» anywhere on «Materiallar & Anbar» (text count 0) for sahib, menecer, muhasib, baxis, operator, teskilat at
  1280 and 390; not even a ComingSoon. Header Sahib / Menecer 1280: «İxrac» 83×34 at 1084,98, «Alış» 73×34 at 1177,98
  (Tara: «İxrac» 1014, «Yeni tara qəbzi» 1107). Mühasib, Baxış, Operator: «İxrac» 83×34 at 1167,98 only; teskilat
  «Bütün bağlar»: «İxrac» at 1167 only («Alış» hidden, OQ-2 c). 390 Sahib: «İxrac» 83×36 at 14,151, «Alış» 269×36 at
  107,151. Aqronom: redirected to `/orchards` (no module).
- Code: header actions `src/features/materials/components/MaterialsView.tsx:109-140`, writers
  `src/features/materials/permissions.ts:7-15` (OWNER, MANAGER), `canPurchase` `MaterialsView.tsx:40`. Mock:
  catalogue `src/mocks/handlers/materials.ts:575-590` (per farm), stock `:592`, purchase write with the period lock
  `:1011-1103` (`isLocked` `:1022`), a document-less batch named «{farm} anbarı» `:742-743` (precedent). Batch schema
  `src/features/materials/schemas.ts:183-205` (`receivedOn` required string, `source` enum without an import value);
  location line «{docNo} · {date}» `src/features/materials/components/StockView.tsx:221`.

### App after IM3 (live, 2026-11-17)

`scripts/parity/s3-im/im3-app.mjs` (dev server, MSW), outputs `scripts/parity/s3-im/out/im3-app-1280.txt`,
`im3-app-390.txt`, the same tags as `anb-proto.mjs`. Equal to the prototype: H1 / H2 (1280: «İmport» 93×34 at 980,98 /
911,98, «İxrac» 1084 / 1014, «Alış» 1177, «Yeni tara qəbzi» 1107; 390: 93×36 at 14,151, 83×36 at 117,151, 166×36 at
210,151; border, colours, 13px / 600, padding 8px 14px, title), H3, H4 (720×388 at 280,256; 390 350×582 at 20,159;
texts), H4b, H5 (name, BOM, bytes), R4 .. R9, S8 / S8b, M1 shown 43 / first / last. Differences, each with its reason:

- H4 overlay z-index 60 (prototype 70): the shared modal of IM1a, not this slice.
- H6: Escape closes (owner OQ-18 / OQ-24, fact in the question file).
- R1: card 880×747 (prototype 733) at 1280: the info note is one line longer (Q160 b text, Q190); 390 350×792 equal.
- R2 / counts: «8 yeni · 0 dəyişiksiz (ötürülür) · 14 xəta» (prototype «9 yeni · 0 yeniləmə · 0 baza (keçilir) · 0
  dəyişiksiz · 13 xəta»): the counts line of Q160 b / Q182; row 13 «Tros · 12abc — «Miqdar» rəqəm deyil» (Q163 b, the
  prototype took 12); rows 17 and 23 «Topaz 100 EC», «Karbamid» stand in for «Test derman», «Əlcək» (app catalogue
  seed); every other row text equal.
- R3 / M2: «Yaz — 0 qeyd» grey with any XƏTA row (Q160 b, Q184 a); prototype «Yaz — 9 / 63 qeyd».
- S0: the prototype file's «Yoxdur» XƏTA row is left out (it blocks the write, Q160 b); then «Yaz — 2 qeyd» green.
- S1: toast «İmport: 2 yeni, 0 ötürüldü» (prototype «… 0 yeniləndi», Q160 b / Q182 pattern); one write for the
  double click (S3 writes 1); modal closed.
- S6 / S7: the batch is its own location line «Quba Bağı anbarı | 7 ₼/ədəd | 10 ədəd» first under «Parsinka
  (stolba)» (2 yer, 1 475 ədəd), «MA-004 · 10.04.2026» after it (owner Q40: no merge by place + price; the prototype
  merged it into «Quba Bağı anbarı · 7 ₼/ədəd · 33 ədəd» of its data; Q171 a: no date, first); «Anker» «3,50 ədəd»
  (prototype «3.5 ədəd»: the app's stock quantity format, earlier slices). Location row padding 9px 20px 9px 48px equal;
  its background #f8fafc against the map's #fafdfb belongs to the stock list of earlier slices (not changed here).
- O: Menecer has «İmport» (prototype not verified, no login); Mühasib, Baxış, Operator «İxrac» only (Q161 b; prototype
  Baxış has «İmport»). A1 teskilat «Bütün bağlar»: «İxrac» only (Q162 a; the prototype shows «İmport»).
- Not run live: L1 / L2 (closed period; the lock form is not driven here), T (QA-SEZON Ting), F (file with BOM + CRLF,
  shared frame IM1a). L and the seedling batch are covered by `src/test/materialsImportIm3.test.tsx`.

## Owner answers (docs/questions/import-im.md, 2026-11-17)

- Q160 b: one rule for every import: «Yaz» writes only when the dry run has no XƏTA row (`writable` 0 otherwise); a row
  imported before is DƏYİŞİKSİZ, skipped, never filled; the write is all or nothing. Texts as the registry import (Q182 ..
  Q184 pattern, Q190).
- Q161 b: no «İmport» for roles without materials write (Mühasib, Baxış, Operator); the mock answers 403.
- Q162 a: no «İmport» in «Bütün bağlar»; the mock answers 422 without `farmId`.
- Q163 b: a number cell is digits, groups of three after spaces, one «,» or «.» decimal, else ««{column}» rəqəm deyil».
- Q164 a: no owner file for the stock: the template is the prototype's header line.
- Q166 b: `.xlsx` is read by the shared modal (IM1a).
- Q169 a: one leading `'` dropped (shared, `importTable.ts`).
- Q171 a: the batch has no date, its line is «{orchard} anbarı», first in FIFO.
- Q172 a: «İmport» on both segments, Anbar and Tara, opening the same import.
- Replaces the draft questions Q-IM3-1 (= Q171 a), Q-IM3-2 (= Q163 b), Q-IM3-3 (= Q172 a). New: Q187 .. Q190 in
  `MORNING_QUESTIONS.md` (rounding, preview number form, the Reyestr tab in the texts, the info note).

## Elements

| id   | element                                                                                                                                                         | prototype                        | status   | where / why                                                                                                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İmport» (outline, icon `file-input` 15, title «CSV faylından və ya Excel-dən yapışdırmaqla gətir»), before «İxrac»                                      | P:271-273                        | built    | `src/features/materials/components/MaterialsView.tsx:119-130`; live H1 equal                                                                                                    |
| I-2  | on both segments, Tara opens the same `anb` import                                                                                                              | P:17125-17126                    | built    | Q172 a; `MaterialsView.tsx:119` (no segment condition); live H2 / H3 equal                                                                                                      |
| I-3  | who sees it: writers (Sahib, Menecer) on one orchard                                                                                                            | P:17125, P:7871                  | built    | Q161 b, Q162 a: `canPurchase` (`MaterialsView.tsx:41`); live O / A1; mock 403 / 422 `src/mocks/handlers/materials.ts:1345-1352`                                                 |
| I-4  | title «İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi»                                                                                                         | P:4646, P:9421, P:17117          | built    | `src/features/materials/components/StockImportDialog.tsx:18`, `az.json` `materials.import.title`                                                                                |
| I-5  | fields and mapping labels «Material *», «Miqdar *», «Qiymət (₼/vahid)», «Qeyd»                                                                                  | P:9421                           | built    | `StockImportDialog.tsx:19-23`, `src/features/materials/importConfig.ts:25-30`; live R2 sels equal                                                                               |
| I-6  | header synonyms                                                                                                                                                 | P:9409, P:9440-9443              | built    | `importConfig.ts:4-21` + shared `autoMapColumns`; live R6 equal                                                                                                                 |
| I-7  | info line (only with body rows)                                                                                                                                 | P:4680, P:17123                  | built    | Q160 b text (Q190): `materials.import.info`; live R1                                                                                                                            |
| I-8  | template `import-sablon-anb.csv`, BOM, header line only                                                                                                         | P:9572-9573                      | built    | Q164 a: `importConfig.ts:36-39`; live H5 equal                                                                                                                                  |
| I-9  | no active farm → «əvvəl yuxarıdan bağ seçin»                                                                                                                    | P:9476, P:7638                   | n-a      | Q162 a: no button in «Bütün bağlar»; the mock answers 422 without `farmId` (AN-200)                                                                                             |
| I-10 | today in a closed period → «bu günün tarixi bağlı dövrdədir», before every other check                                                                          | P:9477, P:7754-7757, P:7977      | api-need | AN-200; mock `materials.ts:608`, `:628`; test B-34                                                                                                                              |
| I-11 | a filled Miqdar / Qiymət not a number (sign included) → ««Miqdar» rəqəm deyil» / ««Qiymət (₼/vahid)» rəqəm deyil»                                               | P:9478, P:8379-8381              | api-need | AN-200, Q163 b (whole cell), Q187 (rounding); mock `materials.ts:592-599`, `:629-630`                                                                                           |
| I-12 | material not in the orchard's catalogue (trim, Azerbaijani lower case, no ə / e folding) → «material kataloqda yoxdur: «{typed}» — əvvəl Reyestr → Materiallar» | P:9479-9480, P:8147, P:7642-7643 | api-need | AN-200, Q189; mock `materials.ts:617-619`, `:631`; a hit takes the catalogue spelling and unit                                                                                  |
| I-13 | quantity empty or ≤ 0 → «miqdar 0-dan böyük olmalıdır»                                                                                                          | P:9480                           | api-need | AN-200; mock `materials.ts:632`                                                                                                                                                 |
| I-14 | the same (material, qty, price) earlier in the file → «faylda təkrar sətir»; note aside, empty price = 0                                                        | P:9481                           | api-need | AN-200; mock `materials.ts:633`                                                                                                                                                 |
| I-15 | an opening batch imported before with the same material, original qty and price → DƏYİŞİKSİZ (skipped, Q160 b); else YENİ                                       | P:9482-9483                      | api-need | AN-200; mock `materials.ts:637-646` (`importedMilli`)                                                                                                                           |
| I-16 | preview line = normalised values (catalogue name · qty · price · note), raw when not a number                                                                   | P:9478, P:9570                   | api-need | AN-200 `values`; shared list (IM1b); Q188 (raw number form)                                                                                                                     |
| I-17 | counts line and «Yaz — {writable} qeyd»                                                                                                                         | P:9521-9522, P:9571, P:17134     | api-need | AN-200 counts, Q160 b / Q182 / Q184 shared texts; mock `materials.ts:659`                                                                                                       |
| I-18 | save: one batch per YENİ row (Anbarda, orchard, place «{orchard} anbarı», qty, unit, price or unpriced, note, import mark, no document, no money)               | P:9558-9561                      | api-need | AN-200; mock `materials.ts:1366-1390`                                                                                                                                           |
| I-19 | no date, oldest in FIFO                                                                                                                                         | P:9419-9420, P:7506-7516         | api-need | Q171 a, AN-200 (`receivedOn` null); mock `materials.ts:1391-1399`; line label `StockView.tsx:221-225`                                                                           |
| I-20 | a Ting material stays a seedling batch (crop from the catalogue material)                                                                                       | P:9559, P:8063-8065              | api-need | AN-200; mock `isSeedling` from the catalogue; test B-33                                                                                                                         |
| I-21 | audit line «Materiallar & Anbar · import · …»                                                                                                                   | P:9562                           | api-need | AN-200 (the backend writes it; the mock writes no audit)                                                                                                                        |
| I-22 | success: toast, modal closes, the stock reads re-read                                                                                                           | P:9563-9564                      | built    | toast `StockImportDialog.tsx:31` («İmport: {created} yeni, {skipped} ötürüldü», Q190); refresh `src/features/materials/api/useMaterialsMutations.ts:132-141`; live S1 / S2 / S6 |
| I-23 | the batch is its own location line «{orchard} anbarı» (the prototype merges same place + price)                                                                 | P:2995, P:7506-7516              | built    | owner Q40 (no merge), Q171 a; `StockView.tsx:221-225`; live S6 / S7                                                                                                             |
| I-24 | view role save refused by the write gate                                                                                                                        | P:7579-7585, P:9563-9564         | n-a      | Q161 b: no button; the mock answers 403 (test I-24)                                                                                                                             |
| I-25 | no-farm save toast                                                                                                                                              | P:9525                           | n-a      | unreachable in the prototype for `anb` and hidden in the app (Q162 a)                                                                                                           |
| I-26 | i18n: every `anb` text in `az.json` and `en.json`                                                                                                               | -                                | built    | `materials.import.*` (`az.json:1754`); `npm run i18n:check` ok                                                                                                                  |

## Behaviour table

Inputs on the `anb` modal, Sahib, Quba Bağı, header on, unless named. «live» = the 2026-11-17 runs; «test» =
`src/test/materialsImportIm3.test.tsx` (seen red 11 / 12 before the code, then 12 / 12 green).

| id   | input / action                                                  | prototype result                                                               | P:line              | app (built)                                                                                                    |
| ---- | --------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| B-1  | Sahib, Anbar tab, click «İmport»                                | modal `anb`, 720×388, «Yaz — 0 qeyd» grey                                      | P:17126             | same (live H4 / H4b, test I-1)                                                                                 |
| B-2  | Tara tab, click «İmport»                                        | the same `anb` modal                                                           | P:17125-17126       | same (Q172 a; live H3, test I-1)                                                                               |
| B-3  | «Nümunə şablon (CSV)»                                           | `import-sablon-anb.csv`, BOM, header line only                                 | P:9572-9573         | same (live H5, test I-8)                                                                                       |
| B-4  | template header only / blank lines                              | empty note, «Yaz — 0 qeyd»                                                     | P:4682, P:9428      | same (live R8 / R9)                                                                                            |
| B-5  | «Parsinka (stolba);10;7;köhnə dəftər»                           | YENİ «Parsinka (stolba) · 10 · 7 · köhnə dəftər»                               | P:9483              | same (live R2, test)                                                                                           |
| B-6  | «parsinka (STOLBA)»                                             | catalogue hit, shown «Parsinka (stolba)»                                       | P:9479-9480         | same; Azerbaijani case: «KARBAMİD» → «Karbamid» (test row 22)                                                  |
| B-7  | «meftil»                                                        | XƏTA kataloqda yoxdur «meftil»                                                 | P:9479              | same (live, test)                                                                                              |
| B-8  | «Yoxdur»; empty name                                            | XƏTA «… «Yoxdur» …»; «… «» …»                                                  | P:9479              | same (live, test)                                                                                              |
| B-9  | another orchard's catalogue name                                | XƏTA; the same name on its own orchard YENİ                                    | P:8147, P:7642-7643 | same: «Bordo qarışığı» XƏTA on Şamaxı, YENİ on Quba (test B-9)                                                 |
| B-10 | a stock name that is not a catalogue name («Ting (alma)»)       | XƏTA                                                                           | P:8147              | same (live «Ting (alma)», test «Alma tingi»)                                                                   |
| B-11 | a deactivated catalogue material                                | XƏTA (`regOff` filter; code only)                                              | P:8147              | n-a: the app catalogue has no deactivation yet (registry catalogue tabs AR-02); AN-200 says «active catalogue» |
| B-12 | qty «0»                                                         | «miqdar 0-dan böyük olmalıdır»                                                 | P:9480              | same (live, test)                                                                                              |
| B-13 | qty empty                                                       | «miqdar 0-dan böyük olmalıdır»                                                 | P:9480              | same (live, test)                                                                                              |
| B-14 | qty «-3»                                                        | ««Miqdar» rəqəm deyil»                                                         | P:9478              | same (live, test)                                                                                              |
| B-15 | qty «abc»                                                       | ««Miqdar» rəqəm deyil»                                                         | P:9478              | same (live, test)                                                                                              |
| B-16 | qty «3,5» / «3.5»                                               | both 3.5, line «3.5»                                                           | P:8379-8381         | same (Q188)                                                                                                    |
| B-17 | qty «1 000» / «1.000» / «1,234» / «12abc» / «1 2345» / «0,0004» | 1000 / 1 / 1.234 / 12 YENİ / - / -                                             | P:8379-8381         | 1000 / 1 / 1.234 YENİ; «12abc», «1 2345» «rəqəm deyil» (Q163 b); «0,0004» → 0 «0-dan böyük» (Q187)             |
| B-18 | price «-1»                                                      | ««Qiymət (₼/vahid)» rəqəm deyil»                                               | P:9478              | same; also «1.5.0» (test)                                                                                      |
| B-19 | price «0» / empty                                               | YENİ, unpriced; 0 and empty equal for duplicates                               | P:9481, P:9560      | same: `unitPrice` null (test I-18, S8 «Anker · 3.5 · 0» DƏYİŞİKSİZ)                                            |
| B-20 | price «2,25» on a litre material                                | «2.25 ₼/litr»                                                                  | P:9560              | 225 qepik per L (test row 17 «Topaz 100 EC · 1.5 · 2.25»)                                                      |
| B-21 | the same row twice (case, «10,0», «7.00», other note)           | the second XƏTA «faylda təkrar sətir»                                          | P:9481              | same (live, test)                                                                                              |
| B-22 | the same name and qty, other price                              | both YENİ                                                                      | P:9481              | same (live S8 «Anker · 3.5 · 1» YENİ)                                                                          |
| B-23 | re-import a saved row (note changed)                            | DƏYİŞİKSİZ, not counted                                                        | P:9482              | same (live S8, test I-15)                                                                                      |
| B-24 | re-import after the batch was spent                             | still DƏYİŞİKSİZ (original qty, code)                                          | P:9482              | same rule on `importedMilli` (mock; not run)                                                                   |
| B-25 | a «Köhnə qeyd» purchase with the same values                    | not a duplicate (code)                                                         | P:9482              | same: only `source: IMPORT` batches match (mock; not run)                                                      |
| B-26 | header switch off                                               | row 1 «… — «Miqdar» rəqəm deyil»                                               | P:9436-9443, P:9478 | same (live R4, test)                                                                                           |
| B-27 | Qiymət mapped to «— yoxdur»                                     | price dropped, duplicates re-checked                                           | P:9566              | same (live R5)                                                                                                 |
| B-28 | tab paste, other order, «Ad» / «Price»                          | auto mapping, YENİ                                                             | P:9409, P:9440-9443 | same (live R6, test)                                                                                           |
| B-29 | file with BOM + CRLF                                            | same preview as the paste                                                      | P:9574              | shared frame (IM1a), not re-run here                                                                           |
| B-30 | 70 rows, 7 unknown                                              | 43 lines, «63 yeni · … · 7 xəta», «Yaz — 63 qeyd»                              | P:9568              | 43 lines, same first / last, «63 yeni · 0 dəyişiksiz (ötürülür) · 7 xəta», «Yaz — 0 qeyd» (Q160 b; live M1/M2) |
| B-31 | «Yaz — 2 qeyd», double click                                    | one write, toast, modal closed                                                 | P:9523, P:9563-9564 | one write (in-flight guard), toast «İmport: 2 yeni, 0 ötürüldü», closed (live S1-S3, test)                     |
| B-32 | after save: stock list                                          | «Parsinka (stolba) … 2 010 ədəd», «Anker … 3.5 ədəd», place «Quba Bağı anbarı» | P:7506-7516, P:2995 | own line «Quba Bağı anbarı · 7 ₼/ədəd · 10 ədəd» first, total 1 475 (seed); no date (Q171 a, Q40; live S6)     |
| B-33 | Ting material                                                   | record with crop «Alma»                                                        | P:9559              | seedling batch of «Alma tingi (M9)» (product Alma) (test B-33)                                                 |
| B-34 | closed period covering today                                    | every row «bu günün tarixi bağlı dövrdədir»                                    | P:9477              | same, also «Yoxdur;abc» (test B-34)                                                                            |
| B-35 | «Bütün bağlar»                                                  | button, every row «əvvəl yuxarıdan bağ seçin», save silent                     | P:9476, P:9525      | no button (Q162 a; live A1, test); mock 422                                                                    |
| B-36 | Baxış                                                           | button, save refused with a toast                                              | P:7579-7585         | no button (Q161 b; live O, test); mock 403                                                                     |
| B-37 | Operator                                                        | no «İmport»                                                                    | P:17125             | no button (live O, test)                                                                                       |
| B-38 | Mühasib                                                         | no Materiallar module                                                          | -                   | reads Materiallar, no button (Q161 b; live O, test)                                                            |
| B-39 | Menecer                                                         | not verified (no login)                                                        | P:17125, P:7871     | button (live O, test)                                                                                          |
| B-40 | Aqronom                                                         | no Materiallar module                                                          | -                   | no module (`/orchards`, anb-app)                                                                               |
| B-41 | Escape / outside click / «Bağla»                                | Escape and outside keep it; «Bağla» closes                                     | P:4642, P:4684      | shared frame: all three close (OQ-18 / OQ-24; live H6)                                                         |
| B-42 | dry run fails; save fails                                       | n-a (local)                                                                    | -                   | shared frame: error text in the preview; save toast, modal stays (test B-42)                                   |
| B-43 | 390                                                             | «İmport» 93×36 at 14,151 before «İxrac» 117,151; modal 350 wide                | P:271-273           | equal (live 390 H1 / H4 / R1)                                                                                  |
| B-44 | the same write sent twice                                       | the second run DƏYİŞİKSİZ for every saved row                                  | P:9482              | same: `{created: 0, skipped: n}` (test I-15); no idempotency key needed                                        |

## Seed needs (MSW)

- S-1 done: `POST /v1/imports/stock` (`src/mocks/handlers/materials.ts:1345`), rules `planStockImport` (`:607`).
- S-2: the catalogue is the seed `MATERIALS` per orchard; no inactive material (B-11 n-a); the Ting material «Alma
  tingi (M9)» (product Alma) serves B-33.
- S-3 done: the batch carries `source: IMPORT`, `receivedOn: null`, `docNo` «{orchard} anbarı», `importedMilli`, note;
  the stock, summary and batches reads include it.
- S-4: the closed period is set in the test through `FARM_SETTINGS.f1.lockDate` (B-34).

## API needs

- AN-165: replaced by AN-200 (`docs/API_NEEDS.md`).
- AN-200: the endpoint, dry run, write, batch fields, FIFO place, roles, audit (draft placeholders AN-new-anb-1 .. 6).

## Not verified

- Menecer in the prototype (no login in the owner data).
- B-24, B-25 run on neither side (code only in the prototype; the mock rule is the same key).
- The value strip / unpriced banner after an import in the prototype (the app re-reads them from the mock summary).
- «Bütün bağlar» at 390 in the prototype; the app run at 390 skips A1 (no phone farm switcher step in the script).
- The audit line (the mock writes none).
- How the lock dialog should count an undated opening batch (the mock leaves it out).
