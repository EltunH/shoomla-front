---
project: agri-api
created: 2026-09-26
status: active
tags: [owner, qerar, cavab-vereqi]
---

# Owner qərarları — 2

> Yeni suallar və cavablar burada saxlanılır. Əvvəlki §1–§26 [[code-sessions/OWNER-QERARLAR]]-dadır: o fayl arxivdir, tam oxunmur, lazım olan bölmə başlığı ilə tapılır. Nömrələmə §27-dən davam edir ki, «§N» istinadı iki faylda toqquşmasın.
> **Owner cavabı** tək səhifədə — [[code-sessions/CAVAB-GOZLEYIR]]-də «Cavabın:» sətrinə yazılır; sessiya onu buraya köçürür.
> **Qısa saxla:** hər bölmə sual · variantlar · default · ✍️ cavab. Cavab canona (CONVENTIONS/ADR) köçəndən sonra bölməyə ✅ və canon linki yazılır. Mətni təkrar izah etmə.

## 27. 2026-09-26 — Pilot `land`: üslub detalları — ✅ a (bütün modullar)

> §26-nın 5, 7, 8 və 10-cu cavabları `land` modulunda tətbiq olundu ([[code-sessions/PLAN-style]], branch `style-constants`, commit yoxdur). Aşağıdakılar cavablarda açıq deyilməmişdi, ona görə default kimi seçdim. Bax: `src/modules/land/`, `src/common/{constant,pipes,entities}`.

| # | Default | Niyə |
|---|---|---|
| a | Sabit adı cədvəl adından: `farms` → `TABLE_FARMS`; fayl `entities/<modul>-entity.constant.ts` (`land-entity.constant.ts`); açarlar `name` · `columns` (entity property → sütun) · `enumTypes` | Tək/cəm təxmin edilmir. ILoyal-ın `account-entity.constant.ts` quruluşuna uyğundur |
| b | Base sütunlar `common/entities/base-entity.constant.ts` → `BASE_COLUMNS` | Hər cədvəldə `org_id`, `created_at`… təkrarlanmasın |
| c | UQ adı şablonla (`` `UQ_${TABLE_FARMS.name}_${BASE_COLUMNS.orgId}_…` ``); `@Unique` sahələri tipli funksiya ilə: `(farm: FarmEntity) => [farm.orgId, farm.clientUuid]` | Property adı da string olmur. Adlar köhnə literal-larla 6/6 eynidir |
| d | Hər `@Column`-da `nullable` açıq yazılır | Sənin ILoyal nümunən belədir |
| e | `ROUTES` qlobal (`common/constant/routes.constant.ts`), resurs başına `{ root, id, <alt yol> }`; path param `id` qalır | `farmId`-ə dəyişmək OpenAPI kontraktını dəyişərdi |
| f | `UUID_PARAM_PIPE` — tək instansiya, `common/pipes/uuid-param.pipe.ts` | 64 × `new ParseUUIDPipe({ errorHttpStatusCode: 422 })` əvəzinə |
| g | `OPENAPI_TAG.land` və `FARM_SCOPE.query/body` (101 × `{ from, name: 'farmId' }` əvəzinə) | Cavablarda adı çəkilməmişdi, amma eyni «literal yox» şikayətinə aiddir |
| h | Sətir eni repo üslubundadır (~110), prettier-80 deyil | Toxunulmamış fayllar da prettier-ə uyğun deyil (yoxlanan 6/6). Prettier işlətmək toxunulmamış kodu da yenidən formatlayardı |

**Sual:** pilot bəyəndiyin kimidirsə, qalan 10 modula eyni üslubla yayım (qalan: `@Entity` 38 · `@Controller` 33 · `@Param` 57 · UUID pipe 55 · `FarmScoped` literal 90). Fərq varsa hansı bənd?
**✍️ CAVAB:** a — owner 2026-09-26: «tək land modulu yox, bütün modullar o cür yazılmalıdır» → icra olundu: [[code-sessions/PLAN-style]] D (T-20…T-25).

## 28. 2026-09-26 — Relation sınağı (§26 q.6) — ✅ a (lazım olanda)

`PlantingLoss → Planting` `@ManyToOne` + tərs `@OneToMany`, JoinColumn cədvəlin bütöv FK-sı üzrə (`org_id, farm_id, planting_id` → `FK_planting_losses_plantings`), `createForeignKeyConstraints: false` (FK migration-dadır, K-09). Test: `test/plantings/planting-loss-relation.spec.ts`.

| Ölçü | Nəticə |
|---|---|
| Loss → planting, planting → losses yüklənir | ✅ 3/3 test |
| Join şərti | 3 sütun: `"planting"."org_id"="loss"."org_id" AND …"farm_id"… AND "planting"."id"="loss"."planting_id"`. Mutasiya (org və farm çıxarıldı) → join testi qırmızı |
| Başqa org (RLS) | ORG_B heç bir tərəfi görmür |
| Mövcud testlər | `plantings` + drift + `tenancy` (2-org batareyası daxil): 1226 keçdi; tək xəta test bazasındakı `sales` sütunlarıdır (mühit) |
| Ölçülməyən | Relation yükləməsinin əl ilə yazılmış join-dən sürəti — rəqəm yoxdur, iddia da yoxdur |

**Default (Claude):** relation yalnız bir oxunuşa lazım olanda əlavə olunur, hər FK-ya mexaniki yox (K-01, K-08 «relation hər query-də şüurlu seçilir»). JoinColumn həmişə bütöv kompozit FK üzrə qurulur, `createForeignKeyConstraints: false`. Hazırda relation-u işlədən query yoxdur, relation yalnız sınaq testində işlədilir.
**Sual:** hər FK-ya relation istəyirsən, yoxsa default (lazım olanda)?
**✍️ CAVAB:** a — owner 2026-09-26 (CAVAB-GOZLEYIR «1a»).

## 29. 2026-09-26 — [[code-sessions/CAVAB-GOZLEYIR]] cavabları — ✅

Owner: «tək land modulu yox, bütün modullar o cür yazılmalıdır» · «CAVAB-GOZLEYIR-də kodda olanlar və sənin əsaslanaraq verdiyin cavablar yaxşıdır, qalsın».

