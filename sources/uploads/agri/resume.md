---
title: "agri — Layihə fazası / RESUME (dizayn qərarlarının tarixçəsi)"
type: resume
status: active
created: 2026-07-04
updated: 2026-10-20
tags: [resume, handoff, state, moc]
---

# agri — RESUME (layihə fazası və dizayn tarixçəsi)

> **Giriş nöqtəsi 2026-09-24-dən [[NOW]]-dur** (≤3 KB, hər sessiyada hook ilə avtomatik yüklənir). Bu fayl layihə fazasını, MVP kəsiyini və dizayn qərarlarının tarixçəsini saxlayır — cari vəziyyət üçün NOW və [[code-sessions/SESSION-STATE]] daha təzədir.

> ⚡ **KOD FAZASI BAŞLAYIB (2026-08-17).** Bu fayl layihə fazasını və dizayn qərarlarını saxlayır;
> **kod sessiyasının vəziyyəti** ayrıca sənəddədir → **[[code-sessions/SESSION-STATE]]** (hər kod sessiyasında yenilənir).
> Kod yazmağa davam edirsənsə **əvvəlcə onu oxu**. Ziddiyyətdə sıra: **repo > SESSION-STATE > resume.md**.
> ⚡ **2026-09-23 — OWNER CAVAB VƏRƏQİ DOLDURULDU ([[code-sessions/OWNER-QERARLAR]]) + VAULT LINT ([[syntheses/lint-2026-09-23-design-view]]).** D26① cavablandı (Mühasib Reyestrdə: kontragent/torpaq sahibi/maliyyə kateqoriyası/İşçilər — yarat, düzəlt, sil; silmə audit-də) → **Həftə 3 `registry` bloku açıldı**; B5 **reyestrlər bağ-bağ** (yeni bağ yalnız sistemin statik datası ilə); auth dəyərləri (access 1 saat, sessiya 3 gün mütləq, dəvət 72 saat, parol min 8, 2FA yox); superadmin müştəri org-unda yaza bilər (P4, audit `PLATFORM`). **⚠ ⚡#35 yenidən açıqdır** — owner rolların sonradan Sahib tərəfindən dəyişdirilməsini istəyir, dizaynda bu artıq var (Reyestr → «Sistem girişi & Rollar»). → **✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8)**. Kanon yeniləmələri (ACIQ, ADR, CONVENTIONS) main sessiyadadır.
> ⚡ **2026-09-22 — SUPERADMIN QURULDU ([[decisions/0016-platform-admin]]).** Owner qərarları 1a·2a·3b·4b: platforma admini ayrıca cədvəldə, CLI ilə yaranır, bütün müştəriləri görür (3b — müddətli dəstək girişi rədd edildi), org + Sahibi o yaradır (N1 yenidən formalaşdı). Kod `platform-admin` branch-ındadır (10 commit, push YOX); açıq qərarlar [[ACIQ-SUALLAR]] §P (P2 2FA ən vacibi).
> **2026-10-14:** MVP-1 + MVP-2 backend ✅ (`main` `62ba099`) — qalan frontend, hosting, Brevo → [[syntheses/mvp-roadmap]], [[NOW]].
> ★ **Layihənin tamamlanma şərti (owner 2026-09-24, dizayn `claude_design_logic_view/wiki/Decisions.md:102`):** Göllər və Aqronom bölmələri tam formada olmadan layihə bitmiş sayılmır. Suvarma & Göllər — dizaynda ✅ TAM qəbul olunub (2026-10-26, Decisions.md:528–530; yeni model: ayrıca modul, ölçü saat); Aqronom — ⏳ owner məlumat gətirəcək. Backend-də hər ikisi hələ yoxdur → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Y-01, Z-25, Z-28 (LINT 2026-11-03).
>
> Qısa vəziyyət (~~2026-08-19~~ → yeniləndi 2026-09-23, mənbə [[code-sessions/SESSION-STATE]]): Həftə 1 ✅ · Həftə 2 çıxtısı (M1) ✅ · superadmin P.1–P.10 ✅ (09-22) · B.21 ✅ (09-22) · ~~B.20 `bootstrap:owner`~~ → ADR-0016 ilə əvəzləndi · **Faza B: yalnız B.18 `GET /v1/roles` qalıb** (D26 ① cavablandı 09-23). **22 canlı endpoint**, 13 migration. Qrafik ~4 həftə geridə; **növbəti = Həftə 3 `registry`**. Push/merge owner-dədir.

