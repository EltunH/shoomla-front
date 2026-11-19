---
project: agri-api
created: 2026-09-24
status: bitdi (R-1…R-21) — 2026-09-24; ~~branch `registry` push/merge gözləyir (OWNER-YOXLAMA)~~ → ✅ main 3c929de 2026-09-25 (LINT 2026-10-20)
branch: "registry (main 37c8033-dən, push YOX)"
tags: [plan, registry, catalog, tenancy, rbac, seed]
---

# Plan — Faza R: bağ-bağ reyestr (registry)

> K-18 planı. Faza F ([[PLAN-farms]]) üstündədir. Mənbələr: [[texniki-hesabat/03-modullar/3.10-registry]] (R10) · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.6 R-33 (U) ·
> [[texniki-hesabat/04-rollar-rbac]] §4.3 (RB) · [[code-sessions/OWNER-QERARLAR]] B5, N3 b, D16, D26①, Dəq 6, §10 (OQ) · prototip `claude_design_logic_view/agri FMS.dc.html` (PROTO) · [[CONVENTIONS]] (CONV).
> Kodun hazırkı vəziyyəti: HEAD `37c8033`. Reyestr kodu, `deleted_at`, `system_key` və `23503` çevrilməsi yoxdur. Yeni təşkilat yaradılanda bağ yaranmır, bağı Sahib `POST /v1/farms` ilə yaradır.

## Owner cavabları (2026-09-24, bu plan üçün) → [[code-sessions/OWNER-QERARLAR]] §10

- **Məhsullar indi tam CRUD** ilə gəlir: əlavə, düzəliş, deaktiv, silmə və kateqoriya lüğəti. Əvvəl R10:32-də «MVP-1 əhatəsi qərarsızdır ⏳» idi.
- **Menecer reyestrdə silmir**: yaradır, düzəldir, deaktiv edir. Əvvəl R10:66-da «Menecer S ⏳» idi.

## Qərarlar

