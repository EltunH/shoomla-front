# Gate: LG - Audit log `/audit` (group gate, round 1)

Date: 2026-12-03
Checked: one fresh worker-medium checker on `scripts/parity/gates/lg/BRIEF.md`, about 23:05 - 23:20 AST; scripts and
outputs in `scripts/parity/gates/lg/` (`r1-app.mjs`, `r1-proto.mjs`, `out/r1-*.txt`). Inventories
`docs/inventory/drafts/lg1-audit-shell.md` (LG1-1 .. LG1-32), `lg2-audit-table.md` (LG2-1 .. LG2-27),
`lg3-audit-filters-paging.md` (LG3-1 .. LG3-22), `lg4-audit-detail-export.md` (LG4-1 .. LG4-38). Prototype P:446-484,
P:2845-2889, P:10122-10182 at the cited lines, live with the owner export `agri-data-2026-11-03.json` at 1280 / 390
(`out/r1-proto-1280.txt`, `-390.txt`: count chip, «Daha …», detail card). App mock 5173 at 1280 / 390 as `sahib@`
(head, bar, table, modal, search, dates, paging, sort, a party write, export) and at 1280 as `muhasib@`, `menecer@`,
`aqronom@`, `operator@`, `baxis@`, `teskilat@`, `yeni@`, `bos@`. Real backend 5180 / API 5000: one login each for
`sahib@shoomla.az` and `baxis@shoomla.az` (1280, then 390 in the same session), in-app navigation only, no data change.
Code: `src/features/audit/` (all), `src/features/exports/` (drawer, `exportsApi.ts`), `src/shared/ui/Modal.tsx`,
`src/shared/api/queryClient.ts:31`, mock `src/mocks/audit.ts`, `handlers/audit.ts`, `handlers/exports.ts`,
`session.ts:250-262`, `handlers/auth.ts:52-58`, `contractDrift.ts:52-63`; backend
`Shoomla Backend/src/modules/audit/models/audit-entry/audit-list-query.dto.ts`, `repos/audit.repo.ts:80-134`.
Result: fail

Overall: 0 bug, 2 risk, 3 nit, 1 q.

## Findings

