---
title: "agri FMS — Texniki Layihə Hesabatı — 5. Təhlükəsizlik və Uyğunluq"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, security, integrity, audit, compliance]
---

# 5. Təhlükəsizlik və Uyğunluq

> Mənbə: [[srs/08-integrity-audit]] · [[srs/09-non-functional]] §4, §7–8 · [[srs/02-roles-rbac]] · [[srs/10-persistence-api]] · [[decisions/0011-build-conventions]] §2 · [[decisions/0008-multi-tenancy-org-scoping]] · [[decisions/0007-backend-stack]] · prototip wiki (Backend Handoff §6 · R-24 · R-26 · R-33) · [[syntheses/demo-vs-srs-2026-07-16]] №3, №5–6, №11–12, №30–33 · **⚡SRS-v3:** [[decisions/0012-rls-faz0]] · [[decisions/0013-redis-cache-queue]] · [[decisions/0014-tenant-context-propagation]] · [[decisions/0015-authorization-principal-per-request]] · [[decisions/0016-platform-admin]] · [[CONVENTIONS]] · [[code-sessions/OWNER-QERARLAR]] (owner cavabları 2026-09-23)

Bu bölmə sistemin təhlükəsizlik modelini altı qatda təyin edir: kimlik (5.1), data bütövlüyü (5.2), tətbiq qatı (5.3), infrastruktur (5.4), audit (5.5) və uyğunluq çərçivəsi (5.6). Prinsip: prototipdə "göstərilir amma tətbiq olunmur" olan hər şey (fake client-side auth, RBAC matrisi) real sistemdə **server-side enforce** olunur ([[srs/10-persistence-api]] §2); heç bir təhlükəsizlik qaydası client-ə həvalə edilmir.

---

## 5.1 Kimlik doğrulama və sessiya

### 5.1.1 Kilidli qərarlar

- **Auth mexanizmi: JWT + bcrypt** ([[decisions/0007-backend-stack]] — kilidli). `auth` Nest modulu login/refresh axınını daşıyır; parol heç vaxt plain-text saxlanmır, yalnız bcrypt hash.
- **Actor identifikasiyası yalnız JWT-dən.** Heç bir API sorğusunda `actor` sahəsi yoxdur və mövcud ola bilməz — actor server tərəfində token claim-dən çıxarılır, üstündən yazıla bilməz ([[srs/02-roles-rbac]]; [[srs/08-integrity-audit]] §3). **⚡SRS-v3:** aktor növü `USER · SYSTEM · PLATFORM` — superadmin (platforma admini, ayrıca `platform_admins` cədvəli, ayrıca token auditoriyası/açarı) müştəri org-unda yaza bilər və hər yazısı həmin org-un jurnalına `PLATFORM` aktoru ilə düşür ([[decisions/0016-platform-admin]] §6; owner 2026-09-23 P4 b).
- **`org_id` yalnız JWT claim-dən** — heç vaxt client parametri deyil ([[decisions/0008-multi-tenancy-org-scoping]]). Tenant kimliyi login anında token-a bağlanır; sonrakı hər sorğu bu claim üzərindən scope-lanır (bax 5.3.4). **⚡SRS-v3 ([[decisions/0015-authorization-principal-per-request]], 2026-08-18):** principal (rol · aktiv · bağ-scope) **hər sorğuda DB-dən** oxunur — deaktiv/rol/scope dəyişikliyi növbəti sorğuda qüvvəyə minir; JWT rol claim-i authorization-da işlədilmir.
- **Failed-login lockout: 5 uğursuz cəhd → 15 dəqiqə müvəqqəti hesab kilidi** (owner qərarı, 2026-07-04 — [[srs/02-roles-rbac]] "Təsdiqləndi" siyahısı). Opsional email xəbərdarlığı təklif statusundadır (⏳ #2).
- **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]]):** login limiti IP-yə əlavə olaraq **hesab üzrə** də sayılır (§6 bənd 10); dayandırılmış təşkilatın (`organizations.status` = `SUSPENDED`) istifadəçiləri girə bilmir, data qalır (D14 a); superadmin üçün **2FA YOX** (P2 c) — ⚠ P2 c + P4 b birlikdə «bir parol bütün müştərilərin datasını dəyişə bilir» riskini verir, ✅ Dəq 4 (2026-09-24): risk bilərəkdən qəbul edilib — superadmin yaza bilər, yazılar org audit-inə `PLATFORM` aktoru ilə (OWNER-QERARLAR §8).

### 5.1.2 Təklif statusunda dəyərlər (⏳ registr #2)

Aşağıdakı dəyərlər [[srs/02-roles-rbac]] "Təhlükəsizlik siyasəti" blokunda **təklif** kimi verilib və owner təsdiqi gözləyir; təsdiqlənmiş yeganə dəyər yuxarıdakı lockout 5/15-dir. **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] F2/C1a/C1b/P7/D32):** dəyərlər təsdiqləndi — «Status» sütunundakı ⚡ qeydlərinə bax:

| Parametr | Təklif olunan dəyər | Status |
|---|---|---|
| JWT access token müddəti | ~60 dəq | ~~⏳ #2~~ **⚡SRS-v3 ✅ 1 saat** (F2 c: logout/parol reset-dən sonra ≤1 saat işləməsi = qəbul edilmiş risk) |
| Refresh token müddəti | ~14–30 gün (remember-me) | ~~⏳ #2~~ **⚡SRS-v3 ✅** sessiya/refresh **3 gün, mütləq** (sürüşən deyil — F1); «məni xatırla» **30 gün, mütləq** (C1b) |
| Idle timeout | ~8 saat (iş günü) | ~~⏳ #2~~ **⚡SRS-v3 ✅ 8 saat** (C1b) |
| Parol siyasəti | min 8 simvol, ≥1 hərf + ≥1 rəqəm | **⚡SRS-v3:** min 8 ✅ (C1a c); parol qaydası ✅ Dəq 3 (2026-09-24): hərf/rəqəm məcburiyyəti yoxdur, sızmış parol siyahısı yoxdur, min 8 (§6 bənd 2); bcrypt 72-bayt həddi (F3) — sadə həll, main sessiya seçir ⏳ |
| Parol reset | email ilə (prototipdə flow var) | **⚡SRS-v3 ✅** reset linki **1 saat** (C1b); məktub sorğudan kənarda (D32, §6 bənd 9); yeni/istifadə olunan link istifadəçinin qalan linklərini ləğv edir, link vəziyyəti backend enum/const-u, mesaj frontend-də (P7) |
| Dəvət linki | — | **⚡SRS-v3 ✅ 72 saat** (C1b; əvvəl 7 gün) |
| Auth endpoint rate-limiting | IP-əsaslı throttle: `login`, `refresh`, parol-reset (Nest throttler) | **⚡SRS-v3:** `429 RATE_LIMITED` ([[CONVENTIONS]] K-10, 2026-08-17) · + hesab üzrə login limiti (§6 bənd 10) · Redis düşəndə yaddaşdakı ehtiyat sayğac + xəbərdarlıq (C2, §6 bənd 8) · proxy arxasında `trust proxy` (F5) hostinq seçiləndən sonra |

