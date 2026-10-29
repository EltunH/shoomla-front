---
title: "Cavab gözləyən qərarlar — tək səhifə"
type: checklist
status: active
updated: 2026-09-26
tags: [owner, qərar, cavab]
---

# Cavab gözləyən qərarlar (2026-09-26)

**Necə cavab verəsən:** hər sualın altındakı **«Cavabın:»** sətrinə yaz: `a`, `b` və ya öz sözünlə. Default-la razısansa, «a» yazmaq kifayətdir, boş da saxlaya bilərsən. Yeni sessiyada cavabları [[OWNER-QERARLAR-2]]-yə köçürəcəyəm (owner 2026-09-26: yeni qərarlar yeni faylda, uzun [[OWNER-QERARLAR]] arxivdir); fərqli olanları koda tətbiq edəcəyəm. Sıra (OWNER-QERARLAR §26 q.9): üslub pilotuna baxış (aşağıda §27, §28) → qalan modullara yayım → satışın SL-4 addımı. ~~sonra satışın SL-4 addımından davam edəcəyəm~~ — 2026-09-26 sıra dəyişdi.

**Vacib:** bütün bu sualların **default-u artıq kodda işləyir**. Sənin cavabın yalnız «a»-dan fərqli olanda iş yaradır.

---

## 🔴 1. Ən vacib: onsuz heç bir bağ sistemi işlədə bilməz

### §23 Q1 — Frontend-i kim yazır? (A4)
Backend demək olar ki, hazırdır (API + OpenAPI), amma **istifadəçi ekranı yoxdur**. Hosting də yoxdur (A2).
- a) Sən və ya komandan ayrıca yazır.
- b) Mən `agri-web/` qovluğunda Figma MVP dizaynı əsasında yazım. Bunun üçün ayrıca plan və texnologiya seçimi lazımdır.

Cavabın: **b — Claude yazacaq, amma dizayn işi hələ gedir** (owner 2026-10-05, [[OWNER-QERARLAR-2]] §33); dizayn bitənə qədər başlanmır

---

## 🟠 1a. Kod üslubu pilotu — bax və de (2026-09-26, [[OWNER-QERARLAR-2]])

Sənin ILoyal nümunənə görə `land` modulu yenidən yazıldı: cədvəl/sütun adları `TABLE_X`-dən, route və param `ROUTES`-dan, UUID pipe tək sabit, tiplər `models/`-da. Kod `style-constants` branch-ındadır, commit yoxdur. Tam gate: 2656/2657 (tək xəta test bazasının mühitidir).

### §27 — Pilot üslubu bəyəndinmi? Qalan 10 modula yayım?
- **a) Bəli, eyni üslubla yay** (qalan: `@Entity` 38 · `@Controller` 33 · `@Param` 57 · UUID pipe 55 · `FarmScoped` literal 90).
- b) Fərq var — hansı bənd (a–h, [[OWNER-QERARLAR-2]] §27)?

Cavabın: a

### §28 — Relation-lar (`@ManyToOne`) hər FK-ya, yoxsa lazım olanda?
- **a) Yalnız bir oxunuşa lazım olanda** (sınaq: kompozit FK ilə işləyir, başqa org görmür).
- b) Hər FK-ya.

Cavabın: a

---

## 🟠 2. Növbəti iş: mən default ilə başlamışam

### §25 Q1 — accounts-dan sonra backend-də nə?
- **a) Satış (GS-)** ← **kodda başlanıb**: SL-1…SL-3 hazırdır, `sales` branch-ındadır, push olunmayıb.
- b) Aylıq maaş (MW-) əvvəl.

Cavabın: a

### §25 Q2 — Satışa nə daxil olsun?
- **a) Yalnız məhsul satışı** (sort və ya «Digər məhsul», kq × ₼/kq, kanal, müştəri; nağd / nisyə / köhnə qeyd) ← **kodda**. «Xidmət/Digər gəlir», beh, qalıq xəbərdarlığı və ixrac sonraya qalır.
- b) «Xidmət/Digər gəlir» də indi olsun.

