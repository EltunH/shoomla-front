---
title: "agri FMS — Texniki Layihə Hesabatı — Üz və Mündəricat"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, backend, spec, index]
---

# GİZLİ — YALNIZ DAXİLİ İSTİFADƏ

# TEXNİKİ LAYİHƏ HESABATI

## agri FMS — Bağ Təsərrüfatı İdarəetmə Sistemi
### Backend Texniki Spesifikasiyası

| | |
|---|---|
| **Versiya** | v0.1 (draft) |
| **Tarix** | 16 iyul 2026 |
| **Müştəri** | AgroŞəfa MMC (ilk deploy; SaaS-hazır) |
| **Mövcud sistem** | Excel/kağız + HTML demo-prototip (təqdimat, 2026-06) |
| **Kanonik mənbə** | SRS §00–§10 + ADR 0007–~~0011~~ **0016** + [[code-sessions/OWNER-QERARLAR]] (owner cavabları 2026-09-23) + [[CONVENTIONS]] (`~/Documents/Obsidian/agri/`) — ⚡SRS-v3 prioriteti: [[texniki-hesabat/_konvensiya]] §0 bənd 6 |
| **Təsnifat** | Gizli — yalnız daxili istifadə |

> Bu sənəd **backend logic** əhatəlidir. Frontend (web app, mobil-first) ayrıca planlaşdırılır; burada yalnız interfeyslərin istehlak edəcəyi API müqavilələri, iş qaydaları və data modeli yer alır.
>
> **Arbitraj (owner, 2026-07-16):** SRS (04.07 snapshot) ilə prototipin sonrakı tarixli owner qərarları (05–15.07, ~40 qərar) ziddiyyətində **prototip üstündür**. Belə maddələr mətndə **⚡SRS-v2 #N** işarəsi daşıyır (N = [[syntheses/demo-vs-srs-2026-07-16]] delta №-si) və owner review-dan sonra SRS/ADR-lərə işlənəcək. Prototipdə olmayan, SRS-in şüurlu 04.07 əlavələri qüvvədədir.

---

## Mündəricat

| Bölmə | Başlıq | Alt başlıqlar | Fayl |
|---|---|---|---|
| 1 | Layihə Özəti | 1.1 Əsas hədəflər · 1.2 Layihə əhatəsi · 1.3 Strateji mövqe · 1.4 Çıxtı siyahısı | [[texniki-hesabat/01-layihe-ozeti]] |
| 2 | Texniki Memarlıq | 2.1 Ümumi memarlıq · 2.2 Data qatı · 2.3 Təhlükəsizlik memarlığı · 2.4 Async / derivation qatı · 2.5 Observability | [[texniki-hesabat/02-texniki-memarliq]] |
| 3 | Modullar və Funksiyalar | 3.0 Evrensel qaydalar · 3.1 Auth · 3.2 Users & Rollar · 3.3 Land (Bağlar & Torpaq) · 3.4 Tenure · 3.5 Plantings (Əkmələr & Mövsümlər) · 3.6 Field Work (Sahə işləri + Davamiyyət) · 3.7 Materials (Anbar + Transfer + PHI/doza kataloq) · 3.8 Finance (event-spine + Maya) · 3.9 Accounts (Kassa & Balanslar) · 3.10 Registry (Reyestr, 13 tab) · 3.11 Agronomy (Aqronomluq) · 3.12 Machinery (Texnika) · 3.13 Alerts (Xəbərdarlıqlar) · 3.14 Dashboard · 3.15 Audit · 3.16 Cross-cutting · 3.17 ER Hub | [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] |
| 4 | İstifadəçi Rolları və Səlahiyyət | 4.1 Rol modeli · 4.2 Rollar (6) · 4.3 İcazə matrisi (6×11) · 4.4 Scope modeli · 4.5 Masking və istifadəçi yaratma | [[texniki-hesabat/04-rollar-rbac]] |
| 5 | Təhlükəsizlik və Uyğunluq | 5.1 Kimlik · 5.2 Data · 5.3 Tətbiq · 5.4 İnfrastruktur · 5.5 Audit · 5.6 Uyğunluq | [[texniki-hesabat/05-tehlukesizlik-uygunluq]] |
| 6 | İnteqrasiyalar və Sərhədlər | 6.1 İxrac · 6.2 Hosting/Backup · 6.3 Əhatə xarici (seam-lər) | [[texniki-hesabat/06-inteqrasiyalar]] |
| 7 | Layihə Təqvimi | 7.1 Faz planı · 7.2 Sprint/task bölgüsü (karpathy) · 7.3 İş axını · 7.4 Milestone-lar · 7.5 Risk və asılılıq | [[texniki-hesabat/07-layihe-teqvimi]] |
| 8 | İnkişaf Prosesi | 8.1 Metodologiya · 8.2 Versiya nəzarəti · 8.3 CI/CD · 8.4 Test prosesi · 8.5 Review · 8.6 Təhvil · 8.7 Definition of Done | [[texniki-hesabat/08-inkisaf-prosesi]] |

## Status izləyicisi

| Bölmə | Status |
|---|---|
| 00 Üz/Mündəricat | ✅ draft |
| 01 Layihə Özəti | ✅ draft |
| 02 Texniki Memarlıq | ✅ draft v2 (arbitraj refit) |
| 03 Modullar (18 fayl: 3.00–3.17) | ✅ draft (ER Hub + 9 LINT həlli daxil) |
| 04 Rollar/RBAC | ✅ draft v2 (arbitraj refit) |
| 05 Təhlükəsizlik | ✅ draft v2 (arbitraj refit) |
| 06 İnteqrasiyalar | ✅ draft v2 (arbitraj refit) |
| 07 Layihə Təqvimi | ✅ draft (18 həftə / 7 faz / 9 milestone) — ⚡SRS-v3: MVP-1 = 7 modul (owner 2026-08-11), plan yenidən sıralanmalıdır ⏳ |
| 08 İnkişaf Prosesi | ✅ draft v2 (arbitraj refit) |

> **⚡SRS-v3 LINT (2026-09-23):** hesabat bölmələrinə 2026-08-05 → 2026-09-23 deltası (owner cavabları 09-23 [[code-sessions/OWNER-QERARLAR]], ADR 0012–0016, [[CONVENTIONS]], [[code-sessions/SESSION-STATE]], prototip `claude_design_logic_view/` tarixli qərarları) **⚡SRS-v3** işarəsi ilə tətbiq olundu — prioritet sırası [[texniki-hesabat/_konvensiya]] §0 bənd 6. Generasiya olunmuş birləşmə `TAM-HESABAT-v0.1.md` köhnəlmiş dublikat kimi **silindi** — kanonik mətn yalnız bölmə fayllarıdır (00–08 + 3.00–3.17). Tarixlə həll olunmayan ziddiyyətlər → [[syntheses/lint-2026-09-23-design-view]].
