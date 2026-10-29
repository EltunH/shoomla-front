---
type: backlog
updated: 2026-10-26
tags: [backlog, meta]
---
# Backlog — görüləsi işlər

## ▶ YENİ SESSİYA BURADAN (26.10 axşam yekunu — [[log]] 26.10·8–11)
**Vəziyyət:** kodda görüləcək iş YOXDUR. Plan 1–5 ☑ (aşağıda). ★ Tamamlanma şərti: Göllər ☑ · **Aqronom — sahib məlumat gətirənə qədər gözləyir; SUAL VERİLMİR** (sahib 26.10).
**Növbəti sessiyada:** ① sahib Aqronom məlumatı gətiribsə → 02.10 qaralama A (A1–A8 kodda, 06–08.10) ilə tutuşdur → düzəliş → yekun ssenari turu (aqronom tövsiyə → iş qeydi → fərqli doza + səbəb → plan↔fakt → nəticə → audit, mobil) ② yoxsa — sahibin real istifadəsindən gələn tapıntılar ③ sonda: Task 22 zay (ətraflı sual forması) → yekun data sıfırlanması / təhvil (yalnız Aqronom ☑-dan sonra).
**Kod dəyişiklikləri 26.10 axşam:** avans toastı (`salarySave`) · `stop` handleri şərhdən çıxarıldı · MOBİL ×4 (2 463 571 bayt). Sahib telefona `mobil/agri-mobil-telefon.html` köçürməlidir.

### (bitdi) 26.10 planı — sahib: «Aqronom meyarları olmadan qalan BÜTÜN işi bitirək»:
1. ☑ (26.10·8 PASS, kod dəyişmədi; 1 kosmetik tapıntı — avansla tam bağlananda toast «qismən») **Reqressiya (pul zənciri əvvəl)** — snapshot → test → bayt-dəqiq bərpa → dərhal reload → snapshot sil. **Dəyər yoxlaması məcburi** (26.10·5 dərsi: parse OK olsa da açar şərhə düşə bilər). Əhatə: maaş pəncərəsi 1a (məbləğ/səbəb, Ödənildi/Veriləcək, qismən, avans, əvvəlki ay qalığı + Ödə, bitməmiş ay səbəbi, hesablanmış ayda qeyd məbləği) · avto-hazırlanma `_salPending` (başlanğıc ayı, işə giriş/çıxış ayı) · zəng maaş sətirləri · Kassa → Bu gün (maaş təsdiq sətri cəmə düşmür; «N ay maaş (Avq, Sen)») · `finScopeStr` maaş ayı · `_nqF` format · QS-045/049 · baxım hədəfi · avans cəm sətri. Sonra 19.10–25.10 əsas axınları (Sahə işi Tamamla/işə görə, Suvarma, Satış, Ziyan, Texnika) qısa tur.
2. ☑ (26.10·8: #236–250) **Regression Checklist** — 19.10–26.10 bəndləri əlavə.
3. ☑ (26.10·9 tur 7/7 PASS + 26.10·10 sahib TƏSDİQİ; S9 → v2) **Suvarma & Göllər yekun 7 addım klik turu** (qəbul şərti, `hesabat/Qəbul meyarları - Suvarma və Göllər (yeni model) - 2026-10-19.md`) → PASS olsa bölmə ☑ (S9 GlobalGAP — sahibə bir sual: v1 / v2).
4. ☑ (26.10·10: cavablar tətbiq olundu; T7 20.10-da qərarlaşıb; Task 22 → SONA, sahib: «ətraflı soruşarsan») **Kiçik qərar sualları bir ask_user formunda:** T7 (yığımsız sort xərci meyvə mayasında?) · Task 22 zay (4 sual) · <44px köhnə toolbar/filtr/ikon düymələri · S9 → cavaba görə kod.
5. ☑ (26.10·10) **MOBİL ×4 batch rebuild** (19.10-dan bəri heç nə `mobil/`-də yoxdur) — reqressiyadan SONRA (səhv mobilə köçməsin).
6. ☐ **Shoomla Demo** kanonikdən yenidən qurulması — yalnız sahib post seriyası deyəndə.
**Sahibin əl işləri:** real bağlara maaş başlanğıc ayı (Reyestr → Tənzimləmələr → Əmək & Ödəniş, bir dəfə, dəyişmir) · telefona `mobil/agri-mobil-telefon.html` (5-dən sonra) · QA-Aygün Sentyabr 250 ₼ (test qalığı).
**★ Tamamlanma şərti:** 1) Göllər ☑ (26.10·10) · 2) Aqronom — gözləyir. **Sahib 26.10: «aqronom barədə heç nə soruşma — məlumat gələndə özüm verəcəm»** → Aqronom sualı/forması VERİLMİR, sahib məlumatı gətirənə qədər toxunulmur.
**Sona qalan:** Task 22 zay — sahibə ətraflı sual forması (4 sual + alt suallar).
**Gözləyir (sahib):** ★ Aqronom məlumatı (02.10 qaralama A ilə tutuşdurulacaq) — layihə bunsuz BİTMİR.
**26.10 görüldü ([[log]] 26.10·1–6):** maaş avto-hazırlanır + təsdiq · bu ayın məbləği əl ilə (kart dəyişmir, səbəb məcburi) · maaş pəncərəsi 1a kompakt (ayrıca təsdiq pəncərəsi silindi — tək yol) · hesablanmış ayda qeyd məbləği · əvvəlki ay qalığı + Ödə · bitməmiş ay amber+səbəb · regressiya (`//` şərh açarları yudu) düzəldi · maaş qeydində ay (Təsvir) + Bu gün «N ay maaş». Sahib: iyul maaşlarını (MS-111/112) özü yazıb — toxunulmur.

## ▶ (köhnə) 26.10 səhər: ☑ maaş avto-hazırlanır + təsdiq, Kassa Bu gün-də maaş sətri (26.10·1 — sahib hər bağa başlanğıc ayını yazmalıdır; ay ortası — əl ilə məbləğ + səbəb ☑ 26.10·2; avto-proporsional lazım deyil — sahib) · ☑ F paketi (25.10·8: QS-034/062/064 səhifələndi; QS-014 həddən aşağı — toxunulmadı) · ☑ QS-040 tabel siqnalı (25.10·9) · ☑ QS-045/049 canlı yazı PASS (25.10·10; tapıntı ☑ 25.10·11: cəm sətrində «avansdan: X» ayrıca)ı testi · MOBİL ×4 batch rebuild · Regression Checklist-ə 25.10 bəndləri · ★ Aqronom/Göllər qəbul meyarları (+QS-038/042).

## ▶ 25.10 — DÜZƏLİŞ NƏTİCƏSİ ([[log]] 25.10·1): ☑ QS-066/067/068 · ☑ QS-069 · ☑ QS-070 · ◐ QS-071 (qalıb: kəsr cərgə — sahib qərarı) · ☑ QS-072 qərar: briqada adına qalır. **25.10·2:** ☑ QS-071 kəsr cərgə (sərt blok) · ☑ QS-037.
**§2 düzəliş sırası (25.10, sahib: «sən de»):** A ☑ → **B ☑ (25.10·3; QS-045/049 canlı yazı testi mərhələ sonunda) pul UI defoltları: QS-045 (avansda «indi ödənilən») · QS-049 (baxım hədəfi silinir) · QS-061 (kilid yalançı say) · QS-023 (qəbul edən/ödəyən tərs) · QS-025 (köçürmədə defolt bağ)** → C ☑ (25.10·4) QS-054 → 056 → 060 → D ☑ (25.10·5 + tabel 25.10·9) QS-040 → E ☑ (25.10·6; QS-005 ☑ variant a (25.10·7), QS-017 v2, QS-038/042 qəbul meyarlarına) → **F ☑ (25.10·8)** miqyas E 15 sahib sualı bir formada → F miqyas (QS-014/034/062/064). Səbəb: əvvəl pulu xəbərsiz dəyişənlər, sonra zəncir, sonda hələ yavaşlıq yaratmayan miqyas.

## ▶ (köhnə) 23.10 — DÜZƏLİŞ SESSİYASI (sahib 21.10·31: «düzəlişə sabah yox, birisi gün baxacağıq»)
**QA-DƏQİQ yekunu (21.10·29–30, [[log]]):** addım 1 (adla bağlanma skanı) ✓ · addım 2 (tərkib invariantı) ✓ · addım 3 (vizual baxış) ✓. Kod dəyişməyib, yaddaşa yazı yoxdur. Təfsilat: `hesabat/QA-SEZON - tapıntılar.md` · gediş: `hesabat/QA-SEZON - gediş.md`.
**Açıq tapıntılar (sahib qərarı gözlənilir — Backlog-a keçid yalnız sahib «bəli» deyəndə):**
- **QS-066 YÜKSƏK** — cərgə detalında başqa bağın materialları (10556, `loc` adla bağlanır).
- **QS-067 YÜKSƏK** — Parsinka basdırma planı başqa bağın parsinkası qədər azalır (7689): Alma 2-ci 860 (olmalı 1 360) · 3-cü 1 500 (1 900) · 4-cü 908 (980).
- **QS-068 YÜKSƏK** — Ziyan → material «sahədən» siyahısında f1 partiyası (13531).
- **QS-069 orta (gizli)** — iş detalı «işə görə» kvartalı adla tapır (14948); hazırda ekran düzgün.
- **QS-070 aşağı** — mənfi «Olacaq pul» yaşıl kartda.
- **QS-071 aşağı** — rəqəm formatı: «13100 kq», «4.7 cərgə» (kəsr cərgə qəbul olunur), «×0.3».
- **QS-072 orta / sual** — «hər işçiyə» rejimində borc briqada adına tək qeyd (MS-082) → sahibə sual: hər işçinin öz adına?
- Rədd: 12929 (bağsız iş 0) · «Sil» üst-üstə düşməsi (render artefaktı).
**Təklif olunan sıra:** ① QS-066/067/068 bir ortaq köməkçi ilə (`_matInKv(m,kvId)`: əvvəl `kvId`, `loc` yalnız `kvId`-siz köhnə qeyddə + `matFarmOf(m)===kv.farm`) — səbəb: eyni kök, ayrı yamaq 4-cü yeri buraxar · ② QS-069 (`kv.farm===e.farm`) · ③ QS-072 sahib cavabından sonra · ④ QS-070/071. Hər düzəlişdən sonra QA-DƏQİQ tərkib skripti təkrar (gediş faylı, 21.10·29).
**Əvvəlki açıq siyahı:** yekun hesabat §2 (QS-001…065) — sahib düzəliş sırasını seçir.

## ▶ 21.10+ — BURADAN BAŞLA (sahib 21.10: «bütün dəyişiklikləri wiki-yə yaz, yeni sessiyada davam elə»)
**20.10–21.10 yekunu ([[log]] 20.10·1 → 21.10·1):**
- Reqressiya №2 PASS (N4 · Suvarma gecikmə/ləğv · Ziyan · N1 · N3) → T1–T8 tapıntıları DÜZƏLDİ (20.10·2–6): mobil fakt xanası · jurnal/detal «İşə görə» məbləği · detalda tam KİM bloku (tapşırıq verən · məsul · icra edən · hər ödəniş ayrıca: kimə / kim ödədi / borc) · «davam etdir» mətni silindi · fakt 0 qaydası (iş görülməyibsə pulsuz, görülübsə haqq məcburi) · T7 qalır (sahib).
- Suvarma: süzgəc (axtarış · bağ · tarix) Qrafik + Jurnalda · Aktiv/Bitmiş/Hamısı · bitmişdə **Təkrarla / Sil** (arxiv, jurnal qalır) · Göllər eni = digər tablar (20.10·8).
- Sahə işləri 14 variant klik turu (20.10·9) → F1–F14 DÜZƏLDİ (20.10·10): vergüllü onluq xanalar (13) · fertiqasiyada yalnız gübrə/dərman · boş aylıq sətir · aylığa keçəndə ad qalır · düymə rəngi · toast mətnləri · tabeldə artıq adam-gün amber · «Ləğv et» qaralamanı silir.
- 21.10·1: «Ləğv et» sonrası çökmə (`opForm:null`) düzəldi · **74 modalda fona klik artıq bağlamır** (yalnız × / Bağla / Ləğv et).

