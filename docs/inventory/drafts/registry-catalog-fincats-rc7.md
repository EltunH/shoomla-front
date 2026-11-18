# Inventory: registry - Maliyyə kateqoriyaları tab, finance category forms, drawer quick / full add (S3 RC7, audit AR-02 part 1 + D-8)

Status: draft
Scope: group RC (`task_plan.md:665-682`), slice RC7: the registry tab «Maliyyə kateqoriyaları» (`categories`) of audit
AR-02 (`docs/AUDIT_2026-11-03.md:170`): 16 base rows, this orchard's user rows (never tip «Kanal»), the tip chips
Hamısı / Gəlir / Xərc / Sərmayə, the two system rows, the forms `fincat` / `xcat` / `srcat` (and the unreachable
`chan`), duplicate per tip, the Gəlir edit dead branch, detail «Qeydlər», delete impact; and audit D-8
(`docs/AUDIT_2026-11-03.md:343`): the quick add and the full form opened from the category pickers of the Məsrəf,
Sərmayə and Gəlir drawers, today «Tezliklə» in `src/features/finance/components/ExpenseDrawer.tsx:580-581`,
`CapexDrawer.tsx:373-374`, `IncomeDrawer.tsx:607-608`. The shared frame (tab switch, generic table and phone cards,
switch cell, detail / delete / add modal frames, roles, «Bütün bağlar» create toast) is slice RC1
(`registry-catalog-frame-units-rc1.md`): rows here say «frame: RC1» and list only what is tab- or drawer-specific.
Prototype: P:2733-2737 (chip strip markup), P:4228-4260 (category modal markup: P:4238 checkbox row, P:4255 edit note,
P:4256 add note, P:4258-4260 buttons), P:4107-4142 (delete dialog), P:5765 (Gəlir category select), P:5928, P:6041
(Məsrəf / Sərmayə category pickers), P:7130-7134 (base rows), P:7574 (farm stamp), P:7579-7584 (central write gate),
P:7596 (default toast), P:7642, P:7747 (`_catRows`, `_nrmNm`), P:7769-7781 (`mkSel`), P:8146 (`finCats`),
P:8184-8195 (rename alias), P:9666-9667 (delete), P:9701 (delete impact), P:9720-9722 (edit open), P:9736-9751
(switch key, toggle, lock, cells), P:9763-9771 (rows and chips), P:9909-9920 (detail), P:15484-15487 (`_addFinCat`),
P:15524-15526 (Gəlir category options), P:15632 (Kanal removed, 12.A), P:15677, P:15684-15687 (dead channel code),
P:15756-15762 (Məsrəf picker), P:15857-15863 (Sərmayə picker), P:16346-16350 (form defs), P:16358-16360 (title),
P:16398 (fincat edit fields), P:16424-16435 (save gate, save style), P:16495-16496 (xcat / srcat / chan edit),
P:16520 (edit fall-through), P:16523 (create needs an orchard), P:16532-16535 (xcat / srcat / chan create),
P:16572-16575 (fincat create), P:16630 (header kind), P:16758 (header label), P:17109 (delete warn text), P:17115
(save label).
Map refs: `wiki/prototype/Registry Catalog 2 Logic.md` §3 (`:142-185`), Live checks (`:187-207`), backend section
(`:209-216`); `wiki/prototype/Registry Catalog Logic.md` §1 (`:19-42`); `wiki/prototype/Registry Logic.md` (frame);
`wiki/prototype/Finance Expense Drawer Logic.md:33`; `wiki/prototype/Finance Investment Logic.md:79`;
`wiki/prototype/Finance Income Drawer Logic.md:38` (its P:15522-15525 is P:15524-15526 in the current copy).
Gate: docs/inventory/gates/registry-catalog-rc.md (one group gate for RC; repo `CLAUDE.md` «Group run order»)
API needs: AN-136 (system keys, `docs/API_NEEDS.md:149`), AN-11 (uniqueness and normalisation, `:24`), AN-93
(category filter of the event list, `:106`), AN-120 (Sərmayə category list, `:133`); proposed AN-new-RC7-1 .. 6
(section «Proposed API needs»; `docs/API_NEEDS.md` not edited).

Status words in this draft follow the IM1a draft (`git show b27d5d0:docs/inventory/drafts/registry-import-modal-im1a.md`):
«to build» marks a row the slice builds against the MSW mock; it becomes `built` with its `path:line` when built.
`built` here only with an app `path:line` that exists today; backend parts carry `api-need` with a proposed id;
dead prototype code is `n-a` with evidence; «frame: RC1» rows are built and gated in RC1.

## Live runs (2026-11-18)

Scripts: `scripts/parity/s3-rc/rc7-proto.mjs` (prototype, owner data `agri-data-2026-11-03.json`, Sahib, Quba Bağı
unless named; parts tab, add, edit, detail, delete, switch, roles, allfarms, xc, sr, gi, phone, drawerroles),
`scripts/parity/s3-rc/rc7-app.mjs` (app today, MSW mock, Sahib). Outputs in `scripts/parity/s3-rc/out/`:
`rc7-proto-1280-{tab,add,edit,detail,delete,switch,roles,allfarms,xc,sr,gi,drawerroles}.txt`,
`rc7-proto-390-{tab,phone,xc,gi}.txt` (`rc7-proto-390-add.txt` holds a failed run: the side menu covered the button;
the 390 add modal is in `rc7-proto-390-phone.txt` P4), `rc7-app-1280.txt`, `rc7-app-390.txt`.

App run note: the shared dev server on :5173 was broken from about 12:30 to 13:00 (mixed React dep chunk, «Invalid
hook call», blank page). A first app run used a temporary `npx vite` on :5181 with its own dep cache (stopped
afterwards). After the coordinator reported :5173 fixed, both widths were re-run on :5173 (the outputs in `out/` are
that run; the first attempt of each width failed on a page reload mid-run, the retry passed). 1280 output is identical
to the :5181 run; 390 now also covers the Gəlir drawer and the registry nav.

### Prototype, observed (live)

