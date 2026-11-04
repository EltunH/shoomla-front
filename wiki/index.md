---
type: index
updated: 2026-11-03
tags: [index]
---
# Shoomla Frontend wiki

Status 2026-10-28: first deliverable done; Orchards & Land iterations 1-2 (tenure) done; httpOnly-cookie session;
visual parity pass done (Inter + normal line height, all built screens re-measured); Plantings iterations 1-2 done
(seasons close / reopen with maya, replant / fill); Field work iteration 1 done, iteration 2: 15a-15d done (attendance, materials + dose, piece pay, full-size fill). Other modules are placeholders. Backend `openapi.json` not available yet. Schema: `CLAUDE.md`.

## Resume here
Next session: read [[Start Here]] first (reading order, rules), then continue from this section. Phase A (audit,
owner 2026-11-03) is running: A3 fixes in owner order under the process guards (screen inventory, fresh-agent parity
gate with `Result: pass`, verify hook). Done: LND-02 kvartal wizard (repo b8eefb9 on `feat/finance-17i`, see
[[Orchards and Land]] F1). Next: Əkmələr parcel panel and loss dialog (`docs/inventory/drafts/plantings-*.md`, move them to `docs/inventory/` first; owner
answers OQ-14 Sil, OQ-15 tons, OQ-16 no future date, OQ-17 an inventory per screen), then A3-sys (system seed data
only deactivated, never edited or deleted), then the rest of `docs/AUDIT_2026-11-03.md` group A. Super Admin (phase SA) is last. Gate: run the edge set yourself first; at most two rounds, then closeout (PARITY_GATE «Round limit»). Owner
answers: `docs/OWNER_QUESTIONS_2026-11-03.md` (final; map a gate `q` onto them before asking). Latest entry in
[[log]]; repo `progress.md` «RESUME HERE». `.claude/` stays untracked on purpose.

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
- [[Finance]] - kassa, cashbook, payments, Məsrəf, Sərmayə, Gəlir, Maya, salary, period lock; Ziyan, Göndərmələr, Saxlama lotları (mocked); 17a-17q, 17r-1..17r-3b done, 17r-4 next.
- [[Materials and Stock]] - stock states, batches, purchase, stocktake, price, transfer, tara; stock views, purchase drawer, roles, bulk price, stocktake, transfer, beh done; 16h next.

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
