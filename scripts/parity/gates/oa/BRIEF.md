# OA group gate, round 1 - checker brief

You are the round 1 checker of the parity gate for group OA (the owner's answers of 2026-12-06), in the repo
`c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Plan: `task_plan.md` «Phase OA». Owner answers: `docs/questions/owner-open-2026-12-05.md` and the «Cavab:» lines of
  `docs/questions/lg.md` (Q677, Q678, Q679), `ff.md` (Q674, Q675, Q684), `ag.md` (Q688), `MORNING_QUESTIONS.md` Q611
  (the owner's own rule on its «Cavab:» line); follow-up questions `docs/questions/oa.md` Q716 .. Q719 (Default /
  Built stand). Each question's «Built:» line says what was built.
- Inventories (walk EVERY row): `docs/inventory/drafts/oa1-audit.md`, `oa2-kassa-dashboard.md`,
  `oa3-agronomy-quarter.md`, `oa4-money-finance.md`, `oa5-noparty-last-date.md` (each has «Build evidence»).
- Commits: `git log --oneline -25` (OA1 `022ce972` `4029eacc` `b89d86b3`; OA2 `f7b57fd4` `1870350b` `0ed54479`; OA3
  `1abbd180` `9d2ba9f8` `502b1e3d`; OA4 `758be1b6` `0b38ff60` `e43da43a`; OA5 after them). Tests
  `src/test/oa1*.test.tsx` .. `oa5*.test.tsx` and the older LG / FF / AG / RE / BG tests the builders changed (listed
  in each inventory's «Build evidence»: judge that each change follows the owner's answer and does not just silence a
  real regression). Live outputs `scripts/parity/oa/out/`. e2e by hand: `scripts/parity/oa/out/e2e-pre-gate.txt`.
- Build brief: `scripts/parity/oa/BUILD-BRIEF.md` (what each answer means).

Write the report to `docs/inventory/gates/oa-group.md` in the format of `docs/inventory/gates/av-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified», a last «Overall …:» line that starts with pass / fail).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; the backend calculates, a missing value shows «—»; mock values derive from the mock's own
  data; frontend logic first: a feature the backend lacks is built on the mock with a BR in
  `docs/backend/DOC2-2026-12.md` Part Q).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\` — read only.

## Specific items to judge with evidence

- OA1 Audit: header orchard → `farmId` on the list and the export (none under «Bütün bağlar»; re-read on change);
  detail closes on Escape and an outside click, focus back to «Bax»; the new module / operation / «Yalnız rədd» filters
  with search, dates, «× Təmizlə», paging; Q677 owner condition: no overflow, overlap or sideways scroll at 390, tidy at
  1280 (measure every control yourself). Real backend: operation filter behaviour (Q718 Default a).
- OA2 Kassa / dashboard: dashboard «Verəcək», its «kənar» line and «Olacaq pul» show the backend figures (no app sum);
  «Bütün bağlar» per-orchard «Təchizatçısız» lines (names, order last, chips «Hamısı» / «Təchizatçı» only, no «Ödə»);
  OA5 `lastDate`. Compare with the prototype (8090, owner data) where it applies; residual differences per Q675 a /
  Q648 b are not findings.
- OA3 Agronomy: quarter optional, «— bütün bağ (hər {term})» on each orchard term (kvartal / parsel), no `parcelId`
  sent, the card «bütün bağ» (Q719 Default a), search, «İş qeydinə çevir» from a whole-orchard recommendation.
- OA4 Q611: role editor for every role kind; the switch hidden at Finance ≥ «Baxır», the toast on a raise with money
  off, lowering keeps money on; a stored inconsistent role; every money reader (field work, materials, exports, audit,
  alerts, search) still right for each demo role. Shared helper `seesMoneyWith`: grep every caller.
- Every role (Owner, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `teskilat@` «Bütün bağlar» view only,
  OQ-2 c) on each changed screen it can open.

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner account from that file). Audit
(filters, orchard switch, detail), Kassa, dashboard, agronomy form (open only), role editor (open only) at 1280 and
390: no contract / Zod errors, mock-only parts absent or today's view. Log in ONCE; in-app navigation only (a reload or
`goto` ends the session, BR-02); no writes. If it does not answer, write «real backend: down». If a harness permission
check refuses a run, do not work around it: write it under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/oa/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/oa/*.mjs` and outputs in
  `scripts/parity/gates/oa/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `< /dev/null`, no `cat >` (not even as a no-op), no `python -c`, no
  `node -e`, no `node -p`, no `sed -i`, no `printf >>`, no `echo >>`, no PowerShell Set-Content, nothing that reads
  stdin. No subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto the owner's answers and Q716 .. Q719 first). Finish well before
  ~120 tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