- Tab 1280 (`rc7-proto-1280-tab.txt`): title «Maliyyə kateqoriyaları», «Reyestr · 19 qeyd», header button «Yeni
  kateqoriya». Strip gap 6px, margin-bottom 12px. Chips «Hamısı · 19» 91×29 at 266,154 (on: bg #f0fdf4, text #15803d,
  border #16a34a), «Gəlir · 3» 73×29, «Xərc · 10» 79×29, «Sərmayə · 6» 98×29 (off: #fff, #64748b, border #e2e8f0); all
  12px / 700, padding 6px 13px, radius 999px. Headers «KATEQORIYA · TIP · STATUS · ''» 11.5px / 600 #94a3b8 upper case,
  padding 12px 20px. 19 rows: 16 base in seed order, then Yanacaq (Xərc), QA-Sığorta (Xərc), dwawd (Gəlir); «QA-Yerli
  Kanal» (Kanal, f1 in the owner data) is not shown. Name cell 13px #0f172a, tip cell 13px #475569. Switch 40×22
  #16a34a radius 11, title «Aktivdir». Əmək and «Bağ salınma işçiliyi — podratçı»: text «sistem qeydi — söndürülmür»
  13px #475569 / 400 instead of the switch. Base rows: empty action cell; user rows: «Redaktə et» 32×32 white, radius 7.
- Chips: «Gəlir» → 3 rows, «Xərc» → 10, «Sərmayə» → 6, «Sərmayə» again → 19 and «Hamısı» on, «Hamısı» → 19.
- 390 (`rc7-proto-390-tab.txt`, `-phone.txt`): same chips at y 247 (Hamısı 14,247), no table; 19 cards 340×88,
  padding 12px 14px, radius 12, border #e2e8f0, text «{name} | {tip} | Aktiv», system rows «{tip} · sistem qeydi —
  söndürülmür»; user cards add «Redaktə» 81×44. Detail Əmək 350×306 at 20,297, padding 0 24px; edit Yanacaq 350×338; add
  350×337.
- Add `fincat` 1280 (`rc7-proto-1280-add.txt`): overlay rgba(15,23,42,.5) z 80; card 880×343 at 200,279, radius 16,
  padding 0 34px; title «Yeni maliyyə kateqoriyası» 17px / 700; labels «Tip *», «Ad *» 12.5px / 600; select Xərc /
  Gəlir / Sərmayə (default Xərc) 812×42; input placeholder «məs. Sığorta» 812×44, 13.5px, radius 10, padding 11px 13px;
  note «Qeyd birbaşa Reyestrə yazılır və formada avtomatik seçili olur.»; «Əlavə et» 91×39, «Ləğv et» 88×39. Save grey
  (#cbd5e1, not-allowed) at «», «S», « S »; green (#16a34a) at «Sı», « Sı », «12». Save «Sı» → toast «Yadda
  saxlanıldı», modal closed, row «Sı · Xərc» last. Duplicates (modal stays open): Xərc «əmək» → ««əmək» (Xərc) artıq
  var.»; Xərc «E M E K» → ««E M E K» (Xərc) artıq var.»; Xərc «Yanacaq», Sərmayə «tikili (anbar, hasar…)» the same form.
  Across tips no check: Gəlir «Əmək» and Gəlir «Kommunal» are created (toast «Yadda saxlanıldı»); chips then «Hamısı ·
  22, Gəlir · 5, Xərc · 11, Sərmayə · 6»; the new Gəlir «Əmək» row shows «sistem qeydi — söndürülmür» plus «Redaktə et».
  Escape and a click at 5,5 keep the add modal. Focus stays on the page button «Yeni kateqoriya» after opening; Tab goes
  to the chips behind the overlay. Double click on «Əlavə et» with «Dbl test» → one row.
- Edit (`rc7-proto-1280-edit.txt`): dwawd (Gəlir) → card 420×341 at 430,280, title «Redaktə — maliyyə kateqoriyası»,
  only «Ad *» (no Tip), amber note «Köhnə qeydlər dəyişdirilmir (kağız-dəftər prinsipi) — onlarda əvvəlki ad yazılı
  qalır. Amma ad dəyişsə də hesabat, balans və qalıqda köhnə və yeni ad BİR sətirdə toplanır (tərəf, maliyyə
  kateqoriyası, material, sort).», buttons «Yadda saxla» 117×39 green, «Sil» 45×39 white #dc2626, «Ləğv et»; save
  «dwawd2» → modal closed, no toast, row still «dwawd». QA-Sığorta (Xərc) → «Redaktə — xərc kateqoriyası»; empty name →
  save grey; same name save → toast «QA-Sığorta yeniləndi»; «QA-Sığorta 2» → toast «QA-Sığorta 2 yeniləndi», row
  renamed. Yanacaq renamed to «kommunal» → toast «kommunal yeniləndi», rows «Kommunal» and «kommunal» both Xərc (no
  duplicate check). New Sərmayə row QA-Hasar → «Redaktə — sərmayə kateqoriyası», placeholder «məs. Hasar çəkilişi».
- Detail (`rc7-proto-1280-detail.txt`): card 880×292 (base) / 880×313 (user); rows «Tip», «Mənbə» («baza qeydi» /
  «istifadəçi əlavəsi»), caption «ƏLAQƏLI QEYDLƏR — CANLI», «Qeydlər»: Əmək «41 qeyd · 9 952 ₼», Yanacaq «3 qeyd · 1 090
  ₼», Məhsul satışı, Xidmət, dwawd, QA-Sığorta, Quyu …, Bağ salınma … «qeyd yoxdur». Base: hint «Baza qeydidir — bu
  tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status açarı.», no buttons. User:
  «Sil» 70×36, «Redaktə et» 120×36 green. Escape and an outside click keep every detail open.
- Delete (`rc7-proto-1280-delete.txt`, from the edit modal «Sil»): z 85, card 880×255; «Silinsin?», «QA-Sığorta —
  Maliyyə kateqoriyaları siyahısından silinəcək.», «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», audit note;
  «Ləğv et», «Sil» 52×39 #dc2626. Confirm → toast «QA-Sığorta silindi», chips «Hamısı · 18 … Xərc · 9». Yanacaq: amber
  «Bu qeydlə bağlı 6 maliyyə/məhsul qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).» (detail of the
  same row: 3 qeyd). dwawd: «sərbəst silinir».
- Switch (`rc7-proto-1280-switch.txt`): Kommunal off → toast «Kommunal — deaktiv edildi», row opacity 0.5, switch
  #cbd5e1 title «Deaktivdir — seçimlərdə görünmür». Add «Kommunal» (Xərc) while off → created, toast «Yadda saxlanıldı»,
  two «Kommunal» rows. Məsrəf picker then lists no Kommunal. QA-SEZON: 16 base + QA-S İcarə haqqı, QA-S Subsidiya,
  QA-S Sığorta, QA-S Hasar, «Əmək» (Gəlir) with «sistem qeydi — söndürülmür» + «Redaktə et».
- Roles (`rc7-proto-1280-roles.txt`): Mühasib (test@): banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri
  gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.», headers «KATEQORIYA · TIP» only, no header button, chips
  shown, detail without buttons. Baxış (qa-baxis@, QA-SEZON): the same, 21 rows. Operator, Aqronom: no «Reyestr» nav.
- «Bütün bağlar» (`rc7-proto-1280-allfarms.txt`): «Reyestr · 24 qeyd», banner «Bütün bağlar — yalnız baxış. Bu siyahı
  hər bağın öz qeydlərindən birləşib. …», chips 24 / 5 / 12 / 7, rows merged by name + tip (QA-Sığorta once, Əmək
  Gəlir from QA-SEZON), switches and «Redaktə et» still shown; «Yeni kateqoriya» → error toast ««Bütün bağlar» — yalnız
  baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var).», no modal.
