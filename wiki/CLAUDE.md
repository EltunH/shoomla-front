# Frontend wiki schema

This vault is the compiled knowledge base of the Shoomla **frontend**. Claude writes and maintains it; the owner reads
it in Obsidian. Re-read this file at the start of every session.

## Layers

1. Raw sources (read-only): design export `C:\Users\user\Desktop\Layihə analizi və hesabat\` (prototype, product wiki,
   backend vault, reports) and the repo this vault lives in (`wiki/` of `shoomla-front`).
2. This wiki (Claude owns it).
3. This schema (evolved together with the owner).

## Page types (frontmatter `type`)

| type | location | content |
|---|---|---|
| index | `index.md` | catalog of every page with one-line summary, status line on top |
| log | `log.md` | append-only: `## [YYYY-MM-DD] kind \| title`, kind = ingest, build, decision, query, lint |
| overview | `overview/` | start here, working rules, stack, architecture, code conventions, how to run, module status |
| domain | `domain/` | glossary, roles and permissions, business rules the UI shows, product module map |
| design | `design/` | design system: tokens, patterns, parity method |
| module | `modules/` | per product module: screens built, components, endpoints, deviations, open questions |
| component | `components/` | shared components only: purpose, variants, where used |
| decision | `decisions/` | short ADR summary + path of the repo ADR (the repo holds the full text) |
| api | `api/` | mirror of repo `docs/API_NEEDS.md` |
| questions | `questions/` | unresolved questions and source contradictions |
| prototype | `prototype/` | logic map of one prototype screen: state, handlers, formulas, texts, styles with P:lines («Prototype logic map», owner 2026-11-05) |

## Conventions

- Pages in English; Azerbaijani domain terms verbatim with an English gloss on first use.
- Frontmatter: `type`, `updated` (YYYY-MM-DD), `tags`.
- `[[Wikilinks]]` only between pages of this vault. Product and backend pages are referenced by full path.
- Goal (owner 2026-10-28): a new session that reads only this vault understands the frontend completely - every
  decision, rule, convention, working method and module - and can write code that fits. So pages carry the working
  content itself (rules, values, shapes, reasons), not only links. Each section names its source path (repo file,
  prototype line `P:n`, product / backend page) so it can be re-checked; when a source changes, the page is updated in
  the same session.
- Every page linked from `index.md` and from at least one neighbour. No orphans.

## Operations

- **Ingest** at the end of every phase or module: update the module page, [[Module Status]], affected component,
  decision and api pages, [[index]], and append to [[log]] with the verify result. Ingest is part of «done»: a phase
  is not finished until it is in the wiki.
- **Resume here** (section of [[index]]): always names the next step. Update it at every ingest. A new session given
  only this vault's path starts there, then reads the repo `progress.md` «RESUME HERE» for the working rules.
- **Git** (2026-10-29): this vault is the `wiki/` folder of the code repo `https://github.com/EltunH/shoomla-front`
  (private), so cloud sessions see it too. Every ingest ends with a commit (its own, after the code commit) and
  `git push` (never force-push). The old repo `shoomla-front-wiki` is retired.
- **Query**: read [[index]] first, drill down, answer with links; file reusable answers back as pages.
- **Lint** on request or every few sessions: contradictions, stale claims vs code, orphans, missing pages and links.