Cavabın: a

### §23 Q2 — MVP-1-dən sonra backend-də birinci iş
- **a) accounts minimumu** ← **kodda, `main`-dədir**: ÖD- ödəniş, tərəf balansları, haqq ödənişi.
- b) Başqa sıra.

Cavabın: a

---

## 🟡 3. Hesablaşmalar (§24): kodda default ilə işləyir

**§24 Q1 — «Veriləcək» işçi haqqı kimə ödənir?** Briqadanın adı yoxdur.
- **a) Qeyd-qeyd:** hansı Sİ- sətrinin haqqı ödənir, o seçilir; tərəf yoxdur ← **kodda** (`POST /v1/payments/wages`).
- b) «Veriləcək» seçiləndə briqadir/işçi məcburi olsun, borc onun balansına yazılsın.

Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§24 Q2 — Bir ödəniş bir neçə borcu bağlayanda**
- **a) Bir ÖD, çox hədəf** (spec kimi) ← **kodda**.
- b) Hər borca ayrıca ÖD (prototip kimi).

Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§24 Q3 — Ümumi ödənişlə örtülmüş borc ləğv olunarsa**
- **a) Olar**, ödənən hissə avansa keçir. Konkret həmin borcu hədəfləyən ödəniş varsa, borc ləğv olunmur (423) ← **kodda**.
- b) Hansısa ödənişlə örtülən borc heç ləğv olunmasın (prototip kimi).

Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§24 Q4 — Menecer ödəniş edə bilərmi?**
- **a) Yalnız işçi haqqını ödəyir** ← **kodda**. Ödənişi ləğv edə bilmir.
- b) Heç ödəmir.

Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

---

## 🟡 4. Maliyyə və kassa

**§21 — Bağlararası köçürmə ləğv oluna bilərmi?** Bu, LINT tapıntısıdır: spec «olunmur» deyir, kod isə ləğv edir.
- **a) Kod kimi:** səbəblə ləğv olunur. Alan bağ pulu xərcləyibsə, 409 qaytarır ← **kodda**.
- b) Spec kimi: ləğv olunmur, düzəliş əks-köçürmə ilə edilir.

Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§17 Q1 — MVP-1 kassası:** Məsrəf/Sərmayə, kassa açılışı, KS- mədaxil/məxaric/köçürmə, R-01 ← **kodda**. Qeyd: «ÖD- MVP-2» deyilmişdi, amma artıq kodda var (§23).
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§17 Q2 — Kassanın açılış qalığı:** hər bağa bir dəfə `OPENING` qeydi yazılır; ləğv edilib yenidən yazıla bilər ← **kodda**.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§17 Q3 — Maya dəyəri MVP-1-də?** Yox, sonraya qalır (xərclər hədəfi ilə yazılır) ← **kodda**.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§19 — 100 KB-dan böyük sorğu:** **a) 400 `BAD_REQUEST`** ← **kodda**. b) Yeni 413 kodu əlavə olunsun.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

---

## 🟡 5. İdxal (§18, §20)

**§18 Q1 — İdxal necə işləsin?** **a) Sinxron CSV**: ya hamısı yazılır, ya heç biri; `dryRun` var; hədd ~100 KB ← **kodda**. Tam fayl ~2 saniyə çəkir. b) Fon işi (BullMQ).
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§18 Q2 — Eyni adlı kontragent/işçi artıq varsa?** **a) Toxunulmur**, «ötürüldü» siyahısında göstərilir ← **kodda**. b) Prototip kimi, boş sahələri doldursun.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§18 Q3 — İşçi şablonu:** `Ad;Soyad;Vəzifə;Maaş ₼;Ödəniş günü;Cins (Kişi/Qadın)` ← **kodda**.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§18 Q4 — Açılış borcu şablonu:** `Tərəf;Növ (Təchizatçı/Müştəri);Məbləğ ₼;Tarix;Qeyd`. Təchizatçıya biz borcluyuq, müştəri bizə borcludur ← **kodda**.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§20 Q1 — Səhv idxal olunmuş açılış borcu necə düzəldilsin?** **a) Sonra** (siyahı + ləğv); indi yoxlamanı `dryRun` ilə etmək olar ← **kodda**. b) Siyahı + ləğv indi əlavə olunsun.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

