---
title: "W4 — aylıq maaş + maya / mövsüm bağlama: owner sualları və plan qaralaması"
type: checklist
status: answered
updated: 2026-10-06
tags: [owner, qərar, cavab, mvp-2, w4, maaş, maya, sezon]
---

# W4 sualları — aylıq maaş (MW-) + maya / mövsüm bağlama (2026-10-06)

> **✅ Hamısı cavablandı 2026-10-06** → [[code-sessions/OWNER-QERARLAR-2]] §34 (Q1–Q4, Q6–Q13 = tövsiyə; **Q5 = c**).

> Mənbə: [[code-sessions/PLAN-mvp2]]:24-25, :43 (W4 = «suallar bağlanandan sonra») · [[texniki-hesabat/03-modullar/3.08-finance]] · [[texniki-hesabat/03-modullar/3.09-accounts]] · [[texniki-hesabat/03-modullar/3.10-registry]] · [[texniki-hesabat/03-modullar/3.06-field-work]] · [[decisions/0009-finance-cost-model]] «Düzəliş 2026-09-23» · prototip `claude_design_logic_view/wiki/Backend Handoff.md` R-07a…f, Axın 4 · repo `agri-api` `main` = `a71c98b`.
> Qayda prioriteti: ADR > CONVENTIONS > texniki-hesabat > srs. SRS §04 köhnəlib ([[srs/04-finance-maya]]:12).

**Necə cavab verəsən:** hər sualın altındakı **«Cavabın:»** sətrinə `a`, `b` və ya öz sözünü yaz. **Birinci variant (a) tövsiyədir**; razısansa «a» kifayətdir. Cavablar [[code-sessions/OWNER-QERARLAR-2]]-yə köçürüləcək.

**Vacib:** burada yalnız spesifikasiyada, ADR-də və sənin əvvəlki qərarlarında **cavabı olmayan** və pulu/davranışı dəyişən suallar var. Cavabı olanlar aşağıda «Soruşulmur» bölməsindədir (mənbə ilə).

---

## 🔴 1. Bloklayır: bunlarsız maaş və maya kodu başlamır

### W4-Q1 — Maaş borcu kimin adına yazılsın?
**Niyə vacibdir:** maaşı «veriləcək» və ya qismən yazanda borc yaranır. Sual: borc **işçinin öz balansında** görünsün (Əli Həsənova 3 ay üzrə cəmi 900 ₼ borcumuz var), yoxsa hər ayın maaşı ayrıca sətir kimi qalsın və tək-tək ödənsin? Avans (Q6) yalnız birinci variantda mümkündür.
- **a) İşçinin balansı (tövsiyə).** Hər işçinin (işçi, bağ) üzrə balansı olur, ödəniş ona yazılır, köhnə borcdan başlayaraq bağlanır (FIFO, R-24). Mənbə: spesifikasiya ödənişi `PARTY | EMPLOYEE` adlandırır (3.09:28, :92, :106 «işçi borcları — maaş qalığı daxil»); prototip də borcu işçinin adına yazır (`PROTO:10060`, `party:r.full`). **Kod:** ödənişə yeni növ `EMPLOYEE` + işçi FK; balans görünüşünə işçi hovuzu; Menecer bu borcları ödəyə bilir (D26④).
- b) Sətir-sətir, sahibsiz — günəmuzd briqada haqqı kimi (§24 Q1 a presedenti). **Kod:** indiki `POST /v1/payments/wages` MW- sətirlərini də qəbul edir (indi yalnız sahə işi sətrini qəbul edir — `payment.service.ts:201`). Daha az iş, amma işçinin «cəmi borcu» və avans yoxdur.

Cavabın:

