# Inventory: materials - header «İmport», opening stock `anb` «Anbar ilkin qalığı — «köhnə qeyd» kimi» (group IM, slice IM3, audit M-04)

Status: draft (2026-11-17, group IM step 1: inventory + live runs, nothing built)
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
API: AN-165 (open, `docs/API_NEEDS.md:178`; its text names «place» and «date» columns the prototype does not have, to be
rewritten at build, see API needs), placeholders AN-new-anb-1 .. AN-new-anb-6 below.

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

## Elements

Status column = the planned status at build (nothing is built yet).

| id   | element                                                                                                                                                                                                                                                                                             | prototype                        | status (planned) | where / why                                                                                                                        |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İmport» (outline, icon `file-input` 15, title «CSV faylından və ya Excel-dən yapışdırmaqla gətir»), before «İxrac»                                                                                                                                                                          | P:271-273                        | built            | `MaterialsView.tsx:109-140` actions; live box 93×34 at 980,98 (Anbar) / 911,98 (Tara), 390 93×36 at 14,151                         |
| I-2  | shown on both segments: Anbar and Tara (`impHdrImpOn` checks only the view), on Tara it opens the same `anb` import                                                                                                                                                                                 | P:17125-17126                    | built (Q-IM3-3)  | live H2 / H3                                                                                                                       |
| I-3  | who sees it: prototype = every Materiallar reader with money (`canSeeMoney`), also the view role Baxış and «Bütün bağlar»; app = writers (Sahib, Menecer) on one farm only, by OQ-25 a (view roles get no write buttons) and OQ-2 c («Bütün bağlar» is view only, as «Alış» `MaterialsView.tsx:40`) | P:17125, P:7871                  | built            | owner OQ-25 a, OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, `:46-49`); Operator has no money: hidden in both                   |
| I-4  | title «İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi» (`impLbl`)                                                                                                                                                                                                                                  | P:4646, P:9421, P:17117          | built            | shared frame IM1a with the `anb` label                                                                                             |
| I-5  | fields and mapping labels: «Material *», «Miqdar *», «Qiymət (₼/vahid)», «Qeyd»                                                                                                                                                                                                                     | P:9421                           | built            | live R2 `sels`                                                                                                                     |
| I-6  | header synonyms (contains, after İ→i, I→ı, lower case): Material `ad, name, müştəri, musteri, təchizatçı, techizatci, kateqoriya, sort, material, əməliyyat, emeliyyat`; Miqdar `fakt, kəmiyyət, kemiyyet, miqdar, qty`; Qiymət `qiymət, qiymet, price`; Qeyd `qeyd, note, izah`                    | P:9409, P:9440-9443              | built            | client mapping (shared, IM1a); live R6 «Ad» → Material, «Price» → Qiymət                                                           |
| I-7  | info line (only with body rows) «Hər sətir anbara bir partiya kimi düşür (aktiv bağ). Kassa, borc və məsrəf YARANMIR — … XƏTA sətirləri yazılmır — qalanlar yazılır.»                                                                                                                               | P:4680, P:17123                  | built            | verbatim in Live runs                                                                                                              |
| I-8  | template «Nümunə şablon (CSV)» → `import-sablon-anb.csv`, BOM, «Material;Miqdar;Qiymət (₼/vahid);Qeyd» + newline, no sample row                                                                                                                                                                     | P:9572-9573                      | built            | client file of the field labels (shared, IM1a); no anbar file in `sources/import-sablonlar/`                                       |
| I-9  | row rule 1: no active farm → XƏTA «əvvəl yuxarıdan bağ seçin»                                                                                                                                                                                                                                       | P:9476, P:7638                   | n-a in the app   | unreachable: the button is hidden under «Bütün bağlar» (I-3); the backend still refuses a call without `farmId` (AN-new-anb-1)     |
| I-10 | row rule 2: today in a closed period of the farm → «bu günün tarixi bağlı dövrdədir» (before every other check)                                                                                                                                                                                     | P:9477, P:7754-7757, P:7977      | api-need         | AN-new-anb-2 (dry run per row); the mock's `isLocked(farmId, today)` (`src/mocks/handlers/materials.ts:22`)                        |
| I-11 | row rule 3: a filled Miqdar / Qiymət not a number or < 0 → ««Miqdar» rəqəm deyil» / ««Qiymət (₼/vahid)» rəqəm deyil» (no raw value suffix, unlike Registry); number parse `_pnum`                                                                                                                   | P:9478, P:8379-8381              | api-need         | AN-new-anb-2; parse rule Q-IM3-2                                                                                                   |
| I-12 | row rule 4: material not in the farm's active catalogue (base + farm's own, deactivated out; trim + lower case, no ə/e folding) → «material kataloqda yoxdur: «{typed}» — əvvəl Reyestr → Materiallar»; empty name gives «»; a hit takes the catalogue spelling and unit                            | P:9479-9480, P:8147, P:7642-7643 | api-need         | AN-new-anb-2; mock catalogue `src/mocks/handlers/materials.ts:575-590`                                                             |
| I-13 | row rule 5: quantity ≤ 0 or empty → «miqdar 0-dan böyük olmalıdır» (negative is caught by rule 3 first)                                                                                                                                                                                             | P:9480                           | api-need         | AN-new-anb-2                                                                                                                       |
| I-14 | row rule 6: the same (catalogue name, quantity, price) earlier in the file → «faylda təkrar sətir»; the note does not count; «10» = «10,0», «7» = «7.00», empty price = 0                                                                                                                           | P:9481                           | api-need         | AN-new-anb-2                                                                                                                       |
| I-15 | row rule 7: an existing imported record of the farm (not a purchase, not cancelled) with the same name, ORIGINAL quantity (`qty0`) and price → DƏYİŞİKSİZ; else YENİ. No YENİLƏMƏ, no BAZA for `anb`                                                                                                | P:9482-9483                      | api-need         | AN-new-anb-2                                                                                                                       |
| I-16 | preview line = the normalised values «{catalogue name} · {qty} · {price} · {note}» (numbers as the backend normalises them: «3,5» → «3.5», «1 000» → «1000»), empty values left out                                                                                                                 | P:9478, P:9570                   | api-need         | AN-new-anb-2 returns each row's normalised values; the frontend only joins them (shared list, IM1b)                                |
| I-17 | counts line «{yeni} yeni · 0 yeniləmə · 0 baza (keçilir) · {eyni} dəyişiksiz · {xeta} xəta» and «Yaz — {yeni} qeyd»                                                                                                                                                                                 | P:9521-9522, P:9571, P:17134     | api-need         | AN-new-anb-2 counts; shared frame IM1b                                                                                             |
| I-18 | save writes one stock batch per YENİ row: state Anbarda, the active farm, place «{farm} anbarı», qty and original qty, unit from the catalogue, price «{p} ₼/{unit}» or unpriced when empty / 0, the note, an import mark, no purchase document, no cash / debt / expense                           | P:9558-9561                      | api-need         | AN-new-anb-3 (write), AN-new-anb-4 (batch fields); mock precedent `src/mocks/handlers/materials.ts:742-743`                        |
| I-19 | the batch has no date and is the oldest in FIFO (consumed first)                                                                                                                                                                                                                                    | P:9419-9420, P:7506-7516         | api-need         | AN-new-anb-4; app line label «{docNo} · {date}» needs a date (`StockView.tsx:221`): Q-IM3-1                                        |
| I-20 | a Ting-category material carries its crop (`crop` from the catalogue)                                                                                                                                                                                                                               | P:9559, P:8063-8065              | api-need         | AN-new-anb-4 (`isSeedling` / crop from the catalogue); live T3 `crop 'Alma'`                                                       |
| I-21 | audit «Materiallar & Anbar» · import · «Anbar ilkin qalığı — «köhnə qeyd» kimi — CSV/paste: {yeni} yeni · 0 yeniləndi · 0 baza-keçildi · {eyni} dəyişiksiz · {xeta} xəta»                                                                                                                           | P:9562                           | api-need         | AN-new-anb-5 (the backend writes it)                                                                                               |
| I-22 | success: toast «İmport: {yeni} yeni, 0 yeniləndi», modal closes and resets; the stock list, the category cards, the value strip, the state cards and the unpriced banner re-read                                                                                                                    | P:9563-9564                      | built            | query invalidation of the materials stock reads (stock, stock-summary, batches); figures from the backend (AN-78)                  |
| I-23 | the stock list shows the new batch as its own location row «{farm} anbarı» (the prototype merges it with an existing row of the same place and price: «Quba Bağı anbarı · 7 ₼/ədəd · 33»)                                                                                                           | P:2995, P:7506-7516              | built            | no merging in the frontend (owner Q40, map «What the app gets» `:280-288`); live S6 / S7                                           |
| I-24 | view role save: prototype refuses at the write gate, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», closes, audits «rədd edildi»                                                                                                                                                  | P:7579-7585, P:9563-9564         | n-a in the app   | no button for view roles (I-3, OQ-25 a); the backend answers 403 to a direct call (AN-new-anb-1)                                   |
| I-25 | no-farm save toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).»                                                                                                                                                                                                  | P:9525                           | n-a              | unreachable in the prototype for `anb`: under «Bütün bağlar» every row is XƏTA (I-9), N = 0, the click does nothing (live A3 / A4) |
| I-26 | i18n: every `anb` text in `az.json` and `en.json`                                                                                                                                                                                                                                                   | -                                | built            | `npm run i18n:check`                                                                                                               |

