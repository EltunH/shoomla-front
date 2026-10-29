# Sezon modeli — icra planı (v1) · 2026-09-22

> Status: **sahib təsdiqi gözlənilir**. Təsdiqdən sonra Mərhələ A başlayır.
> Əsas: `hesabat/Agromanager çıxarış N7 - Sezon modeli - nəticələr.md` (10 sual, 106 mənbə, canlı testlər).

---

## 0. Təsdiqlənmiş qərarlar (sahib, 22.09)

| # | Qərar | Mənbə |
|---|---|---|
| 1 | Sezon açarı **`(bağ, məhsul)`** — kvartal səviyyəsi yox (kvartal onsuz da xərc vahididir) | sahib ✓ · SAP Crop Zone, Traction |
| 2 | Sezon **əl ilə** bağlanır. Avto-bağlama YOX. Yığım bitməsi tətik deyil — amber təklifdir | sahib ✓ («bağlayan adam onsuz da görür») · araşdırma: avto-bağlama heç bir sistemdə yoxdur |
| 3 | Sezon **yığımdan sonrakı işlər və satış bitəndən sonra** bağlanır | sahib ✓ · UC Davis, AccountingTools |
| 4 | Bağlı sezona gec xərc **səssiz keçmir** — sezon sahəsi görünür, amber + seçim | sahib ✓ · «BC prinsipi» istinadım səhv idi, düzəldildi |
| 5 | **Bağ xərci → kvartallara: HEKTAR payı** (çəki yox). Qalan bölgülər dəyişmir | sahib ✓ · USDA ERS, FAO, UC Davis, WSU, Cornell, Penn State, Trimble |
| 6 | Sort səviyyəsində **maya qalır**, **sezon tarixi YOX**, **yığım pəncərəsi əlavə olunur** | sahib ✓ («ehtiyac deyil mən dediyimə») · araşdırma: sort-sezon default heç yerdə yoxdur |
| 7 | Bağlanan sezonun mayası **snapshot cədvəlinə kopyalanmır** — bağlama QAPIDIR; rəqəm audit sətrinə yazılır | araşdırma · Agromanagerin köhnəlmiş fayl problemi əks nümunədir |
| 8 | İş **4 mərhələdə**, hər mərhələdən sonra yoxlama qapısı | sahib ✓ («addım-addım planlı şəkildə») |

**Əhatədən çıxan (lot cavabından sonra):** iki mərhələli maya — N8 lot + N5 partiya qatı bunu ARTIQ edir (`gsLinks`-li xərc sort-mayaya girmir, 13.08 qərarı).

---

## 1. ★ Şaftalı misalı — planı dəyişdirən tapıntı

**Sahibin sözü (22.09):** «5 hektar — 2,5 ha alma, 2,5 ha şaftalı. Şaftalı yığımı bitəndən sonra almaya dərman verirəm, motor elədir ki, məcburam 5 hektarın hamısına suvarma yolu ilə dərman verəm. Şaftalının sezonu bitməsinə və ağacların üstündə meyvə olmamasına baxmayaraq, xərc ona da yazılır.»

Bu, hektar bölgüsünün **ən güclü sübutudur** — xərc fiziki olaraq torpağa düşür, tonnaja yox. Çəki payında şaftalı 0 kq yığımla 0 ₼ alardı, halbuki dərmanı faktiki olaraq udub.

### ⚠ DÜZƏLİŞ №2 (sahib, 22.09 — əvvəlki iki versiya da SƏHV idi)

Sahibin dəqiqləşdirməsi: «10 ₼ dərman lazım olmalı idisə, 5 hektara verildiyi üçün **20 ₼** xərclənir. Şaftalı da öz üzerindən necəsə pay götürməlidir — sezonu bağlasa belə.»

**Haqlıdır.** Artıq 10 ₼ fiziki olaraq şaftalı torpağına getdi. Onu almaya yazmaq almanın mayasını **2 dəfə** şişirdər. «Hədəfli xərc 100% hədəfinə» qaydası (Düzəliş №1) bu hal üçün **səhv** idi.

