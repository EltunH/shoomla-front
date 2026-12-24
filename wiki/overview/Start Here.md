---
type: overview
updated: 2026-12-24
tags: [overview, onboarding, bootstrap]
---
# Start Here

Session bootstrap. A new Claude session reads this page first, then follows the reading order below. Back to
[[index]].

## What Shoomla is

- The product (working name **agri**, brand Shoomla) is a multi-orchard, single-organization farm-management web app
  for AgroŞəfa MMC (Azerbaijan, money in AZN ₼). Primary language Azerbaijani with an AZ/EN toggle, mobile-first.
- MVP scope is the orchard / planting side only - **bağ / əkin** (orchard / planting). Cold storage, sorting and
  post-harvest logistics are out of scope and must never be built.
- The product is fully designed: a clickable prototype (`agri FMS.dc.html`), a product wiki with business rules
  R-01..R-36, and a backend developer's vault for the NestJS backend `agri-api` (TypeORM, PostgreSQL 16, REST,
  `openapi.json` generated from code, money as integer qepik). The backend lags the prototype (synced to the prototype
  of 2026-09-23).

Sources: `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\Product Overview.md`;
`C:\Users\user\Desktop\Shoomla Front\SHOOMLA_FRONTEND_PROMPT.md` sections 0.1-0.4.

## What the frontend is

- A Vite + React 19 + TypeScript strict SPA in `C:\Users\user\Desktop\Shoomla Front\` - a logged-in internal app, no
  SEO, no SSR. Claude acts as the Senior Frontend Team Lead: the code is the reference example the team copies.
- The UI follows the prototype exactly ([[Visual Parity]]); the data layer follows the backend contract. The backend
  calculates everything, the frontend only formats ([[ADR Index]] 0002).
- The contract is the backend's `api/openapi.json` (vendored); each feature's `schemas.ts` (Zod) follows it and the MSW mock
  serves the automated tests and the demo ([[ADR Index]] 0003, [[Real Backend]]). Every value the backend does not return yet is an API need ([[API Needs]]).
- Every module is built and runs on the real backend (2026-12-24). Status per module: [[Module Status]].
- Demo logins (mock only): `sahib@`, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@` + `shoomla.az`,
  password `demo1234`.

Sources: `C:\Users\user\Desktop\Shoomla Front\CLAUDE.md`; `docs\adr\0001-vite-spa-and-stack.md`;
`SHOOMLA_FRONTEND_PROMPT.md` opening paragraph and section 0.4.

## Commands

| Task | Command | Notes |
|---|---|---|
| Install | `npm install` | Node >= 22.12 |
| Dev server | `npm run dev` | http://localhost:5180 on the real local backend (Q753 a); start the API and the database first: [[Real Backend]]; opens the browser |
| Dev server, demo data | `npm run dev:mock` | http://localhost:5173, MSW mock backend (`.env.development`); opens the browser |
| E2E, real backend | `npm run e2e:backend` | scenario chains on the API of :5000 |
| Typecheck | `npm run typecheck` | tsrs, app + node tsconfigs (ADR 0007) |
| Lint | `npm run lint` | Oxlint + tsrs-lint, zero warnings, import boundaries |
| Tests | `npm run test` | Vitest + RTL + MSW (node) |
| i18n parity | `npm run i18n:check` | az is the source locale |
| Build | `npm run build` | output `dist/` |
| Fast gate | `npm run verify:fast` | typecheck + lint + toolchain:check + i18n + guards + build + bundle:check (pre-commit) |
| Full gate | `npm run verify` | verify:fast + all tests (pre-push hook with e2e, ADR 0008) |
| E2E | `npm run e2e` | Playwright on the dev server (starts `npx vite`, so tests open no browser window); first run `npx playwright install chromium` |

Sources: `C:\Users\user\Desktop\Shoomla Front\CLAUDE.md` «Commands»; `package.json` scripts; `.env.development`;
`progress.md` «RESUME HERE» item 5 (15c notes).

## Reading order

1. This page.
2. [[Working Rules]] - every owner and working rule, with the reason. Binding.
3. [[Decision Log]] - every decision so far, grouped by topic. Do not re-ask what is decided there.
4. [[Open Questions]] - what is still open and which default is applied meanwhile.
5. [[Frontend Overview]] - stack, architecture in one paragraph, repo docs.
6. [[Code Conventions]] - folder structure, naming, state, forms, i18n, tests (how code must look).
7. [[Design System]] and [[Visual Parity]] - tokens, patterns and the measuring method.
8. Domain: [[Glossary]], [[Roles and Permissions]], [[Business Rules]], [[Product Map]].
9. [[ADR Index]] - the six architecture decisions in full.
10. [[Module Status]], then the module page you will work on: [[Auth and Shell]], [[Registry]],
    [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]].
11. Shared components before writing UI: [[Field]], [[Modal]], [[ConfirmDialog]], [[Drawer]],
    [[Table and CardList]], [[Data States]], [[KpiCard]], [[ComingSoon]].
12. [[API Needs]] - backend gaps (AN-0..), each mocked in MSW.

## Where the next step is

- [[index]] section «Resume here» always names the next step (it wins over any date written here). On 2026-10-29
  it is **15g** field work: docs check and the final review of phase 15 (plan in repo `task_plan.md` Phase 15).
