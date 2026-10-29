# Agromanager çıxarış N8 — Maliyyə modulu — nəticələr · 2026-09-24

**Mənbə:** `tests.agromanager.eu`, tenant `tests (1429)`, Agromanager 8.0 (AGRO-1429). Canlı Playwright sessiyası.
UI maşınla azərbaycancaya tərcümə olunub. Mötəbər adlar Hollandca mənbə mətnidir (HTML-dən oxunub) və burada `kod` formatında verilir.

**Test datası:** `AZ-N8-` prefiksi, sonda silindi. Silinməyən qalıq və səbəbi §17-dədir.

**İcra EDİLMƏYƏN (sahib icazəsi gözlənilir):** faktura `Voltooien` («Tamamlayın» — Exact Online-a yazır) və `Verzenden` («Göndər» — müştəriyə e-poçt). Yalnız formaları sənədləşdirildi.

**Əminlik işarələri:** **[Əminəm]** — canlı test və ya mənbə mətni. **[Ehtimal]** — dolayı sübut. **[Təxmin edirəm]** — fərziyyə. **[Subyektiv]** — rəy.

Xam qeydlər: `xam/canli-qeydler.md`. Ekranlar: `ekranlar/`. Sübut faylları (PDF/XLSX): `subut/`.

---

## 0. Əsas nəticə

Agromanager-in «maliyyə modulu» mühasibat sistemi deyil. Bu, dörd ayrı kalkulyatordur:
- faktura və sifariş (`Facturatie`);
- əmək haqqı (`Tijdsregistratie`);
- preparat anbarının dəyəri (`Spuitschrift`);
- əmək xərci hesabatları.

Mühasibat kitabı, hesablar planı, bank uzlaşması və mənfəət-zərər hesabatı yoxdur. Mühasibat Exact Online-da aparılır. **[Əminəm]**

Ən ciddi 10 tapıntı:

1. **Bir fakturanın cəmi ekrandan ekrana fərqlidir.**
   - Redaktor: 801.90.
   - Server və PDF: 801.89.
   - Toplu «Tamamla» siyahısı: 805.99.
   - Faktura siyahısı isə məbləği üç rəqəmlə göstərir (məsələn, €795.332), halbuki ayar «2 rəqəm» deyir.

   Səbəb: hər ekran yuvarlaqlaşdırmanı başqa sırada edir (§2). **[Əminəm]**
2. **Fakturanı açıb heç nəyə toxunmadan saxlamaq məbləği dəyişir.** Vahid qiymət 0.4567 yuvarlaqlaşdırılmış halda (0.46) forma yüklənir və geri yazılır. Nəticədə sətir 535.61-dən 539.48-ə qalxır. **[Əminəm]**
3. **Bir sifarişdən üç faktura yazıldı** (F2, F3, F4), heç bir xəbərdarlıq çıxmadı. Sifarişin statusu «Gefactureerd» olsa da, «Factureren» düyməsi qalır. **[Əminəm]**
4. **Ödəniş fakturaya yalnız Belçika strukturlaşdırılmış mesajı (OGM) ilə bağlanır.** Faktura seçmək üçün sahə yoxdur. Düzgün OGM ilə ödəniş yazmaq **HTTP 500** xətası verdi. **[Əminəm]** Tamamlanmış faktura ilə yoxlanmadı, çünki bunun üçün icazə lazımdır.
5. **Sifarişdən yaranan fakturada ƏDV boş gəlir.** Belə faktura bazada mövcud olur, amma redaktorda ƏDV seçilmədən yenidən saxlanmır. **[Əminəm]**
6. **«Ödənildi, geri qaytarılmaz» deyilən əmək haqqı vərəqəsi URL ilə yenidən açılır.** Vərəqə `Loonfiche/Edit/{id}` ünvanında açılır. «Saxla» düyməsi onu «Hesablanıb» statusuna qaytarır, komponentlər isə səssizcə sıfırlanır. Nəticədə cəm 133.45-dən 128.50-yə düşür. **[Əminəm]**
7. **Ödəmə → yenidən açma → silmə ardıcıllığından sonra iş saatları həmişəlik kilidlənir.** Saatlar heç bir vərəqəyə bağlı qalmır, amma xərc hesabatlarında sayılmağa davam edir. **[Əminəm]**
8. **Eyni preparat sərfinin dəyəri hesabatın tarix aralığından asılıdır.** 1.75 kq aralıqdan asılı olaraq 35.00, 38.50 və ya 45.50 € çıxır. Anbar qalığı son alış qiyməti ilə, sərf isə dövrün orta qiyməti ilə qiymətləndirilir. Nəticədə 330 € alışdan 383 € «dəyər» yaranır. **[Əminəm]**
9. **Əmək xərci hesabatı ilə əmək haqqı vərəqəsi fərqli saat dərəcəsi işlədir.** Hesabat müqavilə növünün saat xərcini (12.50) götürür. Vərəqə isə əl ilə yazılan saatlıq əmək haqqını (11.50) götürür. Bu iki rəqəm arasında heç bir əlaqə yoxdur. **[Əminəm]**
10. **Ədədlərin daxil edilməsi modul-modul fərqlidir və xəta səssizdir.**
    - Fakturada «1234.5» yazanda 0 olur.
    - Müqavilə növündə «12,5» yazanda 125 olur, yəni rəqəm 10 dəfə böyüyür.

    **[Əminəm]**

---

## 1. Xəritə — maliyyə haradadır

| Modul (pack) | Hissə | Əsas URL | Nə edir |
|---|---|---|---|
| Facturatie | Fakturalar | `/Invoicing/Factuur/IndexOverzicht?type=Invoice` | Satış fakturası, kredit sətri, çap, göndərmə, toplu əməliyyat |
| Facturatie | Açıq borclar | `/Invoicing/FacturatieOpenstaand` | Müştəri üzrə açıq və vaxtı keçmiş borc |
| Facturatie | Alış borderosu | `/Invoicing/Factuur/IndexAankoopborderel?type=Receipt` | Təchizatçıdan alış sənədi (fakturalarla eyni cədvəl) |
| Facturatie | Ödənişlər | `/Invoicing/FactuurBetaling` | Ödəniş qeydi (OGM ilə) |
| Facturatie | Qiymət siyahısı | `/Invoicing/FacturatiePrijsLijst` | Qlobal və müştəri qiyməti, ƏDV, hesab kodu |
| Facturatie | Sifarişlər | `/Invoicing/FacturatieOrders?type=` | Satış, soyutma, çeşidləmə, alış sifarişi |
| Facturatie | Analiz | `/Invoicing/FacturatieOrdersAnalyse` | Kod səviyyəsində gəlir və kq qiyməti |
| Facturatie | Lot / qaimə statusu | `/Invoicing/LotStatus`, `/Invoicing/LeveringStatus` | «Hələ sifariş/faktura olunmayıb» monitoru |
| Facturatie | Hesabatlar | `/Invoicing/Report` | Çatdırılma, partiya (qiymətli), çeşidləmə hesabatı |
| Facturatie | Kataloqlar | `Btw`, `EmailTemplate`, `FacturatieOrderLineType`, `Fust`, `FustItem`, `FustVerpakkingswijze` | ƏDV, məktub şablonu, qablaşdırma qiyməti |
| Tijdsregistratie | Əmək haqqı | `Loonvoorschot`, `LoonFiche`, `WageComponent`, `PersoneelContractType`, `Loods` | Tranzaksiya, vərəqə, komponent, müqavilə, yaşayış yeri |
| Tijdsregistratie | Hesabatlar | `Report/IndexActivityCostReport`, `Report/IndexCultivationCostReport` | Fəaliyyət və becərmə üzrə əmək xərci |
| Spuitschrift | Preparat anbarı | `MiddelLocatieLog/...` | Giriş (qiymətli), çıxış, qalıq maye, inventar sayımı |
| Spuitschrift | Maliyyə icmalı | `Report/FinancialOverviewSpraybookReport` | Sərfin və anbar qalığının dəyəri |
| Oogst | Meyvə anbarı | `Harvest/Ongesorteerd/...`, `Gesorteerd/...` | Yalnız miqdar (kq, qutu) — dəyər yoxdur |
| Ayarlar | Faktura bölməsi, Exact Online | `/Invoicing/Instellingen` | Dörd Exact parametri — §15 |