**DÜZGÜN QAYDA — xərc FİZİKİ ƏHATəyə görə bölünür, hədəfə görə yox:**

1. İş qeydi hansı kvartal/cərgələri əhatə edib — xərc **o sahə üzrə** bölünür (cərgə → sort → məhsul zənciri onsuz da var).
2. Əhatə olunan sahə **açıq sezonu olan** məhsula aiddirsə → o sezona.
3. Əhatə olunan sahə **sezonu bağlı və ya artıq mövcud olmayan** məhsula aiddirsə → **«Məcburi artıq sərf»** sətri: məhsul etiketi ilə, **heç bir mayaya girmədən** (Ziyan jurnalı — D-23, qəsdən maya hovuzundan kənarda).

**Niyə (c) variantı, bağlı sezon və ya növbəti sezon deyil:**

| Variant | Problem |
|---|---|
| bağlı şaftalı-2026-ya | o 10 ₼ heç bir şaftalı kiloqramına təsir etmədi (meyvə artıq yığılmışdı); hər payız sezonu açıb-bağlama bezdiricidir |
| şaftalı-2027-yə | o dərman şaftalı-2027-yə də heç nə vermir (almaya görə vurulub) → gələn ilin şaftalı mayası bu ilin alma əməliyyatı ilə şişər; üstəlik şaftalı çıxarılsa **yoxa çıxma** problemi qalır |
| **«məcburi artıq sərf» sətri** | **problem yox:** almanın mayası dürüst (10 ₼); qayda birdir, şaftalı var-yox fərq etmir; sahibə idarəetmə məlumatı verir («suvarma xəttinin zonalanmaması ildə N ₼») |

**Əks arqument (sahibə deyildi):** IAS 2 **normal** itkini məhsulun mayasına daxil edir — yəni «bu bağda almayı qorumaq həqiqətən 20 ₼-a başa gəlir» mövqeyi də əsaslıdır. **Sahib qərarı gözlənilir:** maya panelində **bir** rəqəm (təmiz maya + ayrıca artıq-sərf sətri — tövsiyə olunan) yoxsa **iki** («təmiz» + «faktiki, artıq sərflə»)?

### 1a. Ortaq (hədəfsiz) xərc — hektar payı
İcarə, torpaq vergisi, qarovulçu, inzibati, amortizasiya: **hektar payı** ilə bütün məhsullara, **xərcin tarixindəki real əkinə görə**. Bu xərclər TORPAĞA xidmət edir. §1-dəki 11 000 ₼ misalı buna aiddir.

### 1b. Əhatə zənciri yoxlanılmalıdır (Mərhələ A)
Alma və şaftalı **eyni kvartalda** olanda iş qeydinin əhatə etdiyi cərgələrə görə xərc bölünürmü? Model deyir ki, məhsul `(cərgə × seksiya)` səviyyəsində həll olunur → bölünməlidir. Sahibin real halı budur — canlı yoxlanır.

### 1c. Yığımsız bağlanan sezon
Yığım faktı olmayan sezonda yığılmış xərc ₼/kq-a bölünə bilmir (məxrəc 0) → **dövrün xərci**. IAS 2.13: *«Unallocated overheads are recognised as an expense in the period in which they are incurred»*. Amber: «[məhsul]-[il] yığımsız bağlanır — N ₼ mayaya bölünə bilmir; dövrün xərci kimi qeyd olunsun?»

### 1d. Sezonlar ARDICIL olmalıdır — boşluq qadağandır
- Sezon bağlananda **növbəti sezon avtomatik açılır** (start = bağlanma tarixi + 1 gün, end = boş).
- İstisna: məhsul bağda **artıq yoxdursa** (0 ha əkin) növbəti sezon açılmır — quş söndürülə bilər.
- Presedent: Agromanager becərməni bağlayanda «dərhal yeni becərmə yarat» quşu **default işarəlidir** (`FollowUpCultivationV2`).

