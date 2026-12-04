# Inventory: agronomy - recommendation cards: chips, meta, structured lines, late line, text, linked work, fact, result, evaluation block, buttons, closed line, order (group AG, slice AG2)

Status: draft (built 2026-12-04, group AG; group gate `docs/inventory/gates/ag-group.md` round 1 fixes `60755611`, round 2 closed in `ag-group.closeout.md` with R2-1 / R2-2 fixed; G-9 = Q688 for the owner)
Scope: group AG, AG2: one recommendation card and the list order. The card's buttons are listed here (who sees them,
look); what they do is AG4 / AG5 («Görülüb» modal), AG6 («İş qeydinə çevir», «Təsirli oldu», «Təkrar lazımdır»). The
list read, counts and rights helpers are AG1; search and the feed AG3.
Prototype: P:2254-2297 (markup), P:11822-11870 (logic: AQ number, derived status, late, days, fact, evaluation due,
order, card).
Map: `wiki/prototype/Agronomy Logic.md` §3, §4, §5 «Order», §5 «Card» (commit `80801778`).
Gate: docs/inventory/gates/ag-group.md
API: backend head `cdf45683`: the row `models/agro-task/agro-task-response.dto.ts:9-39` (`id, createdAt, updatedAt,
farmId, parcelId|null, text, priority NORMAL / IMPORTANT / URGENT, status OPEN / DONE, taskDate, authorName|null,
doneByName|null, doneAt|null, doneNote|null`); list order `repos/agro-task.repo.ts:51-58`; done `controllers/agro-task.
controller.ts:56-74` (200, 409 `STALE_UPDATE` once closed); rights as AG1 (rbac-matrix :142-382). The backend has no
`docNo`, `target`, materials, method, due date, sorts, link to field work, fact or evaluation (map §12; POST with them
422 «property … should not exist», `scripts/parity/ag/out/ag0-backend.txt:20`). Work entries
`GET /v1/work-entries` (`src/modules/field-work/models/work-entry/work-entry-response.dto.ts`: `docNo` :207, `status`
:245 PENDING / COMPLETED / PARTIAL / CANCELLED).
Live: `scripts/parity/ag/ag2-agronomy-cards-proto.mjs` (out `scripts/parity/ag/out/ag2-agronomy-cards-proto-1280.txt`,
`-390.txt`, 2026-12-03, owner export, prototype day 03.12.2026). Tags: `O` owner data as it is (Sahib, «Bütün bağlar»,
10 cards); `I` states the owner data lacks, injected into the throw-away browser copy only: AQ-003 + a «gözləyir» line
Sİ-901 (→ «iş qeydində»), AQ-004 + a «tamamlandı» line Sİ-902 of today with `agDiff` (→ executed, 0 days), AQ-005 + a
«ləğv» line Sİ-903 and priority `xyz`, AQ-006 + a «yarımçıq» line Sİ-904 of 20.10.2026, AQ-007 evaluated «təkrar
lazımdır» → AQ-099, AQ-008 a second preparation, AQ-010 empty target and a null dose; `A` qa-aqronom. Map run
`ag0-agronomy-proto-1280-read.txt`.
App today: none (no `src/features/agronomy`). Reusable: `formatDate` / `formatDateTime` (`src/shared/lib/format.ts:116`,
`:133`), `Button`, `ConfirmDialog` (memory rule «confirm destructive actions»), parcel labels from
`useAllParcelsQuery` (`src/features/land/api/useLandQueries.ts:71`), material names from the registry catalogue.
Owner answers used: none yet; map Q1 (structured fields), Q2 (AQ-№), Q5 (evaluation) are cited with default a.

Element rows: 46. Planned ending: built 28, api-need 17 (AG2-1, AG2-7, AG2-11, AG2-14 .. AG2-17, AG2-19 .. AG2-21,
AG2-26 .. AG2-30, AG2-33, AG2-34), n-a 1 (AG2-4).

## Card frame and line 1

