---
type: backlog
updated: 2026-09-23
tags: [backlog, meta]
---
# Backlog — görüləsi işlər

## SABAH — 2026-09-24 planı (23.09 axşam; [[log]] 23.09·8)
1. ☐ **MOBİL ×4 batch** + mobil smoke (Sezonlar 3a, sort pəncərəsi, bağlama modalı).
2. ☐ Checklist #168–176 scripted run (snapshot → bayt-dəqiq bərpa).
3. ☐ **Əkmələr tabı redizaynı** — əvvəl sahiblə blok seçimi.
4. ☐ Alınmış məhsul (ticarət malı) — lot «mənbə = alış», v1.
5. ☐ Bağ-bağ reyestr kodu (yeni bağ = baza data; tərəflər bağ-bağ).
6. ☐ Reyestr ixracı E2E (6 tab) + toolbar mobil.
7. ☐ QA/Test bağları təmizliyi — açıq sual: Quba içindəki QA qeydləri?
☑ 23.09 BİTDİ: sezon B · C (hektar, məcburi artıq sərf, yığımsız→Ziyan) · C-4 cavan kvartal · D yığım pəncərəsi · UI 3a · Checklist #168–176 · Handoff R-07a…f.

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
> Mənbə: [[research/Görüş — Səlahəddin bəy 2026-08-11]]. N4 (GPS — «hələki ehtiyac yoxdur») və N5 (plan→təsdiq — «gündəlik axın olduğu kimi qalsın») sahib tərəfindən RƏDD; N6/N7 seçilmədi — research-də qalır.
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
4. ☑ **Wiki dərin sinxron** — 2026-07-09 İCRA OLUNDU: [[Cost Price]] (Maya alt-tabı + vahid modal + klik-filtr + marja + CSV), [[Income]] (qeyd-görünmə + Task 1 qalıq), [[Registry]] (PHI + B7 switch), [[Plan B — detallı icra planı]] status drifti düzəldildi («İCRA OLUNMAYIB» → TAM İCRA).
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

## PLAN B — 2026-07-07 gecə: UI restrukturizasiya paketi → DETALLI PLAN: [[Plan B — detallı icra planı]]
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