Ekranlar: `N8-B-*`, `N8-R-invoicing-reports.png`, `N8-X-*`.

---

## 2. Ən kiçik vahid: ədəd daxil etmə, yuvarlaqlaşdırma, cəm

### 2.1 Ədəd daxil etmə — modul-modul fərqli **[Əminəm]**

| Yer | «1234,5» / «12,5» | «1234.5» / «12.5» | Qeyd |
|---|---|---|---|
| Faktura redaktoru (miqdar, qiymət) | düzgün | **0** — səssiz | Hollanda formatı: vergül |
| Müqavilə növü `Cost` (`type=number`) | **125** — 10 dəfə böyük, səssiz | düzgün | Brauzer vergülü atır |
| Əmək haqqı vərəqəsi `Uurloon` | 11.5-ə çevrilir | düzgün | Maska vergülü nöqtəyə çevirir |
| Preparat girişi (miqdar, qiymət) | nöqtəyə çevrilir | düzgün | `convertKommaToPunt` |

Ekran: `N8-D-02-invoice-3-lines-calc.png` (nöqtəli ədəd yazılanda sıfırlar görünür).

### 2.2 Sətrin və fakturanın hesablanması — redaktorda **[Əminəm]**

- Sətir brutto = qiymət × miqdar, 2 rəqəmə yuvarlaqlaşdırılır.
- Sətir netto = brutto × (1 − endirim), yenə 2 rəqəmə yuvarlaqlaşdırılır.
- ƏDV hər dərəcə üzrə netto cəmin üzərində bir dəfə hesablanır, sətir-sətir yox.
  - Sübut: 21% qrupu 150.00 + 0.06 + 0.06 = 150.12 × 21% = **31.53**.
  - Sətir-sətir hesablasaydı, 31.50 + 0.01 + 0.01 = 31.52 olardı.
- Yeni sətir əvvəlki sətrin endirim faizini miras alır. Bu, səssiz tələdir: 12.5% endirim iki test sətrinə öz-özünə keçdi.
- Endirim sütunu gizlidir. Onu `Korting (%)` düyməsi açır.

Test fakturası `AZ-N8-F1` (müştəri Tack Fruit):

| Sətir | Miqdar × qiymət | Endirim | ƏDV | Brutto | Netto |
|---|---|---|---|---|---|
| Alma Elstar | 1234,5 × 0,4567 | 5% | 6% | 563.80 | 535.61 |
| Nəqliyyat | 1 × 150 | 0 | 21% | 150.00 | 150.00 |
| Qutu | 3 × 19,999 | 12.5% | 0% | 60.00 | 52.50 |
| Yuvarlaqlaşdırma testi ×2 | 1 × 0,07 | 12.5% (miras) | 21% | 0.07 | 0.06 |

### 2.3 Eyni faktura — fərqli cəmlər **[Əminəm]**

| Harada | Cəm (ƏDV daxil) | Necə hesablanır |
|---|---|---|
| Redaktor | **801.90** | Sətirləri əvvəl yuvarlaqlaşdırır, sonra toplayır |
| Server / detal / PDF | **801.89** | Yuvarlaqlaşdırmadan toplayır; bazada 801.8883 |
| Toplu «Voltooien» siyahısı | **805.99** | Vahid qiyməti əvvəl 2 rəqəmə (0.46, 20.00) yuvarlaqlaşdırır |
| Faktura siyahısı | **3 rəqəm** göstərir, halbuki ayar «2 rəqəm» deyir | Xam server rəqəmi göstərilir. Misal: fakturanın sonrakı vəziyyətində €733.288 / €795.332 (server 795.3317) |

Detal səhifəsində göstərilən hissələr cəmə uyğun gəlmir: 738.23 + 32.14 + 31.53 = 801.90, cəm isə 801.89. PDF icmalında da eyni problem var: «535,61 + 32,14 = **567,74**» yazılıb (düzgünü 567,75). Serverin xam rəqəmi: 535.6063 + 32.1364 = 567.7427.

Ekranlar: `N8-D-03-invoice-vat-rounding.png`, `N8-D-05-invoice-saved-concept.png`, `N8-D-10-bulk-complete-modal.png`; sübut: `subut/N8-D-invoice-AZ-N8-F1.pdf`, `.xlsx`.

### 2.4 Yenidən açanda məlumat pozulur **[Əminəm]**

Redaktor vahid qiyməti yuvarlaqlaşdırılmış halda yükləyir: 0.4567 → **0.46**. Heç bir sahəyə toxunmadan «Saxla» basanda:
- 1-ci sətir 535.61 → **539.48** olur;
- serverdə cəm 795.3317 olur (bu vaxt kredit sətri də dəyişmişdi).

«Dublikat» da artıq yuvarlaqlaşdırılmış 0.46-nı köçürür.

Ekranlar: `N8-D-12-editor-reload-rounded-and-negative-credit.png`, `N8-D-13-saved-after-reopen.png`, `N8-D-21-duplicate-editor.png`.

### 2.5 Kredit sətri **[Əminəm]**

- «Credit» sətir növü işarəni dəyişmir: +10 yazıldı, cəmə +8.75 əlavə olundu (miras 12.5% endirimlə).
- Məbləği azaltmaq üçün mənfi qiymət yazmaq lazımdır: −10 → −8.75, ƏDV də azalır.
- Kod `isCreditFactuurWithFactuur` → «Auto tegen» məntiqi göstərir: faktura ilə bağlı kredit fakturası tamamlananda onunla avtomatik əvəzləşdirilir. Bu, icazə olmadığı üçün icra edilmədi. **[Ehtimal]**

Ekran: `N8-D-11-credit-line.png`.

---

## 3. Əsas məlumatlar (master data)

**ƏDV** (`/Invoicing/Btw`) **[Əminəm]**
- Dərəcələr: 0, 6, 21%.
- Sahələr: `Percent`, `BillingText`, `UblTypeID`, `Description`.

**Faktura sətir növləri** — 10 ədəd **[Əminəm]**: Ongesorteerd 1, Gesorteerd 2, Leeggoed 3, Algemeen 4, Koeling 5, Sortering 6, Fruit verkoop 7, Transport 8, Na oogst behandelingen 9, Credit 10.
- Sifariş sətir növü kataloqu boşdur.

