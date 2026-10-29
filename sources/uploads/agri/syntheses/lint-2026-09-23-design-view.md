---
title: "LINT 2026-09-23 — claude_design_logic_view → vault yeniləməsi"
type: synthesis
status: active
created: 2026-09-23
updated: 2026-09-23
sources:
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[code-sessions/SESSION-STATE]]"
  - "[[claude_design_logic_view/wiki/Decisions]]"
  - "[[claude_design_logic_view/wiki/log]]"
  - "[[claude_design_logic_view/wiki/Backend Handoff]]"
  - "[[claude_design_logic_view/wiki/Backlog]]"
  - "[[syntheses/design-delta-2026-08-10/00-MASTER]]"
tags: [lint, design-delta, srs-v3, roles, season-model]
---

# LINT 2026-09-23 — `claude_design_logic_view` → vault

> **TL;DR:** dizayn qovluğu (prototip wiki, 08-05 → 09-23 hesabatları, idxal şablonları, mobil build-lər) oxundu və owner-in 2026-09-23 cavabları ilə birlikdə vault-a işləndi. **1 fayl silindi, 65 fayl redaktə olundu (concepts 15 · srs 11 · texniki-hesabat 27 · syntheses 9 · kök 3), 1 yeni səhifə (bu hesabat).** Ən böyük dəyişikliklər: sezon modeli `(bağ, məhsul)` + ortaq xərc **hektar** payı + snapshot yox; **reyestrlər bağ-bağ**; auth dəyərləri; Mühasib Reyestr hüquqları; 08-10-dan sonra yaranan yeni səthlər (davamiyyət, tara, partiya mayası, saxlama lotu, yanacaq, lisenziya, dövr kilidi, idxal/ixrac). **⚡#35 (6 statik rol, kod-sabit matris) yenidən açıqdır** — dizaynda Sahib rolların icazələrini dəyişə bilir (§5).

