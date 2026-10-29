---
type: spec
updated: 2026-08-14
tags: [n8, lot, close-lock, n9, spec]
---
# N8 — Saxlama lotu + close/lock + N9 ixrac təyinatı · dizayn speci

> **Status:** TƏSDİQLƏNDİ (sahib, 14.08 — 4 boşluq düzəlişi ilə: gsLinks×lotLinks eksklüzivliyi · lotsuz satış qalır · reopen avto-ziyanı silir · isExport bayrağı). Kanonik nüsxə budur; uploads/hesabat-dakı orijinal çıxarış-paket surətidir. Qərar bazası: [[Decisions]] 2026-08-14 (4 memarlıq qərarı, istifadəçi raundu) + `hesabat/Agromanager çıxarış — nəticələr.md`.
> **Problem (sahib, 14.08):** məhsul satışsız soyuducuya gedir; logistika · soyuducu haqqı · çeşidləmə · tara xərcləri yığılır. **Bu xərclər GƏLİR YAZMADAN qeyd oluna bilməlidir**, sonra satış olanda həmin satışın partiya kartına keçməlidir.
> **Kök səbəb:** N5 xərci `gsLinks→saleId` ilə SATIŞA bağlayır — satış yoxdursa bağlamağa yer yoxdur.

## 1. Həll — bir cümlə ilə

Xərcin yapışacağı yeni varlıq yaradılır: **SAXLAMA LOTU**. Zəncir `yığım → LOT → [xərclər] → satış(lar)`; satış lota **istinad edir**, lot satışa yox.

```
Yığım faktı (Sİ-№, sort bölgüsü)
        │
        ▼
   LOT (LT-№)  ──── xərclər (MS-№: logistika · soyuducu · çeşidləmə · tara)
        │                    ↑ əl ilə bağlanır, çəki payı ilə bölünür
        ▼
   Satış(lar) (GS-№) ──► partiya kartı = lotdan gələn maya + satışın öz xərcləri
```

## 2. Varlıq — `userLots[]`

| Sahə | Tip | Məcburi | Qeyd |
|---|---|---|---|
| `id` | `LT-###` | ✔ | ardıcıl, təkrarsız (Sİ/GS/MS pattern-i) |
| `date` | tarix | ✔ | lotun yaradılma / göndərilmə tarixi. **Gələcək tarix BLOK** (R-17 ailəsi) |
| `farm` | ref | ✔ | mənbə bağ (kassa=bağ prinsipi ilə uyğun) |
| `product` | str | ✔ | canlı əkmələrdən; bir lot = bir MƏHSUL (alma+üzüm qarışığı YOX) |
| `lines[]` | `{sort*, qty*}[]` | ✔ | **ÇOX-SORTLU LOT** — bir göndərişdə neçə sort varsa o qədər sətir (10 t = Golden 4 t + Fuji 3 t + Gala 2 t + Rozblov 1 t). Forma yığım faktının sort bölgüsü (R-09) ilə eynidir |
| `qty` | kq | törəmə | `Σ lines[].qty` — SAXLANMIR |
| `warnDays` | int | ✔ | «neçə gündən sonra xəbərdarlıq» — **lot yaradılanda yazılır**, default `cfgLotDays`-dən gəlir (konfiq yalnız default verir; sonradan dəyişməsi köhnə lotları YAZMIR — `cfgStartPoint`/`cfgRowSpace` pattern-i) |
| `loc` | obyekt | ✔ | `{kind: 'oz' \| 'kenar', farmId? , party?}` — öz soyuducumuz, yoxsa 3-cü tərəf (Quba). `kenar`-da tərəf REYESTRDƏN |
| `srcFw[]` | Sİ-№[] | — | hansı yığım qeyd(lər)indən gəlib (iz; opsional, əl seçimi) |
| `note` | str | — | |
| `status` | enum | ✔ | `acik` \| `baglandi` |
| `closed` | obyekt? | — | `{who, when, note?}` — yalnız Sahib (R-42) |
| `reopened[]` | obyekt[] | — | `{who, when, reason*}` — hər yenidən açılış izi |
| `createdBy` | {who,when} | ✔ | profildən, yazıla bilməz (R-19) |

