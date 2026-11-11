# Gate: materials-export

Date: 2026-11-11
Round: 2
Checked: round 2 (re-check of round 1 G-1 .. G-10, the rows added after round 1 I-14, I-16, I-18, I-19, I-20, I-21,
I-22, and every control that reads the changed export readers); prototype P:265-287, P:7507-7515, P:8579, P:14226-14287;
app `/materials` (tab «Anbar») on Quba Bağı and «Bütün bağlar», `/finance`, `/finance?tab=write-offs`, widths 1280 /
390, roles app sahib / menecer / muhasib / aqronom / operator / baxis / yeni, prototype Sahib / Operator, owner data
`agri-data-2026-11-03.json`; code at commit 553ad1a (`src/mocks/handlers/exports.ts`,
`src/features/materials/components/MaterialsView.tsx`); working tree has no content change in `src/` (CRLF only)
Result: pass

Scripts (round 2, rerun before the closeout or the next phase): `scripts/parity/s3-b10/gate-r2-finance.mjs [email]
[width]` (Maliyyə drawer on `/finance` and `/finance?tab=write-offs`, the Ziyan file, then every export type probed on
the mock with the role's own token), `gate-r2-types.mjs [proto|app] [role] [width]` (every type of the drawer opened
from Materiallar picked one by one, both sides), and the round 1 `gate-export-app.mjs` / `gate-export-proto.mjs`
rerun. `npx vitest run src/test/materialsExport.test.tsx src/test/financeZiyanExport.test.tsx`: 2 files, 17 passed
(seen green only).

## Round 1 findings re-checked

- G-1 fixed. App Operator, Materiallar, «Ziyan jurnalı» picked: hint «Ziyan jurnalı (filtrə tabe) — Quba Bağı (yuxarıda
  seçilmiş bağ) · 3 sətir. «İxrac et» faylı yükləyir.», «İxrac et» enabled, file `agri-ziyan-2026-11-11.csv`, 8 columns
  without «Dəyər (₼)», 3 rows (1280 and 390). Prototype Operator: the same hint with 12 rows, the same 8 columns
  (`gate-r2-types.mjs proto operator`). Cause fixed at `src/mocks/handlers/exports.ts:22-25` (`money === false` types
  read by `STOCK_READERS`, which is a superset of `READERS` `src/mocks/handlers/finance.ts:51`: nobody lost a type).
  Consistent with R-63 (`sources/wiki/Backend Handoff.md:202`: a money-less role gets no fin / maya / audit file, the
  other files lose their ₼ columns) and P:14231.
- G-2 fixed. 390 app: Sahib / Menecer «İxrac» 83 × 36 at x 14 beside «Alış»; alone 83 × 34 at x 14 (Operator, Baxış,
  Mühasib, Sahib on «Bütün bağlar»). Prototype 390: Sahib 83 × 36 at x 117 (after «İmport» 93), Operator 83 × 34 at
  x 14 alone. 1280 unchanged: Sahib 83 × 34 at x 1084, Operator / Baxış 83 × 34 at x 1167 (prototype Operator x 1167).
  `MaterialsView.tsx:43` `max-md:grow-0! max-md:basis-auto!` overrides `PageHeader.tsx:23` `max-md:*:last:grow-2`.
- G-3 now owner question Q86 (`MORNING_QUESTIONS.md:858`), row I-21 `deferred`, I-8 note names it; no earlier answer
  covers it (`docs/OWNER_QUESTIONS_2026-11-03.md` and Q46 checked). Blocks I-21 only.
- G-4 fixed. I-16 `built`; Q85 (`MORNING_QUESTIONS.md:849-856`) no longer asks about cancelled purchases. App: the void
  seed purchase MA-006 (`src/mocks/materials.ts:235`) has no batch (`src/mocks/materials.ts:312`) and is in neither the
  Quba file nor the «Bütün bağlar» file (grep 0); a void from Maliyyə removes the batch
  (`src/mocks/handlers/finance.ts:4023`, code read, not run live).
- G-5 row I-22 added as `api-need` AN-89, see R2-2.
- G-6 fixed. I-18 says the outside click closes by OQ-18 (`docs/OWNER_QUESTIONS_2026-11-03.md:22`); live app 1280
  Sahib / Operator / Baxış open count 0 after a click at 40,450, 1 after Escape.
- G-7 fixed. I-14 `built` as an app decision, the same status as `finance-ziyan-export` I-13
  (`docs/inventory/finance-ziyan-export.md:32`). Prototype Operator toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
  yazılmadı.» on every type, app «CSV yükləndi — Excel-də açılır» (measured).
- G-8 fixed. All five quoted rows of the inventory header are in the prototype file byte for byte (390 Sahib file:
  lines 2, 7, 14, 45, 54), «Test derman … 34,16;litr;5;» included.
- G-9 fixed. AN-89 «Mocked as» = «S3 B10a (`GET /v1/exports?type=anbar`)»; 6 cells = the header's 6.
- G-10 fixed. AN-89 ends with the `=`, `+`, `-`, `@` escape line.

## Measured equal after the fix (no finding)

- Materiallar drawer 1280 Sahib and Operator: preset `anbar`, ten / six types, hint «· 20 sətir.», Escape keeps, double
  click on a slow file = one request and one download, «İxrac et» `disabled busy` and «Ləğv et» disabled during the
  request, file BOM / CRLF / 8 (Operator 7) columns / 20 rows, states 13 / 6 / 1; «Bütün bağlar» Baxış 27 rows, Quba 20 +
  Şamaxı 7; `yeni@` header only. Operator failure path: preview 500 → «Məlumat yüklənmədi» + «Yenidən cəhd et», «İxrac
  et» disabled; retry → «· 20 sətir.», enabled; file 500 → toast «Fayl hazırlanmadı — yenidən cəhd edin.», drawer open,
  no download; slow preview → «Sətirlər sayılır…», disabled.