| Bölmə | Cavab |
|---|---|
| §27 üslub | **a — bütün modullar** `land` pilotunun üslubu ilə yazılır → [[code-sessions/PLAN-style]] D bölməsi |
| §28 relation | **a** — yalnız bir oxunuşa lazım olanda; JoinColumn bütöv kompozit FK üzrə |
| §16–§22, §24, §25, §23 Q2 (arxiv [[code-sessions/OWNER-QERARLAR]]) | **a — kodda işləyən default-lar qalır** — ~~§16 Q2/Q4/Q5/Q6 üçün~~ owner 2026-09-30 bunu düzəltdi: onların yazılı cavabları (b/a/b/b) tətbiq olunur → §30 |
| CAVAB-GOZLEYIR §8 (Claude-un texniki qərarları) | qəbul |
| **§23 Q1 — frontend-i kim yazır (A4)** | ~~**açıq qalır** — default yoxdur, bu cavab onu bağlamır~~ → §33 (2026-10-05) → **§46 (2026-10-19): birlikdə** (LINT 2026-10-20) |

## 30. 2026-09-30 — MVP-1 audit-dən çıxan cavablar — ✅

Mənbə: [[syntheses/mvp1-backend-audit-2026-09-30]] §A. Sual verildi, owner cavab verdi (AskUserQuestion).

| Sual | Cavab | Tətbiq (Claude-un oxuyuşu) |
|---|---|---|
| §16 cavabları koda tətbiq olunmayıb; 09-26 «kodda olanlar qalsın» onları ləğv etdi? | **Yox — yazılı cavablar tətbiq olunsun:** Q2 = b · Q4 = a · Q5 = b · Q6 = b (Q1 = a, Q3 = a dəyişmir) | **Q4:** yalnız `GET /v1/parcels` siyahısı Operatora açılır (`LandSubject.PARCEL_LIST`), cavab sahələri tam; kart/tarixçə/cərgələr bağlı. **Q2:** `wageTotal`, `rate`, `wageShare` Operatora görünür; material `value`, işçi `salary`, kateqoriya `rate` yox. **Q5:** ölçülən işin faktı 0 ola bilər; yığımın faktı sortların cəmidir, dəyişmir. **Q6:** gələcək tarixli sətir tamamlanır; anbar hərəkəti və haqq hadisəsi planın gününü daşıyır. |
| Nağd satışda müştəri məcburi olsun? | **İxtiyari qalsın** | 3.08:103 nisyədə məcburi, nağdda ixtiyari kimi yazıldı; kod dəyişmir |
| MVP-2 sırası | **Təklif olunan sıra** | [[code-sessions/PLAN-mvp2]] W0…W6 |
| **W1 `org_settings` indi və hansı səviyyədə?** (3.16.2 «org singleton» ↔ 3.17 «bağ-bağ ⏳») | **İndi et, bağ-bağ** («bunu əvvəldə demişdim, bağ-bağ olsun») | Cədvəl **`farm_settings`** (UNIQUE `(org_id, farm_id)`), endpoint `GET/PATCH /v1/farm-settings?farmId=`; sütunlar yalnız oxuyanı olanlar: `timezone`, `norm_pct`, `dose_pct`; qalanı (terminologiya, start point, PHI, R-52 …) oxuyanı gələndə. «Bu gün» bağın öz qurşağındadır. |
| Alacaq aging bazası | **Borc yaşı (qeydin tarixindən)** | Hər açıq nisyə satış və açılış qalığı öz tarixindən yaşlanır (FIFO ilə ödənilən hissə çıxılır); `due_date` ayrıca «gecikib N gün» çipi verir (R-28, blok yox); ödənilməli tərəf №49 ilə **bu dalğada yoxdur** — [[code-sessions/PLAN-mvp2]] W2 |
| Kassa jurnalında `q` axtarış | **«Prototipdə necədirsə, ya prototipə yaxın»** | Prototip «təsvir + tarix + kassa + məbləğ» axtarırdı (Regression Checklist №65); API sətrinə `description` əlavə olunacaq — [[code-sessions/PLAN-mvp2]] M0.4b |
| Audit ekranında `farm_id IS NULL` (təşkilat səviyyəli) sətirləri kim görsün? | **Yalnız «Bütün bağlar» scope-lu istifadəçilər** (spesifikasiyanın təklifi, fail-closed) | 3.15.4 qayda 7 təsdiqləndi; `GET /v1/audit` bu qaydaya görə yazılacaq ([[code-sessions/PLAN-mvp2]] W2.7) |
| Aqronomiya `to-work-entry` (3.11 ⏳) | **Qurma; frontend tövsiyədən doldursun** | Server semantikası icad olunmur; siyahı cavabı bağ, kvartal və mətni onsuz da daşıyır; iş qeydi əvvəlki kimi `POST /v1/work-entries` ilə yaranır. Sonra owner istəsə əlavə olunar. |

**Ziddiyyət təmizliyi (owner göstərişi 2026-09-30: «ziddiyyət olmasın»).** `org_settings` → `farm_settings` və «per-org» → «per-bağ» bu fayllarda düzəldildi: `3.16-cross-cutting` (entity, 2 endpoint, 3 validasiya sətri, UI səthi, `phi_mode` scope, yeni Refit + «✅ Kodda»), `3.17-er-hub` (ER cədvəli, siyahı, LINT-3, `cfgLockDate`, «bağ-bağ ⏳» sualı bağlandı), `3.10-registry`, `3.00-evrensel-qaydalar`, `CONVENTIONS` K-16 və §20.6, `glossary`, `07-layihe-teqvimi`, ADR-0013 (cache cədvəli), `ACIQ-SUALLAR` və `resume` (tarixçə sətirləri üstündən xətt çəkilib, silinməyib). **Toxunulmadı (tarixçə):** 3.16/3.10 köhnə «Refit» qeydləri, `PLAN-finance/-materials/-field-work/-plantings/-registry` (o vaxtın faktını yazır), `Sessions/` arxivi.


## 31. 2026-10-01 — Code review düzəlişləri üçün cavablar — ✅

Mənbə: [[syntheses/code-review-2026-10-01]]. Sual verildi, owner cavab verdi (AskUserQuestion). İcra planı: [[code-sessions/PLAN-review-fixes]].