**Qiymət siyahısı** — qlobal və hər müştəri üçün ayrıca **[Əminəm]**
- Blokları:
  - ayrı əşyaların qiyməti;
  - daxil/xaric (incl/excl);
  - sətir növü üzrə ƏDV;
  - **sətir növü üzrə mühasibat hesabı (`Grootboekrekeningen`)** — Exact üçün yeganə hesab xəritəsi.
- Müştəri səviyyəsində əlavə bloklar: qablaşdırmanın alış, satış və kirayə qiyməti, onların incl/excl ayarı, ƏDV və kirayə ƏDV-si.
- Siyahıya əl ilə əlavə etmək üçün UI yoxdur. Siyahı yalnız fakturanın hər saxlanmasında açılan «Prijslijst update» pəncərəsindən dolur. Hər sətir üçün seçim: Klant / Globaal / Overslaan. Pəncərədə ayrıca «ƏDV dərəcəsi dəyişiklikləri» bölməsi də var.
- Tapıntı: Tack Fruit siyahısında «Algemeen → 6%» ƏDV istisnası tapıldı və silindi. Bu yazı bizim test axınımızdan qalıb: ID 1-dir, tenant-da N7-dən əvvəl faktura olmayıb. Deməli, sətir ƏDV-sinin dəyişməsi səssizcə müştərinin standartına çevrilə bilər. **[Ehtimal]**

**Qablaşdırma (`FustItem`, «Leeggoed»)** **[Əminəm]**
- Qiymət sahələri: `BuyPrice`, `SellPrice`, `RentPrice`.
- Incl/excl ayarları: alış, satış, çeşidləmə, soyutma, kirayə üçün ayrıca.
- ƏDV: `BtwID`, `BtwRentID`.
- Digər: `CountableAsInvoiceUnit`, `TarraWeight`, `Retour`.

**Kontakt** — maliyyə sahələri **[Əminəm]**
- Növ: Teler, Klant sortering, Klant, Leverancier, Leverancier gewasbescherming, Transporteur.
- Rekvizitlər: `KredietLimiet`, `BTWNummer`, `KVKNummer`, `IBAN`, `BetaalPeriode`.
- PEPPOL: sxem (0208, 9925, 0204, 9930, 0060, 0130, 9913, 9957, 0088 …) və ID.
- Endirimlər: meyvə %, qablaşdırma %, yenidən qablaşdırma %.
- E-poçt ünvanları: qaimə, faktura, alış borderosu.
- Təşkilat (Belorta, BFV, Coforta, Fruitmasters, The Greenery), ana kontakt.
- Detal səhifəsindəki «FACTUREN» bloku qaralama fakturaları da «Openstaand» kimi göstərir (4 faktura, 5 730.67 €). Açıq borclar ekranı isə qaralamaları saymır. Deməli, açıq borc iki yerdə fərqli görünür.
- «KOPPELING» bloku kontaktı AGRO-ID ilə başqa Agromanager şirkətinə bağlayır. **[Ehtimal]** Bu, iki şirkət arasında məlumat mübadiləsi üçündür.

**Öz şirkət** **[Əminəm]**
- Sahələr: ad, ünvan, mühasibat e-poçtu, KCB, GLN, ƏDV nömrəsi, KVK, PEPPOL, loqo.
- **IBAN sahəsi yoxdur.** Buna görə PDF-in 2-ci səhifəsindəki ödəniş blankında «Account number» boş qalır.

**E-poçt şablonları** — 4 ədəd: Facturatie, Herinnering, Levering, Pickorder **[Əminəm]**
- Dəyişənlər: `{bedrijfsnaam} {factuurtype} {factuurnummer} {url} {url-full} {adres} {postcode} {stad} {land} {telefoonnummer} {email}`.
- **Məbləğ, son tarix və qalıq borc üçün dəyişən yoxdur.** Xatırlatma məktubu borcun məbləğini yaza bilmir.

Ekranlar: `N8-B-*`.

---

## 4. Fakturanın həyat dövrü

**Yaratma** **[Əminəm]**
- `Nieuwe factuur` pəncərəsi iki şey soruşur: müştəri və nömrə.
- **Nömrə sərbəst mətndir, amma sistem təklif edir:** sonuncu nömrə + 1 (F3-dən sonra `AZ-N8-F4`, alış borderosunda `AZ-N8-AB2`).
- Unikallıq göndərən şirkət üzrə yoxlanır (`CheckInvoiceNumber?senderID=`). Böyük-kiçik hərf və sondakı boşluq nəzərə alınmır: «az-n8-f1» və «AZ-N8-F1 » da təkrar sayılır.
- Bu, N7 qeydimi dəqiqləşdirir: nömrə «tam əl ilə» deyil, «təklifli əl ilə»dir.
- Nömrələrin ardıcıl və boşluqsuz olmasına zəmanət yoxdur. İstifadəçi istənilən mətni yaza bilər.
- Satış sifarişinin nömrəsi isə avtomatikdir: `VKO/2026/0001`.

**Unikallıq üç yolda fərqli işləyir** **[Əminəm]**

| Yol | Təkrar nömrədə nə olur |
|---|---|
| `Nieuwe factuur` pəncərəsi | «Factuurnummer is niet uniek!» |
| Sifarişdən faktura | «Nummer moet uniek zijn!». Amma göndərən seçiləndə nömrə təklif olunan nömrə ilə **üzərinə yazılır**: yazdığım «AZ-N8-F1» saxlananda «AZ-N8-F4» oldu. |
| Mövcud fakturada nömrəni dəyişmək (redaktor) | Server rədd edir, amma mesaj göstərmir, yalnız sahə qırmızı olur: xəta xülasəsi boş və gizlidir. İstifadəçi niyə saxlanmadığını bilmir. |

**Redaktor** **[Əminəm]**
- Başlıq sahələri: `SenderId`, `CustomerId`, `Date`, `InvoiceNumber`, `Statement` (sərbəst mətn və ya strukturlaşdırılmış), `Reference`, `PaymentPeriod` (standart 30), `Comments` (standart: «Gelieve de factuur te betalen binnen …»).
- Sətir sahələri: `Reference`, `Name`, `Price`, `Amount`, `DiscountPercentage`, `BtwID`.
- Gizli sətir sahələri: `TypeId`, `Unit` (Kg/Stuk), `VrijeInvoer`.

**Detal səhifəsi** **[Əminəm]**
- Status: `Concept` — «hələ dəyişdirilə və silinə bilər; ödənilə bilməz».
- Düymələr: Documenten, Afdrukken (PDF/Excel), Verzenden, Dupliceren, Bewerken, Verwijderen, Voltooien.
- Sifarişdən yaranan fakturada «Orders» bloku var. Səhifənin altında Logs bloku (kim, nə vaxt) var.

**Çap** **[Əminəm]**
- **Hər çap ayrıca sənəd kimi saxlanır.** 4 çap 4 sənəd yaratdı.
- PDF-in tərkibi:
  - başlıq, sətirlər (endirimli brutto üstündən xətlə);
  - növ və ƏDV dərəcəsi üzrə icmal;
  - 2-ci səhifədə ödəniş blankı: hesab nömrəsi, məbləğ, mesaj, son tarix = tarix + 30.

