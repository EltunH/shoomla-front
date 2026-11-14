# Inventory: field work - below-norm and dose figures in the entry detail and the journal chip tooltips (S3 B19b, audit FW-06)

Status: draft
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

| id   | element                                                                                                                                                                         | prototype                 | status   | where / why                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | block box #fffbeb / #fde68a, radius 10, padding 10px 12px; icon `trending-down` 14 #b45309; title «NƏTİCƏ NORMADAN AŞAĞIDIR» 11px / 800 #92400e .04em                           | P:4617-4619               | built    | src/features/field-work/components/EntryDetailDialog.tsx:249-253                                                                                     |
| I-2  | figure rows shown only when the norm and the fact are both known; flex space-between, 12.5px line 1.45, label #92400e, value #78350f / 700 nowrap; gap 5, margin-bottom 8       | P:4620-4624, P:15336      | to build | AN-163                                                                                                                                               |
| I-3  | heads: the stored head count, else the crew head count                                                                                                                          | P:15339                   | api-need | AN-163 `heads` (backend)                                                                                                                             |
| I-4  | harvest wording («Yığmalı idilər», «Faktiki yığıblar», «Faktiki yığılıb — adambaşı:») for a harvest task, else «Görməli idilər», «Faktiki görüblər», «Faktiki — adambaşı:»      | P:15342, P:15346-15352    | to build | prototype: task name matches /yığ/i; app: task type `systemKey HARVEST` (src/features/field-work/schemas.ts:32) or an AN-163 flag                    |
| I-5  | heads > 0: «İşləyən işçi sayı:» «{heads} nəfər»; «… — norma ilə ({heads} nəfər × {norm} {unit}):» «{norm total} {unit}»; «Faktiki …:» «{fact total} {unit}»                     | P:15345-15348             | api-need | AN-163 per-head norm and fact, totals (backend products, the app does not multiply)                                                                  |
| I-6  | «Normadan az:» «{shortfall} {unit}» + « — yəni {pct}% az» only when pct > 0; shortfall never negative                                                                           | P:15343, P:15349, P:15354 | api-need | AN-163 `shortfallMilli`, `shortfallPct` (0 when the norm is 0)                                                                                       |
| I-7  | heads 0: «Norma — adambaşı (son işlərin ortalaması):», «Faktiki — adambaşı:» / «Faktiki yığılıb — adambaşı:», «Normadan az:» per head                                           | P:15351-15355             | to build | AN-163 per-head figures; live Sİ-991 (synthetic)                                                                                                     |
| I-8  | «Norma haradan:» «reyestrdə əl ilə təyin edilib» (manual norm) else «son qeydlərin medianı» + « ({n} qeyd)» when n > 0                                                          | P:15344                   | api-need | AN-163 `source MANUAL / MEDIAN`, `sampleCount`                                                                                                       |
| I-9  | numbers in the rows rounded to 0.1 with a comma («3,3 kq», «1,8 kq»); whole numbers without decimals («6000 kq»)                                                                | P:15341                   | to build | app number format (`formatQuantity`, src/shared/lib/format.ts); thousands grouped («6 000 kq») as elsewhere in the app                               |
| I-10 | footer «Səbəb (tamamlayanda yazılıb):» + reason, or «— səbəb yazılmayıb» when empty; dashed top border #fde68a                                                                  | P:4626, P:15357           | built    | src/features/field-work/components/EntryDetailDialog.tsx:254-257 (reason; the empty fallback is to build for legacy rows)                            |
| I-11 | below-norm without figures: title and footer only                                                                                                                               | P:4620, P:15336           | to build | live Sİ-992 (synthetic)                                                                                                                              |
| I-12 | dose line: «Doza kənarı (±{limit, default 20}% hədd): {name} — fakt {act} vs norma {norm} {unit} ({sign}{pct}%)» items joined «; », « · səbəb: {reason or —}»                   | P:15358-15359             | api-need | AN-163 dose `limitPct`, `items[{materialName, actualMilli, normMilli, unit, deviationPct}]`; today «Səbəb: {reason}» (EntryDetailDialog.tsx:260-265) |
| I-13 | dose line tail « · işçi məhlul {L} L» when the solution > 0, and inside it « · {n} çən» when the tank count > 0 (no tank text without a solution)                               | P:15359                   | api-need | `solutionMilli` is on the entry (src/features/field-work/schemas.ts:205); tank count AN-163                                                          |
| I-14 | dose box #fffbeb / #fde68a, radius 10, padding 10px 12px, icon `droplets` 14 #b45309, text 12px #92400e tnum line 1.5                                                           | P:4630-4631               | built    | src/features/field-work/components/EntryDetailDialog.tsx:261-262                                                                                     |
| I-15 | journal chip «norma altı» (amber, icon `trending-down` 11)                                                                                                                      | P:1405, P:11045           | built    | src/features/field-work/components/JournalCard.tsx:372-374                                                                                           |
| I-16 | its title, heads > 0: «{h} nəfər norma ilə {norm total} {unit} etməli idi, edib {fact total} — {shortfall} az. Səbəb: {reason or —}» (no unit after the fact and the shortfall) | P:11045-11046             | api-need | AN-163; today «Səbəb: {reason}» (JournalCard.tsx:375-377)                                                                                            |
| I-17 | its title, heads 0: «Norma (adambaşı): {norm} {unit} · fakt: {fact} — {shortfall} az. Səbəb: …»; no figures: «Norma altı. Səbəb: …»                                             | P:11045-11046             | to build | live Sİ-991, Sİ-992 (synthetic)                                                                                                                      |
| I-18 | journal chip «doza kənarı» and its title «Doza kənarı (±{limit or 20}%): {name} {sign}{pct}%, … · səbəb: {reason or —}»                                                         | P:1405, P:11048           | api-need | chip built JournalCard.tsx:381-386; title AN-163                                                                                                     |
| I-19 | every reader of the journal and the detail sees the same figures (no money in them)                                                                                             | P:15332-15359             | to build | OWNER, MANAGER, OPERATOR, AGRONOMIST, VIEWER (src/features/auth/permissions.ts:17-24)                                                                |

