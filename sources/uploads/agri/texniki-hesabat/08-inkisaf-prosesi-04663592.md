---
title: "agri FMS — Texniki Hesabat — 8. İnkişaf Prosesi"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, process, karpathy, ci-cd, testing, dod]
---

# 8. İnkişaf Prosesi

> Mənbə: [[decisions/0011-build-conventions]] (karpathy intizamı §4, golden testlər §1, immutability/audit §2, offline-ready §3) · [[decisions/0007-backend-stack]] (komanda konteksti, deploy hədəfi) · [[decisions/0008-multi-tenancy-org-scoping]] (2-org standing test) · [[srs/10-persistence-api]] (API/concurrency konvensiyaları) · [[srs/09-non-functional]] (performans hədəfləri ⏳ #27, monitorinq/backup ⏳ #28) · [[srs/04-finance-maya]] / [[srs/05-field-work]] / [[srs/06-materials-inventory]] (E2E axınların mənbəyi) · prototip wiki (Backend Handoff R-08/R-24/R-27/R-32/R-33/R-34, A3) · [[syntheses/demo-vs-srs-2026-07-16]] (⚡SRS-v2 refit) · `karpathy-guidelines` skill (metodologiyanın orijinal mətni) · **⚡SRS-v3:** [[CONVENTIONS]] (K-10.1, K-13, K-17, K-19) · [[code-sessions/SESSION-STATE]] (build siyasəti, test gate-ləri) · [[code-sessions/OWNER-QERARLAR]] (C3, C6, 2026-09-23).

---

## 8.1 Metodologiya

**Scrum tətbiq olunmur.** Komanda: **1 backend + devops developer** (layihə sahibi) + **1 frontend developer**; kodun böyük hissəsi **LLM ilə yazılır** (ADR-0007, Context). **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] A4):** frontend-i sonra layihədə işləyən owner-in dostu yazır — backend öndə gedir. İki nəfərlik komandada sprint mərasimləri (daily standup, planning poker, velocity) dəyər yaratmır — onların yerinə **karpathy mikro-task intizamı** tətbiq olunur və bu, **məcburidir** (ADR-0011 §4, kilidli):

1. **Hər feature çox xırda, müstəqil test-edilə-bilən tasklara bölünür.** Bir anda böyük şey yazılmır.
2. **Hər task üç sualı əvvəlcədən cavablandırır:** *nə edilir* / *necə yoxlanılır* / *done kriteriyası nədir*. Yoxlanıla bilməyən task icraya buraxılmır.
3. **Hər addımda test + doğruluq yoxlaması** — task bitəndə onun yoxlama kriteriyası real icra olunur, "sonra test yazarıq" yoxdur.
4. **`andrej-karpathy-skills:karpathy-guidelines` skill hər kod yazma / refactor / review əməliyyatında tətbiq olunur.**

Skill-in dörd davranış qaydası (LLM-yazılan kodun tipik xətalarına qarşı — metodologiyanın mənbəyi):

| Qayda | Məzmun | agri-də praktik nəticə |
|---|---|---|
| **Think before coding** | Fərziyyələr açıq yazılır; çoxmənalılıq gizli seçilmir, üzə çıxarılır; qeyri-müəyyənlik = dayan, soruş | SRS boşluğu kodda improvizasiya olunmur — registrə ⏳ maddə düşür, owner cavablandırır |
| **Simplicity first** | Problemi həll edən minimum kod; spekulyativ abstraksiya / istənilməmiş "configurability" qadağan | ~~MVP-də queue, cache, microservice yox (ADR-0007)~~ → **⚡SRS-v3:** microservice yox; Redis cache (məhdud zona) + BullMQ (idxal/ixrac/e-poçt) owner qərarı ilə var ([[decisions/0013-redis-cache-queue]], 2026-08-11); YAGNI default-dur ([[CONVENTIONS]] K-01) |
| **Surgical changes** | Yalnız task-a aid sətirlər dəyişir; qonşu kod "yaxşılaşdırılmır"; dəyişən hər sətir task-a izlənir | Diff-lər kiçik və review-edilə-bilən qalır; maliyyə yolunda yan-təsirli refactor qadağan |
| **Goal-driven execution** | Task verifikasiya-edilə-bilən hədəfə çevrilir ("bug düzəlt" → "bug-ı reproduksiya edən test yaz, sonra keçir") | Done = keçən yoxlama, "işləyir kimi görünür" yox |

**İş axını (iterasiya vahidi = task, sprint yox):** task siyahısı [[texniki-hesabat/07-layihe-teqvimi]]-də faz/milestone-lara bağlanır; hər task ayrıca branch/commit dəsti ilə icra olunur, yoxlama kriteriyası keçəndə merge olunur. LLM-in rolu: kod generasiyası + review passı; insan rolu: task tərifi, kriteriya təsdiqi, merge qərarı.