## Faza (2026-08-10) — ⚠️ DİZAYN DELTASI ÜZƏ ÇIXDI

**`claude_design_logic_view/` (43 MB) analiz edildi → hesabat ÜÇÜNCÜ dəfə köhnəlib.** Texniki hesabat 2026-07-16-da dondurulub, amma prototip/dizayn işi **2026-08-05-ə qədər davam edib** (S0 №2 18.07 · S4 ×4 21–22.07 · S5 03.08 · sahib canlı raundu 03.08 · klik-turu 04.08 · Reyestr 2.0 R1–R4 icra 05.08) + **5 plan sənədi hələ təsdiq gözləyir** (Sistem girişi U1–U4 · Tənzimləmələr 2.0 T1–T5 · Kateqoriyalar K1–K3 · İşçi qatları D1–D4 · Reyestr qalıqları) + S6 İdxal başlanmayıb. **Dizayn DONMAYIB.**

Delta: **69 owner qərarı (26 BLOKER · 29 VACİB · 14 UI-ONLY)** + **22 spec boşluğu** → dublikatsız **24 BLOKER**. Tam registr: [[syntheses/design-delta-2026-08-10/00-MASTER]] (+ `01-hesabat-delta`, `02-wiki-handoff-delta`, `03-mobil-artefakt-delta`).

Ən ağırları: **Ziyan jurnalı** (yeni ledger, mayaya girmir — hesabatda 0 qarşılıq) · **Replant + əkmə-id-aware rowSorts + lossRowAllocOf** (əkmə/cərgə domen modeli dəyişir) · **Proqnoz maya** · **İDXAL səthi** (hesabatda yalnız İxrac var) · **Party sahələri VÖEN/Ünvan/Növ** · **6 yeni org_settings** · kanon ziddiyyətləri: tək kassa jurnalı vs ayrı ÖD reyestri (C1) · base override+tombstone vs ⚡#30(b) (C2) · itki «geri alınmır» vs silinir (C3).