---

## 2. Data modeli

### 2.1 Sezonlar

```js
// ƏVVƏL:  userSeasonStart = { f1:'2026-07-08' }
// SONRA:
userSeasons = {
  'f1|Alma': [
    { id:'sz1', start:'2026-07-08', end:null, status:'open',
      migrated:true, closedBy:null, closedAt:null, reopenLog:[] }
  ],
  'f1|Şaftalı': [
    { id:'sz2', start:'2026-07-08', end:'2026-09-20', status:'closed',
      closedBy:'Elçin Şəfa', closedAt:'21.09.2026 14:30', reopenLog:[] },
    { id:'sz3', start:'2026-09-21', end:null, status:'open', autoOpened:'sz2' }
  ]
}
```

**Açar:** `farmId + '|' + məhsul adı` · **Dəyər:** xronoloji massiv.

**İnvariantlar (K1 validatoruna girir):**
- hər açarda **dəqiq bir** `open` sezon — və o, massivin sonuncusudur;
- boşluq yox: `sezon[i+1].start === sezon[i].end + 1 gün`;
- üst-üstə düşmə yox;
- `end === null` yalnız `status:'open'`-da.

**Törəmə funksiya:**
```js
seasonOf(farmId, product, isoDate)  // → sezon obyekti və ya null
```
Bütün maya/gəlir/yığım hesablamaları bunun üstündən keçir. `userSeasonStart` **oxunur** (miqrasiya üçün), yazılmır.

### 2.2 Sort yığım pəncərəsi (məlumat qatı — mayaya GİRMİR)

```js
userSortHarvestWin = {
  'f1|Fuji': { from:'2026-10-01', to:'2026-10-25',
               picks:[ {pct:40, date:'2026-10-03'},
                       {pct:40, date:'2026-10-12'},
                       {pct:20, date:'2026-10-22'} ] },
  'f1|Cresthaven': { from:'2026-07-15', to:'2026-08-05', picks:[] }
}
```
Açar `farmId|sortAdı` — pəncərə region-asılıdır (Quba ≠ Şamaxı). `picks` **istəyə bağlıdır** (Agromanager modeli: 1-ci/2-ci/3-cü yığım, faiz + gözlənilən tarix).

### 2.3 Xərc qeydində sezon
Yeni sahə **saxlanmır** — sezon `seasonOf(bağ, məhsul, tarix)` ilə törəyir. Yalnız sahib default-u **əl ilə dəyişsə** qeyddə `seasonId` möhürlənir (istisna hal, auditə düşür). Səbəb: saxlanmış açar sezon sərhədi düzəldiləndə köhnəlir; törəmə açar həmişə uyğundur — bu, app-ın mövcud prinsipidir (balans/maya heç vaxt saxlanmır).

### 2.4 Audit
Auditə yazılan hadisələr: sezon yaradıldı · başlanğıc/son dəyişdirildi (əvvəl→sonra) · **bağlandı** (+ o andaki maya ₼/kq və yığım kq) · **yenidən açıldı** (+ səbəb) · avto-açılan növbəti sezon · yığım pəncərəsi dəyişdirildi · miqrasiya.

21.09 qüsuru (sezon dəyişikliyi auditə düşmür) bununla bağlanır.

---

## 3. MƏRHƏLƏ A — sezon obyekti + miqrasiya

**Şərt: maya rəqəmləri BU GÜNKÜ ilə EYNİ qalmalıdır.** Bu mərhələ davranış dəyişmir — yalnız modeli dəyişir.

