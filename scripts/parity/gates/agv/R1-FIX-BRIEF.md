# AGV gate round 1 fixes - builder brief

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Round 1 gate reports:
`docs/inventory/gates/oc-owner-answers.md`, `sa-a-group.md`, `sa-b-group.md`. Fix every bug and risk of your PART with
the rules of `scripts/parity/agv/SA-FIX-BRIEF.md` «Hard rules» (protected files, shell bans incl. no script that edits
repo files, pathspec commits, never `--no-verify`, budget commit first only when `bundle:check` fails, one vitest
process with relevant files only, no push, servers running, never kill by name) and `docs/process/PARITY_GATE.md`
«Round limit» 6 / 7: for each fix the behaviour-table line in the inventory, a test seen red without the fix and green
with it, and a re-run of every control that reads the changed data or helper, at 1280 and 390 (your own live script
under `scripts/parity/gates/agv/<group>/fix-*.mjs`). Load `karpathy-guidelines` before editing code. Never edit a gate
report. Every new owner-visible choice not covered by an owner answer follows the prototype; a backend shape that does
not carry it becomes a BR in `docs/backend/DOC3-2026-12.md` (next free id: grep `BR-18`) and the mock serves it
(CLAUDE.md «Frontend logic first»).

Decisions already made by the orchestrator (do not re-ask):

- OC G-1: the mock's `salaryRowDto` fills `attendanceDays` / `workDays` from the attendance seed of the month (mock =
  backend stand-in; the app still only formats); fix its stale comment; the non-zero state must be reachable.
- OC G-2: the «Rol adı» placeholder must not be a refused name: use the prototype's placeholder if it has one (P:7858
  area), else a non-system example; az + en.
- OC G-3 / G-4: correct P:lines and file:line in `oc-owner-answers.md` and the `IncomeCards.tsx` JSDoc.
- OC G-5: judge with the prototype's salary dialog: if the month is a form value that is lost on close, the ask is
  right (Q717 a / Q722 a); if it is a view filter, it must not make the form dirty. Write the decision in the inventory.
- SA-A G-1: the «Sessiyalar» audit filter covers every `imp_*` code (P:1039); DOC3 BR-164 amended.
- SA-A G-2: an expired session writes the `imp_expire` row «N dəq · vaxt doldu» (P:545, P:772-775); DOC3 BR-163 amended.
- SA-A G-3: one duration rule everywhere, the prototype's `Math.max(1, Math.round(minutes))` (P:773); DOC3 BR-163 /
  BR-184 made consistent.
- SA-A G-4: SI-8 rows `built` citing `sources/CLAUDE.md:20` and the app wrapper; SI-9 search from 1 character as the
  prototype (DOC3 BR-164 / BR-171 `q` minimum amended); SI-10 history one row per event with its detail (P:366-372,
  P:1019-1020; BR); SI-14 the support bar as the prototype's floating pill, content never hidden under it at 390;
  SA-27 the 10 000-row export refusal shows its own message (BR-165 422); SI-2 platform search boxes 44 px (do not change
  the shared `SearchInput` default for other screens unless every caller is re-measured). No `open` row may remain.
- SA-A nits G-5 .. G-18: fix each (texts, pills, separators, headings, pager «0», 390 card height, licence sort of a
  missing licence first as P:904 with paging kept if BR says so, mock export «Detal» column, states made reachable in
  the mock seed or a test scenario for G-16, red-first evidence noted honestly for G-18). List any nit you leave with
  the reason.
- SA-B: every bug and risk of `sa-b-group.md`; nits fixed or listed with reason.

PART is given in the prompt (OC+SA-A risks, or SA-A nits + SA-B). After the code: typecheck, lint, i18n:check, guards,
the touched test files (sa*, agv3*, phaseOc*, finance salary tests), `npx playwright test e2e/platform.spec.ts` if a
platform text / flow it uses changed. Commits: `fix(...)` code, `docs(...)` inventories / DOC3 (pathspec). Write
`scripts/parity/gates/agv/R2-FIXES-<PART>.md`: each finding id -> commit, test name, controls re-checked. Keep under
~130 tool calls; if work remains, commit a clean state and hand back the exact list. Final message in English.