Mənbəsi olan qərarlar sadalanır. Qalanları architect seçimidir; hər birinin yanında rədd edilən alternativ yazılıb.

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| R-a | Hər kataloq ayrıca cədvəldir: `units` · `product_categories` · `products` · `varieties` · `task_types` · `fin_categories` · `worker_categories` · `employees` · `parties`. Hər sətirdə `org_id` + `farm_id NOT NULL` var, `(org_id, farm_id) → farms` FK ilə bağlanır. **Sistem sətirləri hər bağa kopyalanır** və `system_key` (EN UPPER_SNAKE kod) daşıyır. İstifadəçi sətrində `system_key NULL`-dur | B5 (OQ:91 «ikinci bağda yalnız bizim statik data»; DBL:209 «tərəflər də bağ-bağ») · PF:49. Baza sortun deaktivi və yetişmə düzəlişi bağ-bağdır (R10:73-74). **Rədd:** `farm_id NULL` ortaq sistem sətirləri + bağ-bağ override cədvəli. Bu variant ikinci cədvəl və hər oxunuşda join tələb edərdi |
| R-b | **Sistem sətrinin `name`-i ingiliscədir.** AZ adı UI `systemKey` ilə i18n-dən göstərir. Sort adları xüsusi addır: beynəlxalq adı olan beynəlxalq adla (Konfrans → Conference), yerli sortlar yazıldığı kimi saxlanır (Mədrəsə, Bayanşirə, Gülöyşə). Sistem sətrinin adı **kilidlidir**, çünki UI i18n adını göstərir və rename görünməzdi | D16 (OQ:117 «static db datalari … ingilis dilinde»), CONV K-14.4. **Rədd:** AZ adları DB-də — D16 ilə ziddir |
| R-c | İki qoruma səviyyəsi var. **Sistem sətri** silinmir, adı dəyişmir, deaktiv edilə bilir. **Kilidli sistem sətri** deaktiv də edilə bilmir: `LABOUR` «Əmək», `ORCHARD_PLANTING_LABOUR` «Bağ salınma işçiliyi — podratçı», `HARVEST` «Məhsul yığımı». Kilidli siyahı `system_key` üzrə kod sabitidir. Pozuntu → **422 `VALIDATION` + rule** | R10:72-73, R10:92-93 · PROTO:8358-8362 · Dəq 6 |
| R-d | **Seed `POST /v1/farms` anında yazılır**: eyni transaction-da, insert-dən sonra, yalnız yeni yaradılanda (retry yolu :87-90-da əvvəl qayıdır). Hər kataloq üçün **bir çox-sətirli INSERT** olur, dövr yoxdur. Siyahı `registry-seed.constant.ts`-dədir. Mövcud bağlara backfill yoxdur: prod data yoxdur, dev bazasındakı köhnə bağlar seed-siz qalır. Spec-dəki qalan sistem sətirləri («İcarə haqqı», aylıq maaş, sayım fərqi, disposal) prototipdə adsızdır. Onlar istifadə edən modulun migration-u ilə gəlir: 3.04 / 3.08 / 3.07 + backfill | KQ:67, PF:16 · K-19 (N+1 yox) · R10:33 (adlar yoxdur → uydurulmur, K-18.3) |
| R-e | **Unikallıq:** ~~`lower(name)`~~ → **`catalogue_name_key(name)` = `lower(translate(name, 'İIı', 'iii'))`** (düzəliş `aaaaa73`, 2026-09-24: `lower()` en_US-də «QOZ-FINDIQ» ≠ «Qoz-fındıq» verirdi; ICU `az` isə «KILOGRAM»-ı «kılogram» edir — i/ı/I/İ bir hərf sayılır, qiyməti: yalnız i/ı ilə fərqlənən iki ad bir sayılır) `… WHERE deleted_at IS NULL`. Sortda + `product_id`, tərəfdə + `type`. Pozuntu → **422 `VALIDATION`, rule `3.10.5-unique`**. PATCH-də rename toqquşması da 422 verməlidir, 500 yox: `23505` service-də tutulur. Başqa dildə yazılmış sistem adı ilə toqquşma («Kiloqram» ⟷ «Kilogram») tutulmur — **qəbul edilən boşluqdur** | **Ziddiyyət:** R10:91 409 `DUPLICATE` deyir, CONV:172 isə `DUPLICATE`-i maaş möhürünə ayırır. CONV qalib gəlir (CLAUDE.md sırası). Presedent: e-poçt dublikatı 422 (KQ:42) |
| R-f | **İstinadlar** (məhsul → kateqoriya/vahid, sort → məhsul, iş növü → vahid): FK `(org_id, farm_id, x_id) → x(org_id, farm_id, id)`. Başqa bağın sətrinə istinad DB səviyyəsində mümkün olmur. Service yoxlaması: eyni bağ, silinməyib, aktivdir, əks halda **422 `VALIDATION`, rule `3.10.5-fk`**. **C10 bağlanır:** service yoxlaması 422 verir. Fiziki silmə olmadığı üçün `23503` yalnız bug ilə çıxa bilər və bug kimi 500 qalır | R10:94 «mövcud + aktiv» · ACIQ C10 (architect) · D30 presedenti |
| R-g | **Silmə R-33:** `deleted_at timestamptz(3)`. Yalnız istifadəçi sətri silinir, sistem sətri → 422 rule `R-33`. Silinmədən əvvəl sətrin sahə-sahə surəti eyni transaction-da auditə yazılır (`<x>_deleted`, hər sahə köhnə → `null`). Siyahı və GET silinmişi göstərmir, ad yenidən istifadə oluna bilir. «Açıq balans → blok» qaydası (B3) istehlakçı modul olmadığı üçün indi yoxdur, maliyyə ilə gəlir. `openapi-contract.spec`-in «DELETE yoxdur» testi **yalnız R-33 route-larına icazə** verəcək şəkildə dəyişir; users-də DELETE yenə yoxdur | U:166-168 · OQ:77-79 («audit loglarında görə bilməliyik») · OQ:480 (B3) |
| R-h | **RBAC:** 8 yeni `RegistrySubject` açarı açılır, `registry:users` presedentinə uyğun. **Silmə = `Action.VOID`**, çünki enum-da `delete` yoxdur, soft-delete də sətri void kimi saxlayır (K-05). Xanalar aşağıdakı cədvəldədir. ACCOUNTANT×REGISTRY pending qeydi silinir (daha dəqiq açarla həll olunur) | `permission-subject.ts:13-20` · RB:129-138 · D26① b (OQ:75) · §10 |
| R-i | **Aktiv/deaktiv PATCH-in `active` sahəsi ilə** edilir. Spec-dəki ayrıca `PATCH /{id}/aktiv` route-u yazılmır; `farms`-dakı `status` presedenti belədir. Hər kataloqda bir route az olur, hüquq eynidir (D = düzəliş + aktiv). **Spec-dən sapma** — sinxron LINT-də | R10:44 «D = düzəliş + aktiv-toggle» · D16 (`aktiv` → EN) |
| R-j | **Scope:** siyahıda `GET …?farmId=` məcburidir (`@FarmScoped` query). POST-da `farmId` body-dədir. ~~`:id` route-larında sətir yüklənir, bağı əhatədə deyilsə → 403 + jurnal~~ **(düzəliş 2026-09-24, R-5-dən əvvəl):** `:id` route-ları da bağı adlandırır — `PATCH` body-də, `DELETE`/`GET /:id` query-də `farmId` məcburidir (`@FarmScoped`); sətir yalnız həmin bağda axtarılır, başqa bağın və ya başqa org-un sətri → 404. Səbəb: scope + jurnal hazır guard-dadır, service-də rollback-dən sağ qalan ayrıca jurnal kodu lazım olmur. Mövcud olmayan bağ → 404 (D30 presedenti). `?active=true` form seçimləri üçündür. Sıra: `lower(name), id`. Pagination 20/100 | D27 (repo qatı) · D28 · CONV K-03 |
| R-k | **Audit:** `sourceModule` = subyekt açarı (`registry:units` …), `farmId` doldurulur, əməliyyatlar `<entity>_created/_updated/_deleted`, diff yalnız dəyişən sahələri göstərir (`diffOf` presedenti) | R10:83 · `audit-entry.type.ts` |
| R-l | **Məhsul kateqoriyası** ayrıca kataloqdur: 10 sistem sətri + istifadəçi əlavəsi. Yalnız GET və POST var, çünki prototip onu məhsul formasından əlavə edir; kateqoriyanın rename/silmə əməliyyatı prototipdə yoxdur. Məhsul: `name*`, `category_id*`, `unit_id?`. **Lifespan sütunu indi yoxdur:** istehlakçısı 3.05 `plantings`-dir, Armud/Nar ⏳ Q3-dür | §10 · R10:32 · PROTO:13601, :13613 |
| R-m | **Sort:** `product_id*`, `ripening` enum `ripening_season` = `SUMMER · LATE_SUMMER · AUTUMN` (yalnız prototipdəki dəyərlər; yeni dəyər = bir `ALTER TYPE ADD VALUE` migration-u), `storage_months_min/max smallint` (prototip «6-8»), CHECK `min ≤ max`. Baza sortda yalnız yetişmə və saxlama düzəlir | R10:32, R10:74 · PROTO:6201-6216 · ⏳ Q3 açıq qalır |
| R-n | **İş növü:** `unit_id NULL` = müşahidə, `needs_material` boolean. **Norma sütunu (B9) indi yoxdur:** istehlakçısı 3.06 `field-work`-dür | R10:30 · PROTO:6607, :6615 |
| R-o | **Maliyyə kateqoriyası:** `type` enum `fin_category_type` = `INCOME · EXPENSE · CAPEX · CHANNEL` (Xərc ≡ Məsrəf = EXPENSE). `external_account_code` və Kanal `isExport` indi yoxdur, istehlakçıları yoxdur | R10:33 · PROTO:6233-6238, :13621 |
| R-p | **Günəmuzd kateqoriyası:** `pay_type` = `DAILY · MONTHLY`, PATCH-də dəyişməz. `rate bigint > 0` DAILY-də məcburidir (CHECK), `rate_female` ixtiyaridir. **Seed yoxdur** (Dəq 6: müştəri datası) | R10:28, R10:75 · K-04 |
| R-q | **İşçi:** `name*`, `surname?`, `position?`, `salary* bigint > 0`, `payday?` (sərbəst mətn), `gender*` = `MALE · FEMALE`. `farm_id` işçinin bağıdır. Avans/cərimə (№40) və B12/B13/B19 sahələri indi yoxdur | R10:27, R10:88 |
| R-r | **Tərəf:** `type*` = `CUSTOMER · SUPPLIER · LANDOWNER`. Qalan sahələr ixtiyaridir: `legal_form` = `INDIVIDUAL · LEGAL`, `category` (təchizatçı üçün mətn), `phone`, `address`, `tax_id` (VÖEN), `note`. VÖEN/telefon formatı yoxlanmır, çünki mənbə yoxdur. **Balans xülasəsi indi yoxdur** (3.09); #24 maskalanması ona görə hələ mövzusuzdur | DLOG:864 (owner 05.08 «heç biri məcburi deyil») · PROTO:13609-13610 · R10:26 |
| R-t | **Pul API-də tam ədəd qəpikdir** (JSON number); DB-də `bigint`. `BIGINT_AS_NUMBER` transformer driver-in string-ini number edir və `Number.MAX_SAFE_INTEGER`-dən böyüyünü (~90 trilyon ₼) xəta sayır — qəpik yuvarlanıb itmir (qərar R-15-də, ilk pul sütunu ilə, 2026-09-24) | K-04 · mənbədə wire formatı yoxdur → architect. **Rədd:** string — limitsiz, amma hər klient hər cəmdə çevirməli olur, fermer miqyası bu aralığa çatmır |
| R-s | Mətn uzunluğu hər sahədə **≤ 200** ⏳ provisional-dır (bağ adı presedenti, PF:63) | mənbə yoxdur → provisional |

