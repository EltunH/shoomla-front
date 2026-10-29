---
type: hesabat
updated: 2026-08-14
tags: [agromanager, demo, çıxarış, n8, close-lock, n9]
---
# Agromanager DEMO — çıxarış nəticələri · 2026-08-14

> Mənbə: `https://tests.agromanager.eu` · pack **tests (1429)** · versiya **8.0 AGRO-1429** · giriş sahibin hesabı ilə (SSO, parolsuz e-poçt kodu).
> Ekranlar: `hesabat/agromanager-screens/`. Tapşırıq sənədi: sahib 14.08 brifi (A1–A5 · B6–B8 · C9–C10 · D11–D13).
> Əvvəlki analiz təkrarlanmayıb — bax **`Agromanager rəqib analizi - 2026-08-12.md`** (bu qovluqda).

## 0. İcra şərtləri və məhdudiyyətlər (dürüstlük bölməsi)

**Tenant demək olar ki BOŞDUR.** Yalnız 1 köhnə çeşidləmə lotu (SOL/2018/0001), 1 çeşidləmə maşını, 2 qablaşdırma növü, 2 şirkət (Tests · Tack Fruit) və qlobal çeşid/ölkə kataloqları var. Qlobal tarix filtri default **01/01/2026–31/12/2026** idi və köhnə datanı gizlədirdi — filtr `01/01/2015–31/12/2026`-ya genişləndirildi (üst paneldəki düymə → swal modalı).

**Sınaq üçün yaradılan qeydlər (tenant-da qalır, adları «AZ-» prefiksli):**
| Qeyd | ID / kod |
|---|---|
| Süjet (Perceel) «AZ-Test Bag» | `/Harvest/Perceel/Details/2` |
| Çeşidləmə lotu «AZ-N8-Lot-1» | **SOL/2026/0001** — `/SortingAndGrading/SortingLot/Details/2` |
| Giriş çatdırılma qeydi «AZ-N8-IN-1» | `/SortingAndGrading/LeveringsBon/Details/1` |
| İxrac qəbzi «AZ-N9-EXPORT-1» | `/SortingAndGrading/LeveringsBon/Details/2` |
| Soyuducu «AZ Quba Soyuducu» (4×4×3 = 48 yer) | `/ColdStorage/Frigo/FrigoplanDetails/1` |
| Becərmə «AZ Alma 1» (Elstar, 1168.26 ha, 834 471 ağac) + tozlayıcı Akane 50 ağac | `/Harvest/Teelt/Details/2` |
| Yığım qeydi (10 kod × 300 kq, 8-i aktiv) | **INV/2026/0001** — `/Harvest/Vracht/DetailsOngesorteerd/1` |

**BLOKER AŞILDI (14.08, 2-ci raund).** Əvvəlcə becərmə (Teelt) yaradıla bilmirdi — meyvə qeydiyyatının MƏCBURİ sahəsi `CultivationID`-dir. Sahib xəritədə poliqonu ƏL İLƏ çəkdi (Bakı ətrafı, 1168.33 ha), qalan blokerlər aşkarlanıb aşıldı:
- «Yolun eni» (rijpad) boş olduğu üçün ağac sayı 0 hesablanırdı — 3.5 m verildi, say 834 471 çıxdı;
- **«əlavə et» düyməsi sahə seçimi yox, TOZLAYICI (pollinator) sətri əlavə edir** — onun boş `Pollinators[0].NrOfTrees` xanası saxlamanı SƏSSİZ bloklayırdı (server-ə POST ümumiyyətlə getmirdi);
- 5 məcburi Bəli/Xeyr kriteriyası (suvarma ×2, su yolu, ön şüşə, dolu torları) doldurulmamışdı.

Nəticədə **tam zəncir canlı icra olundu:** becərmə → yığım qeydi → kod aktivləşdirmə → lota idxal → lot statusunun dəyişməsi. **Qalan iki sual (qismən çıxışda xərcin real rəqəmi · faktura ləğvinin kodları geri açması) HƏLƏ AÇIQDIR** — səbəb stok yox, **billing konfiqurasiyasının boş olması**: `FacturatiePrijsLijst` (tarif) və `FacturatieOrderLineType` (faktura sətri növləri) tenant-da tamamilə boşdur, ona görə soyuducu sifarişi «Sonrakı» addımından irəli getmir və hər hansı məbləğ onsuz da 0 çıxardı.

**Tərcümə xəbərdarlığı:** AZ interfeysi maşın tərcüməsidir və yanıldıcıdır — «Boş butulkalar» = *leeggoed* (qayıdan tara), «Səhm» = *stok*, «yoldaş» = *maat/ölçü*, «Nağd pul» = *kas/istixana*, «Həmyaşıd» = *armud*, «Peşə» = *doluluq*. Dəqiq semantika üçün URL-lərdəki holland adlarına söykənmişəm (Vracht, Ongesorteerd, Leeggoed, Afzetplanning, Verplaatsen, Frigo).

## Modul xəritəsi (9 modul)

`Spraybook` (dərmanlama) · `Harvest` (yığım) · `GPS` · `Certification` · `TimeRegistration` · **`ColdStorage`** · **`SortingAndGrading`** · **`Invoicing`** · `MyCompany`. Bizim üçün son üçü + Harvest kritikdir.

---

# A. LOT MODELİ (N8)

## A1 — Yığım qeydi lot/partiya yaradırmı? Lotun identifikatoru nədir?

**İKİ AYRI ANLAYIŞ var — qarışdırmaq olmaz:**

