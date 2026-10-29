# Shoomla / agri — Wiki schema

This is an **LLM-maintained knowledge base** for the **agri** farm-management prototype
(tenant: AgroŞəfa MMC, Azerbaijan, AZN ₼). The product source lives in `agri FMS.dc.html`.
You (the LLM) own this wiki; the human curates and asks questions.

## Conventions
- **Language (11.10 düzəliş):** ilk səhifələr (concepts/, modules/, Decisions-in köhnə hissəsi) **English** yazılıb; iyul 2026-dan bəri yeni məzmun **Azərbaycan dilindədir** və belə davam edir (sahib, 11.10). Köhnə ingiliscə səhifələr tərcümə olunmur — yeniləndikcə AZ bloklar əlavə olunur. Original rule: Azerbaijani domain terms are kept verbatim
  (e.g. *kvartal*, *cərgə*, *sərmayə*, *məsrəf*, *nisyə*) with an English gloss on first use.
- **Reply language:** when talking to the user, answer in **Azerbaijani**.
- **Links:** connect pages with `[[Wikilinks]]` (Obsidian style). Every page links to its neighbours.
- **Frontmatter:** each page starts with YAML `type`, `updated`, `tags`.
- **Currency:** AZN (₼). Numbers in pages are **demo/mock data** from the prototype unless noted.

## Structure
- `index.md` — catalog / map of content (MOC). Read this first to find pages.
- `log.md` — append-only chronological log (`## [YYYY-MM-DD] kind | title`).
- `Backlog.md` — prioritized open issues (P1…); when the user asks **"nə qalıb?"**, start here top-down.
- `Product Overview.md` — what the app is, module list, tech notes.
- `modules/` — one page per app module (screen).
- `concepts/` — cross-cutting domain concepts (hierarchy, finance model, etc.).
- `Decisions.md` — decision log (why things changed).
- `Field Discovery Mapping.md` — discovery-doc requirements → implementation.
- `Glossary.md` — AZ ⇄ EN domain terms.

## Workflows
- **Ingest** (a product change or new requirement): read it, discuss, then update the relevant
  module/concept page(s), refresh `index.md`, append to `log.md`. One change may touch several pages.
- **Query**: read `index.md`, drill into pages, synthesise with links. File reusable answers back as pages.
- **Lint**: check for stale numbers, contradictions, orphan pages, missing cross-links; suggest follow-ups.

## Scope guardrail
MVP = **orchard/planting (bağ/əkin) only**. Cold storage (soyuducu), sorting (çeşidləmə) and
post-harvest logistics are **out of scope** (deferred). Do not reintroduce them as modules.

> **Scope dəqiqləşməsi (sahib təsdiqi 11.10):** Maliyyədəki «Saxlama lotları» (N8) və tara uçotu soyuducu/çeşidləmə **idarəetmə** modulu deyil — yalnız saxlama, çeşidləmə və tara xərclərinin maya dəyərinə yığılmasıdır və scope daxilindədir. Soyuducu yer/kamera/temperatur idarəsi kənarda qalır. → [[Shipments and Storage Lots]]
