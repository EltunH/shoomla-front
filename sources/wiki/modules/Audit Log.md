---
type: module
updated: 2026-10-28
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

## 28.10 — Platforma dəstək sessiyası ([[Super Admin]])
- persistUser-də tək çağırış `_saImpRoute` (rol möhüründən əvvəl): sessiya yoxdursa heç nə etmir.
- **A (auditli):** yeni sətirlərdə `who='Shoomla dəstək (admin)'`, `rol='Shoomla dəstək'`, `saImp=<sessiya id>`; girişin özü «dəstək girişi · səbəb: …».
- **B (səssiz):** yeni sətirlər müştəri auditindən çıxarılır → `saPlatform.v1` audit `imp_change` (modul · əməliyyat · diff).
- **Dondurma:** giriş cəhdi «⛔ giriş cəhdi · hesab dondurulub — lisenziya tələb olunur».
