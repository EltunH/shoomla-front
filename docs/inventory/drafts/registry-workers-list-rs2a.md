# Inventory: registry «Günəmuzd kateqoriyaları» (`workers`) - list, detail, status switch, delete, roles, «Bütün bağlar», phone (group RS, slice RS2a, audit AR-02 part 2)

Status: draft
Scope: group RS (registry part 2), slice RS2a: the day-labour category tab «Reyestr › Günəmuzd kateqoriyaları» for audit
AR-02 (`docs/AUDIT_2026-11-03.md:170`): sub-nav item, banner, columns and cells, base rows per orchard, status switch,
action cell, detail with «Əlaqəli qeydlər — canlı», delete impact (work lines, wage balance), roles, «Bütün bağlar»,
phone cards. The form (create, edit, base edit, pay schedule, duplicates, Növ, the plan drawer full form) is slice
RS2b (`docs/inventory/drafts/registry-workers-form-rs2b.md`); split because the tab has 45 element rows. The shared
catalogue frame (list card, search, sort, switch, detail / delete / add-edit frames, roles, «Bütün bağlar» banner and
create toast) is group RC slice RC1 (`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`): rows here say
«frame: RC1» and list only what this tab adds or changes. The sub-nav head «İşçilər» (staff + workers) is shared with
slice RS1a.
Prototype: P:2700-2705 (banner), P:7121-7123 (base rows), P:7634-7636 (`regOff`, leaver rule), P:7645 (`_catTab`),
P:7808-7809 (`_payCatLbl`), P:8161-8171 (`_wkRates`, `_wkCell`, `regWorkers`, `_rawRegWorkersAll`, base rows only on f1
or where used), P:8613-8614 (sub-nav), P:9413 (import config `workers`), P:9663 (delete), P:9681-9690 (delete impact),
P:9737-9740 (switch key), P:9756 (columns), P:9775 (rows), P:9891-9899 (detail), P:9921-9924 (detail buttons, base
hint), P:10048-10049 (status + action cells), P:10066-10068 (phone cards), P:16626 (header «+» in «Bütün bağlar»),
P:16758 (primary label «Yeni kateqoriya»); readers P:13995-14001 (crew picker), P:7799-7828 (pay due dates).
Every P:line above was re-read in the 2026-11-03 file on 2026-11-18.
Map: `wiki/prototype/Registry Catalog 2 Logic.md` §2 (`:82-137`), «Live checks» (`:188-206`), backend (`:208-216`);
frame `wiki/prototype/Registry Logic.md` §1-§7, `wiki/prototype/Registry Catalog Logic.md` §1.
Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS, repo `CLAUDE.md` «Group run order»)
API: AN-202 (catalogue list contract), AN-204 (delete impact shape), AN-205 (usage shape), AN-206 (duplicate rule),
AN-207 (catalogue write permission), AN-209 (catalogue audit), AN-136 (`systemKey`, `active`), AN-103 (wage due dates
from the category pay schedule), AN-58 (crew line total), AN-4 (party delete impact with balance); proposed
AN-new-RS2-1 .. AN-new-RS2-7 (section «Proposed API needs» of RS2b, shared by both RS2 drafts; not filed in
`docs/API_NEEDS.md` yet).

