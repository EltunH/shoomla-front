# LGF + MX group gate, round 2 - confirmation brief

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Round 1 report: `docs/inventory/gates/lgf-mx-group.md`
(fail: 0 bug, G-1 / G-2 / G-3 risk, G-4 / G-5 / G-6 nit). Round 2 confirms the round 1 fixes and checks only the controls
that read the changed data or the changed helper (project `CLAUDE.md` «Slice run order» (4); `docs/process/PARITY_GATE.md`
«Round limit»). Read the round 1 brief `scripts/parity/gates/lgf-mx/BRIEF.md` for the environment, the real backend
rules (ONE login on 5180, in-app navigation only, a reload or `goto` ends the session, do NOT click a sortable audit head:
Q685 error state, no writes) and the prohibitions; they all apply.

## What changed (fix commit `27a63da8`; docs commit after it: `git log -3 --format='%h %s'`)

- G-1: `src/features/audit/api/auditApi.ts`: the catalogue key is `auditKeys.fields = ['audit-fields']`, outside the
  `audit` root that `AuditView.tsx:286` (drawer `onClose`) and `src/shared/api/queryClient.ts:31` (every mutation
  success) invalidate; `staleTime: Infinity`, `retry: false`, `retryOnMount: false` unchanged. Readers:
  `components/AuditTable.tsx:45`, `components/AuditDetail.tsx:45`.
- G-2: `src/mocks/handlers/exports.ts` `auditCsv`: `changeLine(row, az, farms, AUDIT_FIELDS)` (the mock catalogue
  `src/mocks/auditFields.ts`).