**☑ 21.10·3 — aşağıdakı test datası SİLİNDİ (370 932 bayt, audit 1 413). ▶ QA-SEZON: M1 ✓ · **M2 Əkin ✓ (21.10·15)** · **M3 ✓ (21.10·18: + alış, transfer, material silmə, yanacaq, baxım, Məsrəf bölgüsü, kassa sayımı, ziyan; QS-039…051)** · **M4 Yığım ✓ (21.10·20; QS-052…055, QS-053 YÜKSƏK — ikiqat tamamlama, ☑ 21.10·21 bağlandı)** · **M5 Satış ✓ (21.10·22; QS-056…059; ☑ QS-057 21.10·23)** · **M6 Sezon bağlanışı ✓ (21.10·24; QS-060…063)** · **M7 Rol turu ✓ (21.10·25; QS-064, QS-065)** · **M8 Yekun ✓ (21.10·26) — QA-SEZON BİTDİ**, yekun: `hesabat/QA-SEZON - yekun hesabat.md`; ▶ **QA-DƏQİQ növbəti (sahib 21.10·28: sinif skanı + tərkib invariantı + skrinşotlu baxış)**, sonra düzəlişlər sahib sıra seçəndən sonra (sahib 21.10: «hələ düzəliş yox»). (köhnə qeyd:) M1 YARIMÇIQ (21.10·6: icarə · maliyyə kat. · kassa icazələri · istifadəçilər/rollar · ilkin sərmayə · ilkin anbar 32 material/55 partiya ✓; tapıntı QS-032-yə qədər) — **⚠ 21.10·7: M1.9 datası itdi (köhnə səhifə yazısı) → çox-tab qoruyucusu əlavə edildi; M1.9 JS-skriptlə YENİDƏN qurulur** → ☑ 21.10·8 yığcam təkrar (12 material/16 ssenari, kassa 22 715 · anbar 13 721 · verəcək 10 760 ✓) → ☑ 21.10·9 tara ilkin qalıq (4 növ, 1 550 ədəd) — davam (növbəti: sürücü↔texnika → pillə 25/40 → mobil tur): `hesabat/QA-SEZON - gediş.md` → «QALIR (M1)»; sahib «QA-SEZON davam et» deyir.**
**(köhnə) ⚠ TEST DATASI YADDAŞDADIR — sahib «sil» deyəndə silinir (real dataya toxunmadan):**
1. Demo suvarma — bağ «Demo — Böyük Bağ (50 kv)» `ufqa50`: 50 kvartal `qa50k*`, 2 göl `qa50g*`, 50 qrafik `qa50p*`, 693 jurnal `qa50l*` ([[log]] 20.10·7).
2. Sahə işləri — Sİ-075…Sİ-090 (`qaSeed:1`, id `qaV*`), 12 MS qeydi (`qaSeed:1`), davamiyyət `qaAtt20` ([[log]] 20.10·11). Audit yazılmayıb, anbar azalmayıb, «verildi» qeydləri kassanı azaldır.

**Növbəti (sıra):**
1. Sahib test datasına baxır → «sil» → prefikslə süzüb sil, audit sayını yoxla.
2. 20.10·10 düzəlişlərinin klik turu (vergül hər 13 xanada · fertiqasiya material siyahısı · F1/F2 · tabel amber) + fon kliki bir neçə modalda.
3. Sahibdən cavab: detal (baxış) pəncərələri fon kliki ilə bağlansın, yoxsa hamısı bağlı qalsın?
4. Regression Checklist-ə 19.10–21.10 bəndləri · N2 İlkin sərmayə turu (qalıb).
5. MOBİL ×4 rebuild (19.10–21.10 dəyişiklikləri `mobil/`-də yoxdur).
6. ★ Aqronom qəbul meyarları — sahibdən.

## ▶ 20.10 — Reqressiya №2 nəticəsi ([[log]] 20.10·1)
PASS: N4 · Suvarma gecikmə/ləğv · Ziyan 14 gün · N1 · N3 · mobil Suvarma. Bərpa bayt-dəqiq.
**Sahib qərarı gözləyir (T1–T8):** T1 mobil fakt xanası 31 px (kritik) · T2 səhər formunda çoxlu cərgə aralığı · T3 jurnalda işə görə «0 ₼» · T4 boz-amma-aktiv düymə · T5 bölgü 0 ilə tamamlama · T6 40 px düymələr · T7 yığımsız sort xərci meyvə mayasında · T8 vergüllü saat. Qalan tur: N2.

## ▶ 20.10 — BURADAN BAŞLA (sahib 19.10 axşam: «dəyişiklikləri wiki-yə yaz, sabah davam edək»)
**19.10 yekunu ([[log]] 19.10·17–45):** yeni paket N1–N5 KODDA ☑ — Texnika (kart redizayn: 4 KPI + tablar, iş tarixçəsi, baxım bloku yalnız «növbəti > cari motor-saat», L/saat bug fix) · İlkin sərmayə tək rəqəm + Ümumi məsrəf Məsrəfə (il seçimi) · Meyvə mayası əsas (blend qərarı dəyişdi) + Diqqət bloku yığcam · İşə görə ödəniş (₼/ağac ↔ cərgə çevrilməsi, dəqiq/təxmini, ağac sayı əl ilə, qiymət Tamamlamada yalnız oxunur) + Məsul şəxs (+ Ziyanda son 14 gün) · **Suvarma & Göllər** modulu (qrafik/jurnal/göllər, suvarma modulda yazılır, Sahə işlərində «Suvarma» yoxdur, fertiqasiya Sahə işində saat məcburi, ikiqat yazı amber, səbəbli ləğv, m³ hər yerdən çıxdı). Suvarma qəbul meyarları TƏSDİQLƏNDİ. Reqressiya №1: Suvarma turu PASS, bərpa bayt-dəqiq (365 728).
**Növbəti (sıra):**
1. Reqressiya davamı (snapshot → test → bayt-dəqiq bərpa → dərhal reload): Suvarma «Gecikib» (keçmiş başlanğıclı qrafik) + ləğvli sətir görünüşü + ≤480px · **N4 İşə görə Tamamla (pul yaradır — ən riskli)** · N1 Texnika · N2 İlkin sərmayə · N3 Maya · Ziyan son 14 gün (verifier şübhəsi — real kliklə).
2. Regression Checklist-ə 19.10 bəndləri.
3. MOBİL ×4 rebuild (19.10 dəyişikliklərinin heç biri `mobil/`-də yoxdur).
4. ★ Aqronom qəbul meyarları — sahibdən (02.10 qaralama A bölməsi).
5. Açıq suallar: GlobalGAP (S9) · kvartal səhifəsində «Bu sezon su» köhnə göl qeydlərindən oxuyur — Jurnal saatı ilə tutuşdurulmalı · «hər işçiyə ayrıca»da şəxs-şəxs borc (v2?) · klapan modeli (v2, Backlog №6).

## ★ TAMAMLANMA ŞƏRTLƏRİ — status 19.10
- **Göllər → «Suvarma & Göllər»: QƏBUL MEYARLARI TƏSDİQLƏNDİ (sahib 19.10)** — `hesabat/Qəbul meyarları - Suvarma və Göllər (yeni model) - 2026-10-19.md`: S1–S8 məcburi ☑ (hamısı kodda) + səbəbli ləğv v1 ☑ (19.10·44) + yekun klik turu (7 addım) qəbul şərtidir. GlobalGAP su qatı (S9): sahib «bilmirəm hələ» → şərti, açıq. **Bölmə «tam» sayılması üçün qalan: yekun klik turu PASS (reqressiyada).**
- **Aqronom: qəbul meyarları hələ təsdiqlənməyib** (qaralama 02.10 A bölməsi) — sahibdən.

## ▶ 19.10 axşam — YENİ PAKET (sahib təsdiqi «hər şey uyğundur, başla»; hamısı v1; sıra: kiçiklər əvvəl)
1. ☐ **N1 Texnika iş tarixçəsi** — detalda Sİ siyahısı: tarix · Sİ-№ · iş · kvartal · saat · litr · sürücü; dövr süzgəci + cəmlər; 20-lik səhifə. Yeni data yox.
2. ☐ **N2 Tarixi sərmayə** — «Yeni sərmayə»də «Köhnə qeyd — pul hərəkəti yoxdur»: kassa/blok yox, mayaya girmir, sərmayə cəmində; tarix+qeyd məcburi, audit.
3. ☐ **N3 Meyvə mayası ƏSAS** (hər bağ ayrıca), sortlar açılan detal; sort ortadan ±20% fərqlidirsə amber nişan. ⚠ 08.07 «blend yoxdur» qərarı LƏĞV → Decisions.
4. ☐ **N4 İşə görə ödəniş + Məsul şəxs** — iş növündə ₼/vahid (avto, dəyişilə bilər); iş qeydində rejim Günəmuzd | İşə görə (qarışıq YOX); miqdar hər işçiyə və ya briqadaya (bərabər bölgü). «Məsul şəxs» məcburi, defolt = yazan. Ziyan qeydində həmin kvartalın son 14 gün işləri + məsulları.
5. ◐ **N5 Suvarma & Göllər modulu** (★ tamamlanma şərti) — KOD 19.10 ([[log]] 19.10·38–41): suvarma modulun özündə yazılır (`userIrrLog`), Sahə işlərində «Suvarma» iş növü yoxdur, əmək haqqı yoxdur (klapan). QALIR: B1–B11 meyarlarının yenidən yazılması + sahib təsdiqi; reqressiya.
**Status 19.10:** N1–N4 kodda ☑ (klik turları log-da); reqressiya N5-dən sonra (sahib).
6. ☐ **[v2 — sahib 19.10] Suvarma klapan üzrə:** qrafik kvartala yox KLAPANA bağlansın (bir klapan = kvartalın hissəsi və ya bir neçə kvartal); xəbərdarlıq «Klapan 3-ü aç». Klapan reyestri + klapan→kvartal/cərgə xəritəsi lazımdır.

