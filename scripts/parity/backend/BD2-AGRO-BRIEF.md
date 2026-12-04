# Brief: backend document 2, part «Agronomy» (phase BD2b)

Owner decision 2026-12-03 (option C): the backend request document goes as one COMPLETE document per finished set of
modules. Document 2 is `docs/backend/DOC2-2026-12.md` (frame + «Part L: Audit log» + «Left over from document 1»
already written). You add **«Part M: Agronomy (Aqronomluq)»** after Part L. Nothing is sent: the file stays ready.

## Read first

- `docs/backend/DOC2-2026-12.md` whole (format: Why / Now / Request / Done when; conventions; «Owner decisions needed»;
  «Checked against the running backend»; reply table) and `docs/backend/FINAL-2026-12.md` «Conventions» (cite, do not copy).
- `docs/backend/w9/BACKEND_REQUESTS.md`: the agronomy BRs, today BR-126 .. BR-138 (grep `agro`, `Agronomy`, `AG`); a BR
  already in `FINAL-2026-12.md` is not repeated. `docs/API_NEEDS.md`: AN-354 .. AN-367 and every AN they cite.
- The Agronomy group: map `wiki/prototype/Agronomy Logic.md`, inventories `docs/inventory/drafts/ag1-*.md` .. `ag6-*.md`
  (rows ending `api-need`), owner questions `docs/questions/ag.md` Q686 .. Q700 (blank «Cavab:» = Default stands; items
  depending on one go under «Owner decisions needed» with the default). A parity gate is running now and may add BRs
  (`docs/inventory/gates/ag-group.md`): re-grep the BR file and that report before you finish.
- Frontend code for exact shapes, never typed by hand: `src/features/agronomy/` (`schemas.ts`, `api/agronomyApi.ts`,
  components), the MSW model `src/mocks/agroTasks.ts`, `src/mocks/agronomy.ts`, `src/mocks/handlers/agroTasks.ts`,
  `src/mocks/contractDrift.ts` (pending entries for `/v1/agro-tasks`, `/v1/agro-targets`), the field-work `PlanDrawer`
  prefill and `recommendationId`.
- The real backend at `C:\Users\user\Desktop\Shoomla Backend` (read only): `src/modules/agronomy/` (controllers, DTOs,
  services, constants), `rbac-matrix.ts`, the plantings read rule (BR-136), audit writers for agronomy. Probe outputs
  `scripts/parity/ag/out/ag0-backend.txt` and `ag*-backend*.txt`. Each «Now» line cites backend file:line in this clone.

## Do

1. Add «Part M: Agronomy (Aqronomluq)» to `docs/backend/DOC2-2026-12.md`, after Part L. Update the head scope line
   (Agronomy now written; Super Admin to follow) and the frontend commit read.
2. One item per backend change (merge BRs asking the same change). Each: Why (app feature, owner answer / prototype
   P:line), Now (backend file:line, live status from probes), Request (exact body / query keys, response fields with
   types, enums, bounds, errors 403 `FORBIDDEN_SCOPE` / 409 / 422, role rules — from the frontend schemas and the mock),
   Done when (checkable).
3. A «Checked against the running backend» block for `/v1/agro-tasks` and `/v1/agro-targets` from the probe outputs
   (route → status → item).
4. Add the new items to «Owner decisions needed» and the reply table. English; no owner-private data.

## Rules

- Edit only `docs/backend/DOC2-2026-12.md`. Do not touch `src/`, the backend repo, `docs/process/PARITY_GATE.md`, gate
  files, `task_plan.md`, `progress.md`.
- Never invent a field, route, status or rule: each from code (file:line), a probe output, or a BR / AN line; else write
  «not verified».
- Write / Edit tools only; never heredoc (not even an empty one), no `python -`, no `<<<`, no `python -c`, no `node -e`,
  no `sed -i`, no `printf >>`, no PowerShell Set-Content, nothing that reads stdin.
- Commit by pathspec: `git commit -F <msg file> -- docs/backend/DOC2-2026-12.md` (`git diff --cached --name-only` first,
  `git show --stat HEAD` after), message `docs(backend): document 2 Agronomy part`, ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never `--no-verify`. Do not push.
- Stop well before ~120 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commit; items (BR → item); the «checked» table summary; owner decisions listed; what you could not verify.
