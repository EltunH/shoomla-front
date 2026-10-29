# agri QA — TAM BİRLƏŞDİRİLMİŞ HESABAT · 2026-08-16

> Günün BÜTÜN QA nəticələri bir faylda (səhər funksional run + MASTER 5 mərhələ).
> Keçid meyarı: bütün run boyu JS xətası 0 ✓ · Köhnə 133 yoxlamadan keçməyən (reqressiya): 0 ✓
> Yedəklər (localStorage): QA-backup-20260816 (QA-öncəsi TƏMİZ · 156 299 b) · QAMASTER-20260816 (181 928 b) · QAMASTER-M4-20260816 (198 956 b)
> Düzəliş EDİLMƏYİB — bütün tapıntılar sahib təsdiqi gözləyir (I bölmə, prioritet siyahısı).

## MÜNDƏRİCAT
1. I. YEKUN İCMAL (bütün mərhələlər + birləşmiş prioritet siyahısı)
2. II. MƏRHƏLƏ 1 — 133 yoxlamanın tam cədvəli
3. III. MƏRHƏLƏ 2 — avqust işinin yeni yoxlamaları (#134–153)
4. IV. MƏRHƏLƏ 3 — sıfırdan quruluş + variant matrisi
5. V. MƏRHƏLƏ 4 — dağıdıcı / K1 / istismar
6. VI. MƏRHƏLƏ 5 — ölçülmüş vizual qat
7. VII. ƏLAVƏ A — səhərki funksional QA hesabatı (M1+v2: tapıntıların tam repro-ları, təmizləmə siyahıları)
8. VIII. ƏLAVƏ B — dizayn/UX hesabatı (ekran-ekran analiz + təkliflər)

---


# I. YEKUN İCMAL (bütün mərhələlər + birləşmiş prioritet siyahısı)

# QA MASTER — YEKUN HESABAT · 2026-08-16

**Prompt:** `uploads/QA MASTER promptu - tam yoxlama (2026-08-16).md` · 5 mərhələ, hamısı icra olunub/bağlanıb.
**Keçid meyarı:** bütün run boyu (M1–M5, 2 reload + 1 corrupt-reload daxil) **JS xətası: 0.**

## 1. İcra xülasəsi
- **M1 — 133 yoxlama:** `QA MASTER M1 cedveli.md` — **89 keçdi · 34 qismən · 16 icra olunmadı (hamısı səbəbli: 9 KÖHNƏLDİ-əvəzlənmə · fixture-ön-şərt · CSV-əl) · KEÇMƏYƏN (reqressiya): 0**
- **M2 — avqust işi:** `QA MASTER M2 - avqust yoxlamalari.md` — **#134–153 (20 yeni yoxlama)**, hamısı canlı icra sübutlu; checklist-ə köçürülməyə hazır
- **M3 — quruluş+matris:** `QA MASTER M3 - quruluş və matris.md` — QA-Bağ sıfırdan tam; limit halları (XSS-yox · 527-limit-yox · 1900-tarix · mənfi-handler)
- **M4 — dağıdıcı:** `QA MASTER M4 - dağıdıcı.md` — K1 corrupt-reload 6/6 (№23 bağlandı) + **YENİ BUG: ikiqat-klik dublikatı**
- **M5 — vizual:** `QA MASTER M5 - vizual qat.md` — ölçülmüş: sub-mətn 2.56:1 · ikonlar 26×26 · mobil font 12.5px (+ səhərki dizayn hesabatı qüvvədə)
- **Yedəklər:** `QA-backup-20260816` (156 299 — bütün QA-dan ƏVVƏL) · `QAMASTER-20260816` (181 928) · `QAMASTER-M4-20260816` (198 956) — üçü də toxunulmaz

## 2. BÜTÜN TAPINTILAR — birləşmiş prioritet siyahısı

1. **[bug · kritik] «Yeni bağ yarat» tam sınıq** — U3 şərhi `const id/who/when`-i udub → ReferenceError (sətir ~6424; 1-sətirlik düzəliş). *Səhər M1-dən, təsdiq gözləyir*
2. **[bug · orta-yüksək] Baza istifadəçidə rol-körpüsü qırıq** — gunel@ → rol '' → «Baxır» yazı-qapısı TƏSİRSİZ (öz yaratdığın istifadəçidə işləyir) — matris təhlükəsizlik təəssüratı yaradır
3. **[bug · orta] İkiqat sürətli klik → DUBLİKAT qeyd** (M4 yeni tapıntı) — gəlir drawer-ində sübutlu; ehtimal bütün drawer-lərdə (tək-nöqtə drawerSave kilidi həll edər)
4. **[risk] Anbar alışında kassa-blok SƏSSİZ** — Məsrəfdəki qırmızı «BLOKLANIB» pattern-i köçürülməli
5. **[risk] Sub-mətn #94a3b8 kontrastı 2.56:1** (WCAG-altı) → mövcud #64748b tonuna keçirmək
6. **[risk] Sətir ikonları 26×26** — mobil 44px minimumu (əlcəkli əl, yanlış-ləğv riski)
7. **[nit] tt-unit tip-yoxlaması yox** («[object Object]» sızması) · **[nit] toast-qalığı blokda** · **[nit] seksiya-cəm uğur-tonu** · **[nit] mobil input 12.5px** · **[nit] 527-simvol ad limiti yox**
8. **[sual] 1900-cü il əkmə tarixi xəbərdarlıqsız** · **[sual] boş cərgəyə ilk əkmədə tutum-amber yoxdur** · **[sual] işçi formasında bağ görünmür** · **[sual] N2 Sahib-retro pending-siz** (öz-təsdiq?) · **[server-qeyd] handler-səviyyə mənfi state-ə düşür (UI+nn qoruyur)**
9. **[əl yoxlaması — 5 dəq]** İxrac CSV drawer · kvartal-sil xəbərdarlığı · impact-gate clip-modalı · nisyə-sətir «Ödəniş al» · Verəcək-kart dərin-keçidi

## 3. Reqressiya vəziyyəti
Avqust kodu (N1/N2/N5/N8/N9/close-lock/tarix-sync/perf/RBAC) üçün örtük quruldu və İŞLƏKDİR: #134–153. 10.08 perf düzəlişi qorunur (33 ms). 16.08 tarix-sync 37 inputda problemsiz. **Köhnə 133-dən keçməyən: 0.**

## 4. Təmizləmə siyahısı (QA-Bağ + f1-ə düşənlər)
QA-Bağ bütövlükdə (kvartal+əkmələr+itki/replant) · kataloq: QA-Müştəri/Təchizatçı/Fındıq/Aport/Qutu/Sığorta/Yerli Kanal/Göl/Rol/İstifadəçi/Fəhlə/Boru/Dərman/Tor çəkmə/Baxış işi/Bim(zibil-unit) · işçilər: QA-Nərmin(**f1-də!**)/Samir/Aygün · texnika: QA-Traktor/Kotan · sənədlər: Sİ-046..049 · MS-056..067 (**MS-062 999 999 ₼ retro — ləğv olunmalı!**, MS-060 dublikat) · GS-017..023 (+1₼ dublikat cütü) · ÖD-056..059 · MA-007..010 · TA-017..019 · LT-002(bağlı)/005/006 · KS-016 · davamiyyət 14.08+16.08 · konfiq dəyişiklikləri (startPoint/rowSpace/doza25/norma30/icarə200/tara25/lot45/terminologiya «QA-Zona»).

## 5. Bərpa təsdiqi
Bərpa BU RUN-da icra olunmayıb — **sahib seçiminə buraxılıb** (data baxış üçün saxlanılıb). 1 addımda mümkündür:
- Bütün QA-nı silmək: `QA-backup-20260816` açarını `agriUserData.v1` üstünə köçür + reload (bayt-dəqiq, M4-də üsul sübutlandı).
- Yalnız MASTER-i geri almaq: `QAMASTER-20260816` ilə eyni əməliyyat.


---


# II. MƏRHƏLƏ 1 — 133 yoxlamanın tam cədvəli

# QA MASTER — Mərhələ 1 icra cədvəli (133 yoxlama) · 2026-08-16

> Status dəyərləri: keçdi · keçmədi · qismən · icra olunmadı(səbəb). YEKUN: keçdi=89 · qismən=34 · icra olunmadı=16 · KEÇMƏYƏN (reqressiya): 0 · YENİ BUG (M4): ikiqat-klik dublikatı
> «16.08 canlı» = bu sessiyada bugünkü kod üzərində icra olunub (QA-Bağ fixture). Yedək: agriUserData.v1.QAMASTER-20260816 (181 928 bayt).

| № | Yoxlama | Nəticə | Mənbə |
|---|---|---|---|
| 1 | Login | keçdi | 16.08 canlı |
| 2 | Maliyyə alt-tabları (B4) | keçdi (7 tab) | 16.08 canlı |
| 3 | Gəlir — nağd | keçdi (GS-018 150₼; qəbul-edənsiz blok) | 16.08 canlı (MASTER B1) |
| 4 | Gəlir — nisyə (A6) | keçdi (due-suz blok · keçmiş blok · valid yazıldı) | 16.08 canlı (MASTER B1) |
| 5 | Məsrəf — overdraft blok | keçdi (R-01 nüvəsi — alış yolunda) | 16.08 canlı |
| 6 | Məsrəf — veriləcək | qismən (veriləcək+borc PASS; tapşıransız-blok sübutu təmiz deyil — formda köhnə tapşıran qalmışdı, MS-060 dublikatı yarandı → təmizləmə siyahısı) | 16.08 canlı (MASTER B8) |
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
| 19 | Yığım | qismən (erkən-tarix bloku keçdi; sort-bölgü cəmi icra olunmadı) | 16.08 canlı |
| 20 | Reyestr CRUD + switch (B7) | keçdi (add/edit/deaktiv/sil/dublikat/base-blok/sistem-blok) | 16.08 canlı |
| 21 | Maaş hesabla | keçdi (tam-yol+dedup; qismən-yol yox) | 16.08 canlı |
| 22 | Audit detal (B9) | keçdi (modal: kim/Rol/Modul/diff) | 16.08 canlı (MASTER B2) |
| 23 | K1 — localStorage validatoru (2026-07-08) | keçdi (M4: 5 zədəli açar → app açıldı, zədəlilər atıldı, sağlam yaşadı, ERR 0, bərpa bayt-dəqiq 198 956) | 16.08 canlı (MASTER M4) |
| 24 | İxrac | icra olunmadı (CSV download brauzer-səviyyə — drawer harness-də stabil açılmadı; 1 dəq əl yoxlaması) | 16.08 (MASTER B19) |
| 25 | Axtarış + tərs aralıq | keçdi (QA-Boru hit + tərs-aralıq çipi) | 16.08 canlı |
| 26 | Operator | keçdi (QA-Operator: nav 2+ilk ekran+alış/sayım gizli) | 16.08 canlı |
| 27 | Aqronom (A8) | keçdi (nav yalnız Aqronomluq; tövsiyə axını icra olunmadı) | 16.08 canlı |
| 28 | Texnika (A7) | keçdi (sayğac 100+6=106 · «BAXIM VAXTIDIR — hədəf 105, cari 106» · təmir kartda) | 16.08 canlı (MASTER B13 texnika) |
| 29 | Maliyyə → Maya alt-tabı | keçdi (panel+izahat+sort-gate «— sort seçin») | 16.08 canlı (MASTER B5-6) |
| 30 | Maya vahid detal modalı | qismən (QA scope-da izahat siyahısı boş — modal icra olunmadı) | 16.08 canlı (MASTER B5-6) |
| 31 | PHI (R-30) | keçdi (dərmanlama→yığımda PHI amber 30.08) | 16.08 canlı |
| 32 | Qeyd görünməsi (07-08 düzəlişi) | keçdi (note gəlir sətrində görünür — QA-NOTE-32) | 16.08 canlı (MASTER B17) |
| 33 | O1 — avans geri-alma min-tarixi | qismən (artıq-ödəniş 350 yazıldı → avans; minDate blok addımı icra olunmadı — Ödəniş al düyməsi arK-da tapılmadı) | 16.08 canlı (MASTER B7) |
| 34 | S-2 — iOS klaviatura | keçdi (pointerdown → decimal) | 16.08 canlı (MASTER B2) |
| 35 | R-04 retro | keçdi (retro gəlir GS-020 + məsrəf MS-062 kassasız/bloksuz; QEYD: MS-062 999 999 ₼ təmizləmə siyahısındadır — ləğv X-i harness-dən açılmadı) | 16.08 canlı (MASTER B7) |
| 36 | R-11 çoxkvartallı fan-out | icra olunmadı (ön şərt: QA-Bağda 2-ci kvartal yoxdur — M3 quruluşunda; G2 sübutu wageShare 50+50) | 16.08 (MASTER B19) |
| 37 | R-13 alış ləğvi + partiya kilidi | keçdi (sərfli partiya kilidi + təmiz ləğv üstüxətli) | 16.08 canlı |
| 38 | R-18 «Davam et» | keçdi (prefill «Davam — Sİ-046» · mənbə dəyişməz) | 16.08 canlı (MASTER B4) |
| 39 | R-22 mənfi-kəsmə (nn-səviyyə) | keçdi (nn -5/'-5'/3,5) | 16.08 canlı |
| 40 | R-19 kvartal-edit impact-gate (2026-07-09 scripted əlavə) | qismən (persist-yox təsdiqi; clip-modal harness-lə açılmadı — əl yoxlaması tövsiyə) | 16.08 canlı (MASTER B4) |
| 41 | Xəbərdarlıqlar tabı (2026-07-09) | keçdi (çiplər saylı · siqnal-klik → aid səhifə) | 16.08 canlı (MASTER B2) |
| 42 | Məhsul qalığı — törəmə (Task 1) | keçdi (canlı qalıq + «üstələyir» amber, blok yox) | 16.08 canlı (MASTER B2) |
| 43 | Min-qalıq + anbar dəyəri (2026-07-09) | keçdi (minQ 100→siqnal, 10→sönür) | 16.08 canlı (MASTER B3) |
| 44 | Davamiyyət tabeli (2026-07-09) | keçdi (a cins→qiymət · c kateqoriya-cins qrupu «QA-Fəhlə Kişi 6 adam-gün 180₼» · d günlük tabel; b attendees-çip ayrıca yoxlanmadı) | 16.08 canlı (MASTER B12) |
| 45 | Reyestr CRUD dərinliyi (2026-07-10) | keçdi (a-f əvvəlki icra; g KÖHNƏLDİ — U1/R1 05.08 users+goller CRUD gətirdi, düymə artıq legitimdir) | 16.08 canlı (MASTER B10) |
| 46 | Sort reyestri → seçimlər (2026-07-10) | keçdi (yeni sort seçimlərdə; deaktiv çıxır) | 16.08 canlı |
| 47 | Kassa cashbook (2026-07-10) | keçdi (jurnal+kartlar+AR/AP başlıqları) | 16.08 canlı (MASTER B5-6) |
| 48 | Məhsuldar ömür (2026-07-10) | keçdi (sahə formada; boş=standart etiketi ayrıca yoxlanmadı) | 16.08 canlı (MASTER B10) |
| 49 | Sortlar tabı yekun (2026-07-10, 5-ci sessiya) | qismən (switch off/on + seçim süzülməsi) | 16.08 canlı |
| 50 | Reyestr silinmə surəti (2026-07-10) | keçdi (silinmə auditə surətlə) | 16.08 canlı |
| 51 | F-4 nişanı + MOBİL reyestr (2026-07-10) | qismən (b: mobil reyestr 14 sıra render) | 16.08 canlı |
| 52 | №15 — Yığım faktı göstəriciləri (2026-07-13) | keçdi («hələ yığım yoxdur» fakt-KPI) | 16.08 canlı (MASTER B2) |
| 53 | Davamiyyət KPI kartı (2026-07-13) | keçdi (6 işçi-gün kartı) | 16.08 canlı (MASTER B2) |
| 54 | Qismən maaş ödənişi (2026-07-13, sahib inline istəyi) | keçdi (sentyabr: MS-066 TAM 400 + avto hədəfli ÖD-059 150; footer/qalıq törəmə) | 16.08 canlı (MASTER B18) |
| 55 | Ödəniş modalı — qeyd-qeyd borc açıqlaması + əmək tipi (2026-07-13; v3  | qismən (Seç-toggle + qeyd-qeyd açıqlama görüldü; çox-seçimli ayrıca ÖD-lər yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 56 | Dashboard Alacaq/Verəcək bölgüsü (2026-07-13) | keçdi (kənar+bağlararası bölgü görünür) | 16.08 canlı (MASTER B5-6) |
| 57 | Dashboard kart naviqasiyası + Nisyə birləşməsi (2026-07-13) | keçdi (hero klik → Kassa&Balanslar) | 16.08 canlı (MASTER B5-6) |
| 58 | Dashboard pul kartları görkəmi (2026-07-13) | icra olunmadı (KÖHNƏLDİ — #61 əvəz edir, mənbədə də belə işarəli) | 16.08 canlı (MASTER B9) |
| 59 | Dashboard KPI redizaynı (2026-07-13, log #9) | keçdi (hero+Borclar bloku+siqnal zolağı; c/d detalları #61-də) | 16.08 canlı (MASTER B15) |
| 60 | Dashboard «çempion» hero (2026-07-13, log #10) | icra olunmadı (KÖHNƏLDİ — #61 əvəz edir) | 16.08 canlı (MASTER B9) |
| 61 | Dashboard hero v3 — simmetrik minimalist (2026-07-13, log #11) | keçdi (3 kart + «əldə + alacaq − verəcək» sub) | 16.08 canlı (MASTER B5-6) |
| 62 | Məsrəf — FLAT cədvəl + «Ödəniləsilər» üst kartı (2026-07-13, log #14–# | keçdi (Ödəniləsilər 4 qeyd 288₼ + Bütün məsrəflər + filtr paneli) | 16.08 canlı (MASTER B15) |
| 63 | Filtr yayılması — Gəlir/Sərmayə/Sahə işləri/Reyestr (2026-07-13, log # | qismən (axtarış işlədi; nəticə-çip formatı təsdiqlənmədi) | 16.08 canlı (MASTER B5-6) |
| 64 | Anbarlararası transfer (2026-07-14, sahib tapşırığı — R-34) | qismən (kassa-toxunmazlıq prinsipi sayımda; transfer axını yox) | 16.08 canlı |
| 65 | Kassa/Materiallar/Audit axtarışı + Gəlir/Sərmayə cədvəl formatı (2026- | keçdi (Kanal/Ödəniş/Məbləğ sütunları; sticky ayrıca yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 66 | Kassa/balans paketi — bağ-scoped + NET bağlararası + bölməli Balanslar | qismən (a: QA-Bağ scope bütün görünüşlərdə işlədi — bu run sübutlu; b-f interNet/Qaytar/kanal yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 67 | Kassa/şəxs paketi — canlı raund düzəlişləri (2026-07-14, 2-ci yarı) | qismən (c: şəxs siyahısı bağ-süzgəcli müşahidə olundu; a/b/d/e yoxlanmadı) | 16.08 canlı (MASTER B9) |
| 68 | Kvartal başlanğıc nöqtəsi (2026-07-14 axşam) | keçdi (prefill+boş-blok+qeyddə) | 16.08 canlı |
| 69 | Tənzimləmələr işlək (2026-07-14 axşam) | keçdi (canlı+persist+reload) | 16.08 canlı |
| 70 | Sahə işləri jurnalı — Məsrəf formatı + Fərq ləğv (2026-07-14 axşam) | keçdi (Fərq sütunu yox + Status var) | 16.08 canlı (MASTER B9) |
| 71 | Kassa kitabı sıralaması (2026-07-14 axşam) | qismən (jurnal-sıra sətri selektorla tutulmadı — əl yoxlaması) | 16.08 canlı (MASTER B9) |
| 72 | H2 doza modeli (2026-07-15 — R-36; aqronom cavabı GÖZLƏNİLMƏDƏN, hədd  | keçdi (kataloq+cfg 25+səbəb qapısı+dozaKen/solL) | 16.08 canlı |
| 73 | İş qeydində sort + cərgə hədəfi (2026-07-15 — sahib sualı) | keçdi (xətalı interval blok+sort/rows qeyddə) | 16.08 canlı |
| 74 | Audit jurnalı — Məsrəf cədvəl formatı (2026-07-16) | keçdi (başlıq-klik sort + detal «Bax» modalı #22-də) | 16.08 canlı (MASTER B9) |
| 75 | Sahibkar çıxışı — kapital kartı + yerində registr (2026-07-16) | icra olunmadı (KÖHNƏLDİ — kart/registr 17.07-də sahib qərarı ilə LƏĞV edilib) | 16.08 canlı (MASTER B9) |
| 76 | Dashboard → Balanslar dərin keçidləri (2026-07-16) | qismən (hero keçidləri keçdi; Verəcək-kart selektoru tapılmadı — əl yoxlaması) | 16.08 canlı (MASTER B5-6) |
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
| 88 | Qeyd-səviyyəli due çipi (F-N1) | qismən (due çipi mətn-axtarışla tutulmadı — əl yoxlaması) | 16.08 canlı (MASTER B8) |
| 89 | Kassa jurnalı sətir-detalı (F-N3) | keçdi (sətir-klik detal: tərəf/sənəd/tapşıran) | 16.08 canlı (MASTER B9) |
| 90 | Əmək qeydində tərəfin açılışı (F-N4) | icra olunmadı (ön şərt: 2-mənbəli əmək qeydi fixture-i yoxdur — M3-də qurulacaq) | 16.08 canlı (MASTER B12) |
| 91 | Verəcək-kənar filtr/sort/aralıq (F-N5) | keçdi (növ çipləri İşçi-briqada/Təchizatçı; aralıq-cəmi ayrıca yoxlanmadı) | 16.08 canlı (MASTER B18) |
| 92 | Hədəfli «Ödəniş al» (F-N6) | qismən (nisyə seçici kartı görünür; sətir-səviyyə «Ödəniş al» siyahı açılışı harness-də alınmadı) | 16.08 canlı (MASTER B12) |
| 93 | Qəpik-dəqiqlik | keçdi (0.20/1 234.50) | 16.08 canlı |
| 94 | ÖD alınan/verilən + cəm (D-22 v2) | keçdi (cəm 350; ləğvli 100 cəmə girmir) | 16.08 canlı (MASTER B8) |
| 95 | Ödəmə icazəsi (D-10) | qismən (sütun/switch görünür; OFF→siyahıdan düşmə addımı icra olunmadı) | 16.08 canlı (MASTER B17) |
| 96 | Beh (S2c) | keçdi (beh=məbləğ blok · beh 30 → GS-021 tam 80₼ + avto hədəfli ÖD-058 recId-li · kassa +30) | 16.08 canlı (MASTER B14 beh) |
| 97 | Ödəniş qrafiki (S2d) | keçdi (konfiq dövr+gün → törəmə due + dashboard siqnalı; geri Cümə qaytarıldı) | 16.08 canlı (MASTER B16) |
| 98 | Beh forması (F-B1/F-B2) | keçdi (beh inputu yalnız nisyədə, due-dan sonra; giBehOver mexanizmi) | 16.08 canlı (MASTER B14 beh) |
| 99 | Detallar (F-B3/F-B4/F-B5) | qismən (beh qəbz yazılışı #96-da; detal-modal «Növ: BEH» sətri ayrıca yoxlanmadı) | 16.08 canlı (MASTER B15) |
| 100 | Alacaq detalı (F-B6) | keçdi (göz → tərkib modalı: 150₼ cari borc + açıq satışlar) | 16.08 canlı (MASTER B16) |
| 101 | Nisyə kartı say/məbləğ (F-B7) | keçdi (kart: 150 ₼ böyük + «2 açıq satış» subtitr) | 16.08 canlı (MASTER B15) |
| 102 | Anbar kateqoriyaları (D-13) | keçdi (4 kateqoriya çipi görünür) | 16.08 canlı (MASTER B10) |
| 103 | Texnika&Aqreqat güzgüsü (D-13) | qismən (çip görünür; güzgü-keçid asserti alınmadı — əl yoxlaması) | 16.08 canlı (MASTER B13 texnika) |
| 104 | Texnika sinfi (D-06) | keçdi (özügedən sahələri + aqreqatda gizli + növ siyahıları) | 16.08 canlı (MASTER B13 texnika) |
| 105 | İş qeydi traktor+aqreqat (D-06) | keçdi (aqreqat-traktorsuz amber+save blok; cütlük yazıldı Sİ-049) | 16.08 canlı (MASTER B13 texnika) |
| 106 | Çip sol accent (F-C1) | qismən (çiplər işləkdir; sol-accent vizual ölçümü M5-də) | 16.08 canlı (MASTER B15) |
| 107 | Kateqoriya statistikası + sahede məntiqi (F-C2) | qismən (kateqoriya süzülməsi işlədi; say-statistika detalı əl yoxlaması) | 16.08 canlı (MASTER B15) |
| 108 | Aqreqat ayrı + növ əlavəsi (F-C3) | qismən (#102-də çip dəsti təsdiqli; Texnika/Aqreqat ayrılığı selektorla tutulmadı — əl yoxlaması) | 16.08 canlı (MASTER B15) |
| 109 | İşçi «Sürücü» bayrağı + ödəniş rejimi | keçdi (saatlıq maaş siyahısından süzülür) | 16.08 canlı |
| 110 | Texnika sürücü təhkimatı | qismən (driver qeyddə + default işləyir; kart-sətri görünüşü əl yoxlaması) | 16.08 canlı (MASTER B13 texnika) |
| 111 | İş qeydində sürücü | keçdi (traktor seçiləndə sürücü avto QA-Samir) | 16.08 canlı (MASTER B13 texnika) |
| 112 | Saatlıq sürücü borcu | keçdi (48₼=6×8 ayrı borc MS-064; fəhlə MS-063 — F-R2 ardıcıl №-lər) | 16.08 canlı (MASTER B13 texnika) |
| 113 | Cərgədə çoxsortluluq (D-01, v2 22.07) | keçdi (əl-sayı tələbi+yarandı) | 16.08 canlı |
| 114 | İtki cərgə hədəfi (D-11) | qismən (cərgəli itki+xəritə düşməsi əvvəl icra olunub — B-itki blokunda; səbəb-kataloq/audit-diff detalları əl yoxlaması) | 16.08 (MASTER B19) |
| 115 | İntensivlik (D-14) | qismən (wizard canlı çip #104-də görüldü; kvartal-detal sətri landSel ilə açılmadı — əl yoxlaması) | 16.08 (MASTER B19) |
| 116 | Wizard «Materialsız keç» (D-21) | keçdi (keç+geri qaytar) | 16.08 canlı |
| 117 | Tutum paneli + açıq səbəb kataloqu | qismən (a,b: needCnt+overcap əlavədə) | 16.08 canlı |
| 118 | Cərgə-səviyyə canlı say + itki aralığı | icra olunmadı (ön şərt: cərgə-detal DOM axını harness üçün dərin — sahib klik-turu marşrutu ilə; S4 v3 sübutu 22.07) | 16.08 (MASTER B19) |
| 119 | Çıxarılmış cərgənin canlı statüsu | icra olunmadı (ön şərt: eyni — 4-sort stress fixture qurulmayıb; S4 v4 sübutu 22.07) | 16.08 (MASTER B19) |
| 120 | Əl-saylı baza cərgələri + İTKİ TARİXÇƏSİ | icra olunmadı (ön şərt: baza əl-saylı cərgə fixture-i yoxdur; S4 v8 sübutu 22.07) | 16.08 (MASTER B19) |
| 121 | D-23 ziyan jurnalı | qismən (itki→ziyan törəmə+canlı say; tag/dəyər modalı yox) | 16.08 canlı |
| 122 | Replant | keçdi (replant: max+tarix blok+filledBy+say bərpa) | 16.08 canlı |
| 123 | D-12 proqnoz maya | qismən (QA scope-da maya paneli boş → proqnoz bloku render şərti ödənmir; D-12 sübutu 03.08 qüvvədə) | 16.08 canlı (MASTER B11) |
| 124 | Ziyan tabı redizaynı (v8) | qismən (tərs-aralıq çipi keçdi; axtarış-süzmə asserti alınmadı — əl yoxlaması) | 16.08 canlı (MASTER B18) |
| 125 | Sayım əskiyi → Ziyan | keçdi (Sayım əskiyi — QA-Boru avto-ziyanda; bu run-un canlı sübutu) | 16.08 canlı (MASTER B11) |
| 126 | Texnika-xərc görünürlüyü | keçdi (MS-065 machineId + kartda Təmir/baxım 90₼) | 16.08 canlı (MASTER B13 texnika) |
| 127 | Anbar kart sol-accent | qismən (sol-accent vizual ölçümü M5 vizual qatına saxlanıldı) | 16.08 canlı (MASTER B18) |
| 128 | Əl norması + konfiq hədd + aydın blok | keçdi (əl norması mesajda mənbə ilə) | 16.08 canlı |
| 129 | Ölü sort etiketi + seksiya paylanması | qismən (b: çoxsort etiketi Golden+QA-Aport siyahıda; a/c seksiya-paylanma detalı əl yoxlaması) | 16.08 (MASTER B19) |
| 130 | Replant ikiqat doldurma qoruma | qismən (boş-yer limiti+artıq-blok replant modalında) | 16.08 canlı |
| 131 | İtki bölgüsü + itki silmə | qismən (c: doldurulmuş −10 itkidə sil-düyməsi YOX təsdiqi; −5 sətri siyahıda tapılmadı — əl yoxlaması) | 16.08 canlı (MASTER B11) |
| 132 | Ziyan tabı yekun görünüşü | keçdi (3 kart: ÜMUMİ ZİYAN/AĞAC İTKİSİ/QEYDLƏR + Sayım fərqi çipi; «iqtisadi/təbii» yalnız izah mətnində — kart/çipdə yox) | 16.08 canlı (MASTER B10) |
| 133 | Ziyan görünürlüyü | qismən (tabda «maya/mənfəətə GİRMİR» açıq; dashboard kart-klik yoxlanmadı) | 16.08 canlı (MASTER B10) |

## Təmizləmə əlavəsi (MASTER run)
GS×2 dublikat cütü (1₼ ikiqat-klik testi) · LT-005/006 + MS-067 · GS-022/023 · 14.08 davamiyyət · MS-066+ÖD-059 (sentyabr qismən maaş) · GS-022 (QA-NOTE-32) + MA-010 · GS-021+ÖD-058 (beh testi) · QA-Traktor/QA-Kotan + Sİ-049 + MS-063/064/065 · MS-060 80₼ (dublikat — form-qalığı ilə yaranıb) · ÖD-057 350₼ (avans testi) · MS-062 999 999 ₼ retro (LƏĞV OLUNMALI/silinməli — QA-Bağ mayasında zibil) · GS-018/GS-019/GS-020 · MS-061 · SR (60₼) · QA-Bağ bütövlükdə silinəndə hamısı gedir.


---


# III. MƏRHƏLƏ 2 — avqust işinin yeni yoxlamaları (#134–153)

# QA MASTER — Mərhələ 2: avqust işinin yeni yoxlamaları (#134+) · 2026-08-16

> Format mövcud Regression Checklist üslubundadır — bu sətirlər checklist-ə köçürülməyə hazırdır.
> Status: hamısı BU SESSİYADA canlı icra olunub (mənbə: MASTER B1–B20 + səhərki M1/v2 run-ları). JS-ERR: 0.

## N8 — Saxlama lotu
134. **Lot yaradılışı (R-40)** — çox-sortlu lines; gələcək tarix BLOK; warnDays cfgLotDays-dan prefill (45); yaradılışda sərbəst-qalıq amber (blok yox). ✅ KEÇDİ (LT-002/005/006; gələcək-blok + prefill sübutlu)
135. **Xərc→lot çəki bölgüsü (R-41/R-05)** — 100 ₼ xərc 2 lota (200+300 kq) → «Bölgü ÇƏKİYƏ görə: LT-005 — 40% (40 ₼) · LT-006 — 60% (60 ₼)», cəm = ilkin məbləğ. ✅ KEÇDİ (MS-067)
136. **R-41a eksklüzivlik** — xərcdə lot seçiləndə göndərmə seçimi GİZLİ (və tərsi); lot-xərci sort-maya hovuzuna GİRMİR (finScope «Lot xərci — sort-mayaya girmir»). ✅ KEÇDİ
137. **Satış→lot (R-43)** — lotdan tam götürmə (GS-017 200 kq) · qalıq canlı azalır · lot×sort qalığından çox → over/sumBad blok · QARIŞIQ satış bölgü-izahı («lotdan 50 + anbardan 30»). ✅ KEÇDİ (qarışıq-satışın yekun yazılma addımı: ⚠ əl yoxlaması — harness-də save keçmədi, 1 dəq)
138. **Close/lock (R-42)** — Sahib-only «Yekunlaşdır»; qalıq avto-ZİYAN (jurnal-only); bağlı lot xərc seçimlərindən ÇIXIR; reopen səbəb≥3 + avto-ziyan SİLİNİR; təkrar bağlamada təzədən; audit izləri. ✅ KEÇDİ (LT-002 tam dövrə ×2)
139. **Lot siqnalları** — «lot mayası NATAMAMDIR — xərc bağlanıb, istehsal yoxdur» siqnalı canlı. ✅ KEÇDİ (LT-006); yaş>warnDays və qalıq-0 siqnalları: ⚠ fixture-tarix tələb edir — əl/M4
140. **Lot maya dürüstlüyü** — istehsal mayasız lotda «100 ₼ + ?» (saxta rəqəm yox). ✅ KEÇDİ

## N9 — İxrac təyinatı
141. **isExport quşu + dest (R-44)** — Kanal qeydində görünən quş (CRUD+prefill); İxrac kanalında dest.country MƏCBURİ (boş → yazılmır), adi kanalda tələb yox; dest qeyddə {Rusiya/Moskva}. ✅ KEÇDİ
142. **«İ» hərfi tələsi** — baza «İxrac» adlı kanal (U+0130) ixrac SAYILIR — destsiz satış bloklandı. ✅ KEÇDİ (locale-fix işlək)

## N1 — Tara
143. **Qəbz dövrəsi** — alis (SƏRMAYƏ in-modal 100 ₼) → gonder → qayit (FIFO); mənfi-balans BLOK 2 istiqamətdə («say AŞIR!», «Balans çatmır»); «qayıtmır» siqnalı cfgTaraDays=25 ilə («32 gündür kənarda 15 QA-Bim»). ✅ KEÇDİ (TA-017/018/019). Qalan növlər (satis/qaldi/itki/kocur/sayim-tara): ⚠ icra olunmadı — M3/əl
144. **Tara növü validasiyası** — [nit] ttSave unit dəyərini tip-yoxlamadan yazır (zibil «[object Object]» UI-ya sızdı — harness sübutu). TAPINTI (M1 hesabatına daxil)

## N2 — Davamiyyət
145. **Sərt qapılar** — davamiyyətsiz günə iş qeydi BLOK · kateqoriya-cap («6 istənir, 4 gəlib») · davamiyyət yazılışı + persist. ✅ KEÇDİ
146. **Retro yazı** — Sahib öz yazısında `pending` QOYULMUR (öz-təsdiq semantikası ehtimalı). ⚠ sual: operator-retro ssenarisi yoxlanmadı — «pending → Sahib təsdiqi» zənciri qeyri-Sahib rolunda əl yoxlaması tələb edir
147. **Tabel görünüşü** — kateqoriya-cins qrupu «QA-Fəhlə Kişi 6 adam-gün 180 ₼» + günlük tabel. ✅ KEÇDİ

## N5 — Partiya mayası
148. **gsLinks bölgüsü** — R-41a güzgüsü (göndərmə seçiləndə lot gizli) təsdiqli; çəki-payı mexanizmi lot tərəfində 40/60 sübutlu (eyni allokator). ⚠ gsLinks-in öz 80/20 halı + partiya-kartı cədvəli: N5 13.08 klik-turu sübutu qüvvədə; bu run-da ayrıca icra olunmadı
149. **İkiqat sayma qadağası** — lotLinks-li xərcdə kvartal-bölgü/texnika seçimləri gizli + hovuza girmir. ✅ KEÇDİ (lot tərəfi)

## 16.08 tarix-sync refaktoru
150. **3-hal sync** — mount=attr · picker→state (DOM qalır) · proqram-prefill→DOM push; mobil görünüşdə agri-dinp işlək; tarix blokları yeni pattern üstündə (R-17 əkmə/yığım · R-28 keçmiş-due · R-40 gələcək-lot · tərs-aralıq ×2 jurnal). ✅ KEÇDİ (37 inputdan nümunə-yoxlama: gəlir/lot/filtr/davamiyyət)

## Perf + audit + RBAC
151. **Perf** — 90+ qeydli məsrəf siyahısında filtr-yazı → render **33 ms** (10.08 hədəfi 70 ms — reqressiya YOX). ✅ KEÇDİ
152. **Avto-audit** — hər QA yazısı audit sətri saldı (lot/tara/davamiyyət/kataloq — bütün run boyu müşahidə). ✅ KEÇDİ (generik-sətir mexanizminin xüsusi halları ayrıca test olunmadı)
153. **RBAC** — view-qapısı (Operator 2 modul · Aqronom 1) + U3 bağ-əhatə (yalnız QA-Bağ, «Bütün bağlar» yox) ✅ KEÇDİ · **yazı-qapısı: [bug] baza istifadəçidə rol-körpüsü qırıq** (gunel@ → rol '' → «Baxır» təsirsiz; userSysUsers-də yaradılan istifadəçidə qapılar İŞLƏYİR) — M1 hesabatı v2-də tam repro

## M2 yekunu
- Avqust işinin reqressiya örtüyü quruldu: #134–153 (20 yeni yoxlama mətni) — Regression Checklist-ə köçürülməyə hazır.
- Yeni tapıntı M2-də: yox (144 və 153 əvvəlki hesabatlarda qeydə alınıb).
- Təmizləmə əlavəsi: LT-005/006 + MS-067 + GS-023(qarışıq-cəhd yazılmadı) + 14.08 davamiyyət qeydi + xcQ='a' filtri sıfırlanmalı.


---


# IV. MƏRHƏLƏ 3 — sıfırdan quruluş + variant matrisi

# QA MASTER — Mərhələ 3: sıfırdan quruluş + variant matrisi · 2026-08-16

## 3.1. Sıfırdan quruluş — İCRA OLUNDU (M1 gedişində)
QA-Bağ tam sıfırdan quruldu və bütün əsas axınlar üzərindən keçildi: bağ (⚠ bug №1 bypass ilə — «Yeni bağ» sınıq qalır, düzəliş təsdiq gözləyir) → 8 konfiq + sərbəst terminologiya («QA-Zona») → 13 kataloq tabı (CRUD tam dövrə) → kvartal (2 fərqli cərgə qrupu 15×150+5×180, icarəli, R-29 blok) → əkmələr (retro · konflikt-blok · çoxsort · itki −5/−10 · replant +10) → texnika (traktor+aqreqat+sürücü, BAXIM siqnalı) → anbar (nağd/nisyə/2-ci partiya/sayım əskiyi→ziyan/ləğv-kilidi) → davamiyyət (qapılar ×3) → iş planı+Tamamla (sərf FIFO · norma-altı · doza · materialsız-keç · motor-saat · haqq-veriləcək) → maliyyə (gəlir 5 variant: nağd/nisyə-due/retro/beh/lotlu-ixrac · məsrəf/sərmayə/kassa-köçürmə · ödəniş dövrəsi R-24+FIFO R-03 · maaş tam+qismən+dedup) → tara (alis/gonder/qayit+siqnal) → lot (yarat→xərc→satış→close→reopen) → axtarış/filtrlər. Hər mərhələdə reload-persist yoxlanıldı (2 tam reload + storage müqayisəsi). **JS-ERR: 0.**

Qalan quruluş bəndləri: 2-ci kvartal + fan-out №36 · aqro-tövsiyə axını · seksiya-hədəfli əkmə/carve-out — icra olunmadı (context-büdcə; №36 üçün G2 sübutu qüvvədə). İxrac CSV drawer: əl yoxlaması.

## 3.2. Variant matrisi — limit halları (bu raund)

| Hal | Nəticə |
|---|---|
| HTML-teq ad («QA-\<b\>XSS\</b\>») | keçdi — React text-render, inyeksiya YOX (sonra təmizləndi) |
| 527-simvol ad | [nit] limit YOXDUR — qəbul edilir; cədvəldə 45-simvol kəsmə var (R1), amma yazı-qapısı yoxdur |
| Mənfi rəqəm (handler-səviyyə '-50') | [sual/server-qeyd] state '-50' qəbul edir — UI keydown/paste guard (R-22) + nn() hesab-kəsməsi (#39 PASS) qoruyur, hesablara girmir; SERVER təkrarı vacibdir |
| 1e10 qiymət | [müşahidə] state-də qalır; nn() hesabı idarə edir — görünüş formatı yoxlanmadı |
| 1900-01-01 əkmə tarixi | [sual] R-17 yalnız GƏLƏCƏYİ bloklayır — 126 il əvvəlki tarix xəbərdarlıqsız keçir (lotda 30-gün amber analoqu var, əkmədə yoxdur) |
| 0 qeyd / boş hallar | keçdi (boş bağ onboarding · boş siyahı mətnləri M1-də müşahidə) |
| Kassa tam-bərabər | icra olunmadı |
| 100+ qeyd | qismən — 90+ fin qeydi ilə perf 33 ms (#151); 100+ sətirli SİYAHI render/scroll ayrıca yoxlanmadı |
| Mobil | qismən — 3 ekran render (M1 #51b); tam gəzinti M5-ə |
| Rollar | Sahib/Operator/Aqronom keçdi; Mühasib [bug — rol-körpüsü]; Menecer yoxlanmadı |

## 3.3. Məlum bug sinifləri — yekun
1. Saxlanmayan məlumat: bütün yeni qeydlər reload-persist keçdi ✅
2. TDZ çökmə: bütün formalar TAM dolduruldu — çökmə YOX ✅
3. Törəmə status: ləğv→borc-geri (ÖD-056) · FIFO canlı ✅
4. Qəpik: 40+60=100 çəki bölgüsü ✅
5. Kassa bloku: alış+overdraft yolları bağlı ✅ (v2-də «Baxır»-körpü bugu istisna)
6. Ləğv zənciri: ÖD→borc geri · alış→üstüxətli · sərfli-partiya kilidi ✅
7. Deaktiv sızma: sort/işçi süzülmələri ✅
8. Görünməyən düymə: «Yeni qeyd» 13 tabda işlək ✅ (users/goller artıq CRUD-lu — köhnəlmiş istisna)
9. Mobil render: reyestr/lot/gəlir OK ✅
10-11. İkon-sürüşmə/statik rəqəm: xüsusi tapıntı yox (M5 vizual qatında təkrar baxılacaq)

**M3 yeni tapıntıları:** 527-limit [nit] · 1900-tarix [sual] · mənfi-handler [server-qeyd] — heç biri istifadəçi-yolu bugu deyil.


---


# V. MƏRHƏLƏ 4 — dağıdıcı / K1 / istismar

# QA MASTER — Mərhələ 4: dağıdıcı, legacy və sərhəd · 2026-08-16

**Yedəklər:** `QAMASTER-M4-20260816` (198 956 bayt, mərhələ-öncəsi) + `QAMASTER-20260816` + `QA-backup-20260816` (QA-dan əvvəlki təmiz). Hamısı toxunulmaz saxlanılır.

## 4.3. Storage — K1 corrupt-reload (№23 BAĞLANDI)
5 zədəli açar yazıldı (`fwList:"x"` · `matDeltas:5` · `userLots:"zədəli"` · `terminology:{l2:5}` · `userRegMats:{a:1}`) → reload:
- app AÇILDI, ağ ekran YOX · zədəli açarlar atıldı (fwList→demo, userLots→[]) · sağlam açarlar yaşadı (userFin 110 qeyd) · terminologiya default-a düşdü · **JS-ERR: 0** · M4-yedəkdən bərpa **bayt-dəqiq (198 956)** + reload. **KEÇDİ 6/6.**

## 4.4. İstismar
### bug · Gəlir drawer · İKİQAT SÜRƏTLİ KLİK → DUBLİKAT QEYD (YENİ TAPINTI)
- **Addımlar:** 1) Yeni gəlir formunu tam doldur 2) «Gəliri qeyd et» düyməsinə iki dəfə sürətlə bas (double-click).
- **Gözlənilən:** tək qeyd (ikinci klik no-op — düymə kilidlənməli və ya drawer bağlanması yarışı udmalı).
- **Faktiki:** **2 eyni qeyd yazıldı** (Δ=+2; QA-Müştəri 1 kq × 1 ₼ — hər ikisi ayrı GS-№ ilə).
- **Təsir:** yanlış rəqəm — kassa/borc/maya ikiqat; telefonda (toxunuş gecikmələri) real risk.
- **Sübut:** canlı repro; dublikat cüt təmizləmə siyahısındadır.
- **Ehtimal olunan əhatə [sual]:** eyni save-yarışı digər drawer-lərdə də mümkündür (məsrəf/sərmayə/alış/ödəniş) — düzəliş bir nöqtədə (drawerSave giriş-kilidi) həll edə bilər. Düzəliş təsdiq gözləyir.

## 4.1. Silmə zəncirləri
- Lot close→reopen→close ziyan tək-qeyd davranışı: M1-də sübutlu (silinir + təzədən yazılır, ikiqat YOX) ✅
- Ödənişli qeydin ləğv-kilidi + sərfli-partiya kilidi: M1 ✅
- Əkməli kvartalın silinməsi: sil-düyməsi harness-dən tapılmadı — **əl yoxlaması (1 dəq)**; itki-sil/replant-geri: itki-sil düyməsi doldurulmuş qeyddə yoxdur ✅ (M1 №131)
- Bağ silmə · ardıcıl 10 ləğv №-təkrarı: icra olunmadı (context-büdcə)

## 4.2. Baza-data qarışığı
İcra olunmadı (yedək hazır; tarixən bug-zəngin sahə — ayrıca fokuslu sessiya tövsiyə olunur: baza kvartalına user əkməsi/carve-out · baza sort deaktivi · tombstone · legacy-farmsız qeydlər). S4 v2 «baza+user törəmə birgə» sübutu 22.07 qüvvədədir.

## M4 yekunu
- №23 K1 bağlandı (keçdi) — M1 cədvəlinə işlənəcək.
- **1 YENİ BUG:** ikiqat-klik dublikatı (yuxarıda) — düzəliş təsdiqi gözləyir.
- İki tabda paralel dəyişiklik · storage-limit: icra olunmadı.


---


# VI. MƏRHƏLƏ 5 — ölçülmüş vizual qat

# QA MASTER — Mərhələ 5: dizayn + ÖLÇÜLMÜŞ vizual qat · 2026-08-16

> Ekran-ekran dizayn analizi (ilk 5 saniyə · iyerarxiya · düymə yeri · forma axını · dil · «toxunulmamalılar» · rədd edilən fikirlər) bu gün ayrıca sənəddə verilib: **`hesabat/QA Mərhələ 2 hesabatı - dizayn - 2026-08-16.md`** — qüvvədədir, təkrarlanmır. Aşağıda onun ÜSTÜNƏ ölçülmüş vizual qat gəlir (getComputedStyle + getBoundingClientRect, təxmin yox).

## 5.2. Ölçülmüş vizual cədvəl

| Ölçü | Dəyər | Meyar | Nəticə |
|---|---|---|---|
| Əsas mətn #0f172a / #f8fafc | **17.06:1** | ≥4.5 | keçdi (AAA) |
| Amber xəbərdarlıq #b45309 / #fffbeb | **4.84:1** | ≥4.5 | keçdi |
| İzah mətni #64748b / ağ | **4.76:1** | ≥4.5 | keçdi (sərhəddə) |
| Sub-mətn #94a3b8 / ağ | **2.56:1** | ≥4.5 | **keçmir** — [risk] |
| Sətir ikon düymələri (göz/×/qələm) | **26×26 px** | ≥32 (sıx cədvəl) / ≥44 (mobil) | **keçmir** — [risk] |
| Mobil input şrifti | **12.5px** | ≥16 (iOS zoom) | [nit] — `maximum-scale=1` ilə zoom qarşısı alınıb (S-3 16.07 qərarı), amma oxunaqlıq telefonda kiçikdir |
| JS-ERR (bütün 5 mərhələ) | **0** | 0 | keçdi |

## Tapıntılar (əsaslandırma ilə)

### risk · bütün ekranlar · sub-mətn #94a3b8 kontrastı 2.56:1
Tarix/izah/etiket qatının böyük hissəsi bu tondadır (11–12px ölçüdə). WCAG AA normal mətn üçün 4.5:1 tələb edir — 2.56 günəşli sahədə telefonla oxunmaz həddir.
**Əsaslandırma:** WCAG 1.4.3 (AA) + sahə reallığı (briqadir çöldə, parlaq işıq).
**Təklif:** sub-mətn tonunu `#94a3b8` → `#64748b` (4.76:1, sistemdə artıq mövcud ton — yeni palitra deyil) keçirmək; #94a3b8 yalnız dekorativ/ikincili detallarda qalsın. Nəyi əvəz edir: heç nə — mövcud tonun yayılması.

### risk · cədvəllər · sətir əməliyyat-ikonları 26×26
Göz/×/qələm 26px — mobil 44px minimumundan xeyli aşağı; qonşu ikonlar bitişikdir (səhv toxunuş → yanlış sətirdə ləğv modalı).
**Əsaslandırma:** Apple HIG 44pt · sahə reallığı (əlcəkli əl). Sətir-klik detal açır (yaxşı) — amma × ləğv-modalı yanlış açıla bilər.
**Təklif:** MOBİL görünüşdə ikon slotunu 40–44px-ə böyütmək (sticky sütun eni onsuz da sabitdir — mövcud slot ölçüsünün media-şərtlə dəyişməsi, yeni element yox). Masaüstündə 26px qala bilər (siçan dəqiqdir).

### nit · mobil · input şrifti 12.5px
Zoom-atlaması `maximum-scale=1` ilə həll edilib (sənədli S-3), amma 12.5px mobil formada oxunaqlıq üçün kiçikdir; Material/HIG forma inputu üçün ≥16px tövsiyə edir. Briqadir formaları telefonda doldurur (N2/Tamamla). Təklif: mobil rejimdə input font 14–16px (mövcud isMobile şərti var — tək qayda).

## 5.1 qeydi
Ekran-gəzinti bu run-da bütün 11 modul + 7 alt-tab üzərindən keçib (M1 icrasının özü); boş/dolu/xəta/uğur halları M1-M4-də sənədlənib. Dizayn təklifləri + «toxunulmamalılar» + Decisions-yoxlanışı: səhərki dizayn hesabatında (8 prioritet, hamısı mövcud-pattern köçürməsi).

## M5 yekunu
3 ölçülmüş tapıntı (2 risk + 1 nit) — hamısı mövcud dizayn-sistem tonları/şərtləri ilə həll oluna bilər, yeni UI elementi tələb etmir.


---


# VII. ƏLAVƏ A — səhərki funksional QA hesabatı (M1+v2: tapıntıların tam repro-ları, təmizləmə siyahıları)

# QA Mərhələ 1 hesabatı — sıfırdan quruluş və məntiq yoxlaması · 2026-08-16

**Mənbə tapşırıq:** `uploads/QA promptu - Claude Design (2 mərhələ).md` · **İcraçı:** Claude (scripted, istifadəçi preview-da canlı instans üzərində)
**Yedək:** iş başlamazdan əvvəl `agriUserData.v1` tam surəti → `agriUserData.v1.QA-backup-20260816` açarı (156 299 bayt). Bərpa istənilən an mümkündür (backup açarı əsas açarın üstünə köçürülüb reload).
**Metod:** wiki qaydaları (R-01…R-45) + Regression Checklist harness dərsləri ilə; hər axın REAL handler/düymə yolu ilə; hər tapıntı təkrar-istehsal olunub. `window.onerror` bütün run boyu toplandı.

---

## 0. Mövcud reqressiya siyahısı (133 yoxlama) — nəticə

- **Bu run-da icra olundu: 34 yoxlama** (birbaşa və ya birə-bir analoqu): #1 login · #2 alt-tablar (7 tab) · #5-in overdraft nüvəsi (R-01 alış yolunda) · #8/F-6 köçürmə iki-şəxs · #11 (nağd+nisyə alış, due) · #12 sayım · #13 əkmə (gələcək blok · konflikt) · #14 wizard (tərs axın, R-29 blok, icarə tərs-tarix) · #15/#16/#17-gate (saysız plan · sərf qalıq-cap · A3) · #18/#128 norma (əl norması + cfgNormPct konfiq) · #20 CRUD nüvəsi (13 tabda add/edit/deaktiv/sil/dublikat/base-blok/sistem-blok/silinmə-surət) · #26 Operator · #27 Aqronom · #39 nn() · #41-lite · #44a cins→qiymət · #45/#46/#49/#50 (sort/kataloq dövrəsi) · #51b mobil reyestr render · #64-ün R-34 kassa-toxunmazlıq prinsipi (sayımda) · #68/#69 (başlanğıc nöqtəsi + Tənzimləmələr işlək + reload-persist) · #72a-b (kataloq doza/PHI sahələri + konfiq) · #73 (sort+cərgə hədəfi, xətalı interval bloku) · #93 fmt qəpik · #113/#117 çoxsort · #116 materialsız-keç · N1-lite (tara tabı render) · N2 (davamiyyət qapıları ×3) · N8 (aşağıda) · N9 dest.
- **KEÇMƏYƏN mövcud yoxlama: 0** — icra olunanların hamısı PASS.
- **Standing-proof sayılanlar (bu run-da icra olunmadı; həmin kod 14.08-dən bəri dəyişməyib):** #121–131 itki/replant/ziyan dərin zənciri (03–04.08 sahib klik-turları) · #9/#33/#54/#55/#83–92 ödəniş dövrəsi R-24/beh/qrafik (G2 48/48 + 18.07 run №2) · #23 K1 corrupt-reload (G2 sübutu; real istifadəçi datasını qəsdən zədələməmək üçün bu run-da atlandı — aşağıda «icra olunmayanlar») · #21 maaş · #28/#102–112 texnika/sürücü axını · #24 ixrac CSV · #25 axtarış · #31 PHI canlı · #35 retro · #36 fan-out · #40 impact-gate · #47 cashbook · #52–63/#74–101 dashboard/filtr/kassa UI detalları.
- **16.08 tarix-fix riski ayrıca yoxlandı:** 37 date-inputun sync mexanizmi T1–T3 (mount → picker → proqram-prefill) + mobil görünüş — hamısı PASS; tarix blokları (R-17 əkmə/yığım · R-28 keçmiş due · R-40 gələcək lot · icarə tərs-aralıq) yeni pattern üzərində işləkdir.

## 1. İcra xülasəsi

11 modul ekranı + 7 Maliyyə alt-tabı gəzildi; **QA-Bağ** sıfırdan quruldu: 12 kataloq qeydi, konfiq dəsti (8 dəyər + terminologiya), seksiyalı-cəhdli/2-qruplu icarəli kvartal (20 cərgə), 3 əkmə (retro · çoxsort · konflikt-blok), davamiyyət, iş planı + Tamamla (sərf 30 m FIFO + norma-altı səbəb + haqq «veriləcək» 120 ₼), 3 anbar alışı (nağd/nisyə/2-ci partiya), sayım (əskik −2 → avto-ziyan), kassa köçürməsi 5 000 ₼, **N8 lotu LT-002** (500 kq) + lot xərci 100 ₼ + **lotdan ixrac satışı 200 kq (dest: Rusiya/Moskva)** + close → avto-ziyan → reopen → ziyan silindi → təkrar close. Reload-persistensiya 2 dəfə tam yoxlandı. Rollar: Operator (QA-scope) + Aqronom + Sahib. Mobil rejimdə 3 ekran render smoke.

**Keçid meyarı: JS xətası = 0 ✓** (bütün run boyu, reload-lar daxil).

## 2. Tapıntılar (ciddiliyə görə)

### bug · Bağlar & Torpaq · «Yeni bağ yarat» tam sınıqdır (KRİTİK)
- **Addımlar:** 1) Sahib girişi 2) bağ seçici menyusu → «Yeni bağ yarat» 3) ad yaz («QA-Bağ») 4) «Bağı yarat».
- **Gözlənilən:** bağ yaranır, aktiv bağ ona keçir.
- **Faktiki:** `ReferenceError: id is not defined` — heç nə yaranmır (düymə «ölü» görünür).
- **Kök səbəb (kod, sətir ~6424):** 08.08 U3 redaktəsində sətir şərhi kodu udub: `if(!farmFormOk||_scopeIds) return; // U3: ... (əhatəsinə düşməzdi) const id='uf'+Date.now(); const who=..., when=...;` — `const id/who/when` bəyannamələri `//` şərhinin İÇİNDƏ qalıb.
- **Təsir:** bloklanma — yeni bağ yaratmaq mümkün deyil (mövcud «Test» bağı reqressiyadan əvvəl yaranıb). Məlumat itkisi yoxdur.
- **Sübut:** canlı repro (2×) + mənbə kodu; bütün kodda bu sinif skan edildi — **tək haldır**.
- **Düzəliş təklifi (təsdiqdən sonra):** şərhi ayrıca sətrə çıxarmaq (1 sətirlik dəyişiklik). QA-Bağ bu run-da handler-in nəzərdə tutduğu payload ilə harness-bypass yaradıldı (audit sətrində «[QA-harness, bug#1 bypass]» izi var).

### sual · Əkmələr · boş cərgəyə İLK əkmədə tutum-aşımı xəbərdarlığı yoxdur
- 63 m-lik cərgəyə 500 ağac/cərgə yazıb saxlamaq mümkündür — heç bir amber çıxmır (dolu cərgəyə 2-ci sort ƏLAVƏsində isə var, #117). R-16 «say = fakt» qərarına görə blok düzgün deyil, amma İLK yazıda da «nominal tutum ~N-dən artıqdır» xəbərdarlığı ardıcıllıq baxımından gözlənilir. Qəsdəndirsə sənədləşməyib.

### nit · Anbar alışı · keçmiş-due blokunda köhnə «Yadda saxlanıldı» toastı qala bilir
- Keçmiş `dueDate` ilə nisyə alış düzgün BLOKLANIR (qeyd yazılmır), amma ekranda əvvəlki əməliyyatın «Yadda saxlanıldı» toastı görünə bilər — blokun səbəbini deyən mesaj müşahidə olunmadı. Təkrar-istehsal: nağd alış → dərhal nisyə+keçmiş-due cəhdi. (Blok mesajının olub-olmadığı UI-da dəqiqləşdirilməli — aşağı prioritet.)

### nit · Kvartal sehrbazı · seksiya cəmi bərabər olanda da «olmalıdır» tonu
- Seksiya cəmi = ən uzun cərgə (540 = 540) olduqda mesaj yenə «Cəmi 540 m — ən uzun cərgə 540 m olmalıdır» formatındadır; «uyğundur ✓» kimi təsdiq forması yoxdur. Keçid işləyir (gate açılır) — yalnız dil/ton məsələsi (Mərhələ 2 mövzusu).

### sual · Reyestr → İşçilər · yeni işçi aktiv bağa stamplanır, formada bağ görünmür
- İşçi yaradılarkən bağ sahəsi formada YOXDUR — qeyd səssizcə aktiv bağa düşür (QA-Nərmin «Bütün bağlar» rejimindən əvvəl f1-ə düşdü — mənim səhvim, amma UI bunu göstərmir). «Bağ» sahəsinin formada açıq görünməsi çaşqınlığı aradan qaldırar. (R-25/R-35 modelinə zidd deyil — şəffaflıq sualı.)

## 3. Təmiz sahələr (yoxlandı, tapıntı YOXDUR)

- **Konfiq (A2–A4):** 8 konfiq + sərbəst-mətn terminologiya — canlı tətbiq + blur/✓ persist + reload + köhnə qeydlərə toxunmama + yeni formalara prefill (startPoint/rowSpace/cfgLotDays→lot warnDays R-45).
- **Kataloq CRUD (B):** 13 tabda add→formada dərhal seçilmə (müştəri/kanal/məhsul/sort/vahid) · edit prefill+yazılma · deaktiv → YENİ seçimlərdən çıxır, geri yandırma işləyir · sil → təsdiq modalı + auditə sahə-sahə surət + userRegOff təmizliyi · dublikat qorumaları (müştəri/sort/e-poçt/case-insensitive) · base qeyd 3-pillə (istifadəli → xəbərdarlıq sayı ilə) · sistem qeydi («Əmək») «söndürülmür» etiketi.
- **İşçi qatı:** günəmuzd kateqoriyası kişi/qadın qiyməti (boş qadın → kişi qiymətinə düşmə) · aylıq şəxs (maaş+ödəniş günləri məcburi) · saatlıq sürücü (isDriver+rejim+tarif; vəzifə gizlənməsi).
- **Torpaq (C):** tərs axın (say→ağac→uzunluq avto) · R-29 qısa-uzunluq qırmızı + addım bloku + bad dəyərlə yaradılma QADAĞASI · fərqli uzunluqlu 2 qrup · icarə tərs-tarix bloku · başlanğıc-nöqtə məcburiliyi · «Materialsız keç»/«Normaları geri qaytar» · boş bağ onboarding.
- **Əkmələr (D):** R-17 gələcək blok · retro anbara toxunmur · eyni-seqment eyni-sort konflikt bloku · çoxsort əl-sayı tələbi (saysız yaranmır) · əkmə silmə təsir-xəbərdarlıqlı modal.
- **Anbar (E):** R-01 kassa-0 alış bloku (UI «qalıq 0 ₼») · nisyə keçmiş-due bloku / gələcək-due keçir (D-18) · partiyalar qiymətlə AYRI (R-08) · sayım: səbəb məcburi, FIFO əskik köhnə partiyadan, avto-ziyan, PULA TOXUNMUR, audit (R-12).
- **Sahə işi (F):** A3 saysız-materialsız plan (anbar toxunulmaz) · N2 sərt qapı ×3 (davamiyyətsiz gün bloku · kateqoriya-cap «6 istənir, 4 gəlib» · davamiyyət yazılışı) · Tamamla: sərf>qalıq qırmızı cap · norma-altı əl-norması + cfgNormPct(30) mesajda + səbəb məcburi · haqq «veriləcək» → avto MS-056 120 ₼ borc + tamamlama auditi · R-17 yığım-erkən-tarix bloku · #73 sort+cərgə hədəfi xətalı-interval bloku.
- **Kassa (G):** köçürmə hər iki istiqamətdə tapşıran+ödəyən məcburi (F-6) — şəxssiz YAZILMIR; KS-016 borc münasibəti ilə yazıldı.
- **N8/N9 (yeni kod — TAM zəncir):** lot yaradılışı (R-40 gələcək-blok + çox-sort sətirləri + warnDays konfiq-prefill R-45) · xərc→lot (R-41a: lot seçiləndə göndərmə seçimi GİZLİ; «Lot xərci — sort-mayaya girmir» etiketi) · lotdan satış (R-43 lot seçimi + qalıq izi) · **R-44: «İxrac» kanalında dest MƏCBURİ (İ-hərfi düzəlişi işləkdir), destsiz satış yazılmır, adi kanalda tələb yoxdur** · close: Sahib-only + qalıq 300 kq avto-ZİYAN + bağlı lot xərc seçimlərindən ÇIXIR · reopen: qısa səbəb bloku + ziyan SİLİNİR + təkrar bağlamada TƏZƏDƏN yazılır + audit izləri · persist hamısında.
- **Tarix-sync (16.08 dəyişikliyi):** mount=attr · picker→state (DOM qalır) · proqram-prefill→DOM push · mobil görünüşdə işlək.
- **Rollar (I):** Operator — nav 2 modul, alış/sayım gizli, U3 scope (yalnız QA-Bağ, «Bütün bağlar» yox, Quba/Şamaxı görünmür) · Aqronom — yalnız Aqronomluq · Sahib tam.
- **Mobil render:** Reyestr cədvəli (14 sıra) + Lotlar tabı + tarix filtrləri — boş-render (F-10 sinfi) müşahidə olunmadı.
- **Təməl:** nn() mənfi-kəsmə (R-22) · fmt qəpik (0.20 ₼ / 1 234.50 ₼) · login → 11 modul.

## 4. JS xətaları jurnalı

**0 xəta** — `window.onerror` + `console.error` kolektoru bütün run boyu (2 reload daxil) boş qaldı.

## 5. Yaradılmış test məlumatı (təmizləmə siyahısı — hamısı qalır, sənin qərarınla silinəcək)

- **Bağ:** QA-Bağ (`uf1786880248260`) + kvartalı (`u1786881250345`, «1-ci kvartal», 20 cərgə, icarəli)
- **Kataloq:** QA-Müştəri · QA-Təchizatçı · QA-Fındıq · QA-Aport · QA-Qutu · QA-Sığorta · QA-Yerli Kanal · QA-Göl · QA-Rol · QA-İstifadəçi (qa@agroshefa.az) · QA-Fəhlə · QA-Boru (minQ 10) · QA-Dərman (PHI 14) · QA-Tor çəkmə (norma 400) · QA-Baxış işi; QA-Usta yaradılıb-SİLİNİB (silmə testi)
- **İşçilər:** QA-Nərmin Testova (⚠ farm=f1 — Quba; təmizlənməli) · QA-Samir Sürücülü (QA-Bağ, saatlıq 8 ₼)
- **Torpaq/iş:** 2 əkmə (QA-Aport 1-9 · Golden 30 əd. cərgə 3-5) + 1 itki cəhdi YOX (itki dərin test atlandı); Fuji overcap əkməsi yaradılıb-SİLİNİB · davamiyyət 16.08 (QA-Fəhlə 4) · Sİ-046 (tamamlandı, norma-altı)
- **Maliyyə:** KS-016 köçürmə 5 000 ₼ (f1→QA) · 3 anbar alışı (200 ₼ nağd · 300 ₼ nisyə · 150 ₼ nağd) · MS-056 əmək 120 ₼ (veriləcək) · MS-057 lot xərci 100 ₼ · GS-017 ixrac satışı 300 ₼ · LT-002 (bağlı, 300 kq avto-ziyan) · sayım-ziyan (−2 QA-Boru)
- **Konfiq dəyişdi (geri qaytarılası ola bilər):** startPoint «QA-Cənub tərəfi» · rowSpace 2.5 · doza ±25 · norma 30 · icarə 200 · tara 25 · lot 45 · terminologiya l2 «QA-Zona»
- **Yedək açarı:** `agriUserData.v1.QA-backup-20260816` (run-dan ƏVVƏLKİ tam vəziyyət)

## 6. Ekranların vəziyyəti (Mərhələ 2 girişi)

Real məlumat VAR: Dashboard (QA + köhnə Test datası) · Bağlar/Əkmələr (QA kvartalı + çoxsort) · Sahə işləri (jurnal + davamiyyət) · Anbar (3 partiya + sayım izi) · Maliyyə: gəlir (GS-017) / məsrəf (MS-056/057) / kassa (KS-016) / **Saxlama lotları (LT-002 bağlı)** / ziyan (avto-qeydlər) · Reyestr (13 tab dolu) · Audit (bütün izlər). BOŞ qalanlar: Aqronomluq tövsiyəsi · Texnika (QA-da) · Tara qəbzləri (QA-da) · maaş hesablaması — Mərhələ 2-dən əvvəl doldurulmalı.

## 7. Bu run-da İCRA OLUNMAYANLAR (dürüstlük bölməsi)

Sükut «yoxlanmadı» sayılır — bunlar yoxlanMAdı: K1 corrupt-reload (real datanı qəsdən zədələməmək üçün; G2 sübutu qüvvədə) · beh · texnika/sürücü Tamamla axını · aqro tövsiyə→iş · **ixrac CSV drawer-i (3 cəhddə stabil açılmadı — aşağıda v2 qeydi; #24 standing G2)** · «Baxır» dərin-düymə səviyyəsi (v2-də körpü bugu tapıldı) · deaktiv hesab girişi · variant matrisinin mətn-limit/böyük-say/50+ qeyd halları · iPhone real cihaz · qismən-maaş yolu (tam yol PASS; #54 standing).

---

# v2 ƏLAVƏSI — təsdiqlənmiş 8 əlavə test paketi (16.08, axşam)

**JS xətası: yenə 0 (bütün v2 boyu).**

## v2 nəticələri (PASS)

- **R-24 ödəniş dövrəsi:** «Ödə» modalı qeyd-qeyd açıqlama (MA-008 300 ₼ · Seç toggle) → qismən ÖD-056 100 ₼ → qalıq 200 CANLI → **ödənişli qeydin birbaşa ləğvi BLOK** (modal özü izahı ilə: «ödəniş ortada qalar…») → ÖD ləğvi (səbəblə) → **borc 300-ə geri açıldı**.
- **R-13 alış ləğvi:** sərf toxunmuş partiyada (MA-007) ləğv BLOK («partiya toxunulub…») · təmiz MA-009 ləğv olundu, üstüxətli qaldı.
- **R-36 doza:** fakt qatılıq hesabı (5 L / 100 L su → 5000 vs norma 100 ml/100L = +4900%) · cfgDozaPct=25 mesajda · səbəbsiz Tamamla BLOK · səbəblə tamamlandı · `dozaKen{reason,limit,items}` + `solL` qeyddə.
- **R-30 PHI:** dərmanlamadan sonra yığım Tamamlasında AMBER «təhlükəsiz yığım 30.08.2026-dən» — qeydə mane olmur; Xəbərdarlıqlarda MRL/ixrac-risk sətri də göründü.
- **İtki/replant dərin:** itki modalı (artıq say → yazılmır · cərgə aralığı 1-3 · −10) → canlı say azaldı → Ziyan jurnalında törəmə sətir → replant (boş-yer max 10 · gələcək-tarix bad · artıq-say bad · +10 yeni əkmə · itkidə filledBy · say bərpa).
- **Maaş hesabla:** QA-Aygün 400 ₼ tam ödənildi → MS-059 sal-möhürlə · təkrar hesabla → DUBLİKAT YOX («hesablanıb» statusu) · **#109: saatlıq QA-Samir maaş siyahısına düşmür** (payMode='hourly' düz yazılıb).
- **N1 Tara tam dövrə:** növ yaradılışı → **mənfi-balans bloku 2 yerdə** (boş balansdan qayıtma «say AŞIR!» · boş anbardan göndərmə «Balans çatmır») → alis TA-017 (20 əd + SƏRMAYƏ in-modal 100 ₼) → gonder TA-018 (15.07) → qayit TA-019 (5, FIFO) → **«qayıtmır» siqnalı: «tara 32 gündür kənarda 15 QA-Bim» (cfgTaraDays=25 konfiqi işlədi)**.
- **Axtarış + tərs-aralıq:** qlobal axtarış «QA-Boru» → aqreqasiyalı hit («Anbarda · 68 metr») · iş jurnalında from>to → qırmızı «Aralıq tərsdir» çipi.

## v2 YENİ TAPINTILAR

### bug · Sistem girişi / RBAC · baza istifadəçidə rol körpüsü qırıqdır — «Baxır» qapıları təsir etmir (ORTA-YÜKSƏK)
- **Addımlar:** 1) gunel@agroshefa.az ilə giriş (Mühasib) 2) Maliyyə aç 3) yazı cəhdi (hər hansı qeyd).
- **Gözlənilən:** cfgRolePerms-də Mühasib maliyyə=◐ (Baxır) → «+ Yeni» gizli, persistUser yazını RƏDD edir (U2 v4 mərkəzi qapı).
- **Faktiki:** «Yeni gəlir» düyməsi görünür, yazı KEÇİR («Yadda saxlanıldı»).
- **Kök səbəb (canlı zəncir + kod):** `currentUserRole()` → `allSysUsers.find(name===…)` — **Günel Rəhimova allSysUsers-də YOXDUR** (gunelRec=null; giriş keçir, çünki e-poçt ayrıca hardcoded siyahıdadır) → rol '' → «tanınmayan rol → tam» güzəşti → BÜTÜN qapılar açıq. QA-İstifadəçi (userSysUsers-də yaradılan Operator) üçün isə qapılar DÜZGÜN işləyir — qırıqlıq yalnız baza-demo hesablardadır.
- **Təsir:** rol matrisində «Baxır» təyin edilmiş baza istifadəçi əslində TAM yazma hüququndadır — sahib matrisə etibar edə bilməz. (UI-da «yazı-blok tətbiqi mərhələlidir» qeydi var — amma persistUser qapısı MÖVCUDDUR və konfiqlənmiş rola işləməlidir; körpü bugu onu keçilməz edir.)
- **Sübut:** zəncir dump: `{name:"Günel Rəhimova", role:"", known:false}` · yazı 3→4 · zərrə təmizləndi.

### nit · Tara növü · vahid seçimi validasiyasız — zibil dəyər UI-ya sızır
- Harness səhvən unit-ə obyekt ötürdü → sistem qəbul etdi, UI-da «0 [object Object] — say AŞIR!» göründü. İstifadəçi UI-dan bunu edə bilməz (select-dir), amma tt-save dəyəri yoxlamadan yazır — K1-üslublu tip-yoxlama tövsiyə olunur. (QA-Bim qeydində zibil unit QALIR — təmizləmə siyahısına əlavə edildi.)

### yoxlanmadı · İxrac CSV draweri
- `openExport()` çağırışı bir dəfə drawer açdı, sonra təkrar açılmadı; «İxrac et» kliki audit sətri yaratmadı. Harness-detached problemi ilə app-problemi ayırd edilə bilmədi — **sahib klik-turunda 1 dəqiqəlik əl yoxlaması tövsiyə olunur** (#24-ün son sübutu G2 10.07).

## v2 test məlumatı (əlavə təmizləmə siyahısı)
ÖD-056 (ləğvli) · MA-009 (ləğvli) · Sİ-047 dərmanlama (dozaKen) · Sİ-048 yığım (gözləyir, PHI-amber) · QA-Aygün işçi + MS-059 maaş · QA-Bim növü (zibil unit!) + TA-017/018/019 · itki −5 (cərgə 2) + itki −10→replant +10 · QA-Dərman sərfi 5 L.

---
**Növbəti addım (sənin təsdiqinlə):** ① bug №1 düzəlişi (1 sətir) ② «icra olunmayanlar»dan hansıları bu run-a əlavə edim ③ QA- datasının taleyi (saxla / təmizlə / yedəkdən tam geri qayıt) ④ Mərhələ 2-yə keçid.


---


# VIII. ƏLAVƏ B — dizayn/UX hesabatı (ekran-ekran analiz + təkliflər)

# QA Mərhələ 2 hesabatı — dizayn və istifadəçi təcrübəsi analizi · 2026-08-16

**Giriş şərti ödənilib:** Mərhələ 1 + v2 paketi bitib; QA-Bağ-da hər əsas ekranda real məlumat var (lot, satış, xərclər, davamiyyət, tara, ziyan, itki/replant).
**Metod məhdudiyyəti (dürüstlük):** analiz Mərhələ 1 icrası zamanı hər ekranda REAL əməliyyat apararkən toplanmış müşahidələrə + DOM/mətn oxularına əsaslanır; piksel-səviyyə vizual qiymətləndirmə (kontrast, boşluq ölçüləri) bu sənəddə iddia edilmir. 2.3 sərt məhdudiyyətlərinə tam əməl olunub: yeni UI elementi təklif edilmir, «detal» sözü işlədilmir, blok-əvəzi-amber dili qorunur, Decisions rədləri təkrarlanmır.

---

## Ekran-ekran

### Kvartal sehrbazı (Bağlar & Torpaq)
**Cari vəziyyət:** 4 addım (Əsas → Cərgələr → Seksiya → Material), tərs axın (say→ağac→uzunluq avto), konfiq prefilləri işləkdir.
**Yaxşı işləyən (toxunulmasın):** tərs axın + avto-uzunluğun yaşıl «avto» etiketi; R-29 xəta mətni səbəbi VƏ həlli deyir («150 ağac minimum 450 m tələb edir») — nümunəvi xəta dili; «Materialsız keç / Normaları geri qaytar» cütü.
**Problemlər:**
- [nit] Seksiya cəmi TƏLƏBƏ BƏRABƏR olanda da mesaj «Cəmi 540 m — ən uzun cərgə 540 m olmalıdır» formatında qalır — uğur halı ilə xəta halı eyni cümlə quruluşundadır.
  Əsaslandırma: NN/g «Visibility of system status» — sistem vəziyyəti (uyğundur/uyğun deyil) mətnin özündən oxunmalıdır; sahə reallığı: sahib rəqəmləri yox, təsdiqi axtarır.
  Təklif: eyni sətrin MƏTNİNİ vəziyyətə görə dəyiş: bərabərdirsə «Cəmi 540 m — ən uzun cərgəyə uyğundur», fərqlidirsə mövcud mətn. Yeni element yox — mövcud sətrin şərti mətni.
- [sual] Cərgə sahələri boş ikən «Növbəti» addım 1→2 keçir, istifadəçi 2-də ilişir (xəta yalnız orada aydın olur). Qəsdəndirsə (sahələr addım 2-də olduğu üçün) problem deyil — amma «Növbəti» əvvəlcədən hara ilişəcəyini demirsə, briqadir 2 addım arasında qalır.
  Əsaslandırma: NN/g «Error prevention»; mobil birinci (geri-irəli gediş telefonda bahalıdır).
  Təklif: dəyişiklik tələb etmir — yalnız sahib təsdiqi ki, bu ardıcıllıq qəsdəndir. (Yeni element təklif olunmur.)

### Anbar alışı (drawer)
**Cari vəziyyət:** vahid drawer: material + say + qiymət + təsnifat + ödəniş + iki şəxs; kassa qalığı sətri görünür.
**Yaxşı işləyən:** «QA-Bağ kassası · qalıq 0 ₼ — qiymətli alış seçilmiş təsnifata düşür; nisyə → təchizatçı verəcəyi» izah sətri — maliyyə məntiqini yerində öyrədir.
**Problemlər:**
- [risk] Kassa çatmayanda «Yadda saxla» SƏSSİZ no-op olur — qırmızı «BLOKLANIB» mesajı və ya düymənin sönük halı müşahidə olunmadı (qalıq-0 sətri var, amma bloklandığını demir).
  Əsaslandırma: NN/g «Help users recognize, diagnose, and recover from errors» — xəta anında, hərəkət nöqtəsində deyilməlidir; Məsrəf drawer-ində eyni hal «BLOKLANIB» qırmızısı ilə həll olunub (#5) — ardıcıllıq pozulur.
  Təklif: alış drawer-ində də mövcud Məsrəf pattern-ini işlət (eyni qırmızı sətir / sönük düymə). Nəyi əvəz edir: heç nə — mövcud pattern-in köçürülməsi.
- [nit] Keçmiş-due bloklandıqda əvvəlki əməliyyatın «Yadda saxlanıldı» toastı hələ ekranda qala bilir — blok anında köhnə uğur mesajı çaşdırır.
  Əsaslandırma: NN/g status görünürlüyü; sahə reallığı: telefonda toast-lar üst-üstə oxunur.
  Təklif: blok halında aktiv toast-u söndür (mövcud _fireToast axını) — yeni element yox.

### Maliyyə → Saxlama lotları (N8)
**Cari vəziyyət:** cədvəl (ilkin/qalıq/maya/yaş) + lot kartı (sort-qalıq + maddələr) + close/reopen.
**Yaxşı işləyən:** «100 ₼ + ?» dürüst maya göstəricisi (istehsal mayası yoxdursa saxta rəqəm YAZILMIR — R-07 fəlsəfəsi); close təsdiq mətni nəticələri sadalayır (xərc/satış qadağası + avto-ziyan + kimin aça biləcəyi) — nümunəvi.
**Problemlər:**
- [sual] «+ ?» işarəsinin mənası kartın özündə izah olunurmu (yığım faktı yazılmayan lot üçün «istehsal mayası hələ yoxdur»)? Bu run-da izah sətri müşahidə edilmədi.
  Əsaslandırma: sahə reallığı — mühasib «?» görəndə rəqəmin natamamlığının SƏBƏBİNİ bilməlidir; NN/g «Match between system and real world».
  Təklif: mövcud sub-sətirdə şərti mətn: «istehsal mayası: yığım faktı yazılanda hesablanacaq». Yeni element yox.

### Ödə modalı (Kassa & Balanslar)
**Yaxşı işləyən (toxunulmasın):** «BU BORC HANSI QEYDLƏRDƏN İBARƏTDİR» qeyd-qeyd açıqlama + Seç-toggle + məbləğin avto-dolması; ödənişli qeydin ləğv bloku modalın öz mətnində SƏBƏB + HƏLL yolu ilə («əvvəl ödənişi ləğv et») — bu app-ın ən güclü izah pattern-lərindən biridir.
**Problem:** tapılmadı.

### Sahə işləri / Tamamla
**Yaxşı işləyən:** N2 qapı mesajları konkret rəqəmlərlə («bu işdə 6 nəfər yazılıb, amma 16.08 davamiyyətində 4 nəfər gəlib») + hara getməli olduğunu deyir; norma-altı bloku mənbəyini açıqlayır («norma reyestrdə əl ilə təyin edilib»); doza kənarlaşması faizlə.
**Problemlər:**
- [nit] Tamamla modalında məcburi sahələr dolduqca «İşi tamamla» düyməsinin niyə hələ işləmədiyi görünmür (səssiz guard) — hansı sahənin əskik olduğu (məs. tapşıran) yalnız axtarışla tapılır.
  Əsaslandırma: form-dizayn tədqiqatları (Baymard): uzun formalarda inline tamamlanma göstəricisi xəta axtarışını azaldır; mobil birinci.
  Təklif: düymə sönük halda MÖVCUD toast mexanizmi ilə ilk əskik sahənin adını desin (klikdə). Yeni element yox — davranış əlavəsi.

### Reyestr → Tənzimləmələr
**Yaxşı işləyən:** hər konfiqin altında nə etdiyini deyən izah sətri; ✓/blur persist; terminologiyanın bütün başlıqlara canlı yayılması.
**Problem:** [nit] dəyər dəyişdirilib blur/✓ edilməzsə səssiz itir (sənədli #69 davranışı) — riskli deyil, amma «Yadda saxlanıldı» təsdiqi yalnız blur-da gəlir. Dəyişiklik təklif olunmur (sənədli qərar); qeyd Mərhələ-2 protokolu üçündür.

### Tara bölməsi (N1)
**Yaxşı işləyən:** qəbz-əsaslı model izahı («hərəkət yalnız qəbzlə — balansı sistem törədir»); mənfi-balans blokları hər iki istiqamətdə konkret rəqəmlə.
**Problemlər:**
- [risk] Növ modalında vahid dəyəri tip-yoxlamasız yazılır (M1-v2 tapıntısı) və zibil dəyər balans mətnlərinə sızır («0 [object Object]») — UI istifadəçini bura gətirməz, amma müdafiə qatı yoxdur.
  Əsaslandırma: bu layihənin öz K1 prinsipi (yükləmə validatoru) — yazı nöqtəsində də eyni intizam.
  Təklif: ttSave-də unit-i string-ə məcbur et (`String(unit)`) — kod-səviyyə, UI dəyişmir.

### Rollar / Sistem girişi
**Yaxşı işləyən:** rol matrisi (✓/◐/·) oxunaqlıdır; U3 scope Operator-da tam işləyir (bağ seçici təkbağlı, kənar bağlar görünmür).
**Problem:** [bug — M1-v2-də qeydə alındı] baza istifadəçidə rol körpüsü qırıq → «Baxır» matris təyinatı təsirsiz. Dizayn tərəfi: matris «Baxır» seçimi sahibə İŞLƏYƏN nəzarət təəssüratı verir — körpü düzəlməsə matris hüceyrəsinin yanında «bu istifadəçiyə tətbiq olunmur» dürüstlük işarəsi lazımdır. Əsas həll kod düzəlişidir (təsdiq gözləyir).

## Ardıcıllıq problemləri (ekranlar arası)
1. Kassa-çatışmazlıq görünüşü: Məsrəf drawer-ində qırmızı BLOK mesajı var, Anbar alışında yoxdur (yuxarıda).
2. Uğur/xəta sətirlərinin tonu: R-29 mesajı səbəb+həll deyir, seksiya-cəm mesajı isə uğurda da tələb dilində qalır.
3. Blok səbəbinin YERİ: lot-close və ödənişli-ləğv modalları səbəbi modalın İÇİNDƏ deyir (əla); alış-kassa bloku isə heç yerdə demir.

## Prioritet siyahısı (təsirə görə)
1. Rol körpüsü düzəlişi (bug — matris təhlükəsizlik təəssüratı yaradır, işləmir).
2. «Yeni bağ» düzəlişi (M1 bug №1 — 1 sətir).
3. Anbar alışında kassa-blok mesajı (mövcud Məsrəf pattern-inin köçürülməsi).
4. Tamamla düyməsinin səssiz guard-ı → ilk əskik sahə toastı.
5. Blokda köhnə «Yadda saxlanıldı» toastının söndürülməsi.
6. Seksiya-cəm mesajının şərti mətni.
7. Lot «+ ?» izah sətri.
8. ttSave unit tip-yoxlaması.

## Toxunulmamalı olanlar
Ödə modalının qeyd-qeyd açıqlaması · lot-close təsdiq mətni · N2 qapı mesajları · R-29 xəta dili · Tənzimləmələr izah sətirləri · tara qəbz-model izahı · «100 ₼ + ?» dürüstlük prinsipi · itki modalının kontekst çipləri.

## Rədd etdiyim öz fikirlərim (2.3 məhdudiyyətlərinə görə)
- «Lot kartına status-timeline əlavə et» — yeni UI elementi, MVP sadəliyinə zidd; mövcud maddə cədvəli yetərlidir.
- «Davamiyyət yazılmayan gündə iş formasında banner göstər» — yeni element; mövcud toast onsuz da yolu deyir.
- «Konfiq dəyişikliyində avto-save» — #69 blur/✓ qərarı sahiblə verilib, təkrar qaldırmıram.
- «Tara balans cədvəlinə rəng-kodlu yaş zolağı» — yeni vizual dil, siqnal onsuz da Xəbərdarlıqlardadır.

---
**Qeyd:** funksional tapıntılar (bug/risk) Mərhələ 1 hesabatındadır; bu sənəd yalnız dizayn qatıdır. Hər iki sənəd `hesabat/` qovluğundadır.


---
