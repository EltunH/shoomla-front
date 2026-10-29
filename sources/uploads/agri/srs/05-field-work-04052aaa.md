---
title: "SRS §05 — Sahə işləri (Field Work) — iki-fazalı plan/fakt axını"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, field-work, operations, labor, harvest]
---

# §05 — Sahə işləri (Field Work)

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.06-field-work]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Əməliyyat nüvəsi. Mənbə: prototip `modules/Field Work.md` + `concepts/Field Work and Brigadier.md` (praktiki olaraq kilidli spesifikasiya) + owner qərarları (2026-07-04). **Bir qeyd = əməliyyat** — əməliyyat və əmək tək axında birləşir. RBAC → [[srs/02-roles-rbac]]; maya/əmək → [[srs/04-finance-maya]]; material → §06; entities → [[srs/01-domain-model]].

## 1. Nüvə prinsip: iki faza + dəyişməzlik
- **Səhər plan** (kim → hansı kvartal → hansı iş) *pending* (**gözləyir**) kimi yazılır → **Axşam fakt** ("Tamamla") sonradan əlavə olunur. İki **ayrı addım**.
- **Fərq** (fakt − plan) az-icranı üzə çıxarır.
- **Dəyişməzlik (kağız-dəftər prinsipi):** qeyd **faktdan sonra heç vaxt redaktə olunmur**; yarımçıq qalırsa yarımçıq qalır. Düzəliş = yeni sətir (davam zənciri, §12). Hər gün yeni sətirdir.

## 2. Rollar (RBAC bağı → [[srs/02-roles-rbac]])
- **Operator** səhər planı **yaradır** + axşam **"Tamamla"** (D = yalnız tamamlama). Keçmiş redaktə **yox**. **Ləğv yalnız Menecer/Sahib.** Səhv planı düzəltmək = Menecer/Sahib **ləğv** + Operator yenidən yaradır.
- **Menecer** tam (O Y D L İ); **Mühasib/Baxış** oxu+ixrac; **Mühasib** əməliyyat oxu.
- **Əmək məbləği ziddiyyət deyil:** jurnalda "günəmuzd haqqı" görünür, çünki Operator dərəcələri **özü daxil edir** — bu operational datadır; gizli olan maliyyə **modullarıdır** (Gəlir/Sərmayə/Məsrəf/Kassa), sahə işi yox.

## 3. Səhər plan formu ("Yeni iş qeydi")
Yan-çekmecə forması: **Bağ · Tarix**, ortaq **briqada (crew)**, bir/çox **kvartal sətri**, opsional **material sətirləri**.
- **Crew sətirləri** — hər biri = işçi **kateqoriya + say + gündəlik dərəcə**; kateqoriya Reyestr → *İşçi kateqoriyaları*-ndan **select** (free text yox); dərəcələr sətir-sətir fərqlənir; canlı **günəmuzd haqqı** = Σ say × dərəcə. **Per-worker, per-crew YOX** (6×25 + 2×30 + 35 alətli). → [[srs/04-finance-maya]] §6 əmək.
- **Kvartal sətirləri** — hər biri **öz kvartal + əməliyyat (task) + kəmiyyət + plan mətni** (bir briqada eyni gün fərqli kvartalda fərqli iş görə bilər). "+kvartal" sətir əlavə edir.
- **Kəmiyyət = numerik sahə + vahid** (mətn yox); default vahid task-dan gəlir (§4). **Submit BLOKLANIR** hər ölçüləbilən sətirdə qty > 0 olana qədər (qırmızı ipucu səbəbi izah edir).
- **Sənəd № (Sİ-001…)** — hər qeyd ardıcıl nömrə alır (davam zənciri və audit üçün stabil istinad).
- Saxlama yalnız **səhər planını** yazır → jurnala **gözləyir** (solğun-sarı sətir) kimi düşür.

