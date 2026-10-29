---
type: module
updated: 2026-07-08
tags: [module, finance]
---
# Operating Cost (Məsrəf)

> **2026-07-08 (axşam):** Maya paneli Məsrəfdən **«Maya dəyəri» alt-tabına KÖÇDÜ** (Məsrəfdə keçid kartı
> qaldı). Yeni tab: panel + xülasə («sort seçin» qaydalı orta maya — ümumi blend YOXDUR) + «PUL HARA GEDİB»
> klikli kateqoriya barları + filtrli qeyd-qeyd xərc-izahat (faizli çiplər, sənəd-№ sırası) + vahid tam-detal
> modalı (KİMƏ NƏ QƏDƏR briqada sətirləri, «50% = 70 ₼» pay formatı, bölgü qaydası izahı) + bağ-sort
> yekununda satış/marja. → [[Cost Price]], [[log]] 2026-07-08 girişləri.

> **2026-07-07 (Plan B B4):** Məsrəf artıq ayrıca nav bəndi deyil — **Maliyyə** tabının «Məsrəf»
> alt-tabıdır (Gəlir | Məsrəf | Sərmayə | Kassa & Balanslar). Bütün funksiyalar olduğu kimi işləyir.
> Əlavələr (A5/A6/A7 + istifadəçi raundları): **iki şəxs** — nağdda «Tapşırıq verən» + «Ödəyən»
> məcburi, «veriləcək»də yalnız verən (R-26 v4); nisyə alışda **gözlənilən ödəniş tarixi** + «gecikib
> N gün» çipləri (R-28); xərc **texnikaya bağlana bilər** (yanacaq/təmir kartda cəmlənir, A7); sətirdən
> «Ödə» **hədəflidir** (recId — əvvəl öz qeydini örtür, R-24); sətirlərdə açıq **göz ikonu** (B10);
> Veriləcəklər zolağı top-5 çip + axtarışlı «hamısına bax» modalı (B5); maliyyə qeydi **detal modalı**
> (yaranma/status/ödənilib/qalıq + hədəfli ödənişlər).

> **2026-07-05 (axşam, istifadəçi raundu):** (1) **«Veriləcəklər» zolağı** səhifə başında — bütün
> ödənilməmiş qeyri-müştəri borcları (təchizatçı+işçi) tərəf-tərəf çiplərlə + «Ödə» (eyni ödəniş
> modalı) — dərin qruplarda itmir. (2) **Sətirdən ödəmə**: «veriləcək» qeydlərin yanında yaşıl «Ödə».
> (3) **Nişan TÖRƏMƏDİR**: tərəfin canlı balansı qeydlərə FIFO bölüşdürülür — tam örtülən «ödənilib»
> (+«ödənişlə bağlanıb»), yarı « qismən», qalan «veriləcək». (4) Ödənişi olan qeydin ləğvi BLOKlanır
> (əvvəl ödəniş ləğvi — [[Cash and Balances]]). (5) Maaş sətrində bağ seçimi YOXDUR — işçinin öz bağı.

> **2026-07-05:** **Aylıq maaşlar paneli** — maya panelinin altında kart: Reyestrdəki aylıq maaşlı
> işçilər (userStaff) üçün «Maaş hesabla» toplu ekranı (ay seçimi, işçi-işçi checkbox, bağ seçimi,
> ödənildi/veriləcək). Hər seçilmiş işçi üçün «Əmək» məsrəf qeydi (MS-№, sal:{key,month} möhürü) —
> ödənildi kassadan çıxır (overdraft bloku), veriləcək işçi borcu olur; lines:null → ümumi bağ xərci
> kimi maya hovuzuna çəki payı ilə düşür. Eyni ay təkrar hesablanmır (möhür; ləğv olunmuş sayılmır).
> Boş siyahıda «İşçi əlavə et» birbaşa Reyestr işçi modalını (Aylıq maaşlı preset) açır.

> **2026-07-04:** Drawer REAL qeyd yaradır: kateqoriya Reyestrdən (+modal), hədəf 3 səviyyə —
> **bütün bağ / meyvə bağı / kvartal** (+opsional sort və cərgə; sort×cərgə uyğunsuzluğu BLOKlanır),
> ödəniş [Ödənildi (overdraft blokla) | Veriləcək → təchizatçı borcu], MS-№, ləğv. Tamamlanan sahə
> işinin günəmuzd haqqı **avtomatik** «Əmək» sətri kimi düşür (kvartala bağlı). Səhifənin başında
> **canlı Maya paneli**: bağ üzrə sezon başlanğıcı + kvartal-sort cədvəli (yığım / hədəfli / ortaq pay /
> cəmi / maya 4 onluq) + bağ-sort yekunu → [[Cost Price]].

Yearly recurring spend (feeds [[Cost Price]]) → [[Finance Model]].

- Expenses **grouped by category** (Əməliyyat, Kommunal, Əmək, Təmir, Nəqliyyat, Qablaşdırma) with a
  total per group and per-row party/status/amount. Statik ≈0.37 maya kartı silinib — maya CANLI paneldədir.

Demo confirmed total ≈ 54 600 ₼.
