---
type: index
updated: 2026-10-29
tags: [index]
---
# Shoomla Frontend wiki

Status 2026-10-28: first deliverable done; Orchards & Land iterations 1-2 (tenure) done; httpOnly-cookie session;
visual parity pass done (Inter + normal line height, all built screens re-measured); Plantings iterations 1-2 done
(seasons close / reopen with maya, replant / fill); Field work iteration 1 done, iteration 2: 15a-15d done (attendance, materials + dose, piece pay, full-size fill). Other modules are placeholders. Backend `openapi.json` not available yet. Schema: `CLAUDE.md`.

## Resume here
Next session: read [[Start Here]] first (reading order, rules), then continue from this section. Phase 17 Finance: 17a spec done (repo 77adf6d). Next step: **17b** finance skeleton and MSW ledger (plan in
`task_plan.md` Phase 17, `docs/design/FINANCE_SPEC.md` 7-8). Materials iterations 1-2 are done (iteration 3 later). Owner rule 2026-10-29: prototype pickers are [[SearchSelect]], never native selects. Details: [[Materials and Stock]] «Next»; latest entry in [[log]];
repo `progress.md` «RESUME HERE» holds the same pointer plus working rules. Open: Q20, Q21, Q23, Q25-Q38, Q50; AN-49..AN-113.

## Start here
- [[Start Here]] - what Shoomla and this frontend are, reading order, end-of-phase routine, outside sources.
- [[Working Rules]] - every owner and working rule with its reason: language, act vs ask, parity method, review, verify.
- [[Decision Log]] - every decision so far by topic, with date, reason and source.

## Overview
- [[Frontend Overview]] - stack, architecture, how to run, repo docs.
- [[Code Conventions]] - folder layout, feature anatomy, apiClient and errors, preview pattern, forms, i18n, MSW, tests, styling, commits.
- [[Module Status]] - one row per product module.

## Domain
- [[Product Map]] - every Shoomla module (built or not), backend spec, frontend status, what feeds what.
- [[Glossary]] - domain terms in Azerbaijani with English gloss and where they appear.
- [[Roles and Permissions]] - six roles, demo logins, module and action matrix, money visibility.
- [[Business Rules]] - R-01..R-64, conventions K-xx, QS-xx: what the UI shows, what the backend enforces.

## Design
- [[Design System]] - tokens (colour, type, radius, shadow), breakpoints, prototype-to-class mapping.
- [[UI Patterns]] - every UI pattern with prototype values and the app component.
- [[Visual Parity]] - owner rule and the measuring method; remaining differences.

## Modules
- [[Auth and Shell]] - login, forgot password, session (httpOnly cookie), role nav, orchard switcher, language, mobile nav.
- [[Registry]] - customers, suppliers, landowners: list, detail, form, delete (template module).
- [[Orchards and Land]] - kvartal list, detail, row groups, wizard, tenure, archive.
- [[Plantings and Seasons]] - plantings, losses, replant / fill, seasons close / reopen with maya.
- [[Field Work]] - journal, plan, complete (materials, dose, piece pay, full size, machinery, water, gates), cancel, detail, attendance; done.
- [[Finance]] - income, expenses, capex, kassa, payments and balances, salaries, maya, period lock; 17a spec done, 17b next.
- [[Materials and Stock]] - stock states, batches, purchase, stocktake, price, transfer, tara; iterations 1-2 done (stock views, purchase with beh, bulk price, stocktake, transfer); iteration 3 open.

## Components
- [[Shared UI Catalog]] - every export of shared/ui, lib, hooks, i18n, api, config.
- Controls: [[Button]], [[IconButton]], [[Form Controls]], [[SearchSelect]], [[Field]], [[Checkbox]], [[Switch]], [[SearchInput]].
- Display: [[Badge]], [[Callout]], [[Card]], [[KpiCard]], [[PageHeader]], [[Table and CardList]], [[Data States]], [[ComingSoon]], [[Logo]], [[LanguageToggle]].
- Overlays: [[Modal]] (centred card on every width), [[ConfirmDialog]], [[Drawer]], [[Toast]].
- Helpers: [[Format Helpers]], [[useDebouncedValue]], [[useFieldError]].

## Decisions
- [[ADR Index]] - repo ADRs 0001-0006 in full.

## API
- [[API Needs]] - everything the frontend needs from agri-api (AN-0..AN-61), status and what is mocked.

## Questions
- [[Open Questions]] - open questions with applied defaults, answered ones, source contradictions.

## Log
- [[log]] - chronological record.
