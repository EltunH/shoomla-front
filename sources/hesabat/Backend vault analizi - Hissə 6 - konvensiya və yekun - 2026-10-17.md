# Backend vault analizi — Hissə 6: konvensiya, kod qərarları, audit, xəritə planı

17.10.2026 · Mənbələr: `texniki-hesabat/_konvensiya.md`, `code-sessions/KOD-QERARLARI.md`, `syntheses/mvp1-backend-audit-2026-09-30.md`, `syntheses/game-like-orchard-map-plan.md`.

## 1. Ən vacib tapıntı: «SRS tərəfi qalanlar»

Backend-in arbitraj qaydası (16.07, sizin qərarınız) belədir: «prototip üstündür, amma **SRS-də olub prototipdə sadəcə olmayan** şeylər kanon qalır». Yəni backend bu funksiyaları prototipdə olmasa da qurmağa hazırlaşır. İndi bizim wiki kanon olacaqsa, hər biri üçün qərar lazımdır: ya prototipə gətirilir, ya da wiki-də «rədd edildi» yazılır.

| SRS-də var | Prototipdə | Qeyd |
|---|---|---|
| Beh / avans | var (R-37) | uyğun |
| Sahibkarın öz pulunu qoyması | var — Kassa → «Mədaxil (digər)» (yoxlandı) | uyğun |
| Subsidiya | var — Gəlir → «Digər gəlir» (yoxlandı) | uyğun |
| Satış ≤ yığım şərti | var — amber + səbəb | uyğun |
| Yararsız material | var | uyğun |
| **Kassa sayımı** | **yoxdur** | Hissə 2b M1 |
| **Aylıq anbar sayımı rejimi** | sayım var, aylıq rejim yoxdur | sual |
| **Torpaq sahibi = Reyestr tərəfi** (sərbəst mətn qadağan) | sərbəst mətn | Hissə 2c — data bütövlüyü |
| **İcarə 4 tip** (Subicarə daxil) | 3 tip | Hissə 2c |
| **Köhnə qeyd («retro») üçün tavan** | yoxdur | sual: köhnə qeydin tarixinə və ya məbləğinə hədd olsunmu? |

## 2. Kod qərarlarından prototipə aid olanlar

- **Adların müqayisəsi:** backend `i / ı / I / İ` hərflərini bir hərf sayır, ona görə «QOZ-FINDIQ» və «Qoz-fındıq» eyni ad sayılır. Adi `lower()` bunu tutmur. Prototipdə kataloq dublikatı necə yoxlanır — **yoxlanmalı**. Səhv olarsa eyni material iki dəfə yaranar və anbar qalığı bölünər. [Ehtimal]
- **Unikallıq qaydaları:** vahid, məhsul, iş növü, maliyyə kateqoriyası və günəmuzd kateqoriyası bağ daxilində ada görə unikaldır; sort məhsul daxilində; tərəf bağ + tip üzrə; işçi tam ada (ad + soyad) görə. Bizim wiki-də bu qaydalar bir yerdə yazılmayıb. → **wiki-yə yazılsın.**
- **Silmə = yumşaq silmə + audit surəti** (R-33). Prototiplə eyni, uyğundur.
- **Səhifələmə: 20 sətir, maksimum 100.** Prototipdə Audit 50-lik səhifələrlə gedir — fərq vacib deyil, frontend həll edəcək.

## 3. MVP-1 audit (30.09)

Bizim üçün yalnız bir faydalı sətir var: backend tərəfdə də norma/doza həddi 20% sərt yazılmışdı və saat qurşağı sabit idi. Sonra §30-da bağ-bağ edildi. Bu, sizin 17.10 qərarınızla («hər bağın öz faizi») üst-üstə düşür.

## 4. «Oyun kimi bağ xəritəsi» planı (10.10, draft)

- **Fikir:** bağ → kvartal → cərgə → ağac xəritəsi, klik edəndə kart açılır; xəbərdarlıqlar xəritədə pin kimi görünür; sezonu geri oynatmaq (time-lapse) mümkündür. Canlı izləmə yoxdur, çünki müştəri GPS istəmir.
- **Sizin cavablarınız (10.10):** landing indiki kimi qalsın; xəritə MVP-yə girsin, ya yox — hələ qərar verməmisiniz.
- **Mənim fikrim:** prototipdə «Bağlar & Torpaq» bölməsində kvartal kartları və cərgə görünüşü artıq var. Xəritəni ayrıca 3D layihə kimi yox, **mövcud kvartal görünüşünün 2D sxemi** kimi başlamaq daha ucuzdur və telefonda da işləyir (planın özü də «2.5D/2D ilə başla» deyir). Bunu Hissə 5-dəki R1 «kvartalın tam tarixçəsi» ilə birləşdirmək olar: sxemdə kvartala klik → tarixçə. [Ehtimal: dəyəri pilot fermerin reaksiyası göstərəcək]

## 5. İradlar

1. Backend-in «SRS tərəfi qalanlar» siyahısı bizim wiki-də heç yerdə yoxdur. Backend developer bizim wiki-ni götürəndə bu funksiyaları ya axtaracaq, ya da öz versiyasını saxlayacaq. Hər biri üçün açıq «var / yox / v2» qeydi lazımdır. [Əminəm]
2. Unikallıq və ad müqayisəsi qaydaları kiçik görünür, amma real datada dublikatların əsas səbəbidir. Azərbaycan dilinin i/ı/İ/I hərfləri ən çox səhv olunan yerdir.

## 6. Oxunmamış qalanlar (dürüst)

- `concepts/` (17 səhifə): əksəriyyəti may–iyun tarixlidir və «köhnəlib» bannerlidir; maya və lüğət səhifələri bizim wiki-dəki kimidir. Oxunmadı.
- `decisions/` ADR 0000–0016: arxitektura qərarlarıdır (RLS, Redis, stack). Prototipə təsiri yoxdur, 23.09 LINT-də xülasəsi oxundu.
- `raw/transcripts/`, qalan ~45 rəqib mənbəyi: 14-ü və sintez oxundu; qalanı NDVI, GPS, kadastr, heyvandarlıq mövzusundadır və Hissə 5-də «götürülmür» qrupundadır.
- `code-sessions/PLAN-*`, `Sessions/`: kod jurnalıdır, biznes qaydası yoxdur.
- `claude_design_logic_view/`: bizim prototipin 23.09 surətidir.