> ↻ **LINT 2026-09-24:** [[code-sessions/OWNER-QERARLAR]] §8-in 8 dəqiqləşdirməsi bağlandı — Z1 (Dəq 5 = a, ⚡#35 bağlı), Z2 (Dəq 6), Z5 (Dəq 2 = a), Z6 (Dəq 1 = a, [[CONVENTIONS]] K-14.4), Z11 (Dəq 4: risk qəbul) həll olunub. Bax [[syntheses/lint-2026-09-24]].

## 0. Metod

- **Oxundu:** `~/.claude/skills/llm-wiki/SKILL.md`, vault [[CLAUDE]], [[index]], [[log]], [[texniki-hesabat/_konvensiya]]; [[code-sessions/OWNER-QERARLAR]] (09-23 `✍️ CAVAB` sətirləri + main sessiyanın §8 şərhi və dəqiqləşdirmə 1–8), [[code-sessions/SESSION-STATE]], ADR 0007–0016, [[CONVENTIONS]], [[ACIQ-SUALLAR]]; dizayn qovluğunun bütün `.md` faylları (`wiki/`, `hesabat/`, `uploads/`), 21–23.09 HTML hesabatlarının mətni, `import-sablonlar/*.csv`, `mobil/` build-lərində rol açarlarının sayı, kanonik `agri FMS.dc.html`-də hədəfli grep.
- **Prioritet:** (a) owner 09-23 → (b) ADR 0012–0016 + CONVENTIONS + SESSION-STATE → (c) prototip (tarixli) → (d) hesabat/SRS/sintezlər/concepts. `_konvensiya` §0 bənd 6-ya yazıldı; supersession işarəsi **⚡SRS-v3 (tarix, mənbə)**.
- **Silmə siyasəti — gərginlik adlandırılır:** owner «köhnəni sil» dedi; vault şeması ([[CLAUDE]] §8) «səhifə silinmir, archive-ə köçür» deyir, həm də köhnəlmiş concept/sintez səhifələrinə toxunulmaz `sources/` fayllarından link var. Uzlaşdırma: yalnız **heç bir unikal faktı olmayan, heç yerdən linklənməyən** dublikat silindi (backup: `.backups/agri-vault-2026-09-23-2011.tar.gz`); qalan köhnəlmiş səhifələrdə köhnə iddialar inline ~~üstündən xətt~~ + yeni fakt ilə əvəz olundu və ya səhifə gövdəsi yenidən yazıldı. İtən: köhnə mətn yalnız backup-da qalır.
- **İcra:** `_konvensiya`, 04-rollar-rbac, sintezlər, index, resume, log — lead; hesabat bölmələri, 03-modullar, SRS, concepts — 4 paralel redaktor-agent eyni fakt vərəqi və qaydalarla; nəticə diff ilə yoxlanıldı. Yeni qırıq link yoxdur (skriptlə yoxlanıldı; əvvəldən mövcud qırıqlar toxunulmayıb).

## 1. Redaktə olunan fayllar

| Fayl | Nə dəyişdi | Yeni mənbə + tarix |
|---|---|---|
| [[texniki-hesabat/_konvensiya]] | §0 b.6 ⚡SRS-v3 prioriteti; xəta kodları (№32 bağlı: `HARD_CAP_CASH` → `OVERDRAFT`, +`RATE_LIMITED`, +`LAST_OWNER`); prototip yolu → `claude_design_logic_view/`; §2 Stack (Redis/BullMQ, Node 24/yarn), Tenancy (RLS Faz 0, `SET LOCAL`, principal, superadmin), snapshot yox, hektar payı, `requestId`; ⚡#1 (Maliyyə 7 alt-tab, Reyestr 13 tab adları, Tara, Yanacaq); ⚡#6 (20% `cfgNormPct`); ⚡#12 (B10 + F-S3); ⚡#13 (B8); ⚡#18 (sezon); ⚡#35 status (yenidən açıq, sübutlarla); Q12 → hektar; yeni «⚡SRS-v3 deltası» bölməsi | OWNER-QERARLAR 09-23; ADR-0012…0016; K-17 08-16; prototip 05.08–23.09 |
| [[texniki-hesabat/04-rollar-rbac]] | §4.1 ⚡#35 qeydi + prototipin 3 client qapısı; Mühasib/Menecer/Aqronom/Operator paraqraflarına D26①–⑥ default-lar; matris sətirləri 6/8/9; †/††††; Reyestr aksiya cədvəli; §4.4 RLS, ADR-0014/0015, D27; §4.5.2 dəvət 72 saat, P7, parol min 8, D29 status, sessiya dəyərləri; ⏳ siyahısı; yekun ⚡SRS-v3 qeydi | OWNER-QERARLAR D26, C1a/C1b, F2, P7, D29, B5 (09-23); ADR-0012/14/15 |
| [[texniki-hesabat/00-uz-mundericat]] · [[texniki-hesabat/01-layihe-ozeti]] · [[texniki-hesabat/02-texniki-memarliq]] | kanonik mənbə sətri (ADR 0016-ya qədər + OWNER-QERARLAR); status izləyicisi + LINT qeydi; MVP-1 = 7 modul; RLS Faz 0; Redis/BullMQ (4 yer); Node 24/yarn; auth dəyərləri; hostinq owner-dədir; hektar/sezon | ADR-0012/13, K-17, OWNER-QERARLAR §5 (09-23), owner 08-11 |
| [[texniki-hesabat/05-tehlukesizlik-uygunluq]] · [[texniki-hesabat/06-inteqrasiyalar]] · [[texniki-hesabat/07-layihe-teqvimi]] · [[texniki-hesabat/08-inkisaf-prosesi]] | TTL/parol/2FA/link dəyərləri, hesab üzrə login limiti, SUSPENDED org, superadmin yazısı `PLATFORM`; idxal (B4) + prototip S6/ixrac; «Sezon kilidi deferred» → R-52 + snapshot yox; backup/hostinq owner-də; təqvimə «faktiki vəziyyət + MVP-1 kəsiyi» bloku (plan mətni saxlanıb, ⏳ yenidən sıralama); p95 ≤ 300 ms, commit üslubu, coverage hədəfi yox | OWNER-QERARLAR C1a/C1b/F2/P2/P4/P7/D14/B4/C3/§6 (09-23); prototip 28–29.08; SESSION-STATE 09-22 |
| `03-modullar/` [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] · [[texniki-hesabat/03-modullar/3.01-auth]] · [[texniki-hesabat/03-modullar/3.02-users]] · [[texniki-hesabat/03-modullar/3.15-audit]] · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] | Redis/BullMQ, 7 alt-tab, `requestId`, pagination 20/100, sənəd № 3 rəqəm, ingiliscə statik kodlar (D16), D18/D20; auth TTL-ləri, link ləğvi, dəvət 72 saat, parol 8, 2FA yox, məktub sorğudan kənarda; rol ifadələrinə ⚡#35 qeydi, status 4 dəyər, D33, org status; «hər şey auditə» + sessiya hadisələri, «10 000+», `PLATFORM` aktoru; ADR-0014, R-52 dövr kilidi, R-50/51 lisenziya, yeni konfiq açarları | OWNER-QERARLAR 09-23; ADR-0013/14/16; prototip 11.08, 17/28.08 |
| [[texniki-hesabat/03-modullar/3.03-land]] · [[texniki-hesabat/03-modullar/3.04-tenure]] · [[texniki-hesabat/03-modullar/3.05-plantings]] · [[texniki-hesabat/03-modullar/3.06-field-work]] | sezon başlanğıcı/snapshot → `(bağ, məhsul)` sezonu; lisenziya qapısı; B1 göllər; Aqronom ⏳ → — (D26⑥); cavan kvartal = Sərmayə; torpaq sahibi bağ reyestrindən; N2 davamiyyət qapısı; Tamamlada yanacaq → YN; `cfgNormPct` 20%; D26④⑤; bağlı sezona gec qeyd 422; R-52; jurnal idxalı MVP-1-də YOX | R-07a–f (22–23.09); R-50/51; N2 11.08; N3 27.08; B1/B4/B9/D26 (09-23) |
| [[texniki-hesabat/03-modullar/3.11-agronomy]] · [[texniki-hesabat/03-modullar/3.12-machinery]] · [[texniki-hesabat/03-modullar/3.13-alerts]] · [[texniki-hesabat/03-modullar/3.14-dashboard]] | MVP-2; Scouting → v2; D26②③⑥; «yanacaq litr uçotu YOXDUR» → N3 modulu (R-46…R-49); müayinə tarixi/çən tutumu; 0.8× → `cfgNormPct`; «Redis YOX» səbəbi → ADR-0013 qadağan zonası; yeni siqnal mənbələri; sezon | log 29.08; N3 18–27.08; B9, D26, C3 (09-23); ADR-0013 |
| [[texniki-hesabat/03-modullar/3.07-materials]] · [[texniki-hesabat/03-modullar/3.08-finance]] · [[texniki-hesabat/03-modullar/3.09-accounts]] | Tara (N1); material ziyanı + mənfi sayım → Ziyan; due-date B8; FIFO↔orta-çəkili yalnız v2; 5 → 7 alt-tab; `season_starts`/`season_close_snapshots` → sezon `(bağ, məhsul)` ⏳, snapshot yox; hektar payı; R-07c/d/e; N5 gsLinks, N8 lotlar (R-40…R-45, R-41a), N9; açılış xərci rədd; 423 yalnız hədəfli ödənişdə (F-S3); B10 `allocation_date`; D26④ | R-07a–f; F-S3 16.07; N1/N5/N8 12–14.08; B8/B10/D26 (09-23) |
| [[texniki-hesabat/03-modullar/3.10-registry]] · [[texniki-hesabat/03-modullar/3.17-er-hub]] | reyestrlər **bağ-bağ** (B5); yeni org-a yalnız sistem-qorunan sətirlər (N3); Mühasib Y D S (D26①); Party + Növ/Ünvan/VÖEN/Qeyd; «Məhsullar» CRUD; idxal B4 + 7 CSV şablonu; ER hub-a 18 yeni entity göstəricisi (hamısı ⏳ cədvəl dizaynı) | OWNER-QERARLAR B5/N3/D26①/B4 (09-23); prototip Backlog:209 (23.09), K2 05.08 |
| `srs/00-index` … `srs/10-persistence-api` (11 fayl) | `status: stale` + «Köhnəlib» banneri → uyğun hesabat faylı; 00-index-də kilidli qərarlar (RLS, 6 rol, partiya-FIFO, Redis, 11 modul, CSV və s.) ⚡ ilə düzəldildi | _konvensiya ⚡SRS-v2/v3; ADR-0012/13; OWNER-QERARLAR 09-23 |
| `concepts/` (15 fayl): [[concepts/land-hierarchy]], [[concepts/crop-season]], [[concepts/asset-rental]], [[concepts/operation-log]], [[concepts/stock-and-intake]], [[concepts/customer-balance]], [[concepts/financial-record-model]], [[concepts/api-architecture-conventions]], [[concepts/accounting-vs-operational-finance]], [[concepts/chart-of-accounts]], [[concepts/odoo-accounting-model]], [[concepts/odoo-accounting-workflow]], [[concepts/financial-ratios]], [[concepts/farm-management-reference-models]], [[concepts/app-name-research]] | köhnəlmiş modellərdə LINT banneri + `status: stale`; inline düzəlişlər: sabit iyerarxiya, sezon `(bağ, məhsul)`, rental MVP-də yox, pul tipi həll (bigint), Q2 bağlı (ADR-0009), 15 Nest modulu, `requestId`, (tərəf, bağ) balansları, R-52, C8 | ADR-0009 (07-03), ⚡SRS-v2, R-07a–f, owner 08-11/09-23 |
| [[syntheses/project-overview]] | 2026-05-19 mətni tam əvəz olundu — cari kimlik, modullar, stack, domen, tarixçə | resume, SESSION-STATE, ADR-lər, OWNER-QERARLAR (09-23) |
| [[syntheses/mvp-roadmap]] | spec-pack 10 modulu + MVP 1–5 silindi → MVP-1 = 7 modul (status cədvəli), MVP-2, idxal B4 | owner 08-11; OWNER-QERARLAR B4/B5/N3 (09-23) |
| [[syntheses/data-model-core]] | 5-li nüvə gövdəsi silindi → `redirect` + «nə qaldı / nə dəyişdi» xəritəsi (ER hub-a) | 3.17-er-hub; ADR-0009/0012 |
| [[syntheses/open-questions]] | uzun «AÇIQ» izahları silindi → Q1–Q20 status xəritəsi (canlı növbə ACIQ/OWNER-QERARLAR-dadır) | ADR-0009/0010, owner 07-04/08-11/09-23 |
| [[syntheses/prd-vs-research-contradictions]] | hər sətrə 09-23 statusu (Express, çox-təşkilat, rental yox, ƏDV sonra, bigint, 6 rol və s.) | ADR-0007/08/09/12; owner 07-04, 09-23 |
| [[syntheses/design-delta-2026-08-10/00-MASTER]] · [[syntheses/design-delta-2026-08-10/01-hesabat-delta]] · [[syntheses/design-delta-2026-08-10/03-mobil-artefakt-delta]] | C9/C10 «bağlandı» → yenidən açıq; yeni §8 (09-23 statusu: bağlanan/qalan blokerlər, 08-10-dan sonrakı səthlər, «spec-dondurma yoxdur»); S-Q2/S-Q3 05.08-də cavablanıb qeydi; Z-1 hələ doğrudur, Z-2 480px düzəlişi | prototip log 05.08·10, 11.08·8, 21.09; OWNER-QERARLAR 09-23 |
| [[syntheses/demo-vs-srs-2026-07-16]] | «tarixi registr» banneri | — |
| [[index]] | kataloq yenidən quruldu: canlı sənədlər, texniki hesabat, SRS (köhnəlib), bütün sintezlər, ADR 0012–0016, dizayn mənbəyi, yan qeydlər (orphan `tedbir-networking-plani-2026-07` indekslənib) | — |
| [[resume]] | 09-23 başlıq sətri; qısa vəziyyət (22 endpoint, B.21 ✅, B.20 → ADR-0016); 08-10 bölməsinə «sonra nə oldu»; K-17 Node 24/yarn; N1/N2/N3/A2–A4; U2 geri qaytarılmayıb; TAM-HESABAT; oxuma sırası; ADR siyahısı; köhnə 07-04 bölmələrinə qeydlər | SESSION-STATE 09-22; OWNER-QERARLAR 09-23; K-17 |
| [[log]] | bu LINT girişi (append) | — |

