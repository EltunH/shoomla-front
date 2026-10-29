---
title: "Data model — core (5-li nüvə) — KÖHNƏLİB"
type: synthesis
status: stale
created: 2026-05-19
updated: 2026-09-23
redirect: "[[texniki-hesabat/03-modullar/3.17-er-hub]]"
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [domain-model, data-model, core, stale]
---

# Data model — core (KÖHNƏLİB)

> ⚠ LINT 2026-09-23: bu səhifənin 2026-05-19/20 məzmunu (5-li nüvə Asset/Location/Crop Season/Operation Log/Lot, `sites/parcels/beds`, `sorting_runs`, `storage_movements`, `rental_*`, «pul tipi açıq ziddiyyət») **tam köhnəlib və silinib**. Cari data modeli: **[[texniki-hesabat/03-modullar/3.17-er-hub]]** (ER hub) + [[texniki-hesabat/_konvensiya]] §2 və «⚡SRS-v3» bölməsi. Köhnə mətn vault backup-dadır (`.backups/agri-vault-2026-09-23-2011.tar.gz`).

## Nə qaldı (hələ də keçərli prinsiplər)

- **Konkret cədvəllər**, generic farmOS `Asset`/`Log` yox — [[decisions/0003-domain-model]].
- **Pul = bigint qəpik**, float qadağan; `numeric(18,2)` ziddiyyəti bigint xeyrinə bağlanıb — [[decisions/0009-finance-cost-model]] (2026-07-03).
- UUID PK; business/created/updated tarixləri ayrı; no-hard-delete + audit — [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]].

## Nə dəyişdi (qısa xəritə)

| Köhnə (May) | Cari | Mənbə |
|---|---|---|
| Org → Farm → Site → Parcel → Block → Section → Row → Bed → Plant (konfiqurasiya) | Org → Bağ → (Meyvə) → Kvartal → Seksiya → Cərgə → Ağac | [[texniki-hesabat/_konvensiya]] §2 · [[texniki-hesabat/03-modullar/3.03-land]] |
| `crop_seasons` (blok × il) | sezon `(bağ, məhsul)`, əl ilə bağlanır (prototip 2026-09-22/23) | [[texniki-hesabat/_konvensiya]] «⚡SRS-v3» |
| `harvests / treatments / irrigations …` ayrı cədvəllər | iki-fazalı iş qeydi (plan → Tamamla), iş növü kataloqu | [[texniki-hesabat/03-modullar/3.06-field-work]] |
| `lots / storage_movements / sorting_runs` (soyuducu MVP) | soyuducu modul deyil; saxlama xərci **N8 saxlama lotu** (14.08) | `claude_design_logic_view/wiki/Backend Handoff.md` §5b |
| `rentable_assets / rental_*` | MVP-də yoxdur (bağ/əkin scope) | [[concepts/asset-rental]] |
| `sales / expenses` + `payment_status` | append-only `financial_events` + `cost_allocations`, (tərəf, bağ) balansları | [[texniki-hesabat/03-modullar/3.08-finance]] · [[texniki-hesabat/03-modullar/3.09-accounts]] |
| tək təşkilat | çox-təşkilatlı məhsul, RLS | [[decisions/0012-rls-faz0]] |
