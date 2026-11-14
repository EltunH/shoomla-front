# Inventory: land - kvartal detail «Sahədəki materiallar» list and the return to stock (S3 B15b)

Status: complete
Scope: slice B15b of `docs/inventory/drafts/land-detail-cells.md` (S3 B15, split 2026-11-14): audit LND-06 («Sahədəki
materiallar · N qeyd» with «Anbara qaytar»), carried in from gate land-material-note:88. The «Yararsız» dialog is
B15c (`land-detail-cells-b15c.md`), built right after this slice. Depends on B14d (Aqronom on the detail).
Prototype: P:584-600 (markup), P:10707-10713 (list logic), P:3923-3934 (return dialog markup), P:10239-10280 and
P:16984-16986, P:16995-16996 (dialog logic). Maps: `wiki/prototype/Land Kvartal Detail Logic.md` §2.2, §2.3;
`wiki/prototype/Materials Stock Dialogs Logic.md` §4 (opener `src 'kv'`).
Gate: docs/inventory/gates/land-b14d-b15.md (one group gate for B14d and B15a .. B15d)
API: AN-87 (field state, its moves), AN-128 (wizard trellis records), AN-178 (Aqronom reads); new AN-182 (per-record
kvartal read and the return of any record). Quantities, counts, the place text and the audit come from the backend.

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built.

## Live runs (confirmed 2026-11-14)

- Prototype, Sahib, «Alma bağı · 4-cü kvartal» (9 records) and «Şaftalı bağı · 2-ci kvartal» (7): `node cells-proto.mjs
1280 all` → `out/confirm-proto-all-1280.txt` (M0 .. M14); `node cells-proto.mjs 390 mats` → `out/confirm-proto-mats-390.txt`
  (this run reloads per kvartal). Without a reload at 390: `node cells-proto-extra.mjs 390 phone` →
  `out/confirm-extra-phone-390.txt` (C4 .. C6). «Bütün bağlar»: `node cells-proto-extra.mjs 1280 allfarms` and `… 390 all`.
  Roles: `out/confirm-proto-all-1280.txt` «R» (qa-baxis, qa-muhasib), `out/confirm-extra-1280.txt` «B» (qa-aqronom).
- App: no block today (`out/confirm-app-1280.txt`). Mock: `out/confirm-mock-probe.txt` (`GET /v1/parcels/f1k1/field-materials`,
  `GET /v1/materials/field?farmId=f1`, a return probe on fm-1).

### Prototype, measured (all confirmed)

| what                         | 1280                                                                                                                                  | 390                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| block                        | margin-top 13, padding-top 12, border-top 1px #f1f5f9                                                                                 | the same                             |
| head button                  | 445×40, min-height 40, transparent, pointer, gap 8; text 13px / 700 #334155; `package` 15 #16a34a; caret rotate 180° (.15s) when open | 324×40                               |
| hint (open)                  | 11px / 400 #94a3b8, line 16.5px, margin 4px 0 6px                                                                                     | the same                             |
| record row                   | 445×55, padding 9px 0, gap 10, wrap; name 13px / 600 #0f172a; sub 11.5px / 400 #64748b                                                | 324×95 (buttons wrap under the name) |
| «Anbara qaytar» / «Yararsız» | 109×36 / 73×36, radius 8, padding 6px 12px, 12px / 600, min-height 36; #f0fdf4 / #15803d / #bbf7d0 and #fffbeb / #92400e / #fde68a    | the same sizes                       |
| return dialog                | 430×377, overlay z 61; «İmtina» white / #334155 / #e2e8f0; «Anbara qaytar» #16a34a, white, pointer                                    | 350×379                              |
| scroll width                 | 1280 / 1280                                                                                                                           | 390 / 390                            |

### Prototype, observed

