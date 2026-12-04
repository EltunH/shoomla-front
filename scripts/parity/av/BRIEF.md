# Brief: live measurement pass over the 26 «not verified» audit rows (backlog row 50)

Read only. You change NO file under `src/`, no test, no mock. Your outputs are your scripts in `scripts/parity/av/`,
their outputs in `scripts/parity/av/out/`, and ONE result file (path in your prompt). You do not commit.

## Why

`docs/inventory/drafts/A4-open-2026-11-19.md:215-217` lists 26 audit rows of `docs/AUDIT_2026-11-03.md` as «not
verified»: nobody measured them live. Since then many slices changed the code (finance 17i, BG / FX / AG / AM / CF
groups); some rows may be fixed already. Backlog `docs/process/BACKLOG-2026-12-04.md:70`: «one live measurement pass
(mock, 1280 / 390) that ends each row built / open».

## Read

1. Repo `CLAUDE.md`; `docs/process/INVENTORY.md` (how a row is measured and cited).
2. Each of your rows in `docs/AUDIT_2026-11-03.md` (grep `^| <id> `; area tables, ids repeat between areas: «M-12
   (finance)» is the Maliyyə table, «M-13 (materials)» the Materiallar table).
3. For each row: `git log --oneline -S` / `grep` over `docs/inventory/*.md`, `docs/inventory/gates/*.md`, `progress.md`
   for a later slice that names the id (a gate measurement counts as evidence only if it measured that exact thing).
4. The prototype map of the screen (`wiki/prototype/*Logic.md`) for the P:line; do NOT read prototype code beyond the
   P:line the audit row cites.
5. Existing scripts to copy from: `scripts/parity/proto.mjs` (prototype with owner data), `scripts/parity/gates/cf/gate-lib.mjs`,
   `gate-proto.mjs`, `gate-app.mjs` (login, open dialogs, measure boxes / computed styles).

## Run

- Prototype: http://127.0.0.1:8090 (already served), owner data `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- App: http://localhost:5173 (mock, already running; never start `npm run dev`, never start or stop any server, never
  kill a process by name). Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Measure at 1280 and 390 (both sides) what the row is about: box sizes, computed font / weight / color / padding,
  text, enabled state, behaviour (e.g. D-14 closed season: Save enabled? note required?). Save each script's output
  to `scripts/parity/av/out/<part>-<id>.txt`.
- Browser: Playwright headless Chromium only (the scripts above); never a Linux / Mac browser.

## Result file

Markdown, one table row per audit id: `id | audit claim | prototype now (value, P:line) | app now (value, file:line)
| verdict | evidence (out file)`. Verdict is exactly one of: `built` (app matches the prototype now), `open` (still
differs; say by how much), `owner-decided` (an owner answer Q-n covers the difference: open the question in
`MORNING_QUESTIONS.md` or `docs/questions/*.md` and quote its «Cavab:» / decided line), `n-a` (the prototype state
cannot occur on a backend that starts empty, with reason), `not measurable` (say exactly what blocked you). Never write
«matches» without a measurement on both sides. Then a short list «open rows to fix», each with the smallest fix and
the file:line.

## Rules

- No change under `src/`, no edit to `task_plan.md`, `progress.md`, `MORNING_QUESTIONS.md`, wiki, inventories.
- Shell: banned are heredoc, `python -c`, `python -`, `node -e`, `node -p`, `sed -i`, `printf >>`, `echo >>`, `cat >`
  (also `cat > /dev/null` as a no-op), `<<<`, `< /dev/null`, PowerShell `Set-Content`, anything that reads stdin. Write
  scripts with the Write tool and run them with `node <file>`.
- No commit (the orchestrator commits). Do not touch EOL-only files.
- Stop well before ~120 tool calls; if rows remain, hand back what you measured and list the rest.
- No claim without evidence: a value is a measurement from an out file or a cited file:line, else «not verified».
