---
title: "ADR-0001 — Scope: docs-only MVP, AZ ilk, sonra çox-ölkəli (⚠ bax Düzəliş)"
type: decision
status: active
created: 2026-05-19
updated: 2026-10-20
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
tags: [scope, mvp, jurisdiction]
---

# ADR-0001 — Scope: docs-only MVP, AZ ilk, sonra çox-ölkəli (⚠ bax Düzəliş)

> Tək cümlə: **~~İndi yalnız sənəd yazırıq (kod sonra),~~ → bax Düzəliş 2026-09-23; MVP səviyyəsi, real müştəri var, Azərbaycan yurisdiksiyası, sonra çox-ölkəli.**

## Kontekst

İstifadəçi kənd təsərrüfatı idarə etmə proqramı (FMS — Farm Management System) qurmaq istəyir. Bir çox modul olacaq: finance (alqı-satqı, giriş-çıxış, ƏDV təsiri, xərclər), eyni zamanda kənd təsərrüfatı modulları. Agri/farmOS kimi sistemlərə referans.

## Qərar

1. ~~**Yalnız sənədləşdirmə** indi. Kodlar sonra yazılacaq (`~/Documents/Projects/agri/` daxilində).~~ → bax Düzəliş 2026-09-23
2. **Yer**: `~/Documents/Obsidian/agri/` (yeni vault yox, mövcuda əlavə).
3. **MVP səviyyə**: real müştəri verəcəyik işlətsin. Sonra böyük proqram olacaq.
4. **Yurisdiksiya**: indi Azərbaycan. Sonra çox-ölkəli (multi-jurisdiction).
5. **Texniki qərarlar**: istifadəçi tərəfdən gələcək; kritik nöqtələrdə LLM dəqiqləşdirmə istəyəcək.

## Niyə

- Real müştəri var → spekulyativ feature-lər yox, fokus MVP-də.
- AZ ilk → Azərbaycan Vergi Məcəlləsi, MMUS hesablar planı, ETSN inteqrasiyaları kimi yerli spesifika sonra dəqiqləşdiriləcək.
- Sənəddən əvvəl kod yox → arxitektura/scope kilidlənmədən qod yazılması texniki borc yaradardı.

## Nəticələr

- [[decisions/0002-tech-stack]] — texniki seçimlər bu qərara tabe (MVP üçün sadə + AZ üçün uyğun).
- Bütün sənədlər Obsidian-da, llm-wiki desen ([[decisions/0000-vault-bootstrap]]).
- [[syntheses/open-questions]] — AZ vergi/mühasibat spesifikası istifadəçi tərəfdən gələcək.

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§B layihə məqsədi, §F bölmə 1-4)

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Kod fazası 2026-08-17-dən başlayıb** — Qərar 1 («yalnız sənədləşdirmə, kod sonra») qüvvədə deyil; kod `~/Documents/Projects/agri/agri-api/`-dədir. Mənbə: [[resume]] («KOD FAZASI BAŞLAYIB (2026-08-17)»), [[syntheses/lint-2026-09-23-design-view]] §4.
- **agri çox-təşkilatlı məhsuldur** — owner 2026-08-11 «Məhsuldur»: başqa təsərrüfatlara satılacaq (Qərar 3-dəki «sonra böyük proqram» bu formanı aldı) → [[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]. Mənbə: [[ACIQ-SUALLAR]] arxivi (2026-08-11), [[syntheses/lint-2026-09-23-design-view]] §4.
- Qərar 2, 4 və 5 dəyişməyib.
