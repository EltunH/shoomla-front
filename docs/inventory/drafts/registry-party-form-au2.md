# Inventory: registry - party form gate, phone filter, placeholders, duplicates (group AU, slice AU2, audit AR-12 .. AR-15)

Status: draft
Scope: group AU, slice AU2. Audit AR-12 «Save green at 1 char; prototype grey until ≥ 2», AR-13 «Phone field accepts
letters, rejects on submit; prototype strips them», AR-14 «Landowner form uses customer placeholders», AR-15 «Duplicate
on create: field error instead of selecting the existing party + toast (G-3); no cross-type clash text (AN-11)»
(`docs/AUDIT_2026-11-03.md:385-388`). Not here: the form frame, labels, «(istəyə bağlı)», the create note and the edit
note (built, `docs/inventory/registry-*.md` of RP), delete from the form (RP2), the import (IM1a / IM1b).
Readers of the form (memory rule «shared type widening»: every one is re-checked live in the build): Registry
`src/features/registry/components/PartiesView.tsx:144`, and the quick adds `src/features/finance/components/IncomeDrawer.tsx:1267`,
`ExpenseDrawer.tsx:1007`, `CapexDrawer.tsx:552`, `src/features/materials/components/PurchaseDrawer.tsx:617`,
`TaraMoneyBlock.tsx:212`, `src/features/land/components/wizard/TenureFields.tsx:91` (each passes `onSaved`).
Prototype: P:16337-16339 (kinds, labels, placeholders), P:16423 (input filter), P:16430 (save gate), P:16435 (save
style), P:16447-16472 (edit save), P:16521-16531 (create: farm, clash, duplicate, write).
Map: `wiki/prototype/Registry Parties Logic.md` §4 (`:102-145`). P:16337-16339, P:16423, P:16430, P:16521-16531 confirmed in
`sources/agri FMS.dc.html` on 2026-11-19 (the supplier phone placeholder «məs. +994 12 555 00 11» is in the map, `:109`).
Gate: docs/inventory/gates/auth-shell-au.md
API: AN-11 (`docs/API_NEEDS.md:24`, owner rule Q9: unique per orchard across the three types, diacritics folded; mock
`src/mocks/handlers/parties.ts:47-70`). New need proposed (number at commit, «AN-AU-1»): the 422 `3.10.5-unique` answer
carries the existing party `{id, name, type}` in `details.existing`, so the app can tell a same-type duplicate from a
cross-type clash and select the existing one (the catalogue answer already has `details.existing`,
`src/features/registry/uniqueClash.ts:3-8`).
Owner answers used: Q9 a (`MORNING_QUESTIONS.md:143-146`), OQ-1 a (build on the mock), owner rule «request buttons busy»
(2026-11-09), owner R1 «all fields but the name optional» (map `:104`). Open: Q422.
Live: prototype `scripts/parity/s3-au/out/au2-proto-1280.txt`, `au2-proto-390.txt`; app today `au-app-today-1280.txt`,
`-390.txt` (rows «F …», «G …», «H …», «D …», «X …»).

Element rows: 20.

