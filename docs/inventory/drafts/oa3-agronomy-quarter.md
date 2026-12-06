# Inventory: the optional kvartal of «Yeni tövsiyə» (group OA, slice OA3)

Status: draft (built 2026-12-06, group OA; group gate `docs/inventory/gates/oa-group.md` Result: pass in round 1 (0 bug / 0 risk / 4 nit); G-1 / G-2 fixed in OAF `ca047770`, G-3 / G-4 kept, see the gate report)
Gate: docs/inventory/gates/oa-group.md
Scope: the owner's 2026-12-06 answer Q688 b (`docs/questions/ag.md:57-69`, `scripts/parity/oa/BUILD-BRIEF.md`): the
kvartal (the orchard's own term, Q128) of the agronomy recommendation form is optional, with a first choice for the whole
orchard; a save without a kvartal sends no `parcelId`; the «Doldurun: kvartal» part goes away; the list / card shows a
whole-orchard recommendation readably.

## Sources

- Map `wiki/prototype/Agronomy Logic.md:166` (P:3566, P:11881): «— kvartal seçin» + the active kvartals, «No «bütün
  bağ» option: a kvartal is required». Q688 b overturns this row only.
- Map `:144` (P:11834): the card meta of a whole-orchard record is «{date} · {orchard} · yazdı: …» (no kvartal part).
- Map `:276`: the backend create takes `parcelId?`; null or absent = the whole farm.
- Backend (read only): `create-agro-task-request.dto.ts:18-24` `@IsOptional() @IsUUID() parcelId?: string | null`,
  description «absent or null — the whole farm»; `agro-task.service.ts:65-82` `parcelId = body.parcelId ?? null`, the
  parcel check runs only when it is not null, the row stores null; `agro-task-response.dto.ts:14` `parcelId: string |
null`. So no BR and no AN: the backend already allows it.
- App before OA3: `RecommendationForm.tsx:358` `Field … required`, `:371` option «— {term} seçin», `:215` the
  «Doldurun: {term}» part, `:241` `parcelId` always sent (an empty string never reached the backend: the save was grey);
  `agronomyApi.ts:114` `parcelId: string`. Card `AgronomyCard.tsx:91-97` where = orchard + place (null for the whole
  orchard) + sorts; the search reads `where` (`:109-129`). Mock create `handlers/agroTasks.ts:205` already takes an absent
  `parcelId` as null.
- Other readers of a recommendation's parcel (grep `parcelId` / `AgroTask` outside `src/features/agronomy`): only the
  «İş qeydinə çevir» prefill `PlanDrawer.tsx:62-66` (`parcelId: null` = the drawer's first kvartal, AG6, unchanged). No
  dashboard, alert or export reads agronomy tasks; the agronomy screen has no filter chips and no export (search only).

## Rows

| id    | element                                              | ending | evidence                   |
| ----- | ---------------------------------------------------- | ------ | -------------------------- |
| OA3-1 | Kvartal select: optional, first choice whole orchard | built  | T1, T2, live 1280 / 390    |
| OA3-2 | «Doldurun» line without the kvartal part             | built  | T1; AG5 T1 updated         |
| OA3-3 | save without a kvartal: no `parcelId` key            | built  | T3 (mock), T4 (real path)  |
| OA3-4 | pick a kvartal, then back to the whole orchard       | built  | T5                         |
| OA3-5 | card / list of a whole-orchard recommendation        | built  | T3, T6; AG2 T updated      |
| OA3-6 | search finds «bütün bağ»                             | built  | T6                         |
| OA3-7 | «İş qeydinə çevir» of a whole-orchard recommendation | n-a    | AG6 behaviour, not changed |
| OA3-8 | filters / exports of recommendations                 | n-a    | none exist on the screen   |

## Behaviour table

| #   | input / action                                                    | expected                                                                                            | source                  |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------- |
| B1  | open the form on Quba Bağı                                        | Kvartal value '' , first option «— bütün bağ (hər kvartal)», no «*» on the label, then the kvartals | Q688 b; map :166        |
| B2  | open, nothing picked                                              | line «Doldurun: hədəf, preparat» (no «kvartal»); save grey                                          | Q688 b; map §6          |
| B3  | target + preparation, kvartal left on the whole orchard, save     | POST body has no `parcelId` key; toast; the new card meta «… · Quba Bağı · bütün bağ · yazdı: …»    | Q688 b; backend dto :24 |
| B4  | real backend path (structured keys off), whole orchard, save      | body keys `clientUuid, farmId, priority, text` only                                                 | backend dto :9-37       |
| B5  | pick «Alma bağı · 1-ci kvartal», then «— bütün bağ (hər kvartal)» | value ''; Sort field gone, picked sorts cleared; save sends no `parcelId`                           | AG4 change clears sorts |
| B6  | picked kvartal, save                                              | `parcelId` = the kvartal (unchanged)                                                                | AG5 T3                  |
| B7  | sezon@ on Böyük Bağ (term «Parsel»)                               | first option «— bütün bağ (hər parsel)», label «Parsel»                                             | Q128                    |
| B8  | change the orchard after picking a kvartal                        | kvartal back to the whole orchard (value '')                                                        | P:11908 (AG4)           |
| B9  | «Təkrar lazımdır» of a whole-orchard recommendation               | the form starts on the whole orchard (`repeatOf.parcelId ?? ''`, code unchanged)                    | AG6                     |
| B10 | card of a whole-orchard record (seed / backend `parcelId: null`)  | meta «{date} · {orchard} · bütün bağ · yazdı: {author}»; with a kvartal unchanged                   | Q688 b «readably»       |
| B11 | search «bütün bağ»                                                | whole-orchard cards stay, kvartal cards hide                                                        | map §5 match            |
| B12 | «Bütün bağlar»                                                    | the same meta per card, with each card's orchard; no write button (OQ-2 c)                          | AG G-1                  |
| B13 | backend 422 `field: parcelId` (a kvartal archived meanwhile)      | «Bu kvartal artıq aktiv deyil — başqasını seçin» under the field (unchanged)                        | AG5                     |
| B14 | 1280 / 390                                                        | the select keeps its 44 px row, the option text fits; no horizontal overflow                        | P:3565                  |

Decision (mine, listed for the owner): the prototype card names only the orchard for a whole-orchard record (P:11834);
OA3 adds «bütün bağ» after the orchard so the reader sees it is meant for every kvartal, not a kvartal left out, and the
search finds it. Default kept unless the owner says otherwise.

## Tests to write first

`src/test/oa3AgronomyQuarter.test.tsx`: T1 (B1, B2), T2 (B7), T3 (B3 + new card meta), T4 (B4), T5 (B5), T6 (B10, B11).
AG tests that pin the old behaviour, updated in the same commit: `ag4AgronomyForm.test.tsx` (placeholder text),
`ag5AgronomySaveDone.test.tsx` T1 (the «Doldurun» line), `ag2AgronomyCards.test.tsx` (whole-orchard meta).

## Build evidence

- Tests: `src/test/oa3AgronomyQuarter.test.tsx` T1 .. T6, all 6 seen red before the code
  (`scripts/parity/oa/out/oa3-red.txt`: option text, grey save so no body, no «bütün bağ» meta), green after
  (`oa3-green.txt`). AG pins updated in the same commit: `ag4AgronomyForm.test.tsx` T1 / T3 / T3b (option text),
  `ag5AgronomySaveDone.test.tsx` T1 (line), `ag2AgronomyCards.test.tsx` T6 (whole-orchard meta); they failed on the new
  code first (`oa3-ag-before-update.txt`, 5 failed), then the OA3 + AG + AU agronomy files 94 / 94 (`oa3-related.txt`).
  No shared mock or helper changed: no full vitest.
- Live, mock 5173 (`scripts/parity/oa/oa3-app.mjs` → `out/oa3-app-mock-1280.txt`, `-390.txt`): B1 label «Kvartal» (no
  «*»), value '', first option «— bütün bağ (hər kvartal)», select 400x44 at 1280, 302x44 at 390; B2 line «Doldurun:
  hədəf, preparat», then none; B5 kvartal f1k1 shows the Sort field, back to '' hides it; B3 POST 201 body without
  `parcelId` → `parcelId null`, AQ-011, dialog closed; B11 search «bütün bağ» → AQ-011 and AQ-002, both «… · Quba Bağı
  · bütün bağ · yazdı: …»; B7 / B8 sezon@ → Böyük Bağ: label «Parsel», «— bütün bağ (hər parsel)», value ''; page and
  dialog overflow 0 at both widths. B12 not reached on the mock: the teskilat@ orchards' seed has no whole-orchard row
  (covered by the card code path of B10, the same component).
- Live, real backend 5180 (`out/oa3-app-real.txt`, one Sahib login, in-app navigation only, 1280 then 390): B1 / B2 / B5
  as on the mock (Demo Bağı, «— bütün bağ (hər kvartal)», 1 kvartal); B10 the existing whole-farm record of AG0
  (`parcelId null`) reads «03.12.2026 · Demo Bağı · bütün bağ · yazdı: Sahib Əliyev». No write: Demo Bağı has no
  «Gübrə-dərman» preparation in its catalogue, so the form cannot save (preparation required, Q686 a); adding one would
  be a registry write outside this slice. Console: two 422 and one 404, the known start-up / missing-route failures of
  `docs/process/REAL_BACKEND.md:116-125` (not traced one by one).
- Commits: `1abbd180` chore(budget) app 805.6 KB; then the code commit (see `git log`). Bundle app 805.5 / 805.6 KB,
  mock 344.5 / 344.6 KB.
