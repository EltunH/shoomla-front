---
title: "MVP roadmap (modul sıralaması)"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-10-20
sources:
  - "[[resume]]"
  - "[[ACIQ-SUALLAR]]"
  - "[[code-sessions/SESSION-STATE]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[texniki-hesabat/07-layihe-teqvimi]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [mvp, roadmap, sequencing]
---

# MVP roadmap

> ⚠ LINT 2026-09-23: 2026-05-19/20 məzmunu (spec-pack-in 10 modulu — Product Intake, Storage Room Occupancy, soyuducu kirayəsi; MVP 1–5 fazaları) **köhnəlib** və buradan çıxarılıb. Səbəb: prototip qərarı «MVP = yalnız bağ/əkin; soyuducu, çeşidləmə, məhsul qəbulu çıxarıldı» ([[claude_design_logic_view/wiki/Decisions]]) + owner 2026-08-11 MVP-1 kəsiyi. Tarixi mənbə: [[sources/2026-05-20-product-spec-pack]] və [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]].

## Hədəf meyarı (owner, 2026-08-11)

> ★ **Tamamlanma şərti (owner 2026-09-24):** Göllər + Aqronom bölmələri tam formada olmadan layihə bitmiş sayılmır — Suvarma & Göllər dizaynda ✅ (2026-10-26), Aqronom ⏳; backend-də ikisi də yoxdur → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Y-01 (LINT 2026-11-03).

*«MVP heç olmasa 1 bağın müəyyən hissəsini bura keçirə bilsin»* — işlək **şaquli kəsik**, 15 modulun yarımçıq eni deyil ([[resume]] «MVP-1 KƏSİYİ»; [[ACIQ-SUALLAR]] arxiv 2026-08-11).

## MVP-1 — 7 modul (owner 2026-08-11)

| # | Modul | Məzmun (qısa) | Status (2026-09-26; hamısı `main`-də — LINT 2026-10-20) |
|---|---|---|---|
| 1 | `auth` (+ `users`) | login, refresh, reset/dəvət, RBAC guard, bağ-scope; platforma admini | ✅ Həftə 1–2 (08-16…19) + superadmin (09-22) — [[code-sessions/SESSION-STATE]] |
| 2 | `registry` | işçilər · iş növləri · vahidlər · sortlar · kateqoriyalar · kontragentlər | ✅ `main` ([[code-sessions/PLAN-registry]]) |
| 3 | `land` | bağ / kvartal / seksiya / cərgə | ✅ `main` ([[code-sessions/PLAN-land]]) |
| 4 | `plantings` | əkmə, sort-cərgə, itki | ✅ `main` ([[code-sessions/PLAN-plantings]]) |
| 5 | `field-work` | səhər plan → axşam Tamamla | ✅ `main` + N2 davamiyyət ([[code-sessions/PLAN-field-work]]) |
| 6 | `materials` | alış → sərf (partiya-FIFO) | ✅ `main` ([[code-sessions/PLAN-materials]]) |
| 7 | `finance` | Məsrəf + per-bağ kassa | ✅ `main` `87a1cae` ([[code-sessions/PLAN-finance]]) |

**MVP-1 audit (2026-09-30):** nüvə tamdır, boşluqlar və owner sualları → [[syntheses/mvp1-backend-audit-2026-09-30]]; MVP-2 layihəsi → [[code-sessions/PLAN-mvp2]].

**MVP-2 backend ✅ (2026-10-14, `main` `62ba099`, [[code-sessions/PLAN-mvp2]] W0–W6):** 8 modulun hamısı kodda. Qalan: frontend (A4 — ~~§33~~ → §46: **birlikdə** — komandadakı frontend developer əsas ekranları, Claude ayrı modulları və testləri yazır), hosting (A2, K-19 orada — [[code-sessions/OWNER-QERARLAR-2]] §44), Brevo real məktub. **Növbəti dalğa (owner §46, 2026-10-19): deploy-a hazırlıq** — Dockerfile, backup + bərpa məşqi, monitorinq/alert, real Brevo + SPF/DKIM, prod konfiqi. Sonrakı `main`: Shoomla adı `f0acb73`, migration düzəlişi `df6364b` (2026-10-19; LINT 2026-10-20).

~~**MVP-2-yə qalan 8:**~~ `accounts` (aging/nisyə detalı) · `agronomy` · `machinery` · `alerts` · `dashboard` · `tenure` · `audit` **ekranı** · `users` idarəetmə ekranı. Audit **yazılışı** ilk gündən var.

**MVP-1 idxalı (owner 2026-09-23 B4):** yalnız **kontragentlər + açılış borcları** və **işçilər** (başlanğıc vəziyyət olmadan maliyyə düzgün başlamır). Prototipdə 6 reyestr + jurnal idxalı var (29.08) — MVP-1-dən genişdir.
✅ **Kodda** `main` `0fc8573` (2026-09-26, [[code-sessions/PLAN-import]]). Bağlanış işləri (K-19 ölçmələri, LINT sinxronları): [[code-sessions/PLAN-closeout]].

**MVP-1-dən sonra (2026-09-26, [[code-sessions/OWNER-QERARLAR]] §23 — ~~owner cavabı gözlənilir~~ → cavablandı: Q2 = a (accounts); A4 → §46 birlikdə; LINT 2026-10-20):** ən zəif halqa backend-dən kənardadır — **frontend yoxdur (A4), hosting yoxdur (A2)**. Backend daxilində: MVP-1 borc yaradır, ödəmə yolu yoxdur → default növbəti iş **`accounts` minimumu** (ÖD- ödəniş + tərəf balansları). Pilota qədər qəsdən edilməyənlər: aqronomluq, texnika, xəbərdarlıqlar, dashboard. **`accounts` minimumu kodda** (2026-09-26, [[code-sessions/PLAN-accounts]]): ÖD- ödəniş (tərəf + haqq), ləğv, tərəf balansları borc-borc, açıq haqq borcları.

## Sıralama prinsipi

- Faz 1 riskə görə: **materials + partiya-FIFO view + maya + golden dataset əvvəl**, CRUD modulları sonra ([[resume]] 2026-08-11).
- ~~[[texniki-hesabat/07-layihe-teqvimi]]-dəki 18 həftəlik plan hələ 15 modulu ardıcıl düzür — MVP-1 kəsiyinə görə **yenidən sıralanmalıdır** (⏳).~~ → ✅ əvəzləndi: faktiki sıra bu səhifədədir (MVP-1 → MVP-2 W0–W6), icra tarixləri 07 §7.2 cədvəlində; 18 həftəlik plan tarixçədir (LINT 2026-10-20).
- Qrafik indikativdir, keyfiyyət üstündür (owner 2026-08-11); faktiki gecikmə ~4 həftə ([[code-sessions/SESSION-STATE]] 2026-09-22).

## Tarixi qeyd (May 2026)

2026-05-20-də «operations-first» sırası qəbul edilmişdi (spec-pack-in storage-first sırası rədd) — bu prinsip MVP-1 kəsiyində də qorunub (əməliyyat nüvəsi → maliyyə). Konfiqurasiya olunan torpaq iyerarxiyası, Crop Season (illik) və Asset Rental modulu sonradan dəyişib: [[concepts/land-hierarchy]] · [[concepts/crop-season]] · [[concepts/asset-rental]].

## Bağlantılar

- [[syntheses/project-overview]]
- [[texniki-hesabat/07-layihe-teqvimi]]
- [[syntheses/open-questions]]