**Owner ilə kommunikasiya:** açıq registr ([[srs/00-index]]) yeganə sual kanalıdır — hər SRS boşluğu ⏳ maddə kimi yazılır, cavab gələnə qədər həmin task bloklanır və ya seam ilə keçilir. Ayrıca "stakeholder sync" mərasimi tələb olunmur (owner = backend developer-in özü + təsərrüfat sahibi ilə birbaşa əlaqə).

---

## 8.2 Versiya nəzarəti

Heç bir ADR/SRS git qaydası kilidləmir — aşağıdakı paket **minimal təklifdir** (**⏳ owner — yeni registr maddəsi**); təsdiqə qədər default kimi tətbiq olunur:

- **Git**, tək repo (backend); frontend repo-su ayrıca (frontend developer-in axını bu sənədin əhatəsindən kənardır). **⚡SRS-v3 ([[CONVENTIONS]] K-17, owner 2026-08-11/16):** repo `agri-api`, GitHub (private) + GitHub Actions; runtime **Node 24 LTS**, paket meneceri **yarn 4.14.1** (Node 22 + pnpm əvəzləndi); şərhlər və commit mesajları ingiliscə.
- **Trunk-based sadə axın:** `main` = həmişə deploy-edilə-bilən, qorunur; hər karpathy-task **qısa-ömürlü branch** (`task/<qısa-ad>`) → kiçik PR → `main`-ə merge. Uzun-ömürlü feature branch qadağan — mikro-task intizamı (§8.1) onsuz da diff-ləri kiçik saxlayır.
- ~~**Conventional Commits:** `feat:` · `fix:` · `refactor:` · `test:` · `docs:` · `chore:` · `db:` (migration/SQL view dəyişikliyi). Commit mesajında task istinadı.~~ → **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §6 bənd 13, C6):** commit-lər **indiki üslubda qalır** — ingiliscə, əmr formasında (39 commit-dən heç biri Conventional Commits deyil).
- **Release tag:** hər production deploy `vX.Y.Z` tag alır — deploy-lanmış vəziyyət hər zaman commit-ə izlənir. (**⚡SRS-v3:** production deploy owner-in öz işidir — [[code-sessions/OWNER-QERARLAR]] §5, 2026-09-23.)
- **Migration-lar əl ilə yazılır** (ADR-0007, kilidli — TypeORM autogen-in səs-küylü çıxışı istifadə olunmur); migration faylları repo-da ardıcıl, geri dönməz artefaktdır (tətbiqdən sonra redaktə olunmur; düzəliş = yeni migration).
- **Maliyyə SQL-i repo-da versiyalıdır** (ADR-0011 §1): VIEW/function-lar reviewable SQL fayllar kimi saxlanılır və migration ilə tətbiq olunur; hər dəyişiklik yeni versiya + golden testlərin yenilənməsi ilə gedir (§8.4). Dəqiq qovluq düzümü kod fazasında sabitlənir ([[srs/10-persistence-api]] §5 prinsipi — SRS açığı deyil).

---

## 8.3 CI / CD

Deploy hədəfi **kilidlidir** (ADR-0007): local dev indi → **tək DigitalOcean droplet + docker-compose** (k8s / managed-cloud yox); DB image `postgis/postgis:16-3.5`. Pipeline-ın özü heç bir mənbədə təyin olunmayıb — aşağıdakı minimal dəst **architect təklifidir** (**⏳ owner — yeni registr maddəsi**, alət seçimi daxil). **⚡SRS-v3 ([[CONVENTIONS]] K-17, owner 2026-08-11):** CI = **GitHub Actions**, real `postgis/postgis:16-3.5` konteyneri ilə integration + golden + 2-org testləri:

**CI (hər PR / `main`-ə push):**

| Addım | Məzmun |
|---|---|
| Lint | ESLint + Prettier (təklif) |
| Type check | `tsc --noEmit` |
| Unit test | servis məntiqi, helper-lər (§8.4) |
| Integration + golden test | **real Postgres 16 + PostGIS konteyneri** üzərində: migration-lar sıfırdan tətbiq olunur → maliyyə VIEW/function-ları golden-value testlərlə yoxlanır (ADR-0011 §1 — maliyyə SQL-i DB-də yaşadığı üçün mock-da test etmək **mümkün deyil**; real DB məcburidir) |
| 2-org parametric test | org-izolyasiya standing testi (§8.4 — ADR-0008, kilidli) |
| Build | `nest build` |
| OpenAPI drift gate | **⚡SRS-v3 ([[CONVENTIONS]] K-10.1, owner 2026-08-17):** kontrakt **koddan generasiya olunur** (OpenAPI **3.1.0**), `openapi.json` repo-ya commit olunur; CI `yarn openapi:check` ilə yenidən generasiya edib `diff` edir — sürüşmə build-i qırır |