**(a) Yığım qeydi = «Vracht» (yük), lot DEYİL.** `/Harvest/Ongesorteerd/CreateVracht` — 3 addımlı sehrbaz «Yeni məhsul qeydiyyatı — çeşidlənməmiş». Nəticəsi: **çeşidlənməmiş stok qutuları (VRK/palet) + kodlar (etiketlər)**. Sahələr (`*` = məcburi):

| Addım | Sahə (name) | Tip | Qeyd |
|---|---|---|---|
| 1. Meyvə | `teler` | readonly | Yetişdirici = öz şirkəti |
| | `CustomerID` | select | **Müştəri/sifarişçi** — 3-cü tərəf meyvəsi burada ayrılır |
| | `Date` | tarix | default bugün |
| | `Pluk` | 1/2/3 düymələri | neçənci yığım dövrəsi |
| | `PersonResponsible` | mətn | məsul şəxs (*ploegbaas*) |
| | `VarieteitID` * | select | çeşid |
| | `TeeltID` * | select | **becərmə — BLOKER, boşdursa qeyd yazılmır** |
| | `TagID` | select | etiket/teq (mövcud: «Koppen» + «Yeni etiket») |
| | `Comments` | mətn | 250 simvol |
| 2. Qablaşdırma | `FustTypeID` * | select | Saxlama sandığı / Paket-Palet |
| | `FustID` * | select | konkret qablaşdırma (Voorraadkist, Pallet) |
| | `IsRegisteringTotalColliAmount` * | select | Paletlər / Colli's |
| | `Amount` *, `ColliAmount` * | ədəd | say |
| | `IsExactWeight` * | select | **Dəqiq / Təxmini** |
| | `Weight` * | ədəd | çəki |
| | `PalletItem` | select | palet təyinatı |
| 3. Müxtəlif | `EtiketLayoutID` | select | etiket şablonu / «Etiket yoxdur» |
| | `Activated` | hidden, default **false** | **stiker aktivləşdirmə bayrağı** — 50 çap → 40 aktiv (transkriptdəki say-dürüstlüyü mexanizmi kodda təsdiqləndi) |

**(b) Lot = «Sorteerlot» (çeşidləmə lotu)** — ayrıca varlıq, `/SortingAndGrading/SortingLot/Create?type=Sorting|Repackaging`.
**İdentifikator formatı: `SOL/<il>/<4 rəqəm>` — canlı sübut: `SOL/2026/0001`** (avto-nömrələmə, il-əsaslı). Yanında opsional **«Lot arayışı» (Reference)** — xarici istinad üçün sərbəst mətn (Tənzimləmələrdə «Çeşidləmə: Lot istinadı mövcuddur = Bəli» ilə açılır).

Lot yaratma sahələri:

| Blok | Sahə | Qeyd |
|---|---|---|
| Lot təfərrüatları | `Date` *, `Name` *, `Reference` | |
| | `SortingMachineID` * | çeşidləmə maşını |
| | **`ClientID` *** | **Sahib/Müştəri — lotun SAHİBİ** |
| | **`PackagerID` *** | **Paker — işi görən tərəf** (sahibdən ayrı!) |
| Seçimlər | `EnableAutomaticCultivationChange`, `RegisterPersonResponsible` | Bəli/Xeyr |
| Giriş filtri | `AllGrowersIn` + `GrowerInID` | Hamısı / Məhdud |
| | `AllVarietyIn` + `VarietyInID` | Hamısı / Məhdud |
| | `AllCountriesIn` + `CountryInID` | **mənşə ölkəsi** |
| Çıxış | `GrowerOutID`, `VarietyOutID`, `CountryOutID` | «Məhdud» seçiləndə girişdən AVTO güzgülənir (disabled) |

**Nəticə N8 üçün:** Agromanager-də «lot» = **çeşidləmə/qablaşdırma partiyası**, yığım hadisəsi deyil. Sahib (`ClientID`) və icraçı (`PackagerID`) sahələri LOT SƏVİYYƏSİNDƏ ayrıdır — bu, bizim «Quba-da saxlanır, sahibi biz” halının hazır modelidir.

### CANLI İCRA — yığım qeydinin nömrələnməsi və KOD AKTİVLƏŞDİRMƏSİ (14.08 təsdiqi)

Yaradılan yığım qeydi: **`INV/2026/0001`** (format `INV/<il>/<4 rəqəm>`). 10 sandıq yazıldı → **10 ədəd barkodlu kod** yarandı: `1429262260000` … `1429262260009` (prefiks `1429` = pack/tenant nömrəsi).

**⚠ Kritik: kod YARANMAQLA İSTİFADƏYƏ HAZIR OLMUR.** Siyahıda miqdar **«0 (10)»** göründü — 10 kod çap olunub, **0-ı aktivdir**; hamısının statusu «Qeyri-aktiv». Detal səhifəsində iki düymə var: **«Aktivləşdirmə kodları»** və «Qeyri-aktiv kodları silin». Aktivləşdirməyə basanda dialoq çıxır: **«Neçəsini aktivləşdirmək istərdiniz?»** → rəqəm yazılır. 8 verildi → 8 kod «Aktiv», 2-si «Qeyri-aktiv» qaldı.

Bu, transkriptdəki «50 stiker çap → 40 istifadə → yalnız 40 aktivləşdirilir» say-dürüstlüyü mexanizminin **kodda birbaşa təsdiqidir** (`Activated` gizli sahəsi, default `false`). Bizim üçün dəyəri: çap ≠ mövcudluq; etiket israfı stoku şişirtmir.

**Kod cədvəlinin sütunları** (hər kodun izi): `Status · Kod · becərmə · **Soyuducu** · **Çeşidləmə məntəqəsi**` — yəni hər fiziki qutu öz soyuducusunu və öz lotunu daşıyır. İzlənilirliyin onurğası budur.

