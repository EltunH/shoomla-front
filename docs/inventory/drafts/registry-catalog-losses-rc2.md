# Inventory: registry «İtki səbəbləri» tab (`losses`): rows, status switch, add / edit / delete, «Bütün bağlar», and the tree-loss reason picker it feeds (S3 RC2)

Status: draft
Scope: group RC (registry catalogue tabs), slice RC2, audit AR-02 part 1 (`docs/AUDIT_2026-11-03.md:170`), plan
`task_plan.md:665-682`. Every tab-specific row of «İtki səbəbləri» on the RC1 frame
(`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`): the base and user rows, the «Mənbə» column, the switch,
the «Yeni itki səbəbi» / «Redaktə — itki səbəbi» modal with its duplicate rules, the delete impact (loss records), the
per-orchard scope and the «Bütün bağlar» merge, the legacy rows «köhnə qeyd (bütün bağlar)», and the reader: the
tree-loss modal reason list (Əkmələr). Not here: the frame itself (RC1), the tree-loss modal (built, gated in A3-PL;
only its reason list is a reader here).
Prototype: P:7111-7113 (seed), P:7645-7651 (`_catTab`, `_lossUserRows`, `lossReasonsOf`), P:9623 (switch tabs),
P:9635 (user row), P:9669 (delete), P:9698 (impact), P:9724 (edit open), P:9736-9740 (switch key), P:9779 (rows),
P:10026 (no detail), P:10048-10053 (cells, row dim), P:13606-13611 (tree-loss list), P:13648-13650 (loss record,
custom reason written to the catalogue), P:6586-6589 (tree-loss «Səbəb» select and custom input), P:16354 (form),
P:16497-16498 (edit), P:16523, P:16566-16567 (create), P:16626 («Bütün bağlar» toast), P:16758 («Yeni səbəb»).
Map: `wiki/prototype/Registry Catalog Logic.md` §1 (`:94-120`), §6 İtki səbəbləri (`:332-344`), «Live checks»
(`:375-376`); `wiki/prototype/Registry Logic.md` §4-§7 for the frame. Every P:line re-read in the 2026-11-03 file on
2026-11-18.
Gate: docs/inventory/gates/registry-catalog-rc.md (one group gate for RC)
API: AN-37 (loss reason catalogue per orchard, open), AN-136 (systemKey + active), AN-5 («Bütün bağlar» merge);
filed with the build (2026-11-18): AN-210 (was AN-new-RC2-1), AN-211 (-2), AN-212 (-3), AN-213 (-4), on top of the
RC1 frame needs AN-202, AN-204, AN-206, AN-207, AN-209.
Built 2026-11-18 on the owner questions' recommendations, answers pending: Q210 a, Q211 a, Q212 a, Q213 a, Q214 a,
Q215 a (frame Q200 a, Q201 a, Q202 a, Q271 a); rows that depend on an answer say «(Q-n, built on recommendation x)».

Draft convention as RC1: `built` only for a piece the app has with a real `path:line`; other rows `api-need` with the
proposed AN; the `plan` column says what the slice does.

## Live runs (2026-11-18)

Script `scripts/parity/s3-rc/rc2-proto.mjs [width] [part]` (helpers `rc1-h.mjs`; parts list, add, edit, switch, warn,
legacy, allfarms, roles), owner data `agri-data-2026-11-03.json` (no user loss reasons, five loss records: «Mexaniki
zədə», «Quruma» ×3, «Köçürüldü»), Sahib on Quba Bağı unless named. Outputs
`scripts/parity/s3-rc/out/rc2-proto-{1280,390}-{part}.txt` (warn and legacy at 1280 only).

### Prototype, observed (live)

- List 1280 (`rc2-proto-1280-list.txt`): title «İtki səbəbləri», «Reyestr · 5 qeyd», primary «Yeni səbəb», no banner;
  columns «SƏBƏB | MƏNBƏ | STATUS» (pointer) + empty; rows Quruma, «Məhsuldar deyil — çıxarıldı», «Zərərverici /
  xəstəlik», «Mexaniki zədə», «Şaxta / dolu», each «baza», a switch (40×22, «Aktivdir») and an empty action cell.
  Cells 13px / 400 #475569, `cursor:auto` (no detail tab), row 52 high; a click on a row opens nothing.
- 390 (`rc2-proto-390-list.txt`): five cards «Quruma | baza | Aktiv» 340×88; a card click opens nothing; a user row
  card «Külək | istifadəçi əlavəsi | Aktiv | Redaktə» (`rc2-proto-390-edit.txt`).
- Add (`rc2-proto-1280-add.txt`): «Yeni itki səbəbi» card 420×266 at 430,317 (fewer than five children, so 420 even at
  1280; 350×260 at 390); one field «Səbəb *» 352×44 (302×44 at 390), placeholder «məs. Dolu», `maxLength` 120; create
  note; «Əlavə et» grey for «», «D», « D », «0», green for «Do», «12», «1,5»; a grey click does nothing; Escape and
  outside click keep it open.
