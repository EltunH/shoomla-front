---
title: "Dizayn ↔ vault/kod uyğunsuzluqları — owner yoxlaması (2026-11-03)"
type: checklist
status: active
created: 2026-11-03
updated: 2026-11-03
sources:
  - "[[claude_design_logic_view/wiki/Decisions]]"
  - "[[claude_design_logic_view/wiki/log]]"
  - "[[claude_design_logic_view/wiki/Backend Handoff]]"
  - "[[claude_design_logic_view/wiki/Backlog]]"
  - "[[code-sessions/OWNER-QERARLAR-2]]"
  - "[[syntheses/lint-2026-09-23-design-view]]"
tags: [owner, design-delta, lint, ziddiyyət, cavab]
---

# Dizayn ↔ vault/kod uyğunsuzluqları — sənin yoxlaman üçün

> **Nə üçündür:** dizayn qovluğunda (`claude_design_logic_view/`) 2026-09-23-dən 11-03-ə qədər verilən qərarlar vault və kodla tutuşduruldu (LINT 2026-11-03, [[log]]). Tapılan hər fərq aşağıdadır.
> **Qayda (owner 2026-11-03, [[code-sessions/OWNER-QERARLAR-2]] §48):** **kod və vault spec-i indiki halında qalır.** Dizaynın 17.10-dakı «prototip + dizayn wiki kanondur» qərarı (`claude_design_logic_view/wiki/Decisions.md:26`) backend-ə avtomatik tətbiq olunmur. Hər bəndə sən ayrıca baxırsan.
> **Necə cavab verəsən:** hər bəndin **«Cavabın:»** sətrinə `a` (kod/vault qalır), `b` (dizayna keçirik) yaz, ya da öz sözünlə cavab ver. Boş qalan bənd = `a`. Cavabları OWNER-QERARLAR-2-yə köçürəcəyəm; `b` cavabı olan bəndlər üçün spec-i düzəldib kod işini plana yazacağam.

Qısaltmalar: **DD** = `claude_design_logic_view/wiki/Decisions.md` · **DL** = `…/wiki/log.md` · **DH** = `…/wiki/Backend Handoff.md` · **DQ** = `…/hesabat/` · **OQ2** = [[code-sessions/OWNER-QERARLAR-2]] · spec = `texniki-hesabat/03-modullar/`.
«Mənim fikrim» sətri tövsiyədir, qərar deyil; səbəbi yanında yazılıb.

---

## A. Ziddiyyətlər — sənin iki fərqli cavabın var (Z)

Hər birində: dizayn nə deyir · vault/kod nə deyir · fərqin nəyə təsir etdiyi.

### 🔴 Pul və maya (maya, kassa, hesabat rəqəmləri dəyişir)

**Z-01 Yığımsız sezon → Ziyan?**
- Dizayn (DD:26 ②, 10-17): yığımsız sezonun xərci Ziyan jurnalına yazılır, xərc 0-dırsa yazılmır.
- Vault/kod: OQ2 §34 Q5 **c** (10-06) — maya «—», «Ziyan» yoxdur; [[decisions/0009-finance-cost-model]] «Yığımsız sezon → avto Ziyan yoxdur»; kod `SeasonCloseCheck.NO_HARVEST`.
- Aydınlaşdırma: Q5 c-nin özündə «Ziyan jurnalını sonra verəcəyəm, onda yenidən baxılır» yazılıb. 10-17 qərarı həmin yenidən baxışdır. Yəni bu iki cavab bir-birini ləğv etmir, sadəcə vaxt baxımından ardıcıldır. Backend-də Ziyan jurnalı tabı isə hələ yoxdur (3.07 «Hələ yoxdur»).
- Mənim fikrim: **a** — indiki qalsın, Ziyan jurnalı backend-ə gələndə **b**-yə keçək. Səbəb: Ziyan jurnalı olmadan «avto Ziyan» yazmağa yer yoxdur.
- Cavabın: a

**Z-02 Aylıq maaş xərci hansı tarixə yazılır?**
- Dizayn: DD:26 ③ (10-17) — «yazıldığı gün». Sonra DD:519–526 (10-26) — maaş ay bitəndən sonra avtomatik **hazırlanır**, insan **təsdiq edir**, təsdiqsiz maaş balansa düşmür.
- Vault/kod: OQ2 §34 Q2 **a** — xərc ayın son günü, kassa ödəniləndə (spec 3.08 «Kodda»).
- Aydınlaşdırma: 10-26 modelində maaş «ay bitəndən sonra» hazırlanır, bu da xərcin həmin ayın son gününə yazılması ilə uyğundur. 10-17 cümləsi 10-26 modeli ilə özü ziddiyyətdədir.
- Mənim fikrim: **a**. Səbəb: maya ayı və dövr kilidi düzgün qalır, 10-26 modeli də ona uyğundur.
- Cavabın: a

**Z-03 Bitməmiş və ya gələcək ay üçün maaş**
- Dizayn (DL:171): amber + səbəb ilə icazə verir.
- Kod: başlamamış aya 422 (spec 3.08 «Kodda» W4a).
- Mənim fikrim: **a**. Səbəb: hələ işlənməmiş ayın xərci mayanı qabaqcadan şişirdir. Avans üçün ayrıca yol artıq var (§34 Q6).
- Cavabın: a