Draft convention (as the RC drafts at step 1, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line` (a shared part the slice reuses unchanged); every other row is `api-need` with the proposed AN it needs,
and the column `plan` says what the slice does (build / reuse / extend). The guard reads the first five columns only;
refs are re-read after the build.

## Live runs (2026-11-18)

Prototype `http://127.0.0.1:8090/agri%20FMS.dc.html`, owner export `agri-data-2026-11-03.json`, Sahib on Quba Bağı
unless named, a throw-away browser context per run. Script `scripts/parity/s3-rs/rs2-proto.mjs [width] [part]` (helpers
`scripts/parity/s3-rs/rs-h.mjs`), parts list, detail, add, edit, delete, switch, allfarms, roles, phone. Outputs
`scripts/parity/s3-rs/out/rs2-proto-1280-{list,detail,add,edit,delete,switch,allfarms,roles}.txt`,
`rs2-proto-390-phone.txt`.

### Prototype, observed (live)

- W-1 Quba Bağı 1280 (`rs2-proto-1280-list.txt`): title «Günəmuzd kateqoriyaları», subtitle «Reyestr · 9 qeyd»; header
  «İmport» 93×34, «İxrac» 83×34 (white, `#334155`, 13px / 600, radius 9, padding 8px 14px), primary «Yeni kateqoriya»
  147×34 `#16a34a`. Banner 984×58, `#f8fafc`, border `#eef2f6`, radius 10, padding 10px 13px, margin-bottom 12, gap 8,
  text 12px `#64748b` line 18px, bold «Günəmuzd briqada mənbələri» and «İşçilər» 700 (same colour), verbatim P:2703.
- W-2 Columns «KATEQORIYA · ÖDƏNIŞ TIPI · KIŞI · QADIN · ÖDƏNIŞ QRAFIKI · STATUS · ''», 11.5px / 600 `#94a3b8`, upper case,
  letter-spacing .46px, padding 12px 20px, pointer (the empty one auto). Row 59 high; first cell 13px / 600 `#0f172a`
  pointer, others 13px / 400 `#475569` pointer, padding 13px 20px. Every text cell opens the detail (the «Kişi» cell
  click opened it, `rs2-proto-1280-detail.txt`).
- W-3 Quba rows: base Həmyəlidən gələnlər · Günəmuzd · 25 ₼/gün · 20 ₼/gün · ümumi; Qonaqkənddən 25 / 20; Göylərdən 30 /
  25; Alətli işçi · Ayrı qiymət · 35 / 30 (the owner data overrides every base rate pair: `userRegWorkerEdits`); user
  Dəvəçidən gələnlər 25 / 20, T44 Dəstə 25 / 18, Budama ustası 35 / 30, Yığım fəhləsi 25 / 25, Sefeviler 25 / 20 «hər 5
  gündən bir · 02.10.2026-dən». Every row (base too): switch 40×22 radius 11 `#16a34a` title «Aktivdir» + one pencil
  32×32 (border `#e2e8f0`, radius 7, `pencil`, «Redaktə et»); no trash in the row.
- W-4 Other orchards: Şamaxı Bağı «Reyestr · 0 qeyd», header row only, no text (the base rows are not shown there: not f1
  and never used); QA-SEZON 7 user rows (QA-S Dəvəçi briqadası … QA-S Budamaçılar; «QA-S Mənfi» 10 ₼/gün · «kişi
  qiyməti»; «28.5 ₼/gün» raw decimal point); QA-Bağ 1 row «QA-Fəhlə».
- W-5 Detail (`rs2-proto-1280-detail.txt`): z 80, base 880×396 at 200,252, user 880×417; title 17px / 700; keys 12px /
  600 `#64748b`; values 13px `#334155` line 19.5px; caption «ƏLAQƏLI QEYDLƏR — CANLI» 10.5px / 700 `#94a3b8`. Base
  Göylərdən: «Ödəniş tipi Günəmuzd · Qiymət — kişi 30 ₼/gün · Qiymət — qadın kişi qiyməti işlədilir · Mənbə baza qeydi ·
  İş qeydləri qeyd yoxdur · Balans 0 ₼» + hint «Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə
  bağlıdır; deaktiv üçün cədvəldəki status açarı.» (11.5px `#94a3b8` line 17.25px), only the ×; Həmyəlidən gələnlər «9
  qeyd» and the table's «20 ₼/gün» shows as «kişi qiyməti işlədilir». User Dəvəçidən gələnlər «20 ₼/gün · istifadəçi
  əlavəsi · 1 qeyd · 0 ₼», «Sil» 70×36 (white, `#dc2626`, border `#fecaca`) and «Redaktə et» 120×36 `#16a34a`; its
  «Redaktə et» opens the edit with «Yadda saxla» and «Ləğv et» only (no «Sil»). QA-SEZON: «QA-S Yığımçılar» 7 qeyd,
  «QA-S Budamaçılar» 3, «QA-S Dəvəçi briqadası» 3, «QA-S Quba kəndi» 1. Every «Balans» in the owner data is «0 ₼» (no
  category has a wage balance). Escape and a click outside keep it open.
- W-6 Switch (`rs2-proto-1280-switch.txt`): Sefeviler off → row opacity .5, switch `#cbd5e1` title «Deaktivdir —
  seçimlərdə görünmür», toast «Sefeviler — deaktiv edildi» (✓), audit «Reyestr · deaktiv edildi · Günəmuzd
  kateqoriyaları: Sefeviler · Quba Bağı», key `workers|Sefeviler|f1`; on → «Sefeviler — aktivləşdirildi»; double click →
  both toasts and audits, ends active. Base «Göylərdən» off → key `workers|Göylərdən|f1`, dimmed. No confirm.
- W-7 Crew picker (plan drawer, «Yeni iş qeydi», `rs2-proto-1280-switch.txt`) with «Göylərdən» off: «Həmyəlidən
  gələnlər, Qonaqkənddən, Alətli işçi, Dəvəçidən gələnlər, T44 Dəstə, Budama ustası, Yığım fəhləsi, Sefeviler, Bəxtiyar
  Vahabzadə, Elnur Məmmədov, Mirzə Hüseynli, + Yeni işçi/kateqoriya əlavə et… (tam forma)»: the off category is gone,
  and the named staff of the orchard share the list (P:8170).
- W-8 Delete (`rs2-proto-1280-delete.txt`): the action cell of a user row is the pencil only; «Sil» is in its edit modal
  (45×39, white, `#dc2626`, border `#fecaca`) and in the detail. «Silinsin?» z 85: free 880×255 «QA-RS2 Sil — Günəmuzd
  kateqoriyaları siyahısından silinəcək.» + «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.»; warn 880×278
  «Dəvəçidən gələnlər … Bu qeydlə bağlı 1 iş qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).»
  («Sil» `#dc2626`); QA-SEZON «QA-S Yığımçılar» 7, «QA-S Budamaçılar» 3, «QA-S Dəvəçi briqadası» 3, «QA-S Quba kəndi» 1.
  Escape keeps the ask. Double click on «Sil» of the free row: one delete, toast «QA-RS2 Sil silindi», audit «Reyestr ·
  silindi · işçi kateqoriyası: QA-RS2 Sil · Quba Bağı · surət — kişi 20 ₼/gün», and the second click opened the detail
  of «Alətli işçi» under the closed dialog. No blocked case is reachable (no balance in the owner data).
