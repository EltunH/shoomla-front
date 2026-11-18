# Inventory: registry catalogue - «Sortlar» (varieties) tab: rows, colour palette, switch, «Yeni sort», base and user sort edit (S3 RC4)

Status: draft
Scope: group RC (registry catalogue tabs), slice RC4, audit AR-02 part 1 (`docs/AUDIT_2026-11-03.md:170`), plan
`task_plan.md:665-682`. Tab-specific rows of «Sortlar» (`varieties`): the three row kinds (12 base sorts with this
orchard's ripen / keep override, this orchard's user sorts, «extra» sorts seen only in plantings), the colour palette
cell, the switch and the `_varOff` rule it feeds, «Yeni sort» with the same-name-other-product rule, the base-sort edit
(ripen / keep only), the user-sort edit / delete, the detail, roles, «Bütün bağlar», phone, and the header «İmport» /
«İxrac» this tab has. The shared frame (tab switch, list, search, sort, switch look, detail / delete / add-edit
frames, phone card frame, roles, «Bütün bağlar» create toast) is RC1
(`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`, cited «frame: RC1 I-n»). The «Sortlar» column of
«Məhsullar» is RC3 P-4.
Prototype: markup P:2836 (palette cell kind), P:4234 (base-edit lock box); logic P:7095-7110 (seed rows), P:7574
(farm stamp), P:7588, P:7596 (auto audit, toast), P:7634-7645, P:7652 (`_sortEditsV`), P:7747 (`_nrmNm`), P:7950
(`sortColors`), P:7952 (`sortColorOf`), P:7953 (`sortsByProduct`), P:7957-7959 (`productNames`), P:7967-7968
(`_varOff`), P:7973 (`_sortsOf`), P:9410-9415 (`_impCfg.varieties`), P:9588-9590 (palette, `isVarTab`), P:9628-9639
(`_regUserOf`), P:9670 (delete), P:9695 (impact), P:9727-9732 (edit open), P:9736-9753 (switch key, cells, write
flag), P:9756 (columns), P:9873-9881 (detail), P:9921-9926 (detail buttons, hints), P:9927-9938 (rows, extra),
P:10026-10053 (detail tabs, palette, switch, action, row dim), P:10066-10068 (phone cards), P:16356 (form),
P:16360 (title), P:16398 (base-edit field filter), P:16448-16450 (edit audit, rename record), P:16466 (off key
move), P:16511-16519 (base / user edit save), P:16523 (create needs an orchard), P:16599-16607 (create), P:16626
(header «+»), P:16758 (primary label), P:17125-17127 (header «İmport» / «İxrac»), P:17138 (lock text). Readers:
`_sortsOf` P:9808, P:12251, P:13283, P:13450, P:13548; `sortColorOf` P:8859, P:9006, P:10612, P:10656, P:10749,
P:10834, P:10869, P:13430. Every P:line above re-read in the 2026-11-03 file on 2026-11-18.
Map: `wiki/prototype/Registry Catalog Logic.md` §1 (`:22-48`), §3 (`:117-166`), «Live checks» (`:285-290`, `:311-313`);
`wiki/prototype/Planting Drawer Logic.md` §1 (`sortColorOf`); `wiki/prototype/Registry Import Logic.md` (`:39`,
`:84`, `:119`, `:137`: the varieties import / export config).
Gate: docs/inventory/gates/registry-catalog-rc.md (one group gate for RC, repo `CLAUDE.md` «Group run order»)
API: AN-33 (variety create, `docs/API_NEEDS.md:46`), AN-40 (variety colour, `:53`), AN-136 (`systemKey` + `active`,
`:149`), AN-11 (name rule, `:24`); frame needs AN-new-RC1-1, -3, -5, -8; filed with the build as AN-218 .. AN-223
(AN-new-RC4-1 → AN-218, -2 → AN-219, -3 → AN-220, -5 → AN-221, -4 → AN-222, -6 → AN-223).

Status words as in the earlier drafts (IM1b at `b27d5d0`): «to build» = client work this slice builds; `api-need` =
built against the MSW mock, the real API is a need; `n-a` = never user-facing. Nothing of this tab exists in the app
(no catalogue route; the only variety write is the planting drawer «Digər sort…», `POST /v1/varieties`,
`src/mocks/handlers/plantings.ts:1140-1171`).

## Live runs (2026-11-18)

Prototype: `scripts/parity/s3-rc/rc4-varieties.mjs` (helpers `scripts/parity/s3-rc/rc3-lib.mjs`), owner export
`agri-data-2026-11-03.json`, Sahib, Quba Bağı unless named. Outputs in `scripts/parity/s3-rc/out/`:
`rc4-varieties-1280-{view,palette,add,base,user,switch,extra,detail,allfarms,ro}.txt`,
`rc4-varieties-390-{view,add,detail,allfarms,extra}.txt`. «extra» seeds three plantings into kvartal f1k1 in the
browser copy only (`mutate`: sorts «Qızıl Əhmədi», «Gold», «Golden Delicious»), because the owner data has no planting
sort without a registry row in a fresh session; the same row kind also appears live without seeding after a user sort
rename or delete (`…-user.txt`). App: `scripts/parity/s3-rc/rc3-app-readers.mjs`, outputs
`rc3-app-readers-{sahib,sezon,teskilat}.txt` (re-run after the dev server fix of 12:30-13:00).

### Prototype, observed (live)

