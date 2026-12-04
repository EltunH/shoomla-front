# Inventory: audit follow-ups from backend document 2 and the LG gate round 2 nits (group LGF, slices LGF1 .. LGF4)

Status: draft (built 2026-12-04, group LGF; group gate `docs/inventory/gates/lgf-mx-group.md` closed 2026-12-04 by round 2
and `docs/inventory/gates/lgf-mx-group.closeout.md`)
Gate: docs/inventory/gates/lgf-mx-group.md
Scope: `task_plan.md` «Phase LGF». The frontend changes backend document 2 (`docs/backend/DOC2-2026-12.md` «Open points»,
lines 573-582; items BR-119 :151-182, BR-121 :242-293, BR-123 :184-240, BR-124 :370-466, BR-125 :328-368) assumes, and
the LG group gate round 2 nits R2-1 .. R2-4 (`docs/inventory/gates/lg-group.md:119-122`). No new prototype element: the
rows change what the existing Audit screen (LG1 .. LG4) sends, words or counts; the screen's measurements stay those of
the LG inventories (map `wiki/prototype/Audit Logic.md` §3 search P:10129, §4 count P:2858 / P:17147, §7 detail
P:10145-10168, §9 module words P:16317, §10 export P:14232-14284).
Code read: `src/features/audit/` (labels.ts, change.ts, window.ts, api/auditApi.ts, components/AuditView.tsx),
`src/features/exports/` (exportsApi.ts, ExportDrawer.tsx), `src/mocks/audit.ts`, `src/mocks/handlers/audit.ts`,
`src/mocks/handlers/exports.ts:113-232`, `src/mocks/journal.ts`, `src/mocks/attendance.ts:60-132`,
`src/mocks/contractDrift.ts`, `src/shared/api/apiClient.ts:16,46-53`.
Backend read: `src/modules/audit/utils/audit-reader.helper.ts:18-75` (`AUDIT_SOURCE_SUBJECTS`),
`src/modules/registry/services/party.service.ts:26,200-215,222` (`party_deleted` diff), `src/app.module.ts`
(`forbidNonWhitelisted`, per BUILD-BRIEF.md).

## Decision: the search keys go to the mock only (LGF1)

The real backend refuses an undeclared query key with 422 (`forbidNonWhitelisted`). LG2's `sort` (Q682 a) is sent to
both backends and the real one answers the Q685 error state on a head click: one click, the user's own act. The search
is different: every typed word that matches a module or operation word, and every typed date, would add a key, so the
search that today answers 200 on the real backend (`q=login` 99 rows, `lg3-…-backend.txt:6-8`) would turn into an error
for most words people type. So the app adds `qModule` / `qOperation` / `qFrom` / `qTo` only when it runs on the mock
(`env.isApiMocking`); on the real backend it sends `q` alone, as today. The four keys are listed in
`src/mocks/contractDrift.ts` as `pending` (BR-123), so the mock contract guard lets them through. Nothing new is filed:
BR-123 already asks for them; once the backend has them the gate `env.isApiMocking` goes (one line in `auditApi.ts`).
The export (`GET /v1/exports?type=audit`) follows the same rule (BR-123 «on the list and the export»).

## Decision: the field catalogue is read on both backends (LGF2)

`GET /v1/audit/fields` (BR-125 proposal) is a pending route (`contractDrift` kind `route`, BR-125), read once per session
with no retry; on the real backend it answers 404 and the app formats as today (raw code fallback, `change.ts` rules).
Only the mock serves it. The mock keeps the one `finance` module code (BR-121 is the backend's: sub-codes or
`financeKind`, its choice); the app gets the words of the six `finance:<kind>` codes so either answer reads right.

## Element rows