- Confirmed: «Alma bağı · 4-cü kvartal» «Sahədəki materiallar · 9 qeyd», closed on first view. Open: the hint, one row
  per stored record («Parsinka (stolba)» «15 ədəd · cərgə 1–1», «Məftil» «1 078 metr · cərgə 1–4», … «Klyonka» «20
  ədəd · cərgə 1–4»); a record without its own rows reads «bütün kvartal» («Şaftalı bağı · 2-ci»: «Anker» «100 ədəd ·
  bütün kvartal»); two equal records stay two rows («Parsinka (stolba)» «100 000 ədəd · cərgə 1–50» twice). A head
  double click leaves it open (M1b: 9 rows). Kvartals without records have no block (Quba «Alma 1-ci / 2-ci / 3-cü»,
  «Şaftalı 1-ci», QA-SEZON «Alma 2-ci / 3-cü», «Albalı 4-cü», «Qoz-fındıq 1-ci», Şamaxı «Üzüm 1-ci / 2-ci»).
- The open flag is one for the session: confirmed at 1280 (M2) and, added, at 390 without a reload (C5 opened on
  «Alma 4-cü», C6 «Şaftalı 2-ci» opens with its 7 rows); a page reload closes it (390 reload run M2: rows []).
- Return, confirmed: «Anbara qaytarılsın?», «15 ədəd «Parsinka (stolba)» — «Alma · 4-cü kvartal · cərgə 1–1»
  yerindən Quba Bağı anbarına köçürüləcək. Material yenidən istifadəyə açılır (götürmə/sərf/transfer); kvartal-cərgə
  istinadı təmizlənir, əməliyyat auditə yazılır. Pul hərəkəti yoxdur.», label «Qaytarılan miqdar (maks 15 ədəd)», hint
  «Az yazsan qalanı sahədə (istinadlı) qalır — ona sonra ayrıca qərar verərsən (məs. qalanını ziyan yaz).», qty 15.
  «» and «0» no red line; «-5» becomes «5»; «99999» and «15.01» → «Maksimumdan çoxdur — 15 ədəd-dən artıq qaytarıla
  bilməz.»; «15.004» no line; «2.5» kept; text cannot be typed (number field). Escape and an outside click keep it open;
  «İmtina» closes; reopened → 15. Confirm 5 → toast «Anbara qaytarıldı — 5 ədəd yenidən istifadəyə hazırdır», row «10
  ədəd · cərgə 1–1», count still 9. Over max + confirm → stays open, no new toast. Double click on the confirm (qty 1) →
  one write (row 10 → 9, one new toast). The same at 390.
- Roles, confirmed and added: qa-baxis, qa-muhasib and (added) qa-aqronom see the banner, the list and both buttons;
  a return confirm → toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», the dialog closes, the record is
  unchanged (qa-aqronom: «Parsinka (stolba)» «1 500 ədəd · cərgə 1–90» before and after).
- Added, «Bütün bağlar» (header «Bütün bağlar» held, 1280 and 390): the block, both buttons, and the Sahib's return
  WRITES there (toast «Anbara qaytarıldı — 1 ədəd …», «15 ədəd» → «14 ədəd»). The app keeps «Bütün bağlar» view only
  (owner OQ-2 c), so I-24 stays deferred.

### App before the slice

No block on any parcel (`out/confirm-app-1280.txt`). The mock already holds four records on f1k1
(src/mocks/db.ts:146-196) and answers them in two shapes, neither of which fits the block:

- `GET /v1/parcels/f1k1/field-materials` (AN-87, src/features/finance/api/financeApi.ts:354-359, handler
  src/mocks/handlers/finance.ts:5427-5445): one row per NAME with the summed quantity, no record id, rows or price
  (`[{name Məftil, METRE, 8 400 000}, {Tros, 1 200 000}, {Gripler, 2 400 000}, {Anker, 120 000}]`). It feeds the finance
  write-off picker (src/features/finance/components/WriteOffRecordDialog.tsx:102, P:13824-13828 per-name semantics).