### Tapşırıqlar
- A1. `userSeasons` state + persistUser xəritəsi + K1 validator (invariantlar §2.1).
- A2. `seasonOf()` + bütün istifadə nöqtələrinin ona keçməsi (`_sstD`/`_sOfD` bağ-səviyyə fallback-ları əvəzlənir).
- A3. **Miqrasiya:** `userSeasonStart{f1:'2026-07-08'}` → Quba-dakı **hər məhsul** üçün `start:'2026-07-08', end:null, status:'open', migrated:true`. Məhsullar əkmə qeydlərindən törəyir (datada: Alma, Şaftalı). Şamaxıya sezon qoyulmur (21.09 qərarı — orada iş görülmür).
- A4. Miqrasiya audit sətri + Maya tabında «köçürülmüş» nişanı (sahib real tarixləri düzəldənə qədər).
- A5. Maya tabındaki mövcud «sezon başlanğıcı» date-input-u **`(bağ, məhsul)` sətirlərinə** çevrilir: məhsul · başlanğıc · son · status. Bağlama düyməsi **B-də** gəlir.

### Yoxlama qapısı A
1. Maya ₼/kq **dəyişməyib** (bugünkü 27,1087 — sənəd kimi qeyd olunur).
2. Gəlir xülasəsi rəqəmləri dəyişməyib.
3. Xəbərdarlıq sayı dəyişməyib (17).
4. `userSeasons` invariantları PASS; K1 zədəli açarı atır.
5. localStorage bayt-dəqiq bərpa · JS-ERR 0.
6. **Mobil:** ≤480px-də sezon sətirləri daşmır, toxunma hədəfi ≥44px.
7. DOM: Maya tabı ≤1 600 element (indi ~1 560 — sezon sətirləri 4 məhsula qədər ~+40).

**Bir rəqəm fərqlənsə — A qəbul edilmir, səbəb tapılır.**

---

## 4. MƏRHƏLƏ B — bağlama qapısı + arxiv

### Tapşırıqlar
- B1. **«Sezonu bağla»** — ilkin şərtlər: ① həmin sezonda yığım faktı var · ② açıq (ödənilməmiş **deyil** — *sezon tarixli, statusu təsdiqlənmiş olmayan*) xərc sənədi qalmayıb · ③ sahib təsdiqi. Şərt pozulsa: **amber + səbəb**, sərt blok yox (app dizayn dili). Yalnız iki halda sərt blok: yığım faktı **heç yoxdur** (maya məxrəci 0) və rol ≠ Sahib.
- B2. Bağlama modalı: o andaki **maya ₼/kq + yığım kq** göstərilir → audit sətrinə yazılır; «Növbəti sezon [məhsul]-2027 · başlanğıc [tarix+1]» sətri (dəyişdirilə bilən) — §1c.
- B3. **Yenidən açma:** yalnız Sahib · səbəb ≥3 hərf · auditə (R-42 nümunəsi). Açılanda `reopenLog`-a yazılır; **sonrakı sezonlar avto silinmir** — sahib xəbərdarlıq görür: «şaftalı-2027-də N qeyd var, sərhəd dəyişəcək».
- B4. **Sezon seçici** — Maya tabında: `cari | keçmiş sezonlar ▾`. Bu B-dədir, ayrı deyil: bağlama **bu olmadan datanı ekrandan gizlədir** (bu gün başlanğıcı irəli çəkəndə baş verən problemin eynisi).
- B5. **Amber təklif** (tətik yox): «[məhsul] yığımı bitib görünür — sezonu bağlayaq?» Şərt: sortların yığım pəncərəsi bağlanıb (D-dən sonra aktivləşir) VƏ 30 gündür yeni yığım faktı yoxdur.
- B6. Xərc qeydində **sezon sətri**: «Bu qeyd [Alma 2026] sezonuna düşür» + bağlı sezona düşürsə amber: «bu sezon bağlıdır — maya X → Y ₼/kq dəyişəcək · [yenidən aç] / [yeni sezona yaz]».

### Yoxlama qapısı B
1. Bağla → aç → bağla dövrəsi işləyir; audit izi tam (kim, nə vaxt, maya, səbəb).
2. Bağlananda sezon seçicidə görünür — **data gizlənmir**.
3. Avto-açılan növbəti sezon invariantları pozmur (boşluq/üst-üstə düşmə yox).
4. Bağlı sezona xərc yazmaq cəhdi amber verir, səssiz keçmir.
5. Operator/Aqronom rolunda bağlama düyməsi **görünmür** (R-21 qapısı).
6. Mobil + localStorage + JS-ERR.

