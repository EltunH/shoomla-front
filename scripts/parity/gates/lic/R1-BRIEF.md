# Parity gate round 1: LIC2 group (licence by bank transfer), part {PART}

You are a fresh checker. You have no summary of the build on purpose: check the inventory and the app yourself.
The group gate is split into three parts (A, B, C) run by three checkers at the same time; you do part {PART} only.

Repo `c:\Users\user\Desktop\Shoomla Front`. Read `docs/process/PARITY_GATE.md` (rules, report format) and
`CLAUDE.md` «Definition of done». Inventory: `docs/inventory/drafts/lic2-licence-payments.md`, section {SECTION}
(rows, behaviour table) plus «Questions» (owner answers Q746 .. Q749 are in `docs/questions/lic2.md`; defaults a apply
where «Cavab:» is empty) and «Not verified live». Backend items it cites: `docs/backend/w9/BACKEND_REQUESTS.md`
BR-165 .. BR-183 (grep the id, read only that section). Prototype: `sources/Super Admin.dc.html` served at
http://127.0.0.1:8090/Super%20Admin.dc.html (start `python -I -m http.server 8090 --bind 127.0.0.1 --directory
sources` in the background only if the port is not answering); scripts `scripts/parity/lic/proto-lic.mjs`,
`app-lic.mjs` show how to drive both. Code: `git log --oneline 3e560234..HEAD` lists the LIC2 commits; read only the
diff of the files your part touches.

App: mock on http://localhost:5173 (running; never start / stop it, never `npm run dev`, never kill processes by
name). Super Admin: `/platform/login`, `admin@shoomla.az` / `demo1234`. Customer Owner: `/login`, `sahib@shoomla.az` /
`demo1234`. The mock keeps state until a page reload; reload between scenarios that write. Live at 1280 x 900 and
390 x 844 with your own saved Playwright scripts under `scripts/parity/gates/lic/r1/part-{part}/` (outputs in its
`out/`, uncommitted; close the browser in `finally`). Write scripts with the Write tool, run with `node <file>`; no
heredoc, no python -c.

Check, for part {PART}: every behaviour line live (request bodies and error answers by route interception in your
script), every row's ending and `file:line` ref, the close rule (Modal dirty / busy, Escape, outside click),
busy / double-click on every request button, empty / failed-request states, 390 overflow, prototype look where a P:line
is cited. Run `npm run i18n:check` and `node scripts/check-rtl.mjs` once. Do not run the full vitest; single test
files are fine (write output to a file, read only summary and failure lines).

Budget: about 60 tool calls. If you get near it, write what you have and list the rows you did not reach.

Write `docs/inventory/gates/lic2-group.part-{part}.md`: «Round 1, part {PART}», date, wall time, what you ran,
`Result: pass | fail`, findings table `| id | severity (bug / risk / nit / q) | row | finding | evidence |` with ids
{PART}-1, {PART}-2, .... Do not edit code, tests or the inventory. Do not commit. Report back: result, counts per
severity, rows not reached, wall time.
