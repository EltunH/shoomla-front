# LGF + MX group gate, round 1 - checker brief

You are the round 1 checker of one parity gate over two small groups in the repo `c:\Users\user\Desktop\Shoomla Front`
(branch `feat/finance-17i`):

- LGF, Audit follow-ups (`task_plan.md` «Phase LGF»): inventory `docs/inventory/drafts/lgf-audit-followups.md`
  (19 rows), commits `e11caa3a` (budget), `427a732d`, `e86f16fc`; test `src/test/lgfAuditFollowups.test.tsx`; brief
  `scripts/parity/lg/LGF-BRIEF.md`; the backend requests it follows: `docs/backend/DOC2-2026-12.md` BR-119, BR-121,
  BR-123, BR-124, BR-125 and LG gate round 2 nits R2-1 .. R2-4 (`docs/inventory/gates/lg-group.md`).
- MX, mutation callbacks lost on remount (`task_plan.md` «Phase MX»): inventory
  `docs/inventory/drafts/mx-mutate-remount.md`, findings `scripts/parity/mx/FINDINGS.md`, its commits
  (`git log --oneline -15`), its tests.

Write the report to `docs/inventory/gates/lgf-mx-group.md` in the format of `docs/inventory/gates/lg-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; a success toast from the `mutateAsync` promise; no claim without evidence).
- Both inventories, every row, behaviour table and evidence; the code at the cited lines; the tests and their red
  outputs (`scripts/parity/lg/out/lgf-red*.txt`, `scripts/parity/mx/out/mx-red.txt`).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\audit\` (`audit-reader.helper.ts` for R2-2,
  the DTO whitelist for LGF1) — read only.

## Specific risks to judge with evidence

- LGF1: on the real backend the app sends `q` alone (the new keys only to the mock, `env.isApiMocking`); on the mock
  the word → code expansion (folding İ / I / ı / i), `qFrom` / `qTo` from a typed day / minute / month, «rədd» →
  `forbidden`, the 422 rules; the journal file sends the same keys; `QueryParams` repeated keys do not break other
  callers (grep every caller of the changed `QueryParams` / api client helper).
- LGF2: finance kind words; `GET /v1/audit/fields` read once per session (404 keeps today's words, no re-read); value
  formatting by kind; the money mask for a reader without money read on the row's farm (find such a reader in the
  mock: a custom role or `sezonbaxis@`, check live).
- LGF3: «10 000+» count and export hint when capped (reach the cap state through the live mock module, `?t=` URL from
  `performance` resources); the over-cap 422 toast, drawer open, button enabled again.
- LGF4: no future journal row at any local hour (attendance seed); `settings:farm` / `report` readers vs
  `audit-reader.helper.ts`; `party_deleted` old values and the create row kept; the change line without empty parts.
- MX: for each site, the remount really happens in the app path the inventory names, and after the fix the toast /
  close / navigate still happens once, the error path still shows its error and keeps the dialog as before
  (`ConfirmDialog` / `useInFlight` contract), double click sends one request; the SidebarNav logout: the next user's
  landing page.
- Regressions: other readers of every shared helper the two groups changed (grep), LG1 .. LG4 tests, the export drawer.

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner `sahib@shoomla.az`, password
`demo1234`). `/audit` as Owner at 1280 and 390: search («giriş», «login», a date) sends `q` only, 200, no contract error;
the catalogue 404 once; export hint. Log in ONCE; in-app navigation only (a reload or `goto` ends the session, BR-02);
never click a sortable audit head (Q685 error state); no writes. If it does not answer, write «real backend: down».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/lgf-mx/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/lgf-mx/*.mjs` and outputs in
  `scripts/parity/gates/lgf-mx/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content. No subagents.
- Walk EVERY row of both inventories. Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q676 .. Q685 and older
  answers first). Finish well before ~120 tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
