# Parity gate round 1: UPR2 per-user permission override

You are a fresh checker. You have no summary of the build on purpose: check the inventory and the app yourself.

Repo `c:\Users\user\Desktop\Shoomla Front`. Read `docs/process/PARITY_GATE.md` (your rules and the report format) and
`CLAUDE.md` «Definition of done». Inventory: `docs/inventory/drafts/upr2-user-override.md` (rows UPR2-1 .. UPR2-23,
behaviour table B1 .. B31, design decisions D1 .. D5). Sources it cites: owner answers `MORNING_QUESTIONS.md` Q742 ..
Q745; backend item `docs/backend/DOC2-2026-12.md` BR-185 (and BR-159 for the money rule). There is no prototype
element for this feature (owner-new, Q743 a); the look must match the app's own role modal
(`RolePermissionsDialog.tsx`, prototype P:4145-4159) and the users row (P:10070-10089, prototype
`sources/agri FMS.dc.html` at http://127.0.0.1:8090/agri%20FMS.dc.html, owner data `SHOOMLA_OWNER_DATA`, script
`scripts/parity/proto.mjs`). Code: `git log --oneline -6` shows the UPR2 commits; read their diff.

App: mock on http://localhost:5173 (running; never start / stop servers, never `npm run dev`, never kill processes by
name). Sign-ins: `sahib@shoomla.az` (Owner), `aqronom@shoomla.az`, `menecer@`, `sezon@` (two orchards), password
`demo1234`. Live at 1280 x 900 and 390 x 844 with your own saved Playwright scripts under
`scripts/parity/gates/upr/r1/` (outputs in its `out/`, uncommitted; close the browser in `finally`). Shell: write scripts
with Write, run with `node <file>`; no heredoc.

Check: every B row live (B17 .. B19, B23, B24 by request interception in your script), every inventory row's ending and
`file:line` ref, every reader of `/me` permissions after an override (nav, a Finance page, money columns in field work,
the farm list at sign-in), the close rule, busy / double-click, i18n parity (`npm run i18n:check`), RTL guard
(`node scripts/check-rtl.mjs`), and that the role editor (`RolePermissionsDialog`) and the user form still behave as
before (open, pick, money switch). Do not run the full vitest (the orchestrator does); you may run single test files.

Write `docs/inventory/gates/upr2-user-override.md` per PARITY_GATE.md: «Round 1», date, wall time, what you ran, `Result:
pass | fail`, findings table `| id | severity (bug / risk / nit / q) | row | finding | evidence |`. Do not edit code,
tests or the inventory. Do not commit. Report back: result, counts per severity, wall time.
