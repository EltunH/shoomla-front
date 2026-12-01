# Inventory: registry - catalogue tab «Materiallar» (`materials`): rows, «Yeni material» form per category, number checks, tara-like warning, duplicates, detail, stock delete block (group RC, slice RC6, audit AR-02 part 1)

Status: draft (2026-11-18, group RC step 1: inventory + live runs; built on recommendations the same day, «Build»
below; answers pending, no gate)
Scope: group RC (`task_plan.md:665-681`), slice RC6: the tab-specific part of «Reyestr › Materiallar» for audit AR-02
(`docs/AUDIT_2026-11-03.md:170`): the rows and the «Səviyyə» column, the «Yeni material» / «Redaktə — material» form
with the category-dependent fields (Ting crop; Gübrə-dərman PHI, re-entry hand / machine, wash, dose and dose unit;
minimum stock for every category), the number filters and the save-time number check, the tara-like name warning with
its reason, the duplicate «mövcud material seçildi», the rename clash, the detail («Dərman / gübrə», «Minimum qalıq»,
«Partiyalar», «Vəziyyət bölgüsü») and the hard delete block on stock; plus the stock-import text Q189
(`MORNING_QUESTIONS.md:1479`). The shared frame (tab switch, list card, search, sort, generic cells, status switch and
toast, delete dialog frame, detail and add / edit modal frames incl. the edit modal «Sil», phone cards, roles, the
«Bütün bağlar» banner and create toast) is slice RC1 (`docs/inventory/drafts/registry-catalog-frame-units-rc1.md`):
rows here say «frame: RC1».
Prototype: P:4249-4256 (tara box, notes), P:7117-7120 (base rows), P:7747-7749 (`_nrmNm`, `_simNm`), P:8067-8071
(`_matCatGuess`), P:8147 (`regMaterials`), P:8379-8382 (`_pnum`, `nn`), P:9631, P:9662 (user row, delete), P:9691-9694
(delete impact, stock block), P:9717 (edit prefill), P:9772 (rows), P:9864-9872 (detail), P:16333 (unit options),
P:16385-16398 (fields), P:16423-16440 (filters, save gate, tara hit, number check), P:16452 (rename clash),
P:16482-16483 (edit save), P:16536-16539 (create save), P:16758 (primary), P:16898 (tara text); readers P:9479,
P:9503-9505, P:9535-9537, P:11721, P:11893, P:13047, P:13907-13914, P:14217, P:14244, P:14303, P:14680-14706,
P:15039-15075, P:16158.
Maps: `wiki/prototype/Registry Catalog 2 Logic.md` §1 (`:20-87`), Live checks (`:178-208`), backend (`:205-212`);
`wiki/prototype/Registry Catalog Logic.md` §1 (shared rules); frame `wiki/prototype/Registry Logic.md` §4-§7.
Gate: docs/inventory/gates/registry-catalog-rc.md
API needs: filed with the build (2026-11-18) as AN-230 .. AN-237 (AN-new-RC6-1 → AN-230, -5 → AN-231, -3 → AN-232,
-4 → AN-233, -6 → AN-234, -7 → AN-235, -8 → AN-236, -9 → AN-237; -2 → no AN, owner Q279 a: the products list); existing AN-79 (material category), AN-74 (re-entry), AN-72 (PHI),
AN-80 (catalogue / stock read shapes), AN-78 (stock summary), AN-136 (`active`), AN-200 (stock import `anb`), AN-9
(registry import / export). docs/API_NEEDS.md is not edited by this draft.

## Live runs (2026-11-18)

Prototype, owner export `agri-data-2026-11-03.json`, Sahib on Quba Bağı unless named; QA-SEZON has 12 user materials
with full prep fields. Script `scripts/parity/s3-rc/rc6-proto.mjs` (parts table, add, numbers, edit, detail, delete,
cascade, roles, allfarms, phone; header + Usage), helpers `scripts/parity/s3-rc/rc56-lib.mjs` (counts the data saves of
each action), app record `scripts/parity/s3-rc/rc56-app-readers.mjs`. Outputs `scripts/parity/s3-rc/out/`:
`rc6-proto-1280-{table,add,numbers,edit,detail,delete,cascade,roles,allfarms}.txt`, `rc6-proto-390-phone.txt`,
`rc56-app-readers-1280.txt` (re-run 13:01, after the app server fix).

Observed (live):

- L-1 Title «Materiallar», «Reyestr · 11 qeyd», primary «Yeni material», no banner. Columns «MATERIAL · VAHID · SƏVIYYƏ
  · STATUS · ''». Base rows Parsinka (stolba) ədəd «Cərgə · 10 m-ə bir», Anker ədəd «Cərgə · 2 × seksiya», Məftil metr
  «Cərgə · 2→7 sıra», Tros metr «Cərgə», Suvarma şlanqı metr «Cərgə», Gripler ədəd «Cərgə · məftil sırası × seksiya»,
  Ana xətt turba metr «Kvartal»: switch, empty action. User rows Test derman litr, Test damcisi ədəd, Əlcək ədəd, salam
  litr: «Səviyyə» «istifadəçi əlavəsi» (no category / PHI suffix, unlike the pickers P:8147), switch + one pencil (no
  trash; «Sil» is in the edit modal). Name 13px / 600 `#0f172a` pointer; every cell opens the detail.
- L-2 Switch Anker off → opacity .5, title «Deaktivdir — seçimlərdə görünmür», toast «Anker — deaktiv edildi»; on →
  «— aktivləşdirildi». Sort «Vahid ↑» ədəd, litr, metr groups; search «metr» 4, «istifadəçi» 4, «Cərgə» 6, «zzz» 0.
- L-3 Add (880×499): «Yeni material», «Ad *» (placeholder «məs. Damcı borusu»), «Vahid *» (ədəd, metr, kq, litr, dəst,
  test, QA-Qutu, QA-S Ağac, QA-S Yeşik, «+ Yeni vahid əlavə et»; default ədəd), «Kateqoriya *» (İnventar, Gübrə-dərman,
  Ting; default İnventar), «Minimum anbar qalığı (istəyə bağlı)» (`inputMode` decimal, placeholder «bu həddən aşağı
  düşəndə Xəbərdarlıqlara siqnal — boş = izlənmir»). Save grey at «», «A», « D », green at «Dm».