> Ekran: `A1-01-harvest-create-step1.png` · `A1-02-sortinglot-create.png` · `A1-03-sortinglot-details-SOL2026-0001.png` · `A1-04-harvest-codes-inactive.png` · `A1-05-activate-how-many-dialog.png`

### Universal KOD SEÇİCİSİ (`/SortingAndGrading/CodeFilter`)

Kodun harasa (lota, soyuducuya, çatdırılmaya) əlavə edilməsi HƏMİŞƏ eyni ekrandan keçir. Filtr mənbələri: **Məhsul yığımı qeydiyyatı · Soyuducular · Çatdırılma qeydləri · Stok · Yetişdirici**. Seçim iki mərhələlidir: əvvəl mənbə sənədi, sonra onun kodları (status/çəki/tarix/becərmə sütunları ilə, «Seçilmiş kodların sayı» sayğacı ilə). Çağıran ekran URL parametrləri ilə hansı mənbələrin açıq olduğunu təyin edir (`VrachtSelectorEnabled`, `FrigoSelectorEnabled`, `LeveringsbonSelectorEnabled`…).

**Bizə dərs:** «hansı qutunu götürürük» sualı bütün modullarda TƏK komponentlə həll olunub — bizim tara/məhsul seçimlərində də eyni yanaşma diqqətə dəyər.

### Stok icmalı TÖRƏMƏ DEYİL, YENİDƏN HESABLANAN SNAPSHOT-dur

`Çeşidlənməmiş Səhm` ekranında **«Səhmləri yenidən hesablayın»** düyməsi + **«Diqqət! Son yaradılış: 14/08/2026 12:50»** damğası var. Yəni stok icmalı canlı sorğu deyil, vaxtaşırı generasiya olunan cədvəldir. (Bizim prototipdə hər şey canlı törəmədir — bu, onların miqyas güzəştidir; backend-də nəzərə alınmalı fərqdir.)

## A2 — Lot satışsız soyuducuya necə düşür? Giriş qəbzi, sahiblik/lokasiya

**Satış ANLAYIŞI ÜMUMİYYƏTLƏ İŞTİRAK ETMİR — soyuducuya qoyma sırf FİZİKİ yerləşdirmədir.** Zəncir:

1. **Mal gəlir** → `Çatdırılma qeydi — Giriş` (`Leveringsbon/CreateImport`). Başlıq sahələri: `Date` · **`KlantID` * (təchizatçı)** · `AfzenderID` (göndərən) · `TransporteurID` (daşıyıcı) · **`OpdrachtgeverID` (sifarişçi/sahib)** · `Referentie` · `LicensePlate1/2` (avtomobil nömrələri) · `Comments`. Sənəd **3 bölmədən** ibarətdir: *Çeşidlənməmiş meyvə · Çeşidli meyvələr · **BOŞ MALLAR (tara)*** — yəni meyvə və qayıdan tara **BİR sənəddə** hərəkət edir.
2. **Sətir əlavəsi iki rejimdə:** `Skan edin` (mövcud kodları oxut) və ya `Çap et` (`GenereerCodes=True` — yeni kodlar yarat və etiket çap et).
3. **Soyuducuya qoyma** → `ColdStorage/Frigo` → **«Giriş»** (`Frigo/FrigoPlanEditInvoer/{id}`). Ekran: **FRIGO PLANI şəbəkəsi** (sütunlar A–D × sətirlər 1–4, yəni fiziki xanalar) + **KODLAR cədvəli: `Kod · becərmə · Vəzifə (position)`** + «əlavə et». Yəni: **kod seçilir → soyuducuda konkret xanaya təyin olunur.** Pul, satış, gəlir — heç biri toxunmur.
4. **Yerdəyişmə** ayrıca ekrandır: `Frigo/IndexVerplaatsen` («Hərəkət et»), **`Frigo/Logboek`** = soyuducu jurnalı.

**Sahiblik modeli:** lokasiya (hansı soyuducu, hansı xana) ilə sahiblik (`ClientID` / `OpdrachtgeverID`) AYRI saxlanılır. Soyuducunun özündə **tam ünvan sahələri var** (`AddressLine1/2, Zipcode, City, Country`) — yəni **3-cü tərəf (Quba) soyuducusu adi soyuducu qeydi kimi modelləşdirilir**, ayrıca «xarici anbar» anlayışına ehtiyac yoxdur.

Soyuducu qeydinin sahələri: `FrigoNr` * · `FrigoName` * · **`Width`/`Length`/`Heigth`** (xana şəbəkəsi = tutum) · `OrientationID` (istinad tərəfi) · **`FrigoTypeID`: Mexaniki / ULO** · ünvan.

> Ekran: `A2-01-coldstore-intake-grid.png`

## A3 — Lot-a xərc satış OLMADAN necə bağlanır? (soyuducu haqqı, çeşidləmə, nəqliyyat) + bölgü qaydası

**Bu, çıxarışın ƏN DƏYƏRLİ tapıntısıdır.** Xərc birbaşa lota «yapışdırılmır» — **«FAKTURA SİFARİŞİ» (Facturatie Order) adlı ayrıca sənəd** yaradılır. 4 növü var:

| Növ | URL | Məzmun |
|---|---|---|
| Satış sifarişi | `FacturatieOrders?type=SaleOrder` | məhsul satışı |
| **Sərin/Soyuducu sifarişi** | `type=CoolingOrder` | **saxlama xidmətinin hesablanması** |
| **Çeşidləmə sifarişi** | `type=SortingOrder` | **çeşidləmə xidmətinin hesablanması** |
| Satınalma sifarişi | `type=PurchaseOrder` | alış |

### Soyuducu sifarişinin (CoolingOrder) quruluşu — `Invoicing/FacturatieOrders/Create?type=CoolingOrder`