| Sual | Cavab | Tətbiq (Claude-un oxuyuşu) |
|---|---|---|
| Git iş axını | **Branch + hər alt-task commit** | `review-fixes` branch-ı; push və `main`-ə merge yalnız sonda owner icazəsi ilə |
| M4 — A→B köçürməsini kim ləğv edə bilər? | **Hər iki bağ scope-da olmalıdır** | Ləğv yaradılışla eyni qaydaya tabedir; bir tərəfin scope-u → 403 `FORBIDDEN_SCOPE` (3.09 susurdu; §21 «ləğv olunur» qalır) |
| M5 — əks istiqamətli pul adla bağlanmış borcu yenidən açanda hansı açılır? | **Son ödənişin bağladığı borc** | `allocateDebts`: hovuz mənfiyə düşəndə çatışmazlıq ən son ödənişin adlı örtüyündən geri alınır; Σ açıq = balans |
| M17 — Operatorun əl ilə tarifi | **Operator tarifi dəyişə bilməz** | Operatorun sətrində tarif kateqoriyanın tarifidir (cinsə görə); Operator `rate` göndərsə 422; Mühasib/Menecer/Sahib dəyişə bilər (3.06 q.6 «manual override» yalnız onlara) |
| A-5 — §16 Q2=b ↔ 04:186 (kateqoriya tarifi gizli) | **Q2=b qalib** | 04:186-dakı «kateqoriya `rate` gizli» çıxarılır; kod dəyişmir |
| Gələcək tarixli işin ödənilmiş maaşı (§16 Q6=b-nin pul tərəfi) | **Olduğu kimi qalsın** | Pul bu gün çıxır, hadisə planın gününü daşıyır — qəbul edilmiş davranış |
| H5 — DB rolları | **Yalnız kod** | API env-i migrator parolunu tələb etmir; migratorun NOSUPERUSER olması hostinq işidir → ADR-0012 «Düzəliş» qeydi; dev bazasına toxunulmur |
| CONVENTIONS ↔ kod (K-08 kilid sırası, K-06 bölgü yeri, K-08 maliyyə yazı qapıları) | **Mətni koda uyğunlaşdır** | K-08-ə real kilid sırası; K-06-ya «borc bölgüsü saf TS funksiyasıdır, unit testlə qorunur»; açılış borcunu yazan servis qapılar siyahısına |
| K-19.3 — login iki qısa transaction (bcrypt bağlantısız)? | **Bir transaction qalsın** | H4 düzəldilmir (qəbul edilmiş risk): bcrypt bağlantı tutulu ikən işləyir. Yumşaldılır: hovuz ölçüsü + acquire timeout (H3) + atomik sayğac (M1). K-19.3-ün «login transaction açmır» mətni koda uyğunlaşdırılır. **İtən:** login dalğası hovuzu bcrypt müddətinə tuta bilər |
| DB müvəqqəti çatışmazlığı (hovuz dolu, lock/statement timeout, deadlock) | **Yeni kod 503 `UNAVAILABLE`** | 3.0.2 reyestrinə əlavə; 500 defekt üçün qalır |

## 32. 2026-10-02 — Review Dalğa 3-dən sonra — ✅

Sual verildi, owner cavab verdi (AskUserQuestion).

| Sual | Cavab | Tətbiq (Claude-un oxuyuşu) |
|---|---|---|
| Git əməliyyatları | **Bu sessiyada et; push/merge olunmayanı et** | `review-fixes` → `main` ff-merge + push iki dəfə (`8096114`, `c4aa601`) |
| Deadlock dövrü bağ → kvartal → material → bağ (K-08, kod izi) | **Düzəlt** | Əvvəl deterministik reproduksiya testi, sonra bütün yazılar bir qlobal sırada kilid alır (bağ → kvartal → material); alış və tamamlama yolları yenidən sınanır. [[code-sessions/PLAN-review-fixes]] RF-36 |
| Dev bazasında 5 migration | **İşlət** | `yarn migration:run` → 76/76 (2026-10-02 15:39) |
| A2.7 audit ekranı: `from`/`to` | **Dəqiq an** | ISO 8601 vaxt + qurşaq; server qurşaq təxmin etmir; verilməsə `now() − 1 ay … now()` |
| A2.7: PLATFORM sətrində müştəri nə görür | **Yalnız «Platforma»** | `actorKind = PLATFORM`; adminin adı/id-si müştəri cavabında yoxdur (superadmin ekranında qalır) |
| A2.7: «Rədd» qrupu | **`rejected` filtri** | `true` = `error_code IS NOT NULL` (403 rəddləri, uğursuz login), `false` = onlarsız, yoxdursa hamısı |
| A2.7: `q` axtarışı 300 ms büdcəni aşır | **pg_trgm indeksi** | `IDX_audit_entries_search_trgm` + `(org_id, actor_id, occurred_at)` |
| A2.7: RLS altında trigram işləmir (ILIKE leakproof deyil) | **SECURITY DEFINER funksiya** | `audit_search_page`, org yalnız `app.current_org`-dan; ADR-0012 «Düzəliş 2026-10-02» |
| Dev bazasında `AddAuditSearchIndexes` | **İşlət** | 77/77 (2026-10-02) |
| Tək `from` gələcəkdə | **422** | `3.15.5-range`, `to` defoltu = indi |
| 1–2 hərfli `q` | **Minimum 3 hərf** | `q` < 3 → 422 |

## 33. 2026-10-05 — Sessiya başlanğıcı: git, sıra, flake, frontend — ✅

Sual verildi, owner cavab verdi (AskUserQuestion).