**Göndərmə pəncərəsi (`#sendModal`)** — İCRA EDİLMƏDİ **[Əminəm]**
- `EmailCheck`: ünvan, şablon (Facturatie / Herinnering), mövzu «{nr} {company}», mətn.
- `PeppolCheck`: göndərənin PEPPOL ID-si olmadığı üçün xəbərdarlıq verir.
- `BookInCheck` «Inboeken»: Exact Online-a yazma.

**Toplu əməliyyatlar** (`#mdlActionOnMultipleInvoices`) **[Əminəm]**
- Üç əməliyyat: tamamla, ödə, mühasibata yaz.
- Ödəmə pəncərəsinin sütunları: açıq məbləğ, alınan məbləğ, tarix, qeyd.
- Pəncərədə xəbərdarlıq: «kredit notun avtomatik əvəzləşdirilməsi burada mümkün deyil». Qaralama fakturalar üçün ödəmə və mühasibat siyahıları boşdur.

**Dublikat** **[Əminəm]**
- Nömrə təklif olunur (`AZ-N8-F5`), tarix bu günə keçir, mesaj təmizlənir.
- Sətirlər köçürülür, yuvarlaqlaşdırılmış qiymətlə birlikdə.

**Silmə** — soft-delete. **[Əminəm]** Faktura siyahıdan gedir, amma `Factuur/Details/{id}` hələ açılır. Bu, N7 tapıntısını təsdiqləyir.

Ekranlar: `N8-D-01…22`.

---

## 5. Ödənişlər

**Forma** (`/Invoicing/FactuurBetaling/Create`) **[Əminəm]**
- Sahələr: `Date`, `Bedrag`*, `GestructureerdeMedeling`*, `Comments`.
- Mesaj Belçika OGM maskasındadır: `+++ 999/9999/99999 +++` — 10 rəqəm və mod-97 yoxlaması.
- **Faktura seçmək üçün sahə yoxdur.** Ödəniş fakturaya yalnız mesajla uyğunlaşdırılır.

Sınaqlar **[Əminəm]**:

| Sınaq | Nəticə |
|---|---|
| Sərbəst mətnli mesaj | Klient xətası «Niet alle velden hebben een geldige waarde» |
| Düzgün OGM, heç bir fakturaya uyğun gəlmir | **HTTP 500** xəta səhifəsi |
| Düzgün OGM (`+++123/4567/89002+++`), qaralama fakturaya uyğun | **HTTP 500** |
| Nəticə | Heç bir ödəniş saxlanmadı; siyahı boşdur |

Qismən ödəniş: toplu ödəmə pəncərəsində «açıq məbləğ» və «alınan məbləğ» ayrı sütunlardır, deməli qismən ödəniş nəzərdə tutulub. **[Ehtimal]** Yoxlanmadı: bunun üçün faktura tamamlanmalı idi.

**Bank çıxarışı importu (CODA, CAMT) tapılmadı.** Ödəniş ya əl ilə, ya da toplu pəncərədən yazılır. **[Əminəm]**

Ekranlar: `N8-D-07`, `N8-D-08-*`, `N8-D-09`, `N8-D-10-bulk-pay-modal.png`.

---

## 6. Açıq borclar və xatırlatma

**Açıq borclar ekranı** (`FacturatieOpenstaand`) **[Əminəm]**
- Göstəricilər: açıq fakturaların sayı və məbləği, vaxtı keçmişlərin sayı və məbləği.
- Sütunlar: ad, ən köhnə açıq faktura, son göndərilən xatırlatma, saylar, məbləğlər.
- **Qaralama fakturalar sayılmır.** Standart filtr cari təqvim ilidir.

**Xatırlatma** **[Əminəm]**
- Ayrıca «Herinnering» şablonu var, mövzusu «Herinnering: {factuurnummer}». O, göndərmə pəncərəsində şablon kimi seçilir.
- **Avtomatik xatırlatma cədvəli (dunning mərhələləri, gecikmə cəriməsi, faiz) tapılmadı.**

---

## 7. Sifarişlər

Dörd növ var: `SaleOrder`, `CoolingOrder`, `SortingOrder`, `PurchaseOrder`. **[Əminəm]**

**Sehrbazın 1-ci addımı**
- Meyvə növü: Gesorteerd / Ongesorteerd / Leeggoed.
- İstinad növü: Geen / Leveringsbon / Sorteerlot / Uitvoeringsdatum.
- Müştəri (alış sifarişində təchizatçı), göndərən, istinad.
- Xərc növləri: meyvə, qablaşdırma, nəqliyyat, yığımdan sonrakı emal, başlanğıc haqqı; soyutmada əlavə olaraq soyutma.
- Qruplaşdırma: sort, ölçü, sinif, becərmə, fermer, qablaşdırma, çeşidləmə üsulu, çəki/qutu, sertifikat, mənşə ölkəsi; soyutmada əlavə olaraq kamera və bitki.
- Soyutma sifarişində dövr bloku var: başlanğıc və son mənbəyi, gün / həftə / ay. Saxlama dövrə görə hesablanır.

**2-ci addım: `CodeFilter`**
- Sifariş yalnız sistemdə qeydə alınmış kodlardan (yığım, kamera, lot, qaimə, anbar) qurulur.

**Canlı test: `VKO/2026/0001`** (8 kod × 300 kq)
- Avtomatik yaranan sətirlər: meyvə «Elstar (Teelt: AZ Alma 1)» 2 400 kq; qablaşdırma «Voorraadkist» 8 ədəd; əlavə xərc «Transport» 1 sifariş.
- Qiymətlər 3 rəqəmlidir.
- Hesablama: 0.65 €/kq × 2 400 = 1 560; 3% endirim −46.80; netto meyvə 1 513.20; kq qiyməti **0.631**.
- Qablaşdırma 8 × 2.50 və nəqliyyat 75 «Exclusief» qeyd olunub, yəni meyvə qiymətinin üstünə yazılır. «Inclusief» olsaydı, meyvə qiymətinin içində olardı.
- Status: «Niet gefactureerd» → «Gefactureerd».
- «Herberekenen» (`RecalculateUnits`) bizim halda heç nəyi dəyişmədi.
- Kod çəkiləri «± 300» göstərilir. Bu, qablaşdırmanın standart çəkisidir (Elstar 300 kq/qutu), tərəzi ölçüsü deyil. **[Ehtimal]**

**Sifariş və faktura meyvə anbarını dəyişmir.** **[Əminəm]** Sifariş və iki faktura yazılandan sonra da yığılmamış meyvə anbarında həmin 8 qutu (2 400 kq) qalır. Anbarı yalnız çıxış qaiməsi azaldır.

**Eyni qutular eyni vaxtda açıq çeşidləmə lotunda və satış sifarişindədir.** **[Ehtimal]** Analiz hesabatı hər kod üçün «Sorteerlot AZ-N8-Lot-1, status Bezig» göstərir. Konflikt xəbərdarlığı yoxdur. `LotStatus` isə həmin lot üçün «0 kod» yazır. Bu iki ekran bir-biri ilə uyğun gəlmir.

Ekranlar: `N8-C-*`.

---

## 8. Sifarişdən faktura

**Pəncərə (`#createInvoiceModel`)** **[Əminəm]**
- Sahələr: göndərən*, müştəri*, «inclusive» sətirləri göstər, tarix, ödəniş müddəti*, hansı xərc növləri daxil olsun, nömrə* (göndərən seçiləndən sonra təklif olunur), mesaj, istinad, şərh.
- Ödəniş müddəti dəyişdirilərsə, sistem soruşur: «Bu müştəri üçün standart olsunmu?»