**Qərar 2 (hər göndəriş = ayrıca lot) buradan çıxır:** 01.08-də 5 t → `LT-001`, 15.08-də 3 t → `LT-002`. Eyni sort, eyni soyuducu olsa belə AYRI qeydlər. Mal qarışmır; hər lotun öz tarixi, öz yaşı, öz xərc hovuzu var.

**Qərar 3 — ÇOX-SORTLU LOT (istifadəçi 14.08; ilkin «bir lot = bir sort» təklifim GERİ ÇƏKİLDİ):** bir göndərişdə 4 sort ola bilər — onu 4 sənədə bölmək kağız-dəftər prinsipinə ziddir («bir maşın = bir sənəd»). Texniki əsas: çox-sortluluq **yeni bölgü anlayışı tələb etmir** — R-09 (sort sətirlərinin cəmi) və R-07 (ortaq xərc sortlara çəki payı ilə) qaydaları onsuz da mövcuddur, sadəcə bir səviyyə aşağı tətbiq olunur. Üstəlik tək-sortlu lot app-ın öz dilinə zidd olardı (sort hər yerdə seqment səviyyəsində həll olunur, maya kvartal-sort kəsimindədir).
**Qəbul edilmiş qiymət:** qalıq izləməsi `lot` deyil, **`lot × sort`** səviyyəsindədir; satış «hansı lotun hansı sortundan» yazır.

## 3. Bağlantılar

### 3a. Xərc → lot (`userFin[xerc].lotLinks`)
`lotLinks: [lotId, …]` — N5-in `gsLinks` pattern-inin birəbir təkrarı.
- **Pay(lot) = qty(lot) ÷ Σ qty(bağlı lotlar)** — çəkiyə görə avto (R-05 qəpik-dəqiq: ilk N−1 pay round2, sonuncu qalıq).
- Σ çəki 0 → bərabər bölgü.
- UI-da bağlama nöqtəsi: **Məsrəf formasında «Lota bağla» çipləri** + canlı bölgü faizləri (N5 ilə eyni komponent).

**Niyə ƏL İLƏ, dövri avto-hesablama yox (qərar 3-ün əsaslandırması):**
Agromanager-də saxlama haqqı **dövri sifariş sənədi** ilə avtomatik hesablanır (tarif × gün/həftə/ay × miqdar). Bu yol RƏDD EDİLDİ:
1. **Tarif kataloqu + dövr mühərriki** tələb edir — onlarda bu bütöv bir modul (`FacturatiePrijsLijst` iki qatlı: qlobal + müştəriyə xas; `FacturatieOrderLineType`; ƏDV və mühasibat hesabı xəritəsi). MVP-yə sığmır.
2. **Heç kimin yoxlamadığı avto-qeydlər mayaya girər** — sahibin öz qaydası «uydurma yox, real praktika».
3. Aylıq soyuducu haqqı üçün əl yolu onsuz da kifayətdir: ayda bir Məsrəf qeydi yazılır və lota bağlanır.

*Qeyd: «avto xərc ödənilmiş kimi görünər» narahatlığı ƏSASSIZDIR — ödəniş statusu ayrıca sahədir (`ödənilib` / `veriləcək` / `köhnə qeyd`); avto qeyd `veriləcək` düşərdi, kassaya toxunmazdı. Qərar yuxarıdakı üç səbəbə görə verilib.*

### 3b. Satış → lot (`userFin[gelir].lotTake`)
`lotTake: [{lotId, sort, qty}]` — satış hansı lotun hansı sortundan neçə kq götürür.
- Satış formasında sort seçiləndə **həmin sortu daşıyan açıq lotlar** siyahısı çıxır: `LT-№ · tarix · yer · bu sortdan qalıq kq`.
- Σ `lotTake.qty` = satışın miqdarı (uyğunsuzluq → BLOK).
- `qty > (lot × sort) qalığı` → **BLOK** (mənfi qalıq yaranmır).
- **Qalıq düsturu:** `qalıq(lot, sort) = lines[sort].qty − Σ lotTake(lot, sort).qty` (ləğvli satışlar xaric).

