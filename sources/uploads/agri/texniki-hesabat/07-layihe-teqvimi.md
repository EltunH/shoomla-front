---
title: "agri FMS — Texniki Hesabat — 7. Layihə Təqvimi"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-10-20
tags: [texniki-hesabat, teqvim, plan, faz, milestone, risk, karpathy]
---

# 7. Layihə Təqvimi

> Mənbə: [[decisions/0011-build-conventions]] §4 (karpathy intizamı) · [[texniki-hesabat/08-inkisaf-prosesi]] (metodologiya §8.1, test §8.4, DoD §8.7 — burada TƏKRARLANMIR, istinad olunur) · [[texniki-hesabat/_konvensiya]] §0.5 (nisbi həftələr; aqro-modullar nüvədən sonra) · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] + 3.01–3.16 modul faylları (məzmun mənbəyi) · [[syntheses/demo-vs-srs-2026-07-16]] (zaman xətti: "backend MVP ≤2–3 ay" hədəfi).

**Çərçivə.** Komanda: 1 backend+devops developer (layihə sahibi) + 1 frontend developer (**A4 bölgüsü — owner [[code-sessions/OWNER-QERARLAR-2]] §46, 2026-10-19:** frontend developer əsas ekranları, Claude ayrı modulları və testləri yazır); kod böyük ölçüdə LLM ilə yazılır; Scrum tətbiq olunmur — iterasiya vahidi karpathy task-dır ([[texniki-hesabat/08-inkisaf-prosesi]] §8.1). Təqvim **nisbi həftələrlə** verilir (owner qərarı, [[texniki-hesabat/_konvensiya]] §0.5): "Həftə N" = tam-vaxt iş həftəsi; konkret tarix bu sənədə yazılmır. Yeni modullar (`agronomy` · `machinery` · `alerts`) owner qərarı ilə **nüvədən sonrakı fazadadır** (⚡SRS-v2 #1/#25 spesifikasiyaları hazırdır — 3.11–3.13).

---

## 7.1 Faz planı

> **⚡SRS-v3 — FAKTİKİ VƏZİYYƏT VƏ MVP-1 KƏSİYİ (LINT 2026-09-23; aşağıdakı plan mətni dəyişdirilməyib):**
> - **MVP-1 = 7 modul** (owner 2026-08-11, [[resume]] «MVP-1 kəsiyi»): `auth` → `registry` → `land` → `plantings` → `field-work` → `materials` → `finance` (Məsrəf + per-bağ kassa). **MVP-2:** `accounts` (aging) · `agronomy` · `machinery` · `alerts` · `dashboard` · `tenure` · `audit` ekranı · `users` ekranı.
> - **Faktiki irəliləyiş (LINT 2026-10-20, repo `main` = `df6364b`):** MVP-1 (7 modul + idxal, 2026-09-26) və MVP-2 backend W0–W6 (2026-10-14, `62ba099`) bitib; R-52 dövr kilidi `f1f6e9a`; Shoomla adı `f0acb73` və migration düzəlişi `df6364b` (2026-10-19). Növbəti dalğa — **deploy-a hazırlıq** (owner §46); frontend — birlikdə (§46). Faktiki sıra §7.2 cədvəlində və [[syntheses/mvp-roadmap]]-dədir.
> - ~~**Faktiki irəliləyiş ([[code-sessions/SESSION-STATE]], 2026-09-22):** kod fazası 2026-08-17-də başlayıb; **Həftə 1 + Həftə 2** (Faza 0 · A · B 19/22) **2026-08-16…19** bitib; **superadmin** (platforma admini, [[decisions/0016-platform-admin]]) P.1–P.10 **2026-09-22** bitib (branch, push/merge owner qərarıdır); B.21 guard rədd sətirləri 2026-09-22; canlı endpoint 22; Faza B-də yalnız B.18 qalıb. Təqvim **~4 həftə geridədir** (Həftə 3 `registry` ~08-25 planlanmışdı). **Növbəti: Həftə 3 `registry`** — bloker D26① owner tərəfindən 2026-09-23 cavablandı ([[code-sessions/OWNER-QERARLAR]]).~~
> - ~~**⏳ Yenidən sıralama lazımdır:** aşağıdakı 18 həftəlik plan hələ 15 modulu ardıcıl sadalayır (MVP-2 modulları Faz 3–5-də); MVP-1 kəsiyinə uyğun yenidən sıralanmalıdır.~~ → ✅ **əvəzləndi** (LINT 2026-10-20): faktiki sıra [[syntheses/mvp-roadmap]]-dədir (MVP-1 → MVP-2 W0–W6), icra tarixləri §7.2 cədvəlində; 18 həftəlik plan tarixçə kimi qalır.
> - Plan mətnindəki köhnəlmiş fərziyyələr (plan yenidən yazılanda düzəlir): Həftə 1-də RLS artıq Faz 0-dadır ([[decisions/0012-rls-faz0]]) və `TenantContext` əvəzinə sorğu-başına transaction + `SET LOCAL` ([[decisions/0014-tenant-context-propagation]]); Redis cache + BullMQ var ([[decisions/0013-redis-cache-queue]]); runtime Node 24 + yarn 4.14.1 ([[CONVENTIONS]] K-17); commit üslubu Conventional Commits deyil — indiki üslub qalır (owner 2026-09-23 §6 bənd 13); zərf sahəsi `requestId` ([[CONVENTIONS]] K-10); Həftə 12-dəki «season-close snapshot» → snapshot YOX, sezon `(bağ, məhsul)` əl ilə bağlanır (prototip 22.09, Handoff R-07a…R-07f); Həftə 16 p95 ≤ 300 ms artıq rəsmi büdcədir (C3, 2026-09-23) və auth dəyərləri təsdiqlənib (C1a/C1b/F2, 2026-09-23); production deploy/backup owner-in öz işidir (§5, 2026-09-23); frontend-i sonra owner-in dostu yazır, backend öndə gedir (A4, 2026-09-23) — «Çərçivə»dəki paralel frontend developer fərziyyəsi köhnəlib.
> - Prototipdə 08–09.2026-da əlavə olunan backend səthləri (davamiyyət qapısı, tara, partiya mayası, saxlama lotu, yanacaq, dövr kilidi R-52, bağ-lisenziya R-50/R-51, sezon modeli, S6 idxal) planda yoxdur → [[texniki-hesabat/_konvensiya]] «⚡SRS-v3 — 2026-08-05 → 2026-09-23 deltası».

| Faz | Həftələr | Məzmun |
|---|---|---|
| **Faz 0 — Bünövrə** | Həftə 1–2 | repo + docker-compose + Nest skeleton + zərf + TenantContext + CI + OpenAPI scaffold; `auth` + `users` + audit-yazıcı skeleton + DocNoService + 2-org test harness |
| **Faz 1 — Nüvə domen** | Həftə 3–5 | `registry` (bütün kataloqlar) → `land` (iyerarxiya + wizard + renumber + PostGIS seam) → `plantings` + `tenure` |
| **Faz 2 — Maliyyə mühərriki** | Həftə 6–8 | `materials` (partiya-FIFO + intake + stocktake + transfer R-34 + retro-qiymət) → `finance` spine (`financial_events` + `cost_allocations` + GS/MS/SR + R-24 ödəniş dövrü) |
| **Faz 3 — Əməliyyat axınları** | Həftə 9–12 | `field-work` (iki-fazalı gün + A3 sərf + norma-median + davamiyyət) → `accounts` (per-bağ kassalar + cashbook + netting R-35 + maaş) → maya views + golden paketi + `dashboard` |
| **Faz 4 — Aqro-modullar** | Həftə 13–14 | `agronomy` + `machinery` → `alerts` + global shell + masking + i18n |
| **Faz 5 — Bərkitmə / E2E** | Həftə 15–16 | `audit` oxu ekranı + CSV ixrac + E2E 10 axın; performans/təhlükəsizlik/deploy bərkitməsi |
| **Faz 6 — UAT + SRS v2 sync** | Həftə 17–18 | owner ilə UAT + golden rəqəmlərin təsdiqi; ⚡SRS-v2 maddələrinin SRS/ADR-lərə işlənməsi; buffer |
| **Cəmi** | **18 həftə** (≈4–4.5 ay) | |

**Müddət qiymətləndirməsinin əsası (professional qiymətləndirmə — mənbə faktı deyil):**

- 15 Nest modulu (3.0.10), onların ~yarısı ağır domen məntiqidir (partiya-FIFO, çəki-payı maya, netting, iki-fazalı iş günü). LLM kod generasiyasını sürətləndirir, amma **darboğaz generasiya deyil** — task tərifi, yoxlama kriteriyasının real icrası və merge qərarı insan üzərindədir (karpathy intizamı, ADR-0011 §4); golden/2-org/E2E test intizamı ([[texniki-hesabat/08-inkisaf-prosesi]] §8.4) hər həftənin real yükünün bir hissəsidir, "sonraya" yığılmır.
- Delta sintezinin zaman xətti hədəfi — **"backend MVP ≤2–3 ay"** ([[syntheses/demo-vs-srs-2026-07-16]], zaman xətti arqumenti) — bu planda **nüvə scope-una (Faz 0–3, Həftə 1–12 ≈ 3 ay)** uyğun gəlir və yuxarı sərhəddə ödənir. **Tam dəst isə bu hədəfi keçir (18 həftə):** səbəb scope-un özünün böyüməsidir — hədəf yazılandan sonra owner Aqronomluq/Texnika/Xəbərdarlıqlar modullarını MVP-yə daxil etdi (⚡SRS-v2 #1) və onları şüurlu olaraq nüvədən sonraya mərhələlədi (_konvensiya §0.5). Yəni "2–3 ay" nüvə üçün qüvvədə qalır; +6 həftə əlavə modullar + bərkitmə + UAT-ın qiymətidir.
- Solo dev + devops: deploy/CI/backup işləri də eyni adamın həftəsindən çıxır — buna görə hər fazada "yalnız kod" yox, infrastruktur task-ları da açıq planlanıb (Həftə 1, 16).
- Buffer siyasəti: ayrıca "boş" həftə saxlanmır; Həftə 16 (bug-fix) və Həftə 18 (UAT-sonrası) buffer funksiyası daşıyır. Plan sürüşərsə, sürüşmə aqro-modullara yox, **buffer həftələrinə** yeyilir; aqro-modullar sıxışdırılırsa bu, owner qərarı ilə olur (onlar onsuz da nüvədən sonra gəlir).

---

## 7.2 Həftə-həftə sprint detalı

> **✅ LINT 2026-09-26 — faktiki sıra (repo commit/migration tarixləri; plan mətni aşağıda dəyişmədən qalır):**
> | Plan | Faktiki | Tarix | Sapma |
> |---|---|---|---|
> | H1–2 bünövrə, auth, users, audit | ✅ | 2026-08-17 → | + platforma admini (ADR-0016), owner qərar dövrləri (09-23, 09-24) |
> | H3 Reyestr | ✅ `3c929de` | 2026-09-24 | kataloqlar bağ-bağ (B5) |
> | H4 Torpaq | ✅ `59b9f77` | 2026-09-25 | wizard addım 4 (trellis) yoxdur |
> | H5 Əkmələr + tenure | ✅ əkmələr | 2026-09-25 | **tenure MVP-2-yə** |
> | H6–7 Materiallar I–II | ✅ I + sayım | 2026-09-25 | **transfer (R-34) yoxdur**; sayım tək addım |
> | H8 Maliyyə spine | ✅ MVP-1 hissəsi `87a1cae` | 2026-09-26 | **sahə işlərindən sonra gəldi**; yalnız Məsrəf/Sərmayə + per-bağ kassa (§17); gəlir, ÖD-, MW-, maya yoxdur |
> | H9–10 Sahə işləri I–II | ✅ | 2026-09-25 → 26 | maliyyədən **əvvəl**; «Əmək» maliyyə hadisəsi maliyyə ilə sonradan bağlandı |
> | H11 Kassalar | qismən | 2026-09-26 | per-bağ kassa + cashbook var; netting, maaş, ÖD- — MVP-2 |
> | — (planda yox) | ✅ İdxal B4 `0fc8573` | 2026-09-26 | owner B4 (09-23) ilə əlavə |
> | MVP-2 W0–W2 (satış GS-, `farm_settings`, aging, audit ekranı) | ✅ `05f93e9` … `d2359f8` | 2026-09-30 | plan H8/H11/H15-in hissələri |
> | MVP-2 W3a aqronomluq | ✅ `783f12c` | 2026-10-05 | plan H13 |
> | MVP-2 W3b icarə (`tenure`) | ✅ `a71c98b` | 2026-10-06 | plan H5-də idi |
> | MVP-2 W4b maya + sezon | ✅ `43ab4d2` | 2026-10-06 | plan H12 (maya views) |
> | MVP-2 W4a aylıq maaş MW- | ✅ `55e641b` | 2026-10-07 | plan H11 |
> | MVP-2 W5a texnika · W5b yanacaq | ✅ `547e97b` · `4b3e266` | 2026-10-08 · 10-10 | plan H13 |
> | R-52 dövr kilidi | ✅ `f1f6e9a` | 2026-10-12 | planda yox (prototip 28.08) |
> | MVP-2 W6a xəbərdarlıqlar · W6b dashboard | ✅ `6811724` · `62ba099` | 2026-10-13 · 10-14 | plan H12/H14 |
> | Shoomla adı · migration düzəlişi | ✅ `f0acb73` · `df6364b` | 2026-10-19 | owner §45 |
> | ~~H12–18 · başlanmayıb~~ → H15–18 (E2E, deploy bərkitməsi, UAT) | başlanmayıb | — | növbəti dalğa: deploy-a hazırlıq (owner §46); LINT 2026-10-20 |


Hər bullet = bir (bəzən bir neçə) **karpathy task-ının başlığı**, modul prefiksi ilə; hər task icradan əvvəl "nə edilir / necə yoxlanılır / done kriteriyası" formatında açılır (7.3; ADR-0011 §4). Aşağıdakı iki öhdəlik **hər həftəyə şamildir**, hər həftədə təkrar yazılmır:

> **Daimi həftəlik öhdəlik:** (1) həmin həftə yaranan hər yeni tenant-owned resurs **2-org parametric standing testə** əlavə olunur (ADR-0008; [[texniki-hesabat/08-inkisaf-prosesi]] §8.4.1) — həftə sonunda test dəsti yeni resurslarla genişlənmiş halda yaşıldır; (2) maliyyə məntiqinə toxunan hər dəyişiklik **golden-value testlərin artımlı genişlənməsi** ilə gəlir (ADR-0011 §1; §8.4.2) — golden paketi Həftə 7-dən başlayaraq hər maliyyə həftəsində böyüyür.

### Həftə 1 — Bünövrə I: repo + infra + skeleton

**Hədəf:** boş, amma tam intizamlı iskelet — bütün sonrakı task-ların üstündə oturacağı choke-point-lər.

- `infra`: git repo + trunk-based axın + Conventional Commits (§8.2 minimal paketi) — yoxlama: ilk PR axını işləyir
- `infra`: docker-compose — `postgis/postgis:16-3.5` + Nest konteyner; local dev mühiti (ADR-0007)
- `app`: Nest skeleton + lay şablonu (controller→service→repository→dto→types→mapper, ADR-0007)
- `app`: global zərf — `{data,meta}` interceptor + `{error:{code,message,details,request_id}}` exception filter (3.0.2) — yoxlama: uğur/xəta cavab formatı integration testdə
- `app`: TenantContext + base-repository choke-point + `.unsafeAllOrgs()` explicit yolu (ADR-0008) — yoxlama: unit test org-filter-i sübut edir
- `app`: optimistic-lock / şərti-UPDATE helper + `client_uuid` idempotency helper (3.0.4/3.0.5)
- `infra`: CI pipeline — lint + `tsc` + unit + **real Postgres+PostGIS konteynerdə** integration + build (§8.3); qırmızı CI = merge qadağan
- `api`: **OpenAPI scaffold + `/v1` prefiks** — frontend developer-in paralel işə başlaması üçün ilk kontrakt; bundan sonra hər modul həftəsinin çıxışında yenilənir
- `infra`: `/health` endpoint (DB əlaqəsi daxil)

**Çıxtı:** CI yaşıl iskelet; OpenAPI ilk versiya frontend-ə paylaşılıb; TenantContext testli.

### Həftə 2 — Bünövrə II: auth + users + audit-skeleton

**Hədəf:** kimlik + icazə + izləmə bünövrəsi — hamının asılı olduğu üç şey (3.1.7: "bütün digər modullar auth-dan asılıdır").

- `auth`: login (bcrypt) + JWT access/refresh + logout (refresh revoke) — yoxlama: düz/yanlış parol + expired token integration testləri
- `auth`: failed-login lockout **5 cəhd / 15 dəq** (SRS-in yeganə təsdiqli təhlükəsizlik dəyəri, 3.1.1); rate-limit dəyərləri ⏳ #2 — seam qoyulur
- `auth`: parol-bərpa axını skeleton (e-poçt inteqrasiyası §06-ya bağlı — provayder ⏳)
- `users`: hesab CRUD + **6-rol enum** (⚡#2) + bağ-scope təyini + aktiv/deaktiv
- `app`: guard zənciri — AuthN → org → rol → bağ-scope (3.0.7) + `FORBIDDEN_SCOPE` — yoxlama: hər addımın rədd testi
- `audit`: audit-yazıcı servis — actor+reason **eyni transaction-da** explicit sütun (ADR-0011 §2) + audit cədvəlində DB immutability trigger — yoxlama: UPDATE/DELETE cəhdi RAISE edir
- `app`: DocNoService — 9 seriya (MW- aylıq maaş daxil — ⚡#31 ✅ owner 2026-07-17), per-org per-seriya sequence, insert transaction-ı daxilində (3.0.5)
- `test`: **2-org parametric test harness** — standing testin şablonu; `auth`/`users` resursları ilk sakinlər

**Çıxtı = M1:** Login + RBAC işləyir; 2-org izolyasiya standing testi yaşıl; audit sətri yazılır.

### Həftə 3 — Reyestr: bütün kataloqlar

**Hədəf:** FK mənbələri — R-25 invariantı ("bütün formalar kataloqlardan qidalanır") sonrakı modulların hamısının ön şərtidir (3.10.7: istehlakçılar = bütün modullar).

- `registry`: party registri — müştəri / təchizatçı / torpaq sahibi tək registrdə (SRS qalır — delta №28: sərbəst mətn QADAĞAN)
- `registry`: İşçilər (login-siz ştat qeydi, ⚡#17) + işçi kateqoriyaları (`rate/rateF`, cins seqmenti ⚡#16)
- `registry`: Əməliyyat kataloqu (`needMat`/obs bayraqları — H9 "materialsız qapı"nın açarı) + vahidlər
- `registry`: məhsul + sort kataloqu (lifespan defaults ⏳ Q3 seam) + maliyyə kateqoriyaları
- `registry`: FarmSettings (bağ-bağ, owner 2026-09-30) canlı konfiq — `cfgStartPoint / cfgRowSpace / cfgDozaPct` + terminologiya (⚡#47)
- `registry`: R-25 ID-əsaslı istinad + aktiv-bayraq davranışı — yoxlama: deaktiv qeyd yeni seçimdən çıxır, tarixi istinad qalır
- `registry`: R-33 silinmə semantikası (⚡#30) — base yalnız deaktiv; user əlavəsi silinəndə **sahə-sahə audit surəti** — yoxlama: audit sətri diff-li

**Çıxtı:** 13 tabın master-data nüvəsi API-də; sonrakı heç bir modul kataloqsuz bloklanmır.

### Həftə 4 — Torpaq: iyerarxiya + wizard

**Hədəf:** fiziki dünya modeli — Bağ → Kvartal → Seksiya → Cərgə (R-14).

- `land`: iyerarxiya CRUD + meyvə derived ad qatı — yoxlama: 2-org + scope testləri
- `land`: 4-addımlı kvartal wizard (row-groups, seksiya pattern-i; trellis sətirlərinin stok tərəfi H6-da bağlanır — seam)
- `land`: **insert-between renumber + history** (⚡#10) — yoxlama: renumber audit-izli; **silmədə renumber YOX** ayrıca test
- `land`: startPoint per-kvartal məcburi + `cfgStartPoint` prefill + legacy fallback (⚡#29)
- `land`: PostGIS seam — geometry sütunları + derived area funksiyaları (ADR-0010; xam `ST_Area@4326` QADAĞAN — yoxlama: area unit testi)
- `land`: göllər CRUD (suvarma tipləri; `status` enum ⏳ №55 seam)

**Çıxtı:** iyerarxiya API tam; kvartal wizard-ı frontend üçün kontraktda.

### Həftə 5 — Əkmələr + tenure

**Hədəf:** nüvə domenin bağlanışı — torpaq üstündə kim nə əkib, torpaq kimindir.

- `tenure`: KvartalMeta tenure seqmenti — 4 tip (Subicarə ⏳), `owner_party_id` **party FK** (delta №28), icarə şərtləri + <180 gün derived status + lease register
- `plantings`: əkmə qeydi 2 rejim — "yeni əkin" (ting stok çıxımı **seam**: materials H6–7-də; transaction H7-də bağlanır) + retro rejim (stok-toxunmaz)
- `plantings`: konflikt-guard R-15 + carve-out — yoxlama: `OVERLAP_CONFLICT` ssenariləri (üst-üstə düşən cərgə intervalları)
- `plantings`: Mövsüm — crop-season first-class (ADR-0004 prinsipi; sxem [[srs/01-domain-model]]) + timeline oxu
- `plantings`: ağac itkisi qeydi + canlı say derived (R-16) — yoxlama: say = qeyd − itki, heç yerdə saxlanmır

**Çıxtı = M2:** nüvə domen tam (`registry`+`land`+`tenure`+`plantings`); konflikt-guard testləri yaşıl.

### Həftə 6 — Materiallar I: partiya + intake

**Hədəf:** partiya-səviyyəli stok bünövrəsi (⚡#4 — WAC yox, FIFO).

- `materials`: kataloq — PHI/doza/REI/minQ sahələri ilə (⚡#9); Reyestr "Materiallar" tabının backend-i
- `materials`: partiya modeli + append-only stok ledger — yoxlama: qalıq həmişə derived, sütunda saxlanmır
- `finance`: `financial_events` + `cost_allocations` **migration + minimal event-yazıcı servis** (sənəd formaları H8-də) — intake-in maliyyə sətri üçün ön şərt; ardıcıllıq pozulmur, yalnız cədvəl önə çəkilir
- `materials`: intake `MA-` — partiya yaranır, Sərmayə/Məsrəf təsnifat R-06, nağd/nisyə routing (kassa tərəfi H11-də tam bağlanır — seam)
- `materials`: 3-state anbar (anbarda / sahədə işlək / yararsız — R-23) + disposal event
- `materials`: FIFO sərf servisi — partiya bölgüsü + `STOCK_INSUFFICIENT` (istehlakçısı H9 field-work) — yoxlama: çox-partiyalı sərf bölgüsü unit testi

**Çıxtı:** alış→partiya→stok zənciri işləyir; FIFO servis testli.

### Həftə 7 — Materiallar II: transfer + sayım + ilk golden

**Hədəf:** stok dövriyyəsinin qalan yarısı + golden intizamının startı.

- `materials`: anbarlararası transfer R-34 (⚡#3) — `TR-` seriyası, partiya-FIFO bölgü, **qiymət partiya ilə daşınır**, ləğv = əks-transfer (void yolu YOX); bağlararası borc `kind:'anbar'` event-i (netting hövzəsinə H11-də düşür)
- `materials`: aylıq stocktake R-12 — sayım + fərq adjustment + məcburi səbəb — yoxlama: fərqsiz sayım da audit sətri yazır
- `materials`: toplu retro-qiymət `priceOverrides` (№19, pul-hərəkətsiz) + "maya NATAMAM" bayraq mənbəyi (qiymətsiz partiya)
- `plantings`×`materials`: ting FIFO çıxımı **eyni transaction-da** — H5 seam-i bağlanır
- `golden`: **ilk golden-value paketi** — partiya-FIFO dəyərləmə + transfer qiymət-daşınması (sabit seed → qəpik-dəqiq assert; §8.4.2)

**Çıxtı = M3:** transfer axını E2E keçir (sonrakı E2E axın 9-un əsası); **ilk golden test yaşıldır**.

### Həftə 8 — Maliyyə spine: sənədlər + ödəniş dövrü

**Hədəf:** pulun mənbə-həqiqət qatı (3.8.1).

- `finance`: `GS-` satış — per-shipment, satış sortu əkmə qeydlərindən + "Digər məhsul" (⚡#34), nisyə `dueDate` məcburi R-28 (⚡#13)
- `finance`: `MS-` Məsrəf + `SR-` Sərmayə — R-06 təsnifat; hədəf qranulyarlığı bağ/qrup/kvartal/sort/cərgə-intervalı + multi-kvartal bölgü **largest-remainder** ilə (⚡#22) — yoxlama: bölgü cəmi = orijinal məbləğ, qəpik yaranmır/itmir (R-05)
- `finance`: `cost_allocations` yazılışı — sərf/disposal/intake bağlanışı
- `finance`: R-24 ödəniş həyat dövrü nüvəsi (⚡#12) — `recId` hədəfli ödəniş, **derived ödəniş statusu** (status sütunu yox — 3.0.4), Xero ləğv sırası → `423 LOCKED`, ödəniş tarixi ≥ borc tarixi (ÖD sənəd reyestri H11 `accounts`-da)
- `finance`: R-26 iki-şəxs izi paketi (⚡#11) bütün pul-toxunan DTO-larda (3.0.1c) — yoxlama: tapşıran/ödəyən/qəbul edən məcburilik matrisi testdə
- `finance`: retro qeyd semantikası ⚡#20 ✅ (owner 2026-07-17) — mayaya/mənfəətə daxil, kassa hərəkətsiz; + opening-balance ayrıca mexanizm (FIFO başı); `HARD_CAP_RETRO` SRS tərəfi seam ⏳ (ayrıca açıq)
- `golden`: allocation bölgüsü + largest-remainder assert-ləri əlavə olunur

**Çıxtı = M4:** GS/MS/SR qeydi yaradılır, hədəfli ödəniş + 423 ləğv sırası işləyir.

### Həftə 9 — Sahə işləri I: plan → Tamamla → sərf → əmək

**Hədəf:** əməliyyat nüvəsi — sistemin ən çox modul toxuyan transaction-ı (3.6.7: 10 modulla əlaqə).

- `field-work`: iki-fazalı iş günü — plan (**kəmiyyətsiz** A4, ⚡#6; `Sİ-`, status *gözləyir*) → "Tamamla" faktı **şərti-UPDATE** keçidi ilə — yoxlama: paralel ikinci Tamamla → `409 STALE_UPDATE`
- `field-work`: çoxkvartallı fan-out + günəmuzd haqqının largest-remainder bölgüsü — yoxlama: qəpik-dəqiq golden nümunə
- `field-work`: yığım **per-sort kq breakdown** (məcburi; gram integer) — yoxlama: breakdown-suz submit 422
- `field-work`×`materials`: A3 sərf — Tamamlada **birbaşa anbardan** (FIFO servisi, eyni transaction; ⚡#5) + **"Materialsız tamamla" qapısı** (`needMat`, səbəb məcburi ≥3 hərf)
- `field-work`×`finance`: avto "Əmək" Məsrəf/Sərmayə sətri — hədəf daşınması + "salınma işidir → Sərmayə" toggle (⚡#8), eyni transaction-da

**Çıxtı:** plan→fakt→sərf→əmək-event zənciri integration testdə keçir; sərf dəyəri mənbə partiyasının qiyməti ilə `cost_allocations`-a düşür.

### Həftə 10 — Sahə işləri II: nəzarət qatları + davamiyyət

**Hədəf:** Tamamlanın "ağıllı" qatları + tabel.

- `field-work`: verildi/veriləcək semantikası — Operator-da gizli → avto-"veriləcək" (R-21/R-26, ⚡#8)
- `field-work`: norma-median R-27 (⚡#6) — son-10 oxşar qeydin medianı, <0.8× → amber + məcburi səbəb (BLOK YOX); `norma` helper endpoint-i (⏳ #31 forması) — yoxlama: median pəncərəsi determinist testdə
- `field-work`: doza yoxlaması R-36 (±`cfgDozaPct`) + PHI R-30 (`phi_mode: warn default | block` ✅ owner 2026-07-17; scope kanal>bağ>global, block→423; block yalnız ixrac kanalına tövsiyə) — kataloq sahələrindən oxuyur
- `field-work`: davamiyyət tabeli R-32 (⚡#15) — aylıq işçilər adbaad `attendees[]`, günəmuzd kateqoriya-cins cəmləri, günlük tabel oxu ekranı — yoxlama: gün üzrə determinist aqreqasiya
- `field-work`: müşahidə (obs) qeydləri — H13 agronomy lentinin mənbəyi
- `field-work`: dəyişməzlik R-18 — tamamlanmış fakt append-only (DB guard) + void kaskad guard-ları (qaralama əmək-eventi avto-etibarsız, "verildi" YOX — 3.0.6)

**Çıxtı = M5:** sahə işi axını (gələcək E2E axın 2–3) tam keçir; davamiyyət cəmləri yaşıl.

### Həftə 11 — Kassalar: cashbook + netting + maaş

**Hədəf:** pul-həqiqət modulu — "kağızda mənfəət var, pul hanı?" (3.9.1).

- `accounts`: per-bağ kassalar (⚡#7 — org bank hesabı YOX) + derived balanslar + `OVERDRAFT` R-01 — yoxlama: balansdan artıq OUT → 409
- `accounts`: cashbook jurnalı + 5 seçici kart + `KS-` əməliyyatları (köçürmə / mədaxil / məxaric / sahibkar çıxışı) — köçürmədə R-26 hər iki istiqamətdə
- `accounts`: ÖD qəbz reyestri — `ÖD-№` təkrarsız, çox-seçimli, qismən, avans sarı xəbərdarlıq (⚡#12; H8 nüvəsinin sənəd üzü)
- `accounts`: (party,bağ)-scoped balanslar + cüt-cüt **interNet** netting R-35 (⚡#14) — çarpaz-bağ ödəniş qadağası, "Qaytar" prefill — yoxlama: **konsolidə net-0 invariantı** golden-də; balans endpoint-lərində `farm` MƏCBURİ
- `accounts`: nisyə FIFO bağlanması R-03 (bağ-scoped, ən köhnə əvvəl) + Verəcəklər siyahısı — əmək borcları hədəfli "Ödə" ilə (⚡#8)
- `accounts`: kassa sayımı + sahibkar equity IN (SRS tərəfi qalır — №35 paketi)
- `finance`: aylıq maaş toplu ekranı (⚡#17) — `sal:{key,month}` dedup → `409 DUPLICATE`, qismən ödəniş, maaş **həmişə işçinin öz bağının kassasından**
- `golden`: bağ-scoped FIFO + netting net-0 + kassa hard-cap assert-ləri

**Çıxtı:** pul zənciri tam — nisyə FIFO + hədəfli ödəniş axını (E2E axın 5) keçir.

### Həftə 12 — Maya + dashboard: nüvənin bağlanışı

**Hədəf:** dəyər təklifinin zirvəsi — per-sort maya + icmal ekranı; backend MVP nüvəsi burada bitir.

- `finance`: maya views — per-kvartal + per-bağ per-sort, **çəki-payı**, 4-onluq, versiyalı Postgres VIEW/function (ADR-0011 §1; TypeORM QueryBuilder-də YOX); views org-scoped
- `finance`: "maya NATAMAM" + retro-qiymət axınının mayaya bağlanması; **pre-harvest maya BOŞ** (⚡#21); **blend/ümumi maya QADAĞASI** (⚡#18); sezon sərhədi düzəlişi → avto-retroaktiv
- `finance`: per-bağ sezon başlanğıcı + season-close snapshot; məhsul qalığı derived "yığılıb−satılıb" (⚡#34)
- `golden`: **tam maliyyə golden paketi** — maya (4-onluq), allocation, largest-remainder, hard-cap, dashboard formulaları (`Olacaq pul` daxil), hamısı **2-org parametric rejimdə** (§8.4.2 siyahısı tam örtülür)
- `dashboard`: 3 hero kart + siqnal çipləri + Borclar + Gəlir–Xərc·Sərmayə + aylıq chart + son əməliyyatlar (⚡#48) — hamısı views üzərində read-only

**Çıxtı = M6:** **Backend MVP nüvəsi tam** — maya golden dəyərlərlə üst-üstə düşür; dashboard canlı rəqəm göstərir; OpenAPI nüvə kontraktı frontend üçün sabitlənir.

### Həftə 13 — Aqro-modullar I: agronomy + machinery

**Hədəf:** owner-in MVP-yə saldığı yeni modulların birinci yarısı (⚡#1; icra yeri məhz bu həftə — 3.11.9/3.12.1 "nüvədən sonrakı sprint" maddələri burada bağlanır).

- `agronomy`: tövsiyə axını — aqronom yazır → *görülüb*; "İş qeydinə çevir" prefill (`to-work-entry` server semantikası ⏳ — hazırda prefill); pul/material YOX (tək-qapı prinsipi)
- `agronomy`: müşahidə lenti (H10 obs qeydlərinin read-only axını) + ağac itkisinin aqro-görünüşü (entity 3.05-də; №26 rekonsiliasiya ✅ owner 2026-07-17 — ayrıca modal kanon)
- `machinery`: texnika kartları reyestri + derived motor-saat (field-work `complete`-dən; sayğac saxlanmır) — yoxlama: sayğac = Σ iş qeydləri
- `machinery`: baxım jurnalı + "BAXIM VAXTIDIR" həddi (motor-saatla) + xərc info-cəmləri (`machine_id` Məsrəf bağlaması) + düz-xətt **info**-amortizasiya (⚡#24 — mayaya GİRMİR — yoxlama: maya golden dəyərləri dəyişməz qalır)
- `users`/RBAC: Aqronom rolunun server-side xanaları — "tövsiyə yazır, maliyyə görmür" (⚡#2) — yoxlama: maliyyə endpoint-ləri Aqronoma 403

**Çıxtı:** `agronomy` + `machinery` API tam; Aqronom RBAC testləri yaşıl.

### Həftə 14 — Aqro-modullar II: alerts + global shell

**Hədəf:** siqnal mühərriki + shell — bütün modullar hazır olduğu üçün məhz indi mümkündür (alerts 9 modulun views-larını oxuyur — 3.13.7).

- `alerts`: derived siqnal kataloqu — gecikmiş borc, maya-natamam, satış>yığım, norma-altı, doza, PHI, baxım, min-stok, icarə-bitmə və s. (⚡#25; ayrıca saxlanan alert cədvəli YOX — hər sorğuda törəyir) — yoxlama: şərt aradan qalxanda siqnal yox olur
- `alerts`: kateqoriyalı summary + header bell endpoint-i — yoxlama: bell sayı = summary cəmi
- `cross-cutting`: global shell — qlobal axtarış (7 hit sinfi), farm-switcher (⚡#41)
- `cross-cutting`: masking guard genişlənməsi — Operator/Aqronom üçün dashboard tiles + lease maliyyə sahələri + party balans sütunları (⏳ #24 — qərara qədər sahələr GÖNDƏRİLMİR)
- `cross-cutting`: i18n AZ+EN + terminologiya konfiqi render qatı (⚡#47); tarix DD.MM.YYYY / storage UTC

**Çıxtı = M7:** 15 Nest modulu tam; nav 11 modulunun hamısı backend-lə örtülüb.

### Həftə 15 — Bərkitmə I: audit + ixrac + E2E

**Hədəf:** izləmə qatının tamamlanması + axın-səviyyə sübut.

- `audit`: oxu ekranı — filtr + mətn axtarışı, append-only oxu (yazı endpoint-i YOXDUR), keyset seam (3.0.3) — yoxlama: heç bir rol yaza/silə bilmir
- `audit`: rədd-jurnalının tam əhatəsi (hard-cap / stok / overlap / RBAC / LOCK cəhdləri — siyahı ⏳ owner) + R-33 silinmə-surətlərinin yekun yoxlanışı
- `cross-cutting`: CSV ixrac mühərriki — UTF-8 BOM + `;`, 5 hesabat tipi (⚡#33; PDF YOX); hər ixrac auditə sətir yazır (R-20)
- `test`: **E2E 10 əsas axının tam avtomatlaşdırılması** ([[texniki-hesabat/08-inkisaf-prosesi]] §8.4.3 cədvəli — auth/RBAC-dan transfer R-34 və davamiyyət R-32-yə qədər)
- `test`: 2-org parametric dəstin yekun tam keçidi — **hesabat views daxil**

**Çıxtı:** E2E 10/10 yaşıl; audit ekranı + CSV ixrac işləyir.

### Həftə 16 — Bərkitmə II: performans + təhlükəsizlik + deploy

**Hədəf:** production hazırlığı (solo devops həftəsi).

- `perf`: performans smoke — list p95 ≤ 300 ms hədəfləri (⏳ #27 owner təsdiqində), index review, N+1 təmizliyi
- `sec`: təhlükəsizlik keçidi — guard zənciri auditi, masking dolayı yolları, auth rate-limit dəyərlərinin tətbiqi (⏳ #2 owner-dən), 404-leak yoxlaması
- `infra`: production deploy — DigitalOcean droplet + docker-compose, migration-apply pipeline (uğursuzsa deploy dayanır), backup/restore drill (⏳ #28)
- `fix`: bug-fix buffer — E2E/smoke-dan çıxan xətalar

**Çıxtı = M8:** CI-də bütün test səviyyələri (unit / integration / 2-org / golden / E2E) yaşıl; production mühiti hazır.

### Həftə 17 — UAT

**Hədəf:** owner ilə real data üzərində qəbul.

- `uat`: UAT ssenariləri — real təsərrüfat datası ilə seed, 10 E2E axının əl ilə keçidi (owner + frontend birlikdə)
- `uat`: **golden rəqəmlərin owner təsdiqi** — real maya/balans nümunələri golden dataset-lə üz-üzə (fərq → kod yoxlanır, golden yox — §8.4.4)
- `uat`: 15 açıq owner sualının ([[syntheses/demo-vs-srs-2026-07-16]] "Açıq suallar") bağlanma raundu — cavablar ⏳ seam-lərə tətbiq olunur
- `fix`: UAT bug-fix

**Çıxtı:** UAT sign-off namizədi; ⏳ siyahısı maksimum qısalıb.

### Həftə 18 — SRS v2 sync + buffer

**Hədəf:** sənəd borcunun qapanması + təhvil.

- `docs`: ⚡SRS-v2 maddələrinin SRS/ADR-lərə işlənməsi (delta registri №-ləri üzrə; ADR-0004/0009/0011 revizeləri daxil — 3.5.9/3.7.9/3.0.11 qeydləri)
- `docs`: bu Texniki Hesabatın final refiti (D8) — kod fazasında dəyişən hər şey **sənəd-qapısından** keçib bura düşür (7.5 scope-creep mitiqasiyası)
- `fix`: UAT-sonrası buffer — sürüşmə hövzəsi
- `infra`: `v1.0.0` release tag + production deploy (§8.2)

**Çıxtı = M9:** sistem canlı; SRS v2 sinxron; hesabat final.

---

## 7.3 İş axını

**Jira / sprint board YOXDUR.** İzləmə vault-əsaslıdır və task vahidi karpathy task-dır (ADR-0011 §4; metodologiyanın tam təsviri → [[texniki-hesabat/08-inkisaf-prosesi]] §8.1 — burada təkrarlanmır):

1. **Task formatı (məcburi):** hər task icradan əvvəl üç sətirlə yazılır — *nə edilir* / *necə yoxlanılır* / *done kriteriyası*. Yoxlanıla bilməyən task icraya buraxılmır. 7.2-dəki bullet-lər task **başlıqlarıdır**; tam tərif icra günündə açılır.
2. **Vault-əsaslı izləmə:** hər fazanın task siyahısı vault-da checklist faylı kimi saxlanılır; hər task bu hesabatın aid bölməsinə (3.x) və qaydaya (R-## / ⚡# / SRS §) istinad edir. Sual çıxarsa → registrə ⏳ maddə ([[texniki-hesabat/08-inkisaf-prosesi]] §8.1 — yeganə owner-sual kanalı); cavab gələnə qədər task bloklanır və ya seam ilə keçilir.
3. **Hər task = ayrıca kiçik PR/commit:** qısa-ömürlü `task/<ad>` branch → kiçik PR → `main` (§8.2 trunk-based axını); commit mesajında task istinadı; merge şərti = CI yaşıl + DoD checklist (§8.7) + review pilləsi (§8.5).
4. **Hər addımda test:** task bitəndə onun "necə yoxlanılır" kriteriyası **real icra olunur** — "sonra test yazarıq" yoxdur; maliyyə toxunuşu golden-siz merge olunmur (§8.4.2).
5. **LLM ilə işləmə qaydası:** bir anda **bir task**; LLM sessiyasına verilən kontekst = bu hesabatın aid bölməsi (3.0 + aid 3.x faylı) + task tərifi — bütün hesabat yox, spontan "yaxşılaşdırma" yox (surgical changes). Kodu yazan sessiyadan **ayrı** LLM review passı hər PR üzərində (§8.5 pillə 2); insan merge qərarı son sözdür.
6. **Frontend sinxronu:** OpenAPI kontraktı Həftə 1-dən yaşayır; hər modul həftəsinin çıxışında yenilənmiş kontrakt frontend developer-ə ötürülür — backend endpoint-i dəyişirsə əvvəl kontrakt, sonra kod.

---

## 7.4 Milestone cədvəli

Hər milestone **yoxlanıla bilən çıxtıdır** — "faiz hazırlıq" yox, keçən test / işləyən axın:

| Milestone | Həftə | Yoxlanıla bilən çıxtı |
|---|---|---|
| **M1 — Bünövrə** | Həftə 2 sonu | Login + RBAC işləyir; 2-org izolyasiya standing testi yaşıl; OpenAPI scaffold frontend-də |
| **M2 — Nüvə domen** | Həftə 5 sonu | Bağ→Kvartal→Cərgə iyerarxiyası + tenure + əkmə konflikt-guard API-də işləyir |
| **M3 — Partiya-FIFO stok** | Həftə 7 sonu | Alış→sərf-servis→transfer zənciri işləyir; **ilk golden test yaşıldır**; transfer axını E2E keçir |
| **M4 — Maliyyə spine** | Həftə 8 sonu | GS/MS/SR qeydi + R-24 hədəfli ödəniş + 423 ləğv sırası işləyir |
| **M5 — Sahə işi axını** | Həftə 10 sonu | Plan→Tamamla (A3 sərf + norma-median + davamiyyət) axını E2E keçir |
| **M6 — Backend MVP nüvəsi** | Həftə 12 sonu | Maya golden dəyərlərlə üst-üstə düşür; dashboard canlı; nüvə OpenAPI kontraktı sabit |
| **M7 — 15 modul tam** | Həftə 14 sonu | agronomy + machinery + alerts + global shell işləyir; bell sayı = summary |
| **M8 — Bərkitmə** | Həftə 16 sonu | E2E 10/10 + bütün test səviyyələri CI-də yaşıl; production mühiti + backup drill hazır |
| **M9 — Təhvil** | Həftə 18 sonu | UAT sign-off; SRS v2 sinxron; `v1.0.0` production-da canlı |

---

## 7.5 Risk və asılılıq cədvəli

| Risk | Ehtimal | Təsir | Mitiqasiya |
|---|---|---|---|
| **15 owner sualının açıq qalması** (SRS v2 sync gecikir) → ⚡/⏳ maddələr kod yazılandan sonra dəyişə bilər | Orta | Yüksək | Hər ⏳ maddə üçün kod **seam** ilə yazılır (dəyişiklik nöqtəsi lokallaşdırılıb); sual-cavab raundu UAT-a saxlanmır — hər faz sonunda owner-ə açıq siyahı gedir; Həftə 17 formal bağlanma raundudur |
| **Partiya-FIFO mürəkkəbliyi** (⚡#4: dəyərləmə + transfer daşınması + retro-qiymət + maya zənciri) — sistemin ən riskli hesablama yolu | Orta | Yüksək | Maliyyə SQL-i Postgres VIEW/function-larda (ADR-0011 §1); golden testlər **Həftə 7-dən** başlayır, gec yox; FIFO servisi tək modulda cəmlənib, istehlakçılar (field-work, plantings, transfer) yalnız servisi çağırır |
| **Golden test rəqəmlərinin owner-dən alınması** (real maya nümunələri gecikir) | Orta | Orta | Golden paketi əvvəlcə sintetik seed-lə qurulur (riyazi doğruluq: largest-remainder, net-0, FIFO); owner rəqəmləri Həftə 17-də **əlavə** dataset kimi girir — mövcud testləri əvəz etmir |
| **Solo dev bus-factor** (xəstəlik/fasilə → plan tam dayanır) | Aşağı | Çox yüksək | Trunk-based + kiçik PR-lar → yarımçıq iş həcmi həmişə minimal; vault-dakı task siyahısı + bu hesabat işin bərpa nöqtəsidir; Həftə 16/18 buffer sürüşməni udur; kritik yol (Faz 2–3) qabağa, ertələnə bilən (Faz 4) arxaya düzülüb |
| **Frontend-backend OpenAPI sinxronu** (kontrakt sürüşməsi → inteqrasiya partlayışı) | Orta | Orta | OpenAPI scaffold Həftə 1-də (7.2); hər modul həftəsinin çıxtısı = yenilənmiş kontrakt; M6-da nüvə kontraktı **sabitlənir**; breaking dəyişiklik yalnız kontrakt-əvvəl qaydası ilə (7.3 bənd 6) |
| **Scope creep** — prototip təkamülü davam edərsə (05–15.07 arası ~40 qərar presedenti) kod fazası hərəkətli hədəfə atəş edir | Orta | Yüksək | **Sənəd-qapısı qaydası:** kod fazasında hər yeni owner qərarı əvvəl bu hesabata (aid 3.x bölməsi + delta registri) işlənir, sonra task olur — hesabatdan keçməyən dəyişiklik kodlanmır; nüvə kontraktı M6-dan sonra dəyişərsə, təsiri faz-buferindən ödənir və təqvim refit olunur |
| **LLM kod keyfiyyəti** (inandırıcı görünən, amma səhv maliyyə məntiqi; spekulyativ kod) | Orta | Yüksək | Karpathy intizamı məcburi (ADR-0011 §4): xırda task + hər addımda real yoxlama; golden-value testlər səhv riyaziyyatı qəpik səviyyəsində tutur; ayrı LLM review passı + insan merge qərarı (§8.5); DoD 14 bəndi (§8.7) keçməyən heç nə merge olunmur |

Faz-daxili asılılıqlar 7.2-nin sıralamasında kodlanıb (kataloqlar → torpaq → əkmə → stok → spine → əməliyyat → kassa → maya → aqro → bərkitmə); faz sərhədini kəsən yeganə texniki istisna Həftə 6-dakı `financial_events` migration-ının önə çəkilməsidir (intake ön şərti — 7.2-də açıq qeyd olunub).

---

*Əlaqəli: [[texniki-hesabat/08-inkisaf-prosesi]] · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] · [[texniki-hesabat/_konvensiya]] · [[decisions/0011-build-conventions]] · [[syntheses/demo-vs-srs-2026-07-16]]*

> Refit (2026-07-17): **3 default qərarı tətbiq olundu (2026-07-17)** — Q-A: DocNoService 9 seriya + MW- (Həftə 2); Q-B: Həftə 13 `agronomy` sətrində №26 seam ✅ bağlı qeydi.
