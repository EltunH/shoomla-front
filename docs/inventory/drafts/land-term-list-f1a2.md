# Inventory: land list, empty state, detail, row card, sort finder, impact and season card texts with the term (S3 F1a2)

Status: draft
Scope: group F1 follow-ups, slice F1a2: the other literal «kvartal» / «seksiya» texts of the land screen and the
plantings season card, by the owner's Q128 rule (no case ending, the orchard's own term) and Q134 default a; includes
gate land-b16-b17 G-10 (row card «seksiya» beside the level-3 term, `docs/inventory/gates/land-b16-b17.md`). Notation
as `land-term-wizard-f1a1.md` (T / Tc level 2, S / Sc level 3; «Bütün bağlar» = base term, Q137 a).
Prototype: `tt()` (P:8829-8836) replaces the word in `T()` values only, with the case ending glued to the new word
(live «Bağlar, parsellar və onların sahəsi», `scripts/parity/s3-f1/out/term-proto-1280.txt:53`); the empty state, the
row card «SEKSİYA BÖLGÜSÜ» and the season card are not wrapped (map §3, §4). Live with «Parsel / Blok»: plantings
panel «Kvartallar», «7 kvartal», «Axtar: kvartal, sort…» stay literal (`out/term-proto-1280.txt` «parsel-blok plantings»).
Gate: docs/inventory/gates/followups-f1.md
API: none.

## Texts (az proposal / en proposal), owner check in Q140

| id   | key, call site                                                                                  | today (az)                                                | proposal az                                                                         | proposal en                                             | prototype                              | status |
| ---- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------- | ------ |
| I-1  | `land.subtitle`, src/features/land/components/LandHeader.tsx:32                                 | «Bağlar, kvartallar və onların sahəsi»                    | «Bağlar, T siyahısı və sahələr»                                                     | «Orchards, Tc list and areas»                           | P:8658, live «parsellar» (tt)          | built  |
| I-2  | `land.allFarmsViewOnly`, src/features/land/components/LandView.tsx:39, ParcelDetailView.tsx:344 | «… Kvartal əlavə etmək və dəyişmək üçün …»                | «… Tc əlavə etmək və dəyişmək üçün …» (term only; base term, Q137 a)                | «… To add or change a Tc, …»                            | app text (no prototype line)           | built  |
| I-3  | `land.empty.text`, src/features/land/components/ParcelList.tsx:126                              | «Başlamaq üçün ilk kvartalı yaradın: … → seksiya → …»     | «Başlamaq üçün ilk T qeydini yaradın: yer və meyvə → cərgələr → S → materiallar. …» | «To start, create the first Tc: … → S → …»              | P:500 literal                          | built  |
| I-4  | `land.empty.create`, ParcelList.tsx:135                                                         | «İlk kvartalı yarat»                                      | «Tc yarat»                                                                          | «Create Tc»                                             | P:501 literal                          | built  |
| I-5  | `land.detail.noSections`, src/features/land/components/ParcelAttributes.tsx:40-43               | «Seksiyasız»                                              | «Sc bölgüsü yoxdur»                                                                 | «No Sc split»                                           | P:674 area                             | built  |
| I-6  | `land.detail.rowGroups`, ParcelAttributes.tsx:281                                               | «Cərgə qrupları — hər qrupun öz uzunluğu və seksiya sayı» | «… və S sayı»                                                                       | «… and Sc count»                                        | P:603 literal                          | built  |
| I-7  | `land.rowCard.sectionsTail` (G-10), src/features/land/components/ParcelRowCard.tsx:195          | «— hər seksiyanın sortları və ağac sayı»                  | «— hər S üzrə sortlar və ağac sayı»                                                 | «— varieties and trees per Sc»                          | P:670 literal                          | built  |
| I-8  | `land.rowCard.noSections` (G-10), ParcelRowCard.tsx:189, :201                                   | «Seksiyasız — cərgə tam {{length}} m boyunca, …»          | «Sc bölgüsü yoxdur — cərgə tam {{length}} m boyunca, …»                             | «No Sc split — the row runs the full {{length}} m, …»   | P:674 literal                          | built  |
| I-9  | `land.finder.subtitle`, src/features/land/components/SortFinder.tsx:124                         | «— sort seçin: hansı kvartalda, hansı cərgələrdə»         | «— sort seçin: hansı T, hansı cərgələr»                                             | «— pick a variety: which Tc, which rows»                | P:506 literal                          | built  |
| I-10 | `land.impact.clip` / `.delete`, src/features/land/components/wizard/ImpactDialog.tsx:50-51      | «… siz kvartalı {{rows}} cərgəyə endirirsiniz. …»         | «… bu T üçün yeni cərgə sayı: {{rows}}. …» (rest unchanged)                         | «… the new row count of this Tc: {{rows}}. …»           | P:13136 literal                        | built  |
| I-11 | `land.impact.section`, ImpactDialog.tsx:78                                                      | «… seksiya quruluşu dəyişir — yeni hədəf seçin»           | «… S quruluşu dəyişir — yeni hədəf seçin»                                           | «… the Sc layout changes — pick a new target»           | P:13140 literal                        | built  |
| I-12 | `plantings.season.totalsYoung`, src/features/plantings/components/SeasonsPanel.tsx:423          | « · cavan kvartallarda +{{kg}} (sərmayə)»                 | « · cavan T üzrə +{{kg}} (sərmayə)»                                                 | « · young Tc: +{{kg}} (investment)»                     | P:14472 literal                        | built  |
| I-13 | `plantings.season.parcels.toggle`, SeasonsPanel.tsx:208                                         | «Kvartallar ({{count}})»                                  | «Tc: {{count}}»                                                                     | «Tc: {{count}}»                                         | P:14475 `'Kvartallar ('+n+')'` literal | built  |
| I-14 | `plantings.season.parcels.harvestWarn`, SeasonsPanel.tsx:218                                    | «· cavan kvartalda yığım var»                             | «· cavan T üzrə yığım var»                                                          | «· harvest on a young Tc»                               | P:965 literal                          | built  |
| I-15 | `plantings.season.parcels.harvestAsk`, SeasonsPanel.tsx:307                                     | «… — cavan kvartalda ilk yığım: məhsuldar sayılsın?»      | «… — cavan T üzrə ilk yığım: məhsuldar sayılsın?»                                   | «… — first harvest on a young Tc: count it as bearing?» | P:976 literal                          | built  |
| I-16 | texts already built with `{{term}}` (KPI, ledger, breadcrumb, archive, delete; B16 / B17r)      | -                                                         | unchanged (check only)                                                              | -                                                       | `T()` values                           | n-a    |
| I-17 | old texts in `e2e/` and `src/test`: updated in the same commit                                  | -                                                         | -                                                                                   | -                                                       | -                                      | built  |

