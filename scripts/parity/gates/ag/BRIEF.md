# AG group gate, round 1 - checker brief

You are the round 1 checker of the parity gate for group AG, Agronomy (Aqronomluq), in the repo
`c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Plan: `task_plan.md` «Phase AG». Map: `wiki/prototype/Agronomy Logic.md`. Owner questions: `docs/questions/ag.md`
  Q686 .. Q700 (blank «Cavab:» = Default; each «Built:» line says what was built).
- Inventories (walk EVERY row): `docs/inventory/drafts/ag1-*.md` .. `ag6-*.md`.
- Commits: `git log --oneline -20` (AG1 `542a062b`, AG2 `d1cf783d`, AG3 `153d42b4`, AG4 `0e7f51b1`, AG5 and AG6 after
  them, each with its `chore(budget)` commit). Tests `src/test/ag*.test.tsx`, red outputs `scripts/parity/ag/out/ag*-red.txt`,
  live outputs `scripts/parity/ag/out/`.
- Build brief the builders followed: `scripts/parity/ag/BUILD-BRIEF.md`.

Write the report to `docs/inventory/gates/ag-group.md` in the format of `docs/inventory/gates/lg-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; every UI string az + en; RTL logical utilities; every request button disabled +
  spinner + in-flight guard; a success toast from the `mutateAsync` promise; no claim without evidence; the backend
  calculates, a missing value shows «—»; mock signals derive from the mock's own data).
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\agronomy\` (controllers, DTOs, rbac) — read only.

## Specific items to judge with evidence

- AG1: view top margin 26 / 35 px added to match the prototype position (is it a real layout match or a hack that
  breaks at another width?); empty block 4 px shorter; shared `Callout` neutral tone overridden on agronomy only vs the
  prototype banner.
- AG2: the app sorts the merged per-orchard list itself (late, state, date; BR-134) — frontend sort or formula? fact
  numbers in the app's comma format vs the prototype's raw «1.84».
- AG3: search folding İ / I / ı → i on query and haystack; `?q=`; feed order and count (8).
- AG4: Bağ options (`accessOf(user, null)` + `canAddOn`) per role; Bağ change resets kvartal, sorts, preparations (Q697);
  Escape / outside click keep the modal (Q691); focus returns to «+ Tövsiyə yaz»; `GET /v1/agro-targets` mock-only, 404
  on the real backend = empty list; Aqronom plantings 200 on the mock vs 403 on the real backend (BR-136); shared `Modal`
  gaps (head line 1 px, body 12 / 20 px vs 14 / 16, card 682 vs 704 px).
- AG5: validation (Q698 dose), save sends only DTO keys on the real backend, toast / close / refresh from the promise,
  double click = one request, audit rows in the mock journal, «Görülüb» 200 and 409 STALE_UPDATE. Builder notes: test
  T3b (real backend gets only `clientUuid, farmId, parcelId, text, priority`) was written after the code and never seen
  red — read the test and the code and judge whether it would fail if `create` sent the structured keys (you are
  read-only: do not edit code to prove it); the real backend create was never exercised live (no
  preparation in the catalogue); mock journal writes the target row before the tövsiyə row (BR-137); done modal
  246 vs 242 px (shared confirm modal gaps).
- AG6 (`d266ed50`): «İş qeydinə çevir» navigates to field work and opens `PlanDrawer` with `prefill` (kvartal, task by
  `systemKey`, sorts, text), also under «Bütün bağlar»; the button only for roles with execution + field-work plan
  rights; `recommendationId` on EVERY plan line (builder choice, not checked against the prototype — check it);
  every field-work write now invalidates `['agronomy']` (shared change: check field-work screens still behave);
  «Təsirli oldu» busy / 409 / 404 / 403; «Təkrar lazımdır» prefill (Başqa, çiləmə, vacib, today + 5, «Təkrar: AQ-…»,
  Q700), İmtina drops the repeat, `repeatOfId` mock-only; repeat journal order differs (BR-138).
- Every role (Owner, `aqronom@`, `menecer@`, `operator@`, `baxis@`, `yeni@`, `sezon@`, `sezonbaxis@`, `teskilat@` «Bütün
  bağlar» view only, OQ-2 c) at 1280 and 390.
- Regressions: other readers of every shared helper / mock the group changed (grep `db.ts`, `materialsCatalog.ts`,
  `journal.ts`, `contractDrift.ts`, the field-work drawer).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app at http://localhost:5180 (Owner `sahib@shoomla.az`, password
`demo1234`). `/agronomy` as Owner at 1280 and 390: list, search, the modal fields, no contract / Zod errors. Log in
ONCE; in-app navigation only (a reload or `goto` ends the session, BR-02); no writes. If it does not answer, write
«real backend: down».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/ag/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/ag/*.mjs` and outputs in
  `scripts/parity/gates/ag/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `python -c`, no `node -e`, no `sed -i`, no `printf >>`, no PowerShell
  Set-Content, nothing that reads stdin. No subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q686 .. Q700 and older answers first). Finish well before ~120
  tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