| id   | element                                                                                                                                                                                                 | prototype                                            | status   | ref                                                          | now / plan                                                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-1  | Save «Əlavə et» / «Yadda saxla» grey `#cbd5e1` not-allowed until the trimmed name has ≥ 2 characters                                                                                                    | P:16430, P:16435; live G                             | built    | src/features/registry/components/PartyFormDialog.tsx:69      | now enabled at 1 character, the submit then shows «Ən azı 2 simvol yazın» (live G); plan: `trim().length >= 2`, as the catalogue forms (`FinCategoryFormDialog.tsx:50`) |
| F-2  | Same gate on edit                                                                                                                                                                                       | P:16430                                              | built    | src/features/registry/components/PartyFormDialog.tsx:117     | plan: one gate for create and edit                                                                                                                                      |
| F-3  | Name `maxLength` 120                                                                                                                                                                                    | map `:112`; live G (130 → 120)                       | built    | src/features/registry/components/PartyFormDialog.tsx:157     | built (`NAME_MAX`)                                                                                                                                                      |
| F-4  | Phone: every character other than a digit, «+», space, «(», «)», «-» is dropped while typing and on paste                                                                                               | P:16423; live H                                      | built    | src/features/registry/components/PartyFormDialog.tsx:193-201 | now kept, the submit shows «Telefonda yalnız rəqəm …» (live H); plan: filter on change; the schema regex stays as the last check                                        |
| F-5  | Phone `maxLength` 20, `type=tel`, `inputMode=tel`                                                                                                                                                       | map `:112`; live H (24 digits → 20)                  | built    | src/features/registry/components/PartyFormDialog.tsx:197-199 | built                                                                                                                                                                   |
| F-6  | Customer phone placeholder «məs. +994 50 123 45 67»                                                                                                                                                     | P:16337                                              | built    | src/shared/i18n/locales/az.json:340                          | built                                                                                                                                                                   |
| F-7  | Supplier phone placeholder «məs. +994 12 555 00 11»                                                                                                                                                     | P:16339; live F Təchizatçılar                        | built    | src/features/registry/components/PartyFormDialog.tsx:200     | now the customer text (live); plan: a per-type key in az + en                                                                                                           |
| F-8  | Landowner address placeholder «şəhər / rayon, kənd…»                                                                                                                                                    | P:16338; live F Torpaq sahibləri                     | built    | src/features/registry/components/PartyFormDialog.tsx:213     | now «şəhər / rayon, küçə, bina…»; plan: per-type key                                                                                                                    |
| F-9  | Landowner note placeholder «sərbəst qeyd — müqavilə şərtləri, əlaqə vaxtı…»                                                                                                                             | P:16338; live F Torpaq sahibləri                     | built    | src/features/registry/components/PartyFormDialog.tsx:239     | now «sərbəst qeyd»; plan: per-type key                                                                                                                                  |
| F-10 | Name placeholders per type (customer «məs. Rəşad Fermer», supplier «məs. AqroTing MMC», landowner «məs. Rəşid Məmmədov və ya Quba Bələdiyyəsi»)                                                         | P:16337-16339; live F                                | built    | src/shared/i18n/locales/az.json:334-338                      | built                                                                                                                                                                   |
| F-11 | Address, VÖEN and note: no length limit                                                                                                                                                                 | map `:112-113`; live F (`max=100000` / -1)           | built    | src/features/registry/schemas.ts:120-123                     | built                                                                                                                                                                   |
| F-12 | Same-type duplicate on create (folded name): nothing written, the existing party is «selected», toast ««{existing}» artıq var — mövcud müştəri seçildi.» (təchizatçı / torpaq sahibi), the modal closes | P:16526-16531; live D, S, O                          | deferred | Q422 (open)                                                  | now a field error «Bu bağda bu adda qeyd artıq var.», the modal stays (live D); default a: as the prototype, needs AN-AU-1                                              |
| F-13 | From a picker's quick add the existing party lands in the caller's field                                                                                                                                | P:16527, P:16529 (`giForm.party`, `matForm.party` …) | deferred | Q422 (open)                                                  | plan with a: `onSaved(existing)` for every reader above; not run live (code read)                                                                                       |
| F-14 | Cross-type clash on create: error toast ««{existing}» bu bağda artıq {növ} kimi var — eyni ad iki tərəfdə balansı qarışdırar. Fərqli ad yazın (məs. «{yazılan} (torpaq)»).», the modal stays            | P:16525; live X, O                                   | deferred | Q422 (open)                                                  | now the same field error as F-12 (live X); default a: the prototype text (the «(torpaq)» example is fixed in the prototype even for a customer)                         |
| F-15 | The clash check runs before the duplicate check                                                                                                                                                         | P:16525 before P:16526                               | api-need | AN-AU-1                                                      | the backend answers one 422; it must say which case                                                                                                                     |
| F-16 | Rename onto a same-type name: error toast ««{hit}» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).», the modal stays                                                  | P:16447-16472; live R                                | deferred | Q422 (open)                                                  | now the field error (`PartyFormDialog.tsx:39-41`); default a: the prototype text                                                                                        |
| F-17 | Rename onto another type's name: ««{hit}» bu bağda artıq {növ} kimi var — ad dəyişdirilmədi.», the modal stays                                                                                          | P:16447-16472; live R                                | deferred | Q422 (open)                                                  | as F-16                                                                                                                                                                 |
| F-18 | Rename to the same name again: saved, toast «{ad} yeniləndi»                                                                                                                                            | P:16447-16472; live R                                | built    | src/features/registry/components/PartyFormDialog.tsx:72-78   | built (the mock's `duplicateOf` skips the party itself, `parties.ts:58`)                                                                                                |
| F-19 | Double click on «Əlavə et»: one record                                                                                                                                                                  | live N (6 → 7 at 1280)                               | built    | src/features/registry/components/PartyFormDialog.tsx:63      | built (`useInFlight`, owner rule 2026-11-09)                                                                                                                            |
| F-20 | Escape / outside click keep the form open                                                                                                                                                               | P:56-59 (no close handler); live E                   | n-a      | OQ-18 / OQ-24 (owner 2026-11-03, 2026-11-04)                 | app rule: the modal closes on Escape and an outside click (live E app «false»), as every app modal                                                                      |

## Behaviour table

| row  | input / action                                             | prototype result                                                                                                                | P:line / live        |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| B-1  | name «»                                                    | save grey, not-allowed                                                                                                          | P:16430; au2 G       |
| B-2  | «a», « a »                                                 | grey; a click does nothing (modal open, no toast)                                                                               | au2 G                |
| B-3  | «ab», « ab », «a b»                                        | green `#16a34a`, pointer                                                                                                        | au2 G                |
| B-4  | 130 characters                                             | 120 kept                                                                                                                        | au2 G                |
| B-5  | phone «+994 (50) abc-12 x34»                               | «+994 (50) -12 34»                                                                                                              | P:16423; au2 H       |
| B-6  | phone «abc»                                                | «»                                                                                                                              | au2 H                |
| B-7  | phone «050.123.45.67»                                      | «0501234567»                                                                                                                    | au2 H                |
| B-8  | phone typed key by key «50a1b»                             | «501»                                                                                                                           | au2 H                |
| B-9  | phone 26 characters                                        | first 20                                                                                                                        | au2 H                |
| B-10 | Müştərilər, «bakı marketləri asc»                          | toast «✓ «Bakı Marketləri ASC» artıq var — mövcud müştəri seçildi.», modal closed, rows 6 → 6                                   | P:16529; au2 D       |
| B-11 | «Aaf Meyve MMC» (ə → e)                                    | the same, «Aaf Meyvə MMC»                                                                                                       | au2 D                |
| B-12 | customer «agrokimya mmc» (a supplier)                      | toast «! «AgroKimya MMC» bu bağda artıq təchizatçı kimi var — … (məs. «agrokimya mmc (torpaq)»).», modal open                   | P:16525; au2 X       |
| B-13 | customer «dsfersefewdfw» (a landowner)                     | «… artıq torpaq sahibi kimi var …», modal open                                                                                  | au2 X                |
| B-14 | supplier «AGROKIMYA MMC»                                   | «✓ «AgroKimya MMC» artıq var — mövcud təchizatçı seçildi.», closed, 6 → 6                                                       | au2 S                |
| B-15 | landowner «DSFERSEFEWDFW»; landowner «Bakı Marketləri ASC» | «✓ «dsfersefewdfw» artıq var — mövcud torpaq sahibi seçildi.», closed, 1 → 1; then «… artıq müştəri kimi var …», open           | au2 O                |
| B-16 | new «AU Yoxlama», double click «Əlavə et»                  | one row (6 → 7), toast «Yadda saxlanıldı» (390: the second click landed on a card under the closed modal and opened its detail) | au2 N                |
| B-17 | edit → «fermer kooperativi»                                | «! «Fermer Kooperativi» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).», open                | P:16447-16472; au2 R |
| B-18 | edit → «Yara Azerbaijan» (a supplier)                      | «! «Yara Azerbaijan» bu bağda artıq təchizatçı kimi var — ad dəyişdirilmədi.», open                                             | au2 R                |
| B-19 | edit → the same name                                       | «✓ AU Yoxlama yeniləndi», closed                                                                                                | au2 R                |
| B-20 | Escape, outside click                                      | modal stays open (app: closes, OQ-18 / OQ-24)                                                                                   | au2 E                |
| B-21 | failed save (network / 500)                                | n-a in the prototype (local write); app: `toast.error` of the error key, the modal stays (`PartyFormDialog.tsx:79-83`)          | -                    |
| B-22 | read-only role                                             | no create button, no pencil (built, RP)                                                                                         | map `:162`           |
| B-23 | «Bütün bağlar»                                             | no create (P:16523 toast unreachable from Registry); quick adds pass the drawer's farm                                          | P:16523              |

