---
title: "PLAN — MVP-2 backend (✅ W0–W6 bitdi, main 62ba099)"
type: plan
status: bitdi (W0–W6 + R-52) — ✅ main 62ba099 2026-10-14 (LINT 2026-10-20)
created: 2026-09-30
updated: 2026-10-20
tags: [plan, mvp-2, backend, k-18]
---

# PLAN — MVP-2 backend

> Mənbə: [[syntheses/mvp1-backend-audit-2026-09-30]] (MVP-1 boşluqları) · [[syntheses/mvp-roadmap]]:37 (MVP-2-yə qalan 8) · 4-cü agentin MVP-2 dairəsi hesabatı (2026-09-30; hər rəqəm spesifikasiya sətrindən) · [[code-sessions/PLAN-sales]] (satış minimumu bitib, `main` `05f93e9`).
> **Sıra haqqında fakt:** heç bir fayl MVP-2 8 bəndinin sırasını demir; owner-in yeganə sıra cavabı [[code-sessions/OWNER-QERARLAR]] §23 Q2 = a (`accounts` minimumu; «aging, netting, maaş sonra», sətir 986). Aşağıdakı sıra **architect təklifidir**, owner qərarı deyil.

## Ölçü və asılılıq (spesifikasiyadan, agent hesabatı)

