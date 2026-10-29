---
title: "SRS §01 — Domain Model (entities, torpaq iyerarxiyası)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, domain-model, entities]
---

# §01 — Domain Model

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.17-er-hub]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Mənbə: discovery transkripti (real bağ sahibi) + prototip kodu + wiki konseptləri. Hər qayda path-dən fakt-əsaslıdır. ID = **UUID**; hər tenant-cədvəldə `org_id` ([[decisions/0008-multi-tenancy-org-scoping]]).

## 1. Torpaq iyerarxiyası
`Bağ → Meyvə(derived) → Kvartal(L2) → Seksiya(L3, optional) → Cərgə → Ağac/Tənək`

**Qaydalar:**
- **Meyvə** rigid səviyyə deyil — Bağ altında **törəmə adlandırma qatı**; kvartallar **meyvə üzrə** nömrələnir ("Şaftalı bağı · 1-ci kvartal"). Default kvartal tək-meyvəli, amma bir kvartalda 2 meyvə mümkündür (nadir) → məhsul da sort kimi **(cərgə×seksiya) seqmentində** həll olunur.
- **Seksiya və Cərgə perpendikulyar oxlardır** (parent→child yox): cərgə bütün kvartal uzunu gedir və hər seksiyadan keçir; **atomik ünvan = seqment (Cərgə N × Seksiya M)**; cərgələr seksiyalar boyu **yenidən nömrələnmir**.
- **Cərgə sayı sabit deyil (15–150, sahibin seçimi — heç vaxt hardcode)**; kvartal başlanğıc nöqtəsi konfiqurasiya (kənd/meşə/çay tərəfi).
- **Seksiya = opsional**, sahibin təyin etdiyi uzununa texnika-dönüş kəsiyi (5–9m boşluq), **istənilən uzunluqda** — sabit ">100m" qaydası YOX. Seksiyasız kvartallar (300m düz) dəstəklənməli. Kəsiklər kvartal-eni patterndir, hər cərgəyə **clip** olunur (qısa cərgə son seksiyaya çatmaya bilər — xəta yox).
- **seksGap = torpaq, əkin deyil**: əkilən uzunluq = Σ seksiya uzunluqları; sahə (area) boşluqları da əlavə edir (100+100m + 8m → 200m əkilən / 208m torpaq).
- **Kvartal indeksləmə dinamik (meyvə qrupu daxilində)**: 7-dən sonra əlavə → 8, köhnə 8→9; daxili data (cərgə, material) itmir, yalnız indeks dəyişir; köhnə jurnallar tarixi adı saxlayır (kağız-dəftər prinsipi). *(prototipdə hələ append-only; insert-between → §03 açıq.)*

## 2. Entities (əsas)

**Bağ** (Orchard/Enterprise): ad, fiziki yer; land tree kökü; öz **kassa**sı (per-business-unit); area(ha) derived; sezon başlanğıc tarixi (manual, per-bağ). → Təşkilat (AgroŞəfa MMC, tək tenant) altında; çox Kvartal; bağlararası köçürmə (alacaq/verəcək).

**Kvartal** (L2): `bağ(fk), meyvə, label, product, rows(15–150), rowLen, rowSpace(cərgə arası), treeGap(ağac arası)`; optional `rowGroups:[{count,len,tpr}]` (qarışıq uzunluqlu cərgələr), `seksiyalar:[{label,len}]`, `seksGap`, `rowSorts`; `createdBy`+history; **area & ağac sayı derived (saxlanmır)**; start point config. → çox Cərgə; opsional Seksiya; `KvartalMeta`(tenure/lease/suvarma); Əkmə/Sahə işi/Material referans edir. **Yaradıldıqdan sonra editable + impact analysis** (məhsul dəyişikliyi mövcud əkmə ilə BLOKLANIR; cərgə azalması aralıqdan kənar əkmələri clip/silir; seksiya sayı dəyişikliyi seksIdx əkmələri re-target edir).

**Seksiya** (L3, optional): `label, len`; material-izləmə səviyyəsi DEYİL. → Kvartal altında; Cərgəyə perpendikulyar; per-seksiya sort sayları (`rowSorts`).

**Cərgə** (Row): stabil nömrə (seksiyada restart olmur); uzunluq (row groups); per-interval ağac/cərgə sayı (**qeydə alınmış say geometrik təxmini əvəz edir; yalnız təxmin "≈" daşıyır**). → Kvartal altında, bütün seksiyalardan keçir; Ağac saxlayır; >1 sort daşıya bilər (70 ağac = 46 Golden + 24 Fuji); whole-row + per-cərgə material.

