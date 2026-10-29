---
title: "agri — Texniki Tapşırıq Dokumentasiyası (SRS) — indeks"
type: srs-index
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, spec, index]
---

# agri — Texniki Tapşırıq (SRS)

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/00-uz-mundericat]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Kod yazılmadan əvvəlki spesifikasiya. Mənbə: `Fayl analizi və wiki` path-inin dərin çıxarışı (192 tapıntı, mənbə-sitatlı) + ADR-lər (0007–0011). Hər bölmə ayrıca fayldır.

## Bölmələr
| # | Bölmə | Status |
|---|---|---|
| 01 | [[srs/01-domain-model]] — entities, torpaq iyerarxiyası, əlaqələr | ✅ |
| 02 | [[srs/02-roles-rbac]] — Rollar & RBAC (~~5 rol × 12 modul~~ → **⚡SRS-v2 #1/#2: 6 rol × 11 modul**; ⚡#35 bağlandı 2026-09-24 (Dəq 5 = a): MVP-1-də 6 statik rol + kodda default-lar, Sahibin rol icazələrini dəyişməsi MVP-1-dən sonra — [[code-sessions/OWNER-QERARLAR]] §8) | ✅ |
| 03 | [[srs/03-modules]] — Modullar (~~12~~ → **11**, ⚡SRS-v2 #1) — ekran müqavilələri | ✅ |
| 04 | [[srs/04-finance-maya]] — Maliyyə & Maya | ✅ |
| 05 | [[srs/05-field-work]] — Field Work axını (iki-fazalı plan/fakt) | ✅ |
| 06 | [[srs/06-materials-inventory]] — Materiallar & Anbar (3-state, ~~take/consume~~ → Tamamlada birbaşa sərf ⚡SRS-v2 #5, ~~WAC~~ → partiya-səviyyəli uçot, default FIFO ⚡SRS-v2 #4) | ✅ |
| 07 | [[srs/07-tenure]] — Torpaq tenure (mülkiyyət/icarə/pai/subicarə) | ✅ |
| 08 | [[srs/08-integrity-audit]] — Data integrity, audit, status lifecycle | ✅ |
| 09 | [[srs/09-non-functional]] — Non-functional (mobile-first, i18n, units, security, ixrac) | ✅ |
| 10 | [[srs/10-persistence-api]] — Persistence & API sərhədləri | ✅ |

## Artıq kilidlənmiş qərarlar (ADR-lərdən)
- **Stack:** Nest(Express)+Postgres16+PostGIS+TypeORM · [[decisions/0007-backend-stack]] (+ **⚡SRS-v3 (owner 2026-08-11):** Redis cache + BullMQ, iki ayrı instansiya — ADR-0007 «Cache & Queue YOXDUR» əvəz olunub, [[decisions/0013-redis-cache-queue]]; Node 24 LTS + yarn 4.14.1 — [[CONVENTIONS]] K-17, 2026-08-16)
- **Tenancy:** shared-schema org-scoping, ~~RLS sonra~~ → **⚡SRS-v3 (owner 2026-08-11): RLS Faz 0-dan MƏCBURİ** ([[decisions/0012-rls-faz0]]); kontekst = sorğu-başına transaction + `SET LOCAL` ([[decisions/0014-tenant-context-propagation]], 2026-08-16) · [[decisions/0008-multi-tenancy-org-scoping]]
- **Finance:** event-spine + consumption-allocation, **maya = çəki-payı, per-kvartal + per-bağ per-sort** (**⚡SRS-v3, prototip 22–23.09 R-07b:** ortaq xərc kvartallar/məhsullar arası **hektar** payı ilə, kvartal daxilində sortlara çəki payı), ~~WAC~~ → **⚡SRS-v2 #4 (owner 2026-07-17): partiya-səviyyəli uçot, seçim defaultu FIFO** (ADR-0009 mətni hələ WAC deyir — köhnəlib), bigint qəpik, double-entry yox · [[decisions/0009-finance-cost-model]]
- **Spatial:** PostGIS, map UI sonra/substruktur indi · [[decisions/0010-spatial-postgis]]
- **Conventions:** maliyyə SQL views+golden test, DB-audit, offline-ready, karpathy · [[decisions/0011-build-conventions]]
- **Session qərarları (2026-07-04):** ID=UUID; kanonik model = yeni `baseKvartals`(geometriya+tenure)+`userFin` ledger (Müqavilə№/tarixlər köhnədən merge); persistence=tam server-side; **Sərmayə maya-dan xaric**; ~~modul dəsti=**12** (prototip nav)~~ → **⚡SRS-v2 #1: 11 modul**; mobile-first (köhnə desktop-first ləğv); ƏDV=sonra; tenure=hər ikisi (mülkiyyət əsas + icarə); ~~pre-harvest maya=planlanan yield təxmini (≈)~~ → **⚡SRS-v2 #21 (13.07): pre-harvest maya GÖSTƏRİLMİR** (fakt yoxdursa boş).
- **§05 owner qərarları (2026-07-04):** yığım axşam-faktda **per-sort kq breakdown MƏCBURİ** (sort seçilməsə yığım tamamlanmır) → per-sort maya mənbəyi; **itki/tələf** ~~genişləndirilmiş **Scouting** müşahidəsinin strukturlaşmış sayı ilə qeyd olunur~~ → **№26 (owner 2026-07-17): ayrıca «Ağac itkisi» modalı kanondur** (Scouting-dən asılı deyil) (canlı say = qeyd − itki).
- **Architect re-review qərarları (2026-07-04, 30-agent workflow — 19 təsdiqlənmiş tapıntı):** ~~**Org kassası** (3-cü cost-object; org xərcləri mayaya girmir; ümumi mənfəət = Σbağ − org; allokasiya deferred)~~ → **⚡SRS-v2 #7 (owner 2026-07-17): Org cost-object MVP-də YOX** («Org» yalnız hesabat aqreqatı) · ~~**tək org bank + per-bağ nağd** (Köçürmə→bank, Nağd→kassa; hard-cap hesab-səviyyə; dashboard breakdown)~~ → **⚡SRS-v2 #7: yalnız per-bağ kassalar** (org bank hesabı YOX; Nağd və Köçürmə eyni bağ kassasına) · **Operator əmək = yalnız "veriləcək"**, ~~"verildi"=Menecer/Sahib/Mühasib təsdiqi~~ → **⚡SRS-v2 #8:** «Əmək təsdiqi» queue YOX, borclar Verəcəklər-də hədəfli «Ödə» ilə bağlanır (Menecer yalnız işçi borclarını — owner 2026-09-23 D26④) · ~~**fiziki daşıma LOCK** (qeydiyyatsız; "yararsız+alış" workaround QADAĞAN — ikiqat sayma)~~ → **⚡SRS-v2 #3: anbarlararası transfer VAR** (R-34, TR-№) · **beh/avans MVP-də** (iki-istiqamətli, gəlir/xərc deyil, partiya-offset) · **aylıq stocktake minimum** (maker-checker/foto deferred) · ~~**sezon kilidi deferred** (retro riski qəbul edildi)~~ → **⚡SRS-v3:** sezon `(bağ, məhsul)` əl ilə bağlanır (prototip 22–23.09, Handoff R-07a/R-07f) + dövr kilidi `cfgLockDate` R-52 (owner 28.08) · **pai = yalnız etiket** (maliyyə hesablanmır, əllə Məsrəf). + Fix-lər: disposal event (alış-trace yox), sahədə-işlək→yararsız (used+returned+wasted=taken), ~~"köhnə qeyd"=opening-balance klassı~~ → **⚡SRS-v2 #20 (owner 2026-07-17): retro və opening-balance AYRI mexanizmlərdir**, retro hard-cap, nisyə FIFO bağ-scoped, təchizatçı "ödəniş ver" simmetrik, kassa sayımı, sahibkar mədaxili (equity in), aylıq maaş axını, satış-olmayan IN, ortaq Məsrəf iki qeydə bölünür, ghost-stok qorunması.

> **2026-07-04 uploads mənbə axtarışı:** açıq registr 50-agent workflow ilə prototip mənbələrinə qarşı yoxlandı — 18 sualda sitatlı mənbə cavabı tapıldı (prototip faktı; owner təsdiqi qalır), 7 sualda heç nə yoxdur. Sübutlar: [[srs/registry-evidence-2026-07-04]]. **⚠️ Q9-b insert-between SRS ilə ziddiyyətdədir** (mənbə tələb edir + prototip implementasiya edib, SRS deferred deyir). → **Bağlandı: ⚡SRS-v2 #10 — insert-between rəsmidir** ([[texniki-hesabat/_konvensiya]]).

## ⏳ Açıq xırda suallar (SRS-i bölmə-bölmə yazanda bağlanacaq)
1. **Rol×modul icazə matrisi** — mən layihələndirib təsdiqinə verəcəm (§02).
2. **Təhlükəsizlik dəyərləri** — session müddəti, parol siyasəti, failed-login lockout (N cəhd), tamper-evident audit (§02/§08). **Mənbə (qismən): audit append-only + actor avtomatik təsdiqlənir; session/parol dəyərləri mənbədə YOX** (lockout=5/15 artıq owner qərarıdır). → **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] C1a/C1b):** access 1 saat · sessiya/refresh 3 gün mütləq · «məni xatırla» 30 gün · idle 8 saat · reset linki 1 saat · dəvət linki 72 saat · kilid 5/15 · parol min 8 (parol qaydaları dəqiqləşdirmə 3 ⏳).
3. **Lifespan defaults** — **mənbə cavabı tapıldı:** prototip defaultları Armud=25, Nar=20 (`ekmeLifeDef`); sort atribut cədvəli (Yetişmə=mövsüm etiketi, Saxlama=ay-aralığı) da var, amma 5 sortluq. Qalır: owner təsdiqi + atribut dəyər aralığının rəsmiləşməsi (§01/§03) → [[srs/registry-evidence-2026-07-04]].
4. **AKEA hesabat formatı** — **mənbə: sütun siyahısı YOXDUR**; yeganə tələb 10m parsinka qaydası + yoxlama vizitinə hesabat. Sahələr owner-dən (§03).
5. ~~Loss qranulyarlığı~~ — **mənbə cavabı: əkmə səviyyəsi, sənədləşmiş şüurlu məhdudiyyət** (cərgə/seksiyaya paylanmır); owner təsdiqi ilə bağlanır (§03).
6. **Rollup dəqiqliyi** — **mənbə cavabı: P7 bağlanıb — kvartal/bağ = qeydə alınmış/əkilmiş say, geometrik yalnız "tutum ≈N"; cərgə-material = rowRange dəqiq / kvartal ≈ allokasiya; per-row consumption ledger qəsdən yox (C13)**; owner təsdiqi ilə bağlanır (§03/§06).
7. **Bad-debt/write-off** siyasəti (aging bucket-lərdən əlavə) (§04).
8. ~~Season boundary~~ — **HƏLL (owner 2026-07-04): BƏLİ, avtomatik retroaktiv yenilənir** (hesabatlar derived — sərhəd düzəlişi = məlumat düzəlişi; sezon-kilidi deferred qərarı ilə tutarlı) (§04).
9. **Xırda deferred — mənbə cavabları tapıldı:** (a) "Bağ sahəsi" KPI son prototipdə QƏSDƏN YOX (köhnə iterasiyada var idi — ölü kod); (b) **⚠️ insert-between: ZİDDİYYƏT — transkript tələb edir + prototip implementasiya edib (renumber+history+audit; silmədə yox), SRS "append-only deferred" deyir (stale wiki-dən) → owner qərarı MÜTLƏQ;** → **bağlandı: ⚡SRS-v2 #10;** (c) terminologiya: dinamik mətnlərə tətbiq olunur, statik cümlələr qalır — SRS "tam əhatə" tələbi yazmalıdır (§03) → [[srs/registry-evidence-2026-07-04]].
10. **Multi-user concurrency** siyasəti (last-write-wins / locking / merge) (§10).

## ⏳ §06-dan yeni açıq (tam siyahı → [[srs/06-materials-inventory]] ⏳)
11. ~~Bağlararası MATERIAL transferi~~ — ~~**HƏLL OLUNDU (owner 2026-07-04): MVP-də YOX, deferred.** Pul transferi kilidli qalır; material lazım olsa alış/yararsız ilə (§06 §12).~~ → **⚡SRS-v2 #3 (prototip 13–14.07): anbarlararası transfer VAR** (R-34, TR-№, partiya-FIFO).
12. ~~Bağ-səviyyə Məsrəfin maya-hopması~~ — **HƏLL (owner 2026-07-04): bağın BÜTÜN sortlarına çəki-payı ilə** paylanır (waste itkisi + aylıq əmək + stocktake say-fərqi; per-sort maya TAM xərci əks etdirir). *(Org xərcləri daxil deyil — org cost-object, mayaya girmir.)* (§04 §2) → **⚡SRS-v3 (prototip 22.09 ⑤ + 23.09 C-1, Handoff R-07b):** ortaq (hədəfsiz) xərc kvartallar/məhsullar arasında **hektar** payı ilə, kvartal daxilində sortlara çəki payı ilə; org cost-object MVP-də YOX (⚡SRS-v2 #7).
13. ~~Durable/Sərmayə yararsız write-off~~ — **HƏLL (owner 2026-07-04): ayrıca "Sərmayə itkisi" sətri** — mənfəətə/mayaya toxunmur, capex tarixi cəmi dəyişmir, hesabatda açıq görünür (§06 §11, §03 №7).
14. **Trellis-normalar** — ~~tam açıq~~ **QİSMƏN HƏLL (mənbədə var):** discovery-doc normaları prototip wizard step-4-də sənədlidir: `10 m → 1 parsinka (AKEA) + 2 anker + 2 gripler; məftil = cərgə_sayı(2→7) × uzunluq; tros; şlanq = uzunluq` (Registry defaults, redaktə olunan). **Açıq qalan yalnız:** məftil 2→7 artım cədvəli — **2026-07-04 axtarışı təsdiqlədi: cədvəl heç yerdə YOXDUR** (yalnız manual input min2/max7 + sərbəst qeyd; redaktədə 2-yə reset bug-ı) — owner-dən.
15. **Struktur redaktəsi → trellis material:** **mənbə: boşluq təsdiqləndi** — prototipdə kvartal silinəndə materiallar xəbərdarlıqsız səssiz silinir, cərgə azalanda möhürlənmiş qalır, avto-waste yox. Disposition qaydası (yararsız/waste, orfan review, re-target) owner-dən (capex disposition).
16. **Alış vahidi ≠ sərf baza-vahidi** — **mənbə: konversiya heç yerdə YOX (tək vahid)** → MVP tək-vahid LOCK təklifi güclənir; owner təsdiqi qalır.
17. **Lot/batch + expiry (FEFO) + ting mənşə/yaş** — **mənbə: expiry/FEFO və mənşə YOX; lot yalnız satışda görüntü sətri; ting yaşı VAR (sərbəst rəqəm, iki yaş: ümumi + bu bağda)**; MVP/deferred qərarı owner-dən.
18. **Reorder-point / min-stok** — **mənbə: YOX** (yalnız əkmə anında kifayətlilik yoxlaması) → deferred namizədi; owner təsdiqi qalır.
19. **Yararsız→təmir geri-qayıtma** axını — **mənbə: heç nə yoxdur** ("Təmir" yalnız xərc kateqoriyası); owner-dən.

## ⏳ §07-dən yeni açıq (tam siyahı → [[srs/07-tenure]] ⏳)
20. ~~İcarə avto-generasiya + due-date~~ — **mənbə SRS-i təsdiqləyir: prototipdə də yox, yalnız bitmə xəbərdarlığı (<180 gün)** → deferred qərarı mənbə ilə uyğun, owner nod-u ilə bağlanır.
21. **Müqavilə sahəsi override** — **mənbə: leaseFee heç vaxt məbləğə çevrilmir (yalnız ₼/ha/il dərəcə), sahə bazası mövcud deyil** → hesablama bazası (derived vs müqavilə ha) owner-dən qalır.
22. ~~Pai maliyyə modeli~~ — **mənbə "pai=etiket" qərarı ilə tam uyğun: pai üçün heç bir ayrıca maliyyə məntiqi yox** → owner nod-u ilə bağlanır. Yan tapıntı: demo datada 4-cü tip "Subicarə" var (dropdown-da yox).
23. **`lease_contracts` entity + kadastr** — **mənbə: entity yox (flat sahələr), il-üzrə fee/skan/fiz-hüquqi/kadastr heç yerdə**; SoftFarm namizədləri (landlord AP, share %, contract-type enum) qalır; AZ kadastr tələbi owner-dən.
24. **Operator field-level masking bütövlüyü (genişləndirildi 2026-07-04):** lease maliyyə sahələri (§07) + **Reyestr party balans sütunları** (Kassa gizli ikən Reyestr yolu ilə sızma) + digər dolayı maliyyə sızma yolları — vahid masking qaydası (§03 №2 §2.8, №10 §10.2).
25. **İcarəyə vermə** (biz landlord — gəlir tərəfi) — scope-dan kənar, gələcək.

## ⏳ §03-dən yeni açıq
26. **İxrac format spesifikasiyası** — **mənbə cavabı: prototip export drawer = Excel (.xlsx, default) + PDF; CSV heç yerdə yoxdur; tiplər: Ümumi/bağ/sort/kvartal/anbar/nisyə.** §09 §6 "CSV+Excel" təklifi prototiplə FƏRQLİDİR → owner seçimi: Excel+PDF (prototip) vs CSV əlavəsi → [[srs/registry-evidence-2026-07-04]]. → **Bağlandı: ⚡SRS-v2 #33 — ixrac = CSV (UTF-8 BOM + `;`), PDF YOX** ([[texniki-hesabat/_konvensiya]]).

## ⏳ §08–§10-dan yeni açıq (architect-təklifli, owner təsdiqi gözləyir)
27. **Performans hədəfləri** (§09 §7): ≤5s cold load / ≤500ms interaksiya / ≤300ms API p95 — konservativ təklif. → **⚡SRS-v3 (owner 2026-09-23, C3): p95 ≤ 300 ms rəsmi büdcədir** ([[code-sessions/OWNER-QERARLAR]]).
28. **Hosting/backup/monitorinq** (§09 §8): gündəlik backup + PITR ≥30 gün; health endpoint + strukturlu log + error alerting — hosting qərarına bağlı. → **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5):** hostinq/backup/deploy owner-in öz işidir.
29. ~~Tarix formatı~~ — **mənbə təklifi təsdiqləyir: prototip dominant DD.MM.YYYY (audit: +HH:mm), narrativdə "10 Mart 2019" (dateAz), ISO yalnız storage** → owner nod-u ilə bağlanır (§09 §3.5).
30. **Əlçatanlıq minimumları** (§09 §9) — **mənbə qismən dəstəkləyir: tap targets ≥44px + üfüqi daşma qadağan + cədvəl→kart/scroll (prototip CLAUDE.md); WCAG kontrast/16px font mənbədə yox** — təklif olaraq qalır.
31. **API texniki konvensiya paketi** (§10): /v1 versiyalama · offset pagination + determinist sıralama · auth rate-limiting · minimal error-kod siyahısı (STALE_UPDATE, HARD_CAP_CASH, HARD_CAP_RETRO, STOCK_INSUFFICIENT, OVERLAP_CONFLICT, TRANSFER_LOCKED, FORBIDDEN_SCOPE). → **⚡:** `TRANSFER_LOCKED` ləğv (⚡SRS-v2 #3); `HARD_CAP_CASH` → `OVERDRAFT` ([[CONVENTIONS]] K-10, owner 2026-08-16); OpenAPI 3.1 koddan + CI drift gate (K-10.1, 2026-08-17).
32. **§08 dəqiqləşdirmə paketi** (→ [[srs/08-integrity-audit]] ⏳): sənəd № scope+gap siyasəti (№=display, zəncir=client-UUID — §10 §7 ilə eyni maddə) · bloklanmış-cəhd jurnalı · void kaskad guard-ları (qaralama əmək avto-etibarsız, sərf-olunmuş intake void bloku) · qeyri-maliyyə derived VIEW/golden əhatəsi · ləğv-vs-arxiv sərhədi · audit actor rol-snapshot (#2 ilə birgə). **Mənbə cavabı (qismən): № scope=növ-üzrə prefiks (GS-/MS-/SR-/KS-/Sİ-/ÖD-, ardıcıl); void: yalnız pending, səbəb məcburi, materiallar qayıdır, dərived balanslar avto geri açılır; gap siyasəti və bloklanmış-cəhd jurnalı mənbədə YOX** → [[srs/registry-evidence-2026-07-04]].

## ✅ LINT rekonsiliasiyası (2026-07-04, §03 birləşdirməsində)
- **Kassa sayımı = Sahib/Mühasib** (§04 §4 "Menecer/Sahib" düzəldildi — §02 matris üstün; Menecer maliyyə=oxu).
- **Bağlararası PUL köçürməsi = Sahib/Mühasib** (§06 §14 düzəldildi — eyni əsas).
- **Org Nağd xərc marşrutu** = bağ nağd kassasından, cost-object=Org (Q1+Q2 owner cavablarının derivasiyası; §04 §4).