| Bənd | Endpoint / cədvəl / qayda | Əsas asılılıq (kodda var) | Spesifikasiyanın öz açıq sualları |
|---|---|---|---|
| `org_settings` (3.16) | 2 endpoint (3.16:40-41) | `ORG_TIME_ZONE` sabiti | per-bağ yoxsa per-org (3.17:205); R-52 kodu ⏳ |
| accounts aging (R-28) | 14 endpointdən 6 qalıb; 17 qayda | `party_balances`, `due_date` (satış), `payments` | №49 ödənilməli tərəf simmetriyası; Q7 pis borc; alışın `due_date`-i ixtiyari → tarixsiz borc yaşlanmır |
| audit ekranı | 2 endpoint (3.15:50-51), cədvəl var | `audit_entries`, `AuditWriterService`, platforma marşrutu | org səviyyəli sətirlər (`farm_id` NULL) görünürlüyü; saxlama müddəti; filtr dəsti |
| tenure | 5 endpoint, 1 cədvəl, 11 qayda | `parcels`, `parties` (LANDOWNER) | Operator maskası (#24); B5 tərəf scope; ikinci dərəcəli icarə enum |
| agronomy | 4 endpoint, 1 cədvəl, 9 qayda | `parcels`, `work_entries`, `task_types.unit_id NULL` = müşahidə | `to-work-entry` FK; «görülüb» yenidən açılması; foto |
| aylıq maaş MW- | 2 endpoint | `employees.salary`, `payments`, R-01 qapısı | A:28 `EMPLOYEE` vs kod `WAGE`; maaş/sayım kateqoriyaları seed-də yoxdur; paylanmamış maaş R-07b tələb edir |
| maya + mövsüm bağlama | 4+ endpoint, 22 qayda | `financial_event_lines`, `work_entry_harvests`, `seasons` (GET), `price_overrides` | R-07c təriflərinin sürüşməsi; №49 blend; mövsüm cədvəli/yolları ⏳ |
| machinery | 7 endpoint, 2 cədvəl, 10 qayda | yoxdur (`machine_hours`, `machine_id` üçün migration lazım) | yanacaq (N3) spesifikasiyası yazılmayıb; amortizasiya bazası |
| alerts | 2 endpoint, 0 cədvəl, 13 siqnal | `party_balances`, `work_entries.below_norm`, `min_quantity_milli` | mənbələr: maşın, tenure, maya, `org_settings` hələ yoxdur |
| dashboard | 5 GET, 15 qayda | kassa/balans view-ları, satış | alerts + maya + machinery-dən asılıdır |
| users ekranı | 0 yeni backend (10/10 var) | — | rol redaktəsinin backend spesifikasiyası yoxdur |

## Asılılıq qrafı (mətn)

`org_settings` → R-52, alerts həddləri, saat qurşağı · aging → alerts #1/#2, dashboard · tenure → alerts #11/#12, «İcarə haqqı» xərci · machinery → alerts #9 · maya/mövsüm → məhsul qalığı, alerts #3/#4, dashboard, maaşın paylanması · **alerts və dashboard sonuncu** · **asılı olmayan:** agronomy, audit ekranı, users ekranı.

## Təklif olunan dalğalar (architect; owner sıranı təsdiqləməlidir)

| Dalğa | İş | Niyə burada |
|---|---|---|
| **W0** | MVP-1 bağlanış: [[syntheses/mvp1-backend-audit-2026-09-30]] §A qərarları koda + §B «icad tələb etməyən» bəndlər (mail xətası, kassa jurnalı `id` tiebreak + `q`) | «MVP-1 tamdır» iddiası bunsuz doğru deyil |
| **W1** | `org_settings` (timezone, norma/doza həddi) | R-52, alerts və hard-coded 20-nin əvəzi buna bağlıdır; kiçikdir (2 endpoint); yeni bir mənbəni açır |
| **W2** | accounts aging (yalnız **alacaq tərəfi**: satışın `due_date`-i məcburidir) + audit ekranı | satış işinin birbaşa davamı («gecikib N gün»); ödənilməli tərəf №49 ilə bloklanıb; audit ekranı asılılıqsızdır |
| **W3** | tenure + agronomy | bir-birindən və qalanından asılı deyil; alerts üçün mənbə verir |
| **W4** | aylıq maaş MW- + maya/mövsüm bağlama (öz ayrıca PLAN-ı, 22 qayda) | ən böyük və ən çox açıq sual daşıyan; erkən başlamaq əvəzinə suallar bağlanandan sonra |
| **W5** | machinery (əvvəl yanacaq spesifikasiyası yazılmalıdır → ✅ yazıldı 2026-10-07: 3.12.10 + «W5 — machinery + yanacaq (plan)» aşağıda) | migration + spesifikasiya boşluğu |
| **W6** | alerts + dashboard (plan ✅ 2026-10-10 — «W6 — alerts + dashboard (plan)» aşağıda) | hamısından oxuyur |

## Alt-tasklar (W0 və W1 — dərhal icra ediləcək hissə; sonrakı dalğalar öz PLAN-ını alır)

Hər sətir: **nə edilir · necə yoxlanılır · done nədir** (CONVENTIONS K-18). Owner cavabından asılı olanlar «⏳» ilə işarələnib və cavabdan əvvəl başlanmır.

| # | Nə | Yoxlama | Done |
|---|---|---|---|
| M0.1 | §16 cavablarına uyğunlaşdırma (Q2 b · Q4 a · Q5 b · Q6 b) — owner təsdiq etdi (2026-09-30, [[code-sessions/OWNER-QERARLAR-2]] §30) | hər qayda üçün HTTP + rədd; mövcud testlər owner qərarına görə dəyişir (test yox, qayda dəyişir) | ✅ 2026-09-30 — Q4: `LandSubject.PARCEL_LIST`, 2 mutasiya qırmızı · Q2: 3 sahə açıldı, 2 mutasiya qırmızı · Q5: migration `AllowZeroActualWork` + DTO, 3 test (schema, complete, norma: 0 də səbəb tələb edir, normaya girmir), 2 mutasiya qırmızı · Q6: guard silindi, haqq hadisəsi planın gününü daşıyır, 1 mutasiya qırmızı |
| M0.2 | Nağd satışda müştəri — owner: ixtiyari qalsın | spesifikasiya sətri düzəlir (3.08:103) | ✅ kod dəyişmir; spec düzəldi |
| M0.3 | `resend-invite` / owner-`reset-password`: mail xətası sorğunu yıxmasın | test: mailer atır → 200, xəta loga düşür; mutasiya: catch-i sil → qırmızı | ✅ 2 test (əvvəl qırmızı, 500), `sent` mutasiyası qırmızı; `inviteSentAt` «göndərildi» mənasında qalır |
| M0.4 | Kassa jurnalı: `id` tiebreak ✅ · `q` axtarışı ⏳ | eyni gün/eyni an iki sətir → id sırası (böyük id əvvəl yazılır); mutasiya | ✅ tiebreak (əvvəl qırmızı, mutasiya qırmızı). **`q` yoxdur:** API sətrində təsvir mətni yoxdur, prototip «təsvir+tarix+kassa+məbləğ» axtarırdı → owner qərarı |
| M0.5 | Köhnə sənədlər (3.03:141 — əvvəl kodda yoxlanır) | sənəd ↔ kod | ✅ impact-gate 423 kodda və `parcel-impact.spec`-də var → spec düzəldi |
| M1.1 | `farm_settings` (owner: bağ-bağ, [[code-sessions/OWNER-QERARLAR-2]] §30): migration, RLS, entity, registry sətri | drift + 2-org batareya + schema testi (CHECK/UNIQUE) | ✅ 11 schema testi, 3 mutasiya qırmızı (timezone CHECK, `norm_pct` tavanı, UNIQUE); batareya `farm_settings` üçün yaşıl |
| M1.2 | modul `settings`: `GET/PATCH /v1/farm-settings`, `SettingsSubject.FARM_SETTINGS`, audit, DTO | HTTP + rol + rədd | ✅ 25 HTTP (defolt `updatedAt: null`, ilk PATCH yaradır, köhnə/yoxa token 409, 3 rədd + 5 aralıq 422, 6 rol oxu, 6 rol yazı, 404/scope); 4 mutasiya qırmızı (zona yoxlaması, token, ilk-PATCH tokeni, Menecer yazır) |
| M1.3a | norma/doza həddi bağın ayarından (`WorkCompletionService`, `norma`) | `norm_pct 5` bağında 9/baş səbəb tələb edir, 20-də yox; `dose_pct 70` +60 % keçir; mutasiya | ✅ 2 test, 3 mutasiya qırmızı; sabitlər silindi |
| M1.3b | «bu gün» bağın qurşağından: `FarmSettingsService.today` (13 çağırış, 6 təkrar repo metodu silindi), `lockParcel` və mövsüm SQL-i | Kiritimati (UTC+14) və UTC−12 bağları — günləri hər an fərqlidir; mövcud paket | ⏳ testlər işləyir |
| M1.4 | Sənədlər: ziddiyyətlərin təmizlənməsi (bağ-bağ) | oxu | ✅ 13 fayl, siyahı [[code-sessions/OWNER-QERARLAR-2]] §30-da |
| M0.4b | Kassa jurnalı `q`: sətrə `description` (tərəf adı · kateqoriya · qeyd) + `q` = sənəd № · təsvir · tarix · məbləğ (prototip №65) | HTTP + mutasiya | ✅ 2026-10-05 branch `cash-q` `43bba30` + `3caea4a` + review düzəlişi `e98d384` + `1a49533` + delta düzəlişi `aec567c` + `2edddde` (~~merge olunmayıb~~ → ✅ merge `2edddde` 2026-10-05; owner §33: həcm < 5 000/bağ/il → indekssiz): 16 HTTP, 45 mutasiya qırmızı; q prototipə yaxın (növ adı, sortun məhsulu, material, ÖD adamları); nağd alış `what = PURCHASE`, ÖD adamları `description`-da, adlar kataloq sətri başına qatlanır, səhifə açarla seçilir. 22 000-də DB p50 sözlə 71–95 ms (əvvəl 100–130), servis p95 ≤ 147 ms; 110 000-də sözlə 222–314 ms — həcm artarsa K-19.2 forması; aşağıda alt-tasklar |

Hər alt-taskdan sonra: yalnız toxunulan spec-lər + mutasiya; tam `yarn test` dalğanın sonunda bir dəfə (owner 2026-09-30).

### M0.4b alt-tasklar (2026-10-05, branch `cash-q`)

Prototip (`agri FMS.dc.html:8027`): axtarış `desc + dmy(tarix) + kassa adı + inN/outN` sətrində, kiçik hərflə, alt-sətir (`indexOf`); `desc` = növ etiketi + tərəf/kateqoriya/qeyd/məhsul + sənəd № (:8005–8014).

| # | Nə | Yoxlama | Done |
|---|---|---|---|
| M0.4b.1 | Sətrə `description`: KS — tərəf · qarşı bağ (köçürmə) · qeyd; hadisə — tərəf · kateqoriya · sort/məhsul · qeyd; ÖD — tərəf · qeyd (`concat_ws(' · ')`, boşsa `''`) | HTTP: hər sətir növünün mətni; mutasiya | ✅ 5 mutasiya qırmızı |
| M0.4b.2 | `q`: sənəd № · təsvir (i/ı/I/İ bir hərf, `catalogue_name_key`) · tarix `DD.MM.YYYY` və ISO · məbləğ manatla `12.50`; `%`/`_` hərfi; trim, 2–100 simvol (422) | HTTP: hər növ fərqləndirən sətirlə, escape, 422, səhifə `total`, bağ/org sərhədi; mutasiyalar | ✅ 15 mutasiya qırmızı (escape, qatlama, 2 tarix forması, məbləğ miqyası və `lpad`, sənəd №, təsvir, say, keçmiş səhifə, günlər q-lu/q-suz, trim/min/max) |
| M0.4b.3 | Qiymət: EXPLAIN app rolu + RLS altında, 22 000 (FN-9 ölçüsü) və 110 000 sətirlik bağ, `q`-lu və `q`-suz | rəqəm + büdcə payı; indeks yalnız büdcə pozularsa | ✅ q-suz: say çılpaq sətirlərdən, adlar yalnız səhifəyə (əvvəl bütün kitaba qoşanda səhifə yavaşıyırdı — ölçüldü); q: bir statement (CTE). 22 000: default 50–69 ms (main 33–72), səhifə 500 68–149 ms (main 53–87), axtarış 119–191 ms; 110 000: axtarış 310–410 ms DB-də — **büdcədən çox**, xərcin çoxu sözlərin sətir-sətir qatlanması (`translate`+`lower`); indeks qoyulmadı (mətn qoşulmuş adlardandır) |
| M0.4b.4 | `openapi.json`, 3.09 «Kodda», bu sətir, SESSION-STATE; `module-ownership` cütü `finance → varieties` | kontrakt diff oxunur; tam `yarn test` + `test:cost` | ✅ openapi diff oxundu (`q` + `description`), 3.09 «Kodda», `finance → varieties`; tam `yarn test` 3000/3001 (1 = `parties-import` 5 s timeout yük ~5.5-də, təkrarda keçir, main-də də düşdü), `test:cost` 7/7 |
| M0.4b.5 | Review düzəlişi (owner §33): cost qapısı 60 nümunə + ehtiyatlı tavanlar; adlar kataloq sətri başına (hash join, `IN (…)` paralelliyi söndürürdü — ölçüldü); səhifə açarla + id ilə geri oxu (`LATERAL … LIMIT 1`); `nullif`; sahə ayırıcı + idarə simvolu 422; `to_char`; növ adı (yalnız axtarış), sortun məhsulu, material, ÖD adamları; 3.09-da indekssizlik qərarı | 34 mutasiya, cost qapısı köhnə formada qırmızı | ✅ `e98d384` + `1a49533`; tam `yarn test` unit 373 + integration 3004/3004, `test:cost` 7/7 |
| M0.4b.6 | Delta review: alış `what = PURCHASE` (axtarış adı ilə eyni), ÖD adamları `description`-da, repo idarə simvolunu atır, rəqəm testləri qapıdan keçir, xalis rəqəm testi, cost şərhi düzəldi (yalnız kobud geriləmə), p50 < 50 %; adamlar üç join qalır (bir massiv 110k-da 275–306 ms vs 177–226) | 42 mutasiya | ✅ `aec567c`; unit 373 + integration 3006/3006, `test:cost` 7/7 (bir əvvəlki run yük 7-də 2 qırmızı — aşağıda) |

## W2 — alacaq aging + audit ekranı (owner: borc yaşı, alacaq tərəfi; §30)

**Faktlar:** prototip `ageBucketOf(iso)`: 0–30 / 31–60 / 61–90 / 90+ gün, sərhədlər `≤30, ≤60, ≤90` (`agri FMS.dc.html:6963`), tərəfin son hərəkət tarixindən; **owner bunun əvəzinə borc yaşını seçdi** (qeydin tarixindən). R-28: `due_date` keçibsə «gecikib N gün», blok yox (Backend Handoff:216, 290); due bu gün — «BU GÜN ödəniş günüdür» (Regression Checklist №80); **qeyd səviyyəsində**, tarixsiz qeyddə çip yoxdur (№88). Kodda: `party_balances` view, `allocateDebts` (FIFO + adı çəkilən), `BalanceRepo.debts` (indi `due_date` oxumur), `financial_events.due_date` (yalnız satışda).

**Dizayn (architect):**
- «Bu gün» = bağın günü (`FarmSettingsService.today`, W1).
- Yaş = `today − business_date` (tam gün), bucket sərhədləri prototipdəki kimi. **Açıq qalıq** (FIFO/adla örtülən hissə çıxılır) yaşlanır; açılış qalığı öz `business_date`-indən.
- `dueDate` yalnız satışda var; açılış qalığı və köhnə qeyd `null` → çip yoxdur.
- Yalnız **alacaq tərəfi** (`receivables`); ödənilməli tərəf №49 ilə bloklanıb və bu dalğada yoxdur.
- Cavab: `receivables[]` elementləri `ReceivableCoverResponseDTO` (`+ ageDays, bucket, dueDate, overdueDays, dueToday`); `payables[]` dəyişmir.

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| A2.1 | Saf köməkçi `agingOf(recordDate, dueDate, today)` → `{ageDays, bucket, overdueDays, dueToday}` | unit: sərhədlər 30/31/60/61/90/91, due dünən/bu gün/sabah/yox | ✅ 15 unit test, 4 mutasiya qırmızı |
| A2.2 | `BalanceRepo.debts` `due_date` oxuyur; `GET /balances/{partyId}` alacaq sətirləri aging sahələrini daşıyır | HTTP əl hesabı (tarixlər bugündən sayılır); mutasiya | ✅ 5 sətirlik əl hesabı (açılış 100 gün · 30 gün gecikmiş örtülmüş · 45 gün 10 gün gecikmiş 40 ₼ açıq · bu gün · sabah); 3 mutasiya qırmızı |
| A2.3 | `GET /v1/balances/nisye?farmId=` — açıq nisyə qeydləri qeyd-qeyd (qalıq, yaş, bucket, çip), köhnədən yeniyə, səhifələnmiş, bağ üzrə | HTTP: ödənilmiş/ləğv/köhnə qeyd düşmür; FIFO ilə qismən ödənilmiş qalıq göstərilir; rollar | ✅ 4 test (çox müştəri + istisnalar, netləşən xərc, səhifələmə, 6 rol); 3 mutasiya qırmızı; **ölçmə:** 2000 qeyd median 61.5 ms / p95 74.8 ms (büdcənin 24.9%-i) |
| A2.4 | `GET /v1/balances` alacaq tərəfi üçün `aging` (bucket cəmləri) + ən çox gecikmə; sorğu sayı sabit (N+1 yox) | HTTP + sorğu sayı testi | ✅ 1 HTTP əl hesabı (3 tərəf: təchizatçı `null`); 3 mutasiya qırmızı; sorğu sayı sabitdir (səhifənin borclu tərəfləri üçün 3 sorğu), ayrıca sayma testi yazılmayıb |
| A2.5 | `GET /v1/balances/{partyId}/history` — tərəfin balansa girən hərəkətləri (açılış, satış/xərc/alış, ÖD) xronoloji, cari qalıqla | HTTP: cəm = balans (drift qadağası) | ✅ 2 test (sonuncu balans = kartın balansı; ləğv/nağd/köhnə qeyd düşmür; səhifələmə; 404); 4 mutasiya qırmızı |
| A2.6 | `openapi.json`, spec «Kodda», CONVENTIONS K-20.2 | `openapi:check` | ✅ `main` `d2359f8`; tam `yarn test` 0 (327 unit + 2781 integration), `openapi.json` sinxron |
| A2.7 | Audit ekranı `GET /v1/audit` (export ayrıca, CSV mühərriki 3.16-dadır) | əvvəl plan yazılır, sonra kod | ✅ 2026-10-02 `c4caed1` + `6a1ae01` (aşağıda «A2.7 alt-tasklar» və nəticə). Owner cavabı var: `farm_id IS NULL` sətirlərini yalnız «Bütün bağlar» scope-lu istifadəçilər görür. Əsas hazırdır: platforma route-unun sətir tipi və 10 000 tavanı (`platform-audit.repo.ts`, K-19 ölçməsi 200 000 sətirdə), `AUDIT_TOTAL_CAP`; filtrlər `from/to` (defolt son ay), `q`, `module`, `actor`, `operation`, `entity`, `farm`; sıra `occurred_at DESC, id`; rol S·Mü·M·B (Aqronom/Operator 403) |

### A2.7 alt-tasklar (2026-10-02; owner cavabları [[code-sessions/OWNER-QERARLAR-2]] §32)

Mənbə [[texniki-hesabat/03-modullar/3.15-audit]] §3.15.3–3.15.5. Parametr adları kodun konvensiyası ilə (`farmId`, `actorId`, `entityId` — spec-in `farm`/`actor`/`entity` qısaltmaları əvəzinə, K-14.3). Scope filtrdir (D27): kənar `farmId` boş səhifə verir, 403 yox.

| # | Nə | Necə yoxlanır | Bitdi = |
|---|---|---|---|
| A2.7.1 | `AUDIT_TOTAL_CAP` platformadan `audit` modulunun sabitinə (audit ən alt qatdır, platformadan import etməz) | typecheck, platforma testləri | — |
| A2.7.2 | `GET /v1/audit`: `NavModule.AUDIT` READ (S·Mü·M·B; A·O 403), `AuditListQueryDTO` (`from`/`to` ISO an, `q`, `module[]`, `actorId`, `operation`, `entityId`, `farmId`, `rejected`, səhifə 20/100), `from > to` → 422; cavab DTO platforma DTO-su kimi, admin adı/id-si yox | 6 rol HTTP; 422 rədd testi; mutasiya | OpenAPI yeni + diff oxunub |
| A2.7.3 | `AuditRepo.page`: hər filtr, sıra `occurred_at DESC, id DESC`, defolt son 1 ay, sayı 10 000-də dayanır; scope: «Bütün bağlar» hamısını (NULL daxil), dar scope yalnız öz bağlarını (NULL yox), heç bağ yox → boş | hər filtr üçün fərqləndirən sətirlər; scope 3 hal; PLATFORM sətri adsız; hər filtrə mutasiya | — |
| A2.7.4 | Qiymət: 200 000 sətirdə defolt səhifə, `q`, `entityId`, `farmId` — p95 və büdcə payı; lazımdırsa indeks (migration şərhində sorğu) | cost spec | rəqəm yazılıb |
| A2.7.5 | Sənəd: 3.15 «Kodda», CONVENTIONS lazım olsa, tam run + review (kod + security) | — | commit |

**A2.7 nəticə (2026-10-02):** ✅ `c4caed1` + review düzəlişi `6a1ae01`. 53 HTTP testi (filtrlər iki yolda: adi SQL və `audit_search_page`; org sərhədi səhifədə **və sayda**), 7 repo + 5 funksiya mutasiyası qırmızı. `q`: indekssiz 2 415 ms → `pg_trgm` + SECURITY DEFINER funksiya (RLS altında ILIKE leakproof deyil, indeks işləmir — ölçüldü; owner §32); 200 000 sətirdə ən baha hal 67.9 ms (22.6%), yazı ~+20 µs/audit sətri. Review tapıntıları düzəldildi: +16:00 qurşaq 500 → 422, böyük offset 500 → bigint, JSON açarları axtarışdan çıxdı, ad/rol qolları ayrıca testlə. **Açıq:** tək `from` gələcəkdə → boş 200 (3.15.5 şərhi); 1–2 hərfli `q` indekssiz; `/v1/audit/export` qurulmayıb.

## W3a — agronomy (növbəti; sabaha)

**Mənbə:** [[texniki-hesabat/03-modullar/3.11-agronomy]]. **Owner (2026-09-30):** `to-work-entry` qurulmur (frontend tövsiyədən doldurur).

- **Cədvəl `agro_tasks`** (RLS, registry sətri): `farm_id`, `parcel_id?` (NULL = bütün bağ), `text` (≥5 hərf), `priority` (`NORMAL · IMPORTANT · URGENT`, defolt `NORMAL`), `status` (`OPEN · DONE`), `task_date` (avto = bağın günü, `FarmSettingsService.today`), `done_by`, `done_at`, `done_note?`, `client_uuid` (retry). Sənəd № yoxdur (3.11.2).
- **3 endpoint:** `GET /v1/agro-tasks` (`farm`, `status`, `priority`; açıq əvvəl, sonra tarix DESC) · `POST /v1/agro-tasks` · `POST /v1/agro-tasks/{id}/done` (şərti UPDATE `OPEN→DONE`, 0 sətir → 409 `STALE_UPDATE`, geri açma yoxdur — 3.11.4 №5).
- **Rollar (3.11.3):** oxu S·M·A·B (Mühasib, Operator 403); yazı S·A (Menecer yox, D26③); «görülüb» S·M (Aqronom 403). Legend-də olmayan «icra» hərəkəti üçün yeni subyekt `AgronomySubject.EXECUTION` (`UPDATE`: Sahib, Menecer) — `ATTENDANCE_APPROVAL` presedenti; Menecerin `RBAC_PENDING` sətri buna görə bağlanır.
- **Audit:** `agro_task_created` / `agro_task_done`. Pul və material yoxdur (3.11.4 №3).
- **Açıq (fail-closed, sual verilməyib):** foto (3.11:112), `phi_mode` və `cfgDozaPct` dəyəri aqronomu gözləyir (3.11:113), Aqronomun iş qeydlərinə dar oxu (3.11:121) — koda daxil deyil.

**İcra planı (2026-10-05, branch `w3a-agronomy`, K-18).** Hər alt-task: typecheck · lint · aid spec · kompilyasiya olunan mutasiya qırmızı.

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W3a.1 | Migration `CreateAgroTasks`: enum `agro_task_priority` (NORMAL·IMPORTANT·URGENT), `agro_task_status` (OPEN·DONE — sıra = siyahının «açıq əvvəl»i); FK əvvəl bağ, sonra kvartal (RI trigger-ləri bu sıra ilə işləyir → K-08 «bağ → kvartal»); `UQ (org_id, client_uuid)`; siyahı indeksi; CHECK mətn ≥5 (btrim), DONE ⇔ `done_at`; RLS. Entity + `TABLE_AGRO_TASKS` + registry sətri + drift `ENTITIES` | `agro-task-schema.spec` (hər CHECK adı ilə, FK trigger sırası) · drift · 2-org batareya | migration mutasiyası qırmızı |
| W3a.2 | `AgronomySubject.EXECUTION` (S·M: READ+UPDATE), Menecerin `RBAC_PENDING` aqronomluq sətri silinir | `rbac-matrix.spec` | mutasiya qırmızı |
| W3a.3 | `POST /v1/agro-tasks`: DTO (`clientUuid, farmId, parcelId?, text, priority?`), kvartal = bağın canlı ACTIVE kvartalı (422 `3.10.5-fk`), `task_date` = `FarmSettingsService.today`, retry, audit `agro_task_created` (`AUDIT_SOURCE.agronomy`) | HTTP: yaratma + jurnal, retry, 422 mətn/kvartal, rol matrisi (S·A 201; Mü·M·O·B 403), 404 bağ, scope 403 | mutasiya qırmızı |
| W3a.4 | `GET /v1/agro-tasks?farmId=&status=&priority=`: OPEN əvvəl, sonra `task_date DESC`, `created_at DESC`, `id`; səhifə; yazan/bağlayanın adı | HTTP: sıra, hər filtr fərqləndirən sətirlə, rol matrisi (S·M·A·B 200; Mü·O 403), başqa bağ boş | mutasiya qırmızı |
| W3a.5 | `POST /v1/agro-tasks/{id}/done`: şərti UPDATE OPEN→DONE (`done_by/at/note`), 0 sətir → 409 `STALE_UPDATE`, audit `agro_task_done` | HTTP: bağlama + jurnal, ikinci dəfə 409, 404 başqa bağ/org, rol (S·M 200; A·Mü·O·B 403) | mutasiya qırmızı |
| W3a.6 | OpenAPI eksport + diff oxunur; EXPLAIN (siyahı, sintetik); 3.11 «Kodda»; `module-ownership` cütü (`agronomy → parcels`, `agronomy → users`); tam `yarn test` + `yarn test:cost`; code + security review; commit | `^Tests:` sətirləri | commit `w3a-agronomy`-də |

**Şərh (spec-dən oxunuş, sual deyil):** `farm` filtri = `farmId` məcburi — bütün bağ siyahıları kimi (`FarmPageQueryDTO`); «Bütün bağlar» rejimi qurulmur. «Hərf» = trim-dən sonra simvol (ləğv səbəbinin «3 hərf» presedenti). Mətnin üst həddi 200 (repo-nun sərbəst mətn konvensiyası, mənbə yoxdur ⏳). Yazan/bağlayanın adı cavabda: 3.11.8 kartı onu göstərir, users siyahısını isə yalnız Sahib oxuyur (`audit → users` presedenti).


## W3b — tenure (2026-10-05, branch `w3b-tenure`)

**Mənbə:** [[texniki-hesabat/03-modullar/3.04-tenure]] (kanon) · [[srs/07-tenure]] (köhnəlib, yalnız detal: rüblər `başlama`-dan 3-aylıq addımla §4) · [[texniki-hesabat/04-rollar-rbac]] :55, :70, :188 · 3.16:61 və 3.15:51 (CSV + ixrac sətri). Adlar (D16): kvartal → `parcel`, `/v1/kvartals` → `/v1/parcels`; tenure `OWNED · LEASE · SHARE_LEASE · SUBLEASE` (Mülkiyyət · İcarə · İcarə(pai) · Subicarə ⏳), `leasePay` `ANNUAL · QUARTERLY` (Aylıq ⏳).

**Data modeli — ayrıca cədvəl `parcel_tenures` (sahib modul `tenure`), `parcels`-ə sütun yox.** Səbəb: (1) 3.04:24 tenure-u kvartalın ayrıca seqmenti kimi verir, struktur sahələri `land`-dadır (3.03) — K-20 «hər cədvəlin bir sahibi»: sütunlar `parcels`-də olsa `tenure` `land`-ın cədvəlinə yazardı; (2) optimistic-lock tokeni (`updated_at`) ortaq olardı — icarənin uzadılması paralel həndəsə redaktəsini 409 edərdi və əksinə; (3) plan ölçüsü «1 cədvəl» (:22). Sətir 1:1 (`UQ (org_id, parcel_id)`); **sətri olmayan kvartal = `OWNED`** (farm_settings presedenti, K-20.6) — backfill yoxdur. FK-lar kompozitdir: `(org_id, farm_id, parcel_id) → parcels`, `(org_id, farm_id, owner_party_id) → parties` — torpaq sahibi kvartalın **bağının** reyestrindəndir (B5 bağ-bağ, DB səviyyəsində). CHECK-lər 3.04.4 №1 / 3.04.5-i təkrarlayır (son müdafiə).

**Endpointlər (hamısı `NavModule.LAND`; matris dəyişmir):**

| # | Route | Hüquq | Rollar (as built) |
|---|---|---|---|
| 1 | `GET /v1/parcels/{id}/tenure?farmId=` | LAND READ | S·Mü·M·B 200; A·O 403 |
| 2 | `PATCH /v1/parcels/{id}/tenure` | LAND UPDATE | S·M 200; Mü·A·O·B 403 |
| 3 | `GET /v1/parcels/{id}/lease-schedule?farmId=` | LAND READ | S·Mü·M·B; A·O 403 |
| 4 | `GET /v1/tenure/lease-register?farmId=&status=` · qrup görünüşü `GET /v1/tenure/lease-register/contracts?farmId=` | LAND READ | S·Mü·M·B; A·O 403 |
| 5 | `GET /v1/tenure/lease-register/export?farmId=&status=` | LAND EXPORT | S·Mü·M·B; A·O 403 |

- **Operator = 403 (fail-closed):** 3.04:44–48 Operatora `O¹`/`⏳¹` verir, amma matris 04:70 Bağlar & Torpaq sətrində Operator `—`-dur və 04:55/:188 lease kartını «Operatorun görmədiyi modul» sayır → ziddiyyət, dar olan qalır; sahə maskası kodu yazılmır (heç bir rol çatmır → ölü kod). Tripwire: unit test «LAND READ olan hər rol pulu görür (`seesMoney`)» — LAND bir gün Operatora açılsa test qırmızı olur və #24 qərarı tələb olunur.
- **Aqronom = 403** (D26⑥, 3.04:48 ²).
- **`?group=contract` → `/contracts` alt-yolu:** bir route = bir cavab forması (K-10.1 kontraktı koddan törəyir; union cavab OpenAPI-də tipsiz olardı).

**Törəmə dəyərlər (saxlanmır):** «bu gün» = `FarmSettingsService.today` (K-16). `remainingDays = leaseEnd − today`. Kart banneri: `EXPIRED` (<0) · `EXPIRING` (0…179) · `null`. Register statusu: `NO_CONTRACT` (LEASE/SUBLEASE, `contractNo` və ya `leaseEnd` boş) · `LABEL` (SHARE_LEASE, `leaseEnd` boş) · `EXPIRED` · `EXPIRING` · `ACTIVE`. İllik məbləğ = `div(lease_fee × area_m2 + 5000, 10000)` (half-up qəpik; `area_m2` = kvartal kartının `areaM2`-si, `parcel_figures`-dən — 4 onluq ha, K-04); SHARE_LEASE/OWNED/fee boş → `null`. Rüblük = `splitLargestRemainder(annual, [1,1,1,1])` (qalıq birinci rübdən, 3.04:58); tarixlər `leaseStart + 0/3/6/9 ay` (ay sonu kəsilir: 31.01 → 28/29.02), **birinci müqavilə ili** ⏳; `leaseStart` və ya `leasePay` boş → cədvəl boş.

**PATCH semantikası:** bütöv seqment əvəzlənir (gəlməyən sahə = boş) — wizard-ın eyni validatoru (3.04:36); İcarə → Mülkiyyət = yalnız `tenure: OWNED` göndərilir, köhnə dəyərlər audit diff-ində (3.04.4 №10). Token: sətir yoxdursa `updatedAt` boş olmalıdır, varsa uyğun gəlməlidir → 409 `STALE_UPDATE`; ilk yaradılış yarışı unikal indeksdə → 409. Torpaq sahibi yalnız **dəyişəndə** yoxlanır (R-25: yeni seçim — canlı, aktiv, `LANDOWNER`, eyni bağ). Kilid: kvartal `FOR SHARE` (canlı) — FK-nın KEY SHARE-i silinməni gözləmir (K-20.7 presedenti). Audit `parcel_tenure_updated` (`AUDIT_SOURCE.tenure`, `entityId` = kvartal id — «Tarixçə» `GET /v1/audit?entityId=&module=tenure` ilə oxunur, 3.04:47), sahə-sahə diff (R-19).

**Wizard:** `POST /v1/parcels` DTO-su ixtiyari `tenure` obyekti daşıyır (validator `tenure` modulunun `TenureFieldsDTO`-sudur); qayda yoxlaması yazıdan əvvəl, sətir kvartalla eyni transaction-da (`parcel_tenure_created`); `OWNED` və ya obyekt yoxdursa sətir yazılmır. `land → tenure` TS asılılığı; `tenure` `land`-ı import etmir (SQL cütləri `tenure → parcels/parcel_figures/products/parties`).

**CSV (3.16:61, 3.15:51):** UTF-8 BOM, `;`, `"` qaçışı, CRLF; onluq vergüllə (`1234,50` ₼, `1,2345` ha); tarix `DD.MM.YYYY` (⚡#33 prototip tərəfi; 3.16:123 ⏳); başlıq və enum etiketləri azərbaycanca (idxal şablonları kimi; EN ⏳); `= + - @` ilə başlayan xana `'` ilə neytrallaşdırılır (CSV injection). Fayl `agri-lease-register-<bağın günü>.csv`. Audit «ixrac» sətri: `source_module = report` (3.15:34 «Hesabat», D16 ingiliscə), `lease_register_exported`, diff: fayl adı · sətir sayı · status filtri (R-20). Zərf interceptor-u `StreamableFile`-ı toxunmadan buraxır (ilk fayl cavabı).

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W3b.1 | Migration `CreateParcelTenures`: 2 enum, cədvəl, 6 CHECK, UQ `(org_id, parcel_id)`, register indeksi `(org_id, farm_id, lease_end, parcel_id)`, RLS; entity + `TABLE_PARCEL_TENURES`; registry batareya sətri; drift `ENTITIES` | `parcel-tenure-schema.spec` (hər CHECK adı ilə, UQ, başqa bağın tərəfi FK-da rədd) · drift · 2-org batareya | ✅ `fa37f09`: 21 schema testi, batareya yaşıl; 2 migration mutasiyası qırmızı (share CHECK, FK-dan bağ çıxarıldı). W3b.8-də istifadəsiz register indeksi silindi (EXPLAIN) |
| W3b.2 | `tenure` modulu: `TenureFieldsDTO` + saf qayda yoxlaması (`assertTenureFields`) + `TENURE_RULE`; RBAC tripwire testi | unit: tip-asılı sahə dəsti (OWNED/SHARE_LEASE), owner məcburi, `start ≤ end`; tripwire | ✅ `fa37f09`: unit +22, 3 mutasiya qırmızı |
| W3b.3 | `GET` + `PATCH /v1/parcels/{id}/tenure` | HTTP: sətirsiz OWNED + `updatedAt null`; ilk PATCH yaradır; köhnə/yoxa token 409; 422-lər; tərəf (başqa bağ, SUPPLIER, silinmiş, deaktiv; dəyişməyən deaktiv qalır); İcarə→Mülkiyyət + diff; banner 180/179/0/−1 bağın qurşağı ilə; 6 rol oxu/yazı; scope 403; silinmiş/başqa bağ 404 | ✅ `11c39f4`: 51 HTTP + 2 deterministik kilid testi, 7 mutasiya qırmızı (FOR SHARE-siz mövcud seqment silinmiş kvartala yazılırdı) |
| W3b.4 | Wizard: `POST /v1/parcels` + `tenure` | HTTP: sətir + iki audit; səhv tenure → 422 və kvartal da yazılmır; retry ikinci sətir yazmır | ✅ `759e06b`: 9 HTTP, 3 mutasiya qırmızı |
| W3b.5 | `GET /v1/parcels/{id}/lease-schedule` + saf köməkçilər (`addMonths`, bölgü) | unit: ay sonu, sərhəd; HTTP: half-up (x,5 qəpik), rüblük qalıq birinci rüblərdə, pai/OWNED/fee boş/start boş; rollar | ✅ `a98fa3b`: 16 HTTP + unit 13, 4 mutasiya qırmızı |
| W3b.6 | Register siyahısı + `/contracts` | HTTP: hər status fərqləndirən sətirlə + sərhədlər, sıra (boş sonda), status filtri, OWNED/silinmiş düşür, arxiv qalır (`parcelStatus`); qrup: Σ yuvarlaqlanmış dəyərlər, «natamam», owner/bitmə fərqi; rollar | ✅ `49790fc`: 32 HTTP, 9 mutasiya qırmızı |
| W3b.7 | CSV ixrac + interceptor `StreamableFile` + `AUDIT_SOURCE.report`/`tenure` | HTTP: BOM, başlıq, `;`, qaçış, injection, onluq vergül, `Content-Disposition`, audit sətri; rollar (A·O 403, Mü·B 200) | ✅ `48a1014`: 9 HTTP + unit 20, 4 mutasiya qırmızı |
| W3b.8 | EXPLAIN (2 000 kvartallı bağ, app rolu + RLS): register, contracts, export; OpenAPI + diff; 3.04 «Kodda»; `module-ownership` cütləri; SESSION-STATE; tam `yarn test` + `yarn test:cost`; dev `migration:run` | rəqəm + büdcə payı; `^Tests:` | ✅ `f41d078` + `679c74e`: EXPLAIN + ölçmə (register p95 ≤ 23 ms / 7.8 %, ixrac ≤ 61 ms / 20.3 %), istifadəsiz indeks silindi, OpenAPI, 3.04 «Kodda», K-10 + K-20.8, dev 79/79; `test:cost` 7/7 (coordinator, boş maşın) |
| W3b.9 | Code review düzəlişləri: L1 torpaq sahibi `FOR SHARE` (kvartal → tərəf), L2 `leaseFee` ≤ 45 000 000 ⏳ + müqavilə Σ ≤ 2^53 − 1 (422 `3.4.5-amount`) | deterministik yarış testi (6, kodun köhnə halında 6 qırmızı) · `lease-amount-bound.spec` (5) · mutasiyalar | ✅ `a71c98b`: 3 mutasiya qırmızı (L2) + `FOR SHARE` silinməsi 6 qırmızı (L1); tam `yarn test` unit 428 + integration 3182; `test:cost` 6/7 yüklü maşında (cashbook q, load 4–6), təkrarda 7/7 (load 3.2–3.6) |

**Açıq (fail-closed, sual verilməyib):** Operator maskası #24 (403 ilə bağlı, yuxarıda) · Subicarə və Aylıq ⏳ (enum 4/2) · cədvəlin hansı ili (birinci il) · arxivlənmiş kvartal registrdə qalır · CSV dili (AZ) və tarix forması (3.16:123) · silinən torpaq sahibinin hələ istinad olunması bloklanmır (registry-yə toxunulmur) · #20–#23, #25 əhatədən kənar.

## W4b — maya + sezon (2026-10-06, branch `w4b-maya`)

**Mənbə:** [[code-sessions/W4-SUALLAR]] (qaralama W4b.1–9, «Soruşulmur», Claude seçimləri) · [[code-sessions/OWNER-QERARLAR-2]] §34 (Q4 a · **Q5 c** · Q10 a · Q11 a · Q12 a · Q13 a) · [[texniki-hesabat/03-modullar/3.08-finance]] q.5–9, q.21, 3.8.3, 3.8.6 · Handoff R-05, R-07a…f, R-08 · [[decisions/0009-finance-cost-model]] «Düzəliş 2026-09-23» · prototip `agri FMS.dc.html:6380-6395` (yetkinlik), `:10088-10135` (yığım, hektar hovuzu), `:10436-10480` (izahat tipləri). W4a (MW-) bu dalğada **yoxdur**; MW- hədəfsiz `EXPENSE` qeydi kimi gələcək və aşağıdakı bağ-ümumi yoldan öz-özünə keçəcək (ayrıca kod lazım deyil — `source_module IS NULL`, `kind = EXPENSE`).

### Maya modeli (as designed)

**Pul hesabı harada:** yalnız SQL (K-06) — migration `CreateMayaFunctions` (sahib modul `finance`):
- `maya_mature_year(first_plant_year, is_apple, row_spacing_cm, tree_spacing_cm)` IMMUTABLE — R-07e default: ən erkən əkmə ili + N − 1; N = 5 yalnız alma (`products.system_key = 'APPLE'`) **ənənəvi** sıxlıqda (sıxlıq = yarım-yuxarı `10⁸ ÷ (cərgə arası × ağac arası)` ağac/ha < 400, prototip `kvDensityOf`), qalan hər şey N = 3. Əkmə yoxdursa NULL → cavan sayılmır.
- `maya_rate_e4(amount, gram)` — vahid maya **₼/kq-ın on mində biri** (4 onluq, 3.08:79): `div(amount·10⁵·2 + gram, 2·gram)` (yarım yuxarı); gram = 0 → NULL («—», ⚡#21, **Q5 c**). API sahəsi `costPerKgE4` (tam ədəd; 1611 = 0,1611 ₼/kq — float yox, K-04).
- `season_harvest(season_id, end_on)` — sezon pəncərəsində (`start_on … COALESCE(end_on, ∞)`) tamamlanmış sahə işlərinin yığımı, kvartal × sort, qram (`work_plans.business_date` = iş günü).
- `season_cost_shares(season_id)` — **maya iterasiyasının özü** (izahat sətirləri; panel = Σ sətirlər, qəpik fərqi yoxdur):
  - Xərc mənbələri: `financial_events` `kind = EXPENSE`, `CONFIRMED`, pəncərədə, `source_module IS NULL` (MS-, retro daxil — R-04; gələcək MW-) **və ya** `field-work` (Sİ- əmək). **Girmir:** `CAPEX` (R-06), alış MA- (`materials` — maya alışda yox, **sərfdə**: ADR-0009 «istehlak event-inə bağlanır»), satış, ləğvli. Material sərfi: `stock_movements` `FIELD_WORK` (sətir = iş qeydi), dəyər `stock_line_value(qty, COALESCE(partiya qiyməti, price_override))` (R-08, №19); qiymətsiz → dəyər 0 + `unpriced` (maya NATAMAM).
  - Hədəf: sətirli qeyd → sətrin kvartalı (+ sort varsa **birbaşa**, `VARIETY`); sətirsiz → **bağ-ümumi** (`FARM`): qeydin günündə məhsulunun sezonu olan **canlı** kvartallara (`deleted_at IS NULL`) **hektar** payı (`parcel_area_cm2`), largest-remainder bütün məhsulların kvartalları üzrə (cəm qorunur, digər məhsulun payı öz sezonuna gedir), bərabər qalıqda kvartal `id` sırası. Sərf: iş qeydinin kvartalı (+ qeydin sortu varsa birbaşa).
  - Kvartal hovuzu (`PARCEL` + `FARM` payları, sortsuz sərf) kvartal daxilində sortlara **yığım çəkisi** ilə (R-07b), yenə largest-remainder, bərabərlikdə sort `id` sırası. Kvartalda yığım yoxdursa pay sortsuz qalır → «təyin olunmamış» (maya «—»).
  - Cavan kvartal (R-07e): sezonun başlanğıc ili < `maya_mature_year` → bütün payı `young = true` = «cavan bağ qoyuluşu» (Sərmayə, törəmə), maya cədvəlinə girmir; hektar bazasında **qalır** (prototip).
  - R-07c (**Q11 a**): iş qeydinin `dose_deviation.items`-ində həmin materialın `pct > 0` (normadan **artıq**) → sətir `overNorm = true`; bölgü dəyişmir (prototip `:10478`).
- `season_maya_lines(season_id)` — kvartal × sort: yığım, birbaşa, ortaq, cəm, `cost_per_kg_e4`, cavan, natamam. `season_variety_figures(season_id)` — bağ-sort: yığım, cəm, maya; (W4b.5-dən) satış qram/gəlir, satılanın mayası `div(cost·sold·2 + harvest, 2·harvest)`, marja = gəlir − satılanın mayası (**Q12 a**: ümumi orta maya yoxdur).
- **Blend qadağası (3.08 q.7):** heç bir cavabda bütün sortların orta mayası yoxdur.

**Sapma / ⏳ (səssiz həll edilmir):** (1) kvartalın «həmin gün mövcudluğu» üçün yaranma tarixi istifadə olunmur — sezon 1 yanvardan geri yazılır (CreateSeasons) və retro xərc (R-04 owner əsaslandırması) yaranmadan əvvəlki günlərə düşür; prototip kimi **cari canlı kvartallar** hektar bazasıdır, silinmiş kvartal ortaq paydan çıxır (hədəfli xərci öz kvartalında qalır), `ARCHIVED` qalır — W4-SUALLAR Claude seçimi 5-dən sapma ⏳. (2) Kvartalın məhsulu dəyişibsə tarixçə yoxdur → cari məhsul ⏳. (3) Sahibin yetkinlik ili override-ı (`userKvMature`) yazılmır — yalnız default ⏳. (4) Cərgə hədəfli, sortsuz xərc kvartal hovuzu kimi bölünür (cərgələr sortu daraltmır) ⏳.

### Golden data (əl hesabı; test `test/golden/maya-golden.spec.ts` başında da yazılır)

Bağ F, sezonlar 2026-01-01-dən açıq: Alma (A), Şaftalı (P). Kvartallar (sahə = cərgə × arası × uzunluq sm²): K1 alma 10×400×10 000 = 40 000 000 (Golden + Fuji, 2020, intensiv) · K2 alma 5×400×10 000 = 20 000 000 (Golden, 2018) · K3 alma 5×600×10 000 = 30 000 000 (sıxlıq 10⁸/300 000 = 333 < 400 → ənənəvi, 2024 → yetkinlik 2028 > 2026 → **cavan**) · K4 şaftalı 10×500×10 000 = 50 000 000 (Redhaven, 2021) · K5 alma 5×400×11 000 = 22 000 000 (Golden + Granny, 2019, **yığımsız**). Hektar çəkisi ÷ 2 000 000 = 20 : 10 : 15 : 25 : 11, Σ 81. Yığım (pəncərədə): K1 Golden 3 000 kq, Fuji 1 000 kq · K2 Golden 2 000 kq · K4 Redhaven 4 000 kq; 2025-12-20 K1 Golden 999 kq → pəncərədən kənar.

| Qeyd | Məbləğ (q) | Bölgü (largest-remainder) |
|---|---|---|
| E1 bağ-ümumi 05-10 | 100 000 | 2 000 000/81 … floor 24 691 · 12 345 · 18 518 · 30 864 · 13 580 (Σ 99 998), qalıq r 29/55/42/16/20 → +1 K2, K3 → **K1 24 691 · K2 12 346 · K3 18 519 · K4 30 864 · K5 13 580**; K1 3:1 → 18 518 r1 / 6 172 r3 → Fuji +1 → **G 18 518 · F 6 173** |
| E6 retro bağ-ümumi 03-01 | 7 001 | floor 1 728 · 864 · 1 296 · 2 160 · 950 (Σ 6 998), r 52/26/39/65/61 → +1 K4, K5, K1 → **1 729 · 864 · 1 296 · 2 161 · 951**; K1 → 1 296 r3 / 432 r1 → **G 1 297 · F 432** |
| E13 bərabərlik yoxlaması 04-01 | 18 | floor 4 · 2 · 3 · 5 · 2 (Σ 16), r 36/18/27/45/36 → K4, sonra **K1 = K5 (36) → kvartal sırası K1** → **5 · 2 · 3 · 6 · 2**; K1 → 3 r3 / 1 r1 → **G 4 · F 1** |
| E2 K1 sortsuz 06-01 | 30 002 | 22 501 r2 / 7 500 r2 → **bərabər → sort sırası Golden** → **G 22 502 · F 7 500** |
| E3 K1 Fuji 06-15 | 20 000 | birbaşa F |
| E4 iki sətir 07-01 | 25 000 | K2 Golden 10 000 birbaşa · K3 15 000 (cavan) |
| E5 Sİ- əmək (field-work) 08-01 | 8 000 | K2 Golden birbaşa |
| E14 K4 Redhaven 08-20 | 43 | şaftalıya, almaya girmir |
| C1 sərf K1 sortsuz 06-10, artıq doza (pct 35) | 5 000 + 3 000 = 8 000 | 3:1 → G 6 000 · F 2 000, `overNorm` |
| C2 sərf K2 Golden, qiymətsiz partiya | 0 | `unpriced` |
| C3 sərf K1 Fuji, 3 000 milli × 333 (az doza pct −30) | 999 | birbaşa F, `overNorm = false` |
| C4 sərf K2 sortsuz, override 250 × 2 000 milli | 500 | G |
| **Girmir:** E5b Sİ- CAPEX 9 999 · ləğvli 12 345 · SR- 50 000 · alış MA- 40 000 · 2025-12-31 MS- 5 000 · satış · başqa bağ/org | — | — |

**Nəticə:** K1 Golden 18 518 + 1 297 + 4 + 22 502 + 6 000 = **48 321** → 48 321·10⁵/3 000 000 = 1 610,7 → **1 611** · K1 Fuji 6 173 + 432 + 1 + 7 500 + 20 000 + 2 000 + 999 = **37 105** (birbaşa 20 999, ortaq 16 106) → 3 710,5 → **3 711** (yarım yuxarı; bankir 3 710) · K2 Golden 12 346 + 864 + 2 + 10 000 + 8 000 + 0 + 500 = **31 712** (birbaşa 18 000) → 1 585,6 → **1 586** · bağ Golden 80 033 / 5 000 kq → **1 601** · bağ Fuji **3 711** · cavan sərmayə K3 18 519 + 1 296 + 3 + 15 000 = **34 818** · təyin olunmamış K5 13 580 + 951 + 2 = **14 533** (maya «—») · şaftalı K4 30 864 + 2 161 + 6 + 43 = **33 074** → 826,85 → **827**. Yoxlama: E1 Σ = 100 000, E6 Σ = 7 001, E13 Σ = 18. Kateqoriyalar (alma, cavansız): Suvarma (E1, E2) 50 617 + 30 002 = 80 619 · Təmir (E3, E4-K2, E6, E13) 20 000 + 10 000 + 3 544 + 9 = 33 553 · Əmək 8 000 · Material 9 499 → Σ 131 671 = 48 321 + 37 105 + 31 712 + 14 533.
**Satış golden (W4b.5, Q4):** alma sezonuna S1 Golden 1 500 kq × 80 = 120 000 (nağd) · S2 Fuji 1 200 kq × 100 = 120 000 · S4 Golden retro 100 kq × 50 = 5 000 · ləğvli Golden 999 kq girmir. Qalıq: Golden 5 000 − 1 600 = **3 400 kq**, Fuji **−200 kq** (məxrəc şübhəli). Golden: satılanın mayası 80 033 × 1 600 000 / 5 000 000 = 25 610,56 → **25 611**, marja 125 000 − 25 611 = **99 389**, orta qiymət 125 000·10⁵/1 600 000 = 7 812,5 → **7 813**. Fuji: 37 105 × 1,2 = **44 526**, marja **75 474**, qiymət **10 000**.

### Endpointlər

| Route | Hüquq | Rollar |
|---|---|---|
| `GET /v1/finance/maya?farmId=&seasonId=&parcelId?&varietyId?` — kvartal-sort sətirləri + bağ-sort + cavan/təyin olunmamış/natamam cəmləri | FINANCE READ | S·Mü·Me·B; A·O 403 |
| `GET /v1/finance/maya/categories?…` — «PUL HARA GEDİB» (kateqoriya / material), cavansız | FINANCE READ | eyni |
| `GET /v1/finance/maya/explain?…&page&limit` — sətir-sətir (`source` EVENT·MATERIAL, `basis` VARIETY·PARCEL·FARM, `overNorm`, `unpriced`, `young`, pay, qeydin cəmi) | FINANCE READ | eyni |
| `GET /v1/finance/product-balance?farmId=&seasonId=` · `GET /v1/finance/income-summary?farmId=&seasonId=` | FINANCE READ | eyni |
| `POST /v1/seasons/{id}/close` · `POST /v1/seasons/{id}/reopen` · `PATCH /v1/seasons/{id}` | yeni `FinanceSubject.SEASONS` UPDATE | **yalnız S** (R-07a, Q13 a); Mü·Me·A·O·B 403 |

Axtarış (`search`) filtri izahatda yoxdur ⏳ (sətirlər səhifələnir, klient süzür).

### Sezon bağlama / yenidən açma / tarix (as designed)

- **Bağlama** `{farmId, endOn, reason?}`: açarın `(bağ, məhsul)` sezonları `FOR UPDATE` (start sırası); sezon `OPEN` deyilsə 409 `STALE_UPDATE`. Sərt blok (422 `R-07a`): `endOn < startOn`, `endOn >` bağın günü (K-16). 4 yoxlama (`season_close_checks(season, endOn)`): yığım yoxdur · bitməmiş sort (yetkin canlı kvartalda əkilib, pəncərədə yığımı yoxdur — prototipin `sortDone` işarəsi əvəzinə törəmə ⏳) · açıq iş (pəncərədə `PENDING` sətir) · satış > öz yığımı (Q4 sezonuna yazılan satış). Biri varsa `reason` (≥ 3) məcburi, yoxsa 422 `R-07a-checks` + `details.warnings`. Sonra: status `CLOSED`, `end_on`; **son + 1 gündən yeni `OPEN` sezon**; audit `season_closed` (səbəb, xəbərdarlıqlar, **bağlanma anındakı bağ-sort mayası** — snapshot yox, ADR-0009) + `season_opened`. Heç nə donmur: maya hər oxuda yenidən hesablanır.
- **Q5 c:** yığımsız sezon bağlanır (xəbərdarlıq + səbəb), maya `costPerKgE4 = null` («—»), «Ziyan» adı/bayrağı yoxdur.
- **Yenidən açma** `{farmId, reason}`: yalnız son bağlı sezon (növbəti = açıq, `start = end + 1`); növbəti sezon silinir, bu sezon `OPEN`, `end_on NULL`; audit `season_reopened` (silinən sezonun surəti). Növbəti sezona **satış yazılıbsa** (FK) → 409, fail-closed ⏳ (satış hadisəsi dəyişməzdir, köçürülə bilməz).
- **Tarix redaktəsi** `PATCH {farmId, updatedAt, startOn?, endOn?}` (R-07a, Q8 avto-retroaktiv): `startOn` yalnız açarın ilk sezonunda; `endOn` yalnız bağlı sezonda, növbətinin başlanğıcı `endOn + 1`-ə sürüşür (növbəti bağlıdırsa öz sonundan keçə bilməz); sərhədlər bağlamadakı kimi; köhnə token 409; audit diff.
- **Gec qeyd qapısı R-07f:** bağlı sezona düşən **maya yazısı** — `POST /v1/finance/events` (`EXPENSE`; sətirli → sətirlərin kvartallarının məhsulu, sətirsiz → canlı kvartalları olan bütün məhsullar) və sahə işinin tamamlanması (planın günü + kvartalın məhsulu: əmək, sərf, yığım) — `lateReason` (≥ 3) olmadan **422 `R-07f`** (`details.seasonIds`); səbəb audit diff-inə düşür. Qapı örtən sezon sətirlərini `FOR SHARE` oxuyur → paralel bağlama ilə növbəyə düzülür (yeni K-08 kənarı: sezon → bağ). **Girmir:** `CAPEX` (mayaya girmir), satış (Q4: köhnə məhsulun satışı bağlanmadan sonrakı adi axındır, maya = xərc ÷ yığım dəyişmir), ləğvlər (ləğv onsuz da səbəblidir ≥ 3 — R-07f ödənir). W4a MW- eyni qapını çağıracaq.

### Q4 — satışın sezonu (as designed)

`financial_events.season_id` (yalnız `INCOME` + `variety_id`; FK `(org, farm, season) → seasons`; indeks `(org_id, season_id)` — sezonun satış cəmi). `POST /v1/finance/sales` ixtiyari `seasonId`: verilibsə — bağın, **sortun məhsulunun** sezonu, `businessDate ≥ startOn` (başlamamış sezonun məhsulu satılmır) → yoxsa 422 `3.8.5-season`; «Digər məhsul» + `seasonId` → 422. Verilməyibsə **default (Q4 a):** satış gününə qədər başlamış sezonlar arasında sortun **qalığı > 0 olan ən köhnəsi** (yığım − təsdiqli satış həmin sezonda); yoxdursa satış gününü örtən sezon; belə sezon yoxdursa `null` (icrada dəqiqləşdi: «ən erkən sezon» fallback-i başlamamış sezonu seçə bilərdi — validasiya ilə ziddiyyət). Cavab (`FinEventResponseDTO`) `seasonId` daşıyır. Mövcud satışlar backfill olunmur (`null`, prod data yoxdur; `finance_void_guard` UPDATE-i bağlayır) ⏳.

### Alt-tasklar

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W4b.1 | Plan + golden əl hesabı (bu bölmə) | owner oxuyur | ✅ bu bölmə |
| W4b.2 | Migration `CreateMayaFunctions` (6 funksiya, yuxarıda) | `maya-golden.spec`: hər rəqəm yuxarıdakı cədvəldən, 2-org (B görünmür), funksiyalar app rolu + RLS altında; `maya_mature_year` sərhədləri (399/400, alma/digər) | golden yaşıl; migration mutasiyaları qırmızı (hektar → bərabər, qalıq sırası, `pct > 0` → `<> 0`, N 5 → 3) |
| W4b.3 | `GET /v1/finance/maya`, `/categories`, `/explain` (finance `MayaRepo/Service/Controller`, converter) | HTTP: golden dünyasında eyni rəqəmlər, filtrlər, səhifələmə, 404 başqa bağın sezonu, rol matrisi | mutasiya qırmızı |
| W4b.4 | Q4: migration `AddSaleSeason` + DTO + default + validasiya | schema spec (CHECK, FK başqa bağ), HTTP: default köhnə qalıqlı sezon → qalıq bitəndə növbəti; explicit; 422-lər; «Digər məhsul» | mutasiya qırmızı |
| W4b.5 | `season_variety_figures` satışla (`CREATE OR REPLACE`), `GET product-balance`, `GET income-summary` | golden satış rəqəmləri; HTTP rollar | mutasiya qırmızı |
| W4b.6 | Bağlama + yenidən açma (`FinanceSubject.SEASONS`, `season_close_checks`) | HTTP: hər yoxlama ayrıca, səbəbsiz 422, sərt bloklar, 409 ikinci bağlama, yeni sezon son + 1, audit maya rəqəmi, yığımsız «—» (Q5), yenidən açma + növbəti silinir, satışlı növbəti 409, rol 403 | mutasiya qırmızı |
| W4b.7 | Gec qeyd qapısı R-07f (xərc, tamamlama) | HTTP: bağlı sezona səbəbsiz 422, səbəblə 201 + audit; açıq sezona səbəbsiz 201; CAPEX/satış qapısız; deterministik kilid testi (bağlama sezonu tutur → xərc gözləyir → sonra 422) | mutasiya qırmızı |
| W4b.8 | `PATCH /v1/seasons/{id}` tarixlər | HTTP: ilk sezonun başlanğıcı, bağlı sezonun sonu + növbəti sürüşür, rəddlər, token 409, golden rəqəmin tarixlə dəyişməsi | mutasiya qırmızı |
| W4b.9 | EXPLAIN + ölçmə (sintetik bağ, app rolu + RLS), OpenAPI + diff, 3.08 «Kodda», `module-ownership` cütləri, K-08 kənarı, SESSION-STATE, tam `yarn test` + `yarn test:cost`, dev `migration:run` | rəqəm + büdcə payı; `^Tests:` | hesabat (push/merge yox — owner review edir) |

### W4b — icra nəticəsi (2026-10-06, `w4b-maya`, ~~push/merge YOX~~ → ✅ merge `43ab4d2` 2026-10-06)

| # | Commit | Sübut (nə sübut olunub) | Mutasiyalar (hamısı qırmızı) |
|---|---|---|---|
| W4b.2 | `cb0d192` | `test/golden/maya-golden.spec.ts`: hər kvartal-sort, bağ-sort, cavan sərmayə, təyin olunmamış, şaftalı, sətir-sətir qeyd payları, kateqoriyalar — əl hesabı spec başında; 2-org (B-nin sezonu A-ya boş, əksinə) | hektar → bərabər · kvartal bərabərlik sırası · over-norm `pct <> 0` · N 5 → 3 · yığım çəkisi → bərabər · vahid maya floor · alış sayılır · cavan yetkin kimi |
| W4b.3 | `f333c2c` | `test/finance/maya.spec.ts` 13: API-dən eyni rəqəmlər, filtr, səhifə, 404 başqa bağın sezonu, 422, rol matrisi | FIELD_WORK READ (Operator 403) · bağsız sezon axtarışı · offset · sort filtri tərs |
| W4b.4 | `6ccb0de` | `test/finance/sales-season.spec.ts` 10: default qalıqlı ən köhnə → bitəndə günün sezonu, ləğv kq qaytarır, explicit, başqa məhsul/bağ/yox, başlamamış, «Digər məhsul», jurnal, CHECK, FK | qalıq sırası · ləğvli sayılır · başlanğıc yoxlaması · məhsul uyğunluğu · migration CHECK |
| W4b.5 | `2529a99` | golden: qalıq, gəlir, satılanın mayası, marja, kanal; heç yığılmamış sort — maya/marja `null` (Q5 c); HTTP 20 | ləğvli satış · floor · qalıq satışsız · `denominatorSuspect` tərs · FIELD_WORK READ |
| W4b.6 | `c3f3c12` | golden: 4 yoxlama (cavan kvartaldakı sort «bitməmiş» deyil, pəncərə sonu); `test/plantings/season-close.spec.ts` 18 | cavan filtri · PENDING genişləndi · pəncərə +30 · oversold ×2 · PLANTINGS UPDATE (Menecer) · səbəb soruşulmur · növbəti +2 gün · bu gün yoxlaması · satış saxlaması |
| W4b.7 | `d18e691` | `test/finance/late-record.spec.ts` 9, o cümlədən deterministik kilid testi (bağlama sezonu tutur → xərc gözləyir → 422) | CAPEX qapıda · `FOR SHARE` silindi · yığım sayılmır · bağlı uyğunlaşmır |
| W4b.8 | `60d7226` | `test/plantings/season-dates.spec.ts` 8 (başlanğıc xərcdən sonraya keçəndə maya 200 → 0) | token · növbəti +2 · ilk-sezon qaydası · növbətinin son həddi |
| W4b.9 | `aad8dd6` | K-19 ölçmə → `OptimizeMayaFunctions`; golden yenidən əl ilə (17) | məhsullar bərabər · panel bərabərlik tərs · sətir bərabərlik tərs · yığım çəkisi bərabər · `unpriced` itdi |

**İcrada dəyişən dizayn (planı yeniləyən):**
1. **R-07b iki addımda** (`aad8dd6`): bağ-ümumi xərc əvvəl **məhsullar** arasında (canlı sahələrinin cəmi ilə), sonra sezonun məhsulu daxilində **kvartallar** arasında; hər addım largest-remainder. 3.08 q.5 «kvartallar/məhsullar arasında HEKTAR payı» ilə üst-üstə düşür; tək addımdan fərq yalnız qəpik yerləşməsidir, cəm qorunur. Səbəb: ölçmə (aşağıda).
2. **Panel ↔ izahat:** `season_maya_lines` (maya, bağ-sort, gəlir, bağlama jurnalı) əvvəl cəmləyir, sonra bölür; `season_cost_shares` (izahat, kateqoriya barları) hər qeydi ayrıca bölür. Sortun sətirləri panel rəqəmindən qəpik-qəpik fərqlənə bilər — Handoff §6 «panel rəqəmi ilə qəpik fərqi yalnız yuvarlaqlaşdırmadan». Golden-də görünür: K1 Golden panel 48 324, sətirlər 48 325.
3. **Material sərfi** iş qeydinin sortu varsa birbaşa həmin sorta (prototip `:10478` sərfi həmişə çəki ilə bölürdü; əməyin hədəf qaydası — 3.08 q.9 — sərfə də tətbiq olundu).
4. **Default satış sezonu** yalnız satış gününə qədər başlamış sezonlardan seçilir (yuxarıda düzəldildi).
5. **Sezon jurnalı:** bağlama `season_closed` (səbəb, xəbərdarlıqlar, `maya` = bağ-sort + cavan + təyin olunmamış) + `season_opened`; yenidən açma `season_reopened` (silinən sezonun surəti); tarix `season_dates_changed`. Sezon cədvəlinə yeni sütun yoxdur (kim/nə vaxt/səbəb audit-dədir).

**Ölçmə (K-19, app rolu + RLS, 7 dəfə, load ~1.5–2; sintetik bağ-il, test DB şablonundan scratch baza):** «böyük» = 60 kvartal, 3 məhsul, 2 000 xərc (yarısı bağ-ümumi), 2 000 iş sətri (600 yığım, 1 400 sərfli), 500 satış — owner həcmi < 5 000 qeyd/bağ/il (§33) sərhədində; «orta» = 15 kvartal, 600 xərc, 600 iş, 150 satış.
- **Əvvəl** (`CreateMayaFunctions`, böyük): `season_cost_shares` 2 790 ms; `season_maya_lines` 10 dəq-də bitmədi (ləğv edildi).
- **Sonra** (ms, min–max): böyük — maya sətirləri 35–47 · bağ-sort 36–45 · **izahat səhifəsi 441–524** · **kateqoriyalar 427–479** · gəlir 37–48 · kanal 1–3 · məhsul qalığı 8–12 · bağlama yoxlamaları 18–24 · default satış sezonu 5–10 · gec qeyd qapısı 0.3–1.8. Orta — sətirlər 15–27 · bağ-sort 15–26 · izahat 51–75 · kateqoriyalar 50–74 · gəlir 16–26.
- Büdcə payı (300 ms p95, srs 09 §7.2): `GET /maya` ≈ sətirlər + bağ-sort ≈ 71–92 ms böyükdə (**24–31 %**), 31–53 ms ortada (10–18 %); gəlir ≈ 13–17 %; **izahat və kateqoriyalar böyük bağda 147–175 %** — büdcədən kənar ⏳ (40 000 izahat sətri: 1 000 bağ-ümumi qeyd × 20 kvartal × 2 sort; həll namizədi: kateqoriyaları sort filtri olmadan kvartal səviyyəsində cəmləmək, izahatı qeyd səviyyəsində səhifələmək). Orta bağda 17–25 %.
- Ölçmə skripti scratchpad-dadır (repo-ya yazılmadı); `yarn test:cost`-a maya cost spec-i əlavə olunmayıb ⏳.

**⏳ (fail-closed / dar seçim, spec-də işarələndi):** cari canlı kvartallar hektar bazasıdır (yaranma/arxiv tarixi yoxdur) · kvartalın məhsul tarixçəsi yoxdur · sahibin yetkinlik ili override-ı yoxdur (yalnız default) · cərgə hədəfi sortu daraltmır · «bitməmiş sort» törəmədir (prototipin `sortDone` işarəsi yox) · növbəti sezona satış yazılıbsa yenidən açma 423 (ləğvli satış da saxlayır — FK) · köhnə satışların sezonu yoxdur · izahatda axtarış filtri yoxdur · «Digər məhsul» sezon xülasəsinə düşmür · sezon tarixi dəyişəndə satışların günü yenidən yoxlanmır · izahat/kateqoriyalar böyük bağda büdcədən kənar.

### W4b — review düzəlişləri (2026-10-06; code review xhigh: 2 High, 2 Medium, 8 Low; security təmiz; owner §34 son 3 sətir)

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W4b.R1 (M2) | R-07e **məhsul ili** (owner): sezon iyul–dekabrda başlayırsa məhsul ili = başlanğıc + 1, yanvar–iyunda = başlanğıc; `maya_crop_year` + `season_parcels` | golden: dekabr- və mart-başlanğıclı sezonlar (cavan / yetkin), iyun/iyul sərhədi | mutasiya qırmızı |
| W4b.R2 (H2, L1, L5, L6) | **Panel həqiqətdir; izahat sətirləri və kateqoriya barları panel rəqəminə qəpik-dəqiq bərabərdir.** `season_cost_items` (qeyd-qeyd xərclər + kvartalların bağ-ümumi payı, bir dəfə), panel (`season_maya_lines`) ondan; `season_maya_rows(season, variety?, parcel?)` — baxılan rəqəmin (hüceyrə / sort / kvartal / yetkin cəm) dəqiq hissələri olduğu kimi, yuvarlaqlanan hissəsi qeydlər üzrə largest-remainder (qalıq, sonra qeyd açarının md5-i — kiçik id-yə meylsiz); izahat və kateqoriyalar ondan. `season_cost_shares` silinir. `GET /maya` sətirləri bir dəfə hesablayır (L6, `season_maya_report`). Gəlirdə satılanın mayası ümumi mayadan çox ola bilməz (`LEAST(sold, harvest)`), «məxrəc şübhəli» fiziki yığımla (bütün kvartallar) — məhsul qalığı və bağlama yoxlaması ilə eyni qayda (L5). Sıfır qəpiklik sətir yoxdur (L1). Üç yanlış iddia düzəlir (`OptimizeMayaFunctions.ts:18-20`, golden test adı, `maya.controller.ts:56`). | golden: Σ sətir = panel (hüceyrə, sort, kvartal, cavan kvartal, yetkin cəm), Σ bar = panel; çox qeydli, yaxın yığımlı fixture-də (köhnə meyl görünən) bərabərlik; HTTP | mutasiyalar qırmızı |
| W4b.R3 (H1) | Ölçmə 60 və 120 kvartalda (reviewer seed-i: 3 məhsul, 2 000 xərc yarısı bağ-ümumi, 2 000 iş); izahat, kateqoriyalar, `GET /maya` p95 ≤ 300 ms; `maya-cost.spec.ts` (60 kvartal) | rəqəmlər + büdcə payı; `yarn test:cost` | yaşıl, tavanlar flake etmir |
| W4b.R4 (M1) | `POST /v1/price-overrides` R-07f qapısından keçir: partiyanın bağlı sezona düşən sərfi varsa `lateReason`, audit-ə `closedSeasonIds` | HTTP: səbəbsiz 422, səbəblə 201 + audit, açıq sezon səbəbsiz | mutasiya qırmızı |
| W4b.R5 (L2) | Gec qeyd qapısı aid məhsulların **bütün** sezon sətirlərini `FOR SHARE` (açar sırası ilə) kilidləyir, sonra örtən sezonu yeni snapshot-la oxuyur — tarixi bağlı sezona keçirən PATCH-dən sonra da tutur | deterministik test: PATCH-i saxlayan tranzaksiya → xərc gözləyir → 422 | mutasiya qırmızı |
| W4b.R6 (L3) | Satışın sezonu (`seasonOf`) sezon sətrini `FOR SHARE` oxuyur — paralel yenidən açma 23503/500 vermir | deterministik test: silinən sezon → satış başqa sezona düşür, 201 | mutasiya qırmızı |
| W4b.R7 (L8) | Gec qeyd testləri: yalnız əmək və yalnız material ilə tamamlama | HTTP 422 | `movesCost` budaq mutasiyaları qırmızı |
| W4b.R8 (L4, L7 + sənəd) | L4 default sezon satış miqdarını nəzərə almır (owner Q4 hərfi) ⏳; L7 sıxlıq həddi 400 sabit (prototip `cfgIntens1` + kvartal override) ⏳; 3.08 «Kodda», ACIQ C11, SESSION-STATE; tam `yarn test` + `test:cost`; dev migration | `^Tests:` | hesabat |

**Review düzəlişləri — nəticə (2026-10-06):** R1 `a235fb5` (məhsul ili; golden 25, 2 mutasiya) · R2 `4eeafb4` (`ReworkMayaRows`: `season_cost_items`, panel ondan, `season_maya_report`, `season_maya_rows`; köhnə `season_cost_shares` silindi — invariant fixture-də köhnəsi hüceyrəyə 134 qəpik, 27 hüceyrədə 2 717 qəpik sürüşürdü, indi 0; gəlirdə `LEAST` + fiziki yığımla «məxrəc şübhəli»; izahat sətrindən `parcelId/varietyId/young` çıxdı; 6 mutasiya) · R3 `34f33a6` (60/120 kvartal ölçmə, `SpeedUpMayaRows` 70 → 42 ms, `maya-cost.spec`; 2 mutasiya) · R4/R5/R7 `c9a82ad` (retro qiymət qapısı, qapı açarın bütün sezonlarını kilidləyir + ikinci sorğu, L8 testləri; 4 mutasiya) · R6 `9c41ef5` (satış sezonu `FOR SHARE`; 1 mutasiya). L4, L7 ⏳ (3.08 «Kodda», ACIQ C11).
Ölçmə (psql, app rolu + RLS, 15 dəfə, load 1.9–3.1, max/p95 ms): 60 kvartal — `GET /maya` 36/30 · izahat sezon 52/48 · sort 51/46 · hüceyrə 61/49 · barlar sezon 58/50 · sort 43/36 · bağlama yoxlamaları 23/19; 120 kvartal — 45/35 · 77/62 · 52/44 · 51/46 · 106/83 · 54/45 · 20/18. `maya-cost.spec` (60 kvartal + 300 satış): load 1.8–2.1-də p95 33–56 ms (11–19 %), load 4–5-də p95 108–157 ms (36–52 %). Spill yoxdur (`temp_files` 0) → `work_mem` dəyişmədi.
Tam `yarn test`: unit 428 + integration 3286 (154 suite) yaşıl. `yarn test:cost`: iki run-da 7/8 — hər dəfə `cashbook-cost` (load 4–5, chromium + VS Code açıq; qAmount p50 182, qParty p50 220 ms), tək işlədəndə 1/1 (load ~4.5, qParty p50 80) — W4b-dən əvvəl də qeyd olunan flake; `maya-cost` hər üç run-da yaşıl. Dev bazası 87/87.

### W4b — delta review düzəlişləri (2026-10-06; `aad8dd6..9c41ef5`: security təmiz; code 2 High + 3 Low)

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W4b.D1 (H-1, L-a, L-b) | `season_maya_rows`: bağ-ümumi xərc yoxdursa (`product_area` 0) kvartal qeydlərinin çəkisi 0 olmasın (çarpan 1); bərabərlik açarı `md5(qeyd|əsas|qrup)`; payı 0 olan hüceyrədə də qiymətsiz istifadə göstərilsin | invariant spec: bağ-ümumi xərcsiz fixture (köhnə kodda qırmızı), qiymətsiz istifadə payı 0 hüceyrədə | mutasiya: «fallback yox» qırmızı |
| W4b.D2 (H-2) | Sort rəqəmi (kvartalsız): hüceyrə-hüceyrə bölgü yerinə **bir dəfə** — hər qeydin hüceyrələr üzrə cəmlənmiş çəkisi ilə (bağ-ümumi xərc: pay × K, K = Σ hüceyrə payı × sahə / hüceyrə çəkisi); Σ sətir = sort paneli dəqiq; kvartal verilibsə hüceyrə dəqiqliyi qalır | golden + invariant (Σ = panel); ölçmə tək məhsul 60/120/240 kvartal (əvvəl/sonra); `maya-cost.spec` ən pis hala (tək məhsul, 60 kvartal, yarısı bağ-ümumi) | p95 ≤ 300 ms |
| W4b.D3 (L-c + info) | Retro qiymət: ucuz domen rəddləri (yox/ləğvli/qiymətli partiya) qapıdan əvvəl; material kilidindən sonra partiya istifadələri yenidən yoxlanır (sezon kilidsiz — K-08 sırası) | HTTP: qiymətli partiya 422 sezon yoxlamasından əvvəl | mutasiya qırmızı |
| W4b.D4 | `maya-query.dto` təsvirləri; tam test, `test:cost` (load ilə), dev migration, sənədlər | `^Tests:` | hesabat |

**Delta review düzəlişləri — nəticə (2026-10-06):** D1+D2 `bda0f4b` (`FixMayaRowsScaling`: bağ-ümumi xərcsiz sezonda çəki 0 olmur; sortun bağ rəqəmi bir keçiddə; md5 açarına qrup və rəqəm; payı 0 hüceyrədə qiymətsiz istifadə; CTE join-ları massiv/kiçik pooled dəst — 4 mutasiya qırmızı, o cümlədən «fallback yox»), D3 `b840b6e` (retro qiymət: adi rəddlər əvvəl, material kilidindən sonra istifadələr yenidən; deterministik yarış testi; 2 mutasiya). Ölçmə tək məhsulda (psql, load 2.2–3.0, p95 ms) — sortun izahatı/barları: əvvəl 685/567 (60), 1 443/1 367 (120), 2 966/2 745 (240); sonra 126/168, 104/109, 138/140. `maya-cost.spec` ən pis hala keçdi (bir məhsul, 60 kvartal): p95 ≤ 120 ms (load 2–2.7); köhnə funksiya ilə qırmızı (559/561 ms, 186 %).

## W4a — aylıq maaş ✅ (2026-10-06…07, `main` = `55e641b`)

**Mənbə:** [[code-sessions/W4-SUALLAR]] (qaralama W4a.1–8, «Soruşulmur», Claude seçimləri 1–4, ziddiyyət 1–4, 8) · [[code-sessions/OWNER-QERARLAR-2]] §34 (Q1 a · Q2 a · Q3 a · Q6 a · Q7 a · Q8 a · Q9 a · Q10 a) · [[texniki-hesabat/03-modullar/3.08-finance]] q.15, q.22, :60-61, :110 · [[texniki-hesabat/03-modullar/3.09-accounts]] :28, :57, q.7–9, q.11 · [[texniki-hesabat/03-modullar/3.10-registry]] :27, :33, q.2, q.6 · Handoff R-24/R-26/R-35 · PROTO `agri FMS.dc.html:9996-10061`. Repo `main` = `43ab4d2` (W4b daxil).

### Model (as designed)

- **MW- = `financial_events` sətri** (spine, ayrıca cədvəl yox): `kind = EXPENSE`, `source_module NULL` (typed), kateqoriya = bağın kilidli `MONTHLY_SALARY` sistem sətri, **sətirsiz** (bağ-ümumi → W4b maya yolu dəyişmədən: `EXPENSE + CONFIRMED + source_module IS NULL`, retro daxil), seriya `MW-` (`DOC_SERIES_PREFIX.MONTHLY_WAGE` artıq var). Yeni sütunlar: `employee_id` (FK `(org, farm, employee)` → işçi qeydin bağındandır, Claude seçimi 2) + `salary_month` (ayın 1-i). CHECK: ikisi birlikdə; `salary_month` ayın 1-i; `business_date` həmin ayın içində; işçi sətri yalnız `EXPENSE`, tərəfsiz, mənbəsiz, **heç vaxt `paid`** (Q2 a: maaş həmişə «borc + ÖD» cütüdür). **Möhür:** qismən UNIQUE `(org_id, farm_id, employee_id, salary_month) WHERE status = 'CONFIRMED' AND employee_id IS NOT NULL` → eyni ay ikinci dəfə 409 `DUPLICATE`; ləğvli sətir möhür deyil (3.08 q.15).
- **Tarix (Q2 a):** MW- `business_date` = ayın son günü; ay bağın günündə (K-16) hələ bitməyibsə = bu gün; gələcək ay 422. Ödənən hissə = **hədəfli ÖD** (`payee = EMPLOYEE`, `payment_targets.event_id` = MW-) bu günün tarixi ilə.
- **Ödəniş `payee = EMPLOYEE`** (Q1 a, ziddiyyət 1): enum-a etiket + `payments.employee_id` FK; CHECK: `EMPLOYEE` → işçi var, tərəf yox, yalnız `OUT`. **İşçi balansı törəmədir** — view `employee_balances` (`security_invoker`): + təsdiqli, ödənilməmiş, retro olmayan MW- − təsdiqli işçi ÖD-ləri; müsbət = bağ işçiyə borcludur, mənfi = işçidə avans var. `party_balances`/kassa view-u dəyişmir (kassa bütün ÖD-ləri artıq sayır; `party_balances` `party_id IS NOT NULL` süzür).
- **FIFO (R-24, K-06 istisnası):** hansı MW-nin bağlandığı saxlanmır — `allocateDebts` (mövcud saf funksiya) işçinin növbəsi (MW- köhnədən: tarix, yaranma, id) + balans + canlı ÖD-lər (adlar əvvəl) ilə törənir. **Avans (Q6 a):** hədəfsiz ÖD ay bitmədən → balans mənfi; maaş yazılanda borcdan avtomatik çıxılır (FIFO pool). Maaş pəncərəsində artıq ödəmə yoxdur (3.08 q.15): sətrin `paidNow` ≤ `min(məbləğ, max(0, balans + məbləğ))` — avansla örtülən hissə yenidən ödənmir.
- **Kilid (K-08 yeni kənar):** işçi balansını dəyişən hər yazı işçi sətrini `FOR NO KEY UPDATE` (id sırası) tutur — maaş yazısı, işçi ÖD-i, MW- ləğvi. Sıra: **sezon → işçi → hadisə → bağ → `doc_sequences`**. FK-ların KEY SHARE-i NO KEY UPDATE ilə toqquşmur.
- **`employees.left_on` (Q8 a):** söndürəndə yazılır (default bağın bu günü; gələcək 422), yenidən aktivləşdirəndə silinir; CHECK `left_on IS NULL OR NOT active`. Ay M-in siyahısı: canlı işçi, `active` və ya `left_on ≥ M-in 1-i`. W4a-dan əvvəl söndürülmüş işçinin `left_on`-u yoxdur → siyahıya düşmür ⏳.
- **Köhnə qeyd (Q9 a):** sətir `retro` → `is_retro`, pul/borc/adam yoxdur, mayaya girir, möhür qoyulur.
- **Gec qeyd (R-07f):** maaş yazısı bağ-ümumi `EXPENSE`-dir → `SeasonGateService.assertLateReason(..., parcelIds = null)`; bağlı sezona düşən ay `lateReason` olmadan 422; səbəb hər MW- audit sətrinə. Ləğv qapısızdır (W4b qərarı).
- **Vergi (Q7 a), dövr kilidi (Q10 a):** yoxdur.

### Endpointlər və rollar

| Route | Hüquq | Rollar |
|---|---|---|
| `GET /v1/finance/salaries?farmId=&month=YYYY-MM&page&limit` — ayın siyahısı: işçi, kart maaşı, `leftOn`, davamiyyət günləri (`attendance_days` təsdiqli + iş sətirlərinin iştirakçı günləri), möhür (MW- №, məbləğ, retro), işçinin cari balansı | yeni `FinanceSubject.SALARIES` READ | S·Mü (3.08:60); Me·A·O·B 403 |
| `POST /v1/finance/salaries/calculate` — `{clientUuid, farmId, month, assignedById?, paidById?, lateReason?, rows[{employeeId, amount?, note?, paidNow?, retro?}]}` | `SALARIES` CREATE | S·Mü (3.08:61) |
| `POST /v1/payments/employees` — işçiyə ÖD (avans və ya borc; `eventIds?` adlı MW-lər, qalanı FIFO) | `FinanceSubject.WAGE_PAYMENTS` CREATE | S·Mü·Me (D26④); **Menecer avans verə bilməz** (məbləğ > borc → 403) ⏳ |
| `GET /v1/balances/employees` · `/employees/{id}` (MW- örtüyü) · `/employees/{id}/history` | FINANCE READ | S·Mü·Me·B |
| Ləğv: MW- `POST /v1/finance/events/{id}/cancel`, ÖD `POST /v1/payments/{id}/cancel` (mövcud) | FINANCE VOID | S·Mü |
| `PATCH /v1/employees/{id}` `leftOn?` (mövcud) | REGISTRY EMPLOYEES UPDATE | dəyişmir |

### Alt-tasklar

| # | Nə edilir | Necə yoxlanır | Done |
|---|---|---|---|
| W4a.1 | Kilidli sistem kateqoriyası `MONTHLY_SALARY` (seed + `LOCKED_SYSTEM_KEYS`) + köhnə bağlara backfill migration (ad toqquşan bağ ötürülür ⏳) | seed testi (yeni bağda var, `EXPENSE`), backfill (köhnə bağ alır, təkrar yox), söndürmə/ad dəyişmə 422 | mutasiya qırmızı (migration + LOCKED) |
| W4a.2 | Migration: `financial_events.employee_id/salary_month` + CHECK-lər + möhür indeksi; `payment_payee` + `EMPLOYEE`, `payments.employee_id` + CHECK + indeks; `employees.left_on` + CHECK; view `employee_balances`; entity/`TABLE_X`/drift | `finance-schema.spec` (hər CHECK adı ilə, möhür UNIQUE, ləğvli möhür deyil), drift, cross-org FK, view RLS (2-org) | migration mutasiyaları qırmızı |
| W4a.3 | `left_on` PATCH-də (Q8); işçi silinməsi balans ≠ 0 → 422 `3.10.5-balance` (B3, tərəf presedenti) | HTTP: söndür → bu gün / verilən gün, gələcək 422, aktivləşdir → null, söndürmədən `leftOn` 422; balanslı işçi silinmir | mutasiya qırmızı |
| W4a.4 | `GET /v1/balances/employees` (+ `/{id}`, `/{id}/history`) — FIFO örtük `allocateDebts` ilə | HTTP əl hesabı (avans, qismən, adlı), rol matrisi, başqa bağ 404, 2-org | mutasiya qırmızı |
| W4a.5 | `POST /v1/payments/employees` — R-26, R-01, adlı MW- (açıq, təsdiqli, retro deyil, B10), FIFO, Menecer avansı 403, işçi kilidi | HTTP: avans, adlı, artıq ödəniş, overdraft, rəddlər, Menecer, retry; balans əl hesabı | mutasiya qırmızı |
| W4a.6 | `POST /v1/finance/salaries/calculate` — bir bağ, sətirlər, tarix (Q2), borc + hədəfli ÖD, retro, möhür 409, R-01 bağ cəmi, R-26 (tapşıran həmişə, ödəyən pul çıxanda), fərqli məbləğ → qeyd, söndürülmüş/sonrakı ay 422, gələcək ay 422, R-07f, retry, audit | HTTP: tam/qismən/borc/retro/avansla netləşmə, rəddlər, rol matrisi, maya-ya düşür (golden kimi əl hesabı) | mutasiya qırmızı |
| W4a.7 | `GET /v1/finance/salaries` — siyahı + davamiyyət + möhür + balans | HTTP: söndürülmüş (bu ay var, sonrakı yox), möhür, davamiyyət sayı, rollar | mutasiya qırmızı |
| W4a.8 | Ləğv: MW- mövcud yolla (işçi kilidi), hədəfli ÖD-li → 423, ÖD ləğvindən sonra MW- ləğvi, möhür boşalır → yenidən yazılır; FIFO-örtüklü MW- ləğvi → pay avansa | HTTP + balans əl hesabı | mutasiya qırmızı |
| W4a.9 | Yarış testləri (deterministik): eyni ay iki sorğu → biri 409 `DUPLICATE`; işçi kilidi: iki paralel ÖD Menecer limitində; `lock-cycle` | `pg_stat_activity` gözləmə aşkarı (ALINMADI №96) | köhnə (kilidsiz) kodda qırmızı |
| W4a.10 | K-19 ölçmə (200 işçi × 24 ay, app rolu + RLS), OpenAPI + diff, 3.08/3.09/3.10 «Kodda», CONVENTIONS K-08 kənarı (vault nüsxəsi eyni), `module-ownership` cütləri, tam `yarn test` + `test:cost`, dev `migration:run`, SESSION-STATE | rəqəm + büdcə payı; `^Tests:` | hesabat (push/merge yox) |

## W5 — machinery + yanacaq (plan) — ✅ W5a `547e97b` (2026-10-08), W5b `4b3e266` (2026-10-10)

**Status:** plan + spec yazıldı 2026-10-07 (~~kod yoxdur~~ → ✅ W5a merge `547e97b` 2026-10-08, W5b `4b3e266` 2026-10-10; LINT 2026-10-20). **Spec:** [[texniki-hesabat/03-modullar/3.12-machinery]] §3.12.10 (entity · endpoint · qayda M-1…M-15, F-1…F-19 · validasiya · SQL · kilid · maya · siqnallar · qərar reyestri · ziddiyyətlər). **Mənbə:** 3.12.1–3.12.9 · Handoff §N3 R-46…R-49 (`Backend Handoff.md:454-469`), §1a :140 (D-06), :253 (R-39) · `hesabat/N3 Yanacaq analiz - 2026-08-18.md` §8–§11 · prototip `agri FMS.dc.html` · delta B12/B14 · 3.06 q.18 · 3.07 · 3.08 :25 · 3.13 · 04 :76/:90 · CONVENTIONS K-04/K-05/K-08/K-19/K-20 · repo `main` = `55e641b`. **İki dalğa:** W5a (texnika nüvəsi, branch `w5a-machinery`) əvvəl, W5b (yanacaq, branch `w5b-fuel`) sonra — W5b W5a-nın `machines`, `work_entries.machine_id` və `machine_cost_class`-ına söykənir.

### Model (qısa; tam → 3.12.10)

- **Texnika:** `machine_types` (bağın kataloqu, sinif + sistem seed + istifadəçi növü) · `machines` (sinif `SELF_PROPELLED | IMPLEMENT`, `type_id` kompozit FK ilə sinfə bağlı, `*_milli` saatlar, `buy_price` İNFO, soft delete) · `machine_services` (append-only, `corrects_id`). `work_entries` + `machine_id`, `implement_id` (plan), `machine_hours_milli` (tamamlama, guard siyahısına). `financial_events.machine_id` (yalnız əl ilə EXPENSE). `fin_categories.machine_cost_class` (`FUEL | REPAIR`) + sistem kateqoriyası `FUEL`.
- **Yanacaq — öz kiçik ledger-i** (material deyil; səbəb 3.12.10.1: anbar ledger-ində lokasiya yoxdur, 16 mövcud fayl süzgəc istəyərdi, R-47/R-48 qaydaları fərqlidir): `fuel_tanks` · `fuel_moves` (YN-№; `PURCHASE · ISSUE · COUNT · RETURN`; daxilolma sətirləri partiyadır, dəyəri saxlanır) · `fuel_takes` (FIFO bölgüsü, dəyəri kumulyativ yuvarlaqlaşdırma ilə — bitmiş partiya qəpiyinə qədər öz dəyərini verir) · view `fuel_batch_balances`, `fuel_external_debts`. Təkrar istifadə: `allocateFifo`, `stock_line_value`, `stock_ledger_immutable()`, `FinEventWriterService` (alış → YN-№-li EXPENSE, `source_module = 'fuel'`, maya whitelist-i onu kodsuz xaric edir), `CashBalanceService` (R-01), `DocNoService` (yeni seriya `FUEL`), `SeasonGateService` (R-07f).
- **Maya:** `season_cost_items`-ə `FUEL` budağı — kvartallı verilmə kvartala, kvartalsız bağ-ümumi (R-07b); EXTERNAL və sayım əskiyi girmir.
- **Kilid:** sezon → işçi → hadisə → bağ → **texnika** → kvartal → **tərəf** → material → **çən** → `doc_sequences`.

### Golden data (əl hesabı; testlərin başında da yazılır)

**Texnika (bağ F, bu gün 2026-10-07):** M1 traktor — baza 1 250 000 (1 250 h), alış 5 000 000 q, ömür 10, il 2024, norma 15 000 (15 L/h). İş sətirləri: W1 `COMPLETED` 80 000 (K1) · W2 `PARTIAL` 2 500 · W3 `PENDING` · W4 `CANCELLED` → istifadə **82 500**, sayğac **1 332 500**; `next_service` 1 332 500 → **baxım vaxtıdır** (≥), 1 332 501 → yox. Amortizasiya: ay = 2·12 + (10 − 7) = **27**, illik **500 000**, yığılmış `div(2·5 000 000·27 + 120, 240)` = **1 125 000**, qalıq **3 875 000**; il 2016 → ay 123 → 120 → yığılmış **5 000 000** (dəqiq); il 2026, bu gün 2026-06-15 → ay −1 → **0**; il yoxdur → `null`. Müayinə 2026-10-21 → 14 gün → **amber**; 2026-10-22 → yox; 2026-10-06 → **qırmızı**. MS- M1-ə: FUEL sinifli 5 000 · REPAIRS 20 000 · OPERATIONS 3 000 · ləğvli 9 999 (girmir). M2 çiləyici (IMPLEMENT): saat/hədəf/sürücü/norma → 422; W1-də M1 + M2 ✅, M2 tək → 422.

**Yanacaq (çən T, `fuel_tol_pct` 2):**

| Sənəd | Hərəkət | Partiya / götürmə (milli · qəpik) | Nəticə |
|---|---|---|---|
| P1 03-01 alış | 1 000 L × 115 | partiya 1 000 000 · **115 000** | |
| P2 03-10 alış | 800 L × 118 | partiya 800 000 · **94 400** | |
| I1 03-12 MACHINE M1, W1 (K1) | 1 200 L | P1 1 000 000 → 115 000; P2 200 000 → `V(200 000)` = 23 600 | dəyər **138 600** |
| I2 03-15 OBJECT «Generator» | 333,333 L | P2 333 333 → `V(533 333) − V(200 000)` = 62 933 − 23 600 = **39 333** | |
| C1 03-20 sayım | gözlənilən 266 667, fakt 260 000 | əskik 6 667 → `V(540 000) − 62 933` = **787** | 666 700 > 2·266 667 → **amber**; seriya 1; səbəb məcburi |
| C2 03-25 sayım | 260 000 → 259 000 | əskik 1 000 → 63 838 − 63 720 = **118** | 100 000 < 520 000 → amber yox; seriya 2 → **qırmızı** |
| 03-24 tarixli verilmə | — | — | **422 `R-47-cutoff`** |
| E1 03-26 EXTERNAL N | 100 L | P2 → 75 638 − 63 838 = **11 800** | N borcu 100 000 · 11 800 |
| R1 03-28 qayıdış N | 40 L | `div(2·11 800·40 000 + 100 000, 200 000)` = **4 720** (partiya) | borc 60 000 · 7 080 |
| R2 03-29 qayıdış N | 60 L | = açıq borc → **7 080** dəqiq | borc 0 |
| R3 qayıdış N | 1 L | — | **409 `R-48`** |
| I3 03-30 MACHINE M1 (kvartalsız) | 259 L (hamısı) | P2 159 000 → 94 400 − 75 638 = 18 762; R1 4 720; R2 7 080 | **30 562**; çən 0 L · 0 q (hər partiya dəqiq bitir) |
| I4 | 1 L | — | **409 `R-47`** |
| C3 03-31 sayım | 0 → 5 L | canlı partiya yoxdur → son alış 118: `stock_line_value(5 000, 118)` = **590** | gözlənilən 0 → **amber**; seriya sıfırlanır |

`V(x)` = `div(2·cost·x + B, 2B)` (P2 üçün cost 94 400, B 800 000). **L/h M1:** saatlı bağlı verilmə yalnız I1 → 1 200 000·1000 = 15 000·80 000 → **bərabər, siqnal yox**; norma 14 999 → **amber**. **Kart M1:** yanacaq 1 459 000 milli, ₼ = 138 600 + 30 562 (YN) + 5 000 (MS-) = 174 162; təmir 20 000; digər 3 000; xərc/saat = `div(2·197 162·1000 + 82 500, 165 000)` = **2 390**.
**Maya (W4b golden bağı F, sezonlar 01-01-dən açıq, hektar çəkisi K1 20 · K2 10 · K3 15 · K4 25 · K5 11):** I1 138 600 → **K1-in kvartal hovuzuna** (W1 sortsuz; hovuz sortlara cəmlə, bir dəfə, yığım çəkisi 3:1 ilə bölünür — W4b E2/C1 kimi). I2 39 333 bağ-ümumi → məhsul addımı (R-07b 1): alma 56/81 = 27 193,48, şaftalı 12 139,81 → qalıq 1 şaftalıya → **alma 27 193 · şaftalı 12 140**. I3 30 562 → **alma 21 129 · şaftalı 9 433**. Kvartal addımı (R-07b 2) qeyd-qeyd deyil: kod məhsulun **bütün** bağ-ümumi paylarının cəmini bir dəfə böldüyü üçün (`ReworkMayaRows.ts` «farm_parts») W4b-nin alma cəminə 27 193 + 21 129, şaftalı cəminə 12 140 + 9 433 əlavə olunur və kvartal/sort rəqəmləri W5b.9-da, koddan əvvəl, əl ilə yenidən hesablanıb bu cədvələ yazılır. **Girmir:** P1, P2 (`fuel` mənbəli hadisələr), C1–C3, E1, R1–R2.

### Alt-tasklar — W5a (texnika nüvəsi)

Hər alt-taskın **gate**-i: ① yeni cədvəldə migration + RLS + `test/tenancy/tenant-resource.registry.ts` sətri (2-org batareya yaşıl; yeni FK → batareya, ALINMADI №61/62) ② sadalanan mutasiyalar qırmızı ③ OpenAPI diff (kontrakt dəyişəndə) ④ son alt-taskda K-19 ölçməsi və spec «Kodda». Hər alt-taskdan sonra yalnız toxunulan spec-lər; tam `yarn test` dalğanın sonunda.

| # | Nə edilir | Sübut | Gate |
|---|---|---|---|
| W5a.1 | Migration `CreateMachines`: enum `machine_class`; `machine_types` (+ köhnə bağlara seed backfill), `machines`, `machine_services` (immutable trigger); UNIQUE/FK/CHECK-lər, indekslər; entity, `TABLE_X`, drift; `MACHINE_TYPE_SEED` yeni bağa | `machinery-schema.spec`: hər CHECK adı ilə (`CHK_machines_implement`, qiymət, ömür), sinfə uyğun olmayan növ FK-da rədd, baxım UPDATE/DELETE 2F004, seed (yeni bağda 13 növ, backfill bir dəfə) | registry 3 sətir; mutasiya: CHECK sil, FK-dan `machine_class` çıxar, trigger sil → qırmızı |
| W5a.2 | RBAC: Menecer `MACHINERY` + UPDATE (owner D26②), `RBAC_PENDING` sətri silinir; `MachinerySubject.MACHINE_LIST`, `FUEL_TANK_LIST` | `rbac-matrix.spec` xanaları, `route-coverage.spec` | mutasiya: Menecer UPDATE-siz → qırmızı |
| W5a.3 | `GET/POST /v1/machine-types`; `POST/GET/PATCH/DELETE /v1/machines`, `GET /v1/machines/options` — audit, optimistic lock, sinif dəyişməz, soft delete | HTTP: 6 rol × hər marşrut, başqa bağ 404, 2-org, `clientUuid` retry + başqa bağ 409, növ `DUPLICATE`, `base_hours` diff auditdə, sinif 422, aqreqat sahələri 422, silinmiş siyahı/`options`-da yox, `options` cavabında pul açarı yoxdur (sxem yoxlaması) | mutasiya qırmızı; OpenAPI diff |
| W5a.4 | `GET/POST /v1/machines/{id}/services` — hədəf eyni transaction-da, aqreqat 422, `correctsId` başqa kartın 422, gələcək tarix, `note` < 3 | HTTP + kartın `updatedAt`-ı dəyişir (köhnə token PATCH-də 409) | mutasiya qırmızı |
| W5a.5 | Sahə işi: migration (`machine_id`, `implement_id`, `machine_hours_milli`, CHECK-lər, `work_entries_guard` `COMPLETION_COLUMNS` + `machine_hours_milli`, indeks); plan DTO; tamamlama saatı; texnika `FOR SHARE` canlı şərti | schema: `machine_id` tamamlamadan sonra donur, saat yalnız tamamlamada; HTTP: plan texnika/aqreqat, 422-lər, saat 24 000 tavanı, sayğac artır; deterministik yarış: silmə ↔ plan | mutasiya qırmızı (guard siyahısından çıxar, `FOR SHARE` sil) |
| W5a.6 | Maliyyə: `financial_events.machine_id` + CHECK + indeks; `POST /v1/finance/events` `machineId`; `fin_categories.machine_cost_class` + `FUEL` sistem sətri (seed + backfill) + `REPAIRS` → REPAIR; `PATCH /v1/fin-categories` `machineCostClass` | `finance-schema.spec` CHECK (CAPEX/mənbəli hadisə rədd), HTTP: silinmiş kart 422, başqa bağ 422, sinif yalnız EXPENSE kateqoriyasında | mutasiya qırmızı; OpenAPI diff |
| W5a.7 | SQL: `machine_depreciation`, `machine_figures` (initplan id massivi, K-19.2); siyahı və detal | `machinery-golden.spec` — yuxarıdakı rəqəmlər + sərhədlər (≥, 14 gün, 120 ay tavanı, il yoxdur) | mutasiya: iyul → yanvar, clamp sil, `PARTIAL` çıxar, `≥` → `>` → qırmızı |
| W5a.8 | `machinery_signals` (texnika hissəsi: `machine_service_due`, `machine_inspection_due`) — W6 oxuyacaq | SQL testi golden üzərində | mutasiya qırmızı |
| W5a.9 | K-19: sintetik bağ (nümunə həcm: 50 kart, 5 il, 40 000 texnikalı iş sətri, 10 000 texnikalı MS-), app rolu + RLS, `EXPLAIN (ANALYZE, BUFFERS)`; OpenAPI + diff; 3.12/3.06/3.08/3.10 «Kodda»; CONVENTIONS K-08 (texnika kənarı) + K-20.9 (vault nüsxəsi eyni); `module-ownership` cütləri; tam `yarn test` + `test:cost`; dev `migration:run`; SESSION-STATE | siyahı / detal p95 mütləq ms + 300 ms büdcəsində payı | hesabat; review → merge (owner qaydası) |

### W5a — icra nəticəsi (2026-10-08, branch `w5a-machinery`, ~~push/merge YOX, review gözləyir~~ → ✅ merge `547e97b` 2026-10-08)

`343a1db` W5a.1 · `c474746` W5a.2 · `f1d6866` W5a.3 · `e0cc04e` W5a.4 · `c7af792` W5a.5 · `a9c1a20` W5a.6 · `0b376f1` W5a.7 · `5f18943` W5a.8 · W5a.9 (cost spec, CONVENTIONS K-08 + K-20.9, «Kodda»). Hər task-da mutasiyalar qırmızı (commit mətnlərində testin adı ilə). **Ziddiyyət (owner-ə):** golden W1 = 80 000 bir sətirdə ↔ M-8 sətir başına ≤ 24 000 — tavan qaldı, W5a golden-ı W1-i 4 × 20 000 yazır (cəmlər eyni); W5b L/h golden-ı (I1 ↔ W1) bu cavabı gözləyir. K-19 (load ~2): reyestr 20 p95 16 ms (5.3 %), 50 — 49 ms (16.3 %), kart 4.4 ms (1.5 %), options 4.8 ms, jurnal 2.4 ms; `machine_figures` 20 kart 10.4 ms (index-only scan-lar).

### W5a — review düzəlişləri (plan, 2026-10-08, koordinator qərarları — [[KOD-QERARLARI]] 2026-10-08)

Hər bənd: köhnə kodda qırmızı test → düzəliş → mutasiya (`tools/mutate.sh`, qırmızı testin adı) → typecheck · lint · unit · aid spec-lər → commit. Push/merge yox.

| # | Nə edilir | Sübut |
|---|---|---|
| RF-1 (M1) | `GET /machines/{id}` və `/services` kartı bağda `deleted_at`-a baxmadan tapır, detal `deletedAt` daşıyır; yazılar, siyahı, `/options` canlı qalır | silinmiş kart 200 + `deletedAt`, jurnal sətirləri; PATCH 404, baxım POST 404 |
| RF-2 (L1) | baxım sətri kartın hədəfini yalnız ən yeni sətir `(service_on, created_at)` olanda dəyişir | 10-01 hədəf 1 500 000, sonra 06-01 hədəf 1 000 000 → kart 1 500 000 |
| RF-3 (Sec L1) | `machine_figures.cost_per_hour` > 2^53 − 1 → NULL | golden sərhəd (dəqiq 2^53 − 1 / +1); HTTP: nəhəng MS- + 1 milli-saat → reyestr 200, `costPerHour` null |
| RF-4 (I1) | `writeService` yarış yolunda (`!created`) `row.machineId === id` yoxlanır, başqa kartın sətri 409 | deterministik yarış (kart B kilidli, A-ya eyni açar) |
| RF-5 (L2) | yarış testləri: MS- ↔ silmə (`lockUsable`), baxım ↔ silmə (`lockLive`) | kilid adi oxu ilə əvəzlənəndə qırmızı |
| RF-6 (L3) | tamamlanan sətrin saatı → kartın `counterMilli`-si HTTP ilə | e2e |
| RF-7 | növ adı toqquşması 422 `3.10.5-unique` (digər kataloqlar kimi) | HTTP |
| RF-8 | nit: golden «July» testinin adı, `machine-services.spec` «same transaction» adı | — |
| RF-9 | sənəd: W5b qeydləri, 3.12 M-6/M-15/«Kodda», OpenAPI diff, tam `yarn test` + `test:cost` | — |

### Alt-tasklar — W5b (yanacaq)

| # | Nə edilir | Sübut | Gate |
|---|---|---|---|
| W5b.1 | Migration-lar: ① `doc_series` + `FUEL` (ayrıca migration — enum etiketi eyni run-da işlənmir, K-09/ALINMADI №65) ② `CHK_financial_events_source_module` + `'fuel'`, `FIN_SOURCE.fuel`, `AUDIT_SOURCE.machinery/fuel` ③ `farm_settings.fuel_tol_pct` + CHECK ④ enum-lar, `fuel_tanks`, `fuel_moves` (növə görə CHECK-lər), `fuel_takes`, immutability (Q3-ə görə), view-lar, indekslər, entity, drift | `fuel-schema.spec`: hər CHECK adı ilə (növ forması, hədəf forması, partiya sütunları), append-only 2F004, view RLS 2-org, `doc-series.constant.spec` drift | registry 3 sətir; mutasiya qırmızı |
| W5b.2 | `FuelLedgerService`: `take` (çən kilidi, FIFO, `allocateFifo`, kumulyativ dəyər), `putBatch`, qalıq oxusu | unit: dəyər funksiyası — təsadüfi bölgülərdə bitmiş partiyanın Σ = dəyər (xassə testi, BigInt); golden cədvəlin ledger hissəsi | mutasiya: kumulyativ əvəzinə sətir-sətir `stock_line_value` → Σ qırmızı |
| W5b.3 | Çənlər: `POST/PATCH/DELETE /v1/fuel-tanks`, `GET` (qalıq, dəyər, doluluq, min), `/options` | HTTP: rollar, hərəkətli çən 422, diff audit, `options`-da pul yoxdur | mutasiya qırmızı |
| W5b.4 | Alış `POST /v1/fuel-moves/purchases`: YN-№, partiya, maliyyə hadisəsi (`fuel`, `FUEL` kateqoriyası), R-01, R-04/R-26/R-28 — materials-in `assertShape`-i ortaq helper-ə (iki çağırıcı, K-01) · **⏳ Q2** (rollar) · **⏳ Q3** (ləğv: `POST /{id}/void`, 423 R-13, adlı ödənişdə 423) | HTTP: nağd/köçürmə/nisyə/köhnə qeyd, overdraft 409, kassa və tərəf balansı əl hesabı, maya dəyişmir (golden), retry | mutasiya qırmızı (`MA-` testləri də yaşıl qalır) |
| W5b.5 | Verilmə `POST /v1/fuel-moves/issues`: 3 hədəf, iş sətri bağlaması, kvartal, sürücü default-u, R-07f, kəsim tarixi, 409 R-47 | HTTP: golden I1–I4, hədəf formaları 422, ləğvli iş sətri 422, bağlı sezon səbəbsiz 422 | mutasiya qırmızı |
| W5b.6 | Sayım `POST /v1/fuel-moves/counts`: köhnə `expected` 409, səbəb, əskik götürmə, artıq partiya qiyməti, kəsim | golden C1–C3 | mutasiya qırmızı (ən yeni → ən köhnə partiya, `>` → `≥`) |
| W5b.7 | Qayıdış `POST /v1/fuel-moves/returns` + `GET /v1/fuel/external-debts`; tərəf silinməsi açıq borcda 422 (registry `PartyService`) | golden E1, R1–R3; tərəf silinməsi | mutasiya qırmızı |
| W5b.8 | Tamamlamada `fuel {tankId, litresMilli}` → avto YN (planın günü, kvartal, sürücü); cavab YN-№ + litr (dəyər yox) | HTTP: texnikasız sətir 422, qalıqdan çox 409 və **heç nə yazılmır** (sətir `PENDING` qalır), Operator tamamlayır və dəyəri görmür | mutasiya qırmızı; sıra: sətir → bağ → kvartal → material → çən |
| W5b.9 | Maya: `season_cost_items` `CREATE OR REPLACE` + `FUEL` budağı; `/maya/explain` `source` + `FUEL` | `maya-golden.spec` genişlənir (yuxarıdakı maya rəqəmləri; köhnə rəqəmlər dəyişmir); panel = Σ sətirlər qəpiyə qədər | mutasiya: EXTERNAL-ı daxil et, kvartalsızı kvartala yaz → qırmızı; OpenAPI diff |
| W5b.10 | Kart: yanacaq L + ₼ (YN + FUEL MS-), L/h; `machinery_signals` yanacaq hissəsi (`fuel_tank_low`, `fuel_count_variance`, `fuel_count_shortage_streak`, `fuel_norm_exceeded`) | golden kart M1 və siqnallar | mutasiya qırmızı |
| W5b.11 | Deterministik yarışlar: iki verilmə eyni çən (biri 409), sayım ↔ verilmə (köhnə `expected` 409), iki qayıdış eyni tərəf, tamamlama ↔ verilmə; `lock-cycle.spec` yeni kənarlar | `pg_stat_activity` gözləmə aşkarı (ALINMADI №96) | kilidsiz kodda qırmızı |
| W5b.12 | K-19 (nümunə həcm: 3 çən, 5 il, 20 000 YN, 40 000 götürmə), `EXPLAIN`; OpenAPI + diff; 3.12/3.06/3.08/3.00 (3.0.5 seriya cədvəli — 10 seriya)/3.13 «Kodda»; CONVENTIONS K-08 (çən, tərəf kənarı, «yanacaq yalnız `FuelLedgerService`»), K-20.9; `module-ownership` cütləri; tam `yarn test` + `test:cost`; SESSION-STATE | jurnal, çən siyahısı, kart, maya p95 mütləq ms + büdcə payı | hesabat; review → merge |
| W5b.13 | **Yalnız Q4 = b:** `TRANSFER` növü (pulsuz, mayasız, partiyalar dəyəri ilə köçür) | golden əlavəsi | — |

**W5b üçün qeydlər (W5a review-dan, 2026-10-08):**
- **(a) review L5:** W5b-nin `recordFromSource`-u (alış, F-3, `categoryKey: 'FUEL'`) bağda `FUEL` sistem kateqoriyası yoxdursa **yüksək səslə yıxılmalıdır** (throw → 500, defekt) — səssiz `NULL`/başqa kateqoriya yox. `SeedFuelCategory` backfill + yeni bağ seed-i onu hər bağa qoyur; yoxluğu bug-dır.
- **(b) review L4:** `machinery_signals`-i **W6-da K-19 ilə ölç** (W6 alert-ləri onu hər bağ üçün oxuyacaq): sintetik bağ, app rolu + RLS, `EXPLAIN (ANALYZE, BUFFERS)`, mütləq ms + 300 ms p95 büdcəsində payı.
- **(c) [[KOD-QERARLARI]] 2026-10-08:** W5b L/h golden-ı (F-18) I1-i **≤ 24 000 milli-saatlıq sətirlərə** bağlayır — W1 = 4 × 20 000 (golden-ın 80 000-lik tək sətri M-8/`CHK_work_entries_machine_hours` ilə mümkün deyil); I1 hansı sətrə bağlanırsa, L/h-ın məxrəci yalnız həmin sətirlərin saatıdır — rəqəmlər W5b.10-da koddan əvvəl əl ilə yenidən hesablanır.

### W5b — icra planı (agent, 2026-10-08, branch `w5b-fuel` `547e97b`-dən; push/merge YOX)

Task-task W5b.1→12, hər task öz commit(lər)i; gate hər commit-dən əvvəl: typecheck 0 · lint 0 · unit (№99) · task-ın spec-ləri (`^Tests:`) · mutasiya (`mutate.sh`/`mutate-mig.sh`, kilid mutasiyası tək `-t` ilə, №102) · `pgrep -f jest` boş. Əvvəlcədən qəbul olunan texniki seçimlər (hesabatda da):
- **Nest modulu `FuelModule`** `src/modules/machinery/` qovluğunda (SQL sahibi yenə `machinery`): `FinanceModule` `MachineryModule`-u import edir (W5a, `MachineRepo`), yanacaq isə finance-in `CashBalanceService`/`FinEventWriterService`/`SeasonGateService`-ini istəyir — eyni Nest modulunda dövr olardı; `forwardRef` yox. Field-work `FuelModule`-u import edir (W5b.8).
- **`doc_series` + `FUEL`:** `CreateDocSequences` enum-u `DOC_SERIES_CODES`-dan qurur — təzə bazada `FUEL` artıq orada olacaq, ona görə yeni migration `ADD VALUE IF NOT EXISTS`; `down` tipi 9 dəyərlə yenidən qurur (K-09.186 naxışı).
- **`fuel_moves` status-guarded** (Q3 = a): `fuel_moves_guard` yeganə UPDATE-i `PURCHASE`-un `CONFIRMED → VOID`-u + void sütunları; `fuel_takes` şərtsiz append-only (`stock_ledger_immutable`).
- **`recordFromSource`** verilən `categoryKey` bağda yoxdursa throw edir (hər çağırıcı üçün — yoxluq defektdir, qeyd (a)); tam suite ilə yoxlanır.
- Dəyər funksiyaları (F-4 `V(x)`, F-9 artıq, F-12 qayıdış) saf TS BigInt helper-ləri (W5b.2 xassə testi); `stock_line_value` SQL-dən (qiymətli alış, son alış qiyməti).

### W5b — icra nəticəsi (2026-10-09, branch `w5b-fuel`, ~~push/merge YOX, review gözləyir~~ → ✅ merge `4b3e266` 2026-10-10)

W5b.1 `573364d` · .2 `b2ec896` · .3 `63dfbcf` · .4 `5aa2375` · .5 `d94f860` · .6 `dbf4fab` (2026-10-08; 2026-10-09 yoxlandı: spec-lər yaşıl, task başına bir mutasiya qırmızı) · .7 `3d5c636` qayıdış + `/fuel/external-debts` + borclu tərəf silinmir · .8 `e3768b9` Tamamlada yanacaq · .9 `ade7f27` maya FUEL · .10 `2c27c4e` kart yanacağı, L/h, siqnallar · .11 `6d26123` yarışlar + lock-cycle · .12 `6990d61` K-19 cost spec, `ab01afe` CONVENTIONS K-08/K-20.9 (birinci commit `600cfd4` çökmədə boş obyekt kimi yazıldı, koordinator bərpa etdi). Mutasiyalar və rəqəmlər commit mətnlərində. W5b.13 owner §36 Q4 ilə çıxıb.
**Maya golden — W5b.9-da koddan əvvəl əl ilə + tam ədəd skripti ilə hesablandı** (yuxarıdakı «Maya» bəndinin davamı; `maya-golden.spec` «the fuel branch»): alma bağ-ümumi 74 004 + 27 193 + 21 129 = 122 326 → K1 43 688 · K2 21 844 · K3 32 766 · K5 24 028 · K1 hovuzu 43 688 + 30 002 + 8 000 + 138 600 = 220 290 → Golden 165 218 (bərabərlik aşağı sort id-sinə) · Fuji 55 072 · hüceyrələr K1 Golden 165 218 (5 507) · K1 Fuji 76 071 (7 607) · K2 Golden 40 344 (2 017) · K3 gənc 47 766 · K5 təyinatsız 24 028 · bağ Golden 205 562 (4 111) · şaftalı K4 54 633 (1 366) · sezon 305 661, bar Fuel 173 978 · Irrigation 80 619 · Repairs 33 565 · Labour 8 000 · material 9 499. W4b rəqəmləri dəyişmir (yanacaq onlardan sonra əlavə olunur).
**L/h golden (qeyd (c)):** I1 = W1-in dörd 20 000-lik sətrinə bir-bir bağlı 4 × 300 L → 1 200 000 / 80 000 = 15.000 L/h, norma 15 000-də aşım yox, 14 999-da var; kart M1 yanacaq 1 459 000 milli, ₼ 169 162 (YN) + 5 000 (MS-) = 174 162, xərc/saat 2 390.
**K-19** (`fuel-cost.spec`, load 1.2–1.8): jurnal 22 ms (7.3 %) · çənlər 27.5 (9.2 %) · kart 17.1 (5.7 %) · reyestr 20 kart 49.7 (16.6 %) · borclular 12.8 (4.3 %) · maya (bir illik sezon) 46.1 (15.4 %) · izahat 109.4 (36.5 %) · verilmə 21.4 (7.1 %). Beş il açıq qalan sezonda izahat 263 ms (87.8 %) — bilinən hədd ⏳.

### W5 owner sualları

> **✅ Cavablandı 2026-10-07 ([[OWNER-QERARLAR-2]] §36):** Q1 = ayrıca dalğa · Q2 = Sahib + Menecer · Q3 = Sahib ləğv edir (partiyadan verilmə yoxdursa) · Q4 = köçürmə yox → W5b.13 çıxır.

Yalnız biznes sualları; texniki qərarlar 3.12.10.11-də ✅ səbəbi ilə. Cavab gələnə qədər W5a başlaya bilər (Q1 = a fərziyyəsi W5a-nı dəyişmir); W5b.4 Q2/Q3-ü, W5b.13 Q4-ü gözləyir.

- **Q1 — Saatlıq sürücü haqqı (R-39, B12) W5-ə girsinmi?** a) **Yox, ayrıca dalğa (W5c)** — W5 kartda və YN-də yalnız sürücünü qeyd edir; işçidə `payMode/hourRate` və Tamamlada ₼/motor-saat borcu sonra *(tövsiyə: R-39 W4a-nın aylıq maaş siyahısına və davamiyyətə toxunur, ayrıca review istəyir; W5 onsuz 6 yeni cədvəldir)* · b) Bəli, W5a-ya daxil · c) MVP-2-dən çıxsın (backlog). *Fakt:* W4a saatlıq sürücünü ayırmadan bağlanıb — bu gün sürücü də aylıq maaş siyahısına düşür ([[code-sessions/W4-SUALLAR]]:143 «W5 ilə gəlir» deyirdi, owner qərarı deyildi).
- **Q2 — Yanacaq alışını (kassadan pul çıxır) kim yazır?** a) **Sahib və Menecer** — bütün YN sənədləri Texnika sətri ilə (Menecer anbar alışını MA- da yazır) *(tövsiyə)* · b) Alışı Sahib və Mühasib; Menecer yalnız verilmə, sayım, qayıdış · c) Bütün YN-ni yalnız Sahib (N3 S2 «sahib/anbardar»).
- **Q3 — Səhv YN alışı necə düzəlir?** a) **Sahib ləğv edir, partiyadan heç nə verilməyibsə** — pul kassaya, borc geri (MA- R-13 kimi) *(tövsiyə: pul sənədinin geri dönüşü olmalıdır; sayım yalnız litri düzəldir, pulu yox)* · b) Ləğv yoxdur (prototip): litr sayımla, pul əl ilə kassa əməliyyatı (KS-) ilə.
- **Q4 — Çəndən çənə köçürmə (məs. səyyar yanacaq maşını) lazımdırmı?** a) **Yox, v1-də yoxdur** — hər çən alış/verilmə/sayım/qayıdış *(tövsiyə: mənbələrdə yoxdur, prototip 2 klik-turda soruşulmayıb)* · b) Bəli — W5b-yə `TRANSFER` növü (W5b.13).

