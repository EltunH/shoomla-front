# Parity gate round 2: UPR2 per-user permission override

You are a fresh checker for round 2 (the last round, `docs/process/PARITY_GATE.md` «Round limit»). Round 1 is in
`docs/inventory/gates/upr2-user-override.md`; the fixes and their tests are listed in
`scripts/parity/gates/upr/R2-FIXES.md` (commits named there). Inventory `docs/inventory/drafts/upr2-user-override.md`.

Check, live at 1280 x 900 and 390 x 844 on the mock app http://localhost:5173 (running; never start / stop servers,
never kill by process name; sign-ins `sahib@shoomla.az`, `aqronom@shoomla.az`, `demo1234`):

1. Each round 1 finding G-1 .. G-6: fixed as the fix list says, with its test (run that test file).
2. Every control that reads the changed data or helper (the audit list row and detail of every OTHER operation code
   whose rendering the G-1 change could touch: pick at least `role_permissions_changed`, a user edit, a party edit, a
   finance row; field work under «Bütün bağlar» and under one farm for every role sign-in that has field work; the
   user dialog's footer during a held save and a held reset).
3. The round 1 «holds» still hold: B6, B10, B11, B13, B14, B20, B22, B25 (quick re-run, your own saved script under
   `scripts/parity/gates/upr/r2/`, outputs in its `out/`).
4. `npm run i18n:check`, `node scripts/check-rtl.mjs`, the inventory's `file:line` refs (open each).

Append «## Round 2» to the gate report (date, wall time, what you ran, `Result: pass | fail`, findings table as round
1). Do not edit code, tests or the inventory; do not commit. Shell: scripts via Write + `node <file>`. Report back:
result, counts per severity, wall time.
