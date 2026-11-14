# Sahibə suallar: qrup B14d + B15a .. B15d və əvvəlki sessiyalardan açıq qalanlar

Yazılıb: 2026-11-14 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Cavablar (sahib 2026-11-14, «Default» sətrlərində): dəyişdirilən default-lar Q115 b, Q104 b, Q105 c, Q96 b; qalan
hamısı default (a). Qeyd: `MORNING_QUESTIONS.md` «Owner answers 2026-11-14». Q105 c üçün etiket yazılmayıb: təklif
«Ağac (tutum)», həmin slice qurulanda təsdiqlənəcək.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qalır. Hər sualda «indi» yazılan default app-də artıq tətbiq olunub; cavabınız onu təsdiqləyir və ya dəyişir.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla:
`scripts/parity/s3-b14d/out/`, `scripts/parity/s3-b15/out/`.

Bölmələr:

- A. Bu qrupun sualları (Q115, Q116, Q117) - qurmağa başlamazdan əvvəl lazımdır.
- B. Torpaq modulunda əvvəl açıq qalanlar (Q99 .. Q114) - default-lar tətbiq olunub, təsdiq gözləyir.
- C. Digər modullar və proses (Q96, Q97, Q108).
- D. Soruşulmur, çünki mənbə artıq cavab verir (məlumat üçün).

---

## A. Bu qrupun sualları

### Q115 - «Bu sezon su» xanası haraya aparır (B15a)

- Kontekst: kvartal detalında yeni xana «Bu sezon su» («6 saat · 1 suvarma · sezon 01.01.2026-dən») düymədir. App-də
  «Suvarma & Göllər» modulu hələ yoxdur (boş səhifə).
- Prototip: «Suvarma & Göllər»-i «Jurnal» tabında açır (P:10701, canlı). Bu modulu olmayan rol (qa-muhasib) isə İdarə
  panelinə düşür (canlı `scripts/parity/s3-b15/out/confirm-water-roles-1280.txt`); Aqronom və Baxış modula banner ilə düşür.
- Variantlar:
  - a) hər rol üçün suvarma səhifəsinə link, göllər kartındakı «Göllər bölməsi →» kimi (modulu olmayan rol öz başlanğıc
    səhifəsinə düşür, prototiplə eyni nəticə);
  - b) link yalnız suvarma modulu olan rollara, digərlərinə adi mətn;
  - c) modul yaranana qədər hamıya adi mətn.
- Default: b.
- Cavab:

### Q116 - kvartaldan kvartala keçəndə detal nəyi yadda saxlayır (B15b, B15d)

- Kontekst: detalda iki yeni açılıb-bağlanan blok var: «Sahədəki materiallar · N qeyd» və «Tarixçə» (süzgəc düymələri
  «Hamısı», «Sahə işləri», «Əkmə & itki», «Struktur» və «Daha çox göstər»).
- Prototip: hər blokun açıq / bağlı halı və süzgəc bütün sessiya üçün birdir: növbəti kvartal da açıq və eyni süzgəclə
  açılır; səhifə yenilənəndə bağlanır (P:10709, P:10735, P:10746, canlı 1280 və 390). «Daha çox» ilə açılan səhifə sayını
  da saxlayır.
- Variantlar:
  - a) açıq / bağlı hal və süzgəc sessiya boyu qalır, amma hər kvartal ilk 15 hadisədən başlayır;
  - b) səhifə sayı da qalır;
  - c) hər kvartal bağlı və «Hamısı» ilə açılır.
- Default: a (app tarixçəni serverdən səhifə-səhifə oxuyur; siyahıdakı Q100 a kimi).
- Cavab:

### Q117 - «Sahə işləri» və ya «Əkmələr» modulu olmayan rol tarixçədə hansı hadisələri görür (yeni, B15d)

- Kontekst: yeni «Tarixçə» struktur dəyişikliklərini, əkmələri, itkiləri və sahə işlərini (briqada və işlənən
  materiallarla) bir siyahıda göstərir. App-də Mühasib-in nə «Sahə işləri», nə «Əkmələr» modulu var; Aqronom-un
  «Əkmələr»-i yoxdur («Sahə işləri» FW-19 qurulana qədər yoxdur).
