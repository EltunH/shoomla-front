---
title: "SRS §02 — Rollar & RBAC (icazə matrisi)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, rbac, roles, security]
---

# §02 — Rollar & RBAC

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/04-rollar-rbac]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.
> Rol modeli: burada 5 rol; kanon **6 rol** (⚡SRS-v2 #2). ⚡#35 bağlandı 2026-09-24 (Dəq 5 = a): MVP-1-də 6 statik rol + kodda default-lar, Sahibin rol icazələrini dəyişməsi MVP-1-dən sonra — [[code-sessions/OWNER-QERARLAR]] §8.

> ✅ **Təsdiqləndi (2026-07-04).** Prototipdə matris göstərilir amma **tətbiq olunmur** (fake client-side auth) — real sistemdə server-side enforce olunmalıdır.

## Rollar (5)
| Rol | Təyinat |
|---|---|
| **Sahib** (OWNER) | Tam səlahiyyət; yeganə istifadəçi idarəçiliyi |
| **Mühasib** (ACCOUNTANT) | Maliyyə tam; əməliyyat oxu |
| **Menecer** (MANAGER) | Əməliyyat tam (torpaq/əkmə/sahə işi/material); maliyyə oxu |
| **Operator** (OPERATOR) | Sahə data girişi (plan/fakt); qalan oxu/yox |
| **Baxış** (VIEWER) | Yalnız oxu + ixrac |

## İcazə matrisi
**Legend:** **O**=oxu · **Y**=yarat · **D**=düzəliş · **L**=ləğv/void · **İ**=ixrac · **—**=girişsiz

| # | Modul | Sahib | Mühasib | Menecer | Operator | Baxış |
|---|---|---|---|---|---|---|
| 1 | Dashboard | O İ | O İ | O İ | O* | O İ |
| 2 | Bağlar & Torpaq | O Y D L İ | O İ | O Y D L İ | O | O İ |
| 3 | Əkmələr & Mövsümlər | O Y D L İ | O İ | O Y D L İ | O | O İ |
| 4 | Sahə işləri | O Y D L İ | O İ | O Y D L İ | O Y D** | O İ |
| 5 | Materiallar & Anbar | O Y D L İ | O İ | O Y D L İ | O*** | O İ |
| 6 | Gəlir | O Y D L İ | O Y D L İ | O | — | O İ |
| 7 | Sərmayə | O Y D L İ | O Y D L İ | O | — | O İ |
| 8 | Məsrəf | O Y D L İ | O Y D L İ | O | — | O İ |
| 9 | Kassa & Balanslar | O Y D L İ | O Y D L İ | O | — | O İ |
| 10 | Reyestr | O Y D L İ | O (finance tab Y D) | O Y D | O | O İ |
| 11 | İstifadəçilər & Rollar | O Y D L İ | — | — | — | — |
| 12 | Audit jurnalı | O İ | O İ | O İ | — | O İ |

**Qeydlər:**
- **Audit** append-only, sistem yazır → heç bir rol Y/D/L edə bilməz (yalnız O İ). Dashboard & Audit = read-only ekranlar.
- **\*** Operator Dashboard: yalnız operational KPI; maliyyə tiles (mənfəət/kassa/alacaq-verəcək) **gizli** (field-level masking). ✅
- **\*\*** Operator Sahə işləri: səhər plan yaradır + axşam "Tamamla" (D=yalnız tamamlama; gündəlik qeyd **dəyişməzdir**, keçmiş redaktə yox; **ləğv yalnız Menecer/Sahib**). Tamamlamada əmək ödənişi yalnız **"veriləcək"** qaralaması — **"verildi"** (kassa çıxışı) çevirməsi Menecer/Sahib/Mühasib (owner 2026-07-04; Operator Kassa=— sətri ilə uyğunluq).
- **\*\*\*** Operator Materiallar: yalnız O; material götür/sərf **Sahə işləri axını** ilə (alış/yararsız işarələmə = Menecer/Sahib).
- Mühasib Reyestr: finance tabları (Müştərilər, Təchizatçılar, Kateqoriyalar) Y/D; operational tablar (Sortlar, Materiallar, İşçi kat.) yalnız O.

## Scope (Bağ əhatəsi) — roldan ayrı ox
Hər user "**Bütün bağlar**" və ya **konkret bağ(lar)**a scope-lanır. **Rol = NƏYİ** (əməliyyatlar), **scope = HANSI bağı** (data görünürlüyü) təyin edir. İkisi də **server-side enforce** (org_id-dən sonra ikinci filter). → [[decisions/0008-multi-tenancy-org-scoping]]

## Təhlükəsizlik siyasəti (təklif — təsdiq gözləyir)
- **Session:** JWT access ~60 dəq + refresh ~14–30 gün (remember-me); idle timeout ~8 saat (iş günü).
- **Parol:** min 8 simvol, ≥1 hərf + ≥1 rəqəm; bcrypt hash ([[decisions/0007-backend-stack]]); email ilə reset (prototipdə flow var).
- **Failed-login lockout:** **5 uğursuz cəhd → 15 dəq müvəqqəti kilid** ✅ + opsional email xəbərdarlıq.
- **Audit tamper-evidence:** append-only + DB-trigger immutability ([[decisions/0011-build-conventions]]); actor yalnız JWT-dən (yazıla bilməz).

## Təsdiqləndi (2026-07-04)
1. **Menecer maliyyə = yalnız oxu** (görür, dəyişmir).
2. **Operator Dashboard maliyyə = gizli** (yalnız operational KPI).
3. **Lockout = 5 cəhd / 15 dəq.**