## Behaviour table

Inputs on the `anb` modal, Sahib, Quba Bağı, header on, unless named. «live» = the 2026-11-17 runs above; «code» = read
from the P:line only. The app column is filled at build.

| id   | input / action                                                        | prototype result                                                                         | P:line              | app (planned)                                                                              |
| ---- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| B-1  | Sahib, Anbar tab, click «İmport»                                      | live: modal `anb`, 720×388, «Yaz — 0 qeyd» grey                                          | P:17126             | same, shared frame                                                                         |
| B-2  | Tara tab, click «İmport»                                              | live: the same `anb` modal                                                               | P:17125-17126       | same (Q-IM3-3 default a)                                                                   |
| B-3  | «Nümunə şablon (CSV)»                                                 | live: `import-sablon-anb.csv`, BOM, header line only                                     | P:9572-9573         | same file                                                                                  |
| B-4  | paste the template header only / blank lines                          | live: empty note, «Yaz — 0 qeyd»                                                         | P:4682, P:9428      | same                                                                                       |
| B-5  | valid row «Parsinka (stolba);10;7;köhnə dəftər»                       | live: YENİ, line «Parsinka (stolba) · 10 · 7 · köhnə dəftər»                             | P:9483              | YENİ from the mock dry run                                                                 |
| B-6  | name in another case «parsinka (STOLBA)»                              | live: catalogue hit, shown as «Parsinka (stolba)»                                        | P:9479-9480         | same (mock)                                                                                |
| B-7  | name with e for ə «meftil»                                            | live: XƏTA «material kataloqda yoxdur: «meftil» — əvvəl Reyestr → Materiallar»           | P:9479              | same (mock)                                                                                |
| B-8  | unknown name «Yoxdur»; empty name                                     | live: XƏTA «… «Yoxdur» …»; «… «» …»                                                      | P:9479              | same (mock)                                                                                |
| B-9  | another farm's catalogue name «QA-S Bel» on Quba Bağı                 | live: XƏTA kataloqda yoxdur; the same name on QA-SEZON: YENİ                             | P:8147, P:7642-7643 | same (mock catalogue per farm)                                                             |
| B-10 | a seed stock name that is not a catalogue name «Ting (alma)»          | live: XƏTA kataloqda yoxdur                                                              | P:8147              | same: only catalogue names                                                                 |
| B-11 | a deactivated catalogue material                                      | code: XƏTA kataloqda yoxdur (`regOff` filter)                                            | P:8147              | same (mock: inactive catalogue rows out)                                                   |
| B-12 | qty «0»                                                               | live: «miqdar 0-dan böyük olmalıdır»                                                     | P:9480              | same                                                                                       |
| B-13 | qty empty                                                             | live: «miqdar 0-dan böyük olmalıdır»                                                     | P:9480              | same                                                                                       |
| B-14 | qty «-3»                                                              | live: ««Miqdar» rəqəm deyil»                                                             | P:9478              | same                                                                                       |
| B-15 | qty «abc»                                                             | live: ««Miqdar» rəqəm deyil»                                                             | P:9478              | same                                                                                       |
| B-16 | qty «3,5» (comma) / «3.5» (dot)                                       | live: both 3.5, line «3.5»                                                               | P:8379-8381         | same value; display per Q-IM3-2                                                            |
| B-17 | qty «1 000» / «1.000» / «1,234» / «12abc»                             | live: 1000 / 1 / 1.234 / 12 (YENİ)                                                       | P:8379-8381         | Q-IM3-2 (default b: «12abc» → «rəqəm deyil»)                                               |
| B-18 | price «-1»                                                            | live: ««Qiymət (₼/vahid)» rəqəm deyil»                                                   | P:9478              | same                                                                                       |
| B-19 | price «0» / empty                                                     | live: YENİ, saved unpriced «—»; 0 and empty are equal for duplicates                     | P:9481, P:9560      | unpriced batch                                                                             |
| B-20 | price «2,25» on a litr material                                       | live: saved «2.25 ₼/litr»                                                                | P:9560              | 225 qepik, unit from the catalogue                                                         |
| B-21 | same row twice (case, «10,0», «7.00», other note)                     | live: second row XƏTA «faylda təkrar sətir»                                              | P:9481              | same (mock)                                                                                |
| B-22 | same name and qty, other price                                        | live: both YENİ                                                                          | P:9481              | same                                                                                       |
| B-23 | re-import a saved row (note changed)                                  | live: DƏYİŞİKSİZ, not counted in «Yaz — N»                                               | P:9482              | same (mock keeps the imported batches' original qty)                                       |
| B-24 | re-import after the imported batch was spent / counted                | code: still DƏYİŞİKSİZ (original qty `qty0`)                                             | P:9482              | same (AN-new-anb-4 original qty)                                                           |
| B-25 | a «Köhnə qeyd» purchase with the same name, qty, price exists         | code: not a duplicate (only `imp` records without a purchase)                            | P:9482              | same                                                                                       |
| B-26 | header switch off                                                     | live: header line becomes row 1, «Miqdar» rəqəm deyil (number check before catalogue)    | P:9436-9443, P:9478 | same order (mock)                                                                          |
| B-27 | Qiymət mapped to «— yoxdur»                                           | live: every row unpriced, duplicates re-checked                                          | P:9566              | mapped rows re-sent to the dry run (IM1b)                                                  |
| B-28 | tab-separated paste, columns in another order, «Ad» / «Price» heads   | live: auto mapping by synonyms, YENİ                                                     | P:9409, P:9440-9443 | same client mapping                                                                        |
| B-29 | file with BOM + CRLF                                                  | live: same preview as the paste                                                          | P:9574              | same (shared, IM1a)                                                                        |
| B-30 | 70 rows, 7 unknown                                                    | live: 43 lines (first 40 + later errors), «63 yeni · … · 7 xəta», «Yaz — 63 qeyd»        | P:9568              | same list rule (shared, IM1b)                                                              |
| B-31 | «Yaz — 2 qeyd», double click                                          | live: one write (2 records), toast «İmport: 2 yeni, 0 yeniləndi», modal closed           | P:9523, P:9563-9564 | one request (in-flight guard, owner rule request buttons), toast, close, stock re-read     |
| B-32 | after save: stock list                                                | live: «Parsinka (stolba) … 2 010 ədəd», new «Anker … 3.5 ədəd», place «Quba Bağı anbarı» | P:7506-7516, P:2995 | own location row «Quba Bağı anbarı» per batch (Q40); label per Q-IM3-1                     |
| B-33 | Ting material on QA-SEZON                                             | live: record with crop «Alma»                                                            | P:9559              | seedling batch with its crop (mock)                                                        |
| B-34 | closed period covering today                                          | live: every row «bu günün tarixi bağlı dövrdədir», «Yaz — 0 qeyd»                        | P:9477              | same per row from the mock dry run (`isLocked`)                                            |
| B-35 | «Bütün bağlar»                                                        | live: button shown, every row «əvvəl yuxarıdan bağ seçin», save disabled, click silent   | P:9476, P:9525      | no button (OQ-2 c, as «Alış»)                                                              |
| B-36 | Baxış (view role with money)                                          | live: button, dry run YENİ, save → «YALNIZ BAXIR» toast, modal closes, nothing written   | P:7579-7585         | no button (OQ-25 a); a direct call → 403                                                   |
| B-37 | Operator (no money)                                                   | live: no «İmport»                                                                        | P:17125             | no button                                                                                  |
| B-38 | Mühasib                                                               | live: no Materiallar module                                                              | -                   | app Mühasib reads Materiallar (view role, `permissions.ts:3-5`): no button (OQ-25 a)       |
| B-39 | Menecer                                                               | not verified (no login in the owner data); code: sees it (money reader, write role)      | P:17125, P:7871     | button (writer)                                                                            |
| B-40 | Aqronom                                                               | live: no Materiallar module                                                              | -                   | no module (`/orchards`)                                                                    |
| B-41 | Escape / click outside / «Bağla»                                      | live: Escape and outside keep it; «Bağla» closes without writing                         | P:4642, P:4684      | shared frame (IM1a)                                                                        |
| B-42 | dry run request fails; save request fails                             | n-a (local)                                                                              | -                   | shared frame (IM1b): error state with retry; save failure toast, modal stays with its text |
| B-43 | 390                                                                   | live: «İmport» 93×36 at 14,151 before «İxrac» 117,151; modal 350 wide                    | P:271-273           | same row order; «İxrac» moves right of «İmport»                                            |
| B-44 | the same file saved twice in two sessions (retry after a network cut) | code: the second run is DƏYİŞİKSİZ for every saved row                                   | P:9482              | same (mock dry run + write are one rule); idempotency key on the write (AN-new-anb-3)      |

## Seed needs (MSW)

- S-1: an import endpoint pair in `src/mocks/handlers/materials.ts`: dry run (rows in, per-row status / message /
  normalised values / counts out) and write (the same rule again, then batches); rules I-10 .. I-15 in this order.
- S-2: catalogue reads per farm as today (`:575-590`) plus one inactive catalogue material on Quba Bağı for B-11, and one
  Ting-category material with a crop for B-33 (the seed has «Ting» items, check which carry a crop at build).
- S-3: the batch gets the import fields (source value for an import, no document, place «{farm} anbarı», original qty,
  note); the stock / stock-summary / batches reads include it (oldest first per Q-IM3-1).
- S-4: a closed period reachable for B-34: the mock lock of a farm set to a date ≥ today by the existing lock form (or a
  seed farm with a future lock).
- Reachable states: «Bütün bağlar» (teskilat@), view roles (baxis@, muhasib@), Operator (operator@), Menecer (menecer@),
  an empty orchard (yeni@: empty catalogue → every name XƏTA).

## API needs

- AN-165 (open, exists): rewrite at build. The prototype has no «place» and no «date» column: the rows are
  (material, quantity, unit price?, note?) for the active farm; place is «{farm} anbarı» and the batch has no date.
- AN-new-anb-1: `POST /v1/stock/imports/preview` and `POST /v1/stock/imports` (names inferred) for the farm in the body;
  writers only (Sahib, Menecer; 403 otherwise); a call without a farm is refused.
- AN-new-anb-2: the dry run returns per row `{line, status YENİ | DƏYİŞİKSİZ | XƏTA, message?, values (catalogue name,
unit, normalised qty, price, note)}` and the counts; rules I-10 .. I-15 in the prototype order with its texts.
- AN-new-anb-3: the write re-runs the rule, writes YENİ rows only, returns the counts; `clientUuid` idempotency as the
  purchase write (`src/mocks/handlers/materials.ts:1017-1018`).
- AN-new-anb-4: the batch: Anbarda, the farm, no purchase document, place «{farm} anbarı», qty = original qty, price per
  unit or unpriced, note, an import mark, seedling crop from the catalogue, FIFO position per Q-IM3-1 (prototype: oldest);
  no kassa, debt or expense line.
- AN-new-anb-5: the audit line I-21 (module «Materiallar & Anbar», action import).
- AN-new-anb-6: the stock figures (value strip, unpriced banner count, state cards, category cards) include the imported
  batches (AN-78 reads; nothing computed in the frontend).

## Not verified

- Menecer (no login in the owner data); B-39 is code only.
- B-11 (deactivated catalogue material), B-24 (re-import after the batch was spent), B-25 (a «Köhnə qeyd» purchase with
  the same values), B-44: code only.
- The value strip / unpriced banner after an import (not read after the save; the stock rows were).
- «Bütün bağlar» at 390 (the phone farm switcher click timed out in `anb-proto.mjs`); 1280 covered.
- The audit row in the Audit screen (read from the prototype's stored `userAudit`, not opened in Audit).
- The closed-period run used a seeded lock value (`2099-01-01`), not a lock saved through the form in the same run.

## Owner questions

- Q-IM3-1 Date and FIFO place of an imported opening batch. Context: the app's stock location line is «{document} ·
  {date}» (`StockView.tsx:221`) and FIFO follows the receipt day; the prototype's import record has no date and no
  document and is consumed first (P:9419-9420 «partiya tarixsizdir → FIFO-da ən köhnə», P:7506-7516); live record `buy
null`, place «Quba Bağı anbarı». Choices: a) as the prototype: no date, line «Quba Bağı anbarı», oldest in FIFO;
  b) the import day as its date, line «Quba Bağı anbarı · 17.11.2026», FIFO by that day (spent after older purchases);
  c) a date column in the file (AN-165's old text). Default: a.
- Q-IM3-2 Number cells. Context: the prototype takes the leading number of a cell: «12abc» → 12, «1.000» → 1, «1,234» →
  1.234, «1 000» → 1000 (P:8379-8381; live R2 rows 13, 21, 22, 12); the app's number fields reject «12abc»
  (`toScaled`, `src/features/field-work/format.ts:88-90`). Choices: a) as the prototype; b) the whole cell must be a
  number (digits, one «,» or «.» decimal, space thousands allowed), else ««Miqdar» rəqəm deyil». Default: b (a typo must
  not become a quantity).
- Q-IM3-3 «İmport» on the Tara tab. Context: the prototype shows «İmport» on both segments and on Tara it opens the
  material stock import (live H2 / H3, P:17125-17126), next to «Yeni tara qəbzi». Choices: a) as the prototype, on both
  segments; b) only on the Anbar segment. Default: a.
- Not asked (an owner answer exists): «Bütün bağlar» and view roles get no «İmport» (OQ-2 c, OQ-25 a), rows I-3, I-9,
  I-24, B-35, B-36, B-38.
