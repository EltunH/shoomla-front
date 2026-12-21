# LIC2 gate round 1 fixes (code)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Do not push. Rules: `scripts/parity/lic/BUILD-BRIEF.md`.
Findings: `docs/inventory/gates/lic2-group.part-a.md`, `part-b.md`, `part-c.md` (read only the rows named below).

Fix, each with a red-then-green test (new file `src/test/lic2R1Fixes.test.tsx`) and a re-run of that control's
behaviour lines (live script `scripts/parity/gates/lic/r1/fixes-live.mjs`, 1280 and 390, in-page fetch wrapper as in
`scripts/parity/gates/lic/r1/part-a/lib.mjs`: `page.route` does not see MSW answers):

1. C-1 (bug): the mock's «today» is the UTC date (`src/mocks/platform.ts:167-184` `dayOffsetIso` / `daysUntil`), the app
   and tests use the local date (`src/features/platform/lib/paymentForm.ts:13-16`). Make every mock date of LIC2
   (payment paidOn «not after today», trialUntil «not before today», alert days, statistics windows) use the local
   calendar date, as the app does. Red test: fake system time at 00:30 local where the UTC date is the day before
   (vi.useFakeTimers + setSystemTime; set it so the case holds in the test TZ), then: paidOn = local today accepted,
   trialUntil = local yesterday refused 422, org alert days counted by local date. Grep the mock for other
   `toISOString().slice(0, 10)` «today» in platform code and fix the same way only inside LIC2 platform mock code.
2. B-1 (nit): row buttons «Ödəniş» / «Limit» on the Lisenziya page 44 px high on every pointer (prototype P:344
   `min-height:44px`): `PlatformLicencesView.tsx:195-208`.
3. A-4 (nit): the void confirm dialog is 880 wide at 1280 (it uses `grows`) with 39 px buttons; make it the same frame as
   the other LIC2a dialogs (540, 44 px buttons), keeping the reason field and the Q717 close rule.
4. A-5 (nit): the farm limit field: prototype has a − / + stepper with 44 px buttons around the number (P:464-471). Add
   it (bounds as the field's current rules: not below used farms R-51, integer), keep typing.
5. A-6 (nit): at 390 «Limiti dəyiş» wraps alone under «Ödəniş qeyd et» on the profile tab: keep both on one row or wrap
   both evenly (match the prototype at 390 if it shows them).
6. B-5 (nit): the Lisenziya page with no rows and no filter says «Süzgəcə uyğun müştəri yoxdur.» and still shows the
   pager «0»: with no filter use the plain empty text (find the existing key for «no customers yet» first) and hide the
   pager when total is 0.
7. B-3 (nit, mock): the customers CSV ignores `sort`, writes `ACTIVE` / `TRIAL` / `SUSPENDED` and `795000.00`. BR-165
   asks for «Aktiv / Sınaq / Dondurulub» and whole manat, in the list's order. Fix the mock export.

Not in scope (closeout handles them as docs or DOC3 points): A-1, A-2, A-3 (shared Modal frame), A-7, A-8, B-2, B-4,
B-6, B-7, C-2 .. C-5. Do not edit the inventory: the orchestrator does.

Hard rules: about 60 tool calls (commit what is green and hand back the rest if near it); never `npm run dev`, the
server on :5173 runs; test / hook output whole to a file under `scripts/parity/gates/lic/r1/out/`, read only
`grep -E "Test Files|Tests |FAIL|failed|Error"`; no heredoc, no python -c; never --no-verify; stage only files you
changed; full vitest once at the end (shared mock change) to a file. Budget over: separate `chore(budget)` commit,
measured + 0.1 KB, first. Commit `fix(platform): LIC2 gate r1 fixes (C-1, B-1, A-4, A-5, A-6, B-5, B-3)`, ending with
the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Report back (short): commit ids, red / green per item, full vitest, live results per item, anything not done.
