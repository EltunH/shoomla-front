---
type: module
updated: 2026-12-04
tags: [module, audit, audit-jurnali]
---
# Audit log («Audit jurnalı», route `/audit`)

The read-only journal of every write in the organisation: who, when, which module, which operation, the old → new
change, with a detail modal and an «Audit jurnalı» CSV export. Built in group LG (slices LG1 .. LG4, 2026-12-03); group
gate passed in round 2 on 2026-12-04. Was `ModulePlaceholderPage` until LG1.

Sources: prototype map [[Audit Logic]] (`511eb6af`; markup P:2845-2900, modal P:446-484, logic P:10120-10200,
bindings P:17143-17152, export P:14226-14287); inventories `docs/inventory/drafts/lg1-audit-shell.md` (LG1-1 ..
LG1-32), `lg2-audit-table.md` (LG2-1 .. LG2-27), `lg3-audit-filters-paging.md` (LG3-1 .. LG3-22),
`lg4-audit-detail-export.md` (LG4-1 .. LG4-38); gate `docs/inventory/gates/lg-group.md`; owner questions
`docs/questions/lg.md` (Q676 .. Q683) and `MORNING_QUESTIONS.md` «Q685»; API needs AN-174, AN-347 .. AN-353
(`docs/API_NEEDS.md:187`, `:357-363`); backend requests BR-119 .. BR-125 (`docs/backend/w9/BACKEND_REQUESTS.md:1318-1400`)
and backend document 2 Part L (`docs/backend/DOC2-2026-12.md`); plan `task_plan.md` «Phase LG», «Phase LGF».
Neighbours: [[Auth and Shell]] (nav, `RequireModule` guard and toast, the sign-in row), [[Registry]] and every module
that writes (their writes are the rows), [[Finance]] (the shared «Hesabat ixracı» drawer), [[Real Backend]] (the second
live target).

## Built (2026-12-03)

Code `src/features/audit/` (`schemas.ts`, `window.ts`, `labels.ts`, `change.ts`, `api/auditApi.ts`,
`components/AuditView.tsx`, `AuditTable.tsx`, `AuditDetail.tsx`), page `src/pages/AuditPage.tsx` (lazy
`moduleRoute('audit', …)` in `src/app/router.tsx`), keys `audit.*` in both locales. Shared changes: `Modal` width
`audit` + `onCloseAutoFocus` (`src/shared/ui/Modal.tsx`), export type `audit` (`src/features/exports/`),
`queryRoots.audit` read again after every successful mutation (`src/shared/api/queryClient.ts:31`). Budget after the
gate fixes (`705c47ed`): app 749.7 / mock 327.1 KB gzip (repo `progress.md`).

- **LG1** `5724c829` (budget `1d65d72d`, docs `de78d814`): nav item 12th before «Çıxış» (lucide `History`), route
  `/audit`; readers Sahib, Mühasib, Menecer, Baxış; Aqronom and Operator have no item, a typed `/audit` sends them to
  `/orchards` / `/field-work` with «Bu modul rolunuza açıq deyil.» and makes no `/v1/audit` call. Head «Audit jurnalı»
  with «İxrac» (81×32; 362×36 at 390), no read-only banner. Filter bar: lock line, search 210×29, «Tarix:» with two
  dates, count chip, «× Təmizlə». Default window: the last month to today (`from=…T00:00:00+04:00`,
  `to=…T23:59:59.999+04:00`, the browser offset). Count «{n} / — qeyd» (the «hamısı» part is AN-347). Empty block,
  skeleton, failed read with «Yenidən cəhd et». Tests `src/test/lg1AuditShell.test.tsx` (9, red first).
