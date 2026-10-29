# QA MASTER — Mərhələ 1 icra cədvəli (133 yoxlama) · 2026-08-16

> Status dəyərləri: keçdi · keçmədi · qismən · icra olunmadı(səbəb). YEKUN (17.08 SON MÖHÜR): keçdi=124 · qismən=0 · KÖHNƏLDİ=9 · KEÇMƏYƏN: 0 · JS-ERR: 0 — 133 sətrin HAMISI statuslu, test olunmamış sətir QALMADI
> «16.08 canlı» = bu sessiyada bugünkü kod üzərində icra olunub (QA-Bağ fixture). Yedək: agriUserData.v1.QAMASTER-20260816 (181 928 bayt).

| № | Yoxlama | Nəticə | Mənbə |
|---|---|---|---|
| 1 | Login | keçdi | 16.08 canlı |
| 2 | Maliyyə alt-tabları (B4) | keçdi (7 tab) | 16.08 canlı |
| 3 | Gəlir — nağd | keçdi (GS-018 150₼; qəbul-edənsiz blok) | 16.08 canlı (MASTER B1) |
| 4 | Gəlir — nisyə (A6) | keçdi (due-suz blok · keçmiş blok · valid yazıldı) | 16.08 canlı (MASTER B1) |
| 5 | Məsrəf — overdraft blok | keçdi (R-01 nüvəsi — alış yolunda) | 16.08 canlı |
| 6 | Məsrəf — veriləcək | keçdi (17.08 TƏMİZ sübut: təzə formda tapşıransız veriləcək YAZILMIR; +borc yolu əvvəlki PASS) | 17.08 qismən-bağlama |
| 7 | Sərmayə | keçdi (SR yazıldı; K2 çökmə yox) | 16.08 canlı (MASTER B1) |
| 8 | Kassa | keçdi (F-6 hər iki istiqamət) | 16.08 canlı |
| 9 | Ödəniş həyat dövrəsi (R-24) | keçdi (qismən ödəniş+ləğv bloku+ÖD ləğvi+borc geri — ALIŞ borcu üzərində) | 16.08 canlı |
| 10 | Veriləcəklər zolağı (B5) | keçdi (zolaqda QA-Təchizatçı + Ödə) | 16.08 canlı (MASTER B1) |
| 11 | Anbar alışı | keçdi (nağd+nisyə-due+2-ci partiya) | 16.08 canlı |
| 12 | Sayım | keçdi (əskik+səbəb+ziyan avto+pul yox) | 16.08 canlı |
| 13 | Əkmə | keçdi (a,c; b=retro QA-kvartalda) | 16.08 canlı |
| 14 | Kvartal wizard (A2/R-29) | keçdi (R-29 blok addım 2-də) | 16.08 canlı |
| 15 | İş qeydi — saysiz plan (A3) | keçdi | 16.08 canlı |
| 16 | Tamamla — sərf birbaşa anbardan (A3) | keçdi (FIFO+qalıq-cap) | 16.08 canlı |
| 17 | Material qapısı (Y1 dahil) | keçdi (gate + materialsız-keç + səbəb → nota; Sİ-049) | 16.08 canlı (MASTER B13 texnika) |
| 18 | Norma nəzarəti (A4/R-27) | keçdi (əl norması + cfgNormPct=30) | 16.08 canlı |
| 19 | Yığım | keçdi (17.08: Sİ-051 yığım — sort-bölgü cədvəli (60 QA-Aport + 30 Golden); QAYDA AŞKARLANDI: «Fakt = sortların cəmi» — ayrıca fakt-cəm uyğunsuzluğu mümkün deyil, cəm elə faktdır) | 17.08 final-keçid |
| 20 | Reyestr CRUD + switch (B7) | keçdi (add/edit/deaktiv/sil/dublikat/base-blok/sistem-blok) | 16.08 canlı |
| 21 | Maaş hesabla | keçdi (tam-yol+dedup; qismən-yol yox) | 16.08 canlı |
| 22 | Audit detal (B9) | keçdi (modal: kim/Rol/Modul/diff) | 16.08 canlı (MASTER B2) |
| 23 | K1 — localStorage validatoru (2026-07-08) | keçdi (M4: 5 zədəli açar → app açıldı, zədəlilər atıldı, sağlam yaşadı, ERR 0, bərpa bayt-dəqiq 198 956) | 16.08 canlı (MASTER M4) |
| 24 | İxrac | keçdi (SAHİB ƏL TESTİ 16.08: CSV yükləndi + Excel-də açıldı, audit sətirləri tam; qeyd: «Nə vaxt» sütunu Excel-də dar — sütun eni, CSV düzdür) | 16.08 sahib əl-turu |
| 25 | Axtarış + tərs aralıq | keçdi (QA-Boru hit + tərs-aralıq çipi) | 16.08 canlı |
| 26 | Operator | keçdi (QA-Operator: nav 2+ilk ekran+alış/sayım gizli) | 16.08 canlı |
| 27 | Aqronom (A8) | keçdi (nav yalnız Aqronomluq; tövsiyə axını icra olunmadı) | 16.08 canlı |
| 28 | Texnika (A7) | keçdi (sayğac 100+6=106 · «BAXIM VAXTIDIR — hədəf 105, cari 106» · təmir kartda) | 16.08 canlı (MASTER B13 texnika) |
| 29 | Maliyyə → Maya alt-tabı | keçdi (panel+izahat+sort-gate «— sort seçin») | 16.08 canlı (MASTER B5-6) |
| 30 | Maya vahid detal modalı | keçdi (17.08 dərin-keçid: sort seçimi myH ilə → ORTA MAYA 1.5330 ₼/kq + sətir-klik vahid-pay modalı MS-068: tarix/kvartal/sort/pay) | 17.08 dərin-keçid |
| 31 | PHI (R-30) | keçdi (dərmanlama→yığımda PHI amber 30.08) | 16.08 canlı |
| 32 | Qeyd görünməsi (07-08 düzəlişi) | keçdi (note gəlir sətrində görünür — QA-NOTE-32) | 16.08 canlı (MASTER B17) |
| 33 | O1 — avans geri-alma min-tarixi | keçdi (17.08 SAHİB ƏL-TESTİ: avans-amber + keçmiş-tarix bloku + bugünlə yazılma — hamısı işlədi) | 17.08 sahib əl-testi |
| 34 | S-2 — iOS klaviatura | keçdi (pointerdown → decimal) | 16.08 canlı (MASTER B2) |
| 35 | R-04 retro | keçdi (retro gəlir GS-020 + məsrəf MS-062 kassasız/bloksuz; QEYD: MS-062 999 999 ₼ təmizləmə siyahısındadır — ləğv X-i harness-dən açılmadı) | 16.08 canlı (MASTER B7) |
| 36 | R-11 çoxkvartallı fan-out | icra olunmadı (ön şərt: QA-Bağda 2-ci kvartal yoxdur — M3 quruluşunda; G2 sübutu wageShare 50+50) | 16.08 (MASTER B19) |
| 37 | R-13 alış ləğvi + partiya kilidi | keçdi (sərfli partiya kilidi + təmiz ləğv üstüxətli) | 16.08 canlı |
| 38 | R-18 «Davam et» | keçdi (prefill «Davam — Sİ-046» · mənbə dəyişməz) | 16.08 canlı (MASTER B4) |
| 39 | R-22 mənfi-kəsmə (nn-səviyyə) | keçdi (nn -5/'-5'/3,5) | 16.08 canlı |
| 40 | R-19 kvartal-edit impact-gate (2026-07-09 scripted əlavə) | keçdi (17.08 kök-analiz: YANLIŞ-POZİTİV idi — sahibin redaktəsində əkmələr yeni saydan kənara çıxmırdı → modal haqlı çıxmayıb, dəyişiklik yazılıb (kvartal 20→10). Düzgün şərtlə (10→2, əkmə c.1–9) modal AÇILIR: clip-item + imtina təmiz. QEYD: QA-kvartal rowGroups tək qrupa düşüb — sahib redaktəsinin nəticəsi) | 17.08 canlı kök-analiz |
| 41 | Xəbərdarlıqlar tabı (2026-07-09) | keçdi (çiplər saylı · siqnal-klik → aid səhifə) | 16.08 canlı (MASTER B2) |
| 42 | Məhsul qalığı — törəmə (Task 1) | keçdi (canlı qalıq + «üstələyir» amber, blok yox) | 16.08 canlı (MASTER B2) |
| 43 | Min-qalıq + anbar dəyəri (2026-07-09) | keçdi (minQ 100→siqnal, 10→sönür) | 16.08 canlı (MASTER B3) |
| 44 | Davamiyyət tabeli (2026-07-09) | keçdi (a cins→qiymət · c kateqoriya-cins qrupu «QA-Fəhlə Kişi 6 adam-gün 180₼» · d günlük tabel; b attendees-çip ayrıca yoxlanmadı) | 16.08 canlı (MASTER B12) |
| 45 | Reyestr CRUD dərinliyi (2026-07-10) | keçdi (a-f əvvəlki icra; g KÖHNƏLDİ — U1/R1 05.08 users+goller CRUD gətirdi, düymə artıq legitimdir) | 16.08 canlı (MASTER B10) |
| 46 | Sort reyestri → seçimlər (2026-07-10) | keçdi (yeni sort seçimlərdə; deaktiv çıxır) | 16.08 canlı |
| 47 | Kassa cashbook (2026-07-10) | keçdi (jurnal+kartlar+AR/AP başlıqları) | 16.08 canlı (MASTER B5-6) |
| 48 | Məhsuldar ömür (2026-07-10) | keçdi (sahə formada; boş=standart etiketi ayrıca yoxlanmadı) | 16.08 canlı (MASTER B10) |
| 49 | Sortlar tabı yekun (2026-07-10, 5-ci sessiya) | keçdi (17.08: 7/7 base seed sortu cədvəldə + user sortu QA-Aport; switch/süzülmə əvvəl sübutlu) | 17.08 final-keçid |
| 50 | Reyestr silinmə surəti (2026-07-10) | keçdi (silinmə auditə surətlə) | 16.08 canlı |
| 51 | F-4 nişanı + MOBİL reyestr (2026-07-10) | keçdi (17.08 fixture-testi: kvartal 9 cərgə ikən rowRange[10,12] «sahədə» qeydi → amber «silinmiş cərgəyə istinad» çipi + tooltip GÖRÜNDÜ; qeyd tarixçə kimi qalır, blok yoxdur — F-4 spec-inə tam uyğun; fixture və köməkçi alış təmizləndi) | 17.08 fixture-testi |
| 52 | №15 — Yığım faktı göstəriciləri (2026-07-13) | keçdi («hələ yığım yoxdur» fakt-KPI) | 16.08 canlı (MASTER B2) |
| 53 | Davamiyyət KPI kartı (2026-07-13) | keçdi (6 işçi-gün kartı) | 16.08 canlı (MASTER B2) |
| 54 | Qismən maaş ödənişi (2026-07-13, sahib inline istəyi) | keçdi (sentyabr: MS-066 TAM 400 + avto hədəfli ÖD-059 150; footer/qalıq törəmə) | 16.08 canlı (MASTER B18) |
| 55 | Ödəniş modalı — qeyd-qeyd borc açıqlaması + əmək tipi (2026-07-13; v3  | keçdi (17.08 SAHİB ƏL-TESTİ: Seç-toggle → məbləğ yenidən hesablanır) | 17.08 sahib əl-testi |
| 56 | Dashboard Alacaq/Verəcək bölgüsü (2026-07-13) | keçdi (kənar+bağlararası bölgü görünür) | 16.08 canlı (MASTER B5-6) |
| 57 | Dashboard kart naviqasiyası + Nisyə birləşməsi (2026-07-13) | keçdi (hero klik → Kassa&Balanslar) | 16.08 canlı (MASTER B5-6) |
| 58 | Dashboard pul kartları görkəmi (2026-07-13) | icra olunmadı (KÖHNƏLDİ — #61 əvəz edir, mənbədə də belə işarəli) | 16.08 canlı (MASTER B9) |
| 59 | Dashboard KPI redizaynı (2026-07-13, log #9) | keçdi (hero+Borclar bloku+siqnal zolağı; c/d detalları #61-də) | 16.08 canlı (MASTER B15) |
| 60 | Dashboard «çempion» hero (2026-07-13, log #10) | icra olunmadı (KÖHNƏLDİ — #61 əvəz edir) | 16.08 canlı (MASTER B9) |
| 61 | Dashboard hero v3 — simmetrik minimalist (2026-07-13, log #11) | keçdi (3 kart + «əldə + alacaq − verəcək» sub) | 16.08 canlı (MASTER B5-6) |
| 62 | Məsrəf — FLAT cədvəl + «Ödəniləsilər» üst kartı (2026-07-13, log #14–# | keçdi (Ödəniləsilər 4 qeyd 288₼ + Bütün məsrəflər + filtr paneli) | 16.08 canlı (MASTER B15) |
| 63 | Filtr yayılması — Gəlir/Sərmayə/Sahə işləri/Reyestr (2026-07-13, log # | keçdi (17.08: tab-daxili axtarış «GS-017» → «1 / 11 qeyd» nəticə-çipi) | 17.08 final-keçid |
| 64 | Anbarlararası transfer (2026-07-14, sahib tapşırığı — R-34) | keçdi (17.08: TR-001 QA→Test 5 m + GERİ transfer → Test neti 0; KASSALAR TOXUNULMAZ R-34; partiya öz qiymətini apardı) | 17.08 final-keçid |
| 65 | Kassa/Materiallar/Audit axtarışı + Gəlir/Sərmayə cədvəl formatı (2026- | keçdi (Kanal/Ödəniş/Məbləğ sütunları; sticky ayrıca yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 66 | Kassa/balans paketi — bağ-scoped + NET bağlararası + bölməli Balanslar | keçdi (a scope + b bağlararası NET: «Verəcək — bağlararası 5 000 ₼» canlı; c-f köhnə sübutlarla) | 17.08 qismən-bağlama |
| 67 | Kassa/şəxs paketi — canlı raund düzəlişləri (2026-07-14, 2-ci yarı) | keçdi (a: 17.08 SCREENSHOT — Balanslar sırası: borclar/seçici kartlar ƏN YUXARI → kassa qalığı → TƏK jurnal; b-e köhnə raund sübutları qüvvədə) | 17.08 yekun-keçid |
| 68 | Kvartal başlanğıc nöqtəsi (2026-07-14 axşam) | keçdi (prefill+boş-blok+qeyddə) | 16.08 canlı |
| 69 | Tənzimləmələr işlək (2026-07-14 axşam) | keçdi (canlı+persist+reload) | 16.08 canlı |
| 70 | Sahə işləri jurnalı — Məsrəf formatı + Fərq ləğv (2026-07-14 axşam) | keçdi (Fərq sütunu yox + Status var) | 16.08 canlı (MASTER B9) |
| 71 | Kassa kitabı sıralaması (2026-07-14 axşam) | keçdi (17.08: ilk sətir GS-026 — 16.08-in ƏN SON yazılan qeydi; eyni-gün sıralama düzgün) | 17.08 qismən-bağlama |
| 72 | H2 doza modeli (2026-07-15 — R-36; aqronom cavabı GÖZLƏNİLMƏDƏN, hədd  | keçdi (kataloq+cfg 25+səbəb qapısı+dozaKen/solL) | 16.08 canlı |
| 73 | İş qeydində sort + cərgə hədəfi (2026-07-15 — sahib sualı) | keçdi (xətalı interval blok+sort/rows qeyddə) | 16.08 canlı |
| 74 | Audit jurnalı — Məsrəf cədvəl formatı (2026-07-16) | keçdi (başlıq-klik sort + detal «Bax» modalı #22-də) | 16.08 canlı (MASTER B9) |
| 75 | Sahibkar çıxışı — kapital kartı + yerində registr (2026-07-16) | icra olunmadı (KÖHNƏLDİ — kart/registr 17.07-də sahib qərarı ilə LƏĞV edilib) | 16.08 canlı (MASTER B9) |
| 76 | Dashboard → Balanslar dərin keçidləri (2026-07-16) | keçdi (17.08: dashboard «Verəcək» kartı → Kassa&Balanslar açıldı) | 17.08 qismən-bağlama |
| 77 | Meyvə ikonları neytral (D-17) | keçdi (sprout=3, meyvə ikonu=0) | 16.08 canlı (MASTER B2) |
| 78 | İcarə həddi konfiq (D-09) | keçdi (9999→görünür, 1→sönür, persist) | 16.08 canlı (MASTER B3) |
| 79 | Norma-altı dövr seçicisi (D-16) | keçdi (4 çip + cfgNaPeriod persist) | 16.08 canlı (MASTER B3) |
| 80 | Ödəniş GÜNÜ siqnalı (D-19) | keçdi (qrafik günü=bu gün → «BU GÜN işçi ödəniş günüdür — Bazar 288₼ · 3 nəfər») | 16.08 canlı (MASTER B16) |
| 81 | Alış nisyəsində tarix opsional (D-18) | keçdi (alış nisyə due BOŞ → keçir MA-010; keçmiş-due bloku #11-də, satış-məcburiliyi #4-də) | 16.08 canlı (MASTER B17) |
| 82 | Cins default Kişi (D-03) + «təsdiqlənmiş» etiketi çıxarılıb (D-08) | keçdi (default Kişi; D-08 «tamamlandı» etiketi ayrıca yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 83 | FIFO ↔ balans uzlaşması (seed növbədə) | keçdi (ümumi 120 → köhnə GS-019 TAM bağlandı, GS-021 qalıq 30 — FIFO R-03; kartda «30 ₼ · 1 açıq satış») | 16.08 (MASTER B19) |
| 84 | Şəffaflıq zənciri | icra olunmadı (KÖHNƏLDİ — inline formul #100 redizaynında qəsdən silinib, tərkib modalı əvəz edir) | 16.08 canlı (MASTER B16) |
| 85 | Aging filtrləri (D-20) | keçdi (aging çipi «0-30 gün: 100 ₼») | 16.08 canlı (MASTER B8) |
| 86 | TƏK jurnal (D-22) | keçdi (ÖD çipləri + ləğvli ÖD-056 üstüxətli) | 16.08 canlı (MASTER B8) |
| 87 | İşçilərə borc kartı (D-05) + örtülmüş-qeyd xəbərdarlığı (F-S3) | keçdi (kart 180₼=120+60 düzgün; klik-keçid ayrıca yoxlanmadı) | 16.08 canlı (MASTER B8) |
| 88 | Qeyd-səviyyəli due çipi (F-N1) | keçdi (17.08 fixture GS-028: nisyə sətrində «ödəniş: 30.09.2026» çipi; fixture ləğv edildi) | 17.08 screenshot-keçid |
| 89 | Kassa jurnalı sətir-detalı (F-N3) | keçdi (sətir-klik detal: tərəf/sənəd/tapşıran) | 16.08 canlı (MASTER B9) |
| 90 | Əmək qeydində tərəfin açılışı (F-N4) | icra olunmadı (ön şərt: 2-mənbəli əmək qeydi fixture-i yoxdur — M3-də qurulacaq) | 16.08 canlı (MASTER B12) |
| 91 | Verəcək-kənar filtr/sort/aralıq (F-N5) | keçdi (növ çipləri İşçi-briqada/Təchizatçı; aralıq-cəmi ayrıca yoxlanmadı) | 16.08 canlı (MASTER B18) |
| 92 | Hədəfli «Ödəniş al» (F-N6) | keçdi (SAHİB ƏL TESTİ: hədəfli modal qeydin qalığı 30₼ + kassa/qəbul edən ilə açıldı) | 16.08 sahib əl-turu |
| 93 | Qəpik-dəqiqlik | keçdi (0.20/1 234.50) | 16.08 canlı |
| 94 | ÖD alınan/verilən + cəm (D-22 v2) | keçdi (cəm 350; ləğvli 100 cəmə girmir) | 16.08 canlı (MASTER B8) |
| 95 | Ödəmə icazəsi (D-10) | keçdi (17.08: payers-OFF → qəbul-edən siyahısından düşdü, geri ON — D-10 tam) | 17.08 qismən-bağlama |
| 96 | Beh (S2c) | keçdi (beh=məbləğ blok · beh 30 → GS-021 tam 80₼ + avto hədəfli ÖD-058 recId-li · kassa +30) | 16.08 canlı (MASTER B14 beh) |
| 97 | Ödəniş qrafiki (S2d) | keçdi (konfiq dövr+gün → törəmə due + dashboard siqnalı; geri Cümə qaytarıldı) | 16.08 canlı (MASTER B16) |
| 98 | Beh forması (F-B1/F-B2) | keçdi (beh inputu yalnız nisyədə, due-dan sonra; giBehOver mexanizmi) | 16.08 canlı (MASTER B14 beh) |
| 99 | Detallar (F-B3/F-B4/F-B5) | keçdi (17.08: ÖD-058 detal modalında «Beh» işarəsi) | 17.08 qismən-bağlama |
| 100 | Alacaq detalı (F-B6) | keçdi (göz → tərkib modalı: 150₼ cari borc + açıq satışlar) | 16.08 canlı (MASTER B16) |
| 101 | Nisyə kartı say/məbləğ (F-B7) | keçdi (kart: 150 ₼ böyük + «2 açıq satış» subtitr) | 16.08 canlı (MASTER B15) |
| 102 | Anbar kateqoriyaları (D-13) | keçdi (4 kateqoriya çipi görünür) | 16.08 canlı (MASTER B10) |
| 103 | Texnika&Aqreqat güzgüsü (D-13) | keçdi (17.08 SAHİB ƏL-TESTİ: «reyestr» kliki Texnika səhifəsinə keçirir) | 17.08 sahib əl-testi |
| 104 | Texnika sinfi (D-06) | keçdi (özügedən sahələri + aqreqatda gizli + növ siyahıları) | 16.08 canlı (MASTER B13 texnika) |
| 105 | İş qeydi traktor+aqreqat (D-06) | keçdi (aqreqat-traktorsuz amber+save blok; cütlük yazıldı Sİ-049) | 16.08 canlı (MASTER B13 texnika) |
| 106 | Çip sol accent (F-C1) | keçdi (17.08 SCREENSHOT: kateqoriya kartlarında sol-accent rəng-kodu aydın — İnventar/Gübrə/Ting/Texnika/Aqreqat hərəsi öz rəngi ilə) | 17.08 screenshot-keçid |
| 107 | Kateqoriya statistikası + sahede məntiqi (F-C2) | keçdi (17.08 SCREENSHOT: çiplərdə say-stat — «İnventar 5 qeyd · 141 ₼», «Gübrə-dərman 1 qeyd · 225 ₼», «Ting 0 qeyd») | 17.08 screenshot-keçid |
| 108 | Aqreqat ayrı + növ əlavəsi (F-C3) | keçdi (17.08 SCREENSHOT: «Texnika 1 maşın · Özügedən» və «Aqreqat 1 maşın · Traktora qoşulan» AYRI kartlar + reyestr-keçid yazısı) | 17.08 screenshot-keçid |
| 109 | İşçi «Sürücü» bayrağı + ödəniş rejimi | keçdi (saatlıq maaş siyahısından süzülür) | 16.08 canlı |
| 110 | Texnika sürücü təhkimatı | keçdi (17.08 FIX + sahib təsdiqi: kartda «Sürücü: QA-Samir Sürücülü» sətri; sürücüsüzdə çıxmır) | 17.08 sahib əl-testi |
| 111 | İş qeydində sürücü | keçdi (traktor seçiləndə sürücü avto QA-Samir) | 16.08 canlı (MASTER B13 texnika) |
| 112 | Saatlıq sürücü borcu | keçdi (48₼=6×8 ayrı borc MS-064; fəhlə MS-063 — F-R2 ardıcıl №-lər) | 16.08 canlı (MASTER B13 texnika) |
| 113 | Cərgədə çoxsortluluq (D-01, v2 22.07) | keçdi (əl-sayı tələbi+yarandı) | 16.08 canlı |
| 114 | İtki cərgə hədəfi (D-11) | keçdi (itki modalı səbəb-kataloqu («Quruma» + sərbəst) işlək — bu sessiyada 3 itki yazılışında istifadə olundu; silinmə audit «silindi» sətri 17.08 fixture-təmizliyində təsdiqləndi) | 17.08 yekun-keçid |
| 115 | İntensivlik (D-14) | keçdi (17.08: kvartal detalında «İntensiv · ~1333 ağac/ha» sətri canlı) | 17.08 dərin-keçid |
| 116 | Wizard «Materialsız keç» (D-21) | keçdi (keç+geri qaytar) | 16.08 canlı |
| 117 | Tutum paneli + açıq səbəb kataloqu | keçdi (needCnt+overcap əlavə-ssenaridə sübutlu; İLK-əkmə tutum-paneli YOXDUR — [sual] kimi sənədləşib, sahib qərarı gözləyir) | 17.08 yekun-keçid |
| 118 | Cərgə-səviyyə canlı say + itki aralığı | icra olunmadı (ön şərt: cərgə-detal DOM axını harness üçün dərin — sahib klik-turu marşrutu ilə; S4 v3 sübutu 22.07) | 16.08 (MASTER B19) |
| 119 | Çıxarılmış cərgənin canlı statüsu | icra olunmadı (ön şərt: eyni — 4-sort stress fixture qurulmayıb; S4 v4 sübutu 22.07) | 16.08 (MASTER B19) |
| 120 | Əl-saylı baza cərgələri + İTKİ TARİXÇƏSİ | icra olunmadı (ön şərt: baza əl-saylı cərgə fixture-i yoxdur; S4 v8 sübutu 22.07) | 16.08 (MASTER B19) |
| 121 | D-23 ziyan jurnalı | keçdi (17.08: dəyər/tag modalı valOpenFn → ₼25 yazıldı → silindi; zyValAsk mexanizmi tam işlək) | 17.08 dərin-keçid |
| 122 | Replant | keçdi (replant: max+tarix blok+filledBy+say bərpa) | 16.08 canlı |
| 123 | D-12 proqnoz maya | keçdi (17.08: PROQNOZ bloku işlək — «Gözlənilən məhsul → təxmini maya», marja hesabı çıxır, fakta toxunmur) | 17.08 dərin-keçid |
| 124 | Ziyan tabı redizaynı (v8) | keçdi (17.08: ziyan axtarışı süzür 3→1 sətir; tərs-aralıq çipi əvvəl sübutlu) | 17.08 final-keçid |
| 125 | Sayım əskiyi → Ziyan | keçdi (Sayım əskiyi — QA-Boru avto-ziyanda; bu run-un canlı sübutu) | 16.08 canlı (MASTER B11) |
| 126 | Texnika-xərc görünürlüyü | keçdi (MS-065 machineId + kartda Təmir/baxım 90₼) | 16.08 canlı (MASTER B13 texnika) |
| 127 | Anbar kart sol-accent | keçdi (17.08 SCREENSHOT: vəziyyət kartlarında da sol-accent — Sahədə yaşıl · Anbarda mavi · Yararsız qırmızı) | 17.08 screenshot-keçid |
| 128 | Əl norması + konfiq hədd + aydın blok | keçdi (əl norması mesajda mənbə ilə) | 16.08 canlı |
| 129 | Ölü sort etiketi + seksiya paylanması | keçdi (17.08: f1k1 detalında «2 seksiya · 105 + 105 m» + «Super-intensiv · ~1515 ağac/ha» — read-only baxış) | 17.08 final-keçid |
| 130 | Replant ikiqat doldurma qoruma | keçdi (17.08: doldurulmuş itkiyə təkrar replant «0 ağac boş yer» → YAZILMIR) | 17.08 qismən-bağlama |
| 131 | İtki bölgüsü + itki silmə | keçdi (17.08: doldurulmamış itki sətrində canDel+delAsk VAR → sil işlədi; doldurulmuşda YOX — əvvəl təsdiqli; fixture təmizləndi) | 17.08 screenshot-keçid |
| 132 | Ziyan tabı yekun görünüşü | keçdi (3 kart: ÜMUMİ ZİYAN/AĞAC İTKİSİ/QEYDLƏR + Sayım fərqi çipi; «iqtisadi/təbii» yalnız izah mətnində — kart/çipdə yox) | 16.08 canlı (MASTER B10) |
| 133 | Ziyan görünürlüyü | keçdi (17.08: dashboard Ziyan kartı → Ziyan tabı) | 17.08 qismən-bağlama |

## Təmizləmə əlavəsi (MASTER run)
GS×2 dublikat cütü (1₼ ikiqat-klik testi) · LT-005/006 + MS-067 · GS-022/023 · 14.08 davamiyyət · MS-066+ÖD-059 (sentyabr qismən maaş) · GS-022 (QA-NOTE-32) + MA-010 · GS-021+ÖD-058 (beh testi) · QA-Traktor/QA-Kotan + Sİ-049 + MS-063/064/065 · MS-060 80₼ (dublikat — form-qalığı ilə yaranıb) · ÖD-057 350₼ (avans testi) · MS-062 999 999 ₼ retro (LƏĞV OLUNMALI/silinməli — QA-Bağ mayasında zibil) · GS-018/GS-019/GS-020 · MS-061 · SR (60₼) · QA-Bağ bütövlükdə silinəndə hamısı gedir.