## ▶ 20.10+ — BURADAN BAŞLA (sahib 19.10: «bütün dəyişiklikləri wiki-yə yaz, yeni sessiyada davam edək»)
**19.10 yekunu ([[log]] 19.10·1–15):** v1 kod işləri ☐ 1–14 HAMISI ☑ · canlı klik turları PASS · Operator CSV sızması bağlandı · removeChild fix · kassa sayımı · torpaq sahibi AYRI TİP · çiləmə jurnalı · gözlənilən gəlir · kvartal tarixçəsi · forma qaydası (tel / mənfi yox / qeyd limitsiz) · MOBİL ×4 (son: 2 314 798 bayt). Real data: sahib KS-018 sayımı yazıb; «dsfersefewdfw» Təchizatçı → Torpaq sahibi (miqrasiya, audit «Sistem»). Qalan bütün testlər snapshot → bayt-dəqiq bərpa.
**Növbəti (təklif sırası):**
1. ★ **Tamamlanma şərti** — Göllər + Aqronom «tam forma» qəbul meyarları sahiblə yazılı razılaşdırılır (qaralama: `hesabat/Qəbul meyarları QARALAMA…`). Bunsuz layihə bitmiş sayılmır.
2. **Perf borcu (sahib 19.10: «hələlik ehtiyac yoxdur»)** — Bağlar & Torpaq kvartal səhifəsi klik ~150 ms. Səhifələmə və qruplaşdırma sahib tərəfindən RƏDD edildi (tozlandırıcılar qrupu pozur). Qalan variant: cərgə sətrini 8 → 4 elementə sadələşdirmək (görünüş eyni). Sahib istəyəndə.
3. Sahibin əl işləri: `mobil/agri-mobil-telefon.html` telefona köçür · `__snapB0610` brauzer açarını sil.
4. Layihə sonunda (sahibin əmri ilə): 🖥/📱 düyməsini sil.

## ▶ (köhnə) 19.10 — İCRA (sahib 19.10: «canlı kliki özün keç, qalanını tövsiyə etdiyin kimi et»)
**19.10 görüldü ([[log]] 19.10·1–4):** 0 ☑ canlı klik PASS (+2 UX fix) · pul maskası ☑ (Operator CSV sızması bağlandı) · removeChild ☑ (dinamik oxlar SVG; stres 65 klik, xəta 0) · ☐ 8 ☑ kassa sayımı.
**v1 kod işləri ☐ 1–14 HAMISI ☑ (19.10).** MOBİL ×4 ☑ (19.10·11) → sahib telefona köçürür. **19.10·12–13 ☑:** kvartal səhifəsi perf (cərgə səhifələmə) · forma qaydası audit · Regression #218–235. MOBİL ×4 ☑ (perf fix daxil, 2 316 470 bayt). **Növbəti:** ★ Tamamlanma şərti: Göllər + Aqronom qəbul meyarları (sahibdən). → Regression Checklist-ə 18–19.10 turları.

## ▶ (köhnə) 19.10 — BURADAN BAŞLA (sahib 18.10: «bütün dəyişiklikləri wiki-yə yaz, sabah davam edərik»)
**18.10 yekunu:** sual forması + yoxlama sessiyası + kod ☐ 1–7l, 13, 14 ☑ (ətraflı: [[log]] 18.10·1–26, [[Decisions]] 18.10). Real datada yalnız 1 qərar dəyişikliyi: Operator · Maliyyə → görmür (audit «Sistem»). Qalan testlər snapshot → bayt-dəqiq bərpa.
**Ardıcıllıq:**
0. Verifier nəticəsi (əkmə silmə bloku + itki ləğvi pəncərəsi — canlı kliklə yoxlanmayıb) → lazım olsa fix.
1. ☐ 8 Kassa sayımı → ☐ 9 Torpaq sahibləri → ☐ 11 Gözlənilən gəlir → ☐ 10 Kvartal tarixçəsi → ☐ 12 Çiləmə jurnalı ixracı.
2. Açıq zəif nöqtələr (aşağıda «ZƏIF NÖQTƏLƏR»): əkmələrdə `removeChild` çöküşü reproduksiyası · pul maskası qalıq yerləri (transfer dəyəri, Texnika alış qiyməti, material detalı).
3. MƏRHƏLƏ SONU: MOBİL ×4 rebuild (18.10 dəyişikliklərinin heç biri `mobil/`-də YOXDUR) → sahib telefona köçürür.
4. Wiki: Backend Handoff-a 18.10 sxem əlavələri yazıldı (§1d); Regression Checklist-ə 18.10 klik turları əlavə edilməlidir.

## ▶ 18.10 — sual forması CAVABLANDI ([[Decisions]] 18.10) · növbəti: bənd 2 (test sessiyası)
**v1 kod işləri (sahib 18.10), ☐ 1–7-dən sonra:**
8. ☑ (19.10·4) Kassa sayımı: fiziki pul ↔ sistem, fərq məcburi səbəblə, mayaya girmir. Kim: Sahib + Maliyyə «tam» rol; fərq qalığı düzəldir («sayım» KS qeydi).
9. ☑ (19.10·6) Torpaq sahibləri — Reyestr → Tərəflər → «Torpaq sahibləri» — 19.10·8: AYRI TİP (sahib); ad bağda tək tərəfə məxsus; kvartal formasında seçim; köhnə mətn toxunulmaz.
10. ☑ (19.10·10) Kvartalın tam tarixçəsi (bir zaman xətti; DOM ≤1 500 — səhifələnir).
11. ☑ (19.10·9) Gözlənilən qiymət → gözlənilən gəlir (Maya proqnozu).
12. ☑ (19.10·7) Çiləmə sertifikasiya jurnalı ixracı (CSV) — struktur hazır, PHI/REI data kataloqdan.
13. ☑ (18.10·24) Operator pul maskası: Maliyyə gizli, yalnız günəmuzd haqqı · Tənzimləmələr yalnız Sahib · Aqronom PHI/doza/norma-altı xəbərdarlıqlarını görür.
14. ☑ (18.10·25–26) Yığımı/iş qeydi olan əkmə silinmir (blok + arxiv yolu) · ağac itkisi LƏV (səbəb məcburi + audit) · icarə: «Müqavilə sahəsi (ha)», illik ≈ haqq × müqavilə ha, fərq >2% amber · «Aylıq» ödəniş seçimdən çıxdı (köhnə dəyər görünür); «Subicarə» sənəd tiplərində onsuz da yox idi (yalnız demo seed). Köhnə: → yalnız arxiv · ağac itkisinin ləğvi (səbəb + audit) · icarə haqqı müqavilə ha-sı ilə + sistem sahəsi fərqlənəndə kartda amber məlumat (blok yox; sahib 18.10) · «Aylıq» ödəniş və «Subicarə» siyahıdan çıxır.
**İcra sırası (sahib təsdiqi 18.10):** 1–7 → 13–14 → 8 → 9 → 11 → 10 → 12. Səbəb: kiçik/az riskli işlər əvvəl, reqressiya asan tutulur. 12 (çiləmə jurnalı) real preparat datası olmadan boş sütunlu çıxar — data sahibdən.
**v2 siyahısı:** büdcə · ümidsiz borc · FEFO · çox vahid · icarə xatırlatması · hava · fenologiya · bağ xəritəsi. **Rədd:** WhatsApp · verəcəyin yaşı · aylıq anbar sayımı.

## ▶ (köhnə) 18.10 İLK İŞ (sahib 17.10): sahib suallarını cavablandırmaq
1. ☑ **Sualları sahibə ver** (12 sual, default-larla): `hesabat/Backend vault analizi - SAHİB SUALLARI (18.10 ilk iş).md` — formanı oradan yenidən qur (ask_user), cavabları Decisions + Backlog-a yaz.
2. **Test sessiyası (real kliklə, snapshot → bərpa):** Hissə 2-nin 14 «yoxlanmalı» bəndi + FIFO sırası (alış tarixi vs yazılış sırası) · sahə işləri CSV-də köhnə «Fərq» sütunu · kataloqda i/ı/İ/I dublikatı («QOZ-FINDIQ» = «Qoz-fındıq»?) · material silmə: tingi canlı əkmədədirsə blok? · «Bütün bağlar»da bağlararası borcların net-0-ı (Olacaq pul şişirmi?).
3. **Kod:** aşağıdakı ☐ 1–7 + sahibin v1 seçimləri; sonra MOBİL ×4.
4. **Wiki-yə yazılmalı qaydalar (cavabdan asılı deyil):** unikallıq qaydaları (vahid/məhsul/iş növü/maliyyə kat./günəmuzd — bağda ad; sort — məhsulda; tərəf — bağ+tip; işçi — ad+soyad; i/ı/İ/I bir hərf) · FIFO = alış tarixi · «SRS tərəfi qalanlar» siyahısının hər bəndi üçün var/yox/v2 (Hissə 6 §1) · prototipin rəqiblərdən üstünlükləri (marketinq səhifəsi təklifi, Hissə 5 §3).
Bütün analiz: `hesabat/Backend vault analizi - Hissə 1 · 2 · 2b · 2c · 5 · 6 - 2026-10-17.md`. Mənbə vault: `uploads/agri/` (toxunulmur).

