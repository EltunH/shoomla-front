# LT group gate (LT1 + LT2), round 1 - checker brief

You are the round 1 checker of one parity gate over group LT in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group plan: `task_plan.md` «Phase LT». Owner decision 2026-12-20 (the source for every row; the
prototype is NOT the reference here, these are owner deviations): the style stays frozen (no font, colour, radius,
shadow change); surplus caption / helper text is removed or moved into a click «i» toggletip; card layout may change only
where removing text leaves cards uneven (equal heights); the sidebar gets three group heads and a 3px brand side bar on
the active item; no counter on «Xəbərdarlıqlar».

Inventories (every row, behaviour table, evidence):

- LT1 sidebar groups `docs/inventory/drafts/lt1-nav-groups.md` (commit `09eeaa00`)
- LT2 dashboard text pass `docs/inventory/drafts/lt2-dashboard-text.md` (commit `6805a7dd`;
  bundle budget raise `e038258f`)

Write the report to `docs/inventory/gates/lt-group.md` in the format of `docs/inventory/gates/oa-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»). Severities as in `docs/process/PARITY_GATE.md`: bug / risk / nit / q.

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does», report format). Repo `CLAUDE.md` non-negotiables.
- Code: `src/app/layout/navItems.ts` (NAV_GROUPS), `src/app/layout/SidebarNav.tsx`, `src/shared/ui/InfoTip.tsx`,
  `src/features/dashboard/components/{HeroCards,SignalStrip,DebtsYearRow,IncomeExpenseChart,SeasonYieldCard,DashboardView}.tsx`.
- `git diff 09eeaa00~1 HEAD -- src/` for the whole change.

## Specific risks to judge with evidence

1. Style frozen: in the diff, every new class is either layout (grid / flex / position / spacing) or copied from an
   existing component (InfoTip panel = FarmSwitcher menu; nav head = Registry sub-nav head). Any new colour, font size,
   radius or shadow token that did not exist on that element before is a bug.
2. Nothing lost: every removed string of LT2 (inventory «per-string fate» table) is either in an «i» or listed as removed
   with the owner reason; no number or amount disappeared from the screen without being in an «i». Check the removed
   i18n keys are not used anywhere else (`grep -r` in `src/`).
3. InfoTip: keyboard (Tab to «i», Enter / Space opens, Escape closes and focus returns to «i»), outside click closes,
   click on «i» inside a card link does not navigate, the rest of the card still navigates (the card is a `div.relative`
   with a full `Link` and an absolutely placed «i»: check the «i» is not inside the `<a>`, and the hit area of the card
   outside «i» opens the link; use `page.mouse.click` on a point of the card, jsdom cannot see this). Accessible name
   `İzah` / `Explanation`. The panel stays inside the viewport at 390.
4. Signals: off signals give no chip; the muted line text «Başqa siqnal yoxdur» when at least one is on, «Siqnal
   yoxdur» when none; S5 with days still shows; on-signal order and links unchanged. Reach both states (owner `sahib@`
   has signals on; `yeni@` with the empty «Test Bağı» has none).
5. Layout: dashboard at 1280, 960 and 390: hero, debt and year cards equal height per row, year cards 4 in a row at
   >= 1280 (xl), 2 x 2 below, no horizontal overflow, no text wrapping into a second line inside a card label. Use or
   adapt `scripts/parity/lt/dash-check.mjs` (Usage: `node scripts/parity/lt/dash-check.mjs`, app on 5173) and
   `scripts/parity/lt/nav-check.mjs`.
6. Sidebar: group heads and order for Owner (`sahib@`), a narrow role (`operator@`: only heads of groups it sees), the
   collapsed rail (no heads), the 390 drawer; the side bar only on the active item, also on a nested route (e.g. an
   orchard detail page under Bağlar) and on Registry sub-routes; logout and the Registry sub-nav unchanged. Q751 (two
   «Sistem» heads when Reyestr is open) is a filed owner question with default a: not a finding.
7. Roles without money (`aqronom@`, `operator@`): the dashboard hidden-money states unchanged, no empty «i».
8. i18n: `npm run i18n:check`; az and en texts of the new keys (`shell.navGroups.*`, `common.explain`,
   `dashboard.signals.othersNone|allNone`, `dashboard.year.expenseShort|capexShort`).
9. Regressions: run `npx vitest run src/test/ds src/test/lt src/test/fx1MePermissions.test.tsx
   src/test/permsParityRe5.test.tsx src/test/registryCatalogRc1.test.tsx` (write the output to a file, read only the
   summary); check the updated ds1..ds5 assertions still test the behaviour (not weakened to pass).

The mock app runs on http://localhost:5173 (the owner's own server: do not start, stop or restart it). Logins: see repo
`CLAUDE.md`, password `demo1234`.

## Rules

- Read-only on `src/` and the inventories: report, do not fix. Scripts you write go in `scripts/parity/gates/lt/`,
  outputs in its `out/` (gitignored).
- Cap: about 60 tool calls. If you near it, write what you measured and list the rest under «Not verified».
- Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`; files with Write / Edit. One vitest process
  at a time. Kill only PIDs you started. Never read a full vitest / e2e output into context: write it to a file and grep
  `Test Files|Tests |FAIL|failed|Error`.
- Commit only your report: `git add docs/inventory/gates/lt-group.md scripts/parity/gates/lt/*.mjs`, `git diff --cached
  --name-only`, `git commit -m "docs(lt): group gate round 1" -m "Co-Authored-By: Claude Opus 5.5
  <noreply@anthropic.com>" -- <those files>`, `git show --stat HEAD`.
- Measure your wall time (start / end clock) and write it in the report head.
- Final message (max 15 lines): Result, counts by severity, each bug / risk in one line with its G-n.
