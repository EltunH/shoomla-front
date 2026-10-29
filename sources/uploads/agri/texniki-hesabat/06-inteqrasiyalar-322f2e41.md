---
title: "agri FMS — Texniki Layihə Hesabatı — §6 İnteqrasiyalar və Sərhədlər"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, integrations, export, backup, monitoring, offline, scope]
---

# 6. İnteqrasiyalar və Sərhədlər

> Mənbə: [[srs/09-non-functional]] §5–§8 · [[srs/10-persistence-api]] §3, §7–§8 · [[decisions/0009-finance-cost-model]] · [[decisions/0010-spatial-postgis]] · [[srs/00-index]] (registr #23, #28, Q10) · [[syntheses/demo-vs-srs-2026-07-16]] №3, №25, №31, №33, №36–44 · **⚡SRS-v3:** [[decisions/0012-rls-faz0]] · [[decisions/0013-redis-cache-queue]] · [[code-sessions/OWNER-QERARLAR]] (2026-09-23) · [[claude_design_logic_view/wiki/log|prototip log]] (29.08–03.09 idxal/ixrac, 28.08 dövr kilidi, 22.09 sezon modeli)

**Prinsipial bəyanat:** agri FMS MVP-də **heç bir canlı xarici inteqrasiya yoxdur** — bank API, virtual POS, ödəniş provayderi, xarici mesajlaşma kanalı (WhatsApp/SMS), xarici mühasibat sistemi ilə real-time əlaqə nəzərdə tutulmur. Bildiriş MVP-də **in-app**dır: Xəbərdarlıqlar modulu + header bell (⚡SRS-v2 #25) — əhatə xarici olan yalnız **xarici çatdırılma kanallarıdır** (§6.5 #9). Sistemin yeganə istehlakçısı öz frontend-idir ([[srs/10-persistence-api]] §9). **⚡SRS-v3:** tranzaksiya e-poçtu (dəvət, parol bərpası) VAR — BullMQ ilə, sorğudan kənarda ([[decisions/0013-redis-cache-queue]]; D32, owner 2026-09-23 §6 bənd 9; provayder Brevo — [[code-sessions/OWNER-QERARLAR]] D32); frontend-i sonra owner-in layihədə işləyən dostu yazır, backend öndə (A4, 2026-09-23). Buna görə bu bölmə klassik "inteqrasiya kataloqu" deyil; dörd şeyi sənədləşdirir:

1. **İxrac** — sistemin yeganə xarici çıxış kanalı (fayl əsaslı, §6.1); **⚡SRS-v3:** + **idxal** (CSV, MVP-1 əhatəsi owner 2026-09-23 B4) — bax sonda «⚡SRS-v3 göstəricilər»;
2. **Seam-lər** — gələcək inteqrasiyalar üçün indidən data modelinə qoyulmuş, amma MVP-də aktivləşdirilməyən interfeys nöqtələri (§6.2, §6.4);
3. **Əməliyyat interfeysi** — hosting, backup, monitorinq (§6.3);
4. **Əhatə-xarici siyahı** — şüurlu şəkildə təxirə salınmış və ya scope-dan çıxarılmış hər şey, mənbə qərarı ilə (§6.5).

Seam yanaşmasının məntiqi: inteqrasiya **kodu** yazmaq ucuzdur, inteqrasiyaya **yararsız data modelini** sonradan düzəltmək bahadır. MVP data modeli (append-only event spine, bigint qəpik, `external_account_code`, client-UUID idempotentlik, PostGIS geometry sütunları) gələcək inteqrasiyaları **schema dəyişikliyi olmadan** mümkün edəcək formada qurulur.

---

## 6.1 İxrac — "İ" aksiyası

İxrac RBAC matrisində **İ** hüququ olan hər ekran üçün mövcuddur — o cümlədən read-only Dashboard və Audit jurnalı ([[srs/02-roles-rbac]]; [[srs/09-non-functional]] §5). Matris ⚡SRS-v2 #2 ilə **6 rol × 11 modul** üzərində yenidən qurulur — [[texniki-hesabat/04-rollar-rbac]].

### 6.1.1 Format — CSV (⚡SRS-v2 #33)

**Qərar verilib (prototipin son icrası — kanon budur):** MVP ixrac formatı = **CSV, UTF-8 BOM + `;` ayırıcı**. **`.xlsx` backend-tərəfli əlavə format kimi mümkündür**; **PDF YOXDUR**.

> **Registr #26 köhnəlib:** #26-nın "prototip = Excel+PDF, CSV heç yerdə yoxdur" registry-evidence sübutu yanlış çıxıb — prototipin real icrası məhz CSV-dir (tam CSV spec: prototip wiki, Backend Handoff §6). #26 owner review-da yeni faktlarla təzələnəcək ([[syntheses/demo-vs-srs-2026-07-16]] №33).

Backend hazırlığı format dəyişikliyinə davamlıdır: ixrac endpoint-i data setini generasiya edir, serializasiya qatı (csv/xlsx writer) əvəzlənə biləndir.

### 6.1.2 İxrac tipləri

Prototipin son icrasında **5 hesabat tipi** var (⚡SRS-v2 #33; tam CSV spec — Backend Handoff §6). Bu bölmənin əvvəlki versiyasındakı 6-bəndli drawer siyahısı (Ümumi / Bağ üzrə / Sort üzrə / Kvartal üzrə / Anbar / Nisyə) **köhnəlmiş #26 sübutuna** əsaslanırdı; 5 tipin dəqiq dəsti SRS v2 sinxronizasiyasında Handoff §6-dan köçürüləcək. **⚡SRS-v3 (prototip 30–31.08, sahib 03.09 canlı işlədib):** + **Reyestr CSV ixracı 6 tab** (round-trip sütunlar, «Mənbə/Status» info-sütunları, balans qəsdən yox — `claude_design_logic_view/wiki/log.md` 30–31.08).

### 6.1.3 Məzmun qaydaları

- **Sütun dəsti = ekran görünüşü.** İxrac cari **filtr + bağ-scope + rol-masking** tətbiq olunmuş görünən datanı verir; ayrıca "report builder" MVP-də **YOXDUR** ([[srs/09-non-functional]] §5.2).
- İxrac faylı **server tərəfdə** generasiya olunur — scope və Operator masking-i server-side enforce olunduğu üçün ([[srs/09-non-functional]] §4.2) client-side fayl generasiyası təhlükəsizlik sərhədini poza bilərdi. **⚡SRS-v3 ([[decisions/0013-redis-cache-queue]], owner 2026-08-11):** ixrac generasiyası BullMQ işidir (HTTP sorğusu daxilində deyil).
- **Dəqiqlik (təklif, ⏳):** rəqəmlər ixracda **xam dəqiqliklə** (qəpik/kq — saxlama bigint-ə uyğun); **"≈" (təxmini) dəyərlər ayrıca sütun-işarə** ilə fərqləndirilir; CSV-də tarixlər ISO formatında ([[srs/09-non-functional]] §5.3). ⚡#33 yalnız format+tip dəstini həll edir; bu detallar SRS v2-də dəqiqləşir.
- **Audit izi (təklif, ⏳ §08 audit əhatəsi ilə birgə):** hər ixrac aksiyası audit jurnalına düşür — kim, hansı ekran, hansı filtr ([[srs/09-non-functional]] §5.4).

---

## 6.2 Mühasibat inteqrasiyasına hazır seam (1C / Odoo)

agri FMS **ön-mühasibatdır** (fermer maliyyəsi: xərc, borc, maya, satış), statutar mühasibat proqramı **deyil**. Real mühasibat (double-entry, hesablar planı, ƏDV) təxirə salınıb; müştərinin mühasibi 1C/Odoo işlədir → sistem **integration-ready** olmalıdır ([[decisions/0009-finance-cost-model]] Context). MVP-də bu inteqrasiya **aktivləşdirilmir** — yalnız data modeli ona hazır saxlanılır.

### 6.2.1 Seam elementləri (schema-da MÖVCUD, ADR-0009 kilidli)

| Element | Yeri | Funksiyası inteqrasiyada |
|---|---|---|
| `external_account_code` | `finance_category` cədvəlində **boş** sütun | Sonradan 1C/Odoo hesab planına mapping — kateqoriya→hesab uyğunluğu schema dəyişmədən, sütunu doldurmaqla qurulur |
| `source_module` + `source_entity_id` | hər `financial_events` sətrində | Provenance (qeydin mənşə modulu/entity-si) + **re-export de-dup** — eyni event təkrar ixracda ikinci dəfə ötürülmür |
| Append-only spine, düzəliş = yeni sətir, yalnız `CONFIRMED` sayılır | `financial_events` | Data **ledger-uyğun formadadır** — mühasibat sisteminə köçürmədə "dəyişmiş keçmiş" problemi yoxdur |
| `amount bigint` qəpik + largest-remainder bölgü, float qadağan | bütün pul sahələri | İxrac qəpik-dəqiqdir; yuvarlaqlama uyğunsuzluğu (reconciliation fərqi) yaranmır |
| `currency` kodu | hər event-də saxlanılır | MVP tək valyuta ₼ (AZN); ikinci valyuta yarananda conversion maşını əlavə olunur — sahə hazırdır |

### 6.2.2 MVP davranışı və aktivləşmə şərtləri

- MVP-də `external_account_code` **boş qalır**; heç bir 1C/Odoo API çağırışı, fayl mübadiləsi işi görülmür. Mühasibə data lazım olarsa, kanal = §6.1 ixracıdır.
- Konkret mübadilə formatı (fayl strukturu, mapping proseduru, sinxronizasiya tezliyi) MVP spesifikasiyasında **təyin olunmayıb** — inteqrasiya real tələbə çevriləndə ayrıca ADR ilə həll olunur (**şüurlu deferred**; [[decisions/0009-finance-cost-model]] Consequences: "1C/Odoo-ya təmiz export — data ledger-uyğun formada").
- Aktivləşmə trigger-ləri (ADR-0009 "Revisit when"): owner agri-nin özünün statutar kitab olmasını istəsə → spine üstünə ledger qatı; VAT-registered + in-app ƏDV → event-ə nullable tax bloku (append-only, ucuz).

---

## 6.3 Hosting, Backup və Monitorinq

Deploy topologiyası kilidlidir: **tək DigitalOcean droplet + docker-compose** (Nest.js + `postgis/postgis:16-3.5`; **⚡SRS-v3:** + iki ayrı Redis instansiyası — cache və BullMQ, [[decisions/0013-redis-cache-queue]]) — [[decisions/0007-backend-stack]]; memarlıq təfərrüatı → [[texniki-hesabat/02-texniki-memarliq]]. Bütün trafik **HTTPS/TLS**; cookie/token secure atributlarla ([[srs/09-non-functional]] §4.3). Aşağıdakı əməliyyat dəsti **⏳ owner hosting qərarına bağlıdır (registr #28)** — managed Postgres vs self-host seçimi verilməmiş kilidlənə bilməz. **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5 A2/A3/Backup):** hostinq, büdcə, backup və deploy **owner-in öz işidir** — Claude qarışmır; A3: owner prod Postgres-i idarə edib və backup-dan bərpa edib; OWNER-QERARLAR-dakı backup siyasəti təklifi «sonra təyin edərik» — aşağıdakı təkliflər qüvvədə deyil ⏳.

### 6.3.1 Backup / bərpa (təklif, ⏳ #28)

- **Gündəlik avtomatik DB backup** + **point-in-time recovery (PITR)** imkanı (Postgres WAL); saxlama müddəti **≥ 30 gün** ([[srs/09-non-functional]] §8.1). ⚠ **⚡SRS-v3 (OWNER-QERARLAR A2, 2026-09-23):** DigitalOcean managed Postgres-də PITR **7 gündür**, «≥30 gün» deyil.
- Managed Postgres bunu default verir; self-host variantında əlavə iş (WAL arxivləmə + backup skedulu) plana daxil edilməlidir.
- **No-hard-delete + append-only audit** ([[decisions/0011-build-conventions]] §2) məlumat itkisi riskini azaldır, amma backup-ı **əvəz etmir** ([[srs/09-non-functional]] §8.2) — droplet/disk itkisi ssenarisini yalnız backup örtür.

### 6.3.2 Monitorinq (təklif, ⏳ #28)

Tək droplet üçün minimal dəst ([[srs/09-non-functional]] §8.3):

| Komponent | Məzmun |
|---|---|
| **Health endpoint** | `/health` — DB əlaqəsi daxil; üstündə xarici uptime ping monitoru |
| **Strukturlu log** | JSON format; hər sətirdə `request_id` — API cavab zərfindəki `request_id` ilə korrelyasiya ([[srs/10-persistence-api]] §4; **⚡SRS-v3:** zərf sahəsi `requestId` camelCase — [[CONVENTIONS]] K-10, owner 2026-08-16); saxlama təklifi ≥ 30 gün |
| **Error alerting** | 5xx / unhandled exception → e-poçt/mesaj bildirişi |
| **Uptime SLA** | Qoyulmur (tək-org daxili sistem) — açıq deferral |

---

## 6.4 Offline seam

Sistem **online-first**dir; tam offline sync **MVP DEYİL** — bu, kilidli qərardır ([[decisions/0011-build-conventions]] §3; [[srs/09-non-functional]] §6.1). Seam-in məqsədi: yüngül offline queue **sonradan schema dəyişmədən** əlavə oluna bilsin.

### 6.4.1 İdempotentlik + client-UUID (KİLİDLİ)

- Bütün field-work/mutation API-ları **idempotent**dir və **client-generated UUID** qəbul edir. Eyni client-UUID ilə təkrar POST → dublikat yaradılmır, əvvəlki nəticə qaytarılır ([[srs/10-persistence-api]] §7). Mobil şəbəkədə retry beləliklə **retry-safe**dir.
- Zəif şəbəkə UX-i: mutation göndərilənə qədər düymə disable + spinner; uğursuzluqda dəyişiklik itmir — form state qalır, retry mümkündür ([[srs/09-non-functional]] §6.3).

### 6.4.2 Sənəd № offline altında — ⏳ owner (Q10 qrupu)

Architect təklifi ([[srs/10-persistence-api]] §7; [[srs/08-integrity-audit]] §6 və [[srs/05-field-work]] ⏳ ilə **eyni registr maddəsi**):

- Client offline/gecikmə halında **müvəqqəti nömrə** göstərir (məs. `Sİ-TMP-…`); server sync-də **final ardıcıl №** verir — per-org, per-seriya sequence, insert transaction-ı daxilində. Seriya ailəsi **9-dur: Sİ- MA- GS- MS- SR- KS- ÖD- TR- MW-** (⚡SRS-v2 #31 ✅ owner 2026-07-17; **MW- = aylıq maaş**); **MS- toqquşması HƏLL** — MS- yalnız Məsrəf. **⚡SRS-v3 (owner 2026-09-23):** nömrə 3 rəqəm — `Sİ-001`, 1000-dən sonra `Sİ-1000` (D17); DB-də ASCII seriya kodu (§6 bənd 12, ACIQ D15).
- **İki rol ayrılır:** davam-zənciri / FK bağı **client-UUID üzərindən** qurulur (temp→final keçiddə zəncir qırılmır); sənəd № = **insan-oxunaqlı display istinadı**. Plan-mətn pre-fill-i (məs. *"Davam — Sİ-004 №-li qeydin qalığı"*) offline halda temp № göstərir, sync-də final № ilə yenilənir — display mətnidir, fakt sahəsi deyil, dəyişməzlik matrisi pozulmur.
- **⏳ owner təsdiqi.**

### 6.4.3 Concurrency ilə əlaqə (Q10, istinad)

Offline retry ssenarisi multi-user yarışlarla kəsişir: client-UUID idempotentliyi **eyni istifadəçinin təkrarını** örtür, iki fərqli istifadəçinin eyni status-keçidə paralel cəhdini örtmür. Buna görə status-keçidlər **şərti UPDATE** ilə icra olunur (0 sətir → `409 STALE_UPDATE`), editable entity-lərdə **optimistic locking** — tam qayda [[srs/10-persistence-api]] §8-də (architect təklifi, ~~⏳ Q10 owner təsdiqi~~ → **⚡SRS-v3 ✅** optimistic lock + 409 kodda olduğu kimi rəsmiləşdi — owner 2026-09-23 §6 bənd 12, C5).

---

## 6.5 Əhatə xarici — şüurlu deferred siyahısı

Aşağıdakılar **unudulmuş deyil** — hər biri mənbə qərarı ilə şüurlu şəkildə təxirə salınıb və ya scope-dan çıxarılıb. Hər sətirdə MVP-də nə (varsa) seam kimi qaldığı göstərilir.

| # | Sahə | MVP statusu | Seam / qeyd | Mənbə |
|---|---|---|---|---|
| 1 | **Xəritə UI** (poliqon çək → avto sahə, tap/mərkəzlə, redaktə/sil, standart↔peyk toggle, exclusion zone, documented vs measured cross-check) | Deferred | Spatial substruktur **indi** schema-dadır: `geometry(...,4326)` sütunlar, MULTIPOLYGON, GiST index, GeoJSON API sərhədi — retrofit qadağası | [[decisions/0010-spatial-postgis]]; [[srs/10-persistence-api]] §5.1 |
| 2 | **KML / Shapefile / PLT import-export** | Post-MVP epic | — | [[decisions/0010-spatial-postgis]] |
| 3 | **GPS-walk / mobil ölçmə** | Post-MVP epic | — | [[decisions/0010-spatial-postgis]] |
| 4 | **Kontur versiyalama** (`parcel_contours`) | Qurulmur, bloklanmır | Tək dəyişkən polygon sütunu bişirilmir — versiyalama üçün yer saxlanılıb | [[decisions/0010-spatial-postgis]] |
| 5 | **NDVI / peyk monitorinq** | Ayrıca raster epic (Sentinel-2 ingestion) | Tile toggle DEYİL — xəritə UI ilə qarışdırılmır | [[decisions/0010-spatial-postgis]] |
| 6 | **distance-to-farm · typed non-crop line/point kataloqu · WYSIWYG PNG export** | Post-MVP | — | [[decisions/0010-spatial-postgis]] |
| 7 | **Multi-currency** | Yox — tək valyuta ₼ (AZN) | `currency` kodu hər event-də onsuz da saxlanılır; ikinci valyuta yarananda yalnız conversion maşını əlavə olunur | [[decisions/0009-finance-cost-model]] Revisit; [[srs/09-non-functional]] §3.1 |
| 8 | **Double-entry / hesablar planı / in-app ƏDV** | Rədd (MVP) | Mühasib 1C/Odoo işlədir (§6.2); ƏDV gələndə event-ə nullable tax bloku | [[decisions/0009-finance-cost-model]] |
| 9 | **Bank API · POS / ödəniş provayderi · xarici mesajlaşma (WhatsApp/SMS/push/e-poçt çatdırılması)** | Scope-da YOXDUR | **⚡SRS-v3:** bildiriş e-poçtu yoxdur, amma **tranzaksiya e-poçtu** (dəvət/parol bərpası) VAR — BullMQ ilə, sorğudan kənarda ([[decisions/0013-redis-cache-queue]]; D32 owner 2026-09-23). **Dəqiqləşdirmə (⚡SRS-v2 #25):** bildiriş MVP-də VAR, amma **in-app**dır — Xəbərdarlıqlar modulu (kateqoriyalı alert mərkəzi: gecikmiş borc, maya-natamam, satış>yığım, norma-altı, doza, PHI, baxım, min-stok `minQ`, icarə bitmə) + header bell. Əhatə xarici olan yalnız xarici çatdırılma kanallarıdır; ehtiyac yaranarsa yeni ADR | ⚡#25 ([[syntheses/demo-vs-srs-2026-07-16]] №25); mənbə korpusunda xarici kanal tələbi yoxdur |
| 10 | ~~**RLS (row-level security)**~~ | ~~Deferred~~ → **⚡SRS-v3: SİYAHIDAN ÇIXIB — Faz 0-dan MƏCBURİ** (owner 2026-08-11) | ~~Seam hazır: non-superuser DB rolu + `SET LOCAL app.current_org`; MVP müdafiəsi = TenantContext choke-point + `org_id NOT NULL`~~ → hər tenant cədvəli öz migration-ında RLS policy ilə; kontekst sorğu-başına transaction + `SET LOCAL` ([[decisions/0014-tenant-context-propagation]]); choke-point + `org_id NOT NULL` ikinci qat kimi qalır | [[decisions/0012-rls-faz0]] (supersede: [[decisions/0008-multi-tenancy-org-scoping]]); [[srs/10-persistence-api]] §3 |
| 11 | **Sezon kilidi** (bağlı mövsümə retro düzəliş qadağası) | ~~Deferred — retro riski qəbul edilib~~ → **⚡SRS-v3: MVP-dədir (iki ayrı ox)** | ~~MVP kompensasiyaları VAR: season-close snapshot (owner hesabata baxandan sonra rəqəm donur — ADR-0009)~~ → **⚡SRS-v3:** (a) **dövr kilidi R-52** — `cfgLockDate`, yalnız Sahib, pula təsir edən hər yazını (yeni qeyd, tarix dəyişimi hər iki uc, ləğv/void, bağlı dövr tarixli işin tamamlanması) server-də rədd edir (prototip 28.08, owner: «v2-ni gözləmə»); (b) **sezon bağlama qapısı, snapshot YOX** — `(bağ, məhsul)` sezonu Sahib əl ilə bağlayır, bağlı sezona gec qeyd = amber + məcburi səbəb, səbəbsiz → 422 (R-07f); yenidən açma Sahib + səbəb + audit (prototip 22.09, R-07a…R-07f). Kilid = pul dövrü, sezon = maya dövrü — ayrı oxlardır. Retro hard-cap (`HARD_CAP_RETRO`) — hard-cap prototipdə yoxdur, SRS tərəfi kimi qalır ⏳ (delta №20) | owner qərarı 2026-07-04 ([[srs/00-index]]) → **⚡SRS-v3:** `claude_design_logic_view/wiki/Backend Handoff.md` R-52 (28.08), R-07a…R-07f (22–23.09) |
| 12 | ~~Bağlararası fiziki material daşıma~~ | **SİYAHIDAN ÇIXIB — MVP DAXİLİdir** ⚡SRS-v2 #3 | 04.07 LOCK owner tapşırığı ilə (13–14.07, R-34) geri çevrilib: TR-№ seriyası, partiya-FIFO bölgü, qiymət partiya ilə daşınır, avto bağlararası borc (`kind:'anbar'`), ləğv = əks-transfer; `TRANSFER_LOCKED` xəta kodu LƏĞV. Bağlararası **pul** köçürməsi onsuz da scope-da idi. Spesifikasiya → [[texniki-hesabat/03-modullar/3.07-materials]] | ⚡#3 (R-34); [[syntheses/demo-vs-srs-2026-07-16]] №3 |
| 13 | **Stocktake maker-checker / foto sübut** | Deferred | MVP minimumu: aylıq stocktake | owner qərarı 2026-07-04 ([[srs/00-index]]) |
| 14 | **`lease_contracts` entity + kadastr inteqrasiyası** | ⏳ #23 owner | MVP-də tenure = KvartalMeta flat sahələri; ayrıca müqavilə entity-si, il-üzrə fee, skan, AZ kadastr tələbi owner-dən | [[srs/00-index]] #23; [[srs/07-tenure]] |
| 15 | **İcarəyə vermə** (biz landlord — gəlir tərəfi) | Scope-dan kənar | — | [[srs/00-index]] #25 |
| 16 | **Tam offline sync** | MVP deyil | Seam = §6.4 (idempotent + client-UUID) | [[decisions/0011-build-conventions]] §3 |
| 17 | **Report builder** | Yox | İxrac = ekran görünüşü (§6.1.3) | [[srs/09-non-functional]] §5.2 |
| 18 | **Public / 3-cü tərəf API, `/v2`** | Scope-dan kənar | `/v2` yalnız real xarici istehlakçı yarananda; MVP istehlakçısı = öz frontend | [[srs/10-persistence-api]] §9 |
| 19 | **Anbar genişlənmələri** (lot/batch + expiry FEFO, yararsız→təmir axını) | Deferred namizədləri — ⏳ #17/#19 owner | **Min-stok artıq deferred DEYİL** — `minQ` + min-stok siqnalı MVP-dədir (⚡SRS-v2 #25; #18 "deferred namizədi" köhnəlib). Qalan namizədlər owner təsdiqi ilə rəsmiləşir | [[srs/00-index]] #17–#19; ⚡#25 |
| 20 | **Soyuducu saxlama xərci mayada** | Scope-cut (MVP = bağ/əkin) | **Marja disclaimer-i (delta №36):** mənbə maya düsturu "+4 qəp/kq/ay" soyuducu xərcini daxil edirdi; scope-cut nəticəsində **"Sezon sonu (anbarda)" kanalının marjası sistemdə saxlama-xərcsiz (şişik) görünəcək** — hesabat/UI bu kanalda açıq qeyd daşımalıdır. Soyuducu modulu genişlənmə nöqtəsidir. **⚡SRS-v3 (prototip 13–14.08):** N8 **saxlama lotu** `userLots` LT-№ — satışsız soyuducuya göndərilən məhsulun xərcləri gəlirsiz lota yığılır (R-40…R-45), N5 partiya mayası xərci `gsLinks` ilə satışa bağlayır — bu disclaimer-in yenidən baxılması ⏳ | [[syntheses/demo-vs-srs-2026-07-16]] №36 (field-discovery §7.2) |
| 21 | **Qeyri-bağ biznes vahidləri** (soyuducu · çeşidləmə · freezer · yeşik sexi — mənbədə 6 müstəqil vahid, hər birinin öz kassası) | Scope-cut (MVP = 2 bağ) | **Genişlənmə seam-i (delta №37):** xərc-hədəf / kassa modelində gələcək `business_unit` genişlənmə nöqtəsi sənədləşdirilir — enum bişirilmir, yer saxlanılır; org-səviyyə cost-object sualı ✅ həll olunub (owner 2026-07-17, sual 4: «Org» yalnız hesabat aqreqatı, pul obyekti deyil — bax #28); `business_unit` seam-i qalır | [[syntheses/demo-vs-srs-2026-07-16]] №37 (field-discovery §8.1) |
| 22 | **Konsiqnasiya** ("biznes müştəri adından satır") | ⏳ owner (sual 15) | Master promptda var, SRS-də silent gap idi — açıq defer qeydi kimi rəsmiləşdirilir | [[syntheses/demo-vs-srs-2026-07-16]] №38 |
| 23 | **Keyfiyyət dərəcəsi (grade)** — lot çəki + dərəcə, kanal qiymətinə təsir oxu | ⏳ owner (sual 15) | Silent gap idi — post-harvest genişlənmə ilə birgə açıq defer qeydi | [[syntheses/demo-vs-srs-2026-07-16]] №39 |
| 24 | **İşçi maaş-avansı / cərimə (deductions)** | ⏳ owner (sual 15) | Mənbənin öz "açıq sual"ı idi; SRS avansı yalnız kontragent partiyalara verir — işçi tərəfi açıq-sual registrinə qaytarılır | [[syntheses/demo-vs-srs-2026-07-16]] №40 |
| 25 | **Per-kvartal "Field History" timeline** (SoftFarm ADOPT #6) | ⏳ owner (sual 15) | Nə qəbul, nə rədd edilib — MVP/defer qərarı owner-dən | [[syntheses/demo-vs-srs-2026-07-16]] №42 |
| 26 | **Foto əlavəsi** (scouting / tamamlama) | ⏳ owner (sual 15) | Roadmap MVP2-də var idi; SRS-də yalnız stocktake-foto deferred (bax #13) — açıq defer qeydi | [[syntheses/demo-vs-srs-2026-07-16]] №43 |
| 27 | **Fenologiya timeline + t/ha + YoY + "Pik məhsuldarlıq"** | ⏳ owner (sual 15) | Təqdimat skrinşotlarında nümayiş olunub (gözlənti yaradıb) — ya SRS v2-yə salınır, ya açıq deferred | [[syntheses/demo-vs-srs-2026-07-16]] №44 |
| 28 | **Org bank hesabı** | Deferred (✅ owner 2026-07-17, sual 4) | MVP-də yalnız per-bağ kassalar (⚡SRS-v2 #7) — «Org» yalnız hesabat aqreqatıdır («Bütün bağlar» = cəm), pul obyekti deyil; org bank hesabı **bank inteqrasiyası ilə birgə** baxılır (bank API onsuz da scope-da yoxdur — bax #9) | ⚡#7; [[texniki-hesabat/03-modullar/3.09-accounts]] |
| 29 | **Bağlararası xərc bölgü qaydası (faiz/çəki)** | Deferred namizəd — **owner-təklif** | ✅ owner 2026-07-17 (⚡#7): iki bağa ortaq xərcin avto-bölgüsü MVP-də YOXDUR — mövcud yol: xərc bir bağa + kvartal-qrup bölgüsü; faiz/çəki əsaslı bağlararası bölgü qaydası owner-təklif namizədi kimi qeydə alınır | ⚡#7; [[texniki-hesabat/03-modullar/3.08-finance]] q.18 |

---

## ⏳/⚡ Bu bölmədə açıq və supersession maddələri (registr → [[srs/00-index]] · delta → [[syntheses/demo-vs-srs-2026-07-16]])

| Registr / delta | Maddə | Yeri |
|---|---|---|
| **#26 → ⚡SRS-v2 #33** | İxrac formatı HƏLL OLUNUB: CSV (UTF-8 BOM + `;`), 5 hesabat tipi; .xlsx backend-tərəfli mümkün; PDF YOX — #26 registri owner review-da təzələnəcək. Qalan açıq (⏳): dəqiqlik/ISO-tarix/≈-işarə + ixracın audit-izi | §6.1.1–§6.1.3 |
| **#28** | Hosting qərarı (managed vs self-host Postgres) → gündəlik backup + PITR ≥30 gün + health/log/alerting dəsti — **⚡SRS-v3 (owner 2026-09-23 §5):** owner-in öz işidir | §6.3 |
| **Q10 qrupu** | Offline sənəd № strategiyası (client temp → server final sequence; zəncir=client-UUID, №=display) — [[srs/05-field-work]] / [[srs/08-integrity-audit]] §6 / [[srs/10-persistence-api]] §7 ilə eyni maddə; + **⚡#31 MS- toqquşması ✅ HƏLL (owner 2026-07-17)** — aylıq maaş ayrıca **MW-** seriyası, MS- yalnız Məsrəf | §6.4.2 |
| **Q10** | Concurrency siyasəti (optimistic locking + şərti UPDATE status-keçidləri) — əsas yeri [[srs/10-persistence-api]] §8 — **⚡SRS-v3:** optimistic lock + 409 rəsmiləşdi (owner 2026-09-23 §6 bənd 12, C5) | §6.4.3 |
| **#23** | `lease_contracts` entity + AZ kadastr tələbi | §6.5 (#14) |
| **#17/#19** | Anbar genişlənmə namizədlərinin (lot/expiry FEFO, yararsız→təmir) deferred statusunun owner təsdiqi — #18 min-stok siyahıdan çıxıb (⚡#25, MVP-dədir) | §6.5 (#19) |
| **Delta №20** | Retro hard-cap prototipdə yoxdur — SRS tərəfi kimi qalır ⏳ | §6.5 (#11) |
| **Owner sual 4 ✅ (delta №37)** | **HƏLL (2026-07-17):** Org = yalnız hesabat aqreqatı, pul obyekti deyil; org bank deferred — bank inteqrasiyası ilə (#28); bağlararası xərc bölgü qaydası (faiz/çəki) owner-təklif namizədi (#29); `business_unit` genişlənmə seam-i qalır | §6.5 (#21, #28, #29) |
| **Owner sual 15 (delta №38–44)** | Konsiqnasiya · grade · işçi avans/cərimə · Field History · foto · fenologiya — hər biri üçün MVP/defer qərarı | §6.5 (#22–#27) |

### ⚡SRS-v3 göstəricilər (LINT 2026-09-23)

- **İdxal — MVP-1 əhatəsi (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] B4 b):** yalnız **kontragentlər + açılış borcları** və **işçilər**. ~~İcra BullMQ işi kimi ([[decisions/0013-redis-cache-queue]]; HTTP sorğusu daxilində deyil).~~ **✅ LINT 2026-09-26:** MVP-1-də **sinxron HTTP** (§18 Q1 a; JSON limiti 100 KB — tam fayl ~2 s, ölçüldü); BullMQ fon işi fayllar böyüyəndə (ADR-0013 qüvvədədir, app tərəfi hələ yoxdur).
- **Prototip S6 idxalı (29.08, `claude_design_logic_view/wiki/log.md` 29.08·6–8):** 6 reyestr (müştərilər, təchizatçılar, günəmuzd kateqoriyaları, materiallar, sortlar, əməliyyat növləri) + Sahə işləri jurnalı «köhnə qeyd» kimi (pul/anbar zənciri yox); dublikat = yalnız boş sahələri doldurur; baza sətirlərə toxunulmur; kassa/maliyyə idxalı qəsdən YOX (backend fazasına). **7 CSV şablonu** `claude_design_logic_view/import-sablonlar/` (UTF-8 BOM + `;`): `1-techizatcilar` / `2-musteriler` (hər ikisi: Ad; Növ; Telefon; Ünvan; VÖEN; Qeyd) · `3-gunemuzd-kateqoriyalari` · `4-materiallar` · `5-sortlar` · `6-emeliyyat-novleri` · `7-sahe-isleri-jurnali`.
- ~~⚠ **Boşluq ⏳:**~~ **✅ LINT 2026-09-26: bağlandı default-larla** ([[code-sessions/OWNER-QERARLAR]] §18 Q3/Q4, owner təsdiqi gözlənilir — başlıqlar aşağıdakı «✅ Kodda» blokunda). Köhnə mətn: B4-ün tələb etdiyi **işçilər** və **açılış borcları** üçün prototipdə şablon yoxdur (açılış borcu maliyyə idxalıdır — prototip onu qəsdən buraxıb); B4 (2026-09-23) prototipdən (29.08) yenidir → əhatə B4-dür, şablon/format spec-i yazılmalıdır.
- **✅ Kodda — branch `imports` (2026-09-26, [[code-sessions/PLAN-import]]; owner §18 default-ları):** `POST /v1/imports/parties` (`partyType` SUPPLIER · CUSTOMER; prototip şablonu `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`) · `/employees` (`Ad;Soyad;Vəzifə;Maaş ₼;Ödəniş günü;Cins (Kişi/Qadın)`) · `/opening-balances` (`Tərəf;Növ (Təchizatçı/Müştəri);Məbləğ ₼;Tarix;Qeyd` → yeni cədvəl `party_opening_balances`, tərəf başına bir, istiqamət `PAYABLE`/`RECEIVABLE`). Body `{farmId, csv, dryRun?}`; hamısı ya heç biri (422 `IM-rows`, bütün xətalı sətirlər) · `IM-format` (başlıq/xana sayı) · RBAC: kontragent/işçi = kataloq CREATE, açılış borcu = maliyyə CREATE.
  **Spec-dən sapmalar (sinxron LINT-ə):** icra **sinxron HTTP** (sətir 172 «BullMQ, HTTP daxilində deyil» — §18 Q1 a; ölçü həddi Express JSON limiti 100 KB, artığı 400 — §19) · dublikat **ötürülür, doldurulmur** (prototip: boş sahələri doldurur — §18 Q2 a) · BOM istəyə bağlıdır · işçi və açılış borcu şablonları prototipdə yoxdur — §18 Q3/Q4 default-ları (sətir 174 boşluğu bununla bağlanır, owner təsdiqi gözlənilir).
  **Hələ yoxdur:** prototipin digər 5 şablonu (günəmuzd kateqoriyaları, materiallar, sortlar, əməliyyat növləri, sahə işləri jurnalı — B4 əhatəsindən kənar) · açılış borcunun siyahısı/ləğvi və balansda istifadəsi (MVP-2 hesablaşmalar — §20) · fayl yükləmə və fon işi.
- **Reyestr CSV ixracı** 6 tab (prototip 30–31.08; sahib 03.09 canlı işlədib) — §6.1.2.
- **Dövr kilidi R-52** və **sezon bağlama qapısı** (snapshot yox) — §6.5 #11.
- **Hostinq/backup/deploy** — owner-in öz işidir (2026-09-23 §5) — §6.3.

> Refit v2 (arbitraj): dəyişən maddələr: §6.1.1–§6.1.2 ixrac formatı ⏳#26 → ⚡SRS-v2 #33 (CSV UTF-8 BOM + `;`, 5 hesabat tipi, .xlsx backend-tərəfli, PDF yox; köhnə 6-tipli drawer siyahısı köhnəlmiş sübut kimi işarələndi); intro + §6.5 #9 bildiriş dəqiqləşməsi (⚡#25: in-app Xəbərdarlıqlar + bell MVP-dədir, yalnız xarici kanallar əhatə xaricidir); §6.5 #12 bağlararası material transferi əhatə-xarici siyahıdan ÇIXARILDI (⚡#3, R-34 daxili funksiya; `TRANSFER_LOCKED` ləğv); §6.5 #19-dan min-stok çıxarıldı (⚡#25); §6.5 #11 retro hard-cap ⏳ qeydi (delta №20); §6.4.2 sənəd seriyası 8-ə yeniləndi (⚡#31); §6.1 RBAC istinadı 6 rol × 11 modula (⚡#2); YENİ sətirlər §6.5 #20–#27: soyuducu marja disclaimer-i (№36), business_unit seam (№37 ⏳ sual 4), konsiqnasiya/grade/işçi avans-cərimə/Field History/foto/fenologiya defer-ləri (№38–44 ⏳ sual 15). Dəyişməyən: §6.2 mühasibat seam-i, §6.3 hosting/backup/monitorinq, §6.4.1/§6.4.3, §6.5 #1–#8, #10, #13–#18.

> Refit (2026-07-17): **Owner cavabları 2026-07-17 tətbiq olundu (№7)** — §6.5-ə YENİ deferred sətirlər: **#28 org bank hesabı (bank inteqrasiyası ilə birgə)** və **#29 bağlararası xərc bölgü qaydası (faiz/çəki) — owner-təklif namizədi**; #21 və alt cədvəldə sual 4 ⏳ → ✅ bağlandı.

> Refit (2026-07-17): **3 default qərarı tətbiq olundu (2026-07-17)** — Q-A: seriya ailəsi **9 = 8 + MW- (aylıq maaş)**, MS- toqquşması ✅ həll (§6.4.2, açıq-maddələr Q10 sətri).