### W4-Q2 — Maaş xərci hansı tarixlə yazılsın?
**Niyə vacibdir:** tarix maaşın **hansı aya, hansı sezona** düşdüyünü (maya) və kassanın hansı gün azaldığını təyin edir. Misal: noyabr maaşını 3 dekabrda hesablayırsan, alma sezonunu isə 30 noyabrda bağlamısan. Tarix 3 dekabr olsa, noyabrın əməyi **gələn ilin almasının** mayasına düşür.
- **a) Xərc ayın son günü ilə, pul isə ödənildiyi gün (tövsiyə).** Maaş həmişə «borc + ödəniş» cütü kimi yazılır: MW- borcu ayın son günü (cari ay hələ bitməyibsə — bu gün), ödənən hissə həmin anda ödəniş qəbzi (ÖD) kimi bu günün tarixi ilə. Maya düzgün aya düşür, kassa real gündə azalır. Bağlanmış sezona düşərsə adi «gec qeyd» qaydası işləyir: səbəb soruşulur (R-07f). Presedent: iş sətrində də xərc işin günü, pul bu gün (§31 «olduğu kimi qalsın»).
- b) Prototip kimi: hər şey hesablama günü ilə (`PROTO:10061`, `date:tIso`). Sadədir, amma ayın xərci növbəti aya/sezona keçə bilər.
- c) Ayın son günü ilə tək sətir (pul da həmin tarixlə çıxmış sayılır). Kassa geriyə tarixlə azalır; keçmiş günlərin qalıq yoxlaması (`HARD_CAP_RETRO`) hələ yoxdur (3.08:83 ⏳).

Cavabın:

### W4-Q3 — Maaşın məbləği: həmişə kartdakı maaş, yoxsa dəyişdirilə bilər?
**Niyə vacibdir:** ayın ortasında işə girən/çıxan, icazə alan, maaşı artırılan işçi. İşçi kartında yalnız **indiki** maaş var, tarixçəsi yoxdur (`employee.entity.ts:32-39`); keçmiş ayı gec hesablasan, yeni maaş götürülür. Prototipdə məbləğ dəyişmir (`PROTO:10000`).
- **a) Default kartdakı maaş, hər sətirdə dəyişdirilə bilər; fərqlidirsə qeyd məcburidir (tövsiyə).** Yanında həmin ayın davamiyyət günləri məlumat kimi göstərilir (data var: `attendance_days`, iş sətirlərinin iştirakçıları). Proqram özü hesablamır — sən qərar verirsən. **Kod:** sorğuda sətir-sətir `amount` + `note`; audit köhnə/yeni.
- b) Həmişə kartdakı maaş (prototip). İstisnalar adi Məsrəf (MS-) qeydi ilə yazılır — o zaman həmin ay «hesablanıb» möhürü almır, iki dəfə yazılma riski var.
- c) Avtomatik bölmə: işə giriş/çıxış tarixinə görə təqvim günü ilə, və ya davamiyyət günü ilə (yalnız davamiyyət aparan bağda). İşçiyə giriş/çıxış tarixi sütunları lazımdır; qəpik yuvarlaqlaması yarım-yuxarı. Qeyd: 3.06:83 davamiyyətin «ödənişə təsiri yoxdur» deyir — bu variant onu dəyişir.

Cavabın:

### W4-Q4 — Sezon bağlanandan sonra satılan köhnə məhsul hansı sezona yazılsın?
**Niyə vacibdir:** alma noyabrda yığılıb, soyuducudan yanvarda satılır. Spesifikasiyada «hər qeyd **tarixinə görə** öz sezonuna düşür» (R-07a, 3.08:42) və «sezon satış bitəndən sonra bağlanır» (3.08:94) yazılıb. Sezonu satış bitmədən bağlasan, yanvar satışı **yeni sezona** düşür: köhnə sezonun marjası əskik (xərc var, gəlir yox), yeni sezonda isə yığımsız satış — «məhsul qalığı» mənfi, marja «—». Sezonu açıq saxlasan, qışın budama/gübrə xərcləri köhnə məhsulun mayasına yazılır.
- **a) Satış öz məhsulunun sezonuna yazılır (tövsiyə).** Satış formunda sort seçiləndə default = həmin sortun **qalığı olan ən köhnə sezonu** (FIFO), istəsən dəyişirsən. Xərclər tarixə görə qalır (R-07a), satış isə məhsula görə. Sezonu yığımdan sonra bağlaya bilərsən; qışın xərci yeni məhsula gedir. **Kod:** satışa `season_id`; məhsul qalığı və marja sezona görə. Bu, R-07a-nın satışa aid hissəsindən **sapmadır** — sənin təsdiqin lazımdır.
- b) Spesifikasiya hərfi (tarixə görə). Kod dəyişmir; köhnə məhsulun satışı yeni sezonda «qalıq mənfi» kəhrəba siqnalı ilə görünür.
- c) Saxlama lotunu (N8, 3.08:180) gözlə: soyuducuya gedən məhsul lot olur, satış lotdan. Lot dizaynı hələ yazılmayıb (⏳) — W4-ə sığmır.

Cavabın:

### W4-Q5 — Yığımsız (0 kq) bağlanan sezonun xərci: «Ziyan» necə görünsün?
**Niyə vacibdir:** qayda var — belə sezonun xərci mayaya yox, **Ziyana** gedir (R-07d, ADR-0009:69). Amma Ziyan jurnalının nə cədvəli, nə endpoint-i, nə modul sahibi var (3.08:178 ⏳).
- **a) Minimum: sezonun özündə «yığımsız — ziyan» işarəsi (tövsiyə).** Məbləğ saxlanmır, hər dəfə sezonun xərclərindən hesablanır (snapshot yoxdur qaydası ilə eyni, ADR-0009:67); Maya ekranında və bağlama audit sətrində görünür; yenidən açanda işarə silinir (R-07d). Tam Ziyan jurnalı sonra.
- b) Tam Ziyan jurnalını indi qur (kateqoriyalar: Məhsul/Material/Texnika/İnfrastruktur/Digər + avto mənbələr — ağac itkisi, sayım fərqi, sezon). W4 xeyli böyüyür.
- c) R-07d-ni sonraya saxla: belə sezonun mayası «—», xərclər görünür, «Ziyan» adı yoxdur.

Cavabın:

---

## 🟠 2. Vacib: maaş/maya işləyir, amma davranış dəyişir

### W4-Q6 — İşçiyə avans və maaşdan tutulmalar (cərimə və s.)
**Niyə vacibdir:** fermada ay ortası avans adi haldır. Spesifikasiya bu sualı açıq saxlayıb (3.10:27, :126 ⏳ №40 — «nə SRS-də, nə prototipdə»).
- **a) Avans = ay bitmədən işçiyə ödəniş (ÖD), maaş yazılanda borcdan avtomatik çıxılır (tövsiyə).** Ayrıca «tutulma» növü yoxdur; cərimə Q3-a ilə məbləği azaldıb qeyd yazmaqla. Yalnız Q1 = a olarsa mümkündür (işçi balansı).
- b) Maaş sətrində açıq tutulma sətirləri (avans, cərimə, digər) — hər birinin növü, məbləği, səbəbi; ödənilən = maaş − tutulmalar.
- c) W4-də heç biri yoxdur.

Cavabın:

### W4-Q7 — Maaşdan vergi və sığorta (gəlir vergisi, DSMF, işsizlik, tibbi sığorta)
**Niyə vacibdir:** maaşın əsl xərci işçiyə verilən puldan çoxdur (işəgötürənin payları). Proqram ön mühasibədir, rəsmi uçot mühasibin 1C-sindədir (ADR-0009:22, :53); vergi spesifikasiyada heç yerdə yoxdur. Dərəcələri burada yazmıram — mənbəsiz rəqəm olardı; lazım olsa mühasibin verir.
- **a) Kapsamdan kənar (tövsiyə).** İşçi kartındakı maaş = işçiyə verilən məbləğ. Dövlətə ödənən vergi/sığorta, istəsən, öz yaratdığın Məsrəf kateqoriyası ilə adi qeyd kimi yazılır — bağ-ümumi xərc kimi mayaya düşür (hektar payı).
- b) Bağ ayarında işəgötürən payı faizi; MW- hesablananda həmin faiz avtomatik ikinci xərc kimi yazılır (dövlətə borc). Faizi sən/mühasib daxil edir.
- c) Tam əmək haqqı uçotu (gross/net, tutulmalar, bəyannamə). ADR-0009-un «double-entry/statutar uçot yox» qərarına ziddir.