**Nəticə — faktura `AZ-N8-F2`** **[Əminəm]**
- Sətirlər növə görə yazılır: Fruit verkoop (7), Leeggoed (3), Transport (8).
- **ƏDV boş gəlir.** Qiymət siyahısında sətir növü üzrə ƏDV yazılmamışdı. 6% və 21%-i əl ilə seçdim.
- Cəm: 1 608.20 + 90.79 + 19.95 = **1 718.94**.
- Sətirlər redaktə oluna bilir (qiymət, miqdar, endirim). Faktura sifarişdən və kodlardan ayrıla bilər.
- ƏDV-siz belə faktura mövcud olur, amma redaktorda ƏDV seçilmədən saxlanmır: «This field is required» ×3.

**Təkrar faktura** **[Əminəm]**
- «Gefactureerd» sifarişdə «Factureren» düyməsi qalır.
- Eyni sifarişdən F3 və F4 də yaradıldı, sətirlər eynidir, heç bir xəbərdarlıq çıxmadı.
- Bunu yalnız Analiz hesabatı göstərir: «Factuurnummer: AZ-N8-F2, AZ-N8-F3».
- Kontakt səhifəsi dörd fakturanın hamısını açıq borc kimi göstərir.

Ekranlar: `N8-C-SaleOrder-invoice-*`, `N8-C-order-second-invoice.png`, `N8-D-19a-order-third-invoice-F4.png`, `N8-D-19b-order-invoice-number-not-unique.png`.

---

## 9. Alış borderosu (`Aankoopborderel`)

Axın **[Əminəm]**:
1. Pəncərə: təchizatçı və nömrə.
2. `Factuur/Create?type=Receipt&…` açılır.
3. Səhifədə alış sifarişlərinin siyahısı var, sahələr: alıcı*, təchizatçı*, «exclusive» sətirləri daxil et, tarix, nömrə*, istinad, şərh.
4. Sifarişsiz saxlayanda sistem ödəniş müddəti barədə soruşur (cavab: «Xeyr»). Sonra fakturanın eyni redaktoru açılır.

- Test: 1 000 × 0.40 + 6% = **424 €**, status `Concept`.
- **Fakturalarla eyni cədvəldə saxlanır.** ID-lər ortaqdır: 2, 3, 4, 5, 6.

Anlayış **[Ehtimal]**: Belçika və Niderland meyvə ticarətində «aankoopborderel» alıcının fermer və ya təchizatçı adından tərtib etdiyi alış sənədidir (self-billing). Fermerlə hesablaşma buradan keçir. Ayrıca «fermer hesablaşması» ekranı tapılmadı.

Ekranlar: `N8-D-14…17`.

---

## 10. Qablaşdırma (Leeggoed) maliyyəsi

- Qablaşdırmanın alış, satış və kirayə qiyməti, incl/excl və ayrıca kirayə ƏDV-si var. Müştəri qiymət siyahısında isə bunlar müştəri üzrə üst-üstə yazılır. **[Əminəm]**
- Sifarişdə qablaşdırma ayrıca sətirdir: 8 qutu × 2.50 «Exclusief». Fakturada Leeggoed (3) növü ilə gəlir. **[Əminəm]**
- Ayarlar: «Leeggoed factureren op origineel sorteerlot» = Nee. Kontaktda «Pickorder inclusief huur» sahəsi var. **[Əminəm]**

---

## 11. Əmək haqqı (canlı test)

**Qurulan test**
- Müqavilə növü `AZ-N8-Contract`: saat xərci 12.50.
- İşçi `AZ-N8 Werknemer`.
- İş saatları: 22.09 — 08:00–17:00, 1 saat fasilə (8 saat); 23.09 — 08:00–12:30 (4.5 saat).
- Tranzaksiyalar: −20 (avans), +15 (bonus).
- İki komponent (aşağıda).

### 11.1 Komponentin düstur dili — tapıntı **[Əminəm]**

Komponent formasında gizli CodeMirror redaktoru var. **Düstur yazılmasa, «Saxla» səssizcə heç nə etmir.**

Sintaksis:
- Hər sətirdə bir ikili əməliyyat: `x = a op b`. Nəticə `{Output}`-a yazılır.
- Dəyişənlər:
  - `{Waarde}` — formada yazılan dəyər;
  - `{#GU}` — işlənmiş saat;
  - `{#GD}` — ən azı bir qeyd olan gün;
  - `{#VU}` / `{#VD}` — yaşayış saatı / günü;
  - `{#WW}` / `{#VW}` — iş / yaşayış həftəsi;
  - `{#WM}` / `{#VM}` — iş / yaşayış ayı;
  - `{Brln}` — işlənmiş saat × saatlıq əmək haqqı.
- Funksiyalar:
  - `COUNTIF(DAY|WEEK, v1, op, v2, LOONFICHE|CURRENT_YEAR)`;
  - `SUM(DAY|WEEK|MONTH|CURRENT_YEAR, dəyişən)`;
  - `LIMIT(dəyər, maks)`.

Yaradılan komponentlər:
- `AZ-N8-Premie`: bonus, 10%, `{Output} = {Brln} * {Waarde}`.
- `AZ-N8-Huisvesting`: xərc, 5 €, `{Output} = {#GD} * {Waarde}`.

### 11.2 Vərəqənin hesablanması **[Əminəm]**

Forma: işçilər, `Uurloon`, dövr, yaşayış günlərinin hesablanma üsulu, gündəlik yaşayış xərci, komponentlər, çap görünüşü.
- **`Uurloon` seçilmiş bütün işçilər üçün bir rəqəmdir.** Standartı 0-dır.
- Yaşayış günlərinin hesablanma üsulları: son iş günü, dövrün sonu, tam dövr, yalnız iş günləri, iş saatı başına.

| Addım | Saat | Əmək haqqı | Tranzaksiya | Yaşayış | Premie | Huisvesting | **Cəm** |
|---|---|---|---|---|---|---|---|
| 1. Uurloon = 0 | 12:30 | 0.00 | −5.00 | 2 × 8 = −16.00 | 0.00 | −10.00 | **−31.00** |
| 2. Uurloon «11,5» → 11.5 | 12:30 | 143.75 | −5.00 | −16.00 | 14.38 | −10.00 | **127.13** |
| 3. Saat qeydi 12:30 → 13:00 dəyişdi | 13:00 | 149.50 (canlı) | −5.00 | −16.00 | **14.38 (köhnəlmiş)** | −10.00 | **132.88** (qarışıq) |
| 4. «Herberekenen» | 13:00 | 149.50 | −5.00 | −16.00 | 14.95 | −10.00 | **133.45** |
| 5. Ödənildi, sonra Edit URL + «Saxla» | 13:00 | 149.50 | −5.00 | −16.00 | **0.00** | **0.00** | **128.50** |

