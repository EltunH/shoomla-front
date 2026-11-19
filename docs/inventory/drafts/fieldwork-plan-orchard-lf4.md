# Inventory: field-work - plan drawer «Bağ» choice and info line (group LF, slice LF4, audit FW-22)

Status: draft
Scope: group LF, slice LF4, audit FW-22 «Plan drawer «Bağ» disabled; info line without bold parts»
(`docs/AUDIT_2026-11-03.md:432`), filed again by gate fieldwork-all-farms-journal G-5
(`docs/inventory/gates/fieldwork-all-farms-journal.closeout.md:16`). The prototype's «Bağ» select is enabled and lists the
user's orchards; a change resets the kvartal lines and the machine. The app shows one disabled option
(`src/features/field-work/components/PlanDrawer.tsx:607-612`). The planting drawer already switches its orchard (audit
PL-36, `docs/inventory/plantings-drawer-place.md` I-16, `PlantingDrawer.tsx:298-305`): the same pattern here.
Checked against OQ-2 c «Bütün bağlar view only on every screen» (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, choice c
`:179`): the select itself is not an «all orchards» write (it picks one orchard), but the app today offers «Yeni iş
qeydi» in «Bütün bağlar» (FW-01, `docs/inventory/fieldwork-all-farms-journal.md` I-6, `FieldWorkView.tsx:240`, `:378`),
which OQ-2 c does not allow: question Q397. What a change resets beyond the prototype: question Q396.
Not here: the drawer's other blocks (built: `fieldwork-*.md`), the kept draft between opens (P:16653-16655, built in
FW-01), the crew block (`Field Work Drawer Crew Logic.md`).
Prototype: P:5216 (select), P:5354 (multi-kvartal note), P:5358 (info line) markup; logic P:13961 (`formFarms`),
P:7893-7899 (scope), P:14122 (change), P:16623, P:16653-16655 (open, «Bütün bağlar» → f1).
Map: `wiki/prototype/Field Work Drawer Logic.md` `:29-33` (roles, scope), `:43` (open), `:68` («Bağ» select), `:121`
(multi note), `:139-141` (info line), Live checks `:203-222`. P:5354 and P:5358 confirmed in `sources/agri FMS.dc.html`
on 2026-11-19.
Gate: docs/inventory/gates/leftovers-lf.md
API: none new for the select (the plan create already takes `farmId`, `useCreatePlanMutation(farmId)` `PlanDrawer.tsx:221`;
lookups per orchard `lookupsOf`, `FieldWorkView.tsx:312`). Backend: registries are per orchard
(`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:18` «reyestrlər BAĞ-BAĞ»), machines per orchard (OQ-10 a
«This farm's machines only», `docs/OWNER_QUESTIONS_2026-11-03.md:362`).
Owner answers used: OQ-2 c, OQ-10 a, OQ-32 a (Escape in a drawer, `docs/OWNER_QUESTIONS_2026-11-03.md:85-87`), owner Q128
(texts carry the term of the form's orchard; gate G-4 for the planting drawer). Open: Q396, Q397.
Live: `scripts/parity/s3-lf/out/lf4-proto-1280.txt`; app today `lf-app-today-1280.txt`, `-390.txt` (rows «FW-22 …»).

Draft convention as LF1. Element rows: 16.

| id   | element                                                                                                                                                                   | prototype                        | status   | ref                                                         | now / plan                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | -------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| P-1  | «Bağ» select enabled                                                                                                                                                      | P:5216; live F0 `disabled:false` | built    | src/features/field-work/components/PlanDrawer.tsx:609       | now `disabled` with one option (live «DISABLED f1 \| Quba Bağı»); plan: enabled                                              |
| P-2  | Options = the user's orchards in scope: Sahib 7 (Quba, Şamaxı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2); Operator kamran only «Quba Bağı»; qa-operator only «QA-SEZON» | P:13961, P:7893-7899; live F0, R | built    | src/features/field-work/components/PlanDrawer.tsx:347       | plan: the user's farms (`lookups.me.farms`), as the planting drawer (`PlantingDrawer.tsx:291`)                               |
| P-3  | Default: the header orchard; «Bütün bağlar» → the first orchard (f1)                                                                                                      | P:16653-16655; live A `value f1` | built    | src/features/field-work/components/FieldWorkView.tsx:240    | reuse (`planFarmId`); «Bütün bağlar» itself by Q397                                                                          |
| P-4  | A change: one kvartal line on the new orchard's first kvartal, task and plan empty                                                                                        | P:14122                          | built    | src/features/field-work/components/PlanDrawer.tsx:607-612   | plan: reset the lines from the new orchard's parcels                                                                         |
| P-5  | A change clears the machine; the prototype keeps the aqreqat and the driver                                                                                               | P:14122                          | deferred | Q396 (open)                                                 | machines are per orchard (OQ-10 a): plan default clears machine, aqreqat and driver                                          |
| P-6  | A change keeps the worker lines in the prototype (categories and rates of the old orchard)                                                                                | P:14122; live F1 workers kept    | deferred | Q396 (open)                                                 | day-wage categories and rates are the orchard's (3.10:18): plan default resets the lines to the new orchard's first category |
| P-7  | The drawer's texts carry the term of the chosen orchard («kvartal» / «parsel»)                                                                                            | P:8829 (one global term)         | built    | src/features/field-work/components/PlanDrawer.tsx:211       | now `useTerm(farmId)` of the entry orchard; plan: the chosen orchard (owner Q128, as planting drawer G-4)                    |
| P-8  | Pickers, lock date, machine list and catalogues read the chosen orchard                                                                                                   | P:14122                          | built    | src/features/field-work/components/PlanDrawer.tsx:219       | now `useFarmLockDates([farmId])` and `lookups` of the entry orchard; plan: of the chosen one (`lookupsOf`)                   |
| P-9  | Same orchard picked again: nothing resets                                                                                                                                 | live F2                          | built    | src/features/field-work/components/PlanDrawer.tsx:609       | plan: no reset on the same value                                                                                             |
| P-10 | Save writes the plan to the chosen orchard; that orchard's journal shows it                                                                                               | P:14786-14787                    | built    | src/features/field-work/components/PlanDrawer.tsx:221       | plan: the create mutation of the chosen orchard; the journal refetch of that orchard (and «Bütün bağlar» key)                |
| P-11 | Escape / outside click                                                                                                                                                    | live F3 (stays open)             | n-a      | OQ-32 a (owner 2026-11-05)                                  | app rule: first Escape closes an open list, a second the drawer                                                              |
| P-12 | Roles: Aqronom and Baxış get no «Yeni iş qeydi»; Operator and Sahib do                                                                                                    | live R                           | built    | src/features/field-work/components/FieldWorkView.tsx:378    | reuse `canPlan`                                                                                                              |
| P-13 | «Bütün bağlar»: «Yeni iş qeydi» shown, drawer on f1, select enabled                                                                                                       | live A                           | deferred | Q397 (open)                                                 | now shown, drawer fixed to the first orchard; OQ-2 c says view only                                                          |
| P-14 | Info line bold parts: «nə qədər iş görüldü», «hansı materialdan nə qədər işləndi», «“Tamamla”» (700); #f0fdf4, border #dcfce7, 11.5px #166534                             | P:5358; live F0 bold             | built    | src/features/field-work/components/PlanDrawer.tsx:1296-1299 | now plain text (`az.json:2354`, en `:2354`), «Tamamla» in «»; plan: `Trans` with `<strong>` in az + en                       |
| P-15 | Info line quote marks “Tamamla” (prototype) against the app's «Tamamla»                                                                                                   | P:5358                           | built    | src/features/field-work/components/PlanDrawer.tsx:1298      | plan: the prototype text as written (my reading: a text row like FW-20; no owner rule on quote marks found)                  |
| P-16 | Multi-kvartal note bold «{N} kvartalda» and «≈ {share}» (not in the audit)                                                                                                | P:5354                           | built    | src/features/field-work/components/PlanDrawer.tsx:1277-1282 | now plain Q128 text (`fieldWork.plan.multiParcel*`); plan: bold the count and share parts inside the Q128 text               |

## Behaviour table

| row  | input / action                                | prototype result                                                                                      | P:line / live                       |
| ---- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| B-1  | Sahib, Quba, «Yeni iş qeydi»                  | drawer 1024×900, «Bağ» f1 enabled, 7 options; machine «— texnika istifadə olunmur / Belarus MTZ-82 …» | lf4 F0                              |
| B-2  | «Bağ» → Şamaxı (f2)                           | lines reset; machine select gone (Şamaxı has none); worker / person selects stay                      | P:14122; lf4 F1                     |
| B-3  | the same orchard again                        | no change                                                                                             | lf4 F2                              |
| B-4  | Escape                                        | stays open (app OQ-32 a)                                                                              | lf4 F3                              |
| B-5  | «Bütün bağlar», «Yeni iş qeydi»               | one button; «Bağ» f1, enabled, 7 options                                                              | lf4 A                               |
| B-6  | Operator kamran@ (Quba scope)                 | «Bağ» f1, one option                                                                                  | lf4 R                               |
| B-7  | qa-operator (QA-SEZON scope)                  | «Bağ» QA-SEZON, one option                                                                            | lf4 R                               |
| B-8  | qa-aqronom, qa-baxis                          | no «Yeni iş qeydi»                                                                                    | lf4 R                               |
| B-9  | info line                                     | three bold parts (700)                                                                                | P:5358; lf4 F0                      |
| B-10 | change orchard after typing a task and a plan | task and plan empty again                                                                             | P:14122 (map; not typed live today) |
| B-11 | save after a change, failed save              | not run (no save in this step); app: the plan's error handling unchanged                              | -                                   |
| B-12 | double click on an option                     | n-a (a select)                                                                                        | -                                   |

## Not verified

- B-10 and a save on the changed orchard on both sides (no write in this step).
- What the prototype does with a machine-bound aqreqat after a change to an orchard with machines (only Quba has
  machines in the owner data; the aqreqat select vanished with the machine block on Şamaxı, live F1).
- B-10 and the save closed on the app side in the build (`lf4-app-1280.txt` B-10, B-11); the prototype side stays not
  run.

## Build (2026-11-19, commit 65081b2)

Built on the «Tövsiyəm» lines of Q396 a and Q397 b (owner answers pending; no gate, not pushed). Q397 b takes back
FW-01's «Yeni iş qeydi» under «Bütün bağlar»: `docs/inventory/fieldwork-all-farms-journal.md` I-6 is now `n-a` (Q397
b), `docs/inventory/fieldwork-term-plan-f2c.md` I-16 tests the term of the orchard picked in «Bağ» (teskilat@ f5 → f4)
instead of the first orchard of «Bütün bağlar»; `src/test/fieldWorkTermF2c.test.tsx` I-16 rewritten, three of its note
finders follow the bold split. New question Q405 (what a change keeps, built a). No new API need: the create already
takes `farmId`, the drawer reads the picked orchard's catalogues with `useFieldWorkLookups`. Final status per element
row: built 14 (P-1 .. P-10, P-12, P-14 .. P-16), n-a 2 (P-11 OQ-32 a, P-13 Q397 b), api-need 0, coming-soon 0,
deferred 0. The table above keeps the draft statuses; the code per row:

| id   | final          | where                                                                                                                                              |
| ---- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-1  | built          | `PlanDrawer.tsx:653` an enabled `Select` (`pickFarm`)                                                                                              |
| P-2  | built          | options `useCurrentUser().farms`: Sahib «Quba Bağı / Şamaxı Bağı», Operator «Quba Bağı» (test, live B-6)                                           |
| P-3  | built          | opens on the header orchard (`FieldWorkView.tsx:308`); «Bütün bağlar» has no drawer (P-13)                                                         |
| P-4  | built          | `PlanDrawer.tsx:79` `planDefaults`: one line on the orchard's first kvartal, task and plan empty («Üzüm bağı · 1-ci parsel»)                       |
| P-5  | built (Q396 a) | machine, implement and driver cleared; Şamaxı's list «Belarus MTZ-892»                                                                             |
| P-6  | built (Q396 a) | one worker line, the orchard's first category, 4 men (P:13788); responsible = the signed-in user, piece rates empty, date and pay mode kept (Q405) |
| P-7  | built          | `useTerm(farmId)` of the picked orchard: «Parsel əlavə et» on Şamaxı (owner Q128)                                                                  |
| P-8  | built          | lock date, machines, catalogues, the create mutation of the picked orchard; once more when its catalogues load (`refill`, `useEffectEvent`)        |
| P-9  | built          | `pickFarm` returns on the same value (live B-3: the typed plan stays)                                                                              |
| P-10 | built          | saved Sİ-035 for Şamaxı from Quba: not in the Quba journal, in Şamaxı's (live B-11, test P-10)                                                     |
| P-11 | n-a            | OQ-32 a                                                                                                                                            |
| P-12 | built          | `canPlan` unchanged: Aqronom and Baxış no button (live B-8)                                                                                        |
| P-13 | n-a            | owner Q397 b (OQ-2 c): `FieldWorkView.tsx:373` `canPlan && farmId`; live «Bütün bağlar» header «İxrac» only                                        |
| P-14 | built          | `PlanDrawer.tsx:1355` `Trans` `fieldWork.plan.info` with three `<strong>` 700 (live)                                                               |
| P-15 | built          | “Tamamla” as P:5358 (en “Complete”)                                                                                                                |
| P-16 | built          | `PlanDrawer.tsx:1327` `Trans` multi note: «2 parsel üzrə» and «50 ₼» bold inside the Q128 text                                                     |

Behaviour table rows → app mock result: B-1 drawer 1024 × 900, «Bağ» f1 enabled, two options, machine «— texnika
istifadə olunmur / Belarus MTZ-82 (Traktor)»; B-2 after MTZ-82 + Çiləyici + driver Elnur + 7 heads + «Ot biçini» /
«Tam sahə», «Bağ» → Şamaxı: kvartal «Üzüm bağı · 1-ci parsel», task and plan empty, machine «» with MTZ-892, no
implement, no driver, «Həmyəlidən gələnlər» 4, date kept; B-3 the same orchard again keeps a typed plan; B-4 OQ-32 a;
B-5 «Bütün bağlar» no «Yeni iş qeydi»; B-6 Operator one option; B-7 n-a in the mock (no QA-SEZON operator); B-8
Aqronom no button; B-9 three bold parts; B-10 = B-2; B-11 save → toast «İş qeydi yaradıldı — Sİ-035», Şamaxı journal
row «19.11.2026 Sİ-035 Ot biçini Üzüm bağı · 1-ci parsel …», Quba 0; a failed save keeps the plan's error handling;
B-12 n-a.

Tests (seen red first, 6 of 8; the Operator one-option and the same-orchard guards passed before, the disabled one
option already gave them): `src/test/fieldWorkPlanFarmLf4.test.tsx`. Live (`node scripts/parity/s3-lf/lf4-app.mjs
{1280|390}`; `out/lf4-app-1280.txt`, `-390.txt`).

Differences left: the prototype keeps the implement, driver and workers on a change (Q396 a resets them); «Bütün
bağlar» offers no plan (Q397 b); the first open of an orchard whose catalogues are not cached shows empty pickers for
the load time, then fills them (not measured; the mock answers at once).