- Duplicates: «quruma», «QURUMA», « Quruma », «Quruma.», «Şaxta/dolu», «saxta dolu», «Mexaniki-zədə» → toast
  ««{typed, trimmed}» səbəbi artıq var (söndürülübsə açarla yandırın).» (shown as a success toast, tick icon), the modal
  stays open, nothing saved. Valid «Dolu test» → toast «Yadda saxlanıldı», row «Dolu test · istifadəçi əlavəsi» with
  switch and «Redaktə et», modal closes; «Dolu test» again and «DOLU TEST» → the duplicate toast, modal open;
  « Su basması » → «Su basması» (trimmed); double click on «Əlavə et» adds one row (7 → 8).
- Edit (`rc2-proto-1280-edit.txt`): «Redaktə — itki səbəbi» 420×341 (350×338 at 390), field prefilled, amber edit
  note, «Yadda saxla» / «Sil» / «Ləğv et». Unchanged save → toast «Dolu test yeniləndi», closes. Rename to «DOLU TEST»
  (case only) → toast ««DOLU TEST» səbəbi artıq var.», modal stays (the row's own name blocks it); to «quruma» and to
  «külək» (another user row) → the same toast; to «Dolu testi» → «Dolu testi yeniləndi», row renamed.
- Delete: «Silinsin?» 880×255 «Dolu testi — İtki səbəbləri siyahısından silinəcək.» + free text; Escape keeps it;
  «Sil» → toast «Dolu testi silindi», row gone. Warn (`rc2-proto-1280-warn.txt`): a tree loss saved in Əkmələr › 1-ci
  kvartal › Fuji with «+ Başqa səbəb…» «Su basması test» adds the row «Su basması test · istifadəçi əlavəsi» to the tab
  and to the tree-loss list (after the base reasons, before «+ Başqa səbəb…»); its delete dialog 880×278 says «Bu
  qeydlə bağlı 1 itki qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).» (12.5px #92400e, line
  19.4px), «Sil» red; confirm → «Su basması test silindi», the reason leaves the tree-loss list, the loss record stays.
- Switch (`rc2-proto-1280-switch.txt`): Quruma off → toast «Quruma — deaktiv edildi», no confirm, opacity .5, title
  «Deaktivdir — seçimlərdə görünmür»; the tree-loss list loses «Quruma» (before: Quruma, Məhsuldar deyil — çıxarıldı,
  Zərərverici / xəstəlik, Mexaniki zədə, Şaxta / dolu, + Başqa səbəb…). With «Dolu test» off, adding «Dolu test»
  again saves (toast «Yadda saxlanıldı»; still one row shown, dimmed) and «dolu test» saves a second, active row; the
  tree-loss list then shows «dolu test». In «Bütün bağlar», «Mexaniki zədə» switched off (global key) dims there; back
  in Quba the row shows active (switch on, opacity 1) while the Quba tree-loss list no longer has «Mexaniki zədə»;
  Quba's own off «Dolu test» shows active in «Bütün bağlar».
- Legacy row (`rc2-proto-1280-legacy.txt`, one string «Köhnə səbəb» put into `userLossReasons`): shown in Quba,
  Şamaxı and «Bütün bağlar» as «Köhnə səbəb · köhnə qeyd (bütün bağlar)» with switch and «Redaktə et»; deleted in Quba
  (free dialog, «Köhnə səbəb silindi») it is gone in Şamaxı too.
- «Bütün bağlar» (`rc2-proto-1280-allfarms.txt`): after «Dolu test» in Quba and «Şamaxı səbəbi» in Şamaxı (Şamaxı did
  not list «Dolu test»): «Reyestr · 7 qeyd», the all-farms banner, both user rows «istifadəçi əlavəsi» (no orchard
  name), «Yeni səbəb» toasts (warning) ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin
  (hər bağın öz kataloqu var).», no modal; the pencil works: «Dolu test» → «Dolu test 2» saved («Dolu test 2
  yeniləndi»).
- Roles (`rc2-proto-1280-roles.txt`): Mühasib and QA-S Baxış: columns «SƏBƏB | MƏNBƏ» only, no switch, no pencil, no
  primary, read-only banner.

### App today

Code read (2026-11-18): no İtki səbəbləri tab (`src/pages/RegistryPage.tsx:7-8` redirects `/registry/losses` to
customers). The catalogue exists only as the read `GET /v1/loss-reasons?farmId=`
(`src/features/plantings/schemas.ts:218-223` `{ id, name, active }`, `src/features/plantings/api/plantingsApi.ts:118`,
`usePlantingQueries.ts:108`), used by the tree-loss dialog. Mock: `src/mocks/plantings.ts:1359-1376` seeds the five
base names for `f1` and `f2` only (all active; no `f3` «Test Bağı», `f4` «Sezon Bağı», `f5` «Böyük Bağ»), the GET
`src/mocks/handlers/plantings.ts:853-863` filters by orchard only (inactive rows would be served), a custom reason
typed in the dialog joins that orchard's list (`handlers/plantings.ts:782-790`, case-insensitive, P:13650).
Live (`rc1-app.mjs` 1280, lead re-run 2026-11-18, `out/rc1-app-1280-sahib.txt`): the tree-loss dialog of `f1k1` lists
Quruma, «Məhsuldar deyil — çıxarıldı», «Zərərverici / xəstəlik», «Mexaniki zədə», «Şaxta / dolu», «+ Başqa səbəb…».

