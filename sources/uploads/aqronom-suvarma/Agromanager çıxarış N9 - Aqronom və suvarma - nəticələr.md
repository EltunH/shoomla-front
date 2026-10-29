---
type: hesabat
updated: 2026-09-25
tags: [agromanager, çıxarış, aqronom, məsləhətçi, phi, emod, suvarma, göllər, hava]
---
# Agromanager çıxarış N9 — Aqronom (məsləhətçi) axını · PHI · Suvarma və su mənbələri · Hava · 2026-09-25

> **Tapşırıq:** «Agromanager çıxarış tapşırığı №7 — Aqronom · Suvarma · Göllər» (25.09). **Nömrə N9-dur:** N7 (sezon modeli, 22.09) və N8 (maliyyə, 24.09) artıq var, `hesabat/agromanager-screens-n7/` qovluğu doludur. Test prefiksi `AZ-N9-`.
> **İki raund:** 1-ci raund — tapşırığın 13 sualı. 2-ci raund — sahibin göstərişi («heçnə cavabsız qalmasın») ilə 1-ci raundda açıq qalanlar. Ən önəmlisi: PHI testi real PHI datası ilə təkrarlandı.
> **Mənbə A — canlı:** `tests.agromanager.eu`, tenant `tests (1429)`, v8.0 AGRO-1429, Playwright, istifadəçi rolu `Beheerder`. UI Weglot ilə maşınla tərcümə olunur; mötəbər adlar Hollandca HTML-dən oxunub və `kod` formatındadır.
> **Mənbə B — Agromanager-in açıq sənədləri:** help-center (Zendesk API), mağaza, YouTube RSS, mətbuat. Xam nəticə: `xam/web-agromanager-docs.md` (hər tapıntıda URL var).
> **N6, N5 və N-fert təkrarlanmadı.** Onlara istinad olunur, yalnız dəyişən yerlər yenidən yoxlandı.
> **Əminlik:** **[Əminəm]** — canlı test və ya mənbənin hərfi mətni. **[Ehtimal]** — dolayı sübut. **[Təxmin edirəm]** — fərziyyə. **[Subyektiv]** — rəy.

---

## 0. Əsas nəticə

**Aqronom Agromanager-də ayrıca iş axını deyil.** Rol var (`Adviseur`), amma tövsiyə obyekti yoxdur: «tövsiyə» müalicənin səbəb etiketidir (`Aanleiding: Advies`). Məsləhətçi tövsiyəni sistemdən kənarda verir və sonra fermerin çiləmə jurnalında onun necə icra olunduğuna baxır. Plan icraya çevriləndə plan silinir; plan↔fakt fərqi heç yerdə qalmır.

**PHI hesablanır, amma heç nəyi dayandırmır.** Real PHI ilə test (DELAN 70 WG, alma üçün 42 gün):
- müalicə detalı dərhal «ən erkən yığım tarixi»ni göstərir: `EMOD 13/08/2027`;
- PHI daxilində (19 gün sonra) yazılan yığım **nə yazılanda, nə kod aktivləşdiriləndə** xəbərdarlıq verdi;
- EMOD icmalı yığım tarixini (20/07) EMOD-un (13/08) yanında heç bir işarə olmadan göstərir;
- pozuntu yalnız **əl ilə işə salınan** yoxlamada görünür: «Veiligheidstermijn incorrect».

Azərbaycan preparatlarında PHI datası ümumiyyətlə boşdur; bu mexanizm orada işləmir.

**Suvarma və su mənbəyi uçotu yoxdur.** Su yalnız iki yerdə keçir:
- becərmədə «suvarma var/yox» bayrağı (yaradılanda məcburidir, heç yerdə istifadə olunmur);
- GlobalG.A.P. «Waterbeheer» yoxlama siyahısı (12 bənd, «Ja/Nee + sübut faylı»).

Suvarma reyestri sistemdən kənarda, Fruitconsult-un kağız/Excel formasında aparılır. Agromanager tələbi saxlayır, reyestri yox.

**Hava** müalicəyə gündə bir dəfə, saat 12:00 vəziyyəti ilə yazılır (AWS platforması). Tenant-da qoşulmayıb, API boş qaytarır. Risk modeli yoxdur.

**agri üçün mənası [Subyektiv]:**
- Göllər üçün Agromanager nümunə deyil. Amma onun GlobalG.A.P. CB05 siyahısı və suvarma forması hazır **qəbul meyarları siyahısıdır** (§16).
- Aqronom tərəfində agri artıq öndədir: tövsiyə → iş qeydi bağlantısı Agromanager-də yoxdur.
- Agromanager-in «plan↔fakt itir» və «PHI yığımı dayandırmır» boşluqları agri üçün birbaşa fərqləndiricidir.

---

## 1. Yekun cədvəl

| # | Sual | Cavab | Əminlik | Ekran |
|---|---|---|---|---|
| A1 | Məsləhətçi rolu | **VAR** — `Adviseur` (GroupID 7): Teelt + GPS modulu, becərmə əlavə/redaktə edir, becərmə hesabatı çıxara bilmir; mətndə maliyyə yoxdur | [Əminəm] mətn; rolla canlı giriş — §17 | `N9-A1-01` |
| A2 | Tövsiyə (advies) obyekti | **YOXDUR** — yalnız `Aanleiding: Advies` etiketi | [Əminəm] | `N9-A3-01/02` |
| A3 | Tövsiyə → plan → icra, plan↔fakt | **Plan → icra VAR, fərq YOXDUR** — icrada plan silinir | [Əminəm] canlı | `N9-A3-01…05` |
| A4 | Planı kim təsdiqləyir, bildiriş | **QİSMƏN** — `Planning: Controleren` + «teelt manager» (sənəd); tenant-da `Nee`; bildiriş/e-poçt **YOXDUR** | [Əminəm] ayar; axın — §17 | — |
| A5 | Çox-müştərili məsləhətçi | **QİSMƏN** — bir SSO → bir neçə mühit, ümumi baxış **YOXDUR**; `Delen`/`AGRO-ID` paylaşması var | [Əminəm] | `N9-A5-01/02` |
| B6 | PHI-li müalicə → yığım | **HEÇ NƏ** — PHI-dən 23 gün əvvəl yığım xəbərdarlıqsız saxlandı; pozuntu yalnız əl ilə yoxlamada: «Veiligheidstermijn incorrect» | [Əminəm] canlı, real PHI | `N9-B6-01…10` |
| B7 | «Ən erkən yığım tarixi» | **VAR** — `EMOD` = son müalicə + PHI + 1 gün; müalicədə, becərmə vərəqində və EMOD icmalında; yığımla müqayisə işarəsiz | [Əminəm] canlı | `N9-B7-01…05` |
| C8 | Suvarma modulu / qeyd forması | **YOXDUR** — yalnız sertifikasiya bəndi + kağız forma | [Əminəm] | `N9-C8-01…03` |
| C9 | Su mənbəyi obyekti | **YOXDUR** | [Əminəm] | `N9-C9-01` |
| C10 | Su sərfi hesabatı (m³) | **YOXDUR** | [Əminəm] | `subut/N9-C10-…` |
| C11 | Fertiqasiya suyu ↔ suvarma | **Bağlantı YOXDUR**; maşınsız müalicədə su saxlanmır | [Əminəm] | `N9-A3-05` |
| C12 | «Suvarma mövcuddur» atributu | **Məcburi sahə, amma TƏSİRİ YOXDUR** — yoxlama meyarlarında, hesabatlarda və help-center-də yoxdur | [Əminəm] müşahidə; gizli server məntiqi istisna — [Ehtimal] | `N9-C12-01`, `N9-B7-05` |
| D13 | Hava / risk modeli | **Hava VAR** (12:00, müalicəyə; tenant-da boş), **risk modeli YOXDUR** | [Əminəm] | `N9-D13-01` |

---

## A. MƏSLƏHƏTÇİ (AQRONOM) ROLU

### 2. A1 — Məsləhətçi rolu **[Əminəm — mətn]**

İstifadəçi yaratma forması (`/MyCompany/Account/Register`) 7 rol verir:

| `GroupID` | Rol (NL) | Nə görür (Agromanager-in öz izahı, hərfi) |
|---|---|---|
| 1 | `Beheerder` | hər şey; yeganə yeni istifadəçi yarada bilən |
| 5 | `Bedrijfs Administratie` | bütün administrasiya, istifadəçilər yox |
| 3 | `Fruit Administratie` | yalnız meyvə; **faktura yox**, kadr yox |
| 4 | `Fruit Medewerker` | yalnız meyvə; faktura, kadr yox, hesabat çıxara bilmir |
| 2 | `Personeels Administratie` | yalnız kadr |
| **7** | **`Adviseur`** | «Deze gebruiker heeft toegang tot de **Teelt en GPS module**. Deze gebruiker kan **geen teelt rapporten uitdraaien** maar wel **teelten toevoegen/bewerken** en alle acties onder de GPS module.» |
| -1 | `Aangepast` | 263 icazə qutusundan əl ilə seçim |
| -2 | `Sharing` | yalnız kontakt kartından: müştəriyə paylaşılan data (§6) |

- Rolun icazə xəritəsi serverdədir. `RegisterUser.js` qutuları yalnız `Aangepast` üçün göstərir, qalan rollarda hamısını söndürür.
- `Adviseur` izahında faktura/kadr yoxdur. Bu, «Teelt + GPS» ilə məhdudlaşma deməkdir **[Ehtimal]**.
- 263 icazənin içində aqronom üçün maraqlı olanlar: `Spuitschrift / Behandelingen / Goedkeuren`, `… / Planning`, `… / Waarnemingen`, `GPS / GPS / Taakkaart`, `GPS / GPS / Spraycontroller`.
- Veb araşdırmasının «adlı adviseur rolu yoxdur» nəticəsi canlı test ilə düzəldildi: help-center rolu adlandırmır, amma məhsulda rol var.
- **Məsləhətçi təşkilatları [Əminəm, web]:** mağazada «Integraties > Adviseur» altında 3 pulsuz inteqrasiya var: CAF, Delphy, Fruitconsult. CAF: «Door in te loggen in jouw Agromanager…» — məsləhətçi fermerin mühitinə girir, becərmə datasını, çiləmə jurnalını və GPS ağac datasını görür. Help-center: «Geef jij jou gewasbeschermingsadviseur toegang tot jouw Agromanager, dan kan hij ook waarnemingen voor jou registreren.»

Ekran: `N9-A1-01-user-create-roles-adviseur.png`

### 3. A2 — Tövsiyə obyekti: **YOXDUR** **[Əminəm]**

- Spuitschrift menyusunda «Advies» bəndi yoxdur. Olanlar: Teelt · Machines · Waarnemingen · Behandelingen (Overzicht, Planning, Tankregistraties, Tijdlijn, Fenologie, EMOD, Teeltfiche) · Na-Oogst · Voorraad · Mestbank · Rapportages · Delen.
- Tövsiyə yalnız müalicə formasında **səbəb** kimi var — `Details.SelectedInterventions` (çoxlu seçim):

| Dəyər | NL | Agromanager-in izahı (help-center) |
|---|---|---|
| 1 | `Advies` | «je voorlichter heeft je aangeraden om deze behandeling te doen» |
| 2 | `Waarneming` | müşahidəyə görə |
| 3 | `Model` | «gebaseerd op wetenschappelijke analyses» |
| 4 | `Monsteranalyse` | nümunə analizinə görə |

- **Olmayan sahələr:** tövsiyəni kim və nə vaxt verib, imza, son tarix, hansı müşahidəyə əsaslanır. Etiket müalicə hesabatına da düşmür (§11).
- **Hədəf (zərərverici) kataloqu müalicə tərəfində VAR:** hər preparat sətrində `ReasonID`. Azərbaycan preparatı üçün 192 bəndlik ümumi siyahıdır. Belçika preparatında (DELAN) siyahı **etiketdəki hədəflərə daralır** və **məcburidir** («Hər sətirdə müalicənin səbəbi olmalıdır»). N6-da müşahidə tərəfində kataloq tapılmamışdı; ikisi bir-birinə bağlı deyil.
- **Kənar tövsiyə modeli [Əminəm, web]:** CAF: «Wanneer CAF toegang heeft tot jouw spuitschrift, dan weten ze hoe nauwkeurig een advies wordt opgevolgd…»

### 4. A3 — Tövsiyə → plan → icra (canlı test) **[Əminəm]**

**Addımlar:**

1. **Plan (ID 5)** — `/Spraybook/Behandeling/Create?…&Planned=True`:
   - Elstar → `1.01 - AZ Alma 1` (1168.26 ha), Affirm 25/ha (cəmi 29 206.5 kq), hədəf `Appelzaagwesp`;
   - maşınsız, `Aanleiding = Advies`;
   - nəticə: status `Gepland`, «Controle: Niet gecontroleerd», «EMOD Appel: Nog niet berekend».
2. **İcra** — «Behandeling is uitgevoerd» düyməsi `Duplicate/5?planned=False` ünvanına aparır: plandan dolu, **tam redaktə olunan** forma, gizli sahə `TreatmentPlannedID=5`. Faktı qəsdən dəyişdim: 25 → **20**/ha, su 500 L/ha, effektivlik «Goed».
3. **Nəticə (ID 6):** status `Uitgevoerd`.

| Yoxlanan | Nəticə |
|---|---|
| Plan icradan sonra | **Yox oldu** (`DetailsPlanned/5` boş siyahıya yönləndirir) |
| İcra detalında plana istinad | **Yoxdur** |
| `Edit/6`-da `TreatmentPlannedID` | **Boş** — bağlantı saxlanmayıb |
| Plan dəyəri (25/ha) | UI-da heç yerdə qalmayıb; plan↔fakt müqayisəsi mümkün deyil |
| Maşınsız müalicədə yazılan su | **Saxlanmadı** — «0 l» (sahə gizlidir) |
| Yeni ID | Plan 5 → icra 6 |

- **N5-dən fərq:** 27.08-də icra `VoltooiGepland/2` forması ilə, yalnız effektivlik soruşularaq edilirdi. Bu gün tam forma açılır, faktı dəyişmək olur, amma dəyişiklik heç yerdə qeyd olunmur.
- İcra formasında «Maşınsız müalicə» quşu default **boşdur** (N7-dəki səssiz blok nümunəsi).
- Yan tapıntı: preparatın default dozası (`data-defdosperha`) kataloqdan yox, **son istifadə olunan dozadan** gəlir. Testdən sonra Affirm üçün 25 əvəzinə 20 göstərdi.

Ekranlar: `N9-A3-01-planned-treatment-form-advies.png`, `N9-A3-02-planned-details-gepland.png`, `N9-A3-03-planning-list.png`, `N9-A3-04-executed-form-from-plan-fact-changed.png`, `N9-A3-05-executed-details-no-plan-link-water-0.png`

### 5. A4 — Planın təsdiqi və bildiriş

- **Ayar VAR [Əminəm]:** `Spuitschrift → Instellingen`, «Planning: Controleren Ja/Nee» (`type3Ids = 217`). Tenant-da **Nee**.
- **Axın (help-center, hərfi):** «Deze optie maakt het mogelijk om ingevoerde planningen te laten controleren door een toegewezen **teelt manager**. Behandelingen kunnen door de toegewezen gebruikers worden aangemaakt maar kunnen enkel voltooid worden na controle door een gebruiker die is toegewezen als teelt manager.»
- «Teelt manager»in harada təyin olunduğu **TAPILMADI**: becərmə, istifadəçi və süjet formalarında belə sahə yoxdur.
- 2-ci raundda ayarı müvəqqəti «Ja» edib axını görmək istədim. Bu addım icazə qatı tərəfindən rədd edildi. Ayar dəyişməyib (yoxlanıb). Açıq qalıb — §17.
- `Spuitschrift / Behandelingen / Goedkeuren` icazəsi və `/Spraybook/Behandeling/Approve` endpoint-i var (ID-siz GET → HTTP 400).
- **Bildiriş, e-poçt, tətbiqə göndərmə: YOXDUR [Əminəm].** Yeganə «iş → icraçı» yolu GPS tapşırıq xəritəsinin çiləyici maşına ötürülməsidir (pullu inteqrasiya).

### 6. A5 — Çox-müştərili məsləhətçi **[Əminəm]**

Üç mexanizm var, heç biri «məsləhətçi paneli» deyil:
1. **Bir giriş → bir neçə mühit.** `apps.agromanager.eu/Databases`: URL | Company | AgroID | Status; bizdə bir sətir (`tests.agromanager.eu — Connected`). Məsləhətçi hər fermerin mühitinə ayrıca girir; birləşmiş görünüş yoxdur.
2. **Mühitlər arası paylaşma** (`Delen`, `SharingRuleV2`): kontaktın `KOPPELING` bloku «AGRO-ID» ilə başqa Agromanager hesabına qoşulur. Paylaşma cədvəli: Teeltfiche | Spuitschrift | Oogstregistratie | Oogstschatting | Voorraad | Certificering | Sorteerloten. Tenant-da boşdur.
3. **Müştəri istifadəçisi** (`Sharing`, −2). Data növləri `Aan / Uit / Beperkt`: stok, süjetlər, becərmələr, satış planları, lotlar, soyuducu planları, qablaşdırma, boş tara. Çiləmə jurnalı bu siyahıda yoxdur. Bu mexanizm alıcı/kooperativ üçündür.

Ekranlar: `N9-A5-01-delen-sharing-rules.png`, `N9-A5-02-apps-databases-one-login-many-environments.png`

---

## B. YIĞIMDAN ƏVVƏL GÖZLƏMƏ (PHI) VƏ AKTİV MADDƏ

### 7. PHI datası haradadır **[Əminəm]**

- PHI yalnız ortaq reyestrdə saxlanır (`spuitschrift.agromanager.eu`, preparat × bitki). Tenant onu yaza bilmir. «Middel aanvragen» sorğu formasının (bitki, e-poçt, ad, ölkə, icazə №, satıcı, tərkib) PHI sahəsi yoxdur.
- **Azərbaycan:** tenant-ın yeganə preparatı Affirm-dir; APPEL/PEER üçün `Veiligheidstermijn`, dozalar və tətbiq limitləri **boşdur**.
- **Belçika (müqayisə üçün):** `DELAN 70 WG` (8850P/B, dithianon 70%) — Appel/Peer PHI **42 gün**, ərik/şaftalı/gilas 28; doza 0.45 kq/ha (LWA), BBCH 57–77, maksimum 6 tətbiq, interval 7 gün.
- **Preparat siyahısı anbar yerinin ölkəsinə bağlıdır.** `BehandelingV2.js` sətir siyahısını anbar yerinin (`Locatie`) ölkəsinə görə qurur («enkel middelen van dat land»). Səth ağacı da süjetin ölkəsinə görə süzülür. Belçika preparatı yalnız Belçika süjeti + Belçika anbar yeri ilə istifadə oluna bildi.
- **Diqqət (təhlükəsizlik):** ortaq reyestrin preparat səhifəsində tenant istifadəçisinə «Toevoegen / Verwijder / Opslaan» düymələri görünür. Toxunulmadı.

Ekran: `N9-B6-01-middel-aanvraag-form-shared-registry.png`

### 8. B6 — PHI-li müalicədən sonra yığım (canlı test) **[Əminəm]**

**Raund 1 (Azərbaycan, PHI boş):** Affirm müalicəsi (25/09/2026) + eyni gün yığım `INV/2026/0002` → xəbərdarlıq yoxdur. Yığım formasının JS-ində (`CreateVracht.js`) PHI/müalicə kodu yoxdur.

**Raund 2 (Belçika, real PHI 42 gün, 2027 tarixli qum qutusu):**

| Addım | Nə edildi | Nəticə |
|---|---|---|
| 1 | Test süjeti `AZ-N9-BE-perceel` (Belçika) + becərmə `AZ-N9-BE-teelt` (Elstar, 135.5 ha) + anbar yeri `AZ-N9-BE-locatie` | yaradıldı |
| 2 | İcra olunmuş müalicə ID 7: **01/07/2027**, DELAN 70 WG 0.45 kq/ha (60.98 kq), `Aanleiding: Advies` | detalda dərhal **«EMOD Appel 13/08/2027 (Enkel deze behandeling)»** |
| 3 | Yığım `INV/2026/0003`: **20/07/2027** (müalicədən 19 gün sonra, EMOD-dan 24 gün əvvəl) | **xəbərdarlıqsız saxlandı** |
| 4 | Yığım kodunu aktivləşdirmək («Activeer codes») | **xəbərdarlıqsız** aktivləşdi |
| 5 | EMOD icmalı (2027) | «Elstar · pluk 1 · yığım 20/07–20/07/2027 · müalicə 01/07/2027 · EMOD 13/08/2027» — **heç bir rəng və ya işarə yoxdur** |
| 6 | «Behandelingen controleren», il 2027, 7 qayda + `Veiligheidstermijn` | gözlənilən yığım tarixi avtomatik **20/07/2027** (qeydə alınmış yığımdan); nəticə: **«Veiligheidstermijn incorrect»** |

**Yoxlama nəticəsinin formatı** — N6-dan bəri açıq qalan sual bununla bağlanır:
- Müalicə sətrində qırmızı düymə: «Veiligheidstermijn incorrect — Klik op de foutmelding voor meer info.»
- Detal pəncərəsi (NL): «Er is een foutmelding op teelt: 2.01 - AZ-N9-BE-teelt (Elstar)» · «Veiligheidstermijn incorrect» · «Datum incorrect».
- Meyar çipləri (yaşıl = keçdi, qırmızı = pozuntu):
  - keçdi: Start datum · Eind datum · Giftig voor bijen · Gevaarlijk voor bijen · `Waterwinningsgebied` · Actieve stof · Certificaten · Max hoeveelheid · Max toepassingen · Middel toelating;
  - pozuntu: **Veiligheidstermijn**.
- «Toelating ↔ Behandeling» müqayisəsi:
  - icazə: «Periode BBCH 57 – BBCH 77 · Dosering 0.771 kg/Ha · Interval 7 dagen»;
  - müalicə: «Datum 01/07 (BBCH 9)» — pozuntu; «Dosering 0.45 kg/Ha», «Interval», «Behandelingsschema» — keçdi.
- «Datum incorrect» fenoloji mərhələdən gəlir: müalicə BBCH 9-da yazılıb, icazə BBCH 57–77 üçündür.

**Nəticə:**
- Agromanager PHI pozuntusunu **aşkar edə bilir**, amma yalnız istifadəçi yoxlamanı əl ilə işə salanda və PHI qaydasını ayrıca seçəndə (default seçili deyil).
- Yığım yazılanda və kod aktivləşdiriləndə **heç bir yoxlama yoxdur**.
- Yoxlama gözlənilən yığım tarixinə qarşı aparılır; o tarix qeydə alınmış yığımdan avtomatik götürülür.

Ekranlar: `N9-B6-02…04` (raund 1), `N9-B6-05/06` (raund 1, pəncərə), `N9-B6-07-be-teelt-polygon.png`, `N9-B6-08-harvest-2027-within-phi-saved.png`, `N9-B6-09-controle-2027-expected-harvest-20-07.png`, `N9-B6-10-controle-result-veiligheidstermijn-incorrect.png`

### 9. B7 — «Ən erkən yığım tarixi» (`EMOD`) **[Əminəm]**

- **`EMOD` = `Eerst Mogelijke OogstDatum`.** Becərmə vərəqi: «Opgelet! De Eerst mogelijke oogstdatum is …». Help-center: «EMOD: de eerst mogelijke oogstdatum na de behandeling.»
- **Hesablanma (canlı sübut):** 01/07/2027 + 42 gün PHI = 12/08; EMOD **13/08/2027** göstərildi. Yəni EMOD = müalicə günü + PHI + 1 gün (ilk icazəli gün). Help-center: «Agromanager bepaalt welke behandeling wordt getoond op basis van de veiligheidstermijn van de gebruikte producten…» — ən uzun PHI-li müalicə həlledicidir.
- **Help-center-lə fərq:** sənəd «De EMOD wordt pas weergegeven nadat de bijbehorende behandeling gecontroleerd is» deyir. Canlı testdə EMOD müalicə detalında, becərmə vərəqində və icmalda **yoxlamadan əvvəl** göründü.
- **Harada görünür:**
  1. müalicə detalında bitki üzrə («Enkel deze behandeling» qeydi ilə);
  2. becərmə vərəqində: «Opgelet! De Eerst mogelijke oogstdatum is 13/08/2027»; PHI boş olanda «onbekend»;
  3. **EMOD icmalında** (`/Spraybook/Report/IndexEmodReportV2`): Status | Variëteit | Teelt | Pluk | Oogst gestart | Oogst geëindigd | Behandelingsdatum | EMOD | Behandeling.
- **Dövr filtri:** becərmə vərəqi və icmal modulun dövr filtrinə (cookie) tabedir. 2026 filtri ilə 2027 EMOD-u «onbekend» göründü.
- **Yalnız aktiv kodlar sayılır [Əminəm]:** aktivləşdirmədən əvvəl yığım icmalda görünmürdü, aktivləşdirəndən sonra «Oogst gestart 20/07/2027» sətri çıxdı.
- Becərmə vərəqində **aktiv maddə cəmi** də hesablanır: dithianon 0.32 kq/ha, cəmi 42.68 kq.

Ekranlar: `N9-B7-01-emod-overview.png` (raund 1), `N9-B7-02-treatment-emod-13-08-2027.png`, `N9-B7-03-emod-2027-before-activation.png`, `N9-B7-04-emod-2027-harvest-before-emod-no-flag.png`, `N9-B7-05-teeltfiche-emod-13-08-2027-irrigatie-ja.png`

---

## C. SUVARMA VƏ SU MƏNBƏLƏRİ

### 10. C8 — Suvarma modulu / qeyd forması: **YOXDUR** **[Əminəm]**

- 16 səhifədə açar söz taraması aparıldı: `beregen, irrigat, bevloei, watergift, druppel, waterbron, waterput, watermeter, vergunning, watertype, waterverbruik, pomp, vijver, bassin, reservoir, m3, neerslag, bodemvocht, sensor, weerstation, meteo, temperatuur`. Uyğunluq yalnız becərmə formasındakı bayraqlarda çıxdı. N-fert-in (27.08) nəticəsi dəyişməyib.
- Help-center-də «beregening» və «irrigatie» axtarışı 0 nəticə verdi. Mağazada suvarma, sayğac və ya torpaq nəmliyi məhsulu yoxdur.
- **Suvarma yalnız sertifikasiya tələbi kimi var — GlobalG.A.P. IFA «Plantaardige Productie», `CB05 WATERBEHEER`, 12 nəzarət nöqtəsi:**

| Kod | Səviyyə | Tələb (xülasə, NL mənbədən) |
|---|---|---|
| CB050101 | MINOR | Bitkinin su ehtiyacı data ilə hesablanır (yağış ölçən, tensiometr, watermark sensor, IRRY modeli) |
| CB050201 | MAJOR | Su üçün risk qiymətləndirməsi (mənbə, paylama, istifadə), illik təsdiq |
| CB050202 | MAJOR | **Su idarəetmə planı:** mənbələrin, quyuların, şlüzlərin, **rezervuarların**, klapanların xəritə/foto/eskizlə yeri; baxım; işçi təlimi |
| **CB050203** | MINOR | **Suvarma/fertiqasiya qeydləri: tarix, dövrün müddəti, faktiki/təxmini axın sürəti, həcm (sayğac və ya suvarma vahidi üzrə, aylıq), illik cəm; taymer saatı ilə də olar** |
| CB050301 | MAJOR | Təmizlənməmiş çirkab su istifadə olunmur; təmizlənmiş su WHO normasına uyğundur |
| CB050302–05 | MINOR | Su keyfiyyəti risk qiymətləndirməsi, analiz tezliyi, ISO 17025 laboratoriya, düzəldici tədbirlər |
| CB050401 | MINOR | **Su götürmə, saxlama və istifadə üçün etibarlı icazələr** |
| CB050402 | MAJOR | İcazədə limit varsa, qeydlər limitə əməl olunduğunu sübut edir |
| CB050501 | TÖVSİYƏ | **Su saxlama qurğuları** baxımlı və qorunur |

- Hər bəndin forması: `ANTWOORD Ja/Nee` · `Bewijsstukken Upload` · izah (250 simvol) · «Het antwoord is 364 dagen geldig» · Tarixçə / Fayllar / Audit.
- **CB050203 şablonu (2-ci raundda açıldı) [Əminəm]:** «Fruitconsult GG V5.2 — Registratieformulier vochtspanning + waterverbruik» (versie 1, 01/01/2022), 2 səhifəlik kağız forma:
  - **1-ci səhifə** — «Irrigatie registratie»: fermerin adı, süjet kodu; torpaq nəmliyi gərginliyinin **həftəlik** müşahidəsi (həftə 14–41, 15 aprel – sentyabr sonu); ölçmə yeri.
  - **2-ci səhifə** — «Irrigatie gift»: hər həftə üçün yağış (gözlənilən / düşən, «1 mm is 10.000 l/ha»), yağış tipli suvarma, fertiqasiya (L/ağac və ya L/ha), **cəmi su L/ha**. Qeyd: «süjetlər yan-yanadırsa, yağışı əsas süjetdə yazmaq kifayətdir». Tarix + fermerin/rəhbərin imzası.
  - Deməli suvarma reyestri **Agromanager-dən kənarda, kağız/Excel-də** aparılır. Excel variantının yükləmə düyməsi bu tenant-da deaktivdir; PDF açıldı. Mətn: `subut/N9-C8-sablon-irrigatie-registratie.txt`.

Ekranlar: `N9-C8-01-cert-cb050203-irrigation-records.png`, `N9-C8-02-template-irrigatie-registratie-p1.png`, `N9-C8-03-template-irrigatie-registratie-p2.png`, `N9-C9-01-cert-cb050202-water-plan-sources.png`

### 11. C9 — Su mənbəyi obyekti: **YOXDUR** **[Əminəm]**

- Həcm, səviyyə ölçümü, sayğac göstəricisi, icazə nömrəsi üçün sahə yoxdur.
- Yaxın izlər:
  - süjetdə `HasWaterExtractionArea` (su mühafizə zonası). Yeni süjetdə default **Ja** gəlir və yoxlamada `Waterwinningsgebied` meyarına gedir;
  - becərmədə `Waterweg aanwezig?` (drift buferi);
  - `Watertype` siyahısı: icazəsi 6 modulda var, amma səhifə bütün modullarda server xətası verir («Het spijt ons») — məzmunu **TAPILMADI**.
- Su mənbəyi yalnız CB050202 (planda xəritə/eskiz) və CB050401 (icazə sənədi) bəndlərində **sübut faylı** kimi keçir.

### 12. C10 — Su sərfi hesabatı: **YOXDUR** **[Əminəm]**

- Spuitschrift hesabatları: Perceel Overzicht · Behandelingen · Financieel overzicht · Financiele voorraad · Planet Proof · Verbruik · Teelt Fiscaal · Teelt Werkfiche · EMOD. Heç birində su yoxdur.
- «Spuitschrift: Behandelingen» (Excel) canlı yaradılıb oxundu: Crop | Variety | Date | Cultivation | Net/Gross area | Spray factor | Surface type | Treatment type | Treated area | Reason | Authorization numbers | Products | Active Ingredients | Dos./ha | Total applied | Unit. **Su yoxdur**, `Aanleiding` (Advies) da yoxdur. Sübut: `subut/N9-C10-behandelingen-rapport-2026-sutunlar.txt`.

### 13. C11 — Fertiqasiya suyu ↔ suvarma: **bağlantı YOXDUR** **[Əminəm]**

- `Fertigatie` müalicə növüdür (ID 5), forması digər növlərlə eynidir (N-fert). Su yalnız maşın sətrində (`WaterPerArea`) və ya maşınsız blokda (`ExecutionWithoutMachine.WaterPerHa`) yazılır.
- Maşınsız müalicədə su sahəsi gizlidir və yazılan dəyər **saxlanmır** (§4). Hər iki raundda icra olunmuş müalicələrin hamısı «Totale hoeveelheid water 0 l» göstərdi.
- Bağlanacaq suvarma qeydi yoxdur; fertiqasiya suyu yalnız kağız formada (§10) «Fertigatie L/ağac və ya L/ha» sütununda yazılır.

### 14. C12 — «Suvarma mövcuddur» atributu **[Əminəm — müşahidə]**

- Yeni becərmə yaradılanda `Irrigatie aanwezig?` (damcı) və `Beregening aanwezig?` (yağış tipli) **məcburidir**. Onlarla birlikdə `Waterweg`, `Windscherm`, `Hagelnetten` da məcburidir; boş qalanda: «Niet alle velden hebben een geldige waarde».
- Saxlama forması: ümumi meyar mexanizmi (`GeneralCriteria[i]`, `TeeltCriteriaID` 1 və 2).
- **Test (2-ci raund):** test becərməsində hər ikisi «Ja» edildi. Nəticə:
  - becərmə vərəqində «Bereging aanwezig Ja / Irrigatie aanwezig Ja» görünür (Hollandca mətndə «Bereging» yazım xətası var);
  - **yoxlama meyarlarında yoxdur.** Nəticə pəncərəsindəki 11 meyarın heç biri suvarma deyil; su ilə bağlı yeganə meyar `Waterwinningsgebied`-dir;
  - hesabatlarda, EMOD-da və dozada heç nə dəyişmədi;
  - ortaq reyestrin 27 şərtindən (`Randvoorwaarde`) heç biri suvarmaya bağlı deyil;
  - help-center-də izahı yoxdur: «aanwezig» axtarışı 14 nəticə verdi, heç biri bu bayraqlardan danışmır.
- Nəticə: bayraqlar məcburi toplanır, amma görünən heç bir funksiyaya təsir etmir. Gizli server istifadəsi (məsələn, Mestbank ixracı) istisna edilmir **[Ehtimal]**.

Ekranlar: `N9-C12-01-be-teelt-create-irrigation-required.png`, `N9-B7-05-teeltfiche-emod-13-08-2027-irrigatie-ja.png`

---

## D. HAVA VƏ RİSK

### 15. D13 — Hava məlumatı **[Əminəm]**

- İcra detalında blok AJAX ilə gəlir (`/Spraybook/Behandeling/WeatherDetails/{id}`): «WEERSOMSTANDIGHEDEN (12h 's middags)» — Station | Weertype | Temperatuur (°C) | Neerslag (mm) | Windrichting | Windsnelheid (m/s). Stansiya «Tests (1429)», dəyərlər boşdur.
- Müalicə formasının öz çağırışı: `GET /Spraybook/Behandeling/GetWeatherData?Date=…` → `{"weerFound":false,"weerSummary":""}` (25/09/2026 və 14/08/2026 üçün yoxlandı).
- **Vaxt:** günün saat 12:00 vəziyyəti, müalicənin saatı yox. Help-center: «De weergegevens worden elke dag om 12 uur opgehaald.»
- **Mənbə:** AWS platforması (`apps.agromanager.eu` → «AWS — Not connected»; sətirdə yalnız status var, detal yoxdur). Web: fiziki stansiya (Sencrop, Wolky Tolky; Davis helpdesk ilə) və ya virtual OpenWeather stansiyası. Data geriyə doğru yazılmır.
- Planlaşdırma formasında hava yoxdur; hava yalnız icrada yazılır.
- **Risk modelləri: YOXDUR.** «Model» yalnız səbəb etiketidir. RIMpro Agromanager-i hava mənbəyi kimi qəbul edir, geri axın yoxdur (web).
- `apps.agromanager.eu`-dakı 19 tətbiqin hamısı «Not connected»-dir: AWS, De Fruitregistratiewijzer (CAF), pcfruit, Aurea Imaging, Vivid Machines və s.

Ekran: `N9-D13-01-apps-platform-aws-not-connected.png`

---

## 16. agri üçün nəticə **[Subyektiv]**

Tamamlanma şərtləri (Göllər + Aqronom, 24.09) baxımından.

**Göllər — qəbul meyarları üçün hazır qaralama (GlobalG.A.P. CB05 + Fruitconsult forması):**
1. **Mənbə reyestri:** növ (göl, quyu, kanal), yer (xəritə/eskiz), icazə №, icazə limiti (CB050202, CB050401–02).
2. **Saxlama qurğusu (göl):** həcm, baxım, qoruma (CB050501).
3. **Suvarma qeydi:** tarix, müddət, axın sürəti, həcm — sayğacla və ya **saat × debit** ilə; **həftəlik/aylıq və illik cəm, L/ha** (CB050203). Fruitconsult forması həftəlikdir, yağışı (gözlənilən/düşən) və fertiqasiyanı eyni cədvəldə saxlayır, «1 mm = 10 000 L/ha» çevrilməsi verir.
4. **Su analizləri:** tarix, laboratoriya, nəticə (CB0503).
5. İstəyə bağlı: torpaq nəmliyi ölçümü (həftəlik, ölçmə yeri) — CB050101 və formanın 1-ci səhifəsi.

Agromanager bunu kağız/Excel + «Ja/Nee» ilə həll edir. agri-də suvarma iş qeydindən həcm və cəm **avtomatik** törəsə, yoxlama üçün sübutu sistem özü verər. Bu, fərqləndiricidir.

**Aqronom:**
1. agri-nin «tövsiyə → iş qeydinə çevir → Görülüb» zənciri Agromanager-dən **irəlidədir**. Tam forma üçün 3 boşluq qalır:
   - **(a)** strukturlu tövsiyə: preparat, doza, hədəf, kvartal, son tarix, imza — CDPR standartı;
   - **(b)** plan↔fakt fərqini göstərmək. Agromanager planı silir; agri tövsiyədəki dozanı iş qeydindəki faktla yan-yana göstərə bilər;
   - **(c)** müşahidə → tövsiyə bağlantısı.
2. **PHI:** Agromanager EMOD-u düzgün hesablayır, amma yığımı **dayandırmır və xəbərdar etmir**. Yalnız əl ilə yoxlamada görünür, icmalda isə işarəsiz qalır. agri-də PHI pəncərələri Xəbərdarlıqlar tabındadır. Növbəti addım — **yığım qeydi yazılanda amber xəbərdarlıq**: «bu kvartalda ən erkən yığım X tarixidir (preparat Y, PHI Z gün)». Hesablama qaydası Agromanager ilə eyni ola bilər: son müalicə + PHI + 1 gün, ən uzun PHI həlledicidir. Blok yox, amber — agri-nin dizayn dili.
3. **PHI datası:** Agromanager-də PHI ortaq reyestrdən gəlir və Azərbaycan üçün boşdur. agri-də preparat kataloqunda əl ilə doldurulan PHI (artıq R-36 doza modelinin yanında) düzgün yoldur.
4. **Hava:** v1-də lazım deyil. v2-də çiləmə anının külək sürəti (drift) əl sahəsi kimi kifayətdir.
5. **Məsləhətçi girişi:** Agromanager-də məsləhətçi fermerin mühitinə girir; agri-də «Aqronom» rolu eyni modeldir. Çox-təsərrüfatlı məsləhətçi görünüşü rəqibdə də yoxdur.

---

## 17. Açıq qalanlar (səbəbi ilə)

| Nə | Niyə açıq qaldı | Necə bağlanar |
|---|---|---|
| `Adviseur` rolu ilə canlı giriş (dəqiq ekran siyahısı) | 2-ci raundda test istifadəçisi yaratmaq istədim; icazə qatı rədd etdi. İstifadəçi yaratmaq SSO-da qlobal hesab açır və e-poçt göndərir | Sahib öz nəzarətində olan e-poçtla `Adviseur` istifadəçisi yaradıb girişi yoxlaya bilər, və ya bu addım üçün icazə verər |
| «Planning: Controleren» + teelt manager axını | Tenant ayarını dəyişmək icazə qatı tərəfindən rədd edildi. Ayar dəyişməyib (`Nee`, yoxlanıb) | Sahib ayarı müvəqqəti «Ja» etsin, və ya bu dəyişiklik üçün icazə versin |
| «Teelt manager»in təyin yeri | Ayar `Nee` olduğu üçün UI-da görünmür | Yuxarıdakı ilə birlikdə |
| `Watertype` siyahısı | Səhifə bütün modullarda server xətası verir | Agromanager dəstəyi |

Bunlardan başqa tapşırığın bütün 13 sualı canlı test və ya sənədlə cavablanıb.

---

## 18. Fikrimi dəyişdirən tapıntılar və əvvəlki hesabatlara düzəlişlər

1. **N5 və N7-nin «müalicə tam silinir» nəticəsi SƏHV idi.** `Edit/{id}` yolu N5-in (ID 2, 3), N7-nin (ID 4) və N9-un (ID 5, 6, 7) silinmiş müalicələrini məzmunu ilə açır. Müalicə, becərmə, süjet, yığım, kod, faktura, hesabat, işçi, müşahidə — hamısı **soft-delete**-dir. **[Əminəm]**
2. **N6-nın «Yoxlayın nəticə formatı çıxarılmadı» boşluğu bağlandı.** Format §8-dədir: meyar çipləri (keçdi / pozuntu) + «Toelating ↔ Behandeling» müqayisəsi. **[Əminəm]**
3. **Help-center «EMOD yalnız yoxlamadan sonra» deyir, canlı sistem isə EMOD-u yoxlamadan əvvəl göstərir.** **[Əminəm]**
4. **Planlı sərf keşi köhnə qalır.** Plan icraya çevrilib silinəndən sonra anbar hələ −29 206.5 kq planlı sərf göstərirdi; yalnız «Herbereken voorraad» düzəltdi (N8-dəki keş qüsurunun ikinci halı). **[Əminəm]**
5. **Agromanager-də `Adviseur` rolu var** — veb araşdırmasının əksinə. **[Əminəm]**
6. **Plan → icra yolu 27.08-dən dəyişib:** tək icra artıq tam redaktə formasıdır; faktı dəyişmək olur, izi qalmır. **[Əminəm]**
7. **«Maşınsız müalicə» quşu:** N-fert-də yeni formada default «işarəli», N7-də və bu gün plan və icra formalarında «boş». **[Əminəm]**
8. **Preparat siyahısı ölkəyə görə anbar yerindən süzülür**, preparatın default dozası isə son istifadə olunan dozadır — N5-in «doza kataloqdan avtomatik gəlir» ifadəsi dəqiqləşdi. **[Əminəm]**
9. **Yığım kodunun ili** (`INV/2026/0003`) yığım tarixindən yox, qeydin yaradılma ilindən gəlir: 2027 tarixli yığım «2026» nömrəsi aldı. **[Əminəm]**

---

## 19. Tapılmayanlar / çıxarılmayanlar

| Nə | Səbəb |
|---|---|
| `Adviseur`-un dəqiq ekran siyahısı | §17 |
| «Teelt manager» və `Goedkeuren` UI-ı | §17; endpoint var, ekran yoxdur |
| `Watertype` siyahısının məzmunu | Server xətası |
| Suvarma şablonunun Excel variantı | Yükləmə düyməsi deaktivdir (PDF variantı oxundu) |
| Hava dəyərləri | AWS qoşulmayıb; API `weerFound:false` qaytarır |
| Xəstəlik/şaxta modeli | Yoxdur (canlı + web) |
| Planın işçiyə/tətbiqə göndərilməsi | Yoxdur (canlı + web) |
| Yığımda PHI yoxlaması | Yoxdur (real PHI ilə canlı sınandı) |

---

## 20. Təmizlik və qalıq

**Raund 1:**

| Obyekt | ID | Nəticə |
|---|---|---|
| Planlı müalicə `AZ-N9-plan` | 5 | İcraya çevrilərkən siyahıdan getdi. **Soft:** `Edit/5` açılır |
| İcra olunmuş müalicə `AZ-N9-fakt` | 6 | Silindi. **Soft:** `Edit/6` açılır |
| Yığım `INV/2026/0002` | 2 | «Onbestaand» ilə silindi. **Soft:** `DetailsOngesorteerd/2`, kod `Ongesorteerd/Details/11` |
| Hesabat sənədi «Spuitschrift: Behandelingen» | 21 | Siyahıdan silindi. **Soft:** `Download/21` blob-u verir |
| Planlı sərf keşi (−29 206.5 kq) | — | «Herbereken voorraad» ilə təmizləndi |

**Raund 2:**

| Obyekt | ID | Nəticə |
|---|---|---|
| Yığım `INV/2026/0003` (aktiv kodla) | 3 | «Onbestaand» ilə silindi; meyvə anbarı siyahılarında kod yoxdur. **Soft:** `DetailsOngesorteerd/3`, kod `Ongesorteerd/Details/12` |
| İcra olunmuş müalicə `AZ-N9-PHI` | 7 | Silindi. **Soft:** `Edit/7` |
| Becərmə `AZ-N9-BE-teelt` | 4 | «Onbestaand» ilə silindi. **Soft:** `Teelt/Details/4`, `Edit/4` |
| Süjet `AZ-N9-BE-perceel` | 3 | Silindi (xəbərdarlıq: «əlaqəli becərmələr də silinir, geri qaytarılmır»). **Soft:** `Perceel/Details/3`, `Edit/3` |
| **Anbar yeri `AZ-N9-BE-locatie`** | 3 | **SİLİNMƏDİ.** UI-da silmə yolu yoxdur (detalda yalnız «Bewerken», formada deaktiv sahəsi yoxdur). Təxmini endpoint-lər çağırılmadı. Anbarı boşdur |
| **Ölkə siyahısında «België»** | — | **QALIB.** Belçika anbar yeri yaradılanda `/Spraybook/Middel` siyahısına avtomatik düşüb; silmə düyməsi yoxdur. Anbar yeri qaldığı üçün qalır **[Ehtimal]** |
| Belçika anbar yerinin qalığı | — | «Herbereken voorraad» → boş; «Tests» anbarı dəyişməyib (−1.75 kq) |
| Spraybook dövr filtri (cookie) | — | 2027 → yenidən 2026 |
| Weglot dili (brauzerdə müvəqqəti `nl`) | — | `az`-a qaytarıldı |

- **Son yoxlama:** süjet, becərmə, icra/planlı müalicə, yığım, preparat və EMOD siyahılarında «AZ-N9» sayı = 0. Anbar yerləri siyahısında = 2 (silinməyən anbar yerinin adı və ünvanı).
- **Yaradılmayanlar:** istifadəçi, kontakt, paylaşma qaydası, maşın, fenologiya, müşahidə.
- **Basılmayanlar:** `Voltooien`, faktura əməliyyatları, ortaq reyestr düymələri, «Middel aanvragen», AWS qoşulması, 2026 ili üçün yoxlama (14.08 qeydinə toxunardı).
- **Toxunulmayanlar:** 14.08 qeydləri, N7/N8 qalığı, sahibin «AZ Alma 1» becərməsi və süjeti, tenant ayarları (yoxlanıb).
- **Heç nə Exact Online-a getmədi, heç bir e-poçt göndərilmədi.**

---

## 21. Ekran indeksi

| Fayl | Nə göstərir |
|---|---|
| `N9-A1-01-user-create-roles-adviseur.png` | 7 rol, `Adviseur` izahı |
| `N9-A3-01-planned-treatment-form-advies.png` | Planlı müalicə, səbəb «Məsləhət» |
| `N9-A3-02-planned-details-gepland.png` | Plan detalı, «Behandeling is uitgevoerd» |
| `N9-A3-03-planning-list.png` | Planlaşdırma siyahısı |
| `N9-A3-04-executed-form-from-plan-fact-changed.png` | Plandan açılan icra forması, 20/ha |
| `N9-A3-05-executed-details-no-plan-link-water-0.png` | İcra: plana istinad yoxdur, su 0 l |
| `N9-A5-01-delen-sharing-rules.png` | Paylaşma qaydaları |
| `N9-A5-02-apps-databases-one-login-many-environments.png` | Bir SSO → mühitlər |
| `N9-B6-01-middel-aanvraag-form-shared-registry.png` | Preparat sorğusu (PHI sahəsi yoxdur) |
| `N9-B6-02/03-harvest-…png` | Yığım sehrbazı |
| `N9-B6-04-harvest-saved-no-phi-warning.png` | Raund 1: yığım xəbərdarlıqsız |
| `N9-B6-05/06-controle-…png` | Raund 1: yoxlama pəncərəsi, gözlənilən yığım tarixi |
| `N9-B6-07-be-teelt-polygon.png` | Test becərməsinin poliqonu |
| `N9-B6-08-harvest-2027-within-phi-saved.png` | Raund 2: PHI daxilində yığım saxlandı |
| `N9-B6-09-controle-2027-expected-harvest-20-07.png` | Yoxlama: gözlənilən tarix 20/07/2027 |
| `N9-B6-10-controle-result-veiligheidstermijn-incorrect.png` | **Yoxlama nəticəsi**: PHI pozuntusu, «Toelating ↔ Behandeling» |
| `N9-B7-01-emod-overview.png` | Raund 1: EMOD icmalı (2026) |
| `N9-B7-02-treatment-emod-13-08-2027.png` | Müalicə detalı: EMOD 13/08/2027 |
| `N9-B7-03-emod-2027-before-activation.png` | EMOD icmalı, kod aktivləşdirilməmiş |
| `N9-B7-04-emod-2027-harvest-before-emod-no-flag.png` | Yığım 20/07 ↔ EMOD 13/08 — işarəsiz |
| `N9-B7-05-teeltfiche-emod-13-08-2027-irrigatie-ja.png` | Becərmə vərəqi: EMOD 13/08/2027, suvarma «Ja», aktiv maddə cəmi |
| `N9-C8-01-cert-cb050203-irrigation-records.png` | CB050203 — suvarma qeydləri tələbi |
| `N9-C8-02/03-template-irrigatie-registratie-p1/p2.png` | Fruitconsult suvarma forması, 2 səhifə |
| `N9-C9-01-cert-cb050202-water-plan-sources.png` | CB050202 — su idarəetmə planı |
| `N9-C12-01-be-teelt-create-irrigation-required.png` | Becərmə forması: suvarma bayraqları məcburi |
| `N9-D13-01-apps-platform-aws-not-connected.png` | AWS «Not connected» |

---

## 22. Metod

- **Raund 1:** modul xəritəsi → rollar → paylaşma → plan → icra → yığım → yoxlama pəncərəsi → EMOD → suvarma taraması → sertifikasiya → hesabatlar → hava → tətbiq platforması → təmizlik.
- **Raund 2 (qum qutusu):** bütün qeydlər 2027 tarixli yazıldı ki, 2027 yoxlaması 14.08.2026 qeydinə toxunmasın. Real PHI üçün Belçika preparatı istifadə olundu. Bunun üçün test süjeti, becərmə və anbar yeri yaradıldı; ortaq reyestrə heç nə yazılmadı. İki addım icazə qatı tərəfindən rədd edildi (§17) və təkrarlanmadı.
- **Hollandca mətn:** etiketlər `fetch` + `DOMParser` ilə xam HTML-dən oxundu. Pəncərələrdə müvəqqəti `Weglot.switchTo('nl')` işlədildi və geri qaytarıldı.
- **Fayllar:** Playwright runner diskə yaza bilmir. Excel hesabatı brauzerdə açıldı (zip + `DecompressionStream`). PDF şablonu boş tabda pdf.js (jsdelivr CDN) ilə oxunub şəkilə çevrildi.
- **Web:** ayrıca agent help-center-i (Zendesk API ilə), mağazanı, YouTube RSS-i və mətbuatı oxudu. İki axtarış-motoru iddiası mənbə ilə təkzib olundu. Tam nəticə: `xam/web-agromanager-docs.md`.
- Xam canlı qeydlər (ingiliscə): `xam/canli-qeydler.md`. Tenant ayarlarının 2-ci raunddan əvvəlki surəti: `xam/spraybook-ayarlar-surəti-round2.json` (ayar dəyişmədiyi üçün istifadə olunmadı).