## Not verified

- F-13 live in the prototype (the quick add from a drawer with a duplicate name): code read only (P:16527, P:16529).
- B-17 .. B-19 at 390 (the script's edit locator failed on the phone card: `au2-proto-390.txt` «R rename clash FAILED»).
- Whether a switched-off party's name counts as a duplicate on the backend: the prototype's pool leaves it out, so it
  creates a second record (map `:125-126`, code read); `3.10-registry.md:93` says «canlı sətirlər arasında» (live rows),
  which may or may not include an inactive row. Left to the backend (AN-11).

## Build (2026-11-19, commit 52b1b34; bundle raise 84f6eef)

Owner Q422 a («Tövsiyəm»). Final status: F-1 .. F-11 `built`; F-12, F-13, F-14, F-16, F-17 `built` (Q422 a, on the
mock's AN-278 answer); F-15 `api-need` AN-278 (the backend's one 422 must name the holder; the mock has one holder per
name, so the order is not testable on it); F-18, F-19 `built`; F-20 `n-a` (OQ-18 / OQ-24). Counts: 18 built, 1 api-need,
1 n-a (20). AN-AU-1 is filed as AN-278 (`docs/API_NEEDS.md`).

Refs: `src/features/registry/components/PartyFormDialog.tsx` (gate `trim().length >= NAME_MIN`, the phone `onChange`
drops `PHONE_DROP`, per-type placeholders, `handleError` with `partyDuplicateSchema`; without `details.existing` the old
field error stays), `src/features/registry/schemas.ts` (`partyDuplicateSchema`, `PHONE_DROP`), `src/mocks/handlers/parties.ts`
(`duplicateError(holder)`), az / en `registry.form.*`. `onSaved` takes `{id, name}`: every reader uses only the id. The
clash example names the form's own type («(müştəri)», «(təchizatçı)», «(torpaq sahibi)», Q422 a).

Tests: `src/test/registryPartyFormAu2.test.tsx` (13). Seen red before the code: the gate (create, edit), the phone filter,
the placeholders (on HEAD's form and locales: «expected 'məs. +994 50 123 45 67' … 'məs. +994 12 555 00 11'»), both
same-type duplicates, both clashes, both renames, the land wizard pick (11); the double click and the same-name save
passed before. `registry.test.tsx` two duplicate tests now expect the Q422 a texts. jsdom does not apply `maxLength`:
the 26-character cut is checked live only.

Live `scripts/parity/s3-au/au2-app.mjs`, out `au2-app-1280.txt` / `au2-app-390.txt`: gate grey `#cbd5e1` not-allowed at
«», «a», « a », green `#16a34a` at «ab», « a b »; 130 → 120; phone typed «+994 (50) abc-12 x34» → «+994 (50) -12 34»,
«050.123.45.67» → «0501234567», «50a1b» → «501», 26 digits → 20, an inserted paste «+994 abc 12 …» → «+994 12 345 67 8»;
the three types' placeholders; «bakı marketləri asc», «Aaf Meyve MMC», «AGROKIMYA MMC» select the existing party with
the toast, close, 4 → 4 rows; the two clashes and the two renames keep the form with the prototype texts; the same name
saves; a double click one POST. Readers: the Tara «alış» supplier («box pak mmc» → «Box Pak MMC» in the field) and the
land wizard landowner («quba belediyyesi» → «Quba Bələdiyyəsi» in the select) at both widths. Not live-checked: the Gəlir,
Məsrəf, Sərmayə and Alış drawers' full-form readers (same `onSaved(party.id)` code, read). Not changed: the pickers'
inline add «+ «{ad}» — yeni … kimi əlavə et» (`src/features/finance/hooks/useQuickParty.ts`) still shows the generic
error on a used name (Q436).