## ▶ 17.10 — Backend vault analizi (hissə-hissə, sahib: b — ziddiyyətlər sonda bir formada)
Hesabatlar: `hesabat/Backend vault analizi - Hissə 1|2|2b|2c|5|6 …`. Kanon = prototip + bu wiki; backend sonra bu wiki-yə uyğunlaşır.
**Kod işləri (sahib təsdiqi 17.10, hələ başlanmayıb — analiz bitəndən sonra):**
1. ☑ (18.10·6) Dövr kilidi bağ-bağ (`cfgLockDate` → bağ üzrə) + «hamısına eyni» düyməsi + kilid qoyanda açıq işlərin sayı (gözləyən plan, təsdiqsiz davamiyyət, qiymətsiz partiya).
2. ☑ (18.10·6) Norma / doza faizi bağ-bağ (`cfgNormPct`, `cfgDozaPct` → bağ üzrə).
3. ☑ (18.10·7) Avans maaşdan avtomatik çıxılır.
4. ☑ (18.10·7) İşçinin işdən çıxma tarixi; həmin ay maaş siyahısında qalır.
5. ☑ (18.10·11) Tamamlanmış işi olan iş növünün vahidi dəyişmir (sərt blok — məntiq bütövlüyü).
6. ☑ (18.10·11) REI (sahəyə çıxış) xəbərdarlığı plan yazılanda da (amber).
7. ☑ (18.10·13) PHI satışda — sahib 18.10: «blokdansa xəbərdarlıq» → ixrac və daxili satışda AMBER + məcburi səbəb (ixracda MRL mətni); sort+sezon səviyyəsi (variant a); alış lotundan satış yoxlanmır. Köhnə mətn: ixrac satışında blok, daxili satışda amber (`phi_mode`).
7a. ☑ (18.10·6) Kilidli tarixli GÖZLƏYƏN işin ləğvinə icazə (pula toxunmur; tamamlanmış iş bloklu qalır) — sahib 18.10 (A3).
7b. ☑ (18.10·15) «Toplu qiymət ver» dövr kilidini yoxlasın — bağlı dövrün sərfinə qiymət yazılmır (sərt blok) — sahib 18.10 (A4).
7c. ☑ (18.10·15) Material FIFO alış tarixi ilə (indi yazılış sırası) — sahib 18.10.
7d. ☑ (18.10·16) Dublikat yoxlaması `_nrmNm` ilə bütün kataloqlarda (i/ı/İ/I, ə/e bir hərf) + CSV-dən boş «Fərq» sütunu çıxır — sahib 18.10.
7e. ☑ (18.10·17) Tamamlamada günəmuzd + sürücü haqqı PLANIN GÜNÜ ilə yazılır (indi `_todayIso()`, ~14166/14175); kilid həmin tarixə görə — sahib 18.10 (A16).
7f. ☑ (18.10·18) Sərt blok: silinmiş/deaktiv tərəfin balansını dəyişən sənədin ləğvi (A17) · yanacaq verilmiş gözləyən işin ləğvi — tamamlanmalıdır (A18) — sahib 18.10.
(A27: nağd satışda müştəri MƏCBURİ qalır — prototip qaydası, kod dəyişmir.)
7g. ☒ LƏV (18.10·22, sahib: «istisna halda həmyəlidən gələnlər həmin gün 30 ₼ işləyə bilər») — Operator tarifi dəyişir; kateqoriyadan fərq auditdə iz kimi yazılır. Köhnə: (18.10·19) Operator günəmuzd tarifini dəyişə bilmir — tarif kateqoriyadan, xana yalnız oxunur (A13, sahib 18.10).
7i. ☑ (18.10·20) Siqnal müddəti (sahib 18.10: «sən qərar ver»): **qeyd ÖMÜRLÜK** (iş qeydində qalır, silinmir; çiləmə jurnalı ixracına düşür ☐ 12) · **Xəbərdarlıqda:** norma altı = 7 gün pəncərə (indiki kimi) · doza kənarı = həmin sezon bağlanana qədər (və ya «Görüldü») · Sahə işləri süzgəcində «Norma altı / Doza kənarı» istənilən dövr üçün (sezon daxil). Sabahın A24 tövsiyəsi («eyni dövr») bununla ƏVƏZ OLUNDU.
7j. ☑ (18.10·21) Material silmə: qalıq >0 → SƏRT BLOK (ting/əkmə hissəsi ləğv: əkmə material adını saxlamır, ağac sayı əkmədən törəyir — ad silinməsi ağaclara toxunmur). Köhnə: anbar qalığı >0 və ya canlı əkmədə işlənirsə SƏRT BLOK; qalanı xəbərdarlıqla (sahib 18.10).
7k. ☑ (18.10·23) Bağlararası köçürmənin ləğvi yalnız hər iki bağ scope-da olan istifadəçiyə (A14, sahib 18.10).
7l. ☑ (18.10·23) Satışın sezonu: saxlama lotundan gedən satış → lotun yığım sezonu; lotsuz satış → tarixin sezonu (indiki kimi) (A10, sahib 18.10: a).
**Yoxlama sessiyası BAĞLANDI (18.10)** — `hesabat/Backend vault - yoxlama sessiyası - 2026-10-18.md`. Növbəti: kod 1–7l.
- **Forma qaydası (sahib 19.10, hər yeni formada):** telefon = tel + süzgəc · rəqəm = mənfi yox · qeyd limitsiz. Qalan formalarda (Maliyyə, iş qeydi) telefon/qeyd sahələri növbəti QA-da yoxlanmalıdır.
- ☐ (19.10·15) **Layihə sonunda (sahibin əmri ilə):** başlıqdakı 🖥/📱 görünüş düyməsini sil.
- ☐ (19.10·15) **Perf borcu:** Bağlar & Torpaq kvartal səhifəsi klik ~150 ms (DOM ~1 300, cərgə sətri 8 element × 84). Variantlar: sətri 4 elementə sadələşdirmək (tələb: görünüş eyni) · renderVals bölmələrə görə. Sahib qərarı.
**▶ ZƏIF NÖQTƏLƏR / NİT-LƏR — İZLƏNİR (sahib 18.10: «zəif nöqtələrin üzərindən atlamayaq»; hər task sonunda bura yazılır, bağlananda ☑):**
- ☑ (18.10·8) Kilid: yanacaq (çənin bağı), tara (f: yerləri), davamiyyət (attFarm), anbar transferi (hər iki bağ), import (aktiv bağ) — qeydin bağı ilə.
- ☑ (18.10·8) Aylıq işçi redaktəsində yalançı ad dəyişikliyi (audit «Elnur Məmmədov → Elnur» + `userRenames`-ə səhv sətir) — AE-yə tam ad ötürülür. **Real datada köhnə səhv sətirlər ola bilər** — yoxlanmalı (userRenames hal-hazırda 0 — təmiz).
- ☑ (18.10·8) Tənzimləmələr / Giriş & Rollar başlığında «Reyestr · 0 qeyd» → «Reyestr · Sistem».
- ☑ (18.10·9) İşdən çıxmış işçi Reyestr → İşçilər siyahısında: status yerində «İşdən çıxıb · tarix» (amber; gələcək tarixdə «İşdən çıxır · tarix»), sətir soluğ; detalda «İşdən çıxma tarixi · seçimlərdə görünmür». Sahib skrinşotu (Nərmin 17.10).
- ☑ (18.10·10) Giriş/çıxışda «Yadda saxlanıldı» — mənbə: giriş/çıxış auditi persistUser-dən toast-suz keçirdi → `_silent` bayrağı (yalnız `_sesAud` + logout).
- ☑ (18.10·10) Nöqtəli onluq: `mny()` və `qtyKgStr()` vergül ilə (16.10 qərarı), 15 `toFixed + ' ha' / ' ₼/kq'` yeri, ton (Satış xülasəsi, məhsuldarlıq). Yoxlama: 6,41 t · 1,14 ₼/kq · 1,20 ₼/kq · 21,3 ha ✓. Risk yoxlandı: `_pnum` vergülu oxuyur; 83 rəqəm inputundan heç biri mny/qtyKgStr-dən dolmur [Ehtimal — ad üst-üstə düşmələri əllə ayrıldı].
- ☑ (18.10·10) Kilid «açıq işlər»-də davamiyyət təsdiqi — BAĞLANDI, kod yox: prototipdə davamiyyətin təsdiq addımı yoxdur (yazılan dərhal qüvvədədir), sayılacaq «təsdiqsiz» qeyd mövcud deyil. Backend §41-də təsdiq varsa — Backend Handoff-a qeyd.
- ☑ (19.10·3) Əkmələr səhifəsində sətirə klikdə bir dəfə «Failed to execute removeChild» çöküşü (dar önizləmə, Sahib). Reload-dan sonra təkrarlanmadı. Ehtimal: lucide `<i>`→`<svg>` əvəzləməsi React DOM-u ilə münaqişə (26.09·10 Xərc-izahat fix-i ilə eyni sinif). Reproduksiya + fix lazımdır.
- ☑ (19.10·2 — Operator CSV sızması tapıldı və bağlandı; transfer/Texnika Operatora görünmür) Pul maskası (`canSeeMoney`) indi: Anbar kateqoriya kartları, partiya qiyməti, anbar dəyəri, Xəbərdarlıqların Maliyyə sətirləri və yanacaq itki dəyəri. Yoxlanmayan yerlər ola bilər: transfer pəncərəsində partiya dəyəri, Texnika kartında alış qiyməti, material detalı. Operator bunları açanda ₼ görünməməlidir — növbəti QA-da rol-rol yoxlanılmalıdır.
- ☑ (18.10·12) REI planda: gözləyən dərman işi Aqronom tövsiyəsindən (agId → AQ mats) sayılır — «20.10-da vurulması planlaşdırılıb (Sİ-№ · AQ-006) — 27.10-dən təhlükəsizdir». Tövsiyəsiz gözləyən işdə preparat bilinmir — sayılmır (qeyd). Eski mətn: (18.10·11) REI planda: yalnız TAMAMLANMIŞ dərman işləri sayılır. Eyni kvartala PLANLAŞDIRILMIŞ (gözləyən) dərman işi varsa (məs. 20.10 çiləmə + 21.10 budama planı) xəbərdarlıq çıxmır — gözləyən işdə preparat/miqdar hələ yazılmayıb. Həll yolu: Aqronom tövsiyəsindən (AQ-№, preparat) planı olan gözləyən işlərdə preparatı tövsiyədən götürmək. Sahib qərarı.
- ☑ (18.10·12) Vahid sahəsi tamamlanmış işi olan növdə əvvəlcədən kilidli + izah (amber, kilid ikonu); saxlamada sərt blok ikinci qapı kimi qalır. Eski mətn: (18.10·11) Vahid bloku: xəbərdarlıq yalnız «Yadda saxla» basılanda çıxır; formada vahid seçimi açıq görünür. Daha yaxşı: tamamlanmış işi olan növdə vahid sahəsi əvvəlcədən kilidli + izah. Kiçik UX.
7h. ☒ LƏVİ (sahib 18.10, ikinci cavab): indiki kimi qalır — Reyestr icazəsi (Tənzimləmələr + Rollar daxil) rol matrisi ilə, Sahib istədiyinə verir. Kod dəyişmir. Risk yoxlandı (kod ~9541–9554): rol matrisi, rol yaratma/silmə və istifadəçi redaktəsi yalnız `curRole==='Sahib'` — Reyestr icazəsi olan başqa rol özünə icazə verə bilmir ✓.
(A25: baxış rolu davamiyyət kartını GÖRÜR — prototip qaydası, kod dəyişmir.)
**Yoxlanmalı (14 bənd, real kliklə):** Hissə 2 hesabatında «yoxlanmalı» sütunu.

## ▶ (köhnə) 17.10 — QA v2 (Mərhələ 1–3) BİTDİ
Bütün Mərhələ 3 tapıntıları düzəldi (17.10·3, 4, 6). Açıq: Gəlir tabında nöqtəli onluq (nit) · kassa uzlaşdırması funksiyası (təklif, sahib qərarı) · `__snapB0610` (sahib qərarı) · ★ Tamamlanma şərti: Göllər + Aqronom «tam forma» meyarları sahibdən. Sahib: `mobil/agri-mobil-telefon.html` telefona.

## ▶ (köhnə) 17.10 — Mərhələ 3 BİTDİ (hissə 1 + 2)
Hesabatlar: `hesabat/QA v2 - Merhele 3 - hesabat (hissə 1|2) - 2026-10-17.md`. Hissə 1 bug-ları ☑ düzəldi (17.10·3–4). Hissə 2 fix sırası sahib qərarını gözləyir: CSV ↔ ekran · iş qeydinə çevir işçi default-u · telefon başlığı · Aqronom PHI/REI · nit-lər. Sonra MOBİL ×4. `__snapB0610` hələ yaddaşdadır (sahib qərarı).

## ▶ (köhnə) 17.10 — Mərhələ 3 hissə 1 bitdi
Hesabat: `hesabat/QA v2 - Merhele 3 - hesabat (hissə 1) - 2026-10-17.md`. Fix-lər sahib qərarından sonra (QA qaydası). Sahibə suallar: Mühasib → Maliyyə yalnız baxış qəsdəndirmi · Aqronom test istifadəçisi yaradılsınmı · reqressiya tam/daraldılmış · `__snapB0610` silinsinmi. Növbəti: hissə 2 (Mühasib ssenarisi Sahiblə, sezonu bağla, telefon görünüşü).

## ▶ (köhnə) NÖVBƏTİ SESSİYA (16.10+) — QA v2 davamı
Prompt: `hesabat/QA v2 - Merhele 1 - QA - 2026-10-15.md` (Mərhələ 2–3 ayrıca faylda). Gediş hesabatı: `hesabat/QA v2 - Merhele 1 - hesabat -gedis- - 2026-10-15.md` — davamı ORAYA yazılır. Kod hələ dəyişməyib (yalnız test).
**Test texnikası (işləyən):** snapshot `sessionStorage.__qa1510snap` + `__qa1510meta` (len/hash/audit) — localStorage-a yedək YAZILMIR. Köməkçilər `sessionStorage.__qaH3`-də (`eval` ilə: C/T/setV/pickN/DRB/snapS/diffS/newRecs/dump/reds/ambers/watch/OUT). Seçim siyahıları `[data-selbox]`; select/date dəyəri ekran şəklində köhnə görünür — DOM-dan oxu. Bərpa → `setTimeout(reload,50)` (birbaşa reload skripti dondurur). Sessiya sonu `__qa*` açarları silinir.