Cavabın:

### W4-Q8 — İşdən çıxan işçinin son maaşı
**Niyə vacibdir:** qayda: söndürülmüş işçi maaş siyahısına düşmür (R-25, 3.10:74). İşçini 15 oktyabrda söndürsən, oktyabr sonunda onun son maaşını «Maaş hesabla»dan yaza bilmirsən. İşçidə çıxış tarixi yoxdur, yalnız `active` bayrağı (`employee.entity.ts:54-56`).
- **a) Söndürəndə «çıxış tarixi» yazılır (default bu gün); həmin ayın siyahısında işçi hələ görünür (tövsiyə).** Ondan sonrakı aylarda görünmür. **Kod:** `employees.left_on` sütunu.
- b) Prototip kimi: əvvəl maaşı hesabla, sonra söndür. Söndürmədə bu ayın maaşı yazılmayıbsa xəbərdarlıq.
- c) Son maaş adi Məsrəf (MS-) qeydi ilə.

Cavabın:

### W4-Q9 — Sistemə başlamazdan əvvəlki ayların maaşı
**Niyə vacibdir:** sezonun ortasında başlayan ferma yanvar–avqust maaşlarını mayaya salmasa, maya əskik olur. Sən «toplu açılış xərci»ni rədd etmisən, əvəzinə real kateqoriyalarla «köhnə qeyd» (3.08:183); «köhnə qeyd» mayaya girir, kassaya toxunmur (3.08:83, owner 2026-07-17). «Maaş hesabla»da isə yalnız ödənildi / veriləcək / qismən var (3.08:61).
- **a) «Maaş hesabla»ya üçüncü seçim: «Köhnə qeyd» (tövsiyə).** Pul hərəkəti yoxdur, borc yaranmır, mayaya girir; ay möhürü qoyulur — eyni ay ikinci dəfə yazılmır.
- b) Yalnız adi Məsrəf «köhnə qeyd» kimi (möhürsüz, iki dəfə yazılma riski).

Cavabın:

### W4-Q10 — Dövr kilidi (R-52) W4-ə daxil olsun?
**Niyə vacibdir:** dövr kilidi (məs. «30 sentyabra qədər heç nə dəyişməz») pula təsir edən **hər** yazını bağlayır: gəlir, məsrəf, sərmayə, ödəniş, kassa, alış, davamiyyət, sahə işi, ləğvlər (Handoff R-52; 3.08:189). Sezon bağlanması (maya) ondan ayrıdır və öz qapısı var (R-07f). Kilidin bağ-bağ olduğu artıq qərarlaşıb (§30, `farm_settings`).
- **a) Ayrıca dalğa, W4-dən sonra, W6-dan (dashboard) əvvəl (tövsiyə).** On-on iki yazı yoluna toxunur; W4 onsuz da ən böyük dalğadır; maya tərəfini sezon qapısı qoruyur.
- b) W4-ün içində.

Cavabın:

---

## 🟡 3. Kiçik: default ilə başlamaq olar

### W4-Q11 — «Məcburi artıq sərf» (R-07c) nə deməkdir?
Spesifikasiya özü tərifin sürüşdüyünü yazır (3.08:78; [[texniki-hesabat/_konvensiya]]:87): 22.09-da «fiziki əhatəyə görə qonşu məhsula düşən pay», 23.09-da «doza normadan artıq sərf».
- **a) 23.09 mənası (son tarix, Handoff R-07c):** normadan artıq doza həmin məhsulun mayasında qalır, izahatda ayrıca növ kimi işarələnir; bölgü dəyişmir. **(tövsiyə)**
- b) 22.09 mənası: qonşu məhsula düşən pay ayrıca bölünür.
- c) İkisi də.