- Məsrəf drawer (`rc7-proto-1280-xc.txt`; 390 the same, `rc7-proto-390-xc.txt`, input 165×38): label «Kateqoriya * —
  Reyestrdən», input 366×38, 13.5px, radius 9, padding 10px 34px 10px 12px, value «Əməliyyat» at open. Empty query:
  Əməliyyat, Kommunal, Əmək, Təmir, Nəqliyyat, Qablaşdırma, Logistika, Material alışı, Yanacaq, QA-Sığorta, row «+ Yeni
  kateqoriya əlavə et…». «S» → Logistika, QA-Sığorta + full row; «Sı» → QA-Sığorta + «+ «Sı» — yeni kateqoriya kimi
  əlavə et»; «kommunal» / «KOMMUNAL» → Kommunal, no add row; «Kommunal.» / «zzzz» → quick row only. Quick add «QA-Tez
  kat» → toast «Yadda saxlanıldı», field «QA-Tez kat», drawer stays; registry row QA-Tez kat · Xərc in Quba Bağı. Quick
  add «Kommunal.» → no toast, nothing written, field «Kommunal.». Full form (empty query): card 420×266 at 430,317
  (390: 350×260), title «Yeni xərc kateqoriyası», «Ad *» placeholder «məs. Sığorta», the add note, save grey at «»,
  «A», « A », green at «Ab»; Escape and a click outside keep it; focus stays on BODY. Save «QA-Tam xərc» → toast
  «Yadda saxlanıldı», field «QA-Tam xərc». Full form «kommunal» → toast ««Kommunal» artıq var — mövcud kateqoriya
  seçildi.», field «Kommunal». «Ləğv et» → field unchanged.
- Sərmayə drawer (`rc7-proto-1280-sr.txt`): the same picker with placeholder «kateqoriya axtar və seçin…», empty value
  at open, six base rows; full form «Yeni sərmayə kateqoriyası» placeholder «məs. Hasar çəkilişi»; dup «tikili (anbar,
  hasar…)» → ««Tikili (anbar, hasar…)» artıq var — mövcud kateqoriya seçildi.»; quick «Tikili (anbar, hasar…).» → no
  write, no toast, field keeps the typed text.
- «Bütün bağlar» drawers: the drawer «Bağ» is f1; quick add «QA-Hamı kat» writes, toast «Yadda saxlanıldı», and the row
  then shows in the orchard «Test» too (no farm stamp, P:7574 needs `_pFarm()`); the full form refuses with error toast
  «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).», modal open.
- Gəlir drawer (`rc7-proto-1280-gi.txt`, `-390-gi.txt`): sale mode has no channel select (selects: only «Bağ»), «Satış
  növü» Yerli / İxrac. «Xidmət / Digər gəlir»: «Kateqoriya» select 366×40 options «— seçin, Xidmət, dwawd, + Yeni
  gəlir kateqoriyası…». The last opens `fincat` (880×343; 390: 350×337) with Tip preset Gəlir (changeable); dup
  «xidmət» → ««xidmət» (Gəlir) artıq var.», modal open; Tip changed to Xərc + «QA-Gəlirdən Xərc» → toast «Yadda
  saxlanıldı», a Xərc row written, drawer select shows «— seçin» (value not in its list); «QA-Subsidiya» (Gəlir) → select
  value QA-Subsidiya, option added; «Ləğv et» on a second open keeps QA-Subsidiya.
- Mühasib in the Məsrəf drawer (`rc7-proto-1280-drawerroles.txt`): quick add «QA-Mühasib kat» and full form «QA-Mühasib
  tam» both write registry rows (seen in the Reyestr tab), although the role reads the registry only. Baxış: no «Yeni
  məsrəf».

### App today (live, `rc7-app-1280.txt`, `rc7-app-390.txt`)

- Məsrəf drawer: value «Əməliyyat» at open; items Əməliyyat, Kommunal, Əmək, Təmir, Nəqliyyat, Qablaşdırma, Logistika,
  Material alışı, Yanacaq, Aylıq maaş; add row «+ Yeni kateqoriya əlavə et…» disabled, title «Tezliklə», cursor
  not-allowed, for every query incl. «Sı» (no quick-add label); «kommunal» → Kommunal, no add row.
- Sərmayə drawer: empty at open; items «Quyu / su infrastrukturu, Torpaq işləri, Trellis quraşdırma — podratçı, Bağ
  salınma işçiliyi — podratçı, Texnika, Tikili» (three names differ from the prototype); the same disabled row.
- Gəlir drawer (1280 and 390): «Satış növü» Yerli / İxrac; other kind options «— seçin, Xidmət / Digər gəlir, + Yeni gəlir
  kateqoriyası… (disabled)».
- Registry nav: Müştərilər, Təchizatçılar, Torpaq sahibləri only (no catalogue tabs).

## Elements