**Görülən (15.10, hissə 1a–1e):** smoke 12 ekran · Checklist #3 #4 #5 #6 #7 #8 #11 #12 #13a/c #15 #16(materialsız) #196 davamiyyət-qapısı PASS · #9 qismən · #26 #27 qismən.

**Tapılan bug-lar (sahib qərarı — düzəlişə hələ başlanmayıb):**
1. ☐ **#9 reqressiya — ümumi «Ödəniş al» min-tarix** ödənmiş köhnə nisyədən götürülür → ödəniş açıq borcdan əvvəlki tarixlə yazılır (~8628; gəlir sətrində `_debtAlloc[id]!=='full'` yoxdur). [Əminəm]
2. ☐ **«+ Yeni əkmə» və «Yeni iş qeydi» Quba Bağını açır**, aktiv bağı yox (`plantForm` ilkin `farm:'f1'` ~6575). [Əminəm; iş qeydi səbəbi Ehtimal]
3. ☐ **#92/#9 reqressiya — gəlir nisyəsində hədəfli «Ödəniş al» yoxdur**; nisyə pəncərəsində yalnız «Bağla» (~3122), mətn isə düyməni göstərir (~11797). Ehtimal: 07.10 «Nisyə — qeyd-qeyd» kartı çıxarılanda getdi. [Əminəm]
4. ☐ **Baxır rejimində rədd edilən yazıda «Yadda saxlanıldı»** (Operator → Toplu qiymət ver; yazı bloklanır + audit ✓). [Ehtimal]

**Risk / nit:** Audit jurnalı DOM 2 533 (>1 500; səhifə 100→50 təklifi) · telefon önizləməsində başlıq daşır (real mobil faylda yoxlanmalı) · Gəlir/Məsrəf/Sərmayə boz düyməyə klikdə izah yoxdur · davamiyyət «say» sahəsi number deyil · nisyə pəncərəsi ödənişdən sonra köhnə qalıq göstərir.

**Sahib sualları:** giriş «11 modul» (nav 12) və «2 bağ» (4 var) · Göllər rol matrisində yoxdur, Operator/Aqronom görür · Operatorda Maliyyə (matris icazəsi) — #26 mətni yenilənsin? · #27 axtarış görünür (rol filtrli) — mətn köhnəlib? · audit ekranı 1226 ↔ yaddaş 1220 · Alacaq «son ödəniş» etiketi.
**Geri götürülən:** 14.10 «modal düymələri 39 px» — yanlış (`pointer:coarse` qaydası var).

**Sahib qaydası (16.10):** QA zamanı YALNIZ test — heç nə düzəldilmir. Bug-lar və suallar test bitəndən sonra yekun hesabatda; fix sonra, hər fix-dən sonra reqressiya yoxlaması.
**16.10 hissə 1f:** Checklist qalanı icra olundu (#19 qismən) — 2 yeni bug (Reyestr mobil cədvəl kəsilir · iş qeydində kvartal başqa bağdan), 1 risk, 2 nit, 3 sual → gediş hesabatı. Test texnikası: gizli tabda `setTimeout` donur → MessageChannel gözləməsi.

**16.10 fix:** B1–B10 düzəldildi və yoxlandı. **16.10 (2):** sahibin 12 sual cavabı + R1–R10 tətbiq olundu (Decisions 16.10, Checklist #203–#217). MOBİL ×4 ✓ (16.10·8). **▶ 17.10 BURADAN:** kompüterdən gir (data orada) → Mərhələ 3 (İstifadəçi). **Növbəti:** Mərhələ 2 (Dizayner) — sahib təsdiqi ilə · Göllər/Aqronom «tam forma» meyarları (sahib məlumatı).

**16.10 hissə 1g + YEKUN:** Mərhələ 1 bitdi → `hesabat/QA v2 - Merhele 1 - YEKUN hesabat - 2026-10-16.md` (10 bug + həll yolu, 8 risk, 12 sual, fix sırası). Növbəti: sahib sualları cavablayır → fix-lər (hər birində reqressiya) → Mərhələ 2.

**QALAN (sıra ilə):**
1. ~~Mərhələ 1 Checklist qalanı~~ ✓ 16.10 (1f). ~~0.2 cədvəli + rollar~~ ✓ 16.10 (1g). ~~Yekun hesabat~~ ✓.
2. Mərhələ 1 — 0.2 cədvəli: 30.09–11.10 işləri (örtüyü yoxdur), B–J bölmələri; bug sinifləri 1–18; variant matrisi; rollar (Mühasib, Briqadir).
3. Mərhələ 1 yekun hesabatı → sahib təsdiqi → bug düzəlişləri (yuxarıdakı 1–4) + klik tur.
4. Mərhələ 2 (Dizayner) → Mərhələ 3 (İstifadəçi) — hər biri ayrıca prompt faylı ilə, təsdiqdən sonra.

## ▶ (köhnə) NÖVBƏTİ SESSİYA (13.10 qeydi)
Sahib təsdiqi: demo saxlanılır, iş kanonik `agri FMS.dc.html`-də davam edir ([[Decisions]] 13.10). Sıra (tövsiyə, sahib təsdiqi gözlənilir):
1. ☑ **Ödəniş günləri — klik tur 8/9 PASS (14.10·1)** — ~~tapıntı: mobil modal düymələri 39 px~~ YANLIŞ (15.10): `pointer:coarse` qaydası düymələri ≥44 edir, ölçü masaüstü siçanı ilə alınmışdı. ~~klik turu real kliklə~~ (11.10 düzəlişi; tur: Reyestr → İşçilər → Yeni → Aylıq maaşlı → «156-965» → «15-96» + xəta; «1-8» → OK; «1-9» → «ən çox 1 həftə»).
2. ☐ **3 canlı test** (08.10 sahib): (a) yağış tipli kvartalda dərmandan sonra suvarma → «SUVARMA XƏBƏRDARLIĞI» + səbəb; (b) texnikalı iş = maşınla, texnikasız = əl işi sahəyə çıxış müddəti; (c) ≤480px sort siyahısı + fertiqasiya işarəsi (daşma yox, ≥44px). Snapshot → test → bərpa → reload → snapshot sil.
3. ⏸ **Task 22 zay** — sahibdən 4 cavab: satılır/atılır · sort/kvartal bilinirmi · nə vaxt ayrılır · normal il zay %.
4. ⏸ **Sahib qərarları:** loqo 1c kanonikə qoşulsunmu · «Shoomla» TM/domen yoxlaması · UX: köçürülən ağac «köçürülüb» (indi «−N itki»), jurnal «÷ N sətir» (indi «÷ N kvartal») · [[Tara]] səhifəsində «birdəfəlik ixrac tarası birbaşa mayaya» — Decisions-a yazılsın, ya silinsin.
5. ⏸ **Tamamlanma şərti** — Göllər + Aqronom qəbul meyarları (qaralama: `hesabat/Qəbul meyarları QARALAMA…`), son tarix qoyulması tövsiyə olunub.
6. ☐ Post seriyasından əvvəl: **Shoomla Demo-nu kanonikdən yenidən qur** (demo düzəlişlərini təkrar tətbiq et — [[log]] 11.10·4, 12.10·1).
Sahibin əl işləri: `mobil/agri-mobil-telefon.html` telefona · `__snapB0610` sil · etiketdə sahəyə çıxış gün/saat.

## ★ TAMAMLANMA ŞƏRTLƏRİ (sahib 24.09) — bunlar olmadan layihə BİTMİR
1. ◐ **Göllər bölməsi — tam forma.** ★ 02.10: v1 məcburi B1–B7 + B8 (hədd) KODDA ☑ (sahib: «cavab gəlməyib — tövsiyə ilə yaz, sonra düzəldərik»), klik tur 9/9 → `hesabat/Klik-tur Göllər v1 - 2026-10-02.dc.html`. Qalır: B9 su haqqı · B10 göl xərcləri · B11 GlobalGAP (sahib cavabı) · real göl datası (A1/A5) · qəbul meyarlarının sahib təsdiqi (qaralama: `hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md`). Köhnə status (25.09): sual sənədi sahibkara göndərilir — `hesabat/Sahibkara suallar - Göllər və Aqronom - 2026-09-25.md` (A1–A12) + Agromanager N7 §C + araşdırma [[Araşdırma - Aqronom və Göllər praktikası 2026-09-25]]. İndiki R1 CRUD ilkin versiyadır. Qəbul meyarları: ☐ sahiblə razılaşdırılmayıb.
2. ◐ **Aqronom bölməsi — tam forma.** (06.10·8: keçilməmiş 3 klik addımı fixture ilə PASS.) ★ 06.10: Hissə 1 KODDA ☑ (A1 strukturlu tövsiyə · A2 AQ-№ + iş qeydinə ID ilə + avto icra · A4 gecikmə), klik tur 8/8 — [[log]] 06.10·5. 06.10·6: Hissə 2 ☑ (A3 · A5 · A6 · A7 · A8) — v1 məcburi A1–A8 KODDA. Qalır: sahib/aqronom qəbulu · real preparatlar (13b) · hədəf adları (5) · PHI gün qaydası (7a/7b) · şərti A9–A12. Köhnə: İndiki: tövsiyə → iş qeydinə çevir → «Görülüb» + müşahidə lenti ([[Aqronomluq]], 07.07). Giriş materialı: `hesabat/Aqronom üçün suallar - 2026-07-13.md` (cavabsız). Status (25.09): suallar aqronoma (`hesabat/Aqronoma suallar - Aqronom bölməsi - 2026-09-25.md`, 12 sual, köhnə 3 daxil) + sahibkara (B1–B7) + Agromanager N7 §A–B, §D. Qəbul meyarları: ☐ sahiblə razılaşdırılmayıb.
> Qayda: yekun data sıfırlanması və «layihə bitdi» yalnız hər iki bənd ☑ olandan sonra.

## ▶ SAHİB QEYDLƏRİ — 29 TASK (30.09) · `hesabat/Sahib qeydləri - 29 task - 2026-09-30.md`
Sıra: P1 5 ☑ → 25 ☑ → 11 ☑ → 19 ☑ → 23 ☑ → 27 ☑ → 28 ☑ · 22 ⏸ (02.10 — sahib 4 sualı sahədə soruşacaq) · P2 14 ☑, 15 ☑, 29 ☑ · 4 ☑, 7 ☑ (artıq var), 8 ☑, 9 ☑, 10 ☑, 12 ☑, 13 ☑, 26 ☑ (06.10·8) — P2 BİTDİ · P3 24 ☑ 21 ☑ (07.10·1) · 16 ☑ (artıq ayrıca bölmə) · 17 ☑ (07.10·5, Variant A) · 1 ☑ (07.10·8, intensivlik bağlandı) — P3 BİTDİ · ☑ MOBİL ×4 (07.10·9) · P4 2 ☑ (izah) · 3 ☑ (izah) · 6 ☑ (07.10·11–12) · 18 ☑ (08.10·1 — fertiqasiya = Suvarma + material, iş qrupları) · 20 ☑ (08.10·6 — PHI + işçi girişi + suvarma, amber) · ☑ MOBİL ×4 (08.10·7) · ▶ QALIR: 22 ⏸ (sahədən 4 cavab). Hər taskdan əvvəl sahibə suallar.
- ☑ **Task 5 — kassa icazəsi** (30.09): şəxs × bağ × verir/qəbul, default yox, köçürmə yalnız sistem istifadəçisi. Sahib icazələri verməlidir.
- ☑ **Task 25 — dövr kilidi həvaləsi** (30.09): yalnız irəli · geri = Sahib + səbəb · Sahibə xəbərdarlıq. Klik tur 10/10 PASS.
- ☑ **Task 11 — ad dəyişikliyi xəritəsi** (30.09): köhnə qeydlər toxunulmaz, hesabat bir sətirdə. Klik tur 7/7.
- ☑ **Yan fix (30.09):** Audit jurnalı səhifələndi (donma) · çıxışda modallar bağlanır · İstifadəçilər cədvəlinin köhnə D-10 izah mətni yeniləndi.
- ☑ **Task 19 — kvartal arxivi** (01.10): qeydli kvartal → arxiv + səbəb · geri yalnız Sahib · hesabatda qalır. Klik tur 8/9 (9-cu bənd və qeyri-Sahib rolu canlı yoxlanmadı). Bağ (ferma) silmə UI-da yoxdur.
- ☑ **Task 23 — tara ilkin qalıq + amortizasiya** (01.10, sahib A): klik tur 7/8.
- ☑ **Task 27 — göndərməni bağlamaq** (01.10): donmuş kart, yalnız Sahib, açmada səbəb. Klik tur 8/9 (bağlı göndərməyə xərc bloku yalnız kodda yoxlandı).
- ☑ **Task 28 — 12 parsinka transferi** (01.10): yoxlama PASS, borc modeli artıq işləyir (TR-003: 84 ₼ Test borclu), kod dəyişmədi.
- ☑ **Göndərmələr ayrıca bölmə** (01.10): Maliyyə → «Göndərmələr» tabı · Açıq/Sonlandırılmış/Hamısı + sezon filtri · axtarış · 20/səhifə · 3 rəqəm kartı (boz izah silindi) · «Göndərməni sonlandır» pəncərənin sağ-aşağısında (lot kimi) · hər gəlirdə xatırlatma günü (defolt 30, kartda dəyişir).
- ☑ **Task 29** (artıq var) · ☑ **Task 14** (artıq var) · ☑ **Task 15** (2 boşluq düzəldi) — 01.10.
- ☑ **Material kateqoriyası kataloqdan** (01.10, sahib): Reyestr → Materiallar → Kateqoriya (+ Ting üçün bitki).
- ⏳ MOBİL ×4 rebuild — mərhələ sonunda (Task 5/25/11/19/23/27/Göndərmələr/15 dəyişiklikləri hələ mobil/-də YOXDUR).
- ⏸ **Saxlanır (sahib 01.10, task deyil):** işçi öz pulundan ödəyib sonra müdirdən alır (işçiyə borc).

## ▶ NÖVBƏTİ SESSİYA (09.10+) — BAŞLANĞIC NÖQTƏSİ
0. ★ **İLK İŞ (sahib 08.10): canlı yoxlanmamış 3 halı real kliklə keçmək** (snapshot → test → bayt-dəqiq bərpa → reload):
   a) yağış tipli suvarmalı kvartal (irrigation «Damla» olmayan) + suvarma müddətli dərman → eyni gün Suvarma Tamamla → «SUVARMA XƏBƏRDARLIĞI» + səbəb məcburi
   b) texnika seçilmiş iş (məs. Ot biçini + traktor) dərmandan sonra → «maşınla işlər» müddəti (`reiM`); texnikasız iş → «əl işləri» (`reiH`)
   c) ≤480px (telefon önizləməsi / mobil fayl): Yeni iş qeydi → sort açılan siyahısı + fertiqasiya işarəsi; Aqronom sort siyahısı — üfüqi daşma 0, toxunma ≥44px
   Nəticə: PASS / tapıntı hesabatı → sonra bənd 1-ə keç.