- L-4 Ting (880×576) adds «Hansı bitkinin tingi *»: Alma, Şaftalı, Üzüm, Nar, Armud, Gilas, Albalı, Qoz-fındıq (default
  Alma). Gübrə-dərman (880×971) adds PHI «məs. 14; bilinmirsə boş», «Sahəyə çıxış — əl işləri (gün)» «məs. 7; budama,
  seyreltmə, bağlama — etiketdən», «Sahəyə çıxış — maşınla işlər (gün)» «məs. 3; texnika seçilmiş işlər — etiketdən»,
  «Suvarma — yağış tipli suvarmaya gözləmə (saat)» «məs. 6; damcı suvarmada nəzərə alınmır», «Doza norması (etiket)»
  «məs. 30; bilinmirsə boş», «Doza vahidi» ml/100L / q/100L / l/ha / kq/ha (default ml/100L), each «(istəyə bağlı)»;
  number inputs `type=text inputMode=decimal maxLength=100000`.
- L-5 PHI filter: «-», «-3», «3-» kept + error toast «PHI mənfi ola bilməz — 0 və ya müsbət gün yazın (QS-031).» (!
  glyph) on each change, save grey; «abc» → «»; «14 gün» → «14»; «1,5», «1.5», «.», «,», «1,234,5», «1.2.3», «0» kept,
  save green. Other number fields: «-2» → «2», «abc» → «».
- L-6 Save-time check (nothing saved, modal open, ! glyph): PHI «.» / «,» → ««PHI» sahəsində rəqəm anlaşılmadı və ya
  mənfidir: «.». Düzəldin və ya boş buraxın.»; «.» in reiH / reiM / wash / dozaN / minQ → labels «Sahəyə çıxış — əl»,
  «Sahəyə çıxış — maşın», «Suvarma gözləməsi», «Doza norması», «Minimum qalıq»; two bad fields → only the first in
  order (wash before minQ). PHI «1.2.3» → saved (`_pnum` reads 123); PHI «0» → saved.
- L-7 Tara-like (İnventar, create): «Plastik yeşik qutusu» and «Yeşiklər» → ««Plastik yeşik» tara növü kimi artıq var.
  Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Tara + Anbar). Dövriyyədə olan yeşik → Tara; satılan və ya istehlak
  olunan → İnventar. Davam etmək üçün səbəb yazın.»; «Taxta palet», «Paletka» → ««Taxta palet» …»; «Plastik qab»,
  «Bim» → none. Box `#fffbeb`, border `#fde68a`, radius 9, padding 10px 12px; text 11.5px `#92400e` line 17.25px; input
  min-height 44, border `#fcd34d`, radius 9, padding 10px 12px, 13px, placeholder «səbəb (məs. satış üçün yeni
  partiya)». Reason «ab», « ab » grey; «abc» green. Gübrə-dərman hides the box; back to İnventar keeps the reason
  «abc». Save → «Yadda saxlanıldı», row written. Not shown on edit.
- L-8 Duplicates: «anker», «ANKER» → ««Anker» artıq var — mövcud material seçildi.» (✓), closed, no save; exact
  «Anker» → silent close; «Parsinka stolba» → ««Parsinka (stolba)» …»; «Test-derman» → ««Test derman» …»; «əlcək» →
  ««Əlcək» …». «anker» + new unit «kisə»/«ks» → «Vahid əlavə olundu: kisə (ks)» then the duplicate toast: the unit is
  written, the material is not.
- L-9 Creates: «Damcı borusu 20» metr İnventar minQ 100; «Ting Armud» Ting crop Armud; «Topaz test» litr Gübrə-dərman PHI
  0, reiH 7, reiM 3, wash 6, doza 30 l/ha, minQ «2,5»; «Karbamid test» PHI «1,5», doza 0; «Mis kuporosu» Gübrə-dərman
  empty. Each → «Yadda saxlanıldı». Details: Topaz test «bəli · əl işi 7 gün · maşın işi 3 gün · suvarma 6 saat · doza
  30 l/ha» (PHI 0 stored, not shown), «Minimum qalıq» «2.5»; Karbamid test «bəli · PHI 1.5 gün» (dose 0 not stored);
  Mis kuporosu «bəli»; Ting Armud «—»; Damcı borusu 20 min «100»; all «Partiyalar» «anbarda yoxdur», «Vəziyyət
  bölgüsü» «—». The double click on «Əlavə et» saves once and leaves a modal open (the second click falls through to
  the row under it, as RC5 L-16). Add modal: Escape and outside click keep it open.
- L-10 Edit: Test derman (owner row: phi 14, no cat) opens as Gübrə-dərman, 880×1012, PHI 14; Əlcək / salam İnventar
  with minQ 10 / 50, 880×540; buttons «Yadda saxla», «Sil», «Ləğv et». Rename to «Anker», «anker», «Əlcək», «elcek»,
  «salam » → error toast ««{hit}» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad
  sayılır).», stays open. Rename «Test dərman 2» + PHI 21 → «Test dərman 2 yeniləndi»; its detail «bəli · PHI 21 gün»
  and «Partiyalar» «1 sətir · cəm 34.16 litr» (the batch follows the rename). Edit to İnventar → detail «Dərman /
  gübrə» «—» (PHI dropped silently). Tara box not shown on edit.
- L-11 Details (880 wide, Escape / outside keep open): Anker «6 sətir · cəm 440 ədəd», «sahede ×6», base hint, no
  buttons; Parsinka (stolba) «17 sətir · cəm 204737 ədəd», «sahede ×9 · anbarda ×6 · yararsiz ×2»; Əlcək min «10»,
  «1 sətir · cəm 50 ədəd», «anbarda ×1», buttons «Sil» / «Redaktə et»; Test derman «bəli · PHI 14 gün», «34.16 litr»;
  Test damcisi «anbarda yoxdur», «—»; Tros «6 sətir · cəm 33912 metr». QA-SEZON: «QA-S Fungisid Kaptan» «bəli · PHI 21
  gün · əl işi 24 gün · maşın işi 12 gün · doza 250 q/100L», min «10», «2 sətir · cəm 18.5 kq», «yararsiz ×1 · anbarda
  ×1»; «QA-S Gübrə NPK 15-15-15» «bəli · doza 300 kq/ha»; «QA-S Ting Alma M9» «—», edit shows crop Alma. Numbers with a
  dot and no grouping; states as stored keys (sahede, anbarda, yararsiz).