### Başlanğıc datası (hər yeni bağa, R-d)

EN `name` DB-dədir, AZ adı UI-ın i18n lüğətindədir (R-b). 🔒 = kilidli (R-c).

| Kataloq | `system_key` → EN ad (AZ) |
|---|---|
| **Vahidlər (7)** | `KILOGRAM` Kilogram/kg (Kiloqram) · `TON` Ton/t · `PIECE` Piece/pcs (Ədəd) · `HECTARE` Hectare/ha · `MANAT` Manat/₼ · `METRE` Metre/m (Dəq 6 «metr daxil») · `ROW` Row/row (Cərgə). Mənbə: PROTO:6217-6219. **`ROW` seed-də yoxdur**, amma 10 baza iş növünün 7-si onu istifadə edir, FK ona görə məcbur edir. `litr` yoxdur (Dəq 6) |
| **Məhsul kateqoriyaları (10)** | `FRUIT` Meyvə · `POME_FRUIT` Tumlu meyvə · `STONE_FRUIT` Çəyirdəkli meyvə · `BERRY` Giləmeyvə · `NUT` Qərzəkli · `CITRUS` Sitrus · `GRAPE` Üzüm · `VEGETABLE` Tərəvəz · `GRAIN` Dənli · `OTHER` Digər (PROTO:13601) |
| **Məhsullar (5)** | `APPLE` · `GRAPE` · `PEAR` · `PEACH` · `POMEGRANATE`. Hamısı `FRUIT` kateqoriyasında, vahid `KILOGRAM` (PROTO:6196-6200, :6737). Prototip cədvəlində yalnız Alma/Üzüm/Nar var. Armud və Şaftalı sortlara görə lazımdır |
| **Sortlar (12)** | Alma: Golden Delicious (Payız, 6-8) · Fuji (Payız, 7-9) · Gala (Yay sonu, 4-6) · Rozblov (Payız) — Üzüm: Mədrəsə · Bayanşirə (Payız) — Şaftalı: Cresthaven (Yay sonu) · Redhaven (Yay) · Elegant Lady (Yay sonu) — Armud: Conference (Payız, 4-6) · Williams (Yay sonu, 1-2) — Nar: Gülöyşə (Payız, 2-4). Mənbə: PROTO:6201-6216 |
| **İş növləri (10)** | `SPRAYING` Dərmanlama (ROW, material) · `IRRIGATION` Suvarma (ROW) · `FERTIGATION` Fertiqasiya (ROW) · `PRUNING` Budama (ROW) · `FERTILIZING` Gübrələmə (ROW, material) · `POST_SETTING` Parsinka basdırma (PIECE, material) · `TRELLIS_TYING` İplə bağlama (METRE, material) · `MOWING` Ot biçini (ROW) · 🔒`HARVEST` Məhsul yığımı (KILOGRAM) · `SCOUTING` Scouting (vahidsiz). Mənbə: PROTO:6607, :6615. Fertiqasiya kilidli deyil (prototip; R10:145 ⏳) |
| **Maliyyə kateqoriyaları (19)** | INCOME: `CROP_SALES` Məhsul satışı · `SERVICES` Xidmət — CHANNEL: `SEASON` Sezon · `OFF_SEASON` Sezon sonu · `EXPORT` İxrac — EXPENSE: `OPERATIONS` Əməliyyat · `UTILITIES` Kommunal · 🔒`LABOUR` Əmək · `REPAIRS` Təmir · `TRANSPORT` Nəqliyyat · `PACKAGING` Qablaşdırma · `LOGISTICS` Logistika · `MATERIAL_PURCHASE` Material alışı — CAPEX: `WELL_WATER` Quyu / su infrastrukturu · `EARTHWORKS` Torpaq işləri · `TRELLIS_INSTALL` Trellis quraşdırma — podratçı · 🔒`ORCHARD_PLANTING_LABOUR` Bağ salınma işçiliyi — podratçı · `MACHINERY` Texnika · `BUILDINGS` Tikili. Mənbə: PROTO:6233-6238 |
| Günəmuzd kateqoriyaları, işçilər, tərəflər | **seed yoxdur** (Dəq 6, Dəq 2 = a) |