| id     | element / change                                                                                                                                                                                                                                                     | source                                                                                                                       | ending                                                                                                                                            |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| LGF1-1 | Typed text folded (i, ı, I, İ one letter, then lower case) and looked up in the module words (az and en): each word that contains it adds its code to `qModule`                                                                                                      | DOC2 :218-227, Appendix A :620-647, `labels.ts:9-41`                                                                         | built (T1, T2; mock only, see decision)                                                                                                           |
| LGF1-2 | The same for the operation words: the whole code or the last part to `qOperation`; «rədd edildi» / «refused» adds `forbidden`                                                                                                                                        | DOC2 :208-210, :223-227, Appendix A :649-703, `labels.ts:47-122`                                                             | built (T1, T2)                                                                                                                                    |
| LGF1-3 | «DD.MM.YYYY HH:mm» → `qFrom` / `qTo` that minute, «DD.MM.YYYY» that day, «MM.YYYY» that month, in the browser's zone; an impossible date adds none                                                                                                                   | DOC2 :211-212, :226-227, `window.ts:18-29`                                                                                   | built (T3; anchored, one-digit parts: gate G-6, R1-7)                                                                                             |
| LGF1-4 | Text without 3 letters or digits in a row («03.12») sends nothing, the hint shows (as LG3)                                                                                                                                                                           | DOC2 :228-229, `auditApi.ts:28-31`, LG3-3                                                                                    | built (T3, LG3 T2 unchanged)                                                                                                                      |
| LGF1-5 | The keys go out only on the mock; on the real backend `q` alone                                                                                                                                                                                                      | decision above                                                                                                               | built (T4)                                                                                                                                        |
| LGF1-6 | The export of the journal carries the same keys (mock)                                                                                                                                                                                                               | DOC2 :201, :390                                                                                                              | built (T5)                                                                                                                                        |
| LGF1-7 | Mock `/v1/audit`: the four keys, OR with the text match; `q` also over `docNo` and `reason`; the fold on both sides; a key without `q` → 422; `qFrom` / `qTo` both or neither; `qFrom` after `qTo` → 422 `3.15.5-range`; at most 50 values of at most 100 characters | DOC2 :200-221, :233-238                                                                                                      | built (T6, T7)                                                                                                                                    |
| LGF2-1 | Words of `finance:income` Gəlir / Income, `finance:expense` Məsrəf / Expense, `finance:capex` Sərmayə / Capex, `finance:cash` Kassa & Balanslar / Cash & Balances, `finance:cost` Maya / Cost, `finance:damage` Ziyan / Loss                                         | DOC2 :260-271, :645-647 (az from P:16317, P:12227, P:13871); en words of the finance tabs (`en.json` `modes.ZIYAN` / `MAYA`) | built (T8)                                                                                                                                        |
| LGF2-2 | Field catalogue `GET /v1/audit/fields` read once per session; a field's kind decides the value: `money` ₼, `cm` metres, `int` a number, `date` a day, `instant` a time, `enum` its value word (a value without a word as sent); a failed read formats as today       | DOC2 :340-348, `change.ts:19-27`                                                                                             | built (T9, T10); kinds `m2`, `milli`, `gram`, `list` shapes and `id` names have no mock field: not built (the backend's catalogue will name them) |
| LGF2-3 | Mock `/v1/audit` leaves out each `diff` part of kind `money` and the `amount` member of each `lines[]` element for a reader without money read on the row's farm (never 0)                                                                                           | DOC2 :353-367, document 1 «How a hidden amount is sent» item 1                                                               | built (T11)                                                                                                                                       |
| LGF3-1 | Count «{n} / {hamısı} qeyd»: the second figure from `meta.totalAll`, «10 000+» when `totalAllCapped`                                                                                                                                                                 | DOC2 :162-169, :559-560, :582, `AuditView.tsx:186-187`, P:2858                                                               | built (T12)                                                                                                                                       |
| LGF3-2 | Mock `/v1/audit` sends `totalAll` (the reader's journal with no filter and no window, capped at 10 000) and `totalAllCapped`                                                                                                                                         | DOC2 :162-180                                                                                                                | built (T13)                                                                                                                                       |
| LGF3-3 | Export hint «… · 10 000+ sətir» when the preview's `rowCountCapped`                                                                                                                                                                                                  | DOC2 :400-405, :581                                                                                                          | built (T14)                                                                                                                                       |
| LGF3-4 | The file over the cap: 422 `VALIDATION` with `details.cap` → its own toast «… 10 000 sətirdən çox … tarix aralığını daraldın», the drawer stays                                                                                                                      | DOC2 :400-405, :581                                                                                                          | built (T14)                                                                                                                                       |
| LGF3-5 | Mock export: preview `rowCount` capped + `rowCountCapped`; the file over the cap → 422 `details {cap: 10000}` (rule `3.15.3-export-cap`, the mock's name)                                                                                                            | DOC2 :400-403                                                                                                                | built (T15)                                                                                                                                       |
| LGF4-1 | R2-1: the attendance seed stamps today's approval no later than the seed time (was `${today}T09:00Z`, a future row before 13:00 Baku)                                                                                                                                | gate :119, `attendance.ts:80`                                                                                                | built (T16)                                                                                                                                       |
| LGF4-2 | R2-2: mock `readableBy`: `settings:farm` rows to every reader of the farm, `report` rows to a reader of Sahə işləri and Bağlar & Torpaq (the Menecer)                                                                                                                | gate :120, `audit-reader.helper.ts:30-31`                                                                                    | built (T17)                                                                                                                                       |
| LGF4-3 | R2-3: `party_deleted` diff = the record's old values (`name`, `type`, `legalForm`, `category`, `phone`, `address`, `taxId`, `note`, `active` → null); a deleted record's derived rows stay                                                                           | gate :121, `party.service.ts:26,208-215,222`                                                                                 | built (T18)                                                                                                                                       |
| LGF4-4 | R2-4: the change line leaves out a part whose old and new are both empty, as the detail does                                                                                                                                                                         | gate :122, `change.ts:43-45` against `:95-96`                                                                                | built (T19)                                                                                                                                       |

## Behaviour table

| input / action                                                    | expected                                                                                                     | source                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------- |
| type «giriş» (mock)                                               | `q=giriş&qModule=auth&qOperation=login`                                                                      | DOC2 :233               |
| type «GİRİŞ» (mock)                                               | the same keys (fold)                                                                                         | DOC2 :218-221, :236-237 |
| type «yaradıldı» (mock)                                           | `qOperation` = created, planned, transfer                                                                    | DOC2 :234-235           |
| type «Reyestr» (mock)                                             | `qModule=registry` only                                                                                      | DOC2 :235-236           |
| type «refused» / «rədd»                                           | `qOperation=forbidden`                                                                                       | DOC2 :210, :225         |
| type «sahib» (mock)                                               | `q=sahib` alone (no word holds it)                                                                           | DOC2 :213               |
| type «03.12.2026» (mock)                                          | `qFrom=2026-12-03T00:00:00<zone>`, `qTo=2026-12-03T23:59:59.999<zone>`                                       | DOC2 :226-227, :236     |
| type «03.12.2026 14:49»                                           | `qFrom=…T14:49:00<zone>`, `qTo=…T14:49:59.999<zone>`                                                         | DOC2 :227               |
| type «12.2026»                                                    | `qFrom=2026-12-01T00:00:00<zone>`, `qTo=2026-12-31T23:59:59.999<zone>`                                       | DOC2 :227               |
| type «31.02.2026»                                                 | no `qFrom` / `qTo` (no such day); `q` as typed                                                               | own rule                |
| type «03.12»                                                      | no request, the hint                                                                                         | DOC2 :228-229           |
| type «giriş» (real backend, `isApiMocking` false)                 | `q=giriş` alone                                                                                              | decision                |
| export with «giriş» (mock)                                        | preview and file carry `qModule=auth&qOperation=login`                                                       | DOC2 :201               |
| mock `?qModule=auth` without `q`                                  | 422 `details[0].field = qModule`                                                                             | DOC2 :202-203, :238     |
| mock `?q=xyz1&qFrom=…` without `qTo`                              | 422 `details[0].field = qTo`                                                                                 | DOC2 :211               |
| mock `?q=xyz1&qFrom` after `qTo`                                  | 422 rule `3.15.5-range`                                                                                      | DOC2 :212               |
| mock `?q=Sİ-003` / `?q=sİ-003`                                    | the rows with that `docNo`                                                                                   | DOC2 :215, :237         |
| a `finance:expense` row                                           | Modul «Məsrəf» (az) / «Expense» (en)                                                                         | DOC2 :263               |
| a `finance:<unknown>` row                                         | «Maliyyə» (part before «:»)                                                                                  | `labels.ts:37-41`       |
| catalogue says `finance` `amount` `money`                         | «Məbləğ: 14 000,00 ₼»-style money text                                                                       | DOC2 :341, :363         |
| catalogue says `land` `status` `enum`, value ACTIVE               | the word of `audit.values.status.ACTIVE`; a value with no word as sent                                       | DOC2 :343-345, :362     |
| catalogue says `x` `int` / `date` / `instant`                     | `formatNumber` / `formatDate` / `formatDateTime`                                                             | DOC2 :341-343           |
| catalogue read fails (404 on the real backend)                    | today's formatting (`…Cm` metres, `amount` ₼, day / instant patterns, farm names, else as sent)              | `change.ts:19-27`       |
| mock: reader without money on the row's farm reads a finance row  | no `amount` part, no `lines[].amount`; with money the row unchanged                                          | DOC2 :366-367           |
| `meta.totalAll` 300                                               | «144 / 300 qeyd»                                                                                             | DOC2 :163               |
| `meta.totalAll` 10 000, `totalAllCapped` true                     | «… / 10 000+ qeyd»                                                                                           | DOC2 :166, :559         |
| no `totalAll`                                                     | «… / — qeyd» (as LG1)                                                                                        | LG1-24                  |
| export preview `rowCount` 10 000, `rowCountCapped` true           | hint «Audit jurnalı — bütün bağlar · 10 000+ sətir. …»                                                       | DOC2 :402               |
| export file 422 with `details.cap`                                | toast «Fayl 10 000 sətirdən çox olardı — tarix aralığını daraldın.», drawer stays open, button enabled again | DOC2 :402-405           |
| export file any other failure                                     | the general «Fayl hazırlanmadı …» toast (as LG4)                                                             | LG4 T11                 |
| mock journal over 10 000 rows: preview / file                     | `rowCount: 10000, rowCountCapped: true` / 422 `details.cap` 10000                                            | DOC2 :461-462           |
| mock journal read before 09:00Z today                             | no row later than now                                                                                        | gate R2-1               |
| Menecer exports the journal                                       | his list shows the «Hesabat · ixrac» row                                                                     | gate R2-2               |
| Mühasib / Menecer read a `settings:farm` row of a held farm       | listed                                                                                                       | gate R2-2               |
| Sahib deletes a party                                             | `party_deleted` with the old values → null; `party_created` still listed                                     | gate R2-3               |
| a create row with an empty field                                  | the line leaves that field out (the detail already does)                                                     | gate R2-4               |
| journal open, export drawer «Ləğv et» / after a file / any write  | the list is read again; `GET /v1/audit/fields` is not (one read per session; a 404 not re-read)              | gate LGF + MX G-1       |
| mock audit file of the Sahib                                      | each «Dəyişiklik» cell = the table line (catalogue words: «Status: Gözləyir → Təsdiqləndi», no raw codes)    | gate LGF + MX G-2       |
| type «Gözləyir» / «ləğv edildi» (mock)                            | `qValue=PENDING` / `qValue=CANCELLED&qValue=VOID` next to the other keys                                     | gate LGF + MX G-3       |
| type «Məbləğ» / «Status» / «giriş» (mock)                         | `qField=amount` / `qField=status` / `qField=lastLoginAt` (the «Son giriş» field) next to the other keys      | gate LGF + MX G-3       |
| type «Sərmayə» / «təsdiqləndi» (mock)                             | `qModule=finance:capex&qValue=CAPEX` / `qOperation=approved&qValue=CONFIRMED`; found = shown                 | gate LGF + MX G-3       |
| mock `?q=…&qField=amount` / `&qValue=PENDING`; `qValue` without q | the rows whose shown diff has that field / that value in old or new (OR); 422 without `q`                    | gate LGF + MX G-3       |
| type «Gözləyir» (real backend)                                    | `q=Gözləyir` alone (no `qField` / `qValue`)                                                                  | decision, G-3           |
| type «3.12.2026» / «3.12.2026 9:05»                               | that day / that minute (one-digit day, month, hour taken), not the month «12.2026» inside it                 | gate LGF + MX G-6       |
| type «2026» / «12.2026x» / «123.12.2026»                          | no `qFrom` / `qTo` (the whole text must be the date)                                                         | gate LGF + MX G-6       |
| money off on f1: type «Məbləğ» / an amount of an f1 row (mock)    | no f1 row found by `qField=amount` or by its hidden amount; found = shown (the row is matched as masked)     | gate LGF + MX R2-1      |
| money off on f1 only: «Audit jurnalı» file / preview (mock)       | the file shows no amount of an f1 row, as the table; preview count = list count for the same keys            | gate LGF + MX R2-2      |
| money off on every held farm: the export drawer                   | no «Audit jurnalı» type; a direct file request 403 `FORBIDDEN_SCOPE`                                         | gate LGF + MX R2-2      |

## Tests to write first (red before the code)

`src/test/lgfAuditFollowups.test.tsx`: T1 word → module / operation codes (giriş, GİRİŞ, yaradıldı, Reyestr, refused,
sahib); T2 en words (Sign-in → auth); T3 dates (day, minute, month, impossible day, «03.12» not sent); T4 real backend
sends `q` alone; T5 export keys; T6 mock OR match (keys, docNo, reason, fold); T7 mock 422s; T8 finance kind words az /
en and the fallback; T9 catalogue kinds (money, int, enum word, enum raw fallback); T10 a failed catalogue read keeps
today's text; T11 mock money mask; T12 count «/ 300» and «/ 10 000+»; T13 mock `totalAll`; T14 export hint capped and
the cap toast; T15 mock export cap; T16 seed no future row; T17 `readableBy` settings:farm and report; T18 party delete
diff and kept create row; T19 the line leaves out empty parts.

## New questions (not numbered)

None: every row follows document 2 or the gate finding.

## API needs to file

None new: BR-119, BR-121, BR-123, BR-124, BR-125 (AN-347, AN-349, AN-351, AN-174, AN-352) already carry them.

## Build evidence (LGF, 2026-12-04)

- Tests: `src/test/lgfAuditFollowups.test.tsx`, 22 tests. Red first: `scripts/parity/lg/out/lgf-red.txt` (19 red, 3
  green by design: T4 real backend `q` alone, T10b raw fallback, T12 the count already read `totalAll`); the T10b
  re-read case red in `scripts/parity/lg/out/lgf-red-t10b.txt` (3 reads of the catalogue, then `retryOnMount: false`).
  Green after the build (22 / 22). LG1 .. LG4 tests: the `/v1/audit` request recorders match the list path exactly now
  (`/\/v1\/audit$/`, the catalogue route sits under it), and LG2 T5 / LG4 T3 expect the catalogue's status words
  («Təsdiqləndi → Ləğv edildi»; without a catalogue the codes, LGF T10b).
- Live, mock (`scripts/parity/lg/lgf-app.mjs`, out `lgf-app-mock-1280.txt`, `lgf-app-mock-390.txt`): «giriş» / «GİRİŞ»
  → `qModule=auth&qOperation=login` 1 row; «yaradıldı» → `qOperation=created,planned,transfer`; «Reyestr» →
  `qModule=registry`; «Məsrəf» → `qModule=finance:expense`; today «DD.MM.YYYY» → `qFrom` / `qTo` the day's edges, 3 rows;
  «03.12» no read; the export preview carries the same keys; count «3 / 129 qeyd»; catalogue read once (200, 19 fields);
  finance lines «Status: Təsdiqləndi → Ləğv edildi», «Növ: Sərmayə · Məbləğ: 1 800 ₼»; after 10 001 rows «10 000+ /
  10 000+ qeyd», hint «· 10 000+ sətir», the file 422 → toast «Fayl 10 000 sətirdən çox olardı — tarix aralığını
  daraldın.», drawer open, button enabled; the Menecer's own export row first in his list («Hesabat · ixrac»), today's
  attendance approval stamped at the seed time, not 13:00; the Mühasib with money off: «Növ: Sərmayə» without «Məbləğ».
  No contract error; the one 401 `POST /v1/auth/refresh` is the login page's own first refresh (before any change).
- Live, real backend (one Sahib login, `lgf-app-backend.txt`, 1280): «giriş» → `q=giriş` alone, 200, 0 rows; «login»
  → 200, 105 rows, «105 / — qeyd · göstərilir 50»; the catalogue `GET /v1/audit/fields` 404 and the lines as before
  («Son giriş: 04.12.2026 00:50 → 04.12.2026 02:46»); export hint «· — sətir» (preview 404, as LG4). The run showed two
  404 reads of the catalogue per visit: fixed with `retryOnMount: false` (T10b red → green); not re-run live (one login
  per session rule). Not run on the real backend at 390 (one login).
- Full `npx vitest run` after the commit `427a732d`: 287 files, 4614 tests passed
  (`scripts/parity/lg/out/lgf-full-vitest.txt`). Commits: `e11caa3a` budget (app 751.0, mock 328.3 KB), `427a732d` build.
- Not built (stated in LGF2-2): kinds `m2`, `milli`, `gram`, `list` element words and `id` names (no mock field; the
  backend's catalogue names them, AN-350 / AN-352); enum words exist for `status` and `kind` only (others show the code).

## Gate round 1 fixes (2026-12-04, `docs/inventory/gates/lgf-mx-group.md`)

- G-1 (LGF2-2): the catalogue key is `['audit-fields']`, outside the `audit` root the drawer close
  (`AuditView.tsx:286`) and the global `MutationCache` `onSuccess` (`queryClient.ts:31`) invalidate; `staleTime:
Infinity`, `retry: false`, `retryOnMount: false` as before (`auditApi.ts`).
- G-2 (LGF2-2, LG4-35): the mock audit file calls `changeLine(row, az, farms, AUDIT_FIELDS)` (`handlers/exports.ts`).
- G-3 (LGF1-1, LGF1-2): `searchKeys` adds `qField` (the `audit.fields.*` words of `FIELD_KEYS`, az + en) and `qValue`
  (the `audit.values.<field>.<CODE>` words, az + en, codes once); `searchQuery` sends them on the mock only; the mock
  validates them as `qModule` (only with `q`, at most 50, each at most 100) and ORs them (a field of a shown diff part,
  a value in its old or new); `contractDrift` lists both `pending` (BR-123). DOC2 BR-123 amended.
- G-6 (LGF1-3): the three date patterns are anchored to the whole trimmed text and take a one-digit day, month or hour.
- Tests: `src/test/lgfMxR1Fix.test.tsx` R1-1 .. R1-7 (R1-6 is MX-2 / G-4, in `mx-mutate-remount.md`). Red first:
  `scripts/parity/gates/lgf-mx/out/fix-r1-red.txt` (7 failed: R1-1 two catalogue reads, R1-2 raw codes in the file,
  R1-3 no `qValue`, R1-4 the contract guard refusing `qValue`, R1-5 «Gözləyir» found 0 of 26, R1-6 no toast after the
  unmount, R1-7 «3.12.2026» no day range). LGF T1 .. T3 now expect the two new keys (`giriş` / `Sign-in` also name
  the «Son giriş» field). Green: `out/fix-r1-green.txt` (14 files that read the changed helpers, 197 tests).
- Live mock (`scripts/parity/gates/lgf-mx/fix-r1.mjs`, `out/fix-r1-mock-1280.txt`, `-390.txt`): found = shown, 0
  missing, 0 extra: «Gözləyir» 26, «Məbləğ» 24, «Sərmayə» 2, «təsdiqləndi» 9, «ləğv edildi» 3, «giriş» 1, «Status» 28;
  «4.12.2026» = «04.12.2026» (that day, 3 rows), «12.2026» the month, «24.09.2026 12:00» 68, «2026» no range, «3.12»
  no read; the catalogue read once (200) through the drawer cancel, a file, a norm write and the way back; the file's
  first «Dəyişiklik» cell = the table line «Status: Gözləyir → Təsdiqləndi», 0 raw codes in 26 rows; width 1280 / 390.
- Live real backend (`out/fix-r1-backend.txt`, one login, 1280 then 390): every search sent `from,to,q,page,limit`
  only, no failed `/v1/audit` read; the catalogue one 404 for the whole session (after the detail and the drawer
  cancel at both widths); width 1280 / 390.
- Full `npx vitest run` after `27a63da8`: 288 files, 4627 tests passed
  (`scripts/parity/gates/lgf-mx/out/fix-r1-full-vitest.txt`). Bundle app 751 / 751, mock 328.3 / 328.3 KB: no raise.