- W-9 «Bütün bağlar» (`rs2-proto-1280-allfarms.txt`): the all-farms banner, «Reyestr · 17 qeyd» (4 base + the user rows
  of every orchard, no orchard suffix on the name), Status and action columns stay; «Yeni kateqoriya» click → error toast
  ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var).», no
  modal; the switch works and writes the global key `workers|Sefeviler` (audit without the orchard: «Günəmuzd
  kateqoriyaları: Sefeviler»): dimmed here, still active back on Quba Bağı; the pencil opens the edit (farm note «Bu qeyd
  Quba Bağı bağına yazılacaq …») and its save writes («Sefeviler yeniləndi», rate 27 also on Quba Bağı); the «Ödəniş
  qrafiki» column shows Quba Bağı's schedule for every row (`_pFarm()||'f1'`, P:9775).
- W-10 Read-only roles (`rs2-proto-1280-roles.txt`): Mühasib (`test@agroshefa.az`, Quba) and QA-S Baxış
  (`qa-baxis@qa.az`, QA-SEZON): columns «KATEQORIYA · ÖDƏNIŞ TIPI · KIŞI · QADIN · ÖDƏNIŞ QRAFIKI» only, no primary, the
  read-only banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət
  edin.»; detail with the × only (880×396 base, 880×354 user).
- W-11 390 (`rs2-proto-390-phone.txt`): «Bölmə» select value «workers», 13 options in `registryTabs` order; 9 cards 340
  wide, 112 high (Sefeviler 127): «{name} | {Ödəniş tipi} · {kişi} · {qadın} · {qrafik} | Aktiv | Redaktə», base cards
  have «Redaktə» too, no switch on a card; primary 166×36 (padding 10px 14px); card click → detail 350×397 at 20,252
  (padding 0 24px); add 350×595, with «Həftə günləri» 350×735; base card «Redaktə» → base edit 350×641.

### App today

Code read 2026-11-18 (no app run in this slice; the lead runs the app checks):

- Registry: no «Günəmuzd kateqoriyaları» tab. `CATALOG_TABS` (`src/shared/config/routes.ts:47-53`) has products,
  varieties, tasks, units, losses; `src/pages/RegistryPage.tsx:23` redirects an unknown segment to customers; the
  sub-nav `src/app/layout/SidebarNav.tsx:33-55` has the heads «Tərəflər» and «Kataloq» only (`registry.groups`,
  `src/shared/i18n/locales/az.json:139-142`).
- Worker categories exist only as a read-only lookup: `GET /v1/worker-categories?farmId` (`src/mocks/handlers/fieldWork.ts:1012-1020`,
  rates masked for roles without money read, `src/mocks/session.ts:72`), schema `workerCategorySchema`
  (`src/features/field-work/schemas.ts:48-56`: id, farmId, name, kind DAILY / MONTHLY, rate, rateFemale (qepik), active):
  no schedule, no source / systemKey, no usage, no balance. Seed `src/mocks/fieldWork.ts:110-127`: the 4 base names on
  every mock orchard (`FARMS`), rates 25 / 25 / 30 / 35 ₼, rateFemale only on Həmyəlidən (20 ₼); no user category.