| id   | element                                                                                                                                                                                                | prototype                                                | status   | ref                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| T-1  | Tab entry «Maliyyə kateqoriyaları» in the catalogue list (tab switch)                                                                                                                                  | P:7138                                                   | frame    | RC1                                                                                                                                     |
| T-2  | Header button «Yeni kateqoriya» → `fincat` form                                                                                                                                                        | P:16758, P:16630                                         | to build | AN-new-RC7-3                                                                                                                            |
| T-3  | 16 base rows in seed order: Gəlir 2, Xərc 8, Sərmayə 6 (exact names)                                                                                                                                   | P:7130-7134                                              | api-need | AN-new-RC7-1, AN-136                                                                                                                    |
| T-4  | This orchard's user rows after the base rows, tip «Kanal» excluded                                                                                                                                     | P:9767, P:7642                                           | api-need | AN-new-RC7-1                                                                                                                            |
| T-5  | Columns «Kateqoriya · Tip» + «Status · ''» for a write role                                                                                                                                            | P:7130, P:9756                                           | frame    | RC1                                                                                                                                     |
| T-6  | Chip strip (gap 6, mb 12): «Hamısı · n», «Gəlir · n», «Xərc · n», «Sərmayə · n»; on / off styles; n = rows of the list (Kanal excluded)                                                                | P:2733-2737, P:9768-9770                                 | to build | AN-new-RC7-1                                                                                                                            |
| T-7  | Chip click filters by tip; same chip again clears; «Hamısı» clears                                                                                                                                     | P:9769, P:9771                                           | to build | -                                                                                                                                       |
| T-8  | System rows: text «sistem qeydi — söndürülmür» instead of the switch (Əmək, Bağ salınma işçiliyi — podratçı)                                                                                           | P:9743-9745, P:9748                                      | api-need | AN-136, RCQ-RC7-2                                                                                                                       |
| T-9  | Switch on other rows; off: opacity .5, toast «{name} — deaktiv edildi», per-orchard key `categories                                                                                                    | {name}                                                   | {tip}    | {farm}`                                                                                                                                 | P:9736-9740, P:9748-9751 | frame | RC1; key AN-new-RC7-1 |
| T-10 | Base row: empty action cell; user row: «Redaktə et» pencil 32×32                                                                                                                                       | P:9720, frame                                            | frame    | RC1                                                                                                                                     |
| T-11 | Phone cards 340×88 «{name} · {tip}[ · sistem qeydi — söndürülmür] · Aktiv»; «Redaktə» 81×44 on user cards                                                                                              | live 390                                                 | frame    | RC1                                                                                                                                     |
| T-12 | «Bütün bağlar»: rows merged by name + tip, chips over the merged list                                                                                                                                  | P:7642, live                                             | api-need | AN-new-RC7-1                                                                                                                            |
| T-13 | Level-1 role (Mühasib, Baxış): «Kateqoriya · Tip» only, no header button, chips stay; Operator / Aqronom no nav                                                                                        | P:9756, live                                             | frame    | RC1                                                                                                                                     |
| M-1  | `fincat` modal: title «Yeni maliyyə kateqoriyası», Tip * (Xərc / Gəlir / Sərmayə, default Xərc), Ad * «məs. Sığorta», add note, «Əlavə et» / «Ləğv et»                                                 | P:16346, P:4256, P:17115                                 | to build | AN-new-RC7-3                                                                                                                            |
| M-2  | Save gate: trimmed name ≥ 2; grey #cbd5e1 not-allowed / green #16a34a                                                                                                                                  | P:16424-16430, P:16435                                   | to build | -                                                                                                                                       |
| M-3  | Create duplicate within the tip (`_nrmNm`): toast ««{typed}» ({tip}) artıq var.», modal stays                                                                                                          | P:16573, P:7747                                          | api-need | AN-11, AN-new-RC7-3                                                                                                                     |
| M-4  | Same name in another tip allowed (Gəlir «Əmək», Gəlir «Kommunal» created)                                                                                                                              | P:16573 (tip in the check)                               | api-need | AN-11                                                                                                                                   |
| M-5  | Create: row stamped to the orchard, toast «Yadda saxlanıldı», audit «— → kateqoriya: {name} ({tip}) · {orchard}»                                                                                       | P:16574, P:7574, P:7596, P:16442                         | to build | AN-new-RC7-3                                                                                                                            |
| M-6  | `xcat` modal «Yeni xərc kateqoriyası» (Ad * «məs. Sığorta»); card 420 wide                                                                                                                             | P:16348                                                  | to build | AN-new-RC7-3                                                                                                                            |
| M-7  | `srcat` modal «Yeni sərmayə kateqoriyası» (Ad * «məs. Hasar çəkilişi»)                                                                                                                                 | P:16349                                                  | to build | AN-new-RC7-3                                                                                                                            |
| M-8  | `chan` modal «Yeni satış kanalı» with the «İxrac kanalıdır …» checkbox: unreachable (no Kanal row in the tab, no channel picker in the sales drawer, Kanal removed 06.10 «12.A»)                       | P:16350, P:4238, P:15632, P:9767                         | n-a      | live G0 (no channel select); RCQ-RC7-3                                                                                                  |
| M-9  | Edit Xərc / Sərmayə: title «Redaktə — xərc / sərmayə kateqoriyası», only Ad, amber rename note, «Yadda saxla» / «Sil» / «Ləğv et»; save → toast «{new} yeniləndi»; old records read under the new name | P:9720-9722, P:16360, P:4255, P:16495-16496, P:8184-8195 | to build | AN-new-RC7-4                                                                                                                            |
| M-10 | Edit Gəlir: title «Redaktə — maliyyə kateqoriyası», only Ad; save closes, writes nothing, no toast                                                                                                     | P:16398, P:16520                                         | to build | RCQ-RC7-1                                                                                                                               |
| M-11 | Rename has no duplicate check («Yanacaq» → «kommunal» gives Kommunal + kommunal)                                                                                                                       | P:16452 (pool null for cat)                              | api-need | AN-11, RCQ-RC7-4                                                                                                                        |
| M-12 | Create of a name that is switched off in this orchard: second row created, also off                                                                                                                    | P:8146, P:16573                                          | api-need | AN-11, RCQ-RC7-4                                                                                                                        |
| M-13 | Escape / outside click keep the add and edit modal                                                                                                                                                     | P:4228 (no handler), live                                | frame    | RC1                                                                                                                                     |
| X-1  | Detail rows «Tip», «Mənbə» («baza qeydi» / «istifadəçi əlavəsi»)                                                                                                                                       | P:9910                                                   | to build | AN-new-RC7-1                                                                                                                            |
| X-2  | Detail «Qeydlər»: «{n} qeyd · {sum}» / «qeyd yoxdur» (live records of that kind and category, this orchard)                                                                                            | P:9911-9913                                              | api-need | AN-new-RC7-2                                                                                                                            |
| X-3  | Detail base hint, user buttons «Sil» / «Redaktə et», Escape keeps                                                                                                                                      | P:9924, frame                                            | frame    | RC1                                                                                                                                     |
| X-4  | Delete impact: amber «Bu qeydlə bağlı {n} maliyyə/məhsul qeydi var — …» / grey «sərbəst silinir»; never blocks                                                                                         | P:9701, P:17109, P:4127-4135                             | api-need | AN-new-RC7-2, RCQ-RC7-9                                                                                                                 |
| X-5  | Delete: user row of this orchard and tip; toast «{name} silindi»; audit snapshot «tip {tip}»                                                                                                           | P:9666-9667                                              | to build | AN-new-RC7-4                                                                                                                            |
| X-6  | Detail branches «İxrac kanalı», «Satışlar bu kanalda», «Məhsullar» (tips Kanal / Məhsul)                                                                                                               | P:9914-9920                                              | n-a      | unreachable: the tab lists no Kanal / Məhsul rows (P:9767)                                                                              |
| D-1  | Məsrəf «Kateqoriya * — Reyestrdən» search picker of the drawer orchard's active Xərc categories                                                                                                        | P:5928, P:15756-15760                                    | built    | src/features/finance/components/ExpenseDrawer.tsx:563                                                                                   |
| D-2  | Məsrəf default category «Əməliyyat» at open                                                                                                                                                            | live xc0                                                 | built    | src/features/finance/components/ExpenseDrawer.tsx:201                                                                                   |
| D-3  | Quick add row «+ «{q}» — yeni kateqoriya kimi əlavə et» when q ≥ 2 and no exact match (`mkSel` fold i/ı, ə/e, case)                                                                                    | P:7774-7776, P:7781, P:15760                             | to build | AN-new-RC7-3 (app: disabled «Tezliklə», ExpenseDrawer.tsx:580-581)                                                                      |
| D-4  | Quick add writes the category, picks it, toast «Yadda saxlanıldı», drawer stays                                                                                                                        | P:15484-15487                                            | to build | AN-new-RC7-3                                                                                                                            |
| D-5  | Quick add of an existing name in another spelling («Kommunal.»): nothing written, no toast, the typed text stays in the field                                                                          | P:15485-15487                                            | to build | RCQ-RC7-5                                                                                                                               |
| D-6  | Full-form row «+ Yeni kateqoriya əlavə et…» (q < 2) → `xcat` modal over the drawer                                                                                                                     | P:7776, P:7781, P:15760                                  | to build | app ExpenseDrawer.tsx:581 disabled                                                                                                      |
| D-7  | `xcat` save → field = new name, toast; duplicate → ««{existing}» artıq var — mövcud kateqoriya seçildi.», field = existing; «Ləğv et» keeps the field                                                  | P:16532-16535                                            | to build | AN-new-RC7-3                                                                                                                            |
| D-8  | Sərmayə picker «kateqoriya axtar və seçin…», same quick / full add with `srcat`                                                                                                                        | P:6041, P:15857-15863                                    | to build | AN-new-RC7-3 (app: CapexDrawer.tsx:366, :373-374 disabled)                                                                              |
| D-9  | Gəlir «Xidmət / Digər gəlir» «Kateqoriya *» select: Gəlir categories except «Məhsul satışı» + «+ Yeni gəlir kateqoriyası…» → `fincat` with Tip Gəlir; save picks the new one                           | P:5765, P:15524-15526, P:16575                           | to build | AN-new-RC7-3 (app: IncomeDrawer.tsx:601-608 disabled option)                                                                            |
| D-10 | `fincat` from the Gəlir drawer lets Tip change; a Xərc row is then written and the drawer select holds a value outside its list                                                                        | P:15526, P:16572-16575                                   | to build | RCQ-RC7-7                                                                                                                               |
| D-11 | Sales «Satış növü» Yerli / İxrac (no channel picker, no «Yeni satış kanalı»)                                                                                                                           | P:5842, P:15632-15635                                    | built    | src/features/finance/components/IncomeDrawer.tsx:790                                                                                    |
| D-12 | «Bütün bağlar» (drawer «Bağ» f1): quick add writes a farm-less row seen in every orchard; full form refuses «Əvvəl bağ seçin — …»                                                                      | P:15484-15486, P:7574, P:16523                           | to build | RCQ-RC7-6                                                                                                                               |
| D-13 | A finance write role with registry read only (Mühasib) adds categories from the drawers (gate is per current module)                                                                                   | P:7579-7584                                              | api-need | AN-new-RC7-5, RCQ-RC7-8                                                                                                                 |
| D-14 | A switched-off category leaves every picker of the orchard (Kommunal off → not in the Məsrəf list)                                                                                                     | P:8146                                                   | built    | src/features/finance/components/ExpenseDrawer.tsx:183 (list from `/finance/categories`; `active` filter is the backend's, AN-new-RC7-1) |
| D-15 | Inline add inputs «yeni kateqoriya adı» + «Əlavə et» (`xcCatIsNew`, `srCatIsNew`, `giChanIsNew`): never shown (`mkSel` drops `__new`)                                                                  | P:5928, P:15757, P:15858, P:15685, P:15759, P:15860      | n-a      | dead: the pickers get the list without `__new` (P:15759, P:15860) and no code path sets `cat` / `channel` to `__new`                    |
| D-16 | Channel handlers `onChannel`, `giChannelOpts`, `addGiChan`: defined, not in the markup                                                                                                                 | P:15677, P:15684-15687                                   | n-a      | grep: only P:16796 / P:16932 export them                                                                                                |

Rows: 13 T, 13 M, 6 X, 16 D = 48.

## Behaviour table

| row  | input / action                                                        | prototype result                                                                                              | P:line                          |
| ---- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| B-1  | Tab open, Quba Bağı                                                   | 19 rows (16 base + Yanacaq, QA-Sığorta, dwawd), no «QA-Yerli Kanal»; «Reyestr · 19 qeyd»                      | P:9767, live                    |
| B-2  | Chip «Gəlir» / «Xərc» / «Sərmayə»                                     | 3 / 10 / 6 rows; that chip on                                                                                 | P:9769-9771, live               |
| B-3  | Same chip twice                                                       | filter cleared, 19 rows, «Hamısı» on                                                                          | P:9769, live                    |
| B-4  | Orchard with no user rows (none in the owner data; base demo not run) | 16 rows; chips 16 / 2 / 8 / 6 (from the rule)                                                                 | P:9766-9768 (not verified live) |
| B-5  | Add: name «», «S», « S »                                              | save grey, not-allowed; click does nothing                                                                    | P:16430, P:16436, live          |
| B-6  | Add: «Sı», « Sı », «12»                                               | save green; «Sı» saved trimmed                                                                                | P:16424, P:16436, live          |
| B-7  | Add Xərc «əmək» / «E M E K» / «Yanacaq»                               | toast ««{typed}» (Xərc) artıq var.», modal open, nothing written                                              | P:16573, live                   |
| B-8  | Add Gəlir «Əmək» (name of a Xərc system row)                          | created; row shows «sistem qeydi — söndürülmür» (lock by name) and «Redaktə et»                               | P:16573, P:9744, live           |
| B-9  | Add, focus + Tab without typing                                       | focus stays on the page button; Tab goes to the chips behind the overlay; nothing changes                     | live                            |
| B-10 | Add / edit / detail: Escape, click outside                            | modal stays open                                                                                              | P:4228, live                    |
| B-11 | Add: double click «Əlavə et»                                          | one row (the first click closes the modal)                                                                    | P:16574, live                   |
| B-12 | Edit Xərc same name, save                                             | toast «{name} yeniləndi», nothing changes                                                                     | P:16495-16496, live             |
| B-13 | Edit Xərc rename onto an existing Xərc name («kommunal»)              | saved; two rows Kommunal + kommunal                                                                           | P:16495-16496, live             |
| B-14 | Edit Gəlir «dwawd» → «dwawd2», save                                   | modal closes, no toast, no change                                                                             | P:16520, live                   |
| B-15 | Edit: empty name                                                      | «Yadda saxla» grey                                                                                            | P:16430, live                   |
| B-16 | Switch off Kommunal, then add «Kommunal» Xərc                         | toast «Kommunal — deaktiv edildi»; add writes a second (off) row; picker lacks Kommunal                       | P:9739, P:8146, live            |
| B-17 | Delete a used user row (Yanacaq)                                      | amber «Bu qeydlə bağlı 6 maliyyə/məhsul qeydi var …» (detail says 3 qeyd); «Sil» stays red                    | P:9701, P:9911, live            |
| B-18 | Delete an unused user row, confirm                                    | toast «{name} silindi», chip counts drop                                                                      | P:9666-9667, live               |
| B-19 | Sahib                                                                 | switch, «Redaktə et», header button                                                                           | P:9746-9756, live               |
| B-20 | Mühasib (`reyestr` 1), Baxış                                          | read-only banner, two columns, no button, detail without buttons                                              | P:9756, live                    |
| B-21 | «Bütün bağlar», header button                                         | error toast «… hər bağın öz kataloqu var).», no modal; switches and edit still shown (app: view only, OQ-2 c) | P:16626, live                   |
| B-22 | 390                                                                   | cards 340×88, chips wrap at y 247; modals 350 wide, padding 0 24px                                            | live                            |
| B-23 | Failed list read                                                      | prototype has no request (local state)                                                                        | n-a: app error state, frame RC1 |
| B-24 | Məsrəf picker, query «Sı»                                             | «QA-Sığorta» + «+ «Sı» — yeni kateqoriya kimi əlavə et»                                                       | P:7774-7776, live               |
| B-25 | Query «kommunal» / «KOMMUNAL»                                         | «Kommunal», no add row (exact by fold)                                                                        | P:7774-7775, live               |
| B-26 | Query «Kommunal.» + quick add                                         | no write, no toast, field «Kommunal.»                                                                         | P:15485-15487, live             |
| B-27 | Quick add «QA-Tez kat»                                                | row written to the active orchard, toast «Yadda saxlanıldı», field set, drawer open                           | P:15484-15487, live             |
| B-28 | Full form: «», «A», « A » / «Ab»                                      | grey / green                                                                                                  | P:16430, live                   |
| B-29 | Full form duplicate «kommunal»                                        | toast ««Kommunal» artıq var — mövcud kateqoriya seçildi.», field «Kommunal», modal closed                     | P:16533-16535, live             |
| B-30 | Full form «Ləğv et»                                                   | modal closed, field unchanged                                                                                 | P:16433, live                   |
| B-31 | «Bütün bağlar» drawer quick add                                       | farm-less row, visible in every orchard                                                                       | P:15484-15486, P:7574, live     |
| B-32 | «Bütün bağlar» drawer full form save                                  | error toast «Əvvəl bağ seçin — …», modal open                                                                 | P:16523, live                   |
| B-33 | Gəlir drawer `fincat`, dup «xidmət»                                   | toast ««xidmət» (Gəlir) artıq var.», modal open                                                               | P:16573, live                   |
| B-34 | Gəlir drawer `fincat`, Tip → Xərc, save                               | Xərc row written; drawer select shows «— seçin» with a hidden value                                           | P:16572-16575, live             |
| B-35 | Mühasib, Məsrəf drawer quick / full add                               | both write registry rows                                                                                      | P:7579-7584, live               |
| B-36 | Request busy: save / quick add clicked twice fast                     | prototype local; app: disabled + spinner + in-flight guard (owner rule 2026-11-09)                            | memory `request-buttons-busy`   |

