# Inventory: registry «İşçilər» (`staff`, named staff) - sub-nav group, list, cells, status switch, detail, delete, roles, «Bütün bağlar», phone (group RS, slice RS1a, audit AR-02 part 2)

Status: draft (2026-11-19: built on the «Tövsiyəm» lines in dfba61a, answers pending, group gate pending; kept in
drafts/ like the RC inventories, `npm run guards` reads only finished inventories)
Scope: group RS (registry part 2), slice RS1a: the named-staff tab «Reyestr › İşçilər» for audit AR-02
(`docs/AUDIT_2026-11-03.md:170`): the «İşçilər» sub-nav group (shared with RS2a), the route, title / subtitle / primary,
the info banner, the columns and cells (Vəzifə / Ödəniş / Ödəniş qrafiki texts, leaver status text, status switch,
«Kassa icazəsi» summary cell, pencil), row dim, the detail with «Əlaqəli qeydlər — canlı», the delete impact (balance
block, work entries, free), roles, «Bütün bağlar», phone cards, and the picker effect of a switched-off or left person.
The worker form (staff variant: create, edit, dates, duplicates) and the cascade rows that open it from other modules
(audit F-15 salary card and salary dialog, D-9 person pickers) are slice RS1b
(`docs/inventory/drafts/registry-staff-form-rs1b.md`); split because the tab has 56 element rows. The «Kassa icazəsi»
modal itself (opened from this cell and from the users tab) is slice RS3a (`docs/inventory/drafts/registry-users-rs3a.md`,
rows I-16 .. I-24): here only the cell. The shared catalogue frame (list card, search, sort, generic cells, delete / detail /
add-edit modal frames, read-only banner) is group RC slice RC1 (`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`):
rows here say «frame: RC1» and list only what this tab adds or changes. In the prototype «İşçilər» is NOT a catalogue tab
(`_catTab` P:7645 lacks `staff`), so the RC «Bütün bağlar» rules do not apply to it there (S-20).
Prototype: P:2694-2699 (banner), P:2827-2839 (list card, cells, phone cards), P:4106-4143 (delete dialog), P:4181-4224
(detail frame), P:7124 (no base rows), P:7634-7636 (`regOff`, leaver rule), P:8605-8614 (sub-nav groups), P:9594-9602
(`_kpFarmsOf`, `_kpSumOf`, `_paySwOf`), P:9617-9622 (`_staffSwOf`), P:9640 (`_regUserOf` staff), P:9674 (delete),
P:9680-9690 (delete impact), P:9746-9756 (write flag, columns), P:9776-9778 (rows, `_staffLeftOf`), P:9855-9862
(detail rows and relations), P:9921-9923 (detail buttons), P:10048-10053 (status / kassa / pencil cells, row dim),
P:10066-10068 (phone cards), P:16621-16628 (`openCreate` staff), P:16755-16758 (title, primary label), P:16791
(`isCreateView`); readers P:7913-7914, P:11159, P:11339-11340, P:13996, P:14141, P:14561, P:14798, P:15403-15411. Every
P:line above was re-read in the 2026-11-03 file on 2026-11-18.
Map: `wiki/prototype/Registry Staff Logic.md` §1-§3, §5-§6 (`:23-99`, `:163-178`), «Live checks» (`:180-204`), backend
(`:206-213`); frame `wiki/prototype/Registry Logic.md` §1-§6.
Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS, repo `CLAUDE.md` «Group run order»)
API: AN-63 (driver fields on `/v1/employees`), AN-91 / AN-116 (cash flags), AN-126 (salary rows), AN-202 (catalogue list
contract), AN-204 / AN-205 (delete impact, usage shapes), AN-4 (balance in a delete impact), AN-207 (registry write
permission), AN-209 (audit); backend `sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:49-50` (employees
CRUD: Sahib Y D S, Mühasib Y D S, Menecer Y D; «deaktiv = işdən ayrılma semantikası»), `:69` (footnote ³, owner D26①);
proposed AN-new-RS1-1 .. AN-new-RS1-9 (section «Proposed API needs» of RS1b, shared by both RS1 drafts; not filed in
`docs/API_NEEDS.md` yet).