**Başlıq:**
- `FruitTypeId` * — **Çeşidləndi / Çeşidlənməmiş** (hansı stok qatı hesablanır)
- **`OrderReferenceTypeId` * — «Hər istinad üçün bölünmə»: `Xeyr` · `Çatdırılma qeydi` · **`Çeşidləmə məntəqəsi (LOT)`** · `İcra tarixi`** ← **BÖLGÜ AÇARI budur**
- `KlantID` * (müştəri) · `SenderID` (göndərən) · `Referentie`

**Xərc növləri — hər biri üçün 2 quş: «Göstərmək üçün» + «Seçilmiş istinada görə bölün»:**

| Xərc növü | Sahə |
|---|---|
| Boş butulkalar (qayıdan tara) | `IsLeeggoed` / `SplitLeeggoed` |
| Nəqliyyat | `IsTransport` / `SplitTransport` |
| **Soyutma** | `IsKoeling` / `SplitKoeling` |
| Məhsul yığımından sonrakı müalicələr | `IsNaoogstbehandelingen` / `SplitNaoogstbehandelingen` |
| **Başlanğıc müavinəti** (*startvergoeding* — birdəfəlik giriş haqqı) | `IsStartvergoeding` / `SplitStartvergoeding` |
| *(SortingOrder-də əlavə)* Meyvə | `IsFruit` / `SplitFruit` |

**DÖVR bloku (saxlama tarifinin vaxt vahidi):**
- `ImportPeriodSelection` * — dövrün BAŞLANĞICI hansı hadisədən sayılır: **Soyutma / Çatdırılma qeydi / Təlimat**
- `ExportPeriodSelection` * — SONU: **Soyutma / Çatdırılma qeydi / Çeşidləmə məntəqəsi / Təlimat**
- `From` / `Till` — tarix aralığı
- **`FacturatieOrderPeriodeTypeID` * — `Gün` / `Həftə` / `Ay`** ← **saxlama haqqı gün/həftə/ay bazasında hesablanır** (sahibin sualının birbaşa cavabı)

**MEYVƏ QRUPLAŞDIRMA** (faktura sətirlərinin hansı kəsimdə qruplaşacağı — 13 quş): Müxtəliflik · Ölçü · Sinif · becərmə · Yetişdirici · Qablaşdırma adı · Qablaşdırma üsulu · Çeşidləmə üsulu · Çəki/paket · Sertifikat · **Soyuq otaq** · Bitki · **Mənşə ölkəsi**. Əlavə: «Çatdırılma ünvanı əlavə edin».

### Tarif mənbəyi
`Invoicing/FacturatiePrijsLijst` → **iki qat**: **«Qlobal siyahı»** (`ContactID=-1`) + **«Müştəriyə xas düzəlişlər»** (hər şirkət üçün ayrıca). Hər siyahının strukturu:
1. **Fərdi əşyaların qiyməti** — `Ad · Qiymət · Standart vahid`
2. **Ayrı elementlər daxil et/çıxar** — `Ad · Faktura növü · İnklüziv?`
3. **ƏDV** — faktura sətri növü üzrə
4. **Baş mühasibat uçotu hesabları** — faktura sətri növü üzrə (GL mapping)

Faktura sətri növləri öz kataloqundadır: `Invoicing/FacturatieOrderLineType` (tenant-da boş).

**Cavab yekunu A3:** xərc lota BİRBAŞA bağlanmır; **dövr (gün/həftə/ay) üzrə xidmət sifarişi yaradılır və `OrderReferenceTypeId = Çeşidləmə məntəqəsi` seçiləndə xərc LOT-LOT bölünür.** Satış tələb olunmur — sifariş müstəqil sənəddir. Bölgü meyarı faktura sətri səviyyəsində **qruplaşdırma quşları** ilə (çəki, colli, ölçü, sort…) müəyyən olunur.

> Ekran: `A3-01-coolingorder-create.png`

## A4 — Lot bölünəndə (yarısı satıldı, yarısı qaldı) xərclər necə bölünür?

**Mexanizm:** lot bölünmür — **kod (VRK/palet) səviyyəsində hərəkət edir**. Satılan hissə `Çatdırılma qeydi — Çıxış` sənədinə kodlarla düşür, qalan kodlar soyuducuda qalır. Xərc bölgüsü isə **dövr × istinad** üzrə işləyir: hər CoolingOrder öz `From–Till` aralığında **həmin anda mövcud olan kodları** hesablayır. Yəni yarısı çıxsa, növbəti dövrün soyutma haqqı avtomatik yalnız qalan kodlara düşür — əl bölgüsü yoxdur.

`SplitReferenceDropDown = Çeşidləmə məntəqəsi` seçiləndə eyni sifariş içində hər lot ayrı faktura sətir-qrupuna ayrılır.

**⚠ CANLI YOXLANMADI** — stok olmadığı üçün qismən çıxış icra edilə bilmədi. Yuxarıdakı model sahə/ekran quruluşundan çıxarılıb, faktiki rəqəmlə təsdiqlənməyib. **[Ehtimal]**

## A5 — Lotun cari mayası (soyuducuda ikən) harada görünür? «Marja» ekranı

**Ayrıca «lot maya kartı» YOXDUR.** Əvəzində **özün-qur analiz ekranı** var: `Invoicing/FacturatieOrdersAnalyse` («Təhlil»), tarix aralığı + **8 sütun qrupundan istədiyini seçib cədvəl qurursan**:

| Qrup | Mövcud sütunlar |
|---|---|
| Sifarişlər | Sifariş növü · Sifariş tarixi · Sifariş nömrəsi · Müştəri · **Status** |
| Meyvə | Kod · Bitki/Toplu · Yetişdirici · Müxtəliflik · Bitki · Sinif · Qablaşdırma · Çəki · Növ · Ölçü · **Mənşə ölkəsi** · Qeydiyyat tarixi |
| Çeşidləmə | **Çeşidləmə məntəqəsi (lot)** · Çeşidləmə statusu · Müştəri · Qablaşdırma üsulu |
| Çatdırılma | Çatdırılma tarixi · Çatdırılma növü · Çatdırılma qeydi · **Çatdırılma ölkəsi** · Müştəri · Şirkət |
| Faturalandırma | Faktura nömrəsi |
| Vaxt | İl · Rüb · Ay · Həftə |
| **Cəmi** | # Colli · **Ümumi çəki** · **Ümumi Qiymət · Xalis Qiymət · Tam Qiymətə** |
| **Qiymət/KG** | **Ümumi Qiymət/KG · Xalis Qiymət/KG · Tam Qiymət/KG** |

Yəni **«lot × tam qiymət/kq»** kəsimi bu ekranda əl ilə qurulur — bizim «partiya kartı»nın analoqu, amma hazır kart yox, **konstruktor**.

Əlavə hesabatlar (`SortingAndGrading/Report`, `ColdStorage/Report`): *Faktura: Çatdırılma/Tərəf/Çeşidləmə hesabatı · Sıralama: Gündəlik dövriyyə · Çeşidləmə: Çatdırılmaya Baxış · Sıralama: Baxış/Hesabat · Soyutma: Baxışı yadda saxla · Çatdırılma: Partiya hesabatı · **Çatdırılma: Qaytarıla bilən qablaşdırma balansı** · Boş qabların qaytarılması · Stok: Çeşidli meyvələr · Stok: Boş qablar*.

**⚠ Rəqəmlər CANLI GÖRÜLMƏDİ** (sifariş/faktura datası yoxdur) — sütun siyahısı ekranın öz konfiqurasiyasından çıxarılıb, bu dəqiqdir.

> Ekran: `A5-01-orders-analyse.png`

---

# B. CLOSE / LOCK

## B6 — Bağlanma statusu varmı? Kim, nə vaxt bağlayır?

**BƏLİ, amma bizim gözlədiyimiz «tək bağlama düyməsi» şəklində DEYİL. Üç ayrı status oxu var:**

**(1) Sənədin öz həyat statusu.** Həm lotda, həm çatdırılma qeydində. Canlı görünən dəyər: **«Gözləmək» (Wachten)**, nömrələnmiş: **«1. Gözləyin»** — yəni statuslar sıralıdır (1, 2, 3…). Ekranda izahlı mətnlə gəlir:
- Lot: *«Çeşidləmə məntəqəsinin vəziyyəti belədir: Gözləmək. Çeşidləmə məntəqəsi saxlama qutularını qəbul etməyə hazırdır.»*
- Çatdırılma: *«Çatdırılma statusu belədir: Gözləmək. Çatdırılma yükləməyə/boşaltmağa hazırdır.»*

**CANLI TƏSDİQ (14.08):** 8 kod lota idxal ediləndə status **əl toxunuşu olmadan** dəyişdi:

| Mərhələ | Status | Ekrandakı izah |
|---|---|---|
| Lot yaradıldı | **1. Gözləyin** (Gözləmək) | «Çeşidləmə məntəqəsi saxlama qutularını qəbul etməyə hazırdır» |
| 8 kod idxal edildi | **2. Məşğul** | «Çeşidləmə məntəqəsinin statusu: Davam edir. Hazırda yeşiklər çeşidləmə meydançasına daxil edilir və paletlər qeydiyyata alınır» |

Status filtri artıq iki dəyər göstərir: `1. Gözləyin` · `2. Məşğul` — yəni statuslar **nömrələnmiş, sıralı** modeldir. İdxal olunan hər kod sətrində **`Mənşəyi = INV/2026/0001`** yazılır — lotdan yığım qeydinə geri iz.

**BAĞLAMA DÜYMƏSİ VAR və ROL İLƏ QORUNUR — ən vacib B tapıntısı:**
«Meyvə qeydiyyatı» ekranında status panelində **«Tamamlayın»** düyməsi çıxır; ünvanı **`/SortingAndGrading/Lot/CloseLot/{id}`**. Basıldıqda:

```
403 - Dayan! Giriş qadağandır
Siz daxil olmusunuz, lakin bu səhifəni görmək hüququnuz yoxdur.
→ /SortingAndGrading/Error/Error403?roles=
```

Yəni **lotun bağlanması ayrıca səlahiyyətdir və server tərəfdə məcburi tətbiq olunur** (client düyməni göstərir, server rədd edir). Sahibin «kim bağlayır?» sualının cavabı budur: **bağlama ayrıca rol/icazədir, sadə operator edə bilmir.**

**⚠ Status 3 (və sonrası) GÖRÜLMƏDİ** — bağlama 403-ə düşdüyü üçün. Tam siyahını görmək üçün həmin icazəyə malik istifadəçi lazımdır.

> Ekran: `B6-02-lot-status-busy-after-import.png` · `B6-03-closelot-403-forbidden.png`

**(2) Tamamlama addımı — KONFİQURASİYA ilə açılır.** `SortingAndGrading/Instellingen` → **6. Çatdırılma** → **«Çatdırılma: Tamamlanma mərhələsini yoxlayın» = Bəli/Xeyr** (bu tenant-da **Xeyr**). Yəni «sənəd tamamlandı» qapısı **məcburi deyil, tenant səviyyəsində açılıb-bağlanan opsiyadır**. Çatdırılma qeydində müvafiq düymə də var: **«Yadda saxla və tamamla»** (`btnLinkAndComplete`).