## Readers (app, grep 2026-11-18)

| reader                       | file:line                                                                                                                                                                      | reads                                                                                                 | what a new / renamed / off / deleted category must change (prototype)                                                                                                                                        | app mock today                                                                                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Category list API            | `src/features/finance/api/financeApi.ts:588-596`, schema `src/features/finance/schemas.ts:1165-1170`, hook `api/useFinanceQueries.ts:356-363`, key `api/financeApi.ts:161-162` | `GET /v1/finance/categories?farmId&kind` → `{id, farmId, name}` only                                  | new: appears in the pickers of that orchard (P:8146); off: leaves them; rename: shows the new name; no `tip`, `active`, `systemKey`, `isUser` today                                                          | `src/mocks/handlers/finance.ts:4434-4449` over `src/mocks/finance.ts:13-40`: per farm 10 EXPENSE (incl. Yanacaq, Aylıq maaş), 6 CAPEX (short names «Torpaq işləri», «Texnika», «Tikili»), 2 INCOME («Xidmət / Digər gəlir»), 3 CHANNEL, 1 SYSTEM |
| Məsrəf drawer                | `components/ExpenseDrawer.tsx:183`, `:201`, `:313`, `:562-582`                                                                                                                 | kind EXPENSE                                                                                          | quick / full add (D-3 .. D-7); query must refetch after a create                                                                                                                                             | add row disabled «Tezliklə»                                                                                                                                                                                                                      |
| Sərmayə drawer               | `components/CapexDrawer.tsx:80`, `:128`, `:357-375`                                                                                                                            | kind CAPEX                                                                                            | same with `srcat`                                                                                                                                                                                            | same                                                                                                                                                                                                                                             |
| Gəlir drawer                 | `components/IncomeDrawer.tsx:189`, `:586-609`, `:790-806`                                                                                                                      | kind OTHER_INCOME (Gəlir without «Məhsul satışı», P:15524)                                            | `fincat` with Tip Gəlir (D-9)                                                                                                                                                                                | option disabled                                                                                                                                                                                                                                  |
| Məsrəf list filter           | `components/ExpenseView.tsx:32`, `:50-57`, `components/RecordFilterBar.tsx:13-14`, `:68-70`                                                                                    | registry EXPENSE names (one option per name, id list, AN-93)                                          | prototype filter lists the categories present in the records (Finance Expenses map §5, P:9127-9137), not the registry; a renamed category merges via the alias (P:8184-8195)                                 | registry list                                                                                                                                                                                                                                    |
| Sərmayə list filter          | `components/CapexView.tsx:50`, `:145-146`                                                                                                                                      | `capex-summary.categories` (AN-120)                                                                   | same as above (Investment map §3, P:10918-10919)                                                                                                                                                             | backend summary                                                                                                                                                                                                                                  |
| Rows showing a category name | `components/ExpenseTable.tsx:131-132`, `CapexView.tsx:145-146`, `IncomeCards.tsx:246`, `ExpenseDetailDialog.tsx:48`                                                            | `categoryName` joined by the backend (AN-93)                                                          | rename: old records read under the new name (P:8184-8195, the edit note P:4255); delete: records keep the old name                                                                                           | mock joins by id (`handlers/finance.ts:132`, `:278`, `:1481`)                                                                                                                                                                                    |
| Maya «PUL HARA GEDİB»        | `components/MayaExplain.tsx:85-87`, `schemas.ts:1155-1163`                                                                                                                     | `GET /v1/finance/maya/categories` (expense category, «Material sərfi» …)                              | derived from records; a rename merges under the new name                                                                                                                                                     | backend (AN-124)                                                                                                                                                                                                                                 |
| Auto-written records         | mock `handlers/finance.ts:472`, `:1687-1690`, `:1735`, `:2311`, `:4859`                                                                                                        | ids `fc-{farm}-labour`, `-orchard-planting-labour`, `-material-purchase`, `-crop-sales`, `-logistics` | prototype writes by NAME: Əmək (P:12066, P:15199), Material alışı (P:8231), Qablaşdırma (P:11691, P:15722), Logistika (P:12437, P:16223), Yanacaq (P:11351); only Əmək and Bağ salınma … are locked (P:9744) | by id, so a rename / off does not break them                                                                                                                                                                                                     |
| `systemKey`                  | `src/features/field-work/schemas.ts:32-39` (task types only)                                                                                                                   | AN-136                                                                                                | finance categories have no `systemKey` in the app yet                                                                                                                                                        | -                                                                                                                                                                                                                                                |
| Not readers                  | `PaymentDialog.tsx:78`, `:177` (`categoryId` = day-labour crew category), Ziyan `schemas.ts:140-151` (write-off category enum), `exports/api/exportsApi.ts:36` (Ziyan filters) | -                                                                                                     | -                                                                                                                                                                                                            | -                                                                                                                                                                                                                                                |