CI qırmızıdırsa merge qadağandır (DoD bəndi, §8.7). Kəmiyyət coverage %-hədəfi qoyulmur — əvəzedici intizam: hər task-ın "necə yoxlanılır" testi + maliyyə golden örtüyü məcburidir (§8.1, §8.4); ~~formal % metrikası ⏳ owner istəsə əlavə olunur~~ → **⚡SRS-v3 ✅ (owner 2026-09-23 §6 bənd 13, C6): coverage %-hədəfi qoyulmur.**

**⚡SRS-v3 — lokal build siyasəti (owner 2026-09-22, [[code-sessions/SESSION-STATE]] «Mühit»):** `yarn build` rutin gate **deyil** — hər alt-task: `yarn typecheck` · `yarn lint` · aid spec · mutasiya yoxlaması; tam `yarn test` planın sonunda bir dəfə; build yalnız `dist/` lazım olanda (`bootstrap:superadmin`, `node dist/main.js`); kontrakt sürüşməsi lokal olaraq build-siz yoxlanır. CI yenə `yarn openapi:check` işlədir.

**CD (`main`-ə merge sonrası):** (**⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5):** hostinq/deploy/backup owner-in öz işidir — aşağıdakı addımlar təklif olaraq qalır, icrası owner-dədir ⏳)