- Maliyyə after the reader change (`gate-r2-finance.mjs`, 1280): sahib, menecer, muhasib, baxis, yeni reach `/finance`;
  header «İxrac» → preset `fin`, ten types, callout «Bu hesabat tipi hələ qurulmayıb — backend ixracı gözlənilir
  (AN-115).», «İxrac et» disabled, no `/exports` request; `?tab=write-offs` → preset `ziyan`, hint «· 3 sətir.» (yeni
  «Test Bağı · 0 sətir.»), file `agri-ziyan-2026-11-11.csv` with «Dəyər (₼)», 3 rows (yeni 0), drawer closed, toast «CSV
  yükləndi». operator lands on `/field-work`, aqronom on `/orchards`: no Maliyyə nav, no drawer.
- Mock answer per type, preview / file status: finance roles and yeni `ziyan` 200/200, `anbar` 200/200, the other eight
  501/501; operator `ziyan` / `anbar` 200, `fw` / `cilame` / `kvartal` / `tabel` 501, `fin` / `maya` / `mayaiz` /
  `audit` 403 (a money-less role gets no money type, R-63); aqronom 403 on every type.
- I-19 at 390: drawer 390 wide on both sides.

## Findings

| id   | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                                                              | app                                                                                                                                                                |
| ---- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R2-1 | nit                             | I-20 is `built` for every type of the drawer, but only `ziyan` and `anbar` download in the app; `fw`, `cilame`, `kvartal`, `tabel` (and `fin`, `maya`, `mayaiz`, `audit` for a money role) show the not-built callout with «İxrac et» disabled, while the prototype downloads each one (Operator: `fw` 29 rows, `cilame` 0, `kvartal` 8, `tabel` 0; Sahib also `fin` 168, `maya` 6, `mayaiz` 134, `audit` 1887). The note «AN-115 …» does not name the needs. Split the row: `ziyan` built; the rest api-need with AN-144, AN-175, AN-156, AN-164 (AN-115, AN-174 for the money types), or cite `finance-ziyan-export` I-9 (`api-need`, AN-115) | live `gate-r2-types.mjs proto operator` / `proto sahib`; P:14232-14277 | `docs/inventory/drafts/materials-export.md:43`; `src/features/exports/api/exportsApi.ts:19` (`BUILT_EXPORTS`); live `gate-r2-types.mjs app operator` / `app sahib` |
| R2-2 | nit                             | I-22 (row order) is `api-need` AN-89, but AN-89 says nothing about the order (no «order» in the row); round 1 G-5 asked for the row or an AN note, and the AN cited does not carry it. Add the order (prototype: by purchase date, states mixed, trees last; mock: screen group order) to AN-89                                                                                                                                                                                                                                                                                                                                                 | P:7513-7515                                                            | `docs/inventory/drafts/materials-export.md:45`; `docs/API_NEEDS.md:103`                                                                                            |
| R2-3 | nit                             | I-16 cites `src/mocks/handlers/materials.ts:447`, which is the `inStockMilli > 0` filter (spent batches, Q85). A void purchase leaves the stock at `src/mocks/handlers/finance.ts:4023` (void handler) and `src/mocks/materials.ts:312` (seed); the reference should name those                                                                                                                                                                                                                                                                                                                                                                 | P:7507                                                                 | `docs/inventory/drafts/materials-export.md:39`                                                                                                                     |
| R2-4 | nit                             | I-19 cites P:8673, which is the `actionMap` (the label «Alış» for `materiallar`), not the phone layout. The layout the row describes is P:275 (`agri-ghost`, no flex, keeps its width) and P:8579 (`pagePrimaryBtn` `flex:2` only on the primary on a phone); the measurement itself is equal                                                                                                                                                                                                                                                                                                                                                   | P:275, P:8579, P:8673                                                  | `docs/inventory/drafts/materials-export.md:42`                                                                                                                     |

Missing inventory rows: none. The round 1 missing rows were added as I-20, I-21, I-22.

Not verified: the G-1 and G-2 tests seen red before the fix (they would fail on the old code by reading: Operator `ziyan`
was outside `READERS`, and the button carried `flex-1`; not run); a void from Maliyyə followed by the CSV, live (code
read only); `npm run e2e` (not run by the gate; `e2e/` has no export spec, grep «İxrac» 0); «Menecer» and Baxış on the
prototype in round 2 (round 1 measured Baxış; no Menecer login); the prototype's Ziyan from the Materiallar drawer with
a Ziyan journal filter left set on the Maliyyə tab (the app sends only `farmId` from Materiallar, `MaterialsView.tsx:88`).

Seen outside this gate's range (not counted): at 390 the app «Alış» is 269 wide beside «İxrac», the prototype 166,
because the header «İmport» is absent in the app (audit M-04, open); AN-115 «Mocked as» still reads «not yet (17b+)»
though `ziyan` is mocked since S3 B3 (`docs/API_NEEDS.md`, AN-115 row); in dev every drawer open asks the preview twice
(`/exports/preview?type=anbar&farmId=f1` ×2, likely the StrictMode double effect; a build not checked).

Owner questions: Q86 (G-3, the CSV price after a bulk price) and Q85 a stay open; both have their rows `deferred`.
