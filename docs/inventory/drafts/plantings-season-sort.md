# Inventory: plantings - sort modal «{product} · {sort}»

Status: in_progress
Prototype: P:1007-1026 (markup), P:14481-14486 (logic), P:7294-7300 (window), P:7328-7331 (done mark), P:14445 (row click)
Gate: docs/inventory/gates/plantings-season-sort.md

Scope (A3-SZ slice S3, OQ-17 a, audit PL-13, panel inventory I-73): the modal a click on a sort row of an open
«Sezonlar» block opens: title, figures line, window warning, the two window dates, note, «Maya izahatına bax ›»,
«Bağla», «Yığım bitdi» / «Geri al». Not here: the sort rows themselves (`plantings-parcel-panel.md` I-63..I-72), the
close / reopen dialogs (S1, S2).

Logic source: `wiki/prototype/Season Dialogs Logic.md` §1, §2; live checks 2026-11-07 with
`scripts/parity/a3-sz/sort.mjs` on the owner export `agri-data-2026-11-03.json` (Sahib, and qa-baxis@qa.az as a role
that cannot write; aqronom@, resad@, qa-muhasib@ have no «Əkmələr & Mövsümlər», S1 gate).

Owner answers used: OQ-18 / OQ-24 (dialogs close on Escape and a click outside), OQ-1 a (figures and flags from the
backend), Q56 / OQ-35 default (window dates read-only for a role that cannot write).

API: AN-141 new (write the harvest window of a variety on a farm; set / clear the «yığım bitdi» mark of a variety in the
open season); the read stays `GET /v1/seasons/{id}/status` (AN-43) and `GET /v1/finance/maya` (AN-45).

| id   | element                                                                                                                                                                                                                             | prototype            | status  | ref | gap                                                                                                          |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------- | --- | ------------------------------------------------------------------------------------------------------------ |
| I-1  | A sort row of an open block opens the modal, for every role that sees the panel; the row is a button (pointer)                                                                                                                      | P:14445, P:955       | pending |     | panel I-73 deferred to this inventory                                                                        |
| I-2  | Card white, radius 16, max width 440, padding 20, gap 14; overlay rgba(15,23,42,.45) with 16; 440 × 311 for «Alma · Fuji»                                                                                                           | P:1008-1009          | pending |     |                                                                                                              |
| I-3  | Title «Alma · Fuji» (product · sort) 16px / 700                                                                                                                                                                                     | P:1010               | pending |     |                                                                                                              |
| I-4  | Figures line 12px #64748b tnum: «5 kq · 1 143 ₼ · maya 228,5193 ₼/kq»; «5 kq · 431 ₼ · −415 ₼ növbəti sezona · maya 86,1494 ₼/kq»; «0 kq · 100 ₼ · maya —»; young «5 kq (+100 cavan)»; carry in «· +N ₼ keçən sezondan»             | P:1010, P:14482      | pending |     | the same figures as the row (AN-45), formatted as the row                                                    |
| I-5  | Warning only when the row has harvest out of the window or the window ended: «1 yığım pəncərədən kənar · pəncərə bitib» 12.5px #92400e on #fffbeb, border #fde68a, radius 10, padding 9px 11px                                      | P:1011               | pending |     | parts joined « · »                                                                                           |
| I-6  | «Yığım pəncərəsi — başlanğıc» / «Pəncərə — son» date inputs, labels 11.5px / 600 #475569 gap 5, inputs min-height 44 radius 9 padding 0 10px 13px, grid auto-fit min 150 gap 10; value `{season year}-{MM-DD}` or empty             | P:1012-1014, P:14438 | pending |     |                                                                                                              |
| I-7  | A changed date saves its MM-DD at once (no save button): toast «Yığım pəncərəsi yeniləndi», the row shows «01.09–08.10» and its state follows                                                                                       | P:7296-7300          | pending |     | live S4, S6                                                                                                  |
| I-8  | The same date again saves nothing                                                                                                                                                                                                   | P:7298               | pending |     |                                                                                                              |
| I-9  | One side cleared: the window is not a window, the row «— təyin edin», state «● davam edir», no warning; both cleared: removed                                                                                                       | P:7294, P:7297       | pending |     | live S7, S8                                                                                                  |
| I-10 | A window over new year («01.12–31.01») is valid                                                                                                                                                                                     | P:7295               | pending |     | live S9b                                                                                                     |
| I-11 | Note «Pəncərə hər il təkrarlanır (yalnız ay-gün), bu bağ üçündür. Dəyişikliklər auditə düşür.» 11.5px #64748b line 1.5                                                                                                              | P:1016               | pending |     |                                                                                                              |
| I-12 | «Maya izahatına bax ›» text button 12.5px / 600 #16a34a min-height 44: closes the modal, opens Maliyyə › Maya with Xərc-izahat on that sort (kvartal, type and search cleared)                                                      | P:1018, P:14486      | pending |     | the app Maya tab takes the variety from the URL                                                              |
| I-13 | «Bağla» outline #e2e8f0 radius 9 padding 0 16, 13.5px / 600 #334155: closes                                                                                                                                                         | P:1020               | pending |     |                                                                                                              |
| I-14 | «Yığım bitdi» (not done) / «Geri al» (done), Sahib only, #16a34a white 13.5px / 700: toggles the mark of the open season (today), toast «Yadda saxlanıldı», the modal stays, the row shows «✓ bitdi · 07.11.2026» / its state again | P:1021, P:7328-7331  | pending |     | live S10, S11; map §2 said «no toast»: the prototype's generic «Yadda saxlanıldı» shows (persistUser P:7572) |
| I-15 | A role that cannot write: no «Yığım bitdi»; window dates save nothing                                                                                                                                                               | P:1021, P:7296       | pending |     | Q56 / OQ-35 default: disabled inputs                                                                         |
| I-16 | Escape and a click outside close the modal (prototype: neither)                                                                                                                                                                     | P:1008               | pending |     | OQ-18 / OQ-24                                                                                                |
| I-17 | The modal closes when its row is gone (season closed, sort removed)                                                                                                                                                                 | P:14484              | pending |     |                                                                                                              |
| I-18 | Phone 390: card 358 wide, the two dates side by side or stacked by the grid                                                                                                                                                         | P:1012               | pending |     |                                                                                                              |