- `GET /v1/materials/field?farmId=f1` (AN-87 B9a/B9b, src/mocks/handlers/materials.ts:525): per farm and material,
  one `places[]` line per stored record with `recordId`, `location`, `quantityMilli`, `lossValue`, `isOrphan`: fm-1
  «Alma · 1-ci kvartal» (the whole kvartal), fm-2 «Alma · 1-ci kvartal» `lossValue 240 000`, fm-3 «… · cərgə 1–85»
  (orphan), fm-4 «… · cərgə 1–90» (orphan, `lossValue 36 000`). Paged, grouped by material, no parcel id: the app cannot
  pick one kvartal's records out of it without a frontend rule.
- `POST /v1/materials/field/fm-1/return` → 409 STALE_UPDATE «The record still points to existing rows» (only orphans
  move today, src/mocks/handlers/materials.ts:558-559).

Decision for the slice (recommendation): do not change the AN-87 `field-materials` shape (its finance consumer needs one
row per name); add the per-record read AN-182 `GET /v1/parcels/{id}/field-records` (inferred) in the materials feature
(`materialsApi`), its mock built on the same place rule as `fieldRows` (src/mocks/handlers/materials.ts:313-336:
`isWhole = !rowsExplicit && fromRow === 1 && toRow >= rows`), and extend the existing `POST /v1/materials/field/{id}/return`
to any record of the parcel (`source: 'PARCEL'`). Boundaries: `eslint-plugin-boundaries` lets a feature import another
feature's `index.ts` only (.oxlintrc.json:333-400); land already imports `@/features/materials`
(src/features/land/api/useParcelMutations.ts:9, src/features/land/components/wizard/StepMaterial.tsx:15), so a direct
import passes the lint; `FieldOrphanDialog` is not exported today (src/features/materials/index.ts:1-4). Land must not
import finance (finance imports land in four files, e.g. src/features/finance/components/WriteOffRecordDialog.tsx:13;
the page-layer rule of src/pages/ParcelPage.tsx:17). Recommended: the block (list, dialogs, mutations) lives in the
materials feature, exported from its index, and reaches `ParcelDetailView` through a page-layer slot as
`ParcelPlantingSlots` does (src/features/land/components/ParcelDetailView.tsx:69-76, src/pages/ParcelPage.tsx:27-38).
The slot is not gated by `canSee(role, 'materials')`: Aqronom (materials «none», src/features/auth/permissions.ts:21)
sees the list in the prototype (live); the write buttons follow the land write rule (`canWrite`, one orchard).

## Elements

| id   | element                                                                                                                                                              | prototype                                                | status   | where / why                                                                                                                                                                                                                              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-11 | «Sahədəki materiallar · {n} qeyd» block after the material note, before the row groups; only when the kvartal has field records                                      | P:584-586, P:10708, P:10713                              | built    | src/features/materials/components/ParcelFieldMaterials.tsx:35-66 (AN-182 mocked `GET /v1/parcels/{id}/field-records`, src/mocks/handlers/materials.ts; slot src/pages/ParcelPage.tsx, src/features/land/components/ParcelAttributes.tsx) |
| I-12 | head button toggles the list; caret rotates 180°; closed by default; the open flag is one for the session                                                            | P:586, P:10709, P:10713                                  | built    | src/features/materials/store/useParcelFieldStore.ts:8 (open flag for the session, cleared on sign-out; Q116 a, answered 2026-11-14)                                                                                                      |
| I-13 | hint «Salamat material → «Anbara qaytar». Qırılıb/korlanıb → «Yararsız» (ziyan, yoxsa maya — hər dəfə soruşulur). Miqdarı qismən yazmaq olar.»                       | P:588                                                    | built    | src/features/materials/components/ParcelFieldMaterials.tsx:76-78, az + en `materials.parcelField.hint`                                                                                                                                   |
| I-14 | record row: name; «{qty} {unit} · {cərgə a–b, or bütün kvartal}»; buttons «Anbara qaytar», «Yararsız»                                                                | P:589-597, P:10710-10712                                 | built    | src/features/materials/components/ParcelFieldMaterials.tsx:80-117 (the «Yararsız» button is wired in B15c)                                                                                                                               |
| I-15 | return dialog from the kvartal (qty prefilled, max, red line, hint, «İmtina», «Anbara qaytar»), on any record, not only orphans                                      | P:3923-3934, P:10269-10280, P:16984-16986, P:16995-16996 | built    | src/features/materials/components/ParcelFieldMaterials.tsx:121-130 (`FieldOrphanDialog` with `source PARCEL`); the mock moves any record with `source PARCEL`                                                                            |
| I-16 | return confirm: the qty leaves the record into «{farm} anbarı»; audit «… (kvartal detalından)»; toast «Anbara qaytarıldı — {qty} {unit} yenidən istifadəyə hazırdır» | P:10269-10280                                            | built    | src/features/materials/components/FieldOrphanDialog.tsx:93-101 toast as the prototype; the audit text is the backend's (AN-182)                                                                                                          |
| I-23 | view roles (Viewer, Mühasib, Aqronom) see «Anbara qaytar» / «Yararsız» and are refused on confirm                                                                    | P:593-594, P:285-287                                     | deferred | OQ-25 a, Q102 a, LND-27 (built: the list without buttons, `canWrite`)                                                                                                                                                                    |
| I-24 | «Bütün bağlar»: the prototype shows the buttons and writes                                                                                                           | P:10598                                                  | deferred | OQ-2 c (built: the list without buttons)                                                                                                                                                                                                 |