## 4. Maya hesabı (törəmə, saxlanmır)

```
lot.qty              = Σ lines[].qty                                    (törəmə)

# İSTEHSAL — sort-sort, çünki hər sortun öz canlı ₼/kq-ı var (R-07)
istehsal(lot)        = Σ ( lines[i].qty × canlı bağ-sort ₼/kq[ lines[i].sort ] )

# BAĞLI XƏRCLƏR — əvvəl lotlar arasında, sonra lot içində sortlar arasında
pay(lot, MS)         = qty(lot) ÷ Σ qty(bağlı lotlar)                   (R-05 qəpik-dəqiq)
pay(lot, sort, MS)   = pay(lot, MS) × ( lines[sort].qty ÷ lot.qty )     (R-07 çəki payı)

lot_tam_maya         = istehsal(lot) + Σ pay(lot, MS)
maya(lot, sort)      = lines[sort].qty × ₼/kq[sort] + Σ pay(lot, sort, MS)
₼/kq(lot, sort)      = maya(lot, sort) ÷ lines[sort].qty                (4 onluq)

satışa düşən maya    = Σ ( lotTake[i].qty × ₼/kq( lotTake[i].lotId, lotTake[i].sort ) )
satış net            = satış məbləği − satışa düşən maya − satışın öz xərcləri
```

**Diqqət:** bölgü İKİ PİLLƏLİDİR — əvvəl xərc bağlı lotlar arasında (lot çəkisinə görə), sonra hər lotun içində sortlar arasında (sort çəkisinə görə). Bu, mövcud maya modelinin («qrup xərci → kvartal → sort») birəbir eynisidir, yeni qayda deyil.

**⚠ İKİQAT SAYMA QADAĞASI (N5-dən miras, server üçün kritik):** `lotLinks`-li xərc **sort-maya hovuzuna GİRMİR** — yalnız lot kartında sayılır. Belə xərcdə «əhatə / kvartal bölgüsü» və «texnika» seçimləri UI-da GİZLİDİR (13.08 · 3 dərsinin təkrarı).

**İstehsal mayası yoxdursa** net HESABLANMIR — «+ ?» göstərilir, saxta rəqəm yazılmır (N5 qaydası).

## 5. Close / lock

**Qərar 4: «Yekunlaşdır» düyməsini YALNIZ SAHİB basa bilər.** Operator/Mühasib görür, basa bilmir; server tərəfdə də rədd (R-21 ailəsi — Agromanager `CloseLot` → 403 canlı sübutu).

| Hal | Davranış |
|---|---|
| Bağlı lota yeni xərc bağlamaq | **BLOK** + izah: «LT-№ yekunlaşıb. Xərc yazmaq üçün əvvəl lotu yenidən aç» |
| Bağlı lotdan satış | **BLOK** (lot bitib) |
| Bağlı lotu yenidən açmaq | Yalnız Sahib · **səbəb MƏCBURİ (≥3 hərf)** · auditə tam sətir · `reopened[]`-ə yazılır |
| Bağlı lotun kartına baxış | Sərbəst; kartda **«YEKUN»** etiketi + kim/nə vaxt bağlayıb |

**Nə üçün BLOK, xəbərdarlıq deyil:** app-ın ümumi dili «amber + məcburi səbəb»dir, amma burada sahibin tələbi açıqdır — «bağlanandan sonra ona xərc bağlamaq OLMAZ». Qapı sərtdir, açar isə var (yenidən açma). Agromanager-in yumşaq modelindən qəsdən fərqlənirik: onlarda close/lock fakturalanma ilə örtülür, bizdə mənfəət hesabatının geriyə dönük dəyişməməsi hədəfdir.

