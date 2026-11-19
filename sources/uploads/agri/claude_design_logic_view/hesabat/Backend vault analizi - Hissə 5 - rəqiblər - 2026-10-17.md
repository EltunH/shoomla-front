# Backend vault analizi — Hissə 5: rəqiblər (SoftFarm · LiteFarm) → prototipə nə götürmək olar

17.10.2026 · Mənbə: `syntheses/softfarm-competitor-analysis.md` + 14 mənbə səhifəsinin xülasəsi (`sources/2026-06-17-*`). Bu araşdırma 17.06-da edilib; prototip o vaxtdan çox irəli gedib. Ona görə burada yalnız **bağçılıq üçün dəyərli və bizdə hələ olmayan** funksiyalar seçilib. Taxıl, presizion əkinçilik, heyvandarlıq və GPS telemetriyası çıxarılıb.

## 1. Götürməyə dəyər (prioritet sırası ilə)

| # | Funksiya | Rəqibdə necədir | Bizdə | Niyə dəyərli | v1 / v2 |
|---|---|---|---|---|---|
| R1 | **Kvartalın tam tarixçəsi** | SoftFarm «Field History»: bir sahə üzrə bütün işlər, sərf olunan materiallar, yığım, gəlir — bir zaman xəttində | kvartal detalında «Tarixçə» yalnız audit sətirləridir | Sahib «bu kvartalda bu il nə edilib, nəyə başa gəlib» sualına bir ekranda cavab alır. Data hamısı artıq bizdədir, yalnız görünüş lazımdır | **v1** (data var) |
| R2 | **İllik plan (texnoloji xəritə) + plan ↔ fakt** | kvartal/sezon üçün planlanan əməliyyatlar, material, əmək, gözlənilən məhsul və qiymət → planlanan mənfəət; fakt gəldikcə müqayisə; növbəti ilə surət | yoxdur: yalnız fakt var, Maya tabında gözlənilən məhsul (proqnoz) var | Büdcə sualı: «bu il nə qədər xərcləyəcəyəm». Bağda əməliyyatlar ildən-ilə təkrarlanır, surət çıxarmaq vaxtı qənaət edir | v2 (böyük) |
| R3 | **Gəlir planı = gözlənilən məhsul × gözlənilən qiymət** | SoftFarm «Production program» | Maya tabında gözlənilən kq var, qiymət yoxdur | Kiçik əlavədir: bir qiymət sahəsi gözlənilən gəlir və marja verir | **v1** (kiçik) |
| R4 | **Çiləmə sertifikasiya jurnalı (ixrac üçün)** | LiteFarm: orqanik / sertifikasiya ixracı 4 Excel faylı ilə | data var (dərman, doza, PHI, tarix, kvartal), ayrıca hesabat yoxdur | İxrac alıcısı və GlobalG.A.P. auditi çiləmə jurnalını istəyir. Bizdə ixrac kanalı (N9) var — bu, onun təbii davamıdır | v2 (sahib: ixrac müştərisi varsa v1) |
| R5 | **Hava inteqrasiyası** | SoftFarm: hava stansiyası (MeteoTrack) xidmət kimi qoşulur | yuyulma xəbərdarlığı yalnız suvarma tipinə baxır | Çiləmə üçün külək və yağış proqnozu doza itkisinin əsas səbəbidir. AI aqronom planı (§39) üçün də lazımdır | v2 |
| R6 | **Oflayn iş qeydi (mobil)** | SoftFarm mobil: oflayn plan və fakt, sonra sinxron | prototip brauzer yaddaşındadır; backend-də `client_uuid` var | Bağda internet zəifdir — briqadirin Tamamla anı itməməlidir. Bu, frontend arxitekturası qərarıdır | frontend (v1 tələbi kimi wiki-yə) |
| R7 | **Müşahidə: coğrafi foto + qeyd** | SoftFarm Eye: GPS-li foto, oflayn | Scouting v2-yə keçirilib (sahib 29.08) | Aqronomun «tam forma» meyarlarına aid ola bilər: tövsiyəyə foto | Aqronom meyarlarında sahibə sual |
| R8 | **Plan tamamlananda qiymət və qeyd** | LiteFarm: plan bağlananda 1–5 qiymət + qeyd; tamamlama tarixi gələcək ola bilməz | Aqronom tövsiyəsində «təsirli / təkrar lazımdır» var | Bizim nəticə modeli artıq bundan güclüdür | — (bizdə var) |
| R9 | **Doldurma kalkulyatoru (son doldurmanın dəqiq həcmi)** | SoftFarm «gon»: çən sayı + son doldurmada nə qədər məhlul | 27.08-dən çən doldurma sırası və baraban təklifi var | Son doldurmanın həcmi artıq məhlulun tökülməsinin qarşısını alır. Bizdə bu var, yoxsa yalnız çən sayı — yoxlanmalı | yoxlanmalı |
| R10 | **Yardım / əks əlaqə düyməsi** | LiteFarm: tipli müraciət, e-poçt və WhatsApp, 2 iş günü cavab | yoxdur | Pilot müştəri üçün ucuz, faydalı | v1 (kiçik) |

## 2. Götürülmür (səbəbi ilə)

- **NDVI / peyk, kartoqramlar, VRA xəritələri** — taxıl üçün qurulub. Bağda ağac səviyyəsində dəqiqlik lazımdır, peyk pikseli kvartaldan böyükdür. [Ehtimal]
- **GPS telemetriya (Wialon)** — bizim müştərilərdə texnika parkı kiçikdir, motor-saat əl ilə yazılır.
- **Dövlət reyestri / kadastr API-si** — Ukraynaya xasdır; Azərbaycanda ekvivalenti yoxlanmayıb.
- **Heyvandarlıq** — scope-dan kənar.
- **Hər sənədə görə ödəniş (SoftFarm 1 UAH / akt)** — bizim lisenziya modeli bağ sayına görədir (R-50/R-51).

## 3. İradlar

1. Rəqib araşdırması **17.06**-da edilib və o vaxtdan yenilənməyib. Prototip indi bir çox məsələdə rəqiblərdən irəlidədir: partiya mayası, saxlama lotu, tara, sezon modeli, aqronom nəticəsi. Bu üstünlüklər marketinq üçün yazılmayıb. Təklif: «Shoomla nəyi edir, rəqib nəyi etmir» adlı bir səhifə yazmaq (Instagram və pilot təqdimatı üçün). [Əminəm]
2. **Agromanager** (bizim `wiki/research/`) bu vault-da yoxdur, SoftFarm və LiteFarm isə bizim wiki-də yoxdur. İki tərəfin rəqib araşdırmaları birləşdirilməlidir.

## 4. Sahibə suallar (sonda ümumi formaya)

1. R1 kvartal tarixçəsi v1-ə girsin? (tövsiyə: bəli — data var)
2. R3 gözlənilən qiymət → gözlənilən gəlir v1-ə girsin? (tövsiyə: bəli — kiçikdir)
3. R4 çiləmə sertifikasiya jurnalı: ixrac müştəriniz varmı / olacaqmı?
4. R2 illik plan və büdcə: v2-də olsunmu?
5. R10 yardım düyməsi (WhatsApp) pilot üçün lazımdırmı?

## 5. Qalan

Hissə 6: `syntheses/code-review-2026-10-01`, `mvp1-backend-audit`, `game-like-orchard-map-plan` (10.10, «oyun kimi bağ xəritəsi») və `concepts/` — sonra **yekun sual forması** (Hissə 2–5-in bütün sualları).