Cavabın:

### W4-Q12 — Gəlir xülasəsində «orta maya» (№49)
Maya ekranında ümumi/orta maya qadağandır, gəlir zolağında isə prototip canlı orta maya göstərir (3.08:80, :166 ⏳).
- **a) Gəlir xülasəsində marja sort-sort hesablanır, ümumi orta maya rəqəmi göstərilmir (3.08:80 müvəqqəti qayda). (tövsiyə)**
- b) Gəlir zolağında canlı orta maya göstərilir (qadağanın istisnası).

Cavabın:

### W4-Q13 — Sezonun başlanğıc/son tarixini Mühasib dəyişə bilərmi?
Bağlama/yenidən açma yalnız Sahibdir (R-07a); tarix redaktəsində Mühasib sütunu ⏳ (3.08:66).
- **a) Yalnız Sahib (bağlama ilə eyni; təhlükəsiz tərəf). (tövsiyə)**
- b) Sahib və Mühasib.

Cavabın:

---

## ✅ Soruşulmur — cavabı artıq var

| Mövzu | Cavab | Mənbə |
|---|---|---|
| Maaş dövrü | Təqvim ayı; ay möhürü — eyni ay iki dəfə hesablanmır (409 `DUPLICATE`), ləğvli möhür sayılmır | 3.08:88 q.15, :110; CONVENTIONS:198 |
| Kim hesablayır / təsdiq | Sahib, Mühasib; ayrıca təsdiq addımı yoxdur | 3.08:60-61 |
| Hansı kassadan | Həmişə işçinin öz bağının kassası; R-01 bağ-bağ cəmlə; kassa çatmırsa «veriləcək» | 3.08:88; 3.09:73 |
| Qismən ödəniş, artıq ödəniş | Qismən = tam borc + dərhal hədəfli ÖD; artıq ödəmə maaş ekranında yox (avans R-24 yolu) | 3.08:88; Handoff Axın 4 |
| Qalığı kim ödəyə bilər | Sahib, Mühasib; Menecer yalnız işçi borclarını | 3.09:57 (D26④) |
| Ləğv | Adi ləğv + səbəb; hədəfli ödənişi olan qeyd → əvvəl ÖD ləğvi (423) | 3.08:84 q.11, :109 |
| Söndürülmüş / saatlıq sürücü | Siyahıya düşmür (R-25; R-39 — sürücü sahələri W5 ilə gəlir) | 3.10:74; Handoff:253 |
| Maaş mayaya necə düşür | Bağ-ümumi xərc: həmin tarixdə sezonu olan kvartallara **hektar** payı, kvartal daxilində sortlara **yığım çəkisi** | 3.08:88, :38; ADR-0009:68 |
| Cavan kvartalın payı | Sərmayə «cavan bağ qoyuluşu», sort mayasına girmir; yetkinlik ili: ən erkən əkmə + N−1 (alma intensiv 3 / ənənəvi 5, şaftalı 3, digər 3), intensivlik ara məsafəsindən (<400 ənənəvi, ≥400 intensiv) | 3.08:78; ADR-0009:69; Handoff:18, :200 |
| Aylıq işçi iş sətrində | «Aylıq maaşlı» sətir günəmuzd cəminə girmir — ikiqat sayılmır | 3.06:75 |
| Bağlanmada nə donur | Heç nə; snapshot yoxdur; bağlama qapıdır, rəqəm audit sətrinə yazılır | ADR-0009:67; 3.08:44 |
| Kim bağlayır / yenidən açır | Yalnız Sahib; yenidən açma yalnız son bağlı sezon, səbəb + audit | 3.08:94; Handoff R-07a |
| Bağlama yoxlamaları | 4 yoxlama (yığım faktı, bitməmiş sort, açıq iş, satış > yığım) → kəhrəba + məcburi səbəb; sərt blok yalnız tarix və rol | 3.08:94 |
| Bağlı sezona gec xərc | Kəhrəba + məcburi səbəb; səbəbsiz → 422 | 3.08:94; Handoff R-07f |
| Sezon tarixi dəyişəndə | Maya avtomatik yenidən hesablanır (saxlanan rəqəm yoxdur) | 3.08:94 (Q8) |
| Yığımdan əvvəl maya | Göstərilmir («—») | 3.08:81 |
| Qiymətsiz partiya | «Maya NATAMAM» + toplu retro-qiymət | 3.08:79 |
| Vahid maya dəqiqliyi, yuvarlaqlaşdırma | 4 onluq, yalnız hesablamada; bölgü largest-remainder | 3.08:78; ADR-0009:41 |