**(3) Faktura statusu** — aşağıda B8.

**Kim bağlayır:** rol məhdudiyyəti ekranlarda görünmədi; hər sənəddə **LOQLAR bloku** var və hər hadisəni istifadəçi + saniyə ilə yazır — canlı sübut:
`14/08/2026 10:44:42: Çeşidləmə sahəsi tərəfindən yaradılıb eltun.huseynov17@gmail.com`

> Ekran: `B6-01-settings-delivery-completion.png`

## B7 — Bağlıya retro-xərc gələndə nə olur? Blok / xəbərdarlıq / yenidən açma?

**Model: BLOK deyil, XƏBƏRDARLIQ.** Çatdırılma qeydi səhifəsində hazır modal var (`mdlRetourOrders`):

> **«Diqqət! Seçilmiş kodlar sonrakı sifarişlər üzrə faktura şəklində təqdim edilib.»**

Yəni artıq fakturalanmış koda toxunanda sistem **xəbərdarlıq verir və davam etməyə imkan yaradır** — bizim «amber + məcburi səbəb» dilimizlə eyni ailədən. Sərt kilid (423 LOCKED tipli) heç yerdə görünmədi.

İkinci əlaqəli modal (`mdlLinkLeeggoed`): *«…tarixindən etibarən geri qaytarıla bilən qablaşdırması olmayan meyvələr qeydiyyata alınıb. Hazırda daxil edilən boş konteynerləri yenidən əlaqələndirmək istərdinizmi?»* + **«Yadda saxla və tamamla»** — yəni **retro düzəliş üçün «yenidən əlaqələndirmə» axını var**, sənədi yenidən açmaq lazım deyil.

Fakturaya birbaşa aid iki modal da səhifədədir: `createOrderModal` («Faktura») və `updateInvoiceDetailsModal` («Faktura detalları» — mövcud fakturanın rekvizitlərini sonradan düzəltmək).

**Transkriptdəki maaş-saat kilidi («ödənişdən sonra kilidli, ödəniş silinsə saatlar geri açılır») ilə paralel:** eyni prinsip burada **fakturalanma səviyyəsində** işləyir — faktura ləğv olunsa kodlar yenidən sərbəst qalır. **⚠ Bu son cümlə canlı yoxlanmadı [Ehtimal].**

## B8 — «Faktura statusu» ekranı və bağlanma ilə əlaqəsi

**İki paralel status ekranı var** (Invoicing → Status):
- `Invoicing/LeveringStatus` — **«Çatdırılma statusu»** (başlıq: FACTURATIE/ÖDƏNİŞ STATUSU)
- `Invoicing/LotStatus` — **«Çeşidləmə lot statusu»**

**Hər ikisinin sütunları eynidir:**
`Sifariş statusu · Faktura statusu · Qəbz nömrəsi · Növ · Tarix · Müştəri · Müştəri(sifarişçi) · Kodların sayı · Fəaliyyətlər`

Canlı sətirlər (bizim yaratdığımız 2 sənəd):
```
Yoxdur | Gözləmək | // | Giriş | 14/08/2026 | Tack Fruit | Tests | 0 | Açıq
Yoxdur | Gözləmək | // | Çıxış | 14/08/2026 | Tack Fruit | Tests | 0 | Açıq
```

**Oxunuş:** «Sifariş statusu = Yoxdur» → bu sənədə hələ heç bir faktura sifarişi bağlanmayıb. «Faktura statusu = Gözləmək» → fakturalanmayıb. Yəni **bağlanma = sənədin fiziki axını (status 1→n) + fakturalanma (sifariş → faktura) — İKİ MÜSTƏQİL OX.** «Unudulmuş kiloqram yoxdur» prinsipi məhz bu ekranla təmin olunur: hansı qəbzin fakturalanmadığı bir baxışda görünür.

Fakturaların öz ekranları: `Factuur/IndexOverzicht` (hamısı) · **`Factuur/IndexOpenstaand` (AÇIQ/ödənilməmiş)** · `Factuur/IndexAankoopborderel` (satınalma qəbzi) · `FactuurBetaling` (ödənişlər).

> Ekran: `B8-01-delivery-invoice-status.png`

---

# C. İXRAC TƏYİNATI (N9)

## C9 — Çıxış qəbzində təyinat sahəsi varmı? Məcburidirmi?

**Ayrıca «təyinat ölkəsi» sahəsi YOXDUR. Təyinat MÜŞTƏRİ QEYDİNDƏN törəyir və qəbzin üzərinə «Çatdırılma yeri» kimi düşür.**

İxrac qəbzi (`Leveringsbon/CreateExport`) başlıq sahələri: `Date` * · `AfzenderID` * (göndərən) · **`KlantID` * (müştəri — MƏCBURİ)** · `TransporteurID` (daşıyıcı) · `OpdrachtgeverID` (sifarişçi) · `Referentie` · `LicensePlate1/2` · `Comments` (500 simvol).

Müştəri seçimində **«--- Yeni müştəri ---»** inline-forması açılır və orada **`LandID` (ölkə) · `AddressLine1` · `Zipcode` · `City` · `BTWNummer` (VÖEN) · `Email` · `Phone`** var.

**Canlı sübut** — yaratdığımız `AZ-N9-EXPORT-1` qəbzinin detalında:
```
Çatdırılma yeri   ASTSTRAAT 66
                  SINT-GILLIS-WAAS - 9170
                  BELÇİKA
                  info@agromanager.eu
```
Yəni **ölkə qəbzdə görünür**, amma sərbəst seçilmir — müştərinin ünvanından gəlir. Üstəlik:
- Qəbz səhifəsində **«Konsiqnasiya Qeydi (CMR)»** düyməsi var (`Leveringsbon/GenerateCMR`) — beynəlxalq daşıma sənədi birbaşa buradan yaranır.
- Tənzimləmələr → 6. Çatdırılma → **«Çatdırılma: Çatdırılma yerini çatdırılma qeydinə əlavə edin»** açarı — bu blokun görünməsini idarə edir.
- Faktura sifarişlərində **«Çatdırılma ünvanı əlavə edin» (`IncludeDeliveryAdress`)** ayrıca quşdur.

