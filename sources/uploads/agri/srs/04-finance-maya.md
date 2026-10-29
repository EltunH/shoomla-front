---
title: "SRS §04 — Maliyyə & Maya dəyəri modeli"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, finance, maya, cash-position]
---

# §04 — Maliyyə & Maya

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.08-finance]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Model qərarları: [[decisions/0009-finance-cost-model]] (event-spine, çəki-payı allocation, WAC, bigint qəpik). Bu bölmə onları funksional tələbə çevirir. **Double-entry YOX** — operational/ön mühasibə. ƏDV = sonra.

## 1. Xərcin təsnifatı (ən kritik qayda)
Hər çıxış **Sərmayə (Capex)** və ya **Məsrəf (recurring)** kimi təsnif olunur:
- **Sərmayə** = birdəfəlik bağ qurulması (ağac/ting, parsinka, məftil, tros, gripler, suvarma xətti, əkmə & nəqliyyat). **Maya-ya GİRMİR.** *(owner: "ağac sərmayədir")*
- **Məsrəf** = illik təkrarlanan (işçilik, budama, dərman, gübrə, yanacaq, su, işıq, texnikaya qulluq). **Yalnız Məsrəf maya-ya girir.**
- Sərmayə **classification-dır, transaction tipi deyil**: miqdarlı mallar (ting/parsinka/məftil) yalnız anbar alışı kimi (Sərmayə tag), miqdarsız (quyu, torpaq işi, podratçı, bina, texnika) "Yeni sərmayə" formu ilə.
- Sərmayə amortizasiyası MVP-də **yox** (sonra ayrıca "sərmayə geri qayıtması" görünüşü ola bilər).
- **Ortaq Məsrəf** (texnikaya qulluq, ortaq nəqliyyat — iki bağa aid): istifadəçi **iki ayrıca qeydə bölərək** yazır (hər bağın öz kassası/ledgeri); avtomatik overhead-allocation MVP-dən kənar (→ ⏳).

## 2. Maya dəyəri (per-sort, iki səviyyə)
- Bazası = **yığılan məhsulun ÇƏKİ (kq) payı** (owner təsdiqi 2026-07-04).
- Kvartala düşən Məsrəf → o kvartaldan yığılan sortlar arasında **çəki payına** görə bölünür.
- **Hədəfli xərc** (məs. yalnız 1-ci kvartala dərman) yalnız o kvartalın sortlarına.
- **Hər sort üçün 2 maya:** (a) **kvartal üzrə** (Golden@kv1 ≠ Golden@kv2); (b) **ümumi bağ üzrə** (sortun bütün kvartallardan çəki-cəmi ilə).
- **Yığımdan əvvəl** → planlanan yield çəkisi ilə **təxmin (≈)**; yığım faktı (**məcburi sort+kq breakdown**) gələndə dəqiqləşir.
- Vahid maya 4 onluq dəqiqliklə (məs. 0.1524 ₼/kq); demo ~0.37 ₼/kq (bağ xərci 0.35 + logistika 0.02).
- İnventar dəyərləndirmə = **WAC** (sərf olunan materialın dəyəri); çəki-payı isə o dəyəri sortlara paylayır (iki ayrı mərhələ).
- **Bağ-səviyyə Məsrəf (Q12 HƏLL, owner 2026-07-04):** kvartala hədəflənməyən Məsrəf (aylıq əmək haqqı, waste itkisi, stocktake say-fərqi) **bağın BÜTÜN sortlarına çəki-payı ilə** paylanır — per-sort maya tam xərci əks etdirir. Org xərcləri bura daxil deyil (org cost-object, mayaya girmir).
- **Sezon sərhədi (Q8 HƏLL, owner 2026-07-04):** per-bağ sezon başlanğıc tarixi dəyişəndə maya **avtomatik retroaktiv yenidən hesablanır** (derived fəlsəfə; sezon-kilidi deferred ilə tutarlı).

## 3. Financial event spine (mənbə həqiqət)
Hər pul hərəkəti append-only, dəyişməz sətir: `direction(IN/OUT)`, `amount(bigint qəpik)`, `category_id(FK, boş external_account_code)`, `party(type+id)`, `business_date`, `status(qaralama/təsdiqlənmiş/ləğv/void/arxiv — yalnız təsdiqlənmiş sayılır)`, `source_module+source_entity_id`, audit(actor/old/new/reason). Düzəliş = yeni sətir. `cost_allocations` ayrı, istehlaka bağlı, `sum(allocated) ≤ event`. → [[decisions/0009-finance-cost-model]]
- **"Köhnə qeyd" = opening-balance klassı** (ayrıca flag): anbar/balans açılışına təsir edir, cari dövrün **Ümumi xərc/Mənfəətinə GİRMİR** — dashboard formulalarında açıq istisna.
- **Retro-tarixli qeyddə hard-cap:** qeyd yalnız o halda icazəlidir ki, `business_date`-dən bugünə **bütün günlük kassa balansları ≥ 0** qalsın; əks halda bloklanır.

