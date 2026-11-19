---
title: "agri FMS — Texniki Layihə Hesabatı — 4. İstifadəçi Rolları və Səlahiyyət"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, rbac, roles, scope, security]
---

# 4. İstifadəçi Rolları və Səlahiyyət

> ⚠ **Dizayn ↔ kod fərqləri (LINT 2026-11-03):** [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Z-23, Z-24, Z-30. Owner cavabına qədər bu səhifə (kod) qüvvədədir — OWNER-QERARLAR-2 §48.

> Mənbə: [[srs/02-roles-rbac]] (baza matris) · [[srs/03-modules]] (modul-daxili RBAC dəqiqləşdirmələri) · [[srs/10-persistence-api]] §3 (scope sərhədi) · [[srs/00-index]] registr #2, #24 · [[decisions/0008-multi-tenancy-org-scoping]] · prototip wiki (Decisions 07-07 «Aqronom ayrıca ROLDUR» · Users and Roles · Backend Handoff R-21, §1a Tövsiyə, §6 `/agro-tasks`) · [[syntheses/demo-vs-srs-2026-07-16]] №2

Bu bölmə agri FMS-in avtorizasiya modelini təyin edir: rol dəsti, tam icazə matrisi, ikiqat scope sərhədi və maliyyə-maskalanma. Backend-dəki hər RBAC guard və hər scope filtri bu bölmədəki qaydalardan çıxarılır. Mənbə iyerarxiyası ([[texniki-hesabat/_konvensiya]] §0 arbitraj): baza [[srs/02-roles-rbac]] matrisidir; prototipin tarixli owner qərarları (**⚡SRS-v2** işarəli) onu əvəz edir; mənbəsiz xanalar **⏳** qalır.

## 4.1 Rol modeli

agri FMS **tək tətbiqdir** — ayrıca admin/member/public portalları (audience-split) **yoxdur**. Bütün istifadəçilər eyni tətbiqə daxil olur; nə görəcəyi və nə edə biləcəyi iki müstəqil oxla təyin edilir:

| Ox | Sual | Təyin yeri | Enforce |
|---|---|---|---|
| **Rol** | **NƏYİ** edə bilər (əməliyyat icazələri) | İstifadəçilər & Rollar (Reyestr tabı — ⚡SRS-v2 #1; yalnız Sahib) | Server-side RBAC guard |
| **Scope** | **HANSI bağın** datasını görür | İstifadəçilər & Rollar (Reyestr tabı — ⚡SRS-v2 #1; yalnız Sahib) | Server-side ikinci filtr (§4.4) |

Rol modelinin sabit qaydaları:

- **6 statik rol, enum kimi (⚡SRS-v2 #2):** Sahib · Mühasib · Menecer · **Aqronom** · Operator · Baxış. Aqronom owner qərarı 2026-07-07 ilə əlavə olunub («Aqronom ayrıca ROLDUR — login ilə»; prinsip: **"tövsiyə yazır, maliyyə görmür"**). DB-də ayrıca `Permission`/`RolePermission` cədvəli **yoxdur** — rol→icazə matrisi kod səviyyəsində sabitdir (⚡#35, owner 2026-08-10). (**⚡#35 — LINT 2026-09-23 → ✅ bağlandı 2026-09-24 (Dəq 5 = a: MVP-1-də kodda default-lar, Sahib redaktəsi MVP-1-dən sonra, [[code-sessions/OWNER-QERARLAR]] §8):** owner 2026-09-23 ([[code-sessions/OWNER-QERARLAR]] D26②–⑥) default matrisi qəbul edir, amma «sonra hər rolun nəyi görüb nəyi dəyişə biləcəyini Sahib Reyestrdən dəyişə bilməlidir» deyir; dizaynda bu artıq var — Reyestr → «Sistem girişi & Rollar», baza 3 rol + custom rol, modul × görmür/baxır/tam (`claude_design_logic_view/agri FMS.dc.html:6242, 6694-6699, 8680-8710`). Vaxt ✅ MVP-1-dən sonra; dənəlik: modul × 3 səviyyə + kodda aksiya istisnaları → [[texniki-hesabat/_konvensiya]] ⚡#35 status, [[syntheses/lint-2026-09-23-design-view]] §5.)
- **Per-user custom icazə MVP-də yoxdur** — matris redaktə olunmur; İstifadəçilər ekranında yalnız read-only arayış görünüşü var ([[srs/03-modules]] №11 §11.4).
- **API-də audience prefiksi yoxdur:** bütün endpoint-lər `/v1/<resurs>` altındadır; fərqləndirmə URL ilə deyil, RBAC guard-ın rol yoxlaması ilə aparılır.
- **Server-side enforcement MƏCBURİDİR.** ~~Prototipdə matris göstərilirdi, amma tətbiq olunmurdu (fake client-side auth)~~ → **⚡SRS-v3 (prototip 05–08.08):** prototip artıq 3 client qapısı tətbiq edir — view-qapısı, yazı-qapısı («Baxır» modulunda bütün yazılar rədd) və bağ-əhatə (U3); bunlar UX-dır, server təkrarı məcburidir (`claude_design_logic_view/wiki/Backend Handoff.md:362-365`) — real sistemdə hər mutation və hər oxu server tərəfində rol + scope yoxlamasından keçir ([[srs/02-roles-rbac]] başlıq qeydi).
- **Render qaydası:** icazəsiz rola aksiya düyməsi UI-da **render olunmur**; maliyyə maskalanması isə yalnız UI gizlətməsi deyil, **server-side**-dır (endpoint maliyyə sahələrini ümumiyyətlə qaytarmır) — [[srs/03-modules]] qızıl qayda 4.
- İcazəsiz birbaşa URL/endpoint müraciəti → **403 + audit qeydi** ([[srs/03-modules]] №11 başlıq).

**İcazə leqendası (bütün sənəddə eyni):** **O**=oxu · **Y**=yarat · **D**=düzəliş · **L**=ləğv/void · **İ**=ixrac · **—**=girişsiz.

## 4.2 Rollar (6) — ⚡SRS-v2 #2

| Rol | Enum kodu | Təyinat | Maliyyə görünürlüyü |
|---|---|---|---|
| **Sahib** | `OWNER` | Tam səlahiyyət; yeganə istifadəçi idarəçiliyi | Tam (oxu + yazı) |
| **Mühasib** | `ACCOUNTANT` | Maliyyə tam; əməliyyat oxu | Tam (oxu + yazı) |
| **Menecer** | `MANAGER` | Əməliyyat tam (torpaq/əkmə/sahə işi/material); maliyyə oxu | Yalnız oxu (tək istisna: əmək "verildi" təsdiqi) |
| **Aqronom** | ⏳ (enum kodu — A8 spec addımı) | Tövsiyə yazır; nav yalnız **Aqronomluq** (owner 07-07) | **Gizli** ("maliyyə görmür" — owner 07-07) |
| **Operator** | `OPERATOR` | Sahə data girişi (plan/fakt); dar nav (⚡#2) | **Gizli** (server-side masking, §4.5) |
| **Baxış** | `VIEWER` | Yalnız oxu + ixrac | Oxu (maliyyə daxil) |

**Sahib (`OWNER`).** Bütün 11 modulda tam icazə (⚡SRS-v2 #1). **İstifadəçilər & Rollar** artıq ayrıca modul deyil — **Reyestrin tabıdır** (⚡#1) və yalnız Sahibə açıqdır — istifadəçi yaratma/dəvət, rol və bağ-scope təyini, deaktivasiya, kilid-açma, parol-reset linki buradadır (§4.5.2). **Son Sahib qorunması:** Sahibin özünü deaktiv etməsi və ya rolunu endirməsi bloklanır ([[srs/03-modules]] №11 §11.3).

**Mühasib (`ACCOUNTANT`).** **Maliyyə** modulunda (5 alt-tab: Gəlir | Məsrəf | Sərmayə | Kassa & Balanslar | Maya dəyəri — ⚡SRS-v2 #1) tam `O Y D L İ` — kassa sayımı və bağlararası köçürmə daxil, istisnasız ([[srs/03-modules]] №9 §9.7, LINT həlli 2026-07-04). Əməliyyat modullarında (Bağlar & Torpaq, Əkmələr, Sahə işləri, Materiallar) yalnız `O İ`. Reyestrdə ~~**finance tabları** (Müştərilər, Təchizatçılar, Kateqoriyalar) `Y D`; əməliyyat tabları (Sortlar, Materiallar, İşçi kateqoriyaları…) yalnız `O`~~ → **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] D26① b + «silmə bəli»):** bütün tabları görür; **Müştərilər, Təchizatçılar, Torpaq sahibləri, Maliyyə kateqoriyaları və İşçilər** tablarında yaradır/düzəldir/**silir** — hər silmə audit-də (sahə-sahə surəti ilə) görünür; qalan tablar yalnız `O`. Əmək borclarının bağlanması **Verəcəklər** siyahısında hədəfli **"Ödə"** ilə icazəlidir (⚡SRS-v2 #8 — "Əmək təsdiqi" queue yoxdur). Yeni modul xanaları ✅ (owner 2026-07-17): **Aqronomluq — girişsiz (`—`)** · **Texnika `O`** · **Xəbərdarlıqlar `O`**. İstifadəçilər & Rollar tabı — girişsiz.

**Menecer (`MANAGER`).** Əməliyyat modullarında tam `O Y D L İ`. **Maliyyə = yalnız oxu** (owner təsdiqi 2026-07-04, [[srs/02-roles-rbac]] təsdiq 1): Maliyyə modulunun alt-tablarında heç bir yarat/düzəliş/ləğv düyməsi render olunmur. **Tək istisna:** əmək **"veriləcək→verildi"** təsdiqi (kassa çıxışı) Menecer/Sahib/Mühasib üçlüyünə verilib (owner 2026-07-04, [[srs/02-roles-rbac]] qeyd \*\*) — mexanizm ⚡SRS-v2 #8: seçim **Tamamlada** "verildi/veriləcək" olaraq verilir, borclar Verəcəklər-də hədəfli "Ödə" ilə bağlanır (queue yoxdur). **Aqronomluq:** Menecer ("bağ rəhbəri") tövsiyələrin **icra tərəfidir** — «İş qeydinə çevir» prefill / «Görülüb» (Handoff §1a Tövsiyə); tövsiyə **yazmaq** Aqronom/Sahibdədir (Handoff §6 `/agro-tasks`). Kassa sayımı Menecerdə **yoxdur** (Sahib/Mühasib). **Texnika: `O Y` ✅ (owner 2026-07-17)** — kart yaratma/redaktə daxil; D/L (silmə/ləğv) Sahibdə qalır. **Xəbərdarlıqlar: `O` ✅ (owner 2026-07-17).** Reyestrdə bütün tablarda `O Y D` — "Menecer maliyyə=oxu" təsdiqi **Maliyyə moduluna** aiddir, kontragent master-datasına yox; maliyyə tranzaksiya aksiyaları ("Ödəniş ver") isə Menecerdə yenə yoxdur ([[srs/03-modules]] №10 §10.6). **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] D26②–④ default):** Texnika — kart yaradır, düzəldir, baxım qeydi yazır, **silə bilməz**; Aqronomluq — tövsiyələri görür, «İş qeydinə çevir» və «Görülüb» edir, **özü yaza bilməz**; əmək haqqı — Tamamlada «verildi» seçir **və** Verəcəklərdə **yalnız işçi borclarını** «Ödə» ilə bağlaya bilər (başqa kassa çıxışı yox).

**Aqronom (⏳ enum).** ⚡SRS-v2 #2 — owner 2026-07-07 (Decisions): «Aqronom ayrıca ROLDUR (login ilə)»; prinsip: **"tövsiyə yazır, maliyyə görmür."** Prototip davranışı əsasdır: Aqronom girəndə nav yalnız **Aqronomluq** modulunu göstərir (öz iş ekranı — «bağ rəhbəri girəndə aqronomun tələb/tövsiyələrinin icra vəziyyəti» görünür); tövsiyə yazır (text ≥5 hərf, prioritet adi/vacib/təcili) — icra düymələri («İş qeydinə çevir», «Görülüb») Aqronomda **gizlidir**, icra bağ rəhbərindədir (Handoff §1a Tövsiyə + §6 `/agro-tasks`: «yazan aqronom/sahib; icra düymələri aqronomda gizli, R-21 ailəsi»). Digər bütün modullar — girişsiz; maliyyə datası heç bir cavabda qaytarılmır (§4.5.1). ⏳ Rolun tam speci owner qərarına görə «ayrıca dərin araşdırma addımından sonra» verilir (prototip Backlog A8) — enum kodu, scouting/ağac itkisi icazələri, Bağlar/Əkmələr oxu ehtiyacı bu addımda dəqiqləşəcək. **⚡SRS-v3 (owner 2026-09-23 D26⑥ default):** Aqronom **yalnız Aqronomluq**-u görür (ən ucuz variant — pul gizlətmə lazım deyil); owner: sonradan Sahib bunu Reyestrdən dəyişə bilməlidir (məs. Aqronom maliyyəni görsün) — ⚡#35 status. Prototipdə Aqronom sezonları görür, bağlamır (Sezon UI 23.09).

**Operator (`OPERATOR`).** Sahə data girişi rolu: səhər iş planı yaradır + axşam "Tamamla" (fakt). **Nav dardır (⚡SRS-v2 #2 — prototip F2 rol modeli 07-05, R-21):** Operator yalnız **Sahə işləri + Materiallar & Anbar** görür — Dashboard, Bağlar & Torpaq, Əkmələr, Maliyyə, Aqronomluq, Texnika, Reyestr, Xəbərdarlıqlar, Audit **tam gizlidir** (SRS matrisinin Operator `O*`/`O` xanaları supersede olunub). D = **yalnız tamamlama** — gündəlik qeyd dəyişməzdir, keçmiş redaktə yoxdur; **ləğv yalnız Menecer/Sahib**. Tamamlamada haqq addımı Operator üçün **gizlidir** → avto-**"veriləcək"** (R-21/R-26, ⚡#8) — "verildi" (kassa çıxışı) çevirməsi Operatorda yoxdur. Materiallarda yalnız `O`; sərf **yalnız Tamamlada birbaşa anbardan** gedir (⚡SRS-v2 #5 — səhər götür/qaytar dövrəsi ləğv olunub; alış/sayım/yararsız işarələmə = Menecer/Sahib). Heç bir modulda **İ** (ixrac) yoxdur. **⚡SRS-v3 (owner 2026-09-23 D26⑤ default):** Operator **öz bağındakı istənilən gözləyən qeydi** tamamlaya bilər (yalnız özünün yaratdığı ilə məhdud deyil).

**Baxış (`VIEWER`).** Bütün modullarda (İstifadəçilər & Rollar tabı istisna) yalnız oxu + ixrac; heç bir aksiya düyməsi göstərilmir. Maliyyə datasını **görür** (matris sətri 6: `O İ`) — maskalanma Operator və Aqronoma aiddir (⚡#2). Yeni modullarda (Aqronomluq · Texnika · Xəbərdarlıqlar) Baxış xanası **`O`** ✅ (owner 2026-07-17) — maliyyə görünürlüyü bu modullarda da dəyişmir (§4.5.1 masking yalnız Operator/Aqronom).

## 4.3 İcazə matrisi (6 rol × 11 modul) — ⚡SRS-v2 #1/#2

Baza — [[srs/02-roles-rbac]] 5×12 matrisi (✅ təsdiq 2026-07-04); arbitrajdan sonra **6 rol × 11 nav modulu** üzərində yenidən qurulub: Gəlir/Sərmayə/Məsrəf/Kassa sətirlərinin (köhnə 6–9) SRS dəyərləri **dəyişmədən** tək **Maliyyə** sətrində birləşir, İstifadəçilər & Rollar Reyestr tabına düşür (⚡#1), Aqronom sütunu və 3 yeni modul sətri (Aqronomluq · Texnika · Xəbərdarlıqlar) əlavə olunur (⚡#2). Backend RBAC guard-ları bu cədvəli implementasiya edir.

> ⚠️ **Matris-versiya xəbərdarlığı ([[syntheses/demo-vs-srs-2026-07-16]] №2):** rol-matris **3 fərqli versiyada** mövcuddur — SRS 5×12 (approved), demo faktiki davranışı 6×11, demo Reyestr ekranındakı görüntü-matris 5×7. Aşağıdakı cədvəl SRS bazası + prototipin **tarixli** davranış qərarlarının sintezidir; görüntü-matris (5×7) mənbə sayılmır. Yekun 6×11 matris owner review-da SRS v2-yə təsdiqlənməlidir.

**Leqenda əlavəsi:** ⏳ = mənbəsiz xana (nə SRS, nə tarixli prototip qərarı təyin edir — owner).

| # | Modul | Sahib | Mühasib | Menecer | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|---|
| 1 | Dashboard | O İ | O İ | O İ | — | — ⚡ | O İ |
| 2 | Bağlar & Torpaq | O Y D L İ | O İ | O Y D L İ | — | — ⚡ | O İ |
| 3 | Əkmələr & Mövsümlər | O Y D L İ | O İ | O Y D L İ | — | — ⚡ | O İ |
| 4 | Sahə işləri (Jurnal + Davamiyyət tabeli) | O Y D L İ | O İ | O Y D L İ | — | O Y D\*\* | O İ |
| 5 | Materiallar & Anbar (sayım + transfer) | O Y D L İ | O İ | O Y D L İ | — | O\*\*\* | O İ |
| 6 | Maliyyə (7 alt-tab — ⚡SRS-v3)† | O Y D L İ | O Y D L İ | O | — | — | O İ |
| 7 | Aqronomluq†† | O Y D L İ | — | O + icra | O Y (icra gizli) | — | O |
| 8 | Texnika††† | O Y D L İ | O | O Y D (silmə yox — ⚡SRS-v3 D26② 09-23) | — | — | O |
| 9 | Reyestr (13 tab)†††† | O Y D L İ | O (party/kateqoriya/İşçilər tabları Y D + sil — ⚡SRS-v3 D26① 09-23) | O Y D | — | — ⚡ (ekran yox; **form oxuları O, pul sahələrisiz** — ✅ LINT 2026-09-26, 3.10 ²) | O İ |
| 10 | Xəbərdarlıqlar††† | O | O | O | — | — | O |
| 11 | Audit jurnalı | O İ | O İ | O İ | — | — | O İ |

**Matris qeydləri:**

- **Audit** append-only-dir, sistem yazır → heç bir rol Y/D/L edə bilməz (yalnız O İ). Dashboard, Audit və Xəbərdarlıqlar = read-only ekranlar (Xəbərdarlıqlar siqnalları derived-dir — saxlanmır, heç kim yaratmır/silmir, ⚡#25).
- **⚡ Operator dar nav (⚡SRS-v2 #2):** SRS-də Operator xanaları Dashboard `O*`, Bağlar `O`, Əkmələr `O`, Reyestr `O` idi — prototipdə (F2 rol modeli 07-05; R-21) bu modullar Operatordan **tam gizlidir** → `—`. SRS-in `*` (Dashboard masking) qeydi bununla əhatə olunur: modul özü görünmür.
- **Aqronom sütunu (⚡SRS-v2 #2):** prototip davranışı əsasdır — nav yalnız Aqronomluq; bütün digər sətirlər `—` (Decisions 07-07 «öz tabı» + demo nav davranışı). Tam spec ⏳ A8.
- **\*\*** Operator Sahə işləri: səhər plan yaradır + axşam "Tamamla" (D = yalnız tamamlama; gündəlik qeyd **dəyişməzdir**, keçmiş redaktə yox; **ləğv yalnız Menecer/Sahib**). Tamamlada **"verildi/veriləcək" seçimi VAR** (⚡SRS-v2 #8) — Menecer/Sahib/Mühasibdə görünür, Operator üçün **gizli** → avto-"veriləcək" (R-21/R-26; owner 2026-07-04 üçlük təsdiqi qüvvədədir).
- **\*\*\*** Operator Materiallar: yalnız O; sərf **yalnız Tamamlada birbaşa anbardan** (⚡SRS-v2 #5 — götür/qaytar dövrəsi ləğv; alış/sayım/yararsız işarələmə = Menecer/Sahib).
- **†** Maliyyə: ~~5 alt-tab~~ **7 alt-tab** (Gəlir | Məsrəf | Sərmayə | Kassa & Balanslar | Maya dəyəri | Saxlama lotları | Ziyan — ⚡SRS-v3, prototip `agri FMS.dc.html:14079`) eyni sətir icazəsini daşıyır — SRS-in 4 ayrı sətri (dəyərləri üst-üstə düşürdü) birləşdirilib (⚡#1). "Maya dəyəri" alt-tabı bütünlüklə derived/read-only-dir (⚡#18); ~~per-bağ **sezon başlanğıcı** təyini aksiyasının rolu ⏳ (mənbə yazmır)~~ → **⚡SRS-v3 (prototip 23.09, Handoff R-07a):** sezon `(bağ, məhsul)` — bağlama/yenidən açma **yalnız Sahib** (yenidən açma səbəb + audit); eyni cür Sahib-only: saxlama lotunun yekunlaşdırılması (R-42), dövr kilidi (R-52), keçmiş günün davamiyyət təsdiqi. **OQ2 §49 Y9 (design-sync T-7.1, DD:91 ②):** göndərmənin (satışın) bağlanması / yenidən açılması da Sahib-only — kodda `FinanceSubject.SHIPMENTS` (S: O + Y; qalan rollar boş); kart Maliyyə O, xatırlatma günü Maliyyə Y (Sahib, Mühasib — owner sualı W7-1).
- **††** Aqronomluq: tövsiyə **yazan** = Aqronom/Sahib; **icra** («İş qeydinə çevir», «Görülüb») = bağ rəhbəri (Menecer/Sahib) — icra düymələri Aqronomda gizli (Handoff §1a Tövsiyə, §6 `/agro-tasks`). Tövsiyədə D/L semantikası mənbədə yoxdur (status açıq/görülüb) ⏳. Mühasib `—` (girişsiz) və Baxış `O` xanaları ✅ owner 2026-07-17.
- **†††** Texnika (A7) və Xəbərdarlıqlar (⚡#25): Sahib sətri rol tərifindən ("tam səlahiyyət"); qalan xanalar ✅ owner 2026-07-17 — **Texnika: Mühasib `O` · Menecer `O Y` (kart yaratma/redaktə daxil; D/L Sahibdə qalır) → **⚡SRS-v3 (owner 2026-09-23 D26② a): Menecer kart yaradır, düzəldir, baxım qeydi yazır, SİLƏ BİLMƏZ** · Baxış `O`; Xəbərdarlıqlar: Mühasib `O` · Menecer `O` · Baxış `O`** (hər üçü onsuz da read-only ekrandır). Operator/Aqronom `—` dar nav-dan gəlir (⚡#2). Xəbərdarlıqların maliyyə-mənşəli siqnallarının Operator/Aqronom süzgəci üçün §4.5.1 / ⏳#24.
- **††††** Reyestr 13 tab (İstifadəçilər & Rollar — prototipdə «Sistem girişi & Rollar» — yalnız Sahib, köhnə sətir 11-in tab-varisi). Mühasib: ~~finance tabları (Müştərilər, Təchizatçılar, Kateqoriyalar) Y/D; operational tablar (Sortlar, Materiallar, İşçi kat.) yalnız O~~ → **⚡SRS-v3 D26① (owner 2026-09-23):** Müştərilər, Təchizatçılar, Torpaq sahibləri, Maliyyə kateqoriyaları, **İşçilər** — Y D + sil (audit-də görünür); qalan tablar O. **⚡SRS-v3 B5 (owner 2026-09-23):** reyestrlər **bağ-bağ** — yeni bağ yalnız sistemin statik datası ilə başlayır; icazə matrisi bağ-scope ilə birləşir (§4.4).
- **Davamiyyət tabeli** (R-32, ⚡#15) Sahə işləri modulunun alt-görünüşüdür — hesabat qatı; ayrıca rol-icazə mənbədə yoxdur → modul sətrinin icazələri ilə ⏳.
  **✅ LINT 2026-09-26 — kodda ayrıca subyektlər** (`rbac-matrix.ts`, [[code-sessions/PLAN-field-work]] F-w):
  | Subyekt | Sahib | Mühasib | Menecer | Aqronom | Operator | Baxış |
  |---|---|---|---|---|---|---|
  | Tabel (`field-work:attendance`, 3 kart) | O | O | O | — | — ⏳ | — ⏳ |
  | N2 gündəlik qeyd (`field-work:attendance-days`) | O Y D | O | O Y D | — | O Y D | — ⏳ |
  | N2 təsdiqi (`field-work:attendance-approval`) | O + təsdiq | — | — | — | — | — |
  | PHI «Partiya həll edildi» (`field-work:phi-resolution`, OQ2 §49 Z-11, P:15306) | O + həll/geri al | — | — | — | — | — |
  ⏳ = `RBAC_PENDING` (mənbəsiz; owner) — kod fail-closed.
  **✅ 2026-09-26 (accounts):** `finance:wage-payments` (haqq borcunun ödənişi) — Sahib, Mühasib, **Menecer** O + Y (3.09 S:57, [[code-sessions/OWNER-QERARLAR]] §24 Q4 a); Aqronom, Operator (R-21), Baxış —. Ödənişin ləğvi Maliyyə sətrinin «L»-idir (Sahib, Mühasib).
  **✅ 2026-11-17 (W8-26, owner [[code-sessions/OWNER-QERARLAR-2]] §52):** `finance:salary-amounts` (işçi kartında aylıq **maaş məbləğinin dəyişdirilməsi**) — Sahib, Mühasib O + D; **Menecer —** (default; Reyestr İşçilər tabının `O Y D`-si bu sahəni açmır — gözləyən aylar kartın indiki maaşı ilə sayılır); Aqronom, Operator, Baxış —. Ayrıca xanadır: Sahib sonradan Menecerə aça bilər (matrisdə bir xana, kod dəyişmir). Rədd 403 `3.10.5-pending-salary` (heç nə adlanmır; dəyişməyən geri göndəriləndə dəyişiklik deyil). Yeni işçinin maaşı (yaratma, idxal) bu xanaya düşmür — Reyestrin Y xanasıdır (§4.2 Menecer). Sürücünün gün/saat tarifi maaş sayılmır, Menecerdə qalır — ⏳ W8-52.
- **Anbarlararası transfer** (R-34, ⚡#3) aksiyasının rol təyini mənbəsizdir ⏳ — R-34 yalnız `isteyen`/`veren` şəxs sahələrini məcburi edir; Intake/sayım paraleli (Menecer/Sahib) təklifdir, owner təsdiqi lazımdır.

**2026-07-04 LINT rekonsiliasiyası ilə sabitlənmiş rol dəqiqləşdirmələri** ([[srs/03-modules]] №9 §9.7):

- **Bağlararası pul köçürməsi = Sahib/Mühasib** (§02 matrisi üstün; §06 §14 uyğunlaşdırıldı).
- **Kassa sayımı = Sahib/Mühasib** (Menecer maliyyə=oxu; fiziki sayımı sahədə Menecer apara bilər, QEYDİ maliyyə rolu yazır).
- **Əmək "verildi" təsdiqi = Menecer/Sahib/Mühasib** — Menecerin maliyyə-oxu qaydasından yeganə istisna. **Mexanizm supersede olunub (⚡SRS-v2 #8):** "Əmək təsdiqi" queue **YOXDUR** — seçim Tamamlada "verildi/veriləcək" olaraq verilir (Operator üçün gizli → avto-"veriləcək"), yaranmış borclar **Verəcəklər** siyahısında hədəfli **"Ödə"** ilə bağlanır; SRS §9.6 queue istinadı köhnəlib.

### 4.3.1 Modul-daxili aksiya cədvəlləri (matrisin törəməsi)

Ekran müqavilələri ([[srs/03-modules]]) matrisi aksiya səviyyəsinə açır. Ziddiyyət halında matris üstündür.

**Sahə işləri (№4 §4.7):**

| Aksiya | Sahib | Mühasib | Menecer | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| Yeni iş qeydi / Tamamla | ✓ | — | ✓ | — | ✓ | — |
| Ləğv | ✓ | — | ✓ | — | — (düymə gizli) | — |
| "Verildi" səlahiyyəti (⚡#8) | ✓ | ✓\* | ✓ | — | — (gizli → avto-"veriləcək") | — |
| İxrac | ✓ | ✓ | ✓ | — | — | ✓ |

\* Mühasibdə Tamamla aksiyası yoxdur — "verildi" səlahiyyətini praktikada **Verəcəklər "Ödə"** yolu ilə icra edir (⚡#8).

Keçmiş qeydin redaktəsi **heç bir rolda yoxdur** (dəyişməzlik — [[srs/05-field-work]] §1).

**Materiallar & Anbar (№5 §5.5):**

| Aksiya | Sahib | Mühasib | Menecer | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| Baxış / expand / filtr | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| İxrac | ✓ | ✓ | ✓ | — | — | ✓ |
| Intake / yararsız / sayım / ləğv | ✓ | — | ✓ | — | — | — |
| Anbarlararası transfer (R-34, ⚡#3) | ⏳ | ⏳ | ⏳ | — | — | — |

Transfer aksiyasının rol təyini mənbəsizdir ⏳ (R-34 yalnız şəxs sahələrini məcburi edir) — matris qeydinə bax.

**Reyestr (№10 §10.6) — 13 tab (⚡#1; İstifadəçilər & Rollar tabı yalnız Sahib):**

| Rol | Maliyyə tabları (Müştəri/Təchizatçı/Torpaq sahibi\*/Kateqoriya) | Əməliyyat tabları | Tənzimləmələr |
|---|---|---|---|
| Sahib | O Y D L İ | O Y D L İ | D |
| Mühasib | O Y D + sil (⚡SRS-v3 D26①, 09-23; audit surəti) | O; **İşçilər** tabı O Y D + sil (D26①) | — (O) |
| Menecer | O Y D | O Y D | D |
| Aqronom | — | — | — |
| Operator | — (modul navda gizli — ⚡SRS-v2 #2; SRS-in `O` xanası supersede) | — | — |
| Baxış | O İ | O İ | O |

\* "Torpaq sahibləri" tabı: prototipin 13-tab dəstində **yoxdur** (delta №27: +İşçilər, +Əməliyyatlar, +İstifadəçilər&Rollar; −Torpaq sahibləri), amma **torpaq sahibi = party FK** SRS tərəfi kimi qalır (arbitraj qaydası 3, delta №28 — sərbəst mətn qadağan) → tabın taleyi/yeri ⏳ owner. Mühasibin bu tabda Y D-si §02 Mühasib-Reyestr qeydinin təbii genişlənməsidir.

**Backend map qeydi:** matris **11 nav modulu** üzərində təyin olunub; backend-in **15 Nest modulu** (`auth` · `users` · `land` · `tenure` · `plantings` · `field-work` · `materials` · `finance` · `accounts` · `registry` · `agronomy` · `machinery` · `alerts` · `dashboard` · `audit` — [[texniki-hesabat/_konvensiya]] §3) ilə adbaad birəbir deyil. Hər endpoint RBAC guard-da aid olduğu matris sətrinə map olunur (məs. `finance` + `accounts` → sətir 6 "Maliyyə" — alt-tab kəsiyi ilə; `agronomy` → sətir 7 "Aqronomluq"; `machinery` → sətir 8 "Texnika"; `alerts` → sətir 10 "Xəbərdarlıqlar"); map hər modulun öz bölməsində göstərilir → [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]].

## 4.4 Scope modeli

Data görünürlüyü **üç qatlı**dır ([[decisions/0008-multi-tenancy-org-scoping]] KİLİDLİ; [[srs/10-persistence-api]] §3):

| Qat | Sərhəd | Mexanizm | Xarakter |
|---|---|---|---|
| 1 | **Org (tenant)** | `org_id` **yalnız JWT claim-dən**; tenancy choke-point (⚡SRS-v3: sorğu-başına transaction + `SET LOCAL app.current_org` — [[decisions/0014-tenant-context-propagation]]) + **RLS** ([[decisions/0012-rls-faz0]]); base-repository avtomatik `WHERE org_id`; kənara çıxış yalnız explicit `.unsafeAllOrgs()` | Təhlükəsizlik sərhədi |
| 2 | **Bağ-scope** | User-ə təyin olunmuş əhatə — "**Bütün bağlar**" və ya konkret bağ(lar); org filtrindən sonra **server-side ikinci filtr** | Təhlükəsizlik sərhədi (authorization) |
| 3 | **`activeFarmId`** | Client-supplied UX filtri — scope daxilində görünüşü daraldır (bağ-switcher) | **Security sərhədi DEYİL** |

Qaydalar:

- **Rol = NƏYİ, scope = HANSI bağı** — iki müstəqil ox, hər ikisi server-side enforce olunur ([[srs/02-roles-rbac]] Scope).
- Scope təyini yalnız İstifadəçilər & Rollar ekranındadır (yalnız Sahib); "Bütün bağlar" toggle **və ya** multi-select bağ siyahısı — siyahı konfiqurasiya lüğətindən gəlir, hardcode yox.
- Scope-dan kənar resursa müraciət → **`FORBIDDEN_SCOPE`** error kodu (HTTP 403), standart xəta zərfi ilə: `{error:{code:"FORBIDDEN_SCOPE", message, details, request_id}}` ([[srs/10-persistence-api]] §4). İcazəsiz modula birbaşa URL → 403 + **audit qeydi**.
- **Validasiya sinfi:** hər endpoint-in yoxlama zənciri `permission (RBAC §02) + org/bağ scope` sinfini ehtiva edir ([[srs/10-persistence-api]] §4) — scope yoxlaması ayrı-ayrı controller-lərdə deyil, vahid guard qatındadır.
- **Audit scope filtri:** istifadəçi Audit jurnalında yalnız öz bağ-scope-undakı qeydləri görür; **org-kassa** hadisələri yalnız "Bütün bağlar" scope-lu istifadəçilərə görünür ([[srs/03-modules]] №12 §12.3).
- Rol/scope dəyişikliyi **dərhal qüvvəyə minir**; ~~aktiv sessiyaya təsiri ⏳ (registr #2)~~ → **⚡SRS-v3 (owner 2026-08-17/18):** principal (rol · aktiv · bağ-scope) **hər sorğuda DB-dən** oxunur → dəyişiklik növbəti sorğuda qüvvəyə minir ([[decisions/0015-authorization-principal-per-request]]). Siyahı endpoint-lərində bağ-scope filtri repository qatında məcburi (D27, owner 2026-09-23 §6).
- **Standing test:** 2-org parametrik integration test — org A ↔ org B heç bir sətri oxuya/yaza bilməz, hesabat view-ları daxil (ADR-0008).
- ~~RLS **deferred**, seam hazırdır~~ → **⚡SRS-v3: RLS Faz 0-dan məcburi** ([[decisions/0012-rls-faz0]], owner 2026-08-11) — non-superuser DB rolu, `SET LOCAL app.current_org` → [[texniki-hesabat/02-texniki-memarliq]].

## 4.5 Maliyyə-masking (Operator + Aqronom) və istifadəçi idarəçiliyi

### 4.5.1 Field-level masking (Operator + Aqronom — ⚡SRS-v2 #2)

**Prinsip:** Operator (və ⚡#2 ilə **Aqronom** — "maliyyə görmür", owner 07-07) üçün maliyyə datası **gizlidir** və maskalanma **server-side**-dır — endpoint maliyyə sahələrini cavabda ümumiyyətlə qaytarmır; UI-da boş placeholder da göstərilmir, bölmələr render olunmur ([[srs/02-roles-rbac]] qeyd \*, [[srs/03-modules]] №1 §1.4).

**Masking əhatəsi (arbitrajdan sonra):**

- **Nav-səviyyə gizlətmə əsas mexanizm oldu (⚡SRS-v2 #2):** Operatorun dar nav-ında Dashboard, Bağlar & Torpaq, Əkmələr, Maliyyə, Aqronomluq, Texnika, Reyestr, Xəbərdarlıqlar və Audit ümumiyyətlə yoxdur; Aqronom yalnız Aqronomluq görür. SRS-in "Operator Dashboard-da maliyyə tiles gizli" qeydi (✅ owner 2026-07-04) bununla əhatə olunur — Dashboard özü görünmür.
- **Maliyyə modulu (7 alt-tab — ⚡#1 + ⚡SRS-v3):** Operator/Aqronom naviqasiyasında **görünmür** (matris `—`); köhnə "4 maliyyə modulu görünmür" ifadəsi tək Maliyyə sətrinə yığılıb — masking şamil dairəsi dəyişmir.
- **Xəbərdarlıqlar maliyyə siqnalları — ⏳ #24:** Xəbərdarlıqlar modulu Operator/Aqronomdan navda gizlidir; lakin header **bell** (⚡#41 global shell) və gələcək rol-açılışı halında maliyyə-mənşəli siqnallar (gecikmiş borc, maya-natamam, satış>yığım) bu rollara **göndərilməməlidir** — server-side siqnal süzgəci ⏳ #24 vahid qaydasına daxil edilir (mənbə rol kəsiyini yazmır).
- **Audit jurnalı:** girişsiz (maliyyə hadisələri diff-lərdə göründüyü üçün Operator/Aqronom jurnala buraxılmır).
- **Sahə işləri daxilində qalan yeganə maliyyə-təması:** Tamamlada haqq addımı Operator üçün gizli → avto-"veriləcək" (⚡#8, R-21/R-26).
- **Sahə işləri jurnalı — haqq rəqəmləri (owner 2026-09-30, [[code-sessions/OWNER-QERARLAR]] §16 Q2 = b):** Operator jurnalda və planda `wageTotal`, işçi `rate`, sətir `wageShare`-i **görür** (briqadir haqqı bilir). Gizli qalır: material `value`-su (anbar qaydası §14 M-p), işçi `salary`-si. ~~kateqoriya `rate/rateFemale`~~ — **owner 2026-10-01 ([[code-sessions/OWNER-QERARLAR-2]] §31, review A-5): Q2 = b qalib** — sətrin `rate`-i kateqoriyanın tarifidir, ona görə Operator onu görür; kateqoriya kartının özü (reyestr) Operatora açılmır. Operator tarifi **dəyişə bilməz** (422 `3.6.4-rate`).

**Dolayı sızma yolları — ⏳ registr #24 (yenidən qiymətləndirildi 2026-07-16).** Dar nav (⚡#2) SRS-in qeyd etdiyi iki sızma yolunu **mövzusuzlaşdırır** — lease maliyyə sahələri (Bağlar & Torpaq lease card, [[srs/03-modules]] №2 §2.8) və Reyestr party balans sütunları ([[srs/03-modules]] №10 §10.2) artıq Operatorun görmədiyi modullardadır; bu ekranlar hər hansı rola sonradan açılarsa "balans xülasəsi server-side göndərilmir" müdafiə mövqeyi qüvvədə qalır. Qalan açıq yollar (#24 vahid qaydası altında):

- **Sahə işləri jurnalındakı əmək məbləği sütunları** — Operator modula O Y D icazəlidir və wage rəqəmlərini görür; #24 əhatəsinə düşüb-düşməməsi ⏳ owner (SRS adbaad sadalamır);
- **Yeni modulların maliyyə kəsişmələri** — Texnika kartındakı alış qiyməti/amortizasiya dəyərləri və Xəbərdarlıqların maliyyə siqnalları: rol-açılışı halında #24 qaydasına daxil edilməlidir ⏳.

### 4.5.2 İstifadəçi yaratma / dəvət axını

Yeganə yer: **İstifadəçilər & Rollar** — Reyestrin tabı (⚡SRS-v2 #1), yalnız **Sahib** ([[srs/03-modules]] №11). Axın:

1. Sahib **"İstifadəçi dəvət et"** formasını doldurur: **Ad · E-poçt · Rol** (6-dan biri — ⚡#2; təyinatlar §4.2 cədvəlindən tooltip ilə) · **Bağ əhatəsi** ("Bütün bağlar" toggle və ya multi-select). Validasiya: e-poçt ~~org daxilində~~ **qlobal** unikaldır — `UNIQUE(lower(email))` (LINT-4, [[texniki-hesabat/03-modullar/3.02-users]]); rol seçilmədən submit deaktivdir.
2. Sistem e-poçt ünvanına **dəvət linki** göndərir. ~~⏳ Linkin etibarlılıq müddəti və təkrar-göndərmə intervalı — registr #2 (owner)~~ → **⚡SRS-v3 (owner 2026-09-23 C1b, P7):** dəvət linki **72 saat**; yeni link göndərilənda və ya bir link istifadə olunanda istifadəçinin qalan linkləri ləğv olunur; link vəziyyəti backend enum-udur.
3. İstifadəçi linklə daxil olur, **ilk girişdə parol təyin edir** — min 8 simvol (✅ owner 2026-09-23 C1a), ~~≥1 hərf + ≥1 rəqəm~~ (⚡SRS-v3: hərf/rəqəm məcburiyyəti götürülür — owner 2026-09-23 §6 bənd 2 «nə istəyir qoysun»; sızmış-parol siyahısı yoxlaması da əlavə olunmur — ✅ Dəq 3 (2026-09-24): hərf/rəqəm məcburiyyəti yoxdur, sızmış parol siyahısı yoxdur, min 8); bcrypt hash ([[srs/02-roles-rbac]] Təhlükəsizlik siyasəti).
4. Hesab aktivdir; rol + scope təyinatı qüvvədədir. ~~⏳ Dəvətin qəbul statusunun izlənməsi SRS-də yoxdur — owner~~ → **⚡SRS-v3 (owner 2026-09-23 D29):** istifadəçi statusu 4 dəyərdir — aktiv · deaktiv · kilidli · **dəvət gözləyir**.

İstifadəçi həyat dövrü qaydaları:

- **Parol reset:** Sahib [Reset linki göndər] aksiyası ilə e-poçt axını başladır; Sahib parolu **görə və ya təyin edə bilməz** — yalnız link.
- **Deaktiv / Aktiv:** deaktiv istifadəçi login edə bilmir; tarixi qeydləri (actor kimi) **dəyişməz qalır**. Fiziki **silmə YOXDUR** — audit bütövlüyü.
- **Son Sahib qorunması:** Sahibin özünü deaktiv/rol-endirməsi bloklanır.
- **Failed-login lockout: 5 uğursuz cəhd → 15 dəq müvəqqəti kilid** (✅ owner). Kilidli istifadəçi siyahıda "kilidli" statusu + geri-sayımla görünür; Sahib üçün [Kilidi aç] aksiyası var. Opsional e-poçt xəbərdarlığı.
- **Session siyasəti — ⚡SRS-v3 ✅ (owner 2026-09-23 C1b, F2):** access token **1 saat** (logout-dan sonra ≤1 saat işləməsi qəbul edilmiş risk — F2 c) · sessiya/refresh **3 gün, mütləq** · «məni xatırla» **30 gün, mütləq** · idle **8 saat** · reset linki 1 saat · dəvət 72 saat. UI bu dəyərləri konfiqurasiyadan oxuyur, hardcode yox.
- **Auth endpoint throttle** (`login`, `refresh`, parol-reset — IP-əsaslı): architect təklifi, ⏳ registr #2/#31 → [[texniki-hesabat/05-tehlukesizlik-uygunluq]].
- Hər rol/scope/status dəyişikliyi **Audit jurnalına** yazılır; aktor yalnız JWT-dən gəlir, üstündən yazıla bilməz.

### ⚡ / ⏳ Bu bölmədə supersession və açıq maddələr

**⚡SRS-v2 (owner review-da SRS/ADR-lərə işlənəcək — [[texniki-hesabat/_konvensiya]] §2):**

- **⚡#2** — rol dəsti 5→6 (**Aqronom**: "tövsiyə yazır, maliyyə görmür", owner 07-07) + Operator dar nav (Dashboard/Bağlar/Əkmələr/Reyestr və s. `—`); matris 6×11.
- **⚡#1** — modul dəsti 11; Gəlir/Sərmayə/Məsrəf/Kassa → tək **Maliyyə** sətri (5 alt-tab); İstifadəçilər & Rollar → Reyestr tabı; +Aqronomluq/Texnika/Xəbərdarlıqlar sətirləri.
- **⚡#8** — "Əmək təsdiqi" queue ləğv; Tamamlada "verildi/veriləcək" seçimi (Operatorda gizli → avto-"veriləcək") + Verəcəklər-də hədəfli "Ödə".
- **⚡#5** — Operator material təması: sərf yalnız Tamamlada birbaşa anbardan (götür/qaytar dövrəsi ləğv).

**⏳ (owner qərarı gözləyir; registr → [[srs/00-index]] / [[syntheses/demo-vs-srs-2026-07-16]]):**

- **#24** — masking vahid qaydası: Sahə işləri jurnalındakı əmək məbləği sütunları; **yeni modulların maliyyə kəsişmələri** (Xəbərdarlıqlar maliyyə siqnalları, Texnika dəyər sahələri); dar nav-la mövzusuzlaşan lease/Reyestr yollarının şərti-müdafiə qeydi.
- ~~**#2**~~ **✅ əsasən bağlandı (owner 2026-09-23 C1a/C1b/F2/P7 — §4.5.2):** — session/refresh/idle dəqiq dəyərləri; dəvət linkinin etibarlılıq müddəti və təkrar-göndərmə intervalı; rol/scope dəyişikliyinin aktiv sessiyaya təsiri; bloklanmış-cəhd audit siyahısının dəqiqləşməsi; auth rate-limiting (#31 paketi ilə birgə).
- **Aqronom tam speci** — prototip Backlog A8 «dərin araşdırma» addımı: enum kodu, scouting/ağac itkisi icazələri, Bağlar/Əkmələr oxu ehtiyacı.
- **Yeni-modul matris xanaları ✅ (owner 2026-07-17)** — Mühasib/Menecer/Baxış × Aqronomluq/Texnika/Xəbərdarlıqlar dolduruldu (§4.3): Aqronomluq → Mühasib `—`, Baxış `O`; Texnika → Mühasib `O`, Menecer `O Y` (kart yaratma/redaktə daxil; D/L Sahibdə qalır), Baxış `O`; Xəbərdarlıqlar → Mühasib `O`, Menecer `O`, Baxış `O`.
- **Mənbəsiz aksiya təyinləri ⏳** — anbarlararası transfer (R-34) və "Maya dəyəri" sezon-başlanğıcı aksiyalarının rol təyini; Davamiyyət tabelinin ayrıca icazəsi.
- **Matris-versiya rekonsiliasiyası** — SRS 5×12 / demo davranışı 6×11 / demo görüntü-matrisi 5×7 → yekun 6×11 owner təsdiqi (delta №2).
- **Reyestr "Torpaq sahibləri" tabı** — prototipin 13-tab dəstində yoxdur (delta №27), torpaq sahibi = party FK SRS qalır (№28) → tabın taleyi owner.
- ~~**Dəvət statusu**~~ ✅ D29 (owner 2026-09-23 — «dəvət gözləyir» statusu) — dəvətin qəbul vəziyyətinin izlənməsi SRS-də təyin olunmayıb (owner).

> Refit v2 (arbitraj): dəyişən maddələr: rol dəsti 5→6 (⚡#2 — Aqronom rolu, enum ⏳, prototip davranışı əsas); icazə matrisi 5×12→6×11 (⚡#1/#2 — Maliyyə birləşməsi, İstifadəçilər&Rollar→Reyestr tabı, +Aqronomluq/Texnika/Xəbərdarlıqlar sətirləri, mənbəsiz xanalar ⏳); Operator dar nav — Dashboard/Bağlar/Əkmələr/Reyestr/Audit `—` (⚡#2, SRS `O*`/`O` xanaları supersede); "Əmək təsdiqi" queue → Tamamlada seçim + Verəcəklər "Ödə" (⚡#8); Operator material axını A3 (⚡#5); masking Aqronoma genişləndi + Xəbərdarlıqlar/Texnika maliyyə kəsişmələri ⏳#24; 3-matris-versiya xəbərdarlığı əlavə olundu (delta №2); backend map 12→15 Nest modulu; Torpaq sahibləri tab qeydi delta №27/№28 ilə yeniləndi. Dəyişməyənlər: scope modeli §4.4 (ADR-0008 KİLİDLİ), Mühasib/Menecer/Baxış SRS icazələri (əməliyyat/maliyyə xanaları), lockout 5/15, parol siyasəti, istifadəçi həyat dövrü §4.5.2 (dəvət/reset/deaktiv/son-Sahib qorunması), FORBIDDEN_SCOPE davranışı. Köhnə "konvensiya Aqronom ziddiyyəti" qeydi bu bölmədə yox idi — təmizləməyə ehtiyac qalmadı (6 rol artıq kanondur).

> Refit (2026-07-17): **3 default qərarı tətbiq olundu (2026-07-17)** — Q-C: yeni-modul matris xanaları ✅ dolduruldu (§4.2 Mühasib/Menecer/Baxış paraqrafları, §4.3 sətir 7/8/10, ††/††† qeydləri, açıq-maddələr siyahısı): Aqronomluq → Mühasib `—` / Baxış `O`; Texnika → Mühasib `O` / Menecer `O Y` (kart yaratma/redaktə daxil; D/L Sahibdə) / Baxış `O`; Xəbərdarlıqlar → Mühasib/Menecer/Baxış `O`. Baxış üçün maliyyə görünürlüyü dəyişmir (masking yalnız Operator/Aqronom). Aqronom sütunu, enum kodu və A8 dərin-spec ⏳ qalır.

> **⚡SRS-v3 (LINT 2026-09-23):** tətbiq olunanlar — owner cavabları 2026-09-23 ([[code-sessions/OWNER-QERARLAR]]): D26① (Mühasib Reyestr hüquqları), D26②–⑥ default-lar (Menecer/Texnika · Menecer/Aqronomluq · Menecer/işçi borcları · Operator/gözləyən qeydlər · Aqronom yalnız Aqronomluq), C1a/C1b/F2/P7 (parol və sessiya dəyərləri, dəvət 72 saat), D29 (4 status), B5 (bağ-bağ reyestr); ADR-0012/0014/0015 (RLS, tenant konteksti, hər sorğuda principal); prototip: Maliyyə 7 alt-tab, 3 client RBAC qapısı, Sahib-only aksiyalar (sezon, lot, dövr kilidi, retro davamiyyət). **Açıq:** ⚡#35 — rolların Sahib tərəfindən konfiqurasiyası (dizayn: modul × 3 səviyyə + custom rol) vs kod-sabit `O Y D L İ` matrisi → [[syntheses/lint-2026-09-23-design-view]] §3 və §5.