**Bizim N9 üçün nəticə:** Agromanager təyinatı **məcburi ayrıca sahə kimi saxlamır** — müştəri = təyinat sayır. Bizim sahibin tələbi («hara ixrac olunduğu MƏCBURİ qeyd edilməlidir») **bundan daha sərtdir**; onların modelini birbaşa kopyalamaq tələbi ödəmir. Bizə lazım olan: satış sənədində ayrıca **məcburi təyinat (ölkə/bazar)** sahəsi — müştərinin ünvanından default ala bilər, amma dəyişdirilə bilən və boş qala bilməyən.

> Ekran: `C9-01-export-note-details.png`

## C10 — Təyinat üzrə hesabat kəsimi varmı?

**BƏLİ.** `Invoicing/FacturatieOrdersAnalyse` → **Çatdırılma qrupunda «Çatdırılma ölkəsi» sütunu** mövcuddur. Onu «Cəmi» (çəki, qiymət) və «Qiymət/KG» sütunları ilə birləşdirib **«hara nə qədər getdi + neçəyə»** kəsimi qurmaq olar.

Əlavə olaraq **mənşə ölkəsi** (Land van Oorsprong) ayrıca ölçüdür — həm meyvə qrupunda sütun kimi, həm CoolingOrder/SortingOrder-in qruplaşdırma quşlarında, həm də lot səviyyəsində (`CountryInID`/`CountryOutID`) və Tənzimləmələrdə («Sıralama: Standart mənşə ölkəsi», «Mənşə ölkəsinin seçimi»). **Diqqət: mənşə ≠ təyinat — Agromanager mənşəni çox güclü izləyir (MRL/sertifikat), təyinatı isə zəif.**

---

# D. İKİNCİ DƏRƏCƏLİ

## D11 — Tərəf-balans ekranı (leeggoed «kimdə nə var»)

- **Reyestr:** `ColdStorage/LeeggoedLot` və `.../FustItem` — tara növləri kataloqu, sütunlar: `Nömrə · Növ · Ad`. (Tenant-da boşdur.)
- **Balans HESABAT şəklindədir:** `ColdStorage/Report` və `SortingAndGrading/Report` → **«Çatdırılma: Qaytarıla bilən qablaşdırma balansı»** + **«Boş qabların qaytarılması»** + **«Stok: Boş qablar»**.
- **Hərəkət sənəd-əsaslıdır:** tara çatdırılma qeydinin **«BOŞ MALLAR»** bölməsində meyvə ilə eyni sənəddə gedir-gəlir (bizim N1 «satış+tara bir sənəddə» qərarı ilə eyni).
- **Konfiqurasiya açarları:** Ümumi → **«Geri qaytarıla bilən qablaşdırma izləmə (BRC)»**; Çatdırılma → «Boş konteyner girişini boş konteyner sahəsinə bağlayın», «İdxal günü boş konteynerləri linkə göndərin», «Balans hesabatında çatdırılma qeydi nəzərə alınmadan ayrıca daxil edilir»; Çeşidləmə → «Boş konteyner yerini tələb edin»; Fakturalaşdırma → «Artıq yenidən qablaşdırılmış orijinal çeşidləmə partiyasına əsaslanan boş konteynerlər üçün faktura?».
- Çeşidləmə tərəfində ayrıca **«Boş Konteyner Buferi»** ekranı var (`Sorteermachine/LeeggoedBufferIndex`).

**Müqayisə:** bizim N1 tara modeli (qəbz-əsaslı, tərəf×növ balansı, partiya-FIFO yaşlanma, «qayıtmır» siqnalı) **canlı EKRAN kimi onlardan güclüdür** — onlarda balans hesabatdır, ekran deyil. Onlarda güclü olan: taranın fakturaya inteqrasiyası (netting) və BRC izləmə bayrağı.

## D12 — Soyuducu stok icmalı (lokasiya-lokasiya)

`ColdStorage/Frigo/IndexOverzicht` — **«FRIGO-ya ümumi baxış»**, sütunlar:
`Xeyr. (nömrə) · Ad · **# VRK/paletlər** · **Peşə (doluluq %)** · Fəaliyyətlər`

Canlı sətir: `1 | AZ Quba Soyuducu | 0 (48) | [doluluq barı] | Təfərrüatlar` — yəni **cari say (tutum)** + faiz barı.

«Təfərrüatlar» → **FRIGO PLANI**: A–D × 1–4 xana şəbəkəsi, hər xanada nə durduğu görünür. Yəni icmal **iki səviyyəlidir: soyuducu-soyuducu → xana-xana**. Əlavə: `Frigo/Logboek` (jurnal), `Frigo/IndexVerplaatsen` (yerdəyişmə).

> Ekran: `D12-01-coldstore-overview.png`

## D13 — Yeni lot yaradılanda köhnə AÇIQ lotlara siqnal varmı?

**Birbaşa belə siqnal TAPILMADI — YOXDUR.** Lot yaradılışı boyunca heç bir «sizin N açıq lotunuz var» xəbərdarlığı çıxmadı.

