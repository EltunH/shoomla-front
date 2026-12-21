# Brief: backend document 1 (phase BD1a + BD1b)

Owner decision 2026-12-03 (option C, `task_plan.md` «Phase BD1»): the backend has finished and waits for us; it gets
one COMPLETE document now for every module the frontend has built. Base: `docs/backend/FINAL-2026-12.md` (written
2026-12-01/02 against backend `main` `cdf4568`; holds BR up to about BR-91). The backend repo is now cloned at
`C:\Users\user\Desktop\Shoomla Backend` (`main` `cdf45683`, same code) and runs locally (`docs/process/REAL_BACKEND.md`).

## Read first

- `docs/backend/FINAL-2026-12.md` whole: its structure, item format (Why / Now / Request / Done when), «Owner decisions
  needed», reply table, and how it cites `api/openapi.json` and backend file:line.
- `docs/backend/w9/BACKEND_REQUESTS.md` BR-90 .. BR-117 (and any BR above BR-89 not yet in FINAL: grep each number in
  FINAL), `docs/API_NEEDS.md` AN-326 .. AN-345 (and any AN referenced by those BRs).
- `scripts/parity/backend/out/smoke.txt` and `docs/process/REAL_BACKEND.md` «known failures»: the real-backend smoke
  (13 missing routes, 4 parameter mismatches, the refresh: frontend sends an httpOnly cookie, backend wants
  `refreshToken` in the body; CORS without `Access-Control-Allow-Credentials`).
- Owner answers that the new items depend on: `docs/questions/bf.md`, `bf1x.md`, `fx5.md`, `ds.md` (blank «Cavab:» =
  «Default» stands; list such items under «Owner decisions needed» with the default, as FINAL does).

## Do

1. **BD1a** Merge every BR and AN not yet in FINAL into it, in FINAL's own format and priority sections, with the exact
   request / response fields taken from the frontend code (`src/features/*/schemas.ts`, `api*.ts`, the MSW handlers in
   `src/mocks/` that model the shape), not typed by hand; backend evidence from the real repo at file:line. Merge
   duplicates (one item per backend change; a BR that repeats an existing item becomes a line in that item).
2. **BD1b** Add the real-backend smoke: for each missing route / mismatch, map it to the FINAL item that already
   requests it (cite the item) or add the missing request; a short section «Checked against the running backend
   (2026-12-03)» with the table route → status → item. The auth refresh: state the conflict plainly and the frontend's
   request (cookie per ADR 0004), and the CORS credentials need if the frontend is served from another origin.
3. Update the head: status, date 2026-12-03, scope «document 1: every module built by 2026-12-03 (list them); document
   2 will cover Audit, Aqronomluq, Super Admin», and the counts.
4. Keep English (the backend reads it). No owner-private data.

## Rules

- Edit only `docs/backend/FINAL-2026-12.md` (and, if FINAL's structure requires, a new appendix file next to it). Do
  not touch `src/`, the backend repo, `docs/process/PARITY_GATE.md`, gate files.
- Never invent a field, route, status or rule: each from code (file:line), openapi, or a BR / AN line; else write
  «not verified».
- Write / Edit tools only; no heredoc / `python -c` / `node -e` / `sed -i` / `printf >>`.
- Commit by pathspec: `git commit -F <msg file> -- docs/backend/FINAL-2026-12.md [appendix]` (`git diff --cached
  --name-only` first), message `docs(backend): document 1 merges BR-90 .. BR-117 and the real-backend smoke`, ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
- Stop well before ~150 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commit; items added / merged (BR → item); the smoke table summary; open owner decisions the document now lists; what
you could not verify.
