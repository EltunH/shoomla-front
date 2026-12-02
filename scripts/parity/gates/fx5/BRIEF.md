# FX5 group gate, round 1 - checker brief

You are the round 1 checker of the parity gate of group FX5 in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group FX5 (`task_plan.md` «Phase FX5») = the FRONTEND_FIXES P2 leftovers and owner defaults:
FX5a error mappings (422 `3.10.5-water-facts`, 429 `3.2.5-mail-limit`), FX5b import caps and amount caps, FX5c geometry
422 `3.4.5-amount`, loss `clientUuid` per record kind, employee delete 403 `3.10.5-pending-salary`, FX5d owner
defaults (Q385 a, Q646 a, Q651 a, Q658 a). You check all four inventories and write the report
`docs/inventory/gates/fx5-group.md` yourself (one section per inventory, an «Overall:» line on top).

## Read first

- `docs/process/PARITY_GATE.md` (your brief: «What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: backend calculates, frontend logic first with backend requests in
  `docs/backend/w9/BACKEND_REQUESTS.md`, every UI string in az + en, RTL logical utilities, «Bütün bağlar» view only,
  request buttons busy, no claim without evidence, never invent: numbers, rule names and values need a source).
- Format model: `docs/inventory/gates/bf1x-group.md`.
- The inventories, every row: `docs/inventory/drafts/fx5a-error-mappings.md`, `fx5b-import-amount-caps.md`,
  `fx5c-geometry-loss-salary.md`, `fx5d-owner-defaults.md` (each has a «Build result» section).
- Sources: `docs/backend/main-2026-11/FRONTEND_FIXES.md`, `api/openapi.json`, the BX1 review the rows cite,
  `sources/agri FMS.dc.html` (P:line), `scripts/parity/fx5/out/fx5-proto.txt`.
- Owner answers: `docs/questions/fx5.md` (Q652 .. Q658+), `docs/questions/bf.md` Q646, `docs/questions/bf1x.md` Q651,
  `MORNING_QUESTIONS.md` Q385. A blank «Cavab:» means the «Default» stands.
- Builder scripts (read each «Usage» line): `scripts/parity/fx5/fx5{a,b,c,d}-app.mjs`, outputs
  `scripts/parity/fx5/out/`. Your evidence is your own run.

## Specific risks to judge with evidence

- Mock rules with values the contract does not name: FX5b price-overrides `3.0.9-2` on an ASSUMED range (AN-331,
  BR-105); FX5c geometry and pending-salary rules taken from the BX1 review, not openapi (BR-106). Is each labelled as
  an assumption everywhere it appears, and does the app behave sensibly if the real value differs?
- FX5c: the mock geometry refusal always names `rowGroups`, so four rows are reachable only with a stub.
- FX5b: the shared cap check order (rows before characters) and its texts; the journal import (JSON rows, 400 only).
- FX5d: the «Bağ» column round trip on all four catalogue tabs (export «Bütün bağlar» → import into one orchard), and
  that the single-orchard export / import did not change; the negative «Mənfəət» colour; the Kassa label.
- Regressions: every existing screen whose error mapping, import dialog or label changed.

## Environment, browser and rules

- App http://localhost:5173 (MSW mock), prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/fx5/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`. To reach the page's live mock
  state, import the mock module by the `?t=` URL from `performance` resources.
- Read only: edit no repo file except your report. You may create `scripts/parity/gates/fx5/G-*.mjs` and outputs in
  `scripts/parity/gates/fx5/out/`. No git add / commit. Write files with the Write tool; no heredoc / `python -c` /
  `node -e` / `sed -i`. No subagents.
- Walk EVERY row: `built` rows live at 1280 and 390 and in the code at the cited line; `api-need` rows cite an AN that
  exists; `deferred` rows cite an owner answer that says that. Edge set for every changed input / button: empty, 0,
  invalid, over the cap, at the cap, double click (one request), Escape, failed request (the mapped status and a
  different one), roles (Sahib, Menecer, Mühasib, Viewer, «Bütün bağlar»).
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto existing answers first). Finish well before ~150 tool calls; list
  what you could not check under «Not verified».

## Final message

Counts by severity, Result per inventory, each bug / risk in one line, the report path, wall time.
