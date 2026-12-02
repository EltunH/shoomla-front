# BF1x group gate, round 1 - checker brief

You are the round 1 checker of the parity gate of group BF1x in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group BF1x = the registry catalogue «İmport» / «İxrac» for «Günəmuzd kateqoriyaları» (BF1b),
«Sortlar» (BF1c) and «Əməliyyatlar» (BF1d), owner answer Q250 a / Q233 b. You check all three inventories and write
the report `docs/inventory/gates/bf1x-group.md` yourself (one section per inventory, an «Overall:» line on top).

## Read first

- `docs/process/PARITY_GATE.md` (your brief: «What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: backend calculates, frontend logic first with backend requests in
  `docs/backend/w9/BACKEND_REQUESTS.md`, every UI string in az + en, RTL logical utilities, «Bütün bağlar» is view only,
  demo logins, request buttons busy).
- Format model: `docs/inventory/gates/bf-group.md` (sections `## <inventory>`, `Checked:`, `Result:`, «Holds
  (measured)», findings table `| id | severity | finding | prototype | app |` with ids G-1, G-2, ... across the report).
- The inventories, every row: `docs/inventory/drafts/bf1b-workers-categories-import.md`,
  `bf1c-varieties-import.md`, `bf1d-operation-types-import.md`. Prototype map `wiki/prototype/Registry Import Logic.md`.
  The materials version BF1 (`docs/inventory/drafts/bf1-materials-import.md`) shares the dialog: check it did not
  regress (its test `src/test/bf1MaterialsImport.test.tsx` and one live import).
- Owner answers: `docs/questions/bf1x.md` (Q641 .. Q645, Q650+), `docs/questions/bf.md` (Q637 .. Q640),
  `docs/questions/open-2026-11-23.md` (Q233, Q250 and older), `MORNING_QUESTIONS.md`. A blank «Cavab:» means the
  «Default» stands.

## Environment (already running; never start, stop or kill a server or a process by name)

- App: http://localhost:5173 (`npx vite`, MSW mock). Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Prototype: http://127.0.0.1:8090/agri%20FMS.dc.html with the owner data:
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Source: `sources/agri FMS.dc.html` (cite P:line). Owner template files: `sources/import-sablonlar/`.
- Scripts to start from (read each «Usage» line first): prototype `scripts/parity/bf/bf1b-catalog-import-proto.mjs`
  (`workers|varieties|tasks [width]`), app `scripts/parity/bf/bf1b-workers-import-app.mjs`,
  `bf1c-varieties-import-app.mjs`, `bf1d-tasks-import-app.mjs`; helpers `scripts/parity/proto.mjs`,
  `scripts/parity/gates/bg5/lib.mjs`. Your evidence is your own run.
- Contract `api/openapi.json`, drift list `src/mocks/contractDrift.ts`, `docs/API_NEEDS.md` (AN-9), BR-99 .. BR-10x.

## Browser rule

- Launch the browser ONLY with `import { launch } from '../bg5/lock.mjs'; const browser = await launch();` (your
  scripts in `scripts/parity/gates/bf1x/`), `await browser.close()` in a `finally`. One script run at a time, each
  under 4 minutes, `timeout 280 node ...`.

## Rules

- Read only: edit no repo file except your report `docs/inventory/gates/bf1x-group.md`. You may create
  `scripts/parity/gates/bf1x/G-*.mjs` and outputs `scripts/parity/gates/bf1x/out/*.txt`. No git add / commit / stash /
  checkout. Write files with the Write tool; no heredoc / `python -c` / `node -e` / `sed -i`. No subagents.
- No claim without evidence: P:line plus the live prototype measurement, file:line plus a live app measurement
  (rects, computed style, text, the downloaded file bytes, the request body), saved in `out/`; else «not verified».
- Walk EVERY row: `built` rows live at 1280 and 390 and in the code at the cited line; `api-need` rows cite an AN that
  exists; `deferred` rows cite an owner answer that says that. Completeness: list every prototype element, state and
  rule the inventories miss. Roles: Sahib, Menecer, Mühasib, Viewer (baxis@), «Bütün bağlar» (teskilat@), an empty
  orchard (yeni@). Edge set on both sides for the file pick, paste, header switch, column mapping, «Yaz», template and
  export: empty file, header only, empty row, duplicate name in the file, a name already held, a base name, invalid
  number, 0, decimal comma, a too long name, double click on «Yaz» (one request), Escape / outside click, a failed
  request (500, 409, 422 row errors), many rows.
- Mock rule: the mock is the backend (validates, dedups, all or nothing, Q160 b); the frontend only maps and shows.
- A later owner answer wins over an older row: the stale row text is a `nit`.
- Severities: `bug`, `risk`, `nit`, `q` (map a `q` onto existing answers first).
- Size: finish well before ~150 tool calls; if you run out, write the report with what you checked and list the rest
  under «Not verified».

## Final message

Counts by severity, Result per inventory, each bug / risk in one line, the report path, wall time (`date` at start and
end).