- **LG2** `aebefe18` (budget `bf4853da`, docs `24ba17be`): table 982 wide (min 900, fixed), heads «Kim», «Nə vaxt»,
  «Modul», «Əməliyyat», «Köhnə → Yeni», sticky «Bax» (widths 180 / 140 / 120 / 132 / 346 / 64), row 53; Kim with
  initials avatar; module and operation words from the backend codes (`labels.ts`: the operation's last part, e.g.
  `parcel_created` → «yaradıldı», 154 backend codes have 46 last parts; an unknown code shown grey as sent, Q683 a);
  badge in three tones; the one-line change (`change.ts`). Head sort: a click sends `sort` / `dir` (Q682 a), ↑ then ↓,
  kept through search, dates and «× Təmizlə». 390: the 900 table scrolls inside the box. Uppercase heads read «KİM»
  (`lang="az"`, app-wide). Tests `src/test/lg2AuditTable.test.tsx` (9, red first).
- **LG3** `630a4759` (budget `348eb433`, docs `3086a5ae`, `bdeed95b`): search sends `q` only with three letters or
  digits in a row (debounced 300 ms; shorter shows «Axtarış üçün ən az 3 hərf və ya rəqəm yazın» and sends nothing; 100
  characters max; Q676 a); a cleared date falls back to the default day; a reversed range shows the badge «Aralıq
  tərsdir», «0 / — qeyd» and the empty block with no read; «× Təmizlə» resets search and dates, keeps sort and rows asked
  for; paging «Daha {n} göstər ({rest} qalıb)» in pages of 50 (`useInfiniteQuery`), busy button, a double click reads
  one page, the rows asked for are re-read after a date / sort change; every opening starts at 50 (Q680 a). Tests
  `src/test/lg3AuditFiltersPaging.test.tsx` (18; 15 red first, T12b added red then green).
- **LG4** `977e3a19` (budget `1863a52f`, test `2f1c5f91`, docs `42c9a9b8`): detail «Audit qeydinin təfsilatı» opened
  by «Bax», a row click or Enter: card 880 (one column, 350 wide at 390), the «Qeyd» fields of the row (e.g. Sənəd,
  Qayda; a refusal row gets its Azerbaijani text per `errorCode`, LG4-24) and «Dəyişiklik — təfərrüat» parts (`detailParts`: known field words, the reader's
  farm id → orchard name, `…Cm` → metres, `amount` → ₼, dates and instants as local text, the rest raw, Q681 a). Only ×
  closes it; Escape and an outside click keep it open (Q679 a); focus returns to the row's «Bax». Export: «İxrac» opens
  the shared drawer on `fin`, type «Audit jurnalı» for journal readers with money (Q131 b), filter = the page's `from` /
  `to` / `q`, no `farmId` (hint «Audit jurnalı — bütün bağlar · N sətir.», Q678 a), CSV `agri-audit-{day}.csv` (BOM,
  CRLF, head «Kim;Modul;Əməliyyat;Dəyişiklik;Nə vaxt»), toast «CSV yükləndi — Excel-də açılır», the journal read again
  so the export's own row shows first. Tests `src/test/lg4AuditDetailExport.test.tsx` (12, red first).
- **Gate round 1 fixes** `7c58debb` (budget `705c47ed`, docs `daaef18d`): G-1 the table line and the CSV «Dəyişiklik»
  cell now use the detail's naming (`changeLine(row, t, farms)`), the export's own row reads «— → agri-audit-{day}.csv
  ({n} sətir)» as P:14284; G-2 the card frame as the prototype's `.agri-modal-card` (title → heads 64 px); G-4 the
  writer-true mock journal (below). Tests `src/test/lgR1Fix.test.tsx` (7, R1-1 .. R1-7 red first,
  `scripts/parity/lg/out/r1fix-red.txt`).

Endings (inventory «Build evidence»): LG1 29 built, 1 api-need, 2 n-a; LG2 24 built, 3 api-need; LG3 19 built, 1
api-need, 2 n-a; LG4 27 built, 6 api-need, 5 n-a. Not built: the backend's extra filters (module, actor, operation,
«Rədd»; owner Q677 a = the prototype's set only); the demo part of the count («o cümlədən 6 ilkin demo qeydi», n-a:
the backend starts empty).

## Backend contract