1. Docker image build + registry push.
2. Droplet-də `docker compose pull && docker compose up -d`.
3. **Migration apply** — deploy addımı kimi, konteyner start-dan əvvəl/entrypoint-də icra olunur; migration uğursuzdursa deploy dayanır (yarım-tətbiq vəziyyət qadağan).
4. Health yoxlaması — `/health` endpoint (DB əlaqəsi daxil; [[srs/09-non-functional]] §8.3, **⏳ #28** monitorinq paketi ilə birgə).

**Staging mühiti yoxdur** (tək droplet, tək-org daxili sistem — MVP miqyasında ayrıca staging YAGNI); deploy zamanı qısa fasilə qəbul edilir. Zero-downtime tələbi qoyulmayıb — **⏳ owner** (yeni registr maddəsi, #28 hosting qərarı ilə birgə baxıla bilər). Backup/bərpa proseduru → [[texniki-hesabat/06-inteqrasiyalar]] + **⏳ #28** (⚡SRS-v3: owner-in öz işidir, 2026-09-23 §5).

---

## 8.4 Test prosesi

### 8.4.1 Səviyyələr

| Səviyyə | Mühit | Əhatə | Status |
|---|---|---|---|
| **Unit** | Node (Jest — Nest default, təklif; ⚡SRS-v3: kodda Jest + ts-jest işlədilir — [[code-sessions/SESSION-STATE]]) | servis məntiqi, validasiya sinifləri, largest-remainder / qəpik-bölgü helper-ləri, status-keçid guard-ları | məcburi (hər task öz testini gətirir, §8.1) |
| **Integration** | Nest app + **real Postgres 16 + PostGIS** | modul API-ları (**15 backend Nest modulu** — ⚡SRS-v2 #1) migration-lanmış real DB üzərində; `{data,meta}`/`{error}` zərfi, error kodları ([[srs/10-persistence-api]] §4) | məcburi |
| **2-org parametric** | integration alt-dəsti | hər tenant-owned resurs iki org ilə parametrlənir: **org A ↔ org B heç bir sətri oxuya/yaza bilməz, hesabat views daxil** | **MƏCBURİ — standing test** (ADR-0008; [[srs/10-persistence-api]] §3) |
| **Golden-value (maliyyə)** | real Postgres, versiyalı VIEW/function-lar | §8.4.2 | **MƏCBURİ** (ADR-0011 §1, kilidli) |
| **E2E axınlar** | API-səviyyə, real DB (supertest — təklif) | §8.4.3 siyahısı | məcburi (əsas axınlar) |
| **Performans smoke** | droplet-ə yaxın mühit | list-endpoint p95 ≤ 300 ms, ekran-daxili cavab ≤ 500 ms, ilk yüklənmə ≤ 5 s (mobil 4G) | **⏳ #27** — hədəflər owner təsdiqində ([[srs/09-non-functional]] §7); **⚡SRS-v3 ✅ (owner 2026-09-23, C3): hər sorğu p95 ≤ 300 ms rəsmi büdcədir** — ölçmələr mütləq dəyər + büdcədəki payı ilə yazılır ([[CONVENTIONS]] K-19); ≤ 500 ms / ≤ 5 s hələ ⏳; ağır load-test MVP miqyasında (tək org, ~2 bağ, az istifadəçi) tətbiq olunmur |

### 8.4.2 Golden-value testlər (maliyyə — məcburi)

Bütün maliyyə aqreqasiyası (cost-allocation, maya, cash-position, rentabellik) **versiyalı Postgres VIEW/function-larda** yaşayır və **numeric golden-value testlərlə** örtülür (ADR-0011 §1, kilidli). Mexanika:

- **Sabit giriş dataseti** (seed: event-spine sətirləri, yığım breakdown-ları, alış/sərf zənciri) → **gözlənilən çıxış rəqəmləri qəpik-dəqiq assert olunur**. **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] N2):** mənbə — əvvəl `/home/patriot/Downloads/arxive/$RXNAUC9.json` yoxlanır, yararsızdırsa əl ilə hesablanmış nümunələr; main sessiyanın yoxlaması (OWNER-QERARLAR §8): faylda real adlar/telefonlar var, git-ə düşmür — yalnız ssenari mənbəyi, gözlənilən nəticələr əl ilə hesablanır. Hesablama məntiqinə hər toxunuş fərqi dərhal üzə çıxarır.
- Örtülməli nüvə hesablamaları: **partiya-FIFO maya** (⚡SRS-v2 #4, R-08 — WAC əvəzinə: sərf mənbə partiyasının qiyməti ilə mayaya düşür; transferdə qiymət partiya ilə daşınır; qiymətsiz partiya → "maya NATAMAM" amber + toplu retro-qiymət `priceOverrides`, pul-hərəkətsiz) · **çəki-payı allocation** (kvartal-hədəfli + bağ-səviyyə Məsrəf, per-sort iki səviyyə maya — [[srs/04-finance-maya]] §2; **⚡SRS-v3, prototip 22–23.09, Handoff R-07b:** ortaq xərc kvartallar/məhsullar arasında **hektar** payı, sortlara çəki payı) · **largest-remainder qəpik bölgüsü** (125 ₼ ÷ 2 = 62.50 + 62.50; 100 qəpik ÷ 6 = 17·17·17·17·16·16; 5 ÷ 8-də mənfi pay olmamalıdır — qayda 3.00 §3.0.1(e)) · **bağ-scoped FIFO** (nisyə + təchizatçı simmetrik) · **hard-cap** (kassa + retro) · **dashboard formulaları** (`Olacaq pul = kassa + alacaq − verəcək`, alacaq nisyəni daxil edir — 3.09 q.15, LINT 2026-09-24; "köhnə qeyd" istisnası).
- Vahid maya **4 onluq dəqiqliklə** assert olunur (məs. `0.1524 ₼/kq`); bütün məbləğlər **bigint qəpik** — testdə float görünərsə test səhvdir, kod yox.
- Views **org-scoped**-dur → golden dataset **2-org parametric** rejimdə də işlədilir (B org-un datası A-nın rəqəmini dəyişmir).
- **Merge şərti:** maliyyə VIEW/function-una toxunan hər dəyişiklik golden testlərin əlavəsi/yenilənməsi olmadan merge oluna bilməz (§8.5, §8.7).

### 8.4.3 E2E əsas axınlar (SRS + prototipin son vəziyyətindən çıxarılıb — arbitraj v2)

| # | Axın | Addımlar | Yoxlanan invariantlar |
|---|---|---|---|
| 1 | **Auth & RBAC** | login → JWT (org claim) → rol-əsaslı giriş (**6 rol** — ⚡SRS-v2 #2 (⚡#35 bağlandı 2026-09-24 — Dəq 5 = a: MVP-1-də kodda default-lar; Sahibin rol icazələrini dəyişməsi (dizayn: Reyestr → «Sistem girişi & Rollar») MVP-1-dən sonra — [[code-sessions/OWNER-QERARLAR]] §8, [[texniki-hesabat/_konvensiya]] ⚡#35 status)) | Operator-da maliyyə gizli (masking, dolayı yollar daxil; dar nav: yalnız Sahə işləri + Anbar); **Aqronom maliyyə görmür** (⚡SRS-v3 D26⑥ default: yalnız Aqronomluq); scope-dan kənar bağ → `FORBIDDEN_SCOPE`; 5 uğursuz cəhd → 15 dəq lockout ([[srs/02-roles-rbac]] — matris 6 × 11 yenidən qurulur) |
| 2 | **Material alış → sərf (A3)** ⚡SRS-v2 #5 | alış (partiya yaranır; Sərmayə/Məsrəf təsnifat; Nağd → bağ kassası azalır / Nisyə → təchizatçı verəcəyi) → axşam **Tamamlada sərf birbaşa anbardan** (səhər götür/qaytar dövrəsi LƏĞV) → material sərfsiz halda **"Materialsız tamamla"** gate (səbəb məcburi) | over-sərf → `STOCK_INSUFFICIENT`; sərf tamamlama anında stokdan düşür; sərf dəyəri = qty × **mənbə partiyasının qiyməti** (partiya-FIFO — ⚡SRS-v2 #4) → `cost_allocations`; qiymətsiz partiya → "maya NATAMAM" amber |
| 3 | **Sahə işi plan → fakt (norma-median)** ⚡SRS-v2 #6/#8 | səhər plan (**kəmiyyətsiz** — A4; sənəd №, *gözləyir*) → axşam "Tamamla" (fakt + əmək üçün **"verildi/veriləcək" seçimi**; Operator üçün gizli → avto-"veriləcək", R-21/R-26) → "veriləcək" borcu **Verəcəklər** siyahısında hədəfli "Ödə" ilə bağlanır ("Əmək təsdiqi" queue YOX) | "Fərq" sütunu və *yarımçıq* avto-statusu YOXDUR; **norma-median R-27**: fakt < son-10 oxşar qeydin medianının 0.8× → amber + məcburi səbəb (blok yox); "verildi" = kassa OUT; **paralel ikinci ödəniş/təsdiq → `409 STALE_UPDATE`** (ikiqat kassa çıxışı yaranmır); faktdan sonra redaktə cəhdi → DB immutability guard RAISE ([[srs/10-persistence-api]] §8) |
| 4 | **Yığım per-sort → satış → maya** | yığım faktı **per-sort kq breakdown** (breakdown-suz submit bloklanır) → satış per-shipment (IN event + harvest stok çıxışı) → per-sort maya oxunur | **pre-harvest maya BOŞ** — fakt yoxdursa heç bir proqnoz/≈təxmin göstərilmir (⚡SRS-v2 #21, 13.07); maya iki səviyyədə (kvartal üzrə + bağ üzrə) **partiya-FIFO əsaslı golden dəyərlərlə** üst-üstə düşür ([[srs/05-field-work]] §6, [[srs/04-finance-maya]] §2, §6) |
| 5 | **Nisyə FIFO + hədəfli ödəniş (R-24)** ⚡SRS-v2 #12 | nisyə satış → müştəri sətir-əsaslı balansı + aging (0-30/31-60/61-90/90+) → **hədəfli "Ödə"**: ÖD qeydi `recId` ilə qeydə bağlı, çox-seçimli, **ÖD-№ təkrarsız** (**bağ-scoped FIFO**, ən köhnə əvvəl, qismən ödəniş) | kassa artır, açıq qalıq sətir-sətir bağlanır; **ləğv sırası Xero pattern: əvvəl ödəniş ləğvi, sonra qeyd — əks sıra → `423`**; avans sarı xəbərdarlıqla; ödəniş tarixi ≥ borc tarixi (**⚡SRS-v3 (owner 2026-09-23, B10):** yalnız hədəfli «Ödə»də; ümumi ödəniş keçmiş tarixlə = avans, borca bağlananda `allocation_date = max(payment_date, debt_date)`); cross-bağ borc iki ayrı bağ-xətti; təchizatçı "ödəniş ver" simmetrik (iki bağ = iki settlement, hər biri öz kassasından) ([[srs/04-finance-maya]] §5) |
| 6 | **Hard-cap blokları** | kassa balansından artıq OUT cəhdi; retro-tarixli qeyd | ~~`HARD_CAP_CASH`~~ → **⚡SRS-v3: `409 OVERDRAFT`** ([[CONVENTIONS]] K-10, owner 2026-08-16 — `HARD_CAP_CASH` ləğv) (hesab-səviyyə); retro qeyd `business_date`-dən bugünə hər hansı günlük balansı mənfi edərsə → `HARD_CAP_RETRO` ([[srs/04-finance-maya]] §3–§4) |
| 7 | **Void / düzəliş zənciri** | təsdiqlənmiş qeyd void (məcburi səbəb) → derived balanslar geri açılır | düzəliş = **yeni sətir** (redaktə yox); nisyə settlement void → FIFO bölüşdürməsi yenidən hesablanır; audit append-only, actor+reason eyni transaction-da ([[srs/08-integrity-audit]]; ADR-0011 §2) |
| 8 | **İdempotentlik (offline seam)** | eyni client-generated UUID ilə mutation iki dəfə POST olunur | dublikat yaranmır, əvvəlki nəticə qaytarılır (ADR-0011 §3; [[srs/10-persistence-api]] §7) |
| 9 | **Anbarlararası transfer (R-34)** ⚡SRS-v2 #3 | transfer **TR-№** ilə → mənbə anbardan **partiya-FIFO bölgü** → qəbul anbarında partiyalar öz qiyməti ilə → ləğv = **əks-transfer** | qiymət partiya ilə daşınır; fərqli bağlar arasında avto bağlararası borc (`kind:'anbar'`) yaranır; ləğv yeni əks-transfer yaradır (silinmə yox); `TRANSFER_LOCKED` xəta kodu mövcud deyil (LƏĞV edilib) |
| 10 | **Davamiyyət tabeli (R-32)** ⚡SRS-v2 #15 | axşam Tamamlada aylıq işçilər **adbaad `attendees[]`** → günəmuzd üçün kateqoriya-cins cəmləri → günlük tabel ekranı oxunur | aylıq işçi iştirakı adbaad izlənir; günəmuzd yalnız cəm (kateqoriya × cins); tabel günü üzrə determinist aqreqasiya |

> Axınlar 3 və 7-dəki 409/void ssenariləri Q10 concurrency təklifinə söykənir ([[srs/10-persistence-api]] §8) — ~~**⏳ Q10 owner təsdiqi**~~ → **⚡SRS-v3:** optimistic lock + 409 kodda olduğu kimi rəsmiləşdi (owner 2026-09-23 §6 bənd 12, C5); təsdiq dəyişsə ssenarilər uyğunlaşdırılır.

### 8.4.4 Test-düzəliş qaydası

Test uğursuz olanda əvvəlcə **kodun doğruluğu** yoxlanılır və kod düzəldilir; test yalnız kodun həqiqətən doğru olduğu sübut olunandan sonra düzəldilir. Golden dəyəri "testi keçirtmək üçün" dəyişmək qadağandır — golden dəyər dəyişikliyi yalnız qaydanın özünün (SRS/ADR) dəyişməsi ilə, izahlı commit-lə gedir.

---

## 8.5 Review

Solo backend developer → klassik peer-review mövcud deyil; əvəzedici üç-mərhələli proses (komanda konteksti ADR-0007-dən; mexanika — architect təklifi, karpathy intizamının review-yə proyeksiyası):

1. **Karpathy self-review** (hər dəyişiklik dəstində): dəyişən hər sətir task-a izlənirmi (surgical); spekulyativ kod varmı (simplicity); done kriteriyası real yoxlanıbmı (goal-driven).
2. **LLM code-review passı** — kodu yazan sessiyadan **ayrı** review passı hər PR üzərində icra olunur (kod onsuz da böyük ölçüdə LLM ilə yazılır → müstəqil ikinci baxış LLM-xətalarının əsas tutucusudur).
3. **İnsan merge qərarı** — developer PR-ı checklist üzrə təsdiqləyir; merge yalnız CI yaşıl + checklist tam olanda.

**Review checklist (hər PR):**

- İş qaydası SRS/ADR-ə uyğundur; SRS-də olmayan davranış icad olunmayıb (boşluq → registr ⏳).
- **`org_id` scoping:** hər yeni sorğu TenantContext choke-point-dən keçir; `.unsafeAllOrgs()` istifadəsi ayrıca əsaslandırılır (ADR-0008). **⚡SRS-v3:** choke-point = `TenantTransactionService.run(orgId, work)` ([[decisions/0014-tenant-context-propagation]]); yeni tenant cədvəli RLS ilə öz migration-ında ([[decisions/0012-rls-faz0]]); yeni tenant resursu `test/tenancy/tenant-resource.registry.ts`-ə yazılır ([[CONVENTIONS]] K-03); N+1/`SELECT *`/filtrsiz `find()` qadağası və p95 büdcəsi ([[CONVENTIONS]] K-19).
- **Audit + immutability:** mutating endpoint audit yazır; actor+reason eyni transaction-da explicit sütun; no-hard-delete (void/arxiv) pozulmayıb (ADR-0011 §2).
- **Pul bigint qəpik**, float yoxdur; çəki gram integer.
- Status-keçidlər **şərti UPDATE** ilə; optimistic locking sahələri ötürülür ([[srs/10-persistence-api]] §8).
- API zərfi / error kodları konvensiyaya uyğun (`/v1`, `{data,meta}` / `{error}`; [[srs/10-persistence-api]] §4).
- Edge-case-lər: boş/sıfır/mənfi qty, sərhəd tarixləri, qiymətsiz partiya → "maya NATAMAM" siqnalı (partiya-FIFO — ⚡SRS-v2 #4), N+1 sorğu.
- Test örtüyü: task-ın "necə yoxlanılır" kriteriyası testdə təcəssüm olunub.

**Maliyyə PR-larına əlavə şərt (məcburi):** `financial_events` / `cost_allocations` / maliyyə VIEW-larına toxunan hər PR **golden-value test əlavəsi/yenilənməsi ilə** gəlməlidir — golden dəyişikliyi olmayan maliyyə-məntiq dəyişikliyi merge olunmur (ADR-0011 §1-in prosesə proyeksiyası). Migration daxil edən PR-da migration əl ilə yazılıb (autogen yox) və geri-dönüş təsiri qiymətləndirilib (ADR-0007).

---

## 8.6 Təhvil çıxtıları

Təhvil tarixi/faz bağlantısı → [[texniki-hesabat/07-layihe-teqvimi]]. Çıxtı siyahısı mənbələrdə formal təyin olunmayıb — aşağıdakı dəst **architect təklifidir** (**⏳ owner — yeni registr maddəsi**):

| # | Çıxtı | Format / yer |
|---|---|---|
| D1 | İşlək agri FMS backend (production) | tək DigitalOcean droplet, docker-compose (ADR-0007) — ⚡SRS-v3: production deploy owner-in öz işidir ([[code-sessions/OWNER-QERARLAR]] §5, 2026-09-23) |
| D2 | Mənbə kodu | git repo (tam tarixçə, tag-lanmış release-lər) |
| D3 | Migration dəsti | repo-da; boş DB-dən production sxeminə sıfırdan bərpa qabiliyyəti |
| D4 | Versiyalı maliyyə SQL-i + golden-test dəsti | repo-da (VIEW/function faylları + golden dataset/assert-lər — ADR-0011 §1) |
| D5 | Test hesabatı | CI çıxışı: unit/integration/2-org/golden/E2E nəticələri |
| D6 | API sənədləşməsi | endpoint kataloqu; ~~format (OpenAPI vs bu hesabatın §3 cədvəlləri) **⏳ owner**~~ → **⚡SRS-v3 ✅ ([[CONVENTIONS]] K-10.1, owner 2026-08-17):** OpenAPI 3.1.0, koddan generasiya olunur, `openapi.json` repo-da + CI drift gate |
| D7 | Backup / bərpa proseduru | **⏳ #28** hosting qərarına bağlı ([[srs/09-non-functional]] §8) — ⚡SRS-v3: owner-in öz işidir (2026-09-23 §5) |
| D8 | Bu Texniki Layihə Hesabatı (yenilənmiş final) | `.md`, vault-da |

---

## 8.7 Definition of Done

Bir task/feature yalnız aşağıdakıların **hamısı** ödənəndə "Done" sayılır:

1. ✅ Task-ın əvvəlcədən yazılmış **"nə / necə yoxlanılır / done"** kriteriyası ödənilib və yoxlama real icra olunub (ADR-0011 §4).
2. ✅ Unit/integration testlər yazılıb və keçir; test kodu düzəltmək üçün yox, kodun doğruluğunu sübut etmək üçün yazılıb (§8.4.4).
3. ✅ **Maliyyə məntiqinə toxunubsa — golden-value testlər** əlavə/yenilənib və keçir (ADR-0011 §1).
4. ✅ **2-org parametric test keçir** — yeni resurs/sorğu org-izolyasiyanı pozmur; `org_id NOT NULL` + choke-point tətbiq olunub (ADR-0008).
5. ✅ **Audit yazılır:** mutating endpoint actor+reason-u eyni transaction-da explicit yazır; append-only pozulmayıb (ADR-0011 §2); user əlavəsinin silinməsində silinən qeydin **sahə-sahə surəti auditə yazılır** (R-33 — ⚡SRS-v2 #30).
6. ✅ **Immutability/no-hard-delete uyğunluğu:** maliyyə/əməliyyat qeydləri silinmir (void/arxiv); istisna — R-33 (⚡SRS-v2 #30): base seed yalnız deaktiv, **user əlavələri təsdiq modalı + audit-surət + orfan təmizliyi ilə silinə bilər** (✅ owner sual 12, 2026-07-17 — İZ-səviyyəli no-hard-delete formulu; backend soft-delete `deleted_at`); DB immutability guard yeni cədvələ tətbiq olunub; düzəliş = yeni sətir.
7. ✅ **RBAC + bağ-scope server-side** enforce olunub; Operator masking dolayı yollarda da yoxlanıb ([[srs/02-roles-rbac]]).
8. ✅ Pul **bigint qəpik**, çəki **gram integer**; float yoxdur; largest-remainder bölgü cəmi dəyişmir.
9. ✅ Mutation **idempotent + client-UUID** qəbul edir (offline seam, ADR-0011 §3); status-keçid şərti UPDATE ilə (`409 STALE_UPDATE`).
10. ✅ API zərfi/error kodları/`/v1`/pagination konvensiyaya uyğun ([[srs/10-persistence-api]] §4, §9–§10).
11. ✅ Sxem dəyişibsə — **əl ilə yazılmış migration** daxildir və real DB-də tətbiq olunub (ADR-0007).
12. ✅ CI yaşıl (lint + tsc + test + build — §8.3). (**⚡SRS-v3:** lokal alt-task gate-ində `yarn build` rutin deyil — yalnız `dist/` lazım olanda, owner 2026-09-22, [[code-sessions/SESSION-STATE]]; CI-də `yarn openapi:check` qalır — [[CONVENTIONS]] K-10.1.)
13. ✅ Review checklist tam (§8.5); dəyişən hər sətir task-a izlənir (surgical).
14. ✅ SRS-də olmayan hər detal registrə ⏳ maddə kimi düşüb — kodda səssiz fərziyyə yoxdur.

---

## ⏳ Bu bölmədə açıq (registr → [[srs/00-index]])

- **#27 (mövcud)** — performans hədəfləri (§8.4.1 smoke hədəfləri: p95 ≤ 300 ms, ≤ 500 ms interaksiya, ≤ 5 s ilk yüklənmə) owner təsdiqində. **⚡SRS-v3:** p95 ≤ 300 ms/sorğu ✅ (owner 2026-09-23, C3); ≤ 500 ms / ≤ 5 s ⏳.
- **#28 (mövcud)** — hosting/backup/monitorinq paketi: `/health`, strukturlu log, error alerting, backup runbook (§8.3 CD 4-cü addım; §8.6 D7). **⚡SRS-v3:** owner-in öz işidir (2026-09-23 §5).
- **Q10 (mövcud)** — concurrency/offline sənəd № təklifi: E2E axın 3 və 7-dəki 409/şərti-UPDATE ssenariləri bu təklifə söykənir. **⚡SRS-v3:** optimistic lock + 409 ✅ (C5, 2026-09-23); offline temp-№ hissəsi ⏳.
- **#31 (mövcud)** — API texniki konvensiya paketi (`/v1`, pagination, error-kod siyahısı) — DoD bənd 10 buna istinad edir.
- **⏳ owner (yeni)** — git/commit konvensiya paketi: trunk-based axın + Conventional Commits + release tag (§8.2 bütövlükdə minimal təklif). **⚡SRS-v3:** commit üslubu ✅ indiki kimi, Conventional Commits YOX (C6, 2026-09-23); qalan hissə ⏳.
- **⏳ owner (yeni)** — CI/CD alət seçimi və pipeline addım dəsti (§8.3); zero-downtime/deploy-fasilə tələbi; coverage %-hədəfi qoyulsunmu. **⚡SRS-v3:** CI = GitHub Actions ([[CONVENTIONS]] K-17); coverage %-hədəfi YOX (C6, 2026-09-23); deploy owner-in işidir (§5).
- **⏳ owner (yeni)** — test alət seçimləri (Jest/supertest) — Nest default-u kimi təklif olunub, formal kilidlənməyib.
- **⏳ owner (yeni)** — təhvil çıxtıları siyahısının təsdiqi + ~~API sənədləşmə formatı (§8.6 D6)~~ (**⚡SRS-v3 ✅** OpenAPI 3.1 koddan — [[CONVENTIONS]] K-10.1).
- **✅ owner sual 12 (delta №30, 2026-07-17)** — rekonsiliasiya formulu qəbul edildi: no-hard-delete İZ səviyyəsində qorunur (audit surəti bərpaya yetərli); backend = soft-delete `deleted_at` + eyni audit surəti; DoD bənd 5–6 qüvvədədir.

---

> Refit v2 (arbitraj): dəyişən maddələr: mənbə sətrinə prototip wiki + delta registri əlavə edildi; §8.4.1 Integration sətri — 15 backend modul (⚡SRS-v2 #1); §8.4.2 golden siyahısı — WAC → partiya-FIFO + "maya NATAMAM"/`priceOverrides` (⚡#4); §8.4.3 axın 1 — 6 rol + Aqronom + Operator dar nav (⚡#2); axın 2 — A3 sərf modeli, götür/qaytar dövrəsi və used+returned+wasted invariantı çıxarıldı (⚡#5, #4); axın 3 — kəmiyyətsiz plan, Fərq/yarımçıq ləğvi, norma-median R-27, "verildi/veriləcək" seçimi + queue ləğvi (⚡#6, #8); axın 4 — pre-harvest maya BOŞ (⚡#21); axın 5 — R-24 hədəfli ödəniş + 423 ləğv sırası (⚡#12); yeni axın 9 — anbarlararası transfer R-34 (⚡#3); yeni axın 10 — davamiyyət tabeli R-32 (⚡#15); §8.5 edge-case — boş hovuz WAC → qiymətsiz partiya (⚡#4); §8.7 DoD 5 — R-33 silinmə audit-surəti, DoD 6 — R-33 istisnası (⚡#30, ⏳ owner sual 12). Qalan bölmələr (§8.1–§8.3, §8.4.4, §8.6, axınlar 6–8) dəyişməyib.