- L-12 Delete (through the edit modal «Sil»): Əlcək «Material silinmir — 50 ədəd qalıq (anbarda/sahədə). Əvvəl qalığı
  sıfırlayın (sərf, ziyan və ya sayım ilə). Hələlik status açarı ilə deaktiv edə bilərsiniz — seçimlərdə görünməz,
  qalıq və tarixçə qalır.», 880×297, «Sil» 52×39 `#cbd5e1` not-allowed, click → nothing; Test derman «34,16 litr»
  (comma here); salam «2 litr»; Test damcisi (no stock) «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», «Sil»
  `#dc2626` → «Test damcisi silindi»; a new material the same.
- L-13 Cascade: Anker and Əlcək switched off → the purchase form's search «Material — Reyestrdən» lists Parsinka
  (stolba), Məftil, Tros, Suvarma şlanqı, Gripler, Ana xətt turba, Test derman, Test damcisi, salam and «+ Yeni material
  əlavə et… (tam forma — vahid, doza, PHI)»; «ank» → only the add row.
- L-14 Mühasib (`test@`, Quba Bağı): columns «MATERIAL · VAHID · SƏVIYYƏ», 11 rows, no primary, detail without
  buttons. «QA-S Baxış» (QA-SEZON): 19 rows, same read-only columns.
- L-15 «Bütün bağlar»: all-farms banner, 25 rows (merged by name), switches and pencils kept; «+» → error toast
  ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək …»; detail «salam» with «Sil» / «Redaktə et»; its delete dialog
  blocked «2 litr».
- L-16 390: 11 phone cards 340×88 (base) / 340×112 (user, with «Redaktə»), padding 12px 14px, radius 12, border
  `#e2e8f0`, text «{name} | {unit} · {level} | Aktiv»; card click → detail 350 wide; add modal Gübrə-dərman 350×980.
- L-17 App today (`rc56-app-readers-1280.txt`, Sahib, Quba Bağı): no Materiallar registry tab; the purchase picker
  lists the mock f1 catalogue Topaz 100 EC, Bordo qarışığı, Karbamid, Alma tingi (M9), Parsinka (stolba), Anker, Məftil,
  Tros, Suvarma şlanqı, Gripler, «Ana xətt turba (160-lıq)»; «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)»
  disabled «Tezliklə».

## Elements

Status column = the status after the build (2026-11-18). «frame: RC1» = the shared part, inventoried there.

