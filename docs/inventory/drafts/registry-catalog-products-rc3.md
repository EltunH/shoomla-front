# Inventory: registry catalogue - «Məhsullar» (products) tab, product category chips and «Məhsul kateqoriyası» (S3 RC3)

Status: draft
Scope: group RC (registry catalogue tabs), slice RC3, audit AR-02 part 1 (`docs/AUDIT_2026-11-03.md:170`), plan
`task_plan.md:665-682`. Tab-specific rows of «Məhsullar» (`products`): the rows and the live «Sortlar» column, the
category chip strip (filter, pencil, ×, «Yeni kateqoriya»), the «Yeni məhsul» add / edit / delete, the «Məhsul
kateqoriyası» (`prodcat`) add / rename / delete, the product switch and what it hides, the detail, roles, «Bütün
bağlar», phone. The shared frame (tab switch, list card, search, sort, generic cells, switch look, detail / delete /
add-edit modal frames, phone card frame, roles, the «Bütün bağlar» create toast) is RC1
(`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`, cited «frame: RC1 I-n»); not repeated here.
Prototype: P:2738-2749 (chip strip markup), P:4245 (new category input); logic P:7090-7094 (seed rows), P:7574
(farm stamp), P:7588, P:7596 (auto audit, default toast), P:7634-7645 (`regOff`, `_pFarm`, `_catRows`, `_catMine`,
`_catTab`), P:7747 (`_nrmNm`), P:7953 (`sortsByProduct`), P:7957-7959 (`productNames`), P:7967-7973 (`_varOff`,
`_sortsOf`), P:9623 (`_regSwitchTabs`), P:9628-9639 (`_regUserOf`), P:9664-9665, P:9672 (delete), P:9699-9704
(delete impact, tab label), P:9725 (edit open), P:9736-9753 (switch key, toast, cells, `_canWriteReg`,
`_regActionable`), P:9756 (columns), P:9807-9821 (rows, chips, `prodCatAddGo`), P:9904-9908, P:9921-9926 (detail),
P:10026-10068 (detail cells, row dim, phone cards), P:16329-16330 (`_prodCatBase`, `_prodCatOpts`), P:16342,
P:16345 (forms), P:16360 (title), P:16410, P:16415, P:16426 (addcat option and gate), P:16466, P:16473-16477
(edit save), P:16523 (create needs an orchard: `product` yes, `prodcat` no), P:16576-16584 (create), P:16626,
P:16633 (header «+»), P:16758 (primary label). Readers of `productNames`: P:12329, P:12901, P:13282, P:16356; of
`_sortsOf`: P:9699, P:9808, P:9906, P:12251, P:13283, P:13450, P:13548. Every P:line above re-read in the 2026-11-03
file on 2026-11-18.
Map: `wiki/prototype/Registry Catalog Logic.md` §1 (`:22-48`), §2 (`:50-115`), «Live checks» (`:274-313`),
«What the app gets from the backend» (`:315-324`).
Gate: docs/inventory/gates/registry-catalog-rc.md (one group gate for RC, repo `CLAUDE.md` «Group run order»)
API: AN-136 (`systemKey` + `active` per catalogue row, `docs/API_NEEDS.md:149`), AN-11 (name rule, `:24`), AN-33
(variety create, `:46`); frame needs AN-new-RC1-1 (list contract), AN-new-RC1-3 (delete impact), AN-new-RC1-5
(duplicate 409), AN-new-RC1-8 (audit); proposed AN-new-RC3-1 .. AN-new-RC3-5 («Proposed API needs», not filed).

Status words as in the earlier drafts (IM1b at `b27d5d0`): «to build» = client work this slice builds (becomes `built`
with its `path:line`); `api-need` = built against the MSW mock, the real API is a need; `n-a` = never user-facing.
Nothing of this tab exists in the app today (no catalogue route, `src/features/registry/` holds parties only; live
`rc3-app-readers.mjs` «registry nav»: Müştərilər only).

## Live runs (2026-11-18)