- Reusable frame (group RC): `CatalogTab` contract `src/features/registry/types.ts:129-189` (`perFarm`, `baseSwitch`,
  `baseEdit`, `statusForReaders`, `columns`, `detail`, `Form`), `src/features/registry/catalogTabs.ts` (tab objects),
  `src/features/registry/components/CatalogView.tsx:25` (header, read-only callout `:65`, all-farms banner `:66-72`),
  `CatalogList.tsx:48` (table, cards, sort, search), `CatalogActiveSwitch.tsx:15` (confirm before deactivate, owner
  rule), `CatalogDetailDialog.tsx:55` (`CatalogDetailRow` `:20`, `CatalogRelations` `:30`, base hint `:95-101`),
  `CatalogDeleteDialog.tsx:24`, `CatalogFormModal.tsx:26` («Sil» inside the edit, `:58-63`).
- Readers of worker categories (see «Readers» below): `useFieldWorkLookups.ts:22`, `:47`, `:56`, `:67`.

## Elements

| id    | element                                                                                                                                                                                      | prototype                    | status   | ref                                                         | plan                                                                                                                                                                                                                              |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WL-1  | Sub-nav: head «İşçilər» (with İşçilər, RS1a) and the item «Günəmuzd kateqoriyaları»; phone «Bölmə» option between «Materiallar» and «Maliyyə kateqoriyaları»                                 | P:8613-8614, P:2680, P:7136  | built    | src/app/layout/SidebarNav.tsx:33                            | extend: a staff group (`STAFF_TABS` beside `CATALOG_TABS`, routes.ts:47) and the select option (Q198 a, Q199 a)                                                                                                                   |
| WL-2  | Route `/registry/workers`, title «Günəmuzd kateqoriyaları», subtitle «Reyestr · {n} qeyd»                                                                                                    | P:16755-16756                | built    | src/pages/RegistryPage.tsx:23                               | extend: a `workersTab` in catalogTabs.ts rendered by CatalogView.tsx:25                                                                                                                                                           |
| WL-3  | Banner «Günəmuzd briqada mənbələri — ad yazılmır: … → İşçilər tabı.» (style W-1), every role                                                                                                 | P:2700-2705                  | api-need | AN-new-RS2-1                                                | build: `Banner` of the tab (types.ts:157), «İşçilər» a link to the staff tab (RSQ-RS2-11)                                                                                                                                         |
| WL-4  | Header «İmport» / «İxrac» (import config «Günəmuzd kateqoriyaları»: Kateqoriya adı *, Kişi ₼/gün, Qadın ₼/gün)                                                                               | P:9413, P:17125              | deferred | Q250 (pending, same as Q233: a later import slice)          | none in RS2 (Q250 a recommendation)                                                                                                                                                                                               |
| WL-5  | Columns «Kateqoriya · Ödəniş tipi · Kişi · Qadın · Ödəniş qrafiki» + Status + '' (writer); the first five for a read role                                                                    | P:9756, P:7121               | api-need | AN-new-RS2-1                                                | build: `columns` of `workersTab`; frame header cells (RC1)                                                                                                                                                                        |
| WL-6  | Rows: base categories (Quba Bağı or where used) then this orchard's user rows, in order; Şamaxı Bağı 0 rows                                                                                  | P:8161-8171, P:9775          | api-need | AN-new-RS2-1                                                | build: rows as the backend returns them (RSQ-RS2-1, maps to Q217; Q312, source answer: the backend seeds no day-labour categories, OWNER-QERARLAR.md:500, so every row is the orchard's own)                                      |
| WL-7  | «Ödəniş tipi»: base seed text («Günəmuzd», «Ayrı qiymət»), user «Günəmuzd» (or «Aylıq maaşlı» for a `monthly` row)                                                                           | P:9775, P:7122               | api-need | AN-new-RS2-1                                                | build: text from the row's pay type (RSQ-RS2-10; Q320 changed to b, source answer: no «Ayrı qiymət» value, 3.10-registry.md:28, :137)                                                                                             |
| WL-8  | «Kişi» «{n} ₼/gün» (base: override > 0 else the seed number), «—» at 0; «Qadın» rateF > 0 «{n} ₼/gün», else rate > 0 «kişi qiyməti», else «—»; amounts as stored («28.5»)                    | P:8161-8164, P:9775          | api-need | AN-new-RS2-1                                                | build: format qepik with the app money formatter (decimal comma, like every money cell)                                                                                                                                           |
| WL-9  | «Ödəniş qrafiki»: «hər {N} gündən bir[ · {DD.MM.YYYY}-dən]» / «həftə: {B., B.e, Ç.a, Ç., C.a, C., Ş.}» / «ümumi»                                                                             | P:7808-7809, P:9775          | api-need | AN-new-RS2-2                                                | build: label from the row's `schedule` (backend field)                                                                                                                                                                            |
| WL-10 | Status switch on base and user rows, toasts «{n} — deaktiv edildi» / «— aktivləşdirildi», row .5, key per orchard; off rows leave the crew picker (W-7)                                      | P:9737-9740, P:10048, P:8165 | built    | src/features/registry/components/CatalogActiveSwitch.tsx:15 | reuse (confirm before deactivate, owner rule); `baseSwitch: true`; invalidate the field-work catalogue key (AN-new-RS2-7)                                                                                                         |
| WL-11 | Action cell: one pencil on base and user rows (base edit = rates and schedule only, RS2b); «Sil» inside the user edit                                                                        | P:10049, P:9718              | built    | src/features/registry/components/CatalogFormModal.tsx:58    | reuse: `baseEdit: true` (types.ts:139), `onDelete` only for user rows (Q312-Q314 source: no base day-labour rows in the backend, the base path has no backend case)                                                               |
| WL-12 | Detail rows: Ödəniş tipi, «Qiymət — kişi» (user «{rate} ₼/gün»; base the seed text, not the override), «Qiymət — qadın» (user rateF, else «kişi qiyməti işlədilir»; base always that), Mənbə | P:9891-9895                  | api-need | AN-new-RS2-1                                                | build: `detail.Body`; values = the row's current rates (RSQ-RS2-2; Q313, source answer: per-orchard rows)                                                                                                                         |
| WL-13 | Detail «Əlaqəli qeydlər — canlı»: «İş qeydləri» «{n} qeyd» / «qeyd yoxdur» (non-cancelled lines naming it in the crew), «Balans» «{fmt}[ — veriləcək]» / «0 ₼»                               | P:9896-9899                  | api-need | AN-new-RS2-5                                                | build: `CatalogRelations` (CatalogDetailDialog.tsx:30) from `usage {entryCount, balance}`                                                                                                                                         |
| WL-14 | Detail buttons: user «Sil» + «Redaktə et» (edit without «Sil»); base: no buttons, hint «Baza qeydidir — … status açarı.»                                                                     | P:9921-9924                  | built    | src/features/registry/components/CatalogDetailDialog.tsx:95 | reuse; base detail «Redaktə et» per RSQ-RS2-3 (Q314, source answer: every backend row is a user row with «Redaktə et»)                                                                                                            |
| WL-15 | Delete impact: wage balance ≠ 0 (all orchards) → blocked «Açıq balans var: {fmt} …»; else «{n} iş qeydi» warn or free                                                                        | P:9681-9690, P:4115-4135     | api-need | AN-new-RS2-5                                                | reuse CatalogDeleteDialog.tsx:24 with the AN-204 shape + `balance`; a used category per Q276 (pending)                                                                                                                            |
| WL-16 | Delete: removes this orchard's user row, toast «{n} silindi», audit snapshot «kişi {r} ₼/gün[ · qadın {f} ₼/gün]»                                                                            | P:9663                       | api-need | AN-new-RS2-5                                                | build: DELETE user rows; audit by the backend (AN-new-RS2-6)                                                                                                                                                                      |
| WL-17 | Roles: Sahib (and any Reyestr «Tam» role) writes; Mühasib / Baxış read: 5 columns, no primary, read-only banner, detail × only; Operator / Aqronom no Registry                               | P:7864-7878, P:9746-9753     | built    | src/features/registry/components/CatalogView.tsx:65         | reuse the RC1 roles (AN-207, Q201 a); rates shown to readers (money roles), masked for Operator / Aqronom in the lookups; backend 3.10-registry.md:52: Sahib Y D S, Menecer Y D (no delete, OWNER-QERARLAR.md:670), Mühasib reads |
| WL-18 | «Bütün bağlar»: merged rows of every orchard, all-farms banner, «+» toast; switch / pencil stay and write the global key / Quba Bağı                                                         | P:9403, P:16626, P:9739      | built    | src/features/registry/components/CatalogView.tsx:66         | reuse the RC1 view-only rule (Q200, pending): text status, no actions; schedule per row's own orchard                                                                                                                             |
| WL-19 | Phone: cards «{name} \| {tip} · {kişi} · {qadın} · {qrafik} \| Aktiv/Deaktiv \| Redaktə» (base cards too), no switch                                                                         | P:10066-10068                | built    | src/features/registry/components/CatalogList.tsx:48         | reuse the RC1 cards (switch on the card per Q271, pending)                                                                                                                                                                        |

