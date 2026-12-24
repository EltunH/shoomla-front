---
type: module
updated: 2026-12-24
tags: [module, agronomy, aqronomluq]
---
# Agronomy («Aqronomluq», route `/agronomy`)

Recommendations («tövsiyə», an agronomist's written instruction for a kvartal: target, preparations with dose, method,
due day, sorts) written by the Aqronom, executed by the orchard lead («İş qeydinə çevir» = turn into a work plan,
«Görülüb» = close), evaluated after execution («Təsirli oldu» / «Təkrar lazımdır»), plus an observation feed. Built in
group AG (slices AG1 .. AG6, 2026-12-04); group gate closed 2026-12-04 (round 2 + closeout `Result: closed`). Was
`ModulePlaceholderPage` until AG1.

Sources: prototype map [[Agronomy Logic]] (`80801778`; P:2232-2311, P:3559-3612, P:11817-11936, P:16867-16872);
inventories `docs/inventory/drafts/ag1-agronomy-shell.md` (AG1-1 .. AG1-41), `ag2-agronomy-cards.md` (AG2-1 .. AG2-46),
`ag3-agronomy-search-feed.md` (AG3-1 .. AG3-30), `ag4-agronomy-new-fields.md` (AG4-1 .. AG4-52),
`ag5-agronomy-save-done.md` (AG5-1 .. AG5-40), `ag6-agronomy-worklog-eval.md` (AG6-1 .. AG6-30); gate
`docs/inventory/gates/ag-group.md` + `ag-group.closeout.md`; owner questions `docs/questions/ag.md` (Q686 .. Q700) and
`MORNING_QUESTIONS.md` «Q701»; API needs AN-354 .. AN-367 (`docs/API_NEEDS.md:364-377`); backend requests BR-126 ..
BR-138 (`docs/backend/w9/BACKEND_REQUESTS.md:1400` BR-126 .. `:1535` BR-138, index `:1689-1701`) and backend document 2 Part M
(`docs/backend/DOC2-2026-12.md:556`, `2814eb61`); plan `task_plan.md` «Phase AG»; results repo `progress.md` AG lines
(«RESUME HERE»); build brief `scripts/parity/ag/BUILD-BRIEF.md`.
Neighbours: [[Field Work]] («İş qeydinə çevir» opens its plan drawer; the completion's agronomy gate, AN-75), [[Audit]]
(the agronomy journal rows), [[Materials and Stock]] (the preparation catalogue), [[Auth and Shell]] (nav, `RequireModule`
toast), [[Real Backend]].

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/b5.md`. Wins over older lines of this page where they differ.

- One save for the mock and the backend: `target`, `materials[] {materialId, doseMilli, doseUnit}`, `method`, `dueDate`,
  `varietyIds`, `repeatOfId`, the note as typed. The Q701 fold into `text` and `env.isApiMocking` are gone. Records saved
  before keep their parts inside the note.
- `doseMilli` is thousandths; the unit must fit the preparation (422 `materials.N.doseUnit`). At most 20 preparations.
- State, number, fact, late flag, evaluation and `GET /v1/agro-targets` are live. `links` and `fact` are left out for a
  reader without the field-work right.
- «Bağ» is fixed on a repeat; the repeat keeps its chosen sorts. The observation feed is one read an orchard.
- 9999 % from the backend means «more than the whole solution» and is not shown as a percent.
- `repeatOfId` has no type in `openapi.json`, so it is typed by hand. BI-20: the dose of a job for one sort ([[Field Work]]).

## Built (2026-12-04)

Code `src/features/agronomy/` (`schemas.ts`, `permissions.ts`, `api/agronomyApi.ts`, `components/AgronomyView.tsx`,
`AgronomyCard.tsx`, `ObservationFeed.tsx`, `RecommendationForm.tsx`, `DoneDialog.tsx`, `useParcelPlace.ts`), page
`src/pages/AgronomyPage.tsx`. Mocks `src/mocks/agroTasks.ts`, `src/mocks/handlers/agroTasks.ts`, `src/mocks/agronomy.ts`
(now reads `db.agroTasks`: one recommendation list for this screen and the field-work agronomy gate), journal WRITES
`agro_task_created` / `agro_task_done` in `src/mocks/journal.ts` (gate «Holds»). Tests `src/test/ag1AgronomyShell`,
`ag1AgroTasksMock`, `ag2AgronomyCards`, `ag2AgroTasksMock`, `ag3AgronomySearchFeed`, `ag4AgronomyForm`,
`ag5AgronomySaveDone`, `ag5AgroTasksMock`, `ag6AgronomyWorkEval`. Budget after the closeout: app 764.4 KB (`a2c4aafa`),
mock 332.0 KB (`ffba60f6`).

Per slice (repo `progress.md`; counts = inventory endings built / api-need / n-a as the builders reported):

- **AG1** `542a062b` (budget `2c5eb3bd`): route, nav, roles, head («Açıq: N», «N gecikmiş»), empty block, list read and
  the `/v1/agro-tasks` mock + journal WRITES. 30 / 9 (AN-354 .. AN-359, BR-126 .. BR-131) / 1; 17 tests red then green;
  full vitest 290 / 4646.
- **AG2** `d1cf783d` (budget `473471b7`): cards (chips, meta, structured lines, late line, text, links, fact, result,
  evaluation block, buttons, closed line) and their order. 28 / 17 (AN-360 .. AN-362, BR-132 .. BR-134) / 1; 15 tests
  (14 red first); full vitest 292 / 4661.
- **AG3** `153d42b4` (budget `64e7fc3d`): search (İ / I / ı fold through `nameKey`, text in `?q=`, Q696 a) and the
  observation feed (task types with `unitId` null, work entries COMPLETED / PARTIAL, merged, first 8; Q695 a). 27 / 2
  (AN-363) / 1; 12 tests (10 red first); full vitest 293 / 4673.
- **AG4** `0e7f51b1` (budget `6e7d36e8`): «Yeni tövsiyə» fields. 44 / 8 (AN-364 / BR-135 target list, AN-365 / BR-136
  Aqronom plantings, rest AN-357); 16 tests red first; full vitest 294 / 4689.
- **AG5** `9531cb52` (budget `c6919263`): validation, save, «Görülüb» (`DoneDialog`, a 409 / 404 closes and re-reads).
  33 / 7 (AN-366, BR-137); 16 tests (15 red first; T3b written after the code, never red: gate G-4); full vitest 296 / 4705.
- **AG6** `d266ed50` (budget `ffba60f6`): «İş qeydinə çevir» (`PlanDrawer` `prefill` through nav state), «Təsirli oldu»,
  «Təkrar lazımdır». 19 / 11 (AN-367, BR-138); 12 tests red first; full vitest 297 / 4717. Shared change: every
  field-work write invalidates `['agronomy']` (`useFieldWorkMutations.ts:39-41`).
- **Gate fixes** `60755611` (budget `a2c4aafa`): G-1, G-2 (Q701), G-7; closeout `0aacb2f6` (R2-1, R2-2); docs
  `afc91bf6`.

e2e by hand before gate round 1: 42 / 42 (`scripts/parity/ag/out/e2e-pre-gate.txt`).

## Roles (gate round 1 / 2 «Holds», mock 1280 and 390)

Backend rights (`DOC2-2026-12.md:568-574`, backend `rbac-matrix.ts`): Owner AGRONOMY FULL + EXECUTION; Manager READ +
EXECUTION; Agronomist READ + CREATE, EXECUTION NONE (row marked provisional); Viewer READ; Accountant and Operator NONE
→ 403 `FORBIDDEN_SCOPE`.

| Login | On one orchard |
|---|---|
| `sahib@` (Owner) | «+ Tövsiyə yaz» + «İş qeydinə çevir», «Görülüb», «Təsirli oldu», «Təkrar lazımdır» |
| `aqronom@` | «+ Tövsiyə yaz» + «Təsirli oldu», «Təkrar lazımdır» only |
| `menecer@` | no add; «İş qeydinə çevir», «Görülüb» |
| `baxis@`, `sezonbaxis@` | read-only banner, no button |
| `operator@`, `muhasib@` | no nav item; typed `/agronomy` → `/field-work` / `/` with «Bu modul rolunuza açıq deyil.», no `/v1/agro-tasks` read |
| `yeni@`, `bos@` | empty block, «Açıq: 0», no search, add shown |

The form's «Bağ» lists only the orchards the role creates on.

## «Bütün bağlar» is view only (gate G-1)

Round 1 found every write offered under «Bütün bağlar» (G-1 bug): AG1 had read Q397 b backwards; the owner rule OQ-2 c
(view only) holds on every other screen and `docs/questions/ag.md:18` states it. Fix `60755611`: writes only when
`farmId !== null`; under «Bütün bağlar» no «+ Tövsiyə yaz», no card write, and the info notice
`agronomy.allFarmsNotice` (shared `Callout tone="info"`, same wording form as Sahə işləri, Suvarma, Materiallar);
`baxis@` keeps only the read-only banner there (same rule as `FieldWorkView.tsx:491-497`). Round 2 confirmed it for
every role at 1280 and 390. The list there is one read per orchard, merged and sorted by the app (Q693 a, AN-358 /
BR-130).

## Real backend vs mock before 2026-12-24 (history, `cdf45683`; replaced by «Backend sync» above)

Backend `cdf45683` (`src/modules/agronomy/`): list (`farmId` required), create (`clientUuid`, `farmId`, `parcelId?`,
`text` trimmed 5..200, `priority?`; any other key 422), close «Görülüb» (409 `STALE_UPDATE` rule `3.0.4-2` when not
OPEN) (`DOC2-2026-12.md:568-574`).

- **Text-only create, Q701 fold**: the mock takes the structured keys; the real backend gets only the five keys
  (`env.isApiMocking` decides). Gate G-2: the real-backend path had dropped the user's picks silently. Fix (Q701 Default
  a): the picked parts are folded into `text` in the order target · sorts · preparations with dose · method · «Son
  tarix: dd.mm.yyyy» · note; over 200 characters the form shows a line and sends nothing. Closeout R2-1: the dose is
  written as typed («0,125» stays «0,125»; it had been rounded to «0,13» through `formatUpTo(dose, 2)`); R2-2: the
  over-200 line now names note, target or preparation list. Live on 5180 (POSTs aborted):
  «Monilioz · R2 Probe Preparat 0,125 kq/ha · çiləmə · Son tarix: 09.12.2026 · Monilioz əlaməti»
  (`scripts/parity/gates/ag/out/closeout-backend.txt`).
- **`GET /v1/agro-targets` 404** on the real backend: the «Hədəf» select then offers only «— hədəf seçin» and «Başqa»
  (`agronomyApi.ts:98-105`; AN-364 / BR-135).
- **Aqronom plantings 403** on the real backend (AGRONOMIST PLANTINGS NONE, `rbac-matrix.ts:274`): the Aqronom's form
  has no Sort field there; the mock answers 200 by the older owner decision LND-27 (AN-178). AN-365 / BR-136 (DOC2: covered
  by document 1 BR-39).
- The real organisation's material catalogue has no preparation, so on the real backend the form can never be ok and
  no recommendation was saved there (gate round 1 / 2 «Not verified»).
- No derived state, no late flag, no fact, no evaluation, no number on the real backend: those lines show «—» or not at
  all; the evaluation buttons appear only on an executed row, which the real backend never sends (AN-356, AN-367).
- «Açıq: N» on the real backend: a second read `status=OPEN&limit=1` and its `meta.total` (AN-354).
- Real backend reads at 1280 and 390: every agronomy read 200 except `404 /v1/agro-targets`, no contract or Zod error.

## Owner questions

`docs/questions/ag.md`: Q686 .. Q700, every «Cavab:» empty, all built on Default a (Q686 «a qismən»: structured on the
mock, text on the real backend). The file's rule (`ag.md:9`): a blank «Cavab:» means «Tövsiyəm» is accepted, and where
«Tövsiyəm» differs from «Built» a fix slice opens.

- **Q688** (kvartal required): owner answered **b** on 2026-12-06; built in OA3 (see «Changes 2026-12-06» below).
  Was Default a / Built a, gate G-9 (q).
- **Q701** (`MORNING_QUESTIONS.md:4689`, from gate G-2): where the structured fields go on the real backend. Default a
  (fold into `text`), built a in `60755611`; removed on 2026-12-24, the backend takes the structured keys.

Table in [[Open Questions]].

## Changes 2026-12-06 (group OA, owner answer Q688 b)

Slice OA3 (`9d2ba9f8`, budget `1abbd180`, docs `502b1e3d` / `2766b4a9`); inventory
`docs/inventory/drafts/oa3-agronomy-quarter.md` (OA3-1 .. OA3-8); tests `src/test/oa3AgronomyQuarter.test.tsx` T1 .. T6
(all red first) + ag2 T6, ag4 T1 / T3 / T3b, ag5 T1 updated. Group gate `docs/inventory/gates/oa-group.md` round 1
**pass**. Q688 b overturns the map row «kvartal required» ([[Agronomy Logic]] :166, P:3566, P:11881) only.

- «Yeni tövsiyə» «Kvartal» (the orchard's own term, Q128) is optional: no «*», first choice «— bütün bağ (hər
  kvartal)» («(hər parsel)» on a parsel orchard), value ''; the «Doldurun:» line no longer names the kvartal. 400×44 at
  1280, 302×44 at 390.
- A save without a kvartal sends no `parcelId` (one POST 201 after a double click; answer `parcelId null`).
- The card meta of a whole-orchard record reads «{date} · {orchard} · bütün bağ · yazdı: …» (the prototype P:11834 has
  no «bütün bağ»; built on Q719 Default a, open); search «bütün bağ» finds them. «İş qeydinə çevir» unchanged (AG6).
- Real backend: Demo Bağı form shows the whole-orchard choice; the AG0 whole-farm card reads «… · bütün bağ · …».
- Open: Q719 (`docs/questions/oa.md`; keep «bütün bağ» a / prototype b; Tövsiyəm = Built a).

## API needs and backend requests

AN-354 .. AN-367 ([[API Needs]] «2026-12-04 group AG»), all `open`. BR-126 .. BR-138 in backend document 2 Part M
(`2814eb61`, 11 sections; BR-128 first as the others read it; OD-m-1 .. 9; repo `progress.md`). Document 2 (Parts L
and M) is not sent yet: the backend-developer read is pending (`task_plan.md` «Phase AG»).

## Gate (`docs/inventory/gates/ag-group.md`)

- Round 1 (2026-12-04 08:23 - 08:38, worker-medium, ~15 min): fail, 1 bug / 1 risk / 6 nit / 1 q (G-1 .. G-9). Fixed
  G-1 (view only), G-2 (Q701 fold), G-7 (`?q=++` for blanks; trimmed `q`) in `60755611`.
- Round 2 (08:56 - 09:04, worker-deep, ~8 min): fail, R2-1 risk (dose rounded in the folded text), R2-2 nit (wording).
- Closeout `ag-group.closeout.md` `Result: closed` (`0aacb2f6`): R2-1 test T3d red then green, R2-2 T3c; 10 files / 191
  tests green.
- Gate effort trial (repo `progress.md`): round 1 medium 1 bug + 1 risk; round 2 deep 1 new risk opened by the round 1
  fix.

### Known nits kept (with their reason, closeout)

- **G-3**: shared confirm modal px: «Tövsiyə görülüb?» 400x245.5 vs prototype 400x242 (20 px above the buttons vs 16,
  head hairline); form card head line and body gaps (shared `Modal`).
- **G-5**: mock journal order of one save (target row before «tövsiyə»; repeat: hədəf, nəticə, tövsiyə) differs from the
  prototype; BR-137 / BR-138.
- **G-6**: empty block 4 px shorter (141 / 159 vs 145 / 163); the read-only banner matches P:285-287 only through an
  override of the shared `Callout` in `AgronomyView.tsx:73` (shared tone in the nits backlog). Closed 2026-12-04: NT-10
  `381c46c7` added the shared [[Callout]] `readOnly` tone and dropped the Aqronomluq override (gate
  `docs/inventory/gates/nt-group.md` «Holds»: all ten banners 984×35 / 362×50).
- **G-8**: fact numbers in the app's az format («2,5») where the prototype prints the raw number («1.84»).
- Also kept: G-4 (T3b sound but never red), G-9 (= Q688).

## Not verified

- A recommendation saved on the real backend with a folded text and its card (no preparation in the real catalogue, no
  write allowed in the gate).
- «Təkrar lazımdır» live after «Təsirli oldu» (seed had no executed row left); a saved drawer line from «İş qeydinə
  çevir» and the card's «iş qeydində» state after it; 409 / 404 / 403 / 500 of create, done and evaluation (unit tests
  only); the en folded text live (gate round 1 / 2 «Not verified»).
- Gate step 1 completeness against the live prototype: round 1 re-measured only the head position.
- The six inventories still read `Status: draft` (with the gate result in the line), not `complete`
  (`docs/inventory/drafts/ag*.md:3`).
- Push of the group: running at ingest time (`scripts/parity/ag/out/push-ag.txt`, result not seen).

## Live scripts

`scripts/parity/ag/` (map, inventory and build briefs, prototype and backend probes, outputs `out/ag*-proto-*`,
`out/ag*-backend*.txt`); gate `scripts/parity/gates/ag/` (`BRIEF.md`, `r1-gate.mjs`, `r2-gate.mjs`, `r2-dose.test.mjs`,
outputs `out/r1-*.txt`, `out/r2-*.txt`, `out/closeout-backend.txt`).
