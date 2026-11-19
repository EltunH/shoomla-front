---
title: "ADR-0003 — Domain model: konfiqurasiya edilə bilən land hierarchy, konkret cədvəllər (⚠ bax Düzəliş)"
type: decision
status: active
created: 2026-05-19
updated: 2026-10-20
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
tags: [domain-model, land-hierarchy, schema-design]
---

# ADR-0003 — Domain model

> Tək cümlə: **PRD-nin sadə modeli baza, lakin ~~konfiqurasiya edilə bilən land hierarchy (`parcel → kvartal → section`), `row`/`plant` optional~~ → bax Düzəliş 2026-09-23; generic Asset/Log yox, konkret cədvəllər (harvests, sorting_runs, treatments, ...).**

## Land hierarchy

PRD-nin başlanğıc modeli: `Plot → Plant` (iki səviyyə).

FM araşdırması daha dərin model təklif etdi. Yekun qərar — ~~**konfiqurasiya edilə bilən**~~ → bax Düzəliş 2026-09-23:

```
Organization (tək, gələcəkdə multi-tenant)
  → Farm (Quba, Şamaxı, ...)
    → Site (bağ sahəsi, soyuducu obyekt, ...)
      → Parcel (xəritədə polygon + area)
        → Block / Kvartal (əsas crop management unit)
          → Sub-block / Section (optional)
            → Row / Cərgə (optional)
              → Bed (optional, tərəvəz/istixana)
                → Tree / Plant (optional, advanced)
```

~~Organization (tək) · Site · Parcel · Bed səviyyələri; hər müştərinin öz səviyyə dəstini seçməsi~~ → bax Düzəliş 2026-09-23

İstifadəçinin sözü: *"adlandirmada bezi deyisiklikler ola biler uzagi oda problem deyil"* — adlar müştəri ehtiyacına görə dəyişə bilər (məsələn `parcel` yerinə `bağ`, `kvartal` yerinə `sahə`).

Detallar: [[concepts/land-hierarchy]].

## Generic vs konkret cədvəllər

FM araşdırması farmOS-un generic `Asset/Log` modelini təklif etdi. **Qərar: konkret cədvəllər.**

- `harvests`, `sorting_runs`, `treatments`, `irrigations`, `inputs_usage`, ...
- Hər biri öz cədvəli, öz sahələri ilə.
- Niyə: PRD-nin yanaşması, MVP üçün daha az abstraction, daha sadə UI/forms, daha aydın hesabatlar.

## Crop Season — first-class entity

Ayrıca ADR: [[decisions/0004-crop-season-first-class]].

## Çox-farm

Ayrıca ADR: [[decisions/0006-multi-farm-single-tenant]].

## Asset Rental modulu

Ayrıca ADR: [[decisions/0005-asset-rental-module]].

## Vahidlər (PRD-dən qorunur)

- **Pul**: AZN qepik **integer** (decimal yox).
- **Çəki**: gram **integer**.

## Nəticələr

- ~~Schema dərinliklərin hamısını dəstəkləyir, hər müştəri özü hierarchy səviyyəsini seçir.~~ → bax Düzəliş 2026-09-23
- Adlandırma müştəriyə özelləşdirilə bilər (i18n + display label-lar).
- Konkret cədvəllər hər feature üçün ayrı CRUD səhifəsi tələb edir — kod həcmi daha çox, lakin daha aydın.

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§F bölmə 1)
- [[sources/2026-05-18-fm-architecture-research]] (bölmə 3, 9)
- [[sources/2026-05-18-fms-prd-techspec]] (modullar bölməsi)

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **İyerarxiya sabitdir, yalnız səviyyə adları konfiqdir:** Org → Bağ → Meyvə (törəmə ad qatı) → Kvartal → Seksiya → Cərgə → Ağac. «Parsel» ayrıca səviyyə deyil (Parsel ≡ Kvartal); Site və Bed səviyyələri yoxdur. Səviyyə adları sərbəst mətndir (⚡SRS-v2 #47, 2026-07-14). Mənbə: [[texniki-hesabat/_konvensiya]] §2, [[texniki-hesabat/03-modullar/3.03-land]], [[concepts/land-hierarchy]], [[syntheses/lint-2026-09-23-design-view]] §4.
- **Organization tək deyil** — agri çox-təşkilatlı məhsuldur (owner 2026-08-11) → [[decisions/0012-rls-faz0]]; ətraflı [[decisions/0006-multi-farm-single-tenant]] «Düzəliş 2026-09-23».
- Konkret cədvəllər (generic Asset/Log yox) qərarı dəyişməyib.
