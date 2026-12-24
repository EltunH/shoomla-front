---
type: module
updated: 2026-12-24
tags: [module, registry, parties]
---
# Registry (Reyestr - master data)

> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/a1.md` (users, roles), `a2.md` (parties, staff, settings), `a3.md` (catalogues, files). Wins over older lines of this page where they differ.
> - A form that cannot see an amount locks the field and does not send its key; it used to be able to wipe a stored rate.
> - `seesMoneyWith` is removed. The role editor keeps the owner's Q611 rule, but a stored row with Finance open and money off
>   now reads as money off, because the backend sends no amounts then (BR-159 still open, its text needs a correction).
> - Every catalogue, crew and employee has `delete-impact`; catalogue and party imports and exports exist. The party import
>   runs on `CatalogImportDialog` and takes «Bağ»; the party export has no «Bağ» column under «Bütün bağlar» (request).
> - Units are organisation-wide, every other catalogue is per orchard. A variety's colour is written for the whole
>   organisation, so only a user of all orchards may change it.
> - Search from one character (Q508's default undone); blank settings mean «default» again for row spacing, tara and lot.
> - «Fərdi icazələr» (BR-185) is still ours alone: 404 on the real backend, with its own text.
> - Not added by default: import of employees and opening balances (Q758), `lifespanYears` and `machineCostClass` (Q759).

> **A3-rest R1 (2026-11-08): party sort, balance link, card line (audit AR-04, AR-05, AR-06).** Inventory
> `docs/inventory/registry-party-r1.md` (2 rounds + closeout, `0d79f15`): every labelled header sorts asc / desc / off
> with the prototype comparator, one sort for the whole Registry (owner Q60 on the landowner / supplier sharing); the
> balance links to Kassa «Alacaq» / «Verəcək» by its sign (table and detail); the card line joins every filled cell cut at
> 45. Lists keep the creation order (AN-7), landowner pickers sort by name.

«Reyestr» (registry, master data). Built so far: the «Tərəflər» (parties) group - «Müştərilər» (customers),
«Təchizatçılar» (suppliers), «Torpaq sahibləri» (landowners) - per orchard. It was the template module (phase 6):
later modules copy its shape (feature folder, `schemas.ts`, query keys with `farmId`, MSW handler with the backend
rules, list / detail / form / delete). Status in [[Module Status]].

Sources: prototype extract `C:\Users\user\Desktop\Shoomla Front\docs\design\REGISTRY_SPEC.md` (gaps G-1..G-26,
prototype lines `P:n`), product page `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\modules\Registry.md`,
backend `...\uploads\agri\texniki-hesabat\03-modullar\3.10-registry.md` and `...\uploads\agri\code-sessions\PLAN-registry.md`.

## File map

| Area | Path (repo `C:\Users\user\Desktop\Shoomla Front\`) |
|---|---|
| Barrel | `src/features/registry/index.ts` (exports `PartiesView`, `partyTypeFromSegment`, `useLandownersQuery`, schemas, types) |
| Contract | `src/features/registry/schemas.ts` (`partySchema`, `partyFormSchema`, `NAME_MAX` 120, `PHONE_MAX` 20), `types.ts` |
| API + keys | `src/features/registry/api/partiesApi.ts` (`partyKeys`, `partiesApi`, `PAGE_SIZE` 20) |
| Hooks | `api/usePartiesQuery.ts`, `api/usePartyMutations.ts`, `api/useLandownersQuery.ts`, `hooks/usePartyDialogs.ts` |
| Mapping | `src/features/registry/partyFields.ts` (`toPartyFields`, `toFormValues`, `truncate`, `telHref`), `partyTabs.ts` |
| Roles | `src/features/registry/permissions.ts` (`partyPermissions`) |
| Screens | `components/PartiesView.tsx`, `PartyList.tsx`, `PartyTable.tsx`, `PartyCardList.tsx`, `PartyBalance.tsx`, `PartyActiveSwitch.tsx`, `PartyDetailDialog.tsx`, `PartyFormDialog.tsx`, `DeletePartyDialog.tsx`, `RegistrySectionSelect.tsx` |
| Import / export (group IM) | `src/features/registry/importConfig.ts` (fields, synonyms, templates), `components/PartyImportDialog.tsx`; shared [[ImportModal]] |
| Page | `src/pages/RegistryPage.tsx` |
| Tab list | `src/shared/config/routes.ts` (`PARTY_TABS`, `ROUTES.registryTab`) |
| Mock | `src/mocks/handlers/parties.ts`, seed `seedParties()` in `src/mocks/fixtures.ts`, `replaceParty` in `src/mocks/db.ts` |
| Tests | `src/test/registry.test.tsx`, `e2e/registry.spec.ts` |

Source: the paths above.

## Routes

- `/registry` redirects to `/registry/customers`.
- `/registry/:tab`, tab = `customers` | `suppliers` | `landowners` (`PARTY_TABS`: segment <-> `CUSTOMER` |
  `SUPPLIER` | `LANDOWNER`). An unknown tab redirects to customers. `RegistryPage` renders
  `<PartiesView key={type} type={type} />`: a different tab is a different screen (dialogs and search reset).
- Desktop: the tabs are sub-items of «Reyestr» in the sidebar under the heading «Tərəflər» (see [[Auth and Shell]]).
  Phones: `RegistrySectionSelect` «Bölmə» select above the content (md:hidden) with the three tabs.
- Search text is in the URL: `?q=` (set with `replace`).

Source: `src/app/router.tsx`, `src/pages/RegistryPage.tsx`, `src/features/registry/partyTabs.ts`,
`src/features/registry/components/RegistrySectionSelect.tsx`.

## Screens and states

### List (`PartiesView` -> `PartyList`)
- Page header: title = tab label («Müştərilər» / «Təchizatçılar» / «Torpaq sahibləri»); subtitle «Reyestr · {count}
  qeyd» where count = `meta.total` of the first page of the current query (so it follows the search). Actions:
  «İmport» (writers on one orchard, owner Q161 b / Q162 a) and «İxrac» (every Reyestr reader) work since group IM
  (2026-11-17, section «Import and export» below; before: [[ComingSoon]], Q11, AN-9); primary «Yeni müştəri» /
  «Yeni təchizatçı» / «Yeni torpaq sahibi» for writers when a single orchard is selected.
- Read-only banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə
  müraciət edin.» when the role cannot write parties (`partyPermissions`); the nav level is not used, so the
  Accountant (writes parties, G-17) gets no banner (fixed 2026-10-28, test in `src/test/registry.test.tsx`).
- «Bütün bağlar» selected (S3 RP3, audit AR-03, owner OQ-2 c, 2026-11-15): banner «**Bütün bağlar — yalnız baxış.** Bu
  siyahı hər bağın öz qeydlərindən birləşib. Əlavə etmək, redaktə və ya import üçün yuxarıdan bağ seçin.» (eye icon,
  12px, border hairline, P:2682-2687) and the merged list of every orchard of the user from `GET /parties` without
  `farmId` (AN-5): rows «{name} · {orchard}» (cut at 45 on the joined text, P:9799), each with its own orchard's
  balance, in creation order across the orchards (P:9789-9806), no Status / action column, no create, no «İmport» (Q162 a),
  «İxrac» of every orchard (IM2), a detail without buttons; the search also matches the orchard name. A
  party write in one orchard refreshes the merged list too (gate G-11).
- A Card with `SearchInput` (label «Siyahıda axtar», placeholder «bu siyahıda axtar…»; value trimmed and
  debounced 300 ms before it becomes `q`) and the list.
- States ([[Data States]]): `ListSkeleton` while pending; `ErrorState` with retry; empty `EmptyState` «Bu siyahıda
  hələ qeyd yoxdur.» or, while searching, «Axtarışa uyğun qeyd yoxdur.»; «Daha çox göstər» button while
  `hasNextPage` (page size 20, next page while `page × limit < total`).
- Desktop (md+, [[Table and CardList]]) `PartyTable` columns: «Ad» (button, opens detail), «Növ» (customers only:
  «Fiziki» / «Hüquqi» / «—») or «Kateqoriya» (suppliers only), «Telefon» (`tel:` link, title «Zəng et»), «Ünvan»,
  «VÖEN», «Qeyd» (text cells cut at 45 characters with «…», full text in `title`, P:9637), «Balans» (right),
  «Status» switch and a pencil edit button (both writers only). Inactive rows are dimmed only in an actionable list
  (writer, one orchard; P:10053), not for a read-only role or in «Bütün bağlar»; phone cards the same. Landowners have
  neither Növ nor
  Kateqoriya.

### Detail related records and delete states (S3 RP1, RP2, 2026-11-15)
- Detail (P:9829-9854): after «Qeyd» the row «Mənbə» from the party's `source` («istifadəçi əlavəsi», owner Q142 a); no
  «Kateqoriya» row for a landowner (owner Q141 b). Under the balance the block «ƏLAQƏLİ QEYDLƏR — CANLI» (10.5px / 700
  #94a3b8 caps, border-top #f1f5f9): customers «Satışlar», «Açıq nisyə», «Alınan ödənişlər»; suppliers and landowners
  «Anbar alışları», «Məsrəf / Sərmayə», «Verilən ödənişlər»; «{n} qeyd · {sum}» or «qeyd yoxdur» / «yoxdur». Figures
  from `GET /parties/{id}/summary?farmId=` (AN-3), read each time the detail opens; only the party itself on its own
  orchard (owner Q143 a; the prototype counts by name over the farm filter). The detail «Sil» is #dc2626 (P:4214).
- «Silinsin?» (P:4106-4143, P:17107-17111) reads `GET /parties/{id}/delete-impact?farmId=` (AN-4) when it opens:
  open balance → red box «Açıq balans var: **{amount}** — …», «Sil» off; else linked records → amber «Bu qeydlə bağlı
  {n} satış/ödəniş qeydi var — …» (suppliers, landowners «alış/məsrəf/ödəniş qeydi»); else «Heç bir qeyddə istifadə
  olunmayıb — sərbəst silinir.». Escape and an outside click close it (plain confirm, Q710 a / Q717 a; checked in OB4 `be0df259`; the prototype keeps it, P:4108). «Sil» stays off while the impact loads or failed; a 422 `3.10.5-balance` on confirm
  shows the box with the error's amount. A landowner's lead names «Torpaq sahibləri» (owner Q144 a).
- Mock (MSW): the list balance, the impact and the delete refusal read the party's ledger like the Kassa (AN-2), so a
  payment moves them; a fixture balance (also 0) marks a party settled before the seed.
- Phones (< 820px) `PartyCardList`: one card per party - name (button, opens detail), line «kind · phone» (kind =
  legal form for customers, category for suppliers, P:9912), balance top right in bold ink, badge «Aktiv» /
  «Deaktiv», active switch (writers), «Redaktə» button (writers). Inactive cards at 60 % opacity.

### Balance cell (`PartyBalance`)
Backend value only (AN-2), sign picks label and colour: field absent -> «—»; `null` -> «— hərəkət yoxdur» (grey in the
table, bold ink on cards); `0` -> «0 ₼»; amounts via `formatMoney` (1 240 000 qəpik -> «12 400 ₼», decimals only when
the amount has qəpiks); positive -> blue, title «Alacaq» (receivable); negative -> red, title
«Verəcək» (payable). Plain text: the prototype links it to Kassa & Balanslar, which does not exist yet.

### Active switch (`PartyActiveSwitch`)
`PATCH /parties/{id}` with `{farmId, updatedAt, active}`. Toast «{name} — aktivləşdirildi» / «{name} — deaktiv
edildi»; error toast via `errorMessageKey`. Hint titles «Aktivdir» / «Deaktivdir — seçimlərdə görünmür». An inactive
party stays in the registry but drops out of pickers (R-25).

### Detail (`PartyDetailDialog`, [[Modal]] width `wide`)
Title = party name. Rows (130px label column): «Tip» (Müştəri / Təchizatçı / Torpaq sahibi), «Bağ» («{farm} — bu bağın
tərəfi (digər bağda eyni ad AYRI tərəfdir)»), «Növ» (customers), «Kateqoriya» (suppliers), «Telefon», «Ünvan»,
«VÖEN / rekvizit», «Qeyd», «Balans — canlı». Footer for writers, both on the right: «Sil» (danger outline, deleters
only) then «Redaktə et».

### Create / edit form (`PartyFormDialog`, [[Modal]] width `wide`, full-screen sheet on phones)
- Title «Yeni müştəri» / «Yeni təchizatçı» / «Yeni torpaq sahibi»; edit «Redaktə — müştəri» / «Redaktə —
  təchizatçı» / «Redaktə — torpaq sahibi».
- Fields ([[Field]]; all except Ad carry «(istəyə bağlı)»):

| Field | Control | Shown for | Rule (`partyFormSchema`) | Placeholder |
|---|---|---|---|---|
| Ad | Input, `maxLength` 120 | all | trim, min 2 -> «Ən azı 2 simvol yazın», max 120 | «məs. Rəşad Fermer» / «məs. AqroTing MMC» / «məs. Rəşid Məmmədov və ya Quba Bələdiyyəsi» |
| Növ | Select «—» / «Fiziki» / «Hüquqi» | customers | `INDIVIDUAL` \| `LEGAL` \| empty | - |
| Kateqoriya | Input | suppliers | trim | «məs. Gübrə, Ting, Nəqliyyat…» |
| Telefon | Input `tel`, `maxLength` 20 | all | max 20, only digits `+ ( ) -` and spaces -> «Telefonda yalnız rəqəm, +, boşluq, mötərizə və tire ola bilər» | «məs. +994 50 123 45 67» |
| Ünvan | Input | all | trim, no limit (owner 19.10) | «şəhər / rayon, küçə, bina…» |
| VÖEN / rekvizit | Input | all | trim | «rəsmi qeydiyyat varsa» |
| Qeyd | Textarea | all | trim, no limit | «sərbəst qeyd» |

- Under the fields: create shows the plain note «Qeyd birbaşa Reyestrə yazılır və formada avtomatik seçili olur.»;
  edit shows an amber Callout «Köhnə qeydlər dəyişdirilmir (kağız-dəftər prinsipi) — onlarda əvvəlki ad yazılı qalır.
  Amma ad dəyişsə də hesabat, balans və qalıqda köhnə və yeni ad BİR sətirdə toplanır (tərəf, maliyyə kateqoriyası,
  material, sort).»
- Footer: «Əlavə et» (create) / «Yadda saxla» (edit), grey and inert until Ad has non-blank text (prototype), busy
  while pending; «Ləğv et»; on edit for deleters «Sil» pushed to the far right (opens the delete dialog).
- Mapping (`toPartyFields`): empty optional text is sent as `null`; `legalForm` only for CUSTOMER, `category` only for
  SUPPLIER, otherwise `null`.
- Success: toast «{name} əlavə edildi» / «{name} yeniləndi», dialog closes, list refetches.

### Delete (`DeletePartyDialog`, [[ConfirmDialog]])
Title «Silinsin?», body «**{name}** — {list} siyahısından silinəcək.», advice «Silinən qeydin surəti Audit jurnalına
yazılır. Qeydi saxlayıb seçimlərdən çıxarmaq üçün silmək əvəzinə status açarı ilə deaktiv edin.». Blocked state
(danger Callout «Açıq balans var — borc bağlanmamış qeyd silinmir. Əvvəl Kassa & Balanslarda hesabı bağlayın. Hələlik
yalnız status açarı ilə deaktiv edə bilərsiniz.», confirm disabled) when the row already carries a non-zero
`balance` or after the backend answers 422 `3.10.5-balance`. Success toast «{name} silindi».

Source: `src/features/registry/components/*.tsx`, `src/features/registry/partyFields.ts`,
`src/features/registry/schemas.ts`, `src/shared/i18n/locales/az.json` (`registry.*`, `common.readOnlyRole`),
`docs/design/REGISTRY_SPEC.md` sections 2.1-2.9, `docs/design/VISUAL_DIFF.md`.

## Roles

| Role | Sees module | Create / edit / active switch | Delete | Notes |
|---|---|---|---|---|
| OWNER (Sahib) | yes | yes | yes | - |
| MANAGER (Menecer) | yes | yes | no | backend RBAC R C U |
| ACCOUNTANT (Mühasib) | yes (`view` in the module matrix) | yes | yes | backend RBAC R C U V wins over the prototype's view-only (G-17, Q8) |
| VIEWER (Baxış) | yes | no | no | read-only banner, no switch, no edit column |
| AGRONOMIST, OPERATOR | no | - | - | nav item hidden, route redirects to landing |

- Writes also need a single orchard (`farmId !== null`).
- Accountant: writes parties without the read-only banner (G-17 follows backend RBAC). Until 2026-10-28 the banner
  also showed, because it read the nav level `view`; fixed and covered by a test.

Source: `src/features/registry/permissions.ts`, `src/features/auth/permissions.ts`,
`src/features/registry/components/PartiesView.tsx`, `MORNING_QUESTIONS.md` Q8, `docs/design/REGISTRY_SPEC.md` 1.4, G-17.

## Endpoints and shapes

| Call | Request | Response |
|---|---|---|
| `GET /v1/parties?farmId&type&q&page&limit` | `farmId` required | `Page<Party>`: `data: Party[]`, `meta {page, limit, total, totalCapped}` |
| `POST /v1/parties` | `CreatePartyRequest` | `Party` (201) |
| `PATCH /v1/parties/{id}` | `UpdatePartyRequest` | `Party` |
| `DELETE /v1/parties/{id}?farmId` | - | 204 |

- `Party` (`partySchema`): `id, farmId, type (CUSTOMER|SUPPLIER|LANDOWNER), name, legalForm (INDIVIDUAL|LEGAL|null,
  inferred name), category, phone, address, taxId (inferred), note` (strings or null), `active: boolean`,
  `balance?: int|null` (**not in the backend yet**, AN-2; signed qəpik, + receivable, − payable, null = no movements),
  `createdAt, updatedAt`.
- `CreatePartyRequest` = editable fields `{name, legalForm, category, phone, address, taxId, note}` +
  `clientUuid` (idempotency, `crypto.randomUUID()` per submit) + `farmId` + `type`.
- `UpdatePartyRequest` = partial editable fields + `farmId` + `updatedAt` (optimistic lock) + optional `active`.
- Query keys: `['parties', farmId, 'list', {type, q}]` (`usePartiesQuery`, infinite); landowner picker
  `[...list(farmId, {type:'LANDOWNER', q:''}), 'picker']`, one page of 100, keeps active rows only (client filter;
  the backend's `active=true` parameter from REGISTRY_SPEC 3.1 is not used). Create and delete invalidate
  `['parties', farmId, 'list']` on success, update on settle (also after a 409).
- `useLandownersQuery(farmId)` is the cross-module export used by the land tenure picker ([[Orchards and Land]]).

Source: `src/features/registry/schemas.ts`, `types.ts`, `api/*.ts`, `docs/design/REGISTRY_SPEC.md` section 3,
`docs/API_NEEDS.md` AN-2.

## Backend rules and how the UI reacts

| Answer | Rule / spec | UI |
|---|---|---|
| 422 `VALIDATION` rule `3.10.5-unique` | duplicate name (3.10 / PL:30) | message «Bu bağda bu adda qeyd artıq var.» on «Ad» |
| 422 `VALIDATION` with `details.field` = a form field | field validation | backend `message` on that field |
| 422 `VALIDATION` rule `3.10.5-balance` | delete with open balance (S:152-153) | blocked delete dialog, no toast |
| 409 `STALE_UPDATE` | stale `updatedAt` | toast «Qeyd başqa istifadəçi tərəfindən dəyişdirilib — siyahını yeniləyib yenidən cəhd edin.», list refetched |
| 403 / 404 / network / other | RBAC, other orchard | toast via `errorMessageKey` ([[Auth and Shell]] mapping) |

Name uniqueness follows the **owner rule** (Q9, AN-11): unique per orchard across all three party types, case,
diacritics, `ə`/`e`, `ı`/`i`, spaces and punctuation ignored (prototype `_nrmNm`, P:7638). The backend today checks
per (orchard, type) with only `İ I ı` folding; the frontend needs no change either way because it only shows the
backend answer.

Source: `src/features/registry/components/PartyFormDialog.tsx` (`applyServerError`), `DeletePartyDialog.tsx`,
`PartyActiveSwitch.tsx`, `docs/design/REGISTRY_SPEC.md` 3.4, `MORNING_QUESTIONS.md` Q9.

## Mock behaviour

- Roles: read OWNER, ACCOUNTANT, MANAGER, VIEWER; write + OWNER, ACCOUNTANT, MANAGER; delete OWNER, ACCOUNTANT;
  otherwise 401 / 403 via `guard`.
- List: `farmId` missing -> 422 (field `farmId`), unknown farm -> 404; filter by `type`; `q` matches name, phone,
  taxId, note, category, address (lowercase with az locale; real backend columns unknown, AN-8); sorted by name
  (`localeCompare 'az'`); `limit` default 20, max 100.
- POST: same `clientUuid` returns the first created row (201); duplicate by the owner rule -> 422 `3.10.5-unique`
  with `details.field: 'name'`; new rows get `active: true`, `balance: null`.
- PATCH: row must match id and `farmId` (404); `updatedAt` mismatch -> 409; rename re-checks the duplicate rule.
- DELETE: non-zero `balance` -> 422 `3.10.5-balance` with `details.balance`; otherwise removed, 204.
- Seed (`seedParties`, from the prototype seed, REGISTRY_SPEC section 6), balances in qəpik:
  - `f1` Quba Bağı customers: Bakı Marketləri ASC (LEGAL, 1 240 000), Aaf Meyvə MMC (LEGAL, 820 000), Fermer
    Kooperativi (LEGAL, inactive, 0), Araz Market ASC (address, taxId, note, balance null).
  - `f2` Şamaxı Bağı customers: Şərab Zavodu №2, Gənclik Şərab MMC (1 560 000).
  - `f1` suppliers: AgroKimya MMC («Dərman/gübrə», −640 000), Yara Azerbaijan («Gübrə»), Box Pak MMC («Tara»,
    −120 000).
  - Landowners: Quba Bələdiyyəsi (`f1`, `pty-l-01`), Şamaxı Bələdiyyəsi (`f2`, `pty-l-02`), Vüqar Nəsibov (`f2`,
    `pty-l-03`) - referenced by the land tenure seed.

Source: `src/mocks/handlers/parties.ts`, `src/mocks/fixtures.ts`.

## Decisions and scope cuts

- Form is a centred [[Modal]] like the prototype `catAdd`, not the brief's drawer (Q4, ADR 0005); rule for all
  modules: use what the prototype screen uses.
- Paging with a «Daha çox göstər» load-more button instead of the prototype's full list, because the backend pages 20 /
  max 100 (G-13).
- Backend search `q` instead of the prototype's client search over all columns (G-12, AN-8).
- Column sort built 2026-11-08 (R1): on the loaded rows; across pages it needs the backend `sort` (AN-7). The list order is the creation order.
- Active switch also on phone cards, which the prototype lacks (G-25, owner kept it, Q10).
- A duplicate on create shows the field error; the prototype instead selects the existing party with a toast (G-3).
- Type change (backend PATCH allows it) is not exposed (G-22). Prototype name-keyed mechanisms (base-row overrides,
  tombstones, rename map) dropped (G-23).
- The landowners tab is in the phone «Bölmə» select, which the prototype's select lacks (REGISTRY_SPEC 1.2).
- Name limit 120 in the form vs backend 200 for every text; address / note unlimited by owner rule (AN-10).

Source: `docs/adr/0005-registry-form-modal.md`, `MORNING_QUESTIONS.md` Q4, Q10, `docs/design/REGISTRY_SPEC.md`
section 4, `findings.md`.

## Deviations from the prototype

| Prototype | App | Reason |
|---|---|---|
| İşçilər, Kataloq and Sistem groups in the sidebar | only «Tərəflər» | other tabs not built (audit AR-02) |

## System rows (owner 2026-11-04, A3-sys)

The system seed data (units such as kq, ha, metr; the 7 system materials; system finance categories, task types,
products, varieties) ships with the backend, one copy per orchard with a `systemKey`. It is never edited or deleted,
only deactivated and activated again. Locked keys cannot even be deactivated (backend PLAN-registry R-c; delete 422
`R-33`, R-g): finance categories `LABOUR`, `ORCHARD_PLANTING_LABOUR`, `MONTHLY_SALARY` (Q262 a, Q281 b; mock
`src/mocks/handlers/finCategories.ts:50`) and task types `HARVEST`, `FERTIGATION` (backend `registry.constant.ts:60-62`,
owner decision of 2026-11-30 replacing Q493 a; mock `src/mocks/fieldWork.ts:218`). The prototype does the same: base rows get only the
status switch (P:9737-9749), edit / delete only on user rows (P:10046, P:10049). The AZ name of a system row comes
from i18n by `systemKey`; the backend name is English (R-b). Contract: AN-136 in [[API Needs]].
Exception (owner 2026-11-04, OQ-26 a): on a base variety the name stays locked, but ripening and storage months can be
edited (backend R-m, prototype P:10046).

Check 2026-11-04 (`scripts/parity/a3-sys.mjs`, live, Sahib): the app has no Kataloq screen yet, and Materiallar,
Məsrəf, Sərmayə and Sahə işləri show no edit or delete control on any row; the system material «Parsinka (stolba)»
opens no edit dialog. Nothing to fix now; the rule applies when the Kataloq sections (AR-02) are built.
| import keeps the valid rows and fills empty fields of an existing name (P:9523-9529) | all or nothing, existing names skipped untouched | owner Q160 b, AN-198 (group IM) |
| suppliers imported from the «Torpaq sahibləri» tab (P:9423) | own landowner import and export file | owner Q165 b, AN-196 |
| balance links to Kassa | plain text | Kassa module not built |
| header button «+ Yeni qeyd» (REGISTRY_SPEC 1.3) | type-specific «Yeni müştəri» etc. | not recorded in VISUAL_DIFF; reason not documented |

Aligned and measured (VISUAL_DIFF): save disabled until a name is typed, amber edit note, 130px detail label column,
«Balans — canlı», phone «Bölmə» select, card line «kind · phone», bold «— hərəkət yoxdur», «Redaktə», table cell
padding 20px / header 12px. See [[Visual Parity]].

Source: `docs/design/VISUAL_DIFF.md`, `docs/design/REGISTRY_SPEC.md`.

## Open items

AN-2 balance + `hasMovements`, AN-3 related records (built on the mock), AN-4 delete impact (built on the mock), AN-5
all-orchards list (built on the mock), AN-7 sort, AN-8 search
columns, AN-9 import / export (built on the mock in group IM: AN-196 .. AN-199), AN-10 text limits, AN-11 name rule on the backend, AN-12 effective permissions - see
[[API Needs]]. Owner questions Q4, Q8, Q9, Q10, Q11 are answered - see [[Open Questions]].

The other registry tabs are built (groups RC / RS, then BW8b .. BW8d, see «Backend contract (BW8b)» below): İşçilər,
Günəmuzd kateqoriyaları, Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə
kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr. Gate BG1a (2026-12-01, round 1,
`docs/inventory/gates/bg1a-registry-catalogues.md`) checked the catalogue tabs live. Their prototype columns, forms and
backend gaps are in `REGISTRY_SPEC.md` section 5. The catalogue «İmport» / «İxrac» is built on four tabs (BF1
Materiallar, BF1x Günəmuzd kateqoriyaları, Sortlar, Əməliyyatlar; see the two sections below).

Source: `docs/API_NEEDS.md`, `MORNING_QUESTIONS.md`, `docs/design/REGISTRY_SPEC.md` section 5.

## Gates BG1a and BG1b (Phase BG, 2026-12-01 .. 2026-12-02)

- BG1a catalogues (report `docs/inventory/gates/bg1a-registry-catalogues.md`, closeout `.closeout.md`, `950367a`):
  round 1 4 bug / 12 risk / 22 nit, round 2 (44 min) 0 bug / 2 risk / 5 nit, `Result: closed`. Fixes: a unit name that
  equals a system unit is the field error (G-1, `systemLabels.ts` `unitLabelClash`); the Ziyan picker shares the units
  cache (G-2); Vahidlər writes only for an Owner of every orchard (G-3); a look-alike finance category in the quick add
  shows «Oxşar ad var: …» with «Mövcudu seç» / «Yenisini yaz» and writes nothing until a choice (G-23), a hand pick
  clears that note (G-39, `useQuickFinCategory.ts` `clear`); task norm placeholders from the other orchard / «Bütün
  bağlar» (G-15, G-16). Nits left: G-40, G-42 .. G-45.
- BG1b people, roles, settings, parties (report `bg1b-registry-people.md`, closeout `59908e2`): round 1 10 bug / 12
  risk / 35 nit (1 h 47 min), round 2 (32 min) 0 bug / 1 risk / 1 nit, `Result: closed`. Fixes: the employee delete
  warning counts every record naming the person (G-1); «Bütün bağlar» day-labour categories get a «Bağ» column (G-12,
  Q609 a); the women's rate is optional («.» keeps «Əlavə et» on, G-14, G-59); a user is saved only with an orchard and
  its role (G-19); last sign-in column (G-20); the kassa refusal of an inactive user says why (G-21); «Yeni rol» /
  «Rolu sil» only for a writer of every farm (G-30); the «Silə bilər» toggles now gate the deletes of land, plantings,
  materials and finance (G-31, mock 403 `deleteRefusal`), so the RE5 note «change nothing yet (Q580)» no longer holds;
  settings PATCHes go one at a time with the latest token (G-36); party import counts a refused file and an in-file
  repeated name is XƏTA (G-49, G-50, Q610 a); AN-288 (`partyName` on opening balances), AN-289 (stable `code` on import
  row errors), BR-85 (party search columns, `docs/backend/REQUESTS-2026-12.md`).
- G-58 (an Operator at Maliyyə «Baxır» with «Pul məbləğlərini görür» off still sees the Maliyyə amounts) is owner
  question Q611: default a («—», backend R-63), Built still b (prototype P:7871) because a needs 146 nullable money
  fields (192 type errors in 37 files, probe reverted); exports already follow the toggle. Own slice after the answer.
  Answered 2026-12-06 with an owner rule (Finance ≥ «Baxır» ⇒ money on, no switch); built in OA4, see «Changes
  2026-12-06» below.

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items FF-a and FF-b of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff»; table
`docs/inventory/drafts/ff-frontend-fixes.md`; gate `docs/inventory/gates/ff-frontend-fixes.md` (closeout `Result:
closed`).

- Users (Q622 a, `49827884`, gate G-4 `a1ac198f`): the user form has «İşçi (istəyə bağlı)»: «— bağlı deyil» then every
  active İşçilər person of the Sahib's orchards as «{ad soyad} · {bağ}» (the stored one also when switched off). A create
  sends `employeeId`; an edit opens on the stored link, sends `employeeId: null` to remove it and no `employeeId` key
  when «İşçi» is left as it opened (BR-71 «absent = unchanged»); the mock answers 422 `field: employeeId` for an unknown
  or switched-off person (OD-a-2).
- Roles: «Yeni rol» sends `baseRole: "VIEWER"` only while `GET /v1/roles?farmId=` answers the organisation shape (Q588
  a), `{clientUuid, name}` once the per-farm rows answer (Q482 a, BR-10b) (FF-a-1, `d4a42e4e`); a per-farm level /
  toggle write 403 shows the common «no access» text, organisation writes, create and delete keep «Rolları yalnız bütün
  bağları əhatə edən Sahib dəyişə bilər.» (FF-a-3, `f9d8c6e5`). FF-a-2 not changed: the contract has no CSRF mechanism.
- Catalogues: a product category rename clash reads 422 `3.10.5-unique` and names `details.existing.name` (FF-b-1,
  `47c083cf`); a finance category clash names the row's `type` as `details.existing.kind` (FF-b-2, `98c33c7e`); a
  material delete blocked by stock labels the quantity by the row's own unit (FF-b-3, `add81298`).
- Staff and crews (FF-b-5, `4ad47db2`): `balance` is read in the backend's sign (positive = the farm owes); the screens
  still print «−800 ₼ — veriləcək» (P:9862, P:4118).
- FF-b-6 not changed: the party form phone rule (≤ 20, P:16421-16423) and the import's ≥ 5 digits (P:9492) both follow
  the prototype.

## Materials catalogue import and export (BF1, group BF, 2026-12-02)

Owner Q250 a (RC6 I-40, gate BG1a G-19). Inventory `docs/inventory/drafts/bf1-materials-import.md` (19 rows: 12 built,
5 api-need, 1 deferred M-10 Q160 b, 1 n-a M-17 Q162 a); map [[Registry Import Logic]]; gate `docs/inventory/gates/bf-group.md`
section bf1: `Result: pass` (nits G-1 .. G-3 on row texts only).

- `244ec01e` (budget `680e12b5`): Reyestr › Materiallar header «İmport» / «İxrac» with the shared [[ImportModal]] on the
  owner template `Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi` (`sources/import-sablonlar/4-materiallar.csv`).
  «İmport» only for a catalogue writer of one farm (Sahib, Menecer, teskilat@; not Mühasib, Baxış, Aqronom, «Bütün
  bağlar», an archived farm: Q161 b, Q162 a); «İxrac» for every reader (Q131 b).
- Rows: all or nothing (Q160 b), a name the farm holds is DƏYİŞİKSİZ and never filled (also a base row by its az label,
  Q640 a); name 2 .. 120 (Q168 a; Q542 b «as the form»); «Vahid» an active unit by name or short, empty = piece, else
  XƏTA (Q637 a); «Doza vahidi» ml/100L, g/100L, L/ha, kq/ha (empty with a dose = ml/100L); the header «PHI (gün)» is
  recognised («phı» synonym, Q638 a, the prototype loses it).
- Mock routes `POST /v1/imports/materials` (BR-96, `src/mocks/handlers/materialsCatalog.ts` `planMaterialImport`) and
  `GET /v1/materials/catalog/export` (BR-97: `agri-reyestr-materials-{YYYY-MM-DD}.csv`, BOM, quoted, «;», CRLF, «Mənbə»
  «baza» / «əlavə», «Status»); AN-9. «Bütün bağlar» was «a name once» until gate BF1x G-3: since `a599bf9f` each
  orchard's own rows with a last column «Bağ», as the three BF1x exports (Q645 a; BR-97 and inventory M-20 / B-19
  changed). Audit lines M-21 / M-22 (api-need, BR-96 / BR-97, below).
- Tests `src/test/bf1MaterialsImport.test.tsx` (9 red first, +2 red-green later; «M-20, B-19» added in `a599bf9f`); live
  `scripts/parity/bf/bf1-materials-import-app.mjs` 1280 / 390.

## Catalogue import and export of the other catalogues (BF1x, 2026-12-02)

Owner Q250 a rest (and Q233 b for sorts). Inventories `docs/inventory/drafts/bf1b-workers-categories-import.md` (25
element rows W-1 .. W-25, Günəmuzd kateqoriyaları), `bf1c-varieties-import.md` (24, S-1 .. S-24, Sortlar),
`bf1d-operation-types-import.md` (24, T-1 .. T-24, Əməliyyatlar); BF1 materials has 22 (M-1 .. M-22). Owner questions
`docs/questions/bf1x.md` Q641 .. Q645, Q650, Q651 (see [[Open Questions]]). Gate `docs/inventory/gates/bf1x-group.md`.
Commits `git log 24359ada..4f7f6833`.

- One shared dialog: `src/features/registry/components/CatalogImportDialog.tsx` (generic `CatalogImportProps<F>`, on
  [[ImportModal]]); each tab is a thin config: `MaterialImportDialog.tsx` (BF1 refactored onto it, its 9 tests green),
  `WorkerImportDialog.tsx` (BF1b `6634fa36`), `VarietyImportDialog.tsx` (BF1c `5e8091ca`), `TaskImportDialog.tsx` (BF1d
  `cd201df9`). Budget raises in their own commits `e0deb2fe`, `36efc88b`, `18e200f6` (app 730.2, mock 320.5 KB at
  build time, repo `progress.md`).
- Who: «İmport» for a catalogue writer of one farm (Sahib, Menecer; 403 `FORBIDDEN_SCOPE` otherwise, BR-99 / BR-101 /
  BR-103), as BF1; «İxrac» for every reader of the catalogue (Q131 b). Every write is all or nothing (Q160 b); a name the
  farm already holds (on or off, a base row by its stored name or shown label) is DƏYİŞİKSİZ and never filled.
- Günəmuzd kateqoriyaları (BR-99 import `POST /v1/imports/worker-categories`, BR-100 export `GET
  /v1/worker-categories/export`; mock `workerCategories.ts` `planWorkerImport`): template `Kateqoriya adı;Kişi ₼/gün;Qadın
  ₼/gün` (`sources/import-sablonlar/3-gunemuzd-kateqoriyalari.csv`); empty «Kişi ₼/gün» is XƏTA «Kişi ₼/gün boşdur», the
  women's rate may be empty (Q641 a); a name of a live İşçilər person is XƏTA (one name space, Q318 a / Q650 a); rates
  0.01 .. 1 000 000 ₼, «22,5» = 22.5, more decimals round to qəpik like the form (gate G-7). New rows `payType` DAILY.
- Sortlar (BR-101 `POST /v1/imports/varieties`, BR-102 `GET /v1/varieties/export`; mock `varieties.ts`
  `planVarietyImport`): template `Sort adı;Məhsul;Yetişmə;Saxlama` (`5-sortlar.csv`); «Məhsul» a live active product of
  the farm; «Yetişmə» a season label or a month name (İyun, İyul → Yay; Avqust → Yay sonu; Sentyabr .. Noyabr → Payız;
  the table is the frontend's proposal, Q642 a, awaiting the owner); «Saxlama» «5» / «5 ay» → 5-5, «4-6» → 4-6, else
  XƏTA (Q643 a); the export writes storage «{min}-{max}» so it reads back.
- Əməliyyatlar (BR-103 `POST /v1/imports/task-types`, BR-104 `GET /v1/task-types/export`; mock `taskTypes.ts`
  `planTaskImport`): template `Ad;Vahid;Norma (adambaşı/gün)` (`6-emeliyyat-novleri.csv`); empty «Vahid» = the farm's
  «cərgə» unit, «müşahidə (kəmiyyətsiz)» = observation task (Q644 a); an unknown unit is XƏTA (Q637 a precedent, so the
  owner template row «Qış budaması;ağac;40» is XƏTA until «ağac» is a farm unit); the norm is the farm's hand norm
  (BR-29). The modal title is the prototype `lbl` «İmport — Əməliyyat növləri» (P:9416; gate G-1, `fa6021af`), not the
  tab label.
- «Bütün bağlar» export (Q645 a, all four tabs): each orchard's own rows (and norm) with «Bağ» as the last column, as
  the list shows them. Until FX5 import did not read that column; since FX5d (Q651 a) it does, see the FX5 section below.
- Audit lines asked of the backend (gate G-2 .. G-5, `09a0e523`; inventory rows W-24 / W-25, S-23 / S-24, T-23 / T-24,
  M-21 / M-22, api-need AN-9): import «{label} — CSV/paste: {created} yeni · {skipped} dəyişiksiz» (P:9562; the
  prototype's five counts are in the element column), export «— → {fileName} ({rowCount} sətir) — {label}» (P:14321);
  labels «Materiallar», «Günəmuzd kateqoriyaları», «Sortlar», «Əməliyyat növləri» (P:9413-9416). The mock writes none.
- Open: Q651 (gate round 2 G-11): a «Bütün bağlar» file picked back into one orchard fails on every tab, the second
  orchard's same names are XƏTA «faylda təkrar ad» and all or nothing writes 0, while the export toast says «import
  formatı ilə uyğundur». Default a (import recognises «Bağ» and skips other orchards' rows), built a in FX5d
  (`040902e7`). Nits left: G-9 (a switched-off product reads «naməlum məhsul»), G-10 (no upper bound on the norm, as the hand
  input), G-12 (stale text in W-9 and M-20), G-8 second half.
- Gate: round 1 (20:15-20:49, 34 min, one worker-medium) fail 1 bug / 4 risk / 5 nit; fixes `fa6021af` (G-1),
  `a599bf9f` (G-3), `09a0e523` (G-2, G-4, G-5), `39a66bda` (G-6 .. G-8), live check `d9f5b40a`; round 2 (21:03-21:09,
  6 min, worker-deep) pass, 0 bug / 0 risk / 4 nit (`4f7f6833`).
- Tests `src/test/bf1bWorkersImport.test.tsx`, `bf1cVarietiesImport.test.tsx`, `bf1dTaskTypesImport.test.tsx` (10 + 10 +
  10 seen red first); RC4 / RC5 «no import yet» tests updated.

## Contract leftovers and owner defaults (group FX5, 2026-12-02 .. 2026-12-03)

Repo `task_plan.md` «Phase FX5» (the P2 mappings and bounds of `docs/backend/main-2026-11/FRONTEND_FIXES.md` plus owner
defaults). Inventories `docs/inventory/drafts/fx5a-error-mappings.md`, `fx5b-import-amount-caps.md`,
`fx5c-geometry-loss-salary.md`, `fx5d-owner-defaults.md`; owner questions `docs/questions/fx5.md` Q652 .. Q658 (all
built on Default a, see [[Open Questions]]); gate `docs/inventory/gates/fx5-group.md`. Commits `git log
e84fbe6c..a77b4b91`; budget raises in their own commits (`0bbc64b8`, `5d779ca9`, `cfe46cb3`, `e996b1ff`; app 731.5 /
731.5, mock 321.2 / 321.2 KB, repo `progress.md`).

- Task types (FX5a `c6356647`, Q652 a): a WATER («Suvarma») type with a completed (or PARTIAL) line carrying water hours
  cannot move to another group: 422 `3.10.5-water-facts` (`api/openapi.json:35218`) shows «Qrup dəyişmir: bu növdə su
  saatı yazılmış tamamlanmış iş var. Başqa qrup lazımdırsa, yeni iş növü yaradın.» under «Qrup» (`aria-invalid`), no
  toast, the dialog stays (`TaskTypeFormDialog.tsx:141-145`, key `registry.catalog.tasks.form.waterFacts`). Moving to
  WATER is free. When the unit and the group break together the mock answers the unit rule first (`3.10.5-unit`);
  the real backend's order is not verified. Mock `src/mocks/handlers/taskTypes.ts`.
- Users (FX5a, Q653 a): the organisation's account mails (invite, resend, reset link) are capped at 100 per rolling
  24 h; 429 `3.2.5-mail-limit` (`api/openapi.json:24389`, `:25501`, `:25612`) toasts «Bu gün üçün məktub limiti doldu
  (24 saatda 100: dəvət, təkrar dəvət, şifrə linki). Bir az sonra yenidən cəhd edin.», nothing created, the dialog
  keeps its fields (`UserFormDialog.tsx:94-95`, `:313-314`). The link intervals (`3.2.4-link-interval`, mock resend
  `3.2.4-9`) keep the generic 429 text. Mock counter `src/mocks/db.ts` `ownerMails`, `users.ts` `mailRefused` (a refused
  create counts no mail). FX5a-13 n-a: only the Sahib reaches the users screen and the Sahib is organisation-wide.
- Imports (FX5b `a0d20071`, gate G-4 `24f14398`, Q654 a): the four catalogue imports and the party import check the
  backend's caps before sending with the shared `src/shared/lib/importCaps.ts` (rows > 20 000 → «Faylda 20 000-dən çox
  sətir var — hissələrə bölüb ayrı-ayrı import edin»; > 102 400 characters or a JSON write body > 100 KB in UTF-8 bytes
  → «Fayl çox böyükdür (100 KB-dan çox) …»), 0 requests, «Yaz — 0 qeyd» off; the same texts on a backend 400 / 422 /
  IM-format past line 20 001. See [[ImportModal]] «Import caps». The four catalogue mocks now answer the 400 body cap
  first, as parties and the journal (G-4).
- Günəmuzd rates (FX5b, Q655 a): «Kişi ₼/gün» and «Qadın ₼/gün» above 1 000 000 ₼ (100 000 000 qəpik,
  `api/openapi.json:35566`, `:35580`) turn save off with «Ən çox 1 000 000 ₼» under the field
  (`WorkerCategoryFormDialog.tsx:117-118`, `:201`); the mock create / patch refuse a rate above it (422 VALIDATION).
- Staff (FX5c `2be2a799`, Q657 a): 403 `FORBIDDEN_SCOPE` `3.10.5-pending-salary` (an employee still owed a salary month,
  a role without «Maaşı dəyişə bilər») shows «Bu işçinin ödənilməmiş maaş ayı var — bu dəyişikliyi yalnız maaşı görən rol
  (Sahib, Mühasib) edə bilər.» on delete (`CatalogDeleteDialog.tsx:80-81`, the «Silinsin?» dialog stays), under the
  edit dates (`StaffFormDialog.tsx:220`, `:224`) and on the status cell (`StaffStatusCell.tsx:56`); a salary amount /
  pay day refusal keeps the generic 403. Mock `employees.ts:381-390` with `finance.ts` `isOwedSalary`. The rule is only
  in the BX1 read of the backend, not openapi: BR-106, AN-332. Gate nit G-8: the text names roles while the rule is the
  toggle (for the owner with Q657).
- «Bağ» column (FX5d `040902e7`, Q651 a, Q658 a): a «Bütün bağlar» catalogue export imports back into one orchard. The
  dialog sends every row with the «Bağ» cell last (`importConfig.ts` `catalogImportCsv`, only when a row has a cell);
  the backend decides: another orchard's line skipped with reason `OTHER_FARM` (listed DƏYİŞİKSİZ «— başqa bağ»,
  counts «… · başqa bağ — N»), an empty cell = the picked orchard, an unknown name XƏTA «bu bağ tapılmadı» (all or
  nothing). «Bağ» is mapped only by its header (`ImportField.headerOnly`). The write toast keeps the backend's
  `skipped` total (other orchards' lines included). Mock helper `src/mocks/handlers/parties.ts` `farmScopedRecords` in
  the four planners; app schema `catalogImportResultSchema` (AN-333; BR-96 holds the rule, BR-99 / BR-101 / BR-103 point
  to it). The mock folds names against the caller's farms, the backend the organisation's (gate G-10, stated in BR-96).
- Tests (seen red first per the inventories' «Build result»): `src/test/fx5aErrorMappings.test.tsx` 14 (8 red),
  `fx5bImportAmountCaps.test.tsx` 20 + 3 for G-4 (18 red, then 8 of 23 red for G-4), `fx5cGeometryLossSalary.test.tsx`
  17 (12 red), `fx5dOwnerDefaults.test.tsx` 9 (8 red); `registryManagerBw4.test.tsx` M-15 moved to the Q657 a text.
- Gate: round 1 (2026-12-02 23:05-23:35, two worker-medium) fail on one risk G-4 (a 102 400-character party CSV passed
  the character check but its body, 102 465 bytes, hit the 100 KB 400) and 10 nits; fixes `24f14398`, docs `bed1e66d`;
  round 2 (23:46-00:11, worker-deep per `progress.md`; the report header says worker-medium) pass, 0 bug / 0 risk
  (`a77b4b91`). Open nits: G-7 (`sectionGapCm` named on a parcel without sections shows nothing), G-8, G-9, G-12 (a
  6 018-row Günəmuzd write waits about 90 s on the paged list refresh before its toast), G-13 (ref drift FX5b-3).

## Gate nits closed (group NT / NTF, 2026-12-04)

Inventory `docs/inventory/drafts/nt-gate-nits.md`, gate `docs/inventory/gates/nt-group.md` (Result: pass, 0 bug / 0
risk / 4 nit, all four fixed in NTF).

- Variety import, off product (NT-6, NT2 `0cdcf0de`, BF1x G-9): a row naming a switched-off product is still refused
  (backend rule, BR-101) but now reads az «məhsul «{{value}}» deaktivdir», en «product «{{value}}» is switched off»
  (`registry.varietyImport.errors.PRODUCT_OFF`, `VarietyImportDialog.tsx`), not «naməlum məhsul». Owner Q702 Default a
  ([[Open Questions]]). Real backend: `POST /v1/imports/varieties` 404, not reachable.
- Catalogue import toast (NT-9, NT2 `0cdcf0de`, FX5 G-12): `CatalogImportDialog.tsx` starts the list invalidations
  without awaiting them; the toast and the close follow the write's answer (live 335 / 363 ms with the list read held
  4.4 s, 1280 / 390).
- Task norm bound (NT-27, BF1x G-10): api-need AN-368 / BR-139; no frontend maximum until the backend states it.
- Settings note (NT-34, NTF `79039938`, gate NT G-1): Reyestr › Tənzimləmələr shows the owner's settings-only text
  (Q468 a) in the [[Callout]] `readOnly` frame for a non-writer (`SettingsView.tsx`), as the P:286 banner (984×35 /
  362×50). The Müştərilər / Məhsullar banners use the same tone since NT-10 (`381c46c7`).
- Docs (NT3 `16e92b05`): stale texts of the BF / BF1x / FX5 inventories fixed (NT-12 .. NT-22); NT-32 (bf1c S-7 limit
  120, not 90) in `0cdcf0de`.
- Seen, not fixed (`nt-gate-nits.md` «NTF build»): at 390 the Reyestr banners sit under the «Bölmə» picker; the
  prototype lists the banner first.

## Import and export (group IM, 2026-11-17)

Audit AR-16. Owner answers `docs/questions/import-im.md` Q160 .. Q179 and `MORNING_QUESTIONS.md` Q180 .. Q186 (Q180,
Q181 still open, default a = as built). Map: [[Registry Import Logic]]. Inventories (complete) in repo
`docs/inventory/`: `registry-import-modal-im1a.md`, `registry-import-save-im1b.md`, `registry-export-im2.md`; gate
`docs/inventory/gates/registry-import-im.md` (one group gate with materials and field work, see [[log]]).

- IM1a `eab6511`: header «İmport» opens the shared [[ImportModal]] «İmport — {list}» (prototype «S6», P:4640-4689):
  paste box, CSV or `.xlsx` file (owner Q166 b: read in the browser by `read-excel-file` 9.3.14, loaded only when an
  `.xlsx` is picked; `worker-f` pinned 0.1.21 in `overrides`), «Nümunə şablon (CSV)» (the owner's template files, Q164 a;
  customers with «Hüquqi», Q167 a), «İlk sətir başlıqdır», column mapping with the prototype's auto map. Parsing and
  mapping are a pure client module `src/shared/lib/importTable.ts`. Hidden without party write and in «Bütün bağlar»
  (Q161 b, Q162 a: the same `canWrite` as «Yeni»). Escape and an outside click close it (OQ-18 / OQ-24), not while a save
  runs; with text typed they ask first (Q717 a, OB3 `2c1e8a7e`). The «Torpaq sahibləri» tab imports landowners (Ad, Telefon, Ünvan, VÖEN, Qeyd; Q165 b, AN-196).
- IM1b `5f3d1ae`: the backend dry run of the mapped rows (debounced 300 ms, keyed on the payload; AN-197, mock
  `POST /v1/imports/parties` in `src/mocks/handlers/parties.ts`) gives the preview: counts «{n} yeni · {n} dəyişiksiz
  (ötürülür) · {n} xəta» (Q182 a), a badge per row YENİ / DƏYİŞİKSİZ / XƏTA (Q183 a), every error row or one of the
  first 40, at most 60. «Yaz — N qeyd» shows the backend's `writable`: 0 with any XƏTA row (Q160 b all or nothing,
  Q184 a); an existing name is skipped, never filled (AN-198); toast «İmport: {created} yeni, {skipped} ötürüldü».
  Rules: name 120 characters and the form's name rule across the types (Q168 a), «Fiziki» / «Hüquqi» in any
  Azerbaijani case (Q167 a, Q186 a), the phone limit 20 as the form (Q185 a); one leading `'` per cell is dropped
  (Q169 a). A saved party shows «Mənbə» «import» (Q142 a).
- IM2 `eba7bb0`: header «İxrac» downloads the tab's party list as CSV with no drawer (P:274-276, `_regExGo`
  P:14289-14321; AN-199, mock `GET /v1/parties/export`): BOM, quoted cells, CRLF, creation order, header
  `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status` (landowners without «Növ», their own file, Q165 b), «Mənbə» «import ·
  {bağ}» / «əlavə · {bağ}» (Q170 b); formula-like cells get a leading `'` (`formulaSafe` in
  `src/mocks/handlers/exports.ts`, AN-195, party file only); every Reyestr reader and «Bütün bağlar»; one request per
  double click. An exported file pasted back imports as all DƏYİŞİKSİZ (tested).
- Gate fixes `a0652e8` (G-6: a failed dry run is tried again on the next input, the same text too; G-7: «Yaz» shows 0
  and grey until the answer for the current text), rows `2a3dc98`.
- Tests: `src/test/registryImportIm1a.test.tsx`, `registryImportIm1b.test.tsx`, `registryExportIm2.test.tsx`, unit
  tests of `importTable` (all seen red first).

## Tests

- `src/test/registry.test.tsx` (6): lists the selected orchard's customers only (no `f2` rows); creates a customer
  and sees it in the table; duplicate name in another case and dotless/dotted i («BAKI MARKETLƏRİ ASC») shows the
  name error; a party with an open balance cannot be deleted (confirm disabled); the Viewer sees the banner, no create
  button, no switch; a name used by another party type in the same orchard («aaf meyve mmc» vs customer «Aaf Meyvə
  MMC») is a duplicate (Q9).
- `e2e/registry.spec.ts` (Playwright projects `desktop` and `phone`): log in at `/registry/customers`, create «E2E
  Müştəri <timestamp>», find it in the table or the card list, reload and stay signed in, no console errors.

Source: `src/test/registry.test.tsx`, `e2e/registry.spec.ts`, `playwright.config.ts`.

Related: [[Auth and Shell]], [[Orchards and Land]], [[Roles and Permissions]], [[Business Rules]], [[UI Patterns]],
[[index]].

## Catalogue names (BW1, 2026-11-19, owner Z-18 / Q451 b)

- Unique key = backend `catalogue_name_key`: only letter case and i / ı / I / İ fold (vault `3.10-registry.md:95`,
  backend `FoldCatalogueNames.ts:28`); the mock `nameKey` in `src/mocks/names.ts`. «Kələm» and «Kelem» are two names.
- Similar names (the prototype `_nrmNm` fold, P:7747: ə/e, ö/o, ü/u, ç/c, ş/s, ğ/g, spaces, punctuation): every
  catalogue list answers `?similarTo=` with the live rows that only look alike (never the equal one, that is the 422).
  The unit, product, variety, task type, material, finance category, employee (full name), worker category and party
  forms show the amber note «Oxşar ad var: «X». Eyni şeydirsə, mövcudu istifadə edin.» under the name
  (`src/features/registry/api/useSimilarNames.ts`, `components/SimilarNameNote.tsx`); the save stays on. No request
  under 2 characters or without an orchard («Bütün bağlar»).
- Loss reasons: backend key, no note (not in the vault list). Orchard and user names keep the old fold (not
  catalogues, Q435). The drawer pickers' quick add keeps the prototype search fold: Q462 open.

## Manager defaults (BW4, 2026-11-19)

Owner Q340 b / W8-26: the Manager reads farm settings (Sahib writes, `canWriteSettings`) and does not change salary or
pay day (`canWriteSalary` = Sahib, Mühasib): the staff form keeps the fields disabled with a hint (Q469 a); a back-dated
hire / leave day comes back as the backend's 403 `3.10.5-pending-salary` under the field (Q470 a, AN-282). The
settings read-only text is its own (Q468 a). Tests `src/test/registryManagerBw4.test.tsx`.

## Backend contract (BW8b)

- BW8b1 (2026-11-20): the catalogue frame and «Vahidlər» follow openapi `/v1/units` (paged lists, `clientUuid` on creates, `farmId` on per-farm PATCH / DELETE, system rows by `systemKey` through `src/features/registry/systemLabels.ts`, owner Q494 a, Q496 b (re-decided a in OA9: «dəst» is a system unit again, below), Q346 b); draft `docs/inventory/drafts/bw8b-registry-catalogues.md`.
- BW8b2 (2026-11-20): «İtki səbəbləri», «Məhsullar» and their categories follow openapi (`clientUuid`, `farmId`, DELETE 200 with the row, categories per orchard, a product's category and unit by id joined from their lists, sorts joined from the variety list, a known category name picks the existing chip); system rows by label (losses, categories, products; land and plantings product readers too); loss reason name ≥ 3 (Q497 a); a typed system label is refused by the app (Q498 a); tests `src/test/registryCatalogBW8b2.test.tsx`.
- BW8b3 (2026-11-20): «Sortlar» and «Maliyyə kateqoriyaları» follow openapi (`VarietyResponseDTO`: product by id, season select and two whole storage months, no «(məhsul)» suffix, Q493 a; `FinCategoryResponseDTO`: `type`, `locked`), system sorts by their registry and chip labels (planting readers by the chip, Q225 a), finance base rows by label, no override marker at the time (Q499 a; re-decided b, the marker is back since OA10, below), the colour / usage / impact routes `pending` (Q494 a); tests `src/test/registryCatalogBW8b3.test.tsx`.
- BW8b4 (2026-11-20): «Əməliyyatlar» and «Günəmuzd kateqoriyaları» follow openapi (`TaskTypeResponseDTO`: unit by id joined from «Vahidlər» and shown by its short label, `workGroup`, `locked` (HARVEST and FERTIGATION; FERTIGATION was a real switch under Q493 a until the owner decision of 2026-11-30); `WorkerCategoryResponseDTO`: `payType`, `paySchedule` with the first day prefilled and never empty, its 403 / 422 as field errors); «+ Yeni vahid» posts the unit first and is hidden for a writer of one orchard (Q495 a); median and line counts «—» (Q494 a; the hand norm is live again since OA8, below); base task types by label in the registry and the field-work pickers, field work keeps the stored unit text for its rules and shows the label (AU-fix); tests `src/test/registryCatalogBW8b4.test.tsx`.
- BW8b5 (2026-11-20): «Materiallar» follows openapi (`MaterialResponseDTO`: unit by id joined from «Vahidlər» and shown by its short label, `isPreparation` / `seedlingProductId` as the form's category, thousandths for the dose and the minimum); base materials and their «Səviyyə» from the label map (Q449 a); whole numbers checked in the form (Q253 a); the tara warning without a reason (Q252 a); the category change confirm is app-only and the PATCH clears the label fields (Q257 a); «+ Yeni vahid» as in the task form (Q495 a); stock relations «—» without the mock extra, delete impact and preview `pending` (Q494 a); the purchase drawer names base materials by label; last BW8b sub-slice, no `BW8b` drift entry left; tests `src/test/registryCatalogBW8b5.test.tsx`.
- OA9 `6574d222` (owner Q496 a): «dəst» (`systemKey` SET, short «dəst») is the ninth system unit, read-only like the
  other system rows and named by its key in az and en (`src/features/registry/systemLabels.ts`); the mock seeds it in
  place of the user row; BR-74 asks the backend for it. Tests `src/test/oa9DestUnit.test.tsx`.
- OA8 `275a8baa` (owner Q494 re-decided 2026-11-30, hand-norm part): the orchard's hand norm is a live input again in
  the «Əməliyyatlar» row (`TaskNormCell.tsx`; a writer on one orchard: blur or Enter sends one request, Escape drops
  the typing) and in the task form, validated as Q236 a (empty, or a number > 0 with «,» or «.»; anything else is the
  field error and nothing is sent), and sent on the pending route `PUT /v1/task-types/{id}/norm {farmId, normMilli |
  null}` (BR-29). The row reads `normMilli`; readers and «Bütün bağlar» show it as text («400 metr» or «—»); the detail
  shows «{n} {unit} — əl ilə (reyestr)». The real backend's 404 shows under the input; in the form the norm goes after
  the task's save and a refusal is a toast. Gate BG1a G-15 / G-16 fix `8fa29a46`: the input's placeholder «digər
  bağdan: {v} {unit}» reads the BR-29 key `inheritedNorm` and the «Bütün bağlar» writer row lists `normByFarm` as
  «{bağ}: {norm}» joined « · », else «— (bağ seçin — redaktə bağ-bağdır)» (P:9950-9951, AN-225; the mock serves both
  keys, without them the row keeps «yoxdur — median işləyir»); the detail without a hand norm reads «yazılmayıb — son 10
  qeydin medianı işləyir», under «Bütün bağlar» «bağ seçin — norma bağ-bağdır» (P:9885). Tests
  `src/test/oa8HandNorm.test.tsx`, `src/test/bg1aGateFixes.test.tsx` T-G15a / T-G15b / T-G16.
- OA10 `6ade7425` (owner Q499 re-decided b, Q229 a): the detail «Mənbə» of a system variety whose ripening or storage
  months this farm changed reads «baza qeydi · yetişmə/saxlama override edilib» (P:9878), fed only by the backend flag
  `overridesBase` on the variety row (BR-75); the app compares nothing, and without the flag (the backend today) it
  reads «baza qeydi». The mock sends the flag. Tests `src/test/oa10VarietyOverride.test.tsx`.
- BW8c1 (2026-11-20): parties follow openapi (`PartyResponseDTO`, `ApiBody` create / PATCH with the row's `farmId`, one `clientUuid` per open form); no `sort`, the list is by name in every scope (Q507 a); search from 2 letters (Q508 a); category / address / tax id / note capped at 200 (Q509 a); balance a mock extra, «—» without it (Q510 a); summary 404 «—», delete impact 404 the plain confirm, export route kept (`pending` BR-30 / BR-25 / BR-09, Q494 a); the refusal names an open balance, fuel or held tara; pickers read every page of `active=true`; draft `docs/inventory/drafts/bw8c-parties-employees.md`, tests `src/test/contractBW8c1.test.tsx`.
- BW8c2 (2026-11-20): the party import sends the backend's template CSV (`POST /v1/imports/parties {farmId, csv, partyType, dryRun}`, header `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`, quoted cells) and lists `ImportResultDTO` per line: skipped EXISTS «DƏYİŞİKSİZ», REPEATED «DƏYİŞİKSİZ — faylda təkrar», a 422 `IM-rows` line «XƏTA» with «column»: the backend's English reason (AN-289), IM-format names the line, 400 «too large» (Q511 a); LANDOWNER and the customer «Növ» → `legalForm` stay mock extras (BR-27 / BR-28); the prototype's name 2..120 / phone / other-type rules are gone (Q542). Opening balances moved to `/v1/finance/opening-balances` (RECEIVABLE / PAYABLE, CONFIRMED / VOID, every page, cancel `{farmId, reason}`, no `note` key when empty, 422 `3.9.5-opening-balance` in the form); the party name joined from the farm's parties, a deleted one «—» (Q514 a); tests `src/test/contractBW8c2.test.tsx`.
- AU-units (2026-11-20): the units mock lets the Agronomist read `GET /v1/units` (read only), so «Sahə işləri» shows the task units instead of a 403 and «—»; a BR-14 extra like the task types, worker categories, varieties and products (the backend still gives the Agronomist no catalogue read, RBAC_PENDING; owner Q573 a). A real 403 keeps «—». Draft `docs/inventory/drafts/au-pregate-readers.md` «AU-units».
- BW8c4 (2026-11-20): «Kassa icazəsi» writes both flags through the backend's per-person routes (`PUT /v1/employees/{id}/cash-permission`, `PUT /v1/users/{id}/cash-permission`); a system user's flags are read per scope orchard (`GET /v1/users/{id}/cash-permission`); a deactivated person's refusal has its own toast; the users row's kassa summary is a BR-71 extra («—» without it); a payer / receiver without the grant is the backend's 403 R-53, shown under the person in the expense, capex, income and purchase forms (owner Q512 a, Q513 a; drift d17 removed). Draft `docs/inventory/drafts/bw8c-parties-employees.md` «BW8c4 built».
- BW8c3 (2026-11-20): «İşçilər» follows openapi (`EmployeeResponseDTO`: money keys left out without the finance read → «—», `cashPay` / `cashReceive` read as the kassa flags in the registry and the field-work pickers, no `farmName`: the orchard joined from the session farms); the create sends no null and no empty hire day, the edit never a null hire day (`3.10.5-hired`); every catalogue delete sends the row's own `farmId`; a refusal on confirm shows the open balance in the dialog, the driver block as a toast; switching off drops both kassa grants; the Agronomist's field work asks no `/employees` (BR-14); delete impact `pending`, «İş qeydləri» / «Balans» «—» without the mock extras (Q494 a); tests `src/test/contractBW8c3.test.tsx`.
- BW8d1 (2026-11-20): the farm settings read follows openapi (`FarmSettingsResponseDTO`: wage schedule `wagePayPeriod` / `wagePayWeekday`, `salaryStartMonth`, `lockNotice`, `timezone` parsed); the settings the backend does not store (terms BR-06, wizard defaults BR-07, tara / lot / below-norm days and `defaults` AN-269, the salary start's who / when AN-273) stay mock extras, and without them a «Tənzimləmələr» row shows «—» with the «tezliklə» hint and the who / when «—» (owner Q494 a, Q518 a); the lock answer's open items are four nullable counts (`OpenItemsDTO`), the line shows plans and batches only; the lock preview stays a `pending` route (BR-08), the harvest window entry moved to BW8f (Q522 a). Draft `docs/inventory/drafts/bw8d-farm-settings-users.md` «BW8d1 built».
- BW8d2 = Z-20 (2026-11-20): a person the Sahib lets («Kassa icazəsi» › «Dövr kilidini idarə edir», `PUT /v1/users/{id}/period-lock-delegate {enabled}`, flag `periodLockDelegate` on `/me` and the users row) moves the period lock forward only through `PUT /v1/farm-settings/lock-date/forward` (no reason; the delegate note P:3429; a day before the lock is blocked, a 403 R-52-forward toasts the same text); the Sahib reads each farm's notice in the lock modal (P:3432, every farm's under «Bütün bağlar») and clears it with «Gördüm» (`PUT /v1/farm-settings/lock-notice`); the pull-back reason minimum is 3 (owner Q501 .. Q504 a; drift d19 removed). Draft `docs/inventory/drafts/bw8d-farm-settings-users.md` «BW8d2 built».
- BW8d3 (2026-11-20): «Tənzimləmələr» writes the backend keys (`wagePayPeriod` / `wagePayWeekday`, never null: an emptied number is «Bu sahə məcburidir» and nothing is sent, Q516 a / AN-290; fuel tolerance a whole number 0..100, Q517 a / AN-291; lease 1..366); the settings the backend does not store (terms, row spacing, start point, tara / lot / below-norm days) go alone in their row's PATCH with `pending` drift entries (Q515 a); salary start: another tab's month 409 → «artıq yazılıb» toast and the month shows, a month outside the backend's 36-month window 422 → the window under the field. Draft `docs/inventory/drafts/bw8d-farm-settings-users.md` «BW8d3»; tests `src/test/contractBW8d3.test.tsx`.
- BW8d4 (2026-11-20): «Sistem girişi & Rollar» reads openapi `UserResponseDTO` (status INACTIVE / LOCKED / INVITE_PENDING / ACTIVE with today's texts, `allFarms` / `farmIds` with the names from `/me`, newest first) and writes `POST /v1/users {clientUuid, name, email, role, scope}` / `PATCH {updatedAt, name, role, scope}`; the note is never sent (disabled «Tezliklə» field, Q519 a), the kassa summary and the employee link stay BR-71 extras («—» without them, Q520 a); a taken e-mail (rule `3.2.5-email`, no field) and the DTO's e-mail check land under «E-poçt»; the same name stays the mock's AN-263 refusal (Q332 a, Q574); resend / reset refusals have their own toasts; `/me` reads `orgId` / `allFarms`. Draft `docs/inventory/drafts/bw8d-farm-settings-users.md` «BW8d4»; tests `src/test/contractBW8d4.test.tsx`.
- BW8d5 (2026-11-20): «Yeni bağ» sends `POST /v1/farms {clientUuid, name, location?}` (one key per open form; 201 `FarmResponseDTO`; 403 `FORBIDDEN_SCOPE` without every farm; R-51 `details.farmLimit`) and is offered from `/me` `allFarms` to the Sahib and the Menecer (BE LAND CREATE + every farm); the Sərmayə «İlkin sərmayə» card reads and writes `GET / PUT /v1/farm-settings/initial-investment` with the farm settings token (null reads as 0 = «yazılmayıb», Q521 a); the BW8j drift entry `PUT /v1/finance/initial-capital` is gone. The BW8d group is done: 0 `BW8d` drift entries (draft `docs/inventory/drafts/bw8d-farm-settings-users.md`).
- RE1 (2026-11-20): the «Rol – icazə matrisi» card reads the header farm's matrix (`GET /v1/roles?farmId=`, the farm named; «Bütün bağlar» shows «Rol icazələrini dəyişmək üçün yuxarıda bağ seçin», Q481 a) and its column pencils open «Rol icazələri — {role}» (P:4145-4159): a Görmür / Baxır / Tam segment per module, one `PUT /v1/roles/{role}/modules/{module} {farmId, level, updatedAt}` per pick (AN-308, pending BR-10), the Sahib column locked; live equal to the prototype row by row at 1280 / 390 (draft «RE1 built»).
- RE2 (2026-11-20): under the module rows of the role modal the «əlavə icazə» switches the API lists (Sahə işləri günlük haqqı / planı ləğv / PHI, Maliyyə pul / dövr / silmə, Reyestr maaş / silmə, «Silə bilər» under land, plantings, materials; Q483 a): one `PUT /v1/roles/{role}/modules/{module}/toggles/{key} {farmId, on, updatedAt}` per switch (AN-309, pending BR-10); a write toggle locked below Tam with «Tam səviyyəsində açılır» and switched off by the backend when the level drops (Q484 a); money a role-wide toggle (Q488 a); the row is the prototype kassa switch row, live equal at 1280 / 390 (draft «RE2 built»; Q575 c, `8378ade`: the Reyestr salary and delete are not bound to Tam, so the Mühasib keeps them with Reyestr Baxır).
- RE3 (2026-11-20): «Yeni rol» on the matrix card opens the catalogue-frame form «Rol adı *» (P:16344; 2 .. 120 characters, a folded duplicate of any role name under the field, Escape / outside click close it, a typed name asks first (Q717 a, OB4 `be0df259`); the catalogue note left out, Q576 a); `POST /v1/custom-roles` makes an organisation role with «·» on every farm (Q482 a), listed by `GET /v1/custom-roles` with its user count, offered in the user form before «Sahib» and named in the users table; its modal ends with «Rolu sil» (confirmed in a dialog, `DELETE /v1/custom-roles/{id}`) or «Bu rolda {n} istifadəçi var — …»; the five system roles have neither (Q485 c); AN-310, pending BR-10; a user of a created role cannot sign in until RE4 / RE5 (draft «RE3 built»).
- RE4 (2026-11-20): each farm keeps its own matrix; «Başqa bağdan köçür» on the card copies another active farm's levels and toggles after a confirm (`POST /v1/roles/copy`, AN-311, pending BR-12); the user form gives each picked farm its own role (`farmRoles` when they differ, Q486 a, Q577 a; «Sahib» stays organisation-wide), the users table names the role on the header farm and one pill per farm under «Bütün bağlar» (Q487 a); sign-in is refused with the prototype text only when the roles see no module on any farm, `/me` lists only the farms that show one (Q490 a, AN-312, AN-313, pending BR-11); `CurrentUser.role` may be a created role's id, which gets no module or write in the app until RE5 (draft «RE4 built»).
- RE5 (2026-11-20): the app and the mock decide by the caller's rights on each farm: `/me` `permissions` (level per module, toggles on, per farm; AN-314, pending BR-13) drive the nav, the landing, the route guard and every write button of the header farm («Bütün bağlar»: a module shows when one farm shows it, writes need every farm); the role lists stay as the default rules, a lowered level takes the writes, a raised one adds the default writers' rights (Q579 a); the toggles gate the plan cancel, PHI, the plan rate, salary, the lock forward and the Reyestr delete (the Mühasib keeps salary and deletes, Q575 c); a created role signs in on its first module; every mock 403 is `FORBIDDEN_SCOPE`; `/me` is read again after a 403, a farm switch and a window return (Q492 a). RE group done; Tənzimləmələr stay the Sahib's (Q578), the four other «Silə bilər» toggles change nothing yet (Q580) (draft «RE5 built»).

## Changes 2026-12-04 (group AM)

Gate `docs/inventory/gates/am-group.md` round 1 pass; inventories `docs/inventory/drafts/am5-texnika-alerts-tolerance.md`,
`amf-fixes.md`.

- **AM5 (`db8560f7`)**: Reyestr › Tənzimləmələr «Yanacaq sayım toleransı (%)» is a plain `typed` row in
  `SettingsView.tsx` (no `disabled`, no `ComingSoon`; the orphaned `disabled` option of `typed` / `TypedSetting`
  removed). Whole number 0..100 (Q517 a), Sahib writes, readers see text (Mühasib: no input). The value feeds the mock
  fuel count variance alert ([[Machinery]], [[Alerts]]). Real backend PATCH `fuelTolPct` 200.
- **AMF G-5 (`92368002`)**: the settings rows' save (`useUpdateFarmSettingsMutation`, `farmSettings.ts`) no longer waits
  for every active query: `onSettled` awaits the farm's settings detail + full read and starts the rest unawaited; the
  toast «Yadda saxlanıldı» comes ~107 ms after the PATCH with another read held ~3 s (`amf-live-1280.txt`). Also the term
  toggle and the alerts period chips. Tests `amfGateNits.test.tsx` AMF-1 .. AMF-4.

## Changes 2026-12-06 (group OA, owner rule Q611)

Slice OA4 (`0b38ff60`, budget `758be1b6`, docs `e43da43a`, backend document `107d1e83`); inventory
`docs/inventory/drafts/oa4-money-finance.md` (OA4-1 .. OA4-13); tests `src/test/oa4MoneyFinance.test.tsx` (T1 .. T6 red
first) + the older pins RE2-12, RE5-9, FF-X-2, lg4 T13, bg1b G-28 / G-29 / G-58, au5 B-15, lgf T11 / T11b reordered to the
rule. Group gate `docs/inventory/gates/oa-group.md` round 1 **pass**.

- **The owner rule (Q611, `MORNING_QUESTIONS.md:3770` «Cavab:», 2026-12-06):** a role with Maliyyə «Baxır» or «Tam» has
  no «Pul məbləğlərini görür» switch and always sees money; money off ⇒ Maliyyə «Görmür». Raising Maliyyə while money is
  off is refused with the toast «Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul
  məbləğlərini görür» düyməsini açın.» and 0 writes; to switch money off, Maliyyə goes to «Görmür» first; Maliyyə down to
  «Görmür» keeps money on. A stored row with Maliyyə ≥ «Baxır» and money off reads as money on. Q488 a stays for
  Maliyyə «Görmür» (money with Finance closed, e.g. the Operator's driver pay). Close to the prototype `canSeeMoney` =
  Finance ≥ view (P:7871).
- **One helper `seesMoneyWith`** (removed 2026-12-24: money is the `/me` toggle alone; `src/features/auth/permissions.ts`), read by `toggleOn` (every app money reader through
  `allowsToggle`: audit, dashboard, field work, finance, write-offs, land, parcel attributes, materials), by the editor
  (`rolesApi.ts` `showsSwitch`, `financeNeedsMoney`; `RolePermissionsDialog.tsx` hides the switch and refuses the raise;
  `roleErrorText` maps 422 `4.3-money-finance` to the same text) and by the mock (`src/mocks/roles.ts` `rowSeesMoney`,
  `handlers/roles.ts` both 422s). The seed is consistent, so no demo role's money view changed.
- AN-388 / BR-159 (backend document 2 part Q): the backend enforces the rule on save once the money toggle is its own
  per-farm flag (AN-309); today `seesMoney` already = Finance read (`money-visibility.helper.ts:15-17`). OD-X-1 / FF-X-5
  superseded. Real backend: Baxış «Baxır» has no money switch at 1280 / 390.
- Kept gate nit G-3: the finance-row money mask (BR-121 / BR-125) has no test now that no mock role reads a finance row
  without money.

## Per-user permission override (UPR2, 2026-12-10, owner Q743 a, Q744 a, Q745 a)

- Users table: a row icon button «Fərdi icazələr» beside the pencil (not on the Sahib's own row nor an OWNER user)
  opens `UserPermissionsDialog` for one farm (header farm when in scope, else a «Bağ» select, disabled while changed):
  the role modal's rows as a local form, one «Yadda saxla» sends the whole row (`PUT /v1/users/{id}/permissions`
  with the GET's `updatedAt` token), «Rola qaytar» (`DELETE`, confirmed). Money rule BR-159 and the Tam-bound
  toggles as the role editor; an amber dot marks cells that differ from the role's row.
- Role cell: amber pill «roldan fərqli» (`farmOverrides[].hasOverride`), «· rol dəyişib» when `roleChanged`
  (Q745 a: the user's row stays after a role change until reset).
- Mock: rows per (user, farm) in `src/mocks/roles.ts`; `accessOn` / `seesAModule` read them, so `/me`, guards,
  money masks and sign-in follow; journal `user_permissions_changed` / `_cleared` (`registry:users`) naming the
  user and the farm. Real backend: BR-185 (DOC2), the dialog shows the error state until it ships.
- Sources: inventory `docs/inventory/drafts/upr2-user-override.md` (D1 .. D14), gate
  `docs/inventory/gates/upr2-user-override.md` + closeout.

## Clickable rows (Phase CR, 2026-12-20)

The catalogue phone card (staff, workers, products, varieties, materials, units, categories) opens its detail from any
point, as the prototype card `rc.open` (P:2833); before only the head button did. `CatalogList.tsx:288` card `onClick`,
pointer only when the tab has a detail (losses: none, owner Q750 default a); the switch, its confirm portal,
«Redaktə» and the staff kassa aside stop the click. Commit `1405f143`; test `src/test/clickableRowsCr.test.tsx`. repo `docs/inventory/clickable-rows.md`, gate `docs/inventory/gates/clickable-rows.md` (r1 fail 2 risk / 5 nit, r2 pass).
