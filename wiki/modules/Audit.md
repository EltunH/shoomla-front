---
type: module
updated: 2026-12-24
tags: [module, audit, audit-jurnali]
---
# Audit log («Audit jurnalı», route `/audit`)

The read-only journal of every write in the organisation: who, when, which module, which operation, the old → new
change, with a detail modal and an «Audit jurnalı» CSV export. Built in group LG (slices LG1 .. LG4, 2026-12-03); group
gate passed in round 2 on 2026-12-04. Follow-ups from backend document 2 built in group LGF (2026-12-04, gate with MX
closed, see «LGF follow-ups» below). Was `ModulePlaceholderPage` until LG1.

Sources: prototype map [[Audit Logic]] (`511eb6af`; markup P:2845-2900, modal P:446-484, logic P:10120-10200,
bindings P:17143-17152, export P:14226-14287); inventories `docs/inventory/drafts/lg1-audit-shell.md` (LG1-1 ..
LG1-32), `lg2-audit-table.md` (LG2-1 .. LG2-27), `lg3-audit-filters-paging.md` (LG3-1 .. LG3-22),
`lg4-audit-detail-export.md` (LG4-1 .. LG4-38); gate `docs/inventory/gates/lg-group.md`; owner questions
`docs/questions/lg.md` (Q676 .. Q683) and `MORNING_QUESTIONS.md` «Q685»; API needs AN-174, AN-347 .. AN-353
(`docs/API_NEEDS.md:187`, `:357-363`); backend requests BR-119 .. BR-125 (`docs/backend/w9/BACKEND_REQUESTS.md:1318-1400`)
and backend document 2 Part L (`docs/backend/DOC2-2026-12.md`); plan `task_plan.md` «Phase LG», «Phase LGF»; LGF
inventory `docs/inventory/drafts/lgf-audit-followups.md`, gate `docs/inventory/gates/lgf-mx-group.md` +
`lgf-mx-group.closeout.md`.
Neighbours: [[Auth and Shell]] (nav, `RequireModule` guard and toast, the sign-in row), [[Registry]] and every module
that writes (their writes are the rows), [[Finance]] (the shared «Hesabat ixracı» drawer), [[Real Backend]] (the second
live target).

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/a4.md`; `src/features/audit/value.ts`. Wins over older lines of this page where they differ.

- Sort, `operation` by the action word (repeatable), the six `q…` keys with `q`, the export and `GET /v1/audit/fields` are live;
  the mock switches are gone. At most 50 values a key.
- Values are worded by the field catalogue, ids by `names`; a new field or code is shown as sent.
- A monthly salary and a payment to an employee come with an empty change, no reason and no names (privacy), and an employee card without
  its pay fields.
- Still open: the unfiltered total (BR-119, «/ —») and the kind of a finance record (BR-121, all «Maliyyə»). `responsible.id` of
  field work shows the raw id.
- The export filters are accepted but not declared in `openapi.json` (BI-1), so they stand in `contractDrift.ts`.
- The Azerbaijani words of the fields are the builder's; the owner has not read them.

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
  farm id → orchard name, `…Cm` → metres, `amount` → ₼, dates and instants as local text, the rest raw, Q681 a). ×, Escape
  and an outside click close it (Q679 b, OA1 `4029eacc`; checked under Q717 a in OB9a `71360b95`); focus returns to the row's «Bax». Export: «İxrac» opens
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
| Export | `GET /v1/exports/preview?type=audit`, `GET /v1/exports?type=audit` (`from`, `to`, `q`) | row count, CSV file | live since 2026-12-24 (AN-174 / BR-124) |

Readers (backend `rbac-matrix.ts:154,197,247,388` `READ_EXPORT`; AGRONOMIST :295, OPERATOR :342 `NONE` → 403
`FORBIDDEN_SCOPE`): a reader other than the owner sees only the rows of the modules it reads and of its farms
(`audit-reader.helper.ts:62-70`, `audit.repo.ts:28-32,47-51`); sign-in rows to the Sahib only. The list is always newest
first (`audit.repo.ts:76`), total capped at 10 000 (`audit.constant.ts:44`). The list never sends `farmId` (Q678 a).

What the real backend lacked at `cdf45683` (DOC2 Part L); on 2026-12-24 only BR-119 and BR-121 are still open:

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
  shared with the export (`handlers/exports.ts`) and masks money per row before any match (LGF, below). `src/mocks/contractDrift.ts:51-64` lists `sort`, `dir` as pending.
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

## On the real backend in early December (history, `cdf45683`; replaced by «Backend sync» above)

Every unsorted `/v1/audit` read answered 200 and parsed with no contract error; Sahib 164 rows, Baxış 44 with no
`auth` rows (round 1). Labels, the named change line and the detail agree for a sign-in, a field-work cancel and an
agronomy create at 1280 and 390 (round 2). A head click is the 422 list error (Q682 a / Q685); export preview and file
404. Recipe: [[Real Backend]].

## LGF follow-ups (group LGF, built and gated 2026-12-04)

What backend document 2 «Open points» assumed of the frontend, plus the LG gate round 2 nits. No new prototype element:
the rows change what the LG screen sends, words or counts. Commits: budget `e11caa3a` (app 751.0 / mock 328.3 KB gzip),
build `427a732d` (one commit, the slices share files), docs `e86f16fc`; gate round 1 fixes `27a63da8` / `236b0b87`,
closeout `d2ce8961` / `36b51e52`. Tests `src/test/lgfAuditFollowups.test.tsx` (22 + T11b / T11c, 19 red first),
`src/test/lgfMxR1Fix.test.tsx` (R1-1 .. R1-7, red first). Live `scripts/parity/lg/lgf-app.mjs`,
`scripts/parity/gates/lgf-mx/` (`fix-r1.mjs`, `closeout.mjs`).

- **LGF1 search words → codes** (BR-123): the typed text is folded (i, ı, I, İ one letter, then lower case) and looked
  up in the az and en words; each word that holds it adds its code: `qModule` (module words), `qOperation` (operation
  words, whole code or last part; «rədd edildi» / «refused» → `forbidden`), `qField` (the `audit.fields.*` words, e.g.
  «Məbləğ» → `amount`), `qValue` (the `audit.values.<field>.<CODE>` words, e.g. «Gözləyir» → `PENDING`); a text that is
  wholly a date adds `qFrom` / `qTo` («DD.MM.YYYY HH:mm» that minute, «DD.MM.YYYY» that day, «MM.YYYY» that month,
  one-digit parts taken, browser zone, anchored to the whole text: gate G-6; an impossible day adds none). Text with no
  3 letters or digits in a row still sends nothing (LG3). The export preview and file carry the same keys. Mock: the
  keys OR with the text match, `q` also over `docNo` and `reason`, a key without `q` → 422, `qFrom` / `qTo` both or
  neither, reversed → 422 `3.15.5-range`, at most 50 values of at most 100 characters.
- **Mock-only keys and why** (until 2026-12-24; now sent to the backend too): the real backend refuses an undeclared query key with 422 (`forbidNonWhitelisted`).
  `sort` costs one head click (the user's own act), but search keys would turn most typed words into an error, while
  `q` alone answers 200 today. So `searchQuery` adds the six keys only under `env.isApiMocking`
  (`src/features/audit/api/auditApi.ts:46`); on the real backend `q` goes alone. They are `pending` (BR-123) in
  `src/mocks/contractDrift.ts`; when the backend declares them the one gate line goes.
- **LGF2 finance kinds and the field catalogue** (BR-121, BR-125): words for `finance:income` Gəlir, `:expense` Məsrəf,
  `:capex` Sərmayə, `:cash` Kassa & Balanslar, `:cost` Maya, `:damage` Ziyan (en from the finance tabs); an unknown
  `finance:<x>` reads «Maliyyə». `GET /v1/audit/fields` (a pending route) is read once per session: key
  `['audit-fields']` outside the `audit` root (gate G-1: the drawer close and the global mutation invalidation no longer
  re-read it), `staleTime: Infinity`, `retry: false`, `retryOnMount: false` (`auditApi.ts:27`, `:86`). A field's kind
  formats the value (`money` ₼, `cm` metres, `int`, `date`, `instant`, `enum` its value word, else as sent); a failed read
  (404 on the real backend) keeps the LG formatting. The mock file's «Dəyişiklik» cell uses the same catalogue words as
  the table (G-2). Not built: kinds `m2`, `milli`, `gram`, `list` and `id` names (no mock field; AN-350 / AN-352).
- **Money mask rule** (mock, DOC2 BR-123 / BR-124 / BR-125, document 1 money table updated 2026-12-04): for a reader
  without `finance.SEE_MONEY` on the row's farm, `readerJournal` (`src/mocks/handlers/audit.ts:227`, `withoutMoney` from
  `src/mocks/auditFields.ts`) drops each `diff` part of kind `money` and each `lines[].amount` (never sends 0), and it
  does so **before** search, count, export preview and file. So a hidden amount is never found by «Məbləğ» or by the
  typed figure, found = shown, and the file and preview count equal the list (gate R2-1, R2-2). A reader with money read
  on no held farm gets no «Audit jurnalı» type in the drawer and a direct file request is 403 `FORBIDDEN_SCOPE`.
- **LGF3 counts and the cap** (BR-119, BR-124): count «{n} / {totalAll} qeyd», «10 000+» when `totalAllCapped`
  (`AuditView.tsx:192`), «/ —» without `totalAll`; export hint «· 10 000+ sətir» when `rowCountCapped`; the file over the
  cap → 422 `details.cap` → toast «Fayl 10 000 sətirdən çox olardı — tarix aralığını daraldın.», drawer stays open. The
  mock sends `totalAll` / `totalAllCapped` and caps preview and file.
- **LGF4 LG round 2 nits**: R2-1 today's attendance approval stamped no later than the seed time; R2-2 mock `readableBy`
  gives `settings:farm` rows to every reader of the farm and `report` rows to the Menecer; R2-3 `party_deleted` diff =
  the old values → null, the derived create row stays; R2-4 the change line leaves out a part empty on both sides, as
  the detail does.

Gate (with MX, `docs/inventory/gates/lgf-mx-group.md`): e2e before round 1 42 / 42. Round 1 (03:47 - 04:05,
worker-medium) fail 0 bug / 3 risk / 3 nit (G-1 catalogue re-read, G-2 raw enum codes in the mock file, G-3 search did
not find value / field words, G-4 MX-2, G-5 «Gate:» lines, G-6 unanchored dates); fixes `27a63da8`, `236b0b87`. Round 2
(04:31 - 04:46, worker-deep) G-1 .. G-6 fixed, new R2-1 / R2-2 risks (mask after search; file without the per-row mask),
R2-3 / R2-4 nits; closeout `Result: closed`: R2-1 / R2-2 fixed `d2ce8961` (T11b / T11c red then green), R2-3 (en words
idle in an az session, the en chunk loads on a switch) and R2-4 (a global invalidation re-reads the catalogue once on
the mock; on the real backend at most one more 404) closed with reasons. Full vitest 288 files / 4629 tests; pushed
`51c88c7a..36b51e52` (pre-push 288 / 4629, e2e 42 / 42). Gate effort trial: here round 2 (deep) found two risks round 1
(medium) missed, both opened by the G-3 fix or hidden behind a mixed-money setup round 1 did not build.

Real backend (LGF, Sahib, 1280; round 1 fix run 1280 and 390): «giriş» sends `q` alone (200, 0 rows), «login» 105
rows «105 / — qeyd», the catalogue one 404 per session, lines as before.

## Changes 2026-12-06 (group OA, owner answers 2026-12-06)

Slice OA1 (`4029eacc`, budget `022ce972`, docs `b89d86b3` / `040c337d`); inventory `docs/inventory/drafts/oa1-audit.md`
(OA1-1 .. OA1-18, «Build evidence»); tests `src/test/oa1Audit.test.tsx` (+ the lg1 .. lg4 / lgf pins updated to Q678 b /
Q679 b). Group gate `docs/inventory/gates/oa-group.md` round 1 **pass** (0 bug / 0 risk / 4 nit, worker-medium, ~28 min).
Owner answers in `docs/questions/lg.md` (Q677 b, Q678 b, Q679 b, Q685 a).

- **Q678 b — the header orchard narrows the journal.** The list sends `farmId` of the header orchard; «Bütün bağlar»
  sends none (OA1-1). An orchard change is a new read and the rows asked start at 50 again (OA1-2). «İxrac» › «Audit
  jurnalı» preview and file send the same `farmId`; the hint names it («Audit jurnalı — Quba Bağı (yuxarıda seçilmiş
  bağ) · 1 sətir.», «… — bütün bağlar · 3 sətir.»; OA1-3). Mock `farmId` = the mock farm ids `f<n>` (OA1-4).
- **G-1 / OA1-18 (OAF `ca047770`): `totalAll` follows the orchard.** The count «{n} / {hamısı} qeyd» under a picked
  orchard read the reader's every-orchard total (Quba «1 / 129»); the mock `meta.totalAll` now counts the reader's rows of
  the same `farmId` scope without the other filters (`src/mocks/handlers/audit.ts`; Quba «1 / 100», Şamaxı «1 / 28»,
  «Bütün bağlar» «3 / 129»). BR-119 amended (`docs/backend/w9/BACKEND_REQUESTS.md`, `docs/backend/DOC2-2026-12.md`):
  `totalAll` is per the `farmId` scope (`521e2a13`).
- **Q679 b — detail close.** «Audit qeydinin təfsilatı» closes on Escape and on an outside click; focus returns to the
  row's «Ətraflı bax»; Tab stays inside (gate: 880×308 at 1280, 350×371 at 390).
- **Q677 b — backend filters.** «Modul» select (16 choices, no duplicate: «Bağlar & Torpaq» = `land,tenure`, «Reyestr» =
  the 11 `registry:*` codes, sends `module` repeated), «Əməliyyat» select (one choice per action word, 45 on the mock,
  sends `operation`), chip «Yalnız rədd» (`rejected=true`, `aria-pressed`, green on-state). A change of module /
  operation / «Rədd» / orchard starts at 50 rows again; dates / sort keep the rows asked (OA1-11). «× Təmizlə» clears the
  three too, keeps sort and rows asked (OA1-12). The filters ride on the export preview and file. Layout measured: 1280
  two lines, 390 Modul + Əməliyyat on one line, chip below; 0 overlap, no overflow.
- **Real backend:** `farmId` (44 rows on Demo Bağı), `module=land|tenure`, `rejected=true` work; `operation` takes one
  exact code (`audit-list-query.dto.ts:59-63`), so a word like `created` returns 0 rows («giriş etdi» / «çıxış etdi»
  work). Built on Q718 Default a (leave it, the backend fixes it): AN-385 / BR-156 (`operation` repeated, whole code or
  its last part).
- Kept nits: G-3 (the finance-row money mask path lost its test under the Q611 order), G-4 (pins green before the code;
  each slice's new behaviour failed first).

## Open follow-ups

- Owner: Q716 (Modul names of `tenure` / `platform`, Tövsiyəm b «Mülkiyyət / İcarə»), Q718 (operation filter on the
  real backend until BR-156; Tövsiyəm b ≠ Built a) in `docs/questions/oa.md`. Q678 / Q679 answered b and built (OA1);
  Q685 answered a (stays as built, the backend fixes the sort).
- Backend: open BR-119 (amended: `totalAll` per `farmId`) and BR-121; answered by 2026-12-24: BR-156 (AN-385), BR-123 (`qModule`, `qOperation`, `qField`, `qValue`, `qFrom`, `qTo`; money mask before
  search / file), BR-124, BR-125 in document 2 (not sent; waits for Part M Agronomy).

## Live scripts

`scripts/parity/lg/`: map run `lg0-audit-proto.mjs`, real-backend probe `lg0-backend-probe.mjs`, per slice
`lg1-audit-shell-app.mjs`, `lg2-audit-table-proto.mjs` / `-app.mjs`, `lg3-audit-filters-paging-proto.mjs` / `-app.mjs`,
`lg4-audit-detail-export-proto.mjs` / `-app.mjs`; outputs in `scripts/parity/lg/out/`. Gate scripts and outputs in
`scripts/parity/gates/lg/` (`r1-app.mjs`, `r1-proto.mjs`, `r2-app.mjs`).

## Not verified

- The export failure toast on the real backend (test T11 only); the 85vh cap on the real backend; the real backend
  table and modal at 390 after a sort error (gate round 1 «Not verified»).
- Live: a failed next page (500), `sezonbaxis@`, PLATFORM rows (tests only). The capped total and a reader without
  money were run live in LGF on the mock (`lgf-app-mock-*.txt`, `closeout-mock-*.txt`).
- LGF on the real backend: not re-run after the catalogue `retryOnMount` fix in the build run, and not at 390 in the
  build run (the round 1 fix run covered 1280 and 390).
- `audit.exportedFile` in English reads «(1 rows)» for one row (gate round 2 note, not filed as a finding).