## Behaviour table (from the prototype source and the live runs; tests red first)

| row   | input / action                                       | prototype result                                                                                                              | P:line                                      |
| ----- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| BL-1  | open the tab on Quba Bağı                            | live: 9 rows, 4 base first, subtitle «9 qeyd», banner                                                                         | P:9775, P:2700-2705                         |
| BL-2  | open on Şamaxı Bağı (no categories, base never used) | live: «0 qeyd», header row only, no empty text                                                                                | P:8167-8168                                 |
| BL-3  | open on an orchard whose lines used a base name      | code: that base row is shown there (`_usedIn` from work lines and attendance)                                                 | P:8166-8168                                 |
| BL-4  | click the «Kişi» cell / any text cell                | live: detail opens                                                                                                            | P:10026-10029                               |
| BL-5  | detail Escape / outside click                        | live: stays open; × closes                                                                                                    | P:4183                                      |
| BL-6  | detail of a base row with a rate override            | live: «30 ₼/gün», «kişi qiyməti işlədilir» while the table shows 32 / 28 after an override                                    | P:9893-9894                                 |
| BL-7  | detail of a user row without rateF                   | live: «kişi qiyməti işlədilir» (QA-S Mənfi); table «kişi qiyməti»                                                             | P:9894, P:9775                              |
| BL-8  | detail «Redaktə et» (user)                           | live: edit modal without «Sil»                                                                                                | P:9921-9923                                 |
| BL-9  | switch off / on                                      | live: toast, audit with « · Quba Bağı», key `workers                                                                          | {n}                                         | f1`, row .5 / 1 | P:9737-9739 |
| BL-10 | switch double click                                  | live: two writes, two toasts, ends where it started                                                                           | P:9737-9739                                 |
| BL-11 | switch off, then the plan drawer crew picker         | live: the category is gone from the picker, named staff still listed                                                          | P:8165, P:13996-14001                       |
| BL-12 | delete a free user row                               | live: «sərbəst silinir», «Sil» red → «{n} silindi», row gone                                                                  | P:9663, P:9681-9690                         |
| BL-13 | delete a user row with work lines                    | live: «Bu qeydlə bağlı {n} iş qeydi var …», «Sil» red (not confirmed)                                                         | P:9690, P:4127-4132                         |
| BL-14 | delete a row with a wage balance                     | code: blocked «Açıq balans var: {fmt} …», «Sil» grey; not reachable with the owner data (all «0 ₼»)                           | P:9684-9685                                 |
| BL-15 | delete dialog Escape / outside click                 | live: stays open                                                                                                              | P:4108                                      |
| BL-16 | delete «Sil» double click                            | live: one delete; the second click lands on the table and opens the detail of the row underneath                              | P:4139, P:17111                             |
| BL-17 | delete a base row                                    | live: no «Sil» anywhere (pencil = base edit without «Sil», detail no buttons)                                                 | P:10049, P:9921-9924                        |
| BL-18 | Mühasib / QA-S Baxış                                 | live: 5 columns, no primary, read-only banner, detail × only                                                                  | P:9746-9756                                 |
| BL-19 | Operator / Aqronom                                   | code: no «Reyestr» nav (reyestr 0); RC1 live for both roles                                                                   | P:7864-7869                                 |
| BL-20 | «Bütün bağlar»: «Yeni kateqoriya»                    | live: error toast, no modal                                                                                                   | P:16626                                     |
| BL-21 | «Bütün bağlar»: switch                               | live: global key `workers                                                                                                     | {n}`, dimmed in the merge, not on Quba Bağı | P:9739-9740     |
| BL-22 | «Bütün bağlar»: pencil + save                        | live: saves into Quba Bağı's row («{n} yeniləndi»)                                                                            | P:9718, P:16490-16494                       |
| BL-23 | «Bütün bağlar»: «Ödəniş qrafiki» column              | live / code: Quba Bağı's schedule for every orchard's row                                                                     | P:9775                                      |
| BL-24 | 390                                                  | live: cards, base and user «Redaktə», no switch; detail 350 wide                                                              | P:10066-10068                               |
| BL-25 | many rows                                            | code: no paging (17 rows in the merge)                                                                                        | P:9775                                      |
| BL-26 | failed request (list, switch, delete)                | n-a in the prototype (local data); app: error state with retry / toast, switch back, button re-enabled (request-buttons rule) | —                                           |
| BL-27 | search «dəstə» / «kişi qiyməti» / «hər 5»            | code: the joined cell texts are searched (frame rule), so the rate and schedule texts match                                   | P:17104                                     |