### RBAC xanaları (R-h)

| Subyekt | OWNER | ACCOUNTANT | MANAGER | AGRONOMIST | OPERATOR | VIEWER |
|---|---|---|---|---|---|---|
| `registry:parties` · `registry:fin-categories` · `registry:employees` | FULL | R C U V | R C U | — ⏳ | — ⏳ | R E |
| `registry:units` · `registry:products` · `registry:varieties` · `registry:task-types` · `registry:worker-categories` | FULL | R | R C U | — ⏳ | — ⏳ | R E |

Aqronom və Operator üçün form seçimlərini dolduran GET-lər hələ ⏳-dir (R10:66 ¹²). Onlar **fail-closed** gedir, `RBAC_PENDING`-ə yazılır və 3.06 `field-work` planında açılır.

## Alt-tasklar

| # | Nə edilir (bir cümlə) | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ R-1 `0fc2cb8` | 8 `RegistrySubject` açarı, matris xanaları və pending qeydləri | `rbac-matrix.spec` hər xananı yuxarıdakı cədvələ görə yoxlayır · `GET /v1/roles` 8 yeni subyekt qaytarır · OpenAPI yalnız əlavə dəyişir. Mutasiya: Menecerə `units` VOID verilir → qırmızı | commit |
| ✅ R-2 `05a8567` | `units` migration-u (RLS, bağ FK-sı, partial unique ad), `UnitEntity`, tenancy registry sətri | dump up→down diff boş · 2-org batareyası yaşıl · drift yaşıl. Mutasiya: RLS policy-siz → batareya qırmızı | commit |
| ✅ R-3 `28cdeeb` | `POST /v1/farms` eyni transaction-da 7 sistem vahidi yazır | yeni bağda 7 vahid, hər birində `systemKey` · eyni `clientUuid` ilə təkrar → yenə 7 · seed xətası → bağ sətri də yoxdur (rollback) · `POST /v1/farms` əvvəl/sonra p50/p95 ms (K-19). Mutasiya: seed retry yolunda da işləyir → 14 → qırmızı | commit |
| ✅ R-4 `efbc70d` | `GET /v1/units?farmId=` (pagination, `active` filtri, scope) | S/Mh/M/B 200, A/O 403 · məhdud Menecer başqa bağda 403 · naməlum bağ 404 · başqa org 404 · `EXPLAIN (ANALYZE, BUFFERS)`. Mutasiya: repo-da bağ filtri söndürülür → qırmızı | commit |
| ✅ R-5 `2a6be7a` | `POST` + `PATCH /v1/units` (idempotent, unikal ad, optimistic lock, sistem adı kilidi, `active`, audit) | 201 · eyni `clientUuid` → eyni sətir · böyük/kiçik hərf fərqli dublikat → 422 · rename dublikata → 422 (500 yox) · köhnə `updatedAt` → 409 · sistem sətrini rename → 422 · audit diff. Mutasiya: unikal index `lower()`-siz → 1 qırmızı | commit |
| ✅ R-6 `8ef3d53` | `DELETE /v1/units/:id` (R-33) + contract testində R-33 icazə siyahısı | istifadəçi sətri → 200, siyahıda yoxdur, auditdə tam surət var, ad təkrar istifadə olunur · sistem sətri → 422 · Menecer və Mühasib → 403 · təkrar DELETE → 404 · users-də DELETE hələ də yoxdur. Mutasiya: sistem yoxlaması söndürülür → qırmızı | commit |
| ✅ R-7 `6504b7e` | `product_categories` + `products` migration-ları, entity-lər, seed (10 + 5) | R-2 + R-3 yoxlamaları · məhsul başqa bağın kateqoriyasına FK ilə bağlana bilmir (DB testi) | commit |
| ~~R-8~~ | ~~Məhsul CRUD + kateqoriya GET/POST + helper~~ — **bölündü (2026-09-24, icradan əvvəl, K-18 «bir cümlə»):** | | |
| ✅ R-8a `bbe080d` | Vahidlər və məhsullar üçün ortaq olacaq bağ yoxlaması və siyahı sorğusu helper-ə çıxarılır (K-01: ikinci istehlakçı) | `units` testləri **dəyişmədən** yaşıl (refactor sübutu) | commit |
| ✅ R-8b `8718c61` | `GET` + `POST /v1/product-categories` — dublikat ad (hər hərf ölçüsündə) mövcud kateqoriyanı qaytarır (R10:32 «mövcuda yönəlir») | S/Mh/M/B oxuyur · S/M yaradır · dublikat → eyni id · retry → eyni id · scope/404. Mutasiya: yönəltmə söndürülür → 422 → qırmızı | commit |
| ✅ R-8c `3d556f4` | Məhsul CRUD (`?active`, sistem adı kilidi, kateqoriya/vahid eyni bağdan, silinməmiş, vahid aktiv) | R-4…R-6 matrisi · başqa bağın/deaktiv vahid → 422 `3.10.5-fk` · başqa bağın kateqoriyası → 422 | commit |
| ✅ R-9 `fc22716` | `varieties` migration-u (`ripening_season`, saxlama CHECK) + 12 sortun seed-i | R-2 + R-3 yoxlamaları · `min > max` → DB rədd edir | commit |
| ✅ R-10 `9a550db` (+ refactor `cdb6297` `CatalogueCheckService`) | Sort CRUD (`?productId=`, baza sortda yalnız yetişmə/saxlama) | baza sortun adını/məhsulunu dəyişmək → 422 · deaktiv baza sort siyahıda `active=false` görünür. Mutasiya: baza kilidi söndürülür → qırmızı | commit |
| ✅ R-11 `44d50ef` | `task_types` migration-u + 10 iş növünün seed-i (vahid FK-sı öz bağının vahidinə) | seed-dəki hər `unit_id` eyni bağın vahididir (SQL yoxlaması) · `SCOUTING` vahidsizdir | commit |
| ✅ R-12 `da7028b` | İş növü CRUD (`HARVEST` kilidli) | `HARVEST`-i deaktiv etmək → 422 · `FERTIGATION`-u deaktiv etmək → 200 · silinmiş vahidə istinad → 422 | commit |
| ✅ R-13 `9312645` (+ seed tək sorğu `f9d441a`) | `fin_categories` migration-u + 19 sətrin seed-i | R-2 + R-3 yoxlamaları | commit |
| ✅ R-14 `38727be` | Maliyyə kateqoriyası CRUD (`?type=`, Mühasib yazır və silir, 2 kilidli sətir) | Mühasib → 201/200 · `LABOUR`-u deaktiv etmək → 422 · Menecer DELETE → 403 | commit |
| ✅ R-15 `37c1a37` | `worker_categories` migration-u (DAILY-də `rate` CHECK) | DAILY + `rate NULL` → DB rədd edir · drift, batareya | commit |
| ✅ R-16 `dfcd4b5` | Günəmuzd kateqoriyası CRUD (`payType` dəyişməz) | `payType` PATCH → 422 · `rate ≤ 0` → 422 · Mühasib yazısı → 403 | commit |
| ✅ R-17 `f3fde76` (tam ad unikaldır — PROTO:13754) | `employees` migration-u (`gender` enum, `salary > 0`) | drift, batareya, CHECK | commit |
| ✅ R-18 `831cf4e` | İşçi CRUD + `GET /:id` (Mühasib yazır) | `salary ≤ 0` → 422 · əhatədən kənar bağın işçisi → 403 | commit |
| ✅ R-19 `a50d70f` | `parties` migration-u (`party_type`, `legal_form`) | drift, batareya, `(farm, type, lower(name))` unikallığı | commit |
| ✅ R-20 `a51f09b` | Tərəf CRUD + `GET /:id` (`?type=&q=`) | eyni ad başqa bağda → 201 (DBL:209) · eyni bağda → 422 · `q` üçün `EXPLAIN` | commit |
| ✅ R-21 `3c929de` | Son gate + hesabat | `yarn test` 0 · OpenAPI yalnız əlavə · R-3 ölçməsi · SESSION-STATE/NOW · 3.10 ilə sinxron qeydləri (R-i sapması, R-e ziddiyyəti) | Nəticə cədvəli |