- 1280, Quba Bağı: title «Sortlar», subtitle «Reyestr · 12 qeyd»; header «İmport» 93×34 at 948,98 (title «CSV
  faylından və ya Excel-dən yapışdırmaqla gətir»), «İxrac» 83×34 at 1052,98 (title «Bu tabın siyahısını CSV çıxar —
  sütunlar import şablonu ilə uyğundur»), «Yeni sort» 105×34 at 1145,98. Columns «SORT · MƏHSUL · YETIŞMƏ · SAXLAMA
  (AY) · RƏNG · STATUS · ''». The 12 base rows in seed order, each with palette, switch and «Redaktə et»: Golden
  Delicious · Alma · Payız · 6-8 (ring #16a34a), Fuji · Alma · Payız · 7-9 (#f59e0b), Gala · Alma · Yay sonu · 4-6
  (#0ea5e9), Mədrəsə · Üzüm · Payız · — (#7c3aed), Bayanşirə · Üzüm · Payız · — (#db2777), Rozblov · Alma · Payız · —
  (#ef4444), Cresthaven · Şaftalı · Yay sonu · — (#f97316), Redhaven · Şaftalı · Yay · — (no ring: its colour
  #e11d48, P:7950, is not in the palette), Elegant Lady · Şaftalı · Yay sonu · — (#2563eb), Konfrans · Armud · Payız ·
  4-6 (#0d9488), Williams · Armud · Yay sonu · 1-2 (#0d9488), Gülöyşə · Nar · Payız · 2-4 (#2563eb).
- QA-SEZON: 22 rows (12 base + 10 QA-S user sorts; several without a ring: hash colours outside the palette);
  QA-Bağ: 13 rows (+ «QA-Aport · Alma · Payız · 3-4»). Quba Bağı has no user sort in the owner data.
- Palette cell (`…-view.txt`): flex, gap 5, wrap, max-width 170 (cell 170×45, two lines); 12 swatches 20×20, radius 6,
  pointer, title = hex; the current one `box-shadow: #fff 0 0 0 2px, {hex} 0 0 0 4px`.
- Palette clicks (`…-palette.txt`): Fuji → #7c3aed: ring moves, toast «Yadda saxlanıldı», `userSortColors.Fuji`,
  audit «Reyestr | dəyişiklik | avto-qeyd: sort rəngləri». The same colour again: toast and audit row again. Golden
  Delicious → #ef4444 writes the key «Golden» (the chip name). Double click on a swatch: one value. QA-SEZON shows
  Fuji #7c3aed (one colour per name for every orchard). A user sort «QA-S Ağ Sinap» → key «QA-S Ağ Sinap». «Bütün
  bağlar» Redhaven → #16a34a written (global).
- Chip-name key depends on the planting names: with a planting sort «Golden Delicious» in the orchard list (`…-extra`),
  the Golden Delicious ring became #65a30d (key «Golden Delicious», hash colour) instead of #16a34a (key «Golden»).
- «Yeni sort» (`…-add.txt`): card 880×501, «Sort adı *» («məs. Qırmızı Aport», max 120), «Məhsul *» select default
  «Alma», options Alma, Üzüm, Armud, Şaftalı, Nar, QA-Fındıq (`productNames` of Quba Bağı), «Yetişmə (istəyə bağlı)»
  («məs. Payız»), «Saxlama (ay) (istəyə bağlı)» («məs. 4-6»). Gate: «», «Q», « Q », « » grey; «Qı» green. Tab ×3
  from the name lands in «Saxlama». Escape and an outside click keep it open.
- Duplicates on the same product → toast ««{typed}» adlı sort bu məhsulda artıq var — dublikat yaradılmadı.», the
  modal closes: «golden delicious», «GOLDEN-DELICIOUS», «Golden» (the `sortsByProduct` short name) on Alma, «gulöyşe»
  on Nar, «Fuji» on Alma.
- Same name, other product: «Fuji» on Armud → toasts ««Fuji» adı başqa məhsulda var — sort «Fuji (armud)» kimi
  yazıldı (hesablar qarışmasın).» and «Yadda saxlanıldı», stored `{name:'Fuji (armud)', product:'Armud', ripen:'',
keep:'', farm:'f1'}`, audit «— → sort: Fuji (armud) (Armud) · Quba Bağı». «fuji» on Armud again → ««fuji (armud)»
  adlı sort bu məhsulda artıq var — dublikat yaradılmadı.» (the suffix keeps the typed case). «Konfrans» on Şaftalı →
  «Konfrans (şaftalı)»; «Gala» on QA-Fındıq → «Gala (qa-fındıq)».
- «QA-Aport» (a QA-Bağ user sort) on Alma in Quba Bağı → saved plainly (per orchard). « Qızıl Əhmədi » ripen
  « Payız » keep «4,5» → «Qızıl Əhmədi · Alma · Payız · 4,5» (trimmed, text kept). «Sarı Aport» keep «-3» → «-3»
  stored; double click on «Əlavə et» → one row, the second click opens the detail of «Rozblov» behind. Məhsullar then:
  Alma «Golden, Fuji, Gala, Rozblov, QA-Aport, Qızıl Əhmədi, Sarı Aport», QA-Fındıq «Gala (qa-fındıq)».
- Base edit (`…-base.txt`): «Redaktə — sort» 880×456, lock box «Golden Delicious · Alma — baza sortudur: ad və məhsul
  dəyişmir (rəng, çip və tarixçə ada bağlıdır). Yalnız yetişmə/saxlama redaktə olunur.», fields «Yetişmə» Payız,
  «Saxlama (ay)» 6-8, edit note, «Yadda saxla», «Ləğv et», no «Sil». Ripen «Qış», keep «» → row «Qış · 6-8» (empty
  keeps the seed), key `Golden Delicious|f1` = `{ripen:'Qış'}`, toast «Golden Delicious yeniləndi», audit «redaktə
  edildi» «sort (baza) — yetişmə Qış · saxlama —: Golden Delicious · Quba Bağı»; detail «Mənbə baza qeydi ·
  yetişmə/saxlama override edilib», «Əkmə qeydləri 5 qeyd · 4 kvartal»; QA-SEZON still «Payız · 6-8». Reopened: «Qış»
  / «6-8» prefilled; back to «Payız» / «6-8» → key removed (`userRegSortEdits {}`), toast and audit. Mədrəsə keep «2»
  (seed «—») → `{keep:'2'}`; saved again unchanged → toast and a second audit row. «Bütün bağlar» Fuji keep «10» → key
  `Fuji` (global), audit without orchard; QA-SEZON then shows Fuji «7-9» → «10».
- User edit (`…-user.txt`, QA-Bağ): «Redaktə — sort» 880×542 with all four fields, «Sil». «QA-Aport» → «QA-Aport2»,
  product Armud → row «QA-Aport2 · Armud · Payız · 3-4», farm kept (`uf1786880248260`, restored by the P:7574 stamp),
  `userRenames {k:'sort', o:'QA-Aport', n:'QA-Aport2'}`, audit «sort: QA-Aport → QA-Aport2 · QA-Bağ»; an extra row
  «QA-Aport · Alma · — · — · palette · switch · (empty)» appears (its plantings keep the old name); Quba Bağı shows
  neither. Rename onto «Fuji» → saved: two «Fuji» rows (seed 7-9, user 3-4).
- User delete: dialog «QA-Aport — Sortlar siyahısından silinəcək.» + «Bu qeydlə bağlı 2 əkmə qeydi var — silinsə
  tarixçə köhnə adla qalır (kağız-dəftər prinsipi).»; «Sil» → toast «QA-Aport silindi», audit «sort: QA-Aport · QA-Bağ
  · surət — Alma · yetişmə Payız · saxlama 3-4»; the extra row «QA-Aport» takes its place.
- Switch (`…-switch.txt`): Golden Delicious off in Quba Bağı → toast «Golden Delicious — deaktiv edildi», row .5, key
  `varieties|Golden Delicious|f1`, audit «Sortlar: Golden Delicious · Quba Bağı». Fuji off too → Quba Məhsullar Alma
  «Gala, Rozblov». QA-SEZON: Sortlar shows Golden Delicious and Fuji on, but Məhsullar Alma is «Fuji, Gala, Rozblov,
  QA-S Ağ Sinap»: «Golden» is gone in an orchard where nothing was switched off (the `_varOff` prefix leak, verified
  live; Fuji, one word, does not leak). «Bütün bağlar» Gala off → key `varieties|Gala`; Quba Bağı Gala row still green,
  Məhsullar Alma «Golden, Fuji, Rozblov» (hidden but shown on).
- Extra rows (`…-extra.txt`): «Qızıl Əhmədi · Alma · — · — · palette (no ring) · switch · (empty)», subtitle «Reyestr ·
  13 qeyd»; «Gold» (a prefix of «Golden Delicious» without a space) and «Golden Delicious» get no row. Detail of the
  extra row: «Məhsul —» (the planting's Alma is not shown), «Yetişmə —», «Saxlama (ay) —», «Mənbə baza qeydi», «Əkmə
  qeydləri 1 qeyd · 1 kvartal», «Redaktə et» + base hint; «Redaktə et» closes the detail and opens nothing. Palette on
  it → key «Qızıl Əhmədi»; switch → toast «Qızıl Əhmədi — deaktiv edildi». Golden Delicious detail «7 qeyd · 4 kvartal»
  (plantings «Golden» and «Golden Delicious» both counted). QA-SEZON: no extra row (per orchard).
- Detail (`…-detail.txt`): Fuji 880×415 «Məhsul Alma», «Yetişmə Payız», «Saxlama (ay) 7-9», «Mənbə baza qeydi», «Əkmə
  qeydləri 3 qeyd · 3 kvartal», «Redaktə et» 120×34, hint «Baza qeydidir — ad kilidlidir, qalan sahələr redaktə
  olunur. Silinsə surəti auditdə qalır; açıq borc varsa silinmə bloklanır.»; Mədrəsə / Konfrans «əkmə yoxdur».
  «Redaktə et» → the base edit modal. Escape keeps it open.
- «Bütün bağlar» (`…-allfarms.txt`): 23 rows (12 base + QA-Aport + 10 QA-S, merged by name), all with palette, switch
  and «Redaktə et»; header «Yeni sort» → the «Bütün bağlar» toast, no modal. User edit there («QA-S Kordia» keep «3»)
  drops the farm stamp: stored without `farm`, audit «sort: QA-S Kordia» without orchard, and QA-Bağ now lists «QA-S
  Kordia · Gilas · Yay · 3» (verified live).
- Read-only (`…-ro.txt`): Mühasib (12 rows) and QA-S Baxış (22 rows): the same seven column heads, «Rəng» cell empty,
  status text «aktiv», action cell empty, no header «+»; detail without «Redaktə et» (Baxış Fuji «2 qeyd · 2 kvartal»).
- 390 (`…-390-*.txt`): header «İmport» 93×36 at 14,135, «İxrac» 83×36 at 117,135, «Yeni sort» 166×36 at 210,135;
  cards 340×112 «Golden Delicious | Alma · Payız · 6-8 | Aktiv | Redaktə» (every base card has «Redaktə», no palette,
  no switch; «—» values left out: «Mədrəsə | Üzüm · Payız»); add modal 350×495, fields 302; detail 350×429.

### App today (live re-run after the dev server fix)

- `rc3-app-readers-sahib.txt`: `GET /v1/varieties?farmId=f1` → Golden, Fuji, Gala, Rozblov (Alma), Cresthaven,
  Redhaven, Elegant Lady (Şaftalı), Gülöyşə (Nar), Konfrans (Armud), all `active`, colours #16a34a, #f59e0b,
  #0ea5e9, #ef4444, #f97316, #e11d48, #2563eb, #2563eb, #0d9488. Names are the short chip names; no ripen / keep, no
  `systemKey`; no Williams, Mədrəsə, Bayanşirə on f1. f2 (code `src/mocks/plantings.ts:84-87`): Mədrəsə, Bayanşirə
  (`active: false`), Golden. f4 (`rc3-app-readers-sezon.txt`): Golden, Fuji.

## Build (2026-11-18, on recommendations, answers pending)

Commits: `24aa331` (bundle total 834 → 838 KB: 832.8 KB at `e0cdcda`, 836.2 KB with RC4), `2e2862c` (code + tests).
Every answer-dependent row is marked «(Q-n, built on recommendation x)» in its ref; the owner has not answered Q225 ..
Q235 (Q233 b: «İmport» / «İxrac» deferred to the Q250 slice) nor the frame questions Q200 .. Q202, Q271, Q273, Q274.
New: Q275 (a typed full name of a base sort in the planting drawer; rebuilt on recommendation a on 2026-11-18, V-20).

Tests (`npx vitest run src/test/registryCatalogRc4*`: 3 files, 35 tests; RC1 .. RC4 files 122 passed):

- `src/test/registryCatalogRc4.test.tsx` (12), written first, all 12 red on the first run: «expected [ 'Torpaq
  sahibləri', …(3) ] to deeply equal [ 'Məhsullar', 'Sortlar', …(2) ]», «Unable to find role="heading" and name
  "Sortlar"», «expected [ 'landowners', 'products', …(2) ] to deeply equal [ 'products', 'varieties', …(2) ]»,
  «expected undefined to be truthy» (no «Fuji» row), «Unable to find role="table"». After the code two test bugs were
  fixed (two search boxes on the page; «Bütün bağlar» needs the scope store set to `all`).
- `src/test/registryCatalogRc4Dialogs.test.tsx` (19). Process breach: the form, detail and palette components were
  written with step 1, before these tests. First run 5 red, 13 green. Red (real): «Unable to find … Golden Delicious
  yeniləndi» and «… Golden Delicious — deaktiv edildi»: the mock refused every PATCH of a base sort as a duplicate of
  itself (`sameProductMatch` now skips the edited row's own seed); two test bugs (rows hidden behind a dialog, a `$`
  anchor). The 13 first-run greens were checked by mutation (output `scripts/parity/s3-rc/out/rc4-dialogs-mutation-run.txt`; mutations: dup check, suffix,
  colour scope, colour toast and guard, product filter, override source, delete, read-role buttons): 12 of 13 went red;
  the trim test stays green under the backend mutation because the form trims too; V-34 (failed requests) was added
  after the code and only failed on a wrong i18n key in the test.
- `src/test/registryCatalogRc4Readers.test.tsx` (3): R-c red «Unable to find … «Fuji» adı başqa məhsulda var …» (the
  drawer did not toast the suffix), green after `PlantingDrawer.tsx` `resolveName`. R-a / R-b passed before their
  code was touched (the backend filter already served a fresh read); rewritten to read the reader first (cached), they
  went red when the plantings root and the products tab were taken out of `varietiesSource.invalidates`.
- RC1 I-4 and RC3 P-1 now list `varieties` after `products`. Reader files by hand (29 files, 568 tests green):
  `plantingDrawer*`, `plantings*`, `plantingDelete`, `plantingReplant`, `plantingLossVoid`, `landSortFinder*`,
  `landAllDetail`, `landAqronomReads`, `landRowDetail`, `landRowRing`, `landListSorts`, `seasonClose`, `seasonSort`,
  `fieldWorkTermF2c`, `finance`, `financeMayaCarryArchive`, `financeTermF2g1`, `financeTermF2g2`, RC1.

Own live run (`scripts/parity/s3-rc/rc4-app.mjs`, outputs `out/rc4-app-{1280,390}-*.txt`) against `out/rc4-varieties-*`:

- Equal: the nine Quba rows' texts, palette rings (Redhaven none) and switch / pencil kinds; palette cell 170×45 flex
  gap 5 wrap max 170, swatches 20×20 r6 pointer, ring `#fff 0 0 0 2px, {hex} 0 0 0 4px`; add modal 880×501 (390
  350×495), fields 812×44 / select 812×42, placeholders, gate «»/«Q»/« Q »/« » grey and «Qı» green, Tab ×3 lands in
  «Saxlama»; texts of the dup / suffix toasts, «Fuji (armud)», «Konfrans (şaftalı)», trimmed «Qızıl Əhmədi · Payız ·
  4,5», «-3» kept; base edit 880×456 with the lock text, prefill, «Qış · 6-8», back to the seed, an unchanged save
  toasts again; user edit 880×542 with «Sil»; delete dialog texts; switch toast and .5 row; detail 880 wide with
  «Redaktə et» 120×34 then the hint; phone cards 340×112 with «Redaktə»; Mühasib / Baxış «Rəng» empty, status «aktiv».
- Different on purpose (answer-dependent): rows are the orchard's backend list (Q217 a pattern: Quba 9 base sorts, no
  Williams / Mədrəsə / Bayanşirə; subtitle «9 qeyd» vs 12); no «İmport» / «İxrac» (Q233 b), so the primary is 32 high
  (prototype header row 34) and 362 wide on the phone (prototype 166 next to the two buttons); 409 texts on the field,
  modal open (Q215 a); rename onto «Fuji» refused (Q231 a); the prototype's «Gala (qa-fındıq)» is «Gala (fındıq)»
  (the mock product name); used sort not deleted, «Sil» grey (Q230 a, shown live with a worker override because the
  seed has no user sort with plantings); no extra rows (Q230 a); switch per orchard, no leak to Şamaxı (Q226 a);
  «Bütün bağlar»: colour dots, status text, no switch / pencil / «+» (Q227 a); sort hint text (Q235 a), so the phone
  detail is 414 high vs 429; plantings counts are the mock's (Fuji 2 · 2 vs 3 · 3); switch-off confirm (owner rule).
- Frame residuals already listed in RC1 .. RC3: modal padding 26px 34px vs 0 34px (detail 417 vs 415), Escape /
  outside click close the form and the detail (RC1 I-29), upper case «İ» under `lang="az"` (YETİŞMƏ), the sr-only
  «Əməliyyatlar» header, and a read role has no empty action column.

Readers after the build (grep of `VARIETIES`, `useVarietiesQuery`, `plantingKeys.varieties`, `/v1/varieties`,
`varietyName`, `color`): the plantings `varietySchema` is unchanged (it strips the new fields); the list order is base
then user, the per-product order is unchanged. R-1 drawer picker leaves out an off sort (test R-b, live
`rc4-app-{1280,390}-readers.txt`: «Golden, Fuji, Rozblov, Digər sort…» after Gala off) and its «Digər sort…» follows
the suffix rule (test R-c); R-2 / R-3 colours: the land list band shows Fuji's new #7c3aed after a pick without a reload
(live 1280: 0 → 2 segments; on the phone there is no palette); the planting strip / panel colour reads the same
variety list (not live-checked separately); R-4 names by id unchanged (no seed state renames a used sort: base sorts
are not renamed); R-5, R-6, R-7 unchanged (R-6 storage-lot options keep planted varieties without an active filter:
AN-223 api-need). Products' «Sortlar» follows a switch (test R-a, live).

Deferred: «İmport» / «İxrac» (Q233 b, answer pending). Not verified: the planting panel colour after a pick live; the
«Bütün bağlar» merged colour when two orchards hold different colours (Q228 a makes them equal).

## Elements

| id   | element                                                                                                                                                                                                                                                                                                                                                                       | prototype                               | status                            | ref                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V-1  | Tab «Sortlar», header primary «Yeni sort»                                                                                                                                                                                                                                                                                                                                     | P:16758                                 | built                             | `src/shared/config/routes.ts:49`, `src/pages/RegistryPage.tsx`, `src/features/registry/catalogTabs.ts` `varietiesTab`; live primary 1145,100 105×32 (390 14,135 362×36)                                                                                                                                                                                                                                                    |
| V-2  | Header «İmport» / «İxrac» (varieties import config Sort adı *, Məhsul *, Yetişmə, Saxlama; export with «Mənbə»)                                                                                                                                                                                                                                                               | P:9415, P:17125-17127                   | deferred (Q233 b, answer pending) | with Q250 as its own later slice; the shared modal `src/features/registry/components/PartyImportDialog.tsx`                                                                                                                                                                                                                                                                                                                |
| V-3  | Columns «Sort · Məhsul · Yetişmə · Saxlama (ay) · Rəng · Status · ''» for every role (fixed list)                                                                                                                                                                                                                                                                             | P:9756                                  | built                             | live 1280 heads «SORT · MƏHSUL · YETİŞMƏ · SAXLAMA (AY) · RƏNG · STATUS» + sr-only actions; read role keeps «Status» as text (`statusForReaders`), no empty action column (frame residual RC1)                                                                                                                                                                                                                             |
| V-4  | 12 base rows in seed order with name, product, ripen, keep (seed «—» shown as «—»)                                                                                                                                                                                                                                                                                            | P:7095-7110                             | api-need                          | AN-218 (Q225 a, built on recommendation a: `fullName` over the chip `name`); rows = the orchard's backend list (Q217 a pattern): Quba 9 base sorts, no Williams / Mədrəsə / Bayanşirə in the mock                                                                                                                                                                                                                          |
| V-5  | Base ripen / keep show this orchard's override (orchard key over the global key)                                                                                                                                                                                                                                                                                              | P:7652, P:9929-9930                     | api-need                          | AN-218, AN-220 (Q229 a, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                         |
| V-6  | This orchard's user sorts after the base rows `[name, product or —, ripen or —, keep or —]`                                                                                                                                                                                                                                                                                   | P:9931                                  | api-need                          | AN-218; live `rc4-app-1280-add.txt` «Qızıl Əhmədi · Alma · Payız · 4,5»                                                                                                                                                                                                                                                                                                                                                    |
| V-7  | Extra rows: a planting sort of this orchard that is no user sort and that no base row equals or starts with (`indexOf(nm)===0`, so «Gold» is hidden by «Golden Delicious»): `[sort, product, —, —]`, palette and switch, no edit, no delete                                                                                                                                   | P:9932-9936, P:10046                    | n-a                               | no sorts seen only in plantings: plantings hold the variety id (Q230 a, built on recommendation a)                                                                                                                                                                                                                                                                                                                         |
| V-8  | Every text cell opens the detail                                                                                                                                                                                                                                                                                                                                              | P:10026-10029                           | built                             | frame: RC1 I-17; detail opens from every text cell                                                                                                                                                                                                                                                                                                                                                                         |
| V-9  | Palette cell: 12 swatches `#16a34a #65a30d #0d9488 #0ea5e9 #2563eb #7c3aed #c026d3 #db2777 #ef4444 #f97316 #f59e0b #475569`, 20×20 radius 6 pointer, title hex; box flex gap 5 wrap max-width 170                                                                                                                                                                             | P:9589, P:10036-10037                   | built                             | `src/features/registry/components/VarietyColorCell.tsx`; live 170×45, flex gap 5 wrap, 12 swatches 20×20 r6 pointer = prototype                                                                                                                                                                                                                                                                                            |
| V-10 | Ring on the current colour (`0 0 0 2px #fff, 0 0 0 4px {hex}`); no ring when the colour is outside the palette (Redhaven #e11d48, hash colours)                                                                                                                                                                                                                               | P:10035-10037, P:7950, P:7952           | api-need                          | AN-40, AN-218; live ring box-shadow = prototype, Redhaven no ring                                                                                                                                                                                                                                                                                                                                                          |
| V-11 | Colour key = the chip name: the first planting / built-in sort name equal to the row name, else one the row name starts with, else the row name                                                                                                                                                                                                                               | P:10032-10034                           | n-a                               | the backend joins by id, colour per chip name (Q225 a, Q228 a, built on recommendation a)                                                                                                                                                                                                                                                                                                                                  |
| V-12 | Swatch click: colour saved for the name (every orchard), toast «Yadda saxlanıldı», auto audit «avto-qeyd: sort rəngləri»; same colour again saves again                                                                                                                                                                                                                       | P:10038, P:7588, P:7596                 | api-need                          | AN-222 (Q228 a, built on recommendation a); live toast «Yadda saxlanıldı», ring moves, Şamaxı Golden ringed too; audit not mocked (AN-223)                                                                                                                                                                                                                                                                                 |
| V-13 | Read-only role: colour cell empty                                                                                                                                                                                                                                                                                                                                             | P:10036                                 | built                             | live Mühasib / Baxış «Rəng» cell empty                                                                                                                                                                                                                                                                                                                                                                                     |
| V-14 | Switch on every row (base, user, extra); key `varieties·{name}·{orchard}`; toast «{name} — deaktiv edildi» / «— aktivləşdirildi»; row .5; read-only role «aktiv» / «deaktiv»                                                                                                                                                                                                  | P:10043, P:9736-9751, P:10053           | api-need                          | AN-218, AN-220 (Q226 a, built on recommendation a: per orchard); switch-off confirm (owner rule); frame: RC1 I-19 .. I-22                                                                                                                                                                                                                                                                                                  |
| V-15 | A switched-off sort leaves the new planting sort pickers and the «Sortlar» column of Məhsullar; history keeps it                                                                                                                                                                                                                                                              | P:7967-7968, P:7973, P:13283            | api-need                          | AN-223; products «Sortlar» and the planting sort picker built (tests R-a, R-b; live `rc4-app-{1280,390}-switch.txt`, `…-readers.txt`); storage-lot options unchanged (api-need)                                                                                                                                                                                                                                            |
| V-16 | `_varOff` prefix rule ignores the orchard: switching off «Golden Delicious» in one orchard hides «Golden» in every orchard (live)                                                                                                                                                                                                                                             | P:7967-7968                             | n-a                               | switch per orchard (Q226 a, built on recommendation a); live Şamaxı Məhsullar keeps «Golden»                                                                                                                                                                                                                                                                                                                               |
| V-17 | Action cell: user sort «Redaktə et» («Sil» inside the modal); base sort «Redaktə et» (edit only, no delete anywhere); extra row empty                                                                                                                                                                                                                                         | P:10046, P:10052                        | built                             | frame `baseEdit`: base pencil = edit without «Sil»                                                                                                                                                                                                                                                                                                                                                                         |
| V-18 | «Yeni sort» modal: «Sort adı *» («məs. Qırmızı Aport», max 120), «Məhsul *» (select `productNames`, default first), «Yetişmə» («məs. Payız»), «Saxlama (ay)» («məs. 4-6»), both «(istəyə bağlı)», free text                                                                                                                                                                   | P:16356, P:16421                        | built                             | `src/features/registry/components/VarietyFormDialog.tsx` (Q234 a, built on recommendation a); live 880×501 = prototype; options = the orchard's live products                                                                                                                                                                                                                                                              |
| V-19 | Gate: trimmed name ≥ 2                                                                                                                                                                                                                                                                                                                                                        | P:16430                                 | built                             | live «»/«Q»/« Q »/« » grey, «Qı» green = prototype                                                                                                                                                                                                                                                                                                                                                                         |
| V-20 | Same product duplicate (`_nrmNm` vs this orchard's user sorts of the product, `sortsByProduct[product]`, base rows of the product) → toast ««{typed}» adlı sort bu məhsulda artıq var — dublikat yaradılmadı.», modal closes                                                                                                                                                  | P:16601, P:16606-16607                  | api-need                          | AN-219 (Q215 a, built on recommendation a: the 409 text on the field, modal stays; the prototype toasts and closes); the planting drawer «Digər sort…» (Q275, built on recommendation a): a name an active sort of the product answers to (chip or full name, «Golden Delicious») is that sort, the planting is written with «Golden», no error, silent as a listed match (test R-d, live `rc4-app-{1280,390}-drawer.txt`) |
| V-21 | Name taken under another product → saved as «{name} ({product lower case az})», toast ««{name}» adı başqa məhsulda var — sort «{final}» kimi yazıldı (hesablar qarışmasın).» + «Yadda saxlanıldı»; the suffixed name taken too → the duplicate toast with it                                                                                                                  | P:16602-16605                           | api-need                          | AN-219 (Q232 a, built on recommendation a); live «Fuji (armud)», «Konfrans (şaftalı)», «Gala (fındıq)» with both toasts                                                                                                                                                                                                                                                                                                    |
| V-22 | Create: `{name, product, ripen trimmed, keep trimmed}` on the orchard; audit «— → sort: {final} ({product}) · {orchard}»                                                                                                                                                                                                                                                      | P:16605, P:7574                         | api-need                          | AN-219; audit AN-223 (not mocked)                                                                                                                                                                                                                                                                                                                                                                                          |
| V-23 | Base edit «Redaktə — sort»: lock box (#f8fafc, border #e2e8f0, radius 9, `lock` 13, 12px #475569) «**{name} · {product}** — baza sortudur: ad və məhsul dəyişmir (rəng, çip və tarixçə ada bağlıdır). Yalnız yetişmə/saxlama redaktə olunur.» (live «Golden Delicious · Alma — …»); only Yetişmə and Saxlama, prefilled with the override or the seed («—» → empty); no «Sil» | P:9730-9731, P:16398, P:4234, P:17138   | built                             | live 880×456 lock box text = prototype                                                                                                                                                                                                                                                                                                                                                                                     |
| V-24 | Base edit save: only values that differ from the seed and are non-empty stored for this orchard (global in «Bütün bağlar»); nothing left → back to the seed; toast «{name} yeniləndi»; audit «sort (baza) — yetişmə {v or —} · saxlama {v or —}: {name} · {orchard}»                                                                                                          | P:16511-16518                           | api-need                          | AN-220 (Q229 a, built on recommendation a); live «Qış · 6-8», back to the seed clears, Şamaxı unchanged                                                                                                                                                                                                                                                                                                                    |
| V-25 | User edit: all four fields; no duplicate check on rename; rename recorded (`userRenames k:'sort'`) and the off key moved; the old name's plantings then show as an extra row                                                                                                                                                                                                  | P:9732, P:16519, P:16448-16450, P:16466 | api-need                          | AN-220 (Q231 a, Q230 a, built on recommendation a: rename onto «Fuji» refused on the field; no extra row)                                                                                                                                                                                                                                                                                                                  |
| V-26 | User edit in «Bütün bağlar»: every orchard's row of the name rewritten and the farm stamp lost (the sort then shows in every orchard, live)                                                                                                                                                                                                                                   | P:16519, P:7574, P:7644                 | n-a                               | view only (Q227 a, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                              |
| V-27 | Delete (user sorts): impact = plantings of every orchard whose sort equals the name or is its prefix, «əkmə qeydi», never blocks; removes this orchard's row; audit «sort: {name} · {orchard} · surət — {product} · yetişmə {r} · saxlama {k}»                                                                                                                                | P:9670, P:9695                          | api-need                          | AN-221 (Q230 a, built on recommendation a: a used sort is not deleted, «Sil» grey; free delete live; Q230, source answer b: B3 `OWNER-QERARLAR.md:482`, `sources/wiki/log.md:2334` «sort=əkmələr», vault `3.10-registry.md:102` — warning, soft delete, plantings keep the id and name: to change)                                                                                                                         |
| V-28 | Detail: Məhsul, Yetişmə, Saxlama (ay) (override first), Mənbə «istifadəçi əlavəsi» / «baza qeydi[ · yetişmə/saxlama override edilib]»; Əlaqəli «Əkmə qeydləri» «{n} qeyd · {k} kvartal» / «əkmə yoxdur» (this orchard, planting sort equal or a prefix)                                                                                                                       | P:9873-9881                             | api-need                          | AN-221; count in the orchard's own term (owner Q128); counts are the mock's plantings (Fuji 2 · 2 vs the owner data 3 · 3)                                                                                                                                                                                                                                                                                                 |
| V-29 | Detail buttons: base and user «Redaktə et» (user also «Sil»); hint for base «Baza qeydidir — ad kilidlidir, qalan sahələr redaktə olunur. Silinsə surəti auditdə qalır; açıq borc varsa silinmə bloklanır.» (its delete sentence does not apply: base sorts have no delete)                                                                                                   | P:9921-9924                             | built                             | Q235 a, built on recommendation a (sort hint); hint under «Redaktə et» as P:4213-4220                                                                                                                                                                                                                                                                                                                                      |
| V-30 | Detail of an extra row: Məhsul «—», Mənbə «baza qeydi», «Redaktə et» that opens nothing                                                                                                                                                                                                                                                                                       | P:9873-9878, P:9921, P:9730             | n-a                               | no extra rows (Q230 a, built on recommendation a)                                                                                                                                                                                                                                                                                                                                                                          |
| V-31 | «Bütün bağlar»: rows merged by name (23), header «+» toast; palette, switch (global key), base edit (global key), user edit stay active                                                                                                                                                                                                                                       | P:7642, P:9932, P:16626                 | built                             | «Bütün bağlar» view only: colour dot, status text, no switch / pencil / «+» (Q227 a, Q200 a, built on recommendation a)                                                                                                                                                                                                                                                                                                    |
| V-32 | Phone cards: «{name} · {product} · {ripen} · {keep}» without «—», pill, «Redaktə» on base and user cards, none on extra; no palette, no switch                                                                                                                                                                                                                                | P:10066-10068                           | built                             | live 340×112 = prototype; the card keeps the switch (Q271 a, built on recommendation a); frame: RC1 I-24                                                                                                                                                                                                                                                                                                                   |
| V-33 | Double click on «Əlavə et» / a swatch: one write; the second click of the save reaches the row behind                                                                                                                                                                                                                                                                         | P:16436, P:10038                        | built                             | `useInFlight` on the save and the palette (spinner in the clicked swatch); tests: one POST, one PUT on a double click                                                                                                                                                                                                                                                                                                      |
| V-34 | Failed request                                                                                                                                                                                                                                                                                                                                                                | -                                       | built                             | test V-34 (colour PUT and create 503: error toast, ring kept, modal kept)                                                                                                                                                                                                                                                                                                                                                  |
| V-35 | i18n of every tab text                                                                                                                                                                                                                                                                                                                                                        | -                                       | built                             | `npm run i18n:check` 3525 keys                                                                                                                                                                                                                                                                                                                                                                                             |

## Behaviour table

| row  | input / action                                                             | prototype result (live unless «code»)                                                                | P:line                                |
| ---- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| B-1  | open, Quba Bağı / QA-SEZON / QA-Bağ                                        | 12 / 22 / 13 rows                                                                                    | P:9927-9937                           |
| B-2  | swatch #7c3aed on Fuji                                                     | ring moves, toast «Yadda saxlanıldı», audit «avto-qeyd: sort rəngləri»; QA-SEZON Fuji #7c3aed too    | P:10038                               |
| B-3  | the current colour again                                                   | toast + audit again, value unchanged                                                                 | P:10038                               |
| B-4  | swatch on Golden Delicious                                                 | key «Golden»                                                                                         | P:10032-10034                         |
| B-5  | double click a swatch                                                      | one value                                                                                            | P:10038                               |
| B-6  | swatch in «Bütün bağlar»                                                   | saved (global)                                                                                       | P:10038                               |
| B-7  | name «», «Q», « Q », « » / «Qı»                                            | grey / green                                                                                         | P:16430                               |
| B-8  | «golden delicious», «GOLDEN-DELICIOUS», «Golden» on Alma; «gulöyşe» on Nar | duplicate toast, modal closes                                                                        | P:16601, P:16606                      |
| B-9  | «Fuji» on Armud                                                            | «Fuji (armud)» + two toasts, row «Fuji (armud) · Armud · — · —»                                      | P:16602-16605                         |
| B-10 | «fuji» on Armud again                                                      | ««fuji (armud)» adlı sort bu məhsulda artıq var …»                                                   | P:16604, P:16606                      |
| B-11 | «Konfrans» on Şaftalı; «Gala» on QA-Fındıq                                 | «Konfrans (şaftalı)»; «Gala (qa-fındıq)»                                                             | P:16603                               |
| B-12 | «QA-Aport» (another orchard's user sort) on Alma                           | saved plainly                                                                                        | P:16601-16602 (this orchard only)     |
| B-13 | « Qızıl Əhmədi », ripen « Payız », keep «4,5»                              | trimmed, «4,5» kept as text                                                                          | P:16605                               |
| B-14 | keep «-3»                                                                  | stored «-3»                                                                                          | P:16605                               |
| B-15 | double click «Əlavə et»                                                    | one row; second click opens the detail behind                                                        | P:16607                               |
| B-16 | Tab ×3 from «Sort adı»; Escape; outside click                              | focus «Saxlama»; modal stays                                                                         | P:4228                                |
| B-17 | product select with Nar switched off (RC3)                                 | Nar missing                                                                                          | P:16356, P:7959                       |
| B-18 | base edit ripen «Qış», keep «»                                             | override `{ripen:'Qış'}` this orchard, row «Qış · 6-8», toast, audit; other orchards unchanged       | P:16511-16518                         |
| B-19 | base edit back to the seed values                                          | key removed, «Mənbə» without «override»                                                              | P:16516-16517                         |
| B-20 | base edit keep «2» where the seed is «—»                                   | `{keep:'2'}`                                                                                         | P:16515-16516                         |
| B-21 | base edit saved unchanged                                                  | toast + audit again                                                                                  | P:16518                               |
| B-22 | base edit in «Bütün bağlar»                                                | global key, visible in orchards without their own key                                                | P:16517, P:7652                       |
| B-23 | user edit rename + product                                                 | row updated, rename recorded, extra row of the old name appears                                      | P:16519, P:9932                       |
| B-24 | user rename onto «Fuji»                                                    | two «Fuji» rows                                                                                      | P:16519                               |
| B-25 | user delete with plantings                                                 | «… 2 əkmə qeydi var …», toast «QA-Aport silindi», extra row remains                                  | P:9670, P:9695                        |
| B-26 | user delete without plantings                                              | code: «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.» (not driven for a sort; frame RC1 I-31) | P:9695                                |
| B-27 | switch Golden Delicious off (Quba)                                         | toast, dim, Quba Məhsullar Alma without Golden; QA-SEZON Məhsullar Alma without Golden too (leak)    | P:7967-7968                           |
| B-28 | switch Fuji off (Quba)                                                     | QA-SEZON keeps Fuji (no leak for one-word names)                                                     | P:7967-7968                           |
| B-29 | switch in «Bütün bağlar»                                                   | global key; orchard rows still green, sort hidden from the orchard's Məhsullar                       | P:9736, P:7634                        |
| B-30 | extra row: palette, switch, detail, detail «Redaktə et»                    | saved; toast; «Məhsul —», «baza qeydi»; nothing opens                                                | P:10038, P:10043, P:9873-9878, P:9730 |
| B-31 | detail Escape / outside                                                    | stays open                                                                                           | frame: RC1 I-29                       |
| B-32 | Mühasib / Baxış                                                            | colour empty, «aktiv», no action, no «+», detail without buttons                                     | P:9746, P:10036, P:9747               |
| B-33 | «Bütün bağlar» header «+»                                                  | toast ««Bütün bağlar» — yalnız baxış. …», no modal                                                   | P:16626                               |
| B-34 | 390                                                                        | cards as V-32; header İmport / İxrac / Yeni sort                                                     | P:10066-10068                         |
| B-35 | failed request; orchard with no sort; many rows                            | n-a (local); every orchard has the 12 base rows; no paging (all rows)                                | P:9937                                |

## Readers (what a variety change must reach; the builder live-checks each before the commit)

Prototype: `_sortsOf(product)` (base minus `_varOff`, then this orchard's user sorts minus `_varOff`, P:7973) feeds the
planting sort select (P:13283, P:13450), the old-planting «known sort» check (P:13548), the season product balance
(P:12251) and Məhsullar «Sortlar» (P:9808); `sortColorOf(name)` (user colour, then `sortColors`, then a hash palette,
P:7952) colours the row map and strips (P:8859, P:9006, P:10612, P:10869), the row list dots (P:10656, P:10749), the
land sort filter chips (P:10834) and the planting drawer strip (P:13430). App readers (the variety schema has
`active` and `color`, `src/features/plantings/schemas.ts:11-19`; names are the short chip names):

| id  | reader (path:line)                                                                                                                                                                                                                                                                                                                                                                                                         | reads                                                                                                                | deactivate / rename / delete / new row / colour must                                                                                                                  | today                                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| R-1 | Planting drawer sort picker `src/features/plantings/components/PlantingDrawer.tsx:402-406`, `:836-845`; default `:88-93`; «Digər sort…» resolve `:493-519`; per-range picker `PlantingRanges.tsx:195-201`                                                                                                                                                                                                                  | `id`, `productId`, `name`, `active`                                                                                  | leave out an off sort (keep it on the edited planting), show new / renamed sorts, refuse a same-product duplicate (409) and follow the other-product rule (RCQ-RC4-8) | filters `active`; POST without suffix rule                                                 |
| R-2 | Kvartallar list and panel colours `src/features/plantings/hooks/useParcelPlantings.ts:19-21`, `ParcelPlantingPanel.tsx:283-304`, `:451-452`, `PlantingsView.tsx:161-162`                                                                                                                                                                                                                                                   | `name`, `color`                                                                                                      | new colour after a palette pick (refetch), new name after a rename; off sorts keep their colour on history                                                            | backend `color`, grey fallback                                                             |
| R-3 | Land list band `src/features/land/components/VarietyBand.tsx:20-29`; row list dot `ParcelRowList.tsx:99`; row card `ParcelRowCard.tsx:15-21`, `:61`, `:291`; sort finder `SortFinder.tsx:145-163`; drawer strip `PlantingStrip.tsx:11-15`                                                                                                                                                                                  | `color` from the land / preview endpoints (keyed by name, `src/features/land/schemas.ts:64`, `:131`, `:171`, `:183`) | the same colour as the registry palette after a pick (the backend fills these from the variety record)                                                                | mock copies `VARIETIES[].color` (`src/mocks/plantings.ts:813`, `:872-873`, `:937`, `:999`) |
| R-4 | Variety names: land detail «Sortlar» `src/features/plantings/components/ParcelVarieties.tsx:17-19`; seasons `SeasonsPanel.tsx:591`; field work `src/features/field-work/hooks/useFieldWorkLookups.ts:25`, `:49-50`, `CompleteDialog.tsx:957-961`, `PlanDrawer.tsx:1149-1169`, `JournalCard.tsx:115`, `EntryDetailDialog.tsx:52`; finance `ExpenseDrawer.tsx:717-728`, `MayaExplain.tsx:145-153`, `IncomeCards.tsx:309-313` | `varietyId` → `name`                                                                                                 | a rename shows the new name (by id); a deleted / off sort keeps its name on history                                                                                   | by id, no active filter (history)                                                          |
| R-5 | Sale product picker by name `src/features/finance/components/IncomeDrawer.tsx:311-314` (`row.varietyName === name`, not product-qualified), `:336`                                                                                                                                                                                                                                                                         | variety name + product                                                                                               | a same-name sort in another product («Fuji (armud)» vs «Fuji») must not take the other's stock line                                                                   | name match per orchard                                                                     |
| R-6 | Storage lot sort picker `src/features/finance/components/StorageLotForm.tsx:87`, `:479-481`; options mock `src/mocks/handlers/finance.ts:5085-5110`                                                                                                                                                                                                                                                                        | variety names per product                                                                                            | only active sorts for a purchase lot (`_sortsOf`, P:12329 product side)                                                                                               | planted varieties, no active filter                                                        |
| R-7 | Name / prefix matches in the mock: `src/mocks/handlers/finance.ts:1996-1999`, `:2865`, `:2898`, `:2981`, `:3447`; `src/mocks/handlers/plantings.ts:383`                                                                                                                                                                                                                                                                    | sale text vs variety name                                                                                            | a suffixed or renamed sort must still match (the backend links by id)                                                                                                 | `endsWith` / `startsWith`                                                                  |

What the mock serves today vs the prototype: f1 9 sorts with short names (no Williams; Mədrəsə, Bayanşirə only on f2,
Bayanşirə `active: false`), f4 Golden, Fuji; no ripen / keep / `systemKey`; colours from `SORT_COLORS` + hash
(`src/mocks/plantings.ts:36-62`), the same values as P:7950 / P:7952 for the eight named sorts. The prototype lists the
12 base sorts in every orchard with full names («Golden Delicious») and ripen / keep.

## Mock seed needs (every prototype state reachable)

- S-1: per orchard the 12 base varieties with `systemKey`, ripen / keep seed values (P:7095-7110) and the name pair of
  RCQ-RC4-1; a user variety with plantings (amber delete) and one without (free delete); one with a ripen override.
- S-2: a variety switched off in one orchard while the same name is live in another (leak check RCQ-RC4-2); f2
  Bayanşirə off as today.
- S-3: a same name under two products («Fuji» on Alma, «Fuji (armud)» on Armud) for R-5.
- S-4: colours: one outside the palette (Redhaven #e11d48, no ring), one per user variety; `PUT` colour echoed by the
  land / preview endpoints (R-3).
- S-5: roles and «Bütün bağlar» as RC3 S-3.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

- AN-new-RC4-1 Varieties registry list: `GET /v1/varieties?farmId` rows gain `systemKey` (base), `ripen`, `keep`
  (effective for the orchard), `ripenDefault`, `keepDefault` or `overridden` (RCQ-RC4-5), the name pair of RCQ-RC4-1,
  `active` for this orchard (AN-136), `color` (AN-40), and the extra kind if RCQ-RC4-6 b.
- AN-new-RC4-2 Variety create (extends AN-33): 409 `DUPLICATE_NAME` within the product by `_nrmNm` (base names, short
  names, this orchard's user sorts); another product's name → per RCQ-RC4-8 the backend stores «{name} ({product})»
  and answers the final name with `renamedFrom` for the toast; ripen / keep optional text.
- AN-new-RC4-3 Variety edit: `PATCH /v1/varieties/{id}`: base rows ripen / keep only (empty = back to the default),
  user rows name / product / ripen / keep with the create's 409 rule (RCQ-RC4-7); deactivate per orchard.
- AN-new-RC4-4 Variety colour write: `PUT /v1/varieties/{id}/color {color}` (one of the 12 palette values), scope per
  RCQ-RC4-4; every colour reader (R-2, R-3) returns it.
- AN-new-RC4-5 Variety usage: `usage {plantings, parcels}` for the detail (this orchard) and the delete impact (every
  orchard), one count rule with AN-new-RC1-3 / -4; delete per RCQ-RC4-6.
- AN-new-RC4-6 Active filter owned by the backend: the products' live variety list (RC3 AN-new-RC3-1), the planting
  pickers and the storage lot options read only this orchard's active varieties; no name-prefix rule.

## Not verified

- B-26 free delete of a user sort without plantings (only the amber case was driven).
- Colour change reaching the land row list / Kvartallar strip in the prototype (only the registry ring and the stored
  value were read); code P:7952 and the readers above.
- Phone extra card (the 390 `extra` run printed no card list), phone base edit, phone palette (the phone card has none).
- The planting drawer sort list after a switch (only Məhsullar «Sortlar», which uses the same `_sortsOf`, was read).

## Open questions (for the group question file `docs/questions/registry-catalog-rc.md`)

- RCQ-RC4-1 One sort, two names. Context: the registry row is «Golden Delicious» (P:7096) while plantings, pickers and
  colours use «Golden» (`sortsByProduct`, P:7953); the prototype bridges them by prefix (P:7967-7968, P:9695,
  P:9879, P:10034) and the colour key moved to a hash colour when a planting used the full name (live `…-extra`); the
  app mock has the short names only (live `rc3-app-readers-sahib.txt`). Choices: a) one variety record with a full
  name and a short chip name from the backend, joined by id (no prefix rule); b) one name only (the short one, as the
  app has now); c) one name only (the full one). Default: a (keeps both texts the prototype shows, drops the prefix
  matching that leaks, RCQ-RC4-2).
- RCQ-RC4-2 Switch-off leak across orchards. Context: switching off «Golden Delicious» in Quba Bağı hid «Golden» in
  QA-SEZON's Məhsullar (live B-27), because the prefix test ignores the orchard part of the key (P:7967-7968). Choices:
  a) a switch acts on its orchard only (backend `active` per orchard variety); b) as the prototype. Default: a (bug).
- RCQ-RC4-3 Writes in «Bütün bağlar» on Sortlar. Context: there the prototype keeps palette, switch (global key, live
  B-29: the row stays green in each orchard while the sort is hidden), base edit (global key, live B-22) and user edit
  (farm stamp lost: the sort appeared in another orchard, live V-26); «Bütün bağlar» is view only in the app (OQ-2 c).
  Choices: a) view only: no palette (colour dots only), no switch, no pencil; b) as the prototype. Default: a.
- RCQ-RC4-4 Colour scope. Context: a pick saves one colour per name for every orchard (live B-2: QA-SEZON shows Quba's
  pick); the app variety records are per orchard (`farmId`, `src/features/plantings/schemas.ts:13`). Choices: a) one
  colour per sort name for the organisation (as the prototype: the backend applies it to every orchard's variety of
  that name); b) per orchard. Default: a («Bütün bağlar» views show one colour per sort).
- RCQ-RC4-5 Base ripen / keep per orchard. Context: an edit stores only the values that differ from the seed, per
  orchard (global in «Bütün bağlar»), an empty field falls back to the seed (live B-18, B-19). Choices: a) per orchard
  values with the seed as the default the backend returns (empty = default); b) the base values are fixed. Default: a.
- RCQ-RC4-6 Sorts seen only in plantings and deleting a used sort. Context: renaming or deleting a user sort leaves its
  plantings with the old name, which then shows as an «extra» row with palette and switch but no edit (live B-23,
  B-25); its detail says «baza qeydi», «Məhsul —» and has a «Redaktə et» that opens nothing (live B-30); in the app
  plantings hold the variety id (AN-33). Choices: a) a used sort cannot be deleted (deactivate instead); a rename
  renames everywhere by id; no extra rows; b) soft delete: the variety stays as a read-only row. Default: a.