## Elements

| id   | element                                                                                                                                                                                                                                                                        | prototype                                 | status   | ref                                                          | plan                                                                                                                                                                                                                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | Sub-nav / select item «İtki səbəbləri», route `/registry/losses`, title «İtki səbəbləri», subtitle «Reyestr · {N} qeyd» (owner data 5)                                                                                                                                         | P:8614, P:7138, P:16755-16756             | built    | src/shared/config/routes.ts:47                               | after «Vahidlər» in the sub-nav and the phone select; `RegistryPage.tsx:15`, `catalogTabs.ts:35`; live `rc2-app-*-list.txt` «Reyestr · 5 qeyd» = prototype                                                                                                                                                   |
| I-2  | Per-orchard list: base rows in every orchard, user rows of the active orchard; a user row of another orchard is not shown (live: Şamaxı did not list Quba's «Dolu test»)                                                                                                       | P:7645-7648, P:9779                       | built    | src/mocks/handlers/lossReasons.ts:67                         | `GET /v1/loss-reasons?farmId=` (AN-210); the frame reads per orchard (`CatalogView.tsx:32`); live `rc2-app-1280-allfarms.txt` «F Şamaxı rows» = prototype                                                                                                                                                    |
| I-3  | Columns «Səbəb · Mənbə · Status · ''» (write role); view role «Səbəb · Mənbə»                                                                                                                                                                                                  | P:7111, P:9756                            | built    | src/features/registry/catalogTabs.ts:41                      | the frame adds Status / actions for a writer (`CatalogList.tsx:70`); residual: the actions header has an sr-only label «Əməliyyatlar» (RC1 frame)                                                                                                                                                            |
| I-4  | Base rows in order: Quruma, «Məhsuldar deyil — çıxarıldı», «Zərərverici / xəstəlik», «Mexaniki zədə», «Şaxta / dolu»; «Mənbə» «baza»; switch; empty action cell (no edit, no delete)                                                                                           | P:7111-7112, P:10048-10049                | built    | src/features/registry/catalogTabs.ts:38                      | `baseSwitch` (switch on base rows, `CatalogList.tsx:117`), pencil on user rows only (`:119`); seed `src/mocks/lossReasons.ts:21` (five base rows per orchard f1 .. f5, AN-210)                                                                                                                               |
| I-5  | User rows after the base: «{name} · istifadəçi əlavəsi» (with an orchard) or «{name} · köhnə qeyd (bütün bağlar)» (legacy string rows, shown in every orchard); a user name equal to a base name is not shown                                                                  | P:9779, P:7647-7648                       | built    | src/features/registry/catalogTabs.ts:46                      | «istifadəçi əlavəsi» for a row without `systemKey`; legacy rows n-a (Q214, built on recommendation a: the backend starts empty, no LEGACY source); a user name equal to a base name cannot exist (409, I-14)                                                                                                 |
| I-6  | User row: switch + «Redaktə et» (delete inside the edit modal)                                                                                                                                                                                                                 | P:9635, P:10049, P:10052                  | built    | src/features/registry/components/CatalogList.tsx:119         | RC1 pencil + «Sil» in the edit modal                                                                                                                                                                                                                                                                         |
| I-7  | No detail modal: losses is not a detail tab; cells 400 #475569 `cursor:auto`; a row or card click does nothing                                                                                                                                                                 | P:10026-10029                             | built    | src/features/registry/components/CatalogList.tsx:162         | a tab without `detail` keeps plain cells and a plain card head (`:217`); live 1280 cells «13px/400 #475569 auto» and row 52 = prototype, no modal on a row / card click                                                                                                                                      |
| I-8  | The edit toast «Baza səbəbin adı dəyişmir — lazım deyilsə açarla söndürün.» is unreachable (base rows have no pencil)                                                                                                                                                          | P:9724                                    | n-a      | dead branch: base rows get no pencil (P:10049), live         | none; the mock refuses a base rename (409 LOCKED, `src/mocks/handlers/lossReasons.ts:115`)                                                                                                                                                                                                                   |
| I-9  | Status switch on every row; key = tab + name + orchard with an orchard, tab + name (global) in «Bütün bağlar»; toast «{name} — deaktiv edildi» / «— aktivləşdirildi», row .5; no confirm (the app confirms a deactivate, RC1 I-20)                                             | P:9736-9740, P:9747-9751                  | built    | src/features/registry/components/CatalogActiveSwitch.tsx:48  | one `active` per orchard row (Q210, built on recommendation a); deactivate confirmed (owner rule 2026-10-29), activate one click; live toasts, .5, title = prototype; Şamaxı keeps its rows on                                                                                                               |
| I-10 | A switched-off reason leaves the tree-loss reason list of that orchard (live: Quruma); history keeps the reason string                                                                                                                                                         | P:7649-7651, P:13608                      | built    | src/features/registry/api/lossReasonsApi.ts:16               | the dialog reads the catalogue query, active rows only (`src/features/plantings/components/LossDialog.tsx:64`, AN-211; Q210 a); live «W reasons with Quruma off» = prototype at 1280 and 390                                                                                                                 |
| I-11 | «Yeni səbəb» opens «Yeni itki səbəbi»: one field «Səbəb *» (placeholder «məs. Dolu», `maxLength` 120), create note, «Əlavə et» / «Ləğv et»; card 420×266 at 1280 (fewer than five children), 350×260 at 390                                                                    | P:16354, P:16758, P:4229                  | built    | src/features/registry/components/LossReasonFormDialog.tsx:85 | `CatalogFormModal width="compact"`; live 430,317 420×266 (1280) and 20,320 350×260 (390) = prototype; residuals of the shared Modal (z 60, close button aria «Bağla»)                                                                                                                                        |
| I-12 | Save gate: trimmed name ≥ 2 («0», «D», spaces grey; «Do», «12», «1,5» green)                                                                                                                                                                                                   | P:16430                                   | built    | src/features/registry/components/LossReasonFormDialog.tsx:33 | grey = disabled in the app (request button rule), colours = prototype                                                                                                                                                                                                                                        |
| I-13 | Create: needs an orchard; trimmed name written `{name, farm}`; toast «Yadda saxlanıldı»; row appended; audit «— → itki səbəbi: {name} · {orchard}»                                                                                                                             | P:16523, P:16566-16567, P:16441-16442     | built    | src/features/registry/components/LossReasonFormDialog.tsx:65 | `POST {farmId, name}` (AN-210), toast Q203 a; audit by the backend (AN-209); double click one POST (useInFlight)                                                                                                                                                                                             |
| I-14 | Create duplicate: `_nrmNm` equal to an active reason of the orchard or to any base reason → toast ««{typed}» səbəbi artıq var (söndürülübsə açarla yandırın).», the modal stays open, nothing saved                                                                            | P:16566, P:7747                           | built    | src/mocks/handlers/lossReasons.ts:44                         | 409 DUPLICATE (AN-212) → the prototype text on the field (Q215, built on recommendation a: field error instead of a tick toast; `LossReasonFormDialog.tsx:41`). (Q211, source answer: vault R-e `PLAN-registry.md:30` counts switched-off rows too and answers 422 rule `3.10.5-unique`, not 409: to change) |
| I-15 | Create next to a switched-off user reason: not caught (exact or case variant saved again; live «Dolu test», «dolu test»)                                                                                                                                                       | P:16566, P:7649-7651                      | built    | src/mocks/handlers/lossReasons.ts:44                         | caught (Q211, built on recommendation a): every reason of the orchard, off ones too; live «W add same name while off» field error (differs from the prototype on purpose)                                                                                                                                    |
| I-16 | «Redaktə — itki səbəbi» from the pencil: field prefilled, edit note, «Yadda saxla» / «Sil» / «Ləğv et»; 420×341 (350×338 at 390)                                                                                                                                               | P:9724, P:16360                           | built    | src/features/registry/components/LossReasonFormDialog.tsx:85 | live 430,280 420×341 and 20,281 350×338 = prototype; «Sil» last in the DOM, `ms-auto` (RC1 frame, P:4259 `order:3`)                                                                                                                                                                                          |
| I-17 | Edit save: a changed name `_nrmNm` equal to any reason of `lossReasonsOf(orchard)` (its own row included) → toast ««{name}» səbəbi artıq var.», modal stays; else renamed (this orchard's and legacy rows), off key moved, toast «{name} yeniləndi»; unchanged save also saves | P:16497-16498, P:16450                    | built    | src/mocks/handlers/lossReasons.ts:101                        | 409 against every other reason of the orchard (Q211 a), not its own row (Q212, built on recommendation a: «DOLU TEST» saves); the text on the field (Q215 a)                                                                                                                                                 |
| I-18 | Delete impact: loss records (every orchard) whose reason equals the name → warn «Bu qeydlə bağlı {n} itki qeydi var — …»; else free; never blocked                                                                                                                             | P:9698, P:17109-17110                     | built    | src/mocks/handlers/lossReasons.ts:144                        | this orchard's loss records only (Q213, built on recommendation a; AN-213); live warn 12.5px #92400e = prototype, 880×284 vs 880×278 (shared ConfirmDialog, RC1 I-30)                                                                                                                                        |
| I-19 | Delete: removes the row of this orchard and the legacy rows of that name (in «Bütün bağlar»: every orchard's); clears the off keys; toast «{name} silindi»; audit «itki səbəbi: {name} · {orchard}»                                                                            | P:9669, P:9650                            | built    | src/mocks/handlers/lossReasons.ts:131                        | this orchard's row; legacy n-a (Q214 a); the loss records keep the text; audit AN-209                                                                                                                                                                                                                        |
| I-20 | «Bütün bağlar»: banner, merged rows (base + every orchard's user rows de-duplicated by name, «istifadəçi əlavəsi» without the orchard name), «Reyestr · 7 qeyd» in the live run                                                                                                | P:2682-2687, P:7647-7648, P:9779          | built    | src/mocks/handlers/lossReasons.ts:29                         | merge without `farmId` (AN-5, AN-210); status as text, a merged row «aktiv» while any orchard has it on (Q273, built on default a); live «Reyestr · 7 qeyd» = prototype                                                                                                                                      |
| I-21 | «Bütün bağlar»: «Yeni səbəb» toasts ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var).»                                                                                                                                | P:16626                                   | deferred | OQ-2 (owner c: «Bütün bağlar» view only)                     | hidden (Q200, built on recommendation a; `CatalogView.tsx:39`)                                                                                                                                                                                                                                               |
| I-22 | «Bütün bağlar»: switch, pencil, rename, delete stay active and write global keys / every orchard's rows (live: «Dolu test» → «Dolu test 2»)                                                                                                                                    | P:9746, P:16497-16498, P:9669             | deferred | OQ-2 (owner c: «Bütün bağlar» view only)                     | hidden (Q200 a): status as text, no switch, no pencil                                                                                                                                                                                                                                                        |
| I-23 | Off key mismatch: the table reads only the orchard key, the tree-loss list reads the global key too; a reason switched off in «Bütün bağlar» shows active in Quba but is missing from Quba's tree-loss list (live)                                                             | P:9740, P:7650                            | built    | src/features/registry/api/lossReasonsApi.ts:16               | one `active` per orchard row read by the table and the picker (Q210, built on recommendation a); no global key                                                                                                                                                                                               |
| I-24 | Read-only roles: «Səbəb · Mənbə», no primary, no switch, no pencil, read-only banner                                                                                                                                                                                           | P:9753, P:9756, P:16791                   | built    | src/features/registry/components/CatalogView.tsx:41          | RC1 role rule (Q201 a); live `rc2-app-*-roles.txt` = prototype                                                                                                                                                                                                                                               |
| I-25 | Phone 390: cards «{name}», «{Mənbə}», pill «Aktiv» 340×88; user cards with «Redaktə» (opens the edit modal); a card click does nothing                                                                                                                                         | P:2833, P:10066-10068                     | built    | src/features/registry/components/CatalogList.tsx:217         | 340 wide; a writer's card carries the switch (Q271, built on recommendation a), so 90 high vs 88; read roles 88 = prototype                                                                                                                                                                                  |
| I-26 | No İmport / İxrac on this tab                                                                                                                                                                                                                                                  | P:9410-9424                               | n-a      | absent in the prototype on losses (live header list)         | none (test «I-1 … primary «Yeni səbəb»»)                                                                                                                                                                                                                                                                     |
| I-27 | Texts in `az.json` / `en.json`: tab label, «Yeni səbəb», «Yeni itki səbəbi», «Redaktə — itki səbəbi», «Səbəb», «məs. Dolu», «baza», «istifadəçi əlavəsi», «köhnə qeyd (bütün bağlar)», «itki qeydi», duplicate texts                                                           | P:7111, P:9779, P:16354, P:16566, P:16497 | built    | src/shared/i18n/locales/az.json:296                          | `registry.catalog.{tabs,primary,newTitle,editTitle,impact}.losses`, `registry.catalog.losses.*`; «köhnə qeyd» n-a (Q214 a); `npm run i18n:check` ok                                                                                                                                                          |
| I-28 | Mock: loss-reasons list per orchard with `source`, `systemKey`, `active`; create / rename / active / delete handlers with the duplicate rule; impact over `db.losses`; base rows for every orchard                                                                             | P:7111-7112, P:9698, P:16566              | built    | src/mocks/lossReasons.ts:21                                  | `src/mocks/handlers/lossReasons.ts`; no `source` field (BASE = `systemKey`, LEGACY n-a); user / off / warn states reached through the app (add, switch, a typed tree-loss reason), as the prototype live run                                                                                                 |

## Behaviour table (from the prototype source and the live runs; tests red first)

| row       | input / action                                                                               | prototype result                                                                                                    | P:line                |
| --------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------- |
| for I-2   | Quba adds «Dolu test», switch to Şamaxı Bağı                                                 | Şamaxı lists the 5 base rows only                                                                                   | P:7647-7648, P:9779   |
| for I-7   | click a row (1280) / a card (390)                                                            | nothing opens                                                                                                       | P:10026               |
| for I-9   | Quruma switch off                                                                            | toast «Quruma — deaktiv edildi», opacity .5, #cbd5e1, title «Deaktivdir — seçimlərdə görünmür» (app: confirm first) | P:9737-9739           |
| for I-9   | switch it back                                                                               | toast «Quruma — aktivləşdirildi»                                                                                    | P:9739                |
| for I-9   | double click the switch                                                                      | two toasts, ends where it started (RC1 I-20; app: one request at a time)                                            | P:9737                |
| for I-10  | Quruma off, open the tree-loss modal                                                         | list without «Quruma»                                                                                               | P:7650, P:13608       |
| for I-11  | open «Yeni itki səbəbi»                                                                      | 420×266 (1280), 350×260 (390), «Əlavə et» grey                                                                      | P:16354               |
| for I-11  | Escape / outside click                                                                       | stays open (app Modal: closes, RC1 I-29)                                                                            | P:4228                |
| for I-12  | «» / «D» / « D » / «0»                                                                       | grey; a click does nothing                                                                                          | P:16430, P:16436      |
| for I-12  | «Do» / «12» / «1,5»                                                                          | green                                                                                                               | P:16430               |
| for I-13  | «Dolu test»                                                                                  | row «Dolu test · istifadəçi əlavəsi», toast «Yadda saxlanıldı», closes                                              | P:16567               |
| for I-13  | « Su basması »                                                                               | row «Su basması»                                                                                                    | P:16436, P:16567      |
| for I-13  | double click «Əlavə et»                                                                      | one row                                                                                                             | P:16567               |
| for I-14  | «quruma» / «QURUMA» / « Quruma » / «Quruma.» / «Şaxta/dolu» / «saxta dolu» / «Mexaniki-zədə» | toast ««{typed}» səbəbi artıq var (söndürülübsə açarla yandırın).», modal open                                      | P:16566, P:7747       |
| for I-14  | «Dolu test» again / «DOLU TEST» (active user row)                                            | the same toast, modal open                                                                                          | P:16566               |
| for I-15  | «Dolu test» off, add «Dolu test»                                                             | saved (one row shown, dimmed)                                                                                       | P:16566-16567, P:7648 |
| for I-15  | «Dolu test» off, add «dolu test»                                                             | saved as a second, active row; the tree-loss list shows «dolu test»                                                 | P:16566, P:7651       |
| for I-14  | create request fails                                                                         | n-a in the prototype; app: error toast, modal stays                                                                 | P:16567               |
| for I-17  | edit «Dolu test», save unchanged                                                             | toast «Dolu test yeniləndi», closes                                                                                 | P:16497-16498         |
| for I-17  | rename to «DOLU TEST»                                                                        | toast ««DOLU TEST» səbəbi artıq var.», modal open                                                                   | P:16497               |
| for I-17  | rename to «quruma» / to «külək» (another user row)                                           | the same toast, modal open                                                                                          | P:16497               |
| for I-17  | rename to «Dolu testi»                                                                       | toast «Dolu testi yeniləndi», row renamed                                                                           | P:16498               |
| for I-17  | edit with the name emptied                                                                   | «Yadda saxla» grey                                                                                                  | P:16430               |
| for I-18  | delete a reason no loss record uses                                                          | «Silinsin?» free text, «Sil» red                                                                                    | P:17110               |
| for I-18  | delete «Su basması test» (one loss record)                                                   | warn «Bu qeydlə bağlı 1 itki qeydi var — …», «Sil» red                                                              | P:9698, P:17109       |
| for I-19  | confirm delete                                                                               | toast «{name} silindi», row gone, the reason leaves the tree-loss list, the loss record keeps the text              | P:9669                |
| for I-19  | Escape on «Silinsin?»                                                                        | stays open                                                                                                          | P:4108                |
| for I-19  | delete a legacy row in Quba                                                                  | gone in every orchard                                                                                               | P:9669                |
| for I-19  | delete request fails                                                                         | n-a in the prototype; app: error toast, dialog stays                                                                | P:9677                |
| for I-20  | «Bütün bağlar» with «Dolu test» (Quba) and «Şamaxı səbəbi» (Şamaxı)                          | 7 rows, banner, both «istifadəçi əlavəsi»                                                                           | P:9779, P:7647-7648   |
| for I-21  | «Bütün bağlar», «Yeni səbəb»                                                                 | toast, no modal                                                                                                     | P:16626               |
| for I-22  | «Bütün bağlar», rename «Dolu test» → «Dolu test 2»                                           | saved, toast «Dolu test 2 yeniləndi»                                                                                | P:16497-16498         |
| for I-23  | «Bütün bağlar», «Mexaniki zədə» off; back to Quba                                            | Quba row active (switch on) but missing from the Quba tree-loss list                                                | P:9740, P:7650        |
| for I-24  | Mühasib / QA-S Baxış                                                                         | 2 columns, no write controls, banner                                                                                | P:9756, P:16791       |
| for I-25  | 390 user card «Redaktə»                                                                      | edit modal 350×338                                                                                                  | P:10068               |
| no data   | list request fails                                                                           | n-a in the prototype; app: `ErrorState` with retry                                                                  | P:9779                |
| many rows | 30+ user reasons                                                                             | one list, no paging                                                                                                 | P:2836                |

## Readers (what a catalogue change must reach; the builder live-checks each before the commit)

Prototype rule: the tree-loss list `lossReasonsOf(orchard)` (P:7649-7651) = base reasons not switched off (global or
orchard key) + this orchard's and legacy user reasons not switched off, base first; a deactivated reason leaves it, a
renamed one shows the new name, a deleted one is gone, a new one is appended; the first entry is the default
(P:13611). Loss records keep their reason string (P:13648), so renames and deletes never change history.

| reader (app)                                                                                                                                                                                                | what it reads today                                                                                       | prototype reader and what a catalogue change must do there                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tree-loss dialog `src/features/plantings/components/LossDialog.tsx:62` (query), `:93` (first reason = default), `:413-417` (options), `:418` («+ Başqa səbəb…»)                                             | `GET /v1/loss-reasons?farmId=` every row of the orchard, inactive ones too (no `active` filter at `:413`) | P:13606-13611, P:6586-6589: active reasons only, base first; deactivate → gone (live Quruma), rename → new name, delete → gone (live «Su basması test»), new → appended before «+ Başqa səbəb…». The default (first) changes when the first reason goes off |
| Custom reason write: `LossDialog.tsx:181` (`saveReason: isCustom`), mock `src/mocks/handlers/plantings.ts:782-790`                                                                                          | a typed reason joins the orchard catalogue unless equal (case-insensitive) to a listed one                | P:13650: added `{name, farm}` unless equal (case-insensitive) to an active listed reason; it then shows in «İtki səbəbləri» as «istifadəçi əlavəsi» (live «Su basması test»). A name equal to a switched-off reason is added again (RCQ-RC2-2)              |
| History texts: `src/features/plantings/components/PlantingHistory.tsx:92`, `LossVoidDialog.tsx:92`, `ReplantDialog.tsx:158`, `src/features/land/components/ParcelRowCard.tsx:108`, `ParcelTimeline.tsx:189` | the loss record's stored `reason`                                                                         | history: unchanged by a rename / delete / deactivate (P:13648; warn text «silinsə tarixçə köhnə adla qalır»)                                                                                                                                                |
| Finance Ziyan: `src/features/finance/components/WriteOffsView.tsx:334`, `WriteOffDialogs.tsx:132`, mock `src/mocks/handlers/finance.ts:816`                                                                 | the tree-loss row's stored `reason`                                                                       | history (the Ziyan tree row reads the loss record, P:13724); unchanged by catalogue changes                                                                                                                                                                 |
| Delete impact (this slice)                                                                                                                                                                                  | none yet                                                                                                  | P:9698: counts `userLosses` with that reason (every orchard; «Köçürüldü» moves are records too)                                                                                                                                                             |

Mock today vs prototype base rows: the same five base names, but stored as per-orchard copies for `f1` and `f2` only
(`src/mocks/plantings.ts:1359-1376`); `f3`, `f4`, `f5` have no reasons, so their tree-loss dialog lists only «+ Başqa
səbəb…» (code read; the prototype shows the base five in every orchard). No `source`, no `systemKey`, every row
active, and inactive rows are not filtered.

## Proposed API needs (filed 2026-11-18 as AN-210 .. AN-213 in `docs/API_NEEDS.md`)

- AN-new-RC2-1 Loss reason catalogue (extends AN-37): `GET /v1/loss-reasons?farmId=` → `{ id, name, source: BASE |
USER | LEGACY, systemKey | null, active, farmId | null, updatedAt }`, base first then user rows by creation; without
  `farmId` the «Bütün bağlar» merge de-duplicated by name; `POST { farmId, name }`, `PATCH /{id} { name?, active?,
farmId, updatedAt }` (a base row refuses a rename and a delete), `DELETE /{id}?farmId=`; audit by the backend.
- AN-new-RC2-2 Picker read: `GET /v1/loss-reasons?farmId=&active=true` (or the dialog filters `active`), the same
  active rule for the table and the picker (RCQ-RC2-1).
- AN-new-RC2-3 Duplicate rule (409 `DUPLICATE_NAME`, `details.existing`): `_nrmNm` folding against base reasons and
  this orchard's user and legacy reasons, active or not (RCQ-RC2-2, RCQ-RC2-3).
- AN-new-RC2-4 Delete impact on the RC1 shape: `linkedCount` = loss records with that reason, `linkedKind`
  `LOSS_RECORD` («itki qeydi»); scope per RCQ-RC2-4.

## Mock seed needs (every prototype state reachable)

- The five base reasons for every orchard (`f1` .. `f5`), as system rows (switchable, not editable).
- Quba: one user reason with a loss record (warn state, e.g. «Su basması») and one without (free state); one
  switched-off reason (dimmed row, absent from the tree-loss list); Şamaxı: one user reason of its own (per-orchard
  scope and the «Bütün bağlar» merge); one legacy row (`farmId` null, «köhnə qeyd (bütün bağlar)») per RCQ-RC2-5.
- Loss records in `db.losses` with base reasons (owner data: «Quruma» ×3, «Mexaniki zədə», «Köçürüldü») stay.
- Roles and failures as RC1 «Mock seed needs».

## App after the build (2026-11-18)

Own live run `scripts/parity/s3-rc/rc2-app.mjs [width] [part]` (parts list, add, edit, switch, warn, allfarms, roles,
readers), outputs `scripts/parity/s3-rc/out/rc2-app-{1280,390}-{part}.txt`, compared line by line with `rc2-proto-*`.

- Equal: list (head «Reyestr · 5 qeyd», search box, columns, rows, switch 40×22 «Aktivdir» #16a34a, cells 13px / 400
  #475569 `cursor:auto`, row 52, no modal on a row / card click), add modal (430,317 420×266; 350×260 at 390), field
  352×44 / 302×44, placeholder, max 120, create note, gate colours, «Yadda saxlanıldı», trimmed «Su basması», double
  click one row; edit modal (430,280 420×341; 350×338), edit note, «Sil» 45×39 #dc2626, «{name} yeniləndi», rename to
  «Dolu testi»; delete lead, free text, Escape keeps it, «{name} silindi»; warn text 12.5px #92400e; switch toast, .5,
  title; tree-loss list without Quruma, with a typed «Su basması test», without it after the delete; «Bütün bağlar» 7
  rows and the banner; read roles.
- Answer-dependent (built on recommendations): duplicates as a field error, not a tick toast (Q215 a); an off reason
  is caught on create (Q211 a, «W add same name while off»); «DOLU TEST» rename saves (Q212 a); «Bütün bağlar» view
  only: no primary, status as text (Q200 a); the merged status «aktiv» while any orchard has it on (Q273 default a);
  phone card switch, 90 high vs 88 (Q271 a); delete impact of this orchard only (Q213 a, the live count was 1 on both
  sides).
- Accepted app rules / shared frame residuals (RC1): deactivate confirm (owner rule 2026-10-29), Escape / outside
  click close the add / edit modal (OQ-18 / OQ-24, RC1 I-29), grey save disabled, Modal z 60 vs 80 and padding
  26px 34px vs 0 34px, close button aria «Bağla», ConfirmDialog 880×261 / 284 vs 255 / 278, the actions header's
  sr-only «Əməliyyatlar».
- Draft correction: «Readers» said the dialog listed inactive reasons; the removed `useLossReasonsQuery`
  (`src/features/plantings/api/usePlantingQueries.ts:108-113` before RC2) already filtered `active` with `select`. The
  real gaps were the separate query key (a catalogue change never reached the cached list) and the paged read.
- Reader change beyond the draft: a typed tree-loss reason that folds (`_nrmNm`) onto a catalogue reason is saved
  under that reason's name and adds no row (Q211 a «işlətmək»); the off reason stays off (Q272 asks).
- Not live-checked: the history readers (planting history, land row card and timeline, finance Ziyan) read the stored
  record text and are not rewired.

## Open questions (for the group question file `docs/questions/registry-catalog-rc.md`)

- RCQ-RC2-1 One active flag for table and picker. Prototype: the table reads only the orchard key with an orchard
  (P:9740), the tree-loss list reads the global key too (P:7650); a reason switched off in «Bütün bağlar» shows active
  in Quba but is gone from Quba's picker (live). Choices: (a) one `active` per orchard row, used by both the table
  and the picker (no global key; «Bütün bağlar» is view only, RCQ-RC1-3); (b) as the prototype (two keys). Default
  (a).
- RCQ-RC2-2 Create duplicate rule. Prototype: `_nrmNm` against base reasons (also when off) and active orchard
  reasons; a switched-off user reason is not caught, so «Dolu test» or «dolu test» is saved again (live), and the
  toast tells the user to switch it on (P:16566). Choices: (a) 409 against every reason of the orchard incl.
  switched-off ones, with the prototype text ««{name}» səbəbi artıq var (söndürülübsə açarla yandırın).» kept in the
  modal; (b) as the prototype. Default (a): the text already tells the user to switch the old one on. The same rule
  for a custom reason typed in the tree-loss dialog (P:13650 compares case-insensitively with active reasons only):
  (a) match a switched-off one by `_nrmNm` and reuse it instead of a twin.
- RCQ-RC2-3 Case-only rename. Prototype: renaming «Dolu test» → «DOLU TEST» is blocked by the row itself (P:16497,
  live), the toast says «artıq var». Choices: (a) the duplicate check excludes the row itself, so a case or spelling
  fix saves; (b) as the prototype. Default (a).
- RCQ-RC2-4 Delete impact scope. Prototype: the count is over every orchard's loss records by name (P:9698), while
  the delete removes only this orchard's row (P:9669); a same-named reason of another orchard inflates the count.
  Choices: (a) count this orchard's loss records only (the row deleted is this orchard's); (b) every orchard as the
  prototype. Default (a).
- RCQ-RC2-5 Legacy rows. Prototype: old string rows (before 06.10) show in every orchard as «köhnə qeyd (bütün
  bağlar)», and a delete in one orchard removes them everywhere (P:9669, live). The backend starts empty (memory
  «backend starts empty, legacy-data states are n-a»). Choices: (a) n-a: no legacy rows in the app, `source` has BASE
  / USER only; (b) keep a LEGACY source for imported old data. Default (a).
- RCQ-RC2-6 Duplicate message form. Prototype: a toast with the success tick and the modal kept open (P:16566, P:7539
  without a kind). App party form: an inline field error from the 409 (`src/features/registry/components/PartyFormDialog.tsx:80`). Choices: (a) inline
  field error with the prototype text; (b) error toast with the prototype text. Default (a): the app's form pattern,
  the text stays verbatim.

## RCV vault conformance (2026-11-19, task_plan Step 3b)

Rows whose answer changed with the vault check (`784ce74`); tests named, live `scripts/parity/s3-rc/out/rcv-live-*.txt`.

- I-14, I-17: a name clash is 422 rule `3.10.5-unique`, a base-row rename 422 VALIDATION (3.10-registry.md:93-95): built (`registryCatalogRcvUnique` U-1 .. U-3).
