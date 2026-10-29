---
project: agri-api
created: 2026-09-25
status: bitdi (L-1…L-14) — 2026-09-25
branch: "land → main, push 59b9f77 (A14, 2026-09-25)"
tags: [plan, land, parcel, lake, postgis, tenancy]
---

# Plan — Həftə 4: `land` (kvartal = `parcel`, göl = `lake`)

> K-18 planı. Faza F ([[PLAN-farms]]) və Faza R ([[PLAN-registry]]) üstündədir. Mənbələr: [[texniki-hesabat/03-modullar/3.03-land]] (L3) · [[texniki-hesabat/07-layihe-teqvimi]] Həftə 4 ·
> [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.6 R-33 · [[code-sessions/OWNER-QERARLAR]] §9 (adlar), §10 (Menecer reyestrdə silmir), **§11 (göl, 2026-09-25)** ·
> prototip `claude_design_logic_view/agri FMS.dc.html` (PROTO) · [[CONVENTIONS]] (CONV).
> Kodun vəziyyəti: HEAD `4d8efbb` (`main` = `origin/main`). `land` modulunda yalnız `farms` var.

## Bu fazada OLMAYANLAR (seam — öz modulu ilə gəlir)

| Nə | Niyə indi yox | Harada |
|---|---|---|
| Impact-gate (`423 LOCKED`, R-19) | Əkmə cədvəli yoxdur — heç bir redaktə əkməyə dəyə bilmir | 3.05 plantings (H5) |
| Wizard addım 4 (trellis sətirləri) | Stok cədvəli yoxdur; məftil cədvəli ⏳ #14 | 3.07 materials (H6) |
| Tenure sahələri (wizard addım 1) | Ayrı modul | 3.04 tenure (H5) |
| `cfgStartPoint` prefill + legacy fallback | Org ayarları anbarı yoxdur (3.16); köhnə kvartal yoxdur — backfill lazım deyil (R-d presedenti) | 3.16 |
| İstinadlı kvartalın silinmə guard-ı ⏳ #15 | Kvartala istinad edən modul yoxdur | 3.05 / 3.06 |
| Sort overlay `/rows`-da | 3.05 | H5 |
| Operator/Aqronom land oxuları | `RBAC_PENDING`, fail-closed | 3.06 planı |

## Qərarlar

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| L-a | Cədvəllər `parcels`, `lakes`; route-lar **`/v1/parcels`**, **`/v1/lakes`** (spec `/v1/kvartals`) | D16 · OQ §9 (`kvartal → parcel`) |
| L-b | **Uzunluq tam ədəd santimetrdir** — DB `integer`, sütun/sahə adı `…_cm` / `…Cm`. Sahə **tam ədəd m²** (`areaM2`), UI ha göstərir | K-04 (float qadağan) · R-t presedenti (wire-da tam ədəd). **Rədd:** L3 `numeric(m)` — driver string qaytarır, JS-də float hesab olur; millimetr — bağ ölçüsündə mənasız dəqiqlik |
| L-c | `parcels`: `farm_id` · `product_id` · `position` · `row_spacing_cm` · `tree_spacing_cm` · `row_groups jsonb [{rowCount, lengthCm, treesPerRow?}]` · `section_lengths_cm integer[] NULL` · `section_gap_cm integer DEFAULT 0` · `irrigation` (`irrigation_type` = `DRIP · TANK · CANAL`) NULL · `lake_id` NULL · `start_point` · `material_note` NULL · `geom` seam · `status` (`parcel_status` = `ACTIVE · ARCHIVED`) · `deleted_at` · `client_uuid` · audit sütunları. FK-lar kompozitdir: `(org, farm)→farms`, `(org, farm, product)→products`, `(org, farm, lake)→lakes` | L3:27 · R-a/R-f presedenti. Seksiya `integer[]`-dir (L3 `jsonb [{len}]`): tip DB-də yoxlanır, label onsuz da derived-dir |
| L-d | **Derived saylar SQL funksiyalarındadır** (IMMUTABLE, tək mənbə): `parcel_segments` · `parcel_row_trees` · `parcel_land_length` · `parcel_area_cm2` · `parcel_tree_count`. Düsturlar PROTO:6330-6342-dən, dəyişmədən: ağac/cərgə = `treesPerRow` varsa o, yoxsa Σ seqment `round(seg / treeSpacing)` (yarım yuxarı, `Math.round` kimi); torpaq uzunluğu = L + (seqment sayı − 1) × gap (yalnız seksiya varsa); sahə = Σ rowCount × torpaq uzunluğu × rowSpacing | L3:88 «tək mənbə», 3.08 bu sahəni bölgü açarı kimi işlədəcək (R-07b → K-06) · K-19 (bağ rollup-ı DB-də). **Rədd:** TS helper — rollup Node-da `reduce` olardı. Fərq: prototipin `rem<=0.01` float qoruması tam ədəddə `rem<=0` olur |
| L-e | **Sıra (⚡#10):** `position` (məhsul qrupu = `(farm, product)` daxilində). Verilməyibsə `max+1`; verilibsə `1 ≤ p ≤ max+1`, əks halda 422 rule `3.3.5-position`; `≥ p` olan canlı kvartallar eyni transaction-da +1 sürüşür, hər biri üçün `parcel_renumbered` jurnal sətri (tək INSERT). Arxiv kvartal yerini saxlayır. **Silmədə renumber yoxdur**, silinən kvartalın `position`-u `NULL` olur. Unikallıq: `UNIQUE (org, farm, product, position) DEFERRABLE` — sürüşmə tək `UPDATE`-dir, yoxlama statement sonunda. Paralel iki yaratma: bağ sətri `FOR UPDATE`. **Düzəliş (L-5, 2026-09-25):** DEFERRABLE constraint olan cədvəldə `ON CONFLICT DO NOTHING` həmişə xəta verir (`ON CONFLICT does not support deferrable unique constraints/exclusion constraints as arbiters` — konfliktsiz insert-də də, psql ilə yoxlandı) → `insertIdempotent` kvartalda işləmir; retry yolu = bağ kilidi altında `client_uuid` axtarışı + adi INSERT (kilid eyni sorğunun iki nüsxəsini ardıcıl edir) | L3:58, L3:78 · F-e presedenti. **Rədd:** qeyri-deferrable partial unique + iki addımlı sürüşmə (ofset/mənfi hiylə) — sehrli sabit və ya `position ≥ 1` CHECK-inin itməsi. «N» = qrupdakı ən böyük sıra: silinmə boşluq qoyduğu üçün say yox |
| L-f | **Məhsul dəyişməsi (PATCH)** kvartalı yeni qrupun sonuna (`max+1`) aparır; köhnə qrupda boşluq qalır (silmə kimi). PATCH `position` qəbul etmir | L3:64 (əkmə yoxdursa məhsul dəyişir) · sıranın əl ilə dəyişməsi spec-də yoxdur → icad edilmir |
| L-g | **Validasiya (422):** `rowGroups` 1…100, `rowCount ≥ 1`, `lengthCm ≥ 1`, `treesPerRow ≥ 1`; aralar ≥ 1; `section_gap_cm ≥ 0`. **R-29:** `lengthCm ≥ treesPerRow × treeSpacingCm` (rule `R-29`). **Seksiya:** Σ = ən uzun qrupun `lengthCm` (rule `3.3.5-sections`); seksiya 1…100. `startPoint` trim-dən sonra boş deyil (⚡#29; DTO required sinfi, 3.0.9). Massiv tavanı (100) ⏳ provisional — DoS qoruması, cərgə sayına limit deyil | L3:60, L3:75-79 |
| L-h | **İstinadlar:** `productId` — bu bağın canlı, aktiv məhsulu; `lakeId` — bu bağın canlı, aktiv gölü (statusu fərq etmir, OQ §11). Pozuntu 422 rule `3.10.5-fk` (`CatalogueRepo.REFERENCED`-ə `lakes` əlavə olunur) | R-f · L3:80 (R-25) |
| L-i | **`lakes`** (bağ-bağ kataloq, B5): `name*` · `capacity text?` · `source text?` · `status` (`lake_status` = `PLANNED · UNDER_CONSTRUCTION · ACTIVE`, default `ACTIVE`) · `active` · `deleted_at` · `client_uuid`. Seed yoxdur (prototip gölləri müştəri datasıdır). Ad unikallığı `catalogue_name_key` + `deleted_at IS NULL` → 422 `3.10.5-unique`. `level` yoxdur (L3:28) | OQ §11 · L3:28 · R-e |
| L-j | **Göl silmə (R-33):** soft-delete + sahə-sahə surət. Canlı kvartal istinad edirsə → 422 rule `R-33` (`details.parcelCount`) — əvvəl kvartaldan ayır və ya deaktiv et | R-33 «orfan təmizliyi» · B3 presedenti (istinadlı sətir blok). **Rədd:** kvartalların `lake_id`-sini səssiz `NULL` etmək — istifadəçinin bilmədiyi redaktə |
| L-k | **RBAC:** kvartal → `NavModule.LAND` (matris hazırdır: S M FULL, Mh B R+E, A O yox). Göl → yeni **`RegistrySubject.LAKES`** (`registry:lakes`), əməliyyat kataloqu xanaları: S FULL · Mh R · M R C U · A/O yox ⏳ · B R E — CRUD UI-ı Reyestr «Göllər» tabıdır və OQ §10 «Menecer reyestrdə silmir» | L3:49-51, L3:67 · OQ §10 · R-h |
| L-l | **Scope:** siyahıda `?farmId=` məcburi (`@FarmScoped` query); POST/PATCH body-də `farmId`; `GET/DELETE /:id` və alt route-larda query `farmId`. Başqa bağın/org-un sətri → 404; olmayan bağ → 404 | R-j presedenti · D27 |
| L-m | **Audit:** `sourceModule` `land` (kvartal) / `registry:lakes` (göl), `farmId` doldurulur; `parcel_created/_updated/_deleted/_renumbered`, `lake_created/_updated/_deleted`; diff yalnız dəyişən sahələr. `AuditWriterService.writeMany` — bir INSERT (renumber N+1 olmasın) | R-k · K-19 |
| L-n | **Tarixçə:** `GET /v1/parcels/:id/history?farmId=` — `audit_entries WHERE source_entity_id = :id`, yeni əvvəl, səhifəli; `IDX_audit_entries_org_id_source_entity_id` xidmət edir. Aktor: USER üçün id + indiki ad + yazılış anındakı rol; **PLATFORM sətrində superadmin id/adı tenant-a göstərilmir** (mənbə yoxdur → dar çıxış, fail-closed; əlavə L-12-də) | L3:30, L3:48 · P4 b (yazı `PLATFORM` kimi görünür) |
| L-o | **`/rows`:** `GET /v1/parcels/:id/rows` qrup-qrup cavab verir (`fromRow…toRow`, uzunluq, torpaq uzunluğu, ağac/cərgə + `recorded`, seksiya bölgüsü). Hər cərgə ayrıca sətir deyil — qrupdakı cərgələr eynidir, sort overlay (3.05) gələndə bölünür | L3:45 · PROTO:6337 `seksiyaBreakdownOfRow`. **Spec-dən sapma** — sinxron LINT-də |
| L-p | **Bağ rollup-ları:** `GET /v1/farms` və `/:id` → `parcelCount` · `areaM2` · `treeCount` — yalnız `ACTIVE`, silinməmiş kvartallar; səhifə üçün bir aqreqat sorğu | L3:38 · F-i · K-19 |
| L-q | Mətn uzunluğu ≤ 200 ⏳ provisional (R-s presedenti) | mənbə yoxdur |

## Alt-tasklar

Hər task: typecheck · lint · hədəfli spec (`^Tests:` sətri oxunur) · mutasiya (kompilyasiya olunmalı, qırmızı testin adı oxunur) · commit. Tam `yarn test` — L-14-də.

| # | Nə edilir (bir cümlə) | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ L-1 `7f69471` | Həndəsə SQL funksiyaları migration-u (L-d) | Integration spec əl ilə hesablanmış hallarla: 15×150 m + 5×180 m, ara 4 m, ağac 1.5 m → **12 600 m², 2100 ağac**; seksiya [105, 75] m + gap 8 m → **13 240 m²**, ağac dəyişmir; yarım hal 250/100 → 3; `treesPerRow` üstünlüyü; qısa cərgə clip. dump up→down boş. Mutasiya: gap termini silinir → qırmızı; `round` → `floor` → qırmızı | commit |
| ✅ L-2 `f99f5e8` | `lakes` migration-u + `LakeEntity` + tenancy registry sətri | dump up→down boş · 2-org batareyası · drift. Mutasiya: RLS policy-siz → qırmızı | commit |
| ✅ L-3 `efb6a70` | `RegistrySubject.LAKES` + matris xanaları + `GET/POST /v1/lakes` | rol-rol 200/403 · 422 unique (i/ı) · retry eyni sətir · başqa bağ 404 · audit sətri. Mutasiya: Menecerə VOID → matris testi qırmızı; unique tutma söndürülür → qırmızı | commit |
| ✅ L-4 `b6d369b` | `PATCH` + `DELETE /v1/lakes/:id` (R-33, istinad bloku sonra L-11-də testlənir) | 409 köhnə `updatedAt` · status dəyişir · deaktiv · silinmiş → siyahıdan çıxır, ad azad olur, jurnal surəti · Menecer DELETE → 403. Mutasiya: surətdən sahə silinir → qırmızı | commit |
| ✅ L-5 `453886c` | `parcels` migration-u + `ParcelEntity` + tenancy registry sətri + `lakes` REFERENCED-ə | dump up→down boş · batareya · drift · DEFERRABLE unique tək UPDATE-lə sürüşməni qəbul edir (SQL testi). Mutasiya: RLS off → qırmızı | commit |
| ✅ L-6 `30d0ffc` | `POST /v1/parcels` — validasiya (L-g, L-h), sona əlavə, audit | 201 + derived `areaM2`/`treeCount` L-1 hallarına bərabər · hər 422 qaydası üçün rədd testi (R-29, seksiya Σ, boş startPoint, deaktiv göl/məhsul, başqa bağın məhsulu) · retry · A/O 403. Mutasiya: R-29 söndürülür → qırmızı | commit |
| ✅ L-7 `1ca4bc3` (+`14568b3` kontraktda `integer`) | Araya salma: `position` verilən POST sürüşdürür + `writeMany` jurnalı + bağ kilidi | 1,2,3 + p=2 → yeni 2, köhnələr 3,4 · başqa məhsulun qrupu toxunulmur · hər sürüşən üçün `parcel_renumbered` (köhnə→yeni) · p = max+2 → 422 · paralel iki POST eyni p ilə → hər ikisi keçir, sıra ardıcıldır. Mutasiya: `FOR UPDATE` silinir → paralel test qırmızı | commit |
| ✅ L-8 `5f0bf18` | `GET /v1/parcels?farmId=&productId=` + `GET /v1/parcels/:id` (derived saylarla) | rol matrisi · məhdud Menecer başqa bağ → 403 · silinmiş yoxdur · sıra (məhsul, position) · EXPLAIN index istifadəsi yazılır. Mutasiya: `deleted_at` filtri söndürülür → qırmızı | commit |
| ✅ L-9 `2d6fc53` | `GET /v1/parcels/:id/rows` (L-o) | L-1 halları qrup-qrup: seqmentlər, torpaq uzunluğu, ağac, `recorded`. Mutasiya: clip söndürülür → qırmızı | commit |
| ✅ L-10 `a080bca` | `PATCH /v1/parcels/:id` — birləşmiş vəziyyətdə validasiya, məhsul dəyişməsi (L-f), arxiv, audit diff | 409 · R-29 yeni `treeSpacing` ilə köhnə qrupa → 422 · məhsul dəyişir → yeni qrupun sonu · diff yalnız dəyişən. Mutasiya: birləşmiş vəziyyət əvəzinə body yoxlanır → qırmızı | commit |
| ✅ L-11 `bab6fa9` | `DELETE /v1/parcels/:id` (R-33, renumber yox) + göl istinad bloku (L-j) | silinən 2 → qalanlar 1,3 (dəyişmir) · jurnal surəti · istinadlı göl DELETE → 422 R-33 · kvartal silinəndən sonra göl silinir. Mutasiya: silmədə renumber əlavə olunur → qırmızı | commit |
| ✅ L-12 `31816b2` | `GET /v1/parcels/:id/history` (L-n) | yaratma + redaktə + renumber sətirləri yeni əvvəl · başqa kvartalın sətri yoxdur · Mh/B 200, A 403. Mutasiya: `entity_id` filtri → qırmızı | commit |
| ✅ L-13 `b890fcf` (`parcel_figures`) + `bbf19e8` (rollup) | Bağ rollup-ları (L-p). **Ölçmə (2026-09-25):** 1 org · 20 bağ × 100 seksiyalı kvartal = 2000 → mövcud funksiyalarla aqreqat **128–150 ms** (p95-in 43–50%-i). Eksperiment: bir keçidli plpgsql `parcel_figures` (qruplar bir dövrdə, yuvarlaqlaşdırma tam ədədlə) **26 ms**, 2000 kvartalda nəticə eynidir. → yeni migration: `parcel_figures` + `parcel_area_cm2`/`parcel_tree_count` ona yönəlir; `/rows` hissə funksiyalarında qalır, ikisi randomlaşdırılmış ekvivalentlik testi ilə bağlanır. **Rədd:** STORED generated column (~0 ms) — L3 qayda 7 «heç vaxt sütunda saxlanmır» və funksiya dəyişəndə köhnə dəyərlər səssiz qalır | 2 kvartal + 1 arxiv + 1 silinmiş → yalnız ilk ikisi · kvartalsız bağ → 0 · sorğu sayı səhifədən asılı deyil. Mutasiya: status filtri söndürülür → qırmızı | commit |
| ✅ L-14 `59b9f77` | CONVENTIONS/3.03 qeydləri + tam `yarn test` + OpenAPI | `yarn test` 0 · `openapi:check` · spec sapmaları «3.10/3.03 sinxronu»-na | commit |

## Nəticə (2026-09-25)

| Task | Commit | Sübut | Mutasiya (hamısı qırmızı) |
|---|---|---|---|
| L-1 həndəsə funksiyaları | `7f69471` | 13 əl hesabı (12 600 m² / 2100 ağac; seksiya ilə 13 240 m²) · dump up→down boş | gap (3) · floor (1) · seksiyasız ağac (1) · qeydə alınmış say (1) |
| L-2 `lakes` | `f99f5e8` | batareya 21 · drift | RLS off → 10 |
| L-3 göl GET/POST + `registry:lakes` | `efb6a70` | 17 HTTP · 21 subyekt | unique → 422 yox (1) · Menecerə VOID (1) |
| L-4 göl PATCH/DELETE | `b6d369b` | +8 HTTP | surətdən sahə (1) · silinmiş tapılır (1) |
| L-5 `parcels` | `453886c` | 9 cədvəl qaydası · batareya 21 · **ALINMADI №54** | RLS off (10) · deferrable yox (2) |
| L-6 POST | `30d0ffc` | 11 HTTP | R-29 · seksiya cəmi · floor · retry · göl (1-er) |
| L-7 araya salma | `1ca4bc3` (+`14568b3` `integer`) | +4 HTTP · yarış spec-i · `writeMany` 1 INSERT (ölçüldü) | `FOR UPDATE` · sürüşmə yox (2) · jurnal yox · yuxarı hədd yox; bir mutasiya kompilyasiya olunmadı → təkrarlandı |
| L-8 GET siyahı/kart | `5f0bf18` | 7 HTTP · 50k sətirdə səhifə 0.048 ms (index scan) | `deleted_at` (6) · bağ filtri (2) — ilk dəfə **yaşıl qaldı**, fərqləndirən test əlavə olundu |
| L-9 `/rows` | `2d6fc53` | 3 HTTP | clip yox · `recorded` itir |
| L-10 PATCH | `a080bca` | 6 HTTP | yalnız body (2) · köhnə yer (1) · diff referansla (1) |
| L-11 DELETE + göl bloku | `bab6fa9` | 5 HTTP | silmədə renumber · göl bloku · surət (1-er) |
| L-12 tarixçə | `31816b2` | 2 HTTP | kvartal filtri (1) |
| L-13 `parcel_figures` + bağ cəmləri | `b890fcf` · `bbf19e8` | 2000 kvartal **128–150 → 26 ms** (p95-in 8.7%-i); 50 kvartallı bağ 1.03–1.18 ms; 300 təsadüfi hal prototip portu ilə bərabər; 1 sorğu (logger) | yuvarlaqlaşdırma · gap (2) · floor · arxiv (3) · silinmiş (3) |
| L-14 sənədlər | `59b9f77` | `yarn test` 0 — **233 unit + 1416 integration** · OpenAPI = `openapi.json` · 38/38 migration geri alındı + yenidən tətbiq | — |

**Səhv iddia düzəldildi:** L-13b commit mesajında «50 kvartallı bağ 1 ms-dən az» yazılmışdı (ölçülməmişdi); ölçmə 1.03–1.18 ms verdi, mesaj push-dan əvvəl düzəldildi (`bbf19e8`).
**Açıq qalan:** sinxron LINT (3.03 spec sapmaları — 3.03 «✅ Kodda» sətri) · impact-gate 423 (3.05) · trellis addım 4 (3.07) · tenure (3.04) · `cfgStartPoint` (3.16) · istinadlı kvartal guard-ı ⏳ #15 · ölçü tavanları (PARCEL_LIMIT) ⏳ provisional.
