# Gate BG3 round 1 - checker C section draft (plantings: BW8f contract, drawer slices index)

Start: 2026-12-01 21:36:44. End: 2026-12-01 22:18:59 (about 42 min wall time; most of it waiting for the shared
browser lock).

Scripts (all browsers through `scripts/parity/gates/bg3/lock.mjs`): `C-run.mjs` (re-runs the builder's
`scripts/parity/s3-bw/bw8f1..4-app.mjs` unchanged, browser through the lock), `C-openapi.mjs`, `C-edge.mjs`,
`C-noroute.mjs` (MSW worker answers 404 on every pending route, set before login, as the real backend would),
`C-roles.mjs`, `C-all.mjs`, `C-drawer.mjs`, `C-proto.mjs`. Outputs in `scripts/parity/gates/bg3/C/out/`.

## 1. bw8f-plantings.md

Checked: openapi `api/openapi.json` (every `/v1/plantings*` and `/v1/seasons*` operation, `out/C-openapi.txt`);
`src/mocks/contractDrift.ts:467-528` (the BW8f entries); BR cites in `docs/backend/w9/BACKEND_REQUESTS.md` and
`docs/backend/REQUESTS-2026-12.md`; AN cites in `docs/API_NEEDS.md`; owner answers Q529 .. Q536
(`MORNING_QUESTIONS.md:2583-2675`, `docs/questions/open-2026-11-23.md:380-490`), Q19 a, Q58 a, OQ-2 c, OQ-25 a;
prototype source P:7285-7292, P:8990-8996, P:13478-13484, P:13610-13662 (read), prototype live Quba «1-ci kvartal»
loss / move dialog (`out/C-proto-1280.txt`); app `/plantings` (list, card, «Tarixçə», row map, loss / move / replant /
fill / void dialogs, drawer create / edit / delete, Sezonlar panel, sort modal, bearing year, close / reopen) and the
readers `/orchards/f1k1`, `/orchards/f2k4`, `/registry/losses`, `/finance?tab=cost-price`, `/field-work`; widths 1280 and
390; roles Sahib, Menecer, Baxış, Mühasib, Aqronom, Operator, teskilat@, bos@, Sahib under «Bütün bağlar»; outputs
`out/C-bw8f1..4-1280.txt`, `-390.txt`, `C-edge-1280/390.txt`, `C-noroute-1280/390.txt`, `C-roles-1280.txt`,
`C-all-1280/390.txt`.
Result: fail