Müşahidələr:
- **Müqavilə növünün saat xərci (12.50) vərəqəyə düşmür.** Uurloon 0 olanda əmək haqqı 0 çıxdı. **[Əminəm]**
- **Mənfi xalis əmək haqqı (−31.00) xəbərdarlıqsız qəbul olunur.** **[Əminəm]**
- `Percentage` vahidi 100-ə bölünür: 10% × 143.75 = 14.375 → 14.38. **[Əminəm]**
- Eyni vərəqənin cəmi iki yerdə fərqlidir. İşçi səhifəsində komponentlər daxil edilmir: 1-ci addımda −21.00 (siyahı və PDF-də −31.00), 3-cü addımda 128.50 (detal səhifəsində 132.88). **[Əminəm]**
- Dəyişikliyin aşkarlanması: siyahıda status «Wijziging Gebeurd» olur, amma detal səhifəsində bir hissə canlı, bir hissə köhnəlmiş göstərilir. «Updated» bayrağı «False» olaraq qaldı. **[Əminəm]**
- **Üst-üstə düşən dövr üçün ikinci vərəqə yaradıldı.** **[Əminəm]** Klient tərəfində yoxlama (`CheckLoonFichesPersoneel`) var, amma forma onun cavabını gözləmədən göndərilir. **[Ehtimal]** Bu nəticəyə JS kodunu oxuyaraq gəldim. İkinci vərəqə boş çıxdı, çünki saat və tranzaksiyalar artıq birinciyə bağlı idi. İkiqat hesablama olmadı. **[Əminəm]**
- PDF-də («PAYSLIP») dövr seçilmiş 21–24.09 aralığı yox, iş günləri (22–23.09) kimi yazılır. **Vergi və sosial sığorta sətirləri yoxdur.** «Scan with your mobile banking app» QR yeri var, amma testdə QR görünmədi (IBAN boş, məbləğ mənfi). **[Əminəm]** QR-ın çıxma şərti yoxlanmadı.
- **Ödəmə (`Betalen`):** pəncərə «saat və tranzaksiyalar bundan sonra redaktə edilə bilməz» deyir. Status «Betaald» olur. Saat qeydinin Edit URL-i HTTP 500 verir. Ödənilmiş tranzaksiyalar siyahıdan gizlənir. **[Əminəm]**
- **Kilidin yan keçilməsi:** ödənilmiş vərəqənin `Loonfiche/Edit/{id}` səhifəsi açılır. Status seçimi «Berekenen» göstərir və «Saxla» vərəqəni yenidən açır. Komponentlər isə sıfırlanır (5-ci addım). **[Əminəm]**
- **Qalıq riski:** ödəmə → yenidən açma → silmə ardıcıllığından sonra tranzaksiyalar gizli qalır, amma yeni vərəqəyə yenə qoşulur (3-cü vərəqə −5.00 götürdü). Saatlar isə «ödənilib» kilidində qalır və heç bir vərəqəyə bağlı olmur. Silmə → HTTP 500. **[Əminəm]**
- İşçini silmək soft-delete-dir. **[Əminəm]**

Sübut: `subut/N8-E-payslip-1-run1-minus31.pdf`, `N8-E-payslip-2-overlap-empty.pdf`, `N8-E-payslip-3-fiche3-after-reopen.pdf`. Ekranlar: `N8-E-01…26`, `N8-E-00-*`.

---

## 12. Əmək xərci hesabatları

Hesabatlar: «Activiteitkosten» və «Teeltkosten», PDF v2 və ya Excel. **[Əminəm]**
- Qiymət mənbəyi müqavilə növünün saat xərcidir. Xərci olmayan növlər üçün hesabat anında «qiyməti məlum deyil (€/saat)» sahəsi doldurulur.
- **Vərəqədəki Uurloon istifadə olunmur.** Hesabatda xərc 13 saat × 12.50 = **162.50 €**. İşçiyə ödənən əmək haqqı isə 149.50 € + komponentlər idi.
- **Saatlar sortlar arasında sahəyə görə bölünür.** Elstar 1 168.26 ha → 12.999 saat (162.49 €). Akane 0.07 ha → 0.001 saat (0.01 €).
- **Məhsul 0 kq olanda «€/kq» sütununa ümumi xərc yazılır** (162.49 €/kq), «n/a» yazılmır.
- Hesabatlar sənəd kimi saxlanır. İşçi silindikdən sonra kilidli saatlar hesabatda **hələ də 13 saat / 162.50 €** kimi görünür.

Sübut: `subut/N8-E-teeltkosten.pdf`, `N8-E-activiteitkosten.pdf`, `N8-E-activiteitkosten-after-employee-delete.pdf`.

---

## 13. Anbarın qiymətləndirilməsi

### 13.1 Preparat anbarı (Spuitschrift)

- Anbar icmalı yalnız miqdar göstərir, dəyər göstərmir. Giriş formasında vahid qiyməti var. Təchizatçı (Handelaar) sahəsi məcburi deyil. **[Əminəm]**
- **Test:**
  - 01.08: giriş 10 kq × 20 €;
  - 14.08: sərf 1.75 kq (mövcud müalicə);
  - 01.09: giriş 5 kq × 26 €.
  - Qalıq 13.25 kq, alışın real xərci 330.00 €.

**Maliyyə icmalı, «Periode» vərəqi** — sərfin dəyəri **[Əminəm]**:

| Hesabat aralığı | Affirm 1.75 kq | Nə qiymət götürüldü |
|---|---|---|
| 01.01–31.12.2026 | **38.50 €** | 22.00 = aralıqdakı bütün alışların orta qiyməti, **sərfdən sonrakı alış da daxil** |
| 01.01–31.08.2026 | **35.00 €** | 20.00 = aralıqda yalnız 01.08 alışı var |
| 10.08–31.08.2026 | **45.50 €** | 26.00 = «dövrdə alış yoxdur, son məlum qiymət» qeydi ilə. Bu qiymət **aralıqdan və sərfdən sonrakı** 01.09 alışıdır |

**«Voorraad» vərəqi** — anbar qalığının dəyəri **[Əminəm]**:
- **Yalnız «bu gün» üçün işləyir, tarix parametri yoxdur.** 13.25 × 26 (son alış qiyməti) = **344.50 €**.
- Müqayisə üçün: FIFO ilə 295.00, orta qiymətlə 291.50 olardı.
- Sərf (38.50) + qalıq (344.50) = 383.00 €, alış isə 330.00 €. **53 € (16%) heç yerdən yaranır.**

Digər tapıntılar **[Əminəm]**:
- Bitki ağacında heç nə seçilmədən «Hesabat yarat» basılanda səssizcə heç nə olmur.
- **Anbar icmalı canlı deyil.** Alışlar silindikdən 15+ dəqiqə sonra da 13.25 kq göstərirdi. Yalnız «Voorraadtelling» səhifəsi açılanda yenidən hesablandı (sayım saxlanmadı).
- Hektara düşən miqdar «0» çap olunur: 0.0015 yuvarlaqlaşdırılıb itir.

Sübut: `subut/N8-F-financial-period-*.pdf`, `N8-F-financial-stock.pdf`. Ekranlar: `N8-F-01…07`.

### 13.2 Meyvə anbarı

- Yığılmamış və çeşidlənmiş meyvə anbarı yalnız miqdardır (qutu, kq). **Dəyər yoxdur.** **[Əminəm]**
- Öz istehsalının kq mayası hesablanmır (N7 ilə uyğundur). **[Əminəm]**

---

## 14. Hesabatlar