---

## 5. MƏRHƏLƏ C — hektar bölgüsü + paralel sezon bölgüsü

**Şərt: rəqəmlər DƏYİŞİR — gözlənilən istiqamətdə.** C-dən əvvəl A və B təmiz keçmiş olmalıdır, yoxsa dəyişikliyin səbəbini ayırd edə bilmərik.

### Tapşırıqlar
- C1. **Bağ xərci → kvartallara: hektar payı.** İndi çəki payıdır. Kvartal→sort bölgüsü **çəki payı olaraq QALIR** (eyni məhsul, eyni texnologiya — FAO şərtinə uyğun; sahib təsdiqi).
- C2. **Ortaq (hədəfsiz) xərc** → məhsulların **əkin sahəsi** payı ilə, xərcin tarixindəki real əkinə görə (§1a).
- C2b. **Əhatə olunan sahəyə görə bölgü** (§Düzəliş №2): iş qeydinin əhatə etdiyi cərgə/kvartal sahəsi üzrə — alma payı alma sezonuna, şaftalı payı (sezonu bağlı/məhsul yoxdursa) **«məcburi artıq sərf»** sətrinə, mayadan kənarda.
- C3. **Bağlı məhsulun ortaq-xərc payı → onun AÇIQ sezonuna.** Məhsul bağda yoxdursa (0 ha) pay verilmir. Açıq sezon yığımsız bağlanırsa → dövrün xərcinə, amber ilə (§1c).
- C3. **Bağlı məhsulun payı → onun AÇIQ sezonuna.** Məhsul bağda yoxdursa (0 ha) pay verilmir. Açıq sezon var, amma yığımsız bağlanırsa → pay **dövrün xərcinə** (Ziyan), amber ilə (§1c).
- C4. **Maya izahatında bölgü qaydası görünür:** «ümumi bağ xərci — ha payı 45,5% · şaftalı-2027 sezonuna» (izahat sütunu artıq var, mətn dəyişir).
- C5. R-07 qayda mətni Backend Handoff-da yenilənir.