Holds (measured): the builder's four live runs re-run unchanged at 1280 and 390 give the same wire and texts as
`scripts/parity/s3-bw/out/bw8f*-app-*.txt` (diff only dates, ids and the finance maya figures of C-2): list
`GET /v1/plantings ?farmId,page,limit` per orchard, summary, KPIs (`farmId=all` under «Bütün bağlar»), card
`?farmId`, the f1k1 header «3,88 ha · 5 710 ağac · 3 sort», badges «− 150 itki» / «20 köçürülüb», the move line
«20 ağac · Köçürüldü» without buttons (P:13644, Q58 a). Every write body matches its openapi key set: create
`{clientUuid, farmId, mode, parcelId, plantDate, rowRanges, treeAge, varietyId}` with no null keys, the block create
with `sectionIndex` / `treesPerRow` / `lifespanYears`, PATCH `{farmId, plantDate, rowRanges, sectionIndex: null,
treeAge, updatedAt, varietyId}` (no `parcelId` / `mode`), loss `{clientUuid, farmId, qty, lossReasonId | reason,
lossDate, fromRow?, toRow?}` (never both reasons, no `saveReason`), move (the nine `MoveTreesRequestDTO` keys), replant
`{clientUuid, farmId, qty, plantDate}`, fill `{farmId}`, void `DELETE …?farmId` with `{reason}` in the body (Q531 a),
marks `POST …/harvest-done` / `…/harvest-reopen {farmId}`, bearing year `PATCH …/parcels/{id} {bearingYear, farmId,
updatedAt}`, close `{endOn, farmId, reason}`, reopen `{farmId, reason}`. Drift: `grep -c "slice: 'BW8f'"` = 0; the ten
`pending` entries (#2 .. #10, #13) exist with their BR; #1, #11, #12 and the maturity entry are gone. Every BR cited
(BR-05, 08, 22, 34, 36, 39, 42, 64) exists in both BR files (numbering kept, `REQUESTS-2026-12.md:6-7`); every AN cited
exists (AN-293 .. AN-296 filed, `API_NEEDS.md:301-304`). New i18n keys of the built paragraphs exist in az and en
(history.moved, card.treesBadge, drawer.errors.carveRefused / section / rangeOverrides / saplingShortUnknown,
lossDialog.reasonOff / moveRoom / moveSame / rangeUnknown, replantDialog.alreadyFilled / dateRange,
deleteDialog.moveBlocked, closeDialog.warningsTitle). With the pending routes answering 404 (`out/C-noroute-1280.txt`,
`-390.txt`): KPI cards, list cells, panel header «3,88 ha · — · — sort» and maturity read «—» (F1-12, F1-13); «Tarixçə»
keeps the loss lines and buttons without season lines (F1-14); the loss dialog reads «Cərgə 63: … hazırda — ağac …» and
saves (F3-8); replant «maksimum — ağac», count empty (F3-15 deviation); «Sil» disabled with «Tezliklə», no DELETE
(F2-17, Q530 b); drawer «Canlı hesablama» all «—», create enabled and the mock refuses rows 30-31 of f2k4 with the rows
text (F2-6, F2-10 deviation); Sezonlar «— təyin edin», no window warning, strip «açıq», marks from the season row (F4-4,
F4-9). Edge set (`out/C-edge-1280.txt`, `-390.txt`): loss qty empty / 0 / abc / -3 / 2.5 keep save disabled with «Say 1
ilə mövcud ağac sayı arasında olmalıdır.» (prototype: grey `rgb(203,213,225)` not-allowed for empty / 0 / -3,
`out/C-proto-1280.txt`); typed reason «Su» → «Ən azı 3 simvol yazın», no request; default reason «Quruma»
(`lr-f1-dried_out`) = prototype first list item (P:13611); double click on loss save, void, replant, drawer create and
close each sends exactly one write; void «abcd» toasts «Ləğv səbəbini yazın (ən azı 5 simvol).» (P:13660); bearing
year focus + Tab, 1900, 2200 on an automatic row send nothing and keep 2021 (F4-12). Roles (`out/C-roles-1280.txt`,
`C-all-1280.txt`): Baxış no write button and no enabled year field; Menecer «Yeni əkmə», card writes, no «Sezonu bağla»
/ «Yığım bitdi», window disabled (F4-18); Mühasib lands on «/», no «Əkmələr» nav (Q19 a); Aqronom no nav (lands on
/orchards); Operator no nav, its field-work reads `GET /v1/plantings?farmId=f1` (Q536 a); «Bütün bağlar» list, card and
Sezonlar show no write button and no enabled year field (OQ-2 c), KPIs `farmId=all`, other reads per farm. Dialog
boxes at 390: loss / void / replant 20..370, close 16..374, drawer 0..390; no page overflow at 1280 or 390 in any run.
Prototype cites read in source: P:8993 (badge split «− N itki» / «N köçürülüb»), P:13644 (`reason:'Köçürüldü'`),
P:13660 (void reason ≥ 5), P:13481 (a cleared lifespan keeps the old one: F2-14 deviation holds), P:7289-7290 (a year
≤ 1900 clears the manual year: F4-12 deviation holds).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| C-1 | bug | «Sezonu bağla» with the close-checks read missing (404, the real backend's state: the route is `pending`, BR-08) shows a `role=alert` «Qeyd tapılmadı.» («record not found») above the date, in the warning colour, on every close. Every other pending read of the slice treats 404 / 422 as «no route» and shows «—» or nothing (`isNoRoute`: SeasonsPanel.tsx:401, ReplantDialog.tsx:42, DeletePlantingDialog.tsx:54, LossDialog.tsx:120, PlantingKpis.tsx:50); the close dialog does not use it. Against Q494 a («a 404 … shows «—»») and the builder's own rule (BW8f1 deviation: only a 500 keeps the error box); F4-14 and the drift note (`contractDrift.ts:519-522`) promise only «the reason box and the save», which hold. | n-a (the prototype computes the checks itself; the state exists only on the real backend) | `CloseSeasonDialog.tsx:287-290` (`checks.isError` → `errorMessageKey`, no `isNoRoute`); `out/C-noroute-1280.txt` «close dialog: [… "Qeyd tapılmadı." …]», same at 390 |
| C-2 | risk | Two harvest figures for the same Quba Alma season on `/plantings`: the Sezonlar sort table (finance maya read, BW8j5) gives Golden «3,5 t (+120 cavan)», Fuji «1 t», header «mayaya: 4,5 t», Redhaven «0 kq»; the Kvartallar list / card / close check of the same page give 1-ci kvartal Golden 3,5 t + 3-cü kvartal Golden 1,5 t, Fuji 600 + 400 kq, «Yığım faktı var — 6 t», Şaftalı 1-ci kvartal «4 t». The builder's BW8f4 run (2026-11-21) had Golden «5 t», Redhaven «4 t» (`s3-bw/out/bw8f4-app-1280.txt:4`), so F4-19 «as today» no longer holds: the finance mock's maya (`src/mocks/handlers/finance.ts:4106-4186`, moved in BW8j5) and the plantings mock's summary / close checks now read different harvest data. Mock data only (D-f2 hands the maya to BW8j); on one screen the owner sees 4,5 t and 6 t for one season. | not opened in this state (the prototype's sort table and list read one harvest store; owner-data figures differ from the seed) | `out/C-bw8f4-1280.txt:3`, `:28` vs `out/C-bw8f1-1280.txt:3`; `out/C-noroute-1280.txt` «season text» |
| C-3 | risk | Backend requests missing for routes and fields the slice keeps on the mock. AN-293 (moved count, Q532 b), AN-294 (`shortage`), AN-295 (replant maximum read), AN-296 (per-range overrides: Q529 c «AN-296 asks the backend»), AN-59 (Operator / Aqronom plantings read: Q536 a «AN-59 goes to the backend as a BR») appear in no BR of `docs/backend/w9/BACKEND_REQUESTS.md` or `docs/backend/REQUESTS-2026-12.md` (grep: no `AN-29[3-6]`, no replant / moved / shortage / per-range text). The drift notes of #5 `GET …/replant-check` and #6 `GET /v1/plantings/{id}/row-trees` cite «BR-39», but BR-39 (`w9:469-484`, `REQUESTS-2026-12.md:435-439`) names neither route (it has `/parcels/{id}/row-list` for AN-19, not `/plantings/{id}/row-trees`, and no AN-31 / AN-295). Repo CLAUDE.md «frontend logic first» (owner 2026-11-30): what the backend must add is written in `BACKEND_REQUESTS.md`. | n-a | `src/mocks/contractDrift.ts:500-511`; `docs/API_NEEDS.md:301-304`; inventory §9 |
| C-4 | nit | §9 still says AN-293 .. AN-296 are «Proposed (not filed; temporary ids …)»; they are filed (`API_NEEDS.md:301-304`). | n-a | `bw8f-plantings.md:274-285` |
| C-5 | nit | §12 shows Q529 .. Q536 with «Tövsiyəm» only; the owner answered on 2026-11-30 (`open-2026-11-23.md`: Q529 c, Q530 b, Q531 a with «itkide … sebeb mutleq yazilmalidir», Q532 b; Q533 .. Q536 left empty = recommendation). §3, §5, §6 and §13 describe the pre-build state without a marker (e.g. §13 item 10 «the mock answers a filled loss's fill / void with 409 STALE_UPDATE», fixed in BW8f3; §3 file:lines of 2026-11-20). | n-a | `bw8f-plantings.md:93-112`, `:620-671`, `:677-699` |

Not verified:

- P:13642 (prototype move, «16.10 sahib (S5)»): a move into a kvartal without a manual year sets that kvartal's
  bearing year to the source kvartal's when the target's is later (`userKvMature`). No inventory row names it (not in
  `bw8f-plantings.md` F3-12 nor `plantings-loss-dialog.md`); the mock move (`src/mocks/handlers/plantings.ts:1057-1089`)
  copies the planting's plant date and leaves `db.maturityOverrides` alone; the backend's behaviour was not read. My
  prototype move attempt did not save (target select and rows not filled, `out/C-proto-1280.txt` «open after move:
  true»), so the prototype was not seen in that state: no finding, only a pointer for the gate agent.
- The real backend's answers (422 shapes, `@IsOptional` and null, a body on DELETE) - inventory §14, unchanged.
- e2e specs not read.

## 2. plantings-drawer-next.md

Checked: the five slice inventories it names (`docs/inventory/plantings-drawer-place.md`, `-calc.md`, `-ranges.md`,
`-checks.md`, `-save.md`: all `Status: complete`) and their gate reports (place / calc / ranges / save `Result: closed`
closeouts, checks `Result: pass`, dated 2026-11-05 / 2026-11-06); `wiki/prototype/Planting Drawer Logic.md` §5, §7
exist; AN-26, AN-32 and audit PL-05, PL-32 .. PL-37 exist (`docs/AUDIT_2026-11-03.md:133`, `:231-233`, `:310`,
`:409-410`); prototype P:4989, P:5020, P:5062, P:5119, P:13427, P:14787, P:16662 read; live drawer at 1280 and 390
(`out/C-drawer-1280.txt`, `-390.txt`, `out/C-all-1280.txt`, `-390.txt`).
Result: pass

Holds (measured): Sahib, «Yeni əkmə», Quba «Alma bağı · 1-ci kvartal»: empty form save disabled, computed
`rgb(203, 213, 225)` on white, cursor `not-allowed` (P:16662 `#cbd5e1`); «Canlı hesablama» 0 / 0 / «0,00 ha» empty,
«9 · 630 · 0,42 ha» for Golden 1-9 with the «same» banner and the save grey (D4); Golden 60-62 over Fuji shows the
per-row capacity / free text and the add hint, save grey; reverse 10-5 «Son cərgə başlanğıcdan kiçik ola bilməz» and
the rangeBad banner «… 1–84 aralığında …»; 85-86 rangeBad; on a free run (Şamaxı 2-ci parsel rows 1-2) save green
`rgb(22, 163, 74)`; date cleared grey; 1985 «Tarix 1990-dan əvvəldir — … qeyd bloklanmır …» and green (PL-05); age -3 /
2.7 and lifespan 0 / 2.5 refused with their texts and grey, age 0, lifespan 20 or empty green (D5); Escape closes
with no write. Drawer at 390 spans 0..390, save right edge 366; at 1280 330..1280. «sort/tarix fərqləndir» and
«İnterval əlavə et» present (D3).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| C-6 | nit | Stale draft index: it still reads «Status: draft … each slice becomes its own inventory … when it starts» and marks only D4 / D5 done; D1 .. D3 are complete too (gates closed 2026-11-05). | n-a | `docs/inventory/drafts/plantings-drawer-next.md:3`, `:5-6` |

## Withdrawn

- Escape and an outside click close the loss dialog in the app (`out/C-edge-1280.txt` «Escape: dialogs open: 0»,
  «outside click: dialogs open: 0»); the prototype keeps it open (`out/C-proto-1280.txt` «open after Escape: true»,
  «open after outside click: true»). Covered: owner OQ-18 / OQ-24, `plantings-loss-dialog.md:33` (I-40).
- The Baxış sees no write button (`out/C-roles-1280.txt`); the prototype shows them and blocks on save. Covered: owner
  OQ-25 a, `plantings-parcel-panel.md:179` (I-94).
- With the close-checks read missing the close still asks a 3-letter reason although the backend's `reason` is
  optional: the row F4-14 states it, and the owner's Q531 note asks a reason on losses; no finding.

## Owner questions

None new. Q529 .. Q536 are answered (C-5).