1. **Sahibdən gözlənilir:** ① `mobil/agri-mobil-telefon.html`-i telefona köçürmək (08.10·7) ② 1–2 preparat etiketində «sahəyə çıxış» müddəti GÜNLƏ yazılıbmı (saatladırsa sahə saata qaytarılır) ③ Reyestrdə real preparatların PHI / çıxış (əl, maşın) / suvarma rəqəmləri ④ Task 22 — sahədən 4 cavab ⑤ ★ Göllər + Aqronom məlumatları (tamamlanma şərti).
2. **Canlı yoxlanmamış (kod izi):** yağış tipli suvarmalı kvartalda «SUVARMA XƏBƏRDARLIĞI» · maşınla işdə (texnika seçilmiş) «maşınla işlər» müddəti · ≤480px telefonda sort açılan siyahısı və fertiqasiya işarəsi. Real data ilə və ya fixture ilə keçilsin.
3. **Açıq kiçik işlər (köhnə):** cərgə xəritəsində köçən ağac «−N itki» → «köçürülüb» · Aqronoma: tozlandırıcı ağacın yerini tutur, yoxsa ayrıca (Task 2) · intensivlik — 4 sahibkar sualı.
4a. **Loqo (10.10, sahib qərarı gözləyir):** Shoomla 1c `agri FMS.dc.html` başlığına + giriş ekranına + favicon-a qoşulsun? · «Shoomla» əmtəə nişanı / domen yoxlaması (çapdan əvvəl). Dəst: `brend/shoomla/`.
4. **Mənim təklif (sahib qərarı):** jurnalda «cəmi X ₼ ÷ N kvartal» mətni çox-sətirli qeydlərdə «÷ N sətir» olsun (indi sort sətirlərində də «kvartal» yazır).

## ▶ (köhnə) NÖVBƏTİ SESSİYA (08.10+)
0. ☑ **Task 18** — 08.10·1 (klik tur 7/7; mobil qalır). ☑ 08.10·2: yeni iş formasında fertiqasiya işarəsi + Aqronom tövsiyəsində sort. ◐ Sahib qərarı gözlənir: fertiqasiyada «İşçi məhlul / Çən sayı / çən doldurma sırası» gizlədilsin (yalnız L/ha yoxlaması qalsın).
1. ☑ **Task 20** (08.10·6). ~~P4 Task 20 (PHI, 4 interval)~~ — hər birindən əvvəl sahibə suallar bir-bir. Sənəd: `hesabat/Sahib qeydləri - 29 task - 2026-09-30.md`.
2. **Mobil ×4 rebuild** — 07.10·10–12 (norma izahı, Task 6 köçürmə, canlı ağac sayı fix) hələ mobil/-də YOXDUR. Sonra sahib telefona köçürür.
3. **Açıq kiçik işlər (07.10):** cərgə xəritəsində köçən ağac «−N itki» yazılır — «köçürülüb» kimi ayrılmalı · Aqronoma sual: tozlandırıcı ağacın yerini tutur, yoxsa ayrıca əkilir (Task 2) · intensivlik araşdırmasındakı 4 sahibkar sualı (calaqaltı, 7-kt/subsidiya, real bar ili, «yarı-intensiv»).
4. **Sahibə qeyd (07.10):** Əkmələr «Ağac» KPI + kvartal sayları indi itkini çıxır → Quba rəqəmləri azala bilər (düzgündür) · Kassa defolt bölməsi «Bu gün» oldu (mənim qərarım — istəməsə qaytarılır).
5. ★ Göllər + Aqronom məlumatları gözlənilir (aşağıdakı 07.10+ bənd 1).

## ▶ (köhnə) NÖVBƏTİ SESSİYA (07.10+)
000. ☑ **Task 24 + 21** — 07.10·1 (UI + klik tur 7/7; mobil qalır). **NÖVBƏTİ P3:** 16+17 (texnika), 1 (intensivlik) — suallar BİR-BİR (sahib 06.10: forma qarışıqdır).
00. **06.10·8:** P2 hamısı ☑ · keçilməmiş 3 Aqronom klik addımı fixture ilə PASS · yükləmə bug-ı (userLossReasons / userAgTargets) düzəldi · ☑ MOBİL ×4 (06.10·11 — 8–10 daxil) · sahib: «Brauzer yaddaşı» → test nüsxəsini sil (__snapB0610, 318 KB).
0. **06.10 yekun** ([[log]] 06.10·1–6): 02.10 klik turları 22/23 + göl silmə fix · Günəmuzd: «Daimi briqada» çıxdı, kişi/qadın qiyməti (baza da) · göl «Suvarır» faktiki · statik suvarma kartları silindi · Mobil ×4 (iki dəfə; son 06.10·6) + rollar + ≤480px · toxunuşda düymələr ≥44px · **Aqronom v1 A1–A8 kodda** (strukturlu tövsiyə · AQ-№ · iş qeydinə ID · avto icra · gecikmə · plan↔fakt · nəticə/təkrar · hədəf siyahısı · tövsiyəsiz dərmanlama · PHI səbəbi).
1. **★ GÖZLƏNİLİR — sahib Aqronom və Göllər məlumatlarını göndərəcək (06.10).** Gələndə: cavabları qaralama ilə tutuşdur (`hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md`) → fərqli olan tövsiyələri düzəlt → şərti bəndlər (Göllər B9 su haqqı · B10 göl xərcləri · B11 GlobalGAP; Aqronom A9–A12) → qəbul meyarlarını sahiblə yazılı razılaşdır → yekun klik turu (qaralama §A/§B «yekun yoxlama») → hər iki bölmə ☑. Lazım olan konkret data: real göllər + nasos sərfi (A1/A5) · səviyyə ölçülürmü (A3) · 10–20 preparat (ad · doza · PHI, 13b) · hədəf adları (5) · PHI gün qaydası (7a/7b) · GlobalGAP (B6).
2. ☑ 06.10·8 (fixture ilə PASS) — **Keçilməmiş klik addımları (data/şərait yoxdur):** tövsiyəsiz dərmanlamanın səbəblə saxlanması (harness «Tapşırıq verən» seçimi) · PHI səbəbi (PHI-li preparat lazımdır) · ≥5 gün qiymətləndirmə xəbərdarlığı (tarix keçməlidir). Real preparat datası gələndə keçilir.
3. **Açıq təkliflər (sahib qərarı):** iş növünə «su faktı soruşulsun» açarı · «neçə gün çatar»a ölçülmüş itki · hədəf siyahısı Reyestr tabına (indi sadə siyahı, `userAgTargets`).
4. ☑ P2 bitdi (06.10·8). Növbəti: P3 (1, 16, 17, 21, 24) · P4 (2, 3, 6, 18, 20) · Task 22 (sahədən 4 cavab).
5. **Mobil ×4 ✓ aktualdır** (06.10·6). Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.