Əvəzində **iki dolayı mexanizm var:**
1. **`Invoicing/LotStatus` / `LeveringStatus`** — bütün lot və qəbzlərin sifariş+faktura statusu bir siyahıda; «Sifariş statusu = Yoxdur» olanlar məhz «bağlanmamışlar»dır. Bu, **siqnal deyil, nəzarət ekranıdır** (pull, push deyil).
2. **`ColdStorage/Afzetplanning` — «Satış planlaşdırması»** (`Yeni Partiya`): `Yetişdirici · Çeşid · Süjet · Becərmə · Pluk · **Soyuducu** · **Dövr növü (Ay/Həftə)** · Tarix`, cədvəldə `#VRK · Çəki (Ton)`, üstündə **ZAMAN XƏTTİ** görünüşü. Yəni «bu partiya hansı ay satılacaq» planı — **«4 ay saxlayıb satacağıq» ssenarisinin planlaşdırma qatı**.
   Buna bağlı konfiq: Harvest → **«Məhsul təxmini: “Saxlama müddəti” doldurulması məcburidirmi? = Bəli»** və «“Gözlənilən yığım tarixi” tələb olunurmu?».

---

# YEKUN — bizim N8 / close-lock / N9 dizaynına təsir

**1. «Lot» ayrıca varlıq olmalıdır — təsdiqləndi.** Agromanager-də lot yığım hadisəsindən AYRIDIR, öz kodu (`SOL/il/№`), öz sahibi (`ClientID`) və öz icraçısı (`PackagerID`) var. Bizim N8 üçün eyni ayrım lazımdır: **yığım → lot → [xərclər] → satış**, satış lota İSTİNAD edir.

**2. Xərc-lota bağlanma üçün ARALIQ SƏNƏD işlədirlər.** «Cooling order / Sorting order» = dövr üzrə xidmət hesabı; `Bölünmə = Çeşidləmə məntəqəsi` seçiləndə xərc lot-lot bölünür. Bizim N5-in `gsLinks→saleId` modelinin satışsız variantı üçün hazır pattern: **xərc sənədi lota istinad etsin, satışa yox.** Saxlama haqqı **gün/həftə/ay** bazasında hesablanır — sahibin sualına cavab budur.

**3. Close/lock onlarda YUMŞAQDIR və İKİ OXLUDUR.** Sənəd statusu (axından törəyir, əl ilə bağlanmır) + faktura statusu (fakturalanıb/yox). Fakturalanmış koda toxunanda **xəbərdarlıq modalı**, blok yox. «Tamamlanma mərhələsi» isə **tenant konfiqidir (Bəli/Xeyr)**. → Bizim dizayn üçün tövsiyə: **sərt kilid yerinə «yekunlaşdı» bayrağı + xəbərdarlıqlı retro-xərc** və bunun Tənzimləmələrdə açarı. Bu, app-ın mövcud «amber + məcburi səbəb» dili ilə tam uyğundur.

**4. N9 üçün onların modeli KİFAYƏT ETMİR.** Təyinat ayrıca məcburi sahə deyil — müştərinin ünvanından törəyir. Sahibin tələbi daha sərtdir. Bizdə **satış/göndərmə sənədində ayrıca məcburi «Təyinat (ölkə/bazar)» sahəsi** olmalıdır (müştəridən default, dəyişdirilə bilən, boş qala bilməz) + hesabatda kəsim. Hesabat kəsimi tərəfində onların «Çatdırılma ölkəsi» sütunu bizim istiqaməti təsdiqləyir.

**5. Götürülməli kiçik fikirlər:** sənəd-səviyyəli **LOQLAR** bloku (kim/nə vaxt, saniyə dəqiqliyi) · **stiker aktivləşdirmə** bayrağı (çap ≠ istifadə) · soyuducuda **xana-səviyyə yerləşdirmə** · **satış planlaşdırması + zaman xətti** · qiymət siyahısının **qlobal + müştəriyə xas** iki qatı.

**6. Götürülməməli:** barkod/skaner asılılığı (bizim N1 kağız-birinci qalmalıdır) · mənşə/sertifikat compliance dərinliyi (AZ-də mənbə yoxdur) · faktura modulunun EDI/PEPPOL/Exact Online inteqrasiyaları.

**7. Bağlama = AYRICA SƏLAHİYYƏT (14.08 canlı sübut).** `CloseLot` server tərəfdə 403 verir. Bizim close/lock dizaynında da bunu rol matrisinə salmaq lazımdır: «yekunlaşdır» əməliyyatı Sahib (və ya təyin olunmuş rol) icazəsi olsun, Operatorda gizli VƏ server tərəfdə rədd edilsin (R-21 ailəsi).

## Açıq qalan (növbəti sessiya üçün)
- **Lot statusu 3 və sonrası** — `CloseLot` 403 verdiyi üçün görünmədi. Lazımdır: həmin icazəyə malik istifadəçi (sahibdən Agromanager tərəfində rol genişlənməsi istəmək).
- **Qismən çıxışda soyutma haqqının real bölgüsü** — soyuducu sifarişi «Sonrakı» addımından keçmir, çünki **`FacturatiePrijsLijst` və `FacturatieOrderLineType` tenant-da tamamilə boşdur**. Əvvəlcə ən azı 1 faktura sətri növü + 1 tarif yaradılmalıdır.
- **Faktura ləğvi kodları yenidən açırmı** — eyni səbəbdən (faktura yaradıla bilmir) yoxlanmadı.
- Teelt yaratma resepti (gələcək üçün): poliqon → «Yolun eni» > 0 → «əlavə et» tozlayıcı sətri yaradır, onun ağac sayını doldur → 5 Bəli/Xeyr kriteriyasını seç → Saxla.

Bağlantılar: [[Backlog]] · [[Decisions]] · `Backend Handoff (surət 14.08).md` · `Agromanager rəqib analizi - 2026-08-12.md`