## R-52 — dövr kilidi (plan)

**Status:** plan + spec yazıldı 2026-10-10 (~~kod yoxdur~~ → ✅ R-52 merge `f1f6e9a` 2026-10-12; LINT 2026-10-20). **Sıra:** owner §34 Q10 + §40 ([[OWNER-QERARLAR-2]]:149, :216) — W6-dan **əvvəl**. **Spec:** [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.10 (model · endpoint · guard · 29 qorunan yol file:line ilə · əhatə xarici · kilid sırası · xəta kodları · K-19 · qərar reyestri R52-D1…D20 · ziddiyyətlər). **Mənbə:** Handoff R-52 (`Backend Handoff.md:183-184`) · prototip log 28.08·6–·7 · 3.16:131 · 3.06/3.07/3.08/3.09/3.12/3.04 R-52 sətirləri · CONVENTIONS K-08/K-19/K-20.6 · repo `main` = `0c0eb6c`. **Branch:** `r52-period-lock`.

**Model (qısa):** `farm_settings.lock_date date NULL` (bağ-bağ; boş = kilid yox; tarix ≤ kilid → **423 `LOCKED` `rule: R-52`**); hər bağın ayar sətri həmişə var (backfill + bağ yaradılanda); `PUT /v1/farm-settings/lock-date` yalnız Sahib (`SettingsSubject.PERIOD_LOCK`), `lockDate` < bağın bu günü (422 `R-52-date`), geri çəkmə/götürmə səbəblə (422 `R-52-reason`), audit `period_locked`/`period_unlocked`; `PeriodLockService.assertOpen` hər qorunan transaction-ın **ilk kilidi** (`farm_settings` `FOR SHARE`, bağ id sırası). **Yeni cədvəl yoxdur** → RLS siyasəti və `tenant-resource.registry.ts` dəyişmir (sütun RLS-li cədvəldədir; 2-org batareyası yaşıl qalmalıdır).

**Gate (hər alt-task):** typecheck 0 · lint 0 · unit · task-ın spec-ləri (`^Tests:`) · sadalanan mutasiya qırmızı (`tools/mutate.sh` / `mutate-mig.sh`, kilid mutasiyası tək `-t` ilə; testin adı commit mətnində) · kontrakt dəyişəndə OpenAPI diff oxunur · `pgrep -f jest` boş. Tam `yarn test` + `yarn test:cost` dalğanın sonunda.

### Golden data (nisbi tarixlər; testin başında da yazılır)

Bağ F (Asia/Baku), **T** = F-in bu günü, kilid **L = T − 2** (plan yalnız T − 3…T gününə yazılır — `ATTENDANCE_WINDOW_DAYS = 3`, `field-work/field-work.constant.ts:69`; tamamlama halı üçün plan kilid qoyulmazdan əvvəl HTTP ilə yazılır); bağ G, kilid **T − 40**. Qeydlər kilid qoyulmazdan **əvvəl** yazılır (ləğv və tamamlama halları üçün), sonra kilid qoyulur.

| Hal | Gözlənilən |
|---|---|
| F-də Məsrəf tarixi L | **423** `R-52`, `details {farmId F, lockDate L, field businessDate, date L}`; `financial_events`, kassa, audit sayları dəyişmir |
| F-də Məsrəf L + 1 | 201 |
| Kilidli dövrdən əvvəl yazılmış L tarixli Məsrəfin ləğvi · L + 1 tarixlinin ləğvi | 423 · 200 |
| Köçürmə F → G, tarix T − 20 | 423 (F-in kilidi) |
| Köçürmə G → F, tarix T − 20 | 423 (qarşı bağ F) · G → F T − 5 → 201 · G-də kassa çıxışı T − 30 → 201 (G-nin kilidi T − 40) |
| Maaş: son günü ≤ L olan ay (adətən keçən ay; T ayın 1-i olanda bir əvvəlki) · cari ay | 423 · 201 (ödəniş günü T) |
| L tarixli `PENDING` planın tamamlanması · L + 1 tarixlinin | 423, sətir `PENDING` qalır, stok/maliyyə/yanacaq sətri yoxdur · 200 |
| NEW əkin L · RETROSPECTIVE əkin L | 423, stok hərəkəti yoxdur · 201 (əhatə xarici) |
| İdxal: 3 sətir (L − 1, L, L + 1), `dryRun` və real | 2 sətir xətası (`Tarix`), heç nə yazılmır; yalnız L + 1 sətirli fayl → 1 yazılır |
| `PUT /lock-date`: T · T − 1 · `null` səbəbsiz · `null` + «hesab düzəlişi» · eyni dəyər | 422 `R-52-date` · 200 `period_locked` · 422 `R-52-reason` · 200 `period_unlocked` · 200, audit yoxdur |

### Alt-tasklar

| # | Nə edilir | Sübut | Gate |
|---|---|---|---|
| R52.1 | Migration `AddFarmSettingsLockDate`: `lock_date date NULL`; sətri olmayan hər bağa defolt sətir (`INSERT … SELECT … WHERE NOT EXISTS`, `created_by NULL`); entity, `TABLE_FARM_SETTINGS.columns.lockDate`, drift; `FarmSettingsService.createDefaults` ← `FarmService.create` (eyni transaction, `seedFarm`-ın yanında); GET `lockDate`; PATCH-in «sətir yoxdur» qolu silinir, `updatedAt` məcburi (R52-D3, D19) | `farm-settings-schema.spec` (sütun tipi, NULL); migration testi: iki bağ (biri sətirli) → `up`-dan sonra hər ikisinin sətri var, mövcud dəyərlər toxunulmayıb, ikinci `up` dublikat yaratmır; HTTP: yeni bağ → GET `updatedAt` dolu, `lockDate` null; PATCH `updatedAt`-sız → 422; PATCH `lockDate` ilə → 422 | registry dəyişmir (yeni cədvəl yox — 2-org batareyası yaşıl); mutasiya: `createDefaults` çağırışını sil → yeni-bağ testi qırmızı; `WHERE NOT EXISTS` sil → migration testi qırmızı; OpenAPI diff |
| R52.2 | RBAC: `SettingsSubject.PERIOD_LOCK` — `UPDATE` yalnız Sahib (fail-closed, `RBAC_PENDING` deyil) | `role-permission.spec` matris xanaları, `route-coverage.spec` | mutasiya: Menecerə `UPDATE` → qırmızı |
| R52.3 | `PUT /v1/farm-settings/lock-date` (`ROUTES.farmSettings.lockDate`): `lockDate` < T (`R-52-date`), geri/götürmə səbəb ≥ 3 (`R-52-reason`), eyni dəyər 200 auditsiz, köhnə `updatedAt` 409; audit `period_locked` / `period_unlocked` (diff + `reason`); `SETTINGS_RULE` + `SETTINGS_OPERATION` | HTTP: golden `PUT` sətirləri; 6 rol (S 200, qalanı 403 + rədd jurnalı); scope-dan kənar bağ 403, başqa org 404; audit sətirləri adı ilə | mutasiya: `<` → `<=` (T keçir), səbəb şərtini sil, «eyni dəyər» qolunu sil (audit artır) → qırmızı; OpenAPI diff |
| R52.3b | **Yalnız R52-Q1 = a:** body `farmIds[]` — bir transaction, bağ id sırası, hər bağa audit sətri | HTTP: 2 bağ birlikdə; biri scope-dan kənar → 403 və heç biri dəyişmir | mutasiya: sıranı çıxar → R52.5 dövr testi qırmızı |
| R52.3c | **Yalnız R52-Q4 = a:** cavaba `openItems` sayları (`PENDING` plan ≤ yeni kilid, `PENDING` davamiyyət günü, qiymətsiz partiya) — yalnız xəbərdarlıq | HTTP: hər sayın fixture-u, 0-lar | mutasiya: `≤` → `<` → qırmızı |
| R52.4 | `PeriodLockService` (settings, export): `hold` (`FOR SHARE`, `ORDER BY farm_id`, sətirsiz bağ → `Error`), `assertOpen` (423 `R-52` + details) | integration spec: L rədd, L + 1 keçir, kilid null keçir, iki bağ öz kilidi ilə, sətirsiz bağ 500, `details` forması | mutasiya: `<=` → `<` → L halı qırmızı; çoxlu bağda yalnız birincini yoxla → köçürmə halı qırmızı |
| R52.5 | Deterministik yarışlar `test/concurrency/period-lock-races.spec.ts` (ALINMADI №68, №96): (a) test transaction-ı `lock_date`-i L-ə **UPDATE** edir, commit etmir → L tarixli Məsrəf göndərilir → `pg_stat_activity`-də gözləmə → commit → **423**, heç nə yazılmayıb; (b) test `FOR SHARE` tutur (uçuşda yazı) → `PUT` gözləyir → buraxılır → 200; (c) `lock-cycle.spec` yeni kənarlar: setter ↔ yanacaqlı+materiallı tamamlama, setter ↔ iki bağlı köçürmə — hər iki sırada deadlock yox | gözləmə aşkarı + nəticə | mutasiya: `FOR SHARE` → adi `SELECT` → (a) qırmızı (yazı köhnə null-u oxuyub commit edir) |
| R52.6 | Finance guard-ları §3.16.10.4 №1–10 (Məsrəf/Gəlir/Sərmayə, hadisə ləğvi, satış, maaş, 3 ödəniş, ödəniş ləğvi, kassa + köçürmənin iki bağı, kassa ləğvi) | **cədvəl-sürücülü** `test/period-lock/period-lock-paths.spec.ts`: hər sətir `{route, qurucu, effektiv tarix sahəsi, toxunduğu cədvəllər}` — L → 423 + cədvəl/audit sayları dəyişmir; L + 1 → 2xx; **ilk-kilid assert-i**: sorğu jurnalında ilk `FOR …` ifadəsi `farm_settings`-dir | mutasiya: hadisə ləğvinin guard-ını sil → onun sətri qırmızı; köçürmədə `counterFarmId`-i çıxar → G → F sətri qırmızı; guard-ı `lockFarms`-dan sonraya köçür → ilk-kilid assert-i qırmızı |
| R52.7 | Materials + yanacaq guard-ları №11–20 (alış, alışın ləğvi, ziyan, sayım, YN- alış/ləğv/verilmə/sayım/qayıdış) · **№15 qiymət təyini — R52-Q2-dən sonra** (a: partiyanın `received_on`-u + bütün hərəkət günləri) | eyni cədvəl spec-i; sayım: kilid T − 1 → 201 (bu gün), ilk-kilid assert-i; qiymət (Q2 = a): L − 5 alınmış, L + 2 işlənmiş qiymətsiz partiya → 423; bütün günləri > L olan → 201 | mutasiya: `received_on`-u nəzərə alma → qiymət halı qırmızı; bir yolun guard-ını sil → qırmızı |
| R52.8 | Field-work + əkmə + kvartal guard-ları №21, 22, 24–28 (plan, tamamlama, davamiyyət yaz/təsdiq, NEW əkin, əkmə silmə, kvartal silmə) · **№23 iş ləğvi — R52-Q3-dən sonra** (a: qorunmur — `EXEMPT` sətri səbəblə; b: qorunur) | cədvəl spec-i: tamamlama L → 423 və sətir `PENDING`, heç bir stok/maliyyə/yanacaq sətri yoxdur; RETROSPECTIVE əkin L → 201; bu gün tarixli yollar ilk-kilid assert-i ilə | mutasiya: tamamlamada guard-ı yanacaq yazısından sonraya köçür → ilk-kilid qırmızı; NEW şərtini sil (RETROSPECTIVE də rədd) → qırmızı |
| R52.9 | İdxal №29: sətir günü ≤ kilid → sətir xətası (`Tarix`), `dryRun` də; `hold` yazıdan əvvəl | golden idxal sətirləri; qarışıq fayl heç nə yazmır | mutasiya: yoxlamanı yalnız `dryRun`-a qoy → real idxal qırmızı |
| R52.10 | Örtük tripwire `test/period-lock/period-lock-coverage.spec.ts` + `period-lock.registry.ts`: Nest router-dən **hər** `POST/PUT/PATCH/DELETE` marşrutu ya `GUARDED` (cədvəl spec-ində halı var) ya `EXEMPT` (səbəb — §3.16.10.5 sətri); təsnifatsız marşrut və halsız `GUARDED` → qırmızı | spec | mutasiya: registry sətrini sil → qırmızı; saxta marşrut əlavə et → qırmızı |
| R52.11 | K-19 `period-lock-cost.spec.ts`: guard sorğusunun `EXPLAIN (ANALYZE, BUFFERS)`; Məsrəf, yanacaqlı+materiallı tamamlama, iki bağlı köçürmə — guard-lı/guard-sız p95 (eyni run, yük qeyd olunur); 10 paralel yazı altında setter-in gözləməsi | hər ölçmə mütləq ms + 300 ms büdcəsində payı; artım səs-küydən ayrılmırsa «sıfır» yazılmır (K-19) | hesabat; guard-a `today` birləşdirilməsi yalnız ölçmə göstərsə (§3.16.10.8) |
| R52.12 | OpenAPI regen + diff (yeni `PUT`, GET `lockDate`, `updatedAt` məcburi, qorunan marşrutlarda 423); «Kodda»: 3.16 (§3.16.10), 3.06/3.07/3.08/3.09/3.12 (bir sətir), 3.15 (audit adları), glossary (`farm_settings.lock_date`); CONVENTIONS **K-08** (sıranın yeni başı + setter), **K-20.6** (sətir həmişə var, `lock_date`, kilid yalnız `PeriodLockService` ilə) — vault nüsxəsi eyni; `module-ownership` cütləri (finance/materials/machinery/field-work/plantings/land/imports → settings); tam `yarn test` + `test:cost`; dev `migration:run`; SESSION-STATE | — | code + security review (**xhigh** — pul) → merge (owner §33) |

Cavaba qədər R52.1–R52.6, R52.8 (№23-süz), R52.9–R52.12 başlaya bilər; R52.3b Q1-i, R52.3c Q4-ü, R52.7-nin №15-i Q2-ni, R52.8-in №23-ü Q3-ü gözləyir.

### R-52 — icra planı (agent, 2026-10-10, branch `r52-period-lock` `0c0eb6c`-dən; push/merge YOX)

Sıra R52.1 → R52.12, hər task öz commit-i (gate: typecheck · lint · unit · task spec-ləri · mutasiya · `git fsck`). Spec-dən **əvvəlcədən görünən sapmalar** (fail-closed, hesabatda):
- **R52.3b body:** spec `farmIds[]` deyir, token haqqında susur → hər bağ öz `updatedAt`-ı ilə: `{ farmId, updatedAt, lockDate, reason?, alsoFarms?: [{farmId, updatedAt}] }` — `farmId` guard-ın (`@FarmScoped(body)`) yoxladığı bağdır, `alsoFarms` servis tərəfindən scope (403) və org (404) yoxlanır; tokensiz toplu yazı başqa Sahibin arada etdiyi açmanı səssizcə üstələyərdi.
- **R52.3/3c cavab:** spec `FarmSettingsResponseDTO` deyir, Q4 = a `openItems` əlavə edir, Q1 = a bir neçə bağ → cavab `{ farms: [FarmSettingsResponseDTO + openItems] }` (bağ id sırası).
- **Postgres davranışlarının ön yoxlaması** (psql/node, 2026-10-10, R52.5-dən əvvəl): ① READ COMMITTED-də `FOR SHARE` gözləmədən sonra yeni commit olunmuş dəyəri qaytarır — təsdiq; ② gözləyən UPDATE varkən yeni `FOR SHARE` dərhal verilir (0 ms) və köhnə dəyəri oxuyur, setter bütün paylaşan kilidlər bitənə qədər gözləyir — təsdiq (nəticə: setter yazı axınında gecikə bilər; sıra düzgündür — köhnə dəyəri oxuyan yazı setter-dən əvvəl commit olunur). Formal sübut R52.5 testləridir.

### R-52 — icra nəticəsi (agent, 2026-10-10, branch `r52-period-lock`; ~~push/merge YOX, review gözləyir~~ → ✅ merge `f1f6e9a` 2026-10-12)

| Task | Commit | Sübut (mutasiya → qırmızı) |
|---|---|---|
| R52.1 | `70fd637` | `WHERE NOT EXISTS` → migration testi; `createDefaults` söndürülür → 33/34; `updatedAt` `@IsOptional` → 2 |
| R52.2 | `5fb4b8e` | Menecerə `UPDATE` → matris testi |
| R52.3/3b/3c | `e3b1494` | `>=`→`>` (T); səbəb həddi; «eyni dəyər» qolu; `alsoFarms` scope; `<=`→`<` × 3 sayğac |
| R52.4 | `6f9e712` | `<=`→`<`; yalnız birinci bağ; sətirsiz bağ yoxlaması |
| R52.5 | `6be1110`, `5887749` | `FOR SHARE` yox → (a) və tamamlama yarışı; `ORDER BY farm_id DESC` → (c) köçürmə 503 (deadlock) |
| R52.6 | `590f7eb` | hər guard `dates: []` → öz sətri; köçürmənin qarşı bağı; guard-dan əvvəl bağ kilidi → ilk-kilid assert-i |
| R52.7 | `85083d5` | hər guard; gec qiymət `min`→`max` (L-də işlənmiş, L+1-də alınmış partiya) |
| R52.8 | `5887749` | hər guard; tamamlamada guard-dan əvvəl `work_entries FOR UPDATE` → ilk-kilid; RETROSPECTIVE də qorunur → exempt testi |
| R52.9 | `a9f0b81` | yoxlama yalnız `dryRun`-da; `<=`→`<` |
| R52.10 | `0ad30da` | registr sətri silinir; marşrut adı dəyişir; halın marşrutu dəyişir |
| R52.11 | `ef2cec7` | ölçmə (3.16 §3.16.10.11) |
| R52.12 | `fb18719` + vault | OpenAPI 24 × 423; CONVENTIONS K-08/K-20.6; «Kodda» 3.04/3.06/3.07/3.08/3.09/3.12/3.15/3.16, glossary |

Sapmalar: `alsoFarms[{farmId, updatedAt}]` (spec `farmIds[]`), cavab `{farms: [...]}`; gec qiymətin günü = ən erkən hərəkət günü; golden «G → F, T − 5 → 201» öz kilidi ilə ziddir — L + 1 ilə yoxlanır; R52.3b-nin «sort-u sil» mutasiyası real deyil (sıra SQL `ORDER BY`-dadır, (c) onu yoxlayır).

### R-52 owner sualları

> **✅ Cavablandı 2026-10-10 ([[OWNER-QERARLAR-2]] §41):** Q1 = **a** (bağ-bağ + «hamısına eyni» → R52.3b) · Q2 = **a** (gec qiymət qorunur) · Q3 = **a** (PENDING ləğvi EXEMPT) · Q4 = **a** (açıq iş sayları → R52.3c).

Yalnız biznes sualları; texniki qərarlar 3.16 §3.16.10.9-dadır. Format `AskUserQuestion` üçündür (başlıq · sual · variantlar; tövsiyə birinci).

- **Q1 — başlıq «Bağlar».** *Sual:* Keçən ayı bağlayanda (yəni o aya aid heç bir pul yazısını artıq dəyişmək, silmək və ya ora yeni yazı əlavə etmək olmasın) bunu necə etmək istəyirsiniz?
  - **a) Hər bağın öz bağlanma tarixi, üstəlik «bütün bağlara eyni tarix» düyməsi** *(tövsiyə)* — kassa və hesablar onsuz da bağ-bağ aparılır; adətən hamısını bir düymə ilə bağlayırsınız, lazım olanda bir bağı gec bağlaya bilərsiniz.
  - **b) Bütün təşkilat üçün tək tarix** — bir dəfə bağlayırsınız, bütün bağlar birlikdə bağlanır; bir bağı ayrıca açmaq olmur.
  - **c) Hər bağ ayrıca, toplu düymə olmadan** — 3 bağınız varsa 3 dəfə bağlayırsınız.