## Behaviour table (tests red first)

| input / state                                        | expected                                                                  | source         |
| ---------------------------------------------------- | ------------------------------------------------------------------------- | -------------- |
| Quba (base terms), list                              | I-1 «Bağlar, kvartal siyahısı və sahələr»                                 | Q128           |
| Şamaxı («Parsel» / «Blok»), list, detail, row card   | I-1, I-5 .. I-8 with «parsel» / «Blok»; no «seksiya» beside «Blok» (G-10) | Q128, G-10     |
| empty orchard (yeni@, «Test Bağı»)                   | I-3, I-4 with the orchard term                                            | P:500-501      |
| «Bütün bağlar» (teskilat@), list                     | I-2 with the base term                                                    | Q137 a         |
| sort finder open on Şamaxı                           | I-9 «hansı parsel»                                                        | P:506          |
| edit with fewer rows than a planting (impact dialog) | I-10, I-11 with the term                                                  | P:13136-13140  |
| plantings season card, sezon@ Böyük Bağ («Parsel»)   | I-12 .. I-15 with «parsel»                                                | Q128           |
| free text term, en locale                            | the typed words; en texts                                                 | Q132 b, parity |

## Live check plan (own run, 1280 / 390)

`scripts/parity/s3-f1/term-list-app.mjs` (to write): list head subtitle box, empty card (yeni@), detail attributes,
row card (Şamaxı f2k1 row 1), sort finder subtitle, impact dialog (edit f1k1 to fewer rows, closed with «Ləğv et»),
season card (sezon@): text + box per element, against the B16 / B17r runs (`scripts/parity/s3-b16/out/`).

## Result (session 30, 2026-11-15)

Built: I-1 .. I-15, I-17 (texts through `scripts/parity/s3-f1/texts/f1a2.json`; `land.detail.noSectionsCustom`
«Bölgüsüz» removed, the no-section value is now one text with the level-3 term). I-2 keeps its az text (base term
«Kvartal» in «Bütün bağlar», Q137 a), en «a Quarter». Code: `termVars(useTerm())` in LandHeader, LandView,
ParcelDetailView, ParcelList, ParcelAttributes, SortFinder, ImpactDialog, SeasonsPanel (`useTerm(farmId)`); the row
card passes its level-3 term. Tests: `src/test/landTermList.test.tsx` 11 (10 seen red before the code, I-6 among them
as a ReferenceError the typecheck found; I-2 cannot be red in az, its text is unchanged); old-text tests updated and seen red against the old code
(`landEmptyCard` B-1 .. B-6, `landRowDetail` B-16, `landSortFinder` B-2, `landSortFinderLinks` B-18, `plantingsPanel`
5 cases, `land.test.tsx` LND-28); land + plantings suites 28 files 455 passed.
Own live run `scripts/parity/s3-f1/term-list-app.mjs` before / after (`out/term-list-{before,after}-{1280,390}.txt`):
every box keeps its size except two text-length effects: the empty card text (yeni@) 420x39 -> 420x58 at 1280 (2 -> 3
lines, «ilk kvartal qeydini yaradın» is longer), the Şamaxı detail value «Blok bölgüsü yoxdur · 115 m» 154x16 ->
154x32 at 390 (wraps in its cell). No horizontal overflow at either width. Prototype unchanged (literal texts, owner
Q128 rule replaces them).