| id   | element                                                                                                                                                                                                                  | prototype                                   | status   | ref                                                                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | tab «Materiallar» («Kataloq»), «Reyestr · {n} qeyd», primary «Yeni material», no banner                                                                                                                                  | P:9585, P:16758                             | built    | frame: RC1                                                                                                                                                                                                                                |
| I-2  | columns «Material · Vahid · Səviyyə» + «Status · ''» for a write role                                                                                                                                                    | P:7117, P:9756                              | built    | frame: RC1 columns                                                                                                                                                                                                                        |
| I-3  | 7 base rows with unit and level text (L-1)                                                                                                                                                                               | P:7117-7119, P:9772                         | built    | AN-230 (`level` scope + note; the PARCEL level in the orchard's own term, Q128); mock name «Ana xətt turba (160-lıq)» kept (the seed name land and field work read; `src/mocks/materials.ts`)                                             |
| I-4  | this orchard's user rows, «Səviyyə» «istifadəçi əlavəsi»                                                                                                                                                                 | P:9772                                      | built    | AN-230 (`systemKey` null = user row)                                                                                                                                                                                                      |
| I-5  | base: switch + empty action; user: switch + pencil (delete inside the edit modal)                                                                                                                                        | P:10048-10052                               | built    | frame: RC1                                                                                                                                                                                                                                |
| I-6  | every cell opens the detail                                                                                                                                                                                              | P:9772, P:10026                             | built    | frame: RC1                                                                                                                                                                                                                                |
| I-7  | switch off → leaves `regMaterials` (purchase search, pickers) (L-13)                                                                                                                                                     | P:8147, P:13907                             | built    | AN-136, AN-230 (`active` per orchard row; switch-off confirm, owner rule); purchase picker and stock import leave it out (R-2, R-9; live `rc6-app-1280-cascade.txt`)                                                                      |
| I-8  | form «Yeni material» / «Redaktə — material»: Ad * (≥ 2, placeholder «məs. Damcı borusu»)                                                                                                                                 | P:16389, P:16430                            | built    | client form                                                                                                                                                                                                                               |
| I-9  | Vahid *: ədəd, metr, kq, litr, dəst + active user units + «+ Yeni vahid əlavə et» (two green inputs); default ədəd                                                                                                       | P:16333, P:16415                            | built    | (Q204 open, recommendation a not built: the form's list P:16333 + the active user units of `GET /v1/units`, the RC5 pattern; the system-row rewire waits for the unit step; Q204, source answer a: R-25 `3.10-registry.md:73`: to change) |
| I-10 | Kateqoriya *: İnventar / Gübrə-dərman / Ting, default İnventar                                                                                                                                                           | P:16389                                     | built    | AN-79, AN-232                                                                                                                                                                                                                             |
| I-11 | «Hansı bitkinin tingi *» (Ting only): products of every kvartal (all orchards) + Alma, Üzüm, Şaftalı, unique; default first                                                                                              | P:16388, P:16390                            | built    | (Q279, built on recommendation a: the orchard's active products, `productId`); AN-232                                                                                                                                                     |
| I-12 | Gübrə-dərman fields PHI, reiH, reiM, wash, dozaN, dozaU with labels and placeholders (L-4)                                                                                                                               | P:16391-16396                               | built    | AN-72, AN-74, AN-232                                                                                                                                                                                                                      |
| I-13 | «Minimum anbar qalığı» for every category                                                                                                                                                                                | P:16397                                     | built    | AN-232 (R-31 minimum; `belowMinimum` reads it, R-5)                                                                                                                                                                                       |
| I-14 | number input filter: digits . , kept (PHI also «-»); `inputMode` decimal                                                                                                                                                 | P:16421, P:16423                            | built    | client input filter (Q253, built on recommendation a)                                                                                                                                                                                     |
| I-15 | PHI «-» → error toast «PHI mənfi ola bilməz — 0 və ya müsbət gün yazın (QS-031).» on each change; save grey                                                                                                              | P:16423, P:16432                            | built    | client pure input check (Q253, built on recommendation a: the text as the PHI field error, save grey, no toast per key)                                                                                                                   |
| I-16 | save-time check: filled field that does not parse or is < 0 → ««{label}» sahəsində rəqəm anlaşılmadı və ya mənfidir: «{raw}». Düzəldin və ya boş buraxın.», first bad field only, nothing saved                          | P:16438-16440                               | built    | AN-232 (Q253, built on recommendation a: the backend refuses «.», «,», «1.2.3», «1,234,5» on the field with the prototype text; first bad field only)                                                                                     |
| I-17 | stored values: PHI when filled (0 kept), reiH / reiM / wash / dozaN / minQ only when > 0, dozaU only with a dose, crop only for Ting                                                                                     | P:16538                                     | built    | AN-232 (Q254, built on recommendation a: PHI 0 stored)                                                                                                                                                                                    |
| I-18 | tara-like name warning (create, İnventar, name ≥ 2): amber box, text P:16898, reason input; save needs reason ≥ 3 (L-7)                                                                                                  | P:16431-16432, P:4249-4254, P:16898, P:7749 | built    | AN-233 (Q252, built on recommendation a: the backend answers the match)                                                                                                                                                                   |
| I-19 | create duplicate by `_nrmNm` → toast ««{existing}» artıq var — mövcud material seçildi.» when the spelling differs; exact name silent; modal closes; from the purchase drawer the existing material is put into the form | P:16538-16539                               | built    | AN-231 (Q255, built on recommendation a: the toast for every spelling; a switched-off match is the name field error, Q207 a)                                                                                                              |
| I-20 | «+ Yeni vahid» unit written before the duplicate check (L-8)                                                                                                                                                             | P:16536-16538                               | built    | AN-231 (Q247, built on recommendation a: a refused material writes no unit)                                                                                                                                                               |
| I-21 | create ok: «Yadda saxlanıldı», closes; audit «— → material: {name} ({unit} · {cat}[ ({crop})][ · PHI n gün][ · doza n unit][ · min qalıq n])[ · ⚠ tara növünə oxşar «{tara}» — səbəb: {reason}] · {orchard}»             | P:16538, P:16442                            | built    | AN-231 (create, «Yadda saxlanıldı»); audit AN-237 api-need (not mocked)                                                                                                                                                                   |
| I-22 | create in «Bütün bağlar» blocked by the toast                                                                                                                                                                            | P:16626                                     | built    | frame: RC1                                                                                                                                                                                                                                |
| I-23 | edit prefill: unit, cat (stored, else Gübrə-dərman when prep / PHI / dose, else name guess), crop, numbers as text                                                                                                       | P:9717, P:8067-8071                         | built    | AN-79, AN-232 (stored category; legacy rows without one are n-a: the backend starts empty)                                                                                                                                                |
| I-24 | edit rename clash (`_nrmNm` against active materials) → error toast ««{hit}» adlı qeyd artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).», stays open                                              | P:16452                                     | built    | AN-234 (Q208, built on recommendation a: the name field error, stays open)                                                                                                                                                                |
| I-25 | edit save: same field rules; rename recorded (`userRenames {k:'mat'}`), off key moved; «{name} yeniləndi»; stock follows the new name (L-10)                                                                             | P:16482-16483, P:16450                      | built    | AN-234 (stock reads the material by id, so a rename shows everywhere; rename history for reports api-need)                                                                                                                                |
| I-26 | category change to İnventar / Ting drops PHI, re-entry, wash and dose silently (L-10)                                                                                                                                    | P:16482-16483                               | built    | AN-234 (Q257, built on recommendation a: a confirm names the values, «Sil və saxla»)                                                                                                                                                      |
| I-27 | edit note «Köhnə qeydlər dəyişdirilmir …»; «Sil» in the edit modal                                                                                                                                                       | P:4255, P:4259                              | built    | frame: RC1                                                                                                                                                                                                                                |
| I-28 | detail «Vahid», «Dərman / gübrə» «bəli[ · PHI n gün][ · əl işi n gün][ · maşın işi n gün][ · suvarma n saat][ · doza n unit]» / «—», «Minimum qalıq», «Mənbə»                                                            | P:9866-9868                                 | built    | AN-232 (Q254, built on recommendation a: «PHI 0 gün» shown; Q256, built on recommendation a: «2,5», «1,5»)                                                                                                                                |
| I-29 | detail «Partiyalar» «{n} sətir · cəm {qty} {unit}» / «anbarda yoxdur» (this orchard, all states)                                                                                                                         | P:9869-9871                                 | built    | AN-235 (Q256, built on recommendation a: «7,50 L», «1 500 ədəd»)                                                                                                                                                                          |
| I-30 | detail «Vəziyyət bölgüsü» «{state} ×{n}» joined « · » / «—»                                                                                                                                                              | P:9870-9872                                 | built    | AN-235 (Q256, built on recommendation a: «Sahədə işlək», «Anbarda», «Yararsız»)                                                                                                                                                           |
| I-31 | detail buttons user row «Sil», «Redaktə et»; base hint «Baza qeydidir — … status açarı.»                                                                                                                                 | P:9921-9924                                 | built    | frame: RC1                                                                                                                                                                                                                                |
| I-32 | delete impact: stock in anbarda / sahede (no derived tree rows) > 0.004 → hard block text with «{qty, decimal comma} {unit} qalıq (anbarda/sahədə)», «Sil» grey not-allowed, click does nothing                          | P:9691-9694, P:4121-4126, P:9677            | built    | AN-236 (Q258, built on recommendation a: this orchard's stock)                                                                                                                                                                            |
| I-33 | delete impact without stock: count of stock rows «{n} anbar sətri» or free                                                                                                                                               | P:9691                                      | built    | AN-236 (Q278, built on recommendation a: records without stock block too, the Q276 a pattern; Q278, source answer b: `3.07-materials.md:34` blocks only stock or a live seedling, B3 warns for records: to change)                        |
| I-34 | delete: this orchard's user row; snapshot «vahid {u}[ · PHI n gün][ · min qalıq n]»; «{name} silindi»                                                                                                                    | P:9662                                      | built    | AN-236 (delete, «{name} silindi»); snapshot audit AN-237 api-need (not mocked)                                                                                                                                                            |
| I-35 | Escape / outside click keep add, edit, detail open                                                                                                                                                                       | P:4228, P:4183                              | built    | frame: RC1                                                                                                                                                                                                                                |
| I-36 | double click «Əlavə et»: one save, second click falls through                                                                                                                                                            | P:16435                                     | built    | app rule: request button busy + in-flight guard                                                                                                                                                                                           |
| I-37 | roles: Sahib write; Mühasib / Baxış read columns only, no primary, detail without buttons                                                                                                                                | P:9746-9756                                 | built    | frame: RC1                                                                                                                                                                                                                                |
| I-38 | «Bütün bağlar»: merged rows, switches / pencil / detail «Sil» stay active (L-15)                                                                                                                                         | P:7642-7643, P:9746                         | built    | (Q259, built on recommendation a: view only, OQ-2 c; merged rows, status as text, detail without buttons)                                                                                                                                 |
| I-39 | 390 phone cards with sub «{unit} · {level}», «Aktiv» pill, «Redaktə» on user cards (L-16)                                                                                                                                | P:10066-10068                               | built    | frame: RC1 phone cards                                                                                                                                                                                                                    |
| I-40 | registry «İmport» / «İxrac» on this tab: config «Materiallar» (Ad *, Vahid, Min qalıq, PHI (gün), Doza norması, Doza vahidi), row fill rules, CSV export                                                                 | P:9414, P:9503-9505, P:9535-9537, P:14303   | deferred | IM1a I-21 (OQ-1 a) → RCQ-RC5-15 (one later slice for both tabs); not driven in this run                                                                                                                                                   |
| I-41 | Q189: stock import texts «Material əvvəlcə Reyestr → Materiallar-da olmalıdır.» and «material kataloqda yoxdur: «{X}» — əvvəl Reyestr → Materiallar»                                                                     | P:17123, P:9479                             | built    | src/shared/i18n/locales/az.json:1802, :1797 (Q189 a; after RC6 the named tab exists)                                                                                                                                                      |
| I-42 | dose text «{name} — kataloqda etiket norması yoxdur, doza yoxlanmır (Reyestr → Materiallar → qeydə norma yazın)»                                                                                                         | P:15075                                     | built    | src/shared/i18n/locales/az.json:1723 (`fieldWork.dose.noNorm`, CompleteDialog.tsx:572); RC6 makes the named field reachable                                                                                                               |
| I-43 | purchase drawer «+ Yeni material əlavə et… (tam forma — vahid, doza, PHI)» opens this form; the saved or the existing duplicate goes into the purchase                                                                   | P:13907, P:16539                            | built    | (Q260, built on recommendation a: `PurchaseDrawer.tsx` opens `MaterialFormDialog`, the saved or existing id goes into the purchase; «Tezliklə» gone)                                                                                      |

## Build (2026-11-18, on recommendations, answers pending)

Commits: `125b282` (bundle total 845 → 855 KB), `9f7d075` (perf: the MSW handlers as their own chunk, largest chunk
246.3 → 200.6 KB), `d2f1cc0` (code + tests). Every answer-dependent row says «(Q-n, built on recommendation x)» in its
ref; the owner has not answered Q252 .. Q260 nor the frame questions Q199 .. Q202, Q207, Q208, Q247, Q271. New: Q278
(a material with records but no stock is not deleted), Q279 (crop options = the orchard's products). Q204 is not built
on (I-9). Q189 closed (`MORNING_QUESTIONS.md`). Status stays `draft` until the RC group gate.

Tests (written first, run, seen red, then the code):

- `src/test/registryCatalogRc6.test.tsx` 13: all 13 red on the first run, «expected undefined to be truthy» (no
  «Anker» row: `/registry/materials` redirected to the customers tab). After the code 4 test bugs fixed (the delete and
  confirm dialogs are `role="dialog"`, not `alertdialog`; the read-role column count read while the detail hid the
  table).
- `src/test/registryCatalogRc6Dialogs.test.tsx` 17: all 17 red on the first run, same failure (no route); green after
  the code except I-26: a test bug (the confirm is `role="dialog"`) and a code bug (the mock answered `CLEARS_FIELDS`,
  an unknown code the client folds to `UNKNOWN`; fixed: 409 `LOCKED` rule `material-category-clears`).
- `src/test/registryCatalogRc6Readers.test.tsx` 5: all red: «Unable to find … button "+ Yeni material əlavə et…"» (the
  disabled «Tezliklə»), «expected [ 'Topaz 100 EC', …(16) ] to include 'Əlcək'», «Unable to find role="button" and
  name "Redaktə et: Karbamid"»; the import test was a test bug (read `rows` outside the `data` envelope) and was
  re-checked red by removing the `active` filter of `planStockImport`: «expected undefined to be 'UNKNOWN_MATERIAL'».
- Updated readers: RC1 .. RC5 nav / «Bölmə» lists now end with «Materiallar» (`materials` last on the phone, Q199 a);
  `materials.test.tsx` expects an enabled «+ Yeni material…» (Q260 a).
- Runs: RC1 .. RC6 + `materials*` + land + field work + planting + import / export readers: 90 files, 1413 tests,
  1404 green and 9 expected list failures (fixed as above; re-run RC1 .. RC6 + `materials`: 17 files, 275 green); the
  commit hook ran `verify:fast` and the staged test files.

Own live run (`scripts/parity/s3-rc/rc6-app.mjs [width] [part]` → `out/rc6-app-{1280,390}-{part}.txt`;
`rc6-app-readers.mjs` → `out/rc6-app-readers-{1280,390}.txt`; prototype probe `rc6-proto-fieldbox.mjs` →
`out/rc6-proto-1280-fieldbox.txt`) against `out/rc6-proto-*`:

- Equal: title, «Reyestr · {n} qeyd», primary, columns, base rows with «Səviyyə», user rows «istifadəçi əlavəsi»,
  switch + pencil, name cell 13px / 600 `#0f172a` pointer, switch-off dims to .5 with «— deaktiv edildi» /
  «— aktivləşdirildi», sort by Vahid, search counts («Cərgə» 6, «zzz» 0), add card 880×499 / Ting 880×576, labels,
  placeholders, unit and category options, crop options per Q279, `inputMode` decimal, the name gate («», «A», « D »
  grey, «Dm» green), the PHI minus text and grey save, «abc» → «», «14 gün» → «14», «-2» → «2», tara-like matches
  («Plastik yeşik qutusu», «Yeşiklər» → «Plastik yeşik»; «Paletka» → «Taxta palet»; «Plastik qab», «Bim» none), the
  amber box `#fffbeb` / `#fde68a` / 9 / 10px 12px, text 11.5px `#92400e` 17.25px, input 44 / `#fcd34d` / 9 / 10px 12px /
  13px, reason gate «ab» / « ab » grey, «abc» green, hidden on Gübrə-dərman and kept on the way back, not on an edit,
  the rename clash text, edit card 880×540 (Əlcək), the stock block text, «Sil» off, free delete and «Əlcək silindi»,
  read roles (three columns, no primary, detail without buttons), the purchase search after a switch-off and «ank»,
  phone cards 340 wide, padding 12px 14px, radius 12, `#e2e8f0`, user card 340×112, the «Bölmə» order.
- Answer-dependent (on purpose): unreadable numbers are the field error, not a toast, and «1.2.3» / «1,234,5» are
  refused (Q253 a); «PHI 0 gün» shown (Q254 a); the exact duplicate toasts too (Q255 a); «7,50 L», «1 500 ədəd», state
  labels (Q256 a); the category-change confirm (Q257 a); «Bütün bağlar» view only with status text (Q259 a); the
  purchase form (Q260 a); a switched-off duplicate stays on the field (Q207 a); a material with records not deleted
  (Q278 a); crop options (Q279 a).
- Mock seed: the orchard's own list (no owner rows Test derman, Test damcisi, salam; the app has Topaz 100 EC, Bordo
  qarışığı, Karbamid, Alma tingi (M9), Əlcək, Mis kuporosu); «Ana xətt turba (160-lıq)» keeps the seed name.
- Frame residuals on record in RC1 .. RC5: Escape / outside click close the add, edit and detail modals (proto keeps
  them; RC5 `rc5-app-1280-detail.txt` the same); the phone base card 340×90 vs 88 (the card switch, Q271 a); the
  Gübrə-dərman card 880×860 / 350×860 vs 880×971 / 350×980: the prototype fields are 65 high each like the app's
  (`rc6-proto-1280-fieldbox.txt`), the app card stops at the 900 viewport and scrolls inside (likely; the app inner
  scroll height was not measured).
- Not driven live: the land wizard material datalist (R-3; the `useCatalogQuery` active filter is unchanged, land tests
  green); the field-work PHI / dose readers (R-6, R-7: they read the same seed fields the registry writes; not driven).

## Behaviour table

Sahib, Quba Bağı unless named. «live» = the runs above; «code» = read from the P:line only.

| row                          | input / action                                                                                              | prototype result                                                                                                                                                                                                                                   | P:line                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| B-1                          | name «», «A», « D » / «Dm»                                                                                  | live: grey / green                                                                                                                                                                                                                                 | P:16430                   |
| B-2                          | category Ting / Gübrə-dərman / back to İnventar                                                             | live: crop field / six fields / both gone                                                                                                                                                                                                          | P:16390-16396             |
| B-3                          | PHI «-», «-3», «3-»                                                                                         | live: kept, error toast on each change, save grey                                                                                                                                                                                                  | P:16423, P:16432          |
| B-4                          | PHI «abc», «14 gün»                                                                                         | live: «» / «14»                                                                                                                                                                                                                                    | P:16423                   |
| B-5                          | PHI «1,5» / «1.5» + save                                                                                    | live: green; stored 1.5, detail «PHI 1.5 gün»                                                                                                                                                                                                      | P:16538, P:9867           |
| B-6                          | PHI «.» / «,» + save                                                                                        | live: toast ««PHI» sahəsində rəqəm anlaşılmadı …», nothing saved                                                                                                                                                                                   | P:16439-16440             |
| B-7                          | PHI «1.2.3» / «1,234,5» + save                                                                              | live «1.2.3»: saved as 123; «1,234,5»: code → 12345                                                                                                                                                                                                | P:8379-8381               |
| B-8                          | PHI «0» + save                                                                                              | live: saved, detail shows «bəli» without PHI                                                                                                                                                                                                       | P:16538, P:9867           |
| B-9                          | reiH / reiM / wash / dozaN / minQ «-2», «abc»                                                               | live: «2», «»                                                                                                                                                                                                                                      | P:16423                   |
| B-10                         | any of them «.» + save                                                                                      | live: toast with its label, nothing saved                                                                                                                                                                                                          | P:16438-16440             |
| B-11                         | two bad fields                                                                                              | live: only the first in field order is named                                                                                                                                                                                                       | P:16439                   |
| B-12                         | dozaN «0», PHI empty                                                                                        | live: dose not stored, no PHI                                                                                                                                                                                                                      | P:16538                   |
| B-13                         | minQ «2,5»                                                                                                  | live: stored 2.5, detail «2.5»                                                                                                                                                                                                                     | P:16538, P:9868           |
| B-14                         | tara-like «Plastik yeşik qutusu» / «Yeşiklər» / «Paletka» / «Plastik qab» / «Bim»                           | live: warning / warning / warning («Taxta palet») / none / none                                                                                                                                                                                    | P:7749, P:16431           |
| B-15                         | tara reason «ab», « ab », «abc»                                                                             | live: grey, grey, green                                                                                                                                                                                                                            | P:16432                   |
| B-16                         | tara-like name, category Gübrə-dərman                                                                       | live: no warning; reason kept when back to İnventar                                                                                                                                                                                                | P:16431                   |
| B-17                         | tara-like save with reason                                                                                  | live: saved, row added                                                                                                                                                                                                                             | P:16538                   |
| B-18                         | tara-like name on edit                                                                                      | live: no warning                                                                                                                                                                                                                                   | P:16431 (`editKey==null`) |
| B-19                         | duplicate «anker», «ANKER», «Parsinka stolba», «Test-derman», «əlcək»                                       | live: «… artıq var — mövcud material seçildi.», closed, no save                                                                                                                                                                                    | P:16538-16539             |
| B-20                         | exact «Anker»                                                                                               | live: silent close                                                                                                                                                                                                                                 | P:16539                   |
| B-21                         | duplicate with a new unit                                                                                   | live: unit written + toast, material not                                                                                                                                                                                                           | P:16536-16538             |
| B-22                         | rename onto «Anker», «anker», «Əlcək», «elcek», «salam »                                                    | live: error toast, stays open                                                                                                                                                                                                                      | P:16452                   |
| B-23                         | rename + PHI change                                                                                         | live: «{new} yeniləndi», batch follows the rename                                                                                                                                                                                                  | P:16482-16483             |
| B-24                         | edit Gübrə-dərman → İnventar                                                                                | live: PHI gone, detail «—», no warning                                                                                                                                                                                                             | P:16482-16483             |
| B-25                         | edit prefill of a legacy row without `cat` (Test derman, phi 14)                                            | live: Gübrə-dərman                                                                                                                                                                                                                                 | P:9717                    |
| B-26                         | edit prefill by name guess («ting…», «gübrə», «karbamid», …)                                                | code                                                                                                                                                                                                                                               | P:8067-8071               |
| B-27                         | detail Escape / outside click                                                                               | live: stays open                                                                                                                                                                                                                                   | P:4183                    |
| B-28                         | delete with stock (Əlcək 50, Test derman 34,16, salam 2)                                                    | live: hard block, «Sil» grey, click does nothing                                                                                                                                                                                                   | P:9693-9694, P:9677       |
| B-29                         | delete without stock                                                                                        | live: free text, «{name} silindi»                                                                                                                                                                                                                  | P:9662                    |
| B-30                         | delete with stock only in another orchard                                                                   | code: the block counts every orchard's stock of that name (`this.materials`, no farm filter)                                                                                                                                                       | P:9693, P:7506-7507       |
| B-31                         | switch off → purchase material search                                                                       | live: gone from the list and from the search                                                                                                                                                                                                       | P:8147, P:16158           |
| B-32                         | Mühasib / Baxış                                                                                             | live: read-only columns, no primary, detail no buttons                                                                                                                                                                                             | P:9746-9756               |
| B-33                         | «Bütün bağlar» «+»                                                                                          | live: error toast, no modal                                                                                                                                                                                                                        | P:16626                   |
| B-34                         | «Bütün bağlar» detail / delete                                                                              | live: detail «Sil» shown; blocked dialog for stock                                                                                                                                                                                                 | P:9921-9923               |
| B-35                         | 390                                                                                                         | live: cards; card click → detail; add modal 350 wide                                                                                                                                                                                               | P:10066                   |
| B-36                         | double click «Əlavə et»                                                                                     | live: one row; a modal stays open (click falls through)                                                                                                                                                                                            | P:16435                   |
| B-37                         | failed request                                                                                              | n-a in the prototype; app: error toast, form stays filled, button re-enabled                                                                                                                                                                       | —                         |
| B-38                         | no user materials (empty orchard)                                                                           | code: the 7 base rows                                                                                                                                                                                                                              | P:9772                    |
| B-39                         | many rows                                                                                                   | live: 25 rows in «Bütün bağlar», no paging                                                                                                                                                                                                         | P:9772                    |
| M-G18 (gate BG1a G-18, B-38) | yeni@ «Test Bağı» (f3), sezon@ «Sezon Bağı» (f4) / «Böyük Bağ» (f5): Materiallar and Maliyyə kateqoriyaları | the base rows in every orchard. Mock (DoD 5): the 7 base materials and the base finance categories are seeded on f1 .. f5 (`SEEDED_FARM_IDS`, as the task types), like the backend's per-farm seed. Test `src/test/bg1aGateFixes.test.tsx` «M-G18» | P:9772, P:7130-7134       |

## Readers (what RC6 changes elsewhere; the builder live-checks each before commit)

App:

- R-1 `src/features/materials/schemas.ts:43-49` `catalogMaterialSchema` (id, farmId, name, unit, active): RC6 widens it
  (category AN-79, PHI / re-entry / wash / dose / minimum, source, usage). Readers: `api/materialsApi.ts:79`,
  `api/useMaterialsQueries.ts:13-16` (`materialKeys.catalog(farmId)`: a registry write must invalidate it).
- R-2 `src/features/materials/components/PurchaseDrawer.tsx:142`, `:253-256` (options from every catalogue row, no
  `active` filter; prototype drops switched-off rows, L-13), `:347` (add row «Tezliklə», RCQ-RC6-9). Mock serves every
  row `active: true` (`src/mocks/handlers/materials.ts:667-683`).
- R-3 `src/features/land/components/wizard/StepMaterial.tsx:124`, `:466` (datalist of catalogue names): new / renamed /
  switched-off rows.
- R-4 Stock views by `materialName` / category: `StockView.tsx:171`, `:300`; `TransferDialog.tsx:171`;
  `StocktakeDialog.tsx:140`; `BulkPriceDialog.tsx:42`, `:117`, `:136`; `src/features/finance/components/WriteOffRecordDialog.tsx:103`,
  `:116`; `WriteOffDialogs.tsx:229`; `IncomeDrawer.tsx:120`: a rename must show the new name (prototype: batches follow
  the rename, L-10).
- R-5 Minimum stock: `stockRowSchema.belowMinimum` (`src/features/materials/schemas.ts:70`), mock
  `src/mocks/materials.ts:404`; no app screen renders it (grep); the prototype alert reads `minQ` (P:14705). A minimum
  set in RC6 changes `belowMinimum` only.
- R-6 PHI / re-entry / wash: mock `src/mocks/phi.ts:36`, `:56`, `:87-93` (`phiDays`, `washHours`,
  `reEntryHand/MachineDays` of `src/mocks/materials.ts:33-37`); shown by `CompleteDialog.tsx:426-435`,
  `EntryPhiBlock.tsx:75`, `JournalCard.tsx:505`, `:535`, `PlanDrawer.tsx:324`. A PHI typed in RC6 must change these
  waits (prototype P:14680, P:14696, P:15039).
- R-7 Dose norm: `CompleteDialog.tsx:562-598` (`fieldWork.dose.noNorm` az.json:1723 names «Reyestr → Materiallar →
  qeydə norma yazın»); prototype P:15056-15075. A dose set in RC6 removes the «norma yoxdur» line.
- R-8 Complete dialog material batches: `CompleteDialog.tsx:144` (`useStockBatchesQuery`), names `:538`, `:554`, `:609`,
  `:1272`.
- R-9 Stock import `anb`: catalogue match `src/mocks/handlers/materials.ts:620-634` (`UNKNOWN_MATERIAL`), texts
  az.json:1797 / :1802 (Q189): a new material is matched, a switched-off one refused («material kataloqda yoxdur»,
  prototype `regMaterials` P:9479).

Prototype readers: `regMaterials` P:8147 (every picker), purchase options P:13907 / search P:16158 / unit P:14217,
quick-add duplicate P:13912-13914, P:13047, tara form reverse check P:11721, agronomy safe text P:11893, spraying
journal export P:14244, registry material import / export P:9503-9505, P:9535-9537, P:14303.

Mock today vs prototype: mock f1 catalogue = Topaz 100 EC, Bordo qarışığı, Karbamid, Alma tingi (M9) + 7 system rows
(`src/mocks/materials.ts:54-120`), names as the prototype except «Ana xətt turba (160-lıq)»; no level text, no user /
base flag, no inactive row, minimum only on f2 Topaz.

## Mock seed needs (MSW)

- S-1 Base rows with the prototype names and «Səviyyə» texts (P:7117-7119); catalogue `source` BASE / USER.
- S-2 User rows on f1: one Gübrə-dərman with every prep field, one with PHI 0, one Ting with crop, one İnventar with a
  minimum, one without stock (free delete), one with stock (blocked delete), one legacy row without category (prefill
  guess).
- S-3 One switched-off material on f1 (purchase search, anb import refusal).
- S-4 A tara type on f1 whose name shares a root with a seeded name (warning) (`src/mocks/tara.ts` / handlers
  `tara.ts`).
- S-5 Stock of one material in two states and two orchards (detail split; RCQ-RC6-7 scope).
- S-6 Viewer / Mühasib / «Bütün bağlar» users as RC1.

## Proposed API needs

- AN-new-RC6-1 Catalogue list for the registry (extends AN-80, AN-136): `GET /v1/materials/catalog?farmId` (no farmId =
  «Bütün bağlar» merge) rows with `level` text (base), `source`, `active` (this orchard), `editable`, `deletable`.
- AN-new-RC6-2 Seedling crop options: the product list the form offers (products of the user's kvartals + Alma, Üzüm,
  Şaftalı, P:16388) or the products catalogue (RC3).
- AN-new-RC6-3 Fields on the row and in create / edit: `category` (AN-79), `crop`, `phiDays` (0 allowed), `reEntryHandDays`,
  `reEntryMachineDays`, `washHours`, `dose {norm, unit}`, `minStock`; 422 per field for unparsable / negative.
- AN-new-RC6-4 Tara-like name check: `similarTara {name}|null` for (farmId, name, category İnventar) on a check call
  or the create preview; create requires `similarReason` ≥ 3 when it is set; audit carries it.
- AN-new-RC6-5 Create `POST /v1/materials/catalog`: normalised duplicate → 200 / 409 with the existing row (the purchase
  drawer takes it); exact name the same; a new unit only when the material is written.
- AN-new-RC6-6 Edit `PATCH /v1/materials/catalog/{id}`: rename clash 409; category change rules (RCQ-RC6-6); rename
  history for reports («köhnə və yeni ad BİR sətirdə»).
- AN-new-RC6-7 Detail stock: per material and orchard `batchCount`, `totalMilli`, `unit`, counts per state.
- AN-new-RC6-8 Delete impact + delete: `GET …/{id}/delete-impact?farmId` → `{blocked, stockMilli, unit, linkedCount}`;
  `DELETE` refused (422) while stock > 0 (scope RCQ-RC6-7).
- AN-new-RC6-9 Audit lines «Reyestr» for create / edit / delete / switch with the orchard suffix and the tara reason.

## Open questions (owner; default (a) unless stated)

- RCQ-RC6-1 Tara-like warning source. Prototype: the form compares the name with the orchard's tara types (word roots
  ≥ 4 letters, first 5, stop words, P:7749; live L-7). Choices: a) the backend answers the match (owner rule: backend
  calculates); b) a client hint from the tara list the app already reads. Default a.