**Seed ölçməsi — nəticə (R-13, `f9d441a`):** 6 ayrı sorğu p95 28.7–29.5 ms (30 ms həddində, səs-küy ayırd etmir → hədd bizim xeyrimizə oxunmadı) → tək CTE sorğusu: **p95 19.0 ms** (büdcənin 6.3%-i), eyni run-da növbəli A/B, load 7–8/8 nüvə. ~~**Seed ölçməsi (R-7, 2026-09-24):** 3 seed sorğusu p50 6.2–8.9 ms, p95 9.1–12.2 ms (büdcənin 3–4%-i, nadir endpoint); host yüklü idi (load 4–6 / 8 nüvə), server-tərəfi vahid insert-i 0.83–0.88 ms → round-trip + planlaşdırma üstünlük edir. **Meyar (architect):** R-13-də bütün seed-lər yerində olanda yenidən ölçülür; p95 30 ms-i keçsə seed tək CTE-li sorğuya birləşdirilir.~~

**Asılılıq riski:** `LandModule` seed üçün registry-dən asılı olacaq. Registry bağın mövcudluğunu `FarmRepo` ilə yoxlasa, iki modul arasında dövr yaranar. Həll: registry bağın mövcudluğunu öz tək sorğusu ilə yoxlayır, `forwardRef` istifadə olunmur. R-3-də yoxlanılır.

