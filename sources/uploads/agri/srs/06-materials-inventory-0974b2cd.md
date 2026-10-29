---
title: "SRS §06 — Materiallar & Anbar (per-bağ stok, WAC, 3-state)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, materials, inventory, wac, stock]
---

# §06 — Materiallar & Anbar

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.07-materials]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Mənbə: prototip `concepts/Materials and Stock.md` + `modules/Materials and Stock Module.md` (praktiki kilidli spesifikasiya) + owner qərarları (2026-07-04) + [[decisions/0009-finance-cost-model]] (WAC, event spine; **stok hərəkətləri = ayrı append-only ledger** — 0009 §Consequences-də vahid **gram** baza göstərilir, ümumi halda hər material öz **native baza-vahidində scaled-integer**, bax §3 + ⏳). Entities → [[srs/01-domain-model]]; maliyyə routing & maya → [[srs/04-finance-maya]]; götür/sərf loop (sahə tərəfi) → [[srs/05-field-work]] §9/§11; RBAC → [[srs/02-roles-rbac]].
>
> **Scope:** yalnız bağ/əkin **giriş** materialları — trellis/durable (parsinka, anker, məftil, tros, gripler, ana xətt turba, suvarma şlanqı) + istehlak (dərman, gübrə, yanacaq) + ting. **Kənarda:** soyuducu/cold storage, məhsul qəbulu (product intake), anbar-otağı doluluğu, çeşidləmə, post-harvest logistika. Məhsul (harvest) yığımı **anbara girmir** — o, [[srs/05-field-work]] §6-dır.

## 1. Nüvə prinsiplər
- **Per-bağ anbar + per-bağ WAC hovuzu** (kassa ilə simmetrik → [[srs/04-finance-maya]] §4): hər bağın öz anbarı və öz orta-dəyər (WAC) hovuzu var; birinin stoku/dəyəri o birinə yüklənmir. "Anbarda" state-dəki material həmişə **o bağın** anbarına aiddir. WAC **per material-adı × per bağ** hesablanır *(owner, 2026-07-04)*.
- **"Əvvəlcə anbar" prinsipi (yalnız ALIŞLAR üçün):** hər alınan material əvvəl **anbara** girir (Vəziyyət default *Anbarda*), sonra sahəyə çıxır *(prototip concept)*. **İSTİSNA:** hazır (mövcud) bağın inteqrasiyası — trellis birbaşa *sahədə işlək* kimi girir ("sahədə olsa belə anbarda göstərilməlidir" — owner). Bax §10 (giriş yolları) və §8 (derived ağac sətri).
- **3 state** (bax §2), **derived, saxlanmayan balanslar** (stok qeydlərdən çıxarılır → [[decisions/0009-finance-cost-model]]), **heç nə silinmir** (status/ləğv, [[srs/01-domain-model]] §4).
- **Vahidlər:** pul = **bigint qəpik**, çəki (yalnız harvest məhsulu) = **gram integer**, material miqdarı **öz vahidində** (L / kisə / ədəd / metr), native baza-vahiddə **scaled-integer**; **float qadağan** ([[srs/01-domain-model]] §4). `gram` vahidi materiala **yox**, harvest çəkisinə aiddir (§3).

## 2. Üç state (hər material bir state-də)
Hər material sətri (**ad + loc + state** üzrə) tam bir state daşıyır:
- **Sahədə işlək** — sahəyə qoyulmuş, istifadədə (trellis quraşdırılıb, dərman götürülüb, ağac yerdə).
- **Anbarda** — alınıb, hələ sahəyə çıxarılmayıb.
- **Yararsız** — sınıq / xarab, istifadəyə yaramaz (bax §11).

> **Uyğunsuzluq qaydası:** sınıq material *yararsız* işarələnməsə, sistem onu hələ mövcud sayır → stok yoxlamasında (fiziki sayım vs qeyd) **uyğunsuzluq** yaranır. Yararsız işarələmə = yalnız Menecer/Sahib (§11, [[srs/02-roles-rbac]]).