---

## 🛠 Claude-un texniki seçimləri (etiraz etməsən belə olacaq)

1. **Maaş kateqoriyası:** ayrıca kilidli sistem kateqoriyası `MONTHLY_SALARY` (3.10:33, :39 tələb edir), köhnə bağlara da migration ilə yazılır. Prototip maaşı «Əmək»ə yazır (`PROTO:10060`) — spesifikasiya üstündür.
2. **Bir sorğu = bir bağ.** «Maaş hesabla» bağ-bağ işləyir (balans endpoint-ləri kimi, 3.09:71 c). Səbəb: «ödəyən» DB-də qeydin bağının işçisi olmalıdır (`CreateFinanceLedger.ts:56-58`). Spesifikasiyanın «maaş seçimi süzgəcsiz» bəndi (3.09:71 e) buna görə tətbiq olunmur — aşağıda ziddiyyət №4.
3. **Gələcək ay hesablanmır** (422); ay qabağı pul = avans (Q6).
4. **Möhür** = `employee_id` + ay, qismən unikal indeks (ləğvli sətirlər xaric); sənəd seriyası `MW-` (3.08:95).
5. **Hektar bazası:** həmin gün mövcud olan (yaradılıb, silinməyib) kvartalların sahəsi (`areaM2`, həndəsədən).
6. **İntensivlik hədləri** əvvəlcə sabit 400/1500 (prototip defaultu); «super-intensiv» yetkinlikdə intensiv sayılır (3 il). Sahibin kvartal-kvartal yetkinlik ili üçün sütun.
7. **Sezon bağlama yolları** `POST /v1/seasons/{id}/close` · `/reopen` (`seasons` cədvəli `plantings`-dədir); maya hesabı `finance`-in SQL funksiyasıdır, bağlama audit üçün onu çağırır.

---

## ⚠ Tapılan ziddiyyətlər (səssiz həll edilmir)

| # | Ziddiyyət | Mənbələr | Harada həll olunur |
|---|---|---|---|
| 1 | Ödəniş növü: spec `PARTY \| EMPLOYEE`, kod `PARTY \| WAGE` (WAGE yalnız sahə işi sətirlərini qəbul edir) | 3.09:28, :92, :171 ↔ `payment-payee.enum.ts:2-7`, `payment.service.ts:201` | W4-Q1 |
| 2 | Maaş kateqoriyası: spec ayrıca kilidli kateqoriya, prototip «Əmək», kodda heç biri yoxdur | 3.10:33, :39 ↔ `PROTO:10060` ↔ `registry-seed.constant.ts:116-121` | Claude seçimi 1 |
| 3 | Maaş qeydinin tarixi: köhnə SRS «ödəniş günü», prototip «bu gün», 3.08 susur | [[srs/04-finance-maya]]:64 ↔ `PROTO:10061` | W4-Q2 |
| 4 | Ödəyən seçimi: spec maaşda süzgəcsiz (başqa bağın işçisi ola bilər), DB FK ödəyəni qeydin bağına bağlayır | 3.09:71 (e), Handoff R-35 (e) ↔ `CreateFinanceLedger.ts:56-58` | Claude seçimi 2 |
| 5 | «Sezon satış bitəndən sonra bağlanır» + «hər qeyd tarixinə görə» → bağlanmadan sonrakı satış yeni sezonu korlayır | 3.08:94 ↔ 3.08:42 (R-07a) | W4-Q4 |
| 6 | R-07c tərifi 22.09 ↔ 23.09 | 3.08:78; _konvensiya:87 | W4-Q11 |
| 7 | Orta maya qadağası ↔ gəlir zolağında canlı orta maya (№49) | 3.08:80, :166 | W4-Q12 |
| 8 | Prototip maaşa `MS-` nömrəsi verir, owner `MW-` qərar verib | `PROTO:10059` ↔ 3.08:95 (owner 2026-07-17) | bağlanıb — MW- |