Draft convention (as the RC drafts at step 1, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line` (a shared part the slice reuses or extends); every other row is `api-need` with the proposed AN it needs,
and the column `plan` says what the slice does (build / reuse / extend). The guard reads the first five columns only;
refs are re-read after the build.

## Live runs (2026-11-18)

Prototype `http://127.0.0.1:8090/agri%20FMS.dc.html`, owner export `agri-data-2026-11-03.json`, Sahib on Quba Bağı
unless named, a throw-away browser context per part. Script `scripts/parity/s3-rs/rs1-proto.mjs [width] [part]` (helpers
`scripts/parity/s3-rs/rs-h.mjs`), parts list, detail, add, edit, delete, switch, allfarms, roles, handover, drawer, phone.
Outputs `scripts/parity/s3-rs/out/rs1-proto-1280-{list,detail,add,edit,delete,switch,allfarms,roles,handover,drawer}.txt`,
`rs1-proto-390-{list,phone,allfarms}.txt`. App side (read only): `scripts/parity/s3-rs/rs-app-today.mjs [width]`,
`out/rs-app-today-{1280,390}.txt`.

### Prototype, observed (live)

- L-1 Sub-nav at 1280 (`rs1-proto-1280-add.txt`, page text under «Reyestr»): heads «TƏRƏFLƏR», «İŞÇILƏR», «KATALOQ»,
  «SISTEM»; under «İŞÇILƏR» the items «İşçilər», «Günəmuzd kateqoriyaları». 390: the «Bölmə» select (RC1 L-nav).
- L-2 List 1280 (`rs1-proto-1280-list.txt`): title «İşçilər», subtitle «Reyestr · 4 qeyd»; header button only «Yeni
  işçi» 102×32 `#16a34a`, white 13px / 600 (no İmport / İxrac). Banner box `#f8fafc`, border `#eef2f6`, padding 10px 13px,
  margin-bottom 12, text 12px `#64748b`, verbatim «Adlı heyət — aylıq maaşlılar və sürücülər: maaş, ödəniş günləri,
  adbaad davamiyyət. Günəmuzd gələnlər ada görə izlənmir → Günəmuzd kateqoriyaları tabı. Status açarı işçini seçim
  siyahılarından çıxarır — tarixçə və balans qalır.» Search 950×33. Columns «AD SOYAD · VƏZIFƏ · ÖDƏNIŞ · ÖDƏNIŞ QRAFIKI ·
  STATUS · KASSA ICAZƏSI» (pointer) + empty (auto), 11.5px / 600 `#94a3b8`, upper case, letter-spacing .46px, padding
  12px 20px; header row 53 high (labels wrap).
- L-3 Rows (Quba Bağı, array order): «Bəxtiyar Vahabzadə ¦ Fəhlə · Quba Bağı ¦ 600 ₼/ay ¦ 1-5», «Elnur Məmmədov ¦
  Suvarma operatoru · Kişi · Quba Bağı ¦ 800 ₼/ay ¦ 1-5», «Mirzə Hüseynli ¦ Sürücü · Kişi · Quba Bağı ¦ 2 ₼/motor-saat ¦
  saatlıq (iş qeydindən)», «QA-Nərmin Testova ¦ — · Kişi · Quba Bağı ¦ 500 ₼/ay ¦ 5 ¦ İşdən çıxıb · 17.10.2026» at
  opacity .5. QA-SEZON (12 rows): «QA-S Kamran Sürücüyev ¦ Sürücü · Kişi · QA-SEZON ¦ 40 ₼/gün ¦ günəmuzd (iş
  qeydindən)», «QA-S Fərid Saatçı ¦ … ¦ 2.5 ₼/motor-saat», «QA-S Samir Babayev ¦ … ¦ 780.5 ₼/ay ¦ 1-5» (raw dot
  decimals), «QA-S Aynur Qasımova ¦ … ¦ İşdən çıxıb · 30.09.2026» .5; kassa «verir, qəbul edir» (QA-S Vəli), «qəbul edir»
  (QA-S Nərgiz). QA-SEZON-2: «Reyestr · 0 qeyd», header only, no empty text.
- L-4 Cells: name 13px / 600 `#0f172a` pointer; Vəzifə / Ödəniş / Ödəniş qrafiki 13px / 400 `#475569` pointer (each
  opens the detail); padding 13px 20px; row 69 high. Status switch 40×22 radius 11 `#16a34a`, knob 18×18 at left 20px,
  shadow `rgba(0,0,0,.25) 0 1px 2px`, title «Aktivdir — söndürsən seçimlərdən çıxar, tarixçə və balans qalar». Leaver
  status cell `#b45309` / 700 / nowrap. Kassa button 77×42 (32 high when one line), 12.5px / 600 `#94a3b8`, padding 6px
  0, min-height 32, underline, pointer, title «Kassa icazəsi — kim pul verə / qəbul edə bilər». Pencil 32×32 white,
  border `#e2e8f0`, radius 7.
- L-5 Sort «ÖDƏNIŞ ↑» (text compare): «2 ₼/motor-saat», «500 ₼/ay», «600 ₼/ay», «800 ₼/ay»; the sort stays after an
  orchard switch (QA-SEZON header «ÖDƏNIŞ ↑»). Search «sürücü» → Mirzə; «çıxıb» → QA-Nərmin (the status text is
  searched); the query stays after an orchard switch.
- L-6 Detail (`rs1-proto-1280-detail.txt`), card 880×454 at 1280 (350×434 at 390), z 80, padding 0 34px (24px at 390):
  Elnur «Vəzifə Suvarma operatoru · Cinsiyyət Kişi · Bağ Quba Bağı · Ödəniş 800 ₼/ay · Ödəniş günləri 1-5 · ƏLAQƏLI
  QEYDLƏR — CANLI · İş qeydləri qeyd yoxdur · Balans −1 600 ₼ — veriləcək», buttons «Sil» 70×36 (white, `#dc2626`, border
  `#fecaca`) and «Redaktə et» 120×36 `#16a34a`; title 17px / 700, keys 12px / 600 `#64748b`, values 13px `#334155` line
  19.5px, caption 10.5px / 700 `#94a3b8`. Mirzə «2 ₼/motor-saat · saatlıq — iş qeydindən · −17 ₼ — veriləcək»; QA-Nərmin
  adds «İşdən çıxma tarixi 17.10.2026 · seçimlərdə görünmür», «−1 000 ₼ — veriləcək» (card 880×490); Bəxtiyar «Cinsiyyət
  —», «−1 200 ₼ — veriləcək». QA-SEZON daily driver QA-S Kamran: «Ödəniş 0 ₼/ay», «Ödəniş günləri —» (the detail does
  not know `daily`; table «40 ₼/gün»), «−40 ₼ — veriləcək»; QA-S Fərid «Balans 0 ₼». Escape and a click outside keep it
  open; «Redaktə et» opens the edit form with «Yadda saxla» and «Ləğv et» only (no «Sil»).
- L-7 Switch (`rs1-proto-1280-switch.txt`): Elnur off → row .5, switch `#cbd5e1` title «Deaktivdir — seçim siyahılarında
  görünmür; klik → aktivləşdir», toast «Elnur Məmmədov deaktiv edildi» (no « — »), audit «Reyestr · deaktiv edildi ·
  İşçilər: Elnur Məmmədov» (no orchard), key `workers|Elnur Məmmədov`; on → «Elnur Məmmədov aktivləşdirildi»; double click
  → ends active, no key. No confirm.
- L-8 Kassa cell click (Sahib, staff Elnur): the shared modal z 65, 880×341: «Kassa icazəsi», «Elnur Məmmədov», one box
  «Quba Bağı» with «Pul verir» / «Pul qəbul edir» 387×44, note «Bu şəxs işçidir (sistem istifadəçisi deyil) —
  bağlararası köçürmədə pul göndərən kimi seçilmir.», «Bağla» 74×44 `#0f172a` (RS3a I-16 .. I-24).
- L-9 Delete (`rs1-proto-1280-delete.txt`): through the pencil's «Sil»: Elnur, Bəxtiyar, QA-Nərmin are all blocked:
  «Silinsin?» z 85, 880×297, «Elnur Məmmədov — İşçilər siyahısından silinəcək.», «Açıq balans var: −1 600 ₼ — borc
  bağlanmamış qeyd silinmir. …», «Sil» 52×39 `#cbd5e1` not-allowed; Escape keeps it. A new person (no balance, no work
  entry): detail «Sil» → «QA-RS Silinən — İşçilər siyahısından silinəcək.» «Heç bir qeyddə istifadə olunmayıb — sərbəst
  silinir.» 880×255, «Sil» `#dc2626`; double click on «Sil» deletes once: toast «QA-RS Silinən silindi», audit «Reyestr ·
  silindi · işçi: QA-RS Silinən · surət — — · 500 ₼/ay · Kişi». No staff name is in any work-entry crew of the owner
  data (node count over `fwList`, 0 hits): the warn level («{n} iş qeydi») was not reachable.
- L-10 «Bütün bağlar» (`rs1-proto-1280-allfarms.txt`, `-390-allfarms.txt`): «Reyestr · 20 qeyd», every orchard's staff
  with its orchard in Vəzifə («Abbas Zamanov ¦ Menecer · Kişi · Şamaxı Bağı ¦ 1200 ₼/ay ¦ 1-3»), switch, kassa and pencil
  on every row; only the «Adlı heyət» banner (no all-farms banner); «Yeni işçi» opens the form with «Bu qeyd Quba Bağı
  bağına yazılacaq …», and «Əlavə et» refuses with the error toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün
  bağlar» yalnız baxışdır).», modal open, nothing written.
