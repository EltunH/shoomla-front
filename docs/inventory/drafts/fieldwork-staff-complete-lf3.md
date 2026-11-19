# Inventory: field-work - staff sheet driver days, staff month modal width and legend, «Tamamla» footer note (group LF, slice LF3, audit FW-15, FW-16, FW-20)

Status: draft
Scope: group LF, slice LF3. Audit FW-15 «Staff month dialog 520 vs 880 px; legend in words vs coloured squares»
(`docs/AUDIT_2026-11-03.md:426`), FW-16 «Staff sheet note drops the driver clause» (`:427`), FW-20 «Complete footer drops
«material sərfi birbaşa anbardan çıxır,»» (`:430`). FW-16 is more than a text: the prototype counts a driver's days and
entries in the staff sheet and the staff modal (P:14533-14540), the app mock counts attendees only
(`src/mocks/attendance.ts:233-243`), so the clause would be false without the count: question Q395.
Not here: the day dialog, the günəmuzd sheet, the tabel export (built: `fieldwork-attendance-*.md`, B20b).
Prototype: P:1290-1305 (staff sheet), P:1337-1360 (staff month modal), CSS P:36-40, P:57-59 (`.agri-modal-card`, the
880 widening), P:4966 (complete footer); logic P:14533-14546 (`_davEnts`, `davStaffRows2`), P:14642-14647.
Map: `wiki/prototype/Field Work Attendance Logic.md` §3 (`:58-75`), §6 (`:121-136`), roles (`:160-170`), Live checks
(`:172-199`); `Field Work Complete Logic.md:198` (footer). P:4966 confirmed in `sources/agri FMS.dc.html` on 2026-11-19;
the other lines through the map.
Gate: docs/inventory/gates/leftovers-lf.md
API: AN-60 (attendance sheet joins: per staff came / worked days, `days[]`, `entries[]`); proposed AN-new-LF-2 (the
driver of a completed entry's machine counts as worked in AN-60, with `isDriver` on the staff row). The driver on the
entry is AN-63 (`src/features/field-work/schemas.ts:341-343`).
Owner answers used: OQ-24 / OQ-18 (owner 2026-11-04: dialogs close on Escape and an outside click,
`docs/inventory/fieldwork-attendance-viewers.md:49`). Open: Q395.
Live: `scripts/parity/s3-lf/out/lf3-proto-1280.txt`, `lf3-proto-1280-complete.txt` (a pending clone Sİ-203 of Sİ-068 in
a temp copy of the owner export: the export has no pending entry), `lf3-proto-390-staff.txt`; app today
`lf-app-today-1280.txt`, `-390.txt` (rows «FW-…»).

Draft convention as LF1. Element rows: 17.

| id   | element                                                                                                                                                                                            | prototype                                                            | status   | ref                                                           | now / plan                                                                                                                                                    |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-1  | Sub line «İşdə-günlər: aylıqlar Tamamladakı iştirak çipindən, sürücülər texnika qeydindəki «sürücü» sahəsindən; «gəlib» günlər davamiyyət qeydindən» 11.5px #94a3b8                                | P:1292; live S                                                       | built    | src/features/field-work/components/AttendanceView.tsx:254     | now without the driver clause (az `fieldWork.attendance.staffNote` `az.json:2429`, en `:2429`); plan: full text in az + en, only with A-3 (Q395)              |
| A-2  | Position «Sürücü» for a driver (`isDriver`), else `position` or «aylıq maaşlı»                                                                                                                     | P:1297; live «Mirzə Hüseynli · Sürücü»                               | api-need | AN-new-LF-2                                                   | now `row.position ?? monthly` (`AttendanceView.tsx:271`); the mock driver «Elnur Məmmədov» (`mocks/fieldWork.ts:219`, `:228`) shows «aylıq maaşlı» (app live) |
| A-3  | «{days} gün işdə»: distinct dates where the person is an attendee OR the entry's driver                                                                                                            | P:1299, P:14533-14540; live Oct «Mirzə · 1 gün işdə» without «gəlib» | api-need | AN-60, AN-new-LF-2                                            | now attendees only (`mocks/attendance.ts:233-243`); plan by Q395                                                                                              |
| A-4  | «· {n} iş»: entries as attendee plus entries as driver (an entry with both counts twice: Aug «Mirzə · 1 gün işdə · 2 iş»)                                                                          | P:1300; live Aug                                                     | deferred | Q395 (open)                                                   | the double count is the prototype's; Q395 asks once or twice                                                                                                  |
| A-5  | Unassigned days: a driver who came and drove is NOT «təyinatsız» that day                                                                                                                          | P:1329 (`unStr`), P:14533-14540                                      | api-need | AN-60, AN-new-LF-2                                            | follows A-3 in the backend figure                                                                                                                             |
| A-6  | Modal calendar: a driver day without attendance is «worked only» #e0e7ff / #4338ca, title «işdə (davamiyyət yazılmayıb)»                                                                           | P:1342-1345; live Mirzə day 6                                        | api-need | AN-60, AN-new-LF-2                                            | app cells from `days[]` (`AttendanceView.tsx:429-447`); the mock marks attendee days only                                                                     |
| A-7  | Modal entry rows include the entries the person drove: Mirzə «06.10.2026 Sİ-069 Budama — Alma bağı · 2-ci kvartal»                                                                                 | P:1349-1356; live                                                    | api-need | AN-60, AN-new-LF-2                                            | app rows from `staff.entries` (`AttendanceView.tsx:485-501`)                                                                                                  |
| A-8  | Modal width from 960px: `min(880px, 92vw)` (card has 9 children ≥ 5); live 880×422                                                                                                                 | P:1339, CSS P:57-59                                                  | built    | src/features/field-work/components/AttendanceView.tsx:453     | now `width="large"` = 520 (`Modal.tsx:17`), live 520×384; plan: `grows` (`Modal.tsx:48`, `lg` = 960 `styles.css:14`)                                          |
| A-9  | Card below 960: inline `max-width:560px`, padding 22; at 390: 350 wide                                                                                                                             | P:1339, CSS P:38-40                                                  | built    | src/features/field-work/components/AttendanceView.tsx:453     | app 390: 350 wide (live); 600-959 px: 520 vs 560 (not measured live); plan: a 560 width with `grows`                                                          |
| A-10 | Legend «■ gəlib · işdə ■ gəlib, işə təyin olunmayıb ■ işdə (davamiyyət yazılmayıb) boş — qeyd yox», 10.5px #94a3b8, line 1.6, margin-bottom 12                                                     | P:1345; live legend                                                  | built    | src/features/field-work/components/AttendanceView.tsx:478-481 | now words «yaşıl — …; sarı — …; bənövşəyi — …» (`az.json:2459`, en `:2459`); plan: prototype text with squares                                                |
| A-11 | Legend squares «■» 700 in #16a34a, #f59e0b, #6366f1 (the cells use #16a34a, #fef3c7, #e0e7ff)                                                                                                      | P:1345; live squares                                                 | built    | src/features/field-work/components/AttendanceView.tsx:478-481 | plan: three coloured squares (`aria-hidden`; the words stay for screen readers)                                                                               |
| A-12 | Cell titles «gəlib · işdə», «gəlib — işə təyin olunmayıb», «işdə (davamiyyət yazılmayıb)»; empty cell «—»                                                                                          | P:1342-1345; live cells                                              | built    | src/features/field-work/components/AttendanceView.tsx:469     | now the same three (`az.json:2454-2456`); the empty cell «qeyd yox» (`:2457`) against «—» (map `:131`, not live-read today): fix in the slice                 |
| A-13 | Escape / outside click                                                                                                                                                                             | P:1338 (keeps open); live                                            | n-a      | OQ-24 / OQ-18 (owner 2026-11-04)                              | app closes (live «after Escape open false»), owner rule                                                                                                       |
| A-14 | Every role with the tab (Sahib, Operator, Aqronom, Baxış) sees the same sub line and modal                                                                                                         | live R                                                               | built    | src/features/field-work/components/AttendanceView.tsx:254     | text change reaches every role; Mühasib has no field-work nav (P:7867)                                                                                        |
| C-1  | Complete footer «Fakt yalnız kəmiyyət xanasından götürülür — qeyd mətnindəki rəqəmlər nəzərə alınmır. Təsdiqlənəndə material sərfi birbaşa anbardan çıxır, iş maya dəyəri / AKEA jurnalına düşür.» | P:4966; live C                                                       | built    | src/features/field-work/components/CompleteDialog.tsx:1855    | now without «material sərfi birbaşa anbardan çıxır,» (`az.json:2146`, en `:2146`); plan: full text az + en                                                    |
| C-2  | Footer icon `info` 13, gap 7, 11px #94a3b8, margin-top 9                                                                                                                                           | P:4966; live «info, gap 7px»                                         | built    | src/features/field-work/components/CompleteDialog.tsx:1855    | now text only, no icon; plan: `Info` icon as the observation note above it (`:1849-1853`)                                                                     |
| C-3  | Footer shown for every task kind                                                                                                                                                                   | P:4966 (no `sc-if`)                                                  | built    | src/features/field-work/components/CompleteDialog.tsx:1855    | unconditional today; reuse                                                                                                                                    |

## Behaviour table

| row  | input / action                          | prototype result                                                                                                                                     | P:line / live                    |
| ---- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| B-1  | Davamiyyət tabeli, 2026-10, Quba        | sub line with the driver clause; rows Bəxtiyar «5 gün gəlib · 4 gün işdə · · 4 iş · 1 gün təyinatsız», Mirzə Hüseynli «Sürücü · 1 gün işdə · · 1 iş» | lf3 S 2026-10                    |
| B-2  | 2026-08                                 | Mirzə «Sürücü · 3 gün gəlib · 1 gün işdə · · 2 iş · 3 gün təyinatsız»                                                                                | lf3 S 2026-08                    |
| B-3  | click Bəxtiyar                          | 880×422, z 70; cells 1, 2, 6, 17 #16a34a, 8 #fef3c7; four entry rows                                                                                 | lf3 M Bəxtiyar                   |
| B-4  | click Mirzə (driver only)               | 880×314; cell 6 #e0e7ff «işdə (davamiyyət yazılmayıb)»; one row Sİ-069                                                                               | lf3 M Mirzə                      |
| B-5  | Escape, outside click                   | stays open (app closes, OQ-24)                                                                                                                       | P:1338; lf3 M                    |
| B-6  | «Bağla»                                 | closes                                                                                                                                               | P:1357                           |
| B-7  | 390                                     | 350×566 (Bəxtiyar), 350×413 (Mirzə)                                                                                                                  | lf3-proto-390-staff              |
| B-8  | a staff member with no entry this month | «Bu ay iştirak qeydi yoxdur — Tamamlada «İştirak edən aylıq işçilər» çipi ilə işarələnir.»                                                           | P:1348 (map live Elnur Oct)      |
| B-9  | an entry row click                      | modal closes, the entry detail opens                                                                                                                 | P:1349-1356 (map; not run today) |
| B-10 | «Tamamla» on a pending entry            | footer note with «material sərfi birbaşa anbardan çıxır,», `info` icon                                                                               | P:4966; lf3 C                    |
| B-11 | qa-operator / qa-aqronom / qa-baxis     | same sub line                                                                                                                                        | lf3 R                            |
| B-12 | failed sheet read                       | n-a in the prototype; app `ErrorState` (unchanged)                                                                                                   | app                              |

## App today (`lf-app-today-1280.txt`, mock month 2026-11)

Sub line without the driver clause; rows «Elşən Quliyev · Briqadir», «Rauf Hüseynov · Bağban», «Elnur Məmmədov · aylıq
maaşlı» (the mock driver); staff dialog 520×384 (390: 350×414) with the worded legend; Escape closes; footer «…
Təsdiqlənəndə iş maya dəyəri / AKEA jurnalına düşür.»

## Not verified

- B-9 (entry click from the modal) on both sides today. Closed on the app side in the build (Elnur → Sİ-007 opens the
  detail, `lf3-app-1280.txt` «B-9»); the prototype side stays not run.
- The 600-959 px card width (A-9) on both sides. Still not measured live; the app class is `max-w-[560px]` below 960
  (test A-8 A-9).
- A driver day in the app: the mock has no completed entry with a driver in the current month (not searched). Closed:
  October has one (Sİ-007 on 20.10, driver Elnur Məmmədov), the build reads 2026-10.

## Build (2026-11-19, commit f7c8bad)

Built on the «Tövsiyəm» line of Q395 a (owner answer pending; no gate, not pushed): the driver of a completed line's
machine works that day; one line once per person (the prototype's double count of A-4 not copied). The backend sends
the figures and `isDriver`: AN-275 (replaces the draft's AN-new-LF-2), mocked. New question Q404 (the day row reads the
same set, built a). Final status per element row: built 10 (A-1, A-8 .. A-12, A-14, C-1 .. C-3), api-need 6 (A-2 ..
A-7, AN-275 with AN-60 / AN-63, the mock carries them), n-a 1 (A-13), coming-soon 0, deferred 0. The table above keeps
the draft statuses; the code per row:

| id   | final           | where                                                                                                                             |
| ---- | --------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A-1  | built           | `AttendanceView.tsx:254` `fieldWork.attendance.staffNote`, the P:1292 text in az, en translated                                   |
| A-2  | api-need AN-275 | `AttendanceView.tsx:271` `isDriver` → `fieldWork.attendance.driver` «Sürücü», else `position`, else «aylıq maaşlı»                |
| A-3  | api-need AN-275 | mock `src/mocks/attendance.ts:236` `worksOn` (attendee or `driverId`); Elnur Oct «1 gün işdə», no «gəlib»                         |
| A-4  | api-need AN-275 | «· 1 iş»; attendee + driver on one line counts once (Q395 a, test A-4)                                                            |
| A-5  | api-need AN-275 | `unassignedDays` from the same worked days (test A-5); the day row too (Q404)                                                     |
| A-6  | api-need AN-275 | `days[]` worked-only cell #e0e7ff / #4338ca «işdə (davamiyyət yazılmayıb)» (live Elnur day 20)                                    |
| A-7  | api-need AN-275 | `entries` include the driven lines: «20.10.2026 Sİ-007 Məhsul yığımı — Alma bağı · 1-ci kvartal»                                  |
| A-8  | built           | `AttendanceView.tsx:456` `width="lot"` + `grows`: 880 × 329 at 1280 (`Modal.tsx` `GROWS`)                                         |
| A-9  | built           | `max-w-[560px]` below 960; 350 × 419 at 390                                                                                       |
| A-10 | built           | `AttendanceView.tsx:486` `Trans` `fieldWork.attendance.legend`, the P:1345 text, 10.5px / line 1.6 #94a3b8, mb 12, 3 spaces apart |
| A-11 | built           | squares `font-bold` #16a34a (`brand-600`), #f59e0b (`aging-mid`), #6366f1 (new token `worked-mark`), `aria-hidden`                |
| A-12 | built           | `AttendanceView.tsx:474` empty cell title «—» (P:14645); its label keeps «{day}: qeyd yox» for a screen reader                    |
| A-13 | n-a             | OQ-24 / OQ-18: Escape closes (live «after Escape open false»)                                                                     |
| A-14 | built           | the Operator reads the same sub line and rows (test A-14, live B-11)                                                              |
| C-1  | built           | `CompleteDialog.tsx:1858` `fieldWork.complete.factNote` with «material sərfi birbaşa anbardan çıxır,» (az, en)                    |
| C-2  | built           | `CompleteDialog.tsx:1857` `Info` 13, gap 7, 11px #94a3b8 (live «lucide-info 13»)                                                  |
| C-3  | built           | unconditional (every task kind)                                                                                                   |

Readers of the attendance report checked after the driver change: the staff rows, the staff month modal and its line
click, the «Günlük tabel» day rows (Q404, live 20.10). The tabel CSV (`tabelCsvRows`) reads the attendance records only
(P:14259-14263), not the report: unchanged. Salary month, «Maaş hesabla» and the Kassa crew chips read the plan's
`staffIds` and the finance records, not `attendeeIds` / the report (`src/mocks/handlers/finance.ts:2832`, `:4020`,
`:5959`; grep of `attendeeIds` and `attendanceReport`): unchanged. Tests: `attendance*`, `fieldWork*`, `finance*` green.

Behaviour table rows → app mock result (seed differs from the owner data): B-1 Oct rows «Elşən Quliyev · Briqadir · 2
gün gəlib · 1 gün işdə · · 1 iş · 1 gün təyinatsız», «Rauf Hüseynov · Bağban · 1 gün gəlib · 1 gün işdə · · 1 iş»,
«Elnur Məmmədov · Sürücü · 1 gün işdə · · 1 iş», «Kamran Əliyev · Sürücü · 0 gün işdə · · 0 iş» (was «aylıq maaşlı»);
B-2 (August, a driver with came days) has no August seed: the came-and-drove case is the mock test A-5; B-3 Elşən 880 × 329, cells 22 #16a34a, 25 #fef3c7; B-4 Elnur cell
20 #e0e7ff, one row Sİ-007; B-5 Escape closes (OQ-24); B-6 «Bağla»; B-7 390: 350 × 419; B-8 unchanged; B-9 the detail
opens; B-10 footer with the clause and the icon; B-11 Operator the same; B-12 unchanged.

Tests (seen red first, 9 of 11; the A-4 «counts once» and «a pending line counts nothing» guards passed before, the
attendee-only count already gave them): `src/test/fieldWorkStaffLf3.test.tsx`. Live (`node
scripts/parity/s3-lf/lf3-app.mjs {1280|390}`; `out/lf3-app-1280.txt`, `-390.txt`).

Differences left: the card's side padding below 960 is the frame's 24px (prototype 22, P:1339); the modal height differs
with the seed (one line against four).