- Prototip: hadisələr rol yoxlaması olmadan qurulur (P:10721-10733). Canlı: menyusunda bu iki modul olmayan qa-muhasib
  QA-SEZON «Alma bağı · 1-ci kvartal»-da «Tarixçə · 13 hadisə · struktur, əkmə, itki, sahə işləri, yığım» görür
  (`scripts/parity/s3-b15/out/confirm-proto-all-1280.txt:134`).
- Variantlar:
  - a) kvartal detalını oxuyan hər rol bütün hadisə növlərini görür (prototip kimi);
  - b) backend «Sahə işləri» olmayan rola sahə işi hadisələrini, «Əkmələr» olmayan rola əkmə / itki hadisələrini vermir;
  - c) b kimi, üstəlik həmin süzgəc düymələri də gizlənir.
- Default: a. Zəif tərəfi: sahə işinin detalları (briqada, materiallar) jurnalı aça bilməyən rola da görünür; son sözü
  backend deyir (AN-183).
- Cavab:

---

## B. Torpaq modulunda əvvəl açıq qalanlar

### Q99 - xülasələrdə «ağac» yoxsa «ağac (tutum)» (B12a)

- Kontekst: bağ və meyvə qrupu xülasələri «{n} kvartal · {ha} ha · {ağac} ağac». App-də yalnız tutum rəqəmi var
  (əkilmiş ağac sayı hələ backend-dən gəlmir, AN-13); Q13-ə görə sütun və KPI «Ağac (tutum)» adlanır.
- Prototip: «… ağac» əkilmiş ağaclarla (P:10888, P:10891).
- Variantlar: a) prototip mətni «… ağac» (yanında KPI kartı «Ümumi ağac (tutum)» yazır); b) əkilmiş say gələnə qədər
  hər iki xülasədə «… ağac (tutum)».
- Default (indi): a.
- Cavab:

### Q100 - açılmış meyvə qrupu nə qədər açıq qalır (B12b)

- Kontekst: siyahıda «Göstər — 5 kvartal» ilə açılan qrup.
- Prototip: bağ dəyişəndə də açıq qalır (P:10910, canlı); səhifə yenilənməsi yoxlanmayıb.
- Variantlar: a) sessiya boyu (bağ + meyvə üzrə), yeniləmə və ya çıxışdan sonra bağlı; b) cihazda yadda qalır
  (yeniləmədən sonra da); c) hər bağ dəyişəndə bağlanır.
- Default (indi): a.
- Cavab:

### Q101 - əkmə redaktə olunandan sonra siyahıda sortların sırası (B12b)

- Prototip: «Meyvə · Sort» adları əkmə qeydlərinin sırası ilədir, redaktə olunan əkmə sona keçir (P:7395-7396,
  P:10595; sizin datada Quba 1-ci «Fuji, Rozblov, Golden», halbuki Golden ilk əkilib).
- Variantlar: a) yaranma sırası, redaktə yerini dəyişmir («Golden, Fuji, Rozblov»); b) prototip kimi, redaktə olunan
  sona keçir; c) əkmə tarixinə görə.
- Default (indi): a.
- Cavab:

### Q102 - boş bağda «İlk kvartalı yarat» düyməsini kim görür

- Prototip: düyməni bağı görən hər rol görür (P:501, P:10603, canlı: Mühasib «yalnız baxış» banneri altında görür və
  sehrbaz açılır).
- Bu, OQ-25 a-ya uyğundur (baxış roluna yazı düyməsi göstərilmir). Bu sualı «OQ-25 ilə bağlandı» kimi qəbul edə və ya
  ayrıca cavablaya bilərsiniz.
- Variantlar: a) düymə yalnız kvartal yarada bilən rollara; b) prototip kimi hamıya (saxlamanı backend rədd edir).
- Default (indi): a.
- Cavab:

### Q103 - tutum sütununun ingiliscə başlığı