## Behaviour table

| id   | input / action                                     | prototype result (live unless «code»)                                                                   | P:line           | app expected                                                                                                                                               |
| ---- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | open a harvest below the norm, heads 10            | five rows as Sİ-093, «2000 kq — yəni 33% az»                                                            | P:15345-15350    | seed (S-1) harvest line: «Yığmalı idilər — norma ilə (10 nəfər × 600 kq): 6 000 kq», «Faktiki yığıblar: 4 000 kq», «2 000 kq — yəni 33% az» (guess values) |
| B-2  | a non-harvest task                                 | «Görməli idilər», «Faktiki görüblər» (Sİ-086)                                                           | P:15346-15347    | the Budama seed line: the «Görməli / görüblər» wording                                                                                                     |
| B-3  | fact per head with decimals (1.33 × 3)             | totals rounded to 0.1: «4 cərgə», «71 cərgə — yəni 95% az»                                              | P:15341          | backend totals; display 0.1 with a comma (test 3,99 → «4»; 3,25 → «3,3»)                                                                                   |
| B-4  | fact 0                                             | «0 ədəd», «10 ədəd — yəni 100% az» (Sİ-055)                                                             | P:15349          | the same texts (test)                                                                                                                                      |
| B-5  | norm 0 (avg 0)                                     | code: pct 0, no « — yəni …»                                                                             | P:15343          | `shortfallPct` 0 → no suffix (test)                                                                                                                        |
| B-6  | fact above the norm (stored flag, avg < val)       | code: shortfall `max(0, …)` = 0, «0 {unit}», no %                                                       | P:15349          | backend 0 → «0 {unit}» (test)                                                                                                                              |
| B-7  | heads 0 (no head count, no crew)                   | per-head rows (Sİ-991 synthetic)                                                                        | P:15351-15355    | test with `heads 0`                                                                                                                                        |
| B-8  | no figures                                         | title + «— səbəb yazılmayıb» (Sİ-992 synthetic)                                                         | P:15336, P:15357 | figures null → no rows; empty reason → «— səbəb yazılmayıb» (test)                                                                                         |
| B-9  | manual norm / median with n / median without n     | «reyestrdə əl ilə təyin edilib»; «son qeydlərin medianı (10 qeyd)»; «son qeydlərin medianı»             | P:15344          | the three texts (test)                                                                                                                                     |
| B-10 | hover the «norma altı» chip                        | title as I-16 / I-17 (Sİ-049 «2 nəfər norma ilə 800 metr etməli idi, edib 50 — 750 az. Səbəb: …»)       | P:11045-11046    | the same text, app number format («800», «1,8»)                                                                                                            |
| B-11 | one dose item, no solution                         | Sİ-087 line                                                                                             | P:15359          | seed (S-2) spray line: «Doza kənarı (±20% hədd): … — fakt … vs norma … (−96%) · səbəb: …»                                                                  |
| B-12 | two items, solution and tanks, no limit, no reason | «(±20% hədd): Syn A … (+25%); Syn B … (-50%) · səbəb: — · işçi məhlul 250 L · 3 çən» (Sİ-993 synthetic) | P:15359          | test; limit default 20 is a backend value (AN-163 sends `limitPct`)                                                                                        |
| B-13 | tanks without a solution                           | code: no « · {n} çən»                                                                                   | P:15359          | test                                                                                                                                                       |
| B-14 | a positive / negative / zero %                     | «+25%», «-50%»; 0 → «0%» (code: `pct>0?'+':''`)                                                         | P:15359          | «+25%», «−50%» or «-50%» (app sign), «0%» (test)                                                                                                           |
| B-15 | hover the «doza kənarı» chip                       | «Doza kənarı (±20%): Syn A +25%, Syn B -50% · səbəb: —»                                                 | P:11048          | the same text                                                                                                                                              |
| B-16 | phone (no hover)                                   | n-a: `title` only (no tap behaviour)                                                                    | P:1405           | the same `title`; the detail carries the figures                                                                                                           |
| B-17 | Operator, Aqronom, Baxış                           | the same figures                                                                                        | P:15332-15359    | operator@, aqronom@, baxis@: the same (no mask)                                                                                                            |
| B-18 | complete a line below the norm in the app, reopen  | n-a (prototype stores `normaAlti` at completion, P:15232-15243)                                         | -                | the stored entry carries the figures at once (mock complete writes them from its preview, S-3)                                                             |
| B-19 | entry read fails                                   | n-a (local data)                                                                                        | -                | unchanged journal error state                                                                                                                              |