| Sual | Cavab | Tətbiq (Claude-un oxuyuşu) |
|---|---|---|
| `main`-ə tam birləşmiş 7 lokal + 2 remote branch | **Lokal + remote sil** | `git branch -d` 7 branch, `git push origin --delete sales review-fixes`; indi yalnız `main` (2026-10-05) |
| Növbəti işin sırası | **Flake → W3a** | Hər biri `main`-dən ayrılan yeni branch-də |
| `audit-list-cost.spec` flake-i (yüklü maşında 75 ms tavanı aşır) | **Ayrıca script** | Cost spec-lər `yarn test:cost`-a çıxır, yüksüz tək işləyir, CI-də ayrıca addım; ms tavanları dəyişmir |
| §23 Q1 — frontend-i kim yazır | ~~**Claude yazacaq, amma dizayn işi hələ gedir**~~ → **§46 (2026-10-19): **birlikdə** — komandadakı frontend developer əsas ekranları, Claude ayrı modulları və testləri yazır** | `agri-web/` hələ başlanmır; dizayn bitəndə ayrıca plan + texnologiya seçimi (LINT 2026-10-20) |
| W3a — Aqronom tövsiyə formasında kvartalı haradan seçir (`LandSubject.PARCEL_LIST` = yox idi; 3.11.9 ⏳) | **«PARCEL_LIST READ ver»** (owner 2026-10-05) | Aqronom yalnız `GET /v1/parcels` siyahısını oxuyur; Land nav, kart, tarixçə, cərgələr bağlı qalır; başqa heç nə açılmır (`rbac-matrix.ts`, `parcels.spec`) |
| `8dee72e` push | **Push et** | `origin/main` = `8dee72e` |
| W3a (`4c21e10` + `783f12c`) | **Merge + push** | ff-merge, `origin/main` = `783f12c`, branch silindi |
| «Bütün bağlar» Aqronomu (və LAND-sız rollar) bağ seçə bilmir | **`/me` əlçatan bağları qaytarsın** | `GET /v1/auth/me` hər istifadəçiyə görə bildiyi bağların yalnız `id` + `name`-ini qaytarır (scope-a görə); kontrakt dəyişikliyi |
| `/me` `farms`-da arxivlənmiş bağlar | **`status` sahəsi əlavə et** | `farms: {id, name, status}[]`, arxivlənmişlər daxil (`GET /v1/farms` kimi); siyahı səhifələnmir — 1000 bağda 0.55–0.75 ms (Claude seçdi, K-19 ölçməsi) |
| `/me` bağları (`7d58ce8` + `117fac7`) | **Merge + push** | `origin/main` = `117fac7`, branch silindi |
| `audit-list-cost` yüklü maşında tək işləyəndə də bir dəfə 79.58 ms (tavan 75) | **Belə qalsın, CI-yə bax** | Kod dəyişmir; CI runner-də sabit keçirsə bağlanır |
| M0.4b: köçürmə sətrində scope-dan kənar digər bağın **adı** görünsün? | **Olar, ad görünsün** | Eyni org daxilində; əvvəl yalnız `counterFarmId` görünürdü |
| M0.4b: bir bağda ildə neçə kassa qeydi | **5 000-dən az** | 22 000 sintetik sətir ≈ 4+ il; indekssiz axtarış kifayətdir, `audit_search_page` forması (K-19.2) qurulmur — qayda indeks lazım olanda tətbiq olunur, ölçmə spec-ə yazılır |
| M0.4b (`43bba30`…`2edddde`) | **Merge + push; bundan sonra review + tam test yaşıl olan iş sorğusuz merge + push** | `origin/main` = `2edddde`; daimi icazə (remote branch silmə, force-push istisna) |

## 34. 2026-10-06 — W4 (aylıq maaş + maya/mövsüm) sualları — ✅

Sual verildi, owner cavab verdi (AskUserQuestion). Suallar və variantlar: [[code-sessions/W4-SUALLAR]].

| Sual | Cavab | Tətbiq |
|---|---|---|
| Q1 maaş borcu kimin adına | **a — işçinin öz balansı** | ödəniş `EMPLOYEE` (işçi, bağ) üzrə, FIFO (R-24) |
| Q2 maaş tarixi | **a — xərc ayın son günü, kassa ödəniləndə** | MW- borc ayın son günü (cari ay → bu gün), ödənən hissə ÖD bu gün (§31 presedenti) |
| Q3 maaş məbləği | **a — kartdakı maaş, dəyişdirilə bilər** | fərqli məbləğ → qeyd məcburi; ayın davamiyyət günləri yanında göstərilir |
| Q4 bağlanmış sezonun köhnə məhsulunun satışı | **a — öz məhsulunun sezonuna** | default = sortun qalığı olan ən köhnə sezon; R-07a-dan satış üçün istisna |
| Q5 yığımsız sezon «Ziyan» | **c — maya «—», «Ziyan» adı yox** | owner Ziyan jurnalını sonra qurub verəcək → onda yenidən baxılır |
| Q6 avans/tutulma | **a — avans maaşdan avtomatik çıxılır** | ayrıca tutulma növü yox; cərimə = Q3 a ilə məbləğ + qeyd |
| Q7 vergi/sığorta | **a — kapsamdan kənar** | istəsə adi Məsrəf qeydi |
| Q8 işdən çıxanın son maaşı | **a — default** | `employees.left_on`, həmin ay siyahıda qalır |
| Q9 sistemdən əvvəlki aylar | **a — default** | «Köhnə qeyd» seçimi, ay möhürü |
| Q10 dövr kilidi R-52 | **a — default** | ayrıca dalğa, W4-dən sonra, W6-dan əvvəl |
| Q11 R-07c məcburi artıq sərf | **a — default** | 23.09 mənası: həmin məhsulun mayasında, izahatda ayrıca növ |
| Q12 gəlir xülasəsində orta maya | **a — default** | ümumi orta maya göstərilmir, marja sort-sort |
| Q13 sezon tarixlərini kim dəyişir | **a — default** | yalnız Sahib |
| W4b: ümumi xərcin sahə bölgüsü kvartalların indiki vəziyyətinə görə (tarixçə yox) | **İndilik olar, ⏳ qalsın** | kvartal yaradılma/arxiv tarixi və məhsul tarixçəsi sonra |
| Bir bağda kvartal sayı | **60-dan çox** | maya ölçmələri və cost spec ≥ 60 kvartal (böyük hal 120) üzərində; explain/categories büdcəyə salınmalıdır |
| W4b M2: «cavan kvartal» (R-07e) hansı ilə yoxlanır | **Məhsulun yığıldığı il** | sezon iyul–dekabrda başlayırsa məhsul ili = başlanğıc ili + 1, yanvar–iyunda = başlanğıc ili (R-07e hərfindən fərq) |

## 35. 2026-10-07 — W4a review-dan sonra — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Bir bağda aylıq maaşlı işçi sayı | **20–50** | sətir-sətir yazı qalır (batch yox); `salary-cost` 50 sətir halı ölçülür; `SALARY_LIMIT.rows` 100 qalır |
| Silinmiş işçinin ödənişinin / maaşının ləğvi | **Qadağan — 422** | `PaymentService.cancel` və MW- ləğvi əvvəl işçi kilidini alır (K-08: işçi → bağ); silinmiş işçidə 422. Tərəf (party) silinməsində eyni boşluq `main`-də var — ayrıca iş |
| Maaş yazısının toplu yazısı (50 ödənişli sətir p95 380–811 ms, org ÖD- sayğacını tutur) | **Lazım deyil — qəbul olunur** (ayda bir dəfə) | sətir-sətir qalır; açıq işdən silindi |

## 36. 2026-10-07 — W5 machinery + yanacaq sualları — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| R-39 sürücü saatlıq haqqı W5-ə girsinmi | **Yox — ayrıca dalğa** | W5 yalnız sürücünü qeyd edir; payMode/hourRate + ₼/motor-saat borcu sonra |
| Yanacaq alışını kim yazır | **Sahib + Menecer** | MA- alışı ilə eyni (R-01 kassa qapısı) |
| Səhv YN alışı | **Sahib ləğv edir, partiyadan verilmə yoxdursa** | pul kassaya qayıdır (MA- R-13 kimi) |
| Çəndən çənə köçürmə | **Yox, v1-də yox** | W5b.13 plandan çıxır |

