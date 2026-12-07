# Brief: backend document 2, part «Audit» (phase BD2a)

Owner decision 2026-12-03 (option C, `task_plan.md` «Phase BD1»): the backend request document goes as one COMPLETE
document per finished set of modules. Document 1 is `docs/backend/FINAL-2026-12.md` (BR-01 .. BR-117, ready, waits for
the owner to send). Document 2 covers Audit, Aqronomluq (agronomy) and Super Admin; it is written part by part as each
module is built and sent as one document at the end. You write the **Audit part** and the document's frame now; the
Agronomy part is added later by another agent. Nothing is sent: the file stays ready in the repo.

## Read first

- `docs/backend/FINAL-2026-12.md`: head, «Conventions», «Glossary», item format (Why / Now / Request / Done when),
  «Owner decisions needed», «Checked against the running backend», reply table. Document 2 uses the same format and
  conventions; where a convention is long, cite it as «as in document 1, section X» instead of copying it.
- `docs/backend/w9/BACKEND_REQUESTS.md`: every BR above BR-117 (BR-118 .. the highest; grep each number in FINAL: a BR
  already in FINAL is not repeated). Today the Audit ones are BR-119 .. BR-125 (grep `audit`), BR-118 is the Kassa
  party-less line date (group FF, after document 1): put it in a short «Left over from document 1» part.
- `docs/API_NEEDS.md`: AN-346 .. the highest and every AN those BRs cite.
- The Audit group: map `wiki/prototype/Audit Logic.md`, inventories `docs/inventory/drafts/lg1-*.md` .. `lg4-*.md`
  (rows ending `api-need`), owner questions `docs/questions/lg.md` Q676 .. Q683 and `MORNING_QUESTIONS.md` Q685 (blank
  «Cavab:» = «Default» stands; list items that depend on them under «Owner decisions needed» with the default), gate
  report `docs/inventory/gates/lg-group.md` if it exists (a gate may add a BR while you work: re-grep the BR file before
  you finish).
- The frontend code for exact shapes, never typed by hand: `src/features/audit/` (`schemas.ts`, `api/*.ts`, `change.ts`),
  `src/features/exports/api/exportsApi.ts`, the MSW model `src/mocks/audit.ts`, `src/mocks/handlers/audit.ts`,
  `src/mocks/contractDrift.ts` (pending drift entries for `/v1/audit`).
- The real backend at `C:\Users\user\Desktop\Shoomla Backend` (read only): `src/modules/audit/` (controller,
  `AuditListQueryDTO`, `AuditEntryResponseDTO`, `audit-journal.service.ts`, `audit.constant.ts`, `audit-reader.helper.ts`),
  `src/app.module.ts` (`forbidNonWhitelisted`), where modules write audit rows (grep the writer), the auth module's
  audit writes, `rbac-matrix.ts`. Probe outputs `scripts/parity/lg/out/lg0-backend.txt`, `lg2-*-backend.txt`,
  `lg3-*-backend.txt`, `lg4-*-backend.txt`. Each «Now» line cites backend file:line read in this clone.

## Do

1. New file `docs/backend/DOC2-2026-12.md`: head (document 2, scope Audit now, Agronomy and Super Admin to follow;
   reviewed against backend clone `cdf45683` (confirm with `git -C "C:/Users/user/Desktop/Shoomla Backend" log -1
   --format=%h`) and the frontend commit you read), numbering (BR numbers kept from `BACKEND_REQUESTS.md`), how to
   answer, «Owner decisions needed», then «Part L: Audit log», then «Left over from document 1» (BR-118), then the
   reply table.
2. One item per backend change (merge BRs that ask for the same change; a BR that repeats another becomes a line in it).
   Each item: Why (the app feature and the owner answer / prototype P:line), Now (backend file:line, live status from
   the probes), Request (exact query keys, response fields with types, enums, bounds, errors, role rules — from the
   frontend schemas and the mock), Done when (checkable).
3. A section «Checked against the running backend (2026-12-03)» for `/v1/audit`: route → status → item (from the probe
   outputs; for example `sort` → 422, export route → 404, `q=giriş` → 0 rows).
4. English; no owner-private data.

## Rules

- Edit only `docs/backend/DOC2-2026-12.md`. Do not touch `src/`, the backend repo, `docs/process/PARITY_GATE.md`,
  gate files, `task_plan.md`, `progress.md`.
- Never invent a field, route, status or rule: each from code (file:line), a probe output, or a BR / AN line; else
  write «not verified».
- Write / Edit tools only; never heredoc (not even an empty one), `python -c`, `node -e`, `sed -i`, `printf >>` or
  PowerShell Set-Content.
- Commit by pathspec: `git commit -F <msg file> -- docs/backend/DOC2-2026-12.md` (`git diff --cached --name-only`
  first, `git show --stat HEAD` after), message `docs(backend): document 2 frame and the Audit part`, ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
- Stop well before ~150 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commit; items (BR → item); the «checked» table summary; owner decisions listed; what you could not verify.