## 2. Silinən fayllar

| Fayl | Niyə | Faktlar harda |
|---|---|---|
| `texniki-hesabat/TAM-HESABAT-v0.1.md` (554 KB) | 2026-07-17 **avtomatik birləşdirilmiş** nüsxə («Redaktə üçün mənbə = ayrı-ayrı bölmə faylları»); 3008 sətrin 3002-si bölmə fayllarında eynən var, 6 fərqli sətir 3.00-ın köhnə versiyalarıdır; heç bir wikilink yox idi; LINT-dən sonra hər ⚡SRS-v3 düzəlişi ilə ziddiyyətdə qalacaqdı | `texniki-hesabat/00…08` + `03-modullar/*` (kanonik bölmə faylları); köhnə nüsxə backup-da |

Silinməyib (qəsdən): `syntheses/data-model-core`, `syntheses/mvp-roadmap`, `concepts/stock-and-intake`, `concepts/customer-balance`, `concepts/asset-rental` — köhnəlmiş məzmun silindi/üstündən xətt çəkildi, amma səhifələr toxunulmaz `sources/` fayllarından linklənir; silinsəydi qırıq link yaranardı. `tedbir-networking-plani-2026-07.md` — agri-yə aiddir (07-04 pilot müştəri axtarışı üçün tədbir planı), tarixi qeyd kimi saxlanıb, indeksə əlavə olunub.