- **Q2 — başlıq «Gec qiymət».** *Sual:* Bəzən materialın qiyməti sonra bilinir (məsələn, təchizatçının fakturası gec gəlir). Həmin material bağlanmış ayda artıq işlədilibsə, qiymətini sonradan yazmaq olsun? (Qiymət yazılanda o ayın xərci — maya dəyəri — dəyişir.)
  - **a) Yox, əvvəl siz bağlanmanı açırsınız, qiymət yazılır, yenidən bağlayırsınız** *(tövsiyə)* — bağlanmış ayın rəqəmi heç vaxt sizdən xəbərsiz dəyişmir; hər addım jurnala düşür.
  - **b) Bəli, qiymət yazılsın** — o ayda həmin materialın dəyəri onsuz da «naməlum» görünürdü, indi tamamlanır; jurnala düşür. Mənfi tərəfi: bağlanmış ayın xərc rəqəmi açılmadan dəyişir.
- **Q3 — başlıq «Köhnə plan».** *Sual:* Bağlanmış dövrə tarixlənmiş, amma heç vaxt icra olunmamış iş planı qalıbsa (məsələn, 25 sentyabra planlanıb, edilməyib), onu sonradan ləğv etmək olsun?
  - **a) Bəli, olsun** *(tövsiyə)* — plan pul yazmır, onun ləğvi heç bir rəqəmi dəyişmir; yoxsa belə plan, siz bağlanmanı açana qədər, «gecikmiş iş» kimi görünəcək.
  - **b) Yox, prototipdəki kimi** — əvvəl siz bağlanmanı açmalısınız, sonra ləğv olunur.