- Rate-limiting-in əsaslandırması ([[srs/10-persistence-api]] §4): hesab-səviyyə lockout (5/15) yalnız **hesabı** qoruyur, endpoint-i yox — IP-əsaslı throttle brute-force səthini bağlayır. Qalan API üçün ümumi throttle açıq deferral-dır (tək-org daxili istehlakçı).
- Mənbələrdə təyin olunmayan digər auth detalları (~~bcrypt cost faktoru~~ → **12 ✅** (owner 2026-09-23 C1b, [[code-sessions/OWNER-QERARLAR]]), ~~JWT imza alqoritmi~~ → **HS256, imzada və yoxlamada bağlı** (review A-10, 2026-10-01, `JWT_MODULE_OPTIONS`; üç sirr fərqli olmalıdır, şablon sirləri rədd olunur — H6), ~~reset-token müddəti~~ → **⚡SRS-v3: 1 saat ✅**, owner 2026-09-23 C1b) #2 paketində owner ilə dəqiqləşdirilir — bu hesabat dəyər uydurmur (⏳ #2).

### 5.1.3 Token daşınması

Bütün trafik HTTPS/TLS üzərindən; cookie/token secure atributlarla ötürülür ([[srs/09-non-functional]] §4.3). Deployment-səviyyə TLS detalı hosting qərarına bağlıdır (bax 5.4, ⏳ #28). **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5):** hostinq/deploy owner-in öz işidir.

---

## 5.2 Data bütövlüyü

Data bütövlüyü bu sistemdə əlavə funksiya deyil, memarlıq təməlidir: maliyyə **append-only event-spine** üzərində qurulub, silmə yoxdur, hər düzəliş iz qoyur. Qaydalar [[srs/08-integrity-audit]]-də kanonikdir; burada icra-yönümlü xülasəsi verilir.

### 5.2.1 Status lifecycle — kanonik enum

Kanonik keçid zənciri: **`qaralama → təsdiqlənmiş → ləğv/void | arxiv`** ([[srs/08-integrity-audit]] §1). **⚡SRS-v3:** DB dəyərləri ingilis kodlarıdır — `DRAFT · CONFIRMED · VOID · ARCHIVED`; azərbaycanca adlar yalnız göstərimdir ([[CONVENTIONS]] K-14.5, owner 2026-08-11; bütün statik DB/kod adları ingiliscə — owner 2026-09-23 D16).

- Hesablamalara **yalnız `təsdiqlənmiş`** status sayılır.
- Silinmə semantikası — **R-33 ⚡SRS-v2 #30 ✅ (owner 2026-07-17) — üç qatlı:** (a) **maliyyə/fakt qeydləri HEÇ VAXT silinmir** — yalnız "Ləğv et" (üstüxətli qalır, cəmdən çıxır); (b) **base seed qeydləri** yalnız deaktiv olunur (silinmir); (c) yalnız **user kataloq əlavələri silinə bilər** — təsdiq modalı + silinməzdən əvvəl auditə sahə-sahə surət + orfan təmizliyi ilə. **Rekonsiliasiya ✅ (sual 12 bağlandı):** no-hard-delete ADR bəndi ([[decisions/0011-build-conventions]] §2) **İZ səviyyəsində** qorunur — audit surəti bərpaya yetərlidir, storage səviyyəsində yox; **backend icrası = soft-delete (`deleted_at`) + eyni audit surəti** (fiziki silmə yox).
- **`ləğv/void`** = qeyd etibarsızdır; təsiri derived qatda **geri açılır** (bax 5.2.5).
- **`arxiv`** = qeyd qüvvədən düşür, amma **tarixi təsiri qalır** — köhnəlmiş struktur qeydlər üçün. Ləğv-vs-arxiv sərhədinin dəqiq bölgüsü ⏳ #32.

Entity siniflərinin lifecycle alt-dəstləri:

| Entity sinfi | Lifecycle alt-dəsti |
|---|---|
| Financial event spine (IN/OUT, adjustment, avans, equity, settlement) | tam dəst: qaralama · təsdiqlənmiş · ləğv/void · arxiv |
| Əmək-eventi | qaralama ("veriləcək") → təsdiqlənmiş ("verildi"); Tamamlada "verildi/veriləcək" seçimi VAR (Operator üçün gizli → avto-"veriləcək", R-21/R-26); "Əmək təsdiqi" queue YOX — "veriləcək" borclar Verəcəklər siyahısında hədəfli "Ödə" ilə bağlanır ⚡SRS-v2 #8 |
| Sahə işi qeydi | gözləyir → tamamlandı · ləğv — "yarımçıq" avto-statusu ləğv olunub ⚡SRS-v2 #6; tamamlandıqdan sonra dəyişməz |
| Struktur qeydlər (Kvartal, Əkmə, KvartalMeta, Reyestr lüğətləri, İşçi) | aktiv · ləğv/arxiv — qaralama yoxdur; base seed → yalnız deaktiv; user əlavəsi → silinmə (təsdiq modalı + auditə sahə-sahə surət + orfan təmizliyi; **backend: soft-delete `deleted_at`**; kvartal/əkmə = tombstone) ⚡SRS-v2 #30 ✅ owner 2026-07-17 |
| Audit entry | statussuz, append-only — heç bir keçid yoxdur |

Mövsüm `status`-u (planlaşdırılıb/davam edir/tamamlandı) və material `state`-i (sahədə/anbarda/yararsız) **lifecycle deyil** — domain-status, lifecycle oxu ilə ortoqonaldır ([[srs/08-integrity-audit]] §1.1).

**DRAFT qaydası:** yalnız `qaralama` statuslu sətir yerində (in-place) redaktə oluna bilər. `təsdiqlənmiş`-dən sonra hər düzəliş = **köhnə sətir void + yeni sətir** ([[srs/08-integrity-audit]] §1.2).

### 5.2.2 Dəyişməzlik matrisi

**HEÇ VAXT dəyişmir (append-only fakt):**

| Qeyd | Qayda | Mənbə |
|---|---|---|
| Sahə-işi faktı | tamamlanandan sonra redaktə yoxdur; düzəliş = davam zənciri / yeni sətir ("yarımçıq" statusu ləğv olunub ⚡SRS-v2 #6) | [[srs/05-field-work]] §1 |
| Financial event sətirləri | təsdiqlənmişdən sonra dəyişməz | [[srs/04-finance-maya]] §3 |
| Stok ledger hərəkətləri | ayrıca append-only ledger | [[srs/06-materials-inventory]] |
| Audit entries | append-only, heç bir rol dəyişə bilməz | [[srs/02-roles-rbac]] |
| Tarixi jurnal adları | kvartal re-index-də köhnə qeydlər tarixi adı saxlayır | [[srs/01-domain-model]] §1 |
| Sənəd №-ləri | final № verildikdən sonra dəyişməz; void olunmuş qeydin nömrəsi yenidən istifadə edilmir; **9 seriya**: Sİ- MA- GS- MS- SR- KS- ÖD- TR- MW- (per-org per-seriya sequence) ⚡SRS-v2 #31 ✅ owner 2026-07-17 (MW- = aylıq maaş); **⚡SRS-v3 (owner 2026-09-23 §6 bənd 12 + D17):** DB-də ASCII seriya kodu, prefiks göstərim xəritəsidir (ACIQ D15); nömrə 3 rəqəm (`Sİ-001` → `Sİ-1000`) | [[srs/08-integrity-audit]] §6 |

**Editable + məcburi audit (field-level diff ilə):** Kvartal geometriyası (impact analysis ilə) · Əkmə (mövsümlər və creator qorunur) · KvartalMeta/tenure · Reyestr lüğətləri · Mövsüm `plan`/`note` (`actual(kq)` əllə yazılmır — yığım faktından read-through) · İstifadəçi rol/scope/status ([[srs/08-integrity-audit]] §2).

**Silinə bilən (yalnız user əlavələri — R-33 ⚡SRS-v2 #30 ✅ owner 2026-07-17):** Reyestr lüğətlərində və struktur qeydlərdə user-yaradılmış sətirlər silinə bilər — silinməzdən əvvəl auditə **sahə-sahə surət** yazılır, orfan istinadlar təmizlənir; base seed sətirlər üçün yalnız deaktiv. **Sərhəd ✅ (sual 12 bağlandı):** no-hard-delete İZ səviyyəsində qorunur (audit surəti bərpaya yetərli); backend icrası = **soft-delete (`deleted_at`) + eyni audit surəti** — fiziki silmə yox.

### 5.2.3 DB-trigger immutability guard

İki qat aydın bölünür ([[decisions/0011-build-conventions]] §2; [[srs/08-integrity-audit]] §4):

- **DB qatı** — yalnız **immutability guard**: qeyri-qanuni UPDATE/DELETE-də trigger RAISE edir; **status-guarded**-dır (qaralama redaktəsi keçir, təsdiqlənmiş bloklanır); no-hard-delete — istisna: R-33 user-əlavəsi silinməsi (⚡SRS-v2 #30 ✅ owner 2026-07-17): **fiziki DELETE YOXDUR — icazəli yol yalnız soft-delete (`deleted_at`) yazısı + eyni audit surətidir**; guard fiziki DELETE-i bloklamaqda davam edir (no-hard-delete İZ səviyyəsində qorunur — audit surəti bərpaya yetərli; sual 12 bağlandı). Trigger **business-rule daşımır**.
- **App qatı** — qalan hər şey: RBAC + bağ-scope enforce, status-keçid avtorizasiyası, impact analysis, conflict guard, hard-cap yoxlamaları, audit diff-in qurulması, idempotent write path.
- **Hesablama qatı** — bütün maliyyə aqreqasiyası (cost-allocation, maya, cash-position, rentabellik) versiyalı **Postgres VIEW/SQL function**-larda + **numeric golden-value testlər**, TypeORM QueryBuilder-də YOX ([[decisions/0011-build-conventions]] §1). Views **org-scoped**-dur. Qeyri-maliyyə derived dəyərlərin eyni VIEW yanaşması ilə örtülməsi architect təklifidir (⏳ #32); golden-test mandatı onlara ADR üzrə şamil deyil.

### 5.2.4 Derived-balans prinsipi

**Heç bir balans sütunda saxlanmır** — hamısı qeydlərdən read-time VIEW-larla çıxarılır ([[srs/08-integrity-audit]] §5). Tam siyahı:

| Derived dəyər | Mənbə |
|---|---|
| Kassa balansı — **yalnız per-bağ kassalar**: org bank hesabı yoxdur, Nağd və Köçürmə eyni bağ kassasına ⚡SRS-v2 #7 (org cost-object ✅ owner 2026-07-17, sual 4: «Org» yalnız hesabat aqreqatı, pul obyekti deyil; org bank deferred — bank inteqrasiyası ilə); günlük balans seriyası (retro hard-cap bazası — hard-cap SRS tərəfi kimi qalır, prototipdə yoxdur ⏳ delta №20) | [[srs/04-finance-maya]] §3–4 |
| Dashboard hero kartları + siqnal çipləri ("Əldə olan pul", "Olacaq pul" daxil) ⚡SRS-v2 #48 | [[srs/04-finance-maya]] §4 |
| Anbar stok qty (material × bağ × state); dəyərləmə **partiya-səviyyəli uçot (spesifik identifikasiya), seçim defaultu FIFO** (WAC deyil) ⚡SRS-v2 #4 ✅ owner 2026-07-17 — qiymətsiz partiya → "maya NATAMAM" amber siqnalı + toplu retro-qiymət (pul-hərəkətsiz); ADR-0009 revize mətni sabitləndi | [[srs/06-materials-inventory]] §1, §5 |
| Nisyə / alacaq / verəcək açıq qalıqları (sətir-əsaslı, FIFO, aging bucket-lər) — (party,bağ)-scoped; bağlararası cüt-cüt **interNet**, konsolidə net-0 invariantı ⚡SRS-v2 #14 | [[srs/04-finance-maya]] §5 |
| Sahibkar hesabı netləşməsi | [[srs/04-finance-maya]] §6 |
| Maya (per-sort, iki səviyyə); pre-harvest maya GÖSTƏRİLMİR — fakt yoxdursa BOŞ, "planlanan yield ilə ≈" ləğv ⚡SRS-v2 #21 | [[srs/04-finance-maya]] §2 |
| Kvartal area (ha), ağac sayı, əkilən uzunluq | [[srs/01-domain-model]] §1–2 |
| Canlı ağac sayı = qeyd − itki | [[srs/05-field-work]] §7 |
| Seksiya-split `rowSorts` (read-time) | [[srs/01-domain-model]] §2 |
| Mövsüm `actual(kq)` (yığım faktından read-through) | [[srs/03-modules]] №3 |
| Aylıq 4 saldo hesabatı | [[srs/04-finance-maya]] §7 |

Nəticə: **ləğv heç bir saxlanmış rəqəmi "düzəltmir"** — status dəyişir, VIEW-lar avtomatik yeni nəticəni verir.

### 5.2.5 Void kaskad semantikası

Void silmir və kompensasiya-qeyd yazmır — statusu dəyişir, təsir derived qatda geri açılır ([[srs/08-integrity-audit]] §8):

- **Kassa event void** → per-bağ/bank derived balansı yenidən hesablanır; məxaric void-u pulu "qaytarır".
- **Nisyə satış sətri void** → müştəri açıq qalığı azalır; **settlement void** → FIFO bölüşdürməsi yenidən hesablanır (bağ-scoped).
- **Material sərf void** → stok derived olaraq "anbarda"ya qayıdır; **intake void** → stok azalır — dəyərləmə partiya-səviyyəli olduğundan WAC yenidən-hesablanması yoxdur ⚡SRS-v2 #4. **Anbarlararası transfer "ləğvi"** void deyil — **əks-transfer** yaradılır ⚡SRS-v2 #3.
- **`cost_allocations`-lı event void** → bağlı allocation-lar etibarsız → maya avtomatik yenidən (`sum(allocated) ≤ event` invariantı qorunur).
- **Sahə-işi ləğvi** (yalnız Menecer/Sahib) → qeyd jurnalada dimmed görünür.

**Ödənişli qeydin ləğv sırası — R-24 (Xero pattern) ⚡SRS-v2 #12:** qeydə bağlı ödəniş (ÖD) varsa, **əvvəl ödəniş(lər) ləğv olunur, sonra qeyd** — əks sıra cəhdi → **423 LOCKED**. ÖD-№ təkrarsız; ödəniş tarixi ≥ borc tarixi. Bu, §08 §8 kaskad-guard sualının ödəniş tərəfini cavablandırır.

**Qalan kaskad guard-lar — architect təklifi, ⏳ #32 (mənbədə açıq yazılmayıb):** sahə-işi ləğvi ona bağlı hələ-qaralama ("veriləcək") əmək-eventini avtomatik etibarsızlaşdırır; **təsdiqlənmiş** ("verildi") əmək-eventi isə avtomatik void olunmur — kassa çıxışıdır, ayrıca maliyyə-rol void-u tələb edir; IN-event void-u keçmiş günlük balansları mənfiyə salırsa retro hard-cap void-a da simmetrik tətbiq olunur (blok + rədd jurnalı); artıq sərf olunmuş intake-in void-u stoku mənfiyə salırsa blok.

Hər void üçün **`reason` məcburidir** (bax 5.5.3). Paralel təsdiq/void yarışları şərti-UPDATE qaydası ilə bağlanır (bax 5.3.5).

### 5.2.6 Uyğunsuzluq siqnalları

Sistem üç bütövlük-siqnalını daşıyır ([[srs/08-integrity-audit]] §7): **stok uyğunsuzluğu** (aylıq stocktake fərq hesabatı → adjustment/disposal event, məcburi səbəb) · **ghost-stok siqnalı** (retrospektiv əkin qeydi stoka toxunmur — jurnalada fərqləndirici işarə) · **kassa sayım fərqi** (fiziki vs derived → avtomatik adjustment event, mayaya girmir, yalnız Sahib/Mühasib). Köhnə `used + returned + wasted = taken` invariantı A3 modelində aktual deyil — səhər götür/qaytar dövrəsi ləğv olunub, sərf Tamamlada **birbaşa anbardan**, tamamlama anında stokdan düşür ⚡SRS-v2 #5. Genişlənmiş siqnal kataloqu (maya-natamam, satış>yığım, norma-altı, doza, PHI, min-stok və s.) Xəbərdarlıqlar modulundadır ⚡SRS-v2 #25 (bax [[texniki-hesabat/03-modullar/3.13-alerts]]).

---

## 5.3 Tətbiq təhlükəsizliyi

### 5.3.1 Input validasiyası

Hər mutasiya DTO qatından keçir (`controller → service → repository → dto → types → mapper` — [[decisions/0011-build-conventions]] §5); validasiya sinifləri ([[srs/10-persistence-api]] §4):

| Sinif | Qayda |
|---|---|
| required | məcburi sahələr boş ola bilməz |
| positive | məbləğ/miqdar > 0 (pul bigint qəpik, float qadağan) |
| valid date | tarix sahələri düzgün format; `business_date` `created_at`/`updated_at`-dan ayrıdır |
| valid status transition | keçid kanonik lifecycle-a uyğundur (5.2.1); icazəsiz keçid rədd |
| permission + scope | RBAC ([[srs/02-roles-rbac]]) + org/bağ scope (5.3.4) |

Rədd cavabı həmişə vahid error zərfi ilə qaytarılır (5.3.2); server-side invariant rəddləri bloklanmış-cəhd jurnalına düşür (5.5.4).

### 5.3.2 Error zərfi və sabit error kodları

- Bütün cavablar `/v1` prefiksi altında vahid zərfdədir: uğur `{data, meta}`, xəta `{error: {code, message, details, request_id}}` (**⚡SRS-v3:** sahə `requestId` camelCase — [[CONVENTIONS]] K-10, owner 2026-08-16) — Nest global interceptor + exception filter ([[decisions/0011-build-conventions]] §5; [[srs/10-persistence-api]] §4). `request_id` hər cavabda — strukturlu log ilə korrelyasiya (bax 5.4.4).
- **Birləşmiş error-kod sxemi (~~⏳ delta №32~~ → **⚡SRS-v3 ✅ bağlandı — [[CONVENTIONS]] K-10, owner 2026-08-16**; kanonik registr [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.2):** HTTP status + `{error: {code, rule?}}` — SRS-in simvolik kodları saxlanılır, üstünə prototip Handoff §6 sxemi gəlir. `TRANSFER_LOCKED` siyahıdan ÇIXARILIB — anbarlararası transfer artıq rəsmi funksiyadır (R-34 ⚡SRS-v2 #3). Siyahı (bloklanmış-cəhd jurnalı ilə 1:1):

| Kod | Rədd səbəbi |
|---|---|
| `STALE_UPDATE` | optimistic-lock / şərti status-keçid uyğunsuzluğu (409) |
| ~~`HARD_CAP_CASH`~~ | ~~kassa/hesab mənfi balans hard-cap rəddi~~ → **⚡SRS-v3 (owner 2026-08-16, [[CONVENTIONS]] K-10):** ad ləğv edildi — tək kod `OVERDRAFT` |
| `HARD_CAP_RETRO` | retro qeyd günlük balansı mənfiyə salır |
| `STOCK_INSUFFICIENT` | mənfi-stok / ting çatışmazlığı |
| `OVERLAP_CONFLICT` | əkmə conflict-guard rəddi |
| `FORBIDDEN_SCOPE` | RBAC / scope icazə rəddi |
| `OVERDRAFT` (409, Handoff §6) | kassa balansını aşan məxaric cəhdi — ~~`HARD_CAP_CASH` ilə üst-üstə düşür, dedup ⏳ delta №32~~ **⚡SRS-v3 ✅** kassanın mənfiyə düşməsi üçün tək kod (owner 2026-08-16) |
| `LOCKED` (423, Handoff §6) | ödənişli qeydin ödənişdən əvvəl ləğv cəhdi — R-24 Xero pattern ⚡SRS-v2 #12 |
| `RATE_LIMITED` (429) | **⚡SRS-v3 (owner 2026-08-17, [[CONVENTIONS]] K-10):** auth throttle rəddi |
| `LAST_OWNER` (409) | **⚡SRS-v3 (owner 2026-09-23 §6 bənd 4, D20):** son Sahibi endirmə/deaktiv etmə cəhdi |

- Domen-qayda rəddləri üçün **`422 + rule:"R-##"`** formatı (Handoff §6) — `rule` sahəsi pozulan prototip qaydasına istinad edir.

Tam kod kataloqu kod fazasında sabit registry kimi genişlənir; ~~birləşmiş sxem hələ təklif statusundadır (⏳ delta №32; registr #31 API paketi ilə birgə)~~ → **⚡SRS-v3:** registr kodda `ERROR_CODE`-dur və OpenAPI-yə avtomatik düşür ([[CONVENTIONS]] K-10.1); `23503` (FK) xəritəsi hələ açıqdır (K-10).

### 5.3.3 RBAC guard

- **6 statik rol (enum)** ⚡SRS-v2 #2: Sahib · Mühasib · Menecer · **Aqronom** · Operator · Baxış — ayrıca roles-CRUD yoxdur (⚡#35 bağlandı 2026-09-24 — Dəq 5 = a: MVP-1-də kodda default-lar; Sahibin rol icazələrini dəyişməsi (dizayn: Reyestr → «Sistem girişi & Rollar») MVP-1-dən sonra — [[code-sessions/OWNER-QERARLAR]] §8, [[texniki-hesabat/_konvensiya]] ⚡#35 status); icazə matrisi (**6 rol × 11 modul** ⚡SRS-v2 #1–2; yeni-modul xanaları ✅ owner 2026-07-17, qalan ⏳ yalnız Aqronom A8 + aksiya-səviyyə təyinlər) və rol təyinatları bölmə 4-də ([[texniki-hesabat/04-rollar-rbac]]; SRS-in 5×12 matrisi yenidən qurulur).
- Guard **server-side, hər endpoint-də** işləyir. Client-side gizlətmə (düymə render olunmur) yalnız UX-dir, təhlükəsizlik sərhədi deyil ([[srs/09-non-functional]] §4.2).
- Bu bölmə üçün kritik üç qayda: **Menecer maliyyə = yalnız oxu** (**⚡SRS-v3 (owner 2026-09-23 D26④ b):** + Verəcəklərdə **yalnız işçi borclarını** «Ödə» ilə bağlaya bilər); **Operator maliyyə = gizli** (nav-ı da dardır: yalnız Sahə işləri + Anbar ⚡SRS-v2 #2); **Aqronom maliyyə görmür** (owner 07-07: "tövsiyə yazır, maliyyə görmür" ⚡SRS-v2 #2; **⚡SRS-v3 (owner 2026-09-23 D26⑥ default):** Aqronom yalnız Aqronomluq modulunu görür — Sahib sonradan dəyişə bilməlidir, bax ⚡#35 qeydi) — Dashboard maliyyə tiles + dolayı sızma yolları (Reyestr party balans sütunları daxil) field-level masking ilə örtülür (masking bütövlüyü ⏳ #24).
- Status-keçid avtorizasiyası app qatındadır: əmək-eventində Tamamlada "verildi/veriləcək" seçimi **rol-şərtlidir** — Operator üçün gizli → avto-"veriləcək" (R-21/R-26); "veriləcək" borcun bağlanması maliyyə-rol tərəfindən Verəcəklər siyahısında hədəfli "Ödə" ilə ("Əmək təsdiqi" queue YOX) ⚡SRS-v2 #8 (**⚡SRS-v3 D26④ b:** Menecer də — yalnız işçi borcları üçün).

### 5.3.4 Tenant izolyasiyası — ikiqat scope

[[decisions/0008-multi-tenancy-org-scoping]] kilidli:

- **Shared DB + shared schema**; `org_id uuid NOT NULL` **hər tenant-owned cədvəldə** — aggregate root-lar, leaf cədvəllər (trees, seksiyalar, rowSorts) və spatial cədvəllər daxil. Səbəb: maya/rentabellik sorğuları leaf-ə birbaşa dəyir.
- `org_id` **yalnız JWT claim-dən**; **BİR məcburi scoping choke-point**: ~~request-scoped TenantContext~~ → **⚡SRS-v3:** `TenantTransactionService.run(orgId, work)` — sorğu-başına transaction + `SET LOCAL app.current_org`, `orgId` adi arqument, AsyncLocalStorage RƏDD ([[decisions/0014-tenant-context-propagation]], owner 2026-08-16) + base-repository avtomatik `WHERE org_id`. Scoping-siz yol explicit və greppable-dır (`.unsafeAllOrgs()` — yalnız admin/konsolidə hesabatlar).
- **İkinci filter — bağ-scope:** istifadəçiyə təyin olunmuş bağ əhatəsi org_id-dən sonra server-side tətbiq olunur. `activeFarmId` = scope daxilində **UX filtridir** (client-supplied), **security sərhədi DEYİL**. **⚡SRS-v3 (owner 2026-09-23 §6 bənd 5/6):** siyahılarda bağ filtri repository qatında məcburi olur (D27, Həftə 4-dən əvvəl); `farm_id` FK + mövcudluq yoxlaması `land` migration-u ilə (D30).
- **UUID PK** hər yerdə — guessable ID yoxdur; gələcək tenant-split dump təmiz olur.
- ~~**RLS deferred, seam hazır**: app non-superuser rol ilə qoşulur, transaction seam-i `SET LOCAL app.current_org` üçün hazırdır. Tetik: tenant #2 / ilk qeyri-AgroŞəfa credential.~~ → **⚡SRS-v3 (owner 2026-08-11, [[decisions/0012-rls-faz0]]): RLS Faz 0-dan MƏCBURİ** — hər tenant cədvəli öz migration-ında RLS policy ilə yaranır; app rolu `BYPASSRLS` daşımır (`.unsafeAllOrgs()` real escape deyil — [[CONVENTIONS]] K-03); RLS istisnaları: login resolver + platforma org siyahısı `SECURITY DEFINER` funksiyaları ([[decisions/0016-platform-admin]] §5).
- ~~Qəbul edilən risk: RLS gələnə qədər izolyasiya **intizamdır, divar deyil**.~~ → **⚡SRS-v3:** izolyasiya indi DB səviyyəsindədir; aşağıdakılar ikinci qat kimi qalır. Azaldıcılar: choke-point + maliyyə VIEW-ları org-scoped + **standing 2-org parametric integration test** (org A ↔ org B heç bir sətri oxuya/yaza bilməz, hesabat views daxil).

### 5.3.5 İdempotentlik və concurrency

- **Mutation API-ları idempotent + client-generated UUID** qəbul edir ([[decisions/0011-build-conventions]] §3): eyni client-UUID ilə təkrar POST duplicate yaratmır, əvvəlki nəticə qaytarılır (mobil şəbəkədə retry-safe; offline queue üçün seam).
- **Optimistic locking (editable entity-lər):** client oxuduğu `updated_at`-ı mutasiya ilə göndərir; uyğunsuzluqda `409` + `STALE_UPDATE` ([[srs/10-persistence-api]] §8 — ~~⏳ Q10 owner təsdiqi~~ → **⚡SRS-v3 ✅** kodda olduğu kimi rəsmiləşdi — owner 2026-09-23 §6 bənd 12, C5; `updated_at` = `timestamptz(3)` — [[CONVENTIONS]] K-16).
- **Şərti UPDATE (status-keçidlər):** hər keçid `UPDATE … SET status='yeni' WHERE id=… AND status='gözlənilən köhnə'` ilə icra olunur; 0 sətir → `409 STALE_UPDATE`, keçidin yan-təsiri (məs. kassa-çıxış eventi) yaranmır. İki istifadəçi eyni "veriləcək" sətrini eyni anda "verildi" edərsə ikinci cəhd 409 alır — **ikiqat kassa çıxışı yaranmır** (client-UUID idempotentliyi bunu örtmür: iki istifadəçi = iki fərqli UUID). Void-un hard-cap guard-ı keçidlə **eyni transaction-da** icra olunur (⏳ Q10).
- **Transaction sərhədi service qatındadır** (**⚡SRS-v3:** bir request = bir biznes transaction — [[decisions/0014-tenant-context-propagation]], [[CONVENTIONS]] K-19.3); çox-addımlı yazılar (məs. material alışı + stok IN + kassa sətri) atomikdir ([[srs/10-persistence-api]] §4).

---

## 5.4 İnfrastruktur təhlükəsizliyi

### 5.4.1 Deploy topologiyası

- **Tək DigitalOcean droplet + docker-compose** ([[decisions/0007-backend-stack]] — kilidli); k8s/managed-cloud yoxdur. ~~Redis/queue MVP-də yoxdur.~~ → **⚡SRS-v3 (owner 2026-08-11, [[decisions/0013-redis-cache-queue]]):** Redis cache + BullMQ, **iki ayrı Redis instansiyası** (cache `allkeys-lru`; queue `noeviction` + AOF); cache açarında org scope məcburidir (`tenant:{orgId}:…`, [[CONVENTIONS]] K-03); Redis backup-a girmir. Hostinq/deploy owner-in öz işidir ([[code-sessions/OWNER-QERARLAR]] §5, 2026-09-23).
- Postgres: `postgis/postgis:16-3.5` image — ~~sıfır əlavə infra komponenti~~ (⚡SRS-v3: + iki Redis instansiyası, yuxarıya bax).
- MVP-də tək istehlakçı = öz frontend, mono-deploy; ictimai/3-cü tərəf API scope-dan kənardır ([[srs/10-persistence-api]] §9).

### 5.4.2 Transport və DB girişi

- **Bütün trafik HTTPS/TLS**; cookie/token secure atributlarla ([[srs/09-non-functional]] §4.3). Sertifikat/reverse-proxy konfiqurasiyası hosting qərarı ilə birlikdə dəqiqləşir (⏳ #28).
- **App DB-yə non-superuser rol ilə qoşulur** ([[decisions/0008-multi-tenancy-org-scoping]] precondition) — ~~RLS aktivləşəndə policy-lərin işləməsi üçün indi qoyulan şərt~~ → **⚡SRS-v3:** RLS Faz 0-dan aktivdir ([[decisions/0012-rls-faz0]]); migration-lar ayrıca migrator rolu ilə ([[CONVENTIONS]] K-09.1); app rolunun `platform_admins`-də yalnız SELECT + 4 sütunda UPDATE hüququ var ([[decisions/0016-platform-admin]] §2). Birbaşa superuser istehsal girişi nəzərdə tutulmur.
- **Secrets idarəetməsi (DB parolu, JWT signing key və s.)** — mənbə korpusunda təyin olunmayıb → **⏳ owner** (registrə əlavə namizədi; #28 hosting paketi ilə birgə baxıla bilər).

### 5.4.3 Backup və bərpa (⏳ #28)

Owner hosting qərarı (managed vs self-host Postgres) verilməmiş kilidlənə bilməz; architect təklifi ([[srs/09-non-functional]] §8.1–8.2). **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5 A2/A3/Backup):** hostinq və backup owner-in öz işidir (A3: owner prod Postgres-i idarə edib, backup-dan bərpa edib); OWNER-QERARLAR-dakı backup siyasəti təklifi (RPO/RTO/saxlama/bərpa məşqi) owner tərəfindən «sonra təyin edərik» — qüvvədə deyil ⏳; qeyd: DigitalOcean managed PITR 7 gündür, «≥30 gün» deyil (A2):

- **Gündəlik avtomatik DB backup** + point-in-time bərpa (Postgres WAL); saxlama ≥ 30 gün.
- No-hard-delete + append-only audit məlumat itkisi riskini azaldır, amma **backup-ı əvəz etmir**.

### 5.4.4 Monitorinq (⏳ #28)

Mənbə korpusunda monitorinq üzrə qeyd yoxdur; tək droplet üçün minimal architect dəsti ([[srs/09-non-functional]] §8.3):

- **`/health` endpoint** (DB əlaqəsi daxil) + xarici uptime ping monitoru.
- **Strukturlu JSON log** — hər sətirdə `request_id` (error zərfi ilə korrelyasiya, 5.3.2); saxlama təklifi ≥ 30 gün.
- **Error alerting** — 5xx / unhandled exception-larda e-poçt/mesaj bildirişi.
- Uptime SLA hədəfi qoyulmur (tək-org daxili sistem) — açıq deferral.

---

## 5.5 Audit jurnalı

### 5.5.1 Əsas xarakter

- Audit jurnalı **append-only**-dir: sistem yazır, **heç bir rol** yarada/dəyişə/ləğv edə bilməz — icazə matrisində Audit sətri yalnız oxu+ixracdır, Operator üçün tam girişsizdir ([[srs/02-roles-rbac]]). **⚡SRS-v3:** owner 11.08 «HƏR ŞEY auditə» — hər mutasiya avtomatik + sessiya hadisələri (giriş, çıxış, uğursuz/deaktiv hesab girişi) + 403 RBAC rəddləri audit-ə düşür, oxunuşlar YAZILMIR (`claude_design_logic_view/wiki/Backend Handoff.md` §5a, sətir 359-360); müştəri audit ekranı hələlik açılmır — audit superadmində, ekran MVP-2-də ([[decisions/0016-platform-admin]], 2026-09-22) → [[texniki-hesabat/03-modullar/3.15-audit]].
- Dəyişməzlik DB-trigger immutability guard ilə təmin olunur ([[decisions/0011-build-conventions]] §2); audit entry statussuzdur — heç bir lifecycle keçidi yoxdur.
- Audit görünüşü tarixləri `DD.MM.YYYY + HH:mm` formatında göstərir; saxlama ISO-8601/UTC (⏳ #29 — mənbə dəstəkləyir, owner nod-u qalır).

### 5.5.2 Entry strukturu

Hər audit sətrinin sahələri ([[srs/08-integrity-audit]] §3):

`id · occurred_at · actor · org_id + bağ-scope · source_module · source_entity_id · operation · old/new field-level diff · reason · sənəd № istinadı?`

**⚡SRS-v3:** + aktor növü `USER · SYSTEM · PLATFORM` ([[decisions/0016-platform-admin]] §6, 2026-09-22); guard rəddlərində `rule` = hesabat bölməsi (`'4.3'` matris, `'4.4'` bağ) ([[code-sessions/SESSION-STATE]] B.21, 2026-09-22).

- **`actor` yalnız JWT-dən** — heç bir formada actor sahəsi yoxdur, üstündən yazıla bilməz.
- **İki-şəxs pul izi (R-26 v4) ⚡SRS-v2 #11:** pul çıxan hər qeyddə **"Tapşırıq verən" + "Ödəyən"**, nağd girişdə **"Qəbul edən"** məcburi domain sahələridir — audit `actor`-undan AYRIDIR: actor = qeydi sistemə daxil edən (JWT), Tapşırıq verən / Ödəyən = əməliyyatın domain məsuliyyəti — **üç ayrı anlayışdır**, üst-üstə düşməyə bilər. Öhdəlik təsdiqi ≠ ödəniş təsdiqi.
- **`actor` + `reason` app repository tərəfindən əsas yazı ilə eyni transaction daxilində explicit sütunlar kimi yazılır** — session GUC-dən yenidən qurulmur (pooled-connection tələsi, [[decisions/0011-build-conventions]] §2).
- **`operation` genişlənəbilən lüğətdir**, hardcode enum deyil. **⚡SRS-v3 (owner 2026-09-23 D16):** dəyərlər **ingilis kodlarıdır** (məs. `user_created`, `forbidden_<aksiya>`); AZ/EN etiket yalnız ekranda və CSV-də.
- **Field-level diff:** hər dəyişiklikdə köhnə→yeni dəyər cütü; yaradılmada `— → <dəyər>`.
- Editable entity-lərdə UI "Tarixçə" toggle-u audit jurnalının güzgüsüdür — ayrıca versiya cədvəli saxlanmır (məs. tenure redaktələri audit-dən tam bərpa oluna bilir, [[srs/07-tenure]]).

### 5.5.3 `reason` məcburi halları

Konsolidə edilmiş siyahı ([[srs/08-integrity-audit]] §3):

1. Hər **ləğv/void** (bütün modullar).
2. **Kassa məxarici** — bütün OUT eventləri.
3. **Kassa sayımı adjustment**-i.
4. **Yararsız işarələmə / DISPOSAL event** (Anbarda→Yararsız; "Sahədə-işlək" mənbə yolu A3 modelində yenidən baxılır ⚡SRS-v2 #5 ⏳).
5. **Aylıq stocktake adjustment/disposal**.
6. **Bloklanmış cəhdin rədd səbəbi** (sistem yazır).
7. **Bağlararası pul köçürməsi** — formada `səbəb` sahəsi var; OUT tərəfi kassa məxarici olduğundan 2-ci bəndin əhatəsinə düşür (*derivasiya — məcburilik açıq yazılmayıb, ⏳ owner, xırda*).
8. **Prototip qərarları ilə əlavə olunan məcburi-səbəb halları:** "Materialsız tamamla" gate ⚡SRS-v2 #5 · norma-median <0.8× kənarlaşması ⚡SRS-v2 #6 · doza ±`cfgDozaPct` kənarlaşması ⚡SRS-v2 #9 — üçü də **blok yox, səbəb məcburi**.

### 5.5.4 Bloklanmış-cəhd jurnalı (⏳ #32 — architect təklifi)

Server-side invariant rəddləri audit jurnalına düşür; siyahı owner təsdiqi gözləyir. **⚡SRS-v3:** RBAC/scope rəddləri üçün təsdiq var — owner 11.08 «HƏR ŞEY auditə» (rədd edilmiş rol girişi, «Baxır» rejimində yazma cəhdi, deaktiv hesab girişi — Handoff §5a); kodda icra olunub: guard rəddi sətri `forbidden_<aksiya>`, `rule` `'4.3'`/`'4.4'`, `reason` = zəng edənə qaytarılan mesaj ([[code-sessions/SESSION-STATE]] B.21, 2026-09-22); ad saxlanılır, jurnal filtri rəddləri `error_code` ilə bir «Rədd» qrupuna yığır (owner 2026-09-23 §6 bənd 14):

- **Jurnal YAZIR:** retro hard-cap rəddi · kassa/hesab hard-cap rəddi (mənfi balans) · yeni-əkin ting stok çatışmazlığı save-rəddi · əkmə overlap conflict-guard rəddi · ödənişli qeydin ödənişdən əvvəl ləğv cəhdi (423, R-24 ⚡SRS-v2 #12) · server-side RBAC/scope icazə rəddi. Qeydiyyatsız-daşıma LOCK cəhdi siyahıdan çıxarılıb — transfer artıq rəsmi funksiyadır ⚡SRS-v2 #3.
- **Jurnal YAZMIR:** client-side form validasiyaları (məbləğ>0, per-sort kq boş və s.) — serverə çatmayan noise.
- Bu rəddlər 5.3.2-dəki sabit error kodları ilə **1:1** uyğundur.

### 5.5.5 Açıq audit maddələri

- **Hash-chain / imza tamper-evidence** — ⏳ #2 (həll edilməyib; MVP-də təməl = append-only + DB-trigger + actor-JWT).
- **Audit actor rol-snapshot** — rol sonradan dəyişəndə tarixi sətrin rol nişanı snapshot-dan gəlirmi — ⏳ #2 ilə birgə.
- **İxrac aksiyasının audit-ə düşməsi** (kim, hansı ekran, hansı filtr) — hələ ⏳; ixrac formatının özü isə həll olunub: **CSV (UTF-8 BOM + `;`)**, .xlsx backend-tərəfli mümkün, PDF YOX — registr #26 köhnəlib ⚡SRS-v2 #33.
- **Audit retention müddəti** — mənbələrdə təyin olunmayıb → ⏳ owner (registrə əlavə namizədi).
- **⚡SRS-v3 (owner 2026-09-23 P5 b / P8 a):** ayrıca platforma jurnalı YOXDUR (superadmin login-i/yaradılması heç bir org-a yazılmır); audit siyahısında say «10 000+» (həddə qədər sayılır).

---

## 5.6 Uyğunluq

### 5.6.1 Vergi və mühasibat — açıq deferral, hazır seam

- **ƏDV = sonra** (owner session qərarı, 2026-07-04 — [[srs/00-index]]). MVP-nin heç bir hesablama yolunda ƏDV yoxdur. **⏳ Hüquqi araşdırma (2026-09-23, hüquqi məsləhət DEYİL, qərar deyil):** Vergi Məcəlləsi m.71.4 — mühasibat sənədləri ən azı 5 il saxlanmalıdır → maliyyə datası avtomatik silinmir, müqavilə bitəndə müştəriyə tam ixrac ([[code-sessions/OWNER-QERARLAR]] §5 «HÜQUQ»).
- Sistem **ön mühasibədir**: double-entry, hesablar planı (COA) və real mühasibat **qəsdən scope-dan kənardır** ([[decisions/0009-finance-cost-model]]). Müştərinin mühasibi 1C/Odoo işlədir → agri **integration-ready** olmalıdır: append-only event-spine + kateqoriya təsnifatı + tam audit izi gələcək mühasibat inteqrasiyasının bazasıdır (bax [[texniki-hesabat/06-inteqrasiyalar]]).
- **AZ yerli spesifika** (Azərbaycan Vergi Məcəlləsi, MMUS hesablar planı, ETSN inteqrasiyaları) sonra, owner tərəfdən dəqiqləşdiriləcək ([[decisions/0001-scope-docs-only-mvp]]) — MVP-də bu istiqamətdə heç bir tələb kilidlənməyib.
- **Sənəd № ailəsi — 9 seriya ✅ (owner 2026-07-17)** ⚡SRS-v2 #31: Sİ- MA- GS- MS- SR- KS- ÖD- TR- + **MW- (aylıq maaş)** (per-org per-seriya sequence). **⚡SRS-v3 (owner 2026-09-23):** nömrə 3 rəqəm (D17); DB-də ASCII seriya kodu (§6 bənd 12, ACIQ D15); KS-/ÖD- sənədlərinin rəsmi kassa orderi kimi çapı — mühasibdən soruşulacaq ⏳ (OWNER-QERARLAR D17). **MS- toqquşması HƏLL:** MS- yalnız Məsrəf; aylıq maaş MW- seriyası alır.
- **Gapless sənəd № tələbi qoyulmayıb**: void-un buraxdığı boşluğun qəbulu / gap siyasəti ⏳ #32 (architect təklifi: per-seriya monotonic, void boşluğu normaldır).

### 5.6.2 Şəxsi məlumatlar (AZ konteksti)

- Sistem şəxsi məlumat kateqoriyaları saxlayır: istifadəçi hesabları (email, parol hash, rol/scope), işçi reyestri, party registry (müştəri, təchizatçı, torpaq sahibi).
- **SRS korpusunda şəxsi məlumatların qorunması üzrə xüsusi uyğunluq tələbi (AZ fərdi məlumat qanunvericiliyi, saxlama müddətləri, silmə/anonimləşdirmə hüquqları) YOXDUR** → **⏳ owner** (registrə əlavə namizədi). Bu hesabat mövcud olmayan tələbi icad etmir; owner qərarına qədər uyğunluq bazası = ümumi təhlükəsizlik mexanizmləri (bcrypt hash, HTTPS, RBAC masking, no-hard-delete, audit izi).
- Qeyd: no-hard-delete prinsipi (5.2) gələcək "silmə hüququ" tələbi ilə kəsişə bilər — R-33 (⚡SRS-v2 #30) user əlavələri üçün nəzarətli silinmə yolu (audit-surətlə) verir, amma bu, şəxsi-məlumat silmə hüququnun həlli deyil; həll (arxiv vs anonimləşdirmə) owner qərarı ilə birlikdə layihələnməlidir (⏳ owner).
- **⏳ Hüquqi araşdırma xülasəsi (2026-09-23 — hüquqi məsləhət DEYİL, qərar deyil; [[code-sessions/OWNER-QERARLAR]] §5 «HÜQUQ»):** «Fərdi məlumatlar haqqında» Qanunda serverin Azərbaycanda olması tələbi tapılmayıb; xaricə ötürmə (m.14) şəxsin razılığı ilə; fərdi məlumat informasiya sisteminin dövlət qeydiyyatı (m.15); «İcazələr haqqında» Qanun (176-VQ) Əlavə 2 bənd 4 üzrə lisenziya SaaS satıcısına aid ola bilər; yerli hüquqşünasa 7 sual siyahılanıb. Owner: hüquqşünas cavabından əvvəl canlıya çıxmaq — «bəli», deploy owner-in öz işidir.

### 5.6.3 Data saxlama müddətləri

Heç bir data sinfi üçün saxlama/retention müddəti mənbələrdə təyin olunmayıb (audit log, maliyyə qeydləri, strukturlu loglar — sonuncunun ≥30 gün təklifi istisna, 5.4.4) → **⏳ owner** (registrə əlavə namizədi; #28 ilə birgə baxıla bilər). **⏳ göstərici (2026-09-23, qərar deyil):** hüquqi araşdırma — mühasibat sənədləri ≥5 il (Vergi Məcəlləsi m.71.4); keçmiş işçilərin datasının müddəti hüquqşünas sualıdır ([[code-sessions/OWNER-QERARLAR]] §5).

---

**Bölmə üzrə açıq maddələr (⏳ registr → [[srs/00-index]]):**

| Registr | Maddə | Bölmə |
|---|---|---|
| #2 | Session/refresh/idle/parol dəyərləri + bcrypt/JWT parametrləri + auth rate-limiting + hash-chain tamper-evidence + audit actor rol-snapshot — **⚡SRS-v3:** sessiya/refresh/idle/parol/link dəyərləri ✅ owner 2026-09-23 (5.1.2); parol qaydası ✅ (Dəq 3); qalan: F3, hash-chain, rol-snapshot ⏳ | 5.1, 5.5 |
| #24 | Operator field-level masking bütövlüyü (dolayı sızma yolları) | 5.3.3 |
| #26 | İxrac formatı həll olunub (CSV ⚡SRS-v2 #33 — registr köhnəlib); qalan yalnız ixracın audit-ə düşməsi | 5.5.5 |
| #28 | Hosting/backup/monitorinq paketi (TLS detalı, backup+PITR, health/log/alerting) — **⚡SRS-v3 (owner 2026-09-23 §5):** owner-in öz işidir | 5.4 |
| #29 | Tarix göstərim formatı `DD.MM.YYYY` (audit +HH:mm) | 5.5.1 |
| #31 | API konvensiya paketi (minimal error-kod siyahısı, rate-limiting daxil) | 5.3.2 |
| #32 | §08 paketi: sənəd № gap siyasəti · bloklanmış-cəhd jurnalı · void kaskad guard-ları (ödəniş tərəfi R-24 ilə cavablanıb ⚡SRS-v2 #12) · qeyri-maliyyə derived VIEW əhatəsi · ləğv-vs-arxiv sərhədi | 5.2, 5.5.4 |
| Q10 | Concurrency siyasəti (optimistic locking + şərti UPDATE təklifi) — **⚡SRS-v3:** optimistic lock + 409 kodda olduğu kimi rəsmiləşdi (owner 2026-09-23 §6 bənd 12, C5) | 5.3.5 |
| delta №31 ✅ | **HƏLL (owner 2026-07-17):** aylıq maaş ayrıca **MW-** seriyası; MS- yalnız Məsrəf — sənəd № ailəsi 9 seriya | 5.6.1 |
| delta №32 ✅ | Birləşmiş error-kod sxemi: HTTP status + `rule:"R-##"`; `OVERDRAFT`/`HARD_CAP_CASH` dedup — **⚡SRS-v3: bağlandı** (owner 2026-08-16, [[CONVENTIONS]] K-10) | 5.3.2 |
| delta №20 | Retro hard-cap: SRS tərəfi kimi qalır, prototipdə yoxdur | 5.2.4 |
| owner sual 4 ✅ | **HƏLL (2026-07-17):** MVP per-bağ kassa modeli ⚡SRS-v2 #7 qalır; «Org» yalnız hesabat aqreqatı, pul obyekti deyil; org bank deferred (bank inteqrasiyası ilə) | 5.2.4 |
| owner sual 12 ✅ | **HƏLL (2026-07-17):** R-33 rekonsiliasiyası — no-hard-delete **İZ səviyyəsində** qorunur (audit surəti bərpaya yetərli); backend icrası soft-delete `deleted_at` + eyni audit surəti | 5.2.1–5.2.3, 5.6.2 |
| ⏳ owner (registrsiz) | Secrets idarəetməsi · audit retention · data retention · AZ şəxsi məlumat uyğunluğu (silmə/anonimləşdirmə daxil) · bağlararası köçürmə `səbəb` məcburiliyi (xırda) — **⚡SRS-v3:** hüquqi araşdırma xülasəsi [[code-sessions/OWNER-QERARLAR]] §5-də (2026-09-23, qərar deyil) | 5.4.2, 5.5.5, 5.6 |
| ⚡SRS-v3 | **LINT 2026-09-23:** RLS Faz 0 ([[decisions/0012-rls-faz0]]) · Redis/BullMQ ([[decisions/0013-redis-cache-queue]]) · tenant konteksti ([[decisions/0014-tenant-context-propagation]]) · per-request principal ([[decisions/0015-authorization-principal-per-request]]) · superadmin + `PLATFORM` aktoru ([[decisions/0016-platform-admin]]; P4 b, P5 b) · auth dəyərləri (owner 2026-09-23) · org `status` ACTIVE/SUSPENDED (D14 a) | 5.1–5.5 |
| ⚠ ⏳ | Superadmin yazma hüququ: P4 b «yaza bilər» (2026-09-23) vs §6 bənd 11 / P6 «registry-də yalnız-oxuma rejimində daxil ol» (2026-09-23) vs [[decisions/0016-platform-admin]] §8 «müştəri datasına yazmır» (2026-09-22); P2 c + P4 b riski → ✅ Dəq 4 (2026-09-24): risk bilərəkdən qəbul edilib — superadmin yaza bilər, yazılar org audit-inə `PLATFORM` aktoru ilə → [[syntheses/lint-2026-09-23-design-view]] | 5.1.1, 5.5 |

> Refit v2 (arbitraj): dəyişən maddələr: silinmə semantikası R-33 ⚡#30 (5.2.1–5.2.3, 5.6.2) · sənəd № 8 seriya + MS- toqquşması ⚡#31 (5.2.2, 5.6.1) · birləşmiş error-kod sxemi, `TRANSFER_LOCKED` çıxarıldı ⏳ delta №32 / ⚡#3 (5.3.2, 5.5.4) · R-24 Xero ləğv sırası → 423 ⚡#12 (5.2.5, 5.3.2, 5.5.4) · R-26 iki-şəxs pul izi audit kontekstində ⚡#11 (5.5.2) · 6 rol × 11 modul, Aqronom/Operator qaydaları ⚡#1–2 (5.3.3) · əmək "verildi/veriləcək" seçimi + queue ləğvi ⚡#8 (5.2.1, 5.3.3) · "yarımçıq" status ləğvi ⚡#6 (5.2.1–5.2.2) · yalnız per-bağ kassa ⚡#7 (5.2.4) · partiya-FIFO dəyərləmə ⚡#4 (5.2.4–5.2.5) · A3 material axını / used-invariant ⚡#5 (5.2.6, 5.5.3) · pre-harvest maya boş ⚡#21 · interNet ⚡#14 · Dashboard redizayn ⚡#48 · transfer əks-ləğv ⚡#3 · Xəbərdarlıqlar siqnal kataloqu ⚡#25 · ixrac CSV ⚡#33 · yeni məcburi-səbəb halları ⚡#5/#6/#9. Dəyişməyən: 5.1 auth/JWT/lockout, 5.3.4 tenancy, 5.3.5 idempotentlik/concurrency, 5.4 infra, DB-guard arxitekturası, derived-balans prinsipi, 5.6 vergi/şəxsi-məlumat deferralları.

> Refit (2026-07-17): **Owner cavabları 2026-07-17 tətbiq olundu (№4, №7, №30)** — R-33 rekonsiliasiyası ✅: üç-qatlı formul + no-hard-delete İZ səviyyəsində (audit surəti bərpaya yetərli) + backend soft-delete `deleted_at` (5.2.1–5.2.3); dəyərləmə adı «partiya-səviyyəli uçot, seçim defaultu FIFO» (5.2.4); org cost-object ✅ (5.2.4); sual 4/12 ⏳-ları bağlandı.

> Refit (2026-07-17): **3 default qərarı tətbiq olundu (2026-07-17)** — Q-A: sənəd № ailəsi **9 seriya + MW- (aylıq maaş)**, MS- toqquşması ✅ həll (5.2.2, 5.6.1, açıq-maddələr cədvəli delta №31); Q-C: 5.3.3 matris istinadında yeni-modul xanaları ✅ qeydi.