## 3. Açıq ziddiyyətlər (tarixlə həll olunmayanlar — seçilməyib)

| # | Mövzu | Mənbə A (tarix) | Mənbə B (tarix) | Niyə açıq |
|---|---|---|---|---|
| Z1 | **Rol icazələrinin konfiqurasiyası** | ⚡#35 ([[texniki-hesabat/_konvensiya]], owner **2026-08-10**): 6 statik rol + kod-sabit `O Y D L İ` matrisi, `roles`/`role_permissions` yox, prototip U2 geri qaytarılır | Owner **2026-09-23** D26②–⑥: default indi, «sonra hər rolun nəyi görüb dəyişə biləcəyini Sahib Reyestrdən dəyişə bilməlidir … dizaynda var … sonra yenidən baxarıq»; dizayn 05.08 + owner təsdiqi 11.08 (§5) | İstiqamət 09-23-də konfiqurasiya tərəfinədir, amma **nə vaxt** və **hansı dənəlikdə** (dizayn: modul × 3 səviyyə; hesabat: aksiya + istisnalar) açıqdır. Main sessiya bunu OWNER-QERARLAR **dəqiqləşdirmə 5**-də soruşub (cavabsız). |
| Z2 | **Yeni bağın/təşkilatın başlanğıc datası** | Owner 09-23 B5 («yalnız bizim statik datalar, məs. metr/m») + N3 b («yalnız sistemin qoruduğu sətirlər») | Prototip `wiki/Backlog.md:209` (sahib 23.09): «baza kataloqlar: əməliyyat növləri, **materiallar**, sortlar, vahidlər, **işçi kateqoriyaları**» | Eyni gün, fərqli dairə. OWNER-QERARLAR **dəqiqləşdirmə 6** (cavabsız). Norma irsi (prototip 04.08 «başqa bağdan miras norma») ilə «heç nə köçmür» (B5) də bu cavaba bağlıdır. |
| Z3 | **«Məcburi artıq sərf» tərifi** | Prototip Decisions 22.09: fiziki əhatə səbəbli qonşu (bağlı) məhsula düşən pay → bağlı sezon + ayrıca sətir | Handoff R-07c (23.09): «doza normadan artıq» → məhsul mayasına, ayrıca tiplə; log 23.09·3 C-2 22.09-u dəyişdi | Yerləşmə 23.09 ilə həll olunub, tərif sürüşüb (əhatə vs doza); prototip `Decisions.md` 23.09 qərarlarını yazmayıb. |
| Z4 | **İlk müştəri** | [[decisions/0008-multi-tenancy-org-scoping]] (07-03): «ilk deploy — AgroŞəfa MMC» | Prototip `hesabat/Layihə analizi hesabatı - 2026-09-21.dc.html:45-46`: «real müştəri Meladora (Səlahəddin bəy)»; master prompt: AgroŞəfa = nümunə data | İkisi də ola bilər; owner təsdiqi lazımdır. |
| Z5 | **Demo kontragentlər (B2)** | Owner 09-23: «müştəri/təchizatçı olacaq» | — | Mənası qeyri-müəyyən — dəqiqləşdirmə 2 (cavabsız). |
| Z6 | **DB/kod adlarının dili** | Owner 09-23 D16: statik adlar/enum-lar hamısı ingiliscə | [[CONVENTIONS]] K-14.4 (08-11): «domen terminləri azərbaycanca»; mövcud sütunlar `ad · rol · aktiv` | Dəqiqləşdirmə 1 (cavabsız). |
| Z7 | **Əkmə «Mövsüm» vs sezon** | SRS §01 / ADR-0004 / 3.05: Mövsüm = (əkmə, il), status planlaşdırılıb/davam edir/tamamlandı | Prototip R-07a (23.09): sezon = (bağ, məhsul), open/closed, əl ilə bağlama | Biri digərini əvəz edir, yoxsa paralel görünüşdür — mənbə demir (3.05-də ⏳). |
| Z8 | **Geri tarixli ümumi ödəniş vs dövr kilidi** | Owner 09-23 B10: ümumi ödəniş keçmiş tarixlə yazıla bilər (avans) | R-52 (28.08): kilid tarixinə qədərki hər yazı rədd | Kilidli dövrə düşən avans nə olur — mənbə yoxdur (3.09-da ⏳). |
| Z9 | **Beh ləğvi / ÖD reyestri** | Hesabat: hədəfli ödənişli qeyd → 423; R-35(f) ÖD reyestri kassa kitabından AYRI | Prototip R-37 (17.07): beh-in hədəfli ödənişi amber ilə ləğv; D-22 (16.07): tək jurnal + növ filtri | 08-10 deltasının C7/C1 bəndləri — owner arbitrajı yoxdur. |
| Z10 | **08-10 deltasının C2, C3, C5, C6** | Hesabat: base kataloq silinmir; ağac itkisi geri alınmır; tutum aşımı və bütöv-cərgə overlap BLOK | Prototip 03–05.08: override + tombstone; itki qeydi silinir (audit ilə); amber; icazəli | Tarixli owner arbitrajı yoxdur (C2 üçün 05.08 «3 pilləli silmə» owner cavabı var — [[code-sessions/OWNER-QERARLAR]] §7 B3 — amma «base silinmir» ilə uzlaşdırılmayıb). |
| Z11 | **Superadmin müştəri org-unda yaza bilərmi** | Owner 09-23 P4 b: yaza bilər, org audit-inə `PLATFORM` aktoru ilə | Eyni vərəq §6 bənd 11 / P6 (09-23, qəbul): registry gələndə superadmin org-a «yalnız-oxuma rejimində» daxil olur; [[decisions/0016-platform-admin]] §8 (09-22): müştəri datasına yazmır | Eyni gün iki fərqli cavab + ADR; P2 c (2FA yox) ilə birlikdə risk — dəqiqləşdirmə 4 (cavabsız). |
| Z12 | **Logout-dan sonra access token** | [[decisions/0015-authorization-principal-per-request]] (08-18): deaktiv/logout növbəti sorğuda qüvvəyə minir | Owner 09-23 F2 c: kodda logout-dan sonra access token ≤1 saat işləyir — qəbul edilmiş risk | Tarixlə həll olunur (F2 daha yeni, bilərəkdən risk qəbulu), amma ADR mətni köhnədir (§4). |