| id    | element                                                                                                                                                                                          | prototype (map / P)      | prototype live (2026-12-03)                                                                                                           | backend source                         | plan                                                                                                                                     | ending   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AG2-1 | AQ number «AQ-nnn», 12px 700 tnum; one series for the organisation, not per orchard                                                                                                              | §3, P:11825-11827        | O AQ-001 .. AQ-010 over two orchards; map live: next save AQ-011                                                                      | none (vault 3.11.2 «Sənəd № YOXDUR»)   | `docNo` from the backend (mock extension); map Q2 default a; while missing on the real backend: no number shown (never a client counter) | api-need |
| AG2-2 | Card: white, border 1px `#e2e8f0` (`#fde68a` when late), radius 12, padding 13px 15px, column, gap 7; list gap 10                                                                                | §5 card, P:11859, P:2254 | O/I card border `rgb(226,232,240)`, AQ-008 `rgb(253,230,138)`, r 12px, pad 13px 15px, gap 7px; list gap 10px                          | -                                      | `rounded-xl border bg-white px-[15px] py-[13px] flex flex-col gap-[7px]`, `border-amber-200` when `isLate`                               | built    |
| AG2-3 | Opacity .7 for executed and closed cards                                                                                                                                                         | P:11859                  | O AQ-006, AQ-001, AQ-002 opacity 0.7; I AQ-004 0.7                                                                                    | -                                      | `opacity-70` for state EXECUTED / DONE                                                                                                   | built    |
| AG2-4 | Unknown priority (not təcili / vacib / adi): its raw word in «adi» colours                                                                                                                       | P:11822                  | I AQ-005 `xyz`: chip «xyz», `rgb(71,85,105)` on `rgb(248,250,252)`                                                                    | enum NORMAL / IMPORTANT / URGENT       | n-a: the backend enum makes it unreachable (422 on create, live :18)                                                                     | n-a      |
| AG2-5 | Priority chip: padding 2px 9px, radius 6, 10.5px 700, border 1px; «təcili» `#dc2626` / `#fef2f2` / `#fecaca`, «vacib» `#b45309` / `#fffbeb` / `#fde68a`, «adi» `#475569` / `#f8fafc` / `#e2e8f0` | §5 card, P:11854         | O chips with these exact rgb values (ag2 1280 and 390)                                                                                | `priority` URGENT / IMPORTANT / NORMAL | chip map priority → key `agronomy.priority.{URGENT,IMPORTANT,NORMAL}` (az «təcili», «vacib», «adi»; en «urgent», «important», «normal»)  | built    |
| AG2-6 | Status chip: no border, same padding / size; «açıq» `#475569` / `#f1f5f9`, «iş qeydində» `#1d4ed8` / `#eff6ff`, «icra olunub» and «görülüb» `#15803d` / `#f0fdf4`                                | §4, P:11833, P:11855     | O «açıq», «icra olunub», «görülüb»; I AQ-003 «iş qeydində» `rgb(29,78,216)` on `rgb(239,246,255)`                                     | `status` OPEN / DONE                   | keys `agronomy.state.{OPEN,IN_WORK,EXECUTED,DONE}`                                                                                       | built    |
| AG2-7 | State rule: not open in storage → «görülüb»; else a completed / partial linked line → «icra olunub»; another non-cancelled line → «iş qeydində»; none → «açıq»                                   | §4, P:11829              | I AQ-003 (gözləyir) iş qeydində; AQ-004 (tamamlandı) icra olunub; AQ-005 (only ləğv) açıq; AQ-006 (tamamlandı + yarımçıq) icra olunub | `status` only                          | the backend's `state` (AG1-29); the card never derives it                                                                                | api-need |
| AG2-8 | Line 1: flex, wrap, align centre, gap 8: number, priority chip, status chip, meta                                                                                                                | P:2257-2261              | O line 1 one row at 1280; 390: meta wraps under the chips (line 1 55 high)                                                            | -                                      | `flex flex-wrap items-center gap-2`                                                                                                      | built    |

## Meta line