## Behaviour table

App values: «mock answers X» = `out/confirm-mock-probe.txt` or the cited handler; «guess» until the AN-182 mock exists.

| id   | input / action                                             | prototype result (live unless «code»)                                                                                            | P:line                               | app expected                                                                                                                                                                                                                        |
| ---- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-19 | open a kvartal with field records                          | head «Sahədəki materiallar · 9 qeyd», closed                                                                                     | P:584-586                            | f1k1: «Sahədəki materiallar · 4 qeyd», closed, 13px / 700 #334155, 40 high (4 records mock answers, src/mocks/db.ts:146-196)                                                                                                        |
| B-20 | head click                                                 | the hint, one row per record with both buttons; caret 180°                                                                       | P:586-597                            | the hint and four rows: «Məftil» «8 400 metr · bütün kvartal», «Tros» «1 200 metr · bütün kvartal», «Gripler» «2 400 ədəd · cərgə 1–85», «Anker» «120 ədəd · cərgə 1–90» (place rule mock answers on /materials/field; order guess) |
| B-21 | head click again; head double click                        | closes; a double click leaves it as it was (open stays open, M1b)                                                                | P:10713                              | the same (`aria-expanded`; a double click toggles twice)                                                                                                                                                                            |
| B-22 | another kvartal while open; a reload                       | the next kvartal opens with its list open (1280, and 390 without a reload); a reload closes it                                   | P:10709                              | Q116 a: open for the session, closed after a reload or a sign-out                                                                                                                                                                   |
| B-23 | a kvartal without records                                  | no block                                                                                                                         | P:584                                | f1k2: no block (mock answers: no record on f1k2)                                                                                                                                                                                    |
| B-24 | «Anbara qaytar»                                            | «Anbara qaytarılsın?», the full qty prefilled, «… yerindən Quba Bağı anbarına köçürüləcək …»                                     | P:3923-3928, P:10712                 | the same texts with the backend's place («Alma · 1-ci kvartal» for fm-1, mock answers) and «Quba Bağı anbarına»; qty 8 400                                                                                                          |
| B-25 | qty «», «0», «-5», «99999», «15.004», «15.01», «2.5», text | «» / «0»: full qty; «-5» → «5»; over by more than 0.004: red line, confirm does nothing; «15.004» passes; «2.5» kept; no text    | P:3928, P:10244-10245, P:10270-10271 | as FieldOrphanDialog (docs/inventory/materials-field-orphans.md I-5): the same lines; nothing sent when over                                                                                                                        |
| B-26 | Escape, outside click, «İmtina», reopen                    | stays; stays; closes; full qty again                                                                                             | P:3924, P:10240                      | the same                                                                                                                                                                                                                            |
| B-27 | confirm 5 of 15; then the whole record                     | toast «Anbara qaytarıldı — 5 ədəd yenidən istifadəyə hazırdır», row 10, count 9; the whole record → the row leaves               | P:10269-10280                        | the same toast; list and count from the next read: fm-1 «8 395 metr» after 5, «4 qeyd»; whole → «3 qeyd» (guess: the mock answers 409 for fm-1 today)                                                                               |
| B-28 | double click on the confirm                                | one write                                                                                                                        | P:10269                              | one request (busy button, in-flight guard, `useInFlight` as FieldOrphanDialog)                                                                                                                                                      |
| B-29 | the return fails (503, network, 422 over, 409 stale)       | n-a; the prototype has no lock check on the return (P:10269-10271)                                                               | -                                    | error toast with the backend message, the dialog stays, the button enabled again                                                                                                                                                    |
| B-30 | the record read fails or loads                             | n-a                                                                                                                              | -                                    | the block's own ErrorState with «Yenidən cəhd et»; skeleton while loading; the rest of the card stays                                                                                                                               |
| B-31 | Viewer, Mühasib, Aqronom, «Bütün bağlar»                   | buttons shown; view roles' confirm → «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»; «Bütün bağlar»: the Sahib writes | P:593-594, P:10598                   | baxis@, muhasib@, aqronom@ and «Bütün bağlar»: the list without buttons (OQ-25 a, Q102 a, LND-27, OQ-2 c)                                                                                                                           |
| B-32 | 390                                                        | rows 324×95, buttons under the name; dialog 350×379                                                                              | P:590                                | the same wrap; dialog 350 wide; no page scroll                                                                                                                                                                                      |