## ▶ (köhnə) NÖVBƏTİ SESSİYA (03.10)
0. **02.10 yekun** ([[log]] 02.10·1–18): Maya tabı sadələşdi (Göndərmələr cədvəli çıxdı · «Diqqət · N» kartı · Proqnoz «Kvartallar üzrə»də düymə ilə · düstur ⓘ kliklə) · Qəbul meyarı qaralaması yazıldı · **Göllər v1** (ayrıca bölmə, kart, doldurma/səviyyə, qalıq + itki, kvartal üzrə su, hədd xəbərdarlığı, arxiv/sil, demo göllər çıxdı, Reyestr «Göllər» tabı çıxdı) · **Suvarma tək qapı = Sahə işləri** (tamamlamada su bloku · jurnal/detalda su sətri · sonradan yazma, dəyişmədə səbəb məcburi).
1. **Sahibin işi (yaddaş):** Göllər → «QA-Göl» → Redaktə → «Sil / Arxiv» (4 test qeydi → arxiv) · Sİ-068 → detal → «Su faktını yaz».
2. ☑ **Klik turlar (06.10):** 22/23 PASS + 1 fix (göl silmədə Sahə işi su faktları sayılmırdı) — [[log]] 06.10·1. Sahib qərarı: tamamlanmış Sahə işinin ləğvi UI-da yoxdur (bilərəkdəndirmi?) · göl kartı «Suvarır» faktiki suvarılan kvartalları da göstərsin? · Bağlar & Torpaq statik suvarma üsulu kartları silinsin?
3. **Açıq təklif (sahib qərarı):** Reyestr → Əməliyyatlar-da iş növünə «su faktı soruşulsun» açarı (indi ad üzrə: «suvarma»/«fertiqasiya») · «neçə gün çatar» hesabına ölçülmüş itkini də qatmaq.
4. ☑ **Mobil ×4 batch** (06.10·3) + Operator/Aqronom rolu ✓ + ≤480px ✓. Qalan köhnə borc: <44px toolbar/filtr/ikon düymələri (sahib qərarı).
5. **Aqronom bölməsi** — qaralama A-v1 (8 bənd) əsasında, eyni qayda ilə (tövsiyə + tənzimləmə, sonra düzəliş).
6. Köhnə açıq: Task 22 (sahədən 4 cavab) · qalan P2 (7, 12, 10, 4, 13, 9, 8, 26) · 02.10 bəndi 4–5 (yoxlamalar, 2 qərar).

## ▶ (köhnə) NÖVBƏTİ SESSİYA (02.10)
0. **01.10 yekun:** P1 hamısı ☑ (5, 25, 11, 19, 23, 27, 28) · 22 ⏸ · P2-dən 29, 14, 15 (+15b) ☑ · Göndərmələr ayrıca bölmə ☑ — ətraflı [[log]] 01.10·1–12.
1. **Task 22 — zay məhsul (★ P1).** Sahib sahədə 4 sualı soruşub yazacaq: ① zay satılır/atılır ② sort+kvartal bilinirmi ③ nə vaxt ayrılır (yığım/çeşidləmə/saxlama) ④ normal ildə zay %-i (ən vacibi — normal/anormal itki həddi). Cavabdan sonra: 2 variant, rəqəmli nümunə (90 t / 30 t / 5 qəpik), hesabatda görünüş.
2. ◐ **Aqronom + Göllər qəbul meyarı QARALAMASI** — YAZILDI 02.10: `hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md` (Aqronom 8 məcburi + 4 şərti · Göllər 7 + 4 · 5 əsas sual). Sahib ✓/✗/düzəliş yazır → sahibkar/aqronom → təsdiq.
3. **Qalan P2 (hər biri 1 qısa cavab):** 7 (25/18 defolt: boz «standart» — tövsiyə) · 12 («Satış kanalı» adı) · 10 (itki səbəbləri: hər bağ ayrı — tövsiyə) · 4 (məşğul texnika: motor-saat hər işdə ayrı — tövsiyə) · 13 (yanacaq sahəsini görübmü) · 9 · 8 · 26. Forma 01.10-da cavabsız qaldı.
4. **Sahibə yoxlamalar:** ① Göndərmələr: 25 köhnə test satışı 30 günü keçib → toplu sonlandırmaq və ya data sıfırlamasını gözləmək ② köhnə istifadəçi materiallarında kateqoriya boşdur → Reyestrdə redaktə → Kateqoriya seç ③ Task 23: qiymətli tara növləri üçün amortizasiya indidən mayada → maya rəqəmləri artıb (gözlənilən) ④ TR-003 (Test → Quba 84 ₼) borcu açıqdır ⑤ kassa icazəsi default yoxdur.
5. **Sahib qərarı gözlənir (01.10 mənim qərarım):** göndərmə xəbərdarlığı ≤3 ayrıca, çox olanda BİR yığım sətri · sezon adı = başlanğıc ili (yığım ili istənirsə dəyişəcək).
6. **İş qaydası (sahib 30.09):** suallar → icra → klik tur → özüm real kliklə keçirəm → PASS → növbəti task. Testdən əvvəl iframe yenilə; snapshot → bayt-dəqiq bərpa → DƏRHAL reload.
7. ⏳ **Mobil ×4** mərhələ sonunda (01.10 dəyişiklikləri mobil/-də YOXDUR).

## (köhnə) NÖVBƏTİ SESSİYA (27.09) — hələ açıq bəndlər
1. ☐ **Sahib yoxlaması:** səhifəni yenilə → Maliyyə → Maya dəyəri → Xərc-izahat — qrup aç/bağla (26.09·10 removeChild fix) + «ORTA MAYA» etiketi (26.09·9). Xəta olmasa → bağlanır.
2. ☐ `__preCat2509` — sahib düyməni basır (Reyestr → Tənzimləmələr → «Brauzer yaddaşı»).
3. ☐ Qalan v1 — SAHİBLƏ DİZAYN: bağ-limit lisenziyası · S2d işçi ödəniş qrafiki · import/ixrac tab siyahısı.
4. ☐ Açıq sahib sualları (aşağıda №7–8).
5. ⏸ Aqronom + Göllər — cavablar gələndə (sahib 26.09). Database → v2.
> 26.09 görülənlər: aşağıda «☑ 26.09 — GÖRÜLƏNLƏR».

## ☑ 26.09 — GÖRÜLƏNLƏR (təfsilat [[log]] 26.09·1–10)
- ☑ PHI «yarımçıq» boşluğu (xəta idi) + regressiya fix (sətir-ortası şərh, 26.09·3).
- ☑ Norma: əl normasının yanında median (Tamamla + Reyestr detalı).
- ☑ Alınmış məhsul: `giSoldKg` alış-lotunu saymır · ləğvdə lot qalığı avto qayıdır (kod izi).
- ☑ Tara: yaş + «qayıtmır» siqnalı bağ-bağ (`batchesF`).
- ☑ Reyestr «Bütün bağlar — yalnız baxış» izah sətri.
- ☑ Əkmələr köhnə kodu silindi (12/12 hash eyni).
- ☑ **F-2 Maya izahatı** — qeyd üzrə qruplaşdırma (sahib dizayn ✓) + qəpik bölgüsü (ən böyük qalıq) + başlıq footing (köhnə 11 qəpik sürüşməsi) + orta maya səviyyə etiketi + removeChild fix.
- ☑ Qərar: maya HƏM kvartal, HƏM bağ üzrə (kod artıq belə idi).
- ☑ MOBİL ×4 (son: 26.09·10). Checklist #190–192.

## (köhnə) NÖVBƏTİ SESSİYA (26.09) — bağlandı
**Sıra (sahib təsdiqi 25.09·7 — klik-tur MOBİL-dən ƏVVƏL, səbəb: tapıntı olsa ikinci rebuild olmasın):**
1. ☑ Yaddaş təmizliyi — sahib 13:54 (22 nüsxə, 4,41 MB → 1,08 MB); F2b miqrasiyası işləyib.
2. ☑ Məhsullar bağ-bağ (B) canlı test — PASS ([[log]] 25.09·7).
3. ☑ **Klik-tur — Bağ-bağ F2 + məhsullar** — sahib tapşırığı ilə mən etdim, PASS 7/7 ([[log]] 25.09·8). Tapıntı (auditdə bağ adı yox) → ☑ düzəldi ([[log]] 25.09·9).
4. ☑ **MOBİL ×4 batch** — 25.09·9.
4a. ◐ `__preCat2509` — kod hazır (kartda silinə bilən); **SAHİB düyməni basır:** Reyestr → Tənzimləmələr → «Brauzer yaddaşı» → «Köhnə test nüsxələrini sil».
5. ⏸ **Database (server) araşdırması → v2-yə köçdü (sahib 26.09: «iş artırmaqdır»).** Səbəb: real data 0,28 MB / limit ~5 MB; Göllər/Aqronom sxemi hələ dəyişəcək; server seçimi backend qərarıdır (Handoff R-21). Çoxcihazlı real istifadə başlayanda handoff mövzusu olur. Köhnə mətn: (sahib 25.09: «database tapıb datanı ordan çəkək»): Supabase / Firebase / öz server müqayisəsi — səbəb: localStorage limiti, cihazlar arası paylaşım yox, qaydalar yalnız brauzerdə (N8 sübutu). Backend Handoff ilə uyğunlaşdırılır.
6. ⏸ **Aqronom + Göllər cavabları** (sahib 26.09: qəbul meyarı qaralaması da CAVABDAN SONRA) — sual sənədləri sahibdədir (aqronoma + sahibkara göndərir). Agromanager N7 tapşırığı hazır. **25.09·7 əlavə (sahib təsdiqi):** cavabları gözləmədən qəbul meyarlarının QARALAMASI yazılır (araşdırma + N7 əsasında) — sahib/sahibkar boş vərəq yox, hazır mətni düzəldir. Səbəb: 13.07 aqronom sualları 2,5 aydır cavabsızdır.
7. ☐ Sahib sualları (açıq): ☑ 26.09 sahib cavabı: maya HƏM kvartal, HƏM bağ üzrə göstərilməlidir — kod artıq belədir (izah [[log]] 26.09·8); etiket ☑ 26.09·9 (sahib baxışı gözləyir) · «Bütün bağlar» Reyestrdə «Ad · Bağ» göstərilsin, yoxsa ada görə birləşik qalsın? · Preparat etiketi (doza/PHI) qəti qərarı — B1 cavabı ilə.
8. ☐ Tara alışı: kataloq qiyməti təklifi (amber, məcburi deyil) — sahib təsdiqi gözləyir.
9. ☐ N8 vergi sualları (sahib 25.09: «ƏDV hələlik lazım deyil» — **v2-yə, yaddaş üçün**): ƏDV güzəştinin 31.12.2026 bitməsi [ehtimal] · alınmış məhsulun təkrar satışı güzəştə düşmür · qaimə/mədaxil orderi çapı · mühasibat proqramı.

## ☑ 25.09 — GÖRÜLƏNLƏR (təfsilat [[log]] 25.09·1–5)
- ☑ Bim qiyməti düzəldi (Quba 1 ₼ · Test 5 ₼).
- ☑ Aqronom/Göllər sual paketi (aqronoma 12 sual, sahibkara A1–A12 + B1–B7) + Agromanager N7 tapşırığı + web araşdırma [[Araşdırma - Aqronom və Göllər praktikası 2026-09-25]].
- ☑ Agromanager N8 (Maliyyə) analizi → [[Rəqib - Agromanager N8 Maliyyə - analiz 2026-09-25]].
- ☑ Rəqəm parseri `_pnum` («126 708,50», «1 200 ₼», «3,5» kvartal sehrbazında) + Checklist #187–189 + Handoff R-05a.
- ☑ Bağ-bağ Faza 2 (6 kataloq) — miqrasiya + E2E; pul rəqəmləri dəyişmədi.
- ☑ Məhsullar bağ-bağ (B) — kod; canlı test yuxarıda №2.
- ☑ persistUser səssiz yazı xətası fix + «Brauzer yaddaşı» kartı.