## Mock seed needs

1. Base rows per orchard with the 16 prototype names and tips (P:7130-7134): rename the mock «Torpaq işləri» →
   «Torpaq işləri (hamarlama, yol)», «Texnika» → «Texnika (traktor, çiləyici…)», «Tikili» → «Tikili (anbar, hasar…)»,
   «Xidmət / Digər gəlir» → «Xidmət» (ids stay, so records keep pointing at them); RCQ-RC7-10 for «Yanacaq» and
   «Aylıq maaş» (not prototype base rows; «Aylıq maaş» `monthly-salary` has no reader in `src/` by grep).
2. Per row `tip` (INCOME / EXPENSE / CAPEX / CHANNEL / SYSTEM), `active`, `isUser`, `systemKey` (LABOUR,
   ORCHARD_PLANTING_LABOUR), the switch per orchard.
3. User rows like the owner data: f1 Yanacaq, QA-Sığorta (Xərc), dwawd (Gəlir), a Kanal row (hidden); another orchard
   with its own rows incl. a Gəlir row named «Əmək»; one switched-off row.
4. Usage per category (detail «Qeydlər» count and sum, delete count): at least one used row (prototype Əmək «41 qeyd ·
   9 952 ₼», Yanacaq «3 qeyd · 1 090 ₼») and one unused user row.
