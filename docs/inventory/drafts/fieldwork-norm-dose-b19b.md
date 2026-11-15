# Inventory: field work - below-norm and dose figures in the entry detail and the journal chip tooltips (S3 B19b, audit FW-06)

Status: draft (built in B19b; waits for the group gate below)
Scope: group B19 + B20 (`task_plan.md:622-626`), slice B19b: audit FW-06 (`docs/AUDIT_2026-11-03.md:240`), status pass
`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:81` («open»). The «NƏTİCƏ NORMADAN AŞAĞIDIR» block and the dose
line of the entry detail; the `title` of the journal chips «norma altı» / «doza kənarı». Out of scope: the complete
dialog's norm / dose checks (built, AN-57, AN-61, AN-70), the journal status filter «Norma altı» / «Doza kənarı», the
alerts «norma altı» / «doza kənarı» (P:14676-14678).
Prototype: P:4617-4632 (detail markup), P:15332-15359 (detail logic), P:1405 (chip markup), P:11045-11048 (chip
tooltips), P:8382 (`nn`). Map: `wiki/prototype/Field Work Detail Logic.md` §3.9, §3.10 (`:212-230`);
`wiki/prototype/Field Work Journal Logic.md` §6 chip rows (`:154-155`). The audit's P:4595-4605 is the water / machine
range (map §7 `:286-287`); the norm block is P:4617-4629, the dose line P:4630-4632.
Gate: docs/inventory/gates/fieldwork-b19-b20.md (one group gate for B19a, B19b, B20a, B20b, B20c; repo `CLAUDE.md`
«Group run order»)
API: AN-163 (open: heads, norm, fact and % for a below-norm line; solution, tank count and dose per material); the
complete preview already carries the same figures before submit (`completePreviewSchema.norm`, `doseRowSchema`,
src/features/field-work/schemas.ts:363-399).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built (the guard accepts only
built / coming-soon / api-need / deferred / n-a once the file leaves `drafts/`).

## Live runs (2026-11-15)

Same scripts as B19a (`scripts/parity/s3-b19/`): `node detail-proto.mjs 1280 sahib` → `out/detail-proto-1280-sahib.txt`
(norm entries Sİ-049, Sİ-084, Sİ-093, Sİ-086, Sİ-055, Sİ-042, Sİ-091; dose Sİ-087, Sİ-047; synthetic Sİ-991 below-norm
with no heads and no workers, Sİ-992 below-norm without figures, Sİ-993 dose with solution 250 L, 3 tanks, two items,
no limit, no reason: the owner data has none of these three states, `out/data-scan.txt`); roles 1280
`out/detail-proto-1280-{operator,aqronom,baxis,muhasib}.txt`; 390 `out/detail-proto-390-sahib.txt`. App today:
`out/detail-app-1280-sahib.txt` (no seed entry has a below-norm or dose flag: `belowNorm: null`,
`doseDeviation: null` for every seed line, src/mocks/fieldWork.ts:265-266; chips: none on the journal).

### Prototype, observed (live)

- Sİ-093 (harvest, heads 10): rows «İşləyən işçi sayı: | 10 nəfər», «Yığmalı idilər — norma ilə (10 nəfər × 600 kq): |
  6000 kq», «Faktiki yığıblar: | 4000 kq», «Normadan az: | 2000 kq — yəni 33% az», «Norma haradan: | reyestrdə əl ilə
  təyin edilib», footer «Səbəb (tamamlayanda yazılıb): QA-S son toplama, az məhsul». Chip title «10 nəfər norma ilə 6000
  kq etməli idi, edib 4000 — 2000 az. Səbəb: QA-S son toplama, az məhsul».
- Sİ-086 (not harvest, val 1.33 × 3): «Görməli idilər — norma ilə (3 nəfər × 25 cərgə): | 75 cərgə», «Faktiki görüblər:
  | 4 cərgə», «Normadan az: | 71 cərgə — yəni 95% az»; chip «3 nəfər norma ilə 75 cərgə etməli idi, edib 4 — 71 az. …».