**Z-04 Köhnə məhsulun satışı hansı sezona yazılır?**
- Dizayn (DD:22 ⑫, 10-18): lotdan satış → lotun yığım sezonuna; lotsuz satış → satış tarixinin sezonuna. «Qalığı olan ən köhnə sezon» qaydası RƏDD olunub.
- Vault/kod: OQ2 §34 Q4 **a** — qalığı olan ən köhnə sezon (R-07a üçün istisna ilə).
- Aydınlaşdırma: dizaynın birinci hissəsi (lot → lotun sezonu) saxlama lotuna bağlıdır. Backend-də saxlama lotu yoxdur (migration-larda tapılmadı; [[concepts/gonderme-ve-saxlama-lotu]]). İkinci hissə (lotsuz → tarixin sezonu) isə köhnə məhsulu yeni sezona yazır və həmin sezonun mayasını pozur.
- Mənim fikrim: **a**. Lot backend-ə gələndə «lotdan satış → lotun sezonu» qaydasını əlavə edək.
- Cavabın: a

**Z-05 Meyvə səviyyəsində orta maya**
- Dizayn (DD:32, 10-19): bağ × meyvə üzrə çəkili orta maya **əsas rəqəmdir**, sortlar açılan detaldır, ±20% fərqdə amber.
- Vault: OQ2 §34 Q12 **a** — ümumi orta maya göstərilmir, marja sort-sort; spec 3.08 «Blend QADAĞASI»; [[concepts/maya]].
- Mənim fikrim: bu əsasən UI-dır. Sort mayası qalır, orta rəqəm yalnız oxu üçün hesablanır. Risk kiçikdir, amma çəkili ortanı hansı çəki ilə hesablayacağımız (yığılan kq, yoxsa satılan kq) yazılmalıdır.
- Cavabın: a

**Z-06 Keçmiş tarixli nağd çıxışda kassa yoxlaması** ⚠ pul bütövlüyü
- Dizayn (DD:14 QS-029, 10-25): keçmiş tarixli nağd alış həmin tarixdən sonra kassanı **hər hansı gündə** mənfiyə salırsa, sərt blok.
- Kod: yalnız cari qalıq yoxlanır (`finance/services/cash-balance.service.ts`). Bağlı açıq iş: [[code-sessions/OWNER-YOXLAMA]] «HARD_CAP_RETRO» (spec 3.08:111 — sabit kodda var, işlədilmir).
- Mənim fikrim: **b** (məhz bu bənddə). Səbəb: bu, eyni məsələnin iki ünvanıdır. Kassanın tarixçəsində mənfi gün qalması hesabatı yanlış göstərir, R-01-in («kassa mənfi ola bilməz») mənası da budur. Bu bəndə verdiyin cavab HARD_CAP_RETRO-nu da bağlayır.
- Cavabın: b