- RCQ-RC6-2 Number fields. Prototype keeps digits . , (PHI also «-» with a toast per key) and parses at save: «1.2.3» →
  123, «1,234,5» → 12345 are saved (L-6, B-7). Choices: a) one decimal separator («,» or «.»), no minus, else an inline
  field error before save, nothing saved; b) as the prototype. Default a.
- RCQ-RC6-3 PHI 0 is stored but the detail shows only «bəli» (L-9). Choices: a) show «PHI 0 gün»; b) as the prototype.
  Default a.
- RCQ-RC6-4 Exact duplicate name closes silently, a spelling variant toasts (L-8). Choices: a) toast in both cases; b)
  as the prototype. Default a (same as RCQ-RC5-11).
- RCQ-RC6-5 Detail number and state format: «34.16 litr», «204737 ədəd», «2.5», «sahede ×9 · yararsiz ×2» (L-11) while
  the delete dialog writes «34,16». Choices: a) the app's formats («34,16 litr», «204 737 ədəd», «2,5») and the state
  labels of the stock screen («Sahədə işlək», «Anbarda», «Yararsız», az.json:1840-1849); b) as the prototype. Default a.
- RCQ-RC6-6 Category change on edit drops PHI / re-entry / dose silently (L-10). Choices: a) a confirm dialog naming the
  values that will be removed (owner rule: destructive actions confirmed); b) as the prototype. Default a.