**Test fikstürü:** `insertFarms` (raw insert) seed etmir. Seed tələb edən testlər bağı API ilə yaradır.

## Əhatədən kənar (ayrıca plan/modul)

- **P6 — superadmin reyestri görsün:** qərar «org-a daxil ol» tenant sessiyasıdır (ACIQ:92, Dəq 4), ADR-0016:121 revisit tələb edir. **Faza R-dən dərhal sonra** ayrıca plan yazılır; öhdəlik SESSION-STATE-də qalır.
- `org_settings` (3.16, CAL:92) · idxal (B4 b) · CSV ixrac · tərəf balansları (3.09) · göllər (3.03, Həftə 4) · materiallar (3.07).
- Norma (B9), lifespan (Q3), `external_account_code`, spec-in adsız sistem kateqoriyaları: istifadə edən modul gələndə əlavə olunur (additive).

## Açıq qalan (kodu bloklamır)

- ⏳ Q3: yetişmə və saxlama dəyər aralıqları — enum yalnız prototip dəyərləri ilə gedir.
- ⏳ Aqronom/Operator GET-ləri → 3.06 planında.
- ⏳ Fertiqasiya kilidli olsunmu (R10:145)? İndi kilidli deyil.
- ⏳ Tərəfin «Növ» sahəsində ziddiyyət: form Fiziki/Hüquqi deyir, idxal şablonu Pərakəndə/Topdan. İdxal gələndə baxılır.