**Analiz** (`FacturatieOrdersAnalyse`) — sütun qurucusu **[Əminəm]**
- Sütun qrupları: sifarişlər, meyvə, çeşidləmə, çatdırılma, faktura, vaxt, cəm, €/kq.
- Yekun sətirləri: satış, çeşidləmə, soyutma, alış və **«Marge» = satış − (çeşidləmə + soyutma + alış)**. İstehsal xərci daxil deyil.
- Test sifarişi üzrə göstərdikləri:
  - **hər kod 360 kq**, cəmi 2 880 kq (sifarişdə 300 kq, cəmi 2 400 kq);
  - brutto 1 872.00 (sifarişdə 1 560);
  - **netto 1 872.00 — 3% endirim nəzərə alınmayıb** (sifarişdə 1 513.20);
  - all-in 1 986.00, €/kq 0.65 / 0.65 / 0.69.
- 360 kq-ın mənbəyi tapılmadı. **[Əminəm]** — rəqəmlər ekranda belədir.

**Çatdırılma, partiya və çeşidləmə hesabatları** (PDF/Excel) **[Əminəm]**
- Parametrlər: lot, sifariş növü, brutto/netto qiymət, orta qiymət, fermer, becərmə, qiymət göstərmə bayraqları.

**LotStatus və LeveringStatus** **[Əminəm]**
- Hələ sifariş və ya faktura olunmamış lot və qaimələri göstərir, statuslar «Geen» / «Wachten».
- Kodlardan birbaşa qurulmuş satış sifarişi burada görünmür.

**Sənədlər**
- Bütün hesabatlar və çaplar sənəd kimi saxlanır: status «Openbaar», parol seçimi, yaddaş kvotası (tutulmuş/boş). **[Əminəm]**
- «Openbaar» sənədin ictimai link ilə paylaşılması deməkdir. **[Ehtimal]**

Ekranlar: `N8-C-analyse*.png`, `N8-R-*`, `N8-X-LotStatus.png`, `N8-X-LeveringStatus.png`.

---

## 15. Mühasibat (Exact Online) və ayarlar

**Exact Online** — bütün səth 4 ayardan ibarətdir **[Əminəm]**:
- «Facturen inboeken» = Ja.
- Versiya: «Exact Online België» (alternativ: Nederland).
- «Inboeken als» = `Boeking (SalesEntry)` (alternativ: `Factuur (SalesInvoice)`).
- «Contact aanmaken indien onbestaand» = Ja.
- Qoşulma (OAuth) səhifəsi Facturatie və MyCompany ayarlarında tapılmadı. `/Applications` AJAX ilə yüklənir və ekranda boş qaldı.
- N7-də bunu «Order (Verkoopboeking)» kimi yazmışdım. Hollandca mənbəyə görə düzgün ad: **«Boeking (SalesEntry)»**.

**Mühasibat xəritəsi:** yalnız qiymət siyahısında «sətir növü → hesab kodu» (`Grootboekrekeningen`). Kitab, jurnal və hesablar planı yoxdur. **[Əminəm]**

**Faktura ayarları (bu gün oxundu)** **[Əminəm]**
- Mesaj: sərbəst mətn (strukturlaşdırılmış deyil).
- «Inclusive» əşyalar göstərilir.
- Standart şərh: var. Kredit notu və alış borderosu üçün standart şərh: boş.
- Ödəniş müddəti: 30.
- Endirim termini: «Korting».
- Məktub qoşmaları: PDF — bəli; UBL — xeyr; satış şərtləri — xeyr.
- Çatdırılma tarixi göstərilmir.
- Yuvarlaqlaşdırma: cəm 2 rəqəm, vahid qiyməti 2 rəqəm (alternativ 3).
- Qablaşdırma orijinal lot üzrə fakturalanmır.
- Qaimə istinadı faktura istinadı kimi işlənir.
- Valyuta tenant ayarıdır (EUR; siyahıda AZN da var). Faktura üzrə valyuta seçimi tapılmadı.
- EDI, PEPPOL və avtomatik mühasibat yazılışının söndürülməsi N7 qeydinə əsaslanır. **[Ehtimal]**

**İşçi ayarları** **[Əminəm]**
- Yaşayış xərcinin standart hesablanması: son iş günü.
- Fəaliyyət vərəqədə göstərilir.
- İşçinin faktura məlumatları göstərilir.

---

## 16. Tapılmayanlar (YOXDUR)

| Nə | Status | Əminlik |
|---|---|---|
| Baş kitab, jurnal yazılışı, hesablar planı | YOXDUR (yalnız sətir növü → hesab xəritəsi) | [Əminəm] |
| Bank çıxarışı importu və uzlaşma | YOXDUR | [Əminəm] |
| Avtomatik xatırlatma cədvəli, gecikmə faizi | YOXDUR (əl ilə «Herinnering» şablonu) | [Əminəm] |
| Mənfəət-zərər, balans, pul axını, büdcə, xərc mərkəzi | YOXDUR | [Əminəm] |
| Öz istehsalın kq mayası | YOXDUR | [Əminəm] |
| Əsas vəsait və amortizasiya | YOXDUR | [Əminəm] |
| ƏDV bəyannaməsi | YOXDUR (Exact-a həvalə) | [Ehtimal] |
| Əmək haqqında vergi və sosial sığorta hesabı | YOXDUR (işçidə «Bedrijfsvoorheffing» sahəsi var, amma vərəqədə sətir çıxmadı; sahə boş idi) | [Ehtimal] |
| Faktura üzrə valyuta | YOXDUR (tenant ayarı) | [Əminəm] |
| Keçmiş tarixə anbar dəyəri | YOXDUR («Voorraad» vərəqi yalnız bu gün) | [Əminəm] |
| Meyvə anbarının dəyəri | YOXDUR | [Əminəm] |
| Ayrıca fermer hesablaşma ekranı | TAPILMADI (alış borderosu bu rolu oynayır) | [Ehtimal] |
| Kredit limitinin fakturanı bloklaması | TEST EDİLMƏDİ | — |
| Exact Online qoşulma səhifəsi | TAPILMADI | [Ehtimal] |
| Analizdə 360 kq-ın mənbəyi | TAPILMADI | — |

**İcazə olmadığı üçün test edilməyənlər** — faktura tamamlanmalı və ya göndərilməli idi:
- ödənişin tamamlanmış fakturaya uyğunlaşdırılması və qismən ödəniş;
- toplu ödəmə və Exact-a köçürmə;
- kredit notun avtomatik əvəzləşdirilməsi;
- xatırlatmanın göndərilməsi;
- PEPPOL və UBL;
- tamamlanmış fakturanın redaktə və silinə bilməsi.

**Qəsdən test edilməyənlər:**
- soyutma, çeşidləmə və alış sifarişlərinin tam axını (yalnız sehrbaz addımları sənədləşib);
- qaimə əsaslı faktura;
- «Voltooien & deactiveren» (işçini söndürür);
- ödənilmiş vərəqənin «sərt silinməsi».

---

## 17. Təmizlik və qalıq