- L-11 Roles (`rs1-proto-1280-roles.txt`): Mühasib `test@agroshefa.az` and QA-S Baxış `qa-baxis@qa.az`: read-only
  banner «Bu modulda rolunuz yalnız baxışdır — …», columns «AD SOYAD · VƏZIFƏ · ÖDƏNIŞ · ÖDƏNIŞ QRAFIKI» only, no «Yeni
  işçi», detail 880×391 with only the ×. Operator (`qa-operator@qa.az`, `kamran@agroshefa.az`) and Aqronom
  (`qa-aqronom@qa.az`): no «Reyestr» in the nav.
- L-12 Phone 390 (`rs1-proto-390-list.txt`, `-phone.txt`): «Yeni işçi» 362×36; search 328×33; cards 340 wide: «Bəxtiyar
  Vahabzadə | Fəhlə · Quba Bağı · 600 ₼/ay · 1-5 | İcazə yoxdur | Aktiv | Redaktə» 112 high, two-line subs 127 high,
  QA-Nərmin «… · 5 · İşdən çıxıb · 17.10.2026 | İcazə yoxdur | Deaktiv | Redaktə» opacity .6; the kassa summary is plain
  text in the balance slot, no switch, no kassa button on a card; a card click opens the detail (350×434); «Redaktə» opens
  the edit form (350 wide). No sideways page scroll.

### App today

Code read 2026-11-18 (another agent is building RC6 in `src/` now; line numbers may move): the Registry sub-nav has
«Tərəflər» and «Kataloq» only (`src/app/layout/SidebarNav.tsx:30-58`, `CATALOG_TABS` `src/shared/config/routes.ts:44-54`);
the phone select lists the party and built catalogue tabs (`src/features/registry/components/RegistrySectionSelect.tsx`);
`src/pages/RegistryPage.tsx` sends any other segment to customers. The generic catalogue tab contract
`src/features/registry/types.ts:129-189` (`CatalogTab`: columns, `cells`, `Banner`, `lockedStatus`, `detail`, `Form`) and
its frame `src/features/registry/components/CatalogView.tsx`, `CatalogList.tsx`, `CatalogActiveSwitch.tsx` (confirm
before deactivate), `CatalogDetailDialog.tsx`, `CatalogDeleteDialog.tsx`, `CatalogFormModal.tsx` are the pieces to reuse.
Staff data: `GET /v1/employees?farmId` (`src/features/field-work/api/fieldWorkApi.ts:101-102`, schema
`src/features/field-work/schemas.ts:66-90`: id, farmId, name, position, active, isDriver, payMode, hourRate, dayRate,
canPayOut, canReceive; no surname, gender, salary, payday, hiredOn, leftOn), mock seed `src/mocks/fieldWork.ts:135`
(`EMPLOYEES`), handler `src/mocks/handlers/fieldWork.ts:1022-1031` (read only, rates masked for roles without money).
The card salary is a mock constant (`src/mocks/handlers/finance.ts:2409` `CARD_SALARY`), the salary start month a mock
map (`:2422`). Live (`out/rs-app-today-1280.txt`, `-390.txt`): sub-nav «TƏRƏFLƏR» Müştərilər, Təchizatçılar, Torpaq
sahibləri, «KATALOQ» Məhsullar, Sortlar, Əməliyyatlar, Vahidlər, İtki səbəbləri; `/registry/staff`, `/registry/workers`,
`/registry/users`, `/registry/config` all land on `/registry/customers` «Müştərilər»; the phone select has the same 8
items.

## Elements