## Seed needs (MSW)

- S-6 (B-19 .. B-32): the per-parcel record read AN-182 over `db.fieldMaterials` (f1k1 fm-1 .. fm-4 exist), each item
  `{recordId, name, unit, quantityMilli, fromRow | null, toRow | null}` with the `fieldRows` place rule; and the return
  on any record of the parcel. The return needs a catalogue material of the record's name in f1 (Q84 a): mock answers,
  every farm has the system materials «Anker», «Məftil», «Tros», «Gripler» (src/mocks/materials.ts:44-52, :101-108). A record
  without rows on a kvartal of more rows, or a second equal record, only in a test: new seed records change the counts
  other tests read (src/test/land.test.tsx:326, src/test/materialsFieldGroup.test.tsx:38; not re-checked).

## Built (2026-11-14)

Tests `src/test/landFieldMaterials.test.tsx` (15, all 15 seen red first): B-19 .. B-31 (B-32 is the live run). Own live
run `scripts/parity/s3-b15/cells-app-b15b.mjs` → `out/b15b-app-1280.txt`, `out/b15b-app-390.txt`: block mt 13 (gap 14
−1) pt 12 border #f1f5f9; head 445×40 / 324×40, 13px / 700 #334155, caret rotate 180° .15s; hint 11px #94a3b8 line 16.5
margin 4 0 6; rows 445×55 / 324×95 (buttons wrap under the name at 390); «Anbara qaytar» 109×36, «Yararsız» 73×36 with
the prototype colours; dialog 430 / 350 wide (height 371 / 372: the text of the seed record is shorter than the owner
data's, as B9b 392 vs 377); «» / «0» no line, «99999» and «8400.01» the red line, «8400.004» none; Escape keeps it,
«İmtina» closes, reopen 8400; 5 returned → toast «Anbara qaytarıldı — 5 metr yenidən istifadəyə hazırdır», row «8 395
metr», «4 qeyd»; f1k2 no block; baxis@, muhasib@, aqronom@ the list without buttons (445×49); scroll 1280 / 390.
AN-182 gains `location` (the backend's place text for the dialogs).

## Not verified

- The app side of every row (none exists yet); every «guess».
- The audit text of the kvartal return in the app (the prototype writes «… (kvartal detalından)», code P:10278; the
  audit journal was not opened in the run).