## 3. Material kataloqu (Reyestrdə idarə olunur)
Katalog **Reyestr** modulunda saxlanılır (hardcode YOX — konfiqurasiya, [[srs/01-domain-model]] §4). MVP katalogu:
`parsinka` (stolba/dirək), `anker`, `məftil` (**2→7 cərgə**: ağac böyüdükcə cərgə sayı artır), `tros`, `suvarma şlanqı` (damla), `gripler`, `ana xətt turba` (əsas suvarma xətti), `ting`.

**İzləmə səviyyəsi iki cür** ([[srs/01-domain-model]] §2 torpaq iyerarxiyası ilə):
- **Cərgə-səviyyə (per-cərgə / whole-row):** trellis komponentləri (parsinka, məftil, anker, tros, gripler, şlanq) → `rowRange`-ə bağlanır.
- **Kvartal-səviyyə:** ana suvarma xətti (ana xətt turba) → `kvId`-ə bağlanır.

> **Seksiya izləmə səviyyəsi DEYİL** ([[srs/01-domain-model]] §1: "seksiya material-izləmə səviyyəsi deyil") — cərgə + kvartaldan başqa üçüncü material-binding qranulyarlığı yoxdur. Per-material bölgü (parsinka/anker/məftil/tros/gripler/şlanq = cərgə; ana xətt turba = kvartal) §01 (whole-row vs kvartal) əsasında **çıxarılıb**; `anker` və `ana xətt turba` sərhəd halları owner təsdiqinə açıqdır.

Material entity strukturu (canonical → [[srs/01-domain-model]] §2):
`id, name, unit, qty (öz vahidində: L/kisə/ədəd/metr — native baza-vahiddə scaled-integer, float yox), state, loc, price, crop?(ting üçün product), kvId?/rowRange?, buy:{...}`.
- **`loc` vs `kvId?/rowRange?`:** `loc` = insan-oxunaqlı **denormalizə yer etiketi** (display + aqreqasiya açarı); `kvId`/`rowRange` = faktiki **torpaq-iyerarxiya binding**. İki fərqli sahə — `loc` binding deyil, göstərişdir.
- **`price` vs `buy.unitPrice`:** `buy.unitPrice` = intake event-inin **faktiki alış qiyməti** (WAC girişini sürür, §5); top-level `price` = **son-alış unit-price display snapshot** (derived, WAC-ı sürmür).

## 4. Alış / intake forması ("Yeni anbar elementi")
Sahə-çekmecə forması (top-right düymə: *"Anbar elementi əlavə et"*). Sahələr:
- **Material** — Reyestr kataloqundan **select** (free text yox).
- **Vəziyyət** — default **Anbarda** ("əvvəlcə anbar"); mövcud-bağ inteqrasiyasında *sahədə işlək* seçilə bilər.
- **Miqdar** — öz vahidində.
- **Alış qiyməti** — vahid qiymət.
- **Tip** — **Sərmayə / Məsrəf** (maliyyə təsnifatı → [[srs/04-finance-maya]] §1; bax §5, §6).
- **Ödəniş** — **Nağd / Köçürmə / Nisyə** (+ "köhnə qeyd" = pul hərəkəti yox).
- Canlı **Xərc = miqdar × qiymət** (qəpik).

**Alış sənədi:** hər intake `buy` strukturu ilə **MA-###** ardıcıl sənəd № alır ([[srs/01-domain-model]] §2 buy struct): `{docNo MA-###, farm, type, pay, party(təchizatçı), unitPrice, amount, date}`. Sənəd № davam/audit üçün stabil istinaddır ([[srs/05-field-work]] §3 Sİ-### ilə simmetrik).

**Aqreqasiya:** eyni-ad sətirlər ekranda **bir cəm sətrinə** yığılır; sətir kliki **per-loc (kvartal)** bölgüsünə açılır *(prototip module)*.

## 5. WAC mexanikası (per-material × per-bağ)
İnventar dəyərləndirmə = **weighted-average cost** ([[decisions/0009-finance-cost-model]], owner seçimi). Hesablama **bigint qəpik**, per material-adı per bağ:

- **Alışda** (yeni miqdar gələndə):
  `yeni_WAC = (köhnə_qty × köhnə_WAC + alış_qty × alış_qiymət) / (köhnə_qty + alış_qty)`.
- **İlk alış / boş hovuz** (`köhnə_qty = 0`): `yeni_WAC = alış_qiyməti` (division-by-zero yalnız `alış_qty = 0`-da olar, o da qadağandır → alış qty > 0 məcburi).
- **İstehlakda** (axşam-fakt, [[srs/05-field-work]] §9): sərf olunan dəyər = `sərf_qty × WAC`. Bu dəyər kvartala/sorta **Məsrəf** kimi paylanır — **consumption-allocation** ([[srs/04-finance-maya]] §2, çəki-payı; allocation **istehlak event-inə** bağlanır, alış fakturasına yox → [[decisions/0009-finance-cost-model]] §2).
- **Qalıq qayıtmada** (`taken − used` anbara qayıdır): **eyni WAC-lə** qayıdır → qayıtmada mənfəət/zərər yaranmır.
- **Sərmayə material mayaya PAYLANMIR** (WAC yalnız inventar dəyəri kimi qalır; capex-i maya-ya keçirmir → [[srs/04-finance-maya]] §1).
- **Yuvarlaqlaşdırma:** per-unit WAC yüksək dəqiqliklə hesablanır, yalnız real məbləğə vurulanda integer **largest-remainder** ilə qəpiyə yuvarlanır (qalıq izlənir → [[decisions/0009-finance-cost-model]]); float qadağan.

> İki mərhələ ayrıdır: **WAC** sərf olunan materialın **dəyərini** verir (istehlak anında **deterministik**, bigint qəpik sabitlənir); **çəki-payı** o dəyəri sortlara **paylayır** ([[srs/04-finance-maya]] §2). Sort-bölgüsü **provisional**-dır: yığımdan əvvəl planlanan yield çəkisi ilə **təxmini (≈)**, yığım **sort+kq breakdown**-ı gələndə dəqiqləşir ([[srs/04-finance-maya]] §2).

## 6. Durable (Sərmayə) vs istehlak (Məsrəf)
İki material sinfi mexaniki olaraq fərqli davranır:

| | **Durable / trellis (Sərmayə)** | **İstehlak (Məsrəf)** |
|---|---|---|
| Nümunə | parsinka, anker, məftil, tros, gripler, ana xətt turba, şlanq | dərman, gübrə, yanacaq |
| Təsnifat | **Sərmayə (Capex)** — mayaya girmir | **Məsrəf (Operating)** — mayaya girir |
| Sahədə davranış | quraşdırılır, **sahədə işlək** qalır, **GERİ QAYITMAZ** | götür→sərf→**qalıq anbara qayıdır** (loop) |
| Maya təsiri | yox (capex) | var → istehlakda sorta **çəki-payı** ilə paylanır |

- Trellis = birdəfəlik bağ qurulması (Sərmayə → [[srs/04-finance-maya]] §1); quraşdırıldıqdan sonra loop-a **qoşulmur**, anbara geri axmır.
- İstehlak = §7 götür/sərf loop; istehlakda dəyər (WAC×sərf) kvartala/sorta gedir.