Prototype: `scripts/parity/s3-rc/rc3-products.mjs` (helpers `scripts/parity/s3-rc/rc3-lib.mjs`), owner export
`agri-data-2026-11-03.json`, Sahib, Quba Bağı unless named. Parts and outputs in `scripts/parity/s3-rc/out/`:
`rc3-products-1280-{view,chips,add,dup,edit,prodcat,spread,extra,detail,switch,allfarms,ro}.txt`,
`rc3-products-390-{view,add,detail,chips,allfarms}.txt` (390 `add` / `allfarms` stop at the first table-only step:
the phone has cards, no table rows; the phone facts used below are those printed before the stop).
App: `scripts/parity/s3-rc/rc3-app-readers.mjs` (GET answers the app's own screens fetch), outputs
`rc3-app-readers-{sahib,sezon,teskilat}.txt`, re-run after the coordinator's note that the dev server was broken
12:30-13:00 (the first run at that time had a login timeout; the re-run logs in).

### Prototype, observed (live)

- 1280, Quba Bağı: title «Məhsullar», subtitle «Reyestr · 4 qeyd»; header only «Yeni məhsul» 126×32 at 1124,100 (no
  «İmport» / «İxrac» on this tab). Columns «MƏHSUL · KATEQORIYA · VAHID · SORTLAR · STATUS · ''». Rows: «Alma · Meyvə
  · kq / ton · Golden, Fuji, Gala, Rozblov · switch · (empty)», «Üzüm · Meyvə · kq / ton · Mədrəsə, Bayanşirə»,
  «Nar · Meyvə · kq · Gülöyşə», «QA-Fındıq · Meyvə · kq · — · switch · Redaktə et 32×32». Switch 40×22 #16a34a,
  title «Aktivdir». The seed's fourth column «Golden, Fuji, Gala» (P:7091) is not shown: «Rozblov» comes from the live
  `_sortsOf`.
- Chip strip at 266,154 984×29, gap 6, margin-bottom 12, wrap. Caption «KATEQORIYALAR» 10.5px / 700 #94a3b8,
  letter-spacing .63px (.06em), upper case, margin-right 4. Chips: «Hamısı · 4» 86×29 on (#f0fdf4 / #15803d /
  border #16a34a), «Meyvə · 4» 86×29 off (#fff / #64748b / border #e2e8f0), «Sirf test ucun · 0» 124×29; all 12px /
  700, padding 6px 13px, radius 999. After the user chip: pencil button 15×20 (icon 11×11 #94a3b8, title «Adı dəyiş —
  bütün məhsullara yayılır»), × button 16×20 (icon 12×12 #dc2626, title «Sil»). «Yeni kateqoriya» 136×29, dashed
  #cbd5e1, #475569, icon `plus`.
- Chip clicks (`…-chips.txt`): «Meyvə» → on, 4 rows; the same chip again → «Hamısı» on; «Sirf test ucun» → subtitle
  «Reyestr · 0 qeyd», table header only, no empty text (`…-extra.txt` X empty filter); double click on a chip → two
  toggles, no filter.
- «Yeni məhsul» (`…-add.txt`): card 880×422 at 200,239 (three fields still give 880 at 1280), padding 0 34px; «Ad *»
  placeholder «məs. Fındıq» `maxLength` 120; «Kateqoriya *» select default «Meyvə», options the 10 base + «Sirf test
  ucun» + «+ Yeni kateqoriya əlavə et»; «Vahid (istəyə bağlı)» placeholder «məs. kq / ton». Gate: «», «A», « A »,
  « » grey #cbd5e1 `not-allowed`; «Al», «12» green. «+ Yeni kateqoriya…» adds the input «yeni kateqoriya adı — məs.
  Sitrus» 812×40, border #86efac, #f0fdf4, 13px (card 880×470); gate «», «S», « S » grey, «Si» green. Tab from the
  name twice lands in «Vahid». Escape and a click at 5,5 keep the modal open.
- Create: « Fındıq » + unit « kq » → row «Fındıq · Meyvə · kq · —», toast «Yadda saxlanıldı», stored
  `{name:'Fındıq', cat:'Meyvə', unit:'kq', farm:'f1'}`, audit «yaradıldı» «— → məhsul: Fındıq (Meyvə · kq) · Quba
  Bağı». New category «MEYVƏ» → the row gets «Meyvə», no category toast. New category «meyve» → toasts «Kateqoriya
  əlavə olundu: meyve» and «Yadda saxlanıldı», a second chip «meyve · 1» next to «Meyvə · 6» (case-insensitive check
  only, P:16581). New category «sitrus» → «Sitrus». Double click on «Əlavə et» («Ərik»): one row, the second click opens
  the detail of «Ərik» behind the closed modal (`…-extra.txt`).
- Duplicates (`…-dup.txt`): «alma», «ALMA», «Armud» (no row, a `sortsByProduct` key), «şaftalı», «saftali»,
  «qa-findiq», «QA Fındıq», «Nar » → toast ««{typed}» adlı məhsul artıq var.» («Nar» trimmed), the modal stays open.
  «QA-Fındıq» switched off → the create is accepted: a second «QA-Fındıq» row (unit «—»). «nar» while Nar is off →
  still the duplicate toast. «Gilas» (a QA-SEZON product) in Quba Bağı → accepted (per orchard).
- Edit (`…-edit.txt`): «Redaktə — məhsul» 880×463, fields prefilled «QA-Fındıq» / «Meyvə» / «kq», amber edit note,
  «Yadda saxla» 117×39, «Sil» 45×39 (border #fecaca, #dc2626), «Ləğv et». Rename to «Alma» → saved, two «Alma» rows,
  both «Golden, Fuji, Gala, Rozblov», toast «Alma yeniləndi», audit «məhsul: QA-Fındıq → Alma · Quba Bağı». Category
  «Sirf test ucun» + empty unit → row «QA-Fındıq · Sirf test ucun · — · —», chip «Sirf test ucun · 1». Saving
  unchanged values → toast «QA-Fındıq yeniləndi» and a second audit row «məhsul: QA-Fındıq · Quba Bağı».
- Delete via the edit modal «Sil» (`…-edit.txt`): dialog «Silinsin?» 880×255, «QA-Fındıq — Məhsullar siyahısından
  silinəcək.», «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», audit note; «Ləğv et» closes only the dialog;
  «Sil» → toast «QA-Fındıq silindi», row gone, only the Quba Bağı row removed (f2 / Test / QA-Bağ rows stay), audit
  «silindi» «məhsul: QA-Fındıq · Quba Bağı · surət — vahid —» (the snapshot unit «—» although the row had «kq»: the
  edit before had emptied it).
- «Məhsul kateqoriyası» (`…-prodcat.txt`): card 420×266 at 430,317, title «Məhsul kateqoriyası», «Ad *» placeholder
  «məs. Sitrus»; gate «», «A», « A » grey, «Ab» green. «meyve» → toast ««Meyvə» kateqoriyası artıq var.», modal
  closes; «SIRF TEST UCUN» → ««Sirf test ucun» kateqoriyası artıq var.»; «Üzüm» (a base category) → ««Üzüm»
  kateqoriyası artıq var.»; «cekirdekli-meyve» is not equal to «Çəyirdəkli meyvə» by `_nrmNm` (k ≠ y) and is saved.
  « Tropik » → chip «Tropik · 0» with pencil and ×, toast «Yadda saxlanıldı», audit «— → məhsul kateqoriyası:
  Tropik» (no orchard suffix). Pencil → «Redaktə — Məhsul kateqoriyası» 420×341, «Yadda saxla», no «Sil». Rename
  «Tropik» → «Meyvə» (a base name) is saved: `userProdCats` holds «Meyvə», the «Meyvə» chip now has pencil and ×,
  toast «Meyvə yeniləndi», audit «məhsul kateqoriyası: Tropik → Meyvə»; the product select shows «Meyvə» once.
- Rename spreading (`…-spread.txt`): «Limon» created in Quba Bağı with the new category «Tropik» (toasts «Kateqoriya
  əlavə olundu: Tropik», «Yadda saxlanıldı»); in QA-SEZON the chip «Tropik · 0» shows; rename there to «Tropik2» →
  back in Quba Bağı the row is «Limon · Tropik2» and the chip «Tropik2 · 1» (verified live: the rename reaches every
  orchard's products).
- Delete a used category (`…-extra.txt`): × on «Tropik» (Limon uses it) → «Tropik — Məhsul kateqoriyaları
  siyahısından silinəcək.» + amber «Bu qeydlə bağlı 1 məhsul var — silinsə tarixçə köhnə adla qalır (kağız-dəftər
  prinsipi).»; «Sil» → toast «Tropik silindi», audit «məhsul kateqoriyası: Tropik · surət — 1 məhsulda istifadə — ad
  qeydlərdə qalır»; the chip «Tropik · 1» stays (now without pencil / ×, it is collected from the rows) and still
  filters; the product category select loses the deleted name (`…-spread.txt` S options after the delete of «Sirf
  test ucun»). What the edit of a product of a deleted category shows was not driven (code: the select value is not
  among its options, P:16415, P:9725).
- Detail (`…-detail.txt`): «Alma» 880×360: «Kateqoriya Meyvə», «Vahid kq / ton», «Mənbə baza qeydi», «ƏLAQƏLI
  QEYDLƏR — CANLI», «Sortlar 4 sort: Golden, Fuji, Gala, Rozblov», «Kvartallar 15 kvartal bu məhsuldadır», base hint
  «Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status açarı.»,
  no buttons. «Üzüm» «2 sort: Mədrəsə, Bayanşirə», «2 kvartal …»; «Nar» «1 sort: Gülöyşə», «1 kvartal …».
  «QA-Fındıq» 880×381: «Mənbə istifadəçi əlavəsi», «Sortlar sort yoxdur — Sortlar tabından əlavə edin», «Kvartallar
  istifadə yoxdur», «Sil» 70×36, «Redaktə et» 120×36 → «Redaktə — məhsul». Escape and an outside click keep it open.
- Switch (`…-switch.txt`): «Nar» off → toast «Nar — deaktiv edildi», row opacity .5, switch #cbd5e1 title «Deaktivdir
  — seçimlərdə görünmür», key `products|Nar|f1`, audit «deaktiv edildi» «Məhsullar: Nar · Quba Bağı»; «Yeni sort»
  product list loses Nar (Alma, Üzüm, Armud, Şaftalı, QA-Fındıq). QA-SEZON: Nar on. «Bütün bağlar»: 7 rows; «Üzüm»
  off there → key `products|Üzüm` (global), audit without orchard; in QA-SEZON the Üzüm row still shows the green
  switch, but «Yeni sort» there has no Üzüm (Alma, Armud, Şaftalı, Nar, Gilas, Albalı, Qoz-fındıq); clicking that
  green switch → toast «Üzüm — deaktiv edildi» and a second key `products|Üzüm|uf1792578915586`.
- «Bütün bağlar» (`…-allfarms.txt`): subtitle «Reyestr · 7 qeyd» (QA-Fındıq once, merged by name), chips «Hamısı · 7»,
  «Meyvə · 4», «Çəyirdəkli meyvə · 2», «Qərzəkli · 1», «Sirf test ucun · 0» + pencil / ×, «Yeni kateqoriya»; Alma
  «Golden, Fuji, Gala, Rozblov, QA-Aport, QA-S Ağ Sinap». Header «Yeni məhsul» → toast ««Bütün bağlar» — yalnız baxış.
  Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var).», no modal (frame: RC1 I-8). «Yeni
  kateqoriya» opens and saves «Tropik» (global). Pencil on «QA-Fındıq» → rename «QA-Fındıq2» renames the rows of all
  four orchards (`userProducts` f1, f2, uf1783079223500, uf1786880248260), audit without orchard.
- Read-only (`…-ro.txt`): Mühasib (`test@agroshefa.az`, default Quba Bağı) and QA-S Baxış (QA-SEZON, 6 rows): columns
  «MƏHSUL · KATEQORIYA · VAHID · SORTLAR» only, no header button, chips without pencil / × and without «Yeni
  kateqoriya»; chip filtering works; detail of Alma without buttons (Baxış: «5 sort: …, QA-S Ağ Sinap»).
- 390 (`…-390-*.txt`): header «Yeni məhsul» 362×36 at 14,135; chip strip 362×64 (two lines: «Sirf test ucun» wraps
  to 14,282); cards 340 wide, «Alma | Meyvə · kq / ton · Golden, Fuji, Gala, Rozblov | Aktiv» 88 high, «QA-Fındıq …
  | Aktiv | Redaktə» 112 high (only the user card has «Redaktə»), card padding 12px 14px, pill «Aktiv» #f0fdf4 /
  #15803d 11.5px, no switch. Add modal 350×416, padding 0 24px, fields 302 wide. Detail 350×394.

### App today (live re-run after the dev server fix)

- `rc3-app-readers-sahib.txt`: Registry shows the parties only. `GET /v1/products?farmId=f1` → Alma (25), Şaftalı (18),
  Nar (20), Armud (25), Fındıq (25): no Üzüm on f1 (Üzüm only on f2, `src/mocks/fixtures.ts:305`); no category, unit,
  `active` or `systemKey` field (schema `src/features/land/schemas.ts:334-340`).
- `rc3-app-readers-sezon.txt` / `…-teskilat.txt`: f4 → Alma, Armud, Gilas, Şaftalı, Qoz-fındıq, Albalı.

## Build (2026-11-18, on recommendations, answers pending)

Commits: `e90737f` (bundle total 830 → 834 KB: 828.9 KB with the RC3 paths stashed, 831.5 KB with them), `542e273`
(code + tests). Every answer-dependent row is marked «(Q-n, built on recommendation x)» in its ref; the owner has not
answered Q216 .. Q224 or Q274.

Tests (each seen red before its code, 33 failing on the first run; the red lines saved from that run):

- `src/test/registryCatalogRc3.test.tsx` (12): nav / route / phone select, columns and rows, base vs user cells, the
  live sorts rule, chips (counts, pencil / ×, filter, 0 rows), Mühasib / Baxış, «Bütün bağlar», phone cards. Red:
  «Unable to find role="heading" and name "Məhsullar"», «expected [ 'landowners', 'units', 'losses' ] to deeply equal
  [ 'products', 'units', 'losses' ]», «Unable to find role="group" and name "Kateqoriyalar"».
- `src/test/registryCatalogRc3Dialogs.test.tsx` (18): add (gate, new category input, trimmed create, one POST on a
  double click, folded category match and the created-category toast, duplicates, per orchard, failed request), edit
  (prefill, category / unit, rename refused / saved), detail (base / user), delete (free / blocked Q274 a), switch,
  categories (gate, create, duplicates, rename spreading, delete free / blocked Q222 a). Red: «expected undefined to be
  truthy» (no «Alma» row), later «Unable to find role="button" and name "Adı dəyiş: Tropik"» (a category created from
  the product form lacked its pencil until reload: the product write now refreshes the category list,
  `src/features/registry/api/productsApi.ts:19`; found in the own live run).
- `src/test/registryCatalogRc3Readers.test.tsx` (4): R-1 wizard picker, R-2 planting drawer picker, R-5 rename reaches
  the kvartal list. Red: «expected [ 'Alma', 'Şaftalı', 'Nar', …(2) ] to deeply equal [ 'Alma', 'Şaftalı', 'Armud',
  'Fındıq' ]», «Error: no Gilas row». R-4 (an off product keeps its name on the kvartal list) is a guard that passed
  before the code.
- `src/test/registryCatalogRc1.test.tsx` I-4: the phone select now lists `products` before `units` (as RC2 added
  `losses`). RC1 + RC2 + RC3 files: 85 passed. Reader files by hand: RC1 / RC2 / `land*` / `plantingDrawer*` /
  `financeExpenseGroups` / `seasonSort` 586 passed (the one failure was RC1 I-4 above, then fixed), the finance lot
  files 206, `financeMayaCarryArchive` / `plantingsTermF2a` / exports 27.

Own live run (`scripts/parity/s3-rc/rc3-app.mjs`, outputs `out/rc3-app-{1280,390}-*.txt`) against `out/rc3-products-*`:

- Equal: primary 1124,100 126×32 (390: 14,135 362×36); caption 10.5px / 700 #94a3b8 .63px mr 4; strip 266,154 984×29
  gap 6 mb 12 (390: 14,247 362×64, «Bütün bağlar» 266,206); chips 86×29 / 124×29, colours, 12px / 700, padding 6px
  13px; pencil 15×20 icon 11, × 16×20 icon 12 (first run 15×15 / 16×16, fixed to the prototype's 20 high); «Yeni
  kateqoriya» 136×29 dashed #cbd5e1 #475569; switch 40×22 #16a34a / #cbd5e1 with the prototype titles; pencil 32×32;
  add modal 880×422 at 200,239 (new category 880×470, input 812×40 #86efac / #f0fdf4 13px), phone 350×416; edit
  880×463; category modal 420×266 at 430,317, edit 420×341 at 430,280; gates «»/«A»/« A »/« » grey, «Al»/«12»/«Si»/«Ab»
  green; Tab ×2 lands in «Vahid»; detail texts and buttons «Sil» 70×36 / «Redaktə et» 120×36; phone user card 112 high
  with «Redaktə».
- Different on purpose (answer-dependent): rows and counts are the backend's per-orchard list (Q216 a, Q217 a: f1
  has Şaftalı, Armud, Fındıq, Heyva, no Üzüm; «Alma» kvartals 5 over f1 + f2); 409 texts on the field, modal open
  (Q215 a; the prototype toasts, and closes the category modal); «meyve» maps to «Meyvə» (Q218 a); rename onto «Alma»
  / «Meyvə» refused (Q219 a); «heyva» (off) refused (Q220 a); «Bütün bağlar»: no primary, no chip writes, status as
  text (Q200 a, Q221 a, Q273 a); used category / product not deleted, «Sil» grey (Q222 a, Q274 a); switch-off confirm
  (owner rule 2026-10-29); phone base card 90 high vs 88 (the card keeps the switch, Q271 a).
- Frame residuals already listed in RC1 / RC2: modal padding 26px 34px vs 0 34px (detail 880×367 vs 360, delete
  880×261 vs 255), Escape / outside click close the form and the detail (RC1 I-29), «Sil» after «Ləğv et» in the edit
  footer, upper case «İ» under `lang="az"` (KATEQORİYA), the sr-only «Əməliyyatlar» header.

Readers after the build (grep of `useProductsQuery`, `productsQueryOptions`, `PRODUCTS`, `/products`; the land
`productSchema` gained `active`): R-1 and R-2 leave out an off product (tests + live `rc3-app-{1280,390}-readers.txt`:
«Alma, Şaftalı, Armud, Fındıq» after Nar off); R-3 purchase options leave out off products (mock
`src/mocks/handlers/finance.ts:5100`; finance lot tests green; not live-checked after a switch); R-4 name lookups by id
unchanged (an off product keeps its name, test); R-5 product writes refresh every land read (`landKeys.all`, test R-5);
R-6 the mock's name-matched finance sums are unchanged: a renamed user product no longer matches its old sale texts in
the mock (the backend links by id; only user products rename, the seed's have no sales).

Deferred (answer pending): the prototype's delete of a product that kvartals or sorts use, with the records keeping
its name (Q274 b): the app's records hold the product id, so it needs every product reader to read the name elsewhere.

## Elements

| id   | element                                                                                                                                                                                                                                                  | prototype                                                         | status   | ref                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-1  | Tab «Məhsullar» in the catalogue nav, header primary «Yeni məhsul», no «İmport» / «İxrac»                                                                                                                                                                | P:16758, P:9410-9415 (`_impCfg` has no `products`), P:17125-17127 | built    | `src/shared/config/routes.ts:48`, `src/pages/RegistryPage.tsx:15`; frame: RC1 I-2, I-7, I-9; live «Yeni məhsul» 1124,100 126×32 = prototype                                                                                                                                                                                                                                                                                                                                                                             |
| P-2  | Columns «Məhsul · Kateqoriya · Vahid · Sortlar» + «Status · ''» for a write role only                                                                                                                                                                    | P:9756                                                            | built    | `src/features/registry/catalogTabs.ts:26`; read role: no Status / action (frame: RC1 I-18)                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P-3  | Base rows Alma (Meyvə, «kq / ton»), Üzüm (Meyvə, «kq / ton»), Nar (Meyvə, «kq») in every orchard, then the orchard's user products `[name, cat or —, unit or —]`                                                                                         | P:7090-7094, P:9809                                               | api-need | AN-214; mock `src/mocks/fixtures.ts:321`: the tab lists the backend's per-orchard rows (f1 Alma, Şaftalı, Nar, Armud, Fındıq, Heyva; no Üzüm on f1) (Q217, built on recommendation a)                                                                                                                                                                                                                                                                                                                                   |
| P-4  | «Sortlar» cell live: the product's base sorts minus switched-off, then this orchard's user sorts minus switched-off, «, »; «—» when none (seed fourth column ignored)                                                                                    | P:9808, P:7973                                                    | api-need | AN-214 `varietyNames`, mock `src/mocks/handlers/products.ts:49`; cell `src/features/registry/catalogTabs.ts:47` (switched-off sorts left out: f2 Üzüm «Mədrəsə», Bayanşirə off)                                                                                                                                                                                                                                                                                                                                         |
| P-5  | Armud and Şaftalı: products in every picker (`sortsByProduct` keys) without a row in this tab (cannot be viewed, edited or switched off)                                                                                                                 | P:7953, P:7957-7959, P:7090-7094                                  | api-need | AN-214; Armud and Şaftalı are base rows of f1 / f4 (`src/mocks/fixtures.ts:321`) (Q216, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                                                      |
| P-6  | Base row cells: switch + empty action cell; user row: switch + «Redaktə et» («Sil» inside the edit modal)                                                                                                                                                | P:10047-10052                                                     | built    | `src/features/registry/catalogTabs.ts:26` (`baseSwitch`); frame: RC1 I-19, I-23                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| P-7  | Every text cell opens the detail                                                                                                                                                                                                                         | P:10026-10029                                                     | built    | `src/features/registry/catalogTabs.ts:57`; frame: RC1 I-17                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P-8  | Chip strip markup: caption «Kateqoriyalar» 10.5px / 700 #94a3b8 .06em upper case mr 4; strip flex gap 6 wrap mb 12                                                                                                                                       | P:2739-2740                                                       | built    | `src/features/registry/components/ProductCategoryChips.tsx:90`; live 1280 strip 266,154 984×29, 390 14,247 362×64 = prototype                                                                                                                                                                                                                                                                                                                                                                                           |
| P-9  | Chip «Hamısı · {rows}» first; then each category in first-seen row order; then each `userProdCats` name not seen («· 0»); chip 12px / 700, padding 6px 13px, radius 999; on #f0fdf4 / #15803d / #16a34a, off #fff / #64748b / #e2e8f0                    | P:9811-9819                                                       | built    | `src/features/registry/components/ProductCategoryChips.tsx:49`, `:62`, `:67`; counts are the loaded orchard list's own                                                                                                                                                                                                                                                                                                                                                                                                  |
| P-10 | Chip click filters the table (and the subtitle count) to that category; the same chip clears; «Hamısı» clears; 0 rows → header only, no text                                                                                                             | P:9814-9816, P:9821, P:16756                                      | built    | `src/features/registry/components/ProductCategoryChips.tsx:112`, `src/features/registry/components/CatalogView.tsx:37`, `:46`, `src/features/registry/components/CatalogList.tsx:84`; 0 rows → «Axtarışa uyğun qeyd yoxdur.» (`CatalogList.tsx:115`, frame: RC1 I-14 rule)                                                                                                                                                                                                                                              |
| P-11 | Chip pencil (user category, write role): 11px `pencil` #94a3b8, title «Adı dəyiş — bütün məhsullara yayılır» → «Redaktə — Məhsul kateqoriyası»                                                                                                           | P:2744, P:9815-9817                                               | built    | `src/features/registry/components/ProductCategoryChips.tsx:119`; live 683,159 15×20 = prototype; none in «Bütün bağlar» (Q221, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                               |
| P-12 | Chip × (user category, write role): 12px `x` #dc2626, title «Sil» → delete dialog, tab label «Məhsul kateqoriyaları»                                                                                                                                     | P:2744, P:9818, P:9704                                            | built    | `src/features/registry/components/ProductCategoryChips.tsx:130`, `:162`; frame: RC1 I-30                                                                                                                                                                                                                                                                                                                                                                                                                                |
| P-13 | «Yeni kateqoriya» (write role): dashed #cbd5e1, #475569, `plus` 12, gap 5; also in «Bütün bağlar»                                                                                                                                                        | P:2747, P:9820                                                    | built    | `src/features/registry/components/ProductCategoryChips.tsx:145`; none in «Bütün bağlar» (Q221, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                                               |
| P-14 | Product category list: base Meyvə, Tumlu meyvə, Çəyirdəkli meyvə, Giləmeyvə, Qərzəkli, Sitrus, Üzüm, Tərəvəz, Dənli, Digər + user categories (organisation-wide)                                                                                         | P:16329-16330                                                     | api-need | AN-216; seed `src/mocks/productCategories.ts:22`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| P-15 | Off key `categories\|{name}\|Məhsul` filtering the category options: no UI writes it any more                                                                                                                                                            | P:16330                                                           | n-a      | the chips have no switch (live: no switch on any chip); the old categories tab row is gone                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P-16 | «Yeni məhsul» modal: «Ad *» («məs. Fındıq», max 120), «Kateqoriya *» (select, default first option «Meyvə», + «+ Yeni kateqoriya əlavə et»), «Vahid (istəyə bağlı)» («məs. kq / ton», free text)                                                         | P:16342, P:16415                                                  | built    | `src/features/registry/components/ProductFormDialog.tsx:30`, `:142`, `:169`; free unit text (Q224, built on recommendation a); live 880×422 = prototype                                                                                                                                                                                                                                                                                                                                                                 |
| P-17 | «+ Yeni kateqoriya…»: green input «yeni kateqoriya adı — məs. Sitrus» (border #86efac, #f0fdf4, radius 10, 13px, mt 8); gate trimmed ≥ 2                                                                                                                 | P:4245, P:16410, P:16426                                          | built    | `src/features/registry/components/ProductFormDialog.tsx:156`, gate `:44`; live 812×40, #86efac / #f0fdf4 = prototype                                                                                                                                                                                                                                                                                                                                                                                                    |
| P-18 | Save gate: trimmed name ≥ 2                                                                                                                                                                                                                              | P:16430                                                           | built    | `src/features/registry/components/ProductFormDialog.tsx:44`                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| P-19 | Create duplicate: `_nrmNm` equal to an active product name of the orchard or a `sortsByProduct` key → toast ««{typed}» adlı məhsul artıq var.», modal stays open                                                                                         | P:16578                                                           | api-need | AN-214, mock `src/mocks/handlers/products.ts:107`; field error `src/features/registry/components/ProductFormDialog.tsx:65` (Q215 a); off names and base products taken (Q216, Q220, built on recommendation a)                                                                                                                                                                                                                                                                                                          |
| P-20 | Create: row `{name, cat, unit trimmed}` on the active orchard; toast «Yadda saxlanıldı»; audit «— → məhsul: {name} ({cat}[ · {unit}]) · {orchard}»                                                                                                       | P:16583, P:16442, P:7574                                          | api-need | AN-214, AN-217 (audit not in the mock); `src/features/registry/components/ProductFormDialog.tsx:79`; toast «Yadda saxlanıldı» (Q203 a)                                                                                                                                                                                                                                                                                                                                                                                  |
| P-21 | New category from the product form: equal (case-insensitive only) to an option → that option; else written with toast «Kateqoriya əlavə olundu: {name}»                                                                                                  | P:16579-16582                                                     | api-need | AN-216, mock `src/mocks/handlers/products.ts:123`; toast `src/features/registry/components/ProductFormDialog.tsx:73`; «meyve» maps to «Meyvə», no twin (Q218, built on recommendation a)                                                                                                                                                                                                                                                                                                                                |
| P-22 | Edit «Redaktə — məhsul» from the pencil (user rows): prefilled name / category (default «Meyvə») / unit; amber edit note; «Sil»                                                                                                                          | P:9725, P:16360                                                   | built    | `src/features/registry/components/ProductFormDialog.tsx:30`; live 880×463 = prototype; frame: RC1 I-34                                                                                                                                                                                                                                                                                                                                                                                                                  |
| P-23 | Edit save: this orchard's row renamed, category, unit trimmed; off key moved; toast «{name} yeniləndi»; audit «məhsul: {old}[ → {new}] · {orchard}»; no duplicate check                                                                                  | P:16474-16477, P:16466, P:16450                                   | api-need | AN-214, mock `src/mocks/handlers/products.ts:214`; a rename onto another product is refused (Q219, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                                           |
| P-24 | Delete (user rows, from the edit modal or the detail): impact = kvartals of the product in every orchard + its live sorts, «kvartal/sort», never blocks; removes this orchard's row; audit snapshot «vahid {unit or —}»                                  | P:9672, P:9699                                                    | api-need | AN-215, mock `src/mocks/handlers/products.ts:248`, `src/features/registry/components/CatalogDeleteDialog.tsx:71`: a product kvartals or sorts hold by id is not deleted (Q274, built on recommendation a); the prototype's delete of a used product keeping its name on records: deferred (answer pending, Q274 b). (Q274, source answer b: B3 `OWNER-QERARLAR.md:482`, `sources/wiki/Backend Handoff.md:410` — used → warning, soft delete; records keep the id and need the deleted name from the backend: to change) |
| P-25 | «Məhsul kateqoriyası» modal: title «Məhsul kateqoriyası» (no «Yeni»), edit «Redaktə — Məhsul kateqoriyası», one field «Ad *» («məs. Sitrus»), card 420                                                                                                   | P:16345, P:16360                                                  | built    | `src/features/registry/components/ProductCategoryFormDialog.tsx:21`; live 420×266 at 430,317 and 420×341 at 430,280 = prototype                                                                                                                                                                                                                                                                                                                                                                                         |
| P-26 | prodcat create: `_nrmNm` equal to any option → toast ««{existing}» kateqoriyası artıq var.», modal closes; else saved, toast «Yadda saxlanıldı», audit «— → məhsul kateqoriyası: {name}» (no orchard); allowed in «Bütün bağlar» (no orchard check)      | P:16576-16577, P:16523                                            | api-need | AN-216, mock `src/mocks/handlers/products.ts:290`; field error, modal stays (Q215 a; the prototype toasts and closes); none in «Bütün bağlar» (Q221, built on recommendation a)                                                                                                                                                                                                                                                                                                                                         |
| P-27 | prodcat rename: the category and every product of it in every orchard renamed; off key moved; no duplicate check (onto a base name accepted)                                                                                                             | P:16473                                                           | api-need | AN-216, mock `src/mocks/handlers/products.ts:312`; rename checked (Q219, built on recommendation a), reaches every orchard (Q223, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                            |
| P-28 | prodcat delete: impact «{n} məhsul» (this orchard's user products of the category), never blocks; products keep the name; audit «… · surət — {n} məhsulda istifadə — ad qeydlərdə qalır»; the chip stays while rows use it (no pencil / ×)               | P:9664-9665, P:9700, P:9812                                       | api-need | AN-216, mock `src/mocks/handlers/products.ts:334`, dialog `src/features/registry/components/CatalogDeleteDialog.tsx:71`: a used category is not deleted (Q222, built on recommendation a; Q222, source answer b: B3 / `sources/wiki/Backend Handoff.md:410` — used → warning, delete; the backend has no category DELETE yet, `PLAN-registry.md:37` R-l: api-need; to change)                                                                                                                                           |
| P-29 | Detail: Kateqoriya, Vahid, Mənbə («istifadəçi əlavəsi» / «baza qeydi»); «Əlaqəli qeydlər — canlı»: Sortlar «{n} sort: {names}» / «sort yoxdur — Sortlar tabından əlavə edin», Kvartallar «{n} kvartal bu məhsuldadır» / «istifadə yoxdur» (all orchards) | P:9904-9908                                                       | api-need | AN-215, `src/features/registry/components/ProductDetail.tsx:13`, `:38`, mock `src/mocks/handlers/products.ts:269`                                                                                                                                                                                                                                                                                                                                                                                                       |
| P-30 | Detail of a base product: no buttons, hint «Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status açarı.»; user product: «Sil», «Redaktə et»                                                          | P:9921-9924                                                       | built    | `src/features/registry/catalogTabs.ts:57` (base hint); frame: RC1 I-28, I-49                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P-31 | Switch: key `products\|{name}\|{orchard}`; toast «{name} — deaktiv edildi» / «— aktivləşdirildi»; row dims; audit «Məhsullar: {name} · {orchard}»                                                                                                        | P:9736-9740, P:10053                                              | api-need | AN-214 (`active` per orchard row), AN-217 (audit); `src/features/registry/components/CatalogActiveSwitch.tsx:15` (switch-off confirm, owner rule 2026-10-29)                                                                                                                                                                                                                                                                                                                                                            |
| P-32 | A switched-off product leaves every product picker: «Yeni sort» product list, kvartal form, planting drawer, storage lot (purchase)                                                                                                                      | P:7959, P:16356, P:12901, P:13282, P:12329                        | built    | `src/features/land/components/wizard/StepPlace.tsx:48`, `src/features/plantings/components/PlantingDrawer.tsx:822`, purchase options mock `src/mocks/handlers/finance.ts:5100`; AN-214                                                                                                                                                                                                                                                                                                                                  |
| P-33 | «Bütün bağlar»: merged rows by name, chips over the merged rows, header «+» toast; switch writes the global key (shown on in every orchard, hidden from pickers); pencil renames every orchard's row                                                     | P:7642, P:9736, P:16626, P:16477                                  | built    | view only: `src/features/registry/components/CatalogView.tsx:43`, merge mock `src/mocks/handlers/products.ts:75` (Q200, Q221, Q273, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                          |
| P-34 | Read-only role (Mühasib, Baxış): base columns only, no «+», chips without pencil / × / «Yeni kateqoriya», chip filter works, detail without buttons                                                                                                      | P:9746, P:9753, P:9756, P:9816, P:9820                            | built    | `src/features/registry/permissions.ts:14` (Q201, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| P-35 | Phone: cards «{name} \| {cat} · {unit} · {sorts}» (no «—»), pill «Aktiv» / «Deaktiv», «Redaktə» only on user cards, no switch; chip strip wraps                                                                                                          | P:10066-10068                                                     | built    | `src/features/registry/components/CatalogList.tsx:208`; the card keeps the switch (Q271, built on recommendation a), base card 90 high vs 88                                                                                                                                                                                                                                                                                                                                                                            |
| P-36 | Double click on «Əlavə et»: one row; the second click reaches the row behind (opens its detail)                                                                                                                                                          | P:16436, P:16584                                                  | built    | `src/features/registry/components/CatalogFormModal.tsx:76` (in-flight guard); test P-20 / P-36 one POST on a double click                                                                                                                                                                                                                                                                                                                                                                                               |
| P-37 | Failed product / category request                                                                                                                                                                                                                        | -                                                                 | built    | `src/features/registry/components/ProductFormDialog.tsx:65` (error toast, modal stays); test P-37                                                                                                                                                                                                                                                                                                                                                                                                                       |
| P-38 | i18n of every tab text in `az.json` and `en.json`                                                                                                                                                                                                        | -                                                                 | built    | `src/shared/i18n/locales/az.json`, `en.json` `registry.catalog.products.*`, `prodcat.*`, `blocked.*`; `npm run i18n:check` ok                                                                                                                                                                                                                                                                                                                                                                                           |

## Behaviour table

| row  | input / action                                         | prototype result (live unless «code»)                                                                                                                      | P:line                      |
| ---- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| B-1  | open the tab, Quba Bağı                                | 4 rows, «Reyestr · 4 qeyd», Alma sorts «Golden, Fuji, Gala, Rozblov»                                                                                       | P:9808-9809                 |
| B-2  | chip «Meyvə»; again; «Hamısı»                          | filter on; cleared; cleared                                                                                                                                | P:9814-9816                 |
| B-3  | chip «Sirf test ucun» (0 products)                     | «Reyestr · 0 qeyd», header only, no text                                                                                                                   | P:9821                      |
| B-4  | double click a chip                                    | toggles twice: no filter                                                                                                                                   | P:9816                      |
| B-5  | name «», «A», « A », « »                               | save grey `not-allowed`, click does nothing                                                                                                                | P:16430, P:16436            |
| B-6  | name «Al», «12»                                        | save green                                                                                                                                                 | P:16430                     |
| B-7  | « Fındıq », unit « kq »                                | row «Fındıq · Meyvə · kq · —», trimmed, toast «Yadda saxlanıldı», audit with « · Quba Bağı»                                                                | P:16583                     |
| B-8  | unit empty                                             | stored «», shown «—»                                                                                                                                       | P:16583, P:9809             |
| B-9  | «alma», «ALMA», «QA Fındıq», «saftali», «Nar »         | toast ««{typed}» adlı məhsul artıq var.» («Nar» trimmed), modal open                                                                                       | P:16578                     |
| B-10 | «Armud» (no row)                                       | duplicate toast (a `sortsByProduct` key)                                                                                                                   | P:16578                     |
| B-11 | «QA-Fındıq» while that product is switched off         | accepted: a second row                                                                                                                                     | P:16578, P:7959             |
| B-12 | «nar» while base Nar is off                            | duplicate toast                                                                                                                                            | P:16578                     |
| B-13 | «Gilas» (another orchard's product)                    | accepted, per orchard                                                                                                                                      | P:16578, P:7642             |
| B-14 | «+ Yeni kateqoriya…», new name «», «S», « S »          | save grey                                                                                                                                                  | P:16426                     |
| B-15 | new category «Si»                                      | save green                                                                                                                                                 | P:16426                     |
| B-16 | new category «MEYVƏ»; «sitrus»                         | mapped to «Meyvə»; «Sitrus»; no category toast                                                                                                             | P:16581                     |
| B-17 | new category «meyve»                                   | new user category «meyve», toasts «Kateqoriya əlavə olundu: meyve» + «Yadda saxlanıldı», chip «meyve · 1»                                                  | P:16581-16582               |
| B-18 | double click «Əlavə et»                                | one row; second click opens the detail of the row behind                                                                                                   | P:16584                     |
| B-19 | Tab twice from «Ad»                                    | focus in «Vahid»                                                                                                                                           | markup P:4235-4247          |
| B-20 | Escape; click outside                                  | the modal stays open                                                                                                                                       | P:4228 (no handler)         |
| B-21 | edit «QA-Fındıq» → «Alma»                              | saved, two «Alma» rows, toast «Alma yeniləndi», audit «məhsul: QA-Fındıq → Alma · Quba Bağı»                                                               | P:16474-16477               |
| B-22 | edit category «Sirf test ucun», unit empty             | row «… · Sirf test ucun · — · —», chip «Sirf test ucun · 1»                                                                                                | P:16477                     |
| B-23 | edit, save unchanged                                   | toast «QA-Fındıq yeniləndi», one more audit row «məhsul: QA-Fındıq · Quba Bağı»                                                                            | P:16450                     |
| B-24 | «Sil» in the edit modal → dialog «Ləğv et»             | dialog closes, row stays                                                                                                                                   | P:9703                      |
| B-25 | «Sil» → «Sil» (unused)                                 | «… sərbəst silinir.»; toast «QA-Fındıq silindi»; only this orchard's row removed                                                                           | P:9672, P:9699              |
| B-26 | delete impact of a product with kvartals / sorts       | code: kvartals of every orchard + live sorts «kvartal/sort», amber, never blocked (no user product with kvartals in the owner data: not driven)            | P:9699                      |
| B-27 | «Yeni kateqoriya» name «», «A», « A » / «Ab»           | grey / green                                                                                                                                               | P:16430                     |
| B-28 | prodcat «meyve», «SIRF TEST UCUN», «Üzüm»              | toast ««Meyvə» / «Sirf test ucun» / «Üzüm» kateqoriyası artıq var.», modal closes                                                                          | P:16576                     |
| B-29 | prodcat « Tropik »                                     | chip «Tropik · 0», toast «Yadda saxlanıldı», audit «— → məhsul kateqoriyası: Tropik»                                                                       | P:16577                     |
| B-30 | rename «Tropik» → «Meyvə»                              | saved (no duplicate check), «Meyvə» chip gets pencil / ×                                                                                                   | P:16473                     |
| B-31 | rename in QA-SEZON a category Quba Bağı products use   | Quba Bağı row shows the new name                                                                                                                           | P:16473                     |
| B-32 | × on an unused category                                | «… Məhsul kateqoriyaları siyahısından silinəcək.» «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.»                                                   | P:9700, P:9704              |
| B-33 | × on a used category → «Sil»                           | amber «Bu qeydlə bağlı 1 məhsul var …»; toast «Tropik silindi»; chip «Tropik · 1» stays without pencil / ×, filter still works; category leaves the select | P:9664-9665, P:9812         |
| B-34 | detail «Alma» / «QA-Fındıq»                            | texts as «Live runs»; base no buttons, user «Sil» / «Redaktə et»                                                                                           | P:9904-9924                 |
| B-35 | detail: Escape, outside click                          | stays open                                                                                                                                                 | frame: RC1 I-29             |
| B-36 | switch «Nar» off                                       | toast, dim, key `products\|Nar\|f1`; «Yeni sort» product list without Nar; other orchards unchanged                                                        | P:9736-9740, P:7959         |
| B-37 | switch in «Bütün bağlar»                               | global key; orchard rows still green, product hidden from pickers; a click there writes a second (orchard) key                                             | P:9736, P:9740, P:7634-7637 |
| B-38 | «Bütün bağlar» header «+»                              | toast ««Bütün bağlar» — yalnız baxış. …», no modal                                                                                                         | P:16626                     |
| B-39 | «Bütün bağlar» «Yeni kateqoriya» / pencil on a product | opens and saves (global category; product renamed in all four orchards)                                                                                    | P:9820, P:16477             |
| B-40 | Mühasib / Baxış                                        | read only as P-34                                                                                                                                          | P:9746-9756                 |
| B-41 | 390                                                    | cards, no switch, «Redaktə» only on user cards, chips wrap, modal 350                                                                                      | P:10066-10068               |
| B-42 | failed request / no data (orchard without products)    | n-a in the prototype (local data; every orchard has the 3 base rows); app: error state of the frame; empty list per RCQ-RC3-2                              | -                           |
| B-43 | many rows                                              | no paging in the prototype (all rows); app: one list (all pages)                                                                                           | P:9809                      |

## Readers (what a product change must reach; the builder live-checks each before the commit)

Product name, deactivate, rename, delete, new row. Prototype readers: `productNames` (non-off products, P:7957-7959)
feeds the «Yeni sort» product select (P:16356), the kvartal form (P:12901), the planting drawer (P:13282) and the
storage lot product list for purchases (P:12329); `_sortsOf(product)` feeds the «Sortlar» column (P:9808), the detail
(P:9906), the delete impact (P:9699), the season product balance (P:12251), the planting sort list (P:13283,
P:13450) and the «known sort» check of an old planting (P:13548). App readers today (the product schema has no
`active`, category or unit, `src/features/land/schemas.ts:334-340`; no reader filters products):

| id  | reader (path:line)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | reads                           | a product switch / rename / delete / new row must                                                                 | today                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| R-1 | Land wizard product picker `src/features/land/components/wizard/StepPlace.tsx:40`, `:118-126`                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `id`, `name`                    | leave out a switched-off product (P:12901), show a new one, show the new name                                     | all products, no filter                          |
| R-2 | Planting drawer product picker `src/features/plantings/components/PlantingDrawer.tsx:311`, `:812-822`; lifespan `:616-619`                                                                                                                                                                                                                                                                                                                                                                                                                                       | `id`, `name`, `lifespanYears`   | leave out a switched-off product (P:13282)                                                                        | all products                                     |
| R-3 | Storage lot product + sort pickers `src/features/finance/components/StorageLotForm.tsx:87`, `:313`, `:479-481` (options endpoint `src/features/finance/schemas.ts:1430-1434`, mock `src/mocks/handlers/finance.ts:5085-5110`)                                                                                                                                                                                                                                                                                                                                    | product name, its variety names | purchases: only active products (P:12329)                                                                         | options from planted varieties, no active filter |
| R-4 | Name lookups (`useProductName`, `src/features/land/hooks/useProductName.ts:4-7`): land table / cards / archive / detail (`ParcelTable.tsx:39`, `ParcelCardList.tsx:61`, `ArchivedParcels.tsx:75`, `ParcelDetailView.tsx:156`), plantings (`ParcelPlantingList.tsx:91`, `ParcelPlantingPanel.tsx:379`, `SeasonStrip.tsx:15`, `SeasonsPanel.tsx:184`, `LossDialog.tsx:59`), field work (`src/features/field-work/hooks/useFieldWorkLookups.ts:20`), finance (`CapexDrawer.tsx:87`, `ExpenseDrawer.tsx:195`, `IncomeDrawer.tsx:196`, `WriteOffRecordDialog.tsx:90`) | `productId` → `name`            | show the new name after a rename (ids, not names); a switched-off product keeps its name on old records (history) | by id, live                                      |
| R-5 | «Bütün bağlar» groups `src/features/plantings/components/PlantingsView.tsx:284`, `:312-319`; land list `src/features/land/components/ParcelList.tsx:64`; sort finder labels `src/features/land/components/SortFinder.tsx:104`                                                                                                                                                                                                                                                                                                                                    | products of every orchard       | rename / new rows visible after refetch (query invalidation on every product write)                               | read per orchard                                 |
| R-6 | Name-matched finance (mock): product balance «sold» `src/mocks/handlers/finance.ts:1996-1999` (`product.endsWith(variety)`), `:2865`, `:2898`, `:2981`, `:3447` (`startsWith(product — )`); season close `src/mocks/handlers/plantings.ts:383`                                                                                                                                                                                                                                                                                                                   | sale product text               | a product rename must not break the match (backend links by id)                                                   | name / prefix matches in the mock                |

What the mock serves today vs the prototype (live `rc3-app-readers-*.txt`, `src/mocks/fixtures.ts:297-317`): f1 Alma,
Şaftalı, Nar, Armud, Fındıq (no Üzüm); f2 Üzüm, Alma; f4 Alma, Armud, Gilas, Şaftalı, Qoz-fındıq, Albalı; f5 Alma,
Armud. Prototype: Alma, Üzüm, Nar as rows in every orchard, Armud and Şaftalı only in pickers, user products per
orchard (QA-Fındıq, Gilas, Albalı, Qoz-fındıq in the owner data).

## Mock seed needs (every prototype state reachable)

- S-1: per orchard products with `category`, `unit`, `systemKey` (base) / null (user), `active`, the live
  `varietyNames` (AN-new-RC3-1): f1 the base rows + a user product with no variety and no parcel (free delete) + a user
  product with a parcel (amber delete) + one switched off; f2 / f4 as today plus categories.
- S-2: product categories: the 10 base + a user category with 0 products («· 0» chip) + one used by a product of
  another orchard (rename spreading, used delete).
- S-3: roles: Owner `sahib@`, Accountant `muhasib@` (read per RCQ-RC1 role question), Viewer `baxis@`; «Bütün bağlar»
  `teskilat@` (view only).
- S-4: the writes answer the duplicate 409 (`_nrmNm` rule, AN-11), the delete impact counts, and the audit (backend).

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

Filed with the build: AN-new-RC3-1 + AN-new-RC3-2 → AN-214, AN-new-RC3-4 → AN-215, AN-new-RC3-3 → AN-216,
AN-new-RC3-5 → AN-217.

- AN-new-RC3-1 Products registry list: `GET /v1/products?farmId` rows gain `category` (name or id), `unit` (free text,
  RCQ-RC3-9), `systemKey`, `active` (AN-136), `varietyNames` (the live active sorts of this orchard: base order first,
  then user; the backend applies the variety off rule, RCQ-RC4-2), and every product the pickers know (RCQ-RC3-1).
- AN-new-RC3-2 Product writes: `POST /v1/products {farmId, name, category, unit?}`, `PATCH /v1/products/{id}` (name,
  category, unit; user rows only), `PATCH …/active`, `DELETE` (user rows); 409 `DUPLICATE_NAME` with `existing` on
  create and rename by the `_nrmNm` rule over the orchard's products including switched-off ones and the base keys
  (RCQ-RC3-4, RCQ-RC3-5); a new category in the same call follows AN-new-RC3-3's rule (RCQ-RC3-3).
- AN-new-RC3-3 Product categories (organisation-wide): `GET /v1/product-categories` (base with `systemKey`, user),
  `POST` (409 by `_nrmNm`, toast text needs `existing`), `PATCH` (rename spreads to every product, 409 per RCQ-RC3-4),
  `DELETE` (impact `products` count per RCQ-RC3-7).
- AN-new-RC3-4 Product usage for the detail and the delete impact: `usage {varieties, parcels}` (parcels over every
  orchard, P:9906; impact = parcels + live sorts, P:9699), one count rule with AN-new-RC1-3 / -4.
- AN-new-RC3-5 Audit of product and product-category writes by the backend (texts as P-20, P-23, P-24, P-26 .. P-28;
  categories without an orchard suffix), part of AN-new-RC1-8.

## Not verified

- After the build: the storage lot purchase product list after a switch (R-3) was not opened live; the phone edit /
  chip pencil / delete runs were not driven at 390 (the 390 runs are view, chips, add, detail, allfarms, readers).

- B-26 amber product delete (no user product with kvartals in the owner data; code P:9699 only).
- Phone add / edit / chip actions (the phone run stops at table-only steps); the phone delete of a category.
- What the planting drawer and the kvartal form show live after a product switch (only the «Yeni sort» list was
  opened); code P:12901, P:13282.
- App screens beyond the GET answers (the app has no catalogue UI to open).

## Open questions (for the group question file `docs/questions/registry-catalog-rc.md`)

- RCQ-RC3-1 Armud and Şaftalı without a row. Context: they are products in every picker (`sortsByProduct` keys,
  P:7953, P:7957-7959; live «Yeni sort» list Alma, Üzüm, Armud, Şaftalı, Nar, QA-Fındıq) but the tab lists only Alma,
  Üzüm, Nar (P:7090-7094, live 4 rows): they cannot be viewed, edited or switched off; «Armud» as a new name is refused
  as a duplicate (live B-10). Choices: a) every product the pickers offer is a row (the backend list is the one list);
  b) as the prototype. Default: a (a product that cannot be found or switched off in the registry is a dead end).
- RCQ-RC3-2 Base products per orchard. Context: the prototype shows Alma, Üzüm, Nar in every orchard as «baza qeydi»
  (P:9809, P:9905); the app mock has per-orchard product records (f1 without Üzüm, live `rc3-app-readers-sahib.txt`)
  and the backend starts empty. Choices: a) the tab lists exactly `GET /v1/products?farmId`; a row with `systemKey` is
  «baza qeydi» (no edit / delete); a new orchard gets the backend's seed; b) the frontend adds the three base rows
  itself. Default: a (backend calculates, owner rule).
- RCQ-RC3-3 New category from the product form. Context: it checks case only (P:16581): «meyve» became a second
  category next to «Meyvə» (live B-17), while the «Yeni kateqoriya» form uses `_nrmNm` and refuses «meyve» (live B-28).
  Choices: a) one rule (`_nrmNm`) for both, the existing category is picked; b) as the prototype. Default: a.
- RCQ-RC3-4 Rename without a duplicate check. Context: product «QA-Fındıq» → «Alma» gave two «Alma» rows (live B-21);
  category «Tropik» → «Meyvə» was saved (live B-30); create refuses both. Choices: a) rename uses the create rule (409,
  toast with the existing name, modal stays); b) as the prototype. Default: a (two rows of one name split every
  report).
- RCQ-RC3-5 A switched-off name on create. Context: a second «QA-Fındıq» is created while the first is off (live
  B-11; `productNames` skips off rows, P:16578). Choices: a) refused like the loss reasons: ««{name}» adlı məhsul
  artıq var (söndürülübsə açarla yandırın).» (text to confirm); b) as the prototype. Default: a.
- RCQ-RC3-6 Category writes in «Bütün bağlar». Context: categories are organisation-wide; the prototype shows «Yeni
  kateqoriya», pencil and × in «Bütün bağlar» and saves (live B-39, P:9820, P:16523 has no `prodcat`); «Bütün bağlar»
  is view only in the app (OQ-2 c). Choices: a) hidden there (view only, as OQ-2 c); b) allowed there because
  categories have no orchard. Default: a (one rule for the whole «Bütün bağlar» view).
- RCQ-RC3-7 Deleting a used category. Context: the delete never blocks (P:9664-9665); the products keep the name, the
  chip stays (collected from the rows) without pencil / ×, the category leaves the form select (live B-33; the next edit of such a product
  was not driven). Choices: a) blocked while products use it («{n} məhsul»), rename instead;
  b) as the prototype. Default: a (a delete that leaves the chip visible looks like a failure).