## Readers (what an RS2 change must reach; the builder live-checks each before the commit)

App (grep `useWorkerCategoriesQuery`, `workerCategories(`, `WORKER_CATEGORIES`, `categoryId`, `lookups.categor`):

- `src/features/field-work/api/fieldWorkApi.ts:99-100`, `api/useFieldWorkQueries.ts:36-40` (`GET /worker-categories`,
  key `fieldWorkKeys.catalogue(farmId,'worker-categories')`, `fieldWorkApi.ts:65`): a registry write must invalidate it.
- `src/features/field-work/hooks/useFieldWorkLookups.ts:22` (query), `:47` (`categoryName` by id, inactive included:
  old lines keep the name), `:56` (pickers: active and DAILY only), `:67` (`category` by id).
- `src/features/field-work/components/PlanDrawer.tsx:554` (crew options), `:804` (rate of a line), `:844` (full-form
  row, RS2b WF-25), `:263`, `:1003` (first category as the default of a new line); prototype crew picker also lists the
  named staff (W-7).
- `src/features/field-work/components/AttendanceDialog.tsx:502`, `:554` (category select of the day-wage block),
  `AttendanceView.tsx:79`, `EntryDetailDialog.tsx:174` (crew line names).
- Finance: `src/mocks/handlers/finance.ts:68` (wage payment party name = category name), `:459-470` (wage payables per
  category, due = business date + 7 days `WAGE_PERIOD_DAYS` `:442`, where the prototype derives it from the category
  schedule, P:7799-7828, AN-103), `:656` (payment category check), `:1732`, `:2640` (labour expense lines named by
  category); `src/features/finance/components/PaymentDialog.tsx:78`, `:177` (WAGE payee = category id).