5. Create / rename / delete / toggle handlers with the duplicate rule (AN-11) and the error answers RCQ-RC7-4 picks.

## Proposed API needs (text for `docs/API_NEEDS.md`, not added)

- AN-new-RC7-1: `GET /v1/finance/categories?farmId&kind&includeInactive` rows `{id, farmId|null, name, kind (INCOME ·
EXPENSE · CAPEX · CHANNEL · SYSTEM), isUser, active, systemKey|null}`, base rows first in seed order then user rows
  in creation order; without `farmId` («Bütün bağlar») merged by name + kind; pickers ask active only.
- AN-new-RC7-2: usage per category: `{recordCount, amount}` of live records of that orchard and kind (detail), and the
  delete impact count; one scope for both (RCQ-RC7-9).
- AN-new-RC7-3: `POST /v1/finance/categories {farmId, kind, name}` → the row, or 409 with the existing row when the
  name equals one of that orchard and kind (normalised: case, diacritics, ə/e, ı/i, spaces and punctuation, P:7747),
  so the drawers can pick the existing one; 403 for roles without write.
- AN-new-RC7-4: `PATCH /v1/finance/categories/{id} {name}` (all user kinds incl. INCOME), rename recorded so reports
  merge old and new names (P:8184-8195); `DELETE` of a user row; toggle `active` per orchard; system rows refuse both.
- AN-new-RC7-5: which roles may create a finance category from a finance drawer (finance write vs registry write).
- AN-new-RC7-6: the backend's base category seed per new orchard (names and kinds) and the auto-written category of
  each automatic record (fuel, packaging, logistics, material purchase, wages) by id, not by name.

## Open questions (for the group question file; defaults a)

- RCQ-RC7-1 Gəlir edit. Prototype: the edit of a Gəlir user row opens «Redaktə — maliyyə kateqoriyası» with Ad
  (P:16398), but the save has no `fincat` edit branch and falls through to close (P:16520); live «dwawd» → «dwawd2»:
  closed, no toast, no change. (a) rename Gəlir rows like Xərc / Sərmayə (toast «{new} yeniləndi», alias) - the form is
  shown, so a silent no-op is a prototype bug; (b) copy the no-op; (c) hide «Redaktə et» on Gəlir rows.
- RCQ-RC7-2 System rows. Prototype locks by name only (P:9744): a user Gəlir row «Əmək» (QA-SEZON, live) is locked
  too; auto flows also write Material alışı, Qablaşdırma, Logistika, Yanacaq by name (P:8231, P:11691, P:12437,
  P:11351) and these can be switched off. (a) lock only rows with `systemKey` LABOUR / ORCHARD_PLANTING_LABOUR
  (AN-136), user rows never; (b) lock by name as the prototype; (c) also lock the other auto-written categories.
- RCQ-RC7-3 Kanal. Prototype hides tip Kanal in the tab (P:9767) and has no channel picker since 06.10 «12.A»
  (P:15632, live: sale mode shows «Satış növü» Yerli / İxrac only); the `chan` form (P:16350) is unreachable. (a) keep
  Kanal hidden, no `chan` form, mock CHANNEL rows stay out of the tab; (b) show Kanal rows with the `chan` form and the
  export checkbox.
- RCQ-RC7-4 Duplicates the prototype lets through. Rename onto an existing name of the same tip (live: Kommunal +
  kommunal) and create of a name that is switched off (live: second off «Kommunal»). (a) backend refuses both: rename →
  error toast «« {other}» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).» as
  materials (P:16452), create of an off name → «««{name}» artıq var (söndürülübsə açarla yandırın).» as loss reasons
  (P:16566); (b) copy the prototype.
- RCQ-RC7-5 Quick add of an existing name in another spelling. Prototype: «Kommunal.» → nothing written, no toast,
  the typed text stays in the field (P:15485-15487, live), so the record would carry a name the registry lacks. (a) pick
  the existing category with toast ««{existing}» artıq var — mövcud kateqoriya seçildi.» as the full form (P:16533);
  (b) copy.
- RCQ-RC7-6 Drawer adds in «Bütün bağlar». Prototype: quick add writes a farm-less row seen in every orchard (live
  «QA-Hamı kat» in «Test»), the full form refuses («Əvvəl bağ seçin …», P:16523). The app opens finance drawers in
  «Bütün bağlar» (`FinanceView.tsx:244` has no farm condition; not verified live). (a) both write to the drawer's
  «Bağ» orchard (as the party quick add `_addParty(…, farm0)`, P:15489-15490); (b) both refuse with the full-form toast;
  (c) copy.
- RCQ-RC7-7 Tip in `fincat` opened from the Gəlir drawer. Prototype: preset Gəlir but changeable; Xərc writes a Xərc
  row and leaves a value outside the select (live G4). (a) Tip fixed to Gəlir there (no Tip field); (b) copy.
- RCQ-RC7-8 Drawer add by a role without registry write. Prototype: Mühasib (Reyestr 1, Maliyyə write) creates
  categories from the Məsrəf drawer (quick and full, live M1-M3), the write gate is per current module (P:7579-7584).
  (a) allowed for finance writers, the backend authorises (AN-new-RC7-5); (b) add rows hidden without registry write.
- RCQ-RC7-9 One usage number. Detail counts this orchard's records of that kind (P:9911-9912: Yanacaq 3), the delete
  dialog counts records of every orchard and kind by name plus products (P:9701: Yanacaq 6). (a) backend gives one
  count, this orchard and kind (+ products of that category), used by both; (b) copy both formulas.
- RCQ-RC7-10 Mock / seed names. App mock: shortened Sərmayə names, «Xidmət / Digər gəlir», base «Yanacaq» and «Aylıq
  maaş» in every orchard; prototype: 16 base rows (P:7130-7134), Yanacaq only as an f1 user row, written by the fuel
  purchase (P:11351). (a) mock = the 16 prototype names; Yanacaq a base EXPENSE row (the fuel flow writes it, AN-new-RC7-6);
  drop «Aylıq maaş» (no reader); (b) mock as it is.

## Build (2026-11-18, commits e7a4c96, 5ecc0de, 83c4c57, d40ff63)

Built on the «Tövsiyəm» of Q261 .. Q270 (all a; answers pending) and the backend vault where it answers (Q264: one
name per orchard across the tips, `3.10-registry.md:93`; Q268: rights `:60`; Q270 / Q281: «Aylıq maaş» kept hidden,
`:33`). The proposed AN-new-RC7-1 .. 6 are AN-239 .. AN-244 in `docs/API_NEEDS.md`. Status per row (the element table
above keeps the step-1 status; this list is the build status):