## Seed needs (MSW)

- S-1: two completed seed lines with `belowNorm` figures: a harvest (heads 10, norm 600 kq, fact 400 kq per head, manual
  norm) and a Budama (heads 3, median of 7 samples, per-head fact with decimals); one legacy line with `belowNorm`
  `{reason: ''}` and no figures (guess values).
- S-2: one completed spray line with `doseDeviation` `{limitPct 20, items [two], reason, tankCount 3}` and
  `solutionMilli 250 000`.
- S-3: the mock complete (src/mocks/handlers/fieldWork.ts:1237) stores the preview's `norm` figures
  (`medianMilli`, `actualPerHeadMilli`, src/mocks/handlers/fieldWork.ts:559) and dose rows into the new shape.

## API needs

- AN-163 (open, exists), inferred shape on the entry read:
  `belowNorm {reason, heads, unit, isHarvest, normPerHeadMilli, actualPerHeadMilli, normTotalMilli, actualTotalMilli,
shortfallMilli, shortfallPct, source 'MANUAL' | 'MEDIAN', sampleCount} | null` (figure fields nullable for legacy
  rows); `doseDeviation {reason, limitPct, tankCount, items [{materialName, unit, actualMilli, normMilli,
deviationPct}]} | null`. Every product, shortfall and % is the backend's.

## Not verified

- B-5, B-6, B-13, a 0 % item: code only (no such data).
- An Operator-scoped run of the synthetic entries (the Operator run reached Sİ-074 only: Rəşad sees Quba Bağı, the
  synthetic entries copy QA-SEZON's Sİ-093 farm; `out/detail-proto-1280-operator.txt`).
- The 390 geometry of the block (texts only).

## Owner questions

- None. The prototype answers every form question here; the number format follows the app's (decimal comma, grouped
  thousands) as in every built slice (e.g. `docs/inventory/land-detail-cells-b15a.md` B-13). The prototype prints the
  chip tooltip and the dose figures with a dot («3.25», «10.64») and the detail rows with a comma («3,3»): the app uses
  the comma in both, a format choice, not a feature cut.