- Owner rule 2026-10-29: every cancel / delete / undo / deactivate / restore is confirmed ([[Working Rules]] section 5).
- The repo `C:\Users\user\Desktop\Shoomla Front\progress.md` section «RESUME HERE» holds the same pointer plus the
  working method tips (summarised in [[Working Rules]]).
- `task_plan.md` holds the phase list with `Status:` lines; `findings.md` the decisions; `MORNING_QUESTIONS.md` the
  owner questions.

Sources: `wiki/CLAUDE.md` «Operations»; `index.md`;
`C:\Users\user\Desktop\Shoomla Front\task_plan.md` Phase 15; repo `CLAUDE.md` «Planning files».

## End-of-phase routine

A phase or sub-phase is done only when all of these are done:

1. Prototype check: the screen compared with the rendered prototype at 1280px and 390px ([[Visual Parity]]);
   remaining differences with reasons in repo `docs/design/VISUAL_DIFF.md`.
2. `/code-review` at effort **high** on every multi-file change, before committing; fix its findings or record why a
   finding is kept (progress.md lists "N findings, M fixed, K kept" per phase).
3. `npm run verify` green, and `npm run e2e` green for UI flows. Commit only with a green verify; Conventional
   Commits; local only (no remote, no push - Q5). One commit per sub-phase.
4. Repo docs: `docs/API_NEEDS.md` for new backend gaps, `MORNING_QUESTIONS.md` for new owner questions,
   `progress.md` result line with the verify numbers, `task_plan.md` status.
5. Wiki ingest: module page, [[Module Status]], affected component / decision / api pages, [[index]], append to
   [[log]] with the verify result. "Ingest is part of done: a phase is not finished until it is in the wiki."
6. Update «Resume here» in [[index]] (and «RESUME HERE» in `progress.md`) to the next step.

Sources: vault `CLAUDE.md` «Operations»; repo `CLAUDE.md` «Non-negotiables»; `task_plan.md` Phase 15 header
("One commit per sub-phase, each with green `npm run verify`, `/code-review` high on multi-file changes, prototype
check at 1280 / 390"); `progress.md` «RESUME HERE» last bullet; git commit 6655fa5 ("wiki ingest and resume pointer
are part of a finished phase"); `MORNING_QUESTIONS.md` Q5.

## Sources of truth outside this vault

All read-only. Owner 2026-10-29: a text copy (prototype html + `support.js`, every `.md` / `.csv`; no images) is in
the repo at `sources/`, so cloud sessions can read it: a path `C:\Users\user\Desktop\Layihə analizi və hesabat\X`
below is `sources/X` there. Never edit `sources/`; re-copy when the owner updates the export.

| Source | Path | Notes |
|---|---|---|
| Design export (2026-10-26) | `C:\Users\user\Desktop\Layihə analizi və hesabat\` | Claude Design export |
| Canonical prototype | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` | ~2.4 MB, a spec, not source code; read in parts / grep by screen name. `Shoomla Demo.dc.html` is marketing-only - ignore. The export's own `CLAUDE.md` is about the prototype and does not apply to the repo. `mobil/` mobile builds, `brend/` logo, `import-sablonlar/` CSV templates |
| Product wiki | `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\` | business rules; read `index.md` -> `Product Overview.md` -> `Glossary.md` -> `Decisions.md` -> `modules\*.md` -> `concepts\*.md` -> `Backend Handoff.md` (data model, rules R-01..R-36, API sketch, CSV spec) -> `Backlog.md`; also `Regression Checklist.md`. The Obsidian copy `C:\Users\user\Documents\Obsidian\Shoomla design\` is stale (2026-09-11) - do not use |
| Backend vault | `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\` | `CONVENTIONS.md`, `ACIQ-SUALLAR.md`, `NOW.md`, `code-sessions\`, module specs in `texniki-hesabat\03-modullar\`; ignore `*-xxxxxxxx.md` hash-suffixed duplicates |
| Backend gap report | `C:\Users\user\Desktop\Layihə analizi və hesabat\hesabat\Backend vault analizi - *.md` | 2026-10-17/18, where backend and prototype differ |
| Kickoff prompt | `C:\Users\user\Desktop\Shoomla Front\SHOOMLA_FRONTEND_PROMPT.md` | full brief; wins on conflicts with other repo docs |
| Repo prototype extracts | `C:\Users\user\Desktop\Shoomla Front\docs\design\` | `TOKENS.md`, `PATTERNS.md`, `REGISTRY_SPEC.md`, `LAND_SPEC.md`, `PLANTINGS_SPEC.md`, `FIELD_WORK_SPEC.md`, `VISUAL_DIFF.md` |
| Repo team docs | `C:\Users\user\Desktop\Shoomla Front\` | `CLAUDE.md`, `CONTRIBUTING.md`, `docs\ARCHITECTURE.md`, `docs\GLOSSARY.md`, `docs\API_NEEDS.md`, `docs\adr\` |

Time limit: standalone Claude Design closes 2026-12-14 (per a DesignSync tool notice); the local export is the
working source and the claude.ai design link freezes the browser anyway.

Sources: repo `CLAUDE.md` «Sources of truth»; memory
`C:\Users\user\.claude\projects\c--Users-user-Desktop-Shoomla-Front\memory\shoomla-sources-of-truth.md`;
`SHOOMLA_FRONTEND_PROMPT.md` «Paths for this session» and section 0.