## Behaviour table

Prototype results from `sort.mjs proto 1280` (owner data «Quba Bağı · Alma», Sahib; qa-baxis@qa.az for I-15).

| row          | input / action                   | prototype result                                                                       | P:line          | test |
| ------------ | -------------------------------- | -------------------------------------------------------------------------------------- | --------------- | ---- |
| for I-1..I-4 | click the Fuji row               | modal «Alma · Fuji», «5 kq · 1 143 ₼ · maya 228,5193 ₼/kq»                             | P:14445, P:1010 |      |
| for I-4      | Golden (carry out), Gala (no kg) | «… · −415 ₼ növbəti sezona · maya 86,1494 ₼/kq»; «0 kq · 100 ₼ · maya —»               | P:14482         |      |
| for I-5      | Fuji: window ended + 1 out       | «1 yığım pəncərədən kənar · pəncərə bitib»                                             | P:1011          |      |
| for I-6      | open                             | inputs 2026-09-25 / 2026-10-08                                                         | P:14438         |      |
| for I-7      | from 2026-09-01                  | toast «Yığım pəncərəsi yeniləndi», row «01.09–08.10»                                   | P:7296-7300     |      |
| for I-8      | the same from again              | nothing saved                                                                          | P:7298          |      |
| for I-7, I-5 | to 2026-11-30                    | row «01.09–30.11», state «! 1 yığım pəncərədən kənar», warning without «pəncərə bitib» | P:7295          |      |
| for I-9      | to empty; then from empty        | row «— təyin edin», «● davam edir», no warning                                         | P:7294          |      |
| for I-10     | from 2026-12-01, to 2026-01-31   | row «01.12–31.01»                                                                      | P:7295          |      |
| for I-14     | «Yığım bitdi»; «Geri al»         | toast «Yadda saxlanıldı», button «Geri al», row «✓ bitdi · today»; back                | P:7328-7331     |      |
| for I-13     | «Bağla»                          | closed                                                                                 | P:1020          |      |
| for I-16     | Escape; click outside            | (prototype stays) app closes                                                           | P:1008          |      |
| for I-15     | viewer: type dates               | prototype: field keeps the typed date, nothing saved, no toast; app: disabled          | P:7296          |      |
| for I-12     | «Maya izahatına bax ›»           | Maliyyə › Maya, Xərc-izahat on Fuji                                                    | P:14486         |      |
