# agri — Farm Management System (project rules) — ORİJİNAL (köhnə layihənin CLAUDE.md-si, adı dəyişdirilib 21.09.2026; qüvvədə olan qaydalar kökdəki CLAUDE.md-dədir)

## MOBILE-FIRST IS MANDATORY
The ENTIRE project must be **mobile-first**. Every screen, every new feature, every
edit must look and work great on a phone FIRST, then scale up to tablet/desktop.

- Design and verify the mobile (≤480px) layout before the desktop layout.
- Layouts use a JS-driven `isMobile` flag (computed from viewport width + resize
  listener) since DC inline styles can't use media queries. Stack columns, collapse
  multi-column grids, and use an off-canvas drawer for navigation on mobile.
- Tap targets ≥ 44px. No horizontal overflow on phone widths. Tables either become
  card lists or get a horizontal-scroll wrapper on mobile.
- When adding ANY new screen/component, build the mobile layout first.

## Product context
- App name: **agri**. Tenant: **AgroŞəfa MMC** (Azerbaijan, AZN ₼).
- Multi-farm, single-org farm management. Primary language **AZ** (EN toggle).
- Brand green `#16a34a` / `#15803d`, neutrals slate, Inter font, tabular-nums for numbers.
- Main file: `agri FMS.dc.html` (single Design Component).
- **MVP scope = əkin/bağ only.** Cold storage (soyuducu), sorting (çeşidləmə) and
  product-intake were removed and will be added later. Active modules: Dashboard,
  Fermalar & Torpaq, Əkmələr & Mövsümlər, Əməliyyatlar, Gəlir, Xərc, Ödənişlər &
  Balanslar, Reyestr, İstifadəçilər & Rollar, Audit. There are only 2 farms now
  (Quba Alma Bağı, Şamaxı Üzüm Bağı) — no cold-storage complex. (Module names have since evolved — see the wiki for the current list.)

## Knowledge base (wiki)
A full Obsidian-style wiki lives in `wiki/` — start at `wiki/index.md`; its own schema/conventions are
in `wiki/CLAUDE.md`. **Read it for full product + domain context** (modules, finance model, hierarchy,
decisions, glossary). **NEVER update the wiki on your own** — only when the user explicitly asks
("wikini yenilə" / "write it to the wiki"); then update the relevant `wiki/` page(s), refresh
`wiki/index.md`, and append an entry to `wiki/log.md`. Wiki pages are in English; reply to the
user in Azerbaijani.
