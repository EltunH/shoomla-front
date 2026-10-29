---
type: module
updated: 2026-10-28
tags: [module, land, tenure, parcels]
---
# Orchards and Land (Bağlar & Torpaq)

«Bağlar & Torpaq» (orchards and land): the land hierarchy every later module hangs on. Iteration 1 (phase 10, repo
f9d4d6d) = list, kvartal detail, wizard, archive / restore; iteration 2 (phase 11, ac03677) = tenure; phase 12 aligned
it with the rendered prototype. Status in [[Module Status]].

Names: Bağ = `farm` (orchard), Kvartal = `parcel` (block; tenant may rename it, e.g. «Parsel»), Seksiya = `section`
(cross-cut division of the rows; tenant may rename, e.g. «Blok»), Cərgə = row, Meyvə = `product` (fruit). Glossary in
[[Glossary]].

Sources: prototype extract `C:\Users\user\Desktop\Shoomla Front\docs\design\LAND_SPEC.md` (views V1-V3, forms F1-F4,
gaps L-1..L-56, prototype lines `P:n`), product page
`C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\modules\Orchards and Land.md`, backend
`...\uploads\agri\texniki-hesabat\03-modullar\3.03-land.md` and `3.04-tenure.md`.

## File map

| Area | Path (repo `C:\Users\user\Desktop\Shoomla Front\`) |
|---|---|
| Barrel | `src/features/land/index.ts` (`LandView`, `ParcelDetailView`, `ParcelPlantingSlots`, `useParcelsQuery`, `useProductsQuery`, `useParcelLabel`, `useProductName`, enum schemas, types) |
| Contract | `src/features/land/schemas.ts` (`parcelSchema`, `farmRollupSchema`, `parcelRowGroupSchema`, `parcelHistoryEntrySchema`, `productSchema`, `lakeSchema`, `parcelFormSchema`, `parcelTenureSchema`, `leaseScheduleSchema`, `TEXT_MAX` 200, `ARRAY_MAX` 100), `types.ts` |
| API + keys | `src/features/land/api/landApi.ts` (`landKeys`, `landApi`, `HISTORY_PAGE_SIZE` 15), `useLandQueries.ts`, `useParcelMutations.ts` |
| Mapping | `src/features/land/parcelFields.ts` (`toParcelFields`, `toTenureFields`, `toFormValues`), `parcelGroups.ts` (`groupByProduct`) |
| Wizard logic | `src/features/land/wizardErrors.ts` (`WIZARD_STEPS`, `STEP_FIELDS`, `wizardErrorOf`), `hooks/useSaveParcel.ts`, `hooks/useCreateParcelWizard.tsx` |
| Labels | `src/features/land/hooks/useParcelLabel.ts`, `useProductName.ts` |
| Roles | `src/features/land/permissions.ts` (`landPermissions`) |
| List | `components/LandView.tsx`, `LandHeader.tsx`, `TermToggle.tsx`, `LandKpis.tsx`, `ParcelList.tsx`, `ParcelTable.tsx`, `ParcelCardList.tsx`, `OrchardSummary.tsx`, `TenureBadge.tsx`, `ArchivedParcels.tsx`, `LakesCard.tsx` |
| Detail | `components/ParcelDetailView.tsx`, `ParcelAttributes.tsx`, `ParcelHistory.tsx`, `ParcelRowGroups.tsx`, `ArchiveParcelDialog.tsx` |
| Wizard | `components/ParcelWizard.tsx`, `components/wizard/WizardStepper.tsx`, `StepPlace.tsx`, `TenureFields.tsx`, `StepRows.tsx`, `StepSections.tsx`, `StepMaterial.tsx` |
| Pages | `src/pages/OrchardsPage.tsx`, `src/pages/ParcelPage.tsx` (wires plantings into the detail) |
| Mock | `src/mocks/handlers/land.ts`, `src/mocks/handlers/tenure.ts`, `src/mocks/land.ts` (geometry + rules), `src/mocks/tenure.ts` (tenure rules), seeds in `src/mocks/fixtures.ts`, `withFigures` in `src/mocks/db.ts` |
| Tests | `src/test/land.test.tsx`, `e2e/land.spec.ts` |

Source: the paths above.

## Routes

- `/orchards` -> `OrchardsPage` -> `LandView` (V1 list).
- `/orchards/:parcelId` -> `ParcelPage` -> `ParcelDetailView` (V2 kvartal detail). `ROUTES.parcel(id)` builds it.
  The page passes plantings slots (`ParcelPlantingSlots`): `onAddPlanting` (opens the plantings drawer; only for roles
  that see plantings and may write them) and `varieties` (renders `ParcelVarieties`, empty text «— hələ əkmə
  yoxdur»), so `land` never imports `plantings` ([[Plantings and Seasons]]).
- No V3 row-detail route (needs AN-19). Wizard and dialogs stay on the current route.
- Guard `RequireModule orchards` ([[Auth and Shell]]).

Source: `src/app/router.tsx`, `src/pages/OrchardsPage.tsx`, `src/pages/ParcelPage.tsx`, `docs/design/LAND_SPEC.md` 1.2-1.3.

## Roles

| Role | Module | List | Detail, rows, history, tenure | KPI / rollup | Create, edit, archive, restore |
|---|---|---|---|---|---|
| OWNER (Sahib) | full | yes | yes | yes | yes |
| MANAGER (Menecer) | full | yes | yes | yes | yes |
| ACCOUNTANT (Mühasib) | view | yes | yes | yes | no |
| VIEWER (Baxış) | view | yes | yes | yes | no |
| AGRONOMIST (Aqronom) | view | yes, no links | no (detail route redirects to the list) | no | no |
| OPERATOR | none | not reachable in the UI | - | - | - |

- `landPermissions(role)`: writers OWNER, MANAGER; list-only AGRONOMIST, OPERATOR (`canOpenDetail` and `canSeeRollup`
  false). The Operator is list-only in backend RBAC, but the module matrix gives it `none`, so the nav item and the
  route are hidden; the Operator reads parcels only through the field-work forms (AN-59).
- List-only roles also do not get the archived section or the lakes card (both need reads that answer 403).
- View-only banner «Bu modulda rolunuz yalnız baxışdır — ...» for `view` roles and every non-writer.
- Restore by Sahib and Menecer (backend RBAC, owner Q15), not Sahib only as in the prototype (L-25).
- Writes also need a single orchard selected.

Source: `src/features/land/permissions.ts`, `src/features/auth/permissions.ts`, `src/features/land/components/LandView.tsx`,
`ParcelDetailView.tsx`, `docs/design/LAND_SPEC.md` 1.4, `MORNING_QUESTIONS.md` Q15.

## V1 - list `/orchards`

Order on the page:
1. `LandHeader` ([[UI Patterns]] page header): title «Bağlar & Torpaq», subtitle «Bağlar, kvartallar və onların
   sahəsi»; «Filtr» (sort finder) disabled in [[ComingSoon]] (L-35); primary «{Kvartal} əlavə et» for writers with a
   single orchard (opens the wizard; after create the app navigates to the new parcel).
2. Read-only banner (see Roles).
3. «Bütün bağlar» selected: info Callout «Bütün bağlar seçilib. Torpaq bağ-bağ aparılır — siyahını görmək və əlavə
   etmək üçün yuxarıdan bir bağ seçin.» and nothing else (AN-22).
4. `TermToggle`: caption «TERMINOLOGIYA» and two disabled buttons with the current level-2 / level-3 names (L-36,
   writes need the settings PATCH).
5. `LandKpis` (rollup roles; [[KpiCard]]; 2 columns on phones, 5 on desktop): «Bağ» «—» in ComingSoon (L-31);
   «{Kvartal}» = `parcelCount`; «Ümumi sahə» «{x} ha»; «Ümumi ağac (tutum)» = `treeCount` with hint «Tutum — cərgə
   uzunluğu və ağac arasına görə. Əkilmiş ağac sayı Əkmələr modulu ilə gələcək.»; «Mülkiyyət / İcarə» placeholder bar
   in ComingSoon (L-31). Skeleton 62px while loading, ErrorState on failure.
6. `ParcelList` (ACTIVE parcels): `ListSkeleton` / `ErrorState` / onboarding `EmptyState` «Bu bağda hələ kvartal
   yoxdur» + «Başlamaq üçün ilkini yaradın: yer və meyvə → cərgələr → bölgü. Sonra əkmələri qeyd edib sahə işlərinə
   keçə bilərsiniz.» (+ create button for writers); then desktop table or phone cards ([[Table and CardList]]);
   «Daha çox göstər» past 100 rows.
7. `ArchivedParcels` (detail roles), only when the archive has rows: collapsed `<details>` «Arxiv · {N}» with note
   «hesabatda qalır · siyahıda yox»; each row «{Meyvə} bağı · {label}» and, for writers, «Geri qaytar» (`PATCH status
   ACTIVE`, toast ««{label}» arxivdən qaytarıldı»).
8. `LakesCard` (detail roles): «Göllər & Suvarma — hansı göl hansı ərazini suvarır», link «Göllər bölməsi →» to
   `/irrigation` (placeholder module), lake name chips or «Hələ göl yoxdur — «Göllər bölməsi →» ilə əlavə edin.»
   (L-52).

Desktop ledger (`ParcelTable`, measured on P:736-776): header columns «{Kvartal}», «Meyvə», «Mülkiyyət», «Cərgə»,
«Sahə (ha)», «Ağac (tutum)» (title = capacity hint), «Suvarma», chevron column (detail roles). Then an orchard row
(farm name, fruit names joined « · », `OrchardSummary` «{count} {kvartal} · {area} ha · {trees} ağac» from the
rollup), then per fruit a grey group header «{Meyvə} bağı» (later groups under a 9px white gap) and its parcels:
label «{N}-ci kvartal» (link to the detail only for detail roles), fruit, `TenureBadge` (OWNED green «Mülkiyyət»;
LEASE «İcarə», SHARE_LEASE «İcarə (pai)», SUBLEASE «Subicarə» blue; missing «—»), `rowCount`, ha, `treeCount` (bold
green), irrigation «Damla» / «Su çəni (traktor)» / «Kanal» / «—».

Phone list (`ParcelCardList`, < 820px): no outer panel; orchard header with the summary, grey fruit heading, one card
per parcel (icon, label, fruit, chevron; line: tenure badge, «{N} cərgə», «{x} ha», «tutum {N} ağac»); whole card is
a link for detail roles.

Grouping is display only: `groupByProduct` keeps the backend order (product, position) and computes no totals.

Source: `src/features/land/components/LandView.tsx`, `LandHeader.tsx`, `TermToggle.tsx`, `LandKpis.tsx`,
`ParcelList.tsx`, `ParcelTable.tsx`, `ParcelCardList.tsx`, `OrchardSummary.tsx`, `TenureBadge.tsx`,
`ArchivedParcels.tsx`, `LakesCard.tsx`, `src/shared/i18n/locales/az.json` (`land.*`), `docs/design/LAND_SPEC.md` 2.1.

## V2 - kvartal detail `/orchards/:parcelId`

- Under the same `LandHeader`. All-orchards -> the same notice. Loading `ListSkeleton rows=6`; error `ErrorState`
  (404 -> «Qeyd tapılmadı.»).
- Breadcrumb «{Bağ} › {Meyvə} bağı › {N-ci kvartal}»; the first two crumbs go back to `/orchards`; last one green.
- Two columns on desktop. Left card: title «{label} · {Meyvə}» (+ badge «Arxivdə» when archived). Actions for writers
  on a live parcel: «Əkmə qeyd et» (plantings slot), «Redaktə» (disabled until the tenure card has loaded, because
  edit also writes tenure), «Sil» (opens the archive dialog; no hard delete).
- `ParcelAttributes` (prototype order P:504-523; label 11px grey, value 13px/600):
  - «Sortlar» - from the plantings slot, only for roles that see plantings.
  - «Ölçü» «{ha} ha · tutum {treeCount} ağac · {rowCount} cərgə».
  - «{Seksiya}» - «Seksiyasız» (or «Bölgüsüz» for a tenant term), with « · {length} m» when there is one row group;
    or «{count} {seksiya} · {a + b} m» plus « · ara boşluq {gap} m».
  - «Aralıq» «Cərgə {row} m · ağac {tree} m».
  - «Mülkiyyət» «{type} — {landowner name}» (owner name looked up in the registry landowner list).
  - «Başlanğıc nöqtəsi».
  - «İcarə şərtləri» (leased only): «{fee}/ha/il» or «— haqq qeyd olunmayıb» · «illik {amount}» (backend
    `annualAmount`) · «İllik» / «Rüblük» · «№ {no}» · «müqavilə: {start} → {end}».
  - «Suvarma», «Su mənbəyi» (lake name, when found).
  - Expiry warning Callout from the backend banner: EXPIRED «İcarə müqaviləsinin vaxtı keçib ({date}) —
    yenilənməlidir.»; EXPIRING «İcarə müqaviləsi {days} günə bitir ({date}) — yeniləməni planlaşdırın.». No frontend
    clock or threshold.
  - `materialNote` as an amber Callout; row-group chips «{rows} cərgə × {length} m» when there is more than one group.
- `ParcelHistory`: collapsed «Tarixçə» + «{N} hadisə»; rows with action («Yaradıldı», «Redaktə edildi», «Arxivə
  göndərildi», «Arxivdən qaytarıldı»; an unknown action is shown as sent), actor name, date; 15 per page, load more;
  empty «Hələ hadisə yoxdur.». Land audit only (L-26).
- Right card `ParcelRowGroups` «Cərgələr», caption «Cərgə 1 · başlanğıc: {startPoint}», note «Cərgə üzrə sort
  bölgüsü Əkmələr modulu ilə gələcək.»; one item per row group: «Cərgə {a}–{b}» (or «Cərgə {a}»), «{length} m», «×
  {N} ağac» when recorded or «≈ {N} ağac» when estimated, section chips «{N-ci} {seksiya} · {length} m · {trees}
  ağac». Spans two grid rows and scrolls inside on desktop.
- `LakesCard` at the bottom.

Archive dialog (`ArchiveParcelDialog`, [[Modal]] `wide`, variant confirm): amber archive icon, title «Arxivə
göndərilsin?», caution box ««{label}» siyahılarda və yeni qeyd formalarında görünməyəcək, köhnə hesabatlarda qalır.
İstədiyiniz vaxt geri qaytara bilərsiniz.», «Səbəb» textarea disabled in ComingSoon (no backend field, L-24 / AN-17),
buttons «İmtina» / «Arxivə göndər». Sends `PATCH status ARCHIVED`, toast ««{label}» arxivə göndərildi», returns to
`/orchards`.

Source: `src/features/land/components/ParcelDetailView.tsx`, `ParcelAttributes.tsx`, `ParcelHistory.tsx`,
`ParcelRowGroups.tsx`, `ArchiveParcelDialog.tsx`, `src/pages/ParcelPage.tsx`, `docs/design/LAND_SPEC.md` 2.2-2.3, 3.3.

## F1 - kvartal wizard (create and edit)

Right-side [[Drawer]] (default width `lg` = 80vw), title «Yeni {kvartal}» / «Redaktə: {label}», description «Addım
{n} / 4 · {name} — {Bağ}». Stepper (`WizardStepper`): «Yer» → «Cərgələr» → «{Seksiya}» → «Material» (create) /
«Xülasə» (edit). Footer: «Geri» (from step 2), «Ləğv et», «Növbəti» (validates only the current step's
`STEP_FIELDS` via `form.trigger`) or on the last step «{Kvartal} yarat» / «Yadda saxla». Create preselects the first
fruit. React Hook Form + `parcelFormSchema`; values are text until `toParcelFields`.

| Step | Field | Rule / default |
|---|---|---|
| Yer | info box (create only) «{Meyvə} bağı · yeni {kvartal} — {Bağ}. Nömrə meyvə qrupu daxilində avtomatik verilir (sonuna əlavə).» | - |
| Yer | «Bağ» | disabled select = selected orchard |
| Yer | «Meyvə» * | required; disabled on edit with hint «Redaktədə dəyişmir» (L-22) |
| Yer | «Cərgə arası (m)», «Ağac arası (m)» | positive decimal, comma or point; defaults «2,2» and «3» |
| Yer | «Suvarma» | Damla (default) / Su çəni (traktor) / Kanal; empty option only if a stored parcel has none |
| Yer | «Mülkiyyət» * | Mülkiyyət (default) / İcarə / İcarə (pai); «Subicarə» only if already stored (L-10) |
| Yer | «Torpaq sahibi» * | not OWNED only; active landowners of the orchard; hint «Reyestr → Tərəflər → Torpaq sahibləri» |
| Yer | fieldset «İcarə şərtləri» | not OWNED only: «Haqq (₼/ha/il)» and «Ödəniş qrafiki» (İllik / Rüblük, default İllik) hidden for pai; «Müqavilə nömrəsi» (≤ 200), «Müqavilə başlayır», «Müqavilə bitir» (dates, start ≤ end) |
| Yer | «Başlanğıc nöqtəsi» * | trimmed, ≤ 200, default «Kənd tərəfi», hint «cərgə 1 haradan sayılır» |
| Yer | «Su mənbəyi» | optional, «— seçilməyib» or a lake |
| Cərgələr | per group «Qrup {n}»: «Cərgə sayı» *, «Ağac / cərgə», «Uzunluq (m)» * | whole ≥ 1; optional whole ≥ 1; positive decimal; 1-100 groups («Fərqli uzunluqlu qrup əlavə et»); Callout «Sahə və ağac sayı yadda saxlanandan sonra server tərəfindən hesablanır.» |
| Seksiya | checkbox «{Seksiya} bölgüsü var» | off: warning «Bölgüsüz — hər cərgə tam uzunluğu boyunca gedir.» |
| Seksiya | «{N-ci} {seksiya} (m)» list, «Aralarındakı boşluq (m)» | default two sections of 105 m; each positive, checked only when divided; 1-100; text «Uzunluqların cəmi ən uzun cərgəyə bərabər olmalıdır.»; gap optional ≥ 0 |
| Material / Xülasə | «Qeyd — materiallar / quraşdırma haqqında» | optional, ≤ 200; info Callout: trellis norms come with the materials module (L-43) |

Client messages: «Bu sahə məcburidir», «0-dan böyük rəqəm yazın (məs. 2,2)», «0 və ya daha böyük rəqəm yazın», «1 və
ya daha böyük tam ədəd yazın», «Məcburidir — cərgə sayımının haradan başladığını yazın.», «Başlama tarixi bitmə
tarixindən sonra ola bilməz.» (on «Müqavilə bitir»). The frontend checks shape only; R-29 and the section sum are
the backend's.

Conversion at the boundary (`parcelFields.ts`): metres and manat text × 100 rounded -> cm / qəpik; empty optional ->
`null`; `treesPerRow` empty -> `null`; no sections -> `sectionLengthsCm: null`, `sectionGapCm: 0`. Tenure segment
(`toTenureFields`): OWNED -> owner, money, contract and dates all `null`; SHARE_LEASE -> no fee / pay.

Save (`useSaveParcel`):
- Create: one `POST /v1/parcels` with fields + `clientUuid` + `farmId` + `productId` + `tenure` (omitted when OWNED:
  no tenure row means owned). Toast ««{label}» yaradıldı», navigate to the new parcel.
- Edit: `PATCH /v1/parcels/{id}` (fields + `farmId` + the parcel `updatedAt`); then, only if a tenure field is dirty,
  `PATCH /v1/parcels/{id}/tenure` with the tenure segment + `farmId` + the tenure's own `updatedAt` (null when no row).
  If the second call fails the wizard stays open with «Kvartalın özü yadda saxlanıldı, mülkiyyət məlumatı isə yox.
  Xətanı düzəldib yenidən «Yadda saxla» basın.» plus the mapped error; the retry uses the saved parcel's new
  `updatedAt` so it does not hit its own 409 (L-19). Success toast «Yadda saxlanıldı».
- No `position` is sent: a new parcel is appended (insert-between not built, L-20 / L-21). `productId` is not sent on
  edit.

Source: `src/features/land/components/ParcelWizard.tsx`, `components/wizard/*.tsx`, `src/features/land/schemas.ts`,
`parcelFields.ts`, `hooks/useSaveParcel.ts`, `wizardErrors.ts`, `docs/design/LAND_SPEC.md` 3.1, `src/shared/ui/Drawer.tsx`.

## Backend rules and how the UI reacts (`wizardErrorOf`)

| Answer | Meaning | UI |
|---|---|---|
| 422 rule `R-29` | `lengthCm < treesPerRow × treeSpacingCm` | jumps to «Cərgələr», danger Callout «Ağac sayı bu uzunluğa sığmır: uzunluq ən azı «ağac / cərgə × ağac arası» olmalıdır. Uzunluğu artırın və ya ağac sayını azaldın.» |
| 422 rule `3.3.5-sections` | section lengths ≠ longest row length | jumps to «Seksiya», Callout «Hissə uzunluqlarının cəmi ən uzun cərgənin uzunluğuna bərabər olmalıdır.» |
| 422 rule `3.10.5-fk`, field `productId` | fruit not live in this orchard | «Yer», on «Meyvə»: «Bu meyvə bu bağda aktiv deyil — başqasını seçin.» |
| 422 with `details.field` = a form field (e.g. `ownerPartyId`, `leaseFee`, `leaseEnd`, `startPoint`) | field rule, incl. tenure field-set rules of 3.04 | that field on its step, backend message |
| 423 `LOCKED` | edit touches planted rows (impact gate) | jumps to «Cərgələr», Callout «Bu dəyişiklik əkilmiş cərgələrə toxunur — hələlik belə redaktə edilə bilməz. Əvvəl əkmələri dəyişin.» (no resolution UI, L-23 / AN-18) |
| 409 `STALE_UPDATE`, 403, 404, network, other | - | toast via `errorMessageKey` |

Archive / restore / active list errors: toast via `errorMessageKey`. Every parcel or tenure write invalidates the
whole `['land', farmId]` key (list, detail, rollup, tenure), update and tenure also after a failure.

Q14: R-29 is the backend formula; the prototype's rounding rule (299 m, 3 m, 100 trees passes) is retired.

Source: `src/features/land/wizardErrors.ts`, `components/ParcelWizard.tsx`, `api/useParcelMutations.ts`,
`docs/design/LAND_SPEC.md` 4.4, `MORNING_QUESTIONS.md` Q14.

## Endpoints and shapes

| Call | Used by | Response |
|---|---|---|
| `GET /v1/farms/{id}` | KPI row, orchard summary | `{id, name, parcelCount, areaM2, treeCount}` (ACTIVE parcels) |
| `GET /v1/parcels?farmId&status&page&limit=100` | list, archive | `Page<Parcel>`; `status` filter not in the backend yet (AN-16) |
| `GET /v1/parcels/{id}?farmId` | detail | `Parcel` |
| `GET /v1/parcels/{id}/rows?farmId` | «Cərgələr» | `[{fromRow, toRow, lengthCm, treesPerRow, recorded, sections: [{index, lengthCm, trees}]}]` (names beyond `fromRow/toRow/recorded` inferred) |
| `GET /v1/parcels/{id}/history?farmId&page&limit=15` | «Tarixçə» | `Page<{id, action, at, actorName}>` (inferred) |
| `GET /v1/parcels/{id}/tenure?farmId` | detail, edit | `{tenure, ownerPartyId, leaseFee, leasePay, contractNo, leaseStart, leaseEnd, remainingDays?, banner?: EXPIRING\|EXPIRED\|null, updatedAt\|null}` |
| `GET /v1/parcels/{id}/lease-schedule?farmId` | lease terms | `{annualAmount: int\|null}` (inferred name) |
| `GET /v1/products?farmId&limit=100` | fruit names, picker | `Page<{id, farmId, name}>` |
| `GET /v1/lakes?farmId&limit=100` | «Su mənbəyi», lakes card | `Page<{id, farmId, name}>` |
| `GET /v1/parties?farmId&type=LANDOWNER&limit=100` | landowner picker, owner name | via `useLandownersQuery` ([[Registry]]) |
| `POST /v1/parcels` | create | `Parcel` (201) |
| `PATCH /v1/parcels/{id}` | edit, archive, restore | `Parcel` |
| `PATCH /v1/parcels/{id}/tenure` | edit tenure | tenure card |

`Parcel` (`parcelSchema`): `id, farmId, productId, position (int|null, null after a delete gap), rowSpacingCm,
treeSpacingCm, rowGroups [{rowCount, lengthCm, treesPerRow?}], sectionLengthsCm (int[]|null = seksiyasız),
sectionGapCm, irrigation (DRIP|TANK|CANAL|null), lakeId, startPoint, materialNote, status (ACTIVE|ARCHIVED), areaM2,
treeCount, rowCount, tenure?, createdAt, updatedAt`. Derived by the backend in SQL: `areaM2` (m²), `treeCount`
(geometric capacity, recorded `treesPerRow` overriding - **not planted trees**). Not in the backend yet: `rowCount`
(AN-14), `tenure` on the list and card (AN-24). Several names are (inferred) until `openapi.json` (AN-0).

Requests: `CreateParcelRequest` = `{rowSpacingCm, treeSpacingCm, irrigation, startPoint, lakeId, rowGroups,
sectionLengthsCm, sectionGapCm, materialNote}` + `clientUuid, farmId, productId, tenure?`; `UpdateParcelRequest` =
partial fields + `farmId, updatedAt, status?`; `UpdateTenureRequest` = `{tenure, ownerPartyId, leaseFee (qəpik per
ha per year), leasePay, contractNo, leaseStart, leaseEnd}` + `farmId, updatedAt|null`.

Query keys: `['land', farmId, 'rollup' | 'parcels' | 'products' | 'lakes']`, list `[..., 'parcels', 'list', status]`,
detail `[..., 'parcels', 'detail', id]` with children `'rows'`, `'history'`, `'tenure'`, `'lease-schedule'`.

Labels: «{N-ci} {kvartal}» = `formatOrdinalAz(position)` + the tenant term in lower case (`useParcelLabel`); `null`
position shows just the term (AN-20: does the API return a label?). Figures through `formatHectares`, `formatNumber`,
`formatMetres`, `formatMoney`, `formatDate` in `src/shared/lib/format.ts`.

Source: `src/features/land/schemas.ts`, `types.ts`, `api/landApi.ts`, `api/useLandQueries.ts`, `hooks/useParcelLabel.ts`,
`docs/design/LAND_SPEC.md` section 4, `docs/API_NEEDS.md` AN-13..AN-24.

## Mock behaviour

- Roles: list and products for all six roles; farm rollup, detail, rows, history, lakes, tenure and lease schedule
  for OWNER, MANAGER, ACCOUNTANT, VIEWER (403 for AGRONOMIST and OPERATOR); writes OWNER, MANAGER.
- List: `farmId` required (422); `status` default ACTIVE; sorted by product seed order then `position`; each row gets
  `tenure` from the tenure store (AN-24).
- Figures (`src/mocks/land.ts`, the mock's copy of the backend SQL; app code never does this): sections cut every row,
  a short row stops early; trees per section piece `round(piece / treeSpacingCm)`; `treesPerRow` recorded overrides;
  land length includes the gaps between sections; area = Σ rows × land length × row spacing; `rowCount` = Σ rows.
- Rules: R-29 when a recorded `treesPerRow × treeSpacingCm` exceeds `lengthCm`; `3.3.5-sections` when Σ sections ≠
  longest group length (exact); `3.10.5-fk` (field `productId`) for a fruit of another farm. **No 423 is produced by
  the mock**, so the LOCKED path is untested.
- POST: idempotent by `clientUuid`; tenure validated; `position` = max position in (farm, product) + 1; history
  `CREATED`. PATCH: 409 on stale `updatedAt`, merged-state rule check, history `UPDATED` / `ARCHIVED` / `RESTORED`.
- Tenure (`src/mocks/tenure.ts`, backend 3.04 rules): OWNED rejects an owner or money; others need an active
  LANDOWNER of the same farm (else 422 `3.10.5-fk` on `ownerPartyId`); SHARE_LEASE rejects money; start after end ->
  422 on `leaseEnd`; fee 0..45 000 000 qəpik. Banner: `remainingDays < 0` EXPIRED, `< 180` EXPIRING. Annual amount
  = `floor((leaseFee × areaM2 + 5000) / 10000)`, null without fee, start or pay. PATCH replaces the whole segment;
  OWNED deletes the row; own `updatedAt` -> 409.
- Lakes: always empty.
- Seed (backend units): `f1` Quba Bağı - Alma `f1k1` 84 rows × 210 m, sections 105 + 105 (3,9 ha, capacity 5 880);
  `f1k2` 60 × 300 m, lease Quba Bələdiyyəsi 120 ₼/ha/il yearly 2021-03-01 → 2031-03-01 (annual 475,20 ₼); `f1k3` 44 ×
  190 m, sections 95 + 95, TANK, lease 110 ₼ 2016-11-15 → 2026-11-15 (expiring); Şaftalı `f1k4` 40 × 90 m at 4 × 4
  m, owned. Rollup `f1`: 4 parcels, 11,1 ha, capacity 15 616. `f2` Şamaxı Bağı - Üzüm `f2k1` 130 × 205 m, sections
  110 + 95, lease Şamaxı Bələdiyyəsi 95 ₼ 2019-05-01 → 2029-05-01; `f2k2` 96 × 115 m, SHARE_LEASE Vüqar Nəsibov
  2022-01-10 → 2027-01-10. Spacing 2,2 × 3 m (Alma), 2 × 1,5 m (Üzüm); start point «Kənd tərəfi»; one `CREATED`
  history row each by Elçin Şəfa. `f2` tenant terms «Parsel» / «Blok».

Source: `src/mocks/handlers/land.ts`, `src/mocks/handlers/tenure.ts`, `src/mocks/land.ts`, `src/mocks/tenure.ts`,
`src/mocks/fixtures.ts`, `src/mocks/db.ts`, `src/test/land.test.tsx`.

## Decisions and scope cuts

- The backend computes every figure (area, capacity, rollups, annual lease, days left); the frontend formats. No live
  wizard preview until a dry run exists (L-6, AN-15).
- Tree figures are capacity, labelled «tutum» everywhere (Q13, L-5, AN-13).
- Archive instead of delete: the backend does not yet refuse deleting a parcel with linked records (L-24, AN-17), so a
  hard delete could orphan plantings. The button still reads «Sil» like the prototype.
- Tenure field sets follow the backend (owner hidden for owned land L-11, no money for pai L-12, contract number
  added L-13, SUBLEASE not offered L-10); edit uses two PATCHes (L-19).
- Number and date separators are fixed in `format.ts` (NBSP thousands, decimal comma, true minus) because Playwright's
  Chromium lacks full az-AZ data and printed «11.1 ha»; covered by `e2e/land.spec.ts`.
- Tenant terms are used only in nominative positions («Kvartal əlavə et», «Yeni kvartal», «Kvartal yarat»), because
  Azerbaijani case suffixes cannot be attached reliably to free tenant text; for the same reason the archive title is
  «Arxivə göndərilsin?» instead of «Kvartalı arxivə göndər?».
- Product read-only on edit (L-22). Spacing and start point required (L-47); their defaults («2,2», «3», «Kənd
  tərəfi») are the prototype's, hard-coded in `parcelFields.ts` until farm settings carry them (L-46, AN-23).
- Land reads the landowner list through the registry barrel (`useLandownersQuery`); plantings plug in only through
  the page slots.

Source: `docs/design/LAND_SPEC.md` sections 3.6, 5, 7, `MORNING_QUESTIONS.md` Q13-Q16, `src/shared/lib/format.ts`,
`docs/design/VISUAL_DIFF.md`, `findings.md`.

## Deviations from the prototype

| Prototype | App | Reason |
|---|---|---|
| «Ağac» = planted live trees | «Ağac (tutum)» capacity | AN-13, Q13 |
| «Meyvə · Sort» with a variety band, fruit-group totals | fruit only, no group totals | AN-19, AN-22 |
| «Bütün bağlar» ledger across orchards | notice | AN-22 / L-40 |
| detail Sıxlıq, Yaradan, per-row sort list, row detail V3 | not shown | AN-13, AN-19, L-27, L-28 |
| wizard label preview «4-cü kvartal», density «~1515 ağac/ha», position select | «yeni kvartal», no density, appended | L-6, L-21, L-32 |
| owner picker also for Mülkiyyət | hidden for owned land | backend rejects it (L-11) |
| step 4 trellis norm lines | note only | materials module (L-43) |
| archive with reason, linked-record count, hard delete of free parcels | archive only, reason disabled | AN-17, L-24 |
| title «Kvartalı arxivə göndər?» | «Arxivə göndərilsin?» | tenant term case suffix |
| merged timeline (plantings, losses, work) | land audit rows only | L-26 |
| «Filtr» sort finder, terminology toggle, «Bağ» and «Mülkiyyət / İcarə» KPI | disabled «Tezliklə» | L-35, L-36, L-31 (Q17) |
| lake tiles with fill and status | name chips | irrigation module (L-52) |
| edit impact modal (clip / re-target / block) | 423 blocking message | AN-18, L-23 |
| empty row length = auto | length required | AN-21, L-56 |
| phone card variety band | figures right under the title | AN-19 |

Aligned and measured (VISUAL_DIFF, 1280 / 390 px): orchard header with rollup, grey fruit headers, tenure badges,
numbers 13px/600, KPI gap 12, 13px breadcrumb with «›», title and actions in one wrapping row, rows card spanning two
grid rows, two-column attributes on phones, 80vw wizard drawer, 4-step stepper, 40px inputs / 42px selects, archive
dialog 880px with a 38px amber tile. See [[Visual Parity]].

Source: `docs/design/VISUAL_DIFF.md`, `docs/design/LAND_SPEC.md` section 5.

## Open items

- API needs AN-13 planted trees, AN-14 `rowCount`, AN-15 wizard dry run, AN-16 `status` filter, AN-17 linked-record
  check + archive reason, AN-18 423 details, AN-19 per-row plantings overlay, AN-20 label, AN-21 auto length, AN-22
  org-wide list and group rollups, AN-23 settings defaults, AN-24 tenure on the list - [[API Needs]].
- Not built yet (LAND_SPEC 7.2 / 7.3): «Yeni bağ» with the R-51 limit, terminology writes, insert-between position,
  hard delete, impact-gate modal, sort finder, row detail, lease register and CSV export, tenure split KPI, density,
  bearing year, water used.
- Aqronom landing on this module, see [[Auth and Shell]]; questions in [[Open Questions]].

Source: `docs/API_NEEDS.md`, `docs/design/LAND_SPEC.md` section 7.

## Tests

- `src/test/land.test.tsx` (13): list grouped by fruit with backend figures («11,1 ha», «15 616»), no `f2` rows;
  wizard create opens «4-cü kvartal · Alma»; empty start point stops step 1 with the client message; backend R-29 shows
  on the rows step; detail shows «3,9 ha · tutum 5 880 ağac · 84 cərgə», «Cərgə 1–84», «2-ci seksiya · 105 m · 35
  ağac»; archive then restore; Agronomist list only (no links, no create, no KPI); tenure badges on the list (2 İcarə,
  2 Mülkiyyət); tenure card «İcarə — Quba Bələdiyyəsi» and «120 ₼/ha/il · illik 475,20 ₼ · İllik · müqavilə:
  01.03.2021 → 01.03.2031»; expiry notice from an overridden backend banner (19 days); leased parcel needs a landowner
  on step 1; creates a leased parcel; tenure 422 after the parcel saved shows the partial-save message and the field
  error.
- `e2e/land.spec.ts` (desktop + phone): sign in at `/orchards`, «11,1 ha» with a decimal comma, open «2-ci kvartal»,
  see «Cərgə 1–60».
- Not covered: 423 LOCKED, `3.3.5-sections`, `3.10.5-fk` on product, 409 on parcel edit, Accountant / Viewer views.

Source: `src/test/land.test.tsx`, `e2e/land.spec.ts`.

Related: [[Registry]], [[Plantings and Seasons]], [[Field Work]], [[Auth and Shell]], [[Business Rules]],
[[Roles and Permissions]], [[Design System]], [[index]].