- Kontekst: prototip yalnız Azərbaycancadır. «Trees (capacity)» 115 px-dir və qonşu sütunun üstünə çıxırdı.
- Variantlar: a) «Trees (cap.)», tam izah başlığın ipucunda; b) «Trees»; c) sizin istədiyiniz söz.
- Default (indi): a.
- Cavab:

### Q104 - 820 ilə ~1127 px arası enlikdə torpaq cədvəli

- Kontekst: cədvəlin bütün sütunları üçün ən azı 830 px lazımdır.
- Prototip: panel kəsir (P:778 `overflow:hidden`): sağ sütunlar (Suvarma, ox, Ağac-ın bir hissəsi) görünmür və
  əlçatmazdır.
- Variantlar: a) prototip kimi kəsilir; b) panel öz içində yana sürüşür (bütün sütunlar əlçatan); c) bu enlikdən aşağı
  telefon kartları göstərilir.
- Default (indi): b.
- Cavab:

### Q105 - «Ümumi ağac (tutum)» KPI kartı dar ekranda (~820-855 və 961-1027 px)

- Kontekst: «Ümumi ağac (tutum)» etiketi prototipin «Ümumi ağac» sözündən (P:10861) uzundur, bir sətir çox bükülür;
  KPI sırası bu iki aralıqda 4 və ya 8 px hündür olur.
- Variantlar: a) Q13 etiketi qalır, bu aralıqlarda sıra 4-8 px hündür; b) kartda «Ümumi ağac», «tutum» ipucunda;
  c) sizin istədiyiniz qısa etiket.
- Default (indi): c.
- Cavab:

---

## B2. Torpaq modulu: «Bütün bağlar» və sort tapıcı

### Q109 - «Bütün bağlar» altında mavi «yalnız baxış» qeydi (B13a, B13b)

- Kontekst: «Bütün bağlar» seçiləndə torpaq siyahısı və kvartal detalı yalnız baxışdır (OQ-2 c). Yaza bilən rola app
  mavi qeyd göstərir: «Bütün bağlar seçilib — bütün bağların cəmi, yalnız baxış. Kvartal əlavə etmək və dəyişmək üçün
  yuxarıdan bir bağ seçin.» (Materiallar kimi). Səhifə 55 px aşağı düşür (telefonda 92).
- Prototip: qeyd yoxdur, orada yazı düymələri işləyir (P:266-289, P:10598-10600).
- Variantlar: a) qeyd siyahıda və detalda qalır; b) qeyd yoxdur, düymələr sadəcə görünmür.
- Default (indi): a.
- Cavab:

### Q110 - «Bütün bağlar» altında «Kvartal» / «Parsel» sözləri (B13a)

- Kontekst: prototipdə bütün təşkilat üçün bir söz var. App-də hər bağın öz sözü var (sizin N5 a cavabınız). «Bütün
  bağlar»-da fərqli sözlü bağlar bir səhifədə durur (demo: Quba «Kvartal», Şamaxı «Parsel»).
- Variantlar: a) hər bağ bölməsi öz sözü ilə («4 kvartal · …», «1-ci parsel»); heç bir bağa aid olmayan yerlər (sütun
  başlığı, KPI) əsas söz «Kvartal»; b) «Bütün bağlar»-da hər yerdə əsas söz.
- Default (indi): a.
- Cavab:

### Q111 - «Bütün bağlar»-da sort tapıcı nəticəsində bağın adı (B14b)

- Prototip: «Bütün bağlar»-da nəticələr bağ adı olmadan verilir, ona görə «Alma bağı · 1-ci kvartal» iki dəfə (iki
  bağdan) dura bilər.
- Variantlar: a) yalnız «Bütün bağlar»-da nəticənin önündə bağın adı («Quba Bağı · Alma bağı · 1-ci kvartal»);
  b) prototip kimi, adsız.
- Default (indi): a.
- Cavab:

### Q112 - sortun bütün ağacları itmiş cərgələr sort tapıcıda (B14a)

- Prototip: sortla nə vaxtsa əkilmiş hər cərgəni sayır: sizin datada «Alma bağı · 1-ci kvartal»-ın 60-63 cərgələri Fuji
  ağacları itib Golden yenidən əkilsə də «Fuji» nəticəsində qalır.