## 7. Anbar tərəfi: götür/sərf/qaytar invariantları (sahə/UI tərəfi → [[srs/05-field-work]] §9/§11)
Loop-un sahə seçimi, canlı-mövcudluq göstərişi və UI narrasiyası **TƏK MƏNBƏ** olaraq [[srs/05-field-work]] §9 + §11-dədir və burada **təkrarlanmır**. Burada yalnız **ANBAR stok invariantları:**
- **State keçidi:** götürülən qty **anbarda → sahədə işlək** (loc = kvartal).
- **Mənfi-stok qadağası (qlobal invariant, kassa hard-cap ilə simmetrik → §13):** anbar qalığı **< 0 ola bilməz**; over-take stok səviyyəsində rədd olunur (UI bloku §05-dədir). Eyni invariant **transferə (§12) və yararsız-işarələməyə (§11) də** tətbiq olunur. Persistence tam server-side ([[srs/00-index]] session qərarı) → over-take server-commit-də rədd; offline optimist giriş invariantı pozarsa Menecer review üçün flag olunur (event-spine append-only reconciliation, ADR 0007–0011).
- **İstehlak (Məsrəf) sərfi:** sərf qty **stokdan çıxır** və **WAC-dəyəri consumption-allocation-a** gedir (§5). Bu cümlə **yalnız Məsrəf/istehlak materialına** aiddir.
- **Durable (Sərmayə) ikiliyi:** götürülüb **QURAŞDIRILAN** hissə sahədə işlək qalır — capex artıq intake/wizard-də booklanıb (§10), **YENİ allocation YOX**, geri qayıtmaz; götürülüb **quraşdırılMAYAN qalıq** §05 §9 üzrə anbara qayıdır (maliyyə **neytral**, çünki capex girişdə tanınıb). Durable üçün "WAC-dəyəri istehlak-allocation-a" QAYDASI **tətbiq olunmur**.
- **Qalıq qayıtma:** istehlak qalığı (taken − used) **eyni WAC-lə** anbara qayıdır (§5).
- **İş kəmiyyəti (cərgə) ≠ material sərfi (L/kisə/ədəd)** — AYRI ədədlərdir; parsinka yalnız təsadüfən vahidi bölüşür.

## 8. Derived "sahədə işlək" ağac sətri
Hər əkmə bu moduldа **derived** *sahədə işlək* material sətri kimi görünür ("sahədə olan hər şey anbarda görsənməlidir" — owner):
- Format: **"Ağac (Alma) — Golden · N ədəd"** (üzüm üçün **"Tənək"**), **loc = əkmənin kvartalı**.
- **Seksiya YALNIZ display:** ağac sətrində seksiya əkmənin `seksIdx`-indən miras qalan **read-only derived göstərişdir** — material izləmə/binding səviyyəsi **DEYİL** ([[srs/01-domain-model]] §1). §3 iki binding səviyyəsi (cərgə/kvartal) burada pozulmur.
- **Canlı hesablanır** `ekmeler`-dən: əkmə redaktə/silmə → sətir avtomatik izləyir (saxlanmır, derived → [[decisions/0009-finance-cost-model]]).
- **Canlı say = qeyd − itki** (Scouting itkisi, [[srs/05-field-work]] §7; [[srs/01-domain-model]] Ağac/loss).
- **Take/consume loop-a QOŞULMUR** — ağac artıq yerdədir, götürülmür/sərf olunmur.