**Z-07 Tara amortizasiyası mayaya girirmi?**
- Dizayn (DD:93, 01.10): tara alışı Sərmayədir, amma hər sezon «alış ÷ ömür (default 5 il)» payı hektar payı ilə bağın mayasına yazılır; itkidə qalıq dəyər Ziyana gedir.
- Vault: spec 3.07:243 «tara alışı = SƏRMAYƏ (mayaya düşmür)»; [[concepts/maya]]. Kodda tara **yoxdur**.
- Aydınlaşdırma: kod olmadığı üçün bu yalnız spec fərqidir, heç nəyi sındırmır.
- Mənim fikrim: **b** (spec-ə yazmaq). Səbəb: təkrar istifadə olunan taranın dəyəri neçə sezona xidmət edirsə, o sezonlara bölünməlidir. Kod tara gələndə yazılacaq.
- Cavabın: arasdir ozunde fetch et melumatlari. nese teklif ve ya qerar vermemisden evvel bunun ucun, esaslan istinaq goster, menbelere esaslan. yeniden menden sorusarsan. "Bəzi şeylər var ki, məsələn, sərmayə girə bilir. Sərmayə girə biləcək şey nədir? Məsələn ki, hər hansısa bir avadanlıqda bunu sərmayə kimi alırsan, məsələn, maşın. Bunu alırsan, bir dəfə aldınsa, onun xərci avtomatik oldu sərmayə. Amma amortizasiya xərci ola bilər. Məsələn, amortizasiya xərci də nədir? Deyək ki, buna bir yağ tökürsən, maşının yağını dəyişsən, ya nə bilim, bir yeri xarab olur, onu düzəltdirirsən falan. Bunlar da rasxod əmək gətirdiyi üçün buna amortizasiya xərci deyə bilərik. Məsələn, tara kimi, ya hər hansısa bir yeşik, yəni bu cür məmulatlarda bunun amortizasiya xərci necə olur və ya varmı? Məsələn, deyək ki, tarı alınıb 5 illikdir. Yaxşı, bu 2 ildən sonra qırıldı. 2 ildən sonra yenisi alınır onun yerinə. Bu yenidən mi sərmayəyə girir? Yoxsa amortizasiya xərci kimi mayanın üzərinə mi gəlməlidir bu alınan məlumat? Bu sualdir, bu suala cavab axtarılır." bu menim dusuncemdir. sen sadece faktlara esaslan. hecne uydurma! qarsi cix.
- **Araşdırma (2026-11-04, sənin istəyinlə; mənbələr aşağıda):**
  1. **Tara əsas vəsaitdir.** Bir dövrdən çox istifadə olunan maddi əşyalar əsas vəsaitə aiddir (IAS 16 §6). IFRIC işçi qeydinə görə, bir neçə il istifadə olunan qablar adətən əsas vəsait kimi uçota alınır və faydalı ömrü ərzində amortizasiya olunur. Ucuz qablar tək-tək yox, qrup halında izlənir (IFRIC AP4A 2008-03 §9; IAS 16 §9). Bu qeyd IFRIC-in rəsmi mövqeyi deyil.
  2. **Amortizasiya məhsulun mayasına daxil edilir.** İstehsalda işlədilən avadanlığın amortizasiyası istehsal xərcinin bir hissəsidir (IAS 2 §12). Deməli spec-in «mayaya heç düşmür» yazısı standart praktikaya ziddir, dizaynın «alış ÷ ömür» modeli isə ona uyğundur.
  3. **Tara 2 ildən sonra qırılanda:**
     - qırılmış taranın qalıq dəyəri, yəni hələ amortizasiya olunmamış hissəsi (məs. 5 illik tarada 3/5), uçotdan silinir və itki kimi yazılır (IAS 16 §67–68). Dizaynın «qalıq dəyər Ziyana» qaydası bununla eynidir;
     - yeni alınan tara **yenidən Sərmayədir**, öz ömrü ərzində amortizasiya olunur;
     - qırılan taranın pulu iki dəfə mayaya düşmür.
  4. **Yağ dəyişmə və təmir amortizasiya deyil, burada fikrinlə razı deyiləm.** Gündəlik xidmət xərci (əmək, sərf materialı, xırda hissələr) aktivin dəyərinə əlavə olunmur, çəkildiyi vaxt xərc kimi yazılır (IAS 16 §12). Bu, adi Məsrəfdir və həmin işə aiddirsə mayaya düşür (IAS 2 §12 avadanlığa texniki xidməti də istehsal xərcinə daxil edir). Amortizasiya isə alış dəyərinin ömür boyu sistemli bölünməsidir (IAS 16 §6). Yalnız böyük hissənin dəyişdirilməsi (məs. mühərrik) əsas vəsaitə əlavə oluna bilər (IAS 16 §13).
  5. **Dəyəri əhəmiyyətsizdirsə, sadə yol da var:** standart əsas vəsait şərtinə uyğun gələn əşyanı birbaşa xərc yazmağa icazə verir, bu maliyyə nəticəsinə əhəmiyyətli təsir etmirsə (IFRS for SMEs Modul 17, 17.5 ətrafında qeyd).
  6. **Vergi uçotu ayrıdır.** Vergi tərəfində maşın və avadanlıq üçün amortizasiya norması illik 20%-ə qədərdir və qalıq dəyərə tətbiq olunur (taxes.gov.az mənfəət vergisi bukleti 2025). Tara üçün ayrıca norma tapılmadı. Vergi Məcəlləsinin 114-cü maddəsinin mətni yoxlanıla bilmədi (e-qanun.az açılmadı).
  - **Məhdudiyyət:** bizim sistem mühasibat kitabı deyil, idarəetmə uçotudur (ADR-0009). IAS burada məcburi deyil, istinad nöqtəsidir. Kənd təsərrüfatı büdcələrində taranın amortizasiyasını mayaya daxil edən konkret nümunə tapılmadı: OSU armud büdcəsində yalnız texnika amortizasiyası var, UC Davis sənədində ömür və amortizasiya rəqəmi yoxdur.
  - **Açıq qalan alt sual:** dizayn amortizasiya payını bağın sortlarına **hektar payı** ilə bölür. Tara yığım həcminə xidmət etdiyi üçün **yığılan kq payı** ilə bölmək də məntiqli ola bilər (IAS 2 §13 bölgünü «normal istehsal gücü» əsasında aparır). Sənin qərarındır.
  - **Mənbələr:**
    - IAS 16, ICAB nüsxəsi: https://www.icab.org.bd/icabadmin/uploads/ckeditor/1944IAS_16_2017.pdf
    - IAS 2, ICAB nüsxəsi: https://www.icab.org.bd/icabadmin/uploads/ckeditor/9495IAS%2002.pdf
    - IFRIC AP4A: https://www.ifrs.org/content/dam/ifrs/meetings/2008/march/ifric/deposits-on-returnable-containers-ias-37/ap4a-review.pdf
    - IFRS for SMEs Modul 17: https://www.ifrs.org/content/dam/ifrs/supporting-implementation/smes/2026-modules/module-17.pdf
    - taxes.gov.az bukleti: https://www.taxes.gov.az/uploads/2025/buklet/26.pdf
- **Yenidən sual (11-04):**
  - **a** = spec qalır: tara Sərmayədir, mayaya heç düşmür;
  - **b** = dizayn: hər sezon «alış ÷ ömür» payı mayaya yazılır, qırılanda qalıq dəyər Ziyana gedir, yeni tara yeni Sərmayədir;
  - **c** = tara ucuz olduğu üçün alışda birbaşa Məsrəf kimi yazılır.

  Mənim fikrim: **b**, mənbələr bunu dəstəkləyir. Əlavə sual: pay hektarla bölünsün, yoxsa kq ilə?
- Cavabın (yeni): b