| id     | element                                                                                  | prototype (map / P)      | prototype live (2026-12-03)                                                                                             | backend source                        | plan                                                                                                                                                                      | ending   |
| ------ | ---------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AG2-9  | Meta «{date} · {where} · yazdı: {author or —}», 11.5px `#64748b` tnum                    | §5 card, P:2261, P:11853 | O «21.10.2026 · QA-SEZON · Gilas bağı · 1-ci kvartal · QA-S Regina · yazdı: Elçin Şəfa»; 11.5px `rgb(100,116,139)` tnum | `taskDate`, `authorName`              | `formatDate(taskDate)`; key `agronomy.meta.author` «yazdı: {{name}}»; «—» when `authorName` is null                                                                       | built    |
| AG2-10 | Where: orchard label, then « · {product} bağı · {kvartal}» when the record has a kvartal | P:11834                  | O whole-orchard record «07.07.2026 · Quba Bağı · yazdı: Zaur Əliyev»; with kvartal as above                             | `farmId`, `parcelId`                  | orchard name from the scope list; product and kvartal label from the parcel (`useAllParcelsQuery`); the orchard name shows also on a one-orchard screen, as the prototype | built    |
| AG2-11 | Sorts « · {sorts joined ', '}»                                                           | P:11834                  | O «· QA-S Regina»                                                                                                       | none                                  | `varietyIds` + names (mock extension, map Q1 default a)                                                                                                                   | api-need |
| AG2-12 | Date format DD.MM.YYYY; the date is the day the recommendation was written               | P:11853                  | O dates 07.07.2026 .. 21.10.2026                                                                                        | `taskDate` (the farm's day at create) | `formatDate`                                                                                                                                                              | built    |
| AG2-13 | 390: meta wraps under the chips                                                          | -                        | ag2 390 line 1 55 high                                                                                                  | -                                     | same wrap                                                                                                                                                                 | built    |

## Structured part (map Q1)

| id     | element                                                                                                                          | prototype (map / P) | prototype live (2026-12-03)                                                                                           | backend source | plan                                                           | ending   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------- | -------- |
| AG2-14 | Shown when the record has a target or a material; target 14px 700 `#0f172a`, «—» when empty                                      | P:2263, P:11849     | O AQ-007 .. AQ-010 targets; I AQ-010 target '' → «—» 14px 700                                                         | none           | `target` (mock extension)                                      | api-need |
| AG2-15 | «Preparat: {name}[ {dose} {unit}] + …»; dose only when > 0; two preparations joined « + »                                        | P:2265, P:11849     | O «QA-S Fungisid Kaptan 250 q/100L»; I AQ-008 «… + QA-S Herbisid Raundap 3 kq/ha»; I AQ-010 null dose → the name only | none           | `materials[{name, dose, unit}]`; number via `formatNumber`     | api-need |
| AG2-16 | «Üsul: {method or —}»                                                                                                            | P:2266              | O «Üsul: çiləmə»                                                                                                      | none           | `method` SPRAY / FERTIGATION / ROOT → keys `agronomy.method.*` | api-need |
| AG2-17 | «Son tarix: {due or —}»                                                                                                          | P:2267              | O «Son tarix: 28.10.2026»                                                                                             | none           | `dueDate`                                                      | api-need |
| AG2-18 | Look: wrap row gap 4px 16px, 12.5px `#334155` lh 1.5; labels 600 `#64748b`                                                       | P:2264              | O row 12.5px `rgb(51,65,85)` lh 18.75px gap 4px 16px; label b 600 `rgb(100,116,139)`                                  | -              | `flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] leading-normal`  | built    |
| AG2-19 | Late line «Gecikib {N} gün — son tarix {due} idi», 12px 600 `#92400e` on `#fffbeb`, border `#fde68a`, radius 8, padding 6px 10px | P:2271, P:11852     | O AQ-008 «Gecikib 36 gün — son tarix 28.10.2026 idi», look exact                                                      | none           | `isLate`, `lateDays` (AG1-19); key `agronomy.lateLine`         | api-need |
| AG2-20 | Day count: noon-to-noon difference (no off-by-one on DST)                                                                        | P:11830             | 28.10 → 03.12 = 36                                                                                                    | none           | backend `lateDays`; mock counts calendar days                  | api-need |
| AG2-21 | Executed recommendations are never late (no late line, plain border) even with a past due                                        | P:11831             | O AQ-006 exec, no late line                                                                                           | none           | backend `isLate` false for EXECUTED / DONE                     | api-need |

## Text

| id     | element                                                                        | prototype (map / P) | prototype live (2026-12-03)                               | backend source               | plan                                                                       | ending |
| ------ | ------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------- | ------ |
| AG2-22 | Text-only record: the text is the main line, 13.5px 500 `#0f172a`, lh 1.55     | P:2272              | O AQ-001 .. AQ-006 13.5px / 500 lh 20.925px               | `text`                       | `text-[13.5px] font-medium leading-[1.55]`                                 | built  |
| AG2-23 | Structured record with text: 12.5px `#475569` lh 1.5 under the structured part | P:2273              | O AQ-008 text 12.5px `rgb(71,85,105)` lh 18.75px          | `text`                       | second style when structured                                               | built  |
| AG2-24 | Structured record without text: no text line                                   | P:2273              | O AQ-009 no text line                                     | `text` required 5..200 today | shown only when `text` is non-empty (map Q4 default a, text optional: AG4) | built  |
| AG2-25 | Long text wraps; no clamp                                                      | -                   | not measured (owner texts are short; no clamp style seen) | ≤ 200 chars                  | `break-words`                                                              | built  |

## Linked work, fact, result (AN-75)

| id     | element                                                                                                                                                                      | prototype (map / P)            | prototype live (2026-12-03)                                                                                                                                         | backend source                  | plan                                                                                                                                        | ending   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AG2-26 | Linked line: «İş qeydində: » or, when executed, «✓ icra olunub — », then «{Sİ-№} · {date} · {status}» per line joined « · »; 12px 600 `#0369a1` tnum                         | P:2274, P:11856                | I AQ-003 «İş qeydində: Sİ-901 · 03.12.2026 · gözləyir»; I AQ-006 «✓ icra olunub — Sİ-904 · 20.10.2026 · yarımçıq · Sİ-073 · 17.10.2026 · tamamlandı»                | none (no link both ways, AN-75) | `links[{workEntryId, docNo, workDate, status}]`; status words from the field-work keys (`gözləyir`, `tamamlandı`, `yarımçıq`); `formatDate` | api-need |
| AG2-27 | Cancelled linked lines are left out (and do not make the card «iş qeydində»)                                                                                                 | P:11828                        | I AQ-005 with only a «ləğv» line: «açıq», no linked line                                                                                                            | none                            | backend `links` without CANCELLED                                                                                                           | api-need |
| AG2-28 | Fact «Fakt: {Sİ-№}: {material} {used} {unit}[ → {actual} {unit} ({±pct}%)] + …» or «material sərfi yazılmayıb», « · fərq səbəbi: …», « · doza səbəbi: …»; lines joined « · » | P:2275, P:11840-11842, P:11866 | map live «Fakt: Sİ-087: QA-S Gübrə NPK 15-15-15 50 kq → 10.64 kq/ha (-96%) · doza səbəbi: …»; I AQ-004 «Fakt: Sİ-902: … · fərq səbəbi: inj fərq»                    | none                            | `fact[]` from the backend (used, actual dose, deviation % are backend figures; the front formats them)                                      | api-need |
| AG2-29 | Fact look: 12px `#334155` on `#f8fafc`, radius 8, padding 6px 10px, lh 1.5, tnum                                                                                             | P:2275                         | I 12px `rgb(51,65,85)` on `rgb(248,250,252)`, r 8px, pad 6px 10px, lh 18px tnum                                                                                     | -                               | as measured (built with AG2-28)                                                                                                             | api-need |
| AG2-30 | Result «Nəticə: {res}[ → {repeat AQ}] — {who} · {when}», 12px 700; `#15803d` for «təsirli oldu», `#b45309` for «təkrar lazımdır»                                             | P:2276, P:11869                | map live «Nəticə: təsirli oldu — Elçin Şəfa · 21.10.2026 18:35» green; I AQ-007 «Nəticə: təkrar lazımdır → AQ-099 — Inj Aqronom · 22.10.2026 09:00» `rgb(180,83,9)` | none (map Q5)                   | `evaluation {result EFFECTIVE / REPEAT, byName, at, repeatDocNo}`; keys `agronomy.result.*`; `formatDateTime`                               | api-need |

## Evaluation block and buttons

| id     | element                                                                                                                                                                                                                                                                  | prototype (map / P)               | prototype live (2026-12-03)                                                                                 | backend source                           | plan                                                                                                                                                               | ending   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| AG2-31 | Evaluation block when executed, not evaluated, and the role evaluates (AG1-8): column gap 7                                                                                                                                                                              | P:2277, P:11867                   | O AQ-009 (Sahib, qa-aqronom); I AQ-004 executed today: buttons shown                                        | -                                        | shown on `state` EXECUTED ∧ no `evaluation` ∧ `canEvaluate`                                                                                                        | built    |
| AG2-32 | Due line «İcradan {N} gün keçib — nəticəni qiymətləndirin» 12px 600 `#92400e`, only when N ≥ 5 days from the latest completed / partial line                                                                                                                             | P:2278, P:11838-11839             | I AQ-004 (0 days): no due line, buttons shown; I AQ-006 counts from Sİ-904 20.10 → «İcradan 44 gün keçib …» | none                                     | `evaluationDueDays` (backend; 0 = no line)                                                                                                                         | built    |
| AG2-33 | Source of the due days                                                                                                                                                                                                                                                   | §4, P:11839                       | -                                                                                                           | none                                     | api-need (to file): `evaluationDueDays` on the row; the mock counts from the latest COMPLETED / PARTIAL link                                                       | api-need |
| AG2-34 | «Təsirli oldu» (`#bbf7d0` / `#f0fdf4` / `#15803d`) and «Təkrar lazımdır» (`#fde68a` / `#fffbeb` / `#92400e`): min-height 44, radius 8, padding 0 14, 12.5px 700, gap 8, no icon                                                                                          | P:2279-2284                       | O 98×44 and 122×44, 12.5px / 700, r 8px, pad 0 14px, no svg                                                 | none (map Q5)                            | `Button` variants; action AG6                                                                                                                                      | api-need |
| AG2-35 | Execution buttons when open or in work and `agCanExec`: «İş qeydinə çevir» only when open (`clipboard-list` 14, `#bbf7d0` / `#f0fdf4` / `#15803d` 700), «Görülüb» (`check` 14, `#e2e8f0` / `#fff` / `#334155` 600); min-height 44, radius 8, padding 0 14, 12.5px, gap 8 | P:2286-2293, P:11857              | O 146×44 (svg clipboard-list 14) and 98×44 (svg check 14); I AQ-003 (iş qeydində): only «Görülüb»           | done `POST …/done` (EXECUTION UPDATE)    | as measured; «İş qeydinə çevir» action AG6, «Görülüb» AG5                                                                                                          | built    |
| AG2-36 | An executed recommendation has no «Görülüb» (it stays open in storage for ever)                                                                                                                                                                                          | P:11857                           | O AQ-006, AQ-002 no execution buttons                                                                       | backend still allows done on an OPEN row | hidden on EXECUTED (prototype rule); the backend accepting it is not a UI path                                                                                     | built    |
| AG2-37 | Aqronom: no execution buttons; evaluation buttons yes                                                                                                                                                                                                                    | §1                                | A qa-aqronom: only AQ-009 «Təsirli oldu, Təkrar lazımdır»; no other button on any card                      | AGRONOMIST EXECUTION NONE (live :26 403) | `canExecute` false for AGRONOMIST                                                                                                                                  | built    |
| AG2-38 | Viewer / read-only: no buttons on any card                                                                                                                                                                                                                               | §1                                | ag0 R qa-baxis: no card button                                                                              | VIEWER READ_ONLY                         | as AG1-9                                                                                                                                                           | built    |
| AG2-39 | Menecer: execution buttons, no evaluation buttons                                                                                                                                                                                                                        | n-a (no Menecer in the prototype) | -                                                                                                           | MANAGER EXECUTION READ + UPDATE (:240)   | `canExecute` true, `canEvaluate` false                                                                                                                             | built    |
| AG2-40 | «Bütün bağlar»: each card's buttons follow that card's orchard rights                                                                                                                                                                                                    | P:11857 (`_cwCur` per orchard)    | O Sahib: buttons on both orchards                                                                           | rights per farm                          | gate AG G-1: no card write under «Bütün bağlar» (OQ-2 c, as owner Q397 b); on a picked orchard `canExecute(card.farmId)` (AG1-7); ag6 T2b, live `r1fix-mock-*.txt` | built    |

## Closed line, order, no other actions

| id     | element                                                                                              | prototype (map / P)  | prototype live (2026-12-03)                                                                           | backend source                                 | plan                                                                                                                                                                                                     | ending |
| ------ | ---------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AG2-41 | Closed line «✓ görülüb — {doneBy} · {doneWhen}[ · {note}]» 11.5px 600 `#15803d`                      | P:2294-2296, P:11858 | O AQ-001 «✓ görülüb — Elçin Şəfa · 07.07.2026 16:08 · Hell oldu», 11.5px / 600 `rgb(21,128,61)`       | `doneByName`, `doneAt`, `doneNote`             | `formatDateTime(doneAt)`; note part only when `doneNote` is not null                                                                                                                                     | built  |
| AG2-42 | Order: rank late, then other open / in work, then executed and closed; inside a rank date descending | §5 order, P:11848    | O Quba AQ-003, AQ-004, AQ-005, AQ-006, AQ-001, AQ-002; QA-SEZON AQ-008 (late), AQ-007, AQ-009, AQ-010 | `repo:51-58` status ASC, `task_date` DESC only | backend order is status, then date: executed rows stay among the open; api-need folded into `state` (AG1-29): the list sorted by `isLate` desc, state rank, `taskDate` desc on the backend; mock does it | built  |
| AG2-43 | Equal dates: undefined in the prototype (comparator −1 both ways)                                    | §5 order             | map live: AQ-011 above AQ-012 on the same day                                                         | `created_at` DESC, id DESC                     | backend tie-break (newest written first)                                                                                                                                                                 | built  |
| AG2-44 | «Bütün bağlar»: one merged list in the same order across orchards                                    | P:11848              | O AQ-008 (QA-SEZON, late) first, then the open rows of both orchards by date                          | per farm read (AG1-24)                         | merge the per-farm pages and apply the same sort keys the backend uses (sort only, no figure)                                                                                                            | built  |
| AG2-45 | No click on the card, no edit, no delete                                                             | P:2256               | O cards have no pointer / handler; only the buttons                                                   | no PATCH / DELETE route                        | plain `article`                                                                                                                                                                                          | built  |
| AG2-46 | 1280 / 390: cards full view width (984 / 362), buttons keep their width (not stretched)              | -                    | O 1280 984 wide; 390 cards 362 wide at x 14, buttons 146×44 / 98×44 and 98×44 / 122×44 (ag2 390)      | -                                              | same                                                                                                                                                                                                     | built  |

## Behaviour table

| row   | input / action                                        | prototype result                                                         | P:line / live         | app plan (test)                                      |
| ----- | ----------------------------------------------------- | ------------------------------------------------------------------------ | --------------------- | ---------------------------------------------------- |
| B2-1  | open recommendation, Sahib                            | chips adi / açıq, «İş qeydinə çevir» + «Görülüb»                         | O AQ-003              | both buttons (T1)                                    |
| B2-2  | recommendation with a pending work line               | «iş qeydində», linked line, only «Görülüb»                               | I AQ-003              | state IN_WORK from the mock link (T2)                |
| B2-3  | linked line cancelled only                            | stays «açıq», no linked line                                             | I AQ-005              | link excluded (T2)                                   |
| B2-4  | completed line today                                  | «icra olunub», opacity .7, evaluation buttons, no due line, no «Görülüb» | I AQ-004              | EXECUTED, `evaluationDueDays` 0 (T3)                 |
| B2-5  | completed line 44 days ago, partial and completed     | due line «İcradan 44 gün keçib …», both lines in the linked line         | I AQ-006              | due from the latest line (T3)                        |
| B2-6  | evaluated «təkrar lazımdır» with a repeat             | amber result with «→ AQ-099», no buttons                                 | I AQ-007              | result colours (T4)                                  |
| B2-7  | evaluated «təsirli oldu»                              | green result                                                             | map live AQ-009 after | (T4)                                                 |
| B2-8  | due yesterday / today / tomorrow, open                | late 1 day / not late / not late                                         | P:11831               | mock `isLate`, `lateDays` (mock unit test)           |
| B2-9  | due past, executed                                    | not late, no late line                                                   | O AQ-006              | (T3)                                                 |
| B2-10 | closed with a note; closed without                    | «✓ görülüb — … · Hell oldu»; without the note part                       | O AQ-001              | (T5)                                                 |
| B2-11 | structured, empty target, null dose, two preparations | «—», the name only, « + » join                                           | I AQ-010, AQ-008      | (T6)                                                 |
| B2-12 | text-only, whole orchard (no kvartal)                 | main text line, meta «date · orchard · yazdı: …»                         | O AQ-001              | (T6)                                                 |
| B2-13 | author null                                           | «yazdı: —»                                                               | P:11853               | (T6)                                                 |
| B2-14 | Aqronom / Viewer / Menecer                            | evaluation only / nothing / n-a                                          | A, ag0 R              | (T7)                                                 |
| B2-15 | «Bütün bağlar» with a late card in the second orchard | late card first over both orchards                                       | O                     | merged sort (T8)                                     |
| B2-16 | equal dates                                           | undefined                                                                | map live              | newest `createdAt` first (T8)                        |
| B2-17 | «Görülüb» double click; done on a closed row (409)    | modal (AG5)                                                              | -                     | AG5 owns it (busy button, 409 message, list refetch) |
| B2-18 | 390                                                   | meta wraps under chips, buttons not stretched                            | ag2 390               | live app run                                         |
| B2-19 | Tab through a card                                    | buttons in DOM order; the card itself is not focusable                   | ag1 T                 | (AG1 T9)                                             |
| B2-20 | many rows (25 on f4)                                  | all listed, gap 10                                                       | -                     | (AG1 T8)                                             |

## Tests to write first (`src/test/ag2AgronomyCards.test.tsx`, red before the code)

1. T1 «B2-1: an open card shows number, chips, meta and both execution buttons for the Sahib» (AG2-1, AG2-5, AG2-6,
   AG2-9, AG2-35)
2. T2 «B2-2, B2-3: a pending link makes «iş qeydində» with the linked line and only «Görülüb»; a cancelled link is
   left out» (AG2-7, AG2-26, AG2-27)
3. T3 «B2-4, B2-5, B2-9: an executed card is dimmed, has no «Görülüb», no late line, evaluation buttons, and the due
   line only from 5 days» (AG2-3, AG2-21, AG2-31 .. AG2-34, AG2-36)
4. T4 «B2-6, B2-7: the result line in green / amber with the repeat number» (AG2-30)
5. T5 «B2-10: the closed line with and without the note» (AG2-41)
6. T6 «B2-11 .. B2-13: structured line with «—», name-only dose, « + » join; text-only main line; «yazdı: —»» (AG2-10,
   AG2-14 .. AG2-18, AG2-22 .. AG2-24)
7. T7 «B2-14: Aqronom sees only evaluation buttons, Viewer none, Menecer execution only» (AG2-37 .. AG2-39)
8. T8 «B2-15, B2-16: late first, then open, then executed / closed, date desc, tie newest written; merged across
   orchards» (AG2-42 .. AG2-44)
9. T9 «late line and late border» (AG2-2, AG2-19)

## MSW mock

The shared spec is in AG1 («MSW mock the build needs»). AG2 needs from its seed on `f1`: one row in each state (open,
in work via a PENDING link, executed < 5 days, executed ≥ 5 days with a PARTIAL and a COMPLETED link, evaluated
EFFECTIVE, evaluated REPEAT with `repeatDocNo`, DONE with and without `doneNote`), one late open row, one with two
materials and one with a null dose, one whole-orchard text-only row, one with `authorName` null, and one CANCELLED link.
`fact` comes from the linked work entries' material lines (`db.workEntries`), the deviation % from the mock's own
work-entry derivation (never a card formula).

## New questions

None. The open points are the map's Q1 (structured fields), Q2 (AQ-№), Q5 (evaluation), all default a.

## API needs to file

- AN-75 extended: `links` (non-cancelled work entries per recommendation, with `docNo`, `workDate`, `status`) and `fact`
  (used, actual dose, deviation %, difference / dose reasons) on the agro-task row (AG2-26 .. AG2-29).
- `state`, `isLate`, `lateDays` (AG2-7, AG2-19 .. AG2-21; with AG1-29).
- `evaluationDueDays` and `evaluation {result, byName, at, repeatDocNo}` with its route (AG2-30 .. AG2-34; map Q5).
- Structured fields `docNo`, `target`, `materials`, `method`, `dueDate`, `varietyIds` (AG2-1, AG2-11, AG2-14 .. AG2-17;
  map Q1, Q2).
- List order by late, state rank, then `taskDate` (AG2-42): today executed rows sort among the open ones.

## Build result (2026-12-04)

Endings as planned: built 28, api-need 17, n-a 1. Code: `src/features/agronomy/components/AgronomyCard.tsx` (the card),
`AgronomyView.tsx` (the list, gap 10), `api/agronomyApi.ts` (`byCardOrder`), `permissions.ts` (`canExecute`,
`canEvaluate` per orchard), `schemas.ts` (the optional mock-only keys), `az.json` / `en.json` `agronomy.priority`,
`.state`, `.method`, `.doseUnit`, `.result`, `.card.*`. Tests: `src/test/ag2AgronomyCards.test.tsx` T1 .. T9 (T7 three
roles) and `src/test/ag2AgroTasksMock.test.ts` M1 .. M4; 14 of 15 seen red first (`scripts/parity/ag/out/ag2-red.txt`;
the Viewer case of T7 passed before the code: no button existed yet), then green with AG1's 17 and `fieldWork.test.tsx`;
full vitest after the shared mock change `scripts/parity/ag/out/ag2-full-vitest.txt`. Live:
`scripts/parity/ag/ag2-agronomy-cards-app.mjs`, outputs `ag2-agronomy-cards-app-all-1280.txt`, `-all-390.txt` (mock:
O seed, I injected states, A roles) and `-backend.txt` (real backend, one Sahib login, «Demo Bağı», 1280 then 390).

Per row:

- AG2-1: mock «AQ-001» .. 49×15 12px/700 tnum (prototype 49×15); real backend «—» (owner Q687 a, BR-129; the prompt's
  Q687 rule «—» instead of the planned «no number»).
- AG2-2, AG2-3, AG2-8, AG2-13, AG2-46: live card 984 wide, border `rgb(226,232,240)` / late `rgb(253,230,138)`, r 12, pad
  13px 15px, gap 7, opacity 0.7 for executed and closed, list gap 10; 390 cards 362 at x 14, line 1 55 high (prototype
  the same); T3, T5, T9.
- AG2-5, AG2-6: chips 10.5px/700 pad 2px 9px r 6, priority 45×19 with border, status 40×17 without, the exact rgb values
  of the inventory; T1 .. T5.
- AG2-7: the row's `state` (mock BR-128); the real backend's rows show their `status` chip («açıq», «görülüb»); T1, T2.
- AG2-9, AG2-10, AG2-12: meta 11.5px `rgb(100,116,139)` tnum, «{date} · {orchard}[ · {product} bağı · {kvartal}][ ·
  {sorts}] · yazdı: {name}», live on the real backend «03.12.2026 · Demo Bağı · Alma bağı · 1-ci kvartal · yazdı:
  Aqronom»; T1, T6.
- AG2-11, AG2-14 .. AG2-17: mock `target`, `materials`, `method`, `varieties`, `dueDate` (BR-129); target 14px/700 17 high,
  row 12.5px `rgb(51,65,85)` lh 18.75 gap 4px 16px, label 600 `rgb(100,116,139)` (prototype the same); T6.
- AG2-18: built with AG2-14 (look as measured).
- AG2-19 .. AG2-21: mock `isLate` / `lateDays` (BR-127); late line 952×29 12px/600 (prototype 952×29); executed rows past
  due show none (AQ-005 due 25.10); T3, T9.
- AG2-22 .. AG2-25: text 13.5px/500 lh 20.925 (text-only), 12.5px `rgb(71,85,105)` lh 18.75 under a structured part, none
  when empty; T6.
- AG2-26, AG2-27: mock `links` without cancelled entries (AQ-001 names the cancelled Sİ-006: not shown, still «iş
  qeydində»); 12px/600 `rgb(3,105,161)`; status words from `fieldWork.status`; T2, T3, M1.
- AG2-28, AG2-29: mock `fact` (BR-132, AN-360) from the linked entries' material lines and dose check; «Fakt: Sİ-019: Topaz
  100 EC 1 L → 400 ml/100L (+900%) · doza səbəbi: …»; look 12px `rgb(51,65,85)` on `rgb(248,250,252)` r 8 pad 6px 10px
  lh 18; T3, M2.
- AG2-30: mock `evaluation` (BR-131); green `rgb(21,128,61)` / amber `rgb(180,83,9)` with «→ AQ-008»; T4, M3.
- AG2-31 .. AG2-34: mock `evaluationDueDays` (BR-133, AN-361): AQ-005 «İcradan 42 gün keçib …» on the day of the run,
  the injected AQ-003 executed today shows the buttons without the line; buttons 98×44 / 122×44 12.5px/700 r 8 pad 0 14
  (prototype the same); T3, M3.
- AG2-35 .. AG2-40: «İş qeydinə çevir» 146×44 (`clipboard-list`) and «Görülüb» 98×44 (`check`), gap 6 (prototype the same);
  live Aqronom only AQ-005 evaluation, Viewer none, Menecer execution only, `teskilat@` buttons on both orchards; the
  buttons do nothing yet (AG5, AG6); T1, T2, T7.
- AG2-41: «✓ görülüb — Elçin Şəfa · 30.10.2026 14:00 · Görüldü» 11.5px/600 15 high; without the note part when null;
  real backend «✓ görülüb — Menecer · 03.12.2026 21:02 · …»; T5.
- AG2-42 .. AG2-44: the app sorts the merged list (`byCardOrder`: late, state else status, `taskDate`, `createdAt`, id);
  the mock keeps the real backend's order (status, day) so the page reads like the real one; BR-134 / AN-362; live O order
  AQ-004 (late), AQ-002, AQ-003, AQ-008, AQ-001, then AQ-009, AQ-010 (closed), AQ-007, AQ-006, AQ-005 (executed); T8.
- AG2-45: `li` without a handler; only the buttons take focus.
- AG2-4: n-a.

Mock (shared, AG1 .. AG6): `src/mocks/agroTasks.ts` record gains `target`, `materials`, `method`, `varieties`,
`evaluation.repeatId`; derivations `linksOf`, `factOf`, `evaluationDueDaysOf`; the f1 seed has every card shape (AQ-001
in work on Sİ-031 + the cancelled Sİ-006, AQ-002 text-only whole orchard, AQ-003 two preparations / no dose / no target,
AQ-004 late, AQ-005 executed 42+ days with Sİ-019's dose check, AQ-006 «təsirli oldu», AQ-007 «təkrar lazımdır» → AQ-008,
AQ-009 / AQ-010 closed with / without a note, AQ-010 without an author). `src/mocks/agronomy.ts` reads `db.agroTasks`
(its own `RECOMMENDATIONS` list is gone); the field-work diff test still names AQ-001 / Topaz. Not in the seed (no recent
completed or partial work entry exists): an executed card under five days and a partial link; the live run injects them
(I), tests serve them.

Differences left: none measured at 1280 / 390 on the elements above. The fact numbers use the app's comma format («2,5»),
the prototype prints the raw number («1.84»).

## Not verified

- A record with `authorName` null live (read from P:11853 only).
- Due today / tomorrow live (rule read from P:11831; only past due AQ-008 seen).
- A «təsirli oldu» result live in this run (seen in the map run after the AQ-006 evaluation, map §9).
