---
type: backlog-archive
updated: 2026-09-24
tags: [backlog, archive]
---
# Backlog arxivi — 2026-09-23 və əvvəlki günlük planlar

> 24.09-da [[Backlog]]-dan olduğu kimi köçürülüb (sahib qərarı: bağlanmış və geri qayıdılmayacaq işlər ayrıca). **Heç nə silinməyib, mətn dəyişdirilməyib.**
> Buradakı ☐/◐ işarələrinin çoxu köhnəlmişdir (iş sonradan görülüb, işarə yenilənməyib). Həqiqətən açıq qalanların hamısı [[Backlog]] → «AÇIQ İŞLƏR»ə köçürülüb — 93 işarə tək-tək yoxlanıb (24.09).

## SABAH — 2026-09-23 planı (22.09 axşam yazıldı; [[log]] 22.09·5)

1. ★ **SEZON ZOLAĞININ REDİZAYNI** — sahib bəyənmədi (↓ 0b bəndi). Mərhələ B bundan SONRA.
2. **Mərhələ B** — «Sezonu bağla» + ilkin şərtlər (yığım faktı var · açıq sezon-tarixli sənəd yox · Sahib təsdiqi) + Sahib-only yenidən açma (səbəb + audit) + **sezon seçici (arxiv)** + bağlı sezona xərcdə amber + növbəti sezonun avto-açılması (boşluq qadağan).
3. **Mərhələ C** — ortaq xərc **hektar payına** + fiziki əhatəyə görə bölgü + **«məcburi artıq sərf»** sətri + yığımsız sezonun payı → Ziyan. **Rəqəmlər DƏYİŞİR** (11 000 ₼ misalı əl ilə yoxlanır) + maya zəncirinin TAM reqressiyası.
4. **Mərhələ D** — sort **yığım pəncərəsi** (⚠ generik `catAdd` modalına toxunur — 29.08 xəbərdarlığı) + Checklist #167–171 + **MOBİL ×4 batch** + wiki sinxronu.
5. Sonra: Mərhələ 2 (Reyestr ixracı E2E · toolbar mobil · sahib klik-turu) · QA/Test bağlarının təmizliyi (təsdiq var, icra qalıb).

**Qüvvədə qalan açıq suallar:** Quba (f1) içindəki QA qeydləri silinsin? · sezon seçicinin v1 əhatəsi.

**23.09 İCRA (→ [[log]] 23.09·1):** ☑ Mərhələ B (sezon-şüurlu hesab + Sezonlar 2a + bağla/yenidən aç + arxiv) — qapı PASS. ☐ Qalan B: bağlı sezona gec qeyd amberi (formalarda) · Checklist · Handoff R-07. ☐ C indi daralıb: açar çəki→hektar · məcburi artıq sərf · yığımsız sezon → Ziyan.

**☑ C-4 İCRA OLUNDU 23.09 ([[log]] 23.09·4) — (plan, 23.09 · sahib sualı: default avtomatik, sahib məcbur deyil — yalnız düzəldir) — sahib: «araşdır, düzgün məlumat ver»):** CAVAN KVARTAL = SƏRMAYƏ. Kvartalda «məhsuldarlıq ili» (default = ən erkən əkmə ili + N−1; N: Alma intensiv/super-intensiv 3 · ənənəvi 5 · Şaftalı 3 · digər 3 [təxmin] — hamısı redaktə olunur, açar userKvMature, persist 3-nöqtə qaydası). Baxılan sezonun başlanğıc ili < məhsuldarlıq ili → kvartalın bütün xərci (birbaşa + hektar payı) sort mayasına YOX, «Cavan bağ qoyuluşu»na (törəmə, pul hərəkəti yox). Cavan kvartalda yığım çıxanda amber «ilk yığım — məhsuldar sayılsın?». Yetkin kvartal 0 kq ilə bağlananda qapı soruşur: Ziyan yoxsa hələ cavan? v2: yığılmış qoyuluşun amortizasiyası (ömür ekmeLifeDef) + çoxillik cəm.

**23.09 gec:** ☑ Mərhələ C (hektar · məcburi artıq sərf · yığımsız → Ziyan). ☐ **SUAL:** cavan kvartalın hektar payı — xərc yoxsa sərmayə (IAS 16)? ☑ Mərhələ D kod (sort yığım pəncərəsi, [[log]] 23.09·6). ☐ Checklist · Handoff R-07 · MOBİL ×4.

**23.09 axşam:** ☑ B TAM (gec qeyd amberi daxil) · ☐ **Əkmələr tabı REDİZAYN** (sahib: «çox qarışıq, işləməyən çox şey var» — ayrıca sessiya) · ☐ **C-1/C-2 sahiblə müzakirə** (hektar açarının əhatəsi; məcburi artıq sərf → alma mayası?) · ☐ Checklist + Handoff R-07.

**23.09 sahib qərarları:**
- ☑ Alma sezonunun 22.09 son tarixi TEST idi → silindi (audit 739→740, yedək `__preSeasonFix2309`).
- ☑ Yığım boşluğu: retro qeyd YOX (data iş sonunda sıfırlanacaq, 0-dan yoxlanacaq). Mərhələ B qapısına şərt: satış > öz yığımı → məcburi səbəb + arxivdə «məxrəc şübhəli» nişanı (real həyatda da yığım qeydi unudulacaq).
- ☐ **YENİ — Alınmış məhsul (ticarət malı) · v1, Mərhələ C-dən SONRA:** sahibkar başqa bağdan (məs. 100 t, öz bağında olmayan sort) alıb soyuducuya qoyur, 3–4 ay sonra satır. Stok iki mənbəli olur: **öz yığımı** | **alınmış**. Alınmış → N8 lot modeli (alış → lot → soyuducu/çeşidləmə xərcləri → satış); maya = alış + lot xərcləri, bağın sezon mayasına TOXUNMUR. D4 xəbərdarlığı və B qapısı yalnız öz yığımı ilə müqayisə edir. Səbəb: öz məhsulu (IAS 41) ↔ satış üçün alınmış mal (IAS 2) — qarışsa yalan xəbərdarlıq + təhrif olunmuş bağ mayası.

## SABAH — 2026-09-22 planı (21.09 axşam yazıldı; [[log]] 21.09·5)

### 0. ☑ TƏMİZ BAŞLANĞIC (T3.1) — İCRA OLUNDU 22.09 (sahib təsdiqi «C — paralel»)
- Demo maliyyə qatı açarla söndürüldü (`demoFinOn=false`): income · expenses · sermaye · interTransfers · dividends · balances · nisye. Silinmədi — geri qaytarıla bilir.
- Nəticə: marja −2,3 mln → −161 600,50 ₼ · Olacaq pul 179 713 → 42 353 ₼ · kassa dəyişmədi · JS-ERR 0 · storage toxunulmadı. → [[log]] 22.09·1
- ☐ **YENİ — sahib qərarı gözlənilir:** yığım faktı boşluğu (satış 6 220 kq ↔ yığım ~105 kq). Retro yığım qeydləri yazılsın? Yoxsa boşluq siqnal kimi qalsın? Sezon modeli bunu düzəltmir.
- ☐ MOBİL ×4 rebuild — mərhələ sonunda batch (sezon modeli ilə birgə).

### 0b. ☐ SEZON ZOLAĞININ UI-ı — SAHİB BƏYƏNMƏDİ (22.09, redizayn 23.09)
- Sahib: «sezonun bu formada olmasını bəyənmədim, bunu sabah dəyişəcəyik.» Hazırkı hal: Maya tabı başlığının yanında sətir-sətir `(bağ · məhsul) sezon: [başlanğıc] → [son]` zolağı (ekran: `uploads/pasted-1790088659501-0.png`).
- **Nəticə:** Mərhələ B (bağlama düyməsi · sezon seçici · ilkin şərtlər) UI-ı BU zolaqdadır → **B redizayndan SONRA** başlayır. Əks halda bəyənilməyən UI-ın üstünə tikilir.
- Redizayn üçün açıq suallar: sezonlar Maya tabında qalsın, yoxsa ayrıca yer (Tənzimləmələr? Əkmələr?) · sətir-sətir, yoxsa kart/cədvəl · neçə məhsul olanda nə olur (4+ məhsul = 4+ sətir) · bağlama düyməsi harada durur.
- Sahibin test datası: Alma sezonuna son tarix 22.09.2026 yazılıb (hesaba təsir etmir — Mərhələ A-da son tarix yalnız qeyd olunur).

### 1. ★ BÖYÜK İŞ — SEZON MODELİ: məhsul + sort səviyyəsində başlanğıc VƏ SON (sahib tələbi 21.09)
> **Sahibin sözü:** «hər meyvənin, sortun öz sezon başlanğıcı və sonu olmalıdır. Almanın ümumi sezonunu da yazmaq olsun, sortlarını da istəsə ayrıca. Tam yığılandan sonra sezon sonlanmalı ki, yeni xərclər yeni sezona yazılsın.»
> **Hazırkı vəziyyət:** `userSeasonStart{farmId: tarix}` — BAĞ səviyyəsində, yalnız BAŞLANĞIC; üst sərhəd «bu gün»; dəyişiklik auditə düşmür; keçmiş sezon arxivi yoxdur.
> **İş qaydası:** əvvəl dizayn (aşağıdaki suallar sahiblə cavablanır) → sonra kod. Handoff R-07 bu işdən SONRA yenilənir.

**Dizayn sualları (22.09 səhər sahiblə):**
1. **İyerarxiya və prioritet:** sezon açarı `(bağ, məhsul)` olsun, üstündə istəyə bağlı `(bağ, məhsul, sort)` override? (№16 normasındaki «öz bağ → miras → median» pattern-inin eynisi.) Yoxsa kvartal səviyyəsi də lazımdır?
2. **Sezon SONU necə qoyulur:** ① əl ilə «Sezonu bağla» düyməsi · ② son yığım qeydindən avto təklif + sahib təsdiqi · ③ tarix sahəsi (başlanğıc–son cütü). Tövsiyəm ①+② (amber siqnal «yığım bitdi, sezonu bağlayaq?» + əl təsdiqi — app-ın dizayn dilinə uyğun).
3. **Bağlı sezona sonrakı xərc:** avto yeni sezona düşür (Business Central prinsipi) — yoxsa bloklanır? Dövr kilidi (R-52) ilə fərqi sənədləşməlidir: kilid PUL dövrüdür, sezon MAYA dövrüdür — iki müstəqil ox.
4. **Retro xərc** (tarixi bağlı sezona düşən) nə olur: köhnə sezonun mayasını dəyişsin, yoxsa cari sezona yazılsın?
5. **Paralel sezonlar:** alma sezonu davam edir, şaftalınınki bitib — **ümumi bağ xərci** (heç bir məhsula/kvartala bağlanmayan) hansı sezona düşür? Bölgü qaydası lazımdır (indi çəki payı ilə bölünür — sezonlar ayrılanda bu qayda dəyişir).
6. **Köhnə sezonun mayası:** canlı qalsın (qeydlər dəyişsə rəqəm dəyişir), yoxsa bağlananda DONDURULSUN (snapshot — «yekun maya»)? Sənaye praktikası: dondurulmuş yekun + audit izi.
7. **Arxiv/görünüş:** «Sezon seçici» (cari / keçmiş sezonlar) Maya tabında; sezon-sezon müqayisə v1-ə girsin, yoxsa v2?
8. **Miqrasiya:** mövcud `userSeasonStart{f1:'2026-07-08'}` nə olur — Quba·Alma sezonuna çevrilsin, yoxsa sıfırdan yazılsın?
9. **Sort-səviyyə sezon nə dəyişir:** maya bölgüsü sort-sort ayrı pəncərə ilə hesablanacaq (R-07-nin ciddi dəyişikliyi) — yoxsa yalnız yığım pəncərəsi üçün?

**Yanaşı kiçik iş:** sezon başlanğıcı/sonu dəyişikliyi **auditə** yazılmalıdır (21.09 tapıntısı — indi heç bir iz qalmır).

### 2. QA/Test təmizliyi — sahib təsdiqi VAR, icra qalıb
- ☐ Test + QA-Bağ bağları və onların bütün qeydləri (1 kvartal · 3 əkmə · 6 iş qeydi Sİ-046…051 · 4 material · bağlı maliyyə qeydləri) + QA- prefiksli kataloq/şəxs/tərəf/sort/əməliyyat.
- ☐ **AÇIQ SUAL:** Quba (f1) içindəki QA qeydləri də silinsin? (QA-Müştəri 1–2 ₼ satışlar, QA-Fəhlə məsrəfləri, QA-Nərmin işçisi — silinsə kassa qalığı dəyişəcək.)
- Qayda: yedək + hər silmə auditə (R-33 surət prinsipi); audit jurnalının ÖZÜNƏ toxunulmur.
- ☑ QƏRAR 21.09: «Ana xətt turba 25 000 m» qeydi QALIR (mayaya girmir — yalnız anbar dəyərini şişirdir).

### 3. Mərhələ 2 (plan üzrə) — Reyestr ixracı
- ☐ T2.1 E2E round-trip 6 tabda (03.09-da sahib bir dəfə canlı işlədib — tam test yenə lazımdır) · ☐ T2.2 toolbar mobil görünüşü · ☐ T2.3 sahib klik-turu (7 nümunə CSV).


1. ☑ T0.1/T0.2 — **Yol A:** qovluq KÖKƏ DAŞINDI, kopya yox ([[log]] 21.09·1, ·4). Wiki-ni assistent yazır (sahib qərarı).
2. ☑ T1.1 **DONMA DİAQNOZU:** renderVals 41 ms — təmiz; səbəb Maya tabının 8 887-node DOM-u × runtime ~0,7 ms/node = 5,5 s ([[log]] 21.09·2).
3. ☑ T1.2 **variant A** — izahat cədvəli 50 sətir + «Daha çox»; 8 887→1 560 element, 5 532→1 023 ms ([[log]] 21.09·4). ⚠ ≤1 s hədəfi 1,02 s-də dayandı — baza DOM ~1 100. **SAHİB QƏRARI:** səhifə 25? / baza blokları yığcamlaşdırmaq (C)? / bu səviyyə kifayətdir?
4. ☑ T1.3 debug qoşqusu çıxarıldı; `__rvT` qaldı (səbəb: xərc ~0, diaqnoz aləti).
5. ☑ T1.4 Checklist #164–166 · MOBİL ×4 (1 829 705 ×2 + bundle 1,9 MB) · mobil smoke ✓.
6. ◐ **30.08 №1 Reyestr CSV ixracı** — kodda VAR (`_regExGo`), QALIR: E2E round-trip (T2.1) · toolbar mobil (T2.2) · sahib klik-turu (T2.3).

1. ☐ **İmport/İxrac boşluqları (sahib: «tam bitməyib»):** Reyestr 6 tabına İXRAC (CSV, toolbar İxrac düyməsi tab-a görə) · digər tabların import/ixrac siyahısı sahiblə dəqiqləşsin.
2. ☐ **Anbar ilkin qalıq importu** — «köhnə qeyd» semantikası + priceOverrides qiyməti (maliyyəyə düşmür); «təmiz başlanğıc» ssenarisi ilə birgə.
3. ☐ İxrac tab-presetlərinin canlı yoxlanışı + toolbar mobil görünüşü.
4. ☐ Sahib turu: toolbar + import axınları (7 nümunə CSV ilə).
5. ☐ Qalan v1: Göllər (sahib məlumatı gözlənilir) · S2d redizayn · «hər reyestr bağ-bağ» · təmiz başlanğıc · 3 «GÖZ» yoxlaması.