**Z-08 Kvartalda yararsız qalan material: Ziyan, yoxsa Maya?**
- Dizayn (DD:64 #9): hər dəfə soruşulur — Ziyan və ya kvartal mayası (cavan kvartalda Sərmayə).
- Vault: spec 3.07:166 — yalnız Ziyan, mayaya girmir.
- Cavabın:  a = həmişə Ziyan, soruşmur (indiki kimi);

**Z-09 Bar ili (məhsul verməyə başlama ili) və intensivlik sinfi**
- Dizayn (DD:56, 10-07): intensivlik sinfi çıxarılıb; bütün meyvələrdə default «əkmə ili + 2», Sahib Sezonlar-da dəyişir.
- Vault/kod: spec 3.05:155 «alma intensiv 3 / ənənəvi 5», 3.03 `cfgIntens1/2`; kod `CreateMayaFunctions` (alma <400 ağac/ha → 5 il).
- Aydınlaşdırma: bu fərq hansı kvartalın xərcinin Sərmayəyə, hansının mayaya düşdüyünü dəyişir. Bağlı açıq iş: [[ACIQ-SUALLAR]] C11 «yetkinlik ili override-ı».
- Cavabın:

**Z-10 Dashboard qrafiki**
- Dizayn (DD:538, 10-30): təqvim ili, 12 ay; ilin əvvəlindən gəlir/xərc cəm xətləri + aylıq xərc sütunları; aylıq gəlir sütunu yoxdur.
- Kod: `/v1/dashboard/monthly-chart` — son 6 ay gəlir/xərc cütləri (spec 3.14).
- Mənim fikrim: frontend-ə qədər **a**. Endpoint-i dəyişmək ucuzdur, amma ekranı yazan developer qərar verəndə dəyişək.
- Cavabın:

### 🟠 Qaydalar və bloklar

**Z-11 PHI pozulmuş yığımın satışı ixracda bloklansınmı?**
- Dizayn (DD:20, 10-18): heç bir kanalda blok yoxdur, amber + məcburi səbəb. Bu, dizaynın öz 17.10 «ixracda blok» bəndini (DD:27) əvəz edir.
- Vault/kod: `phi_mode = warn (default) | block` (owner 07-17, spec 3.06:81, :107, :167) — block → 423.
- Aydınlaşdırma: kodun **default-u artıq dizayn kimidir** (warn = amber). `block` yalnız Sahib açıq şəkildə seçəndə işləyir. Yəni ziddiyyət yalnız «block seçimi qalsın, yoxsa silinsin» sualıdır.
- Mənim fikrim: **a**. Səbəb: seçim zərərsizdir, ixrac müştərisi bloku tələb edə bilər.
- Cavabın:

**Z-12 Xəbərdarlıqda «Görüldü» düyməsi və doza siqnalının müddəti**
- Dizayn (DD:22 ⑨, 10-18): norma-altı 7 gün görünür, doza kənarı sezon bağlanana qədər və ya «Görüldü» basılana qədər; qeydin özü ömürlük saxlanır.
- Vault/kod: OQ2 §40 (10-10) — «gördüm/gizlət» **yoxdur**, doza siqnalı norma-altı ilə eyni müddətdə görünür; kodda cədvəl yoxdur.
- Aydınlaşdırma: dizayn bu barədə üç dəfə fikir dəyişib: 06.10-da var (DD:64 #26), 10.10-da sən «yox» dedin (§40), 10-18-də yenidən var. Sonuncu tarix dizaynındır.
- Mənim fikrim: **b** yalnız doza müddəti üçün. Səbəb: artıq doza qalıq riski yaradır və bu risk yığıma qədər qalır. «Görüldü» isə yeni cədvəl tələb edir — onu sonraya saxlaya bilərik.
- Cavabın:

**Z-13 Operator günəmuzd tarifini dəyişə bilərmi?**
- Dizayn (DD:22 ⑥, 10-18): dəyişə bilər (istisna günlər üçün), kateqoriya tarifindən fərq auditə düşür.
- Vault/kod: OQ2 §31 M17 — Operator dəyişə bilməz, göndərsə 422.
- Cavabın:

**Z-14 Nağd satışda müştəri məcburidirmi?**
- Dizayn (DD:22 ⑤, 10-18): məcburidir — tərəfsiz satış hesabatda izsiz qalır.
- Vault/kod: OQ2 §30 — ixtiyari (spec 3.08:103).
- Cavabın:

**Z-15 Nisyə satışda ödəniş tarixi keçmişdə ola bilərmi?**
- Dizayn (DL:289 QS-057, 10-21): satış tarixindən əvvəldirsə sərt blok; keçmişdə, amma satış tarixindən sonradırsa amber + səbəb (köhnə dəftəri köçürmək üçün).
- Vault: spec 3.08 B8 (09-23) — keçmiş tarix bloklanır.
- Mənim fikrim: **b**. Səbəb: köhnə dəftəri sistemə köçürmək real ehtiyacdır, satışdan əvvəlki tarixə isə blok yenə qalır.
- Cavabın:

**Z-16 Növbəti texniki baxımın sayğacı cari sayğacdan kiçik ola bilərmi?**
- Dizayn (DD:33, 10-19): növbəti baxım ≤ max(yazılan, cari motor-saat) → sərt blok.
- Vault/kod: spec 3.12 M-6 (10-07) — blok yoxdur, bayraq yanılı qalır.
- Cavabın:

**Z-17 Tərəf adı bağda yalnız bir tipdə ola bilər?**
- Dizayn (DD:342, DH R-61, 10-19): eyni ad həm müştəri, həm təchizatçı ola bilməz — sərt blok.
- Kod: UNIQUE (org, bağ, **tip**, ad) — eyni ad müştəri də, təchizatçı da ola bilər (`CreateParties` migration).
- Aydınlaşdırma: dizayn bu qaydanı ona görə qoyub ki, prototipdə balans `ad|bağ` açarı ilə saxlanır. Backend ID ilə işləyir, ona görə bu problem orada yoxdur. Real həyatda bir şəxs həm alıcı, həm satıcı ola bilir.
- Mənim fikrim: **a**, ola bilsin amber xəbərdarlığı ilə.
- Cavabın:

**Z-18 Kataloq adlarında ə/e bir hərf sayılsınmı?**
- Dizayn (DD:22 ②, 10-18): i/ı/İ/I **və ə/e** bir hərf sayılır.
- Kod: `catalogue_name_key()` yalnız i/ı/İ/I-ni birləşdirir ([[code-sessions/KOD-QERARLARI]]).
- Aydınlaşdırma: ə və e Azərbaycan dilində ayrı hərflərdir. Birləşdirsək, fərqli sözlər dublikat kimi bloklanacaq (məsələn, «Kələm» və «Kelem» bir sayılır — burada qəsd yazı səhvini tutmaqdır). Dəyişiklik migration tələb edir, mövcud datada toqquşma yarada bilər.
- Mənim fikrim: **a**. Yazı səhvini tutmaq üçün sərt blok əvəzinə amber.
- Cavabın:

**Z-19 Vahidlər org səviyyəsində ümumidirmi?**
- Dizayn (DD:14 QS-008, 10-25): vahidlər ümumidir, bağdan asılı deyil.
- Kod: `units.farm_id NOT NULL` — owner B5 (09-23) «bütün kataloqlar bağ-bağ».
- Cavabın:

**Z-20 Dövr kilidini başqasına həvalə etmək olarmı?**
- Dizayn (DD:81; DQ `Sahib qeydləri - 29 task - 2026-09-30.md` Task 25): Sahib kilidi şəxsə həvalə edə bilər; həvalə alan kilidi yalnız irəli çəkə bilər, dəyişiklik Sahibə xəbərdarlıq kimi gedir.
- Vault/kod: kilidi yalnız Sahib qoyur və götürür ([[concepts/glossary]] «Dövr kilidi», spec 3.16 §3.16.10). R-52 kodu 10-10-da, yəni dizayn qərarından **sonra** yazılıb, amma həvalə orada nəzərə alınmayıb.
- Cavabın: **b** (owner 2026-11-04, [[code-sessions/OWNER-QERARLAR-2]] §49).
- **✅ Həll (2026-11-17, W9 T-9.2, branch `w9` `74597ca`/`2555324`/`8ea792a`/`858800c`, CONVENTIONS `77d6711`):** `users.period_lock_delegate` (Sahib verir/alır, `PUT /v1/users/{id}/period-lock-delegate`); həvalə alan yalnız irəli çəkir (`PUT /v1/farm-settings/lock-date/forward`, geri 403 `R-52-forward`); Sahibə bildiriş `lockNotice` (yalnız Sahib) + Maliyyə amber `period_lock_changed`, «Gördüm» `PUT /v1/farm-settings/lock-notice`. Spec: 3.16 §3.16.10.2/.6/.7/.9 (R52-D21…D25), 3.02, 3.13, CONVENTIONS K-08, glossary.

**Z-21 İcarə: «Subicarə» tipi, «Aylıq» ödəniş, illik haqq hansı sahə ilə hesablanır**
- Dizayn (DD:24, 10-18): «Subicarə» və «Aylıq» siyahıdan çıxır; illik haqq müqavilədə yazılan ha ilə hesablanır (fərq >2% olanda amber).
- Vault/kod: `SUBLEASE` enum-da var; default = `leaseFee × hesablanan ha` (spec 3.04). [[code-sessions/OWNER-YOXLAMA]]-da «W3b tenure xırdaları» açıqdır.
- Aydınlaşdırma: bu, ziddiyyətdən çox açıq sualına dizayn tərəfində verdiyin cavabdır. Burada cavab versən, OWNER-YOXLAMA-dakı bənd də bağlanır.
- Cavabın: **1 a · 2 a · 3 b** (owner 2026-11-04, [[code-sessions/OWNER-QERARLAR-2]] §49).
- **✅ Həll (2026-11-17, W9 T-9.3, branch `w9` `5342383`/`241cdf7`/`06635c1`):** 1 a, 2 a — kod dəyişmədi (Subicarə enum-da, «Aylıq» yoxdur); 3 b — `contractAreaM2`, haqq müqavilə sahəsi ilə, > 2 % amber, qrup Σ ilə (D21), ixraclarda sütun. Spec: 3.04 «✅ Kodda — W9 T-9.3», 3.03. OWNER-YOXLAMA «W3b tenure xırdaları»nın Subicarə və «Aylıq» hissəsi Z-21 1 a / 2 a ilə cavablanıb (bəndi owner bağlayır).

**Z-22 «Məni xatırla»**
- Dizayn (DD:40 ⑫, 10-16): qutu çıxarılıb, səbəb kimi «sessiya backend-dədir» yazılıb.
- Vault/kod: «məni xatırla» 30 gün (owner 09-23, `_konvensiya`); kodda `rememberMe` var.
- Sual: yalnız ekrandan çıxarılır, yoxsa backend-də 30 günlük sessiya da ləğv olunur?
- Cavabın:

### 🟡 Rollar (⚡#35 matrisi — `rbac-matrix.ts`, RBAC_PENDING ilə əlaqəli)

**Z-23 Baxış (VIEWER) rolu davamiyyət kartını görürmü?**
- Dizayn (DD:22 ⑦, 10-18): görür — Mühasib maaşı yoxlayanda davamiyyəti görməlidir.
- Vault/kod: OQ2 §43 Db3 (10-14) — görmür; xana RBAC_PENDING-dədir.
- Aydınlaşdırma: §43-də «matris açılanda kart özü görünəcək» yazılıb. Yəni burada cavab vermək matrisdəki bir boş xananı doldurmaq deməkdir, kodda başqa iş yaratmır.
- Cavabın:

**Z-24 Aqronom və Operator hansı bölmələri görür?**
- Dizayn: Aqronom Bağlar & Torpaq və Sahə işlərinə **baxır** (DD:14 QS-022, 10-25), PHI/doza/norma-altı xəbərdarlıqlarını görür, maliyyə sətirləri isə gizlidir (DD:24, 10-18). Göllər bölməsində Operator tam hüquqludur, Aqronom baxır (DD:76, 02.10).
- Vault: D26 ⑥ (09-23) — «Aqronom yalnız Aqronomluq», Operator ✗; spec [[texniki-hesabat/04-rollar-rbac]]; 3.13 ⏳№2.
- Cavabın:

### 🟡 Sahə işləri, suvarma, aqronom

**Z-25 Suvarma və fertiqasiya modeli**
- Dizayn (DD:28–29, 19.10; DQ `Qəbul meyarları - Suvarma və Göllər (yeni model) - 2026-10-19.md`; 10-26-da «TAM» qəbul olunub, DD:528–530): «Suvarma & Göllər» **ayrıca moduldur**, ölçü vahidi **saatdır**. Qrafik (N gündən bir, saat, bitmə tarixi, səbəbli sonlandırma), jurnal və sadə göl kartı var. Sahə işlərində «Suvarma» iş növü yoxdur, əmək haqqı da yoxdur. Fertiqasiya Sahə işlərində qalır: saat, göl və gübrə məcburidir.
- Vault/kod: göl CRUD-u Reyestr tabındadır, «Göllər & Suvarma» ekranı yalnız oxumaq üçündür (spec 3.03); seed iş növləri `IRRIGATION` və `FERTIGATION`-dır (`registry-seed.constant.ts`); spec 3.06:181 «Fertiqasiya (suvarma+dərman) sistem növü».
- Aydınlaşdırma: dizayn bu mövzuda öz içində 3 dəfə dəyişib (02.10 m³ modeli → 08.10 «suvarma + bayraq» → 19.10 saat modeli). Yalnız **19.10 modeli** qüvvədədir; dizayn wiki-sindəki `concepts/Water Management.md` və `Glossary.md:28` köhnəlib. Bu, ★ layihənin tamamlanma şərtinin birinci hissəsidir (Y-01).
- Cavabın:

**Z-26 REI (sahəyə çıxış müddəti): saat, yoxsa gün?**
- Dizayn (DD:42, 10-08): **gün** ilə; əl işi (`reiH`) və maşın işi (`reiM`) ayrıdır; yuyulma saatla.
- Kod: `materials.rei_hours` (saat, bir sahə).
- Cavabın:

**Z-27 Bir iş qeydi bir neçə sorta aid ola bilərmi?**
- Dizayn (DD:44, 08.10): bəli; əmək və material canlı ağac sayına görə qəpik dəqiqliyi ilə bölünür.
- Kod: bir iş qeydində tək `variety_id?` (spec 3.06:27).
- Cavabın:

**Z-28 Aqronom tövsiyəsinin modeli**
- Dizayn (DD:72, 06.10): tövsiyə strukturludur — kvartal, hədəf, preparat + doza + vahid, üsul, son tarix (+5 gün), prioritet, sənəd nömrəsi **AQ-№**. Status iş qeydindən törəyir, doza ±20% kənara çıxanda amber, tövsiyəsiz dərmanlama amber + səbəb.
- Kod: sadə `agro_tasks` — mətn + prioritet + `OPEN → DONE`, sənəd nömrəsi yoxdur (spec 3.11).
- Aydınlaşdırma: dizayn Aqronom bölməsini ★ tamamlanma şərti sayır (Y-01). Sən 10-26-da «aqronom barədə sual vermə, məlumat gətirəcəyəm» demisən. Ona görə burada sual vermirəm, sadəcə qeyd edirəm: məlumat gələnə qədər kodda bu modelə görə heç nə yazılmır.
- Cavabın: (məlumat gələndə)

**Z-29 Satış «Kanal»ı**
- Dizayn (DD:62, 06.10): Kanal anlayışı çıxarılıb, yerinə «Satış növü: Yerli / İxrac» gəlib; İxracda təyinat ölkəsi məcburidir.
- Vault/kod: `channel_id`, Kanal kateqoriyası, `season_channel_sales` funksiyası (spec 3.08, 3.10; [[concepts/glossary]] `channels`). `phi_mode` seçimi də kanal üzərindədir (Z-11).
- Mənim fikrim: **a** — backend-də kanal qalsın, UI isə yalnız «Yerli/İxrac» göstərsin (kanal kataloqunda iki sətir). Səbəb: kodda dəyişiklik lazım deyil, hesabatlar işləməyə davam edir.
- Cavabın:

### 🔐 Super Admin (dizayn 10-28 ↔ [[decisions/0016-platform-admin]])

**Z-30 Platforma admininin modeli** — dizayn: DD:8, `wiki/modules/Super Admin.md`, DQ `Super Admin planı - 2026-10-28.md`, DH:573–591.

| # | Dizayn | ADR-0016 / kod | Mənim fikrim |
|---|---|---|---|
| a | 3 rol: Owner / Dəstək / Analitik (analitikdə adlar maskalanır) | tək superadmin kimliyi | sonra; MVP-də bir nəfərsən |
| b | **B «səssiz» rejimi** — müştərinin auditinə heç nə yazılmır, yalnız `platform_audit`-ə | hər yazı org auditinə `PLATFORM` aktoru ilə düşür | **a — mütləq.** Səbəb: müştəri öz datasında kimin nə dəyişdiyini görməlidir. Dizayn özü də «hüquqi bənd lazımdır» yazıb (DH:586) |
| c | dondurulmuş müştəriyə dəstək girişi olur | dayandırılmış org-a giriş yoxdur (Düzəliş 09-25) | a, ya da yalnız oxumaq üçün giriş |
| d | sessiya 30 dəq, +15 dəq uzatma, cəmi ≤120 dəq | org-giriş tokeni = access TTL | b — qısa sessiya daha təhlükəsizdir, kodda xərci azdır |
| e | ayrıca `platform_audit` (append-only) | platforma jurnalı yoxdur (P5 b) | b — girişlərin özünü də yazmaq üçün lazımdır |
| f | MFA məcburi (yalnız Handoff-da yazılıb, sənin siyahında yoxdur) | 2FA yoxdur (P2 c) | b — platforma admininin hesabı bütün müştərilərə açılır, MFA standart praktikadır |
| g | audit etiketi «Shoomla dəstək (admin)» | «Platforma» (OQ2 §30) | fərq yoxdur, sadəcə adın seçimidir |
| h | tariflər 49 / 119 / 249 ₼ + 30 ₼/bağ («təxmin, hələlik qalsın») | lisenziya açarı MVP-dən sonradır, kodda yalnız `farm_limit` var | qeyd üçün; qərar deyil |

- Cavabın (a–h):

---

## B. Dizaynda var, vault/kodda yoxdur (Y)

Bunlar sənin dizayn tərəfində verdiyin qərarlardır. Backend-də heç biri yoxdur, ona görə ziddiyyət də yaratmır. Sual: **spec-ə yazılsın və backend planına girsin?** Cavab variantları: `v1` (deploy-dan sonrakı yaxın dalğa) · `sonra` · `yox`.

| # | Nə | Mənbə | Cavabın |
|---|---|---|---|
| **Y-01** | ★ **Layihənin tamamlanma şərti:** Göllər və Aqronom bölmələri tam formada olmadan layihə bitmiş sayılmır. Suvarma & Göllər ✅ (10-26); Aqronom ⏳ — sən məlumat gətirəcəksən | DD:102 (09-24), DD:528–530, DL:131 | vault-a yazıldı (bax C) — təsdiq: |
| Y-02 | Aylıq maaşın həyat dövrü: ay bitəndən sonra avtomatik qaralama hazırlanır → insan təsdiq edir; bağın maaş başlanğıc ayı bir dəfə yazılır; işçidə işə giriş ayı (`hiredOn`); təsdiqsiz maaş balansa düşmür | DD:519–526 | |
| Y-03 | İşə görə ödəniş (günəmuzd ya işə görə, qarışıq olmur): ₼/vahid iş növündə saxlanır; ödəniş vahidi ≠ iş vahidi (məs. ₼/ağac, iş cərgə ilə); məsul şəxs məcburidir | DD:30, DD:10 (QS-072), DL:489–492 | |
| Y-04 | R-07g: sortun «yığım bitdi» tarixindən sonrakı sahə xərci gələn sezonun mayasına keçir (qablaşdırma, logistika və tara bu sezonda qalır) | DD:535–537, DH:249 | |
| Y-05 | Kassa icazəsi şəxs × bağ × istiqamət («Pul verir» / «Pul qəbul edir»); icazəsiz şəxs siyahıda görünmür | DD:83; DQ `Sahib qeydləri…` Task 5 | |
| Y-06 | Günəmuzd kateqoriyası üzrə ödəniş qrafiki (hər N gündən bir və ya həftə günləri) → «Bu gün» kartı və siqnal; aylıq maaşın ödəniş günü = **növbəti ayın N-i**, gün 1–31 və ya ≤7 günlük aralıq | DD:60–61, DD:40 ③, DD:47 | |
| Y-07 | Sürücü ayrıca işçi növüdür; ödəniş ₼/gün, motor-saat və ya aylıq | DD:63, DD:64 #8 | |
| Y-08 | Ağacı başqa kvartala köçürmək (ziyan sayılmır, maya köçmür; yalnız eyni bağ daxilində) | DD:54 | |
| Y-09 | Göndərmə «sonlandırılır»: rəqəmlər donur, bunu yalnız Sahib edir, yenidən açanda səbəb məcburidir; xatırlatma default 30 gün | DD:91 ②③ | |
| Y-10 | Alınmış məhsul (ticarət malı): lot «Mənbə: Alış», mənfəət satıldıqca tanınır | DL:1458, :1467 | |
| Y-11 | İlkin sərmayə — bağ başına tək rəqəm (yalnız Sahib, audit; kassaya və mayaya toxunmur) | DD:31 | |
| Y-12 | İlkin borc qalığı istiqamətlə (alacaq/verəcək, torpaq sahibinə də); idxala yeni növlər: anbarın ilkin qalığı, Kvartallar CSV, Davamiyyət CSV | DD:10, DD:12 | |
| Y-13 | 18.10 cavab forması — **v1:** kassa sayımı (fərq 0 olanda da qeyd), kvartalın tam tarixçəsi, gözlənilən qiymət → gözlənilən gəlir, çiləmə jurnalının ixracı. **v2:** illik plan/büdcə, ümidsiz borcun silinməsi, FEFO, alış vahidi ≠ anbar vahidi, icarə xatırlatması, hava, fenologiya, bağ xəritəsi. **Rədd:** WhatsApp düyməsi, verəcəyin yaşı, aylıq anbar sayımı | DD:24; DQ `Backend vault analizi - SAHİB SUALLARI (18.10 ilk iş).md` | |
| Y-14 | Kiçik qaydalar: cərgə faktı ≤ kvartalın cərgə sayı (blok) · iş növü qrupu (Adi / Dərman-gübrə; Dərman-gübrədə material məcburi) · itki səbəbləri bağ-bağ kataloqdur · bir gündə adam-gün kateqoriya üzrə gələnlərdən çoxdursa amber · 3 gündən köhnə iş davamiyyət qapısından keçir · PHI satış xəbərdarlığı yalnız FIFO aralığı PHI partiyasına düşəndə çıxır · PHI «0» ≠ «bilinmir» · pul görməyən rol maliyyə ixracını almır (R-63) | DD:65, :52, :64 #10, DL:243, DD:40 ②, DD:19, DD:14 QS-031, DH:202 | |
| Y-15 | **Domen `shoomla.az` alınıb** (28.10) — D31 `APP_PUBLIC_URL` = `https://app.shoomla.az` olsun? (§47 «app + api subdomenləri») | `claude_design_logic_view/wiki/Backlog.md:44` | |
| Y-16 | Zay məhsul (Task 22) — hələ qərar yoxdur, yalnız sual sənədi var: `hesabat/Zay mehsul - suallar - 2026-11-03.docx` | DL:8 | — (cavab gələndə) |

---

## C. Mən nə düzəltdim (owner qərarı tələb etməyənlər)

- **Vault-un öz içindəki ziddiyyət:** spec 3.14 «yığımsız sezon xərci avto Ziyan (R-07d)» yazırdı, [[decisions/0009-finance-cost-model]] və OQ2 §34 Q5 c isə «Ziyan yoxdur» deyir → 3.14 kodla uyğunlaşdırıldı (köhnə mətn üstündən xətt çəkilib saxlanılıb).
- **Artıq qərarı olan, kodu gözləyən bəndlər** (ziddiyyət deyil): qeydi olan kvartal və əkmə yalnız arxivlənir — OQ2 §46 ilə dizayn DD:91 ① eynidir, kod hələ kaskadla silir (`parcel.service.ts`). Tamamlanmış sahə işinin ləğvi yoxdur — dizayn DD:68 ilə kod (`cancel` yalnız gözləyən işdə) eynidir.
- **Tamamlanma şərti (Y-01)** [[resume]]-yə və [[syntheses/mvp-roadmap]]-ə yazıldı.
- **Səhifəsi olmayan kavramlar** (vault-un indiki kanonu ilə, dizayn fərqləri bura link olunub): [[concepts/tara]] · [[concepts/phi-ve-gozleme-muddetleri]] · [[concepts/dovr-kilidi]] · [[concepts/gonderme-ve-saxlama-lotu]].
- **Spec fayllarında işarə:** hər əlaqəli spec faylının başına bu səhifəyə və Z/Y nömrələrinə link qoyuldu ki, oxuyan fərqdən xəbərdar olsun.
- **Dizayn qovluğu:** `claude_design_logic_view/uploads/agri/` (vault-un 2026-10-14 tarixli köhnə nüsxəsi, 229 MB, 898 .md) silindi. Səbəb: onunla eyni adlı səhifələr (NOW, index, CLAUDE…) axtarışı və linkləri qarışdırırdı. Dizayn sənədlərində ona yalnız mənbə kimi istinad olunur, link yoxdur. Backup: `~/Documents/Obsidian/.backups/agri-design-uploads-agri-snapshot-2026-10-14.tar.gz`; vault-un LINT-dən əvvəlki tam backup-ı: `…/.backups/agri-vault-2026-11-03-prelint.tar.gz`.
- Brend faylları ([[index]]-ə əlavə olundu): `claude_design_logic_view/brend/shoomla/` (svg + png).

## D. Dizaynın «Backend vault analizi» (10-17) tapıntıları — status

| Tapıntı | Status |
|---|---|
| Vault-da hash-suffiksli dublikatlar var | **Yanlışdır** real vault üçün — dublikatlar `uploads/agri/` nüsxəsinin özündə idi (silindi) |
| Backend dizaynın 23.09 vəziyyətinə bağlıdır, 24.09–17.10 dəyişiklikləri vault-da yoxdur | **Doğru idi** → bu səhifə həmin boşluğu bağlayır |
| Owner-in iki kanalda cüt cavabları var | **Doğru** → A bölməsi (Z-01…Z-30) |
| Tamamlanma şərti vault-da yoxdur | **Doğru idi** → düzəldi (Y-01) |
| Brend / AI əhatəsi | 10-20 LINT-də düzəlib (OQ2 §39, §45) |
| NOW ~3 KB, SESSION-STATE uzundur | doğrudur, qəsdəndir (NOW ≤3 KB limiti) |

**Növbəti addım:** A və B bölmələrində «Cavabın:» sətirlərini doldur, sonra mənə «cavab verdim» de.
