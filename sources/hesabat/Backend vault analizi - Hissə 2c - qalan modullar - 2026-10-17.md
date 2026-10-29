# Backend vault analizi — Hissə 2c: qalan modullar (3.04 · 3.05 · 3.10 · 3.12 · 3.13 · 3.14 · 3.16) ↔ prototip

17.10.2026 · Kanon = prototip + bizim wiki. Mənbə: hər modul faylının «Açıq maddələr» cədvəli (⏳ sətirləri, cəmi 49). Yalnız prototipə və ya wiki-yə təsiri olanlar seçilib; texniki (API paketi, rate-limit, log) bəndlər buraxılıb.

## 1. Vacib — pul bütövlüyü və icazələr

| # | Mövzu | Backend | Prototip | Tövsiyə |
|---|---|---|---|---|
| C1 | **Pul sahələrinin Operator və Aqronomdan gizlədilməsi** (#24): tərəf balansları, icarə məbləğləri, dashboard kartları | serverdə maskalanır (qərara qədər bu sahələr göndərilmir) | Operatorda Maliyyə nav-ı açıqdır (matris), Reyestr balansları görünür [Ehtimal] | **wiki-də qayda kimi yazılsın:** «Operator pul görmür» — hansı sahələrin istisna olduğu siyahısı ilə |
| C2 | **«Bütün bağlar» cəmində bağlararası borclar** (№46) | Olacaq pul düsturunda net-0 invariantı | prototipdə ayrıca «bağlararası» sətri var — net-0 yoxlanmalı | **yoxla** (2b M4 ilə eyni) |
| C3 | **Tənzimləmələri kim dəyişir** — Menecer daxildirmi? | ⏳ | prototipdə Reyestr → Tənzimləmələr icazəsi matrisdən | sahibə sual |
| C4 | **Yığım və ya iş qeydi olan əkmənin silinməsi** — blok, yoxsa arxiv? | ⏳ | yoxlanmalı | sahibə sual, wiki-yə qayda |
| C5 | **İtki qeydinin düzəlişi** (səhv yazılıbsa) | prototip «geri alınmır» → backend ⏳ | geri alınmır | sahibə sual: səhv itki necə düzəlir? |

## 2. İcarə (tenure) — prototipdə az işlənib

- **İcarə ödənişinin avtomatik yaranması + son tarix xatırlatması** (#20). İndi yalnız «icarə bitir» banneri var. İcarə haqqını ildə bir dəfə ödəyən təsərrüfat üçün bu xatırlatma faydalıdır. → v2 namizədi.
- **Müqavilə sahəsi ≠ hesablanan sahə** (#21): icarə haqqı müqavilədəki hektarla hesablanır, sistem isə sahəni cərgələrdən çıxarır. Fərq varsa haqq səhv çıxır. → sahibə sual.
- **«Aylıq» ödəniş və «Subicarə» tipi** prototipin açılan siyahısında var, amma məntiqi yoxdur. Backend bunları kənarda saxlayıb. → wiki-də ya məntiq yazılsın, ya siyahıdan çıxarılsın.
- **«Torpaq sahibləri» reyestri:** SRS-də ayrıca tab var (14-cü). Prototipdə kvartal wizard-ında torpaq sahibi sərbəst mətndir. Bir sahibkarın 5 kvartalını icarəyə götürəndə ad 5 dəfə ayrı yazılır, hesabat birləşmir. → **götür (v1).**
- Pay (pai) modeli, kadastr, sənəd və skan əlavəsi → post-MVP (backend ilə eyni).

## 3. Əkmələr, Reyestr, Xəbərdarlıqlar

- **Sezon gəlirinin bölgüsü:** satış (bağ + sort) üzrədir; eyni sortun bir neçə əkməsi arasında necə bölünür — qayda yoxdur. Prototip də bunu göstərmir. → wiki-də «gəlir əkməyə bölünmür, sort səviyyəsində qalır» kimi yazılsın.
- **Fenologiya, t/ha, il-il müqayisə, «pik məhsuldarlıq»** (№44) — təqdimatda gözlənti yaradılıb, prototipdə yoxdur. → sahibə sual: v1-də olacaqmı?
- **Göl CRUD yeri — mənbə ziddiyyəti:** SRS «göl yalnız Reyestr tabında yaranır» deyir, prototipdə (13.07) Reyestrdə «+ Yeni» qəsdən gizli idi, sonra Göllər bölməsi öz CRUD-u ilə gəldi (R1, 02.10). → Göllər «tam forma» meyarlarında yazılsın: tək yer — Göllər bölməsi.
- **REI siqnalı Xəbərdarlıqlarda** ayrıca yoxdur (backend ⏳) — bu, 16.10-da sahibin ④ cavabı ilə prototipdə artıq var («sahəyə çıxış / suvarma gözləməsi siqnal»). **Prototip qabaqdadır** — wiki-də R-№ ilə yazılmalıdır.
- **Aqronomun aqro-siqnalları** (PHI, doza, norma-altı) görməsi: backend ⏳, prototipdə Aqronom yalnız Aqronomluğu görür. Bu siqnallar onun öz işidir. → sahibə sual (Aqronom «tam forma» meyarına aid).
- **Xəbərdarlıqda «gördüm / gizlət»** — sahib backend-ə «yox» deyib (§40). Prototipdə də yoxdur. Uyğundur.

## 4. İxrac

- **Sahə işləri CSV-sində köhnə «Fərq» sütunu** qalıb (backend tapıb, prototip `fw` ixracı). «Fərq» 14.07-də ləğv edilib. → prototipdə yoxlanmalı və çıxarılmalı. [Əminəm: backend sətir nömrəsi ilə göstərib, köhnə versiyada idi; indiki kodda yoxlanmalı]
- **Rəqəm formatı:** prototip «vergüllü onluq + DD.MM.YYYY», SRS «xam dəqiqlik + ISO». Excel-də cəmləmək üçün prototip formatı daha uyğundur (AZ locale). → wiki-də prototip formatı kanon kimi yazılsın.

## 5. Sahibə suallar (sonda ümumi formaya)

1. Operator hansı pul sahələrini görə bilər? (tövsiyə: heç birini — haqq məbləği istisna, §30 Q2 b)
2. Tənzimləmələri Menecer dəyişə bilərmi?
3. Yığımı / işi olan əkmə silinə bilərmi, yoxsa yalnız arxiv olur?
4. Səhv yazılmış ağac itkisi necə düzəlir?
5. «Torpaq sahibləri» reyestri v1-ə girsin? (tövsiyə: bəli)
6. Müqavilə sahəsi hesablanan sahədən fərqli ola bilərmi?
7. Aqronom PHI / doza / norma-altı xəbərdarlıqlarını görsün?
8. Fenologiya / t/ha / il-il müqayisə v1-də olacaqmı?

## 6. Növbəti

Hissə 5: rəqib mənbələri — SoftFarm (~55 transkript) və LiteFarm (~20) → bizdə olmayan, bağçılıq üçün dəyərli funksiyalar. `syntheses/softfarm-competitor-analysis` hazır sintezdir, oradan başlanacaq.