**Ağac/Tənək**: ən alt vahid; product+sort; **İKİ müstəqil yaş** — ümumi yaş (alınarkən) VƏ bu bağda əkilmə ili; eyni cərgə qarışıq yaşlı ola bilər. Ağac yaşı **sərbəst ədəd** (0=qələmə/toxmacar). → əkmədə aqreqasiya; derived "sahədə işlək" material sətri; loss qeydləri (canlı say = qeyd − itki).

**Əkmə** (Planting): `id, sort, product, kvartalId(fk), seksIdx(null=whole row), rowRanges:[[from,to,overrideTrees?]], plantYear, plantDate, treeAge, lifespanYears, createdBy`. **2 rejim:** *Mövcud əkinin qeydi* (retrospektiv, default — anbar hərəkəti YOX, ting yoxlaması yox; real bağ onboarding) və *Yeni əkin* (ting anbardan yoxlanıb çıxılır). Multi-interval (pollinator sətirlər tək-interval). **Conflict guard:** eyni-seqment/whole-over-whole overlap BLOKLANIR; seksiya-scoped over whole-row = auto-split carve-out (audited). → N Mövsüm törədir; seksiya-split rowSorts read-time derived.

**Mövsüm** (Crop Season): `year, plan(yield), actual(kq), income, status(tamamlandı/davam edir/planlaşdırılıb), note`; first-class (perennial fərqləndirici). Yığım faktı **məcburi sort+kq breakdown** ilə bağlanır → per-sort maya mənbəyi. *(lifespanYears default: Alma25/Üzüm30/Şaftalı18; Armud/Nar → §00 açıq.)*

**Sort** (Variety): ad (owner əlavə edir, sistem standart deyil); rəng (deterministik palitra); yetişmə, saxlama(ay); **per-sort maya**. → (cərgə×seksiya) seqmentində qeyd; hədəfli xərc yalnız öz sortuna, paylanan xərc **çəki payına** görə.

**Material/Anbar element**: `id, name, unit, qty, state(sahədə/anbarda/yararsız), loc, price, crop?(ting), kvId?/rowRange?, buy:{docNo MA-###, farm, type(Sərmayə/Məsrəf), pay(Nağd/Köçürmə/Nisyə), party, unitPrice, amount, date}`. Katalog: parsinka, anker, məftil, tros, şlanq, gripler, ana xətt turba, ting. → Cərgəyə (whole-row) VƏ ya Kvartala (ana suvarma xətti) bağlanır. Alış `buy.type`-a görə Sərmayə/Məsrəf ledgerinə axır. *(Detal → §06.)*

**KvartalMeta / İcarə**: `tenure(Mülkiyyət/İcarə/İcarə(pai)/Subicarə), owner(torpaq sahibi)?, leaseFee(₼/ha/il)?, leasePay(İllik/Rüblük)?, Müqavilə№?, başlama?, bitmə?(≡leaseEnd — §07 dedup), suvarma, waterSrc?`. → bir per Kvartal; Mülkiyyət olanda lease sahələri boş; <180 gün/keçmiş xəbərdarlıq banneri. *(Kanonik tenure sxemi → §07.)*

**Göl**: `id, name, cap, source, serves, status, level%`. → hansı gölün hansı kvartalı suvardığını map edir; 3 suvarma tipi (Damla/Su çəni/Kanal).

**İşçi/İşçi kateqoriyası**: aylıq işçi (ad, vəzifə, aylıq maaş, ödəniş günü); kateqoriya (Günəmuzd 25–30₼/gün / Aylıq / Alətli 35₼); **per-worker daily rate (per-crew YOX)**; kateqoriya adları konfiqurasiya. → Sahə işi crew sətirlərinə; əmək xərci = Σ fərdi sətirlər.

**Finance record / Nisyə / User / Audit entry** → §04 / §08.

## 3. Maya dəyəri (bu bölmədə xülasə; tam → [[decisions/0009-finance-cost-model]] + §04)
- Yalnız **Məsrəf** maya-ya girir; **Sərmayə xaric**.
- Xərc kvartala (və ya kvartallara bölünüb) düşür → kvartal daxilində sortlara **yığım ÇƏKİ payına** görə paylanır; hədəfli xərc yalnız öz kvartalının/sortunun.
- **Hər sort üçün 2 səviyyə:** kvartal üzrə maya + ümumi bağ üzrə maya.
- Yığımdan əvvəl planlanan yield çəkisi ilə **təxmin (≈)**.

## 4. Universal qaydalar
- **Heç nə silinmir** — status: qaralama → təsdiqlənmiş → ləğv/void; "Sil" yox "Ləğv et"; audit məcburi.
- **Balanslar saxlanmır** — qeydlərdən derived (ləğv öz təsirini geri açır).
- **Pul = bigint qəpik, çəki = gram integer** (float qadağan).
- Konfiqurasiya edilə bilən lüğət (Kvartal/Parsel, Seksiya/Blok, işçi kateqoriyaları, sort adları, AKEA 10m) — hardcode yox.