| id  | severity | inventory row                           | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | evidence                                                                                                                                                                                                                                                                                       |
| --- | -------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | LG2-20, LG4-35 (Q681 a)                 | The table's «Köhnə → Yeni» line and the CSV file show every field code and value raw, while the detail of the same row names them. Owner Q681 a reads «app adlandıra bildiyini adlandırsın … qalanı xam dəyər» for the change text; the app already can name these values (`detailParts`), but `changeLine` does not use that. The result is that a money amount in qəpik reads as a sum 100 times too large in the table and the file (`amount: 185000` is 1 850 ₼), an instant shows as UTC ISO (`lastLoginAt: 2026-11-30T07:40:00.000Z → 2026-12-03T19:09:58.544Z`, where the detail shows «30.11.2026 11:40 → 03.12.2026 23:09»), and the export's own row reads «fileName: … · rowCount: 1», not the prototype's «— → agri-audit-….csv (N sətir)» (P:14284). The «Built» line of Q681 records the table as raw, but the answer it cites does not say that, so the owner has not decided it. | `change.ts:19-28` (`valueText` raw) vs `:66-73` (`detailParts` names); mock 1280 `out/r1-mock-1280.txt` «H row1», «X file head», «X newest row»; `scripts/parity/lg/out/lg2-audit-table-app-1280.txt` `amount: 185000`; real backend `out/r1-backend-sahib.txt` «H row1» the same raw instant. |
| G-2 | risk     | LG4-6, LG4-8, LG4-9 (LG4 «= P:457-461») | The detail card's header-to-body gap is 19 px shorter than the prototype's at both widths. At 1280 the title is at y 332 and the section heads at y 377 in the app (45 px apart); the prototype has the title at y 330 and the heads at y 394 (64 px). At 390 the app gap is 45 px (290 → 335) and the prototype's is 64 px (297 → 361). Card padding also differs: the app has `26px 34px` and the prototype `0px 34px` with its own header spacing; at 390 the app has `16px 24px` and the prototype `0px 26px`, so the heads sit at x 44, 302 wide, in the app and at x 46, 298 wide, in the prototype. The build evidence says «heads, lines, keys and values as P:457-461», and it does not record the 3 px card height (305 against 308) as resolved.                                                                                                                                      | `out/r1-proto-1280.txt` / `-390.txt` «M first» (title / heads); `out/r1-mock-1280.txt` / `-390.txt` «M measure»; real backend the same 880x305, heads y 377 (`out/r1-backend-sahib.txt`).                                                                                                      |
| G-3 | nit      | LG4-2                                   | The overlay has z-index 60. The row cites the prototype's z 80 and is marked built. Nothing overlaps it on this page, so this has no visible effect today.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | app `z=60` (`out/r1-mock-1280.txt` «M measure»); prototype `zIndex=80` (`out/r1-proto-1280.txt`).                                                                                                                                                                                              |
| G-4 | nit      | LG1 «MSW mock» (rows derived)           | The mock journal derives rows from eight record kinds only. Party, planting, cash and employee rows always name the organisation's Sahib as the actor, whoever wrote the record (`actorNamed(null, …)`). A party edit, an archive, and writes in Materiallar, Texnika, Suvarma, Aqronomluq, icarə or İstifadəçilər write no row. A live party POST did add its row at once («Reyestr · yaradıldı · — → type: SUPPLIER · name: Gate LG tədarükçü»), so the rule holds where a row is derived. The gaps limit what the mock shows (for example, a Menecer's write looks like the Sahib's).                                                                                                                                                                                                                                                                                                         | `src/mocks/audit.ts:125`, `:227`, `:239`, `:250`; live «W» in `out/r1-mock-1280.txt` / `-390.txt`.                                                                                                                                                                                             |
| G-5 | nit      | LG3 «Left», LG4 «Not verified»          | The builders left two points open. First, the failure toast of the audit file on the real backend (404) was not seen live, by the builder or by this run: my script waited 8 s for a download that never came, so the toast had already gone. Unit test T11 covers it. Second, after a keyboard «Daha …» that makes a request, focus goes to `body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `out/r1-backend-sahib.txt` «X»; `lg3-audit-filters-paging.md` «Left».                                                                                                                                                                                                                          |
| G-6 | q        | Q685, Q678, Q679 (lg.md:9)              | `docs/questions/lg.md:9` says a blank «Cavab:» means «Tövsiyəm» is accepted, and that a fix slice opens where «Tövsiyəm» differs from «Built». That covers Q678 (b against a), Q679 (b against a) and Q685 (b against a, `MORNING_QUESTIONS.md:4664-4676`). The brief and repo practice say the Default stands. Live on the real backend, Q685 a leaves the user stuck: after one «Kim» head click every `/v1/audit` read is a 422 (the sort is kept through search, dates and «× Təmizlə»), and the head row is gone, so the sort cannot be undone without leaving the page. The owner needs to confirm which rule applies to these three questions.                                                                                                                                                                                                                                            | `out/r1-backend-sahib.txt` / `-baxis.txt` «S sort FAILED», «X … 422 … sort=actorName/asc», «N boxes thead 0»; `AuditView.tsx:53`, `:206-216`.                                                                                                                                                  |

## Holds (measured)

- Query keys against the real DTO (`audit-list-query.dto.ts:19-80`, `forbidNonWhitelisted`): every list read sends
  only `from,to,page,limit` and `q` when present. The only extra keys are `sort,dir`, after a head click (Q682 a /
  Q685). On the real backend all of these returned 200 except the sorted ones, which were 422. The bounds are
  `…T00:00:00+04:00` / `…T23:59:59.999+04:00`, which match the INSTANT pattern. No `farmId` was sent for any role or
  for «Bütün bağlar» (Q678 a). The export preview and the export file send `type,from,to,q` and no `farmId`.
- The mock refuses what the backend refuses: `q` shorter than 3 characters or without three letters in a row, a
  reversed range (`rule 3.15.5-range`), and `sort`/`dir` outside the list (`handlers/audit.ts:39-122`). Aqronom and
  Operator have no nav item; typing `/audit` sends them to `/orchards` / `/field-work` with the toast «Bu modul rolunuza
  açıq deyil.», and the app makes no `/v1/audit` call (`out/r1-mock-roles.txt`).
- Roles (mock, window from 2026-01-01): Mühasib 57 rows (Bağlar, Reyestr, Maliyyə), Menecer 127, Baxış 127 (no Giriş
  rows), `teskilat@` 89 with its sign-ins, `yeni@` / `bos@` 1 row (its own sign-in). None shows a read-only banner.
  Every reader gets the «Audit jurnalı» export type, and its hint is «Audit jurnalı — bütün bağlar · N sətir.» with N
  equal to the page count. Real backend: Sahib 164 rows, Baxış 44 rows with no `auth` rows; every unsorted read was 200
  with no contract error.
- Head and bar at 1280 equal the inventory's numbers: «İxrac» 81x32@1169,100; card 984 wide @266; search 210x29;
  dates 135x31; «× Təmizlə» 81x29@1148,195; th widths 180 / 140 / 120 / 132 / 346 / 64; row 53 high; badge 11.5px,
  2px 9px, r 6; «Bax» 32x32@1201. At 390: «İxrac» 362x36; search @35,269; from @35,306; to @199,306; table 900 inside
  the box; document width 390 (mock and real).
- Search: «ab» shows the hint «Axtarış üçün ən az 3 hərf və ya rəqəm yazın» and sends no read. «logi» typed at 80 ms
  per key gives exactly one read with `q=logi`. 101 characters are cut to 100. Blanks give no hint. «× Təmizlə»
  empties the field and gives the default count with no new read (cache).
- Dates: from one day after to shows the badge «Aralıq tərsdir» (rgb(254,242,242) / rgb(185,28,28) / border
  rgb(254,202,202), 11.5px / 700, 4px 10px, r 7), «0 / — qeyd» and the empty block, with 0 requests. A cleared from or
  to falls back to 2026-11-03 / 2026-12-03. Same results on the real backend.
- Paging: «Daha 50 göstər (78 qalıb)» is 13px / 600 rgb(51,65,85), 10px 18px, r 9, min-h 44, border rgb(226,232,240),
  the same as the prototype's (`out/r1-proto-1280.txt` «P more»). A double click reads one page (rows 50 → 100,
  «Daha 28 göstər (28 qalıb)», «· göstərilir 100», no dialog opened). Real backend: page 2 only, «(64 qalıb)».
- Sort (mock): «Kim» → «KİM ↑», `aria-sort=ascending`, and pages 1 and 2 are read again with `sort=actorName&dir=asc`,
  so 100 rows stay. A click on the «Köhnə → Yeni» head sends nothing.
- Detail: Enter on «Bax» opens one dialog with focus on «Bağla». Escape and an outside click keep it open. Tab stays
  on ×. Body overflow is hidden. × closes it and focus returns to «Ətraflı bax». A row double click opens one dialog.
  The card is 880 wide at 1280 and 350 at 390, two columns 348 / 434 at 1280 and one column at 390. Same on the real
  backend.
- Export (mock, search «logi»): preview `rowCount` 1 = page count «1 / — qeyd». Double-clicking «İxrac et» sends one
  file request and downloads `agri-audit-2026-12-03.csv` (BOM, CRLF, the prototype's header). The toast «CSV yükləndi —
  Excel-də açılır» shows, the drawer closes, and the journal is read again with the newest row «Hesabat · ixrac».
  Real backend: preview and file return 404 (AN-174, api-need as written), and the drawer stays open.
- Writes reach the journal: a live party POST (in-page `apiCommand`) gives its row on the next read. The audit query
  root is invalidated on every successful mutation (`queryClient.ts:31`).
- api-need rows cite existing entries: AN-174, AN-347 .. AN-353 in `docs/API_NEEDS.md`; BR-119 .. BR-125 in
  `docs/backend/w9/BACKEND_REQUESTS.md`; the `pending` drift entries for `sort` / `dir` are at `contractDrift.ts:52-63`.
  `npm run i18n:check` is ok (4932 keys). `src/features/audit` uses no physical direction utility.
- Shared pieces: `holdRequests` only gained `'get'` (`630a4759`). The drawer change gives only the `audit` type no
  header farm (`ExportDrawer.tsx:58-60`), and the `fin` preview still sends `farmId=f1`.

## Not verified

- The real backend at 390 for the table and modal: after the Q685 sort error the page stayed in its error state, and
  the nav link to leave it was not found at 390, so only the head, bar boxes and document width 390 were measured
  there.
- The failure toast of the audit file on the real backend (G-5).
- Live checks of the following: a failed next page (500), a capped total (`10 000+`), a header orchard switch without
  a refetch, `sezonbaxis@`, a role that reads the journal without money, and PLATFORM rows. These rest on the builders'
  tests T6 / T7 / T8 (LG1), T13 / T14 (LG3) and T12 (LG4), read but not re-run.
- The desc / asc cycle beyond the first click, and the prototype-side role views (taken from the builders' outputs).

Checker note: one stray shell command contained an empty `node -e ""` and an empty `python -I -` heredoc. It wrote
nothing and was stopped. It broke the brief's command rule, and is reported here.