**✅ Owner arbitrajı 2026-08-10 — ROL MODELİ BAĞLANDI (⚡#35, [[texniki-hesabat/_konvensiya]]):** **kanon qalır — 6 statik rol enum + kod-sabit `O Y D L İ` aksiya matrisi**; `roles`/`role_permissions` cədvəlləri yaradılmır. Owner təsdiqi: 6 rolun hamısı realdır (Mühasib/Menecer/Baxış yaxın gələcəkdə daxil). (↻ 2026-09-24 Dəq 5 = a: bu yalnız MVP-1 üçündür; sonra Sahib redaktəsi gəlir.) **Prototipdə geri qaytarılır** (icra olunmayıb — bax 1b)**:** `userRoles` (custom rol) + `cfgRolePerms` redaktəsi (`mobil/agri-mobil.html:455,460,2225,5790`). **Prototipdə saxlanılır:** U1 istifadəçi CRUD + U3 bağ əhatəsi. Əsaslandırma: prototipin modul-səviyyə `0/1/2` dərəcəsi owner-in 2026-07-04 aksiya-səviyyə qərarlarını (Menecer maliyyə=oxu + tək istisna əmək təsdiqi; kassa sayımı; bağlararası köçürmə; ləğv) **ifadə edə bilmir**. → **C9/C10 bağlandı, Həftə 1 auth işi AÇIQDIR.**

**⚠ LINT 2026-09-23 — bu bölmədən sonra:** 05.08 planları icra olunub (U1–U3 owner klik-turu 11.08 ilə təsdiq), S6 idxal 29.08-də bitib; dizayn 23.09-a qədər davam edib (davamiyyət, tara, partiya mayası, saxlama lotu, yanacaq, lisenziya, dövr kilidi, idxal/ixrac, sezon modeli) → [[syntheses/design-delta-2026-08-10/00-MASTER]] §8 və [[texniki-hesabat/_konvensiya]] «⚡SRS-v3». Owner 21.09: **spec-dondurma tarixi YOXDUR**. Kanonik prototip indi TƏK nüsxədir: `claude_design_logic_view/agri FMS.dc.html` (21.09).

**Mobil artefakt tapıntısı:** «mobil build» ayrıca mobil versiya DEYİL — `agri-mobil.html` (05.08) masaüstü `agri FMS.dc.html`-in (21.07) **supersetidir** (52 vs 39 persist açarı, yalnız masaüstündə olan açar = 0). **Hesabat köhnə artefaktı sitat gətirir; backend cədvəl xəritəsi 52-lik açar siyahısından çıxarılmalıdır.**

**Mənbə boşluqları (dürüstlük):** S1 və S3 sessiya hesabatları qovluqda YOXDUR (D-18 «tarix opsional» icra olunubsa ⚡#13 ilə 27-ci bloker yaranır — sübut yoxdur); 28.07 sənədi yoxdur; `storeCat` heç bir wiki faylında tapılmadı.

## 🎯 MVP-1 KƏSİYİ (owner, 2026-08-11)

**Hədəf meyarı (owner):** *«MVP heç olmasa 1 bağın müəyyən hissəsini bura keçirə bilsin»* — yəni işlək **şaquli kəsik**, 15 modulun yarımçıq eni deyil.

**MVP-1 = 7 modul:** `auth` → `registry` (işçilər · iş növləri · vahidlər · sortlar · kateqoriyalar) → `land` (bağ/kvartal) → `plantings` → `field-work` (səhər plan → axşam Tamamla) → `materials` (alış → sərf) → `finance` (Məsrəf + per-bağ kassa).

**MVP-2-yə qalan 8:** `accounts` (aging/nisyə detalı) · `agronomy` · `machinery` · `alerts` · `dashboard` · `tenure` · `audit` **ekranı** · `users` idarəetmə ekranı.
⚠️ Audit **yazılışı** ilk gündən var (DoD bənd 5) — sonraya qalan yalnız audit ekranıdır.

⚠️ **Unutmamalı:** bağın datasını içəri keçirmək **başlanğıc vəziyyət** tələb edir — mövcud kassa qalığı · stok · borclar · əkmələr (`opening-balance` + retro mexanizmi). Ayrıca task kimi planlanmalıdır, yoxsa «sistem hazır, içi boş» vəziyyəti yaranır.

⚠️ [[texniki-hesabat/07-layihe-teqvimi]] bu kəsiyə görə **yenidən sıralanmalıdır** (hazırda 15 modul ardıcıl). Faz 1 sırası riskə görə: **materials + partiya-FIFO view + maya + golden dataset ƏVVƏL**, CRUD modulları sonra.

## 🔶 NÖVBƏTİ ADDIM (2026-08-11)

**Kod başlaya bilər — sərt bloker qalmadı.** ✅ RLS (ADR-0012) · ✅ Redis/BullMQ (ADR-0013) · ✅ rol modeli (⚡#35) · ✅ MVP-1 kəsiyi · ✅ [[CONVENTIONS]].

✅ 2026-08-11 əlavə: **K-14** adlandırma · **K-15** lay/data axını · **K-16** zaman (anlar UTC `timestamptz` · `business_date`=`date` · qurşaq ~~`org_settings.timezone` per-org~~ → `farm_settings.timezone` per-bağ, owner 2026-09-30) · **K-17** `agri-api` · GitHub private + Actions · ~~Node 22 · pnpm~~ → **Node 24 LTS · yarn 4.14.1** (owner 2026-08-16, [[CONVENTIONS]] K-17).

Qalan (kodu bloklamır): **A2** hosting/backup/büdcə — *deploy-a qədər* · **A3** ops təcrübəsi · **A4** frontend-i kim yazır · ~~**N1** ilk OWNER bootstrap~~ ✅ ADR-0016 (superadmin CLI + org/Sahib API, 09-22) · **N2** golden dataset mənbəyi (owner 09-23: əvvəl `~/Downloads/arxive/$RXNAUC9.json` yoxlanır) · **N3** org provisioning seed ✅ owner 09-23 «b» — yalnız sistem-qorunan sətirlər. A2/A3/backup: owner 09-23 — deploy/hostinq/backup-ı özü edir; A4: frontend-i sonra owner-in dostu yazır.

Faz 0 task 1: `Projects/agri/shoomla/` silinir (231 sətir `nest new` boilerplate, 0 commit, saxlanmalı heç nə yoxdur) → təmiz skeleton + [[CONVENTIONS]] repo kökünə.

## 🗄️ Köhnə növbəti addım (2026-08-10)
1. **⏸ Owner: «necə başlayaq» qərarı gözlənilir.** Variantlar: (a) Həftə 1 infra indi + delta paralel; (b) əvvəl delta hesabata işlənsin, sonra kod; (c) prototip işini rəsmi dondur, sonra backend. *Mövqeyim: **rol bloker-i ⚡#35 ilə bağlandığı üçün Həftə 1 (infra + auth) tam açıqdır və indi başlaya bilər** — amma Həftə 2+ (domen modulları) delta keçidi olmadan başlamamalıdır (23 bloker qalır).*
1b. ~~**Prototip tərəfində borc:** U2 geri qaytarılması (`userRoles` + `cfgRolePerms` redaktəsi) — dizayn sessiyasında icra olunmalıdır.~~ → **İcra olunmayıb** (kanonik `agri FMS.dc.html` 09-23-də canlı matris + custom rol saxlayır) və owner 2026-09-23 D26②–⑥ əks istiqamətdə danışır → ⚡#35 açıq ([[syntheses/lint-2026-09-23-design-view]] §5) → ✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8).
2. **Kod qaydaları: [[CONVENTIONS]]** (K-01…K-13, Faz 0-da repo kökünə köçür) · **ADR-0012 RLS (⏳ təsdiq)** · **ADR-0013 Redis+BullMQ ✅**.
3. **Bütün açıq suallar tək yerdə: [[ACIQ-SUALLAR]]** — təcililik sırası ilə (🔴 Faz 0 bloker · 🟠 Faz 1 bloker · 🟡 kod gedişində). Cavab gələndə oradan silinir, qərar kanona yazılır.
3. Delta təsdiqlənəndən sonra: registr → hesabat fayllarına **⚡SRS-v3** işarəsi ilə işlənir.

---

## Faza (2026-07-16) — TARİXİ (delta ilə üstələndi)
**TEXNİKİ LAYİHƏ HESABATI (backend spec, Mimsan janrı) DRAFT v2 TAMAM** — `texniki-hesabat/` (8 bölmə + 18 modul faylı; ~~`TAM-HESABAT-v0.1.md` birləşməsi~~ — köhnəlmiş avtomatik birləşmə 2026-09-23 LINT-də silindi, bölmə faylları kanondur; ~4000 sətir; backend BUNA əsasən yazılacaq). Kritik hadisə: demo qovluğu yenidən dərin oxundu (10-agent) — **prototip SRS donmasından (04.07) sonra 05–15.07 arası ~40 tarixli owner qərarı ilə təkamül edib** → 10 BLOKER + 37 VACİB delta ([[syntheses/demo-vs-srs-2026-07-16]]). **Owner arbitrajı (2026-07-16): prototip üstündür** — hesabat prototip-qalib kanona yazıldı, hər supersession **⚡SRS-v2 #N** işarəli (əsas: 6 rol +Aqronom · 11 nav / 15 backend modul · **partiya-FIFO — WAC deyil!** · transfer R-34 VAR · A3 material axını · plan kəmiyyətsiz + norma-median R-27 · per-bağ kassa cashbook (org bank yox) · Tamamlada verildi/veriləcək (queue yox) · PHI/doza/minQ · insert-between rəsmi). Owner sualları: **5 kritik CAVABLANDI (2026-07-17** — FIFO-default partiya uçotu · per-bağ kassa qalır (Org=hesabat aqreqatı) · retro mayaya girir + opening-balance ayrıca mexanizm · R-33 üç-qatlı silinmə + backend soft-delete · phi_mode warn/blok-ixrac**) + 3 default təsdiqi (2026-07-17:** MW- maaş seriyası (9-cu) · ağac-itkisi modalı kanon · yeni-modul matris xanaları**) → KOD-BLOKER SUAL QALMADI.** Qalan açıqlar: Bağlar layout-u (frontend UX) + defer-flag-lar (№38–44), Aqronom A8 dərin-spec, retro hard-cap, cfgDozaPct dəyəri — heç biri Həftə 1-i bloklamır. İcra planı: **18 həftə / 7 faz / 9 milestone** ([[texniki-hesabat/07-layihe-teqvimi]]). Kod hələ YOX.

## Oxuma sırası (növbəti context üçün)
0. **(2026-09-23)** [[code-sessions/SESSION-STATE]] (kod) · [[code-sessions/OWNER-QERARLAR]] (son owner cavabları) · [[syntheses/lint-2026-09-23-design-view]] (dizayn → vault LINT) · [[ACIQ-SUALLAR]].
1. **`resume.md`** (bu fayl) → 2. **`texniki-hesabat/00-uz-mundericat.md`** (hesabat = kodun spec-i; `_konvensiya.md` = arbitraj kanonu) → 3. **`syntheses/demo-vs-srs-2026-07-16.md`** (delta registri + 15 owner sualı) → 4. **`srs/00-index.md`** (⚡ maddələrdə köhnəlib — SRS v2 sync gözləyir) → 5. **`decisions/0007`–`0011`** (0009-un WAC bəndi ⚡#4 ilə revize gözləyir).

## 🔶 NÖVBƏTİ ADDIM (2026-07-16 — TARİXİ)
1. **⏸ START = owner işarəsi** (owner: "başlayacağıq mən deyəndə, yeni sessiyadan"). İşarə gələndə → **Kod fazası Həftə 1** ([[texniki-hesabat/07-layihe-teqvimi]] §7.2): repo/docker-compose/Nest skeleton/TenantContext/zərf/auth/CI + OpenAPI scaffold; karpathy intizamı (ADR-0011 §4) + Claude memory `use_karpathy_when_coding.md`.
2. Paralel/istəyə görə: **SRS v2 sync** — ⚡SRS-v2 registrindəki supersession-lar SRS §§ + ADR-0009-a işlənir (hesabatda D10 deliverable; kod-bloker deyil).
3. İstəyə görə: hesabatın owner oxunuşu + qalan xırda açıqlar (layout, defer-flag-lar, A8) — kod gedişində bağlana bilər.

---

## ✅ TAMAMLANMIŞ

### Arxitektura qərarları (ADR)
- [[decisions/0007-backend-stack]] — Nest(Express)+Postgres16+PostGIS+**TypeORM**+JWT
- [[decisions/0008-multi-tenancy-org-scoping]] — shared-schema `org_id`, ~~RLS sonra~~ → RLS Faz 0 ([[decisions/0012-rls-faz0]], 2026-08-11)
- [[decisions/0009-finance-cost-model]] — event-spine + consumption-allocation, **maya=çəki-payı (per-kvartal + per-bağ per-sort)**, ~~WAC~~ → partiya-səviyyəli uçot, default FIFO (⚡#4, 07-17), bigint qəpik, double-entry yox; ⚠ ortaq xərc hektar payı + snapshot yox (prototip 22–23.09, ⚡SRS-v3) — ADR mətni hələ yenilənməyib
- [[decisions/0010-spatial-postgis]] — PostGIS, map UI sonra / substruktur indi
- [[decisions/0011-build-conventions]] — maliyyə SQL views+golden test, DB-audit, offline-ready, karpathy
- [[decisions/0002-tech-stack]] — qismən superseded (backend hissəsi)
- [[decisions/0012-rls-faz0]] (08-11) · [[decisions/0013-redis-cache-queue]] (08-11/16) · [[decisions/0014-tenant-context-propagation]] (08-16) · [[decisions/0015-authorization-principal-per-request]] (08-18) · [[decisions/0016-platform-admin]] (09-22)

### SRS bölmələri (`srs/`) — ⚠ köhnəlib (07-04 snapshot; kanon = `texniki-hesabat/`, hər SRS faylında LINT banneri var)
- [[srs/01-domain-model]] ✅ — entities, torpaq iyerarxiyası (Bağ→Meyvə→Kvartal→Seksiya→Cərgə→Ağac), bütün qaydalar
- [[srs/02-roles-rbac]] ✅ (**təsdiqləndi**) — 5 rol × 12 modul matrisi + scope + təhlükəsizlik
- [[srs/04-finance-maya]] ✅ — Sərmayə/Məsrəf, per-sort maya, Cash Position, nisyə FIFO
- [[srs/05-field-work]] ✅ — iki-fazalı plan/fakt, sənəd №, "Bütün kvartal" auto, qəpik-dəqiq əmək bölgüsü, dəyişməzlik/davam zənciri, material götür→sərf→qaytar; **owner:** yığım per-sort kq breakdown məcburi + itki genişləndirilmiş Scouting-lə
- [[srs/06-materials-inventory]] ✅ (draft, workflow-verified: 10 ziddiyyət+20 boşluq düzəldildi) — 3-state, per-bağ anbar+WAC, durable(Sərmayə)/istehlak(Məsrəf) ayrımı, take/consume anbar-invariantları, 3 giriş yolu+double-count, yararsız sinfə görə waste routing; **owner:** per-bağ anbar+WAC, yararsız→itki xərci, **bağlararası material transferi MVP-də YOX (deferred)**. **AÇIQ:** index #14–19 xırdaları (məftil cədvəli, vahid konversiya, lot/expiry, reorder, təmir-qayıtma); ~~#12/#13~~ HƏLL (aşağıda)
- **Maliyyə architect re-review** ✅ (2026-07-04, 30-agent, 19 tapıntı) — **8 owner qərarı:** Org kassası (3-cü cost-object, mayaya girmir) · tək org bank + per-bağ nağd · Operator əmək=yalnız "veriləcək" ("verildi"=maliyyə-rol təsdiqi) · fiziki daşıma LOCK ("yararsız+alış" workaround QADAĞAN) · beh/avans MVP-də · aylıq stocktake minimum · sezon kilidi deferred · pai=etiket. **12 fix** tətbiq olundu (§04×6, §06×5, §05×2, §02×1): disposal event, sahə-waste (used+returned+wasted=taken), köhnə-qeyd=opening-balance+retro hard-cap, FIFO bağ-scoped, təchizatçı ödəniş-ver, kassa sayımı, equity IN, aylıq maaş, subsidiya IN, ortaq Məsrəf 2 qeyd, ghost-stok. Q12 genişləndi.
- [[srs/07-tenure]] ✅ (draft, workflow-verified) — tenure per-kvartal (KvartalMeta), 4 tip, owner=party FK (Reyestr kontragent), icarə haqqı=Məsrəf→kvartal-hədəfli maya, leasePay İllik/Rüblük (avto-generasiya YOX), avans-offset, <180gün banner + "icarə bitir" hesabatı, müqavilə tarixçəsi, leaseEnd≡bitmə dedup (§01 yeniləndi); **owner:** pai=etiket, tək nümayəndə owner FK. **AÇIQ:** index #20–25
- [[srs/03-modules]] ✅ (draft, 17-agent workflow: 12 paralel drafter + 4 verifikator; 23 tapıntı→15 fix) — 12 modulun ekran müqavilələri (layout/forma/filtr/empty-state/RBAC/mobil), dərin bölmələrə istinad (təkrarsız), bugünkü 9 qərar ekranlara inteqrasiya (Kassa: hesab kartları + 4 tab + əmək-təsdiq queue kanonik yeri §9.6; Anbar: stocktake ekranı §5.4; Gəlir: beh/avans). **LINT rekonsiliasiyası:** kassa sayımı=Sahib/Mühasib, köçürmə=Sahib/Mühasib (§04/§06 düzəldildi — §02 matris üstün), org Nağd marşrutu=bağ kassasından cost-object=Org. **YENİ:** #26 ixrac formatı (→§09), #24 genişləndi

### Owner qərarları (2026-07-04) — tarixi (⚠ sonradan dəyişənlər: WAC → partiya-FIFO ⚡#4; modul dəsti 12 → 11 nav / 15 backend ⚡#1; «yığımdan əvvəl ≈» maya → göstərilmir ⚡#21; sezon → `(bağ, məhsul)` 09-22)
maya = **çəki payı**, per-kvartal + per-bağ, yığımdan əvvəl planlanan yield təxmini (≈) · **ƏDV = sonra** · İnventar = **WAC** · allocation = **istehlaka bağlı** · kanonik model = yeni `baseKvartals`+`userFin` (Müqavilə№ köhnədən merge) · **ID = UUID** · persistence = **tam server-side** · **Sərmayə maya-dan xaric** · modul dəsti = **12** · **mobile-first** · tenure = **hər ikisi** (mülkiyyət əsas + icarə mümkün) · RBAC: Menecer maliyyə=oxu, Operator maliyyə=gizli, lockout=5/15.

### 3 bloker qərar (2026-07-04 axşam) ✅ — maya modeli 100% TAM — TARİXİ (⚠ Q12 → ortaq xərc indi **hektar payı** ilə, çəki payı yalnız kvartal daxilində sortlar arası — [[decisions/0009-finance-cost-model]] Düzəliş 2026-09-23)
- **Q12:** bağ-səviyyə Məsrəf (aylıq maaş, waste, stocktake fərqi) → **bağın BÜTÜN sortlarına çəki-payı** (§04 §2).
- **#13:** sınıq Sərmayə materialı → **ayrıca "Sərmayə itkisi" sətri** (mənfəətə/mayaya toxunmur, capex cəmi dəyişmir) (§06 §11).
- **Q8:** sezon sərhədi dəyişəndə maya **avto-retroaktiv yenilənir** (derived) (§04 §2).
**Kod yazmağa bloker açıq sual QALMADI.**

### Dərin path çıxarışı
`Fayl analizi və wiki` tam oxundu (9-agent workflow, **192 mənbə-sitatlı tapıntı**) → SRS təməli. Kritik tapıntı: prototipdə **2 uzlaşmamış model** (torpaq + maliyyə) + 2 ID sxemi → SRS tək kanonik seçdi.

---

## 🗄️ Köhnə "növbəti addım" (2026-07-04 — TARİXİ; cari addımlar yuxarıda)
*(SRS bölmə-bölmə owner review planı texniki-hesabat arbitrajı ilə əvəzləndi: review indi hesabat + 15 sual üzərindən gedir; SRS approved statusları: yalnız §02, §04 — hər ikisi ⚡ maddələrdə köhnəlib.)*

Son üçlük (bir workflow-da, 16 fix) — arayış üçün:
- [[srs/08-integrity-audit]] ✅ — status lifecycle kanonik enum, dəyişməzlik matrisi, audit entry (actor=JWT, field-diff, reason məcburi halları), DB-trigger immutability, derived-balans siyahısı, void kaskad, uyğunsuzluq siqnalları
- [[srs/09-non-functional]] ✅ — mobile-first kilidli qaydalar, i18n (AZ+EN; terminology≠i18n), vahid/format (4-onluq maya istisnası), təhlükəsizlik (#2 ⏳ bağlı), ixrac CSV+Excel təklifi (#26), offline-ready, perf/backup/monitorinq architect-təklifləri (#27-30)
- [[srs/10-persistence-api]] ✅ — tam server-side, org-scoping, API zərf/laylar (ADR 0011 §5 + types), 15→12+spine modul xəritəsi (storage/product-intake çıxdı), PostGIS MVP sərhədi (polygon UI yox), optimistic locking + 409 STALE_UPDATE (Q10 təklif), sənəd № (zəncir=client-UUID, №=display), /v1+pagination+rate-limit+error-kodlar (#31)

- Detal + status: [[srs/00-index]]

---

## ⏳ AÇIQ SUALLAR (heç biri kod-bloker DEYİL) — tarixi (07-04); canlı növbə: [[ACIQ-SUALLAR]] + [[code-sessions/OWNER-QERARLAR]]
**2026-07-04 uploads mənbə axtarışı (50-agent):** registr prototip mənbələrinə qarşı yoxlandı — 18 sualda sitatlı cavab tapıldı, 7-də heç nə yox; sübutlar → [[srs/registry-evidence-2026-07-04]]. Bağlanmağa hazır (owner nod): Q5, Q6, #20, #22, #29. **⚠️ Yeni ziddiyyət: Q9-b insert-between** (transkript tələb edir + prototip implementasiya edib, SRS "deferred" deyir) — owner qərarı mütləq.
Tam siyahı: [[srs/00-index]] registr (32 maddə). Qruplar:
- **Architect-təklif, owner təsdiqi gözləyir:** #26 ixrac CSV+Excel · #27 perf hədəfləri · #28 hosting/backup/monitorinq · #29 tarix formatı · #30 əlçatanlıq · #31 API paketi (/v1, pagination, rate-limit, error-kodlar) · #32 §08 dəqiqləşdirmə paketi · Q10 optimistic locking + 409.
- **Xırda açıqlar:** Q3 lifespan (Armud/Nar) + sort atributları · Q4 AKEA formatı · Q5 loss qranulyarlığı · Q6 rollup dəqiqliyi · Q7 bad-debt · Q9 Dashboard KPI / insert-between / terminologiya statik mətn · #2 təhlükəsizlik dəyərləri · #14 məftil 2→7 cədvəli · #16–25 (§06/§07 xırdaları).
- **Şüurlu deferred:** sezon-kilidi · bağlararası material transferi · org allokasiya · maker-checker/foto · pai tam modeli · lease_contracts entity · kadastr.

## Yan mövzular (kod-öncəsi deyil)
- ~~**App adı — qərar YOX** (owner 2026-09-23 C8: «onda qalsın» — indi lazım deyil). Soomla/Shoomla/**Kəndçi rədd** (səbəblər: Unity SDK / Joomla+türkcə "şum" / "kəndçi"=kinayəli). Tövsiyə: **Novbar** (ilk-meyvə, premium) və ya **Bağban**. İstifadəçi bəzi adları bəyəndi. Trademark/domain clearance lazımdır.~~ → ✅ **Məhsulun adı Shoomla** — owner 2026-10-10 [[code-sessions/OWNER-QERARLAR-2]] §39 (qəti; `shoomla.az`) və 2026-10-19 §45 (kodda `f0acb73`) (LINT 2026-10-20). → [[concepts/app-name-research]]
- **Onboarding/marketing** — təxirə (self-service qeydiyyat vs manual provisioning + məlumat-saytı strategiyası).
- **Multi-currency · map kitabxanası (MapLibre vs Leaflet)** — sonra.
- **Köhnə ADR reconcile:** 0003 (generic domain), 0005 (soyuducu) hələ prototiplə ziddiyyətdə — supersede olunmalı.

## İş qaydaları (necə işləyirik)
- **Karpathy skill** hər kod yazma/refactor/review-də (Claude memory `use_karpathy_when_coding.md`).
- **Şura rejimi** — "şura"/"ultracode" deyəndə çox-agentli adversarial müzakirə (Claude memory `council_mode_adversarial_deliberation.md`).
- **Fakt-əsaslı, uydurma yox, soruş, tapmasan istə.** Kiçik dəqiq addımlar, hər addımda test.
- Path (`Fayl analizi və wiki`) içində həmişə dərin oxu — qısa məlumatla dayanma.