- RCQ-RC4-7 Rename without a duplicate check. Context: «QA-Aport» → «Fuji» gave two «Fuji» rows on Alma (live B-24);
  create refuses it. Choices: a) rename uses the create rule (409 on the same product; no auto suffix on rename); b) as
  the prototype. Default: a.
- RCQ-RC4-8 Same name under another product. Context: owner QS-005 a (comment P:16600): «Fuji» on Armud is saved as
  «Fuji (armud)» with a toast (live B-9); the app's `POST /v1/varieties` allows a plain «Fuji» on Armud
  (`src/mocks/handlers/plantings.ts:1155-1166`) and the planting drawer «Digər sort…» uses it. Choices: a) the backend
  applies the suffix on every create (registry and drawer) and answers the final name; b) plain names, unique per
  product only. Default: a (your QS-005 answer).
- RCQ-RC4-9 «İmport» / «İxrac» on Sortlar. Context: the tab has both header buttons (live 948,98 / 1052,98; config
  P:9415); your import answer says the catalogue imports come with their tabs (`docs/questions/import-im.md:33-34`).
  Choices: a) built in RC4 with the shared import modal (IM1a); b) a later slice after the group. Default: b (RC4 is
  already the largest catalogue slice; the export / import rules need their own behaviour table).
- RCQ-RC4-10 Ripen and keep are free text. Context: «4,5», «-3», «abc» are stored as typed (live B-13, B-14); the seed
  uses ranges «6-8». Choices: a) free text as the prototype; b) keep as two whole numbers (from / to months), ripen as a
  season select. Default: a.
- RCQ-RC4-11 Base detail hint. Context: the base sort detail says «Silinsə surəti auditdə qalır; açıq borc varsa
  silinmə bloklanır.» although base sorts have no delete and no debt (P:9924, live). Choices: a) a sort-specific hint
  «Baza sortudur — ad kilidlidir, yetişmə və saxlama redaktə olunur; deaktiv üçün status açarı.» (text to confirm);
  b) the prototype text. Default: a.

## RCV vault conformance (2026-11-19, task_plan Step 3b)

Rows whose answer changed with the vault check (`784ce74`); tests named, live `scripts/parity/s3-rc/out/rcv-live-*.txt`.

- V-27: a sort plantings hold warns «Bu qeydlə bağlı {n} əkmə qeydi var …» and is soft-deleted; plantings keep its id, lookups its name: built (Q230 b; RC4 V-27; RCV D-2).
- V-20, V-25: a clash is 422 rule `3.10.5-unique` (Q231 a); the planting drawer «Digər sort…» maps it to «Bu məhsulda bu adda sort artıq var»: built (RC4 readers RCV-3).