**Tarixlə həll edilənlər (seçim edildi):** season-close snapshot (ADR-0009, 07-03) → **yoxdur** (prototip 22.09 ⑦); ortaq xərc çəki payı (ADR-0009, owner 07-04) → **hektar** (prototip 22–23.09); «sezon kilidi deferred» (SRS 07-04) → **dövr kilidi R-52** (owner 28.08 «v2-ni gözləmə»); nisyə due-date hər ikisində məcburi (⚡#13) → **satışda məcburi, alışda istəyə bağlı** (B8, 09-23); «ödəniş ≥ borc» hər yerdə (⚡#12) → **yalnız hədəfli «Ödə»** (B10, 09-23); 423 hər ödənişli qeydə → **yalnız hədəfli** (F-S3, owner 16.07); Redis YOX → ADR-0013; RLS deferred → ADR-0012; 5 alt-tab → 7. ⚠ ADR-0009 tapşırığın (b) qatındadır, amma onun WAC/snapshot/çəki bəndləri 07-16 owner arbitrajı («prototip üstündür») və sonrakı tarixli owner qərarları ilə artıq əvəz olunub — ona görə (c)-nin daha yeni qərarları üstün tutuldu; ADR mətninin özü qorunur (§4).

## 4. Qorunan fayllarda düzəldilməli olanlar (main sessiya üçün)

**[[ACIQ-SUALLAR]]**
- 09-23-də cavablanan və kanona köçürülüb silinməli bəndlər: A2, A3, A4, B1, B3–B10 (B2 → dəqiqləşdirmə 2), N2, N3, D14, D16 (→ dəqiqləşdirmə 1), D17, D18, D20, D26 ①–⑥ (→ dəqiqləşdirmə 5), D27, D28, D29, D30, D32, D33, P2, P3, P4, P5, P6, P7, P8, C1, C2, C3, C6, C8.
- Arxiv sətri «2026-08-11 K-17 … Node 22 · pnpm» → K-17 2026-08-16-da Node 24 + yarn 4.14.1 ilə əvəzlənib.
- Arxiv sətri «2026-08-10 Rol modeli — 6 statik rol + kod-sabit matris → ⚡#35» → 09-23-də yenidən açılıb (Z1).
- B8 «D-18 statusu naməlum» → prototip QA 16.08 (#81) icranı göstərir; B8 cavabı ilə bağlanıb.

**[[CONVENTIONS]]**
- K-14.4 «Domen terminləri azərbaycanca qalır» ↔ D16 (Z6).
- K-14.5 rol enum-u (6 kod) — Z1 həll olunanda rol modelinin konfiqurasiyası ilə uzlaşdırılmalı.

**decisions/**
- [[decisions/0009-finance-cost-model]]: WAC → partiya-səviyyəli uçot, default FIFO (⚡#4, 07-17); «yığımdan əvvəl ≈ planlanan yield» → pre-harvest maya göstərilmir (⚡#21, 07-13); «Season-close snapshot» → yoxdur, bağlama qapısı + audit (22.09); ortaq xərc çəki payı → hektar, sortlar arası çəki (22–23.09); cavan kvartal = Sərmayə; yığımsız sezon → Ziyan (23.09).
- [[decisions/0004-crop-season-first-class]] → sezon `(bağ, məhsul)` (Z7). [[decisions/0005-asset-rental-module]] → MVP = yalnız bağ/əkin; saxlama xərci N8 lotu. [[decisions/0003-domain-model]] → sabit iyerarxiya (yalnız adlar konfiq). [[decisions/0006-multi-farm-single-tenant]], [[decisions/0001-scope-docs-only-mvp]] → çox-təşkilatlı məhsul, kod fazası 08-17-dən.
- [[decisions/0007-backend-stack]]: «Cache & Queue YOXDUR» bəndində supersede qeydi yoxdur (ADR-0013 supersede etdiyini deyir); deploy/hostinq owner-dədir (A2, 09-23).
- [[decisions/0013-redis-cache-queue]]: «Rol-icazə matrisi (kod-sabit, ⚡#35)» sətri (Z1); «Refresh token denylist» sətri silinməli (§6 bənd 8 qəbul, 09-23); «Redis düşəndə … ⏳ C2» → yaddaşdakı ehtiyat sayğac.
- [[decisions/0016-platform-admin]]: superadmin «yalnız görür» → **yaza bilər, audit `PLATFORM`** (P4 b); platforma jurnalı yox (P5 b); 2FA yox (P2 c); «6 rollu enum (⚡#35)» istinadı; lisenziya/`farm_limit` (dəqiqləşdirmə 7).
- [[decisions/0002-tech-stack]]: backend hissəsinin 0007 ilə supersede olunduğu başlıqda göstərilməli.
- [[decisions/0015-authorization-principal-per-request]]: logout/parol reset-dən sonra access token ≤1 saat işləyir (F2, 09-23 — qəbul edilmiş risk); ADR «növbəti sorğuda» deyir (Z12).

**code-sessions/**
- [[code-sessions/SESSION-STATE]]: «⏸ İndi: owner vərəqi doldurur» → doldurulub; «Açıq suallar» cədvəli (D26 ①, D28, D29, C1, N3) cavablanıb; «Provizor auth dəyərləri — 15 `AUTH_*`» → C1a/C1b; «Matris kodda, tipdə tam `Record`» qərarı Z1 ilə yenidən baxılmalı; uğurlu login audit-ə yazılmır (dəqiqləşdirmə 8, dizayn 11.08 tələb edir).
- [[code-sessions/OWNER-QERARLAR]] §8: D26②–⑥ «dizayn qovluğunda yoxlanır» → yoxlandı: **var** (§5); B5 şərhi prototip Backlog:209 ilə tam üst-üstə düşmür (Z2).
- [[code-sessions/OWNER-YOXLAMA]]: D26 ①, P2, D16 bəndləri 09-23-də cavablanıb.
- Repo `AGENTS.md` (vault xarici): Fastify, «multi-tenant deyil», 5 rol, «kod başlamayıb», pul/çəki «açıq» — köhnədir; owner: yalnız faydalıdırsa yenilə.

**Dizayn qovluğunun öz köhnə yerləri (mənbədir, toxunulmayıb — bilgi üçün):** `wiki/Decisions.md` 23.09 qərarlarını yazmayıb (C-1, C-2 dəyişikliyi, C-4, bağ-bağ reyestr); `Backend Handoff.md` §1 «Sezon başlanğıcı — bağ üzrə tarix», R-23 «transfer yoxdur», R-28 «due-date hər ikisində məcburi» köhnədir; `modules/Users and Roles.md` (07-05) hələ «matris görüntüdür» deyir.

## 5. Rol icazələri dizaynda — Sahib rolları dəyişə bilirmi?

**Cavab: BƏLİ.** Dizaynda Sahib hər rolun hər modul üzrə görünüşünü/yazısını dəyişə və yeni (custom) rol yarada/silə bilir. Yer: **Reyestr → «Sistem girişi & Rollar»** tabı. Dənəlik **modul səviyyəsində, 3 dərəcə** (görmür · baxır (yalnız oxu) · tam) — aksiya səviyyəsində deyil. Bu, 2026-08-10 ⚡#35 qərarına («6 statik rol + kod-sabit matris, prototip U2 geri qaytarılır») ziddir; 08-10 qərarından sonra prototip geri qaytarılmayıb, əksinə owner 11.08-də təsdiqləyib və 11.09-da işlədib.

| Sübut | Fayl:sətir | Tarix |
|---|---|---|
| Reyestr tabı `{id:'users',label:'Sistem girişi & Rollar'}` | `claude_design_logic_view/agri FMS.dc.html:6242` | ad dəyişikliyi 05.08 (`wiki/log.md:822`) |
| «U1/U2 (05.08): … rollar = baza 3 + userRoles; icazələr cfgRolePerms (0 görmür · 1 baxır · 2 tam)» | `agri FMS.dc.html:6692` | 05.08 |
| `roleNamesAll = ['Sahib','Operator (briqadir)','Aqronom', ...userRoles]` — baza **3** rol + custom | `agri FMS.dc.html:6694` | 05.08 |
| Default-lar: Sahib 2 hər yerdə; Operator yalnız Sahə işləri + Materiallar; Aqronom yalnız Aqronomluq; custom rol 0 | `agri FMS.dc.html:6695-6698` | 05.08 |
| `_permOf` → `cfgRolePerms[role][navId]`; Sahib həmişə 2 (kilidli) | `agri FMS.dc.html:6699` | 05.08 |
| Nav görünürlüyü matrisdən törəyir | `agri FMS.dc.html:7270-7272` | 05.08 |
| «U2 (05.08, **sahib təsdiqi**): matris CANLIDIR … Sahib sütunu KİLİDLİ … Yeni rol yaratmaq/silmək olur (userRoles)» | `agri FMS.dc.html:8680-8681` | 05.08 |
| Rol redaktə modalı (hər modul üçün Görmür/Baxır/Tam; iki addımlı «Rolu sil»; sahib rəyi ilə xana-klik əvəzinə) | `agri FMS.dc.html:8683-8684`; `wiki/log.md:805` | 05.08 gecə |
| Dəyişiklik persist + audit «icazə dəyişdi» | `agri FMS.dc.html:8704-8705` | 05.08 |
| Custom rol silmə (yalnız istifadəçisiz) | `agri FMS.dc.html:8709-8710` | 05.08 |
| Yeni rol yaratma (default: heç nə görmür) | `agri FMS.dc.html:13796-13797` | 05.08 |
| Mərkəzi yazı qapısı: «Baxır» modulda heç bir yazı keçmir, rədd auditə | `agri FMS.dc.html:6587-6593` | 05.08 / 11.08 |
| Leqend: «Sahib xanaya klikləyib dəyişir; Sahib sütunu kilidlidir» | `agri FMS.dc.html:2402` | — |
| Qeyd: «Rollar hazırda görünüş səviyyəsindədir — həqiqi giriş nəzarəti backend mərhələsində (R-21)» | `agri FMS.dc.html:2397` | — |
| **Owner istəyi:** «U2 CANLI matris (**sahib: yeni rol + əməliyyat səviyyəsi OLSUN**)» | `claude_design_logic_view/wiki/log.md:812` | 2026-08-05 |
| Handoff spec: «Rol icazələri (`cfgRolePerms` + `userRoles`, U2): modul-modul 3 səviyyə … Sahib sütunu KİLİDLİ … custom rol yalnız istifadəçisizdirsə silinir; hər dəyişiklik auditə» | `wiki/Backend Handoff.md:354` (U1: `:353`; 3 client qapısı, server 403: `:362-365`) | sinxron 08-10 |
| **Owner təsdiqi:** «Sahib klik-turu İCRA OLUNDU (11.08): operator yaradıldı → icazələr verildi → yoxlanıldı; problem BİLDİRİLMƏDİ (U1–U3 sahib təsdiqi)» | `wiki/Backlog.md:173`; `wiki/log.md:693`; tur addımı `hesabat/Klik-tur - 2026-08-11.md:14-16` | 2026-08-11 |
| **Owner istifadəsi:** «11.09 19:44–19:45 — «Mühasib · Əkmələr & Mövsümlər: baxır → görmür», sonra geri» (Mühasib owner-in yaratdığı custom roldur) | `hesabat/Data analizi (localStorage) - 2026-09-21.dc.html:72`; `wiki/log.md:125` | 2026-09-11 |
| Mobil build-lər: 4 cari build-də eyni kod (16 × `cfgRolePerms`); yalnız köhnə `mobil/src.html` (03.08) statik 5-rol matrisidir | `mobil/*.html` | 09-23 |
| Planın ilkin variantı (yalnız tab görünürlüyü; aksiya səviyyəsi backend-ə) | `hesabat/Sistem girişi planı - 2026-08-05.md:27-31, 42-43` | 05.08 |

**Matrisdən kənar, kodda Sahib-only aksiyalar:** sezon bağlama/yenidən açma (R-07a), saxlama lotunun yekunlaşdırılması (R-42), dövr kilidi (R-52), keçmiş günün davamiyyət təsdiqi, sort yığım pəncərəsi, istifadəçi/rol idarəsi; şəxs səviyyəli bayraq «Kassadan ödəyər» (D-10, 17.07).

**Nəticə üçün vacib:** dizaynın 3 dərəcəsi hesabatın aksiya-səviyyə qaydalarını («Menecer maliyyə=oxu, tək istisna əmək "verildi"», Mühasibin yalnız bəzi Reyestr tablarına yazması — D26①) ifadə edə bilmir; prototip bu istisnaları kodda saxlayır. Owner 09-23 «default indi, sonra dəyişdirilə bilsin» deyir — main sessiyanın dəqiqləşdirmə 5 variant (a) (kodda default + MVP-1-dən sonra «rol × modul × 3 səviyyə» qatı, aksiya istisnaları kodda) bu sübutlarla uyğundur, amma **qərar owner-indir**.

## 6. Bu LINT-in etmədiyi (dürüstlük)

- 08-10 registrinin blokerləri (B1–B20, C1–C8) və 08-10-dan sonrakı səthlər (tara, lot, yanacaq, davamiyyət, lisenziya, dövr kilidi, sezon) hesabatda **tam spesifikasiya olunmayıb** — modul fayllarında yalnız «⚡SRS-v3 göstəricilər» (mənbəli göstərici, ⏳ cədvəl dizaynı) var; uydurma sahə/endpoint yazılmayıb.
- [[texniki-hesabat/07-layihe-teqvimi]] MVP-1-ə görə yenidən sıralanmayıb (yalnız qeyd).
- `log.md`-də 07-04 → 09-22 boşluğu doldurulmayıb (iz resume/SESSION-STATE-dədir).
- Qorunan fayllar (ACIQ, CONVENTIONS, decisions, code-sessions, dizayn qovluğu) dəyişdirilməyib — §4.