- Sİ-055 (val 0, median of 10): «Faktiki görüblər: | 0 ədəd», «10 ədəd — yəni 100% az», «son qeydlərin medianı (10
  qeyd)». Sİ-042 (no `heads`, no `src`): heads from the crew «4 nəfər», «son qeydlərin medianı» without a count.
- Sİ-991 (synthetic, heads 0): «Norma — adambaşı (son işlərin ortalaması): | 5 kq», «Faktiki yığılıb — adambaşı: | 3,3
  kq», «Normadan az: | 1,8 kq — yəni 35% az», «son qeydlərin medianı (7 qeyd)»; chip «Norma (adambaşı): 5 kq · fakt:
  3.25 — 1.8 az. Səbəb: syn heads0» (dot decimals, the raw fact).
- Sİ-992 (synthetic, no figures, empty reason): title and «Səbəb (tamamlayanda yazılıb): — səbəb yazılmayıb» only; chip
  «Norma altı. Səbəb: —».
- Dose Sİ-087: «Doza kənarı (±20% hədd): QA-S Gübrə NPK 15-15-15 — fakt 10.64 vs norma 300 kq/ha (-96%) · səbəb: QA-S
  ilk dövr, az doza»; chip «Doza kənarı (±20%): QA-S Gübrə NPK 15-15-15 -96% · səbəb: …». Sİ-047: «(±25% hədd): QA-Dərman —
  fakt 5000 vs norma 100 ml/100L (+4900%) · səbəb: … · işçi məhlul 100 L». Sİ-993: «(±20% hədd): Syn A — fakt 1.5 vs norma
  1.2 L/ha (+25%); Syn B — fakt 0.5 vs norma 1 kq/ha (-50%) · səbəb: — · işçi məhlul 250 L · 3 çən»; chip «Doza kənarı
  (±20%): Syn A +25%, Syn B -50% · səbəb: —».
- Roles: Operator, Aqronom, Baxış read the same block and chip titles (Sİ-093, Sİ-087, Sİ-049 where in scope). 390:
  the same texts (Sİ-049, Sİ-993).

### App today

- Detail: the block shows its title and «Səbəb (tamamlayanda yazılıb): {reason}» only
  (src/features/field-work/components/EntryDetailDialog.tsx:248-259); the dose line reads «Səbəb: {reason}»
  (:260-265). Chips: «norma altı» / «doza kənarı» with title «Səbəb: {reason}» (JournalCard.tsx:371-388). Schemas carry
  `{reason}` only (src/features/field-work/schemas.ts:208-209). Not reachable with the seed (no flagged entry); a
  completion below the norm in the app writes `{reason}` (src/mocks/handlers/fieldWork.ts:1237).

## Elements