## 6. Siqnallar (Xəbərdarlıqlar tabına)

| Siqnal | Şərt |
|---|---|
| **Köhnə açıq lot** | `status=acik` və `bugün − lot.date > lot.warnDays` — **hədd hər lotun ÖZ sahəsindən oxunur**, konfiqdən yox (istifadəçi qərarı 14.08) |
| **Mayasız lot** | lotda xərc var, amma bir və ya bir neçə sortun istehsal mayası yoxdur |
| **Qalıqsız açıq lot** | bütün sortların qalığı 0-dır, amma lot hələ bağlanmayıb → «yekunlaşdırmaq olar» |

`cfgLotDays` (Tənzimləmələr → Xəbərdarlıq hədləri, default **90 gün**) YALNIZ yeni lot formasının default dəyərini verir. Sahib «4 ay saxlayacağam» deyirsə həmin lotda 120 yazır — konfiqə toxunmadan.

*Qeyd: Agromanager-də belə siqnal YOXDUR (yalnız nəzarət ekranı var) — bu, bizim əlavəmizdir və proaktiv-siqnal fəlsəfəmizə uyğundur.*

## 7. UI

1. **Yeni bölmə: Maliyyə → «Saxlama lotları»** (7-ci alt-tab) — cədvəl: `LT-№ · tarix · sort · yer · ilkin kq · qalıq kq · tam maya · ₼/kq · status`. Filtr: bağ · sort · status · tarix aralığı. Sətir-klik → **LOT KARTI**.
2. **LOT KARTI** (N5 partiya kartının eyni cədvəl formatı): `MADDƏ · DETAL · PAY · MƏBLƏĞ · ₼/KQ` — istehsal sətri + hər bağlı xərc (tərəf · tarix · ödəniş statusu) + yekun 3 sətir (CƏM MAYA / QALIQ / ₼/kq). Başlıqda **«+ Xərc əlavə et»** (Məsrəf formu avto-dolu) və Sahibdə **«Yekunlaşdır»**.
3. **Məsrəf formasında** «Lota bağla» çipləri + canlı bölgü faizləri.
4. **Satış formasında** lot seçimi (açıq lotlar, qalıqla) + götürülən kq.
5. **Yeni lot** yaradılışı iki yoldan: Sahə işləri → yığım Tamamlasında «Lota göndər» qısayolu · Maliyyə → Saxlama lotları → «+ Yeni lot».

## 8. Qayda kataloquna əlavə (`Backend Handoff (surət 14.08).md`)