- G-3: `src/features/audit/search.ts` `searchKeys` adds `qField` (words of `audit.fields.*` for `FIELD_KEYS`, now
  exported from `change.ts`, az + en) and `qValue` (words of `audit.values.<field>.<CODE>`, az + en, codes once);
  `auditApi.ts` `searchQuery` sends every code key on the mock only (`env.isApiMocking`), `q` alone otherwise; the
  journal list and the export drawer (`AuditView.tsx:279`) both use it. Mock `src/mocks/handlers/audit.ts`: `qField` /
  `qValue` validated like `qModule` (only with `q`, at most 50, each at most 100) and ORed in `matcher` (a field of a
  diff part with a non-null side; a value equal to a part's old or new). `src/mocks/contractDrift.ts` lists both
  `pending`. DOC2 BR-123 amended (Request, «What the app will send», Done when, Source, the «Checked» table, «Open
  points», Appendix A «Fields» / «Values»).
- G-4: `src/features/registry/components/TaskNormCell.tsx` NormInput: the saved toast and the refusal / error branches
  follow `mutateAsync(...).then(ok, err)` instead of per-call callbacks.
- G-5: `docs/inventory/drafts/lgf-audit-followups.md` and `mx-mutate-remount.md` carry `Gate:
  docs/inventory/gates/lgf-mx-group.md` (format `scripts/check-inventory.mjs:34-36`).
- G-6: `search.ts` `rangeOf`: the three date patterns are anchored to the whole trimmed text and take one-digit day,
  month and hour.
- Tests: `src/test/lgfMxR1Fix.test.tsx` R1-1 .. R1-7 (red `scripts/parity/gates/lgf-mx/out/fix-r1-red.txt`, green
  `out/fix-r1-green.txt`), `src/test/lgfAuditFollowups.test.tsx` T1 .. T3 expect the two new keys. Full vitest
  `out/fix-r1-full-vitest.txt`. Builder's live run `scripts/parity/gates/lgf-mx/fix-r1.mjs`, outputs
  `out/fix-r1-mock-1280.txt`, `out/fix-r1-mock-390.txt`, `out/fix-r1-backend.txt`. Inventory evidence: LGF «Gate round 1
  fixes», MX rows MX-2 and «Evidence».

## Check (fresh eyes; do not trust the builder's outputs, re-measure)

1. Run `npx vitest run src/test/lgfMxR1Fix.test.tsx src/test/lgfAuditFollowups.test.tsx src/test/oa8HandNorm.test.tsx
   src/test/lg4AuditDetailExport.test.tsx` and read the red file: each R1 test failed for its own reason before the code.
2. G-1, mock 5173 and real backend 5180 at 1280 and 390: count `GET /v1/audit/fields` per session through: page load,
   a search, a detail open / close, the export drawer «Ləğv et», an «İxrac et» file (mock only), a write elsewhere then
   back to the journal (mock only), leaving `/audit` and returning. Expect one read per session (mock 200, backend 404
   once). Also judge the paths the fix does not cover: the app's global `invalidateQueries()` with no key
   (`src/features/farm-scope/api/farms.ts:30`, `farmSettings.ts:254, 271, 354, 413`) and a logout + new login
   (`queryClient.clear()`: a new session reads once again). Check that the table and the detail still word the values
   from the catalogue after each step.
3. G-2, mock: the «Audit jurnalı» file of the Sahib (wide window from 2020-01-01, no search and with «Gözləyir»): every
   «Dəyişiklik» cell equals the table line (cell `title`) of the same row; no raw `PENDING` / `CONFIRMED` / `CANCELLED`
   / `VOID` / `INCOME` / `EXPENSE` / `CAPEX` after «Status:» / «Növ:»; amounts in ₼ as the table. Also as the Menecer
   and the Mühasib. Note (not a round 1 finding, judge it): the file path in `rowsOf` takes the journal rows before the
   table's money mask (`handlers/audit.ts` masks only the list answer) - whether a reader without money read can reach
   the audit file at all (`EXPORT_TYPES` money flag, drawer filter) and, if so, whether the file shows «Məbləğ».
4. G-3, mock at 1280 and 390, Sahib, window from 2020-01-01: for «Gözləyir», «Məbləğ», «Sərmayə», «təsdiqləndi»,
   «ləğv edildi», «Status», «giriş», an en word («Pending»), a field word that names two fields («Tarix»): the sent keys
   and found = shown (every row whose shown module · operation · change · time holds the word is in the answer, and no
   row outside them), as round 1 counted (`r1-mock.mjs` `coverage`). The export preview / file carry the same keys
   (`exports/preview` URL) and the hint count equals the list count. The count chip, «Daha … göstər» with a search, the
   3-character hint, the mock 422 for `qField` / `qValue` without `q`. Real backend: «Gözləyir», «Məbləğ» send `q`
   alone (keys `from,to,q,page,limit`), 200, no contract error.
5. G-4, mock at 1280 and 390, Sahib on `/registry/tasks`: «Kölgələmə toru» norm 450 then blur, Enter, a double Enter
   (one PUT), Escape, the same value again (no PUT); a forced 404 (the «refused» text), a forced 422 on `normMilli`
   (the invalid text), a forced 500 (the error toast); the input busy (`readOnly`, `aria-busy`) while the PUT runs; the
   PUT held and the page left before the answer: the toast once. Force answers on the running MSW worker as
   `r1-mx.mjs` does.
6. G-6, mock: «3.12.2026», «03.12.2026», «12.2026», «3.12.2026 9:05», «03.12.2026 14:05» send that day / month /
   minute; «2026», «12.2026x», «123.12.2026», «31.02.2026», «3.13.2026», «3.12.2026 24:00» send no `qFrom` / `qTo`;
   «3.12» sends nothing (the hint). Compare the found rows of the one-digit and padded forms.
7. G-5: `npm run guards` passes; both inventories name the report on their «Gate:» line.

Append a section «Round 2» to `docs/inventory/gates/lgf-mx-group.md` (date, checker, wall time, per finding «confirmed
fixed» / «kept, reason holds» / «not fixed» with evidence, any NEW finding as `R2-n` with severity) and set the top
«Result:» to `pass` only if no bug / risk is open. Scripts `scripts/parity/gates/lgf-mx/r2-*.mjs`, outputs `out/r2-*.txt`.

Rules (repeat): never heredoc (not even empty), `python -c`, `python -`, `node -e`, `sed -i`, `printf >>` or
PowerShell Set-Content; Write / Edit tools only; edit no repo file except the gate report; no git add / commit; no
subagents; never start, stop or kill a server or a process by name; finish well before ~80 tool calls.

Final message: Result, each finding's status in one line, new findings, wall time.