## SABAH — 2026-08-29 planı (28.08 axşam yazıldı; [[log]] 28.08·27) — HAMISI İCRA OLUNDU ✓
1. ☑ Sahib səhər turu İCRA OLUNDU (29.08) — 7 tapıntı, HAMISI işləndi ([[log]] 29.08·1): z-index üst-üstə düşmə (kök: daimi z-60, helmet-fix) · iki siyahı paralel (pilot↔mkSel qarşılıqlı reset) · parsinka partiya-etiketi (yer+qiymət) · Sİ-060 bug deyil (audit: sahib 28.08 13:09 özü ləğv edib; «Bağla» + toast-səbəb dərsi işləndi) · tara Təchizatçı axtarışlı (CƏMİ 54) · tara nisyəsinə gözlənilən tarix. Telefon faylı yeniləndi — reqressiya ovu davam edə bilər.
2. ☑ 7a son qalığı BAĞLANDI (29.08, sahib qərarı «A»): generik catAdd modalının VAHİD sahəsi NATIVE QALIR — siyahı 5-8 elementdir, axtarış dəyəri yoxdur, paylaşılan modal kodu riskə dəyməz ([[log]] 29.08·2). 7a TAM bağlıdır.
3. ☑ Təmizlik İCRA OLUNDU (29.08): display:none select qalıqları (tara from/to · tmAlisOdeyen) + ölü giParty/matParty inline-add kodları silindi, istinad-xəritəsi ilə ([[log]] 29.08·3). __cleanBak2808 sahib qərarı ilə SAXLANILIR («heçnə silmə»). Anbar demo-partiyaları (Quba anbarı 475 · Mərkəzi anbar 1515) da sahib qərarı ilə toxunulmaz.
4. ☐ QA mini-reqressiya (7a-dan sonra): hər formada 1 tam yaz-sakla + boş-ekran smoke.
5. ☐ Növbəti böyüklər: 7d–7f MVP qərarı · «ayı bağla» sihirbazı · scouting · mobil «iç-içə» skrinşotları.

