---
title: "SRS §08 — Data Integrity, Audit & Status Lifecycle"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, integrity, audit, lifecycle, immutability, void]
---

# §08 — Data Integrity, Audit & Status Lifecycle

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/03-modullar/3.15-audit]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Cross-cutting icra bölməsi: [[srs/01-domain-model]] §4 universal qaydaların, [[decisions/0011-build-conventions]] konvensiyalarının və [[srs/02-roles-rbac]] tamper-evidence siyasətinin vahid spesifikasiyası. Modul-daxili dərin qaydalar burada **təkrarlanmır** — istinad olunur.

## 1. Status lifecycle — kanonik enum

Kanonik dəyərlər: **`qaralama → təsdiqlənmiş → ləğv/void | arxiv`** ([[srs/01-domain-model]] §4 + [[srs/04-finance-maya]] §3). Hesablamalara **yalnız `təsdiqlənmiş`** sayılır. UI-da "Sil" yoxdur — "Ləğv et" / arxiv (no-hard-delete, [[decisions/0011-build-conventions]] §2).

- **`ləğv/void`** = qeyd etibarsızdır, təsiri derived qatda **geri açılır** (§8).
- **`arxiv`** = qeyd qüvvədən düşür, amma **tarixi təsiri qalır** (geri açılmır) — köhnəlmiş struktur qeydlər üçün. *(Derivasiya: §01 §4 + §04 §3 enumlarının birləşməsi; sərhəd halları → ⏳.)*

### 1.1 Alt-dəst matrisi (hansı entity hansı statusları daşıyır)

| Entity sinfi | Lifecycle alt-dəsti | Mənbə |
|---|---|---|
| **Financial event spine** (IN/OUT, adjustment, avans, equity, settlement) | qaralama · təsdiqlənmiş · ləğv/void · arxiv (tam dəst) | [[srs/04-finance-maya]] §3 |
| **Əmək-eventi** | qaralama ("veriləcək") → təsdiqlənmiş ("verildi"); çevirmə = yalnız Menecer/Sahib/Mühasib | [[srs/04-finance-maya]] §6; [[srs/02-roles-rbac]] Qeyd \*\* |
| **Sahə işi qeydi** | gözləyir → tamamlandı/yarımçıq · ləğv (gözləyir ≈ qaralama proyeksiyası; tamamlandıqdan sonra dəyişməz) | [[srs/05-field-work]] §1, §12 |
| **Struktur qeydlər** (Kvartal, Əkmə, KvartalMeta, Reyestr lüğətləri, İşçi, Göl) | aktiv · ləğv/arxiv — qaralama YOXDUR, yaradılan kimi aktivdir; "silmə" = təsdiq dialoqu + istinad xəbərdarlığı + arxiv | [[srs/03-modules]] №2, №3 §3.5 |
| **Audit entry** | statussuz, append-only — heç bir keçid yoxdur | [[srs/02-roles-rbac]]; §03 №12 |
| **Mövsüm `status`** (planlaşdırılıb/davam edir/tamamlandı) və **material `state`** (sahədə/anbarda/yararsız) | **lifecycle DEYİL** — domain-status, lifecycle oxu ilə ortoqonal | [[srs/01-domain-model]] §2; [[srs/06-materials-inventory]] §2 |

### 1.2 DRAFT (qaralama) redaktə qaydası
Yalnız `qaralama` statuslu sətir **yerində (in-place)** redaktə oluna bilər — DB immutability trigger **status-guarded**-dır ([[decisions/0011-build-conventions]] §2). `təsdiqlənmiş`-dən sonra hər düzəliş = **köhnə sətir void + yeni sətir** ([[srs/04-finance-maya]] §3 "düzəliş = yeni sətir"; [[srs/05-field-work]] §2 "ləğv + yenidən yarat" nümunəsi ilə uyğun). Paralel status-keçid toqquşmaları (eyni qeydə eyni anda təsdiq/void) → [[srs/10-persistence-api]] §8 (şərti-UPDATE qaydası).

## 2. Dəyişməzlik matrisi