Texniki qərarlar (24 bənd) → [[texniki-hesabat/03-modullar/3.12-machinery]] §3.12.10 «Qərar reyestri».

## 37. 2026-10-09 — W5b review-dan sonra — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Sayımdan sonra səhv YN alışının ləğvi | **Ləğv olsun + yeni sayım** | partiyadan verilmə yoxdursa ləğv keçir (pul kassaya); sonrakı sayım partiyanı hesablamışdısa çən «yenidən sayılmalıdır» siqnalı alır (törəmə, saxlanmır) |
| Bağlı yanacağı olan PENDING iş sətrinin ləğvi | **Qadağan — 422** | sətir tamamlanmalıdır («Baxıldı·Yarımçıq» daxil); yanacaq xərci itmir |

## 38. 2026-10-10 — Silinmiş tərəfin balansını dəyişən ləğv — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Silinmiş tərəfin (müştəri/təchizatçı) balansını dəyişən sənədin ləğvi | **Qadağan — işçi kimi (§35)** | 422 (`3.9.5-payee` ödəniş, `3.8.5-party` hadisə/alış); balansa toxunmayan (nağd/ödənilmiş/retro) sənəd ləğv olunur; artıq ləğv olunmuş → 409 |

## 39. 2026-10-10 — Claude Startups müraciəti: brend, AI funksiyaları, Anthropic bəyanatları — ✅ (canona köçməyib)

> Claude Console-da `orxan@shoomla.az` ilə «Shoomla» API organization-u yaradıldı (Small or medium business, Azerbaijan) və Startups proqramına müraciət hazırlanır. Owner bu cavabları verdi. **Ziddiyyətlər:** ad → [[concepts/app-name-research]] (Shoomla rədd edilmişdi); məhsulda AI → [[log]] (scope-dan kənar idi). Owner qərarı yenidir, köhnə qeydləri əvəz edir.

| Mövzu | Owner cavabı |
|---|---|
| Məhsulun adı | **Shoomla — qəti.** Domen `shoomla.az`, şirkət maili `orxan@shoomla.az`. Landing canlıdır (`www.shoomla.az`, AZ/EN, məxfilik siyasəti, demo formu → Brevo, `info@shoomla.az`); DNS Cloudflare-də, domen online.az-dan; mail Zoho |
| Hüquqi forma | **Fərdi sahibkar (VÖEN)**, MMC yox; qeydiyyat **20.08.2024** |
| Komanda | 2 nəfər: backend + devops (owner) · frontend developer (frontend bölgüsü → §46: birlikdə) |
| İlk müştəri | Şamaxıda hazır bağ — məhsul hazır olandan sonra **ödənişsiz pilot** |
| Məhsulda AI (Claude API) | **Olacaq:** ① AI aqronom köməkçisi · ② təbii dildə sual/hesabat (ferma datası üzərində) · ③ qaimə/sənəddən data çıxarma. Development-də Claude Code |
| Bəyan edilən ölkələr | Azərbaycan + BƏƏ, Polşa, Ukrayna. **Rusiya yox** |
| Anthropic sualı: hüquqi/tibbi/maliyyə məsləhəti istehlakçıya | **No** |
| Anthropic sualı: 18 yaşdan kiçik istifadəçilər | **No** |

