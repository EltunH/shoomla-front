---
title: "Prototip wiki (Backend Handoff) → Texniki Hesabat — Delta Analizi 2026-07-16 → 2026-08-10"
type: synthesis
status: draft
created: 2026-08-10
updated: 2026-08-10
tags: [synthesis, delta, backend-handoff, texniki-hesabat, spec-gap, owner-review]
---

# Wiki ⇄ Handoff Delta — 16.07-dən 10.08-ə qədər

**Müqayisə bazası:**

- **A tərəf (yeni):** `/home/patriot/Documents/Obsidian/agri/claude_design_logic_view/uploads/Master prompta əsasən prototip/wiki/` — `Backend Handoff.md` (updated **2026-08-10**), `log.md`, `Decisions.md`, `Backlog.md`, `Regression Checklist.md`, `modules/`, `concepts/`.
- **B tərəf (köhnə):** `/home/patriot/Documents/Obsidian/agri/texniki-hesabat/` — bütün fayllar `updated: 2026-07-16` və ya `2026-07-17`; arbitraj çərçivəsi açıq şəkildə **05–15.07 prototip qərarlarını** əhatə edir (`_konvensiya.md:16`).

> **Kəsim xətti (sübutlu):** `texniki-hesabat/_konvensiya.md:16` — «SRS 04.07-də dondurulub; prototip **05–15.07** arası ~40 tarixli owner qərarı ilə irəlidədir». Yəni hesabat **16.07 axşamından sonrakı heç bir prototip işini** (S1 xırda paket → S2 → S2b/c/d → S3 → S4 → S5 → Reyestr 2.0 → U1–U3 → №16 → D-23 → D-12) mənbə kimi görmür. `07-layihe-teqvimi.md` mtime 17.07-dir, amma məzmun yalnız 17.07 **owner sual cavablarını** (⚡#7, №26, №30, ⚡#9, ⚡#31) daşıyır — yeni prototip funksiyalarını yox.

---

## 1. R-NN backend tələb registri — 16.07-dən sonra yaradılan / dəyişən

### 1.1 YENİ qaydalar (16.07-dən sonra doğulub)

| № | Ad | Mahiyyəti | Mənbə sətir |
|---|---|---|---|
| **R-37** | Beh — nisyədə avans | Satış VƏ alış nisyəsində opsional «Beh»: qeyd TAM məbləğlə borc yazılır, beh isə **AVTO HƏDƏFLİ ÖD** kimi (satışda `dir=in · recId=satış`; alışda `dir=out · recId='mat:…'`) dərhal kassaya işləyir → qeyd «qismən ödənilib». Validasiya: `0 < beh < məbləğ` (≥ → 422 «nağd seçin»), alışda beh ≤ kassa qalığı (R-01), beh > 0 → «Qəbul edən»/«Ödəyən» MƏCBURİ. Ləğv zənciri: əvvəl ÖD, sonra qeyd. | `wiki/Backend Handoff.md:230` (icra 2026-07-17, S2c); `wiki/log.md:318` |
| **R-38** | İşçi ödəniş qrafiki | İşçi/briqada borclarına `due` **qeyd-qeyd YAZILMIR** — konfiqdən TÖRƏYİR: dövr (həftəlik / 2 həftəlik / aylıq) + gün (default Cümə); due = qeyd tarixindən sonrakı ilk qrafik günü. Tərəf-səviyyəli override `cfgPayOv[party]` (defolta qayıdanda silinir, audit izi). Gecikmə çipləri · «BU GÜN ödəniş günü» siqnalı · aralıq cəmləri hamısı bundan avto törəyir. Aylıq maaşlılara təsir etmir. | `wiki/Backend Handoff.md:232` (icra 2026-07-17, S2d); `wiki/log.md:318` |
| **R-39** | Sürücü (texnika operatoru) əməyi | İşçi qeydində `isDriver` + `payMode` (aylıq \| saatlıq) + `hourRate` (₼/motor-saat). İş qeydində özügedən texnika seçiləndə `driver` (texnikanın təhkimatından default). Tamamlada **saatlıq sürücü → motor-saat × hourRate = AYRICA əmək borc qeydi** (party=sürücü, due R-38-dən). **F-R2:** fəhlə + sürücü avto-qeydlərinin sənəd №-ləri unikal və ardıcıl olmalıdır (nömrələmə tranzaksiya içində). Saatlıq sürücü aylıq-maaş və davamiyyət axınlarından ÇIXARILIR. | `wiki/Backend Handoff.md:234` (icra 2026-07-17/18); `wiki/log.md:277` |
| **F-R1** | Gecikmə siqnalının mənbəyi (R-24/A6/D-19 dəqiqləşməsi — R nömrəsi verilməyib) | Tərəf-səviyyəli «gecikib N gün» / «bu gün» siqnalları **YALNIZ AÇIQ** (FIFO ilə tam örtülməmiş) qeydlərin `due`-undan hesablanır; bağlanmış qeydin tarixi siqnala girmir. Server: due-map allokatordan SONRA, yalnız qalıqlı qeydlərdən. | `wiki/Backend Handoff.md:236` (18.07); `wiki/log.md:271` |

> **Qeyd:** 16.07-dən sonra **yeni R nömrəsi verilməmiş**, amma qayda-səviyyəli olan dəyişikliklər §1.2 və §4-dədir (D-01 v2, D-11, D-12, D-13, D-14, D-23, №16, R1–R4, U1–U3). Handoff bunları R-NN kimi nömrələmək əvəzinə **§5a bloku** kimi əlavə edib (`wiki/Backend Handoff.md:322`) — bu, registrdə **nömrələmə boşluğudur** (aşağıda §5).

### 1.2 DƏYİŞƏN qaydalar (mövcud R-lərə 16.07-dən sonra əlavə)

| № | Nə dəyişdi | Köhnə → Yeni | Mənbə sətir |
|---|---|---|---|
| **R-15** | Əkmə konflikti — D-01 v2 (22.07) | Köhnə: fərqli sort yalnız əl-sayı ilə əlavə. Yeni: **İSTƏNİLƏN kvartalda** (seksiyasız/seksiyalı, bütöv-cərgə/seksiya hədəfli); `rowSorts` törəməsi **baza + user** qeydlərdən; seksiyalıda bütöv-cərgə əlavəsi displeydə 1-ci seksiya xanasında; **tutum aşımı XƏBƏRDARLIQdır, blok deyil** (interplanting / tozlayıcı — Penn State). | `wiki/Backend Handoff.md:202`; `wiki/log.md:242`, `wiki/log.md:169` |
| **R-21** | RBAC — U1…U3 (05–08.08) | Köhnə: yalnız «Operator dar nav» + «serverdə real RBAC MƏCBURİ». Yeni: client-də **3 qapı** — ① view-qapısı (icazəsiz view render olunmur → ilk icazəli modul + toast) ② **yazı-qapısı** (◐ «Baxır» modulda BÜTÜN yazılar `persistUser`-də rədd — tək nöqtə) ③ bağ-əhatə (scope). Server tövsiyəsi: etiket-scope əvəzinə **ID-scope**, uyğunsuzluqda **DENY-default**. | `wiki/Backend Handoff.md:339–343`; `wiki/log.md:14`, `wiki/log.md:54` |
| **R-25** | Kataloq — baza override + tombstone (R3, 05.08) | Köhnə: rename qadağan (ad-əsaslı), aktiv bayrağı. Yeni: baza müştəri/təchizatçıda **sahə-override** (`userRegPartyEdits`, ad KİLİDLİ) + **tombstone silmə** (`userRegBaseDel`). Backend tövsiyəsi: ID-əsaslı modeldə override yerinə adi UPDATE + soft-delete — tombstone körpüsü lazımsızdır. | `wiki/Backend Handoff.md:335` |
| **R-27** | Norma nəzarəti — №16 (04.08) | Köhnə: norma = son-10 medianı, hədd **hardcoded 0.8**. Yeni: prioritet **əl (öz bağ) → əl (digər bağdan miras) → son-10 MEDIAN**; hədd `cfgNormPct` (Tənzimləmələr, default 20%); qeydə norma MƏNBƏYİ (`src`/`n`) + `normaAlti.heads` yazılır. | `wiki/Backend Handoff.md:330` (§5a); `wiki/log.md:174` |
| **R-31** | Min-qalıq → D-13 anbar təsnifatı (17.07) | Əlavə: anbar GÖRÜNÜŞÜ 4 kateqoriyaya bölünür (İnventar · Gübrə-dərman · Ting · Texnika&Aqreqat — `matCatOf` ad-heuristikası); **data modeli DƏYİŞMİR**; Texnika&Aqreqat çipi **reyestrə güzgü** — fiziki maşın anbar stoku kimi ikinci dəfə sayılmır. | `wiki/Backend Handoff.md:220`; `wiki/log.md:293` |
| **R-33** | Silinmə — 3-pilləli qayda (05.08) | Köhnə: silinmə auditə sahə-sahə surət + orfan açar təmizliyi. Yeni əlavə: **silmə BÜTÜN kataloqlarda 3-pillədir** — ① açıq balans → **BLOK** («əvvəl borcu bağla») ② balans 0 + istifadə var → **XƏBƏRDARLIQ** («tarixçə köhnə adla qalır») ③ istifadəsiz → sərbəst. | `wiki/Backend Handoff.md:335`; `wiki/log.md:97` |
| **R-08 / R-12** | Ziyan-material FIFO (03.08) | R-08/R-12 mətnləri **dəyişməyib**, amma D-23 onlara yeni istehlakçı əlavə edir: material ziyanı FIFO ilə «yararsız»a keçir (`matDeltas` + `extraMatRows`), sayımın mənfi fərqi avto-ziyandır və **stoku ikinci dəfə azaltmır**. | `wiki/Backend Handoff.md:327` |

### 1.3 Handoff-un DAXİLİ ziddiyyəti (16.07-dən sonra yaranıb, hələ bağlanmayıb)

| Ziddiyyət | A: §2 qayda kataloqu | B: §5a əlavə | Nəticə |
|---|---|---|---|
| **Norma həddi** | «fakt < median × **0.8** → norma altı» (`wiki/Backend Handoff.md:196`) | «hədd `cfgNormPct` (default 20%, Tənzimləmələr; **0.8 hardcode getdi**)» (`wiki/Backend Handoff.md:330`) | §2-dəki R-27 mətni **köhnəlib** — backend dev iki fərqli qayda görür. §2 R-27 yenilənməlidir. |
| **Ödəniş tarixi** | «date ≥ borc tarixi (hədəflidə qeydin, **ümumidə ən köhnə açıq borcun**)» (`wiki/Backend Handoff.md:129`, `:194`) | Owner qərarı F-S1: «**party-səviyyə ödənişdə borc tarixindən əvvəlki tarix BİLƏRƏKDƏNDİR**… hədəfli sətir-Ödə-dəki tarix-qoruma olduğu kimi qalır» (`wiki/Decisions.md:7`) | Handoff F-S1-i işləməyib. Bax §4.6. |

### 1.4 Data modelinə 16.07-dən sonra əlavə olunan sahələr

| Varlıq | Yeni sahə | Mənbə sətir |
|---|---|---|
| Kvartal | `intensity?` (D-14, 21.07 — boşsa sıxlıqdan avto: 10000/(rowSpace×treeGap); <400 Ənənəvi · 400–1499 İntensiv · ≥1500 Super-intensiv) | `wiki/Backend Handoff.md:14`, `:44` |
| Əkmə/itki | `row?` \| `rowA?`+`rowB?` (cərgə və ya aralıq; başdan bölünür), `reason` **açıq kataloq** (`userLossReasons`), `replantOf`, `filledBy`/`filledDate` | `wiki/Backend Handoff.md:68`, `:329` |
| İş qeydi | `aqreqatId?`, `driver?` (D-06/R-39) | `wiki/Backend Handoff.md:102` |
| İşçi | `isDriver?`, `payMode` (monthly\|hourly), `hourRate?` | `wiki/Backend Handoff.md:134` |
| Texnika | `kind` (ozugeden\|aqreqat), `driver?`, istifadəçi növü `userMachNov[kind]` | `wiki/Backend Handoff.md:135`; `wiki/log.md:286` |
| Ödəniş | `recId` = Beh (R-37) | `wiki/Backend Handoff.md:129` |
| Maliyyə/Gəlir | `giKind` (satis \| other) + `cat` | `wiki/Backend Handoff.md:336` |

---

## 2. SPEC BOŞLUĞU — `texniki-hesabat`-da ÜMUMİYYƏTLƏ olmayanlar

> Metod: `grep -rn` bütün `texniki-hesabat/*.md` + `03-modullar/*.md` üzərində (TAM-HESABAT-v0.1.md daxil, ayrıca yoxlanıldı). «0 nəticə» = sənəddə heç bir formada yoxdur.

| # | Boşluq | grep sübutu | Hesabatda olmalı olan yer |
|---|---|---|---|
| **B-01** | **R-37 Beh** (prototip mexanizmi) | `R-37` → **0** nəticə. Hesabat behi ancaq SRS tərəfi kimi tanıyır: `row_type=avans`, «sonrakı shipment/alış öz partiyasına ümumi FIFO-dan ƏVVƏL offset» (`03-modullar/3.08-finance.md:80`) və açıq şəkildə **«demoda ekvivalent ekran yoxdur — delta №35»** yazır (`03-modullar/3.09-accounts.md:135`). Bu, 17.07-dən etibarən **faktiki səhvdir**. | 3.08 Finance + 3.09 Accounts |
| **B-02** | **R-38 İşçi ödəniş qrafiki** | `R-38` → 0; `cfgPayOv` → 0; «ödəniş günü» → 0; `qrafik` yalnız icarə ödəniş qrafiki kontekstində (`03-modullar/3.04-tenure.md:91`). `payday` yalnız işçi kartında **sərbəst mətn** sahəsidir (`03-modullar/3.10-registry.md:27`). Yəni **törəmə due** anlayışı yoxdur. | 3.09 Accounts + 3.13 Alerts + 3.16 org_settings |
| **B-03** | **R-39 Sürücü əməyi** | `R-39` → 0; `sürücü` → **0**; `driver` → **0**; `hourRate` → 0. İşçi entity-si: `name, surname, position, salary, payday, farm_id, cins` — ödəniş rejimi yoxdur (`03-modullar/3.17-er-hub.md:33`). | 3.06 Field Work + 3.10 Registry + 3.12 Machinery |
| **B-04** | **D-06 texnika sinfi** (özügedən / aqreqat) | Texnika entity-si `type` sabit enum-dur: `traktor \| çiləyici \| kultivator \| yük_maşını \| su_nasosu \| digər` (`03-modullar/3.12-machinery.md:27`) — `kind` sahəsi, aqreqat sinfi, traktor+aqreqat cütü, `userMachNov` istifadəçi növü YOXDUR. («aqreqat» sözünün 27 nəticəsi hamısı *aggregate* mənasındadır — yoxlanıldı.) | 3.12 Machinery + 3.06 Field Work |
| **B-05** | **D-23 Ziyan jurnalı** (`userZiyan` + `userLossMeta`) | `ziyan` → **0**; `damage` → 0; `userZiyan` → 0. Ən yaxın anlayışlar ayrı-ayrıdır və jurnal təşkil etmir: «yararsız/disposal» yalnız material (`03-modullar/3.07-materials.md:16`), «Sərmayə itkisi» yalnız capex (`03-modullar/3.08-finance.md:70`). **Maliyyə 6-cı alt-tabı** mövcud deyil — `_konvensiya.md:44` hələ «Maliyyə (**5 alt-tab**)» yazır. | Yeni modul (3.08 alt-tab) + 3.07 + 3.05 |
| **B-06** | **D-12 Proqnoz maya** (`userForecast`) | `userForecast` → 0; `forecast` → 0. Üstəlik hesabat bunu **qadağan edir**: «Pre-harvest maya GÖSTƏRİLMİR (⚡SRS-v2 #21, owner 13.07) … proqnoz-kopyalama kodu silinib» (`03-modullar/3.08-finance.md:74`, `03-modullar/3.14-dashboard.md:67`). | 3.08 Finance (Maya) |
| **B-07** | **Replant axını** (`replantOf` / `filledBy` / `filledDate`) | `replant` → **0**; «yenidən əkin» → 0; `filledBy` → 0. Limit qaydası (say ≤ min(itki, boş yer = tutum − canlı); yer 0 → BLOK), avto-möhür və geri-açılma tamamilə yoxdur. | 3.05 Plantings |
| **B-08** | **İtki cərgə-hədəfi + mərkəzi bölgü** (`row/rowA/rowB`, `lossRowAllocOf`) | `lossRowAllocOf` → 0. `planting_losses` entity-si: `ekme_id, qty, reason, loss_date` — **cərgə sahəsi yoxdur** (`03-modullar/3.05-plantings.md:36–37`). Hesabat bunu hələ AÇIQ SUAL kimi saxlayır: «⏳ Q5 itki qranulyarlığı: əkmə səviyyəsi kifayətdir, yoxsa cərgə/seksiya» (`03-modullar/3.05-plantings.md:135`) — prototip bu suala 21.07-də cavab verib. | 3.05 Plantings |
| **B-09** | **İtki qeydinin silinməsi** | Hesabat: «⏳ itki qeydinin düzəliş yolu: prototipdə "geri alınmır"; void-analoji yol lazımdırmı» (`03-modullar/3.05-plantings.md:141`). Prototip 04.08-də cavab verib: **silinir** (təsdiq + audit «itki qeydi silindi», `userLossMeta` təmizlənir) — `wiki/log.md:157`. | 3.05 Plantings |
| **B-10** | **D-14 İntensivlik** (`kvDensityOf`/`kvIntensOf`, `cfgIntens1/2`) | `intensiv` → **0**; `sıxlıq` → 0; `density` → 0; `ağac/ha` → 0. Kvartal entity-sində `intensity` sahəsi yoxdur. | 3.03 Land + 3.16 org_settings |
| **B-11** | **№16 Əl norması** (`userTaskNorm[task][farm]`) + `cfgNormPct` | `userTaskNorm` → 0; `cfgNormPct` → 0. Hesabat yalnız median-yolu bilir (`03-modullar/3.06-field-work.md:66`) və hədd konfiqini AÇIQ SUAL sayır: «⏳ Sabit hədlərin konfiqə çıxarılması: icarə 180 gün, norma son-10 / 0.8× — prototipdə hardcode» (`03-modullar/3.13-alerts.md:121`). Prototip 04.08-də bağlayıb. | 3.06 Field Work + 3.10 Registry (Əməliyyatlar sütunu) + 3.16 |
| **B-12** | **`cfgLeaseDays` (D-09) və `cfgNaPeriod` (D-16)** — hər ikisi 16.07 axşamı | `org_settings` sütun siyahısı: `cfg_start_point · cfg_row_space · cfg_doza_pct · terminology_l2/l3 · phi_mode` (`03-modullar/3.16-cross-cutting.md:27`) — icarə həddi və norma-altı pəncərəsi yoxdur; hesabat 180 günü **hardcode** kimi yazır (`03-modullar/3.13-alerts.md:66`, `:121`). | 3.16 org_settings + 3.13 Alerts |
| **B-13** | **U2 — konfiqurasiya olunan rol icazələri** (`cfgRolePerms` + `userRoles`) | `cfgRolePerms` → 0; `userRoles` → 0. Hesabat **əks istiqamətdə qətidir**: «**6 statik rol, custom rol YOX** (⚡SRS-v2 #2) … Per-user custom icazə MVP-də yoxdur» (`03-modullar/3.02-users.md:72`) və «rol-icazə matrisi (**statik kod-sabit**)» — saxlanan cədvəl siyahısından KƏNARDA (`03-modullar/3.17-er-hub.md:41`). Prototip 05.08-də matrisi canlı etdi (3 səviyyə · görmür / ◐ baxır / ✓ tam; «+ Yeni rol»; Sahib sütunu kilidli). **Bu, boşluq deyil — birbaşa ZİDDİYYƏTdir.** | 3.02 Users + 04-rollar-rbac |
| **B-14** | **Məhsul reyestri CRUD + FAO kateqoriya** (`userProducts` + `userProdCats`) | `userProducts` → 0. Hesabat: «`products` (ad, lifespan_default; **MVP sabit — CRUD yox**)» (`03-modullar/3.17-er-hub.md:33`) və yalnız `GET /v1/products` (`03-modullar/3.10-registry.md:59`); «`products/goller/users/config` tablarında «+ Yeni qeyd» düyməsi **QƏSDƏN gizli**» (`03-modullar/3.10-registry.md:109`). Prototip 05.08-də üçünü də açdı. | 3.10 Registry |
| **B-15** | **Reyestr 2.0 tərəf sahələri** (Növ/Kateqoriya · Ünvan · VÖEN · Qeyd) | Party entity-si: «`ad*` · `tip*` · `telefon?`» (`03-modullar/3.10-registry.md:26`) — `VÖEN`/`ünvan` üzrə grep 0 (yalnız e-poçt «ünvanı» kontekstində). | 3.10 Registry |
| **B-16** | **3-pilləli silmə qaydası** (açıq balans → BLOK) | «açıq balans / 3-pilləli / borcu bağla» → **0**. Hesabat R-33-ü yalnız *soft-delete + audit surəti* kimi tanıyır (`02-texniki-memarliq.md:73`) — balans-blokerini yox. | 3.0.6 + 3.10 Registry |
| **B-17** | **Reyestr detal modalı + «əlaqəli canlı qeydlər» read-modeli** | Hesabatda party üçün yalnız «balans xülasəsi» derived yazılıb (`03-modullar/3.10-registry.md:26`); müştəri→satışlar/nisyə/ödənişlər, təchizatçı→alışlar/məsrəf/ödənişlər, material→partiyalar, sort→əkmələr, əməliyyat→iş qeydləri kimi **8 tab üzrə əlaqəli-qeyd endpointləri** yoxdur. | 3.10 Registry (yeni read-model) |
| **B-18** | **Gəlir növü `giKind`** (Xidmət ⁄ Digər gəlir) | `giKind` → 0; «gəlir növü» → 0. Hesabatda satış-olmayan IN yalnız **subsidiya** üçün var («Digər mədaxil» — `03-modullar/3.08-finance.md:80`); prototipin *Xidmət/Digər gəlir* növü (kateqoriya Maliyyə kateqoriyalarının GƏLİR tipindən, məhsul/miqdar/kanal tələb olunmur, `incomeL` bunu süzür → satış xülasəsi/kanal/maya təhrif olunmur) yoxdur. | 3.08 Finance |
| **B-19** | **Kassa-0 blokundan «Sahibkar qoyuluşu yaz» prefill yolu** | Hesabatda `row_type=equity` var, amma yenə «demoda yoxdur» qeydi ilə (`03-modullar/3.09-accounts.md:135`); kassa çatışmazlığı blokundan mədaxil draweri-nə **prefill qısayolu** və «qoyuluş = KAPİTAL, gəlir deyil» UI müqaviləsi yoxdur. Kapital reyestrinə inteqrasiya prototip tərəfində də açıq borcdur (`wiki/log.md:12`). | 3.09 Accounts |
| **B-20** | **Sayım əskiyi → avto-Ziyan körpüsü** | Hesabatda sayım fərqi «adjustment/disposal sətri» kimi qalır (`03-modullar/3.15-audit.md:67`); prototipin 03.08 qaydası — **mənfi fərq avto Ziyan jurnalına düşür, stok İKİNCİ dəfə azalmır, dəyər kəsilən partiyaların FIFO qiymətindən** — yoxdur (B-05-in nəticəsi). | 3.07 Materials + yeni Ziyan modulu |
| **B-21** | **Ziyan CSV ixracı** (export drawer tipi, filtrə tabe) | İxrac tipləri siyahısında ziyan yoxdur (`ziyan` grep 0 — `03-modullar/3.16-cross-cutting.md:93` ixrac tipləri: `fin` · `maya` · `mayaiz` · `fw` · `audit`). | 3.16 Cross-cutting (ixrac) |
| **B-22** | **R-15 v2 nüansları** — tutum aşımının **blok deyil, xəbərdarlıq** olması + bütöv-cərgə əl-saylı əkmənin seksiyalara **tutuma mütənasib** paylanması | Hesabat R-15-i 16.07 halında saxlayır: «fərqli sort eyni cərgəyə yalnız əl-sayı ilə əlavə» (`03-modullar/3.05-plantings.md:65`) — tutum aşımı qaydası ümumiyyətlə yazılmayıb; `rowSorts` yalnız **seksiya-scoped** əkmələrdən törəyir (`03-modullar/3.05-plantings.md:101`), bütöv-cərgə çoxsortluluğu yoxdur. | 3.05 Plantings |

**SPEC BOŞLUĞU sayı: 22** (B-01…B-22). Bunlardan **B-06, B-13, B-14** sadə boşluq deyil, **hesabatın qəti əks-hökmü** ilə ziddiyyətdir.

### Mənbədə TAPILMAYANLAR (dürüstlük qeydi)

- **`storeCat`** — tapşırıqda adı çəkilən bu açar prototip wiki-nin **heç bir faylında yoxdur** (`grep -rn "storeCat"` bütün `wiki/` → 0 nəticə). Nə saxladığı, hansı cədvələ çevrilməli olduğu **mənbədə yoxdur** — uydurulmadı. Yaxın anlayış anbar kateqoriya təsnifatıdır (`matCatOf` ad-heuristikası, R-31/D-13, `wiki/Backend Handoff.md:220`), amma bu **persist açarı deyil** — törəmədir.
- **`userRegSortEdits`** — mövcuddur, **lakin 16.07-dən əvvəldəndir** (2026-07-10, 5-ci sessiya — `wiki/log.md:579`). Handoff §1a-da sənədlidir (`wiki/Backend Handoff.md:149`). Hesabatda açar adı kimi **yoxdur** (grep 0), amma anlayış ID-əsaslı modeldə həll olunub (`varieties` cədvəli `is_base` bayrağı ilə — `03-modullar/3.17-er-hub.md:33`), ona görə **spec boşluğu kimi sayılmır**.
- **Decisions.md 16.07-dən sonra yenilənməyib** (`updated: 2026-07-16`, son bölmə `Decisions.md:358`). 17.07–10.08 arasındakı ~40 qərar **yalnız `log.md`-dədir** — bu, wiki-nin öz LINT boşluğudur (backend dev üçün qərar-mənbəyi parçalanıb).

---

## 3. Yeni data varlıqları / persist açarları

> Mənbə: `wiki/Backend Handoff.md` §5a (`:322–337`) + `wiki/log.md`. «Hesabatın data modelində» sütunu = `texniki-hesabat/03-modullar/3.17-er-hub.md` (48 saxlanan cədvəl) üzrə yoxlama.

| Açar | Nə saxlayır | Backend cədvəli (təklif) | Hesabatın data modelində? |
|---|---|---|---|
| `userZiyan[]` | Əl ziyan qeydləri: kateqoriya (Məhsul/Material/Texnika/İnfrastruktur/Digər + avto «Sayım fərqi») · təsvir*≥3 · miqdar+vahid · dəyər ₼? · səbəb · tarix · mənbə izi · `machId` (texnikada məcburi) | `damage_entries` (org+farm scoped, polimorf `subject_type/subject_id` → material_batch \| machine \| planting_loss \| NULL) | **YOX** (`wiki/Backend Handoff.md:327`) |
| `userLossMeta{}` | Ağac itkisi qeydinin ziyan-metası: `cat` (iqtisadi/təbii — **04.08-dən sonra oxunmur**, datada qalır) və `value` (₼ dəyər) | `damage_entries`-ə `planting_loss_id` FK sətri kimi (ayrıca cədvələ ehtiyac yoxdur) | **YOX** (`wiki/Backend Handoff.md:327`; `wiki/modules/Damage Journal.md:21`) |
| `userForecast{}` | Kvartal → gözlənilən məhsul (**ton**), **yalnız əl inputu** (avto-proqnoz QADAĞAN — 13.07 dərsi) | `harvest_forecasts` (org, farm, kvartal_id, season, expected_kg bigint) UNIQUE(kvartal, season) | **YOX** — üstəlik hesabat proqnozu qadağan edir (`03-modullar/3.08-finance.md:74`) |
| `userTaskNorm[task][farm]` | Əməliyyat növü × bağ üzrə **əl ilə təyin edilmiş adambaşı/gün norması**; digər bağdan miras (placeholder + hesabda) | `task_norms` (org, task_type_id, farm_id, norm numeric) UNIQUE(task_type, farm) | **YOX** (`wiki/Backend Handoff.md:330`) |
| `cfgNormPct` | Norma kənarlaşma həddi %, default 20 (0.8 hardcode-u əvəz etdi) | `org_settings.cfg_norm_pct int default 20` | **YOX** (`03-modullar/3.16-cross-cutting.md:27`) |
| `cfgIntens1` / `cfgIntens2` | İntensivlik hədləri (default 400 / 1500 ağac/ha) | `org_settings.cfg_intens_1 / cfg_intens_2` | **YOX** (`wiki/log.md:252`) |
| `cfgLeaseDays` / `cfgNaPeriod` | İcarə bitmə xəbərdarlıq pəncərəsi (default 180 gün) / norma-altı siqnal pəncərəsi (bu gün · 7 · 30 · hamısı) | `org_settings.cfg_lease_days / cfg_na_period` | **YOX** (hesabatda 180 hardcode — `03-modullar/3.13-alerts.md:121`) |
| `cfgPayOv[party]` | İşçi ödəniş qrafikinin tərəf-səviyyəli override-ı (defolta qayıdanda **silinir**) | `payment_schedule_overrides` (org, party_type+party_id, period, day) | **YOX** (`wiki/Backend Handoff.md:232`) |
| `userGoller[]` | Göl reyestri: ad* · mənbə · suvardığı kvartallar (multi-çip) · status · qeyd; bağ-stamplı | `lakes` — **hesabatda VAR** (`03-modullar/3.03-land.md:26`); `serves` orada **derived** (kvartal `water_src_id` əks-FK) | **VAR** ✅ (yeganə tam örtülən yeni varlıq) |
| `userProducts[]` + `userProdCats[]` | Məhsul reyestri (ad* · kateqoriya · vahid · deaktiv switch) + FAO-üslublu **nəzarətli kateqoriya lüğəti** (baza qruplar + user, case-insensitive dublikat → mövcuda yönəlir) | `products` (CRUD açılır, `is_active`, `category_id`) + `product_categories` | **QISMƏN** — `products` cədvəli var, **amma «MVP sabit — CRUD yox»** və kateqoriya sütunu yoxdur (`03-modullar/3.17-er-hub.md:33`) |
| `userSysUsers[]` | Sistem istifadəçisi: ad* · e-poçt* (giriş açarı, dublikat yox) · rol · **bağ əhatəsi** · qeyd; deaktiv → login BLOK | `users` + `user_farm_scopes` — **hesabatda VAR və daha güclüdür** (invite/parol/lockout ilə — `03-modullar/3.02-users.md:41`) | **VAR** ✅ (hesabat prototipdən irəlidədir) |
| `cfgRolePerms{}` + `userRoles[]` | Modul-modul **3 səviyyəli** icazə (· görmür / ◐ baxır / ✓ tam) + istifadəçi tərəfindən yaradılan **custom rollar**; Sahib sütunu kilidli | `roles` (org, name, is_system) + `role_permissions` (role_id, module, level enum) | **YOX + ZİDDİYYƏT** — hesabat matrisi «statik kod-sabit» sayır, cədvəl yaratmır (`03-modullar/3.17-er-hub.md:41`; `03-modullar/3.02-users.md:72`) |
| `userRegPartyEdits{}` | Baza müştəri/təchizatçı üçün **sahə-override** (ad+məhsul KİLİDLİ; yalnız bazadan fərqli dəyərlər saxlanır; boş obyekt → açar silinir) | Lazımsız — ID-əsaslı modeldə adi `UPDATE` (Handoff özü bunu deyir: `wiki/Backend Handoff.md:335`) | **YOX** (körpü lazım deyil — qeyd kimi qalsın) |
| `userRegBaseDel{}` | Baza kataloq sətri üçün **tombstone** (cədvəldən və seçimlərdən çıxır; tarixi qeydlər adla qalır; orfan `userRegPartyEdits` təmizlənir) | Lazımsız — `deleted_at` soft-delete (`02-texniki-memarliq.md:73` ilə uzlaşır) | **YOX** (körpü lazım deyil) |
| `userLossReasons[]` | İtki səbəbinin **açıq kataloqu** — istifadəçinin əlavə etdiyi səbəblər növbəti dəfə siyahıda | `loss_reasons` kataloq cədvəli (və ya `task_types` pattern-i) | **YOX** — hesabatda `reason: text NOT NULL` sərbəst mətndir (`03-modullar/3.05-plantings.md:37`) |
| `userMachNov[kind]` | İstifadəçinin əlavə etdiyi texnika/aqreqat **növləri** (hardcode siyahı ləğv) | `machine_types` kataloq cədvəli (kind ilə) | **YOX** — hesabatda `type` sabit enum (`03-modullar/3.12-machinery.md:27`) |
| `extraMatRows` / `matDeltas` (ziyan yolu) | Ziyan-material əməliyyatının stok izi: FIFO azalma + «yararsız» sətri (`loc: «Ziyan — səbəb · tarix · sahə/anbar»`) | Mövcud `stock_movements` ledger-inə `reason_type='damage'` + `damage_entry_id` FK | **QISMƏN** — ledger var (`03-modullar/3.07-materials.md:80`), ziyan mənbəyi yoxdur |
| `giKind` (sahə) | Gəlir növü: `satis` \| `other`; `other`-də kateqoriya + məbləğ, məhsul/miqdar/**kanal gizli**; `incomeL` bunu süzür | `financial_events.income_kind` enum (və ya mövcud `row_type` genişlənməsi) | **YOX** (`03-modullar/3.08-finance.md:27` sahə siyahısında yoxdur) |
| `replantOf` / `filledBy` / `filledDate` | Replant zənciri: yeni əkmə hansı itkini doldurur; itkinin «yeri doldurulub» möhürü (`'manual'` \| dolduran əkmə id) | `plantings.replant_of_loss_id` + `planting_losses.filled_by_planting_id`/`filled_at` | **YOX** (`wiki/Backend Handoff.md:329`) |

---

## 4. Dəyişmiş invariantlar

### 4.1 `lossRowAllocOf` — itki bölgüsünün mərkəzləşməsi

| | |
|---|---|
| **Köhnə qayda** | İtki bölgüsü **4 ayrı, nadirən sinxron nüsxədə** hesablanırdı (cərgə xəritəsi `lossRowInfo`, seksiya çipləri, `replFreeN`, `plantSave` avto-doldurma). Aralıq itkisi cərgələrə «BAŞDAN» müstəqil bölünürdü — nəticədə yeni itki **artıq ölü cərgəyə** yazıla bilirdi (sahib skrini: cərgə 60-da −140, canlı isə 64-də). |
| **Yeni qayda** | Bölgü **TƏK metoddan** (`lossRowAllocOf`) gedir: **XRONOLOJİ** sıra + hər əkmənin **cərgə-cərgə CANLISINA cap**-lənmiş. 4 nüsxə 1-ə endirildi. Determinizm reqressiya bəndinə salındı («F5 → bölgü eyni qalır»). |
| **Mənbə** | `wiki/log.md:157` (2026-08-04); `wiki/Backend Handoff.md:329`; `wiki/Regression Checklist.md:189` (#131 a/d) |
| **Hesabatda bölmə** | `03-modullar/3.05-plantings.md` — §3.5.2 EkmeItki entity-si (`:36–37`, cərgə sahəsi əlavə olunmalı), §3.5.6 törəmələr (`:100`), §3.5.9 açıq suallar (`:135` **Q5 bağlanmalı**) |

### 4.2 `rowSorts` törəməsinin **əkmə-id-aware** olması

| | |
|---|---|
| **Köhnə qayda** | Cərgə-sort törəməsi sortu **ada görə** yığırdı: eyni sortun iki fərqli əkməsi bir-birini əvəz edirdi; `_existOfRow` sortları təkrarlaya bilirdi (itki ikiqat çıxılırdı). Üstəlik törəmə **yalnız `userEkmeler`-i** sayırdı — baza əkmə + user əkmə cütü xəritəyə düşmürdü (22.07 kritik bug). |
| **Yeni qayda** | ① Törəmə **baza + user** qeydlərin ikisini də görür (tombstone/override süzgəci ilə). ② `rowSorts` **əkmə-id-aware**: eyni sort FƏRQLİ əkmələrdən **TOPLANIR** («95 köhnə + 5 replant»), yalnız **eyni əkmə** öz yazısını əvəz edir; seksiya çipləri sort üzrə birləşir; `_existOfRow` sortları unikaldır. ③ Cərgə etiketi yalnız **CANLI** sortları göstərir (canlı = əkilən − həmin sortun itkisi); hamısı ölübsə «boş · əvvəl X». |
| **Mənbə** | `wiki/log.md:242` (22.07 baza+user fix), `wiki/log.md:191` (03.08 əkmə-id-aware), `wiki/log.md:169` (04.08 ölü sort etiketi); `wiki/Regression Checklist.md:193` (#129) |
| **Hesabatda bölmə** | `03-modullar/3.05-plantings.md:101` — «`rowSorts` … **seksiya-scoped əkmələrdən** read-time törənir» → bütöv-cərgə çoxsortluluğu və əkmə-id ölçüsü ilə genişləndirilməlidir |

### 4.3 Norma — MEDIAN + **əl qatı** + konfiq hədd

| | |
|---|---|
| **Köhnə qayda** | (07.07 v1) sürüşən **ortalama** → (07.07 v2, istifadəçi test raundu ×3) **MEDIAN**: son 10 tamamlanmış qeydin adam-gün məhsuldarlığının medianı; <5 qeyd → passiv; **fakt < median × 0.8** (hardcoded) → «norma altı» + səbəb ≥3 hərf. |
| **Yeni qayda** | Prioritet **3 pilləlidir**: ① **əl norması, öz bağı** (`userTaskNorm[task][farm]`) → ② **əl norması, digər bağdan miras** (placeholder «digər bağdan: X», hesabda da işləyir; yazılan yalnız aktiv bağa düşür; «Bütün bağlar» rejimində redaktə bağlı) → ③ son-10 **MEDIAN** (köhnə yol, dəyişməz). Hədd `cfgNormPct` (default **20%**). Qeydə norma **MƏNBƏYİ** (`src`/`n`) və `normaAlti.heads` yazılır; task rename-də `userTaskNorm` açarı köçür. |
| **Mənbə** | `wiki/log.md:174` (2026-08-04, №16); `wiki/Backend Handoff.md:330`; `wiki/Regression Checklist.md:196` (#128 a–e). MEDIAN-a keçidin özü: `wiki/log.md:1754` (07.07) |
| **Hesabatda bölmə** | `03-modullar/3.06-field-work.md:66` (R-27 mətni), `03-modullar/3.10-registry.md` (Əməliyyatlar tabına «Norma — adambaşı/gün» sütunu), `03-modullar/3.16-cross-cutting.md:27` (`cfg_norm_pct`), `03-modullar/3.13-alerts.md:121` (⏳ **bağlanmalı**) |

### 4.4 Status sadələşdirilməsi — «təsdiqlənmiş» etiketinin çıxarılması

| | |
|---|---|
| **Köhnə qayda** | Sahə işi statusları: `gözləyir / **təsdiqlənmiş** / tamamlandı / yarımçıq / ləğv`; «yarımçıq» **avto** status idi (fakt < plan müqayisəsindən). |
| **Yeni qayda** | ① (14.07, hesabatda VAR) plan kəmiyyətsiz → «Fərq» teması və **«yarımçıq» avto-statusu LƏĞV**; «Yarımçıq» yalnız müşahidə (Scouting) bağlanışında **əl seçimidir**. ② (**16.07, D-08 — hesabatda YOX**) UI-dan **«təsdiqlənmiş» etiketi çıxarıldı** — köhnə demo əməliyyat cədvəlində `təsdiqlənmiş` → **«tamamlandı»** göstərilir; **data toxunulmur** (görüntü qatı). Yekun enum: `gözləyir → tamamlandı \| ləğv` (+ legacy `yarımçıq`). |
| **Mənbə** | `wiki/log.md:340` (S1 paketi, D-08); `wiki/Regression Checklist.md:163` (#82); `wiki/Backend Handoff.md:96` (İş qeydi `status` sətri) |
| **Hesabatda bölmə** | `03-modullar/3.06-field-work.md:59` — enum düzdür ✅. **AMMA** `02-texniki-memarliq.md:73` + `03-modullar/3.00-evrensel-qaydalar.md:110` + `05-tehlukesizlik-uygunluq.md:55` kanonik lifecycle-ı `qaralama → **təsdiqlənmiş** → ləğv/void \| arxiv` kimi verir. Backend status adı olaraq bu qalabilər, **lakin UI-a heç vaxt «təsdiqlənmiş» sözü çıxmamalıdır** — D-08 qərarı sənədə əlavə edilməlidir (dil qaydası, `wiki/Decisions.md:359` «detal» presedenti ilə eyni sinif). |

### 4.5 Ziyan ≠ Məsrəf (yeni invariant)

| | |
|---|---|
| **Köhnə qayda** | Ağac itkisi yalnız canlı ağac sayını azaldırdı (R-16); material «yararsız» vəziyyəti stok qatında qalırdı. Ziyanın **vahid uçotu yox idi**. |
| **Yeni qayda** | **Ziyan MƏSRƏF DEYİL** — maya hovuzuna **GİRMİR**, kassaya **toxunmur**, mənfəət hesabına daxil deyil (ikiqat uçot qadağası; casualty-loss praktikası). Ağac itkiləri jurnala **AVTO** düşür (itki = ziyan, sahib qərarı 22.07). Material kateqoriyası **REAL stok əməliyyatıdır** (FIFO → «yararsız», dəyər partiya qiymətindən avto). Sayımın **mənfi** fərqi avto-ziyandır və **stoku ikinci dəfə azaltmır**. Texnikada maşın reyestrdən **məcburidir** (dəyər = təmir/zərər məbləği, alış qiyməti deyil). Silmə **stoku qaytarmır** (düzəliş yolu: Sayım). |
| **Mənbə** | `wiki/Backend Handoff.md:327`; `wiki/modules/Damage Journal.md:7`; `wiki/log.md:191` (v2/v3/v4/v6); `wiki/Regression Checklist.md:185` (#133 c) |
| **Hesabatda bölmə** | Yeni: Maliyyə 6-cı alt-tabı (`_konvensiya.md:44` «5 alt-tab» → 6). Toxunan mövcud bölmələr: `03-modullar/3.08-finance.md:70` («Sərmayə itkisi» ilə eyni prinsip ailəsi), `03-modullar/3.07-materials.md:16` (disposal), `03-modullar/3.14-dashboard.md` (4-cü kart «mənfəətə girmir») |

### 4.6 Ödəniş tarixi ≥ borc tarixi — **qismən yumşaldılıb**

| | |
|---|---|
| **Köhnə qayda** | R-24: ödəniş tarixi ≥ borc tarixi — **hər iki halda** (hədəflidə qeydin, ümumidə ən köhnə açıq borcun tarixi). |
| **Yeni qayda (owner F-S1, 16.07)** | **Party-səviyyə (ümumi) ödənişdə** borc tarixindən əvvəlki tarix **BİLƏRƏKDƏNDİR** — sahib sözü: «bu gün borc vermişəmsə, ödənişi dünənki tarixlə qeyd edə bilim». **Hədəfli sətir-«Ödə»-dəki tarix-qoruma olduğu kimi qalır.** Avans geri-almada min-tarix qaydası (O1) dəyişmir. |
| **Mənbə** | `wiki/Decisions.md:7` (F-S1); `wiki/log.md:337` (S0 run №1 F-sualları) |
| **⚠ Ziddiyyət** | Handoff **§1a Ödəniş** (`wiki/Backend Handoff.md:129`) və **R-24** (`:194`) hələ də hər iki hal üçün ≥ tələb edir → F-S1 işlənməyib. Hesabat da Handoff-u izləyir: `03-modullar/3.09-accounts.md:69` («ümumidə ən köhnə açıq borcun — **422**»), `:93`, `03-modullar/3.00-evrensel-qaydalar.md:203`, `_konvensiya.md:55`. **Owner arbitrajı lazımdır:** F-S1 qüvvədədirsə, hesabatın 4 yerində 422 qaydası «yalnız hədəfli ödənişdə» kimi daraldılmalıdır. |
| **Hesabatda bölmə** | `03-modullar/3.09-accounts.md` §3.9.4 + §3.9.5 invariant cədvəli; `03-modullar/3.00-evrensel-qaydalar.md` §valid-date |

### 4.7 Proqnoz — «heç bir proqnoz yoxdur» → «yalnız ƏL proqnozu»

| | |
|---|---|
| **Köhnə qayda** | ⚡SRS-v2 #21 (owner 13.07): pre-harvest maya **BOŞ**; «planlanan yield ilə ≈ təxmin» mexanizmi **LƏĞV**, proqnoz-kopyalama kodu silinib; fakt yoxdursa dürüst boş vəziyyət. |
| **Yeni qayda (D-12, 03.08)** | Maya tabında ayrıca **bənövşəyi PROQNOZ bloku**: kvartal-kvartal «gözlənilən məhsul (t)» **ƏL inputu** (`userForecast`) → proqnoz maya = yığılmış sezon xərci ÷ gözlənilən ton; fakt sütunu «N kq yığılıb · gözlənilənin X%-i»; **«Saxla» yalnız dirty-də**; **fakt cədvəlləri TOXUNULMAZ**. **Avto-proqnoz hələ də QADAĞANDIR** — 13.07 dərsi qüvvədədir. |
| **Mənbə** | `wiki/log.md:191` (D-12); `wiki/Backend Handoff.md:328`; `wiki/Regression Checklist.md:203` (#123) |
| **Hesabatda bölmə** | `03-modullar/3.08-finance.md:74` (⚡#21 mətni «avto-proqnoz yoxdur» kimi dəqiqləşdirilməlidir), `03-modullar/3.14-dashboard.md:67` |

### 4.8 Replant — «geri alınmır» prinsipinin yumşaldılması + boş-yer limiti

| | |
|---|---|
| **Köhnə qayda** | İtki qeydi **geri alınmır**; eyni sortu təkrar əkmək **BLOKLANIRDI** (R-15 eyni-sort qaydası). |
| **Yeni qayda** | ① Cərgəli, doldurulmamış itkidə «**Yenidən əkin**» → yeni əkmə (`replantOf`, yaş 1) + itkiyə `filledBy`/`filledDate` möhürü. ② **Limit:** say ≤ min(itki sayı, cərgələrin real boş yeri = tutum − canlı); **yer 0 → ƏKİN BLOKLANIR** + «Yeri doldurulub — işarələ» (`filledBy:'manual'`). ③ Ümumi əkmə formu itkinin cərgələrini **TAM** doldurursa → **avto-möhür** + audit. ④ Dolduran əkmə silinəndə itki **yenidən açılır**. ⑤ **İtki qeydi silinə bilir** (təsdiq + audit) — «geri alınmır» prinsipi yalnız yanlış-qeyd təmiri üçün yumşaldıldı, iz auditdə qalır. |
| **Mənbə** | `wiki/log.md:191` (S5 replant), `wiki/log.md:161` (ikiqat doldurma bugu), `wiki/log.md:157` (silmə); `wiki/Backend Handoff.md:329`; `wiki/Regression Checklist.md:191` (#130), `:189` (#131 c) |
| **Hesabatda bölmə** | `03-modullar/3.05-plantings.md` — yeni §replant + `:141` ⏳ **bağlanmalı** |

### 4.9 RBAC — «UI gizlətməsi» → **iki mərkəzi qapı**

| | |
|---|---|
| **Köhnə qayda** | R-21: client-də yalnız **nav gizlətməsi**; «serverdə real RBAC MƏCBURİ» (client UX-dır). Praktikada sızma vardı — sahib sübutu: «Baxır rejimində 1 ₼ borc ödədim» və «briqadir kart kliki ilə hər yeri gəzir». |
| **Yeni qayda** | ① **MƏRKƏZİ VIEW-QAPISI** (`renderVals`-da): icazəsiz view **render olunmur** → ilk icazəli modula keçid + toast; hansı yolla gəlməsindən asılı deyil. ② **MƏRKƏZİ YAZI-QAPISI** (`persistUser`): ◐ «Baxır» modulda **BÜTÜN yazılar rədd olunur** — pul, qeyd, konfiq; düymə görünə bilər, nəticə yazılmır. ③ **MƏRKƏZİ BAĞ-QAPISI** (U3): əhatədənkənar bağ / «Bütün bağlar» render olunmur; seçicidə yalnız öz bağları; «Yeni bağ» gizli. Server tövsiyəsi: **ID-scope** + uyğunsuzluqda **DENY-default** (prototip client-də açıq qalır ki, kilidlənmə olmasın). |
| **Mənbə** | `wiki/log.md:59`, `wiki/log.md:54`, `wiki/log.md:14`; `wiki/Backend Handoff.md:339–343` |
| **Hesabatda bölmə** | `04-rollar-rbac.md` §4.3–§4.4 (scope modeli ✅ uyğundur — `user_farm_scopes` ID-əsaslıdır), `03-modullar/3.00-evrensel-qaydalar.md:180`. **Boşluq yalnız icazə səviyyəsinin 3-lü olması və custom rollardır** → B-13. |

### 4.10 Qəpik dəqiqliyi — `fmt()` qlobal

| | |
|---|---|
| **Köhnə qayda** | `fmt()` tam manata yuvarlaqlayırdı; kateqoriya cəmlərində əlavə `Math.round(v)`; «qəpik fərqi yuvarlaqlaşdırmadandır» dislaymeri vardı. |
| **Yeni qayda** | `fmt()` **qəpik saxlayır** (tam: «221 ₼», kəsirli: «0.20 ₼») — bütün ekranlara şamil; `Math.round` təmizləndi; **dislaymer silindi** (fərq artıq yoxdur). |
| **Mənbə** | `wiki/log.md:207` (2026-08-03) |
| **Hesabatda bölmə** | `03-modullar/3.08-finance.md:27` (`bigint qəpik`) ✅ artıq uyğundur; `03-modullar/3.16-cross-cutting.md` ixrac spec-i (CSV onluqları vergüllə) toxunulmur. **Boşluq yoxdur** — hesabat bu invariantı onsuz da daşıyır. |

---

## 5. Nömrələmə borcu (proses tövsiyəsi)

16.07-dən sonra prototipin **8 böyük paketi** (D-01 v2 · D-11 · D-12 · D-13 · D-14 · D-23 · №16 · R1–R4 · U1–U3) Handoff-a **R nömrəsi olmadan**, yalnız §5a mətn bloku kimi düşüb (`wiki/Backend Handoff.md:322–337`). Nəticələr:

1. **§7 «Qayda → test uyğunluğu» cədvəli** (`wiki/Backend Handoff.md:378`) R-39-da bitir — Checklist #113–#133 (21 yeni bənd) qayda ilə bağlanmayıb.
2. **§6 API eskizi** (`wiki/Backend Handoff.md:345`) §5a varlıqlarını (ziyan, proqnoz, replant, norma, rol-icazə) heç bir endpoint sətrində göstərmir.
3. Backend dev üçün **tək giriş nöqtəsi qalmır**: R-01…R-39 registri + §5a nəsr bloku + `log.md`-dəki qərarlar (Decisions 16.07-də donub).

**Tövsiyə:** §5a maddələrinə **R-40…R-48** nömrələri verilsin (Ziyan · Proqnoz · Replant/itki-bölgüsü · Əl norması · Məhsul kataloqu · Rol-icazə · Kataloq override/silmə · Gəlir növü · Reyestr canlı balans), §7 cədvəli #113–#133 ilə tamamlansın, §6-ya uyğun endpointlər əlavə olunsun. Bu, hesabatın §3.x modul fayllarına köçürmə işini mexaniki edir.

---

## Bağlantılar

- [[texniki-hesabat/00-uz-mundericat]] · [[texniki-hesabat/_konvensiya]] · [[texniki-hesabat/03-modullar/3.17-er-hub]]
- [[syntheses/demo-vs-srs-2026-07-16]] — əvvəlki (04.07 SRS ⇄ 15.07 prototip) delta; bu sənəd onun **davamıdır** (16.07 → 10.08).
- Prototip mənbələri: `wiki/Backend Handoff.md` · `wiki/log.md` · `wiki/Decisions.md` · `wiki/Regression Checklist.md` · `wiki/Backlog.md` · `wiki/modules/Damage Journal.md` · `wiki/concepts/Cost Price.md`
