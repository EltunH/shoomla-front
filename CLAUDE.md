# Shoomla frontend - project instructions

Orchard / planting farm-management SPA (MVP: bag/ekin only). Full brief: `SHOOMLA_FRONTEND_PROMPT.md` (wins on
conflicts). Team rules: `CONTRIBUTING.md`. Architecture: `docs/ARCHITECTURE.md`.

## Commands

| Task                   | Command              | Notes                                                                      |
| ---------------------- | -------------------- | -------------------------------------------------------------------------- |
| Install                | `npm install`        | Node >= 22.12                                                              |
| Dev server             | `npm run dev`        | http://localhost:5173, MSW mock backend on (`.env.development`)            |
| Typecheck              | `npm run typecheck`  | app + node tsconfigs                                                       |
| Lint                   | `npm run lint`       | ESLint, zero warnings, import boundaries                                   |
| Unit/integration tests | `npm run test`       | Vitest + RTL + MSW (node)                                                  |
| i18n key parity        | `npm run i18n:check` | az is the source locale                                                    |
| Build                  | `npm run build`      | output `dist/`                                                             |
| Full gate              | `npm run verify`     | typecheck + lint + i18n + test + build                                     |
| E2E                    | `npm run e2e`        | Playwright on the dev server; first run: `npx playwright install chromium` |

Demo logins (mock only): `sahib@` (Owner), `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@` + `shoomla.az`,
password `demo1234`. The session survives a reload through the (mock) httpOnly refresh cookie (ADR 0004).

## Sources of truth (read-only, never copy into the repo)

- Design export: `C:\Users\user\Desktop\Layihə analizi və hesabat\` - canonical prototype `agri FMS.dc.html`
  (spec, not source code). Its own `CLAUDE.md` is about the prototype and does not apply here.
- Product wiki: `...\Layihə analizi və hesabat\wiki\` (business rules, `Backend Handoff.md`, Regression Checklist).
- Backend vault: `...\Layihə analizi və hesabat\uploads\agri\` (`CONVENTIONS.md`, `texniki-hesabat\03-modullar\`).
- Gap report: `...\Layihə analizi və hesabat\hesabat\Backend vault analizi - *.md`.
- Prototype extracts already made for this repo: `docs/design/TOKENS.md`, `PATTERNS.md`, `REGISTRY_SPEC.md`.
- Frontend wiki (Obsidian vault, maintained by Claude): `wiki/` in this repo (moved in 2026-10-29 with its history;
  open `wiki/` as the vault in Obsidian). The old folder `C:\Users\user\Documents\Obsidian\Shoomla Front Obsidian\` is retired.
  (schema in its `CLAUDE.md`).

## Non-negotiables

- The backend calculates everything (balances, totals, rules R-01..R-36). The frontend only formats. A missing
  value goes to `docs/API_NEEDS.md`, never into a frontend formula.
- API shapes live in each feature's `schemas.ts` (Zod) until `openapi.json` is available; then codegen replaces them.
- Every UI string in both `az.json` and `en.json`; run `npm run i18n:check`.
- Commit only with a green `npm run verify`. Conventional Commits.

## Planning files

`task_plan.md` (phases), `progress.md` (results, "RESUME HERE"), `findings.md` (decisions), `MORNING_QUESTIONS.md`
(open questions for the owner).

Wiki ingest is part of every finished phase (same session, right after the commit): module page, Module Status, API
Needs, `log.md`, and the «Resume here» section of the wiki `index.md`. A session started with only the wiki path
begins at that section.

Remote (owner 2026-10-29, private on GitHub `EltunH`): `origin` = `https://github.com/EltunH/shoomla-front`. Code and
wiki (`wiki/`) live in one repo so a cloud session (claude.ai/code) can work with the local machine off. After every
phase: commit the code, then the wiki ingest as its own commit, and `git push`. Never force-push. The old wiki repo
`shoomla-front-wiki` is no longer written to.