### Yoxlama qapısı C
1. **11 000 ₼ misalı əl ilə yoxlanır:** 10 ha alma / 1 ha şaftalı → 10 000 / 1 000 ₼ (əvvəl 10 476 / 524).
2. Şaftalı misalı: bağlı şaftalı-2026 pay almır, şaftalı-2027 alır.
3. Kvartal→sort çəki bölgüsü **dəyişməyib** (nöqtəvi assert).
4. Sort-hədəfli xərc **dəyişməyib** (birbaşa sorta gedir).
5. Cəm invariantı: bölünən payların cəmi = ilkin xərc (qəpik-dəqiq, son pay qalığı götürür).
6. **Reqressiya:** maya zəncirinin bütün yoxlamaları (Checklist #29–40 + Maya sətirləri) yenidən icra olunur — R-07 işləyən koddur, ona görə tam run.

---

## 6. MƏRHƏLƏ D — yığım pəncərəsi + məxrəc xəbərdarlığı

### Tapşırıqlar
- D1. Sort yığım pəncərəsi (§2.2): Reyestr → Sortlar tabında aktiv bağ üçün `from`/`to` + istəyə bağlı 1-ci/2-ci/3-cü yığım (faiz + tarix). Faizlərin cəmi 100 deyilsə amber, blok yox.
- D2. Əkmələr səhifəsində pəncərə görünür: «Fuji · gözlənilən yığım 01–25 oktyabr».
- D3. B5 amber təklifi aktivləşir (pəncərə + 30 gün qaydası).
- D4. **Maya yanında məxrəc xəbərdarlığı:** «məxrəc şübhəlidir — satış yığımı 59× üstələyir» (indi yalnız «Məhsul qalığı» kartında var, maya rəqəminin yanında yoxdur). Formula: `satılan kq / yığılan kq ≥ 2` → amber.
- D5. Checklist yeni sətirlər · **MOBİL ×4 batch rebuild** (mərhələ sonu qaydası) · wiki sinxronu.

### Yoxlama qapısı D
1. Pəncərə yazılır, persist olunur, əkmə səhifəsində görünür.
2. D4 siqnalı sahibin real datasında çıxır (105 kq yığım ↔ 6 220 kq satış → 59×).
3. Pəncərə **mayaya təsir etmir** (nöqtəvi assert: pəncərə dəyişdi → ₼/kq dəyişməyib).
4. Mobil ×4 round-trip + parse-assert PASS.

---

## 7. Risklər

| Risk | Təsir | Nə edirik |
|---|---|---|
| R-07 işləyən koddur (48/48 reqressiya) | maya bütün ekranlara yayılır | C ayrı mərhələdədir; A-da rəqəm dəyişmir → C-də dəyişən yalnız bölgüdür |
| Maya tabı DOM həddi (~1 560, hədəf ≤1 500) | «yavaşdır» şikayəti qaytarır | sezon sətirləri kompakt; hər mərhələdə DOM ölçülür |
| Miqrasiya səhvi | 36 xərc qeydinin sezon aidiyyəti itər | A3-dən əvvəl snapshot; A-nın qapısı «rəqəm eynidir» |
| Yenidən açma sonrakı sezonları pozur | sərhəd sürüşür, qeydlər yerini dəyişir | B3 xəbardarlıq + auditə; avto-silmə YOX |
| Sahib real sezon tarixlərini düzəltməsə | 08.07 miqrasiya dəyəri qalır (səhv sərhəd) | «köçürülmüş» nişanı + A4 xəbərdarlığı |

**«AÇILIŞ XƏRCİ» — LƏĞV OLUNDU (sahib qərarı 22.09).** Sahibin əsası mənim arqumentimdən güclüdür: «yalançı 12 000 ₼ yazıb ümumiləşdirsəm xərc kateqoriyasındakı şəffaflıq itəcək — işçiliyə nə qədər, logistikaya nə qədər getdiyi bilinməyəcək». Maya rəqəmi «dəqiq» olar, xərc strukturu **daha yalan** olar — pis mübadilə.

Qəbul edilən nəticə: 2026-nın mart–iyun xərcləri sistemdə yoxdur, maya o hissə üçün **bilərəkdən əskikdir**. Alternativ (tələsik deyil, sahibin əl işi): həmin qeydləri real kateqoriyaları ilə «köhnə qeyd» semantikası ilə retro yazmaq — pul hərəkəti yaratmır.

---

## 8. Əhatədən kənar (v2 / qeyd)

- İki mərhələli maya (istehsal / yığımdan sonra) — **lot + partiya qatı artıq edir**.
- Sezon-sezon müqayisə hesabatı — v2 (şərti: sezon açarı v1-dən qeydlərdə var).
- Mass balance hesabatı (yığılan + alınan + açılış = satılan + ziyan + qalıq) — D4 onun yüngül variantıdır.
- **IAS 2.13 «normal güc»**: pis məhsul ilində sabit xərc kq-a şişir; standart onu orta məhsuldarlıqla yükləməyi deyir. app-da D-12 proqnozu bunun üçün hazır alətdir. **Qeyd kimi saxlanır** — caveat: IAS 2.13 hüquqi olaraq yığımdan sonrakı emala aiddir, bağ xərcinə tətbiqi analogiyadır.
- Sort × sezon xərc obyekti — yalnız Trimble Farm Works opt-in kimi edir; real ehtiyac yaranarsa SAP-ın «alt-sezon» modeli ən yaxın nümunədir.
- Sərt lot bağı (Agromanagerin qaimə modeli) — GlobalG.A.P. tələb etmir; sertifikat alan müştəri üçün opsional rejim ola bilər.