---

## Plan qaralaması (W4; PLAN-mvp2-yə hələ köçürülməyib)

Hər sətir: **nə · yoxlama · done** (CONVENTIONS K-18). «⛔ Qn» = həmin sualın cavabı gələnə qədər başlanmır. İki alt-dalğa: **W4a maaş**, **W4b maya + sezon**. W4b maaşdan asılı deyil (maaş gələndə mayaya öz-özünə düşür), ona görə **W4b əvvəl başlaya bilər**.

### W4a — aylıq maaş (MW-)

| # | Nə | Yoxlama | Done | Blok |
|---|---|---|---|---|
| W4a.1 | Sistem kateqoriyası `MONTHLY_SALARY` (kilidli) + köhnə bağlara backfill; `MW-` sənəd seriyası | seed testi, backfill migration testi, kilid rəddi | mutasiya qırmızı | — |
| W4a.2 | Migration: `financial_events`-ə `employee_id` + `salary_month` (cüt CHECK), qismən UNIQUE (ləğvlilər xaric); Q1 = a olarsa ödənişə `EMPLOYEE` növü + işçi FK; Q8 = a olarsa `employees.left_on`; Q3 = a olarsa sətir qeydi | schema spec (hər CHECK adı ilə), drift, 2-org batareya | migration mutasiyası qırmızı | ⛔ Q1, Q3, Q8 |
| W4a.3 | `GET /v1/finance/salaries?farmId=&month=`: aktiv (+ Q8) işçilər, möhür vəziyyəti, açıq qalıq (R-24 törəməsi), Q3 = a olarsa davamiyyət günləri | HTTP: hər vəziyyət fərqləndirən sətirlə, rol matrisi (S·Mü 200; qalanı 403), başqa bağ/org | mutasiya qırmızı | ⛔ Q1, Q8 |
| W4a.4 | `POST /v1/finance/salaries/calculate`: bir bağ, sətirlər; tarix (Q2); borc + hədəfli ÖD; R-01 bağ cəmi; R-26 (tapşıran həmişə, ödəyən pul çıxanda); 409 `DUPLICATE`; retry; audit; Q9 = a olarsa «köhnə qeyd» | HTTP: tam/qismən/borc/köhnə, overdraft 409, dublikat 409, gələcək ay 422, söndürülmüş işçi 422, R-26 422, rol matrisi; paralel iki sorğu → biri 409 | mutasiya qırmızı | ⛔ Q1, Q2, Q3, Q9 |
| W4a.5 | Qalığın ödənişi: Q1 = a → `POST /v1/payments` `EMPLOYEE` (FIFO işçi hovuzu); Q1 = b → `payments/wages` MW- sətirlərini qəbul edir; Menecer icazəsi (D26④) | HTTP: FIFO sırası, Menecer yalnız işçi borcu, artıq ödəniş → avans (Q1 = a) | mutasiya qırmızı | ⛔ Q1 |
| W4a.6 | Ləğv: MW- mövcud ləğv yolu ilə; möhür boşalır, yenidən hesablanır; hədəfli ÖD-li → 423 | HTTP: ləğv + yenidən hesablama, 423 | mutasiya qırmızı | — |
| W4a.7 | Avans/tutulma | Q6-ya görə | — | ⛔ Q6 (və Q1) |
| W4a.8 | OpenAPI + diff, 3.08/3.09/3.10 «Kodda», `module-ownership`, tam `yarn test` + `test:cost`, review, merge | `^Tests:` | merge + push | — |

