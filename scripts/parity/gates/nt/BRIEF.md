# NT group gate (gate nits), round 1 - checker brief

You are the round 1 checker of the parity gate for group NT (open nits of the BF, BF1x, FX5, DS and AG gates) in the
repo `c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`).

- Inventory (walk EVERY row, NT-1 .. NT-33): `docs/inventory/drafts/nt-gate-nits.md` (its «NT1 build», «NT2 build»
  sections and the NT3 before / after greps). Each row cites its source gate report in `docs/inventory/gates/`.
- Commits: NT3 `16e92b05` (docs), NT1 `381c46c7`, NT2 `0cdcf0de`. Tests `src/test/nt1ReadOnlyBanner.test.tsx`,
  `src/test/nt2GateNits.test.tsx` and the edited assertions in `bf3TaraCreditParty`, `fx3bP1Fixes`, bf1c; red / green /
  full vitest outputs in `scripts/parity/nt/out/`.
- Owner questions: Q647 (Default a built in NT-3), Q639 a (NT-2), Q702 (NT-6, Default a built) in `MORNING_QUESTIONS.md`.

Write the report to `docs/inventory/gates/nt-group.md` in the format of `docs/inventory/gates/ag-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables; az + en; RTL logical utilities; request buttons busy + in-flight; a success toast
  from the promise; no claim without evidence).

## Specific items to judge with evidence

- NT-10: new `Callout` tone `readOnly` on all ten view-only banners vs prototype P:285-287 at 1280 and 390; the neutral
  tone kept for the «Bütün bağlar» banner (P:2683-2686) and `SettingsView.tsx:120`: is that split right? Any other
  `Callout` caller changed by accident (grep every caller).
- NT-11 n-a: the builder says gate AG G-3 was wrong (prototype P:38-39 gives every modal head a 1 px line). Check.
- NT-1, NT-4 (StrictMode double mount: dev only — confirm with a production build or the code path), NT-5 n-a claims.
- NT-2 / NT-3 texts az + en; NT-3 depends on Q647.
- NT-6 off-product text, NT-7 `sectionGap` refusal goes to step 3 (`ParcelWizard.tsx:159`), NT-8 mock preview 422 on
  unsafe integers, NT-9 import toast no longer waits on the list refetch (hold `GET /v1/varieties`). Builder saw: while
  that read was held, the kvartal wizard's refused save showed its message only after the read finished — find whether
  it is a real defect.
- NT3 doc rows: re-run the recorded greps; spot-check that the corrected texts match the code lines cited.
- Regressions: every screen with a changed shared component (Callout callers), the variety import, the kvartal wizard,
  the catalog imports (materials, workers, categories, varieties).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: the app at http://localhost:5180 (`sahib@shoomla.az`, `demo1234`). Touched screens at
1280 and 390, no contract / Zod errors. Log in ONCE; in-app navigation only (a reload or `goto` ends the session);
390: the sidebar is hidden, use the menu button; click aria-disabled only with `force: true`; guard every step; no
writes. If it does not answer, write «real backend: down».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/nt/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/nt/*.mjs` and outputs in
  `scripts/parity/gates/nt/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even
  an empty one), no `python -`, no `<<<`, no `python -c`, no `node -e`, no `sed -i`, no `printf >>`, no PowerShell
  Set-Content, nothing that reads stdin. No subagents.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto existing owner questions first). Finish well before ~120 tool
  calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