- **Q4 — başlıq «Yarımçıq işlər».** *Sual:* Ayı bağlayanda o ayda yarımçıq işlər qalıbsa (icra olunmamış iş planı, təsdiqlənməmiş davamiyyət günü, qiyməti yazılmamış material), sistem nə etsin? (Böyük mühasibat proqramlarında bağlamadan əvvəl belə siyahı göstərilir.)
  - **a) Neçə yarımçıq iş olduğunu göstərsin, amma bağlamağa icazə versin** *(tövsiyə)* — ucuzdur, sürprizin qarşısını alır; «Xəbərdarlıqlar» ekranı bu işdən sonra gələcək, ona görə indi başqa yerdə görünməyəcək.
  - **b) Heç nə — sadə bağlama**, tam «ayı bağla» köməkçisi sonrakı versiyada (prototip də belədir).
  - **c) Yarımçıq iş varsa bağlamağa qoymasın** — əvvəl hamısı həll olunmalıdır.

## W6 — alerts + dashboard (plan)

**Status:** plan + spec yazıldı 2026-10-10 (~~kod yoxdur~~ → ✅ W6a merge `6811724` 2026-10-13, W6b `62ba099` 2026-10-14; LINT 2026-10-20). **Spec:** [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.10 (endpoint · 23 kodluq kataloq · validasiya · SQL · K-19 · qərar reyestri · ziddiyyətlər) və [[texniki-hesabat/03-modullar/3.14-dashboard]] §3.14.10. Repo `main` = `0c0eb6c`. **İki dalğa:** W6a (alerts, branch `w6a-alerts`) əvvəl, W6b (dashboard, branch `w6b-dashboard`, W6a merge olunandan sonra) — dashboard zolağı alerts hesablamasını çağırır (3.13 q.2).

**Yeni cədvəl yoxdur** (siqnallar törəmədir; yalnız W6-Q3 = b olsa `alert_dismissals`). Yeni SQL obyektləri sahib modulda: `field_work_signals` (field-work), `materials_signals` (materials), `parcel_unplanted_rows` (plantings), `lease_state` + siqnal sorğusu (tenure), `farm_month_totals` (finance); bir sütun `farm_settings.lease_warn_days`. Ümumi forma: hər ailə bütün bağlar üçün bir statement (`unnest($farmIds, $todays, …) CROSS JOIN LATERAL f(...)`), bağın günü və ayarı `FarmSettingsService.valuesMany`-dən (K-20.6, K-19.2).

**Gate (hər alt-task):** typecheck 0 · lint 0 · unit · task-ın spec-ləri (`^Tests:`) · sadalanan mutasiya qırmızı (`tools/mutate.sh` / `mutate-mig.sh`, testin adı commit mətnində) · kontrakt dəyişəndə OpenAPI diff oxunur. Tam `yarn test` + `yarn test:cost` dalğanın sonunda.

### Golden data — alerts (əl hesabı; testin başında da yazılır)

Bağ F (Asia/Baku, bu gün **2026-10-10**, `belowNormDays` 7, `lease_warn_days` 180); bağ G (Pacific/Kiritimati — eyni anda günü fərqlidir).

| Fixture | Gözlənilən |
|---|---|
| Müştəri C1: nisyə S1 1 000 000 (due 10-01), S2 200 000 (due 10-20); ÖD 400 000 adsız (FIFO → S1) | `debt_overdue_in` C1, RED, `overdueDays` **9**, `amountOpen` **800 000** |
| C2: S3 50 000 due 10-10 | `debt_due_today_in`, AMBER |
| C3: S4 70 000 due 10-05, tam ödənilib | siqnal **yox** (F-R1) |
| E1 `below_norm`, plan 10-04 (bu gün − 6) · E2 `below_norm`, plan 10-03 (− 7) | yalnız E1 (`belowNormDays=0`-da ikisi) |
| E3 `dose_deviation` 10-08 | `dose_deviation` 1 (pəncərə W6-Q2-dən sonra yenidən hesablanır) |
| E4 `PENDING` plan 10-09 · E5 `PENDING` plan 10-10 · E6 `CANCELLED` plan 10-01 | yalnız E4 `plan_overdue` |
| Material P `phi_days` 14: K1-də 09-27 tamamlanmış sərf · K2-də 09-26 | K1 `phi_window`, `safeOn` **2026-10-11**; K2 yox (10-10 > 10-10 yalandır) |
| K1 LEASE `lease_end` 10-09 · K2 2027-04-07 · K3 2027-04-08 · K5 OWNED (sətirsiz) | K1 `lease_expired` RED; K2 `lease_expiring` `remainingDays` **179**; K3 (180) yox; K5 yox |
| K4 10 cərgə; əkmələr cərgə 1–4 və 3–6; silinmiş əkmə 7–10 (K1–K3, K5 tam əkilib) | `rows_unplanted` K4 **4** |
| M1 min 10 000, qalıq 10 000 · M2 min 10 000, qalıq 9 999 · M3 min 5 000, G-də partiya yoxdur | yalnız M2 (F) |
| `OPEN` sezon: qiymətsiz partiyadan 1 sərf; sort V yığım 100 000 q, satış 120 000 q | `maya_incomplete` 1 · `sales_exceed_harvest` V, `balanceGram` **−20 000** |
| Texnika: W5 `machinery-golden` fixture | `machinery_signals`-in sətirləri dəyişmədən (say və kod bərabərliyi) |

**Summary (F, texnikasız):** FINANCE 4 · FIELD 4 · LAND 3 · STOCK 1 → total 12; RED 2 (C1, K1). `farmId=all` (F + G) = F + G-nin cəmi; G-nin «bu gün»ü öz qurşağı ilə (sərhəd testi).

### Alt-tasklar — W6a (alerts)

| # | Nə edilir | Sübut | Gate |
|---|---|---|---|
| W6a.1 | Migration `farm_settings.lease_warn_days int NOT NULL DEFAULT 180` + CHECK 1…366 ⏳; PATCH DTO; `FarmSettingsService.valuesMany(manager, orgId, farmIds)` — bir sorğu, hər bağın `today` + dəyərləri; `LEASE_WARNING_DAYS` silinir | schema spec (CHECK adı ilə), HTTP PATCH 422/200, `valuesMany` iki bağ (Kiritimati / UTC−12) — günlər fərqli, sorğu sayı 1 | registry dəyişmir (sütun); mutasiya: CHECK sil, `valuesMany`-də qurşaq → sabit `Asia/Baku` → qırmızı; OpenAPI diff |
| W6a.2 | Tenure: `lease_state(lease_end, today, warn_days)` IMMUTABLE; register repo CASE-i və kart banneri onu oxuyur; siqnal sorğusu (`lease_expired`, `lease_expiring`) | W3b testləri (180/179/0/−1) dəyişmədən yaşıl + `lease_warn_days` 30 bağında 29/30; golden K1–K5 | mutasiya: `<` → `<=` funksiyada → register, kart **və** siqnal testləri birlikdə qırmızı (tək mənbə sübutu) |
| W6a.3 | `field_work_signals(p_org, p_farm, p_today, p_below_norm_from)` — `norma_below`, `dose_deviation`, `plan_overdue`, `phi_window`, `attendance_pending`, `attendance_unassigned_today`; `module-ownership` cütü `field-work → materials` | golden E1–E6, P/K1/K2; davamiyyət: `PENDING` gün, bu gün təyinatsız işçi; `CANCELLED` sətrin iştirakçısı sayılmır | mutasiya: pəncərə `>=` → `>`, `CANCELLED` filtri sil, PHI `>` → `>=` → qırmızı |
| W6a.4 | `materials_signals(p_org, p_farm)` (`material_stock_totals` üzərində; `stock.converter.ts:32` TS bayrağı silinir, stok kartı SQL bayrağını oxuyur) · `parcel_unplanted_rows(p_org, p_farm)` (plantings; canlı `ACTIVE` kvartal, canlı əkmələr) | golden M1–M3, K4; mövcud stok spec-ləri yaşıl | mutasiya: `<` → `<=`, «partiyası olan bağ» şərtini sil, silinmiş əkməni say → qırmızı |
| W6a.5 | Finance ailəsi: debt (`BalanceService.openCredits` bağ massivi ilə — tərəf×bağ üzrə ən erkən açıq due, `amountOpen`, D-19), `maya_incomplete` (`season_cost_items.unpriced`), `sales_exceed_harvest` (`season_product_balance`) — bağların `OPEN` sezonları | golden C1–C3, sezon sətirləri; W2 `balances.spec` əl hesabı dəyişmir | mutasiya: «açıq» şərtini sil (C3 görünür) → qırmızı · **W6-Q1 cavabından asılı:** `debt_overdue_out` / `debt_due_today_out` (MA-/YN- mənbə `due_date`-i + payable `allocateDebts`) ayrıca W6a.5b |
| W6a.6 | Modul `alerts`: `FarmOrAllQueryDTO` (`farmId` UUID \| `all`) + guard rejimi `FARM_SCOPE.queryOrAll`; `AlertsService` (ailələri birləşdirir, sıralayır, səhifələyir); `GET /v1/alerts`, `/v1/alerts/summary`; `ROUTES`, `OPENAPI_TAG` | HTTP: golden siyahı və summary; sıra (RED əvvəl, kataloq sırası); `category`/`belowNormDays` 422; 6 rol (S·Mü·M·B 200, A·O 403); dar scope `all` = öz bağları; scope-dan kənar UUID 403, başqa org 404; 2-org: B-nin siqnalı nə siyahıda, nə **sayda**; `meta.total` = `summary.total`; tripwire unit «ALERTS/DASHBOARD READ ⇒ `seesMoney`» | mutasiya: bir ailəni çıxar → summary testi qırmızı; RED/AMBER sırasını çevir → qırmızı; OpenAPI yeni (diff oxunur) |
| W6a.7 | K-19: `alerts-cost.spec.ts` (3.13.10.5 həcmi) — `machinery_signals` tək (W5b qeyd (b)), hər ailə, siyahı tək bağ və `all`; `EXPLAIN (ANALYZE, BUFFERS)`; indeks yalnız EXPLAIN göstərəndə (literal predikatlı partial, migration şərhində sorğu); OpenAPI; 3.13 «Kodda»; CONVENTIONS K-20 (`alerts` alt-bölməsi, 20.6 `lease_warn_days`, 20.8 sabit silindi); `module-ownership` cütləri; tam `yarn test` + `test:cost`; dev `migration:run`; SESSION-STATE | hər ölçmə p95 mütləq ms + 300 ms payı | hesabat; code + security review → merge (owner §33) |
| W6a.8 | **Yalnız W6-Q3 = b/c:** `alert_dismissals` (RLS, registry sətri, açar = `code` + hədəf id + şərtin «imzası», şərt dəyişəndə siqnal qayıdır) + `POST /v1/alerts/dismiss` | schema + 2-org batareya + HTTP | registry sətri; mutasiya |

### Alt-tasklar — W6b (dashboard)

| # | Nə edilir | Sübut | Gate |
|---|---|---|---|
| W6b.1 | Migration: `farm_month_totals(p_org, p_farm_ids, p_from, p_to)` (finance) | golden: dekabr/yanvar/cari ay hadisələri, `VOID` girmir, retro girir, `CAPEX` ayrıca, iki bağ; `test/golden/dashboard-golden.spec.ts` | mutasiya: retro-nu çıxar, `VOID`-u say, `CAPEX`-i xərcə qat → qırmızı |
| W6b.2 | `GET /v1/dashboard/summary` — kassa, işarəyə görə alacaq/verəcək, işçi və haqq borcu (`openWages`-in SQL fraqmenti cəm forması ilə, ikinci SQL yox), nisyə, `expected`, il rəqəmləri | əl hesabı + **bərabərlik assert-ləri** (q.6): `cash` = `/v1/accounts/cash` cəmi; `receivable.parties`/`payable.parties` = `/v1/balances` cəmləri; `payable.employees` = `/balances/employees`; `payable.wages` = `/balances/wages`; `ofWhichNisye` = `/balances/nisye`; 6 rol; `all` = Σ bağlar | mutasiya: işarəni çevir, nisyəni ikinci dəfə topla → qırmızı; OpenAPI diff |
| W6b.3 | `GET /v1/dashboard/monthly-chart` | bu gün 2026-02-10 → 2025-09…2026-02 (il sərhədi), boş ay 0, bağın qurşağı ayı seçir | mutasiya: pəncərəni ilə kəs → qırmızı |
| W6b.4 | `GET /v1/dashboard/season-yield` | bu günü örtən sezon; bağlı köhnə sezonun yığımı girmir; fakt yoxdursa `[]`; cavan kvartal daxil | mutasiya qırmızı |
| W6b.5 | `GET /v1/dashboard/signals` | eyni fixture-da `overdueReceivables`/`belowNorm`/`serviceDue` = alerts summary-nin həmin kodları (say + cəm); `attendanceMonth` = tabelin cəmləri; `employeeDebt` = summary sətirləri | mutasiya: dashboard-da ayrı sorğu (alerts-i çağırmadan) → bərabərlik testi qırmızı |
| W6b.6 | `GET /v1/dashboard/recent-operations` | jurnalın sırası, `limit` 1–20 (21 → 422), `all` bağları qarışdırır, pul açarı yoxdur | mutasiya qırmızı |
| W6b.7 | K-19 `dashboard-cost.spec.ts` (hər endpoint, tək bağ və `all`); OpenAPI; 3.14 «Kodda»; CONVENTIONS K-20 (`dashboard`); `module-ownership`; tam `yarn test` + `test:cost`; SESSION-STATE | p95 mütləq ms + büdcə payı | review → merge |

### W6 owner sualları

> **✅ Cavablandı 2026-10-10 ([[OWNER-QERARLAR-2]] §40):** Q1 = **a** (MA- + YN- nisyə, forma dəyişmir) · Q2 = **a** (norma ilə eyni dövr) · Q3 = **a** (gizlətmə yox → W6a.8 çıxır) · Q4 = **b — əvvəl R-52**, W6 ondan sonra.

Yalnız biznes sualları; texniki qərarlar 3.13.10.6 və 3.14.10.4-dədir. Cavaba qədər W6a.1–W6a.4, W6a.6–7 və bütün W6b başlaya bilər; W6a.5b Q1-i, W6a.3-ün doza pəncərəsi Q2-ni, W6a.8 Q3-ü gözləyir; Q4 sıradır.

- **Q1 — «Biz gecikirik» (təchizatçıya ödəniş vaxtı keçib) siqnalı W6-ya girsin?** a) **Bəli, yalnız nisyə anbar və yanacaq alışları üçün** — onların ödəniş tarixi artıq yazılır *(tövsiyə: data var, əlavə forma sahəsi yoxdur)* · b) Bəli, həm də əl ilə yazılan xərc/sərmayəyə «ödəniş tarixi» sahəsi əlavə olunsun (xərc formasına yeni sahə) · c) Yox, W2 kimi yalnız alacaq (müştəri gecikməsi). *Fakt:* xərcdə (MS-/SR-) tarix sahəsi DB-də qadağandır (`AddSales.ts:51-61`); owner §30 W2-ni yalnız alacaqla məhdudlaşdırmışdı.
- **Q2 — Doza kənarlaşması xəbərdarlığı nə qədər görünsün?** a) **Norma-altı kimi: son 7 gün default, seçilə bilən (bu gün / 7 / 30 / hamısı)** *(tövsiyə: köhnə iş qeydində kənarlaşma düzəldilə bilməz — pəncərəsiz siqnal illər boyu yığılır)* · b) Həmişə (prototip kimi) · c) Yalnız açıq sezonun içində.
- **Q3 — Xəbərdarlığı «gördüm» deyib gizlətmək lazımdır?** a) **Yox, MVP-də yox** — siqnal yalnız səbəb aradan qalxanda itir *(tövsiyə: prototip belədir, cədvəl yoxdur)* · b) Bəli, hər istifadəçi öz siyahısında gizlədir; şərt dəyişəndə (məs. borc artır) yenidən çıxır · c) Bəli, Sahib bütün təşkilat üçün gizlədir. *Qeyd:* bilərəkdən boş saxlanan cərgə (`rows_unplanted`) a-da daimi görünəcək.
- **Q4 — Dövr kilidi (R-52) ilə W6-nın sırası?** a) **Əvvəl W6, sonra R-52** *(tövsiyə: W6 heç nə yazmır, R-52-dən asılı deyil; R-52-nin öz PLAN-ı yoxdur)* · b) Qərarınız kimi əvvəl R-52 (§34 Q10: «W4-dən sonra, W6-dan əvvəl»), W6 gözləsin.