## 2026-08-18 — N3 hazırlıq yekunu
1. ☑ N3 analiz+spec+web-araşdırma+Agromanager №2 çıxarışı (fərziyyə təsdiq — yanacaq/texnika-reyestri rəqibdə YOXDUR; N3 fərqləndiricidir). → [[log]] 18.08·1–4
2. ◐ **N3 Yanacaq + doza xətti 27.08 sessiyası TAM ([[log]] 27.08·5–·22)** — kod+test+Handoff+QA bitdi; №6 çıxarış nəticəsi 27.08·22 İŞLƏNDİ (silsilə bağlı). Klik-tur 28.08 TAM BİTDİ (6/6 ✓ — sahib ekran-sübutları, [[log]] 28.08·2). Qalan: telefon real-cihaz testi.
3. ☐ [nit·rəqibdən] Baraban-tutumu × çən sayı → işçi məhlul həcmi törəməsi (R-36 doza modelinə).
4. ☐ [nit·rəqibdən] Texnika kartına tarix-əsaslı texniki-müayinə/sığorta sahəsi (motor-saat baxımını əvəz etmir, tamamlayır).
5. ☐ [v2·N3] Norma iş-növü səviyyəsində (v1 texnika-səviyyəli l/saat) · sürücü qənaət/artıq-sərf kəsimi.
6. ☑ **[TƏSDİQLİ·N3·27.08 #5] Sİ Tamamlama «yanacaq (L)» → avto-YN — 27.08 İCRA OLUNDU + E2E PASS ([[log]] 27.08·5).**
7. ☐ [v2·QƏRAR·27.08 #8 — sahib: «gələcəkdə baxarıq»] Qiymətləndirmə metodu: FIFO vs ORTA ÇƏKİLİ — global konfiq (yanacaq+materiallar). ⚠ RETRO-MƏSƏLƏ: dəyər canlı hesablandığından sadə konfiq BÜTÜN keçmişi yenidən hesablayar; düzgün həll KEÇİD TARİXİ ilədir (metod yalnız irəliyə, köhnə qeydlər köhnə metodla donur). FIFO-ya paralel 2-ci hesablama qatı = orta həcmli iş — analiz §11.
7a. ☑ **[UX-PRİNSİP → 28.08 TAM İCRA] Bütün böyük selectlər AXTARIŞLI seçimə keçdi** — 6 raundda 53 seçim (mkSel generatoru; [[log]] 28.08·15–·26): tərəf/müştəri/material/işçi/texnika/kvartal/sort/məhsul/tara-yer + bütün sətir-selectləri; «+ Yeni işçi» mərkəzi (__newW guard); 2-klik və aşağı-uzanma fix; kvartal sıralaması qlobal (kvOptsSorted). QALIQ: generik reyestr-modalının VAHİD sahəsi (catAdd daxili — ayrıca iş) · tara from/to köhnə display:none selectlərin təmizliyi.t yararsızlaşır. Namizədlər: texnika/Sİ/kvartal/tərəf/material/şəxs selectləri. Tədricən, modul-modul.
7b. ☑ [27.08 tur-6 HƏLL] Fertiqasiya = ayrıca iş növü «Fertiqasiya (suvarma+dərman)» baseTaskDefs-ə əlavə olundu (bir qeyd, iki fakt). «Tətbiq üsulu» sahəsi ideyası bağlandı — növ-kataloq yolu seçildi. **№3 çıxarışla sənaye-təsdiqli** (Agromanager: Fertigatie=tip ID 5; suvarma hadisə-uçotu onlarda YOXDUR → fərqləndirici).
7c. ☐ [namizəd·№3 çıxarış 27.08] Doza-bloku xırdaları: solL yanında törəmə «L/ha» göstəricisi (aqronom dili) · fertiqasiya qeydində solL=suvarma suyu həcmi konvensiyası (sənədləşdir) · göllər genişlənəndə kvartala su-mühafizə bayrağı (onlarda süjet atributu). MVP-dənkənar.
7d. ☑ **[BAĞLANDI 29.08 — sahib «lazım deyilsə bağla» səlahiyyəti ilə, əsaslar [[log]] 29.08·4]** İpucu özü 27.08·19-da icra olunub; qalan aç/söndür paneli LƏG̲V — yoxlamalar bloklamadığı + həddlər konfiq olduğu + audit-izi zəiflətdiyi üçün.
7e. ◐ [QƏRAR 29.08, araşdırma-əsaslı — [[log]] 29.08·4] **Doldurma SIRASI ipucu İCRA OLUNDU** (WALES: toz→qarışdır→maye→EC→surfaktant; DOZA blokunda) · partiya-girişi v2 (GlobalGAP izi — N8 giriş tərəfi ilə birgə) · «neçə ha» v2 (7c konvensiyasına bağlı) · qalıq-maye BAĞLI (AZ tələbi yox; global-v2 qeydi). Orijinal namizəd siyahısı: Çən-qarışığı dərsləri: qalıq maye (Restvloeistof — bizdə yoxdur, sertifikat soruşur) · preparatların doldurma SIRASI (toz→maye→yağ) · preparat PARTİYA-girişi (N8 lot modelinin giriş tərəfi) · «bu çənlə neçə ha örtdüm» düsturu (litr→ha→doza; R-36 faiz modeli dəyişmir — yalnız tələb yaransa) · K1 qaydası: boş kataloqa bağlı məcburi select SƏSSİZ kilidləməsin (aydın mesaj + inline-yarat) · R-42 dərsi: kilidləmədə alt-qeydlər (çən/partiya) son sənəddə görünməlidir (onlarda itir — orfan buraxır).
7f. ☐ **[v2 — sahib qərarı 29.08]** [namizəd·№6 çıxarış 27.08, gələcək-modul] Müşahidə/scouting modulu: sadə model (ad + GPS-nöqtə + rəqəm + radius; kataloqsuz) + heatmap-əfsanə UX-i · foto NÖQTƏ-səviyyəli (onlarda kampaniya-səviyyəli — zəiflik) · müşahidə→iş-qeydi körpüsü ([]heç kimdə yoxdur — FƏRQLƏNDİRİCİ) · AKTİV MADDƏLƏR cəmi (kq/ha — sertifikat auditi; kvartal-pasporta blok) · limit cədvəli: doza·interval·PHI əl-doldurma (AZ-də dövlət reyestri yoxdur — №6 sübutu) · kvartal-pasport PDF/Excel server-side + tarix-aralığı yanaşması · SOFT-DELETE qaydası: silinmiş qeydə birbaşa giriş də bağlanmalıdır (onlarda URL-lə açılır — əks-dərs; bizim tombstone-a QA-yoxlama sətri).
8. ☑ [UX·27.08 #6 — 27.08 İCRA OLUNDU: 81 yer, nit-yığın turu ([[log]] 27.08·21); tick 28.08 sinxronunda qoyuldu] **QLOBAL kontrast keçidi:** bütün #94a3b8 köməkçi/qalıq mətnlər gözdən keçirilsin (kassa qalığı, modal alt-yazılar, «dəyəri» tipli sətirlər) — minimum #64748b; rəqəm daşıyan hamısı tündə.
9. ☐ [v2·N3·27.08 #14] YN-jurnalda gün/tərəf qruplaşdırma görünüşü (sətir-sətir qalır, vizual yığcamlıq).
10. ☐ [v2·N3] YN-qəbz ləğvi (v1: səhv sayımla düzəldilir).
11. ☐ [v2] **Dövr kilidi** — ƏSAS ƏHATƏ 28.08 TAM OLDU + sahib test etdi ✓ ([[log]] 28.08·6–·7). v2-yə qalan: «ayı bağla» sihirbazı · lot yaratma/bağlama guard-ı. ~~Mobil paritet borcu~~ → 28.08·8 REBUILD ilə BAĞLANDI.

## ⭐ BİZNES QAYDASI — bağ sayı = lisenziya (sahib, 17.08.2026)
Sahibkar istədiyi zaman yeni bağ yarada bilməyəcək: **hər yeni bağ = yeni biznes = əlavə ödəniş.** Hər müştəriyə neçə bağ icazəsi verilibsə, o qədər yarada bilər (bag-limit lisenziya parametridir). Prototipdə gözlənti: limit dolanda «Yeni bağ yarat» ya gizlənir, ya da «əlavə bağ üçün bizimlə əlaqə» ekranına aparır — satış nöqtəsidir, adi düymə deyil. Backend handoff-a lisenziya sahəsi kimi düşməlidir (məs. `farmLimit: N`). Status: qeydə alındı, hələ KODLANMAYIB — dizayn/axın sahiblə razılaşdırılacaq.

## 2026-08-16 (axşam) — QA MASTER yekunu + 3 fix ☑
1. ☑ QA MASTER 5 mərhələ icra olundu (hesabat/QA TAM HESABAT - 2026-08-16.md); reqressiya 0; JS-ERR 0.
2. ☑ 3 bug FIX (sahib təsdiqi ilə): «Yeni bağ» şərh-udması · drawerSave 400ms ikiqat-klik kilidi · login email-qapısı (qeydsiz gunel@/tural@ girişi bağlandı). MS-062 retro-test qeydi ləğv olundu. Smoke 6/6 PASS.
3. ☑ Regression Checklist: #134–153 köçürüldü + 5 köhnəlmiş işarə (updated 2026-08-16).
4. ☑ **MOBİL ×4 rebuild — 27.08 İCRA OLUNDU** (16.08 3-fix + YN-modul + 27.08 düzəlişləri + #5; pusher v3 blank-fix; [[log]] 27.08·5).
5. ☑ **Baza-data qarışığı QA-sı İCRA OLUNDU (17.08):** 18/18 PASS · ERR 0 · yeni bug yox (B1 baza-əkmə · B2 tombstone · B3 sort-deaktiv · B4 legacy · B5 override + reload); f1 baza bağı təmizləndi, yedək QABAZA-20260817. → hesabat/QA MASTER M4 §4.2
6. ☐ Əl klik-turu: hesabat/QA - el yoxlama siyahisi.md (34 qismən; 5 vacibi başda).
7. ☐ Açıq nit/sual yığını — **27.08 SESSİYADA BAĞLANDI:** ☑ tt-unit ☑ kassa-blok mesajı (mövcud idi — yoxlanıldı) ☑ sub-mətn kontrastı (81 yer) ☑ ikon ölçüləri (32/44) ☑ 1900-tarix (amber) ☑ işçi-formada bağ (etiket) ☑ orphan-çip qısayolu+anbara-qaytar ☑ rəqib-qənimətləri (müayinə-tarixi + baraban-təklif) ☑ **anbar-CSV+orphan sütunu (27.08·16)** ☑ **527-limit (maxLength 90, generik modal)** ☑ **mobil input 16px (pointer:coarse)**. **QALAN:** toast-qalığı (tərif tapılmadı — təkrar-müşahidə lazımdır) · seksiya-cəm uğur-tonu · ilk-əkmədə tutum-paneli [sual] · bağ-limit əlaqə-realı · N9 ixrac-bayrağı razılaşması · N2 operator-retro ssenarisi · «Köçürmə» axını · işçi-bağ SELECT (v2). №40 clip-modal 17.08-də BAĞLANDI.

## 2026-08-16 — Tarix-fix + MOBİL rebuild ☑ (sahib təsdiqli plan)
1. ☑ **Tarix-donması APP-GENELİ HƏLL OLUNDU (16.08):** 37 kontrollu date-input «sərbəst + data-dval sync» patternə keçdi (14.08·6-nın generikləşməsi; oradakı QALAN RİSK bağlandı). → [[log]] 16.08·1
2. ☑ **MOBİL ×4 rebuild (16.08):** 1 537 124 bayt ×2 + iphone 1.6 MB + support.js sinxron; round-trip PASS. 10.08-dən yığılan borc bağlandı (N2 + N1 son + N5 + 13.08 fixləri + N8/N9 + tarix-fix).
3. ☑ **Sahib:** tarix-təqvim 28.08 TAM (5/5) + N8/N9 turu 28.08 BAĞLANDI (A–C/F 14.08 raundları + D/E kod-yoxlaması 8/8 PASS, [[log]] 28.08·13).
4. ◐ **N3 Yanacaq** — ANALİZ+SPEC 18.08 HAZIR (`hesabat/N3 Yanacaq analiz - 2026-08-18.md` §8–10; S1–S7 cavablandı, R-46–R-49) → kod növbədə.

## 2026-08-14 — Sahib SƏHƏR tapşırıqları (yaddaş, VACİB — sahib öz sözü ilə)
1. ☑ **N8 — İCRA OLUNDU 14.08 (spec+kod+12 sahib tapıntısı bağlandı; Handoff §5b; [[log]] 14.08·2–7).** Orijinal tələb: məhsul yığılıb soyuducuya GÖNDƏRİLİR — hələ SATIŞ YOXDUR («müştəri çıxanda satarıq» / «4 ay saxlanıb baha satılacaq»). Bu müddətdə lotun xərcləri yığılır: logistika · soyuducuda qalma haqqı · çeşidləmə · tara və s. **Sahib tələbi: bu əməliyyatları GƏLİR YAZMADAN qeyd etmək mümkün olmalıdır.** Sonra satış olanda lotun yığılmış xərcləri həmin satışın partiya kartına keçməlidir.
   - ⚠ Memarlıq nəticəsi: indiki N5 xərci SATIŞA bağlayır (gsLinks→saleId) — satış olmayanda bağlamağa yer yoxdur. Deməli «lot/saxlama partiyası» ayrıca varlıq olmalıdır (yığım→lot→[xərclər]→satış), satış lota İSTİNAD edir. Bu, close/lock dizaynına da təsir edir: bağlanan LOT ola bilər, sənəd yox.
   - Əlaqə: ⏸N6 (3-cü tərəf anbar) + ⏸N7 (soyuducu xərc bloku) mövzuları bununla QİSMƏN AKTİVLƏŞİR — Agromanager lot modelinə baxış (aşağıda 2-ci bənd) birbaşa giriş materialıdır.
2. ☑ **N9 — İCRA OLUNDU 14.08 (isExport quşu reyestrdə + təyinat sahəsi; Handoff §5b R-44).** Orijinal tələb: ixrac zamanı HARA ixrac olunduğu qeyd edilməlidir (ölkə/bazar; satış sənədində məcburi sahə). Hesabatlarda təyinat üzrə kəsim mümkün olsun.

## SABAH — 2026-08-14 planı (sahib 13.08 axşam, 3 tapşırıq)
1. ☑ **«Satış nə zaman bitməlidir» → HƏLL OLUNDU 14.08 (lot close/lock, R-42 — Sahib-only yekun + səbəbli reopen).** Köhnə qoyuluş: satış/göndərmə sənədinə BAĞLANMA (close/lock) statusu — bağlanandan sonra ona xərc bağlamaq OLMAZ (partiya kartı yekunlaşır). Dizayn sualları: kim bağlayır (Sahib?) · nə vaxt (ödəniş tam alınanda? əl ilə? müddətlə?) · bağlı karta retro-xərc istisna axını · kartda «YEKUN» etiketi. → sahib təsdiqi → kod. (N5-in davamı.)
2. ☑ **Agromanager DEMO — İCRA OLUNDU (14.08, istifadəçi Claude Code ilə; paket `uploads/hesabat/`).** Köhnə qoyuluş: giriş verilib — Claude Code ilə istənilən ekran/axın çıxarılacaq. Bizdən BAXIŞ SİYAHISI (namizədlər): partiya/lot bağlanma (close) axını · leeggoed/tara balans ekranları · faktura-tara netting UI · soyuducu/çeşidləmə xərcinin yüklərə bölgü ekranı · sayım axını · göndərmə kartı görünüşü.
3. ☑ Wiki sinxronu — 13.08 axşam icra olundu ([[log]] 13.08·1–5).
4. ☐ N3 Yanacaq (əvvəl analiz) — close/lock-dan sonra.
5. ☑ (→ 16.08 İCRA OLUNDU) MOBİL ×4 batch rebuild (10.08-dən yığın: perf + avto-audit + N2 + N1 + N5 + 13.08 fix-ləri).
6. ☑ Klik-tur (29 addım, `hesabat/Klik-tur Tara+N5 - 2026-08-13.dc.html`): 13.08 iki raundda 16 tapıntı İCRA OLUNDU — qalan addımlar 28.08 kod-yoxlaması ilə BAĞLANDI ([[log]] 28.08·13).

## SABAH — 2026-08-12 planı (sahib təsdiqi ilə)
1. ☑ **MOBİL ×4 rebuild İCRA OLUNDU (12.08)** — 1 329 685 bayt ×2 + iphone 1.4 MB; round-trip PASS; support.js sinxron. → [[log]] 12.08·3
2. ◐ **N1 Tara uçotu — KOD 12.08 İCRA OLUNDU** ([[log]] 12.08·4, 12.08·5; spec `hesabat/N1 Tara dizayn - 2026-08-12.md`): Anbar→«Tara» tabı · növlər reyestr-CRUD · TA-qəbzlər (7 növ+sayım) · törəmə balans+mənfi-blok · itki/əskik→avto-ziyan · depozit-izləmə+açıq-depozit blok · ALİŞ→SƏRMAYƏ in-modal (nağd/nisyə) · export-maya/gəlir avto-dolu formlar · «qayıtmır» siqnalı (cfgTaraDays 30). QALAN: sahib klik-turu (davam) · MOBİL batch. Ardınca **N3 Yanacaq**.
   - GƏLƏCƏK (sahib 12.08, MVP-dənkənar): «Yeşik istehsalı» modulu — 9-cu qəbz növü (İstehsal: material sərfi → hazır yeşik balansa). Model hazırdır, sahib istəyəndə açılır.
   - ☑ N5 «Partiya mayası» — **13.08 İCRA OLUNDU** ([[log]] 13.08·1–5; spec: Handoff §N5; açıq bölgü sualı CAVABLANDI — çəkiyə görə avto). Qalan: satışın bağlanması (close/lock) — ↑ 14.08 №1. Göndərilən yükün TAM mayası — istehsal (çəki × sort mayası) + logistika + soyuducu + çeşidləmə + qayıtmayan tara — satış sənədinə bağlı (xerc-ə «satışa bağla GS-№» + satış detalında partiya-kart + net mənfəət). Açıq dizayn sualı: bir faktura bir neçə yükü əhatə edəndə bölgü (çəkiyə görə pay?).
3. Gözləmədə: Göllər məlumatı · S6 reyestr seçimi · aqronom cavabları · G3 iPhone · median gigiyenası (sahib əl işi).
4. ☑ **Rəqib analizi — Agromanager (BE) İCRA OLUNDU (12.08, sahib istəyi, plandankənar):** sayt + 5 transkript → research faylı. Qərarlar: A1/A2 ✅ → N1 girişi · A3 ⏸ təxirə · A4 ✅ qrup-səviyyə redaksiyası + zədəli-yeşik izi yaddaşda. → [[log]] 12.08·1

## 2026-08-11 — Müsahibə №1 namizədləri (sahib təsdiqi ilə, research → backlog)
> Mənbə: [[Görüş - Səlahəddin bəy 2026-08-11]]. N4 (GPS — «hələki ehtiyac yoxdur») və N5 (plan→təsdiq — «gündəlik axın olduğu kimi qalsın») sahib tərəfindən RƏDD; N6/N7 seçilmədi — research-də qalır.
1. ☐ **N1 — Tara/qablaşdırma uçotu:** bim/yeşik/palet/künclük/bant/klips — giriş-çıxış, kimdə/harada (3-cü tərəf anbar daxil), itki; birdəfəlik export tarası mayaya. Yeni varlıq — material FIFO-suna sıxışdırılmır.
2. ☐ **N3 — Yanacaq uçotu:** partiya + texnikaya/işə sərfiyyat bağlantısı, qalıq nəzarəti.
3. ☑ **N2 — DESKTOP TAM BİTDİ + SAHİB CANLI RƏYİ İLƏ CİLALANDI (11.08 axşam)** ([[log]] 11.08·5–8): modal forma · dirty-Saxla · boş gün icazəsi · retro-TƏSDİQ (Sahibdən) · 3-vəziyyətli banner · axtarışlı çox-seçim (taglar çıxarıldı, seçilənlər siyahı başında) · adbaad AYLIQ təyinat (plannedStaff → Tamamla avto-dolur) · sürücü ikiqat-sayılma qadağası · «Gəldi/İşdə» etiket ayrımı · Mirzə-filtri düzəldi (bütün daimi işçilər + sürücü günləri). QALAN: MOBİL batch (12.08 №1).

## ⚠ 2026-08-10 — HANDOFF SİNXRONU ✅ (sahib təsdiqi ilə)
0. ☑ **Backend Handoff §5a** — 22.07→08.08 dəyişiklikləri köçdü (D-23 · D-12 · replant · №16 · Göllər · Məhsullar · U1–U2 · R3 · gəlir növü · Reyestr 2.0) + RBAC/R-21 genişlənməsi (U4 borcu bağlandı: 3 qapı + server DENY-default/ID-scope tövsiyəsi) + **Cost Price.md ziddiyyəti düzəldi** (ağac-sayı → ÇƏKİ bölgüsü; ölü 0.37 bloku çıxdı). Qalan handoff borcu: kapital-qoyuluş inteqrasiyası spec-i · .xlsx formatları.

## ⚠ 2026-08-08 — U3 İCRA OLUNDU ◐ + klik-tur gözlənilir
1. ◐ **U3 bağ-əhatə + «Baxır» dərin düymələr — kod 08.08 İCRA OLUNDU** ([[log]] 08.08·1): mərkəzi bağ-qapısı · seçici filtri · «Yeni bağ» gizli · Ödə/Tamamla/Davam et/sayım/transfer ◐-də gizli. Qalan: kapital-qoyuluş inteqrasiyası (Backend) · server R-21 · MOBİL rebuild (klik-turla batch).
2. ☑ **Sahib klik-turu İCRA OLUNDU (11.08, sahib öz sözü ilə):** operator yaradıldı → icazələr verildi → yoxlanıldı; problem BİLDİRİLMƏDİ (U1–U3 sahib təsdiqi). 12 addımlıq interaktiv yoxlama səhifəsi: `hesabat/Klik-tur 2026-08-11.dc.html`.
3. Növbədə: Göllər (sahib məlumatı) · S6 import · «hər reyestr bağ-bağ» · təmiz başlanğıc · S2d qrafik.

## ⚠ 2026-08-05 (GECƏ YEKUNU) — SİSTEM İNTİZAMI GÜNÜ ☑ — hamısı [[log]] 05.08 · 1–18
1. ☑ **Reyestr 2.0 (R1–R4, «böyük task»):** canlı Balans · Ünvan/VÖEN/Qeyd sütunları · detal modalı 8 tabda + əlaqəli canlı qeydlər · baza tərəflərdə override-edit + tombstone silmə · 3-pilləli silmə (borc→BLOK / istifadə→amber say / təmiz→sərbəst) · sort başlıqları · tel: linklər · 45-simvol kəsmə.
2. ☑ **İşçi qatları:** izah bannerləri · aylıq maaşlı dublikatı «Günəmuzd kateqoriyaları»ndan çıxdı · deaktiv açarı İşçilər tabına gəldi · rol matrisi REAL rollara endi · «Sistem girişi» adı + user↔işçi körpüsü.
3. ☑ **U1+U2 istifadəçi idarəetməsi:** istifadəçi CRUD (e-poçtla giriş, parolsuz demo, deaktiv=giriş bloku) · yeni rol yaratmaq · rol icazə MODALI (Görmür/Baxır/Tam) · MƏRKƏZİ VIEW-QAPISI (icazəsiz modul render olunmur) · MƏRKƏZİ YAZI-QAPISI (persistUser: «Baxır» modulda HEÇ NƏ yazılmır — sahibin «1 ₼ borc ödədim» sübutundan sonra).
4. ☑ **Tənzimləmələr 2.0:** 4 bölmə kartı · sadə dil · dəyişikliklər auditə · norma-altı pəncərə güzgüsü («default» yazıları sahib istəyi ilə yığışdırıldı, yalnız səviyyə adlarında).
5. ☑ **Məhsullar real reyestr + kateqoriya kataloqu:** add/edit/sil/deaktiv · seçimlər canlı (kvartal/əkmə/sort formaları) · FAO-üslublu idarə olunan kateqoriya siyahısı · Məhsullar tabında çip-zolaq (filtr+idarə) · «Kateqoriyalar»→«Maliyyə kateqoriyaları» (tip çipləri + tip-seçicili yeni qeyd).
6. ☑ **Gəlir NÖVÜ:** Məhsul satışı / Xidmət-Digər gəlir (kateqoriya+məbləğ; satış cədvəli-maya təhrif olunmur; Gəlir səhifəsində ayrıca kart; Kanal digər-gəlirdə gizli) + kassa çatışmayanda «Sahibkar qoyuluşu yaz (mədaxil)» qısayolu — sahib təsdiqi: mövcud MƏDAXILƏ prefill yolu, yeni anlayış deyil.
7. ☑ **2 KRİTİK öz-tapıntı:** persist «üçlüyü» əslində ÜÇ NÖQTƏdir (K1 + setState yükləməsi + persistUser xəritəsi) — 3 açar yükləmədə çatışmırdı, düzəldi · TDZ (_canWriteReg) xətası.
8. ☑ **MOBİL ×4 rebuild (gecə):** 1 284 164 bayt ×2 + iphone 1.4 MB; round-trip PASS, ERR 0.

**SABAHA (06.08):**
1. ☐ **Sahib klik-turu** — bugünkü BÜTÜN yeniliklər: rol/icazə ssenariləri (yeni istifadəçi → Baxır → yazı-qapısı), gəlir növü, Məhsullar/kateqoriyalar, Tənzimləmələr.
2. ☐ **Göllər bölməsi** — sahib ətraflı məlumat verəcək («plana yaz, qalsın»).
3. ☐ **S6 import** (CSV+copy-paste; hansı reyestrdən — sahib seçimi).
4. ☐ **«Hər reyestr bağ-bağ» prinsipi** — ayrıca S-iş, sahiblə dizayn.
5. ◐ **U3 bağ-əhatə tətbiqi + «Baxır» dərin form-bloku — 08.08 İCRA OLUNDU** (↑2026-08-08 bölməsi); qalan: kapital-qoyuluş inteqrasiyası + server R-21.
6. ☐ **«Təmiz başlanğıc»** (demo seed-lərin çıxarılması) · S2d maaş qrafiki narazılığı (28.07).

## ⚠ 2026-08-04 (AXŞAM YEKUNU) — S5 KLİK-TURU TAM KEÇDİ ☑ — S5 BAĞLANDI
1. ☑ **Klik-tur A/B (Ziyan + sayım):** keçdi — 8 düzəliş: «Nə itib/Təsvir/Səbəb» ayrılması · mənfi işarə getdi · kartlar 4→3 · **Sayım fərqi ayrıca kateqoriya** · texnika qeydində maşın adı · eyni-gün sıra + saat · səbəb qabarıq · **iqtisadi/təbii TAMAM yığışdırıldı**.
2. ☑ **Ziyan görünürlüyü (sahib A+B qərarı):** Dashboard maliyyə sırasında 4-cü kart (siqnal-zolaq variantı rədd edildi) + Gəlir xülasəsində amber info-sətir. Ziyan məsrəf DEYİL prinsipi qorunur.
3. ☑ **Klik-tur C (replant) — 3 bug tapıldı/bağlandı:** ikiqat doldurma (boş-yer limiti + avto-möhür + geri-açılma) · itki bölgüsü mərkəzləşdi (lossRowAllocOf — xronoloji, canlıya cap) · itki qeydi silmə düyməsi. Sahibin yanlış 280 Fuji replantı assistant tərəfindən storage-də təmizləndi (probe → sil → probe təsdiqi). Checklist #129–131.
4. ☑ **Klik-tur D (proqnoz maya):** sahib «bənövşəyi blok işləyir» — PASS, düzəliş tələb olunmadı.
5. ☑ **MOBİL ×4 REBUILD — 05.08 İCRA OLUNDU:** tpl+logic root DC-dən çıxarılıb skeletlərə (×2, 1 199 797 bayt, round-trip assert PASS) + iphone bundle (1.3 MB); load-test ERR 0. src.html köhnə artefakt — toxunulmadı. → [[log]]
6. ☑ **BÖYÜK TASK: Reyestr 2.0 — R1–R4 TAM İCRA OLUNDU (05.08):** R1 canlı Balans + real sahələr + Göllər CRUD · R2 detal modalı 8 tabda + əlaqəli canlı qeydlər · R3 baza override-edit (userRegPartyEdits) + baza tombstone silmə (userRegBaseDel) + 3-pilləli qayda (borc→BLOK / istifadə→amber / təmiz→sərbəst) · R4 sort başlıqları + tel: linklər. Mobil ×4 rebuild edildi. Plan: `hesabat/Reyestr auditi və plan - 2026-08-05.md`.
6a. ◐ **Sahib canlı R1 rəyi (05.08) — 2 tur, hamısı düzəldi:** tur 1: balans kliki İŞARƏYƏ görə (müsbət→arK, mənfi→apK) · placeholder-lər · kvartal çipləri ARDICIL. Tur 2: Ünvan/VÖEN/Qeyd AYRICA SÜTUN (alt-yazı rədd edildi) + **sətrə-klik TƏRƏF DETAL modalı** (bütün sahələr + canlı balans + Redaktə/Sil) — R2-nin ilk parçası vaxtından əvvəl gəldi.
6b. ☐ **GÖLLƏR — AYRICA BÖYÜK BÖLMƏ (sahib 05.08): «mən ətraflı məlumat verəndə düzəldərik — plana yaz, qalsın».** R1 CRUD-u İLKİN versiyadır (cədvəl bütün sahələri göstərmir) — sahib məlumatı gələnə qədər toxunulmur; sonra ayrıca bölmə dizaynı (su mənbələri + suvarma əlaqəsi + detal).
7. **Növbədə:** S6 import (CSV+paste; reyestr seçimi sahibdən) · «hər reyestr bağ-bağ» prinsipi (↓bax) · S2d qrafik narazlığı (28.07).

## ⚠ 2026-08-04 — №16 NORMA QATI İCRA OLUNDU ☑ + yeni prinsip sualı
1. ☑ **Norma bloku aydın dil (sahib 2 rəyi):** detal sətir-sətir (işçi sayı · yığmalı idilər N×norma · faktiki yığıblar · normadan az + % · «Norma haradan» · səbəb ayrıca); köhnə qeydlərdə say workers[].count-dan törəyir; jurnal tooltip eyni dildə.
2. ☑ **№16 Norma qatı:** Reyestr → Əməliyyatlarda «Norma — adambaşı/gün» sütunu BAĞ-BAĞ (userTaskNorm; prioritet: öz bağ → digər bağdan miras → son-10 median) + Tənzimləmələrdə «Norma kənarlaşma həddi (%)» (cfgNormPct, default 20) + mənbə etiketi Tamamla/detalda + yaradılış/edit modalında norma sahəsi (sahib: «add zamanı da olmalıdır»). Roadmap Faza 3 №16 v1 QAPANDI. → [[log]], Checklist #128.
3. ☐ **YENİ PRİNSİP (sahib 04.08, dizayn müzakirəsi gözləyir — BÖYÜK İŞ):** «hər reyestr bağ-bağ olsun — ikinci bağ yaradılanda birincidən köçürülsün, sonra hər bağ öz yaddaşında dəyişsin» (misal: günəmuzd kateqoriyaları bağ-bağ fərqli). İndiki hal: işçilər/texnika bağ-stamplı, kataloqlar (işçi kateqoriyaları, materiallar, əməliyyatlar, sortlar) QLOBALDIR. S-səviyyə restrukturizasiya — scope sahiblə; norma sahəsi bu prinsipin işlək nümunəsidir.
   - **↻ DƏYİŞDİ (sahib 23.09):** yeni bağ yaradılanda digər bağın reyestri **KÖÇÜRÜLMÜR** — yeni bağ yalnız SİSTEMİN statik baza datası ilə başlayır (baza kataloqlar: əməliyyat növləri, materiallar, sortlar, vahidlər, işçi kateqoriyaları və s.); sonra hər bağ öz reyestrini ayrıca aparır. Səbəb (sahib): hər bağ = ayrıca biznes/lisenziya; köçürmə başqa bağın xüsusi (və test/QA) qeydlərini daşıyır. **Tərəflər də bağ-bağ** (sahib 23.09: «hər biri ayrıdır, adı necə yazsa yazsın»); qalıq risk yalnız «Bütün bağlar» konsolidə görünüşündə (eyni təchizatçı iki adla iki sətir) — v2 namizədi: VÖEN/ad oxşarlığı xəbərdarlığı. · istəyə bağlı «X bağından seçərək gətir» — v2 namizədi.
4. ☐ **Median gigiyenası (qayda, kod yox):** test qeydlərini LƏĞV et — ləğvli qeyd norma pəncərəsinə düşmür.
5. **Qalan gündəm:** sahib klik-turu (S5: Ziyan/replant/proqnoz real qeydlə) → S6 import (CSV+paste təsdiqi + reyestr seçimi sahibdən). MOBİL rebuild günün sonunda batch.

## ⚠ 2026-08-03 — SAHİB CAVABLARI ☑ + qəpik düzəlişi
1. ☑ **B1–B5 QAPANDI (sahib: «b1-b5 ok»)** — hamısı default ilə: B1 Ting transferi bağlı · B2 ləğv=əks-transfer · B3 avto-əvəzləşdirmə yox · B4 maaş modalında tam siyahı · B5 25 000 ₼ interNet oxunuşu təsdiq.
2. ☑ **Deaktiv-switch yeri QAPANDI** — sahib meyli «tam çıxarsın, silmə var»; məsləhətçi əks-arqumenti (real data: Bəxtiyar V. 600 ₼ açıq maaş borcu; balans ADA görə işləyir — sil+yenidən yaz = ad fərqində tarixçə qırılır; mövsümi qayıdış 1-klik) → switch YALNIZ kateqoriyalar tabında qalır, İşçilər tabına əlavə OLUNMUR, silmə yanaşı yaşayır.
3. ☑ **Qəpik dəqiqliyi — fmt() qlobal** (sahib şəkillə): 0.20 ₼ «0 ₼» görünürdü → fmt qəpik saxlayır (tam ədəd dəyişməz), dislaymer silindi; mobil ×4 sinxron. → [[log]]
4. ☑ **S5 İCRA OLUNDU — D-23 Ziyan + Replant + D-12 Proqnoz (03.08):** ziyan jurnalı (itki=ziyan; tag+dəyər; əl qeydi; maya hovuzuna GİRMİR) · «Yenidən əkin» (rowSorts id-aware; filledBy; Backlog #8 QAPANDI) · proqnoz maya (əl input, PROQNOZ etiketi, fakt toxunulmaz). Real datada YAZISIZ simulyasiya PASS; mobil ×4 rebuild. → [[log]], [[Damage Journal]]
**5. NÖVBƏTİ: S6 — D-02 import.** ☑ **İCRA OLUNDU 29.08** ([[log]] 29.08·6; sahib 3 qərarı: 6 reyestr · boş-sahə-doldurma · hər tabda düymə). Kassa importu 2-ci mərhələdə (16.07 qərarı). **+29.08 GENİŞLƏNMƏ:** Sahə işləri jurnal-importu ✓ («köhnə qeyd» semantikası, [[log]] 29.08·7); import-xəritə qərarlı: anbar ilkin qalığı → növbəti · maliyyə → backend (tam-təsirli B) · ziyan/yanacaq → v2 · maya/audit → bilərəkdən yox.
6. ☑ **Sahib canlı raundu (03.08 günorta–gecə) — 8 tapıntı, HAMISI düzəldi (v2–v11):** ziyan-material real anbar/sahə əməliyyatı (FIFO dəyər, kontekstli mənbə) · Texnika=reyestr seçimi · KRİTİK persistUser bugu (userZiyan/LossMeta/Forecast xəritədə yox idi — 2 qeyd anbar izindən BƏRPA + FIFO dəyərlər) · sayım əskiyi→Ziyan avto · Ziyan tabı redizayn (filtr+detal+CSV; kartlar loss-run standartı) · texnika-xərc sətirdə/detalda görünür · anbar kart sol-accent klik bugu. → [[log]] v2–v11.
7. **SABAH (04.08):** sahib klik-turu (Ziyan/replant/proqnoz real qeydlə) → S6 import (sahib cavabları ilə). Açıq suallar: ziyan default-dəyər təklifi · proqnoz sort səviyyəsi · S2d qrafik narazlığı (28.07).
**Cavab gözləyənlər:** aqronom 3 cavabı · G3 telefon qalıqları (#72, #64–67) · ↑S4 sualları.

## ⚠ 2026-07-28 — SAHİB QEYDİ (yeni)
1. ☐ **S2d işçi ödəniş qrafiki — SAHİB NARAZIDIR (28.07): «hələ də yarımçıqdır, ürəyimi açmır — sonra dəyişərik».** Mövcud: config dövr+gün (default həftəlik·Cümə, təsdiqsiz) + briqada override + törəmə due. Yenidən baxılacaq — dizayn sahiblə birgə. S5-dən sonra gündəmə götür.

## ⚠ BUGÜN — 2026-07-22 — SAHİB CANLI-TEST RƏYİ İCRA OLUNDU ☑ (D-01 v2 + D-11 v2)
1. ☑ ① Dolu cərgə seçilən kimi AMBER tutum paneli (mövcud/tutum/boş yer + təlimat) + SARI tpr xanası «ağac sayını yazın!» — «yaşıl bannerdən əvvəl başa düşülmürdü» həll olundu.
2. ☑ ② Tutum məntiqi: ƏLAVƏ-də aşım amber xəbərdarlığı («mövcud+yeni=X — tutum ~C-dən artıq»), qəsdən bloksuz (tozlayıcı aralara əkilir — real praktika).
3. ☑ ④ Seksiyalı kvartalda da bütöv-cərgə çoxsort AÇIQ (sahib: «məcbur etmə»); göstərmə 1-ci seksiya xanasında, banner real yerləşməni deyir.
4. ☑ Eyni-sort mesajı adlandırıldı («Golden onsuz da bu cərgədədir → köhnə qeydi redaktə») — ③ cavabı: qırmızı DÜZDÜR, mesaj pis idi.
5. ☑ KRİTİK fix: törəmə baza+user əkmələri birgə görür (baza Golden + user Fuji əvvəl xəritəyə düşmürdü — sahibin öz datası aşkarladı).
6. ☑ D-11 v2: kontekst çipləri (KVARTAL/CƏRGƏLƏR/SORT/HAZIRDA) · səbəb kataloqu «+ Başqa səbəb…» ilə AÇIQ (persist) · audit diff-də «cərgə N» (21.07-də səhvən «var» deyilmişdi — indi həqiqətən var).
7. ☑ Sahib əl-testləri bitdi: ①–③ hamisi sınandı, 3-cü/4-cü/5-ci tapıntılar (boş yer · seksiya çipləri · ×0 yığını · əl-saylı baza reqressiyası) v4–v8-də bağlandı; 22.07 axşam 4-sort DEMO göstərildi — «aydındır» təsdiqi.
8. ☐ **REPLANT axını (yeni, 22.07 · 3-cü tapıntıdan) — SAHİB TƏSDİQİ 22.07: «100% edərik — dolu vurub çıxarıla bilər, başqa səbəbdən qırıla bilər, yenidən eyni sortu əkirlər; plana MÜTLƏQ yaz».** Canlı-0 cərgəyə EYNİ sortla yenidən əkin bir kliklə — tələb: törəmə/itki əkmə-id səviyyəsində uzlaşsın (yeni əkmənin sayına köhnə əkmənin itkisi düşməsin). S5-də D-23 ilə birgə dizayn.
**Cavablanmış S4 sualları:** (i) ☑ konfiq (21.07) · (ii) ☑ «heç vaxt məcbur etmə» → icra (22.07) · (iii) səbəb kataloqu açıq olduğu üçün köhnə «Çıxarılma» adı qala bilir — sahib etiraz etmədi, bağlı saylır.

## ⚠ 2026-07-21 — S4 AQRO PAKETİ İCRA OLUNDU ☑ (sahib: «davam edək; hər plandən sonra hesabat + özünü yoxla»)
1. ☑ **D-01 cərgədə çoxsortluluq** — seksiyasız kvartalda bütöv cərgəyə 2-ci+ sort (əl ağac sayı ilə, tozlayıcı/sınaq ssenarisi); rowSorts törəməsi; xəritə/detal/yığım zənciri; yol-göstərən hintlər. Seksiya-səviyyə onsuz da işləyirdi (kəşf).
2. ☑ **D-11 ağac çıxarılması** — səbəb kataloqu 5 (məhsuldar-deyil/mexaniki əlavə), opsional cərgə №si (validasiyalı) → xəritədə «−N itki», audit diff-də cərgə.
3. ☑ **D-14 intensivlik** — avto ağac/ha + təsnif (<400/400–1499/≥1500), kvartal detalı sətri, wizard canlı çip + əl override; məcburi input yox.
4. ☑ **D-21 wizard addım 4** — kəşf: tam redaktə 07-07-dən VARDI; əlavə: «Materialsız keç / Normaları geri qaytar» yolu.
5. ☑ **Özün-yoxlama (sahib tapşırığı):** 27 scripted assert PASS · ERR 0 · storage YAZISIZ (bayt-dəqiq) · 2 öz-bug sessiyada tutulub düzəldildi (loss cərgə-validasiyası rowRanges + lossQtyBad decouple). MOBİL ×2 (1 091 893) + iphone bundle, load-test ERR 0.
6. ☑ **Modul səhifə sinxronu — 22.07 İCRA OLUNDU:** [[Orchards and Land]] + [[Plantings and Seasons]] S4 callout-ları + [[index]] banneri (22.07 · 8).
**Sahibə suallar (S4):** (i) ☑ CAVABLANDI 21.07 — «konfiq olsun» → İCRA: cfgIntens1/2 Tənzimləmələrdə (default 400/1500); (ii) SEKSİYALI kvartalda bütöv-cərgə çoxsort — sahib əl-testdən sonra deyəcək (marşrut göndərilib); (iii) köhnə «Çıxarılma» adı — sahib əl-testdən sonra deyəcək.
**☑ QAPANDI 03.08 — S5 icra olundu (D-12 + D-23 + replant; bax 2026-08-03 bölməsi).** Sonra S6 import (D-02). **D-23 qeydi (sahib 22.07): ağac itkisi ƏSLİNDƏ ZİYANDIR — itki qeydləri ziyan jurnalında görünməli və ya seçilə bilməli; dizayn qurulanda sahiblə birgə qərar.**
**Cavab gözləyənlər (03.08 yeniləndi):** aqronom 3 cavabı · G3 telefon qalıqları (#72, #64–67) · ↑S4 sualları. ~~B1–B5 · deaktiv-switch~~ → 03.08 qapandı (↑).

## ⚠ BUGÜN — 2026-07-18 — S0 RUN №2 ☑ (sahib: «birinci reqressiya, sonra deyəcəyimi gözlə»)
1. ☑ **S0 RUN №2 + yeni-kod reqressiyası** — 32/32 PASS · ERR 0 · bayt-dəqiq bərpa · QA izi 0. Əhatə: Beh ×2 tam dövrə · S2d qrafik · Sürücü 4 blok · qalan-26-dan 15+ (#21/22/24/25/30/33/34/52/53/55/62-70…). Run-log: `hesabat/S0 run №2 - yeni-kod reqressiyası - 2026-07-18.md` → [[log]]
2. ☑ **★ F-R2 FIX — 2026-07-18 İCRA OLUNDU:** sürücü qeydinin №-si crew qeydindən SONRA hesablanır — sübut MS-047+MS-048 fərqli; Checklist #112 assert-i əlavə olundu. → [[log]]
3. ☑ **F-R1 — 2026-07-18 İCRA OLUNDU (sahib «indi düzəlt»):** tərəf-səviyyəli gecikmə/«bu gün» siqnalı yalnız AÇIQ nisyə qeydlərindən (_dueInMap ← nisyeRows); Fermer «2 gün»→«1 gün» sübutlu.
4. ☑ **xırda mətn — 2026-07-18 İCRA OLUNDU:** beh-li ləğv xəbərdarlığı «ödənişlərdən (beh / hədəfli / ümumi)».
5. ☑ **Sahib inline tapıntısı (günorta):** işçi modalında yad «PHI və doza» izahı — kök: generik quş-sahəsində hardcoded mətn (15.07-dən); izah artıq sahə-sahədir (chkHint): Sürücü → «ödəniş rejimi açılır». → [[log]] 18.07·3
6. ☑ **Sahib sürücü-testi 2 tapıntı:** ① sürücüdə Vəzifə sahəsi GİZLİ — avtomatik «Sürücü» («Sürücü · Sürücü» dublikatı da getdi) ② İşçilər tabında deaktiv işçi SOLĞUN (kök: dim açarı staff| yoxlanırdı, deaktivləşdirmə workers| yazır). → [[log]] 18.07·4. **AÇIQ SUAL sahibə:** deaktiv switch-i İşçilər tabına da çıxarılsın (indi yalnız İşçi kateqoriyaları tabındadır)?
7. ☑ **Backend Handoff sinxronu (16–18.07 borcu bağlandı):** R-37 Beh · R-38 işçi ödəniş qrafiki · R-39 sürücü əməyi + İşçi/Texnika varlıq sahələri (isDriver/payMode/hourRate · kind/driver) + iş qeydi aqreqatId/driver sətirləri + D-13 görünüş-qatı qeydi (R-31 altında) + F-R1/F-R2 server tələbləri + test-uyğunluq cədvəlinə 3 sətir.
8. **SONRA: sahibin yeni tapşırığı GÖZLƏNİLİR** (özü dedi); plan üzrə növbəti — S4 Aqro (D-01/11/14/21).
**Cavab gözləyənlər:** aqronom 3 cavabı · B1–B5 · G3 telefon qalıqları (#72, #64–67) · deaktiv-switch yeri (↑6).

## ⚠ BUGÜN — 2026-07-17 — SAHİB S2 ƏL-TESTİNİ ETDİ ☑ + F-N PAKETİ İCRA OLUNDU ☑
1. ☑ **S2 əl-testi (sahib özü)** — 5 tapıntı: due-çip bugu · jurnal detalı yoxdur · «56 nəfər·2 mənbə» açılışsız · verəcək filtri yoxdur · beh istəyi.
2. ☑ **F-N1** qeyd-səviyyəli due çipi (kök bug: tərəfin ən köhnə due-u hər sətrə düşürdü) — GS-008 «BU GÜN», GS-006 «gecikib 1 gün» sübutlu.
3. ☑ **F-N3** kassa jurnalı sətir-klik detal modalı (+ sütunlar qəpik-dəqiq — «−0» bugu).
4. ☑ **F-N4** avto əmək qeydində TƏRƏFİN AÇILIŞI (briqada·nəfər·qiymət, srcFw-dən).
5. ☑ **F-N5** Verəcək-kənar növ çipləri + sort + tarix aralığı cəmi; dashboard «İşçilərə borc» → İşçi/briqada filtri ilə.
6. ☐ **F-N2 — BEH (növbəti kod sessiyası):** plan hazır — `hesabat/Yeni paket planı` S2c. Nisyə satışda «Beh — indi alınan» + avto hədəfli ÖD (R-24 pattern). Sahib cavabı: alışda da OLSUN.
6b. ☐ **S2d — İŞÇİ ÖDƏNİŞ QRAFİKİ — SAHİB TƏSDİQLƏDİ (17.07):** web-araşdırmalı plan `hesabat/Yeni paket planı` S2d — default qrafik (həftəlik·gün) + briqada override + due avto törəyir → F-N5 cəmi/D-19 siqnalı/gecikmə işçilərdə işləyir. Sual: həftəlik gün defaultu (Cümə?).
7. Sonra: **S2b** (D-10 ödəyən icazəsi + paymentHistory təmizliyi) → **S3** (Anbar D-13 + Texnika D-06 web-araşdırma).
8. ☑ **Günorta raundu (sahib canlı):** F-N6 hədəfli «Ödəniş al» (qeyd sətrindən — rezerv modeli) · qəpik-dəqiqlik (0.50≠«1») · bənövşəyi sahibkar kartı+registr LƏĞV (jurnal dublikatı) · jurnal filtr-izahları · ÖD alınan/verilən + cəm zolağı.
9. ☑ **S2b İCRA OLUNDU:** D-10 «Kassadan ödəyər» bayrağı (İstifadəçilər + Aylıq maaşlı switch; Ödəyən siyahısı süzülür, Qəbul/Tapşıran toxunulmaz, cari istifadəçi həmişə) + paymentHistory ölü kodu silindi. Checklist #92–95.
10. ☑ **S2c + S2d İCRA OLUNDU (günorta 2):** Beh hər iki istiqamətdə (avto hədəfli ÖD, F-N6 rezerv modeli; validasiyalar) + işçi ödəniş qrafiki (config dövr+gün, törəmə due, briqada istisna çipi, dashboard «BU GÜN» siqnalı). Checklist #96–97. Test edilib, revert olunub.
11. **NÖVBƏTİ: S3** — D-13 anbar bölgüsü + D-06 texnika (web-araşdırma ilə, 1 sessiya).
**Cavab gözləyənlər:** aqronom 3 cavabı · B1–B5 · G3 telefon qalıqları (#72, #64–67).

## ⚠ BUGÜN — 2026-07-16 — ★ G3 CANLI RAUND №1 ☑ (sahib iPhone-da yoxladı: «normaldır» + 6 tapıntı-düzəliş)
1. ☑ **★ S-3 iOS avto-zoom** (input şrifti <16px → fokusda böyütmə; `maximum-scale=1`, 3 fayl) — S-1 select problemi ÇIXMADI.
2. ☑ **Audit → Məsrəf cədvəl formatı** (#74) · ☑ **dashboard→Balanslar kbSec keçidləri** (#76) · ☑ **«detal»→«Ətraflı bax» dili** · ☑ **★ Sahibkar çıxışı: kapital kartı + yerində tam registr, bağ-scoped** (#75; web araşdırma — owner's draw = equity, xərc deyil) · ☑ **kassa kartı izahı**. Hər addımda MOBİL rebuild ×2 + iphone bundle. → [[log]]
3. ☐ **G3 qalıqları:** #72 doza axını telefonda uçdan-uca · #64–67 mobil təsdiqi · sürtünmə siyahısı S-4… — sahib hesabatı GÖZLƏNİLİR.
4. ◐ **TAM reqressiya — S0 RUN №1 İCRA OLUNDU (16.07 axşam, scripted):** 45 yoxlama PASS + 5 qismən · **app bugu 0 · app-origin JS-ERR 0 · snapshot BAYT-DƏQİQ bərpa (109 835)** · 4 F-sual (F-S1…F-S4). 26 yoxlama bu run-da icra olunmadı (həmin sahələrdə kod G2-dən bəri dəyişməyib; çoxu S1–S2-də yenidən yoxlanacaq). Run-log: `hesabat/S0 reqressiya run-log - 2026-07-16.md`.
5. ☑ **Yeni paket PLANLAŞDIRILDI:** sahibin 23 bəndi → `hesabat/Yeni paket planı - 2026-07-16.md` (S0–S6 sıra + 12 sual CAVABLANDI: reqressiya birinci ✓ · sıra OK ✓ · import CSV+paste, 6 hədəf · status sadələşdir · kişi-default təsdiq · jurnal birləşdir · normaaltı = DÖVR SEÇİCİ (gün/həftə/ay) · icarə konfiq 180 · D-06 web-araşdırma · D-07 çoxrollu audit).
6. **NÖVBƏTİ SESSİYA:** S1 xırda paket (D-03/04/08/09/16/17/18/19) VƏ YA sahib istəsə S0 run №2 (qalan 26).

## SABAH (17.07) — BİRİNCİ İŞ — ☑ İCRA OLUNDU (yuxarıda BUGÜN 17.07)
1. **SAHİBƏ XATIRLAT: S2-nin əl-testi** (16.07 gecə edə bilmədi) — marşrut: ① Balanslar→Alacaq-kənar (başlıq=çip 23 463; çip klik→filtr; Bakı zəncir çipi) ② Nisyə kartı 3₼ + Bakı «BU GÜN» ③ Kassa hərəkətləri növ çipləri + ÖD ləğvi (tarixçə kartı yoxdur) ④ Dashboard «İşçilərə borc»→apK ⑤ örtülmüş qeyd ləğvi → amber xəbərdarlıq.
2. Sonra: **S2b** (D-10 ödəyən icazəsi + paymentHistory təmizliği) → **S3** (Anbar bölgüsü D-13 + Texnika D-06 web-araşdırma).

## ⚠ BUGÜN — 2026-07-16 (3-cü sessiya, AXŞAM) — ★ S1 XIRDA PAKET İCRA OLUNDU ☑
1. ☑ **D-17** meyvə ikonları LƏĞV → neytral «sprout» (şaftalıya cherry düşürdü — hardcoded 3 meyvə skalyar deyildi; 2 tərif nöqtəsi).
2. ☑ **D-09** icarə xəbərdarlıq həddi KONFİQ (`cfgLeaseDays`, default 180; Tənzimləmələrdə sətir; siqnal + kvartal-detal mesajı həddən oxuyur; persist + K1 validator).
3. ☑ **D-16** norma-altı DÖVR SEÇİCİSİ (`cfgNaPeriod`: bu gün / son 7 / son 30 / hamısı; Xəbərdarlıqlar tabında çiplər, seçim persist; dashboard «Norma altı işlər — son N gün» kartı da eyni pəncərə ilə sayir; jurnal filtri TOXUNULMAZ — tarixçə itmir).
4. ☑ **D-19** ödəniş GÜNÜ siqnalı — due=bu gün → amber «BU GÜN ödəniş günüdür» hər iki istiqamət (verəcək + alacaq-nisyə); gecikmə siqnalına toxunulmadı.
5. ☑ **D-18** ALIŞ nisyəsində tarix OPSİONAL (ulduz → «istəyə bağlı»; yazılsa keçmiş-blok + gecikmə çipləri işləyir; SATIŞ nisyəsində məcburilik QALIR).
6. ☑ **D-03** briqada sətrində cins default KİŞİ (4 init nöqtəsi: state + reset + opAddWorker + aqronom-toWork; qadın seçiləndə rateF avto düşmə davranışı toxunulmaz).
7. ☑ **D-08** «təsdiqlənmiş» etiketi UI-dan çıxarıldı (opsRows display-map → «tamamlandı»; data toxunulmaz — kağız-dəftər).
8. ☑ **D-04** CAVAB: header 🔔 dropdown YƏ DUBLİKAT SİYAHI DEYİL — yalnız canlı say + taba keçid (bellGo); tam siyahı yalnız tabdadır. Kod işi tələb olunmadı.
9. Lite-test: cfg default-lar ✓ · çiplər+persist ✓ · sprout ✓ · due-opsional/keçmiş-blok ✓ · gender-seçili ✓ · settings sətri ✓ · ERR 0. **MOBİL REBUILD ×2 (1 011 227 bayt) + iphone bundle (1119KB)** — mobil load-test: dashboard+nav+sprout, ERR 0.
10. **Checklist #77–82 əlavə olundu** (aşağıda). NÖVBƏTİ: S2 — D-07 çoxrollu audit + Kassa&Balanslar 2.0 (D-05/10/20/22 + F-S3 xəbərdarlıqlı ləğv).
11. ☑ **Sahibin canlı tapıntıları (16.07 gecə) — HAMISI DÜZƏLDİ + FAYL KÖKƏ KÖÇDÜ:** (a) **Fermer bugu** — yalnız nisyə satışı olan YENİ tərəf balans xəritəsinə düşmürdü (finLedger nAll→touch əlavəsi); (b) nisyə sətrində «BU GÜN ödəniş günü» ÇİPİ; (c) «bu gün» siqnalı müsbət-balanslı tərəfə də düşür (Bakı avans halı; _dueEligible helper); (d) D-16 seçicisi açıq etiketləndi + yalnız norma-altı siqnal olanda görünür; (e) **ikon-sürüşmə KÖKÜNDƏN həll olundu** — alert sətirlərinə rowKey (data-key) verildi, siyahı qısalanda köhnə lucide-svg başqa sətrin üstündə qalmır (DOM=data assert hər iki istiqamətdə ✓). **Bakı Marketləri 1₼ halı BUG DEYİL:** demo seed 12 400 başlanğıc borc + 40 000 nisyə = 52 400 ↔ 52 400 ödəniş — yeni 1 ₼ FIFO ilə açıq qalır və Alacaq-kənarda görünür; avans-şəffaflıq S2 №1. **⚠ PLATFORMA İNSİDENTİ + RELOKASİYA:** runtime yenilənməsi nəticəsində önizləmə kanalı uploads/ altındakı DC-ni açmırdı (ağ ekran; məzmun sağlam idi — mobil build sübutu) → **canonical fayl indi KÖKDƏDİR: `agri FMS.dc.html`**; uploads-dakı kopya sinxron arxivdir; support.js təzələndi (.bak saxlanılıb). MOBİL REBUILD ×2 (1 012 519 bayt) + iphone bundle. Bu tapıntıların hamsı canlı-test edildi (FXR/KEY-T logları).
**Cavab gözləyənlər:** aqronom 3 cavabı (doza konfiqi) · `hesabat/Sahib qərar sənədi - 2026-07-15.md` B1–B5 · G3 qalan yoxlamaların hesabatı.

## ⚠ BUGÜN — 2026-07-15 — HAMISI İCRA OLUNDU ☑ (doza + hədəf + maya redizaynı; fake sınaq təmizləndi)
1. ☑ **★ H2 DOZA UI (R-36, #72)** — aqronomu gözləmədən, hədd konfiqlə; + material modalında «Dərman / gübrə» quşu (PHI/doza sahələri yalnız seçiləndə).
2. ☑ **★ İş qeydində SORT + CƏRGƏ hədəfi (#73)** — avto əmək-haqqı düz sorta düşür; doza /ha real cərgə sahəsi ilə; jurnal/detal/Davam et daşıyır.
3. ☑ **★ MAYA TABI REDIZAYNI** — xülasə yuxarı + tək sıralanan cədvəl (çiplər + başlıq-sort) + sətir-klik detalı; 40-kvartal fake sınaqla yoxlandı, sahib «əla»; insertBefore fix (dinamik lucide qadağası); başlıqlar görünən. + Maya tabında «Yeni məsrəf»→«İxrac» · Sahibkar çıxışı yığcam · kvartal siyahısı bağ sırası. QA FAKE yazıldı və TƏMİZLƏNDİ (real data toxunulmaz). → [[log]]
4. **SABAH (sahib):** yeni datalar + mümkün «əməlli dəyişiklik» paketi — plan ona uyğunlaşacaq.
**Cavab gözləyənlər:** aqronom 3 cavabı (doza konfiqi) · **G3 iPhone raundu icra hesabatı** (S-1 + #64–67 + #72–73 mobil) · `hesabat/Sahib qərar sənədi - 2026-07-15.md` B1–B5.

## ⚠ BUGÜN — 2026-07-15 — H2 DOZA MODELİ İCRA OLUNDU ☑ · iPhone raundu BUGÜN
1. ☑ **★ H2 DOZA UI (R-36) — AQRONOMU GÖZLƏMƏDƏN icra olundu** (qərar + sahib təsdiqi: cavablar davranışı yox, PARAMETRLƏRİ dəyişir — hədd Tənzimləmələrdə konfiqdir, default ±20%): kataloqda dozaN/dozaU · Tamamlada «DOZA YOXLAMASI» (işçi məhlul + çən sayı · /100L yalnız məhlulla · /ha kvartal sahəsi ilə) · amber + MƏCBURİ SƏBƏB (blok yox) · dozaKen/solL/tankN · jurnal çipi + filtr + detal + Xəbərdarlıqlar siqnalı · audit. Checklist #72 (əl testi iPhone raundunda), Handoff R-36. MOBİL 985 720 bayt × 2. → [[log]]
2. ☐ **G3 — iPhone raundu BUGÜN (sahib: telefon əldədir):** S-1 select təsdiqi + A/B ssenari (səhər plan → axşam Tamamla) + #64–67 mobil yoxlanışı + **YENİ: #72 doza axını telefonda** (kataloqda dozalı material → alış → iş → Tamamla).
3. ☐ **Sahib qərar sənədi** — bütün açıq nöqtələr bir səhifədə: `hesabat/Sahib qərar sənədi - 2026-07-15.md` (14.07 (ii)–(v) + F-2 + doza hədd/format təsdiqləri) — cavablar [[Decisions]]-a.

## ⚠ BUGÜN — 2026-07-14 — HAMISI İCRA OLUNDU ☑ (2 sessiya + canlı UI raundu)
**1-ci sessiya:**
1. ☑ **★ ANBARLARARASI TRANSFER — İCRA OLUNDU** (yalnız «anbarda» · qiymət partiya ilə · avto bağlararası borc · istəyən/təhvil verən · FIFO bölgü paneli · TR-№). QİSMƏN miqdar icazəli; Ting kənar. Checklist #64, Handoff R-34. → [[log]]
2. ☑ Filtr qalıqları (Kassa hərəkətləri/Materiallar/Audit) + ☑ Gəlir/Sərmayə → Məsrəf cədvəl formatı. Checklist #65.
**2-ci sessiya (sahibin 5 screenshot + 6 taskı — KASSA/BALANS PAKETİ):**
3. ☑ Satış kanalları CANLI (bağ-scoped; statik demo paylar silindi) · ☑ balanslar (party,BAĞ) açarına keçdi — Test bağı tərtəmiz · ☑ bağlararası NƏT cütlər + «Qaytar» (əks-köçürmə prefill) · ☑ Balanslar 5 bölməli seçici (borclar ƏN YUXARI) · ☑ «Gecikmiş alacaq — nisyə» siqnalı (bizə gecikdirilən) · ☑ kassa kartları scoped. Checklist #66, Handoff R-35.
**Canlı UI/sual raundu:** ☑ İşçilər/Kvartal kartları simmetrik · ☑ kmv yerli çiplər ləğv · ☑ Ödəniş tarixçəsi (ÖD qəbz reyestri) vs Kassa kitabı fərqi izahlı + 3 demo sətir silindi + scoped · ☑ şəxs siyahıları QEYDİN BAĞINA süzüldü · ☑ pul çıxan hər kassa op-unda tapşıran+ödəyən (mədaxildə qəbul edən) · ☑ tab məsafəsi. Checklist #67.
**14.07 qərar nöqtələri (sahibdən təsdiq/cavab gözləyir):** (i) transferdə qismən miqdar qalsın? (icra: BƏLİ) · (ii) Ting transferi lazımdırsa 1 sətirlik açılış · (iii) transfer LƏĞVİ yoxdur — səhv əks-transferlə düzəlir (R-13 pariteti istənilsə ayrıca iş) · (iv) bağlararası borcda avto-əvəzləşdirmə YOXDUR (net göstərilir, ödəmə əks-köçürmə ilə) · (v) maaş modalı + kassa köçürməsində şəxs siyahısı QƏSDƏN süzgəcsizdir — süzmək istənirsə de · (vi) köhnə demo «Bağlar-arası» seed-ləri «alan borcludur» qaydası ilə oxundu → net Şamaxı→Quba 25 000 (köhnə 40k/15k bölgüsü yoxdur) · (vii) farmsız demo balans/nisyə seed-ləri f1-ə düşür (legacy-f1 qaydası).
4. Davam şərtləri: aqronom 3 cavabı → H2 doza modeli; iPhone → G3 (**#64–67 mobil yoxlanışı əlavə olundu**).

## NÖVBƏTİ İŞLƏR — 2026-07-11+ (5-ci sessiya sabahın 1/2/5-ini tez bağladı)
**3–4-cü sessiyaların yekunu (10.07):** ☑ **G2 TAM reqressiya #1–48** — 48/48 PASS · app bugu 0 · JS-ERR 0 · snapshot bayt-dəqiq bərpa. ☑ **F-6** transfer «pul gətir»də də tapşıran+ödəyən məcburi. ☑ **F-7** ləğv edilən Sərmayə qeydi/alışı üstüxətli qalır (cəmə girmir). ☑ **F-8 v1+v2** bütün sort sıralarında B7 switch + `_varOff` ad-körpüsü. → [[Regression Checklist]], [[log]]
**5-ci sessiya yekunu (10.07 gecə, sahib a–f cavabları ilə):** ☑ **7 sort seed** (hamısı söndürülə bilir) · ☑ **F-9** «+ Yeni qeyd» Sortlarda GİZLİ idi (isCreateView istisna drifti — sahib tapıntısı təsdiqləndi, fix) · ☑ **base sort EDİT** (ad+məhsul kilidli; yetişmə/saxlama override) · ☑ dimmə kosmetiği · ☑ **F-4 nişanı** «silinmiş cərgəyə istinad» (amber çip+tooltip, canlı sübut) · ☑ **silinmə auditə sahə-sahə SURƏTLƏ** + orfan `userRegOff` açarı silinmə anında təmizlənir · ☑ **F-10 MOBİL KRİTİK:** Reyestr cədvəli mobil buildlərdə boş render olunurdu (template parse yolu) — bootstrap JS-string daşımaya keçdi, hər iki build rebuild + DOM-test. Checklist #49–51. → [[log]]
**Qalan işlər:**
1. ☐ **G3 — iPhone raundu** (telefon olan kimi — sahib xəbər verəcək): S-1 select təsdiqi + A/B ssenari (səhər plan → axşam Tamamla) + YENİ şeylərin mobil yoxlanışı (tabel «gün · iş», cashbook, Sortlar tabı — seed+edit+add, F-4 çipi).
2. ☑ **G5 — Handoff — 2026-07-13 İCRA OLUNDU** (iPhone yox idi → G3-dən əvvəl çəkildi, sahib təsdiqi): §1a «Preparat sahələri» (phi_gün · aktiv_maddə · doza_norma · doza_vahid enum · rei_saat) + «Dərmanlama qeydi əlavələri» (işçi_məhlul_L · tank_sayı · doza-kənarlaşma səbəbi) + Sort-reyestr/rateF/minQ/lifespan sətirləri · **R-31/R-32/R-33 rəsmi nömrələndi** · F-6→R-26, F-7→R-13, F-8→R-25 qayda-mətnləri (F-9/F-10 prototip UI/build fix-ləridir — server qaydası çıxmır) · R-30 sərt-rejim konfiq speci (phi_mode warn|block, kanal>bağ>global, REI amber) · §7 G2 48/48 sinxronu. KOD DƏYİŞMƏYİB. → [[Backend Handoff]], [[log]]
3. ☑ **H2 doza modeli — İCRA OLUNDU 2026-07-15 (aqronomu GÖZLƏMƏDƏN, hədd konfiqlə — R-36, #72):** sahib qərarı (10.07): kənarlaşma = amber + MƏCBURİ SƏBƏB (sərt blok yox) — qurulub. Aqronom cavabları gələndə: hədd ±% → Tənzimləmələrdə rəqəm (kod yox); işçi məhlul kataloq-defaultu istənsə kiçik ƏLAVƏDİR. Sual sənədi qüvvədə: `hesabat/Aqronom üçün suallar - 2026-07-13.md`. → [[Decisions]]
4. ☐ **№15 — Yığım faizi REAL faktlardan (Roadmap Faza 3 boşluğu; sahib OK 2026-07-10):** yığım barı proqnoz-kopyalamadan çıxıb mövcud yığım faktlarından (`_kvHarv` zənciri) hesablanmalı — demo ETİBARI məsələsidir (saxta göstərici). PLAN: **H2-yə** (doza ilə yanaşı). **QƏRAR (13.07): fakt yoxdursa bar BOŞ + «hələ yığım yoxdur» (proqnoz göstərilmir); faiz-məxrəc aqronomun proqnoz-praktika cavabına bağlı — verilmirsə faizsiz kq.** ☑ **İCRA OLUNDU 2026-07-13 (H2-dən bir həftə tez):** Əkmələr KPI + qrup başlıqları + əkmə sətirləri `_pHarv` faktlarına keçdi; delta-çip/harvestBar proqnoz kodu silindi; mövsüm tarixçəsi (etiketli gözlənti) qaldı. Checklist #52. → [[log]], [[Decisions]]
5. ☐ **№16 — İş norması kataloqu (Roadmap Faza 3 boşluğu; sahib OK 2026-07-10):** A4-ün son-10 sürüşən ortalaması üstünə statik norma qatı. PLAN: **H3**; H3 dolarsa Handoff-a «backend-sonrası» kimi yazılır (qərar nöqtəsi H3 yekunu).
6. ☑ İstəyə bağlı xırda — **İCRA OLUNDU 2026-07-13** (№15 kod sessiyası ilə birləşdirildi — ayrıca rebuild açılmadı): users/goller-də düymə QƏSDƏN gizli qalır; çatılmaz toast kodu SİLİNDİ (DOM-probe: düymə hər iki tabda YOX); products yolu qalır. Checklist #45(g) yeniləndi.
7. ☑ **Dashboard davamiyyət KPI kartı — İCRA OLUNDU 2026-07-13 (qərar B):** sigCards-a 4-cü kart «Davamiyyət — cari ay: N işçi-gün · günəmuzd X · aylıq Y» (tabellə eyni süzgəc, R-32), klik → Davamiyyət tabeli; boş ayda boz «bu ay hələ qeyd yoxdur». Checklist #53. → [[log]]
8. ☑ **Qismən maaş ödənişi — 2026-07-13 (sahib inline istəyi, plandankənar):** «İndi ödənilən» inputu + qeyd tam məbləğlə borc + avto hədəfli ÖD (R-24 təkrar istifadəsi, yeni ledger semantikası YOX) + hesablanmış sətirdə törəmə status («QİSMƏN — qalıq X») və «Ödə — qalıq» düyməsi. Checklist #54; Handoff Axın 4 yeniləndi. → [[log]]
9. ☑ **Ödəniş modalında qeyd-qeyd açıqlama + «İşçi / briqada» tipi — 2026-07-13 (sahib tapıntıları):** «56 nəfərə ödəyirəm — nə bilim nə qalıb?» → «Ödə» modalı açıq qalıqları qeyd-qeyd göstərir; əmək tərəfləri artıq «Təchizatçı» yox «İşçi / briqada». Şəxs-şəxs izləmə = günəmuzd ADSIZ qərarına ziddir — istənilsə ayrıca sahib qərarı. Checklist #55. → [[log]]
**Sahibdən cavab gözləyən suallar:** (d) iPhone nə vaxt — G3 günü · **(g) anbarlararası köçürmə — CAVABLANDI 13.07: BƏLİ (★ sabah planına bax)** · **(h) aqronom 3 cavabı** (doza həddi / işçi məhlul / proqnoz praktikası — sənəd 13.07 göndərilib). *(a/b/c/e/f 10.07 gecə cavablandı → [[Decisions]]: a — F-2 dəymə-izlə; b — nişan edildi; c — xəbərdarlıq+səbəb; e — seed+add/edit edildi; f — silinmə izi auditə surətlə. №15 boş-fakt = A və davamiyyət KPI = BƏLİ — 13.07 cavablandı.)*

## BUGÜN — 2026-07-10 (H1-G1 + sahib task paketi — 2-ci sessiya)
0. ☑ **Sahib 6 task paketi** — 2026-07-10 İCRA OLUNDU: T1 əkmələr+məhsuldar ömür sahəsi · T2 tabel «gün · iş» · T3 Kassa cashbook redizaynı (hərəkətlər jurnalı + AR/AP) · T4 tab zolağı wrap · T5 sort reyestri (add/edit + əkmə seçimlərinə) · T6 reyestr dərin audit (edit hər yerdə, sil-təsdiq modalı, dublikat silindi, vahid bugu, telefon). Testlər: 18/18 + 7/7 + SMOKE err=0. MOBİL TAM REBUILD ☑. → [[log]]
0a. ☑ **QAPANDI (F-8 v2, 2026-07-10 sahib qərarı):** base sortlarda da switch VAR — «bu sortu daha əkmirik» yolu UI-dan işləyir; `_varOff` ad-körpüsü tam↔qısa adı tutur; əkmə tarixçəsi/çiplər toxunulmaz (regOff yalnız YENİ seçimlərə təsir edir). Products tabı sabit qalır (MVP-dənkənar, toast izah verir).
1. ☑ **Scripted mini-test #44** — 2026-07-10 İCRA OLUNDU: 13/14 PASS (tək fail harness assert səhvi — crew
   formatı), JS-ERR 0, snapshot bayt-dəqiq. → [[log]]
2. ☑ **F-5 (testin tapıntısı, eyni gün düzəldildi):** opSave `workers[].gender`-i qeydə yazmırdı — tabelin
   kateqoriya-cins bölgüsü həmişə «cins seçilməyib» olurdu. 1-sətirlik düzəliş + təkrar test 5/5 PASS.
   Köhnə qeydlər toxunulmaz. → [[log]]
3. ☑ **[[Field Work]] + [[Decisions]] sinxronu** — 2026-07-10 İCRA OLUNDU (07-09-un qalan işi).
4. ☑ **MOBİL F-5 tətbiqi** — 2026-07-10 İCRA OLUNDU: dünəndən bəri DC-də yeganə kod dəyişikliyi F-5 olduğu
   üçün tam rebuild əvəzinə eyni 1-sətirlik düzəliş `mobil/agri-mobil.html` + `agri-mobil-safari-src.html`-ə
   nöqtəvi tətbiq olundu (ekvivalent nəticə; `src.html` köhnə artefaktdır — toxunulmadı).
5. ☐ **F-2 müşahidəsi davam edir** — istifadəçinin öz qeydlərində canlı attendees var; izahat qruplama
   ehtiyacı hələ görünməyib.

## NÖVBƏTİ SESSİYA — DAVAMİYYƏT TABELİ (dizayn SAHİBLƏ RAZILAŞDIRILIB 2026-07-09, KOD YAZILMAYIB)
**Sahib qərarları (sual raundu):** günəmuzdda AD YOXDUR — kateqoriya + CİNS + say kifayətdir; **qiymət cinsə görə dəyişir** (kişi/qadın günlüyü — A1-dəki «qiymətə avto təsir yox» qərarı DƏYİŞİR, [[Decisions]]-a yaz); aylıq maaşlılar ADBAAD — tabel nöqtəsi AXŞAM TAMAMLADA (iştirak faktı); say-əsaslı köhnə yol QALIR; ödəniş CƏM qalır (adbaad yalnız hesabat); hesabatlar: işçi-işçi aylıq xülasə + günlük tabel + işçi detalında iş siyahısı (günəmuzd üçün kateqoriya-cins səviyyəsində).
**İcra addımları (anchor-lar funksiya adları ilə):**
1. ☑ (2026-07-09 sessiya sonu İCRA OLUNDU) Kataloq: catAdd `worker`/Günəmuzd sahələrinə +`rateF` («Günəmuzd qiyməti — qadın (₼/gün)», opsional; boşsa kişi qiyməti); save: `userRegWorkers:{name,rate,rateF}`; Reyestr etiketində göstər. QEYD: cins-qiymət yalnız user kataloq qeydlərində (base seed toxunulmaz — B7).
2. ☑ (2026-07-09 İCRA) Briqada sətri: `setKisi`/`setQadin` cins seçiləndə rate AVTO həmin cinsin qiymətinə (`userRegWorkers` lookup; əl düzəlişi qalır); 6002-dəki köhnə şərh yenilənsin.
3. ☑ (2026-07-09 İCRA) İştirak (attendees): `confirmAttendees` + Tamamla çipləri + finalize hər iki branch-da yazır. QALAN QEYD: açılış seed-i yalnız closeConfirm/_reset/detailConfirm-dədİr (modal-açıq ikən başqa sətrə keçmək mümkün deyil — kifayətdir).
4. ☑ (2026-07-09 İCRA) Davamiyyət görünüşü: «Jurnal | Davamiyyət tabeli» seqmenti + ay filtri + 3 kart + staff detal modalı — HAZIR.
5. ☑ (2026-07-10 İCRA OLUNDU) Yekun: Checklist #44 ☑, log ☑, Handoff attendees ☑, MOBİL REBUILD ☑ (07-09);
   [[Field Work]]+[[Decisions]] səhifə sinxronu ☑ + scripted mini-test (#44 axını) ☑ — 2026-07-10, F-5 tapıntı/düzəlişi ilə. → [[log]]
5. ☐ Yekun: mini-reqressiya (#44 yeni yoxlama: cins→qiymət avto + attendees yazılır + tabel render) + wiki ([[Field Work]], [[Decisions]] cins-qiymət, Product Overview yox — nav dəyişmir) + Handoff §1a `f wList.attendees` sahəsi + MOBİL REBUILD (mövcud run_script reseptini təkrarla: temp ASCII copy → template+logic çıxar → skeletə yaz).
6. ☐ Operator (briqadir) rolunda da işləməlidir (Tamamla axını onsuz da açıqdır — attendees seçimi görünsün).

## SABAHIN PLANI — 2026-07-09
1. ☑ **Mini-reqressiya + Checklist v3** — 2026-07-09 İCRA OLUNDU: [[Regression Checklist]] v3 (+12 yoxlama #29–#40: Maya tabı zənciri, PHI/R-30, qeyd-görünmə, O1, S-2, F-1→#20, R-04 retro, R-11 fan-out, R-13 alış ləğvi+partiya kilidi, R-18 «Davam et», R-19 impact-gate, R-22) + TAM scripted icra: **42/42 PASS, app bugu 0, JS-ERR 0**, storage bayt-dəqiq bərpa. Yalnız R-19 apply-həllərinin tətbiqi əl testində qalır. İlk-cəhd FAIL-ları harness səhvi idi — dərslər Checklist-ə yazıldı. → [[log]]
2. ☑ **Task 1 — gəlirə törəmə məhsul-qalığı** — 2026-07-09 İCRA OLUNDU (sahib 4 suala cavab verdi: sezon-əsaslı · «Digər məhsul» girmir · Xəbərdarlıqlar tabına siqnal düşsün · yer: üstdə kart): (1) satış formasında canlı «Bu sezon: yığılıb/satılıb/qalıq» sətri + artıq-satışda amber (BLOK YOX); (2) Gəlir səhifəsində «Məhsul qalığı — bu sezon» kartı (bağ+sort); (3) qalıq mənfi → Xəbərdarlıqlar siqnalı. Törəmə hesab: _kvHarv (R-09) − sezon satışları (product→sort prefiks; retro daxil, ləğvli xaric). → [[log]]
2a. ☑ **Xəbərdarlıqlar tabı (sahib istəyi, günərzi)** — 2026-07-09 İCRA OLUNDU: nav 10→11, 8 siqnal növü bir tabda (gecikmiş borc/nisyə · norma-altı · tarixi keçmiş planlar · PHI pəncərələri · texnika baxımı · icarə · sortsuz cərgə · maya-natamam), kateqoriya çipləri, klik-keçid, header 🔔 CANLI say (statik idi — ROL 2 tapıntısı bağlandı), Operator/Aqronomda gizli. Canlı test PASS — [[log]], Checklist #41.
3. ◐ **Telefon testi davamı** — Safari-safe build 2026-07-09 günün sonunda CARİ KODDAN YENİDƏN YIĞILDI (`mobil/agri-mobil.html` + src; Xəbərdarlıqlar tabı, Task 1 qalıq, F-3 daxil) — istifadəçi iPhone-da select-ləri təsdiqləsin → A/B ssenari raundu (S-1 qeydi [[log]]-da).
4. ☑ **Wiki dərin sinxron** — 2026-07-09 İCRA OLUNDU: [[Cost Price]] (Maya alt-tabı + vahid modal + klik-filtr + marja + CSV), [[Income]] (qeyd-görünmə + Task 1 qalıq), [[Registry]] (PHI + B7 switch), [[Plan B - detallı icra planı]] status drifti düzəldildi («İCRA OLUNMAYIB» → TAM İCRA).
5. ☑ **Handoff əlavəsi** — 2026-07-09 İCRA OLUNDU: §5-ə «məhsul stoku — gələcək model» eskizi (törəmə MVP yolu + product_lot / soyuducu-çeşidləmə modeli) + §6-ya Maya izahat CSV sütun spesifikasiyası; §7 cədvəli v3 nəticələri ilə yeniləndi.
6. ☐ **F-2 namizədi (baxılmalı)**: izahat siyahısında eyni qeydin bir neçə sort-sətri var (məs. MS-033 həm Fuji, həm Rozblov üçün) — sahib çaşdırsa «qeyd üzrə qruplama» seçimi düşünülə bilər; əvvəl istifadədə izlə.
7. ☑ **F-3** — 2026-07-09 İCRA OLUNDU: iş tamamlama audit sətrində material adı mənbə partiyadan (srcId→name/unit) götürülür — «sərf: undefined» sinfi bağlandı; köhnə audit sətirləri toxunulmaz (kağız-dəftər).
8. ☐ **F-4 namizədi (2026-07-09)**: kvartal redaktəsində cərgə azaldılanda kəsilən cərgəyə istinadlı material qeydləri («cərgə 1–4») qalır — SƏNƏDLİ davranışdır (kağız-dəftər), amma UI-da «kənar cərgə istinadı» nişanı düşünülə bilər. Aşağı prioritet.
9. ☑ **Paket 2 (sahib təsdiqi, günərzi)** — 2026-07-09 İCRA OLUNDU: (a) **min-qalıq xəbərdarlığı** — kataloqda `minQ` sahəsi, bağ-bağ «anbarda» qalıq həddən aşağı → Xəbərdarlıqlarda «Anbar» siqnalı (ROL 2 çatışmayanı); (b) **anbar ₼ dəyəri** zolağı (v1 audit açığı). + Günün 2-ci mini-reqressiyası 10/10 (F-3 audit mətni sübut olundu). → [[log]], Checklist #43.

## SABAHIN PLANI — 2026-07-08 (AXŞAM YEKUNU: 1–5 və 7 ☑; +günərzi sahib sessiyası: PHI/R-30 ☑, qeyd-görünmə ☑, Maya alt-tabı tam zəncir ☑ — [[log]])
1. ☑ **Səhər TAM reqressiya** — 2026-07-08 İCRA OLUNDU: [[Regression Checklist]] əvvəlcə v2-yə yeniləndi (köhnə plan-qty/götürmə axınları silindi; yeni: saysız plan→Tamamla-sərf, norma-altı səbəb, iki-şəxs, Maliyyə alt-tabları, Reyestr switch+sil+lock, maaş-off, audit detal, Veriləcəklər modalı, K1), sonra TAM icra: **27 yoxlama — HAMISI PASS, app bugu 0, JS-ERR 0** ([[log]] + run-log). Açıq tapıntı F-1: söndürülmüş işçi «Tapşırıq verən/Ödəyən» siyahılarında qalır — SAHİB QƏRARI gözləyir.
2. ☑ **K1 — localStorage yükləmə validatoru** — 2026-07-08 İCRA OLUNDU: hər açar tip-yoxlanır, zədəli açar atılır, qeyd massivlərində obyekt-olmayan elementlər süzülür; canlı corrupt-reload testi ilə sübut olundu.
3. ☑ **Y2 — ölü kod təmizliyi** — 2026-07-08 İCRA OLUNDU: opKvLines plan-qty/fullKv/unit qalıqları + opUnitOpts silindi; köhnə form yazıları təmizləndi.
4. ☑ **Wiki modul səhifələri sinxronu** — 2026-07-08 İCRA OLUNDU: [[Product Overview]] modul siyahısı (nav 10 + Maliyyə alt-tabları + rollar), [[Field Work]] tam yenidən yazıldı (A3/A4/A5/A7/B3/B10 modeli), [[Materials and Stock]] (A3 dövrəsi + iki-şəxs/nisyə-tarix), [[Operating Cost]] (B4 alt-tab + R-24/R-26/R-28/A7 qeydi), index modul xəritəsi; [[Regression Checklist]] v2 ☑.
5. ☑ **[[Backend Handoff]] genişlənməsi** — 2026-07-08 İCRA OLUNDU (sahib təsdiqli plan): §1a varlıq-sahə cədvəlləri (12 varlıq), §3 detallı axınlar (5), §6 yüngül API eskizi + xəta kodları, §7 qayda→test cədvəli (v3 namizədləri ilə). Qalır: PHI data-sxem detalı + .xlsx (backend mərhələsi).
6. ◐ **Telefon raundu** — 2026-07-08 BAŞLADI: istifadəçi real iPhone-da açdı → S-1 (iOS select-lər boş — Safari-safe build `mobil/agri-mobil.html` hazırlandı, iPhone təsdiqi QALIR) + S-2 (inputmode klaviatura düzəlişi kodda ☑). Axın sürtünmə testi İSTİFADƏÇİ İLƏ davam edəcək — Roadmap 1.3.
7. ☑ **F-1** — 2026-07-08 gündüz İCRA OLUNDU (sahib «süzək» dedi): söndürülmüş işçi «Tapşırıq verən/Ödəyən» siyahılarından süzülür (`_tapsNames` + regOff); tarixi qeydlər toxunulmaz, «köhnə qeyd» yolu təsirlənmir. Canlı test 3/3 PASS.
8. ☑ **Audit v2 «İlk 3 addım (ROL 2)»** — 2026-07-08 BAĞLANDI: Sərmayə pariteti və Dashboard siqnal KPI-ları kodda hazır İMİŞ (sənəd drifti düzəldildi, canlı sübut olundu); O1 avans-minDate düzəldildi. Mini-reqressiya 3/3 PASS — [[log]]. PHI xəbərdarlığı (3-cü tövsiyə) Faza 3 / Handoff §5 xəttində qalır.

## PLAN B — 2026-07-07 gecə: UI restrukturizasiya paketi → DETALLI PLAN: [[Plan B - detallı icra planı]]
İcra sırası: B3→B10→B6→B5→B1→B8→B4→B7→B9→B2. **HAMISI ☑ (2026-07-07 gecə — [[log]] 2 dəstə qeydi).**
Əlavə (paketdənkənar, istifadəçi tələbi): audit «hər şey» zənginləşməsi — pul toxunan bütün axınlarda
tapşıran/ödəyən/kassa-adı/mənbə auditə yazılır; iş tamamlama öz audit sətrini yazır; detal modalı 2 sütun. Cavablar: B1 siyahı təsdiqləndi; B2 araşdırma-əsaslı
(kvartal-sort cədvəli onurğa); B8 = Reyestrə tab. Sahəb tələbləri: məntiq xətası YOX, uydurma YOX,
real praktika, istifadəçi-dost, MOBİL birinci.
1. ☐ **B1 Dashboard təmizliyi** — «lazımsız və həqiqəti əks etdirməyən» bloklar: naməzd siyahı (auditlərdən):
   yığım barı proqnozdan (O2 — real faktlardan olacaq və ya çıxacaq), fenologiya sabit təqvimi, demo-qarışıq
   KPI-lar. SİYAHI SAHİB TƏSDİQİNƏ — icra önü sual verilib.
2. ☐ **B2 Əkmələr səhifəsi redizaynı** — «Yeni əkmə» drawer OLDUĞU KİMİ qalır; səhifə «qarma-qarışıq» —
   istiqamət sahəbdən soruşulub (nə öndə olsun: kvartal-sort siyahısı? mövsümlər? sadə cədvəl?).
3. ☐ **B3 Sahə işləri — 3 info kartı silinir** (Günəmuzd/Aylıq maaşlı/Alətli işçi) — jurnal yuxarı qalxsın.
4. ☐ **B4 Maliyyə birləşməsi** — Gəlir + Sərmayə + Məsrəf + Kassa&Balanslar → TƏK «Maliyyə» tabı,
   üstdə Reyestr-tipli alt-tab seçici (Gəlir | Məsrəf | Sərmayə | Kassa & Balanslar). Nav 14→11;
   axtarış/sigCards keçidləri və login statı yenilənir. Drawer-lər dəyişmir.
5. ☐ **B5 Veriləcəklər zolağı** — çip-yığını 50 tərəfdə işləmir: ilk 5-6 çip (ən böyük borclar) + «+N hamısı» →
   axtarışlı tam siyahı modalı (Ödə düymələri ilə).
6. ☐ **B6 Ödəniş tarixçəsi** — sağ dar sütundan çıxıb Kassa səhifəsinin altında TAM-EN bölmə olur.
7. ☐ **B7 Reyestr tam CRUD + switch** — hər tabda işləyən add/edit/delete; hər qeyddə AKTİV/DEAKTİV switch
   (iPhone Wi-Fi kimi): deaktiv qeyd seçimlərdə görünmür, tarixi qeydlərdə qalır. Base seed-lər silinmir —
   yalnız deaktiv edilir; user əlavələri tam CRUD. «Yeni qeyd» düyməsi real işləyəcək (catAdd modallarına bağlanır).
8. ☐ **B8 İstifadəçilər & Rollar** — MÜZAKİRƏ (silinmir): təklif sahəbə verilib (a: Reyestrə tab kimi köçür;
   b: rol matrisi + demo hesablar izahı kimi saxla; c: backend-ədək gizlət).
9. ☐ **B9 Audit təfsilatı** — hər qeydə detal modalı (kim/nə vaxt/modul/əməliyyat + sahə-sahə diff əvvəl→sonra);
   YENİ yazılan audit sətirləri dolğun diff daşıyacaq (köhnələr mövcud mətnlə qalır — dürüstlük).
10. ☐ **B10 «göz» (view) ikonu** — detalı olan bütün cədvəl/sətirlərdə açıq görünən baxmaq düyməsi
    (sətrə-klik qalır, ikon discoverability üçündür).

## PLAN — 2026-07-07 istifadəçi dəyişiklik paketi (11 bənd → 8 addım)
Məntiq razılaşdırılıb ([[Decisions]] 2026-07-07 bloku; qaydalar [[Backend Handoff]] R-26…R-29 + R-10/R-11
yenilənib). İcra ADDIM-ADDIM: hər addımdan sonra canlı test + [[log]] qeydi + aid modul səhifəsi yenilənir.
1. ☑ **A1 Kiçik dəstə** — 2026-07-07 İCRA OLUNDU: icarə başlama+bitmə (başlama≤bitmə bloku, kart «başlama → bitmə») ·
   «+ əlavə et» düymələri sonuncu sətrin altına (iş qeydi İşçi/Kvartal/Material + wizard əlavə materiallar + əkmə intervalı) ·
   anker = 2×seksiya, gripler = məftil sırası×seksiya (kvSegCount; giriş sayla qalır) · cinsiyyət (işçi modalında məcburi,
   briqada sətrində istəyə bağlı seqment; qiymətə avto təsir yox)
2. ☑ **A2 Kvartal wizard tərs axını** — 2026-07-07 İCRA OLUNDU: Cərgə sayı → Ağac/cərgə → Uzunluq (avto = ağac×ara,
   yaşıl xana, redaktə olunan); saya sığmayan uzunluq qırmızı xəta + addım bloku (kvLenBad, R-29); avto >500 m →
   «cəm rəqəm» amber qeydi; köhnə yalnız-uzunluq yolu işləyir; köhnə kvartallar toxunulmaz
3. ☑ **A3 Sahə işi modeli** — 2026-07-07 İCRA OLUNDU: plan kəmiyyətsiz/materialsız; sərf yalnız Tamamlamada
   birbaşa anbardan (partiya seçimi, FIFO default, sərf ≤ qalıq CƏMLƏ); material qapısı Tamamlaya köçdü
   («materialsız tamamla» + səbəb); avto-yarımçıq yalnız legacy-də; «Davam et» ümumiləşdi; legacy gözləyən
   qeydlər köhnə qayda ilə bağlanır. Mini-reqressiya A4-lə birgə icra olunacaq
4. ☑ **A4 Norma nəzarəti** — 2026-07-07 İCRA OLUNDU: son-10 sürüşən ortalama (iş növü+bağ, ≥5 qeyd), 20% hədd,
   səbəb məcburi, Tamamlamada info/amber blok, jurnal çipi + «Norma altı» status filtri, detalda səbəb (R-27)
5. ☑ **A5 Ödənişdə iki şəxs** — 2026-07-07 İCRA OLUNDU: 7 çıxış nöqtəsində tapşıran (məcburi seçim) + ödəyən
   (profil avto); qeydlərdə saxlanır, detal modalında görünür; girişlərdə yox (R-26)
6. ☑ **A6 Nisyə gözlənilən tarix** — 2026-07-07 İCRA OLUNDU: satış + alış nisyəsində məcburi tarix; «gecikib N gün»
   çipləri Balanslar / Veriləcəklər zolağı / alacaqlarda; detal modalında gözlənilən tarix sətri (R-28)
7. ☑ **A7 Texnikalar** — 2026-07-07 İCRA OLUNDU: «Texnika» nav bölməsi (Operator görmür) — reyestr kartları,
   motor-saat (iş qeydi → Tamamlamada saat), yanacaq/təmir xərc bağlama (Məsrəfdə Texnika seçimi), baxım jurnalı +
   «BAXIM VAXTIDIR» amber (sayğac ≥ hədəf), düz-xətt amortizasiya (məlumat, mayaya girmir), xərc/saat.
   Spec: [[Texnika]] modul səhifəsi
8. ☑ **A8 Aqronom rolu + tabı** — 2026-07-07 İCRA OLUNDU: aqronom@agroshefa.az (Zaur Əliyev) 3-cü rol,
   Aqronomluq tabı (tövsiyə axını: yaz → «İş qeydinə çevir»/«Görülüb»; müşahidə lenti); maliyyə aqronoma
   gizli. Spec: [[Aqronomluq]]. — A1–A8 PAKETİ TAM BİTDİ (2026-07-07)
Sonda: [[Regression Checklist]] A3/A4/A5 axınları ilə yenilənir; köhnə plan-qty axınları silinir.

> QEYD: 2026-07-06 planı İCRA OLUNMADI (gün boş keçib) — aşağıdakı bəndlər qüvvədə qalır, amma
> prioritet yuxarıdakı paketdədir. Sərmayə pariteti və səhər reqressiyası A3-ün mini-reqressiyası ilə
> birləşdirilə bilər.

## SABAHIN PLANI — 2026-07-06 (icra olunmadı)
1. ☐ **Səhər reqressiyası**: [[Regression Checklist]]-ə yeni axınlar əlavə et və TAM icra et — bu gün
   maliyyə core-a çox toxunulub (07-04 dərsi təkrarlanmasın). Yeni yoxlamalar: ödəniş ləğvi zənciri
   (ödə → ləğv → borc açılır → qeyd ləğvi azad olur); Veriləcəklər zolağı + sətir «Ödə»; törəmə
   veriləcək/qismən nişanı; işçi=bağ (maaş kilidi); anbar=bağ (+legacy→f1); «Digər məhsul»/boş-bağ
   xəbərdarlıqları; «Köhnə qeyd» seqment stilleri (exposure dərsi — DOM-probe).
2. ☐ **Sərmayə pariteti** (istifadəçi təsdiqi ilə): törəmə status + «Ödə» düyməsi — Məsrəfdəki eyni
   allokator/pattern; note-daxili «veriləcək» mətni köhnə bayraqdan qalır.
3. ☐ **Açıq qərarlar** (istifadəçidən soruş): anbarlararası köçürmə axını lazımdır? (kassa köçürməsi
   pattern-i); demo seed balansları vs istifadəçi qeydləri (allokatorun sənədli məhdudiyyəti) —
   «təmiz başlanğıc» müzakirəsinə bağlanır.
4. ☐ **[[Backend Handoff]] genişlənməsi**: sahə-sahə cədvəllər (varlıqlar), R-24/R-25-in spec detalları,
   axın diaqramları — Faza 4 №19 davamı.
5. ☐ **Telefon raundu** (Roadmap 1.3) — istifadəçi ilə birgə; MVP-sadəlik çərçivəsində (yeni UI yox,
   mövcud addımların yüngülləşməsi).

## 2026-07-05 axşam — istifadəçi test raundu (10 düzəliş, hamısı icra olundu ☑)
Briqada adları təchizatçı siyahısından təmizləndi · anbar bağ-bağ ayrıldı (+legacy→f1 default) ·
işçi bağa bağlandı · maaş kassa kilidi (seçim yox) · «Digər məhsul» və boş-bağ satış xəbərdarlıqları ·
«Köhnə qeyd» seqment stil buraxlışı (exposure) · Məsrəfdən birbaşa ödəmə + «Veriləcəklər» zolağı ·
veriləcək nişanı ödənişlə inteqrasiya (törəmə FIFO) · ödənilmiş qeydin ləğv bloku · ÖD ödəniş ləğvi
axını. Təfsilat: [[log]] 2026-07-05 girişləri; qərarlar [[Decisions]]; qaydalar [[Backend Handoff]]
R-23…R-25. Bütün dəyişiklər canlı test edilib (JS xətası 0), storage snapshot-restore ilə qorunub.

## 2026-07-05 — kənar audit + Faza 0 düzəlişləri (status: icra olundu)
Kənar iki-rollu audit (QA + bağ-domen) + roadmap təsdiqi → [[Roadmap]]. Kod düzəlişləri:
1. ☑ KRİTİK: Məsrəf/Sərmayə drawer-ləri doldurulanda bütün app çökürdü (TDZ — 07-04 sessiyasının
   yan təsiri; formalar heç test olunmamışdı). Overdraft dəyişənləri yoxlamadan yuxarı köçürüldü.
2. ☑ Overdraft boşluqları: Tamamla-da «haqq verildi» və pulu xərclənmiş gəlirin ləğvi artıq bloklanır
   (qırmızı izah + köçürmə yolu).
3. ☑ Paste-mənfi: kvPnum/tpr səviyyəsində kəsilir (klaviatura qoruması paste-i tutmurdu).
Faza 0 TAM bağlandı (2026-07-05 axşam): ☑ mini reqressiya siyahısı — [[Regression Checklist]] yaradıldı və
tam icra olundu (34 yoxlama · 30 PASS · 4 fail hamısı test-skriptin öz səhvi — app bugu 0, JS xətası 0);
☑ tərs tarix aralığı xəbərdarlığı (iş jurnalı + audit filtri, qırmızı «Aralıq tərsdir» çipi).
Növbəti: [[Roadmap]] Faza 4 — №19 məntiq sənədi ([[Backend Handoff]] skeleti hazırdır, genişlənməlidir);
Faza 2-dən yalnız №13 «təmiz başlanğıc» (aşağı prioritet) qalır. Faza 2 əsas hissəsi bitib: №9 ixrac ☑ №10 tarix ☑ №11 axtarış ☑ №12 sayım ☑.

## Bu günün planı — 2026-07-04 (status: axşam yenilənməsi)
1. ☑ **Maliyyə core** — 4 drawer real qeyd + kassa + nisyə tam dövrə + ləğv + overdraft blokları.
   Əlavə çıxanlar (sahib testindən): kassa AKTİV bağa bağlıdır (köçürmə = pul gətir/göndər),
   capex = anbar alışının təsnifatı (mal → anbar, xidmət → sərmayə qeydi), Reyestr modalı sistemi
   («+ Yeni əlavə et» hər kataloq select-ində), 3 səviyyəli xərc hədəfi (bağ/meyvə/kvartal),
   sort×cərgə uyğunluq bloku, vahid = əməliyyat növünə bağlı (qeyddə dəyişməz), toast, məcburi *.
2. ☑ **Avto axınlar**: material alışı→kassa ☑; iş tamamlama verildi/veriləcək + avto əmək məsrəfi ☑
   (+«salınma→sərmayə»); material sərfi→kvartal xərci (qiymətli qeydlərdən, maya panelində) ☑;
   yığım faktında məcburi sort bölgüsü ☑.
3. ☑ **Reyestr İşçilər** (modal + tab); **toplu qiymət ekranı** ☑; **sezon sərhədi** ☑ (maya panelində).
4. ☑ **Maya dəyəri görünüşü** — kvartal-sort + bağ-sort, 4 onluq, çəki-əsaslı (Məsrəf səhifəsində).
5. ☑ **Dashboard KPI** — maliyyə + sahə canlı.
6. ☐ **Mobil test raundu**; ☐ axtarış xanası.

Prioritized. When the user asks **"nə qalıb?"**, read this page top-down and continue from the first
open item. Statuses: ☐ open · ◐ in progress · ☑ done (when done, move the story to [[log]]).

## 2026-07-03 — böyük icra sessiyası
P1–P8, Persistens, T1–T4, C11, C13 və 4 deferred bənd (bağ yaratma, seqmentdə 2 sort, araya salma,
ağac itkisi) hamısı bağlandı → [[log]] "Full-list execution" qeydinə bax. C12 aşağıda qalır.

## Açıq bəndlər

### ☑ Aylıq maaşların avto axını — HAZIRDIR (2026-07-05)
Məsrəf səhifəsində «Aylıq maaşlar» kartı + «Maaş hesabla» toplu ekranı: ay seçimi, işçi-işçi
ödənildi/veriləcək + bağ seçimi, kassa overdraft bloku, sal-möhürlə təkrar hesablanma qadağası;
qeydlər «Əmək» qrupuna düşür, maya hovuzuna çəki ilə bölünür. Canlı test: 800 ₼ → Əmək 10 600 ₼,
hovuz 1 500→2 300 ₼, dedup işlədi. (2026-07-05)

### ☑ Gəlir xülasəsinin mayası statikdir — HAZIRDIR (2026-07-05)
Statik ≈0.37 tam silindi (mövsüm marjaları + Gəlir xülasəsi + köhnə mayaKg kart datası): xülasə artıq
canlı qələndərilmiş maya ilə (sezon xərcləri ÷ yığım çəkisi) işləyir; maya olmayanda dürüst «—» +
izah. Tarixi/demo mövsümlərdə marja «— maya qeydi yoxdur». CUR_YEAR da dinamikləşdi. (2026-07-05)

### ☐ Anbar modulu — qalan işlər (sahib sualına cavab: bəli, natamamdır)
Hazır: alış (miqdar+qiymət+təsnifat+ödəniş, kassa/borc təsiri), sahə dövrəsi (götür→sərf→qaytar),
eyni qiymətli partiyaların göstərişdə birləşməsi, toplu retro qiymət ekranı (07-04 ☑), partiya (FIFO)
qiymət uçotu (07-05 ☑, C12 ilə birgə), alış qeydinin LƏĞVİ (07-05 ☑: × + səbəb; düzəliş = ləğv + yenidən yaz —
qəsdən, [[Decisions]]). Qalır: anbar sayım/inventarizasiya. (2026-07-05)

### ☐ Əsas vəsait reyestri (gələcək)
Texnika (traktor, çiləyici…) hələlik «Yeni sərmayə» qeydi kimi yazılır. Real praktikada əsas vəsaitlərin
ayrıca reyestri olur (alış, amortizasiya, silinmə). Sahiblə razılaşdırılıb: MVP-dən sonra. (2026-07-04)

### ☑ Bağ salınma işçiliyinin kapitallaşdırılması — HAZIRDIR (tick unudulmuşdu)
Sahib «tam praktika» seçdi və 07-04 axşam İCRA OLUNDU: iş tamamlama axınında (verildi/veriləcək ilə birgə)
«Bağ salınma işidir → Sərmayə» seçimi var; qeyd avto «Bağ salınma işçiliyi — podratçı» sərmayə sətrinə düşür. (2026-07-05)

### ☑ C12 — Material qeydlərində alış qiyməti — HƏLL OLUNDU (2026-07-05, Roadmap 1.4)
Sərf mənbə SƏTRİNİN qiyməti ilə qiymətləndirilir; partiya = ayrıca alış sətri (götürmədə default ən
köhnə partiya — FIFO), seçim opsiyasında qiymət/«qiymətsiz» görünür. Qiymətsiz mənbədən sərf mayada
artıq SUSQUN 0 deyil — Maya panelində amber xəbərdarlıq («maya NATAMAMDIR») + Toplu qiymət yolu.
Retro qiymətlər üçün mövcud priceOverrides ekranı əsas həll olaraq qalır. → [[Cost Price]], [[Materials and Stock]]

### ☑ Mat drawer («Yeni anbar elementi») saxlamır — FIXED same day
Formun sahələri var idi, amma drawerSave onu sadəcə bağlayırdı. İndi alış `userMaterials`-a düşür
(persist + field-work take dövrəsinə qoşulur), qiymətlə birlikdə audit «alış» sətri yaranır.
Kassa inteqrasiyası 2026-07-04 maliyyə core-u ilə quruldu: qiymətli alış kassadan çıxır, nisyə təchizatçı
borcuna düşür — bu qeyd köhnəlib. (2026-07-05)

### ☐ Kiçik məhdudiyyətlər (sənədləşib, qəsdən)
- İtki (#15) əkmə səviyyəsindədir — cərgə-detalı saylarına paylanmır (cərgə xəritəsi qeyd olunan
  bölgünü göstərir); itki çipi Əkmələr siyahısındadır.
- Terminologiya (P5) dinamik mətnlərə tətbiq olunur (başlıqlar, kartlar, seçimlər, modallar);
  wizard-dakı bir neçə statik cümlə («Seksiya əlavə et» və s.) hələ orijinal terminlə qalır.
- Araya salma (#14) tarixi jurnalların (iş qeydləri) köhnə kvartal adını saxlaması şüurlu qərardır
  (kağız dəftər prinsipi); user materiallarının loc-u yenilənir, demo materiallarınki yox.
- Köhnə (düzəlişdən əvvəl yaradılmış) test qeydlərində rowRange möhürü yoxdur — sahib test
  kvartallarını silib yenidən yaratmalıdır.

## ⤓ 27.10 arxivi — Backlog.md-dən köçürülən köhnə bölmələr (21.07–26.10, olduğu kimi)
> Qeyd: buradakı ☐ işarələri köhnə vəziyyətdir; aktual açıq işlər yalnız [[Backlog]]-dadır. 15.10 bug 1–3 → 16.10·4 B1–B3 ilə bağlanıb.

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