| id   | element                                                                                                                                                                         | prototype                 | status | where / why                                                                                                                                                                                                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | block box #fffbeb / #fde68a, radius 10, padding 10px 12px; icon `trending-down` 14 #b45309; title «NƏTİCƏ NORMADAN AŞAĞIDIR» 11px / 800 #92400e .04em                           | P:4617-4619               | built  | src/features/field-work/components/EntryDetailDialog.tsx:328-332 (`BelowNormBox`); live 1280 box x34 w812, 390 x24 w302, title 11px/800 rgb(146,64,14), icon 14 rgb(180,83,9) = prototype                                                                                                                                                                      |
| I-2  | figure rows only when the norm and the fact are both known; flex space-between, 12.5px line 1.45, label #92400e, value #78350f / 700 nowrap; gap 5, margin-bottom 8             | P:4620-4624, P:15336      | built  | src/features/field-work/components/EntryDetailDialog.tsx:333-345 (`<dl>`, rows only when the read carries figures, `'heads' in belowNorm` :287); live row h18.1, k 12.5px/400 rgb(146,64,14), v 12.5px/700 rgb(120,53,15) nowrap, gap 5px mb 8px = prototype (AN-163, inferred)                                                                                |
| I-3  | heads: the stored head count, else the crew head count                                                                                                                          | P:15339                   | built  | backend `heads` (schema src/features/field-work/schemas.ts:145-163, mock `headsOf` / `belowNormOf` src/mocks/handlers/fieldWork.ts:595-620); the app shows it as sent src/features/field-work/components/EntryDetailDialog.tsx:296-299 (AN-163, inferred)                                                                                                      |
| I-4  | harvest wording («Yığmalı idilər», «Faktiki yığıblar», «Faktiki yığılıb — adambaşı:») for a harvest task, else «Görməli idilər», «Faktiki görüblər», «Faktiki — adambaşı:»      | P:15342, P:15346-15352    | built  | backend `isHarvest` (mock: task `systemKey HARVEST`), src/features/field-work/components/EntryDetailDialog.tsx:289, :301, :307, :314-316; src/test/fieldWorkNormDose.test.tsx:126, :134, :147, :228                                                                                                                                                            |
| I-5  | heads > 0: «İşləyən işçi sayı:» «{heads} nəfər»; «… — norma ilə ({heads} nəfər × {norm} {unit}):» «{norm total} {unit}»; «Faktiki …:» «{fact total} {unit}»                     | P:15345-15348             | built  | src/features/field-work/components/EntryDetailDialog.tsx:296-308; totals are the backend's `normTotalMilli`, `actualTotalMilli` (AN-163, inferred); src/test/fieldWorkNormDose.test.tsx:126                                                                                                                                                                    |
| I-6  | «Normadan az:» «{shortfall} {unit}» + « — yəni {pct}% az» only when pct > 0; shortfall never negative                                                                           | P:15343, P:15349, P:15354 | built  | src/features/field-work/components/EntryDetailDialog.tsx:291-295 (suffix only for `shortfallPct > 0`); backend `shortfallMilli` (≥ 0), `shortfallPct` (0 when the norm is 0) src/mocks/handlers/fieldWork.ts:604, :614-616; src/test/fieldWorkNormDose.test.tsx:147 (Sİ-010 0 %)                                                                               |
| I-7  | heads 0: «Norma — adambaşı (son işlərin ortalaması):», «Faktiki — adambaşı:» / «Faktiki yığılıb — adambaşı:», «Normadan az:» per head                                           | P:15351-15355             | built  | src/features/field-work/components/EntryDetailDialog.tsx:310-318; src/test/fieldWorkNormDose.test.tsx:147 (harvest), :228 (non-harvest)                                                                                                                                                                                                                        |
| I-8  | «Norma haradan:» «reyestrdə əl ilə təyin edilib» (manual norm) else «son qeydlərin medianı» + « ({n} qeyd)» when n > 0                                                          | P:15344                   | built  | src/features/field-work/components/EntryDetailDialog.tsx:320-325 (backend `source`, `sampleCount`); the mock has no hand-set norm and always sends MEDIAN with its sample count (seed Sİ-007 MANUAL); src/test/fieldWorkNormDose.test.tsx:126, :134, :147                                                                                                      |
| I-9  | numbers in the rows rounded to 0.1 with a comma («3,3 kq», «1,8 kq»); whole numbers without decimals («6000 kq»)                                                                | P:15341                   | built  | `formatFigure` src/features/field-work/format.ts:79-82 (`formatUpTo` 1 decimal, decimal comma, grouped thousands «4 800 kq» as every app figure); src/test/fieldWorkNormDose.test.tsx:147 (3,25 -> «3,3», 3,99 -> «4», 71,01 -> «71»)                                                                                                                          |
| I-10 | footer «Səbəb (tamamlayanda yazılıb):» + reason, or «— səbəb yazılmayıb» when empty; dashed top border #fde68a                                                                  | P:4626, P:15357           | built  | src/features/field-work/components/EntryDetailDialog.tsx:346-351 (reason `text-warning-ink` #78350f, fallback `fieldWork.detail.norm.noReason`); live footer 12.5px/400, dashed, pt 7px = prototype; src/test/fieldWorkNormDose.test.tsx:139                                                                                                                   |
| I-11 | below-norm without figures: title and footer only                                                                                                                               | P:4620, P:15336           | built  | src/features/field-work/components/EntryDetailDialog.tsx:287, :333 (no `<dl>`); schema union src/features/field-work/schemas.ts:145-163 keeps `{reason}`; seed Sİ-018; live box h70.1 (1280), h88.3 (390) = prototype Sİ-992                                                                                                                                   |
| I-12 | dose line: «Doza kənarı (±{limit, default 20}% hədd): {name} — fakt {act} vs norma {norm} {unit} ({sign}{pct}%)» items joined «; », « · səbəb: {reason or —}»                   | P:15358-15359             | built  | `doseText` src/features/field-work/components/EntryDetailDialog.tsx:357-389 (backend `limitPct`, `items`; reason «—» when empty; no items -> «—»); schema `doseDeviationSchema` src/features/field-work/schemas.ts:167-182 (AN-163, inferred); src/test/fieldWorkNormDose.test.tsx:235, :240, :281                                                             |
| I-13 | dose line tail « · işçi məhlul {L} L» when the solution > 0, and inside it « · {n} çən» when the tank count > 0 (no tank text without a solution)                               | P:15359                   | built  | src/features/field-work/components/EntryDetailDialog.tsx:376-381; tank count stored at completion: complete request `tankCount` (src/features/field-work/types.ts:119, CompleteDialog.tsx:757, mock src/mocks/handlers/fieldWork.ts:208, :1303); src/test/fieldWorkNormDose.test.tsx:240, :281, :328; src/test/fieldWork.test.tsx (spray test, `tankCount: 4`) |
| I-14 | dose box #fffbeb / #fde68a, radius 10, padding 10px 12px, icon `droplets` 14 #b45309, text 12px #92400e tnum line 1.5                                                           | P:4630-4631               | built  | src/features/field-work/components/EntryDetailDialog.tsx:270-275; live pad 10px 12px, radius 10, gap 8, icon 14 rgb(180,83,9), text 12px/400 rgb(146,64,14) lh 18px = prototype                                                                                                                                                                                |
| I-15 | journal chip «norma altı» (amber, icon `trending-down` 11)                                                                                                                      | P:1405, P:11045           | built  | src/features/field-work/components/JournalCard.tsx:373-377                                                                                                                                                                                                                                                                                                     |
| I-16 | its title, heads > 0: «{h} nəfər norma ilə {norm total} {unit} etməli idi, edib {fact total} — {shortfall} az. Səbəb: {reason or —}» (no unit after the fact and the shortfall) | P:11045-11046             | built  | `belowNormTip` src/features/field-work/components/JournalCard.tsx:476-495 (AN-163, inferred); src/test/fieldWorkNormDose.test.tsx:304                                                                                                                                                                                                                          |
| I-17 | its title, heads 0: «Norma (adambaşı): {norm} {unit} · fakt: {fact} — {shortfall} az. Səbəb: …»; no figures: «Norma altı. Səbəb: …»                                             | P:11045-11046             | built  | src/features/field-work/components/JournalCard.tsx:478, :488-494 (raw per-head figures up to 2 decimals, «3,25»; shortfall 0.1); src/test/fieldWorkNormDose.test.tsx:147, :304                                                                                                                                                                                 |
| I-18 | journal chip «doza kənarı» and its title «Doza kənarı (±{limit or 20}%): {name} {sign}{pct}%, … · səbəb: {reason or —}»                                                         | P:1405, P:11048           | built  | chip src/features/field-work/components/JournalCard.tsx:380-384, title `doseTip` src/features/field-work/components/JournalCard.tsx:497-503; src/test/fieldWorkNormDose.test.tsx:240, :304                                                                                                                                                                     |
| I-19 | every reader of the journal and the detail sees the same figures (no money in them)                                                                                             | P:15332-15359             | built  | no mask on the figures; src/test/fieldWorkNormDose.test.tsx:320 (Operator, Aqronom, Baxış); live `out/b19b-geo-app-1280-{operator,aqronom,baxis}.txt`                                                                                                                                                                                                          |