### W6a — icra planı (agent, 2026-10-12, branch `w6a-alerts` `f1f6e9a`-dən — R-52 merge-dən sonra; push/merge YOX)

Sıra W6a.1 → .2 → .3 → .4 → .5 → .5b → .6 → .7 (W6a.8 çıxır — owner §40 Q3 = a). Hər task öz commit-i; gate: typecheck 0 · lint 0 · unit · task-ın spec-ləri (`^Tests:`) · mutasiya qırmızı (testin adı commit mətnində) · kontrakt dəyişəndə OpenAPI diff oxunur · `git fsck --no-dangling`. Review agentləri işlədilmir (koordinator main sessiyadan edir). R-52 yoxlaması: `farm_settings` migration-u `1790383200000-AddFarmSettingsLockDate`-dən sonradır; PATCH-in qurşaq qolu (`lockForChange`) yalnız `timezone` dəyişəndə işləyir — `leaseWarnDays` ona toxunmur; W6 yalnız oxuyur, R-52 guard-ı və `period-lock.registry` dəyişmir.

**Əvvəlcədən görünən sapmalar (fail-closed, hesabatda):**
- **D1 — `LEASE_WARNING_DAYS` W6a.2-də silinir**, W6a.1-də yox: onun iki oxuyanı (register CASE, kart banneri) W6a.2-də `lease_state(…, lease_warn_days)`-ə keçir; W6a.1-də silmək onları iki dəfə dəyişdirərdi.
- **D2 — tarixlər** (icrada dəqiqləşdi: G-nin qurşağı Bakı ilə həmin anda günü fərqli olan seçilir — Kiritimati, yoxsa Pago Pago; plan cədvəlində sətri olmayan siqnallar — davamiyyət, «biz gecikirik», texnika — üçüncü bağ H-dadır, F-in summary-si planınkı qalır): funksiya səviyyəli golden testləri planın sabit gününü (`2026-10-10`) parametr kimi ötürür; HTTP testləri bağın **həqiqi** gününə nisbi tarixlər yazır (bu gün − 9, + 179 …) — `now()` serverdədir. Golden rəqəmlər (9, 800 000, 179, `safeOn` = bu gün + 1, 4, −20 000, 12/2) dəyişmir.
- **D3 — doza pəncərəsi** = norma-altı pəncərəsi (`belowNormDays`, owner §40 Q2 = a): `field_work_signals`-in bir `p_window_from` arqumenti hər ikisinə.
- **D4 — stok kartının bayrağı** SQL-ə köçəndə (3.13.10.6 №5) kataloqun #16 şərti ilə gəlir: `min > 0` və bağda partiya sətri olan material. Heç alınmamış, `min`-li materialın kartında `belowMinimum` `true`-dan `false`-a dəyişir (bir hesablama; kartda qalıq 0, `min` görünür).
- **D5 — ailənin SQL çağırışı sahib modulun servisindədir** (machinery, field-work, materials, plantings, tenure, finance); `alerts` yalnız onları çağırır və birləşdirir — `module-ownership` cütü yalnız modulun öz TS SQL-i başqasının obyektini adlandıranda əlavə olunur.
- **D7 — summary açarları camelCase** (W6a.6-da aşkar edildi): 3.13.10.1 `byCategory: {FINANCE, …}`, `bySeverity: {RED, AMBER}` yazır; K-14.1/14.3 wire sahəsini camelCase tələb edir (lint qapısı onu rədd edir), qayda sırası CONVENTIONS > texniki-hesabat → `byCategory: {finance, field, land, stock, machinery}`, `bySeverity: {red, amber}`.
- **D8 — `farmId=all` hərf** (W6a.6): qlobal pipe `farmId`-i UUID kimi kiçik hərfə salır, guard da `ALL`-u `all` sayır — hər yazılış eyni işləyir.
- **D6 — `debt_*_out` vaxtı** mənbə sətrindən: `financial_events.source_module/source_id` → `material_purchases.due_date` (cüt var) / `fuel_moves.due_date` (yeni cüt `finance → fuel_moves`, commit-də səbəbi); tarixsiz nisyə borcu siqnal vermir (3.13.9 ⚡#13, qəbul edilib).

### W6a — icra nəticəsi (agent, 2026-10-12, branch `w6a-alerts`; ~~push/merge YOX, koordinatorun review-u gözləyir~~ → ✅ merge `6811724` 2026-10-13)

| Task | Commit | Sübut (mutasiya → qırmızı) |
|---|---|---|
| W6a.1 | `2c8e03f` | CHECK `1…366` → `0…100000`; `valuesMany` qurşağı → `Asia/Baku`; PATCH sahəsi siyahıdan çıxır |
| W6a.2 | `6966ed6` | `lease_state` `<` → `<=` → reyestr + kart + siqnal birlikdə 7 qırmızı; silinmiş kvartal; kartın həddi 180-ə bərkidilir |
| W6a.3 | `d216dda` | pəncərə `>=` → `>`; ləğv olunmuş sətrin heyəti sayılır; PHI `>` → `>=` (K3 əlavə olundu — skan sərhədi örtürdü); `plan_overdue` `<` → `<=`; bütün bağlar birinci bağın günü ilə |
| W6a.4 | `efa2dfd` | `material_below_min` `<` → `<=` → siqnal və stok kartı birlikdə; partiyasız material «aşağı»; silinmiş əkmə sayılır |
| W6a.5 | `ea47433` | `aged`-in «açıq» şərti (C4 əlavə olundu — C3 balans 0 olduğu üçün heç oxunmur); OPEN sezon filtri |
| W6a.5b | `feee125` | YN- mənbə tarixi düşür; «açıq» şərti → in və out birlikdə; ödənilməli bölgü 0 ilə |
| W6a.6 | `712c659`, `b848747` | stok ailəsi çıxır → summary; AMBER əvvəl; `ALL` yazılışı / `all` sayılmır; texnikanın öz ciddiliyi itir |
| W6a.7 | `6b7cb79`, `1a201bd` | ölçmə (aşağıda); yeni tərif üzərində PHI, silinmiş əkmə, `dueParties` `<=` → `<`, «açıq» şərti yenidən qırmızı |

**K-19 (`alerts-cost.spec`, 3 bağ × 5 il, 3.13.10.5):** ilk ölçmə `list.all` p50 1 000 ms (367 %). Alerts-in öz payı: `work_entries` üzərində 3 qismən indeks + PHI pəncərəsi (221 → 33–50 ms), `season_material_uses` (maya ilə ortaq; 330 → 80–121 ms), `dueParties` (188 → 62–97 ms), `range_agg` (JIT 26 ms itdi; 34 → 7–10 ms). Son: bir bağ p50 134–177 / p95 150–310 ms, `all` p50 358–541 / p95 398–822 ms (yük 1.6–3.4) — **açıq K-19 pozuntusu**: `machinery_signals` tək bağda p50 63–96 ms (W5-in `machine_figures` + `fuel_tank_figures`). Spec bu dörd halı `OPEN_BREACH` kimi çap edir; qərar ⏳ (K-19.4 ① sayğacları pul hissəsindən ayırmaq / ② saxlamaq). Maya: `season_cost_items` +2–4 ms (eyni data, 25 → 28 ms), maya-cost A/B main ilə +0–15 ms p50.
**Tam yoxlama:** `yarn test` bir run-da unit 459 + integration 4 232/4 232 (188 suite, yük 2.6 → 2.6); `yarn test:cost` 13/13 suite, 16/16 (yük 2.4 → 2.6; əvvəlki run yük 6-da 5 spec yıxılmışdı — eyni anda dev `migration:run` işləyirdi, ALINMADI №93). Dev `migration:run`: 7 yeni migration. ~~8 W6a migration-u~~ **7** (o vaxtkı `main..HEAD`: `1790383300000`…`1790383900000`; nit d, sayıldı 2026-10-13) test bazasında geri alınıb yenidən tətbiq olundu. Branch-in son sayı aşağıda «davam nəticəsi»ndədir.
**Sapmalar:** D1–D8 (yuxarıda); `farmId`-siz sorğu 403 (guard), 422 deyil; davamiyyətdə sətrin «iştirakçısı» = planın adlı heyəti ∪ tamamlamanın iştirakçıları; `amountOpen` alacaqda yalnız nisyə satışların açıq hissəsi (prototip `nisyeByPF`, açılış girmir), ödənilməlidə tərəfin balansı (prototip «verəcək»).

### W6a — davam planı (agent, 2026-10-13, branch `w6a-alerts` `0be8916`-dən, əsas qovluqda; push/merge YOX, review agentləri yox)

| # | Nə | Necə yoxlanır | Hazır deməkdir |
|---|---|---|---|
| C1 | `CONVENTIONS.md` repo ↔ vault fərqi (K-20.4 PHI, K-20.9 `machine_counters`, K-20.10 davamiyyət + K-19) | hər cümlə `0be8916` kodu ilə; K-19 rəqəmləri bu sessiyanın ölçməsindən | iki nüsxə eyni, commit, `git fsck` |
| C2 | Migration sayı (nit d) + ~~11~~ bütün W6a migration-larının (icrada 16 oldu) test bazasında geri-irəli | `git diff --name-only main..HEAD`; `migrations` cədvəli; N × `migration:revert` → `migration:run` | sənədlərdə düzgün say, revert/run çıxışı |
| C3 | K-19: `list.all`, `summary.all` tavana (p95 < 225 ms, p50 < 150 ms) | `alerts-cost.spec` əvvəl/sonra + `uptime`; ailə-ailə `EXPLAIN (ANALYZE, BUFFERS)` `all`-da; W5 + maya golden/cost dəyişmədən yaşıl | spec yaşıl, yoxsa ailə-ailə ms + EXPLAIN ilə koordinatora |
| C4 | Tam gate-lər bir dəfə: typecheck, lint, `yarn test`, `yarn test:cost` (`uptime` ilə) | `^Tests:` sətirləri | hamısı yaşıl və ya flake çıxışı ilə |
| C5 | 3.13 «Kodda», bu fayl «W6a — icra nəticəsi», SESSION-STATE «Yarımçıq iş» | — | yazılıb |

### W6a — davam nəticəsi (agent, 2026-10-13, əsas qovluq, branch `w6a-alerts`; push/merge YOX, review agentləri işlədilmədi)

| # | Commit | Nə / sübut |
|---|---|---|
| C1 | `f21e0bd` (əvvəlki worker) · `4c12372` | CONVENTIONS repo = vault (`cmp`) |
| C2 | — | `main..HEAD` = **16** W6a migration-u (`1790383300000`…`1790384800000`, hamısı yeni fayl); test bazasında 16 × `migration:revert` (son: `AddFarmSettingsLockDate`) → `migration:run` 16; dev `migration:run` 3 yeni |
| C3 | `d5c46ee` | `fuel_tank_figures` tank-tank `LATERAL` cəm (əvvəlki workerin izlənməyən migration-u yoxlandı): 3 bağ 39–42 → 22–24 ms; 9 çən EXCEPT ALL boş; mutasiya → `fuel-tanks.spec` 2 qırmızı |
| C3 | `0759d70` | `IDX_fuel_moves_org_id_machine_id_bound` (EXPLAIN: 8 190 indeks sətri, 7 280 filtrlə atılır) → `machine_counters` 3 bağ 34–52 → 24–29 ms |
| C3 | `c00a517` | borc növbəsi bir keçiddə (`queuesByParty`), növbədə tarix parse yox: ~4.5 ms JS/oxu; mutasiya (`unshift`) → 4 qırmızı |
| C3 | `dfc5b4b` | `field_work_signals` norma/doza pəncərəli budaqları pəncərənin planlarından (initplan), `plan_overdue` bağla join: 3 bağ, pəncərə 7 — 21–31 → 15–23 ms; 4 pəncərədə EXCEPT ALL boş; 3 mutasiya qırmızı |
| C3 | `c0c5e13` | `IDX_attendance_days_org_id_farm_id_pending` (EXPLAIN: 5 478 gündən 5 460 filtrlə): 13.5–14.6 → 11.3–12.2 ms |
| C3 | `7f5f54b` | `summary` sıralamır, davamiyyət xanası bir dəfə; 2 mutasiya qırmızı |
| C3 | `4d03316` | `withBalance` yalnız `dueParties`-in tərəfləri: icra 4.5 → 1.75 ms; mutasiya → 2 qırmızı |
| C4 | — | typecheck 0 · lint 0 · `yarn test` unit 461/461 + integration 4 237/4 237 (188 suite, yük 1.71 → 1.75) · `yarn test:cost` 13/13 suite, 16/16 (yük 1.25 → 1.40) |

**K-19 `alerts-cost.spec` (`list.all` / `summary.all`, p50 / p95 ms):** əvvəl (`ed31361`, yük 3.4) 266 / 301 · 260 / 316 → sonra yük 4–7: 156 / 191 · 143 / 157 (qırmızı, p50 > 150); yük 1.8–2.4: 176 / 267 · 157 / 213 (qırmızı); yük 1.1–1.7: **135 / 153 · 128 / 134 (yaşıl)**. Ailələr (son yaşıl run, 3 bağ p50): `machinery` 56 · `debts` 28 · `fieldWork` 24 · `seasons` 11 · `stock` 7.5 · `rows` 6.6 · `leases` 1.7. **Açıq:** spec tavanın p50-də ~15 ms ehtiyatla keçir və hostun yükü 1.8-dən yuxarı olanda qırmızıdır (ALINMADI №93 tipli); qalan ən böyük pay `machinery_signals`-in `fuel_tank_figures` (partiya başına `fuel_takes` cəmi, ~7 ms/bağ) və `machine_counters`-in bütün tarix boyu saat cəmidir — bunları daha da azaltmaq saxlama (K-19.4 ②, qadağan) və ya ikinci düstur (tək mənbə qaydası) tələb edir. Probe spec (`w6a-seed-only-cost.spec.ts`) silindi, commit olunmadı.

**Delta review düzəlişləri (`1a201bd..4c12372`: code xhigh + security high — Crit/High/Med yox; agent 2026-10-13):** `fd1623f` LOW — silinmiş kvartal testi pəncərə 0 ilə də (pəncərəsiz norma/doza nüsxələrindən `pc.deleted_at IS NULL` silmək → qırmızı, hər biri) · `1b60c5b` nit — viewer davamiyyət filtri `farmId=all` ilə də (filtr yalnız bir bağa → qırmızı; köhnə testdə yaşıl qalırdı, yoxlandı) · `6811724` nit — `machine_figures`-də `SELECT *` → 9 sütun adı; **migration yerində düzəldildi** (branch merge olunmayıb, yalnız dev/test bazası — hər ikisində 9 migration geri alınıb yenidən tətbiq olundu), alias dəyişmə mutasiyası → `work-entry-fuel.spec` qırmızı; `season_cost_items`-in `SELECT * FROM (<adlı sütunlar>)`-ı `main`-in nümunəsidir, toxunulmadı · nit 4 — `owedByTheFarm` EXPLAIN (ANALYZE, BUFFERS), alerts-cost həcmi, bütün ödənilməli tərəflər: `fuel_moves` pk ilə nested loop (5 400 dövr, 0 sətir), bütün org-un hash-i **yoxdur** → dəyişmədi; icra 14.3–14.6 ms (5 400 sətir; ~6 ms-i sort). Alerts oxusunda bu həcmdə çağırılmır (vaxtı çatmış təchizatçı borcu yoxdur). Gate: typecheck 0 · lint 0 · `yarn test` unit 461/461 + integration 4 237/4 237 (yük 1.46 → 3.29); `test:cost` işlədilmədi (koordinator sakit hostda).

### W6b — icra planı (agent, 2026-10-13 14:57, branch `w6b-dashboard` `main` = `6811724`-dən, əsas qovluqda; push/merge YOX, review agentləri yox)

Modul `dashboard` (`src/modules/dashboard/`): controller + service, cədvəli və repo-su yoxdur (K-01) — hər rəqəm sahib modulun **ixrac etdiyi** servis metodundan. Gate hər alt-task-da: typecheck 0 · lint 0 · unit · task-ın spec-ləri (`^Tests:`) · mutasiya qırmızı (`tools/mutate.sh` / `mutate-mig.sh`, testin adı commit-də) · kontrakt dəyişəndə OpenAPI diff · `git fsck --no-dangling`.

| # | Nə edilir | Necə yoxlanır | Hazır deməkdir |
|---|---|---|---|
| W6b.1 | Migration `farm_month_totals(p_org, p_farm_ids, p_from, p_to)` (finance, STABLE SQL) + `module-ownership` sahibi | `test/golden/dashboard-golden.spec.ts`: iki bağ, dekabr/yanvar/cari ay, VOID, retro, CAPEX, `p_from = NULL` — əl hesabı | golden yaşıl; mutasiya: retro-nu çıxar, VOID-u say, CAPEX-i xərcə qat → qırmızı |
| W6b.2 | `GET /v1/dashboard/summary`: finance-ə cəm formaları (`party_balances`, `employee_balances` işarəyə görə; `openWages` fraqmenti; nisyə `openCredits`-in yolu bağ massivi ilə; il rəqəmləri `farm_month_totals`) | HTTP əl hesabı + bərabərlik: `cash` = `/accounts/cash`, tərəflər = `/balances` cəmləri, işçilər = `/balances/employees`, haqq = `/balances/wages`, `ofWhichNisye` = `/balances/nisye`; 6 rol; `all` = Σ bağlar; mövcud finance spec-ləri dəyişmədən yaşıl | mutasiya: işarəni çevir, nisyəni ikinci dəfə topla → qırmızı; OpenAPI diff oxunub |
| W6b.3 | `GET /v1/dashboard/monthly-chart` | 6 ay pəncərəsinin funksiya testi `today = 2026-02-10` → 2025-09…2026-02; boş ay 0; HTTP real günə nisbi; ay bağın günündən | mutasiya: pəncərəni ilin əvvəlinə kəs → qırmızı |
| W6b.4 | `GET /v1/dashboard/season-yield` (finance `MayaService`, `season_harvest`) | bu günü örtən sezon; bağlı köhnə sezonun yığımı girmir; fakt yoxdursa `[]`; cavan kvartal daxil | mutasiya: örtmə şərti / bağlı sezon → qırmızı |
| W6b.5 | `GET /v1/dashboard/signals?belowNormDays=` — `AlertService` ailələri (debt, field-work, machinery) **çağırılır**; `employeeDebt` = summary mənbəyi; `attendanceMonth` = tabelin fraqmenti (`AttendanceRepo.monthTotals`) | alerts golden fixture-da bərabərlik: alerts siyahısının kodları (say + cəm); `attendanceMonth` = `/work-entries/attendance` cəmləri | mutasiya: ayrı sorğu (alerts-siz) → bərabərlik qırmızı |
| W6b.6 | `GET /v1/dashboard/recent-operations?limit=` | jurnalın sırası (tək bağ = `/work-entries`-in ilk N-i), `limit` 1–20 (21 → 422), `all` bağları qarışdırır, pul açarı yoxdur | mutasiya qırmızı |
| W6b.7 | `test/dashboard/dashboard-cost.spec.ts` (hər endpoint, tək bağ və `all`, p95 + yük); tam `yarn test` + `yarn test:cost` (`uptime`); dev `migration:run`; 3.14 «Kodda»; CONVENTIONS K-20 `dashboard` (repo = vault, `cmp`); SESSION-STATE | ölçmə rəqəmləri | hesabat |

**Əvvəlcədən görünən qərarlar / sapmalar (fail-closed, hesabatda):**
- **Db1 — `all`-da etiketli dövr** (il, 6 ay, cari ay): cavabın bir pəncərəsi var — istənən bağların **ən gec «bu gün»ü** (tək bağda bağın öz günü, K-16). Hər bağın öz pəncərəsi etiketləri qarışdırardı (eyni ayın iki adı); bağlar fərqli qurşaqdadırsa sərhəd saatlarında `all` ≠ Σ tək bağ (yalnız il/ay keçidində). Sezon yığımı etiketsizdir — hər bağın öz günü.
- **Db2 — `recent-operations` sətri `farmId` daşıyır** (spec 6 sahə): `all`-da sətrin detalına keçid (`GET /v1/work-entries/:id?farmId=`) bağı tələb edir.
- **Db3 — `attendanceMonth` yalnız `FieldWorkSubject.ATTENDANCE` READ olan rola** (matrisdən; alerts №20 presedenti): Baxış tabeli oxumur (RBAC_PENDING) → açar yoxdur. 3.14 q.11/q.12 KPI-ni Baxışa da göstərir — ziddiyyət, owner-ə sual.
- **Db4 — dashboard `farmId` həllini və siqnal ailələrini `AlertService`-dən alır** (eyni DTO, eyni `all`; zolaq = alerts hesablaması, 3.14.10.3 «yalnız üç ailə»).
- **Db5 — `employeeDebt.employeeCount`** = balansı müsbət işçilərin sayı, `wageRowCount` = açıq haqq sətirlərinin sayı; `on` = `amount > 0`.
- **Db6 — bağsız org / scope** (icrada, W6b.2): yeni org-un ilk ekranı — pul 0, `year` null, `months` [], `attendanceMonth.month` null (heç bir bağın qurşağı yoxdur; defolt qurşaq bağa aiddir, R52-D3).

### W6b — icra nəticəsi (agent, 2026-10-13 16:09, əsas qovluq, branch `w6b-dashboard`, 8 commit `main` `6811724`-dən; ~~push/merge YOX~~ → ✅ merge `62ba099` 2026-10-14; review agentləri işlədilmədi — koordinator)

| Task | Commit | Sübut (mutasiya → qırmızı) |
|---|---|---|
| W6b.1 | `aaba7ec` | golden əl hesabı (iki bağ, dek/yan/fev, VOID, retro, CAPEX, RLS); `NOT is_retro` · VOID sayılır · CAPEX xərcə — üçü qırmızı (`mutate.sh`) |
| W6b.2 | `aa32ebe` | F/G/`all` əl hesabı + bərabərlik (`/accounts/cash`, `/balances` işarəyə görə, `/balances/employees`, `/balances/wages`, `/balances/nisye`); tərəf işarəsi · nisyə ikinci dəfə · işçi işarəsi · haqq bütöv məbləğ — qırmızı; finance + alerts spec-ləri dəyişmədən yaşıl (227) |
| W6b.3 | `41165f8` | `chartOf` 2026-02-10 → 2025-09…2026-02; pəncərə yanvarda kəsilir · server saatı — qırmızı (unit də) |
| W6b.4 | `1a81acb` | bitmə şərti yox · `start <` · Bakı günü hamıya — qırmızı (G Kiritimati/Pago Pago bir günlük sezonlarla) |
| W6b.5 | `8ff5031` | alerts golden + dashboard pulu: zolaq = `/v1/alerts` sətirləri (F/G/H/`all`, 7 və 0); alerts-siz ayrı SQL (overdue, norma) · machinery ailəsi çıxır · davamiyyət hər rola · ekipaj cəmi sürüşür — qırmızı |
| W6b.6 | `180e353` | jurnalın ilk N-i ilə eyni; köhnə gün əvvəl · köhnə plan əvvəl · bağa 1 sətir — qırmızı |
| W6b.7 | `ecf6652`, `a4b591f` | `dashboard-cost.spec` (alerts həcmi `alerts-volume.fixture.ts`-ə köçdü, dəyişmədən); CONVENTIONS K-20.11 (repo = vault, `cmp`); 3.14 «Kodda» |

**Tam yoxlama:** typecheck 0 · lint 0 · `yarn test` unit 468/468 + integration 4 297/4 297 (194 suite; yük 1.06 → 1.70) · `yarn test:cost` 14/14 suite, 17/17 (yük 1.12 → 1.26) · dev `migration:run`: `CreateFarmMonthTotals1790384900000` · OpenAPI: 5 yeni path + schema-lar, silinən sətir yoxdur.
**K-19 (`dashboard-cost.spec`, p50 / p95 ms):** run 2, yük 1.30–1.37: `summary` bir bağ 73 / 78, `all` 145 / 170 (57 %); `signals` bir 71 / 101, `all` 144 / 170; `season-yield` `all` 58 / 63; `monthly-chart` `all` 8 / 8; `recent` `all` 1.0 / 1.2 — yaşıl. Run 3, yük 0.99 → 1.83: endpoint-lər yaşıl (`summary.all` 138, `signals.all` 141), alerts ailələri tək p50 159 → spec qırmızı. Run 4, yük 3.1–3.2 (redaktor + brauzer): `summary.all` 215 / 241, `signals.all` 257 / 406 (135 %) → qırmızı. Paylar (3 bağ, yük 1.3): alerts ailələri 109, il (`farm_month_totals` bütün illər — seq scan 78 600 hadisə) 39, kassa 38, nisyə 29, haqq 21. **Açıq:** `all`-da p50 ehtiyatı 5–12 ms (alerts-dəki kimi, owner §42); capex üçün ayrıca indeks/funksiya spec-ə görə qurulmadı.
**Sapmalar:** Db1–Db6 (yuxarıda). **Owner sualı:** Db3 — Baxış dashboard-da «Davamiyyət — cari ay» KPI-ni görsünmü? (3.14 q.11/12 göstərir, matris `FieldWorkSubject.ATTENDANCE` Baxışa RBAC_PENDING; indi fail-closed: açar yoxdur).

### W6b — review düzəlişləri (agent, 2026-10-14 11:35 +04, branch `w6b-dashboard` = `7ad5981`; push/merge YOX)

Review (code xhigh + security high, `main..a4b591f`): Crit/High yox. Owner §43: Db3 — Baxış davamiyyət kartını görmür (matris); Db1 — `all`-da bir tarix, ən tez yeni günə keçən bağın günü (kod dəyişmir) → 3.14.10.4 №18–19, q.12 düzəldi.

| # | Commit | Nə / sübut |
|---|---|---|
| N1 | `fb8a00a` | `employee-balance.repo` və `attendance.repo`-da sinif şərhi sinfin üstünə |
| N2 | `7476f76` | jurnal sırasına `p.id` (eyni millisaniyəli iki plan); yeni test düzəlişdən əvvəl qırmızı (jurnal T2-ni T1-dən əvvəl verirdi), sonra yaşıl; jurnal səhifəsi p50 0.94 → 0.79 ms (səs-küy) |
| M1 | `aad2978` | fixture-ə Y−1 retro gəlir 33 000 + xərc 44 000 (gözlənilən rəqəmlər dəyişmədi); il filtri yox / `=`→`<=` → qırmızı (köhnə fixture-da yaşıl idi — yoxlandı) |
| M2 | `e68be9b` | `SplitStripSignals`: `machinery_signals` = `machine_card_signals` ∪ `fuel_tank_signals`, `field_work_signals` = `field_work_norma_signals` ∪ qalan; `AlertService.signalsFor(codes)`; borc bir tərəf. down → funksiyaların md5-i dev ilə eyni. Alerts sətirləri dəyişmədi (492 spec). 3 mutasiya qırmızı. `signals.all` əvvəl/sonra (yük 1.7–3.3): 200 / 308 → 124 / 143; 205 / 247 → 101 / 112 |
| L2/L1 | `0d4c83d` | il ilin sərhədləri ilə + `IDX_financial_events_org_id_farm_id_capex` (Index Only Scan RLS altında): 44.6 → 10.9 ms; golden repo metodunu çağırır, capex = funksiyanın capex-i; 2 mutasiya qırmızı |
| docs | `7ad5981` | CONVENTIONS K-20.10/K-20.11 (repo = vault `cmp`); 3.14 №18–21, q.12, 3.14.10.1, K-19 qeydi (nisyə və il həddi) |

**Tam yoxlama:** typecheck 0 · lint 0 · `yarn test` unit 468/468 + integration 4 299/4 299 (194 suite; yük 0.88 → 4.22) · dev `migration:run` 2 yeni · OpenAPI dəyişmədi.
**K-19:** `dashboard-cost` yük 1.13 → 1.03: `summary.all` 111 / 130, `signals.all` 92 / 101 (yaşıl); yük 3.14 → 2.09: 136 / 149 və 93 / 107 (yaşıl). `alerts-cost` əvvəl (`aad2978`) / sonra növbə ilə, yük 1.5–3.9: `list.all` 159 / 202 → 205 / 238, 204 / 227 → 212 / 238, 191 / 223 → 197 / 273 — iki sonrakı cütdə fərq səs-küy daxilində, `fieldWork.all` 45 / 44, `machinery.all` 80 / 84; hər iki versiya bu yükdə qırmızıdır (p50 > 150; owner §42, ALINMADI №93 tipli).

### W6b — delta review düzəlişləri (agent, 2026-10-14 11:55 +04, branch `w6b-dashboard`; push/merge YOX)

Delta review (`a4b591f..7ad5981`, code high + security medium): Crit/High/Med yox.
- LOW + nit — `2de418a`: T1/T2-nin `created_at`-ı bir dəfə oxunur, hər ikisinə ötürülür (saat sərhədi flake-i); şərh «bir-iki saat əvvəl».
- nit — `dc21f80`: ailə kod siyahıları `alerts.constant.ts`-ə (`ALERT_FAMILY_CODES`, `ALERT_PART_CODES`), `alerts.constant.spec`: birləşmə = `AlertCode` dəqiq, təkrar yox, hissə ailəsindədir; 3 unit mutasiya qırmızı.
- Müşahidə 4 (ölçüldü, dəyişiklik yox): `machinery_signals`/`field_work_signals` planları `aad2978` ilə növbəli 2 cüt (sibling worktree, silindi; yük 2.5–5): hər ikisi inline, skan dəsti eyni, yalnız iç-içə `UNION ALL`-un 2 Append qovşağı; dose budağının birləşmə sırası hər iki versiyada run-dan run-a dəyişir. p50: machinery 79–81 → 80–98, field-work 7: 34–40 → 43–44, 0: 137–140 → 125–133 ms. `alerts-cost` sonra: yük 2.09 → 1.61 `list.all` 172 / 201; yük 2.1 → 3.0 273 / 363 — K-20.10-da yükü ilə yazıldı.