## Nəticə — Faza R (2026-09-24)

**Gate:** `yarn test` 0 — **227 unit + 1247 integration** (əvvəl 218 + 797) · hər migration üçün dev bazasında dump up→down diff boş · OpenAPI hər addımda yalnız əlavə (silinən sətir 0) · `registry` branch-ı `main`-dən (`37c8033`) 26 commit, **push YOX**.

| Task | Commit | Sübut | Mutasiya (qırmızı) |
|---|---|---|---|
| R-1 RBAC | `0fc2cb8` | 8 subyekt, xanalar D26① b + §10; `GET /v1/roles` | Menecer VOID · Mühasib əməliyyat tabında yazı · pending sətri · tip bütövlüyü (6 TS xətası) |
| R-2 `units` | `05a8567` | batareya 21 · DB qaydaları 5 | RLS off (2 həqiqi) · 4 DB qaydası (4) |
| R-3 seed | `28cdeeb` | 4 hal | retry-da seed · ayrı tranzaksiya |
| R-4 GET | `efbc70d` | 14 hal · EXPLAIN 0.162 ms | bağ filtri (3) · `deleted_at` (2) · bağ yoxlaması (1) |
| R-5 POST/PATCH | `2a6be7a` | 15 hal | 5 mutasiya (biri ilk cəhddə TS6133 — təkrarlandı) |
| R-6 DELETE | `8ef3d53` | 8 hal; kontrakt «DELETE yoxdur» → R-33 icazə siyahısı | sistem yoxlaması (CHECK 500) · surət (ilk cəhd effektsiz — təkrarlandı) · deaktiv (3) |
| R-7 məhsul cədvəlləri | `6504b7e` | 353 | RLS · 3 DB qaydası · seed join |
| **ad açarı** | `aaaaa73` | «QOZ-FINDIQ» = «Qoz-fındıq» | `lower()`-ə qaytarmaq (2) |
| R-8a/b/c | `bbe080d` `8718c61` `3d556f4` | refactor (testlər dəyişmədən) · kateqoriya 17 · məhsul 25 | yönəltmə (2) · 5 mutasiya |
| R-9/R-10 sort | `fc22716` `9a550db` (+`cdb6297`) | 21 hal | 5 DB · baza kilidi · saxlama cütü (ilk cəhd effektsiz — müsbət hal əlavə edildi) |
| R-11/R-12 iş növü | `44d50ef` `da7028b` | 15 hal | Harvest kilidi (2) · baza kilidi · vahid |
| R-13 maliyyə kat. + **seed tək sorğu** | `9312645` `f9d441a` | seed p95 28.7 → **19.0 ms** (A/B) | RLS · 2 DB · sort join |
| R-14 | `38727be` | 16 hal | Labour kilidi (2) · tip filtri · Mühasib VOID (ilk cəhd TS6133) |
| R-15/R-16 günəmuzd | `37c1a37` `dfcd4b5` | **R-t pul formatı**; 13 hal | 3 CHECK (5) · payType · cüt · transformer (3) |
| R-17/R-18 işçi | `f3fde76` `831cf4e` | tam ad unikal; 14 hal | Mühasib tabı (3) · boş mətn · ad |
| R-19/R-20 tərəf | `a50d70f` `a51f09b` | 11 hal · q EXPLAIN 0.551 ms | açar · tip · wildcard (ilk cəhd yaşıl — test datası gücləndirildi) |
| R-21 | `3c929de` | CONVENTIONS K-04 (R-t), K-10 (C10 bağlandı) | — |