- Variantlar: a) backend yalnız sortun canlı ağacı olan cərgələri sayır; b) prototip kimi, nə vaxtsa əkilən hər cərgə.
- Default (indi, yalnız mock-da): a.
- Cavab:

### Q113 - kvartal detalında hansı cərgələr halqa ilə işarələnir (B14c, B16 ilə qurulacaq, bu qrupda deyil)

- Kontekst: tapıcıda sort seçiləndə prototip kvartalın cərgələr kartında uyğun cərgələri halqa ilə işarələyir.
- Prototip: cərgənin sort mətni seçilən adı ƏHATƏ EDƏNDƏ halqa qoyur, ona görə «Gala» seçimi «Galaxy»-ni də işarələyir;
  itkilərdən əvvəlki etiketlə işləyir (`docs/inventory/land-sort-finder.md` I-17; halqa P:10643-10657).
- Variantlar: a) yalnız tapıcının həmin kvartal üçün göstərdiyi cərgələr; b) prototipin mətn uyğunluğu.
- Default: a.
- Cavab:

### Q114 - başqa moduldan qayıdanda «Bağlar & Torpaq» menyu linki (B14b)

- Kontekst: kvartal detalı açıqdır, istifadəçi başqa modula keçir və menyu ilə geri qayıdır.
- Prototip: detal açıq qalır, menyu linki onu yenidən göstərir.
- App: hər səhifənin öz ünvanı var; menyu linki siyahını açır, brauzerin «Geri» düyməsi detala qaytarır. Tapıcı paneli
  və seçilən sort hər ikisində qalır.
- Variantlar: a) menyu linki siyahını açır (app-in digər modulları kimi); b) son açıq detalı yenidən açır.
- Default (indi): a.
- Cavab:

---

## C. Digər modullar və proses

### Q96 - telefonda tara növü formu açılanda fokus (Materiallar, B11e2a)

- Prototip: «Yeni tara növü» açılanda fokus heç yerə keçmir (P:6332-6340). App-də fokus forma yüklənəndə «Ad» xanasına
  keçir. Toxunma telefonda (real cihazda yoxlanmayıb) Android Chrome bu anda klaviaturanı aça bilər.
- Variantlar: a) hər cihazda fokus «Ad»-a keçir; b) yalnız siçan / trackpad ilə «Ad»-a, toxunma ekranında klaviatura
  istifadəçi «Ad»-a toxunana qədər açılmır.
- Default (indi): b.
- Cavab:

### Q97 - təsərrüfat deaktiv etdiyi tara növünün «Qaytar»-ı (Materiallar, B11e2b)

- Kontekst: Şamaxı Qubadan gələn 10 Plastik yeşik saxlayır və öz «Plastik yeşik» növünü «Deaktiv» edir; bağlararası
  sətirdə «Qaytar» yenə həmin növü qaytarır (P:11446, P:11478).
- Prototip: deaktiv növü saxlayır, amma «Tara növü» seçimində ilk aktiv növü göstərir («Bim · 5 ₼»), çünki deaktiv növ
  seçimlər arasında yoxdur (P:11630).
- Variantlar: a) seçim deaktiv növü öz adı ilə göstərir («Plastik yeşik · 3 ₼»), yalnız bu qaytarma üçün; b) prototipi
  dəqiq köçür (seçim ilk aktiv növü göstərir, qəbz deaktiv növdür).
- Default (indi): a.
- Cavab:

### Q108 - köhnə gate hesabatına builder düzəlişi (proses)

- Kontekst: parity köməkçisindəki bir xəta iki köhnə gate hesabatında (`docs/inventory/gates/land-ledger-geo.md`,
  `land-empty-card.md`) 820-959 px üçün səhv prototip rəqəmləri yaratmışdı. Builder hər birinin sonuna tarixli
  «Correction 2026-11-13» bölməsi əlavə etdi, gate-in öz mətninə toxunmadı; növbəti gate düzəlişləri yenidən yoxlayıb
  doğru tapdı.
- Variantlar: a) bu formada icazə var (sonda tarixli bölmə, orijinal mətn toxunulmaz, növbəti gate yoxlayır);
  b) builder gate hesabatına heç vaxt yazmır, düzəlişlər yalnız yeni inventara gedir.