- Mock attendance `src/mocks/attendance.ts:45-73` (day-wage counts per category).
- Not found: an export that lists categories (`src/mocks/handlers/exports.ts` names crews through `crewText`).

Prototype readers: `regWorkers` P:8165 (crew picker P:13996-14001, attendance P:14561), `_wkRates` P:8161 (rate into a
new crew line), `paySchedDueOf` / `paySchedLbl` P:7799-7828 (wage due dates and the cycle chip in Kassa & Balanslar
P:9238), registry import P:9413.

## Open questions (shared with RS2b; full text in RS2b «Open questions»)

RSQ-RS2-1 (base rows per orchard), RSQ-RS2-2 (base rate override scope), RSQ-RS2-3 (base detail «Redaktə et»),
RSQ-RS2-10 («Ayrı qiymət»), RSQ-RS2-11 (banner link). Mapped onto pending group RC questions, not asked again: «Bütün
bağlar» = Q200; used row delete = Q276; phone card switch = Q271; import / export = Q250 / Q233; who writes = Q201.

Source check 2026-11-18: Q312, Q313, Q314 are source answers (a): day-labour categories are customer data, the backend
seeds none (`OWNER-QERARLAR.md:500`, 3.10-registry.md:39), so the base rows, the base override and the base detail hint
of the prototype have no backend case. Q320 changed to b: «Ayrı qiymət» is display only, not in the schema
(3.10-registry.md:28, :137). Writers of this tab per the backend: Sahib Y D S, Menecer Y D, Mühasib none
(3.10-registry.md:52). Q321 has no source.

## Not verified live

- A category with a wage balance (blocked delete, detail «— veriləcək»): none in the owner data (every «Balans» «0 ₼»).
- A base row shown on another orchard because its lines used it (BL-3): code only.
- A `monthly:true` user row («Aylıq maaşlı» type): the form always writes `monthly:false` (P:16553); none in the data.
- Confirming the warn delete (not confirmed, to keep the work lines' rows) and the delete in «Bütün bağlar».
- Search and sort on this tab (frame rows, live on RC1 tabs only).
- The attendance day-wage picker after a switch-off (P:14561): code only; the plan crew picker was seen.

## Build (2026-11-19, commits 40c3d78, 3dc31a9; gate pending)

Built on the «Tövsiyəm» line of owner Q312 .. Q314 (source answers a: the backend seeds no day-labour category,
`sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:500`, 3.10-registry.md:39, so every row is the orchard's own, no
base row, no base hint, «Redaktə et» in every detail), Q320 b (source answer: every day-wage row «Günəmuzd»,
3.10-registry.md:28, :137), Q321 a (banner verbatim), the group RC answers this draft maps to (Q200 a view only in
«Bütün bağlar», Q201 / vault rights 3.10-registry.md:52: Sahib Y D S, Menecer Y D, Mühasib reads; B3 delete
OWNER-QERARLAR.md:482). Mock seed (Q312 a): the four seed names stay as the orchards' own rows (`systemKey` null; the
field-work seed lines name them); Quba Bağı gets «Qonaqkənddən» on Mon + Fri, «Göylərdən» every 5 days from
02.10.2026 and a switched-off unused «Yığım fəhləsi»; «Test Bağı» starts with none. The proposed AN-new-RS2-1 .. 7 are
AN-253 .. AN-258 in `docs/API_NEEDS.md` (1 → AN-253; 2 → AN-254; 3, 4 → AN-253 writes, 7 → AN-253 readers; 5 → AN-256;
6 → AN-257; the category / staff name space AN-255; the permission AN-258). Status per row (the element table above
keeps the step-1 status; this list is the build status):