| rows                    | status                                        | ref                                                                                                                                                                                                                                     |
| ----------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1                     | built                                         | `src/shared/config/routes.ts` `CATALOG_TABS`, `RegistrySectionSelect.tsx` `PHONE_LAST`                                                                                                                                                  |
| T-2, T-5, T-10, T-13    | built (frame RC1)                             | `src/features/registry/catalogTabs.ts` `finCategoriesTab`; rights by the vault (`permissions.ts`): the Accountant writes and deletes, the Manager writes without «Sil» (Q268 a source answer; the prototype's Mühasib reads only, B-20) |
| T-3, T-4                | built (Q270, Q263, built on recommendation a) | `src/mocks/finance.ts` seed, AN-239 / AN-244                                                                                                                                                                                            |
| T-6, T-7                | built                                         | `src/features/registry/components/FinCategoryChips.tsx`                                                                                                                                                                                 |
| T-8                     | built (Q262, built on recommendation a)       | `finCategoriesTab.lockedStatus`, AN-239 `statusLocked`                                                                                                                                                                                  |
| T-9, T-12               | built (frame RC1, Q273 a)                     | AN-241 switch, AN-239 merge                                                                                                                                                                                                             |
| T-11                    | built                                         | `CatalogList.tsx` card line adds the lock text (d40ff63)                                                                                                                                                                                |
| M-1, M-2, M-5           | built                                         | `FinCategoryFormDialog.tsx`; the audit text of M-5 not mocked (AN-240)                                                                                                                                                                  |
| M-3, M-4                | built (Q264 a, source answer vault :93)       | AN-240: any tip refuses; the field error names the existing tip (Q215 a frame); the backend answers 422 rule `3.10.5-unique`, not 409 (`PLAN-registry.md:30`): to change                                                                |
| M-6, M-7, M-9           | built                                         | `FinCategoryFormDialog.tsx` drawer mode and per-tip titles                                                                                                                                                                              |
| M-10                    | built (Q261, built on recommendation a)       | AN-241 rename of a Gəlir row                                                                                                                                                                                                            |
| M-11, M-12              | built (Q264 a, source answer)                 | AN-240 / AN-241 refuse                                                                                                                                                                                                                  |
| M-8, X-6, D-15, D-16    | n-a                                           | as above                                                                                                                                                                                                                                |
| M-13                    | frame                                         | the app closes on Escape / outside (RC1 I-29, owner OQ-18 / OQ-24)                                                                                                                                                                      |
| X-1, X-2                | built (Q269, built on recommendation a)       | `FinCategoryDetail.tsx`, AN-243                                                                                                                                                                                                         |
| X-3, X-5                | built (frame RC1)                             |                                                                                                                                                                                                                                         |
| X-4                     | built (Q282, built on recommendation a)       | a used row is blocked, an unused one «sərbəst silinir» (AN-241). (Q282, source answer b: B3 `OWNER-QERARLAR.md:482`, `sources/wiki/log.md:2334` «kateqoriya=maliyyə qeydləri» — used → warning, soft delete: to change)                 |
| D-1, D-2, D-11, D-14    | built                                         | as above; D-14 the pickers list active rows only (AN-239)                                                                                                                                                                               |
| D-3, D-4, D-6, D-7, D-8 | built                                         | `useQuickFinCategory.ts`, `ExpenseDrawer.tsx`, `CapexDrawer.tsx`                                                                                                                                                                        |
| D-5                     | built (Q265, built on recommendation a)       | `useQuickFinCategory.ts`                                                                                                                                                                                                                |
| D-9                     | built (Q267, built on recommendation a)       | `IncomeDrawer.tsx` `NEW_CATEGORY`: `fincat` with the tip fixed, 420 card                                                                                                                                                                |
| D-10                    | n-a (Q267 a)                                  | the tip cannot change there                                                                                                                                                                                                             |
| D-12                    | built (Q266, built on recommendation a)       | the drawer's orchard; not live-checked in «Bütün bağlar»                                                                                                                                                                                |
| D-13                    | built (Q268 a, source answer)                 | AN-242                                                                                                                                                                                                                                  |

Tests (seen red first, then green): `src/test/registryCatalogRc7.test.tsx` (12, backend), `registryCatalogRc7Tab.test
.tsx` (12, tab; T-11 added after the live run, red first), `registryCatalogRc7Drawers.test.tsx` (8, drawers; B-25 was
green before: the exact-match rule existed). Own live run: `rc7-app.mjs` parts `tab`, `add`, `forms` at 1280 / 390
(`out/rc7-app-{1280,390}-*`). Equal to the prototype: chip strip (positions, colours, sizes), headers style, row count,
system cell, switch, pencil, chip filtering (1280 and 390), the `fincat` card 880×343 and its fields 812×42 / 812×44, the
save gate, the `xcat` / `srcat` cards 420×266 at 430,317 (390: 350×260), placeholders, the Məsrəf «Sı» quick row.
Remaining differences, with reasons: header «ƏMƏLİYYATLAR» and the dotted «İ» of the uppercase headers (frame RC1);
chip radius computed 3.3e7px vs 999px (same look, `rounded-full`); modal body padding (frame Modal); the duplicate as a
field error, not a toast (Q215 a frame); Escape / outside click close (frame, OQ-18 / OQ-24); phone card 340×90 vs
340×88 (frame RC1 card, not investigated); the Gəlir drawer `fincat` 420×266 without Tip vs 880×343 (Q267 a). Not
measured live on the app side: detail, delete, switch, roles and «Bütün bağlar» parts (tests only).

## Not this group (evidence)

- D-7 «Texnika» picker «+ Yeni texnika əlavə et…» (`docs/AUDIT_2026-11-03.md:342`, P:15798, P:16800; live xc5 drawer
  text lists it): app `ExpenseDrawer.tsx:907-927` lists this farm's machines only; Texnika module, not part 1.
- D-9 «+ Yeni işçi əlavə et… (tam forma)» (`docs/AUDIT_2026-11-03.md:456`, P:16164) and F-15 «İşçi əlavə et»
  (`:337`, P:1760, P:4087, P:12054): worker / staff form, app `SalaryDialog.tsx:310-318` `<ComingSoon>`; İşçilər is
  AR-02 part 2 (`task_plan.md:669-671`).

## Not verified live

- B-4 (an orchard with no user rows): the owner data has none; counts from the rule only.
- The app's drawers in «Bütün bağlar» (code read only: `FinanceView.tsx:244`).
- G5 toast: the stack already held an identical «Yadda saxlanıldı», so a new one could not be told apart.
- The `chan` form geometry (unreachable without editing prototype state).
- Toast lifetime and the delete of a base row (base rows have no delete in the prototype).

## RCV vault conformance (2026-11-19, task_plan Step 3b)

Rows whose answer changed with the vault check (`784ce74`); tests named, live `scripts/parity/s3-rc/out/rcv-live-*.txt`.

- M-3, M-4: a clash is 422 rule `3.10.5-unique` (the backend's code, no longer 409): built (RC7 M-3, M-4; RCV U-1, U-2).
- X-4: a used row warns «Bu qeydlə bağlı {n} maliyyə/məhsul qeydi var …» and is soft-deleted; records keep its name (Məsrəf detail title): built (Q282 b; RCV D-5).