| Part | Route | Used | Source |
|---|---|---|---|
| List | `GET /v1/audit?from=&to=&q=&page=&limit=50[&sort=&dir=]` | `data[]` `AuditEntryResponseDTO` (`id`, `occurredAt`, `actorKind` USER / SYSTEM / PLATFORM, `actorName`, `actorRole`, `farmId`, `sourceModule`, `operation`, `diff[{field, old, new}]`, `docNo`, `reason`, `errorCode`, `rule`); `meta.total`, `totalCapped` | backend `audit.controller.ts:23-34`, `audit-list-query.dto.ts:19-80`, `audit-entry-response.dto.ts:15-70`; app `auditApi.ts:28-53`, `schemas.ts:9-27` |
| Export | `GET /v1/exports/preview?type=audit`, `GET /v1/exports?type=audit` (`from`, `to`, `q`) | row count, CSV file | mock only (AN-174 / BR-124) |

Readers (backend `rbac-matrix.ts:154,197,247,388` `READ_EXPORT`; AGRONOMIST :295, OPERATOR :342 `NONE` → 403
`FORBIDDEN_SCOPE`): a reader other than the owner sees only the rows of the modules it reads and of its farms
(`audit-reader.helper.ts:62-70`, `audit.repo.ts:28-32,47-51`); sign-in rows to the Sahib only. The list is always newest
first (`audit.repo.ts:76`), total capped at 10 000 (`audit.constant.ts:44`). The list never sends `farmId` (Q678 a).

What the real backend lacks (DOC2 Part L, checked against backend `cdf45683`):

- `sort` / `dir` are undeclared, so `forbidNonWhitelisted` (`app.module.ts:122-123`) answers 422 for the whole list:
  on the real backend a head click shows the list error and the heads disappear until the page is opened again (Q685,
  BR-120).
- No unfiltered total (`totalAll`, BR-119): the count shows «/ —».
- `q` matches stored codes only (`q=giriş` 0 rows, `q=login` 99; BR-123), needs at least 3 characters (`q=ab` 422).
- One `finance` code with no record kind (BR-121); raw ids and units in `diff` (BR-122, BR-125); no failed sign-in
  row (AN-353).
- No export route: preview and file 404, the drawer stays open (BR-124, AN-174).

## Mock