### W4b — maya + sezon bağlama

| # | Nə | Yoxlama | Done | Blok |
|---|---|---|---|---|
| W4b.1 | Golden data: ~20 əl ilə hesablanmış qeyd (hədəfli, bağ-ümumi hektar, çox-kvartal, sort çəki bölgüsü, largest-remainder qalığı, cavan kvartal, köhnə qeyd, qiymətsiz partiya) — real ad yox (N2 qaydası) | cədvəl + əl hesabı fayla | golden fixture repo-da | — |
| W4b.2 | Maya SQL funksiyası (versiyalı): xərc mənbələri (MS- + hədəf sətirləri, Sİ- haqqı, sərf partiya qiyməti ilə, MW-) → kvartal (hədəfsizə hektar, tarixdəki kvartallar) → sort (yığım çəkisi) → kvartal-sort + bağ-sort, 4 onluq | golden testlər; mutasiya: hektar → bərabər, çəki → say, qalıq qaydası | golden yaşıl, mutasiyalar qırmızı | — |
| W4b.3 | Cavan kvartal (R-07e): yetkinlik ili törəməsi + Sahibin dəyəri üçün sütun | unit + golden (cavan kvartalın payı mayadan çıxır) | mutasiya qırmızı | — |
| W4b.4 | `GET /v1/finance/maya`, `/maya/categories`, `/maya/explain` (sort seçilməyibsə orta maya boş; yığımsız «—») | HTTP + golden ilə eyni rəqəm; rol matrisi (S·Mü·Me·B; A·O 403) | mutasiya qırmızı | marja hissəsi ⛔ Q4, Q12 |
| W4b.5 | Sezon bağlama/yenidən açma: Sahib; 4 yoxlama → kəhrəba siyahısı / səbəb məcburi; son+1 gündən yeni sezon; audit sətrinə maya rəqəmləri; yenidən açma son bağlı sezon, növbəti silinir | HTTP: hər yoxlama ayrıca, səbəbsiz 422, gələcək/son<başlanğıc 422, rol 403, ardıcıl iki bağlama, yenidən açma | mutasiya qırmızı | 0 kq budağı ⛔ Q5 |
| W4b.6 | Gec qeyd qapısı (R-07f): bağlı sezona düşən xərc/sahə işi/yığım/maaş yazısı və ləğvi səbəbsiz → 422 | HTTP hər yazı yolu üçün | mutasiya qırmızı | satış hissəsi ⛔ Q4 |
| W4b.7 | Sezon tarixi redaktəsi (R-07a), maya avtomatik yenidən | HTTP + golden (tarix dəyişəndə rəqəm dəyişir) | mutasiya qırmızı | rol ⛔ Q13 |
| W4b.8 | `GET /v1/finance/product-balance`, `GET /v1/finance/income-summary` | HTTP + golden | mutasiya qırmızı | ⛔ Q4, Q12 |
| W4b.9 | EXPLAIN + ölçmə (bir sezon, real həcm: p95 ≤ 300 ms büdcə payı), OpenAPI, 3.08 «Kodda», tam test, review, merge | rəqəm + büdcə payı | merge + push | — |

**Cavabsız başlana bilənlər:** W4b.1 → W4b.2 → W4b.3 → W4b.4 (marjasız) → W4b.5 (0 kq budağı istisna) · W4a.1 · W4a.6.
**R-52 dövr kilidi** bu plana daxil deyil (W4-Q10 = a olarsa ayrıca dalğa).