**Sübut olunmayan / açıq:**
- **Dev bazasındakı köhnə bağlar seed-sizdir** (R-d: backfill yoxdur, prod data yoxdur) — dev-də test üçün yeni bağ yaratmaq lazımdır.
- **P6** (superadmin «org-a daxil ol») — Faza R-dən sonra ayrıca plan.
- **B3** silmə qaydaları (açıq balans → blok, tarixçə → xəbərdarlıq) — maliyyə ilə; indi hər istifadəçi sətri sərbəst silinir.
- Ölçmələr lokal Docker-dədir, host yüklü (load 7–10 / 8 nüvə) — mütləq rəqəmlər bu şəraitə aiddir.

**3.10 ilə sinxron (növbəti LINT üçün, kanona toxunulmayıb):**
1. R-i: aktiv/deaktiv ayrıca `PATCH /{id}/aktiv` yox, PATCH-in `active` sahəsi; route adları EN (`/v1/fin-categories` və s. artıq EN idi).
2. R-e: dublikat 409 `DUPLICATE` yox, 422 `3.10.5-unique` (CONV:172); ad açarı i/ı/I/İ-ni bir sayır.
3. R-j: `:id` route-ları `farmId` tələb edir.
4. Maliyyə kateqoriyası adı **tiplər arasında** unikaldır (3.10.5 «UNIQUE(org, ad)»); prototip tip daxilində yoxlayır (PROTO:13747).
5. İşçi unikallığı tam addır (ad+soyad, PROTO:13754); 3.10.2-də yazılmayıb.
6. Məhsul kateqoriyası: dublikat 422 yox, mövcuda yönəlir (3.10.2 — uyğundur); rename/silmə yoxdur.
7. Endpoint cədvəli (3.10.3): `/v1/products` yazı route-ları, `/v1/product-categories`, `GET /v1/employees/{id}` və `GET /v1/parties/{id}` farmId ilə.