**HEÇ VAXT dəyişmir (append-only / fakt):**
- **Sahə-işi faktı** — tamamlanandan sonra heç vaxt redaktə olunmur; yarımçıq qalırsa yarımçıq qalır; düzəliş = davam zənciri / yeni sətir ([[srs/05-field-work]] §1).
- **Financial event spine sətirləri** (təsdiqlənmişdən sonra) ([[srs/04-finance-maya]] §3).
- **Stok ledger hərəkətləri** (ayrı append-only ledger, [[decisions/0009-finance-cost-model]] → [[srs/06-materials-inventory]]).
- **Audit entries** ([[srs/02-roles-rbac]]; §03 №12 §12.5).
- **Tarixi jurnal adları** — kvartal re-index-də köhnə qeydlər tarixi adı saxlayır ([[srs/01-domain-model]] §1).
- **Sənəd №-ləri** (Sİ-###, MA-###) — **final** № verildikdən sonra (§6).

**Editable + məcburi audit (Tarixçə / field-diff ilə):**
- **Kvartal geometriyası** — editable + impact analysis (blok/clip/re-target) ([[srs/01-domain-model]] §2); Tarixçə toggle = Audit güzgüsü (§03 №2).
- **Əkmə** — edit drawer; mövsümlər və creator qorunur; auto-split carve-out hər addımı audit-ə yazılır (§03 №3 §3.3/§3.5).
- **KvartalMeta / tenure** ([[srs/07-tenure]]).
- **Reyestr lüğətləri** — sortlar, işçi kateqoriyaları, material kataloqu, taskDefs, terminologiya konfiqurasiyası ([[srs/01-domain-model]] §4).
- **Mövsüm `plan`/`note`** — `actual(kq)` isə əllə yazılmır, yığım faktından read-through (§03 №3 §3.4).
- **İstifadəçi rol/scope/status** — hər dəyişiklik audit sətri (§03 №11 §11.6).

## 3. Audit entry strukturu

Sahələr ([[srs/04-finance-maya]] §3 audit sahələri + §03 №12 §12.2–12.3 sintezi):
`id · occurred_at · actor (yalnız JWT-dən — heç bir formada actor sahəsi yoxdur, üstündən yazıla bilməz, [[srs/02-roles-rbac]]) · org_id + bağ-scope · source_module · source_entity_id · operation (genişlənəbilən lüğət, hardcode enum yox — §03 №12 §12.3) · old/new field-level diff (yaradılmada `— → <dəyər>`) · reason · sənəd № istinadı?`

`actor` + `reason` app repository tərəfindən **eyni transaction daxilində explicit sütunlar** kimi yazılır — session GUC-dən yox (pooled-connection tələsi, [[decisions/0011-build-conventions]] §2).

**`reason` MƏCBURİ halları (konsolidasiya):**
1. Hər **ləğv/void** (bütün modullar) — §03 №12 §12.2.
2. **Kassa məxarici** (çıxış — bütün OUT eventləri) — [[srs/04-finance-maya]] §4.
3. **Kassa sayımı adjustment** — [[srs/04-finance-maya]] §4.
4. **Yararsız işarələmə / DISPOSAL event** — hər iki mənbə state (Anbarda → Yararsız · Sahədə-işlək → Yararsız); disposal sahələri: material, bağ, qty, from_state, **səbəb**, aktor — [[srs/06-materials-inventory]] §11; §03 №5 §5.3 ("məcburi səbəb").
5. **Aylıq stocktake adjustment/disposal** — [[srs/06-materials-inventory]] §15.
6. **Bloklanmış cəhdin rədd səbəbi** (sistem yazır) — §03 №12 §12.4.
7. **Bağlararası pul köçürməsi** — formada `səbəb` sahəsi var (§03 №9 §9.3); köçürmənin OUT tərəfi kassa məxaricidir → 2-ci bəndin (məxaric **məcburi səbəb**, §04 §4) əhatəsinə düşür — *derivasiya, ⏳ owner təsdiqi (məcburilik açıq yazılmayıb).*

**Bloklanmış-cəhd jurnal siyahısı** (§03 №12 §12.4 bu bölməyə həvalə edir; **architect təklifi, ⏳ owner təsdiqi**):
- *Jurnal YAZIR* (server-side invariant rəddləri): retro hard-cap rəddi (§04 §3) · kassa/hesab hard-cap rəddi (mənfi balans, §04 §4) · qeydiyyatsız-daşıma LOCK cəhdi (§06 §12) · yeni-əkin ting stok çatışmazlığı save-rəddi (§03 №3) · əkmə overlap conflict-guard rəddi (§03 №3) · server-side RBAC/scope icazə rəddi.
- *Jurnal YAZMIR:* client-side form validasiyaları (qty>0, per-sort kq boş və s.) — serverə çatmayan noise.
- Bu rəddlərin stabil error-kod uyğunluğu (1:1) → [[srs/10-persistence-api]] §4 minimal kod siyahısı.

## 4. İki qat: DB-trigger vs app-qatı

**DB qatı** ([[decisions/0011-build-conventions]] §2) — yalnız **immutability guard**: qeyri-qanuni UPDATE/DELETE-də RAISE; **status-guarded** (qaralama redaktəsi keçir, təsdiqlənmiş bloklanır); no-hard-delete. Trigger business-rule daşımır.

**App qatı** — qalan hər şey: RBAC + bağ-scope enforce (server-side, [[srs/02-roles-rbac]], [[decisions/0008-multi-tenancy-org-scoping]]); status-keçid avtorizasiyası (kim hansı keçidi edə bilər — məs. "veriləcək→verildi"); impact analysis; conflict guard; hard-cap yoxlamaları; audit diff-in qurulması; idempotent + client-UUID write path ([[decisions/0011-build-conventions]] §3).

**Hesablama qatı** — [[decisions/0011-build-conventions]] §1-in kilidlədiyi əhatə: **bütün MALİYYƏ aqreqasiyası** (cost-allocation, maya dəyəri, cash-position, rentabellik) versiyalı **Postgres VIEW/SQL function**-larda + **numeric golden testlər** — QueryBuilder-də YOX. Qeyri-maliyyə derived dəyərlərin (stok qty, ağac sayı, kvartal area və s. — §5 cədvəli) də eyni VIEW yanaşması ilə çıxarılması **architect təklifidir** (⏳ owner təsdiqi); golden-test mandatı bunlara ADR üzrə şamil DEYİL.

## 5. Derived-balans prinsipi

**Heç bir balans sütunda saxlanmır** ([[srs/01-domain-model]] §4) — hamısı qeydlərdən VIEW-larla çıxarılır. Tam siyahı:

| Derived dəyər | Mənbə |
|---|---|
| Kassa balansı (per-bağ nağd + org bank), günlük balans seriyası (retro hard-cap bazası) | §04 §3–4 |
| Dashboard 8 rəqəm, o cümlədən "Əldə olan pul", "Olacaq pul" | §04 §4 |
| Anbar stok qty (per material × bağ × state) + WAC hovuzu | §06 §1, §5 |
| Nisyə / alacaq / verəcək açıq qalıqları (sətir-əsaslı, FIFO açıq hissə, aging bucket-lər) | §04 §5 |
| Sahibkar hesabı netləşməsi | §04 §6 |
| Maya (per-sort, iki səviyyə; pre-harvest "≈") | §04 §2 |
| Kvartal area (ha), ağac sayı, əkilən uzunluq | §01 §1–2 |
| Canlı ağac sayı = qeyd − itki | §05 §7 |
| Seksiya-split `rowSorts` (read-time) | §01 §2 |
| Mövsüm `actual(kq)` (yığım faktından read-through) | §03 №3 §3.4 |
| Aylıq 4 saldo hesabatı | §04 §7 |

Nəticə: **ləğv heç bir saxlanmış rəqəmi "düzəltmir"** — status dəyişir, VIEW-lar avtomatik yeni nəticə verir ("ləğv öz təsirini geri açır", §01 §4).

## 6. Sənəd № ardıcıllıqları

- **Sİ-###** — sahə işi qeydi; davam zənciri və audit üçün stabil istinad ([[srs/05-field-work]] §3).
- **MA-###** — material intake (`buy.docNo`); Sİ ilə simmetrik ([[srs/06-materials-inventory]] §4).
- **İki rol ayrılır (harmonizasiya → [[srs/10-persistence-api]] §7):** davam-zənciri / FK bağı **client-UUID üzərindən** qurulur (offline-№ dəyişəndə zəncir qırılmasın); sənəd № isə **insan-oxunaqlı display istinadıdır** ([[srs/05-field-work]] §12 plan-mətn pre-fill nümunəsi: *"Davam — Sİ-004 №-li qeydin qalığı"*). Offline müvəqqəti № (`Sİ-TMP-…`) sync-də final №-ə çevrildikdə bu display mətnləri final № ilə yenilənir — *architect təklifi, ⏳ (§10 §7 ilə eyni registr maddəsi).*
- **Final** № verildikdən sonra **dəyişməz**; ləğv olunmuş qeydin nömrəsi **yenidən istifadə edilmir** (qeyd fiziki silinmir → nömrə tarixdə qalır).
- ⏳ **Gap siyasəti + scope** — mənbələrdə təyin olunmayıb: nömrələmə global vs per-bağ vs per-il? void-un buraxdığı boşluq qəbul edilirmi, yoxsa "gapless" tələb var? *Architect təklifi: MVP-də sadə org-daxili monotonic ardıcıllıq, void boşluğu normaldır (gapless mühasibat tələbi qoyulmayıb) — ⏳ owner təsdiqi.* Offline nömrələmə → Q10 registr (client-UUID idempotent seam, [[decisions/0011-build-conventions]] §3; strategiya → [[srs/10-persistence-api]] §7).

## 7. Uyğunsuzluq siqnalları

1. **Stok uyğunsuzluğu** — fiziki sayım vs derived qeyd ([[srs/06-materials-inventory]] §2); aylıq stocktake fərq hesabatı → adjustment/disposal event (məcburi səbəb, Menecer/Sahib, audit; §06 §15); `used + returned + wasted = taken` invariantı ([[srs/00-index]] fix siyahısı).
2. **Ghost-stok siqnalı** — "Mövcud əkinin qeydi" (retrospektiv) stoka toxunmur → jurnalada fərqləndirici retrospektiv işarə + §06 §15 uyğunsuzluq xəbərdarlığına "stok-toxunmayan əkin" siqnalı; kanal RBAC ilə örtülür (Operator Y-i yoxdur) ([[srs/06-materials-inventory]] §9; §03 №3 §3.3/§3.6).
3. **Kassa sayım fərqi** — fiziki vs derived → avtomatik adjustment event (IN=artıq / OUT=kəsir, ayrıca kateqoriya, mayaya girmir, məcburi səbəb, yalnız Sahib/Mühasib); saldoda son sayım tarixi ([[srs/04-finance-maya]] §4).

*(Fakt−plan fərqi ([[srs/05-field-work]] §1) integrity siqnalı deyil — operational variance; burada yalnız fərqləndirmə üçün qeyd olunur.)*

## 8. Ləğv (void) kaskad semantikası

**Prinsip:** void silmir və kompensasiya-qeyd yazmır — statusu dəyişir; təsir **derived qatda** geri açılır (§5). Nəyi geri açır:

- **Kassa event void** → per-bağ/bank derived balansı yenidən; məxaric void-u pulu "qaytarır".
- **Nisyə satış sətri void** → müştəri açıq qalığı azalır; **settlement void** → FIFO bölüşdürməsi yenidən hesablanır (bağ-scoped, §04 §5).
- **Material sərf void** → stok derived olaraq "anbarda"ya qayıdır; **intake void** → stok azalır + WAC yenidən hesablanır (§06 §5).
- **`cost_allocations`-lı event void** → bağlı allocation-lar etibarsız → maya avtomatik yenidən (`sum(allocated) ≤ event` invariantı qorunur, §04 §3).
- **Sahə-işi ləğvi** (yalnız Menecer/Sahib, §05 §2) → qeyd dimmed.

**Kaskad guard-lar (architect təklifi — ⏳ owner təsdiqi, heç bir mənbədə açıq deyil):**
- Sahə-işi ləğvi ona bağlı hələ-**qaralama** ("veriləcək") əmək-eventini də **avtomatik etibarsızlaşdırır** — *mənbələr (§05/§04) bunu açıq demir; architect derivasiyası.*
- **Təsdiqlənmiş** ("verildi") əmək-eventi sahə-işi ləğvi ilə **avtomatik void OLUNMUR** — kassa çıxışıdır, ayrıca maliyyə-rol void-u tələb edir (iki müstəqil lifecycle).
- IN-event void-u keçmiş günlük balansları mənfiyə sala bilər → retro hard-cap yoxlaması (§04 §3) **void-a da simmetrik** tətbiq olunmalı (pozursa blok + rədd jurnalı).
- Artıq sərf olunmuş intake-in void-u stoku mənfiyə salırsa → blok.

Paralel təsdiq/void yarışları (eyni sətirdə eyni anda iki keçid) → [[srs/10-persistence-api]] §8 şərti-UPDATE qaydası.

## 9. Retro qeydlər (istinad — təkrar yox)

→ [[srs/04-finance-maya]] §3: **retro hard-cap** (business_date-dən bugünə bütün günlük kassa balansları ≥ 0, əks halda blok) + **"köhnə qeyd" = opening-balance klassı** (ayrıca flag; cari dövr Ümumi xərc/Mənfəət formullarından açıq istisna). §08-in yeganə əlavəsi: hər iki mexanizmin rəddi/işarələnməsi **audit-yazan hadisələrdir** (§3 siyahısı; §03 №12 §12.3 əməliyyat lüğəti). Sezon bağlanışı / lock-date owner tərəfindən deferred (§04 ⏳) — burada həll edilmir.

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])