## 2026-09-24 planı — SAHİB TƏSDİQİ İLƏ YENİ SIRA (24.09) — ☑ HAMISI BAĞLANDI (7-ci bənd qayda kimi qalır)
1. ☑ Checklist #168–176 scripted run ([[log]] 24.09·3–4) — masaüstü + ≤480px (snapshot → bayt-dəqiq bərpa). Səbəb: xəta çıxsa rebuild iki dəfə olmasın.
2. ☑ **MOBİL ×4 batch** — 24.09 ([[log]] 24.09·5). Əkmələr redizaynından sonra yenidən yığılacaq.
3. ☑ Alınmış məhsul — BAĞLANDI 24.09 (sahib klik-turu ✓, 5 tapıntı düzəldi — [[log]] 24.09·9–10). Kod ☑ (1-ci hissə [[log]] 24.09·6 · 2-ci hissə: satışda lot məcburi / «Öz yığımı · Lotdan» seçimi · lot mənbə nişanı — [[log]] 24.09·7). Klik-tur ✓.
4. ☑ **Bağ-bağ reyestr Faza 1** — tərəflər + tara növləri, sahib klik-turu ✓ + 2 tapıntı düzəldi ([[log]] 24.09·12–14, ·18). **Faza 2 ayrıca bənd (aşağıda, v1).** Əvvəlki mətn: (yeni bağ = baza data; tərəflər bağ-bağ) — 24.09 sahib təsdiqi ilə Əkmələr redizaynından ƏVVƏL (səbəb: qlobal tara növü pul/maya bütövlüyünə toxunur, redizayn yalnız UI).
   - ☑ **Tara növləri bağ-bağ — İCRA OLUNDU 24.09** (v2: hər bağın öz növü, köçürmədə qəbul edənin növü + «Bağlararası köçürmə» bloku/Qaytar — [[log]] 24.09·13–14).
   - Əlaqəli (24.09 İCRA OLUNDU): tərəfdəki taranın sahibi bağdır (`taraCalc.own/depOwn`) — [[log]] 24.09·1.
5. ☑ **Əkmələr tabı redizaynı** — kod + sahib turu ✓ («əla alınıb») + MOBİL ×4 ([[log]] 24.09·15–16).
6. ☑ **Reyestr ixracı E2E (6 tab) + toolbar mobil** — 24.09 ([[log]] 24.09·17): round-trip PASS, 2 fix.
7. ☐ QA/Test bağları — **SİLİNMİR** (sahib 24.09): bütün işlər bitəndə data sıfırlanır, real data ilə test olunur. Quba QA sualı da bununla bağlanır.
- ☑ 24.09 qərarları: T1.2 ≤1 s → Checklist run-da ölçülür (telefonda >2 s → baza blokları yığcamlaşır [C], yoxsa olduğu kimi [A]) · Backlog arxivləndi → [[Backlog arxivi]] · cavan kvartalın hektar payı sualı C-4 ilə cavablanıb (sərmayə).
☑ 23.09 BİTDİ: sezon B · C (hektar, məcburi artıq sərf, yığımsız→Ziyan) · C-4 cavan kvartal · D yığım pəncərəsi · UI 3a · Checklist #168–176 · Handoff R-07a…f.

## AÇIQ İŞLƏR — mövzu üzrə (24.09 arxiv təmizliyindən sonra TƏK siyahı)
> Qayda: yeni açıq iş YALNIZ bura yazılır; bağlanan iş [[log]]-a gedir. Köhnə günlük planlar → [[Backlog arxivi]] (heç nə silinməyib; 93 ☐/◐ işarəsi tək-tək yoxlanıb).

### v1 — kod
- ☑ 26.09 (sahib dizayn ✓ · data yoxlaması + 3 fix · MOBİL ×4) — **F-2 Maya izahatı — qeyd üzrə qruplaşdırma** (sahib 24.09: «eyni qəbzi 4 dəfə yazır»): hər qəbz bir sətir (məbləğ + «N sorta bölünüb»), klik → bölgü. DOM-u da kiçildir (T1.2). Dizayn sahiblə, Checklist-dən sonra.
- ☑ 26.09 **Norma — əl normasının yanında median göstərilsin** (sahib 24.09 təsdiqi): «norma 500 · son 10 medianı 380» — norma reallıqdan uzaqlaşanda görünsün (tarixi data = yoxlama aləti, hədəf deyil — web praktika).
- ☑ 26.09 **Alınmış məhsul xırdaları (24.09·7):** `giSoldKg` yumşaq yoxlaması alış-lot satışlarını da sayır (amber) · satış ləğvində lot qalığının qayıtması canlı yoxlansın.
- ◐ **Tara xırdaları (24.09 fix-dən qalan):** ☑ 26.09 «qayıtmır» siqnalı bağa süzülür · ☑ 26.09 tərəfdə yaş (gün) bağ-bağ · ☐ (qalır, sənədli məhdudiyyət) tərəfdən BAŞQA bağa qaytarma (tara A-nındır → B-yə) B-nin növündə görünmür (yol: A-ya qaytar + köçür).
- ☑ 26.09 **Əkmələr köhnə kod təmizliyi:** köhnə əkmə-kart markupu çıxıb, amma `plantGroupsActive/plantGroupByOpts/plantSortGroups` hesabı hələ işləyir (istifadəsiz) — ayrıca təmizlik (performansa təsiri yoxdur, DOM-da yoxdur).
- ☑ 26.09 **«Bütün bağlar»da Reyestr üçün izah sətri** — indi yalnız əlavə cəhdində toast («yalnız baxış»).
- ☐ **Bağ-limit lisenziyası** (sahib 17.08): hər yeni bağ = əlavə ödəniş; limit dolanda «Yeni bağ» → «bizimlə əlaqə». Handoff: `farmLimit`. Dizayn/axın sahiblə — kodlanmayıb.
- ☐ **S2d işçi ödəniş qrafiki** — sahib narazı (28.07: «ürəyimi açmır»). Dizayn sahiblə birgə.
- ☐ **İmport/ixrac qalıqları:** digər tabların import/ixrac siyahısı sahiblə dəqiqləşsin · Anbar ilkin qalıq importu («köhnə qeyd» + priceOverrides) · İxrac tab-presetlərinin canlı yoxlanışı (plan 6-cı bəndlə birgə).
- ☐ **Xırda nit-lər (27.08-dən):** toast-qalığı (təkrar müşahidə lazımdır) · seksiya-cəm uğur-tonu · ilk əkmədə tutum paneli [sual] · N9 ixrac-bayrağı razılaşması · N2 operator-retro ssenarisi · «Köçürmə» axını.

### Sahib məlumatı / turu gözləyir
- ☐ **Audit jurnalı yoxlaması (06.10 tapıntısı):** `mxAddNov` (texnika/aqreqat növü əlavəsi) auditi 1 sətirlə əvəz edirdi — sahib əvvəl növ əlavə edibsə, audit o anda itmiş ola bilər [təxmin]. test.json ilə müqayisə təklif olunub.
- ☐ «Nisyə — qeyd-qeyd» kartı «Bu gün» gələndən sonra qalsın, yoxsa silinsin (Task 21 — sahibə sual).
- ☐ Sahibin 06.10 axşamkı 7 «Görüldü» qeydi yaddaşda yox idi (səbəb dəqiq bilinmir) — yenidən etməlidir.
- ☐ Sahib: «Brauzer yaddaşı» → `__snapB0610` test nüsxəsini sil.
- ☐ Sahib: `mobil/agri-mobil-telefon.html`-i telefona yenidən köçür (06.10·11).
- ☐ **Göllər bölməsi** — sahib ətraflı məlumat verəcək (05.08: «plana yaz, qalsın»). İndiki R1 CRUD ilkin versiyadır. ★ 24.09-dan TAMAMLANMA ŞƏRTİDİR (yuxarı).
- ☐ **Mobil REAL CİHAZ testi** (iPhone): #72 doza axını uçdan-uca · #64–67 · N3 yanacaq · Sezonlar 3a · toolbar (5 köhnə bölmədə təkrarlanırdı — birləşdirildi).
- ☐ Sahib turu: toolbar + import axınları (7 nümunə CSV, `import-sablonlar/`).

### Checklist run-a DAXİL (24.09)
- ☐ QA «GÖZ» 4 bəndi: №33 avans «Ödəniş al» keçmiş tarix · №55 «Ödə» işarə→məbləğ · №103 Anbar Texnika «reyestr» keçidi · №51a silinmiş cərgə çipi (fixture) + №110 traktor kartında sürücü sətri (fix).
- ☐ Operator rolunda davamiyyət (attendees) — Tamamla-da seçim görünür və yazılır.
- ☐ T1.2 ölçmə — ☑ 24.09: 72 ms → QƏRAR A (olduğu kimi); [[log]] 24.09·3.
- ☑ Checklist ([[log]] 24.09·3–4): #168 · #169 · #170 · #173 · #174 · #175 · #176 daşma · №33 PASS · №103 fix · №110 köhnəlib · Operator davamiyyəti kod izi. **Nəticəsiz (şərait yoxdur):** №55 · #172 · №51a — Test bağında fixture ilə və ya real data testində.

### v2
- ☐ Database (server) — sahib 26.09 (yuxarı №5).
- ☐ Lot bağlanıb (avto-ziyan yazılıb) SONRA satış ləğv olunsa, qalıq qayıdır, amma ziyan qeydi köhnə qalır [ehtimal, kod izi] — lotu yenidən aç → bağla yolu var.
- ☐ Norma medianı sort/məhsul + mövsüm üzrə ayrılsın (real data 1–2 həftə yığılandan sonra qərar).
- ☐ Qiymətləndirmə metodu FIFO ↔ orta çəkili (keçid tarixi ilə — retro problemi).
- ☐ Dövr kilidi: «ayı bağla» sihirbazı · lot yaratma/bağlama guard-ı.
- ☐ Scouting/müşahidə modulu (7f spec arxivdə).
- ☐ Yanacaq: YN-qəbz ləğvi · jurnalda gün/tərəf qruplaşdırma · norma iş-növü səviyyəsində + sürücü qənaət kəsimi.
- ☐ Doza xırdaları (7c): «L/ha» göstəricisi · fertiqasiya solL konvensiyası · göl su-mühafizə bayrağı.
- ☐ Preparat partiya-girişi (7e, GlobalGAP izi) · «neçə ha örtdüm» düsturu.
- ☐ Əsas vəsait reyestri (alış/amortizasiya/silinmə — Texnika A7 qismən örtür).
- ☐ İşçi-bağ SELECT · «Bütün bağlar»da eyni tərəf iki adla → VÖEN/ad oxşarlıq xəbərdarlığı · «X bağından seçərək gətir».
- ☐ Yığılmış cavan kvartal qoyuluşunun amortizasiyası (C-4, ekmeLifeDef).

### Backend-ə (prototipdə yox)
- ☐ Kapital-qoyuluş inteqrasiyası spec-i · server R-21 (DENY-default/ID-scope) · .xlsx formatları · kassa əməliyyatları importu (tranzaksiyalı).

### Qaydalar (iş deyil — qüvvədədir)
- Median gigiyenası: test qeydini LƏĞV et — ləğvli qeyd norma pəncərəsinə düşmür (prioritet aşağı: median kənar dəyərə davamlıdır; sonda data sıfırlanır).

### Sənədli məhdudiyyətlər (qəsdən — istinad üçün)
- İtki (#15) əkmə səviyyəsindədir — cərgə saylarına paylanmır.
- Terminologiya (P5) dinamik mətnlərə tətbiq olunur; wizard-dakı bir neçə statik cümlə orijinal terminlə qalır.
- Araya salma (#14): tarixi iş qeydləri köhnə kvartal adını saxlayır (kağız-dəftər); user materiallarının loc-u yenilənir, demo materiallarınki yox.
- Köhnə test qeydlərində rowRange möhürü yoxdur — test kvartalları yenidən yaradılmalıdır.
- Kvartal cərgəsi azaldılanda kəsilən cərgəyə istinadlı material qeydi qalır (F-4 nişanı ilə).