## 9. Ting axını (əkmə ilə)
Ting maliyyə baxımından **Sərmayə (Capex)** — **mayaya GİRMİR** ([[srs/04-finance-maya]] §1, [[decisions/0009-finance-cost-model]]; owner: "ağac/ting sərmayədir"). Lakin **istehlak-BƏNZƏR stok hərəkəti** var; maliyyə sinfi ilə hərəkət-davranışı **ayrı saxlanır** — ting HEÇ VAXT Məsrəf/opex kimi oxunmamalıdır ([[srs/01-domain-model]] §2 Əkmə, 2 rejim):
- **"Yeni əkin"** — ting stoku (per product) yoxlanılır və saxlamada **anbardan çıxılır** (session-scoped, götürmə-bənzər STOK hərəkəti; capex artıq intake-də booklanıb, yeni allocation yox).
- **"Mövcud əkinin qeydi"** (retrospektiv) — stoka **TOXUNMUR** (ağac artıq yerdə; real bağ onboarding). **Ghost-stok qorunması:** bu rejim ting stok-yoxlamasını keçmə kanalı olduğundan — yalnız Menecer/Sahib (RBAC onsuz da təmin edir, [[srs/02-roles-rbac]] #3 Operator=O) + jurnalada **fərqləndirici retrospektiv işarə**; §15 uyğunsuzluq xəbərdarlığına "stok-toxunmayan əkin" siqnalı əlavə olunur.

## 10. Trellis/durable giriş yolları (3 yol) + double-count qoruması
Eyni trellis/durable material üç ayrı yolla girə bilər; hansı yol nə vaxt tətbiq olunur və maliyyə hadisəsi:

| Yol | Nə vaxt | State | Maliyyə hadisəsi |
|---|---|---|---|
| **İntake / alış** (§4) | material **təzə alınır** | Anbarda (default) | capex **booklanır** (Sərmayə) |
| **Kvartal wizard step-4** (normalardan hesab, [[srs/01-domain-model]] §1) | **hazır-bağ onboarding** (material artıq sahədə durur) | Sahədə işlək | **tarixi capex bərpası** |
| **Sahə-işi** ("parsinka basdırma" / "iplə bağlama", [[srs/05-field-work]] §4/§9) | anbardakı material **quraşdırılır** | Anbarda → Sahədə işlək | **YENİ hadisə YOX** (capex girişdə tanınıb); quraşdırılmayan qalıq qayıdır |

- **Double-count qoruması:** capex **yalnız BİR DƏFƏ** tanınır — ya intake alışında, YA da wizard onboarding-ində. Sahə-işi quraşdırma sadəcə **state köçürməsidir** (anbarda→sahədə işlək), təkrar booklanmır.
- "Əvvəlcə anbar" prinsipi (§1) **ALIŞLARA** aiddir, mövcud-bağ inteqrasiyasına (wizard) yox.

## 11. Yararsız material — sinfə görə routing (waste)
Yararsız işarələmə **KASSAYA TOXUNMUR** (pul artıq alışda çıxıb, yeni pul çıxışı yox) və = **yalnız Menecer/Sahib** (§14; Operator yox). Dəyər-təsiri material **sinfinə görə İKİ hala bölünür** (§04 §1 və §6 ilə uyğun):
- **İstehlak (Məsrəf) yararsız** (xarab dərman/gübrə/yanacaq): yararsız işarələmə ayrıca append-only **DISPOSAL event-i** yaradır (material, bağ, qty, from_state, səbəb, aktor; dəyər = qty × cari WAC); cost_allocation (disposal/waste alt-kateqoriyası) **bu disposal event-in ÖZÜNƏ** bağlanır — invariant: `sum(allocated) ≤ disposal-event dəyəri`. **Alış event-inə trace TƏLƏB OLUNMUR** — WAC lot kimliyini əritdiyi üçün mümkün də deyil ([[decisions/0009-finance-cost-model]]). **Maya-hopması HƏLL (owner 2026-07-04):** bağın **bütün sortlarına çəki-payı** ilə ([[srs/04-finance-maya]] §2 bağ-səviyyə Məsrəf qaydası).
- **Mənbə state — hər ikisindən mümkündür:** (a) **Anbarda → Yararsız** (anbar qalığı yoxlanır); (b) **Sahədə işlək → Yararsız** — durable üçün quraşdırılmış qty-dən, istehlak üçün açıq götür-sessiyasının qalığından çıxılır və sessiyanın **üçüncü çıxış yolu** olur: **used + returned + wasted = taken** ([[srs/05-field-work]] §9). Sahə-waste istehlak allocation-ına YOX, disposal event-inə gedir.
- **Durable / trellis (Sərmayə) yararsız** (sınıq parsinka/məftil/tros/anker): capex-dir → **məhsul mayasına HEÇ VAXT girmir** (§04 §1, §6). WAC-dəyəri **kapital itkisi / sərmayə write-off** kimi tanınır; **per-unit mayaya toxunmur**. **Ledger booking HƏLL (owner 2026-07-04): ayrıca "Sərmayə itkisi" sətri** — mənfəətə toxunmur, capex tarixi cəmi dəyişmir, hesabatda açıq görünür.
- **Mənfi-stok invariantı** yararsız-işarələməyə də tətbiq olunur (§7).
- **Ləğv/geri-alma:** səhv işarələmə status-modeli ilə geri açılır (heç nə silinmir, [[srs/01-domain-model]] §4). **Təmir** olunub istifadəyə qayıdan material (waste-dəyəri artıq yazılıb) üçün reversal axını → ⏳.

## 12. Bağlararası köçürmə — PUL (kilidli) vs MATERIAL (deferred)
- **KİLİDLİ:** vault-da sənədləşmiş bağlararası köçürmə = **PUL köçürməsidir** → **alacaq/verəcək** yaradır, **anbar hərəkəti YOX** ([[srs/04-finance-maya]] §4, [[srs/01-domain-model]] §2 Bağ; çatışmazlıq başqa kassadan yox, "köçür-sonra-öde" ilə).
- **DEFERRED + LOCK (owner qərarları 2026-07-04 — MVP-də YOX):** malın **fiziki hərəkət etdiyi** ayrıca **material transferi** MVP scope-una **DAXİL DEYİL**. Qayda: **fiziki bağlararası daşıma MVP-də qeydiyyatsızdır — hər bağ öz materialını ayrıca alır.** Anbar/WAC strict per-bağ qalır (§1). *(2 bağ fərqli kultura — alma/üzüm — trellis onsuz da transfer olunmur.)*
- ⚠ **Workaround QADAĞANDIR:** "yararsız (Quba) + yenidən alış (Şamaxı)" yolu xərci **ikiqat sayır** (saxta disposal itkisi + saxta kassa çıxışı/alış) — istifadə edilməməlidir. *(Əvvəlki SRS versiyasında səhvən təklif olunmuşdu — architect re-review düzəlişi.)*
- Gələcəkdə transfer feature açılsa: göndərən=ALACAQ WAC-dəyəri ilə, alan=VERƏCƏK, yalnız *anbarda* state + qəbul-təsdiq + alan WAC merge golden-test.

## 13. Maliyyə routing (→ [[srs/04-finance-maya]] §1, §6)
Alış `buy.type`-a görə axır:
- **Məsrəf** → Operating Cost ledgeri (istehlakda maya-ya, §5).
- **Sərmayə** → Capex ledgeri (mayaya girmir).
- **Ödəniş:** Nağd/Köçürmə → **o bağın kassası azalır** (kassa mənfi ola bilməz, hard-cap → [[srs/04-finance-maya]] §4); Nisyə → təchizatçı **verəcək**; "köhnə qeyd" → pul hərəkəti yox.
- **Alışda kassa-out AYRI hadisədir**, maya-allocation **istehlakda** baş verir (iki mərhələ, §5).

## 14. RBAC ([[srs/02-roles-rbac]])
- **Operator:** material yalnız **O (oxu)**; **götür/sərf** yalnız Sahə işləri axını ilə ([[srs/05-field-work]] §9); birbaşa anbar redaktəsi yox.
- **Alış (intake) və yararsız işarələmə:** yalnız **Menecer/Sahib**.
- **Bağlararası PUL köçürməsi:** sənədli əməliyyat, **Sahib/Mühasib** (§02 matris sətir 9 — Menecer maliyyə=oxu; audit məcburi). *(Material transferi MVP-də YOX — §12 deferred; əvvəlki "Menecer/Sahib" yazılışı LINT-də tutuldu, §02-yə uyğunlaşdırıldı.)*

## 15. Ekran / hesabat (prototip module)
- **3 state chip** (Sahədə işlək / Anbarda / Yararsız) + saylar; chip kliki həmin state-ə **filtr**.
- **Ekran per-bağ scoped** (bağ seçici): ad-üzrə aqreqasiya **yalnız bağ daxilində** olur (anbar/WAC **per-bağ**, §1). Çox-bağ ümumi görünüş lazım olsa yalnız **qty** cəmlənir, **WAC yox** — iki fərqli hovuzun WAC-ı cəmlənə bilməz (mənasız olar).
- State daxilində materiallar **ad üzrə aqreqasiya** → cəm sətri; sətir kliki **per-loc (kvartal)** açır.
- **Uyğunsuzluq xəbərdarlığı:** işarələnməmiş yararsız stok fərqi (§2).
- Anbar qalığı aylıq hesabatın 4 saldosundan biridir ([[srs/04-finance-maya]] §7); hesabatlar **derived** (yaradılmır).
- **Aylıq stocktake (owner 2026-07-04, MVP):** dövri (minimum aylıq) fiziki sayım — **sistem-qalıq vs fakt fərq hesabatı**; fərq düzəlişi kassa-sayımı analoqu **adjustment/disposal event** ilə (məcburi səbəb, Menecer/Sahib, audit). Aşkarlayıcı nəzarət — Operator sərf-fraud-una (götürülən≠sərf edilən) qarşı əsas mexanizm. Maker-checker gündəlik təsdiq + foto sübutu **deferred**.

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])
- ~~Yararsız/waste maya-treatment~~ — **HƏLL (owner 2026-07-04, Q12):** bağın bütün sortlarına çəki-payı (§11, [[srs/04-finance-maya]] §2).
- ~~Durable/Sərmayə write-off booking~~ — **HƏLL (owner 2026-07-04, #13):** ayrıca "Sərmayə itkisi" sətri (§11).
- **Trellis-normalar (kvartal wizard step 4)** — **QİSMƏN HƏLL:** discovery-doc normaları mənbədə sənədlidir (prototip `Orchards and Land` step-4): `10 m → 1 parsinka (AKEA) + 2 anker + 2 gripler; məftil = cərgə_sayı(2→7) × uzunluq; tros; şlanq = uzunluq` — Reyestr defaults, hər sətir toggle+qty redaktə olunan. **Açıq qalan:** məftil 2→7 artım cədvəli (hansı ağac yaşında neçə cərgə) owner-dən.
- **Məftil böyüməsi (2→7 cərgə):** cərgə artımında əlavə məftil yeni **alış** kimimi, yoxsa mövcud stok-hərəkəti kimimi qeyd olunur (istehlak/allocation təsiri)?
- ~~**Bağlararası MATERIAL transferi (§12)**~~ — **HƏLL OLUNDU (owner 2026-07-04): MVP-də YOX (deferred).** Gələcəkdə açılsa: göndərən=ALACAQ (WAC-dəyəri), alan=VERƏCƏK, yalnız *anbarda* state + qəbul-təsdiq + alan WAC merge golden-test.
- **Kvartal struktur redaktəsinin trellis materialına təsiri:** silinən cərgəyə bağlı parsinka/məftil/anker sətri ([[srs/01-domain-model]] §1 clip/re-target) → avtomatik **yararsız/waste** event-i (§11 capex-write-off), orfan binding (Menecer/Sahib review), yoxsa re-target olunur? (capex disposition qərarı — avtomatik-waste vs owner-review təyin olunmayıb).
- **Alış vahidi ≠ sərf/stok baza-vahidi + stok saxlama tipi:** konversiya faktoru (məs. 1 kisə = 50 000 g), WAC baza-vahiddə; **0009 (stok ledger vahid=gram) ilə §01 (miqdar öz vahidində) reconciliation** — hər material sinfi üçün native baza-vahid (g / ml / mm / ədəd) və scaling owner/ADR təsdiqi. MVP tək-vahiddə qalacaqsa §1-də açıq LOCK et.
- **Lot/batch + son-istifadə (expiry) + ting mənşə/yaş:** dərman/gübrə üçün batch+expiry (requlyativ/təhlükəsizlik), istehlakda **FEFO**; ting üçün mənşə (pitomnik)/yaş (sortlaşdırma). Deferred edilsə səbəbi ilə registrdə qeyd.
- **Reorder-point / min-stok + aşağı-stok xəbərdarlığı:** material başına min-level (Reyestr) + chip/bildiriş (yalnız fiziki-sayım uyğunsuzluğu var, §2). MVP-dən kənardırsa açıq defer.
- ~~Stok yoxlaması (fiziki sayım)~~ — **QİSMƏN HƏLL (owner 2026-07-04):** aylıq stocktake MVP-də məcburi minimum (§15); düzəliş = adjustment/disposal event. **Açıq qalan:** sayım sənədinin dəqiq formatı (SoftFarm write-off act modeli). *(Say-fərqinin maya-treatment-i HƏLL — Q12: bağın sortlarına çəki-payı.)*