## 4. Kassa & Cash Position
- **Kassa per-bağ** (hər biznes vahidinin öz hesabı; birinin zərəri o birinə yüklənmir). **Balanslar saxlanmır — qeydlərdən derived** (ləğv öz təsirini geri açır).
- Hər maliyyə qeydi bir kassaya dəyir (default = aktiv bağ, read-only). **Kassa mənfi ola bilməz**; çıxış mənbə-kassa balansı ilə hard-cap; məxaric **məcburi səbəb**.
- **Org kassası (owner 2026-07-04):** üçüncü cost-object **"Org/Mərkəz"** — heç bir bağa aid olmayan xərclər (mühasib maaşı, ofis, inzibati) org-a yazılır; **mayaya GİRMİR** (period expense); hesabatda per-bağ mənfəətdən sonra ayrıca "Org xərcləri" sətri: **ümumi mənfəət = Σ bağ mənfəəti − org xərcləri**. Bağlara allokasiya **YOX** (deferred → ⏳).
- **Org xərcinin fiziki marşrutu** (Q1+Q2 owner cavablarının birləşməsi): ayrıca org NAĞD qutusu **yoxdur** — default marşrut **org bank** (Köçürmə); Nağd ödənilən org-xərc fiziki olaraq **bir bağın nağd kassasından** çıxır, amma **cost-object = Org** (kassa ≠ cost-object ayrılığı — bağın xərc/mənfəətinə DÜŞMÜR, yalnız nağd balansına dəyir).
- **Hesab tipləri (owner 2026-07-04):** **tək org bank hesabı + per-bağ nağd kassa**. Ödəniş metodu route edir: **Köçürmə → bank**, **Nağd → bağın nağd kassası**; hard-cap **hesab səviyyəsində** (nağd məxaric bank balansı hesabına icazə ala bilməz); dashboard "Əldə olan pul" = cəm + **nağd/bank breakdown**.
- **Kassa sayımı (reconciliation):** fiziki məbləğ daxil edilir → fərq avtomatik **adjustment event** (IN=artıq / OUT=kəsir, ayrıca kateqoriya, **mayaya girmir**, məcburi səbəb, **yalnız Sahib/Mühasib** — §02 matris sətir 9: Menecer maliyyə=oxu; fiziki sayımı sahədə Menecer apara bilər, QEYDİ maliyyə rolu yazır; audit); aylıq "Kassa qalığı" saldosunda **son sayım tarixi** göstərilir.
- **Dashboard 8 rəqəm (2×4):** Ümumi gəlir · Ümumi xərc · Mənfəət(gəlir−xərc, kağızda) · Alacaq · Verəcək · Nisyə · **Əldə olan pul**(real kassa) · **Olacaq pul**.
  - **Formula:** `Olacaq pul = kassa + alacaq + nisyə − verəcək`. ("Kağızda mənfəət var, pul hanı?" sualına cavab.)
- **Bağlararası PUL köçürməsi** → alacaq/verəcək yaradır (**anbar hərəkəti YOX**); çatışmazlıq başqa kassadan yox, **köçür-sonra-öde** ilə həll olunur. *(Malın fiziki hərəkət etdiyi ayrıca **material transferi** ≠ bu; MVP scope-u açıq → [[srs/06-materials-inventory]] §12.)*

## 5. Nisyə & müştəri balansı
- **Nisyə** (mal çıxdı, pul gözləyir) alacaq-dan **fərqlidir**; "ödəniş al" ilə **FIFO** (ən köhnə satış əvvəl) bağlanır; artıq müştəri balansını azaldır, kassa artır.
- Müştəri balansı **sətir-əsaslı** (tək "ödənildi" flag yox) — qismən ödəniş, tarixçə, **aged receivable** (0-30/31-60/61-90/90+ gün).
- **FIFO bağ-scoped:** "ödəniş al"da ödənişin düşdüyü kassa seçilir; FIFO yalnız **həmin bağın** nisyə sətirlərinə tətbiq olunur; müştərinin cross-bağ borcu müştəri kartında **iki ayrı bağ-xətti** kimi görünür.
- **Təchizatçı "ödəniş ver" (simmetrik):** verəcək də sətir-əsaslı — **FIFO** bağlama, qismən ödəniş, **aged payable** (eyni bucket-lər); ödəniş per-kassa (bir təchizatçı + iki bağ = **iki settlement event**, hər biri öz kassasından, hard-cap qorunur).
- **Beh/avans (owner 2026-07-04, MVP-də):** iki-istiqamətli **"avans" sətir tipi** — party-yə bağlı, **GƏLİR/XƏRC DEYİL**, kassanı artırır (müştəri behi) / azaldır (təchizatçı avansı); sonrakı shipment/alış **həmin partiyaya offset** olunur (ümumi FIFO-dan əvvəl öz partiyası); dashboard-da alınmış beh **öhdəlik** sətrində görünür (mal borcu).
- ⏳ Bad-debt/write-off siyasəti (aging-dən əlavə) → §00 açıq.