**§20 Q2 — Açılış borcu olan tərəf silinə bilərmi?** Sənin **B3** qərarın artıq tətbiq olunub: balansı sıfır olmayan tərəf silinmir (422) ← **kodda**.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

---

## 🟡 6. Anbar və əkmə

**§22 — Tingi canlı əkmədə olan ting materialı silinə bilərmi?** **a) Yox** (422); əvvəl əkmə silinməli və ya material deaktiv edilməlidir ← **kodda**. b) Silinsin, əkmə silinəndə material bərpa olunsun.
Cavabın: a — default (owner 2026-09-26: «kodda olanlar və əsaslandırılmış cavablar yaxşıdır, qalsın»)

---

## 🟡 7. Sahə işləri (§16)

- **Q1:** N2 gündəlik davamiyyət MVP-1-də **var** ← kodda.
- **Q2:** Operator haqq rəqəmlərini **görmür** ← kodda.
- **Q3:** Norma «adam-gün»-ə **aylıq işçilər də daxildir** (prototip kimi) ← kodda.
- **Q4:** Operator kvartal siyahısını **oxumur** (frontend gələnə qədər) ← kodda.
- **Q5:** Tamamlada fakt **0 ola bilməz** ← kodda.
- **Q6:** Gələcək tarixli iş **tamamlanmır** ← kodda.

Cavabın (fərqli olanı yaz, məs. «Q3 b»):

---

## ℹ️ 8. Mənim öz texniki qərarlarım (məlumat üçün; razı deyilsənsə yaz)

Bunlar owner sualı deyil, arxitektura seçimləridir. Hamısı ölçü və ya mənbə ilə əsaslandırılıb:

1. **İşçi haqqı ödənişinin sətir-sətir bölgüsü saxlanır** (`payment_targets.amount`). Səbəb ölçüdür: köhnə üsul (hər dəfə bütün tarixçəni yenidən hesablamaq) 20 min haqqda cavabı 209–276 ms edirdi, indi 18–27 ms-dir. Tərəf ödənişlərində bölgü saxlanmır, hər dəfə yenidən hesablanır (R-24).
2. **Satış ayrıca cədvəldə deyil, `financial_events`-dədir** (növ `INCOME`), ADR-0009 «bir pul hərəkəti cədvəli» prinsipinə görə. Route ayrıcadır: `POST /v1/finance/sales` (spec `/events` deyir).
3. **Deaktiv tərəfə ödəniş olar** (borcu qalır); silinmiş tərəfə olmaz.
4. **İşçi haqqı ödənişi adı çəkilən hər sətrə çatmalıdır.** Məbləğ ikinci sətrə çatmırsa, ödəniş rədd olunur.
5. **Performans:**
   - jurnal sayğacı 72–100 ms-dən 24–29 ms-ə düşdü;
   - kassa balansı indeksləri ilə 104–111 ms-dən 44–50 ms-ə düşdü;
   - sayım (50 material × 200 partiya) 158–165 ms-dir, büdcədədir. Daha sürətli variant ölçülüb, amma tətbiq olunmayıb, çünki anbar qaydasını ikiləşdirərdi.
6. **Açılış borcunun istiqaməti** (biz borcluyuq / o borcludur) ayrıca saxlanır. Səbəb: tərəfin növü sonradan dəyişə bilər.

Qeydin: razıyam — owner 2026-09-26: «sənin əsaslanaraq verdiyin cavablar yaxşıdı, qalsın»