## 4. Task dəsti & vahidlər (`taskDefs` — sahə dili)
| Task | Default vahid |
|---|---|
| dərmanlama · suvarma · gübrələmə · budama · ot biçini | **cərgə** |
| parsinka basdırma | **ədəd** |
| iplə bağlama | **metr** |
| məhsul yığımı | **kq** (xüsusi axın → §6) |
| Scouting (müşahidə) | **observational (null)** → §7 |
- Briqadir **cərgə sayır, hektar yox** — ha hesabatda geometriyadan derived (cərgə × uzunluq × aralıq). Vahid dropdown edge-case üçün ədəd/metr/cərgə/ha/ton/kq təklif edir.
- Task adları **konfiqurasiya edilə bilən lüğət** (hardcode yox → [[srs/01-domain-model]] §4).

## 5. "Bütün kvartal" auto-hesab
- Sətir başına checkbox: plan qty **kvartal geometriyasından auto** — cərgə→cərgə sayı, ha→sahə, ədəd→ağac sayı, metr→Σ cərgə uzunluğu.
- Sahə kilidlənir (yaşıl): *"Kvartaldan hesablandı — 40 cərgə"*.
- **kq üçün TƏKLİF OLUNMUR** (yığım kütləsi öncədən bilinməz).

## 6. Yığım (harvest) — xüsusi axın (owner qərarı 2026-07-04)
- task = **məhsul yığımı** olanda axşam-fakt "Faktiki kəmiyyət" sətir-sətir **per-sort kq breakdown**-a genişlənir.
- **MƏCBURİ:** hər yığılan sort üçün kq daxil edilməlidir; **sort seçilməsə/kq boşdursa yığım TAMAMLANA BİLMƏZ** (submit bloklanır). Cəmi = Σ sort kq (auto).
- Sortlar kvartalın **rowSorts** (seqment-səviyyə sort bölgüsü, [[srs/01-domain-model]] §2) siyahısından gəlir; çox-sortlu kvartalda hamısı seçilə bilər.
- Bu breakdown = **per-sort maya mənbəyi** → [[srs/04-finance-maya]] §2 (yığımdan əvvəl ≈ təxmin, fakt gələndə dəqiqləşir) + [[srs/01-domain-model]] Mövsüm `actual(kq)`.
- Əmək (günəmuzd haqqı) və yığım kütləsi **bir qeyddə** — "bir qeyd = əməliyyat".

## 7. Scouting (müşahidə) — genişləndirilmiş (owner qərarı 2026-07-04)
- **Observational:** plan qty soruşulmur (mavi qeyd); axşam **məcburi nəticə mətni** ("2-ci seksiyada mildiu əlaməti") + **Baxıldı / Yarımçıq** seçimi; **Fərq = "—"**.
- **PLUS strukturlaşmış itki sayı** (opsional): `itki: ədəd (ölən ağac) + kvartal/cərgə/seksiya + səbəb`. → **canlı say = qeyd − itki** ([[srs/01-domain-model]] Ağac/loss).
- İtki qranulyarlığı (əkmə vs cərgə/seksiya) → §00 Q5 açıq.

## 8. Multi-kvartal bölgü
- Bir briqada eyni gün N kvartal → qeyd **N jurnal sətrinə açılır** (hər kvartal öz task/qty/plan-ı ilə).
- Günün **günəmuzd haqqı qəpik-dəqiq** bölünür: ilk N−1 pay = round2(total/N), sonuncu = qalıq. **125 ₼ ÷ 2 = 62.50 + 62.50** — cəm dəyişmir (yuvarlaqlama pul yaratmır/itirmir). → [[srs/04-finance-maya]] §6.

## 9. Material götür → sərf → qaytar (→ §06)
- **Səhər (plan):** material anbar stokundan seçilir, canlı mövcudluq ("Bordo məhlulu — anbarda 120 L"); **anbarda-dan çox götürmə saxlamanı bloklar**. Saxlamada götürülən qty **anbarda → sahədə işlək**.
- **Axşam (fakt):** hər material üçün "faktiki işlənən" (default = götürülən); **used ≤ taken** enforce; qalıq (taken − used) **avtomatik anbara qayıdır**.
- **Üçüncü çıxış yolu — sahə-waste:** sahədə xarab olan material "yararsız" işarələnə bilər (Menecer/Sahib): **used + returned + wasted = taken** → [[srs/06-materials-inventory]] §11 (disposal event).