## 6. Gəlir, əmək, material axını
- **Satış event-əsaslı per-shipment** (aylıq yox — yığım illik olduğu üçün gəlir kümələnir; aylıq yalnız hesabat ölçüsü). **3 kanal:** sezon ~0.80 / sezon sonu ~1.55 / ixrac ~3.00 ₼/kq. Yığım şərti (özüm yığım 1.00 / özün yığ 0.80).
- **Əmək per-worker** (per-crew yox); tamamlamada **verildi** (kassa çıxışı) / **veriləcək** (işçi verəcək). Multi-kvartal əmək **qəpik-dəqiq** bölünür (125÷2=62.50+62.50, qalıq sonuncuya — yuvarlaqlama pul yaratmır/itirmir).
- **Əmək ödəniş statusu avtorizasiyası (owner 2026-07-04):** Operator tamamlamada yalnız **"veriləcək"** yarada bilər (qaralama əmək-eventi); **"verildi"yə çevirmə = kassa çıxışı = yalnız Menecer/Sahib/Mühasib təsdiqi** (event-spine status: qaralama→təsdiqlənmiş). → [[srs/02-roles-rbac]] (Operator Kassa = —).
- **Aylıq maaş:** recurring **Məsrəf** event (işçi FK, ödəniş günü default `business_date`, kassa-out, kateqoriya = əmək-aylıq); kvartal-hədəfli deyil → **bağ-səviyyə Məsrəf** → **bağın bütün sortlarına çəki-payı** (Q12 HƏLL — §2).
- **Sahibkar mədaxili (equity in):** IN event, kassanı artırır, **GƏLİR DEYİL** (Ümumi gəlir/Mənfəətə girmir), mayaya girmir; "Sahibkar çıxışı" ilə cüt — ayrıca **"Sahibkar hesabı"** görünüşündə netləşir (nə qoyub / nə götürüb). *(Sezon əvvəli kassa boşdursa hard-cap sistemi kilidləməsin deyə məcburidir.)*
- **Satış-olmayan IN** (subsidiya, dotasiya): sort/shipment breakdown **tələb etmir**, satış hesabatlarına girmir, Ümumi gəlirdə **ayrıca kateqoriya** kimi görünür.
- **Material alışı** `buy.type`-a görə axır: Məsrəf→Operating Cost, Sərmayə→Capex; Nağd/Köçürmə kassanı azaldır, Nisyə → təchizatçı verəcək, "köhnə qeyd" = pul hərəkəti yox.
- **Sahibkar çıxışı** = dividend/equity draw (tarixlə) — **xərc DEYİL**, maya-ya girmir, mənfəəti şişirtmir.

## 7. Hesabatlar
- **Derived, "yaradılmır"** — sistem özü çıxarır ("Excel-dəki kimi sıra-sıra deyil"). Read-only ekranlarda İxrac.
- Aylıq hesabat **4 saldo**: Anbar qalığı · Nisyə qalığı · Alacaq/Verəcək · Kassa qalığı.
- Tiplər: Ümumi / per-bağ / kvartal-əsaslı / sort-əsaslı / anbar(3 state) / nisyə-alacaq-verəcək.

## 8. Vahidlər
Pul = **bigint qəpik**; çəki = **gram integer** (float qadağan); ekranda AZN ₼ və kq/ton, tabular-nums.

## ⏳ Bu bölmədə açıq (registrdə)
Bad-debt/write-off siyasəti · ~~season boundary~~ **HƏLL: avto-retroaktiv (Q8)** · IAS 41 establishment-labour capitalization axını (verildi/veriləcək-də "bu iş establishment → sərmayə") · **sezon bağlanışı / lock-date — owner deferred (2026-07-04):** retro-dəyişiklik riski qəbul edildi, kilid MVP-dən sonra · org xərclərinin bağlara allokasiyası (deferred) · avtomatik ortaq-xərc bölgüsü (deferred).