- **R-40 Saxlama lotu:** hər göndəriş ayrıca lot; bir lot = bir MƏHSUL, **çox sort ola bilər** (`lines[{sort,qty}]`, sort təkrarlanmır); `lot.qty` törəmədir (Σ lines); qalıq **(lot × sort)** səviyyəsində izlənir; mənfi qalıq BLOK (409). Lot SİLİNMİR — bağlanır və ya yenidən açılır.
- **R-41a Bağlama eksklüzivliyi:** bir xərc qeydində `lotLinks` və `gsLinks` EYNİ ANDA ola bilməz (422) — formada biri seçiləndə o biri gizlənir. Səbəb: hər ikisi partiya-kartı yoludur, ikisi birdən = ikiqat sayma (13.08 №10 dərsi).
- **R-41 Lot xərc bölgüsü (İKİ PİLLƏLİ):** `lotLinks`-li xərcin payı = lot çəkisi ÷ Σ bağlı lot çəkiləri; lot daxilində sortlara = sort çəkisi ÷ lot çəkisi (hər ikisi R-05 qəpik-dəqiq). Belə xərc **sort-maya hovuzuna girmir** (ikiqat sayma qadağası).
- **R-42 Lot bağlanması:** `status=baglandi` yalnız **Sahib** rolundan (server DENY-default, 403); bağlı lota xərc bağlama və satış → **423 LOCKED**; bağlama anında **qalıq varsa avto-Ziyan qeydi** yaranır (D-23; maya/kassa toxunulmaz); yenidən açma səbəblə (≥3 hərf) + auditə (append-only, R-20); **reopen bağlama anında yaranmış avto-Ziyan sətrini SİLİR** (jurnal-only, pula toxunmur — təhlükəsiz), yenidən bağlananda cari qalıqla təzədən yazılır. Avto-ziyan dəyəri prefill = qalıq kq × ₼/kq(lot,sort).
- **R-43 Satış-lot istinadı:** `lotTake` OPSİONALDIR — lotsuz satış (bağdan birbaşa; bütün köhnə qeydlər) qalır; seçilmiş sortun açıq lotu varsa formada AMBER tövsiyə («bu sortdan açıq lot var — lotdan götür»), blok yox. lotTake yazılıbsa: Σ `lotTake.qty` ≤ satış miqdarı — QARIŞIQ SATIŞ OLAR (klik-tur #7, 14.08): fərq avtomatik ANBARDAN sayılır (sort-maya ilə, partiya kartında ayrıca sətir); köhnə «cəm = miqdar» qaydası LƏĞV. Açanda ilk lot sətri miqdarla AVTO dolur; hər `lotTake.qty` ≤ həmin **(lot × sort)** cütünün canlı qalığı (409); satışa düşən maya `₼/kq(lot, sort)` ilə hesablanır.
- **R-45 Lot xəbərdarlıq həddi:** hər lot öz `warnDays` dəyərini daşıyır (yaradılışda məcburi, default `cfgLotDays`); siqnal lotun ÖZ dəyərindən hesablanır — konfiq dəyişikliyi tarixi lotları yazmır (`cfgStartPoint` pattern-i).

## 9. N9 — İxrac təyinatı (eyni tapşırıq dəstindən)

**Agromanager modeli BİZƏ UYĞUN GƏLMİR:** onlarda ayrıca təyinat sahəsi yoxdur — müştərinin ünvanından «Çatdırılma yeri» kimi törəyir. Sahibin tələbi daha sərtdir («HARA ixrac olunduğu MƏCBURİ qeyd edilməlidir»).

**Təklif:** satış/göndərmə sənədinə **`dest` sahəsi** — `{country*, market?}`.
- Məcburilik kanal ADINA yox, kanalın **`isExport` bayrağına** bağlıdır (reyestrdə Kanal qeydində quş; seed «İxrac» → bayraq açıq). isExport kanalda `dest.country` boş → save BLOK; digər kanallarda gizli. ⚠ SAHİBLƏ BAXILACAQ: bayraq yanaşması dəyişə bilər (sahib qeydi 14.08).
- Ölkə siyahısı reyestrdən (yeni kiçik kataloq `userCountries` və ya mövcud ölkə seed-i); «bazar» sərbəst mətn (opsional: «Dubai — HoReCa»).
- Müştəri qeydində ölkə varsa **default doldurulur**, amma dəyişdirilə bilir (Agromanager-in törəmə modelinin faydalı hissəsi).
- **Hesabat kəsimi:** Gəlir səhifəsində «Təyinat üzrə» qrup + CSV ixracında sütun. (Agromanager-də «Çatdırılma ölkəsi» analiz sütunu var — istiqamət təsdiqlənir.)
- Qayda: **R-44 İxracda təyinat məcburidir** (422).

## 10. Açıq nöqtələr — 5/5 CAVABLANDI (istifadəçi raundu, 2026-08-14)

| # | Sual | Qərar |
|---|---|---|
| 1 | Lot qalıqla bağlana bilərmi? | **BƏLİ — bağlananda qalıq avto-ZİYAN yazılır** (D-23 axını; ziyan maya hovuzuna girmir, kassaya toxunmur). Modal bunu açıq deyir: «LT-№ bağlanır — qalıq 300 kq Ziyan jurnalına yazılacaq». |
| 2 | Lot mütləq soyuducuda olmalıdır? | **XEYR — `loc.kind` sərbəstdir.** «Yığıldı, hələ sahədədir» halı da lotdur. Soyuducu məcburi deyil. |
| 3 | Bir lotda bir neçə sort? | **BƏLİ — çox-sortlu lot** (`lines[]`). İlkin «bir lot = bir sort» təklifi geri çəkildi — əsaslandırma §2-də. |
| 4 | Xəbərdarlıq həddi nə qədər? | **Hər lotun ÖZ `warnDays` sahəsi** — lot açılanda yazılır, `cfgLotDays` (default 90) yalnız ilkin dəyəri verir. Konfiq dəyişikliyi köhnə lotları yazmır. |
| 5 | Qalıq 0-da lot avto-bağlansın? | **XEYR — avto bağlama yoxdur, siqnal var** (§6). Bağlama şüurlu addım qalır. |

**Sahib təsdiqi hələ də lazım olan:** yuxarıdakılar istifadəçi ilə razılaşdırılıb; bağ sahibinin son baxışı `LT-№` nömrələmə formatı, «Saxlama lotları» bölməsinin yeri (Maliyyə 7-ci alt-tab) və ziyan-avto qaydası üzrədir.

## 11. İcra sırası (təsdiqdən sonra)

1. `userLots` varlığı + persist ÜÇLÜYÜ (state default + K1 validator + persistUser xəritəsi — 03.08 dərsi)
2. Maliyyə → «Saxlama lotları» siyahısı + lot kartı
3. Məsrəf formasına `lotLinks` (N5 komponentinin təkrar istifadəsi)
4. Satış formasına `lotTake` + qalıq yoxlaması
5. Close/lock + rol qapısı + yenidən açma
6. Siqnallar (3 növ) + `cfgLotDays`
7. N9 `dest` sahəsi + hesabat kəsimi
8. Reqressiya checklist-ə yeni yoxlamalar + MOBİL ×4 rebuild

Bağlantılar: [[Decisions]] · [[Backlog]] · `Backend Handoff (surət 14.08).md` · [[Cost Price]] · `hesabat/Agromanager çıxarış — nəticələr.md`

## Klik-tur 1 (14.08 axşam, istifadəçi) — 12 tapıntı üzrə spec düzəlişləri
- **#1 R-17 lot-tarixi:** gələcək tarix input-da `max=bugün` + seçilsə bugünə sıxılır; keçmiş sərbəst.
- **#2 QƏRAR — lot BİR MƏHSULDUR (dəyişmədi):** izlənmə praktikası + Agromanager modeli belədir; qarışıq maşın = hər məhsula ayrıca lot + xərc HƏR İKİ lota bağlanır (çəki bölgüsü avto). Formada izah yazıldı.
- **#3:** məsrəf siyahısı təsviri lotLinks/gsLinks-i tanıyır («Lot xərci — LT-001…»).
- **#4:** «Bütün məsrəflər» eyni gündə id-möhürü (saat) sırası.
- **#5:** lot kartında çoxsortlu lotda sort-sort «CƏM — <sort>» sətirləri; ümumi ₼/kq «ORTA» etiketli.
- **#7/#8:** lot formasında sort-sətri altında «sərbəst: X kq» (yığılıb − satılıb − digər açıq lot qalıqları) + amber (SOFT R-19); satışın sezon-qalıq xəbərdarlığı yalnız ANBAR (lotsuz) hissəsinə baxır.
- **#9:** satışda «Lotdan götür» bloku sortda açıq lot yoxdursa gizlənir.
- **#12 R-44 İCRA DƏRSİ:** «İxrac»dakı Azərbaycan «İ» (U+0130) JS regex /i bayrağına düşmür — yoxlama toLowerCase().indexOf('xrac'/'export') ilədir; reyestr kanal detalında «İxrac kanalı: bəli/xeyr» sətri; istifadəçi kanallarında redaktə-quşu (baza «İxrac» avto-bəli).
