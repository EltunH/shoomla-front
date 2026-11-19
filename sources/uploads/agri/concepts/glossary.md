---
title: "Lüğət — domen terminləri və kod adları"
type: concept
status: active
created: 2026-09-24
updated: 2026-10-20
sources:
  - "[[CONVENTIONS]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[texniki-hesabat/03-modullar/3.17-er-hub]]"
  - "[[texniki-hesabat/_konvensiya]]"
tags: [glossary, naming, d16, domain]
---

# Lüğət — domen terminləri və kod adları

> ⚠ **Dizayn ↔ kod fərqləri (LINT 2026-11-03):** [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Z-20, Z-26, Z-29, Z-30. Owner cavabına qədər bu səhifə (kod) qüvvədədir — OWNER-QERARLAR-2 §48.

> Hər domen termini üçün dörd məlumat: UI-dakı azərbaycanca adı, koddakı ingilis adı, bir cümləlik tərifi və spec-də əsas harada yazıldığı. **D16 qaydası** ([[CONVENTIONS]] K-14.4): DB, kod və API-də bütün statik adlar ingiliscədir, domen terminləri də. Azərbaycanca yalnız UI-da (i18n) görünür. Enum dəyərləri `UPPER_SNAKE` yazılır (K-14.5).

**Kod adı sütununun işarələri:**
- ✅ — repo-da artıq var (`main` `37c8033`, 2026-09-24: `organizations`, `users`, `user_farm_scopes`, `farms`, `platform_admins`, `audit_entries`, `doc_sequences`, `refresh_tokens`, `password_reset_tokens`).
- 🔶 — owner qərarı var, kod hələ yazılmayıb.
- 📄 — spec-də ingiliscə ad var ([[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2).
- 💡 — **təklifdir**; modul kodlananda K-18 planında təsdiqlənir.

Spec-də hələ azərbaycanca qalan sütun və enum adları (`kvartal_id`, `tip`, `pay`, `seksiyalar` …) domen təsviridir, DB adı deyil ([[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.1).

## Təşkilat, istifadəçi, platforma

| AZ termin (UI) | Kod adı | Tərif | Kanon |
|---|---|---|---|
| Təşkilat | ✅ `organizations` · `org_id` · status `ACTIVE · SUSPENDED` | Müştəri şirkəti (tenant). Hər tenant cədvəlində `org_id NOT NULL` + RLS var | [[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]] |
| Bağ limiti | ✅ `organizations.farm_limit` (`DEFAULT 1`) · `PATCH /v1/platform/organizations/:orgId/farm-limit` | Təşkilatın aça biləcəyi aktiv bağ sayı. Superadmin dəyişir (audit `PLATFORM`); aşılanda 422 `VALIDATION`, rule `R-51`; lisenziya açarı MVP-dən sonra | [[code-sessions/OWNER-QERARLAR]] §9 |
| İstifadəçi | ✅ `users` (`name` · `role` · `active` · `last_login_at` · `password_hash`) | Təşkilatın işçi hesabı. E-poçt qlobal unikaldır | [[texniki-hesabat/03-modullar/3.02-users]] |
| Bağ əhatəsi | ✅ `user_farm_scopes` · `all_farms` · FK `(org_id, farm_id)` → `farms` | İstifadəçinin görə bildiyi bağlar. Başqa təşkilatın bağı → 404 (D30) | 3.02 |
| Rollar: Sahib · Mühasib · Menecer · Aqronom · Operator · Baxış | ✅ `OWNER · ACCOUNTANT · MANAGER · AGRONOMIST · OPERATOR · VIEWER` (enum `user_role`) · `GET /v1/roles` | 6 statik rol. İcazələr MVP-1-də koddadır, Sahibin onları dəyişməsi MVP-1-dən sonra (⚡#35) | [[texniki-hesabat/04-rollar-rbac]] |
| Superadmin (platforma admini) | ✅ `platform_admins` · audit aktoru `PLATFORM` | Təşkilatlardan kənar kimlik. Təşkilat yaradır, 2FA yoxdur (risk qəbul edilib) | [[decisions/0016-platform-admin]] |
| Audit jurnalı | ✅ `audit_entries` (`actor_role`, aktor `USER · SYSTEM · PLATFORM`) | Append-only dəyişiklik jurnalı | [[texniki-hesabat/03-modullar/3.15-audit]] |
| Sənəd nömrəsi (Sİ-, MA-, GS-, MS-, SR-, KS-, ÖD-, TR-, MW-) | ✅ `doc_sequences` · enum `doc_series` (ASCII kodlar) | Sənəd seriyası sayğacı. `Sİ-`/`ÖD-` UI prefiksi kimi qalır (D17) | [[texniki-hesabat/03-modullar/3.16-cross-cutting]] |
| Tənzimləmələr | 📄 `farm_settings` | Bağ konfiqurasiyası, bağ-bağ (owner 2026-09-30) (norma həddi, PHI rejimi, səviyyə adları …) | 3.16 |
| Dövr kilidi | 📄 `farm_settings.lock_date` (prototipdə `cfgLockDate`; kodda — branch `r52-period-lock`, 2026-10-10) | Bu tarix və ondan əvvəlki günlərə pula təsir edən yazı 423 `LOCKED` `R-52` alır; qoyan/götürən/geri çəkən yalnız Sahib (`PUT /v1/farm-settings/lock-date`); Sahib şəxsə həvalə edə bilər (`users.period_lock_delegate`) — həvalə alan yalnız **irəli** çəkir (`PUT /v1/farm-settings/lock-date/forward`), Sahib bildiriş və `period_lock_changed` siqnalı alır (OQ2 §49 Z-20 b, W9 T-9.2) | 3.16 §3.16.10 |

## Torpaq və əkin

| AZ termin (UI) | Kod adı | Tərif | Kanon |
|---|---|---|---|
| Bağ | ✅ `farms` · `farm_id` · enum `farm_status` `ACTIVE · ARCHIVED` | Təşkilatın bir təsərrüfatı. Kassa, reyestr və sezon bağ-bağ aparılır. Bağ silinmir, yalnız arxivə keçir | [[texniki-hesabat/03-modullar/3.03-land]] |
| Meyvə (məhsul) | 📄 `products` · `product_id` | Meyvə növü (alma, şaftalı …). Kvartalın meyvəsidir; «Meyvə» iyerarxiyada törəmə ad qatıdır | 3.03, [[texniki-hesabat/03-modullar/3.10-registry]] |
| **Kvartal** (UI sinonimi: «Parsel») | 🔶 **`parcels`** · `parcel_id` (spec-də hələ `kvartals`) | Bağın bir meyvə əkilən hissəsi. Cərgə aralığı, ağac arası və su mənbəyi burada saxlanır | 3.03, [[code-sessions/OWNER-QERARLAR]] §9 |
| **Seksiya** (UI sinonimi: «Blok») | ✅ ayrıca cədvəl yoxdur: `parcels.section_lengths_cm` (int[]) + `section_gap_cm`; əkmədə `sectionIndex` 1-dən (~~🔶 `sections`~~; spec-də `seksiyalar` jsonb; LINT 2026-10-20) | Kvartalın **istəyə bağlı** alt bölgüsü; bölmək məcburi deyil | 3.03, OWNER-QERARLAR §9 |
| Kvartal meta (mülkiyyət/icarə) | ✅ **`parcel_tenures`** (~~🔶 `parcel_meta`~~; spec-də `kvartal_meta`; LINT 2026-10-20) | Kvartala 1:1 bağlı mülkiyyət/icarə sətri | [[texniki-hesabat/03-modullar/3.04-tenure]] |
| Mülkiyyət · İcarə · İcarə (pai) · Subicarə | ✅ `OWNED · LEASE · SHARE_LEASE · SUBLEASE` (enum `tenure_type`; ~~💡 `LEASED · LEASED_SHARE · SUBLEASED`~~; LINT 2026-10-20) | Kvartala sahiblik növü; icarə haqqı Məsrəfdir və mayaya girir | 3.04 |
| İcarə ödənişi: İllik · Rüblük | ✅ `ANNUAL · QUARTERLY` (enum `lease_pay_schedule`; LINT 2026-10-20) | Gözlənilən ödəniş cədvəli (sistem ödənişi özü yaratmır) | 3.04 q.6 |
| Cərgə | ✅ ayrıca `rows` cədvəli yoxdur: kvartalda `parcels.row_groups jsonb` (eyni ölçülü cərgə qrupları), əkmədə `row_ranges jsonb [{fromRow,toRow}]` (~~💡 `rows`~~; spec-də `row_intervals` / `row_ranges` int4range; LINT 2026-10-20) | Kvartal daxilində ağac cərgəsi | 3.03, [[texniki-hesabat/03-modullar/3.05-plantings]] |
| Ağac | 💡 `trees` | İyerarxiyanın ən aşağı səviyyəsi | 3.03 |
| Göl | 📄 `lakes` | Su mənbəyi (real reyestr) | 3.03 |
| Sort | 📄 `varieties` · `sort_id` → 💡 `variety_id` | Meyvə sortu (Golden, Starking …). Mayanın açarıdır | 3.10 |
| Əkmə | 📄 `plantings` | Kvartalın cərgələrinə sortun əkilməsi qeydi | 3.05 |
| Ağac itkisi | 📄 `planting_losses` | Ölən və ya çıxarılan ağac qeydi. Canlı ağac sayı hesablanır, saxlanmır | 3.05 |
| **Sezon** | 💡 `seasons` (cədvəl dizaynı ⏳) | `(bağ, məhsul)` maya dövrü. Qeyd tarixinə görə sezona düşür, sezonu Sahib əl ilə bağlayır, snapshot yoxdur | [[texniki-hesabat/03-modullar/3.08-finance]] q.21, [[decisions/0004-crop-season-first-class]] |
| Mövsüm (əkmənin) | 📄 `planting_seasons` | `(əkmə, il)` plan və status. Sezonla münasibəti açıqdır (Z7) | 3.05 |

## Sahə işləri və işçilər

| AZ termin (UI) | Kod adı | Tərif | Kanon |
|---|---|---|---|
| İş qeydi | 📄 `work_entries` | İki fazalıdır: əvvəl plan yazılır, sonra «Tamamla» ilə fakt | [[texniki-hesabat/03-modullar/3.06-field-work]] |
| İş növü | 📄 `task_types` | Budama, çiləmə, «Məhsul yığımı» … (statik seed) | 3.10 |
| İş norması | 📄 `farm_settings.norm_pct` (prototipdə `cfgNormPct`) | Norma altı nəticə üçün hədd (default 20%) | 3.06 q.9 |
| Günəmuzd | 💡 `DAILY` (`worker_categories.pay_type`) | Günlük haqq alan işçi | 3.06, 3.10 |
| Günəmuzd kateqoriyası | 📄 `worker_categories` | Günəmuzd işçi qrupu və tarifi (müştəri datası) | 3.10 |
| Aylıq işçi | 📄 `employees` · 💡 `MONTHLY` | Aylıq maaşlı işçi (MW- sənədi) | 3.10, 3.08 q.15 |
| Davamiyyət | 📄 `work_entry_attendees` | Aylıq işçilərin iş qeydində adbaad işarələnməsi (N2) | 3.06 q.14 |
| Yığım | 📄 `work_entry_sort_splits` (`qty_gram`) | Hər sortun kq-sı məcburidir; mayanın məxrəci budur | 3.06 q.10 |
| Aqronomluq tövsiyəsi | 📄 `agro_tasks` | Aqronomun tövsiyəsi. Menecer «İş qeydinə çevir» / «Görülüb» | [[texniki-hesabat/03-modullar/3.11-agronomy]] |
| Texnika | 📄 `machines` · `machine_services` | Texnika kartı; amortizasiya yalnız məlumat üçündür | [[texniki-hesabat/03-modullar/3.12-machinery]] |

## Materiallar və anbar

| AZ termin (UI) | Kod adı | Tərif | Kanon |
|---|---|---|---|
| Material | 📄 `material_catalog` | Gübrə, dərman və s. (müştəri datası, statik seed deyil) | [[texniki-hesabat/03-modullar/3.07-materials]] |
| Mədaxil (alış) | 📄 `material_intakes` (MA-) | Material alışı; Sərmayə və ya Məsrəf kimi təsnif olunur | 3.07 |
| **Partiya** (stok) | 📄 `material_batches` | Bir alış sətri öz qiyməti ilə. Sərf default olaraq FIFO ilə gedir, WAC yoxdur | 3.07 q.1 |
| Sərf | 📄 `work_entry_material_uses` · `stock_movements` | Materialın işdə istifadəsi; mənbə partiyanın qiyməti ilə mayaya düşür | 3.07 |
| Anbarlararası transfer | 📄 `stock_transfers` · `stock_transfer_lines` | Partiya qiyməti ilə daşınır (⚡#3) | 3.07 |
| Sayım | 📄 `stocktakes` · `stocktake_lines` | Mənfi fərq Ziyana düşür, mayaya yox | 3.07 q.10 |
| Yararsız / waste | 📄 `disposal_events` | Materialın silinməsi → Ziyan | 3.07 q.8 |
| Qiymət düzəlişi | 📄 `price_overrides` | Qiymətsiz partiyaya sonradan qiymət; kassaya toxunmur | 3.07 q.2 |
| Vahid | 📄 `units` | kq, t, ədəd, ha, m … (statik seed; `litr` yoxdur) | 3.10, OWNER-QERARLAR §8 Dəq 6 |
| Tara (N1) | 💡 `containers` | Qablaşdırma. Alışı Sərmayədir, qayıtmayan tara Məsrəfdir. **Spec yoxdur** | 3.07 «⚡SRS-v3 göstəricilər» |
| Yanacaq (N3) | 💡 `fuel_*` | FIFO partiya; maya verilmə anında yaranır | 3.12 q.9 |
| Saxlama lotu (N8) | 💡 `storage_lots` | Soyuducuda saxlanan məhsul lotu. **Spec yoxdur** | 3.08 «⚡SRS-v3 göstəricilər» |

## Maliyyə

| AZ termin (UI) | Kod adı | Tərif | Kanon |
|---|---|---|---|
| Maliyyə hadisəsi | 📄 `financial_events` | Append-only pul hərəkəti (spine), `bigint` qəpik | [[decisions/0009-finance-cost-model]], 3.08 |
| Gəlir · Məsrəf · Sərmayə · Kassa (hadisə növü) | 💡 `INCOME · EXPENSE · CAPEX · CASH` (spec-də `gelir · xerc · sermaye · kassa`) | Hadisənin növü | 3.08 |
| **Maya** | 💡 `cost_price` (VIEW, saxlanmır) | Sortun ₼/kq dəyəri: sezonun Məsrəfi ÷ yığım | [[concepts/maya]] |
| Xərc bölgüsü | 📄 `cost_allocations` | Xərcin kvartal/sort/cərgəyə bölünməsi; `Σ = event` | 3.08 §3.8.2 |
| Sərmayə itkisi | 💡 `CAPEX_WRITE_OFF` | Durable materialın silinməsi; mayaya da, mənfəətə də toxunmur | 3.08 q.4 |
| **Ziyan** | 💡 `damage_entries` (prototipdə «Damage Journal») | Məsrəf deyil, mayaya girmir: waste, mənfi sayım, 0 kq sezon … **Cədvəl spec-i yoxdur** | 3.08 q.9, 3.07 q.8 |
| Maliyyə kateqoriyası | 📄 `fin_categories` | Gəlir/xərc/kapital kateqoriyası (statik seed) | 3.10 |
| Kanal | 💡 `channels` (`financial_events.channel_id` 📄) | Satış kanalı | 3.10 |
| Köhnə qeyd (retro) | 📄 `is_retro` | Keçmiş xərc: mayaya girir, kassa hərəkəti yaratmır (⚡#20) | 3.08 q.10 |
| Kassa | Ayrıca cədvəl yoxdur (kassa = bağ) · 📄 `cash_operations` (KS-) · `cash_counts` | Bağın pulu; transfer / çıxış / mədaxil | [[texniki-hesabat/03-modullar/3.09-accounts]] |
| Kontragent: Müştəri · Təchizatçı · Torpaq sahibi | 📄 `parties` · 💡 `CUSTOMER · SUPPLIER · LANDOWNER` | Qarşı tərəf, balansı `(tərəf, bağ)` üzrə aparılır | 3.10, 3.09 q.9 |
| Ödəniş | 📄 `payments` (ÖD-) · `payment_targets` | Borcun bağlanması; ümumi ödəniş avans sayılır | 3.09 |
| Alacaq | 💡 `receivables` (VIEW) | Sənə borclu olanlar, **nisyə daxil** | 3.09 |
| Verəcək | 💡 `payables` (VIEW) | Sənin borcların | 3.09 |
| Nisyə | 💡 `CREDIT` (`pay_method`) | Ödənişi sonraya qalan satış/alış; cəmi Alacaqdadır | 3.09 q.10 |
| Nağd · Köçürmə | 💡 `CASH · TRANSFER` | Ödəniş üsulu | 3.08 |
| Avans / Beh | 💡 `ADVANCE` (spec-də `row_type avans`) | Borcdan əvvəl verilən pul. İki model var ⏳ C7 | 3.09 q.7 |
| Sahibkar mədaxili | 💡 `EQUITY` | Sahibin kassaya qoyduğu pul | 3.08 |
| Əldə olan pul | 💡 `cash_on_hand` (VIEW) | Seçilmiş bağların kassa qalığı | [[texniki-hesabat/03-modullar/3.14-dashboard]] q.3 |
| Olacaq pul | 💡 `expected_cash` (VIEW) | `kassa + alacaq − verəcək` (alacaq nisyəni daxil edir) | 3.09 q.15, 3.14 q.3 |

## Eyni söz, iki məna — diqqət

- **«Blok»** — UI-da **Seksiya** deməkdir. Kodda `block` adı **istifadə olunmur** (owner 2026-09-24).
- **«Partiya»** — (1) stok partiyası `material_batches`; (2) satış göndərişi «partiya mayası» (N5). Kodda ikincisi üçün 💡 `shipment` təklif olunur.
- **«Sezon» və «Mövsüm»** — sezon `(bağ, məhsul)` maya dövrüdür, mövsüm `(əkmə, il)` əkin planıdır. Münasibəti açıqdır (Z7).
- **«FIFO»** — altı yerdə işlənir: stok partiyası, nisyə borcunun bağlanması, tara, yanacaq, Ziyanın qiymətləndirilməsi, retro növbə. Qayda hər biri üçün öz modulundadır.
- **«İtki» və «Ziyan»** — ağac itkisi `planting_losses` fiziki sayı azaldır; Ziyan isə pul dəyəri olan, mayaya girməyən xərcdir; Sərmayə itkisi ayrıca bir növdür.
- **«Rüblük»** — icarə ödəniş dövrüdür (`QUARTERLY`). Kvartalın kod adı buna görə `quarter` deyil, `parcel` seçildi.
