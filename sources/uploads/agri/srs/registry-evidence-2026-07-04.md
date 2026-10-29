---
title: "Açıq registr — uploads mənbə axtarışının nəticələri (sübutlar)"
type: evidence
status: stale
created: 2026-07-04
updated: 2026-09-24
tags: [srs, registry, evidence, uploads]
---

# Açıq registr suallarına mənbə cavabları (2026-07-04)

> ⚠ **Köhnəlib (LINT 2026-09-24):** 2026-07-04 sübut snapshot-dır. Buradakı «ziddiyyət/owner qərarı lazım» bəndləri sonradan bağlanıb (məs. Kvartal insert-between → ⚡#10 RƏSMİDİR). Kanon: [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3, [[code-sessions/OWNER-QERARLAR]] (2026-09-23/24). Tarixi istinad üçün saxlanılır.

> Mənbə: `Projects/agri/Fayl analizi və wiki/uploads/Master prompta əsasən prototip/` — 50-agent workflow (10 axtarışçı × bütün mənbələr + 40 adversarial verifikator). 71 xam iddia → 37 təsdiq / 3 rədd; cap-dan düşən 31 iddia əl ilə yoxlandı (dublikat + 3 yeni fakt). Bütün cavablar sitatlıdır. **Bunlar prototip/mənbə faktlarıdır — owner qərarı deyil**; registrdə bağlanma owner təsdiqi ilə olur.

## ⚠️ SRS ilə ZİDDİYYƏT — owner qərarı MÜTLƏQ lazım

### Q9-b: Kvartal insert-between
- **SRS/registr indiki hal:** "MVP append-only, insert-between deferred" (köhnə wiki `Orchards and Land.md:35`-ə əsaslanır — **stale**).
- **Mənbə faktı 1 (tələb):** transkript: *"7-ci kvartaldan sonra yeni kvartal əlavə edilsə → avtomatik 8ci olur, köhnə 8ci → 9a sürüşür … daxili data itmir — yalnız indeks dəyişir"* (`sahe_kesfi_transcript.txt`).
- **Mənbə faktı 2 (implementasiya):** son prototipdə VAR — wizard step 1 "Sıra nömrəsi — meyvə qrupunda mövqe", *"N-ci — araya salınır, sonrakılar sürüşür"*; sonrakı kvartallar avto yenidən nömrələnir + history + audit + material loc yenilənməsi (`agri FMS.dc.html:3955–4200`, `wiki/log.md:285`). Yalnız SİLMƏDƏ renumber yoxdur.
- **Nəticə:** SRS-in "deferred" mövqeyi mənbə tələbi və işlək prototiplə ziddiyyətdədir → owner: MVP-yə daxil olsun, yoxsa şüurlu deferred qalsın?

## ✅ Tam cavab tapılanlar

### Q3 — Lifespan defaults (yarısı)
- **Armud = 25 il, Nar = 20 il**: `ekmeLifeDef = { 'Alma':25, 'Üzüm':30, 'Şaftalı':18, 'Armud':25, 'Nar':20 }` (`agri FMS.dc.html:2734`; fallback: `e.lifespanYears||ekmeLifeDef[prod]||25`).
- Sort atributları cədvəli: sütunlar `['Sort','Məhsul','Yetişmə','Saxlama (ay)']` — Yetişmə = mövsüm etiketi (Payız / Yay sonu), Saxlama = ay-aralığı: Golden 6-8, Fuji 7-9, Gala 4-6, üzümdə "—" (`agri FMS.dc.html:2508–2514`). Yalnız 5 sort; Gülöyşə (Nar) atributsuz. **Açıq qalan:** atributların icazəli dəyər aralığı (validasiya) rəsmiləşməyib.

### Q5 — İtki qranulyarlığı
- İtki **ƏKMƏ səviyyəsində**: modal (say ≤ mövcud, tarix, səbəb: Quruma / Çıxarılma / Zərərverici-xəstəlik / Şaxta-dolu); data `{ekmeId, qty, reason, date, who, when}`; canlı say = qeyd − itki; cərgə/seksiyaya paylanmır — **sənədləşmiş şüurlu məhdudiyyət** (`agri FMS.dc.html:2736–2742, 2249–2266, 4480–4497`; `Backlog.md:54–55`; `log.md:288–290`).

### Q6 — Rollup dəqiqliyi + cərgə-material
- **Rollup:** P7 (2026-07-03) bağlanandan sonra kvartal/bağ ağac sayı **əkilmiş/qeydə alınmış** saydan (recorded wins); geometrik yalnız "tutum ≈N" (`log.md:256–258`). Köhnə `Orchards and Land.md:27–30` "hələ geometrik" qeydi stale-dir.
- **Cərgə-material:** interval qeydləri `rowRange` ilə dəqiq per-row; kvartal-səviyyə qeydlər ≈ allokasiya (Anker/Gripler cərgə sayına, qalanı uzunluq-payına); wizard qeydləri avto `rowRange:[1,N]`; **per-row consumption ledger qəsdən qurulmayıb** (C13 "fake precision") — istehlak tarixçəsi Sahə işləri jurnalında (`log.md:151–172, 199–202, 354–369`; transkript: "konkret cərgəyə baxılanda tam siyahı; anbara baxarkən kvartal yetərli").

### Q9 — üç alt-sual
- **"Bağ sahəsi" KPI:** son prototipdə **YOX** — qəsdən çıxarılıb (`Dashboard.md:14` "intentionally omitted"); dashboard = 8 maliyyə göstəricisi (2×4). Köhnə screenshot-lardakı "20.1 ha" kartı və `kpis` massivi ölü kod/köhnə iterasiyadır (verifikator: template-də render olunmur, real sıra `finRow`).
- **Insert-between:** yuxarıda — ZİDDİYYƏT bölməsi.
- **Terminologiya statik mətn:** `tt()` render-vaxtı selektiv əvəzləmə (Kvartal→Parsel, Seksiya→Blok); dinamik mətnləri əhatə edir, bəzi statik cümlələr (məs. cədvəl sütun başlığı `opsHead`, wizard cümlələri) çevrilmir — sənədləşmiş məhdudiyyət (`agri FMS.dc.html:3198–3212, 5009–5068`; `Backlog.md`). SRS-də "tam əhatə" tələbi kimi yazılmalıdır.

### #20 — İcarə avto-generasiya
- Avto-generasiya **YOX**, due-date xatırlatma **YOX**; leasePay yalnız saxlanıb göstərilir. Yeganə xatırlatma: müqavilə **bitməsi** (<180 gün / keçib) (`agri FMS.dc.html:3680–3683, 4102`). **SRS §07 ilə tam uyğun** → deferred qərarı mənbə ilə təsdiqlənir, bağlana bilər.

### #22 — Pai maliyyə modeli
- Pai üçün ayrıca maliyyə məntiqi **YOX** — adi icarə sahələri (leaseFee/leaseEnd/leasePay), pay %/məhsul ödənişi heç yerdə yoxdur (`agri FMS.dc.html:2728, 3951`). **Owner-in "pai = etiket" qərarı ilə tam uyğun** → bağlana bilər. Yan tapıntı: demo datada dropdown-da olmayan 4-cü tip **"Subicarə"** var (`:2572`).

### #26 — İxrac formatı
- Prototip export drawer ("Hesabat ixracı" → "İxrac et"): Hesabat tipi = Ümumi / bağ / sort / kvartal / anbar / nisyə; Dövr; Bağ; **Format = Excel (.xlsx) default + PDF. CSV heç yerdə yoxdur** (`agri FMS.dc.html:4963`; `Decisions.md`: "Reports are not created — read-only screens export"). İxrac yalnız dashboard+audit görünüşlərində (`isExportView`).
- **SRS §09 təklifi "CSV+Excel" idi → prototiplə fərq: owner seçimi = Excel+PDF (prototip) vs CSV əlavəsi.**

### #29 — Tarix formatı
- Dominant: **DD.MM.YYYY** (52 instansiya; audit: `DD.MM.YYYY HH:mm`); narrativ mətnlərdə `dateAz()` → "10 Mart 2019"; ISO yalnız storage. SRS §09 DD.MM.YYYY təklifi prototiplə üst-üstə düşür → praktiki bağlana bilər (narrativ uzun format opsional qeyd olunsun).

## 🟡 Qismən cavab / neqativ fakt (sual daralır, tam bağlanmır)

### Q4 — AKEA hesabatı
- Sütun siyahısı **heç bir mənbədə yoxdur**. Yeganə tələb: 10m parsinka qaydası sistemdə saxlanmalı, "AKEA yoxlama vizitinə hazırlıq üçün hesabat çıxarıla bilməlidir" (transkript). Export tiplərində AKEA yoxdur. → Sütunlar owner-dən.

### #2 — Təhlükəsizlik dəyərləri
- Var: audit append-only ("records are never deleted, only appended", `Audit Log.md:8`), actor avtomatik/override-sız, login + parol-bərpa axını. **Yox:** session müddəti, parol siyasəti, 2FA. → Dəyərlər owner/architect-dən.

### #14 — Məftil cədvəli
- Yaş→sıra cədvəli **YOX**. Mexanizm: manual "Məftil sırası (2→7)" input (min2/max7/default2); norma = sıra × cərgə uzunluğu; artım sərbəst qeydlə ("payızda 3-cü çəkiləcək"). Bug: redaktədə meftilSira 2-yə reset olunur (`agri FMS.dc.html:2716, 2024, 3625`). → Cədvəl owner-dən.

### #15 — Struktur redaktəsi → trellis
- Prototip davranışı: kvartal silinəndə materiallar **xəbərdarlıqsız səssiz silinir** (`:4251`, təsdiq modalı yalnız əkmə/işi sayır `:4246`); cərgə azalanda materiallar möhürlənmiş qalır, avto-korrektə yox; yararsız tam manual. → SRS boşluğu təsdiqləndi; disposition qaydası owner-dən.

### #16 — Vahid konversiyası
- **YOX** — hər materialda tək "Vahid" sahəsi; alış/sərf ayrımı, konversiya əmsalı heç yerdə (html grep boş; köhnə screenshot: "Yeni material" = Ad + Vahid). → **MVP tək-vahid LOCK təklifi mənbə ilə güclənir.**

### #17 — Lot/expiry/ting
- Satış cədvəlində "Məhsul (+lot)" görüntüsü (LOT-####), amma yeni satışda lot = sənəd№+tarixdən düzəlmə görüntü sətri — formal entity yox (`:2904`); anbar pseudo-batch = `loc|price` qruplaşması (`:3588–3590`); **expiry/FEFO heç yerdə yox**; ting mənşəyi yox; **ting yaşı VAR** — sərbəst rəqəm, iki yaş: ümumi + bu bağda (`Plantings and Seasons.md:14,39–40`; transkript; `Land Hierarchy.md:113`). Backlog: "partiya (FIFO) qiymət uçotu" açıq bənd.

### #18 — Reorder-point
- **YOX** — yalnız əkmə anında kifayətlilik yoxlaması ("✓ Anbarda kifayət edir"); threshold-əsaslı xəbərdarlıq heç yerdə. → Deferred namizədi.

### #21 — İcarə haqqı bazası
- leaseFee = manual dərəcə **₼/ha/il**, heç vaxt sahə ilə vurulub məbləğə çevrilmir; maliyyədə icarə xərci maddəsi yox; müqavilə blokunda sahə yox. → Hesablama bazası (derived vs müqavilə ha) prototipdən müəyyən edilə bilmir; owner-dən.

### #23 — lease_contracts / kadastr
- Entity **YOX** — flat sahələr (bağ kartı lease bloku + kvartal metası); il-üzrə fee, skan, fiz/hüquqi ayrımı, kadastr **heç yerdə yox**. SoftFarm analizi namizəd sayır: landlord AP-uçotu, ownership share %, contract-type enum, legal-vs-actual area. → AZ kadastr tələbi owner-dən.

### #24 — Operator masking
- Prototip matrisi modul-səviyyə: Operator Gəlir=0, Xərc=0, Bağlar&Torpaq=0, İstifadəçilər=0, Audit=0 (`:2472–2477`); sahə-səviyyə masking yox; matris Ödənişlər/Reyestri əhatə etmir; Operatora açıq Əməliyyatlarda material sərfi maya görünürlüyü ünvanlanmayıb. → SRS §02 (approved) bunu üstələyib; qalan: dolayı sızma yolları (Reyestr balans sütunu) owner təsdiqi.

### #30 — Əlçatanlıq
- Var: **tap targets ≥ 44px**, telefonda üfüqi daşma qadağan, cədvəl → kart/scroll-wrapper; Inter + tabular-nums (`prototip CLAUDE.md:11–12,18`). **Yox:** WCAG kontrast, baza font ölçüsü. → §09 təklifi (WCAG AA + ≥16px) qismən mənbə dəstəyi ilə qalır.

### #32 — §08 paketi
- **Sənəd № scope = növ-üzrə**: GS-/MS-/SR-/KS- (fallback FN-), Sİ- (sahə işi), ÖD- (ödəniş); nömrə = növün say+1, 3-rəqəm padding (`finDocNo`, `:2897, 4651–4653, 4940`). Davam qeydi sənəd №-yə istinad edir.
- **Void:** silinmə yox → status "ləğv" (solğun/üstxətt); yalnız pending ləğv olunur; səbəb məcburi; materiallar tam anbara qayıdır; audit "ləğv edildi" sətri; balanslar derived → təsir avto geri açılır (`log.md:322–324`; `Decisions.md`; `:4689–4703, 4946–4954`).
- **Yox:** gap siyasəti (silinmə olmadığından praktikada yaranmır, amma sənədləşməyib), **bloklanmış-cəhd jurnalı** (heç yerdə).

## ❌ TAPILMADI (mənbələrdə heç nə yoxdur)
- **Q7** bad-debt/write-off · **Q10** concurrency (heç bir qeyd) · **#19** təmir-qayıtma ("Təmir" yalnız xərc kateqoriyasıdır) · **#25** icarəyə vermə (yalnız SoftFarm-da əks-istiqamət — bizim landlordlara ödəmə) · **#27** performans hədəfləri · **#28** hosting/backup/monitorinq · **#31** API paketi (yalnız master promptda UI-cədvəl pagination qeydi — API deyil).
→ Bunlar üçün cavab yalnız owner/architect qərarı ilə mümkündür.

## Rədd edilmiş iddialar (yanlış çıxdı — arayış)
1. "Dashboard-da Bağ sahəsi KPI var" — ölü kod + köhnə screenshot; render olunmur.
2. "Insert-between prototipdə yoxdur" — SƏHV: yaratmada var (renumber+audit); yalnız silmədə yoxdur.
3. "Kvartal/bağ rollup hələ geometrik (P7 açıq)" — stale: P7 2026-07-03 bağlanıb, planted-based.