- `src/mocks/audit.ts`: rows derived from the mock records (parcels, work entries, day approvals, finance events,
  parties, plantings, cash, employees) plus `db.auditLog` (sign-ins from `handlers/auth.ts`, refused reads from the
  `session.ts` guard, the export's own row); `readableBy` mirrors the backend reader rule per `sourceModule`.
- `src/mocks/handlers/audit.ts`: `GET /v1/audit` filters by `from` / `to` / `q`, sorts before the page cut, refuses
  what the backend refuses (short `q`, reversed range `rule 3.15.5-range`, unknown `sort` / `dir`); `readerJournal` is
  shared with the export (`handlers/exports.ts`). `src/mocks/contractDrift.ts:51-64` lists `sort`, `dir` as pending.
- `src/mocks/journal.ts` (gate G-4): the handlers' `http` adds a journal row after every 2xx `post` / `put` / `patch` /
  `delete` of 106 write routes (`WRITES`: route → backend `sourceModule` + `operation`, traced controller → service →
  `audit.write`), actor = the signed-in writer, farm from the answer / body / query. Stated limits
  (`lg1-audit-shell.md` «Gate round 1 fix»): an update's old values are empty; only the first row of a multi-row write;
  a retry with the same `clientUuid` writes a second row; Machinery and Agronomy have no mock write routes.

## Owner questions Q676 .. Q683, Q685

Every «Cavab:» line is empty, so each is built on its «Default». The file's rule (`docs/questions/lg.md:9`): a blank
«Cavab:» means the «Tövsiyəm» is accepted, and where «Tövsiyəm» differs from «Built» a fix slice follows. That is the
case for **Q678** (Tövsiyəm b: the header orchard narrows the journal and the export), **Q679** (Tövsiyəm b: Escape and
outside click close the detail) and **Q685** (Tövsiyəm b: keep the heads or a reset in the sort error state); the gate
filed it as G-6 (q, owner). Table in [[Open Questions]].

## Gate (`docs/inventory/gates/lg-group.md`)

- Round 1 (2026-12-03 23:05 - 23:20, one worker-medium; mock 5173 every role, real backend 5180 Sahib and Baxış, 1280 /
  390) fail: 0 bug, 2 risk (G-1 raw change line and CSV cell, G-2 card header gap 19 px short), 3 nit (G-3 overlay
  z 60 vs 80, G-4 mock actor always the Sahib and writes without rows, G-5 export failure toast not seen live / focus
  after a keyboard «Daha»), 1 q (G-6). Report `518d3232`. e2e before round 1: 42 / 42.
- Fixes `705c47ed`, `7c58debb`, `daaef18d`; G-3 and G-5 kept with reasons (G-3 is the shared `Modal` overlay; G-5 the
  app-wide busy-button focus and test T11). Full vitest then failed three order / clock fragile tests (RB-48, bfGateR1
  G-16 / G-17, lg4 T10), fixed in `5b70ca10`; full vitest 286 files / 4591 tests green (repo `progress.md`).
- Round 2 (2026-12-04 00:44 - 00:53, worker-deep) pass: G-1, G-2, G-4 confirmed fixed, G-3 / G-5 reasons hold, G-6
  open for the owner; new nits R2-1 .. R2-4 → Phase LGF4. Commit `8c8c5213`. Gate effort trial: round 1 (medium) found
  both risks, round 2 (deep) nits only.

## On the real backend (2026-12-03 / 04, backend `cdf45683`)

Every unsorted `/v1/audit` read answered 200 and parsed with no contract error; Sahib 164 rows, Baxış 44 with no
`auth` rows (round 1). Labels, the named change line and the detail agree for a sign-in, a field-work cancel and an
agronomy create at 1280 and 390 (round 2). A head click is the 422 list error (Q682 a / Q685); export preview and file
404. Recipe: [[Real Backend]].

## Open follow-ups (Phase LGF, `task_plan.md`)

- LGF1: expand typed words into `qModule` / `qOperation` / `qFrom` / `qTo` codes next to `q` (BR-123 as reshaped in
  document 2); mock follows.
- LGF2: words of the `finance:<kind>` codes (BR-121), the field catalogue read (BR-125), money parts masked in the mock
  `/audit` for readers without money (today `change.ts:75` prints every `amount`).
- LGF3: «10 000+» and the over-cap 422 of the file (BR-124), «+» after `totalAll` when `totalAllCapped` (BR-119,
  `AuditView.tsx:187`).
- LGF4: gate round 2 nits: R2-1 the attendance seed stamps today's approvals at 09:00Z, a future row before 13:00
  local (`src/mocks/attendance.ts:80`); R2-2 mock `readableBy` shows `settings:farm` and `report` rows to the Sahib
  only (backend: `settings:farm` to every role, `report` to a Manager); R2-3 `party_deleted` diff empty and the derived
  create row disappears; R2-4 the line lists empty fields of a create, the detail does not (`change.ts:96`).
- Owner: Q678, Q679, Q685 (fix slices if «Tövsiyəm» stands).

## Live scripts

`scripts/parity/lg/`: map run `lg0-audit-proto.mjs`, real-backend probe `lg0-backend-probe.mjs`, per slice
`lg1-audit-shell-app.mjs`, `lg2-audit-table-proto.mjs` / `-app.mjs`, `lg3-audit-filters-paging-proto.mjs` / `-app.mjs`,
`lg4-audit-detail-export-proto.mjs` / `-app.mjs`; outputs in `scripts/parity/lg/out/`. Gate scripts and outputs in
`scripts/parity/gates/lg/` (`r1-app.mjs`, `r1-proto.mjs`, `r2-app.mjs`).

## Not verified

- The export failure toast on the real backend (test T11 only); the 85vh cap on the real backend; the real backend
  table and modal at 390 after a sort error (gate round 1 «Not verified»).
- Live: a failed next page (500), a capped total (`10 000+`), `sezonbaxis@`, a reader without money, PLATFORM rows
  (tests only).
- `audit.exportedFile` in English reads «(1 rows)» for one row (gate round 2 note, not filed as a finding).