| Obyekt | ID | Nəticə |
|---|---|---|
| Faktura AZ-N8-F1, F2, F3, F4 | 2, 3, 4, 6 | Siyahıdan silindi. **Soft-delete**: `Factuur/Details/{id}` hələ açılır |
| Alış borderosu AZ-N8-AB1 | 5 | Eyni |
| Satış sifarişi VKO/2026/0001 | 1 | Siyahıdan silindi. `FacturatieOrders/Details/1` hələ açılır |
| Qiymət siyahısı: Tack Fruit «Algemeen → 6%» | 1 | Silindi |
| Faktura çap sənədləri (4), əmək haqqı sənədləri (6), Spuitschrift hesabatları (4) | — | Silindi (N7-yə görə blob-lar ID ilə hələ endirilə bilər) |
| Preparat girişləri | 8, 9 | Silindi. Stok −1.75 kq-a qayıtdı (yenidən hesablamadan sonra) |
| Əmək haqqı vərəqələri | 1, 2, 3 | Silindi |
| Komponentlər, müqavilə növü | 1, 2; 4 | Silindi |
| İşçi AZ-N8 Werknemer | 2 | Siyahıdan getdi. **Soft-delete**: `Personeel/Details/2` açılır |
| **Tranzaksiyalar −20 / +15** | 2, 3 | **SİLİNMƏDİ.** «Ödənilib» bayrağı qalıb, siyahıda görünmür, `Delete/{id}` → HTTP 500 |
| **İş saatları 22.09 (8 s) və 23.09 (5 s), AZ Alma 1, Plukken** | 1, 2 | **SİLİNMƏDİ.** «Ödənilib» kilidi, `DeleteGroup/{id}` → HTTP 500. **Fəaliyyət və becərmə xərci hesabatlarında 21–24.09.2026 üçün 13 saat görünür.** Silmək üçün Agromanager dəstəyi lazımdır. UI yolu tapılmadı (3 yol sınandı) |

**Toxunulmayanlar:**
- 14.08-də yaradılmış qeydlər: `SOL/2026/0001 AZ-N8-Lot-1` (N8-dən əvvəlki ad), iki qaimə;
- N7 qalığı;
- JANSENS JAN və onun −50 € tranzaksiyası.

**Heç nə Exact Online-a getmədi, heç bir məktub göndərilmədi.** **[Əminəm]**

---

## 18. Qüsurlar siyahısı (ciddiliyə görə)

| # | Qüsur | Ciddilik | Bölmə |
|---|---|---|---|
| 1 | Eyni sifarişdən limitsiz faktura, xəbərdarlıqsız | yüksək | §8 |
| 2 | Ödənilmiş əmək haqqı vərəqəsi URL ilə açılır, məbləğ səssizcə dəyişir | yüksək | §11 |
| 3 | Fakturanı yenidən saxlamaq sətri dəyişir (qiymət yuvarlaqlaşdırılıb geri yazılır) | yüksək | §2.4 |
| 4 | Düzgün OGM ilə ödəniş → HTTP 500 | yüksək | §5 |
| 5 | Sərfin dəyəri hesabat aralığından asılıdır; alış 330, dəyər 383 | yüksək | §13 |
| 6 | Kilidli və heç bir vərəqəyə bağlı olmayan iş saatları xərc hesabatında qalır | yüksək | §11, §17 |
| 7 | Bir faktura üçün dörd fərqli cəm | orta | §2.3 |
| 8 | «12,5» → 125 (10 dəfə, səssiz); «1234.5» → 0 | orta | §2.1 |
| 9 | Sifarişdən fakturada ƏDV boş | orta | §8 |
| 10 | Əmək xərci hesabatı ≠ ödənən əmək haqqı | orta | §12 |
| 11 | Analizdə çəki 360/300, netto endirimsiz | orta | §14 |
| 12 | Üst-üstə düşən vərəqə dövrü bloklanmır | orta | §11 |
| 13 | Redaktorda nömrə xətası görünmür | aşağı | §4 |
| 14 | Yeni sətir endirimi miras alır | aşağı | §2.2 |
| 15 | «Credit» sətri işarəni dəyişmir | aşağı | §2.5 |
| 16 | Komponentin düsturu yoxdursa, səssizcə saxlanmır | aşağı | §11 |
| 17 | Anbar icmalı keşdədir (silinmiş alışlar görünür) | aşağı | §13 |
| 18 | Açıq borc: kontakt səhifəsi qaralamaları sayır, borclar ekranı saymır | aşağı | §3, §6 |
| 19 | Məhsul 0 kq olanda €/kq = ümumi xərc | aşağı | §12 |
| 20 | UI tərcüməsi istifadəçi datasını da tərcümə edir («Tack Fruit» → «Tack Meyvəsi», «AZ-N8-Huisvesting» → «AZ-N8-Mənzil») | aşağı | ümumi |

---

## 19. agri üçün nəticə **[Subyektiv]**

Agromanager maliyyə üçün nümunə deyil, **əks-nümunədir.** Faydalı olan onun səhvləridir:

1. **Pul hesabı üçün bir funksiya.** Yuvarlaqlaşdırma siyasəti bir yerdə təyin olunsun (sətir və ya sənəd səviyyəsində). Redaktor, server, PDF, siyahı və toplu ekranlar eyni funksiyanı çağırsın. Tam dəqiqlik saxlanılsın, göstərilən yuvarlaq rəqəm forma geri yüklənməsin.
2. **Sifariş → faktura miqdar səviyyəsində izlənsin.** «Fakturalanmış miqdar» sayılsın. Artıq faktura bloklansın və ya aşkar təsdiq istənsin.
3. **Ödəniş fakturaya birbaşa bağlansın.** Mesaj (OGM və ya yerli ekvivalenti) köməkçi olsun. Heç bir uyğunsuzluq 500 xətası verməsin.
4. **Anbar dəyəri bir metodla hesablansın.** Məsələn, sərf anında hərəkətli orta. Maya sərf qeydinə yazılsın və hesabatın tarix aralığından asılı olmasın. Qalıq + sərf həmişə alışa bərabər olsun.
5. **Kilid serverdə yoxlansın.** «Ödənildi» vəziyyətindən geri qayıtmaq yalnız aşkar əməliyyatla olsun: səbəb və audit qeydi ilə.
6. **Əmək xərci ilə əmək haqqı bir dərəcədən qidalansın.** Ya da fərq açıq göstərilsin.

**Açıq sual:** Azərbaycanda elektron qaimə (e-qaimə) tələbi agri-nin faktura dizaynına təsir edə bilər. Bu hesabatın əhatəsində yoxlanmayıb. **[Təxmin edirəm]**

---

## 20. Metod

- **Ardıcıllıq:** xəritə → əsas məlumatlar → faktura → ödəniş → sifariş → alış borderosu → əmək haqqı → anbar → hesabatlar → təmizlik.
- **Mənbə:** hər tapıntı canlı hərəkət və ya HTML/JS mənbəyi ilə təsdiqləndi. Hollandca etiketlər tərcümə olunmamış HTML-dən `fetch` ilə oxundu.
- **Hesablamaların yoxlanması:** rəqəmlər əl ilə yenidən hesablandı. Məsələn, serverin 801.8883-ü sətirləri yuvarlaqlaşdırmadan belə alınır: 535.6063 + 150 + 52.4974 + 0.1225 + ƏDV.
- **Səhvin düzəldilməsi:** ilk dəfə «sifariş yolunda təkrar nömrə yoxlanmır» qənaətinə gəldim. Səbəb test ssenarim idi: göndərən sonra seçildi və nömrəni dəyişdi. Düzgün sınaqda yoxlama işlədi. Hesabatda düzgün nəticə yazılıb (§4).