- Default (indi): a.
- Cavab:

### Q106 - dar masaüstü pəncərədə (820-863 px) üst paneldəki zəng

- Kontekst: 820-863 px arasında (dik tutulan planşet) üst panel sətri qısalır. Zəng düyməsi 36 px-dən 20 px-ə qədər
  sıxılır; uzun bağ adı ilə bütün səhifə yana sürüşə bilir (820-də 3 px-dən 68 px-ə qədər). Təxminən 888 px-dən sığır.
- Prototip: qayda eynidir (zəng sıxıla bilər, P:226); orada sətir masaüstü / telefon önizləmə düyməsi ilə daha uzundur,
  zəng 907 px-ə qədər sıxılır və səhifə yana sürüşür.
- Variantlar: a) prototip qaydası: zəng sıxılır, uzun ad səhifəni yana sürüşdürə bilər; b) zəng 36 px qalır, axtarış
  qutusu sıxılır; c) 864 px-dən aşağı axtarış qutusu gizlənir.
- Default (indi): a.
- Cavab:

### Q107 - səhifə yenilənəndən sonra yığılmış yan menyu

- Kontekst: istifadəçi yan menyunu ikon zolağına yığanda app bunu yadda saxlayır: yenilənmədən sonra yenə yığılı qalır.
- Prototip: yadda saxlamır, yenilənmə menyunu yenidən açır (P:6955).
- Variantlar: a) app yadda saxlamağa davam edir; b) prototip kimi, hər yenilənmədə menyu açılır.
- Default (indi): a.
- Cavab:

---

## D. Soruşulmur: mənbə artıq cavab verir

- Aqronom torpaq modulunu tam oxuyur, yalnız baxış: LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`). Canlı:
  qa-aqronom və qa-baxis «Bağlar & Torpaq» daxilində 1280 və 390-da sətir-sətir eynidir. Bu, Q98-i də bağlayır.
- Baxış roluna yazı düymələri göstərilmir (prototip «Əkmə qeyd et», «Redaktə», «Sil», «Anbara qaytar», «Yararsız»
  göstərib saxlamada rədd edir): OQ-25 a.
- Detaldakı «Sortlar» Mühasib və Aqronom üçün: prototip hər ikisinə göstərir (canlı); app indi Əkmələr icazəsinə bağlı
  olduğu üçün gizlədir. B14d-də göstəriləcək, sual lazım deyil.
- «Bütün bağlar» yalnız baxışdır: OQ-2 c. Hər saxlanan sahə qeydi ayrı sətir: Q40 a. Köçürmə üçün kataloq materialı
  lazımdır: Q84 a. Hər yazıya bir uğur toast-u: B9b gate qərarı.
- Q21 (Sahə işlərini kim görür): audit cavabı FW-19 (`docs/OWNER_QUESTIONS_2026-11-03.md:443`) onu əvəz edir: Aqronom
  «Sahə işləri»ni baxış kimi görür. Bu cavab heç bir plan faylında yox idi (LND-27 kimi); `task_plan.md`-yə bu qrupdan
  sonrakı ayrı slice kimi yazdım.
- Q92, Q93, Q94, Q95: 2026-11-11 default-larla qəbul etmisiniz (wiki `index.md`). Q12: texniki, bağlanıb.

Statusu qeydlərdə tam aydın olmayan iki köhnə sual (wiki «Q77-yə qədər cavablanıb» yazır, sualın öz bölməsində cavab
qeydi yoxdur). Cavablanıbsa boş saxlayın:

- Q20 - telefonda «Sezonlar» sort cədvəli: a) prototip kimi altı sütun, rəqəmlər xanada bükülür (indi); b) telefonda hər
  sort üçün kart.
  Cavab:
- Q23 - Operator-un kvartal və sort axtarışı (plan formu üçün): a) mock Operator-a əkmə siyahısını oxumağa icazə verir,
  backend-dən dar bir oxunuş istənib, AN-59 (indi); b) sahə işləri üçün ayrıca `lookups` endpoint-i.
  Cavab:
