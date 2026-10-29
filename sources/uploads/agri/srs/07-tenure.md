---
title: "SRS §07 — Torpaq tenure (mülkiyyət / icarə / pai)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, tenure, lease, land]
---

# §07 — Torpaq tenure (mülkiyyət / icarə / pai)

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.04-tenure]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Mənbə: [[srs/01-domain-model]] §2 **KvartalMeta** (kanonik sahə siyahısı; `leaseEnd` dedup-u bu bölmə ilə sinxronlaşdırılıb) + owner qərarları (2026-07-04: *tenure = hər ikisi — mülkiyyət əsas, icarə mümkün*; **pai = yalnız etiket**) + prototip lease card / wizard step-1 (`modules/Orchards and Land.md`) + SoftFarm Cadastre rəqib-dəlili ([[concepts/land-hierarchy]]). Maliyyə axını → [[srs/04-finance-maya]]; RBAC → [[srs/02-roles-rbac]]; audit/dəyişməzlik → [[srs/01-domain-model]] §4.

## 1. Qranulyarlıq: tenure per-KVARTAL
- Tenure məlumatı **KvartalMeta**-da saxlanılır — **bir per Kvartal** ([[srs/01-domain-model]] §2; kanonik model `baseKvartals`, §00 session qərarı). Kvartal həm əməliyyat, həm tenure vahididir.
- **Parcel / kadastr səviyyəsi MVP-də YOXDUR.** SoftFarm ayrıca parcel+kadastr qatı işlədir ([[concepts/land-hierarchy]] Cadastre); agri-də bu qat şüurlu şəkildə kənarda — bir müqavilənin bir neçə kvartalı örtməsi §7-də inline həll olunur.
- **4 tenure tipi:** `Mülkiyyət` (default) · `İcarə` · `İcarə(pai)` · `Subicarə`.
- **Mülkiyyət** seçiləndə bütün lease sahələri — sahə-sahə: **`owner`, `leaseFee`, `leasePay`, `Müqavilə№`, `başlama`, `bitmə`** — **boş və UI-da gizli** ([[srs/01-domain-model]] §2); Mülkiyyət-də `owner = NULL` (org özü implicit sahibdir — prototip demo-dakı "AgroŞəfa MMC" dəyəri legacy-dir, kanonik davranış NULL). Serverdə Mülkiyyət + bu sahələrdən hər hansı birinin dolu olması **rədd edilir** (validation).

## 2. KvartalMeta — tenure/lease sahələri (kanonik)
| Sahə | Tip/Format | Qeyd |
|---|---|---|
| `tenure` | enum (4 dəyər) | məcburi; default `Mülkiyyət` |
| `owner` (torpaq sahibi) | **party FK** | İcarə/İcarə(pai)/Subicarə-də **məcburi**, Mülkiyyət-də NULL; bax §3 |
| `leaseFee` | **₼/ha/il, bigint qəpik** | İcarə/Subicarə-də tövsiyə; İcarə(pai)-də gizli (§5); `≥ 0` (server) |
| `leasePay` | enum `İllik`/`Rüblük` | ödəniş cədvəli; bax §4 |
| `Müqavilə№` | mətn, opsional | inline saxlanılır; çox-kvartal qruplaşdırma açarı (§7) |
| `başlama` / `bitmə` | tarix, opsional | müqavilə dövrü; **`başlama ≤ bitmə` (server)**; banner `bitmə` üzərində işləyir (§8) |
| `suvarma`, `waterSrc?` | — | tenure-dan asılı deyil, həmişə görünür (§01 §2) |

- **`leaseEnd` ≡ `bitmə`:** dublikat §00 merge qərarından yaranıb — yeni wizard-ın `leaseEnd`-i (prototip step-1 "Müqavilə bitir" sahəsi, `baseKvartalMeta`) ilə köhnə demo lease card-dan merge olunan `bitmə` (§00: "Müqavilə№/tarixlər köhnədən merge") **eyni məlumatdır**. Kanonik sxemdə **tək sahə `bitmə`** saxlanılır (başlama/bitmə cütü simmetrik qalır), ayrıca `leaseEnd` sütunu YARADILMIR; §01 §2 siyahısı buna uyğun yenilənib (`bitmə?(≡leaseEnd)`).
- Pul = bigint qəpik, float qadağan ([[srs/01-domain-model]] §4).

## 3. Torpaq sahibi (owner) = party
- `owner` sərbəst mətn DEYİL — **party referansıdır** (event-spine `party(type+id)` ilə eyni registry, [[srs/04-finance-maya]] §3). Səbəb: icarə ödənişləri, verəcək və avans sətirlərinin hamısı **eyni partiyaya** bağlanmalıdır ki, "bu torpaq sahibinə nə ödəmişik / nə borcumuz var" dərhal görünsün.
- Reyestrdə torpaq sahibi kontragent kimi saxlanılır (təchizatçı ilə eyni mexanizm; SoftFarm-dakı `landlords` namizədi ilə üst-üstə düşür — [[concepts/land-hierarchy]]). Ayrıca "Torpaq sahibləri" tabı vs mövcud kontragent siyahısında tip nişanı → UI qərarı, §03.
- **KİLİDLİ (owner 2026-07-04): bir kvartal = bir owner FK — tək nümayəndə/əsas şəxs** (pai-də də). Çox-sahibli reallıq (10-15 pai sahibi) qeyd mətnində saxlanılır; **M:N (kvartal↔party + pay faizləri) pai maliyyə modeli ilə birlikdə gələcəkdə** — genişlənmə nöqtəsi enum + party registry-dir, indi əlavə cədvəl YOX (YAGNI).
- Fiz/hüquqi şəxs ayrımı, sənəd/skan əlavələri (SoftFarm-da var) MVP-də YOX → ⏳.

## 4. İcarə haqqının maliyyə axını (İcarə və Subicarə)
- **Təsnifat:** icarə haqqı illik təkrarlanan xərcdir → **Məsrəf** ([[srs/04-finance-maya]] §1) → **mayaya GİRİR**.
- **Hədəfləmə:** KvartalMeta kvartala bağlı olduğundan icarə Məsrəfi **kvartal-hədəflidir** — yalnız o kvartaldan yığılan sortlara **çəki payı** ilə paylanır ([[srs/04-finance-maya]] §2). Bağ-səviyyə overhead deyil.
- **Xərc qeydinin pay rejimi (material alışı analoqu, §04 §6):** icarə Məsrəf event-i (kateqoriya = **"İcarə haqqı"**, party = owner, hədəf = kvartal) üç rejimdən birində yazılır — **Nağd/Köçürmə** = kassa-çıxış (Nağd → bağın nağd kassası, Köçürmə → org bank, §04 §4; hesab-səviyyə hard-cap tətbiq olunur); **Veriləcək** = verəcək sətri (kassa toxunulmur); partiyada açıq avans varsa qeyd **əvvəlcə avansa offset** olunur (kassa toxunulmur).
- **Məbləğ:** default təklif = `leaseFee × kvartalın derived sahəsi (ha)`, **yaxın qəpiyə yuvarlaq (half-up)** — derived ha kəsr olduğundan hasil qeyri-tam qəpik verə bilər; həm də müqavilədəki rəqəmlə üst-üstə düşməyə bilər (SoftFarm: *kadastr sahəsi ≠ faktiki sahə* — [[concepts/land-hierarchy]]); məbləğ **redaktə olunandır**, müqavilə-sahəsi override sahəsi → ⏳.
- **Prorasiya YOXDUR (MVP):** mid-season başlayan/bitən müqavilədə də default = tam illik məbləğ; sistem gün-əsaslı bölmür — sahibkar redaktə olunan məbləğlə faktiki dəyəri özü yazır (Q8 HƏLL: sezon sərhədi dəyişsə maya avto-retroaktiv yenilənir — [[srs/04-finance-maya]] §2).
- **leasePay cədvəli:** `İllik` = ildə 1 ödəniş; `Rüblük` = 4 ödəniş (illik məbləğ ÷ 4, **qəpik-dəqiq**: qalıq sonuncu rübə — §04 §6 bölgü prinsipi). **Anker = `başlama` tarixi** (müqavilə ildönümü): rüblər `başlama`-dan 3-aylıq addımlarla sayılır; `başlama` boşdursa cədvəl göstərilmir. MVP-də sistem ödənişi **avtomatik generasiya ETMİR** və ödəniş vaxtını **İZLƏMİR** (nə due-date xəbərdarlığı, nə avto-verəcək) — cədvəl yalnız gözlənilən-xərc göstəricisidir; avto-generasiya + due-date xatırlatma → ⏳.
- **Ödənilməmiş icarə = verəcək:** verəcək sətri yalnız sahibkar xərc qeydini **Veriləcək** rejimində yazanda yaranır (sistem "vaxtı çatdı"nı özü aşkarlamır); təchizatçı-verəcək mexanizmi ilə **sətir-əsaslı** — "ödəniş ver" FIFO + aged payable eynilə işləyir ([[srs/04-finance-maya]] §5).
- **Önödəmə (illik icarəni qabaqcadan vermək):** §04 §5-in **avans sətir tipi** tətbiq olunur — owner-ə avans kassanı azaldır, **xərc deyil**, sonrakı icarə-Məsrəf qeydi həmin partiyanın avansına **offset** olunur. Qeyd: §04 §5 offset hədəfini "shipment/alış" kimi yazır — burada həmin mexanizm **party-yə bağlı xərc qeydinə şüurlu ümumiləşdirilir**; əlavə mexanizm YARADILMIR, eyni avans sətir tipidir (sadə saxlanılır).

## 5. İcarə(pai) — YALNIZ ETİKET (owner 2026-07-04)
- **MVP-də pai üçün heç bir maliyyə hesablanması YOXDUR.** `İcarə(pai)` tenure enum-unda **ayrı, qorunan dəyərdir** — məqsəd: bu kvartalların gələcəkdə seçilə bilməsi (etiket itmir).
- Sahibkar pai ödənişini **adi kvartal-hədəfli Məsrəf** kimi **əllə** yazır (§4 axını ilə eyni; kateqoriya "İcarə haqqı"). Sistem pai payını hesablamır, harvest-dən çıxmır, xatırlatmır.
- UI: İcarə(pai) seçiləndə `owner` **məcburi**, `Müqavilə№`/`başlama`/`bitmə` opsional (banner işləyir), **`leaseFee`/`leasePay` gizlidir** — pai ₼/ha/il modelinə uymur; yanlış-dəqiqlik təəssüratı yaradılmır. **Server:** tenure=İcarə(pai) + dolu `leaseFee`/`leasePay` **rədd edilir** — Mülkiyyət validasiyası (§1) ilə eyni prinsip: UI gizlətməsi bütövlük qaydasını əvəz etmir.
- **Genişlənmə yeri:** gələcək pai maliyyə modeli (`paiShare %`, pul/məhsul ödəniş növü, harvest-dən avto-çıxılma) üçün genişlənmə nöqtəsi = **enum dəyərinin özü**; MVP-də **nə rezerv DB sütunu, nə UI sahəsi** əlavə olunmur (YAGNI — [[decisions/0011-build-conventions]] karpathy). Detallar → ⏳.

## 6. Subicarə — semantika
- **İstiqamət: biz kirayəçiyik.** `Subicarə` = kvartalı torpağın mülkiyyətçisindən yox, **ilkin icarəçidən** icarələyirik. `owner` sahəsi = **bizə icarəyə verən qarşı tərəf** (ilkin icarəçi); əsl mülkiyyətçi məlumatı MVP-də saxlanmır (ödəniş münasibətimiz yalnız qarşı tərəflədir).
- Maliyyə axını **İcarə ilə tam eynidir** (§4) — fərq yalnız hüquqi etiket və hesabat filtrindədir.
- **Bizim icarəyə VERMƏYİMİZ** (agri istifadəçisi landlord kimi, SoftFarm "icarəyə verilmiş" hesabatı) **scope-dan kənardır** — gəlir tərəfi tələb edər, MVP-də yox → ⏳.

## 7. Bir müqavilə → bir neçə kvartal
- Real hal: 5 ha-lıq tək müqavilə 3 kvartalı örtür. **Kanonik qərar: `Müqavilə№` inline qalır** — hər kvartalın KvartalMeta-sında təkrarlanır; ayrıca `lease_contracts` entity MVP-də YOX (SoftFarm namizədi, → ⏳).
- **Qruplaşdırılmış görünüş:** lease registrində (§8) eyni `Müqavilə№` (boş olmayan) daşıyan kvartallar **bir müqavilə qrupu** kimi göstərilir: kvartal siyahısı, Σ derived sahə, Σ illik icarə, ən erkən `bitmə`.
- **Σ illik icarə qaydası:** Σ = **yuvarlaqlanmış per-kvartal dəyərlərin** (`leaseFee×ha`, half-up qəpik — §4) cəmi; `leaseFee` boş olan kvartal Σ-dan **çıxarılır** və qrup sətrində **"natamam"** nişanı göstərilir (boş=0 kimi cəmləmək yanlış-aşağı rəqəm verər).
- **LINT-uyğunsuzluq xəbərdarlığı:** eyni `Müqavilə№` qrupu daxilində `owner` və ya `bitmə` fərqlənirsə — **bloklamayan** xəbərdarlıq nişanı (inline dublikasiyasının qaçılmaz riski; düzəliş istifadəçidədir).

## 8. Xəbərdarlıq banneri & "İcarə bitir" hesabatı
- **Banner (kilidli, §01 §2):** `bitmə − bugün < 180 gün` → **sarı** xəbərdarlıq; `bitmə` keçmişdirsə → **qırmızı**. Göstərilmə yeri: kvartal detail panelindəki **lease card** (prototip) + Bağlar & Torpaq ağac/siyahısında nişan.
- **Lease register** (SoftFarm "icarə bitir" hesabatının qarşılığı — [[concepts/land-hierarchy]]): bütün qeyri-Mülkiyyət kvartalların read-only cədvəli — kvartal · tenure · owner · Müqavilə№ · leaseFee · başlama/bitmə · **qalan gün** · status. Default sıralama **bitmə artan** (ən təcili yuxarıda); **boş-`bitmə` sətirləri sonda**. Status dəyərləri: `aktiv` / `bitir (<180 gün)` / `keçmiş` / **`müqaviləsiz`** (tenure=İcarə/Subicarə, amma Müqavilə№ və ya bitmə boş — SoftFarm "müqaviləsiz" hesabat dəlili). İxrac var (§02 İ).
- **İcarə(pai) sətirləri:** `leaseFee` və "qalan gün"-dən başqa Σ sütunlarında `—` (§5 gizlilik qərarı ilə uyğun); status: `bitmə` doludursa adi `aktiv`/`bitir`/`keçmiş`; boşdursa **`—` (etiket)** — pai **`müqaviləsiz` SAYILMIR**, çünki müqavilə pai-də şüurlu opsionaldır (§5), `müqaviləsiz` isə müqaviləsi olmalı ikən boş olan İcarə/Subicarə üçündür.
- Xəritənin icarə-müddətinə görə rənglənməsi (SoftFarm GIS) → MVP-də GIS UI yoxdur ([[decisions/0010-spatial-postgis]]: substruktur indi, map sonra) → ⏳.

## 9. Müqavilə bitəndə / uzadılanda — tarixçə
- Uzatma/yeni müqavilə = **KvartalMeta redaktəsi** (yeni Müqavilə№/başlama/bitmə/leaseFee). **Heç nə silinmir** ([[srs/01-domain-model]] §4): hər redaktə **field-level diff** ilə audit jurnalına yazılır (prototip "Tarixçə (N)" toggle) — köhnə müqavilə məlumatı audit-dən tam bərpa oluna bilir. Ayrıca versiyalı `kvartal_meta_history` cədvəli MVP-də YOX — audit kifayətdir.
- **İcarə haqqı dəyişəndə** (pilləli/artan müqavilə, uzatmada yeni fee) = adi `leaseFee` redaktəsi — köhnə dəyər auditdə qalır; ödənişlər onsuz da əllə yazıldığından keçmiş event-lərə təsir yoxdur; register/gözlənilən-xərc həmişə cari `leaseFee`-ni göstərir. İl-üzrə fee cədvəli → gələcək `lease_contracts` qatı → ⏳.
- **Keçmiş dövrün maliyyəsi toxunulmazdır:** köhnə müqavilə dövründə yazılmış icarə-Məsrəf event-ləri dəyişməz qalır (event spine append-only, §04 §3); meta-redaktə keçmiş mayanı yenidən hesablamır.
- **Tenure keçidləri icazəlidir** (audit ilə): İcarə → Mülkiyyət (torpaq satın alındı — lease sahələri təmizlənir, köhnə dəyərlər auditdə; alış məbləği **Sərmayə**, miqdarsız "Yeni sərmayə" formu §04 §1 — **mayaya GİRMİR**); Mülkiyyət → İcarə (nadir, amma bloklanmır).

## 10. Kadastr nömrəsi — MVP-də YOX (⏳)
- SoftFarm kadastr nömrəsini parcel səviyyəsində saxlayır və Excel-dən toplu import edir ([[concepts/land-hierarchy]]); AZ hüquqi konteksti üçün namizəddir.
- **MVP-yə daxil edilmir**, səbəb: kadastr parseli ≠ kvartal (bir parsel bir neçə kvartalı örtə bilər) — nömrəni KvartalMeta-ya yazmaq onu **yanlış səviyyədə** saxlamaq olardı və §7-dəki inline-dublikasiya problemini ikiqat edərdi; parcel qatı isə MVP-dən kənardır (§1). Owner AZ tələbini təsdiqləsə, düzgün yer gələcək `lease_contracts`/parcel qatıdır → ⏳.

## 11. RBAC & universal qaydalar
- KvartalMeta = **Bağlar & Torpaq** modulunun bir hissəsi ([[srs/02-roles-rbac]] sətir 2): **Sahib/Menecer** O Y D L İ · **Mühasib** O İ · **Operator** O · **Baxış** O İ. Lease register hesabatı da bu modulun icazələri ilə gedir.
- Qeyd: Operator-un modulda O icazəsi lease card-dakı **maliyyə rəqəmini** (`leaseFee`) də görünən edir — Dashboard-dakı maliyyə-masking prinsipi (§02 qeyd \*) ilə uyğunsuzluq riski → ⏳ (owner qərarı).
- Universal: **heç nə silinmir**, status lifecycle, audit məcburi, balans saxlanmır — hamısı KvartalMeta və icarə event-lərinə eynilə şamildir ([[srs/01-domain-model]] §4).

## ⏳ Bu bölmədə açıq (registrdə)
~~Çox-sahibli kvartal~~ — **HƏLL (owner 2026-07-04): tək nümayəndə FK**, M:N pai maliyyəsi ilə deferred (§3) · icarə ödənişinin **avto-generasiyası + due-date xatırlatması** (leasePay cədvəlindən recurring event; MVP nə generasiya edir, nə vaxt izləyir) · **müqavilə sahəsi override** (leaseFee bazası: derived ha ≠ müqavilə ha) · **pai maliyyə modeli** (paiShare %, pul/məhsul növü, məhsulla in-kind ödənişin harvest/gəlir təsiri — etiket-dən tam modelə keçid) · **ayrıca `lease_contracts` entity** + il-üzrə fee cədvəli + sənəd/skan əlavələri + fiz/hüquqi şəxs ayrımı (SoftFarm namizədi) · **kadastr nömrəsi / parcel qatı** (AZ tələbi owner-dən) · **Operator üçün lease maliyyə sahələrinin maskalanması** (§02 uyğunluğu) · **xəritədə icarə-rənglənməsi** (GIS, post-MVP) · **icarəyə VERMƏ** (biz landlord kimi — gəlir tərəfi, scope-dan kənar).