## Behaviour table

| id   | input / action                                        | prototype result (live unless «code»)                                                                                   | P:line           | app result                                                                                                                                             | test                                                                            |
| ---- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| B-1  | open a harvest below the norm, heads > 0              | five rows as Sİ-093, «2000 kq — yəni 33% az»                                                                            | P:15345-15350    | seed Sİ-007 (8 heads × 600 kq): «Yığmalı idilər — norma ilə (8 nəfər × 600 kq): 4 800 kq», «Faktiki yığıblar: 4 000 kq», «800 kq — yəni 17% az» (live) | src/test/fieldWorkNormDose.test.tsx:126                                         |
| B-2  | a non-harvest task                                    | «Görməli idilər», «Faktiki görüblər» (Sİ-086)                                                                           | P:15346-15347    | seed Sİ-009 Budama: the same wording (live)                                                                                                            | src/test/fieldWorkNormDose.test.tsx:134                                         |
| B-3  | fact per head with decimals (1.33 × 3)                | totals rounded to 0.1: «4 cərgə», «71 cərgə — yəni 95% az»                                                              | P:15341          | the same texts                                                                                                                                         | src/test/fieldWorkNormDose.test.tsx:147                                         |
| B-4  | fact 0                                                | «0 ədəd», «10 ədəd — yəni 100% az» (Sİ-055)                                                                             | P:15349          | «0 cərgə»                                                                                                                                              | src/test/fieldWorkNormDose.test.tsx:147 (Sİ-010)                                |
| B-5  | norm 0                                                | code: pct 0, no « — yəni …»                                                                                             | P:15343          | `shortfallPct` 0 -> «0 cərgə», no suffix                                                                                                               | src/test/fieldWorkNormDose.test.tsx:147                                         |
| B-6  | fact above the norm (stored flag)                     | code: shortfall `max(0, …)` = 0, «0 {unit}», no %                                                                       | P:15349          | backend shortfall ≥ 0 (src/mocks/handlers/fieldWork.ts:614), «0 {unit}»                                                                                | src/test/fieldWorkNormDose.test.tsx:147                                         |
| B-7  | heads 0                                               | per-head rows (Sİ-991 synthetic)                                                                                        | P:15351-15355    | the same rows, «3,3 kq», «1,8 kq — yəni 35% az», «(7 qeyd)»                                                                                            | src/test/fieldWorkNormDose.test.tsx:147, :228                                   |
| B-8  | no figures, empty reason                              | title + «— səbəb yazılmayıb» (Sİ-992 synthetic)                                                                         | P:15336, P:15357 | seed Sİ-018: the same (live, box h70.1 / h88.3 = prototype)                                                                                            | src/test/fieldWorkNormDose.test.tsx:139                                         |
| B-9  | manual norm / median with n / median without n        | «reyestrdə əl ilə təyin edilib»; «son qeydlərin medianı (10 qeyd)»; «son qeydlərin medianı»                             | P:15344          | the three texts                                                                                                                                        | src/test/fieldWorkNormDose.test.tsx:126, :134, :147                             |
| B-10 | hover the «norma altı» chip                           | «10 nəfər norma ilə 6000 kq etməli idi, edib 4000 — 2000 az. Səbəb: …» (Sİ-093)                                         | P:11045-11046    | Sİ-007 «8 nəfər norma ilə 4 800 kq etməli idi, edib 4 000 — 800 az. Səbəb: Son toplama, az məhsul»; Sİ-018 «Norma altı. Səbəb: —» (live)               | src/test/fieldWorkNormDose.test.tsx:304                                         |
| B-11 | one dose item                                         | Sİ-087 line                                                                                                             | P:15359          | seed Sİ-019: «Doza kənarı (±20% hədd): Topaz 100 EC — fakt 400 vs norma 40 ml/100L (+900%) · səbəb: … · işçi məhlul 250 L · 3 çən» (live)              | src/test/fieldWorkNormDose.test.tsx:235                                         |
| B-12 | two items, solution and tanks, no reason              | «… Syn A — fakt 1.5 vs norma 1.2 L/ha (+25%); Syn B … (-50%) · səbəb: — · işçi məhlul 250 L · 3 çən» (Sİ-993 synthetic) | P:15359          | the same with the app's decimal comma and unit label «1,5», «l/ha»                                                                                     | src/test/fieldWorkNormDose.test.tsx:240                                         |
| B-13 | tanks without a solution                              | code: no « · {n} çən»                                                                                                   | P:15359          | no tank text                                                                                                                                           | src/test/fieldWorkNormDose.test.tsx:281                                         |
| B-14 | a positive / negative / zero %                        | «+25%», «-50%»; 0 -> «0%»                                                                                               | P:15359          | the same (`signedPct`, src/features/field-work/format.ts:73)                                                                                           | src/test/fieldWorkNormDose.test.tsx:240, :281                                   |
| B-15 | hover the «doza kənarı» chip                          | «Doza kənarı (±20%): Syn A +25%, Syn B -50% · səbəb: —»                                                                 | P:11048          | the same                                                                                                                                               | src/test/fieldWorkNormDose.test.tsx:240, :304                                   |
| B-16 | phone (no hover)                                      | `title` only (no tap behaviour)                                                                                         | P:1405           | the same `title`; the detail carries the figures                                                                                                       | n-a                                                                             |
| B-17 | Operator, Aqronom, Baxış                              | the same figures                                                                                                        | P:15332-15359    | the same (live, `out/b19b-geo-app-1280-*.txt`)                                                                                                         | src/test/fieldWorkNormDose.test.tsx:320                                         |
| B-18 | complete a line below the norm / off the dose, reopen | prototype stores `normaAlti`, `dozaKen`, `tankN` at completion (P:15242)                                                | P:15242          | the completion answer and the next read carry the figures (mock `belowNormOf`, dose items, `tankCount`)                                                | src/test/fieldWorkNormDose.test.tsx:328; src/test/fieldWork.test.tsx spray test |
| B-19 | entry read fails                                      | n-a (local data)                                                                                                        | -                | unchanged journal error state                                                                                                                          | n-a                                                                             |

