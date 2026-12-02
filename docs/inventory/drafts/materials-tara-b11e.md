# Draft: materials - Tara count, type form, delete, stale balance, inter-farm block (S3 B11e, audit M-02)

Status: draft (2026-11-11, written while the S3 B11d2 gate ran; rows from the maps only, no live run yet)
Prototype: Modals map `wiki/prototype/Materials Tara Modals Logic.md` §5 «Tara sayımı», §6 type form, §7 delete, §8
«Say balansı köhnə qaldı»; tab map `wiki/prototype/Materials Tara Logic.md` §7 «Bağlararası köçürmə». API: AN-90.

Since then (gate BG5 G-20, 2026-12-02; the plan rows below keep their first wording): both slices are built and were
checked live in gate BG5 round 1. C-1 is no longer «Tezliklə» (the «Sayım» button opens the count); C-4 follows owner
Q89 a (a farm change takes the same-name type); D-1's trash also needs Materiallar «Silə bilər» (owner Q580 a); D-2 is
a card 380 × 269 with a reason of 3+ (owner Q547 a); T-4 asks no reason, the similar warning only (owner Q252 a); T-7
refuses a life over 50 on save and leaves 0 / empty out (owner Q592 a); T-5 lists the five tara units then the user
units (gate BG5 G-18); T-11's opening stock reads as a «Sayım» receipt in the journal (gate BG5 G-24).

Proposed split (owner rule «small slices», about 15-20 rows each):

- **B11e1** count + stale balance + delete: rows C-1 .. C-12, S-1 .. S-3, D-1 .. D-3 (18).
- **B11e2** type form + inter-farm block: rows T-1 .. T-11, K-1 .. K-6 (17).

Before each slice: live run on the prototype (`scripts/parity/mat/tara-modals.mjs proto 1280` covers §5-§8 already;
the inter-farm block needs a kocur pair in the owner data or a session write), then the behaviour table with inputs,
tests red first.

## B11e1

| id   | element (map rule)                                                                                                                                                            | map              | note                                                    |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------- |
| C-1  | «Sayım» header button opens `{loc active farm, first active type, total '', reason ''}`; no active type → toast «Əvvəl tara növü …»                                           | §5, Logic §5     | today «Tezliklə» in `MaterialsView`                     |
| C-2  | card 440 (≥ 960: 880), icon `clipboard-check`, title, sub «Cari cəmi yazın — fərqi sistem tapır («cəm yaz» prinsipi)»                                                         | §5               |                                                         |
| C-3  | «Yer»: farms in scope, then every registry party (a party with a farm's name twice)                                                                                           | §5 P:6304-6307   | backend list                                            |
| C-4  | «Tara növü»: active types of the place's farm (party → active farm); «Yer» change keeps the type id                                                                           | §5 P:6308-6311   | same Q89 question as B11d1? map onto Q89 first          |
| C-5  | «Sistemdə» box: physical balance                                                                                                                                              | §5 P:6314-6315   | backend                                                 |
| C-6  | «İndi neçə var? *»: '' none, else `nn` (negative → 0)                                                                                                                         | §5               |                                                         |
| C-7  | difference line, four states and colours, Δ rounded 0.01, 0.004 tolerance                                                                                                     | §5 P:6319        | backend difference                                      |
| C-8  | «Fərqin səbəbi *» only with a difference, ≥ 3                                                                                                                                 | §5               |                                                         |
| C-9  | note text «Sayım pula toxunmur …»                                                                                                                                             | §5 P:6324        |                                                         |
| C-10 | save gate: type ∧ total ∧ ≥ 0 ∧ (no difference ∨ reason ≥ 3)                                                                                                                  | §5               |                                                         |
| C-11 | save: no difference → toast «Fərq yoxdur — qəbz yazılmadı.», nothing written; else `sayim` receipt, Δ < 0 Ziyan row, toast «Sayım yazıldı — fərq {±Δ}[ · ziyana düşdü]», lock | §5 P:11701-11708 |                                                         |
| C-12 | Escape / outside click keep it; «İmtina»                                                                                                                                      | §0               |                                                         |
| S-1  | a cancelled money record whose note names «TA-NNN» opens «Say balansı köhnə qaldı» 60 ms later                                                                                | §8               | finance cancel side, AN-90 link by id                   |
| S-2  | text, «Aydındır» closes                                                                                                                                                       | §8               |                                                         |
| S-3  | «Sayıma keç» → Materiallar › Tara, count open                                                                                                                                 | §8               |                                                         |
| D-1  | trash only for a type without receipts; with receipts toast «Bu növdə qəbzlər var — silinmir; deaktiv edin.»                                                                  | §7, Logic §9     |                                                         |
| D-2  | ««{name}» silinsin?» card 380, text, «Sil» #dc2626                                                                                                                            | §7               | ConfirmDialog (owner rule: destructive actions confirm) |
| D-3  | delete: toast «{name} silindi», list re-reads                                                                                                                                 | §7               |                                                         |

## B11e2

| id   | element (map rule)                                                                                               | map                  | note                     |
| ---- | ---------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------ |
| T-1  | «Tara növü» header button / row pencil open new / edit, both need an active farm                                 | §6                   |                          |
| T-2  | «Ad *» ≥ 2                                                                                                       | §6                   |                          |
| T-3  | duplicate «Bu adda növ artıq var.» (folded name)                                                                 | §6                   | backend check (new need) |
| T-4  | similar material warning + reason ≥ 3 (new type only)                                                            | §6 P:6344-6349       | backend check (new need) |
| T-5  | «Vahid» list + «+ Yeni vahid əlavə et…» input and hint                                                           | §6                   | registry units           |
| T-6  | «Qiymət» `nn` or null                                                                                            | §6                   |                          |
| T-7  | «Ömür (il)» > 0 else 5                                                                                           | §6                   |                          |
| T-8  | «İlkin qalıq» only new / no receipts; negative blocks; price needed line                                         | §6                   |                          |
| T-9  | «Qeyd», note text                                                                                                | §6                   |                          |
| T-10 | save gate                                                                                                        | §6                   |                          |
| T-11 | save: new unit to the registry, init > 0 count receipt «İlkin qalıq», toasts «{name} əlavə olundu» / «yeniləndi» | §6                   |                          |
| K-1  | block shown when an in or out row exists; head, sub                                                              | Logic §7             | backend nets             |
| K-2  | in heading and rows «{owner}-dan köçürülüb»                                                                      | Logic §7             | literal suffixes         |
| K-3  | «Qaytar» (active farm, qR > 0.004) opens the receipt as kocur `ret` with `typeIdTo` and the note                 | Logic §7, B11d1 I-27 |                          |
| K-4  | out heading and rows «{holder}-a köçürülüb», none in «Bütün bağlar»                                              | Logic §7             |                          |
| K-5  | 390 layout (in row wraps, out row does not)                                                                      | Logic §7             |                          |
| K-6  | the receipt saved from K-3: ret = 1, journal chip «Qaytarma»                                                     | Logic §7, Modals §3  |                          |
