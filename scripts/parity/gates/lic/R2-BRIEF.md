# Parity gate round 2: LIC2 group, re-check of the round 1 fixes

You are a fresh checker. Repo `c:\Users\user\Desktop\Shoomla Front`. Read `docs/process/PARITY_GATE.md` (rules, format).
Round 1: `docs/inventory/gates/lic2-group.md` and its parts `lic2-group.part-a.md`, `part-b.md`, `part-c.md` (read only
the rows named here). The fixes are one commit: `git show --stat f1155c21`, read its diff.

Re-check only these round 1 findings and the controls that read the changed data or helper:
- C-1 (bug): the mock's «today» is now the local date. Re-check with the browser clock fixed at 00:30 local (and once at
  a normal hour): record payment with the default «Köçürmə tarixi» saves; status dialog «Sınaq bitir» = yesterday is
  refused, today accepted; alert days on the profile, İcmal «Diqqət tələb edir», the Lisenziya page row days and the five
  KPIs («7 gündə bitən», «Gecikən», «Bu ay daxil olan») agree with each other by local date. Also run
  `src/test/lic2c2TrialDate.test.tsx` once (output to a file, read only summary lines).
- B-1: «Ödəniş» / «Limit» row buttons 44 px at 1280 and 390.
- A-4: the void confirm dialog frame (540 / 350, 44 px buttons, reason field, Escape on a typed form asks); and, since
  `src/shared/ui/ConfirmDialog.tsx` changed, open two other confirm dialogs of the app that do not use the new frame
  (e.g. a delete in registry, a platform session revoke) and confirm they look and behave as before.
- A-5: the farm limit − / + stepper (lower bound max(1, active farms), upper 99, typing still works, Save sends the
  number, 422 R-51 still shown).
- A-6: profile tab buttons at 390 on one row.
- B-5: Lisenziya page empty state (no filter) and pager hidden at total 0; with a search filter that matches nothing the
  filter text still shows.
- B-3: customers CSV rows in the list's order for two sort choices, status words, whole manat.

App: mock on http://localhost:5173 (running; never start / stop it, never `npm run dev`, never kill by name). Super
Admin `/platform/login` `admin@shoomla.az` / `demo1234`. Live at 1280 x 900 and 390 x 844 with your own scripts under
`scripts/parity/gates/lic/r2/` (outputs in its `out/`; `page.route` does not see MSW answers: use an in-page fetch
wrapper as `scripts/parity/gates/lic/r1/part-a/lib.mjs`; fix the clock with Playwright `page.clock`). Write scripts with
Write, run with `node <file>`; no heredoc, no python -c, no node -e / -p.

Budget about 50 tool calls. Append «## Round 2» to `docs/inventory/gates/lic2-group.md`: date, wall time, what you ran,
`Result: pass | fail`, table `| id | severity | round 1 id | finding | evidence |` (ids R2-1, ...). Do not edit code,
tests or the inventory. Do not commit. Report back: result, counts per severity, wall time.