**Məcburi xatırlatma (Claude üçün):** AI funksiyası planlananda və ya kodu yazılanda owner-ə bunları xatırlat:
1. Funksiya **hüquqi, tibbi və ya maliyyə məsləhəti** verirsə (kredit, vergi, investisiya, «bu xərci et/etmə» tövsiyəsi; insan sağlamlığı, məsələn pestisid zəhərlənməsi) → Console-dakı «No» bəyanatı yanlış olur. Əvvəlcə Console-da cavabı yenilə və Usage Policy-nin yüksək riskli tələblərini tətbiq et (insan yoxlaması, disclaimer).
2. **Dəstəklənməyən ölkə** (Rusiya, Krım/Donetsk/Luhansk/Xerson/Zaporojye və [anthropic.com/supported-countries](https://www.anthropic.com/supported-countries)-də olmayan hər yer) → AI endpoint-lərində geo-check; adi FMS funksiyaları açıq qalır.
3. 18 yaşdan kiçik istifadəçi auditoriyası yaranarsa → bəyanatı yenilə.
4. Yeni bazar ölkəsi → Console-da ölkə siyahısını yenilə (məs. Türkiyə hələ yazılmayıb).

**Müraciət göndərildi: 2026-10-10** (Console org «Shoomla», `orxan@shoomla.az`; founded Aug 2024, Not yet raised, AI xərci 81-100%). Səhifə: «up to 72 hours» ərzində qərar. Qeyd: Team + $1K təklifi müraciət günü «over capacity» idi.

~~Açıq:~~ ✅ LINT 2026-10-20 icra olundu: ad qərarını [[concepts/app-name-research]] və [[resume]]-də, AI qərarını [[log]]-dakı «scope-dan kənar» qeydinə qarşı düzəlt; Şamaxı pilotunu [[index]]-ə əlavə et.

## 40. 2026-10-10 — W6 sualları + R-52 sırası — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| R-52 dövr kilidi ilə W6-nın sırası | **Əvvəl R-52** (§34 Q10 təsdiqləndi) | R-52 ayrıca dalğa indi; W6 ondan sonra |
| Təchizatçı borcu gecikmə xəbərdarlığı | **Bəli — material (MA-) + yanacaq (YN-) nisyə alışları** (son tarix artıq yazılır) | W6a.5b; xərc/sərmayə formasına tarix əlavə olunmur. İlk cavab («yalnız alacaq») yanlış faktla verilmişdi — Claude düzəltdi |
| Xəbərdarlığa «gördüm / gizlət» | **Yox** | cədvəl yoxdur, W6a.8 çıxır |
| Doza kənarlaşmasının görünmə dövrü | **Norma-altı ilə eyni dövr** (default 7 gün, seçilə bilən) | |

## 41. 2026-10-10 — R-52 dövr kilidi sualları — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Çox bağlı təşkilatda kilid | **Hər bağın öz tarixi + «hamısına eyni» düyməsi** | `farm_settings.lock_date`; R52.3b `farmIds[]` |
| Bağlanmış ayda istifadə olunmuş materialın gec qiyməti | **Yox — aç, yaz, yenidən bağla** | price-override R-52 ilə qorunur |
| Bağlanmış tarixli, icra olunmamış (PENDING) planın ləğvi | **Bəli** (pula toxunmur) | iş sətrinin ləğvi EXEMPT |
| Kilid qoyanda açıq işlər | **Sayını göstər, bağlamaq olsun** | R52.3c `openItems` sayları |

## 42. 2026-10-13 — W6a K-19: ehtiyat payı yüklü masaüstündə keçmir — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| `alerts-cost.spec` `list.all` p95 236 ms (yük 1.7–2.2, redaktor + brauzer açıq) — 300 ms büdcəsindən aşağı, 75 % ehtiyat tavanından (225 ms) yuxarı; sakit hostda p95 153 ms keçir | **Merge et, qeydə al** — büdcə hər ölçmədə ödənir; yüklü hostda tavanın keçməməsi bilinən həddir (ALINMADI №93 kimi); spec sərt qalır, tavan qaldırılmır, istisna yoxdur; saxlanan sayğac (K-19.4 ②) rədd | `w6a-alerts` → `main`; 3.13 «Kodda» K-19, CONVENTIONS K-20.10 |

## 43. 2026-10-14 — W6b dashboard sualları — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Db3: Müşahidəçi «Davamiyyət — cari ay» kartını görsün? (spec 3.14 göstərir, matris VIEWER `ATTENDANCE` = NONE, RBAC_PENDING) | **Görməsin** — matrisə uyğun bağlı; matris açılanda kart və siqnallar avtomatik görünür; spec düzəlir | `readsTabel` (matris xanası); 3.14 düzəlişi |
| Db1: `farmId=all`-da müxtəlif qurşaqlı bağlar üçün il/ay | **Bir tarix — ən tez yeni günə keçən bağın günü** (qrafik, il, davamiyyət ayı bir başlıq altında); keçid saatlarında `all` bağların ayrı rəqəmlərindən fərqlənə bilər — qəbul | `dashboard-window.helper.ts`; 3.14.10.4 |

## 44. 2026-10-14 — §42-nin şərti yüklü hostda pozuldu — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Post-split `alerts-cost`: yük 2.1→3.0-da `list.all` p95 363 ms, `summary.all` p95 318 ms (büdcə 300 ms özü keçildi); yük 2.09→1.61-də 201 / 180 ms; EXPLAIN planları split-dən əvvəlki ilə eyni | **Serverə qədər gözlə** — §42 qalır, şərti dəqiqləşir: büdcə **sakit hostda** ödənir; hosting (A2) qurulanda real serverdə ölçülür, keçərsə owner qərarı ilə optimizasiya; saxlanan sayğac (K-19.4 ②) indi yox | `main` = `62ba099`; CONVENTIONS K-20.10 rəqəmləri |

## 45. 2026-10-19 — Məhsul adı Shoomla — ✅

| Sual | Cavab | Kodda |
|---|---|---|
| Məhsul hansı adla çıxır? | **Shoomla** (owner 2026-10-19, açıq qərar). K-17-dəki «`agri-api` müvəqqəti texniki ad» bağlandı | ~~branch `rename-shoomla`~~ → ✅ merge `f0acb73` (2026-10-19, `main`); CONVENTIONS K-17 sətri |
| Əhatə | Compose layihəsi/konteyner/volume `shoomla-…`; DB `shoomla` / `shoomla_test`, rollar `shoomla_app` / `shoomla_migrator` (`.env.example` + lokal `.env`, parollar dəyişmədi); `applicationName` `shoomla-api` / `shoomla-migrator`; paket `shoomla-api` («Shoomla FMS backend API»); e-poçt «Shoomla — hesabınız yaradıldı» / «Shoomla sistemində…» / «Shoomla — parolun bərpası» (qalan mətn eyni); OpenAPI «Shoomla FMS API»; CSV `shoomla-lease-register-<gün>.csv`; JWT auditoriyaları `shoomla/access` · `/refresh` · `/reset` · `/platform` · `/platform-org`; metadata açarları `shoomla:…`; test ünvanları `@shoomla.test` | 3.01, 3.04, ADR-0012/0016 sətirləri, SESSION-STATE «Mühit» |
| Mühit | Dev DB və Redis (owner: boşdur) silinə bilərdi — silindi: `agri-postgres`, `agri-redis-cache`, `agri-redis-queue` + `agri_agri-pgdata`, `agri_agri-redis-queue-data`; ad toqquşması üçün köhnə, əlaqəsiz `shoomla-postgres` (postgres:16) və onun anonim volume-u da silindi. Yeni konteynerlər compose ilə qaldırıldı | — |
| Nə `agri` qalır, niyə | Tətbiq olunmuş migration-lar (K-09, dəyişməz; SQL ada bağlı deyil: rol `DATABASE_USER` env-dən gəlir, `agri` yalnız şərhdədir); prototip faylı `agri FMS.dc.html` (real fayl adı); qovluq adları `agri-api`, `~/Documents/Projects/agri`, vault `agri`; git remote; tarixi ölçmə qeydləri (`agri_test`-də ölçüldü) və sessiya jurnalları — tarixçədir, toplu dəyişdirilmir | — |
| Köhnə tokenlər | Auditoriya dəyişdiyi üçün əvvəl verilmiş `agri/…` tokenləri rədd olunur — prod olmadığı üçün təsiri yoxdur | — |

**Qeyd (LINT 2026-10-20):** vault-da tarixi/spec başlıqlarındakı məhsul adı «agri FMS» (`texniki-hesabat/*` title-ları, `resume`, prototip faylı `agri FMS.dc.html`) toplu dəyişdirilmir — owner istəyənə qədər qalır. **Owner-ə sual:** spec başlıqları da «Shoomla FMS» olsun? (default: qalsın)

## 46. 2026-10-19 — Vault audit-dan sonrakı qərarlar — ✅

| Sual | Cavab | Nə edilir |
|---|---|---|
| A4: frontend-i kim yazır (5 səhifədə 5 fərqli cavab idi) | **Birlikdə** — komandadakı frontend developer əsas ekranları yazır, Claude ayrı modulları və testləri yazır | OWNER-QERARLAR §A4, §29, §33, §39, ACIQ-SUALLAR:59, 07:16 bu cavaba uyğunlaşdırılır |
| Qeydi (iş, yığım, xərc) olan kvartal / əkmə silinsinmi | **Yox — yalnız arxivlə**; qeydi olmayanlar əvvəlki kimi silinir | yeni iş: arxiv statusu + silmə qorunması (land, plantings) |
| Bank köçürməsi kassadan çıxılır | **Hər bağa bank hesabı** — kassa və bank ayrı, bank köçürməsi kassanı dəyişmir, bankın öz balansı | yeni iş: bank hesabı (finance/accounts), R-01 overdraft yalnız kassada |
| Pilotdan əvvəl nə edilir | **Deploy-a hazırlıq**: Dockerfile, backup + bərpa məşqi, monitorinq/alert, real Brevo + SPF/DKIM, prod konfiqi | növbəti dalğa; mühasib ixracı, onboarding idxalı, PHI/kassa sayımı hələlik seçilməyib |

## 47. 2026-10-20 — Deploy-a hazırlıq: bölgü, Postgres, ünvan — ✅

| Sual | Cavab | Nə edilir |
|---|---|---|
| İş bölgüsü (2026-09-23 «hosting/deploy/backup owner-in işidir» qərarını dəqiqləşdirir) | **Claude repo-da yazır və lokalda sınayır; server, DNS, sirlər və serverdə işə salmaq owner-dədir** | Dockerfile, prod compose, reverse proxy/TLS, backup + bərpa skriptləri, runbook, prod env şablonu — branch `deploy-readiness` |
| Postgres harada | **Droplet-də, docker-də** (ADR-0007) — gündəlik `pg_dump` serverdən kənar yaddaşa + bərpa məşqi; PITR yoxdur | managed Postgres rədd |
| Ünvan (D31) | **app + api subdomenləri** — `APP_PUBLIC_URL=https://app.<domen>`, API `https://api.<domen>`; domen owner-dən (prod env-də dəyişən) | CORS / link konfiqi buna görə |

## 48. 2026-11-03 — Dizayn ↔ kod ziddiyyətlərində qayda — ✅

| Sual | Cavab | Nə edilir |
|---|---|---|
| Dizayn sessiyasında 17.10-da «prototip + dizayn wiki KANONDUR, backend sonra uyğunlaşır» deyildi (`claude_design_logic_view/wiki/Decisions.md:26`). Bu, vault iyerarxiyasını (OWNER-QERARLAR > ADR > CONVENTIONS > spec; [[texniki-hesabat/_konvensiya]] §0 b.6) tərsinə çevirir. Hansı qayda keçərlidir? | **Kod (və vault spec-i) indiki halında qalır.** Bütün uyğunsuzluqlar əlaqəli fayla yazılır, owner hər birinə ayrıca baxıb geri dönüş verir | [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] — Z-01…Z-30 (ziddiyyət), Y-01…Y-16 (dizaynda var, backend-də yoxdur). Spec fayllarının başına işarə qoyulub. Owner cavabına qədər heç bir bənd koda və ya spec-ə köçürülmür |


## 49. 2026-11-04 — Dizayn ↔ kod suallarına cavablar (§48-in davamı) — ✅

Mənbə: [[code-sessions/SUALLAR-2026-11-04]] (owner cavabları) · texniki detal [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]. **a** = kod qalır, **b** = dizayna keçilir. Owner: «hamısı indi», deploy işi istisna (owner özü), Y15 (domen) deploy-a aiddir, Y16 (zay) və Z-28 (aqronom tövsiyəsi) owner məlumatını gözləyir.

| # | Mövzu | Cavab |
|---|---|---|
| Z-01 | Yığımsız sezonun xərci | **b** — avtomatik Ziyan |
| Z-02 | Aylıq maaşın ayı | a |
| Z-03 | Bitməmiş ayın maaşı | **b** — amber + səbəb ilə icazə |
| Z-04 | Köhnə məhsulun satış sezonu | a |
| Z-05 | Meyvə üzrə orta maya | **b** — bağ × meyvə orta maya əsas rəqəm, sortlar detal |
| Z-06 | Keçmiş tarixli nağd çıxış | **b** — aradakı hər gün yoxlanır, mənfi gün → blok; sahib əvvəl həmin günə (və ya bir neçə gün əvvələ) mədaxil yazır, sonra xərci |
| Z-07 | Tara amortizasiyası | **b** — alış ÷ ömür hər sezon mayaya; qırılanda qalıq Ziyan; yeni tara yeni Sərmayə; pay sortlara **yığılan kq** ilə |
| Z-08 | Kvartalda yararsız material | a — həmişə Ziyan |
| Z-09 | Məhsuldar il | **b** — bütün bağlar əkmə ili + 2 default, Sahib kvartal üçün dəyişir |
| Z-10 | Dashboard qrafiki | **b** + aylıq **gəlir də ayrıca sütun** (12 ay, təqvim ili, kumulyativ gəlir/xərc xətləri, aylıq gəlir + xərc sütunları) |
| Z-11 | PHI pozulmuş satış | **b** — blok seçimi silinir, həmişə amber + səbəb |
| Z-12 | Doza xəbərdarlığının müddəti | təklif: müddət sezon bağlanana qədər; «Görüldü» sonra |
| Z-13 | Operator günəmuzd tarifini dəyişə bilərmi | **rol icazələri bağ-bağ fərdiləşdirilir** (Reyestr › Sistem və rollar) — hər sahib özü seçir |
| Z-14 | Nağd satışda alıcı | **b** — məcburi |
| Z-15 | Nisyədə keçmiş son ödəmə tarixi | **b** — satışdan sonrakı keçmiş tarix amber + səbəb, satışdan əvvəlki blok |
| Z-16 | Növbəti baxım < cari sayğac | **b** — blok |
| Z-17 | Eyni ad həm müştəri, həm təchizatçı | **b** — blok |
| Z-18 | ə/e kataloqda | təklif: a + «oxşar ad var» xəbərdarlığı |
| Z-19 | Vahidlər | **b** — org səviyyəsində ümumi |
| Z-20 | Dövr kilidinin həvaləsi | **b** — Sahib həvalə edir, həvalə alan yalnız irəli çəkir, Sahibə xəbər |
| Z-21 | İcarə | 1 a (Subicarə qalır) · 2 a (Aylıq qalır) · 3 **b** (haqq müqavilədəki ha ilə) |
| Z-22 | Məni xatırla | a |
| Z-23 | Baxış rolu davamiyyəti | **b** — görür |
| Z-24 | Aqronom/Operator görünüşü | Z-13 kimi — **rol icazələri fərdiləşdirilir**; dizayndakı siyahı default |
| Z-25 | Suvarma & Göllər | **b** — ayrıca modul, saatla, qrafik + jurnal, əmək haqqı yox; fertiqasiya Sahə işlərində |
| Z-26 | REI | **b** — əl işi və maşın işi ayrı |
| Z-27 | Bir iş qeydi bir neçə sort | **b** — xərc sortlara **hektar** payı ilə bölünür (ağac sayı yox) |
| Z-28 | Aqronom tövsiyəsi | owner məlumat gətirəcək |
| Z-29 | Satış kanalı | **b** — «Yerli / İxrac», ixracda ölkə məcburi |
| Z-30.1 | Admin rolları | a — tək admin |
| Z-30.2 | Səssiz giriş | **iki rejim:** normal giriş (müştəri auditində görünür) + səssiz giriş (müştəri görmür, yalnız platforma jurnalı) |
| Z-30.3 | Dondurulmuş müştəriyə giriş | **b** — girir və dəyişə bilir |
| Z-30.4 | Admin sessiyası | b — 30 dəq, ≤120 dəq |
| Z-30.5 | Platforma jurnalı | b |
| Z-30.6 | MFA | a — yoxdur |
| Z-30.7 | Audit etiketi | b — «Shoomla dəstək» |
| Y1–Y14 | Dizaynın yeni funksiyaları | **indi** (Y1 təsdiq; Y15 deploy — owner; Y16 gözləyir) |

**Qeyd (Claude):** Z-30.2 səssiz rejim və Z-30.6 MFA-sız admin hesabı təhlükəsizlik baxımından risklidir (bax DIZAYN-UYGUNSUZLUQLAR Z-30); owner qərarıdır, qəbul olunub. Səssiz girişin müştəri müqaviləsində (ToS) açıqlanması hüquqi tövsiyədir — dizaynın özü də «hüquqi bənd lazımdır» yazıb (DH:586).

### §49 əlavə — W4 (2026-11-07)

| # | Mövzu | Cavab |
|---|---|---|
| W4-5 | Gec tamamlanan çiləmənin PHI-si Sahibin artıq «həll edildi» qoyduğu yığımı örtür | **yenidən açılır** — çiləmənin Tamamlası `phiReason` istəyir (R-30), yığım yeni çiləməni adlayan yeni flag alır, «həll edildi» silinir (`phi_resolved_*` → null), həmin yığımdan satış yenə səbəb istəyir; flag və silinən həll ayrıca jurnalda. Qüvvədə olan (həll edilməmiş) flag olduğu kimi qalır. Kod: `design-sync` W4 review item 5; spec 3.06 #12 |
| W4-6 | Gec çiləmə flag etdiyi yığımdan **artıq təsdiqlənmiş satışlar** | **dəyişmir** (pul/sənəd toxunulmur), amma hər biri amber xəbərdarlıq «PHI müddətində yığılmış məhsul satılıb» (`phi_sold`, Sahə) alır və çiləmənin jurnalı onları adlayır. Kod: yığımın flag-ında `soldSales`; siqnal satış təsdiqli və Sahib yığımı «həll edildi» etməyib qaldıqca görünür (müddət — işçinin default-u, owner təsdiqləməlidir). Kod: `design-sync` W4 review round 4 |

### §49 əlavə — W6 (2026-11-08)

| # | Mövzu | Cavab |
|---|---|---|
| W6-1 | Səhv TA- tara alışının ləğvi (DD:95 «səhv alış = ləğv + yenidən yaz») | **yalnız pul, prototip kimi** (P:16312–16315, sahib 12.08): TA- alışının pul/Sərmayə (CAPEX) qeydi — nağd da, nisyə də — maliyyənin adi ləğvi ilə (`POST /v1/finance/events/{id}/cancel`, səbəb + audit) ləğv olunur; TA- qəbzi, onun dəyər partiyası və say **toxunulmur** (iki ayrı sənəd). Amortizasiya say düzəlib çıxana qədər davam edir; say sayımla düzəldilir, əskiyin qalığı Ziyana düşür. Qəbzin özünün ləğvi yoxdur (düzəliş əks qəbzlə, P:11585). Kod: `design-sync` W6; spec 3.07 «Tara uçotu», [[concepts/tara]] |

## 50. 2026-11-16 — W8-51: «Bu gün» işçi maaş borcları yavaşlığı — ✅

- **Cavab b:** belə qalsın; işçi maaş borcu üçün örtük cədvəli (ADR-0009 düzəlişi) indi edilmir. Deploy-dan əvvəl real serverdə ölçülür (§44).
- **Qeyd tələbi:** borc wikidə saxlanır — [[code-sessions/PERFORMANS-BORCLARI]] (P-1); optimizasiya soruşulanda bu siyahı da cavaba daxil edilir.
- Kontekst: 600 işçi × 34 ay, p50/p95 352.8/379.1 ms (büdcə 300); səbəb R-24 bölgüsünün (§31) bütün tarixçəni oxuması.

## 51. 2026-11-16 — Alerts siyahısı yavaşlığı (T-8.3g g6) — ✅

- **Cavab:** borc kimi qeyd et, merge et. Alerts `list.all` 160–212 ms (hədəf 150) → [[code-sessions/PERFORMANS-BORCLARI]] P-2; texnika/fieldWork proyeksiyası indi edilmir, deploy-dan əvvəl real serverdə ölçülür (§44).
- T-8.3a–e, T-8.3g (g1–g4 + review), T-8.5 merge olunur; **T-8.3f (haqq siqnalları) gözləyir** — W8-50 a qüvvədədir.

## 52. 2026-11-17 — W8-26, defaults, agent siyasəti — ✅

- **W8-26:** işçinin maaş məbləğini default olaraq Menecer dəyişə bilməz (yalnız maaş rolları — Sahib, Mühasib); amma bu sonradan icazə ilə açıla bilməlidir (ayrıca RBAC xanası, matrisdə dəyişdirilə bilən). Maaş günü artıq maaş rollarınadır.
- **Qalan W8 sualları:** default-larla davam; qərardan əvvəl həmişə araşdır və faktlara əsaslan; cavab tapılmasa sualı saxla, owner soruşanda soruş.
- **Növbəti iş:** a — W8-in qalanını planner yoxlasın, sonra W9. Deploy owner tərəfindən sonra; domen alınıb (owner-dədir).
- **Agent siyasəti:** kod review-ları Opus 5.5 high; Fable 5.2 yalnız plan qurmaq və mühakimə tələb edən yerlərdə (token xərci).