## Seed needs (MSW)

- S-1 (done, commit 6651192): Sİ-007 harvest below a manual norm (8 heads × 600 kq, fact 4 000 kq, short 800, 17 %),
  Sİ-009 Budama below the median of 5 samples (5 heads, 25 cərgə, fact 5, short 20, 80 %), Sİ-018 legacy flag
  `{reason: ''}` (src/mocks/fieldWork.ts).
- S-2 (done): Sİ-019 spray, `doseDeviation {limitPct 20, tankCount 3, items [Topaz 400 vs 40 ml/100L, +900 %]}`,
  `solutionMilli 250 000` (the item's unit renamed to `doseUnit` in B19b).
- S-3 (done, B19b): the mock completion stores the figures from its own norm check (`belowNormOf`, median of the last 10
  lines, heads = crew + named staff) and the dose rows off the limit with the request's `tankCount`
  (src/mocks/handlers/fieldWork.ts:595-620, :1299-1327).

## Built (B19b, 2026-11-15)

- Tests: `src/test/fieldWorkNormDose.test.tsx` (14 tests: AN-163 shape, B-1 .. B-15, B-17 × 3, B-18) and one assertion
  added to the spray test of `src/test/fieldWork.test.tsx` (`tankCount: 4` stored). Seen red first: 13 of 13 failing in
  the new file as first written plus the spray test (14 failing), then 14 + 1 passing; the B-13 / B-14 half was split
  into its own test (react-query keeps the first read in one render). Neighbours green: `fieldWork`,
  `fieldWorkDetailAuthors` (16), `fieldWorkRoles`, `fieldWorkSeedB19`, `finance` (292 tests in 6 files).
- `signedPct` moved from CompleteDialog.tsx to `src/features/field-work/format.ts` (now used by the detail and the chip
  too); `fieldWork.flags.reason` («Səbəb: {reason}») removed, no reader left.
- Format: the app's decimal comma and grouped thousands everywhere («4 800 kq», «3,25», «1,5»), where the prototype
  prints the chip and dose figures with a dot («3.25», «10.64») and no grouping; dose unit labels from
  `fieldWork.doseUnit` («l/ha», as the complete dialog).

### Own live run (`scripts/parity/s3-b19/b19b-geo.mjs`, outputs `scripts/parity/s3-b19/out/b19b-geo-*.txt`)

| width | prototype (owner data + synthetic)                                                                                                                                                                                      | app (MSW)                                                                                                                                                                     | result |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1280  | Sİ-093 / Sİ-086 box x34 w812 h188.8, 5 rows h18.1; Sİ-991 h165.6 (4 rows); Sİ-992 h70.1; title 11px/800 rgb(146,64,14); k 12.5px/400 rgb(146,64,14), v 12.5px/700 rgb(120,53,15) nowrap; gap 5 mb 8; footer dashed pt 7 | Sİ-007 / Sİ-009 box x34 w812 h188.8, 5 rows h18.1; Sİ-018 h70.1; the same computed fonts and colours                                                                          | equal  |
| 1280  | dose Sİ-087 x34 w812 h40 (one line), Sİ-993 h58; pad 10px 12px, radius 10, gap 8, icon 14 rgb(180,83,9), text 12px/400 rgb(146,64,14) lh 18px                                                                           | Sİ-019 x34 w812 h58 (two lines, text as long as Sİ-993); the same styles                                                                                                      | equal  |
| 390   | Sİ-093 x24 w302 h225 (row 2 wraps, h36.3); Sİ-991 h201.9; Sİ-992 h88.3; dose Sİ-993 x24 w302 h94; no page scroll                                                                                                        | Sİ-007 x24 w302 h225 (row 2 h36.3); Sİ-009 h243.1 (row 2 and the source row wrap, h36.3 each, as Sİ-991's source row); Sİ-018 h88.3; dose Sİ-019 x24 w302 h94; no page scroll | equal  |
| roles | Operator, Aqronom, Baxış: the same block (`out/detail-proto-1280-<role>.txt`)                                                                                                                                           | operator@, aqronom@, baxis@: Sİ-009 rows and Sİ-019 line identical to the Sahib's                                                                                             | equal  |

## API needs

- AN-163 (open, exists; updated in docs/API_NEEDS.md with the shape below), read since B19b:
  `belowNorm {reason, heads, unit, isHarvest, normPerHeadMilli, actualPerHeadMilli, normTotalMilli, actualTotalMilli,
shortfallMilli, shortfallPct, source 'MANUAL' | 'MEDIAN', sampleCount} | {reason} | null`; `doseDeviation {reason,
limitPct, tankCount, items [{materialName, doseUnit, actualMilli, normMilli, deviationPct}]} | null`; the complete
  request sends `tankCount`. Every product, shortfall and % is the backend's.

## Not verified

- B-5, B-6, B-13 and a 0 % item: prototype code only (no such data); the app side is test-only (db edits).
- An Operator-scoped prototype run of the synthetic entries (the Operator sees Quba Bağı only; the synthetic entries
  copy QA-SEZON's Sİ-093).
- A dose deviation made only of «more product than water» (`OVER_SOLUTION`, app R-36): no prototype state; the mock
  stores no item for it and the line reads «Doza kənarı (±20% hədd): — · səbəb: …».
- A hand-set norm through the mock completion: the mock has no norm registry, so new completions always send MEDIAN.

## Owner questions

- None. The prototype answers every form question here; the number format follows the app's (decimal comma, grouped
  thousands) as in every built slice (e.g. `docs/inventory/land-detail-cells-b15a.md` B-13). The prototype prints the
  chip tooltip and the dose figures with a dot («3.25», «10.64») and the detail rows with a comma («3,3»): the app uses
  the comma in both, a format choice, not a feature cut.