| id   | element                                                                                                                                                                                                                                                                                    | prototype                                                                                           | status            | ref                                                           | plan                                                                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S-1  | Sub-nav group head «İşçilər» (10px / 700 `#94a3b8` upper case) with the items «İşçilər», «Günəmuzd kateqoriyaları», between «Tərəflər» and «Kataloq» (L-1)                                                                                                                                 | P:8613-8614                                                                                         | built             | src/app/layout/SidebarNav.tsx:30                              | extend: a `STAFF_TABS` list next to `PARTY_TABS` / `CATALOG_TABS` (routes.ts), head `registry.groups.staff`; RS2a adds its item (Q198 a, planned: only built tabs listed)                                                                  |
| S-2  | Phone «Bölmə» select: «İşçilər» after «Təchizatçılar» (`registryTabs` order)                                                                                                                                                                                                               | P:2680, P:7136-7139                                                                                 | built             | src/features/registry/components/RegistrySectionSelect.tsx:20 | extend: insert the staff option in the prototype order (Q199 a, planned)                                                                                                                                                                   |
| S-3  | Route `/registry/staff` renders the tab (today: redirect to customers, rs-app-today)                                                                                                                                                                                                       | P:7136-7139                                                                                         | built             | src/pages/RegistryPage.tsx:15                                 | extend: the staff segment renders its view (lazy)                                                                                                                                                                                          |
| S-4  | Title «İşçilər», subtitle «Reyestr · {n} qeyd» (n = the orchard's staff incl. leavers: 4, 12, 0; 20 in «Bütün bağlar»)                                                                                                                                                                     | P:16755-16756                                                                                       | api-need          | AN-new-RS1-1                                                  | reuse the frame header (CatalogView.tsx)                                                                                                                                                                                                   |
| S-5  | Primary «Yeni işçi» (1280 102×32, 390 362×36), write role only; opens the worker form «Aylıq maaşlı» (RS1b)                                                                                                                                                                                | P:16758, P:16791, P:16628                                                                           | api-need          | AN-new-RS1-8                                                  | reuse the frame primary; shown per RSQ-RS1-1 (Q301, source answer: Sahib, Mühasib, Menecer)                                                                                                                                                |
| S-6  | Info banner «**Adlı heyət** — aylıq maaşlılar və sürücülər: … → **Günəmuzd kateqoriyaları** tabı. Status açarı …» verbatim, box and text styles (L-2)                                                                                                                                      | P:2694-2699                                                                                         | api-need          | AN-new-RS1-1                                                  | build: a `Banner` like `TaskBanner.tsx` (types.ts:157), every role                                                                                                                                                                         |
| S-7  | Columns: writer «Ad Soyad · Vəzifə · Ödəniş · Ödəniş qrafiki · Status · Kassa icazəsi · ''»; read role the first four (L-2, L-11)                                                                                                                                                          | P:9756, P:10048                                                                                     | api-need          | AN-new-RS1-1                                                  | reuse `CatalogList` columns + `cells` (status, kassa); header style frame: RC1                                                                                                                                                             |
| S-8  | Rows: this orchard's staff in backend order (prototype array order, no default sort), leavers included; empty orchard: header, no rows (L-3)                                                                                                                                               | P:9776                                                                                              | api-need          | AN-new-RS1-1                                                  | reuse the list; empty state frame: RC1                                                                                                                                                                                                     |
| S-9  | Name cell «{name} {surname}» 13px / 600 `#0f172a`; every text cell pointer and opens the detail (L-4)                                                                                                                                                                                      | P:9776, P:10029                                                                                     | api-need          | AN-new-RS1-1                                                  | reuse `detail` (types.ts:181)                                                                                                                                                                                                              |
| S-10 | Vəzifə cell: «Sürücü» (driver) / position / «—», + « · {gender}» when set, + « · {orchard}» («Fəhlə · Quba Bağı», «— · Kişi · Quba Bağı»)                                                                                                                                                  | P:9776                                                                                              | api-need          | AN-new-RS1-1                                                  | build the text from the row fields (formatting only)                                                                                                                                                                                       |
| S-11 | Ödəniş cell: hourly «{rate} ₼/motor-saat», daily «{rate} ₼/gün», monthly «{salary} ₼/ay», no salary «—»; prototype prints raw numbers («780.5», «2.5»)                                                                                                                                     | P:9776                                                                                              | api-need          | AN-new-RS1-1                                                  | money from qepik, format per RSQ-RS1-9                                                                                                                                                                                                     |
| S-12 | Ödəniş qrafiki cell: «saatlıq (iş qeydindən)» / «günəmuzd (iş qeydindən)» / payday / «—»                                                                                                                                                                                                   | P:9776                                                                                              | api-need          | AN-new-RS1-1                                                  | build                                                                                                                                                                                                                                      |
| S-13 | Status cell: a leaver «İşdən çıxıb · {dd.mm.yyyy}» (leftOn before today) / «İşdən çıxır · {dd.mm.yyyy}» (today or later), `#b45309` / 700 / nowrap; else the switch (L-3, L-4; RS1b E-rows)                                                                                                | P:10048, P:9778                                                                                     | api-need          | AN-new-RS1-4                                                  | extend `lockedStatus` (types.ts:159) with a text per row; «left» comes from the backend (Q306, source answer: `leftOn` only on a switched-off row, no future day, 3.10-registry.md:158; the «İşdən çıxır» future text has no backend case) |
| S-14 | Status switch: titles «Aktivdir — söndürsən seçimlərdən çıxar, tarixçə və balans qalar» / «Deaktivdir — seçim siyahılarında görünmür; klik → aktivləşdir»; toast «{n} deaktiv edildi» / «{n} aktivləşdirildi»; audit «İşçilər: {n}» without orchard; no confirm (L-7)                      | P:9617-9622                                                                                         | api-need          | AN-new-RS1-4                                                  | reuse `CatalogActiveSwitch.tsx` (confirm before off, owner rule); titles and toast per RSQ-RS1-3                                                                                                                                           |
| S-15 | Row dim opacity .5 when switched off or left before today; a future leaver not dimmed                                                                                                                                                                                                      | P:10053                                                                                             | api-need          | AN-new-RS1-4                                                  | reuse the frame dim with `active` ∧ not left (Q306, source answer: a leaver is always switched off, so no undimmed future leaver)                                                                                                          |
| S-16 | «Kassa icazəsi» cell: summary button «İcazə yoxdur» `#94a3b8` / «verir, qəbul edir» · «verir» · «qəbul edir» `#15803d` (+ «{orchard}: » when the person has several orchards), 12.5px / 600, underline, title; click: Sahib → the modal (RS3a), others → toast (L-4, L-8)                  | P:9594-9602, P:10048                                                                                | api-need          | AN-new-RS3-5                                                  | build the cell here, the modal in RS3a (RS3a rows I-16 .. I-24); summary from the backend flags (AN-91 / AN-116)                                                                                                                           |
| S-17 | Pencil 32×32 «Redaktə et» → the edit form with «Sil» (RS1b)                                                                                                                                                                                                                                | P:10049, P:10052                                                                                    | api-need          | AN-new-RS1-6                                                  | reuse the frame pencil                                                                                                                                                                                                                     |
| S-18 | Search over the joined cell texts incl. the leaver status («çıxıb» finds QA-Nərmin), sort on cell text, both kept across an orchard switch (L-5)                                                                                                                                           | P:17104, P:9755-9760                                                                                | api-need          | AN-new-RS1-1                                                  | frame: RC1 (client filter / sort over the loaded rows, Q202 pending)                                                                                                                                                                       |
| S-19 | Detail rows: Vəzifə, Cinsiyyət, Bağ, Ödəniş (hourly «{r} ₼/motor-saat», else «{salary or 0} ₼/ay»), Ödəniş günləri (hourly «saatlıq — iş qeydindən», else payday or «—»), «İşdən çıxma tarixi» only with leftOn: «{dmy} · seçimlərdə görünmür» (past) / «{dmy} · bu günədək işləyir» (L-6) | P:9855-9859                                                                                         | api-need          | AN-new-RS1-1                                                  | build `detail.Body`; the daily driver per RSQ-RS1-9                                                                                                                                                                                        |
| S-20 | Detail «Əlaqəli qeydlər — canlı»: «İş qeydləri» «{n} qeyd» / «qeyd yoxdur» (non-cancelled entries with the person in the crew), «Balans» «{fmt} — veriləcək» (negative) / «{fmt}» / «0 ₼» (ledger of the visible orchards)                                                                 | P:9860-9862                                                                                         | api-need          | AN-new-RS1-2                                                  | build from the backend usage                                                                                                                                                                                                               |
| S-21 | Detail buttons for a writer: «Sil» + «Redaktə et» (every staff row is a user row, no base hint); read role: × only; Escape / outside keep it open (L-6, L-11)                                                                                                                              | P:9921-9923, P:9640                                                                                 | api-need          | AN-new-RS1-6                                                  | frame: RC1 detail (Escape / outside: RC1 I-29)                                                                                                                                                                                             |
| S-22 | Delete impact: balance ≠ 0 → blocked «Açıq balans var: {fmt} — …», «Sil» grey; else «Bu qeydlə bağlı {n} iş qeydi var …» (warn); else «… sərbəst silinir.» (L-9)                                                                                                                           | P:9680-9690, P:4115-4135                                                                            | api-need          | AN-new-RS1-3                                                  | reuse `CatalogDeleteDialog.tsx` with the balance block (party pattern `DeletePartyDialog.tsx`); warn level per RSQ-RS1-6 (Q305, source answer: owner B3, balance blocks, work entries warn, OWNER-QERARLAR.md:482)                         |
| S-23 | Delete confirm: toast «{n} silindi», audit «Reyestr · silindi · işçi: {n} · surət — {position or —} · {salary ₼/ay or —}[ · {gender}]»; double click deletes once (L-9)                                                                                                                    | P:9674                                                                                              | api-need          | AN-new-RS1-3                                                  | frame delete; audit AN-new-RS1-7                                                                                                                                                                                                           |
| S-24 | Delete clears only `userRegOff['staff                                                                                                                                                                                                                                                      | n']`; the switch key `workers                                                                       | n` stays orphaned | P:9674                                                        | n-a                                                                                                                                                                                                                                        | prototype localStorage key bookkeeping; the backend deletes the record and its flags | none |
| S-25 | Roles: Reyestr «Tam» writes (Sahib in the owner data); Mühasib / Baxış read four columns, no primary, read-only banner, detail × only; Operator / Aqronom no Registry (L-11)                                                                                                               | P:7864-7878, P:9746-9753                                                                            | api-need          | AN-new-RS1-8                                                  | per RSQ-RS1-1 (Q301, source answer: Mühasib writes staff, `3.10-registry.md:50`, :69)                                                                                                                                                      |
| S-26 | «Bütün bağlar»: every orchard's staff with the orchard in Vəzifə, switch / kassa / pencil active, «Yeni işçi» opens a form that promises Quba Bağı and refuses at save (L-10)                                                                                                              | P:9776, P:16523, P:16899                                                                            | api-need          | AN-new-RS1-1                                                  | per RSQ-RS1-2 (Q302, source answer OQ-2 c: view only)                                                                                                                                                                                      |
| S-27 | Phone cards 340 wide: name 14px / 700, sub = text cells joined « · » incl. the leaver text, right slot = the kassa summary (plain text), pill «Aktiv» / «Deaktiv», «Redaktə» 44 high; no switch and no kassa button on a card; card opacity .6 when dimmed (L-12)                          | P:10066-10068                                                                                       | api-need          | AN-new-RS1-1                                                  | reuse the frame cards (`CatalogList.tsx`); the switch on a card = Q271 (pending)                                                                                                                                                           |
| S-28 | A switched-off or left person leaves every person picker (salary list after the leave month, payer / receiver, field-work staff and driver pickers, attendance, complete dialog, machinery driver); history and balance stay                                                               | P:7634-7636, P:7913-7914, P:11159, P:11339-11340, P:13996, P:14141, P:14561, P:14798, P:15403-15411 | api-need          | AN-new-RS1-4                                                  | the backend filters `GET /v1/employees` options (active ∧ not left); the registry list gets every row; invalidation AN-new-RS1-9                                                                                                           |

## Behaviour table

Inputs on the prototype, Sahib, Quba Bağı unless named. «live» = the runs above; «code» = read from the P:line only.

| row  | input / action                                                               | prototype result                                                                                               | P:line                   |
| ---- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------ |
| B-1  | open İşçilər on Quba Bağı                                                    | live: 4 rows, «Reyestr · 4 qeyd», banner, «Yeni işçi»                                                          | P:9776, P:16756          |
| B-2  | orchard with no staff (QA-SEZON-2)                                           | live: «Reyestr · 0 qeyd», header, no rows, no empty text                                                       | P:9776, P:2836           |
| B-3  | many rows (QA-SEZON 12, «Bütün bağlar» 20)                                   | live: all rows, no paging                                                                                      | P:9776                   |
| B-4  | click a Vəzifə / Ödəniş cell                                                 | live: the detail opens (every text cell)                                                                       | P:10029                  |
| B-5  | detail Escape / click outside                                                | live: stays open                                                                                               | P:4183                   |
| B-6  | detail of a daily driver (QA-S Kamran)                                       | live: «Ödəniş 0 ₼/ay», «Ödəniş günləri —» while the row says «40 ₼/gün»                                        | P:9858-9859              |
| B-7  | detail of a past leaver (QA-Nərmin)                                          | live: «İşdən çıxma tarixi 17.10.2026 · seçimlərdə görünmür»                                                    | P:9859                   |
| B-8  | detail of a future leaver (Bəxtiyar after leftOn 31.12.2026, RS1b)           | code: «31.12.2026 · bu günədək işləyir»; row live «İşdən çıxır · 31.12.2026», not dimmed                       | P:9859, P:10048          |
| B-9  | detail «Redaktə et»                                                          | live: edit form without «Sil»                                                                                  | P:9921-9923              |
| B-10 | switch off                                                                   | live: dim .5, title off, toast «… deaktiv edildi», audit «İşçilər: {n}», no confirm                            | P:9617-9622              |
| B-11 | switch on again                                                              | live: «… aktivləşdirildi», key removed                                                                         | P:9617-9622              |
| B-12 | switch double click                                                          | live: two toggles, ends where it started                                                                       | P:9617-9622              |
| B-13 | switch on a leaver row                                                       | live: no switch, the status text instead                                                                       | P:10048                  |
| B-14 | kassa cell click as Sahib                                                    | live: the modal (RS3a) z 65                                                                                    | P:9600-9603              |
| B-15 | kassa cell click as a non-Sahib writer                                       | code: toast «Kassa icazəsini yalnız Sahib dəyişə bilər.» (error); RS3a live L-19 on the users tab              | P:9600                   |
| B-16 | pencil → «Sil» on a person with a balance                                    | live: blocked dialog, «Sil» grey not-allowed, Escape keeps it                                                  | P:9680-9688, P:4115-4120 |
| B-17 | «Sil» on a person in a work-entry crew, no balance                           | code only: warn «Bu qeydlə bağlı {n} iş qeydi var …», «Sil» red (no such person in the owner data)             | P:9690, P:4127-4132      |
| B-18 | «Sil» on a free person, confirm, double click                                | live: deleted once, toast «{n} silindi», audit with the snapshot                                               | P:9674                   |
| B-19 | delete failed request                                                        | n-a in the prototype (local data); app: error toast, row stays, button re-enabled (owner request-buttons rule) | —                        |
| B-20 | search «çıxıb», «sürücü», «zzz»                                              | live: the leaver / Mirzə / (frame: no rows, no text)                                                           | P:17104                  |
| B-21 | sort «Ödəniş» asc                                                            | live: text order «2 ₼/motor-saat» < «500 ₼/ay» …; kept after an orchard switch                                 | P:9755-9760              |
| B-22 | «Bütün bağlar» list                                                          | live: 20 rows from every orchard, switches and pencils active, no all-farms banner                             | P:9776, P:9403           |
| B-23 | «Bütün bağlar» «Yeni işçi» → fill → «Əlavə et»                               | live: error toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur …», modal stays, nothing written                | P:16523                  |
| B-24 | Mühasib / QA-S Baxış                                                         | live: 4 columns, no primary, read-only banner, detail × only                                                   | P:9746-9756              |
| B-25 | Operator / Aqronom                                                           | live: no «Reyestr» nav                                                                                         | P:7864-7869              |
| B-26 | 390 list                                                                     | live: cards, no switch / kassa button, pill from the dim, «Redaktə» 44 high                                    | P:10066-10068            |
| B-27 | 390 card click / «Redaktə»                                                   | live: detail 350×434 / edit form 350 wide                                                                      | P:10068                  |
| B-28 | person switched off, then a person picker (salary dialog, plan drawer staff) | code: the person is not listed; history and balance stay                                                       | P:7634, P:13996, P:7913  |
| B-29 | failed list read                                                             | n-a in the prototype; app: the frame error state with retry (RC1)                                              | —                        |

## Build (2026-11-19, commits ca02961, dfba61a; gate pending)

Built on the «Tövsiyəm» line of owner Q301 .. Q308 (answers pending) and the backend vault where it answers (Q301:
rights 3.10-registry.md:50, :69; Q302: OQ-2 c; Q305: B3 OWNER-QERARLAR.md:482, 3.10-registry.md:158; Q306: :158).
Re-read of the rows marked n-a by the source check: the future leaver («İşdən çıxır · {day}», B-8) is n-a by Q306 b
(the backend refuses a later day, 422 `3.10.5-left`); a record without gender is n-a by Q309 (`gender` NOT NULL,
:27, :152); the base day-labour categories (Q312 .. Q314) are RS2 rows, not RS1. The proposed AN-new-RS1-1 .. 9 are
AN-245 .. AN-252 in `docs/API_NEEDS.md` (1, 2 → AN-245; 3 → AN-249; 4, 6 → AN-248; 5 → AN-246; 7 → AN-251; 8 → AN-250;
9 → AN-252; the person / category name space AN-247). New owner questions Q348 (leaver display and the leave day), Q350
(what the delete warning counts). Status per row (the element table above keeps the step-1 status; this list is the
build status):

| row  | status                        | ref                                                                                                                                           |
| ---- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1  | built                         | `src/shared/config/routes.ts:60` `STAFF_TABS`, `src/app/layout/SidebarNav.tsx:52`                                                             |
| S-2  | built                         | `src/features/registry/components/RegistrySectionSelect.tsx:38` (after the parties, P:7137)                                                   |
| S-3  | built                         | `src/pages/RegistryPage.tsx:20`                                                                                                               |
| S-4  | built (frame)                 | `src/features/registry/catalogTabs.ts:268` `staffTab`, AN-245                                                                                 |
| S-5  | built (Q301 a, source answer) | frame primary; Sahib, Mühasib, Menecer (`permissions.ts:25`); none in «Bütün bağlar» (Q302 a)                                                 |
| S-6  | built                         | `src/features/registry/components/StaffBanner.tsx`                                                                                            |
| S-7  | built                         | `CatalogList.tsx` `cellsAfter` (Kassa after Status), `writersOnly` (Viewer: four columns)                                                     |
| S-8  | built                         | AN-245 order; empty orchard: the frame empty text (RC1)                                                                                       |
| S-9  | built (frame)                 | every text cell opens the detail                                                                                                              |
| S-10 | built                         | `src/features/registry/staffText.ts:9` (gender always set, Q309)                                                                              |
| S-11 | built (Q308 a)                | `staffText.ts:17`, the app money format «780,50 ₼/ay»                                                                                         |
| S-12 | built                         | `staffText.ts:26`                                                                                                                             |
| S-13 | built (Q306 b, source answer) | `StaffStatusCell.tsx` past leaver text beside the off switch (Q348); the future «İşdən çıxır» n-a (no backend case)                           |
| S-14 | built (Q303 a, Q306 b)        | `StaffStatusCell.tsx`: prototype titles, frame toast «{n} — deaktiv edildi», confirm with the leave day (owner rule)                          |
| S-15 | built (Q306 b)                | frame dim: every off row is a leaver                                                                                                          |
| S-16 | built (summary text)          | `StaffKassaCell.tsx`; the click and the modal are RS3a I-16 .. I-24 (Q327 a: no button that does nothing)                                     |
| S-17 | built                         | frame pencil → `StaffFormDialog.tsx` with «Sil» (RS1b)                                                                                        |
| S-18 | built (frame)                 | the leaver text is searched (`CatalogList.tsx:80` `ownStatus`)                                                                                |
| S-19 | built (Q308 a)                | `StaffDetail.tsx`: a daily driver repeats its row; leaver «{day} · seçimlərdə görünmür»                                                       |
| S-20 | built                         | `StaffDetail.tsx`, AN-245 `workEntryCount`, `balance`                                                                                         |
| S-21 | built (frame)                 | «Sil» for Sahib and Mühasib only (vault :50; Menecer no delete, OWNER-QERARLAR.md:670)                                                        |
| S-22 | built (Q305 b, source answer) | `CatalogDeleteDialog.tsx:79` balance block, warn «{n} iş qeydi», free; AN-249; Q350                                                           |
| S-23 | built                         | toast «{n} silindi»; the audit is AN-251 (not mocked)                                                                                         |
| S-24 | n-a                           | prototype localStorage bookkeeping                                                                                                            |
| S-25 | built (Q301 a, source answer) | `permissions.ts:25`; Operator / Aqronom no Registry (shell, unchanged)                                                                        |
| S-26 | built (Q302 a, source answer) | frame view only: status and kassa as text, no pencil, no primary; the all-farms banner (frame)                                                |
| S-27 | built (frame, Q271 a)         | frame cards: the switch on a card, the kassa summary in the card line (not the right slot)                                                    |
| S-28 | built                         | the pickers read `active` (`SalaryDialog.tsx:330`, `:345` fixed); old lines keep names (`useFieldWorkLookups.ts:46`, AN-245 `includeDeleted`) |

Behaviour rows: B-8 n-a (Q306 b); B-15 n-a here (no kassa button until RS3a); B-17 built (seed Elnur Məmmədov in two
work lines, zero balance); B-19 frame error toast; every other B-row as its S-row.

Tests (seen red first, then green): `src/test/registryStaffRs1a.test.tsx` 21 (18 UI tests red before the code: every
one failed at the missing route, «expected undefined to be truthy» on the first row lookup; the 3 mock-rule tests were
written after the mock handler and were green at once). Reader tests updated for the full-name split:
`attendance.test.tsx`, `materialsTaraReceiptMoney.test.tsx`, `financeKassaRest.test.tsx`; `registryCatalogRc1.test.tsx`
I-4 (the phone select gains «İşçilər»). Full unit suite before the commit 1989/1990 (that RC1 I-4 expectation, then
updated; the hook ran the staged test files), 2002/2002 after RS1b.

Own live run `scripts/parity/s3-rs/rs1a-app.mjs` at 1280 / 390 (`out/rs1a-app-{1280,390}.txt`, no RELOAD) vs
`out/rs1-proto-*`. Equal: sub-nav place, header «İşçilər» / «Reyestr · 4 qeyd», primary 102×32 #16a34a (390: 362×36),
banner text and box (#f8fafc, #eef2f6, 10px 13px, mb 12, 12px #64748b), header style 11.5px / 600 #94a3b8 12px 20px,
cell styles (name 13px / 600 #0f172a, text 13px / 400 #475569 pointer, padding 13px 20px), switch 40×22 r11 #16a34a with
the prototype titles, leaver text #b45309 / 700 nowrap, row opacity .5, pencil 32×32 #e2e8f0 r7, kassa 12.5px / 600
#94a3b8, search «sürücü» / «çıxıb», detail 880 wide (350 at 390), Menecer without «Sil», Viewer four columns and the
read-only banner, phone cards 340 wide 112 / 127 high, no sideways scroll. Different, with reasons: data (mock staff,
not the owner's); row height 59 vs 69 (frame RC1 row); detail 880×456 vs 880×454, Viewer 880×409 vs 880×391 (frame);
Mühasib writes (Q301 a, the prototype's Mühasib reads); the leaver row keeps an off switch beside the text (Q306 b,
Q348); the confirm before a switch-off with the leave day (owner rule + Q306 b; the prototype has none); toast «{n} —
deaktiv edildi» (Q303 a); kassa summary text, not an underlined button (RS3a); «Bütün bağlar» view only with the
all-farms banner (Q302 a); a daily driver's detail «40 ₼/gün» (Q308 a); money «800 ₼» with the app format; the phone
card shows the kassa summary in its line and the switch (frame, Q271 a); «Bütün bağlar» cards not dimmed (frame text
mode).

## Readers (what an RS1 change must reach; the builder live-checks each before the commit)

App (grep `useEmployeesQuery`, `lookups.employees`, `lookups.drivers`, `EMPLOYEES`, `canPayOut`, `canReceive`):

- `src/features/field-work/schemas.ts:66-90` `employeeSchema`: RS1 widens the row (surname, gender, salary, payday,
  hiredOn, leftOn, left). Every reader below must keep parsing it (memory `shared-type-widening`).
- `src/features/field-work/api/fieldWorkApi.ts:101-102`, `api/useFieldWorkQueries.ts:43-46` (key
  `fieldWorkKeys.catalogue(farmId, 'employees')`): every registry write invalidates it.
- `src/features/field-work/hooks/useFieldWorkLookups.ts:23`, `:39-43` (active staff for the pickers), `:59` (drivers):
  a switched-off or left person leaves the plan drawer staff picker (`PlanDrawer.tsx:562`), the driver picker
  (`PlanDrawer.tsx:639`), the complete dialog attendees (`CompleteDialog.tsx:886`), the attendance dialog
  (`AttendanceDialog.tsx:119`); names by id stay for old lines.
- Finance person pickers (payer / receiver / tapşıran): `ExpenseDrawer.tsx:187`, `CapexDrawer.tsx:82`,
  `CashOperationDrawer.tsx:138-139`, `IncomeDrawer.tsx:191`, `PaymentDialog.tsx:49`, `SalaryDialog.tsx:77`,
  `StorageLotForm.tsx:576`; materials `PurchaseDrawer.tsx:148`, `TaraMoneyBlock.tsx:73`, `TransferDialog.tsx:75-76`.
- Salary: `GET /v1/finance/salaries` rows (`src/features/finance/schemas.ts:1177-1200`, name, position, payday,
  cardSalary) from the mock `salaryStaff` (`src/mocks/handlers/finance.ts:2411-2417`, `CARD_SALARY` constant `:2409`):
  the registry salary / payday / hire / leave dates must feed it (AN-126, AN-109); the «Bu gün» salary groups
  (`salaryGroups` `:2433`); the salary card on Maliyyə › Məsrəf (`ExpenseCards.tsx:93-113`).
- Mocks reading `EMPLOYEES`: `src/mocks/attendance.ts:71`, `:112`, `:235`; `src/mocks/handlers/finance.ts:61`, `:86`,
  `:2269`, `:2558`, `:4509`, `:4539`; `src/mocks/handlers/materials.ts:158-160`, `:1248`; `src/mocks/handlers/tara.ts:579`;
  machinery driver `src/mocks/handlers/fieldWork.ts:1034-1045` (`driverId` of a machine).

Prototype readers (what the switch / leave date does there): salary list per month P:7913-7914, P:11971-11973 (a
leaver stays in the month of `leftOn` and earlier); machinery driver list P:11159; payer / receiver options P:11339-11340,
P:15403-15411; field-work staff picker P:13996; driver picker P:14141; attendance P:14561 (also the `staff|n` key);
complete dialog staff P:14798.

## Open questions (full text in RS1b «Open questions»)

RSQ-RS1-1 (who writes), RSQ-RS1-2 («Bütün bağlar»), RSQ-RS1-3 (switch toast text), RSQ-RS1-6 (a person with work
entries), RSQ-RS1-7 (leave date and switch), RSQ-RS1-9 (money format, daily driver detail). Mapped onto pending group RC
questions, not asked again: sub-nav and phone select = Q198 / Q199; search and sort = Q202; phone card switch = Q271;
Escape / outside click = RC1 I-29.

Source check 2026-11-18 (backend vault and owner decisions, full lines in RS1b «Open questions»): Q301 and Q302 are
source answers (a); Q305 changed to b (owner B3: balance blocks, work entries warn); Q306 changed to b (the leave date
goes with the switch-off, no future day, 3.10-registry.md:158), so S-13 / S-15 lose the future-leaver state; Q303 and
Q308 have no source.

## Not verified live

- The warn level of the delete (a person in a work-entry crew): no such person in the owner data (B-17).
- A non-Sahib writer clicking the kassa cell on this tab (seen on the users tab by RS3, B-15).
- The picker effect of a switched-off person (B-28): code only.
- A person with several orchards (the «{orchard}: » prefix of the kassa summary): staff have one orchard each.
- The «İş qeydləri» count > 0 in the detail (same reason as B-17).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                  | input / action                                                                                                                          | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                                         | P:line                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| S-G1 (gate BG1b G-1) | «Sil» on a person with records but zero balance (Elşən, Rauf, Elnur); on one a kassa operation names, no work line; on Nərmin (nothing) | prototype counts work lines only (P:9690); app (owner Q350 b, B3 `OWNER-QERARLAR.md:482`): «Bu qeydlə bağlı {n} qeyd var — …» with one count of every record kind (work lines, attendance, finance events, payments, kassa operations, purchases, machines); live Elşən 44, Rauf 10, Elnur 4; Nərmin «sərbəst silinir»; a kassa operation alone warns. BR-25 extended. Test `bg1bFixR1` «G-1», `registryStaffRs1a` «S-22, S-23»; live `fix-r1/out/staff-delete-fix-*.txt` | P:9690                                   |
| S-G2 (gate BG1b G-2) | «Sil» on Kamran Əliyev (seeded: the orchard owes him 1 600 ₼, as the owner data owes its Quba staff)                                    | the B3 block: «Açıq balans var: −1 600 ₼ — borc bağlanmamış qeyd silinmir. …», «Sil» off; the mock's DELETE answers 422 `3.10.5-balance` (DoD point 5: the state is reachable). Test `bg1bFixR1` «G-2»; live `fix-r1/out/staff-delete-fix-*.txt`                                                                                                                                                                                                                          | P:4118; live `rs1-proto-1280-delete.txt` |