| row   | status                      | ref                                                                                                                                    |
| ----- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| WL-1  | built                       | `src/shared/config/routes.ts` `STAFF_TABS` (staff, workers); `RegistrySectionSelect.tsx` `PHONE_LAST` (materials, workers, categories) |
| WL-2  | built                       | `src/pages/RegistryPage.tsx`, `catalogTabs.ts` `workersTab`                                                                            |
| WL-3  | built (Q321 a)              | `src/features/registry/components/WorkerBanner.tsx`                                                                                    |
| WL-4  | deferred (Q250)             | no import / export on this tab                                                                                                         |
| WL-5  | built                       | `workersTab.columns`; a read role the five (frame statusMode none)                                                                     |
| WL-6  | built (Q312 a)              | rows as the backend returns them, creation order; empty orchard: frame empty text                                                      |
| WL-7  | built (Q320 b)              | `src/features/registry/workerText.ts` `workerKindText`                                                                                 |
| WL-8  | built (Q308 a format)       | `workerText.ts` `workerRateText`, `workerFemaleText`                                                                                   |
| WL-9  | built                       | `workerText.ts` `workerScheduleText` (AN-254)                                                                                          |
| WL-10 | built                       | frame `CatalogActiveSwitch` (confirm before off, owner rule); writes invalidate field work and finance (`workersApi.ts`)               |
| WL-11 | built (Q312 .. Q314 a)      | one pencil on every row; no base edit (no base row in the backend)                                                                     |
| WL-12 | built (Q313 a)              | `WorkerDetail.tsx`: the row's current rates                                                                                            |
| WL-13 | built                       | `WorkerDetail.tsx` from `entryCount`, `balance` (AN-253, AN-256)                                                                       |
| WL-14 | built (Q314 a)              | frame detail: «Sil» (Owner) + «Redaktə et»; no base hint                                                                               |
| WL-15 | built (B3)                  | frame `CatalogDeleteDialog` with the AN-256 impact: balance blocks with the amount, lines warn, else free                              |
| WL-16 | built                       | DELETE: free row removed, a used one soft-deleted (`db.deleted`); audit by the backend AN-257                                          |
| WL-17 | built (3.10-registry.md:52) | `catalogPermissions` default branch: Owner writes and deletes, Manager no «Sil», Accountant and Viewer read                            |
| WL-18 | built (Q200 a)              | frame: both orchards' rows, status as text, no pencil, no primary; the schedule is each row's own (Q313 a)                             |
| WL-19 | built                       | frame cards (switch on a writable card, RC1 G-25)                                                                                      |

Counts: 18 built, 1 deferred. Readers: the field-work lookup reads the soft-deleted categories (`fieldWorkApi.ts`
`includeDeleted`), today's attendance seed skips switched-off categories, the employee name clash checks live
categories only. Tests `src/test/registryWorkersRs2a.test.tsx` 17 (seen red: no tab, «expected undefined to be truthy»
on every UI row; the mock rules 404 / no handler); live `scripts/parity/s3-rs/rs2a-app.mjs`
(`out/rs2a-app-{1280,390}.txt`). Differences left: Escape closes the detail (RC1 I-29 residual); primary 147×32 vs
34 (frame); the «Bütün bağlar» schedule column shows each row's own orchard (prototype: Quba Bağı's for every row,
BL-23; Q313 a); balances are the mock's (Həmyəlidən −465 ₼, Qonaqkənddən −100 ₼: the blocked case is reachable here,
not in the owner data).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                    | input / action                                                                                                     | expected (source)                                                                                                                                                                                                                                                                                     | P:line                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W-G12 (gate BG1b G-12) | Sahib «Bütün bağlar» on «Günəmuzd kateqoriyaları» at 1280 / 390; open the second «Həmyəlidən gələnlər»; Quba alone | prototype shows a base category once (P:9775, P:8161-8171); app (Q313 a per-orchard rows, Q609 default a filed): a «Bağ» column after «Kateqoriya» only under «Bütün bağlar» (each row its orchard: Quba Bağı × 5, Şamaxı Bağı × 4), the phone card line starts with the orchard, the detail has «Bağ | Şamaxı Bağı»; one orchard keeps its five columns and no «Bağ» line. Test `registryWorkersRs2a` «BG1b G-12» (two), WL-18; live `fix-r1/out/workers-allfarms-fix-*.txt` | P:9775, P:8161-8171 |
