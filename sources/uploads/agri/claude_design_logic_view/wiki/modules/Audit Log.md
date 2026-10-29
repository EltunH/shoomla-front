---
type: module
updated: 2026-07-02
tags: [module, audit]
---
# Audit Log (Audit jurnalı)

Immutable trail — records are never deleted, only appended. Primary action is **İxrac** (export).

Columns: **Kim · Modul · Əməliyyat · Köhnə → Yeni · Nə vaxt**. Captures create / approve / cancel /
edit / role-change events for traceability.

## Live sources (2026-07-02)
Kvartal CRUD ([[Orchards and Land]]) writes real audit rows: **yaradıldı** ("— → Üzüm bağı · 1-ci
kvartal (Quba Bağı)"), **düzəliş** with a field-level diff ("cərgə 45 → 40 · seksiya 2 → 3"),
**silindi**. The actor comes from the logged-in profile automatically (cannot be typed over) and the same
events also appear as the kvartal's own **Tarixçə** block. User-generated rows persist in
`agriUserData.v1` and merge above the demo rows.
