# QA v2 — Mərhələ 3 (İstifadəçi) — hissə 2 · 17.10.2026

Mühit: sahibin kompüteri, QA-Bağ. Snapshot `sessionStorage` → iş → bərpa bayt-dəqiq ✓ (349 836, audit 1285) → reload. JS xətası: 0. Hər yazıda audit +1 ✓ (azalma yoxdur).

### Mühasib işləri (Sahib rolu ilə) · Ay sonu
Nəticə: bəli (maaş, ödəniş, dövr kilidi), çətinliklə (kassa uzlaşdırması, CSV)
Yol: Maliyyə → Məsrəf → Maaş hesabla → Veriləcək → Maaşları qeyd et (MS-079, 400 ₼) → «Veriləcəklər» çipi → Ödə 300 ₼ (FIFO: MS-066 250 bağlandı, MS-079 qalıq 350) → Kassa 4 106 → 3 806 ✓ → Dövr kilidi «Keçən ayın sonu» → 30.09 ✓ → 20.09 tarixli ödəniş bloklandı (qırmızı toast, yazı yoxdur) ✓ → İxrac → CSV (135 sətir).
- **bug [Əminəm] CSV ekrandan fərqlidir:**
  - status köhnədir: MS-079 ekranda «qismən» (qalıq 350), CSV-də «veriləcək»; MS-066 tam ödənib, CSV-də «veriləcək». CSV `Ödəniş` sütunu qeydin ilkin `paid` bayrağını yazır, `_debtAlloc`-u yox.
  - anbar alışları (Məsrəf tipli) CSV-də yoxdur: QA-Bağ Məsrəf ekranda 2 623 ₼, CSV-də 2 118 ₼ (fərq 505 ₼ = QA-Dərman və s. alışları).
  - ödəniş qəbzləri (ÖD-…) CSV-də yoxdur — ÖD-066 tapılmadı; «Kassa» növü yalnız köçürmə/mədaxil sətirləridir.
  - aktiv bağ QA-Bağ olsa da CSV bütün bağları çıxarır (QA 30 · Quba 98 · Test 6 · Şamaxı 1). Bu qəsdəndirsə — modalda «bütün bağlar» yazılmalıdır. [sual]
- **təklif** Kassa uzlaşdırması (fiziki sayım ↔ sistem qalığı + fərq qeydi) yoxdur. «Kassa əməliyyatı»nda yalnız köçürmə / sahibkar çıxışı / mədaxil / məxaric var. Uzlaşdırmanı indi «Mədaxil/Məxaric (digər)» ilə əl ilə etmək olur — fərq səbəbi ayrıca izlənmir.
- **nit** Kilidli tarixə ödəniş bloklananda Ödə pəncərəsi bağlanır, doldurulmuş forma itir (tarixi dəyişib yenidən cəhd etmək olmur).
- **nit** Dövr kilidi saxlananda iki toast: «Yadda saxlanıldı» + «Dövr bağlandı».
- **nit** Maaş və Ödə pəncərələrində «Tapşırıq verən / Ödəyən» Sahib üçün boş başlayır — Sahib özü yazanda 2 əlavə seçim; cari istifadəçi default ola bilər.

### Bağ sahibi · Sezonu bağla
Nəticə: bəli
Yol: Əkmələr & Mövsümlər → «İdarə et ›» → «Sezonu bağla» → səbəb → bağlandı; yeni sezon 18.10-dan avto açıldı ✓, audit +1 ✓.
- **nit** Xəbərdarlıq: «yığım faktı yoxdur — bağlananda Ziyan jurnalına "yığımsız sezon" kimi yazılacaq». Amma kvartal cavandır və 1 590 kq yığım var (sərmayəyə gedir) və sezon xərci 0 ₼ olduğu üçün Ziyan yazılmadı. Mətn bu halda çaşdırır.
- **nit** «İdarə et ›» düyməsi açılanda yazısı «Bağla» olur, aşağıdakı «Sezonu bağla» ilə qarışır (bir ekranda iki «bağla» — biri paneli, biri sezonu).

### Aqronom (aqronom@agroshefa.az — Zaur Əliyev)
Nəticə: tövsiyə — bəli; PHI / sahəyə çıxış — yox
Yol: + Tövsiyə yaz → kvartal, hədəf, preparat, doza, son tarix → AQ-007 ✓ (audit +1).
- **risk [Əminəm]** Aqronom PHI pəncərəsini və sahəyə çıxış müddətini heç yerdə görmür: menyuda yalnız Aqronomluq + Göllər var, Reyestr → Materiallar bağlıdır, tövsiyə formasında preparatın PHI/REI dəyəri göstərilmir. Prompt tapşırığı 2 yerinə yetirilmir. Təklif: preparat seçiləndə formada «PHI N gün · çıxış əl N / maşın N gün» sətri.
- **nit** Doza vahidi preparat seçiləndə səssizcə dəyişir (L/ha → ml/100L, kataloq vahidi). Doza əvvəl yazılsa, mənası dəyişər.
- Sahib «İş qeydinə çevir» → davamiyyət yoxdursa saxlama qırmızı xəbərdarlıqla bloklanır, yol göstərilir ✓.
- **bug [Əminəm]** «İş qeydinə çevir» işçi sətrini sərt kodla «Həmyəlidən gələnlər · 4 · 25 ₼» doldurur (~11064) — bu Quba kateqoriyasıdır; QA-Bağ-da belə kateqoriya yoxdur (S7 qərarı: günəmuzd bağa məxsus). «Yeni iş qeydi» düyməsi isə bağın ilk kateqoriyasını götürür — eyni məntiq burada da olmalıdır.

### Briqadir · telefon (403 px)
- **bug [Əminəm]** Başlıq daşır: məzmun 484 px, en 403 px — zəng və avatar görünmür, «EN» kəsilir (15.10-dan risk kimi qeydli idi, indi təsdiqləndi).
- **təklif** Jurnal default olaraq son 1 ayı göstərir; daha köhnə gözləyən (Tamamla edilməmiş) iş qeydi açılışda görünmür — briqadir «0 / 6 qeyd» görür. Gözləyən qeydlər tarix süzgəcindən asılı olmadan göstərilsin.
- Hədəflər ≥44 px, üfüqi daşma yalnız cədvəl qabında (scroll) ✓.

## Fix sırası (təklif)
1. CSV ↔ ekran (status, anbar alışları, ÖD qəbzləri, bağ əhatəsi) — pul bütövlüyü.
2. «İş qeydinə çevir» işçi default-u bağdan.
3. Telefon başlığı.
4. Aqronom formasında PHI/REI.
5. Nit-lər (forma itkisi, iki toast, default şəxs, sezon mətni).

Mərhələ 3 bununla bitdi (hissə 1 + 2). Qalan: sahib qərarı → fix → MOBİL ×4.