- RCQ-RC6-7 Stock that blocks a delete. Prototype counts the stock of that name in every orchard (code P:9693), while
  the row and the detail are per orchard. Choices: a) this orchard's stock; b) every orchard (as the prototype).
  Default a (the row deleted belongs to the orchard); not driven live.
- RCQ-RC6-8 «Bütün bağlar»: switches, pencil and detail «Sil» stay active (L-15). Choices: a) view only (OQ-2 c); b) as
  the prototype. Default a.
- RCQ-RC6-9 The purchase drawer «+ Yeni material əlavə et… (tam forma …)» (P:13907, today «Tezliklə»). Choices: a) wired
  in RC6 to this form, the new or existing material goes into the purchase; b) later. Default a.

## Not verified live

- Delete block from another orchard's stock (B-30, code only).
- «1,234,5» saved value (code; «1.2.3» was saved live).
- Edit prefill by name guess for a row without `cat` and without prep fields (code P:8067-8071).
- Registry import / export of materials (I-40), the minimum-stock alert (P:14705) and the PHI / re-entry readers in
  field work (P:14680-14706, P:15039-15075): not driven in this run.
- The second modal after a double click on «Əlavə et» was not identified for materials (RC5 L-16 showed a detail).

## RCV vault conformance (2026-11-19, task_plan Step 3b)

Rows whose answer changed with the vault check (`784ce74`); tests named, live `scripts/parity/s3-rc/out/rcv-live-*.txt`.

- I-9: unit options = the active catalogue rows (Q204 a): built (RC6 I-8, RCV-4).
- I-32: stock blocks with the quantity, DELETE 422 `3.7.5-stock`: built (RC6 I-32; RCV D-6; live «U1 material stock»).
- I-33: records without stock warn «Bu qeydlə bağlı {n} anbar sətri var …» and soft-delete (Q278 b): built (RC6 I-33; RCV D-7). A seedling in a live planting blocks with the new text (3.07-materials.md:34; Q347): built (RC6 RCV-1; RCV D-8).
- Create / rename clash: 422 rule `3.10.5-unique`: built (RCV U-1).