- RCQ-RC3-8 Rename spreads to every orchard. Context: renaming a category in QA-SEZON renamed the category of a Quba
  Bağı product (live B-31, P:16473); the pencil title says «bütün məhsullara yayılır». Choices: a) yes, categories are
  organisation-wide (as the prototype); b) per orchard. Default: a.
- RCQ-RC3-9 «Vahid» is free text. Context: placeholder «məs. kq / ton», any text (P:16342), not linked to «Vahidlər»
  (RC1). Choices: a) free text as the prototype; b) a select from «Vahidlər». Default: a (the base rows carry «kq /
  ton», which is not one unit).

## RCV vault conformance (2026-11-19, task_plan Step 3b)

Rows whose answer changed with the vault check (`784ce74`); tests named, live `scripts/parity/s3-rc/out/rcv-live-*.txt`.

- Product delete (P-24): a product kvartals or sorts use warns «Bu qeydlə bağlı {n} kvartal/sort var …» and is soft-deleted; kvartals keep the name (land lookup `includeDeleted=true`): built (Q274 b; RC3 P-24, Q128; RCV D-3; live «U1 land keeps name»).
- Category delete (P-28): a used category warns «Bu qeydlə bağlı {n} məhsul var …» and is soft-deleted; products keep its name: built (Q222 b; RC3 P-28; RCV D-1).
- Product duplicate: 422 rule `3.10.5-unique` (Q219 a, Q220 a): built. Category duplicate stays 409 with the field error (vault :93 «422 yox — mövcuda yönəlir»): open question Q345.