## 10. Sahə-işi jurnalı
- **Sütunlar:** Tarix (+ sənəd №) · Əməliyyat · **Kvartal** (bold) · Briqada/işçi (+ kvartal-payı wage yaşıl, altında per-worker breakdown) · Səhər (plan) · Axşam (fakt) · Status · Fərq.
- **Tarix-aralığı filtri**, default = **son ay**; "8 / 14 qeyd" badge; **Təmizlə** = hamısı; boş-aralıq reset state.
- **Status:** gözləyir (**Tamamla** düyməsi) → tamamlandı / yarımçıq; **ləğv sətirlər dimmed**.
- **Fərq = fakt − plan, YALNIZ numerik qty sahələrindən** — qeyd mətni **heç vaxt parse olunmur** ("plan 300 idi, 250 oldu" mətni sıfır-fərq saxtalaşdıra bilməz). İşarə üzrə rəngli, vahidli ("−50 ədəd").
- **Sətir kliki → detal modal:** sənəd №, crew breakdown (mənbə·say·dərəcə·sətir cəmi), günəmuzd haqqı, plan/fakt/fərq, multi-kvartal split qeydi, materiallar, gözləyəndə **Tamamla**.

## 11. Axşam-fakt ("Tamamla") modalı
- **Faktiki kəmiyyət** — integrated `[qty | unit | ✓✓ Plan qədər]`; "Plan qədər" bir toxunuşla fakt = plan. Qty **məcburi** (0 = "heç nə edilmədi"); status auto: fakt < plan → **yarımçıq**.
- **Material sərfi** — §9 (default = götürülən; qalıq anbara qayıdır).
- **Qeyd** — ölçüləbilən task-da opsional; **müşahidədə məcburi nəticə mətni**; **yığımda məcburi sort+kq breakdown** (§6).
- **Əmək ödəniş statusu (owner 2026-07-04):** tamamlama yalnız **"veriləcək"** qaralaması yaradır; **"verildi"** (kassa çıxışı) çevirməsi = Menecer/Sahib/Mühasib təsdiqi → [[srs/04-finance-maya]] §6.
- Fakt yazılanda aqronomik jurnal qidalanır → [[srs/04-finance-maya]] (maya) / AKEA (§00 Q4, §03 açıq).

## 12. Dəyişməzlik & davam zənciri
- Gün qeydi **faktdan sonra redaktə olunmur**; yarımçıq qalırsa detal modalı qalığı göstərir ("Qalıq: 50 ədəd") + **"Qalığı davam etdir"**.
- Düymə **yeni** səhər qeydini pre-fill edir: eyni kvartal + task, plan = qalıq, tarix = bugün, plan mətni = *"Davam — Sİ-004 №-li qeydin qalığı (18.06.2026)"* (sənəd № ilə birmənalı), materiallar sərf olunmamış qalıqdan pre-fill; briqada yenidən seçilir (növbəti gün fərqli ola bilər).
- Əmək **per-gün** qalır; zəncir hər iki səviyyədə dürüstdür. → §08 audit.

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])
- **Offline / concurrency (Q10 → §10):** mobile-first briqadir sahədə, offline-ready ([[decisions/0011-build-conventions]]); **sənəd № ardıcıllığı offline sync altında** (client-temp vs server-assign on sync) təyin olunmalı. İki Operator eyni kvartal/gün → icazəli (ayrı sənəd №, append-only kömək edir).
- **Loss qranulyarlığı (Q5):** itki əkmə vs cərgə/seksiya səviyyəsi (§03/bu §7).
- **AKEA hesabat formatı (Q4):** sahə işi aqronomik jurnalı AKEA-ya qidalanır; parsinka hər 10m qaydası (§03).
- **Gələcək-tarixli plan / cədvəlləmə:** default **Tarix = bugün**, keçmiş icazəli (retrospektiv qeyd); gələcək-tarixli iş-təyini əsas axın deyil (SoftFarm tech-map planlaması sonraya — [[concepts/operation-log]]).