- **Sənəd № scope + gap siyasəti** (§6 architect təklifi: org-daxili monotonic, void boşluğu normal; № = display, zəncir = client-UUID) — ⏳ owner; Q10 offline nömrələmə + [[srs/10-persistence-api]] §7 ilə birgə (eyni maddə).
- **Bloklanmış-cəhd jurnal siyahısı** (§3 architect təklifi; error-kod uyğunluğu §10 §4) — ⏳ owner təsdiqi (registr #2 ilə).
- **Void kaskad guard-ları** (§8: qaralama əmək-eventinin avto-etibarsızlaşması; təsdiqlənmiş əmək-eventinin müstəqilliyi; IN-void hard-cap simmetriyası; sərf-olunmuş intake void bloku) — ⏳ owner.
- **Bağlararası köçürmə `səbəb` məcburiliyi** (§3 bənd 7 derivasiyası) — ⏳ owner təsdiqi (xırda).
- **Qeyri-maliyyə derived dəyərlərin VIEW/golden-test əhatəsi** (§4 architect təklifi — ADR-0011 §1 yalnız maliyyəni kilidləyir) — ⏳ owner.
- **Ləğv vs arxiv sərhədi** — hansı struktur qeydlər arxivlənir, hansılar ləğv olunur (§1 derivasiyasının təsdiqi) — ⏳ owner.
- **Audit actor rol-snapshot** — rol sonradan dəyişəndə tarixi sətrin "rol nişanı" snapshot-danmı gəlir — registr #2 (rol-dəyişmə təsiri) ilə birgə ⏳.
- **Hash-chain / imza tamper-evidence** — registr #2 (§02; §03 №12 §12.5) — burada həll edilmir.
- **Multi-user concurrency** (Q10) — paralel status-keçid toqquşmaları (eyni qeydə eyni anda təsdiq/void) → [[srs/10-persistence-api]] §8 şərti-UPDATE təklifi (⏳ Q10 altında).
