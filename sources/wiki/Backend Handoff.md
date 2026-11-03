---
type: handoff
updated: 2026-09-22
tags: [handoff, backend, spec]

---
# Backend Handoff — məntiq paketi (v2 — genişlənmiş)

> **✓ 23.09 — R-07 YENİLƏNDİ (sezon modeli B/C/C-4/D icra olunub, aşağıda R-07a…R-07f).**

> **Dil:** bilərəkdən Azərbaycanca — bu sənədin oxucusu backend developerdir (qalan wiki ingiliscədir).
> **Status:** genişlənmiş paket v2+, son əlavə **2026-08-29 — tara-alış nisyəsində `dueDate?` (R-28 ailəsi, aşağıda §N1 pul qaydaları) + S6 REYESTR İMPORTU (UI icra olundu: CSV/paste → map → validasiya → yazma, 6 reyestr; server analoqu: bulk-insert endpoint, eyni dublikat qaydası — «yenilə=boş sahələri doldur», baza toxunulmaz, xəta sətri rədd)**; əvvəlki 2026-08-28 — lisenziya R-50/R-51 (açar müştəri-bağlı + birdəfəlik, server-tərəf) və DÖVR KİLİDİ qeydi**; əvvəlki 2026-08-27 — §N3: yanacaq modulu (R-46…R-49); 2026-08-14 — §5b: N8 saxlama lotu + close/lock + N9 ixrac təyinatı (R-40…R-45); əvvəlki 2026-08-10 — §5a: 22.07→08.08 sinxronu (D-23 Ziyan · replant · D-12 proqnoz · №16 əl norması · Reyestr 2.0 R1–R4 · U1–U3 RBAC · gəlir növü · Məhsullar reyestri); əvvəlki 2026-07-18 (R-37 Beh · R-38 işçi ödəniş qrafiki · R-39 sürücü əməyi + texnika kind + F-R1/F-R2 düzəlişləri; əvvəlki 2026-07-15: R-36 doza kənarlaşması — UI İCRA OLUNDU, hədd konfiqi cfgDozaPct)xfer` izi + `/stock-transfers`; əvvəlki 2026-07-13 G5: PHI/doza data-sxemi + R-31…R-33 nömrələnməsi + F-6…F-8 qayda-mətnləri + R-30 sərt-rejim konfiqi; skelet 2026-07-05, v2 2026-07-08). Mənbə: `agri FMS.dc.html` prototipi + wiki ([[Decisions]], concept səhifələri) + son TAM reqressiya **G2 2026-07-10 (#1–48: 48/48 PASS)**.
> **Baş qayda:** buradakı HƏR qayda serverdə TƏKRAR icra olunmalıdır — client yoxlaması UX-dır, müdafiə xətti deyil ([[Roadmap]] №20). Hədəf: handoff ≤2-3 ay ([[Roadmap]] C-1).

## 1. Data modeli (varlıqlar → gələcək cədvəllər)
- **Saxlama lotu (N8, 2026-08-14)** — `userLots`: LT-№, tarix, mənbə bağ, məhsul, `lines[{sort,qty}]` (çox-sortlu, sortlar təkrarsız), `warnDays` (LOTUN ÖZ sahəsi — konfiq `cfgLotDays` yalnız yeni formanın defaultudur, R-45), `loc {kind:oz|kenar, farmId|party}`, `status acik|baglandi`, `closed{who,when}?`, `reopened[{who,when,reason}]`, qeyd. SATIŞSIZ göndəriş — pula toxunmur. Tam qaydalar: §5b.
- **Bağ (farm)** — ad, bölgə; kassa balansı SAXLANMIR (qeydlərdən törəyir).
- **Kvartal** — bağ, məhsul (meyvə), meyvə qrupu daxilində sıra №-si, `rowGroups[{count,len,tpr?}]`, `intensity?` (D-14 2026-07-21: boşsa DISPLAY sıxlıqdan avto — 10000/(rowSpace×treeGap); <400 Ənənəvi · 400–1499 İntensiv · ≥1500 Super-intensiv; yalnız əl override saxlanır) (bir kvartalda fərqli uzunluqlu cərgələr; giriş axını: cərgə sayı → ağac/cərgə → uzunluq avto = ağac × ara, redaktə olunan, R-29), `seksiyalar[]` (kvartal-boyu eninə kəsiklər) + `seksGap` (texnika dönüş zolağı — torpağa daxil, əkiliyə yox), suvarma, su mənbəyi (göl), mülkiyyət/icarə `{haqq ₼/ha/il, müqavilə başlama, müqavilə bitmə (başlama ≤ bitmə), ödəniş qrafiki}`, material qeydi (`matNote`), redaktə tarixçəsi.
- **Əkmə** — kvartal, sort (1 əkmə = 1 sort), `rows[]`, seksiya-scope?, `plantDate`, yaş, ağac/cərgə override (qeyd olunan say təxmini üstələyir), itkilər `[{say, səbəb, tarix, cərgə?}]` (D-11 2026-07-21: səbəb kataloqu — quruma · məhsuldar deyil—çıxarıldı · zərərverici/xəstəlik · mexaniki zədə · şaxta/dolu; cərgə verilibsə əkmənin öz intervalından olmalıdır).
- **Material qeydi** — ad, vahid, vəziyyət (`sahədə işlək / anbarda / yararsız`), **bağ (farm — hər sətir BİR bağın anbarına aiddir; yoxdursa kvId→bağ→buy.farm törəməsi)**, miqdar, qiymət?, **partiya = ayrıca alış sətri** (öz qiyməti ilə), `kvId?`, `rowRange?` (cərgə intervalı), qeyd?, MA-№, təsnifat (Sərmayə/Məsrəf), ödəniş (nağd/köçürmə/nisyə/«köhnə qeyd»), `cancelled{reason,who,when}?`. Sahədəki canlı ağaclar əkmələrdən TÖRƏYİR (saxlanmır, sərf olunmur).
- **İş qeydi** — Sİ-№, tarix, bağ, kvartal, **sort? + cərgə intervals? («rows», 2026-07-15 — opsional hədəf: boş = bütün kvartal; sort×cərgə uyğunluğu R-25 ruhunda yoxlanır, Məsrəf hədəfi ilə eyni qayda; avto əmək-haqqı Məsrəf sətri bu hədəfi daşıyır → maya sorta düşür)**, iş növü (kataloqdan; **vahid növün xüsusiyyətidir**), plan `{mətn}` (KƏMİYYƏTSİZ — 2026-07-07; köhnə qeydlərdə qty qalır, göstərilir), briqada `[{kateqoriya, say, cins?, günəmuzd qiymət | aylıq}]`, status (`gözləyir/tamamlandı/ləğv`; köhnə «yarımçıq» qeydlər saxlanır), fakt `{qty, yığımda məcburi sort bölgüsü, material sərfi [{partiya, miqdar}] — birbaşa anbardan}`, normaAltı `{səbəb}?` (R-27), haqq `{verildi|veriləcək, salınma→capex?, verildi→tapşıran (R-26)}`. Müşahidə işləri kəmiyyətsiz, nəticə qeydi məcburi (Baxıldı/Yarımçıq).
- **Maliyyə qeydi** — `kind: gelir|xerc|sermaye|kassa`, docNo (GS/MS/SR/KS-№), bağ = kassa. Gəlir: sort-məhsul, kq, qiymət, kanal, müştəri, `pay: ödənilib|borc|retro`. Xərc: kateqoriya, təchizatçı, hədəf (bütün bağ | meyvə qrupu | kvartal bölgüsü `lines[{kvId, məbləğ, sort?, rows?}]`), `paid|veriləcək|retro`, maaş möhürü `sal{key,month}?`. Sərmayə: kateqoriya, obyekt, paid. Kassa: `op: transfer|cixis|medaxil|mexaric`, istiqamət, qarşı bağ, borc münasibəti.
- **Ödəniş** — ÖD-№, tərəf, istiqamət (al/ödə), məbləğ, kassa, tarix, `tapşıran` (çıxışlarda məcburi, R-26), ödəyən = sessiya profili.
- **Texnika (A7 — spec araşdırmadan sonra)** — reyestr (ad, növ, alış tarixi/qiyməti), motor-saat, yanacaq sərfi, təmir/baxım qeydləri, amortizasiya, iş qeydinə bağlama.
- **Reyestr** — kateqoriyalar (Xərc/Sərmayə/Kanal), müştəri/təchizatçı, materiallar, işçi kateqoriyaları (`ödəniş tipi`, günəmuzd qiymət MƏCBURİ), işçilər (şəxs: ad, soyad, vəzifə, aylıq maaş, ödəniş günləri), əməliyyat kataloqu (`vahid`, `material tələbi` bayrağı), vahidlər, sort rəngləri. Hər select «+ Yeni əlavə et» ilə reyestrə yazır — formalarda hardcode yoxdur.
- **Audit** — append-only: kim, modul, əməliyyat, diff, nə vaxt. Serverdə həqiqi append-only olmalıdır.
- **Retro qiymətlər** — `priceOverrides` (pul hərəkətsiz, yalnız maya).
- **Sezon başlanğıcı** — bağ üzrə tarix.

## 1a. Varlıq-sahə cədvəlləri (prototip açarları ilə)

> Qeyd: açar adları PROTOTİPİN localStorage strukturlarıdır — backend öz sxemini qurur, amma semantika və
məcburilik BURADAKI kimidir. İstinadlar R-qaydalarınadır. «*» = məcburi. Bütün kataloq istinadları
backend-də **ID ilə** qurulmalıdır (R-25; prototip ad-əsaslıdır — rename ona görə bağlıdır).

### Bağ (farm)
| Sahə | Tip | Qeyd |
|---|---|---|
| id | str | f1/f2 demo; user: `uf<ts>` |
| label* | str | ad |
| region | str | user bağlarında |
| kassa balansı | — | SAXLANMIR — qeydlərdən törəyir (R-01/R-02) |

### Kvartal (`userKvartals[id]` + `kvartalMeta`)
| Sahə | Tip | Qeyd |
|---|---|---|
| farm* | ref | bağ |
| product* | str | meyvə; qrup daxilində nömrələnmə (R-14) |
| label | str | avto «N-ci kvartal» (meyvə qrupunda sıra; araya salma renumber edə bilir) |
| rowSpace* / treeGap* | ədəd (m) | cərgə arası / ağac arası |
| rowGroups*[] | {count*, len*, tpr?} | fərqli uzunluqlu cərgə qrupları; len avto = tpr × treeGap, redaktə olunan; len < tpr×gap → BLOK (R-29); tpr = ağac/cərgə override (qeyd olunan say təxmini üstələyir, R-16) |
| seksiyalar[] | ədəd(m)[] | kvartal-boyu eninə kəsiklər; qısa cərgə son seksiyaya çatmaya bilər (klip) |
| seksGap | ədəd (m) | texnika dönüş zolağı — torpağa daxil, əkiliyə yox |
| waterSrc | ref | göl |
| meta.tenure* | enum | Mülkiyyət / İcarə |
| meta.leaseFee / leaseStart / leaseEnd / leasePay | ədəd/tarix×2/str | başlama ≤ bitmə BLOK; bitməyə <180 gün → amber |
| matNote | str | sərbəst material qeydi |
| startPoint* | str | başlanğıc nöqtəsi — cərgə 1 haradan sayılır (MƏCBURİ, sərbəst mətn; default tenant-konfiq `cfgStartPoint`; köhnə qeydlərdə fallback «Kənd tərəfi» — konfiq dəyişikliyi tarixi qeydləri yazmasın) — 2026-07-14 |
| history[] | diff[] | R-19 iz (kim/nə vaxt/nə) |

**Tenant konfiqi (Reyestr → Tənzimləmələr — 2026-07-14):** `cfgStartPoint` («Kənd tərəfi») və `cfgRowSpace` (2.2) — YENİ kvartal formasının default-ları (mövcud kvartallara toxunmur); `terminology{l2,l3}` — səviyyə adları artıq SƏRBƏST MƏTN ola bilir (UI əvəzləməsi seçilmiş adla, az-locale formaları; boş → baza ad). Kassa kitabı sıralaması: tarix DESC + eyni gündə yaradılış DESC (backend: `created_at` ikinci açar).

### Əkmə (`userEkmeler[]`)
| Sahə | Tip | Qeyd |
|---|---|---|
| kvartalId* | ref | |
| sort* | str | 1 əkmə = 1 sort |
| rowRanges*[] | [from,to][] | multi-interval; konflikt qaydaları R-15 (carve-out daxil) |
| seksIdx | int? | null = bütöv cərgə; seksiya-scoped bölgü rowSorts-a TÖRƏMƏ düşür |
| plantDateIso* | tarix | > bu gün BLOK (R-17); retro rejim anbara toxunmur, «Yeni əkin» ting çıxarır |
| treeAge | ədəd | sərbəst |
| tpr | ədəd? | interval-səviyyə ağac/cərgə override |
| itki | ayrıca `userLosses[]` | {ekmeId, qty* (≤seçilən cərgələrin canlı sayı; cərgə verilməyibsə ≤əkmə cəmi), reason* (baza kataloq + istifadəçinin əlavə etdikləri — userLossReasons, açıq kataloq), date, row? | rowA?+rowB? (tək cərgə və ya aralıq, əkmənin cərgə intervalından; aralıq sayı cərgələrə BAŞDAN bölünür — UI cərgə xəritəsində «−N itki» + canlı say; audit diff-də «cərgə N»/«cərgə A–B»)} — canlı ağac sayından çıxılır (R-16) |
| lifespanYears / lifespanCustom | ədəd? / bool | məhsuldar ömür (il); boşsa məhsul standartı (`ekmeLifeDef`) — hesabat/şəffaflıq qatı, mayaya girmir (T1 2026-07-10) |

### Material-partiya (`userMaterials[]`)
| Sahə | Tip | Qeyd |
|---|---|---|
| name* / unit* | str | kataloqdan |
| qty* | ədəd | partiya = ayrıca alış sətri (R-08) |
| state* | enum | anbarda / sahədə işlək / yararsız |
| farm* | ref | anbar=bağ (R-23); fallback: kvId→buy.farm→f1 |
| kvId / rowRange | ref/[a,b] | kvartal-quruluş materialları üçün |
| buy? | obyekt | {docNo MA-№, type (Sərmayə/Məsrəf — R-06), pay (Nağd/Köçürmə/Nisyə/Köhnə qeyd), party*, unitPrice, amount, date, tapsiran (R-26), odeyen (pul çıxanda), dueDate (nisyədə MƏCBURİ, keçmiş BLOK — R-28)} |
| xfer? | obyekt | {docNo TR-№, from, to, date, isteyen, veren, srcId, unitPrice} — R-34 transfer izi; `buy` YOXDUR (pul hərəkətsiz, kassa/məsrəf siyahılarına düşmür) |
| cancelled? | {reason,who,when} | R-13; götürülmüş partiya birbaşa ləğv olunmur |
| `matDeltas` | id→Δqty | sərf (R-10) və sayım (R-12) təsirləri |
| `priceOverrides` | id→₼ | retro qiymət — pul hərəkətsiz, yalnız maya |

### İş qeydi (`fwList[]`)
| Sahə | Tip | Qeyd |
|---|---|---|
| docNo* | Sİ-№ | ardıcıl, təkrarsız |
| groupId/groupN/wageShare | — | çoxkvartallı fan-out; haqq qəpik-dəqiq bölünür (R-05/R-11) |
| date* / farm* / block | tarix/ref/str | block = kvartal etiketi MƏTN kimi (kağız-dəftər; araya salmada köhnə ad qalır) |
| type* | kataloq ref | vahid NÖVÜN xüsusiyyətidir; obs=true → müşahidə |
| plan | str | MƏTN — KƏMİYYƏTSİZ (A3); legacy qeydlərdə planQty/planUnit qalır |
| workers[] | {who, count, rate, monthly?, cins?} | kateqoriya kataloqdan; aylıq günəmuzda girmir |
| machineId? | ref | A7 |
| status | enum | gözləyir / tamamlandı / ləğv (legacy: yarımçıq) |
| actual / actualQty | str/ədəd | Tamamlada; yığımda actualQty = Σ sortSplit (R-09) |
| sortSplit? | {sort,qty}[] | yığımda MƏCBURİ — sort-maya yeganə mənbəyi |
| mats? | {srcId, used}[] | Tamamlada birbaşa anbardan (FIFO default; sərf ≤ qalıq CƏMLƏ — R-10) |
| normaAlti? | {reason*, val, avg, unit} | R-27 (MEDIAN); status dəyişmir |
| machineHours? | ədəd | sayğac = baseHours + Σ tamamlanmış saatlar |
| aqreqatId? / driver? | ref / str | D-06/R-39: aqreqat seçilib traktor yoxdursa 422; driver yalnız özügedən texnikada — saatlıq sürücüdə Tamamla ayrıca əmək borcu yaradır (docNo crew qeydindən FƏRQLİ — F-R2) |
| attendees? | ad[] | DAVAMİYYƏT (2026-07-09): Tamamlada işarələnən aylıq işçilər (tam ad; userStaff-a istinad) — hesabat qatı, haqq CƏM qalır; günəmuzd ADSIZdır — workers[].gender + kataloq rate/rateF (cinsə görə qiymət) |

### Maliyyə qeydi (`userFin[]`, kind ilə 4 variant)
| Sahə | Kind | Qeyd |
|---|---|---|
| docNo* | hamısı | GS/MS/SR/KS-№ — təkrarsız |
| farm* = kassa | hamısı | kassa SEÇİLMİR (R-02) |
| product/qty/price/amount/channel/party* | gelir | məhsul canlı əkmədən və ya «Digər» (xəbərdarlıqla) |
| pay | gelir | ödənilib / borc (dueDate* + keçmiş BLOK — R-28) / retro (R-04) |
| odeyen | gelir | NAĞDDA məcburi («Qəbul edən»); borc/retro-da yox (R-26 v4) |
| cat* / party / amount* | xerc | party «veriləcək»də məcburi |
| lines? | xerc | {kvId\|qrup, amount, sort?, rows?}[] — hədəf 3 səviyyə; sort×cərgə uyğunsuzluğu BLOK; null = ümumi bağ → maya hövuzuna çəki payı (R-07) |
| paid / retro | xerc, sermaye | overdraft BLOK yalnız nağdda (R-01); retro pul hərəkətsiz (R-04) |
| tapsiran / odeyen | xerc, sermaye, kassa-çıxış | R-26 v4: verən borc yarananda da; ödəyən yalnız pul çıxanda; «köhnə qeyd»də heç biri |
| machineId? | xerc | yanacaq/təmir texnika kartına cəmlənir (A7) |
| sal? | xerc | {key, month} maaş möhürü — eyni ay dedup; ləğvli möhür sayılmır |
| auto/wkr/srcFw | xerc, sermaye | avto-haqq izi (mənbə Sİ-№); kataloqlara SıZMIR (R-25) |
| op/kassa/kassaTo/debt | kassa | transfer / cixis / medaxil / mexaric; məxaricdə səbəb* |

### Ödəniş (`userPays[]`)
| Sahə | Tip | Qeyd |
|---|---|---|
| docNo* | ÖD-№ | nömrələmə TAM siyahıdan — təkrar istifadə yoxdur (R-24) |
| party* / dir* | str / in\|out | istiqamət balansın işarəsindən (avans geri alına bilir) |
| amount* / kassa* / date* | | date ≥ borc tarixi (hədəflidə qeydin, ümumidə ən köhnə açıq borcun) — R-24; max-üstü → sarı xəbərdarlıq + avans |
| recId/recNo? | ref | HƏDƏFLİ ödəniş — əvvəl öz qeydini örtür, qalan FIFO. **Beh (R-37):** satış/alış nisyəsində avans AVTO hədəfli ÖD kimi yazılır (satışda dir=in, alışda dir=out, recId='mat:…') |
| tapsiran / odeyen* | | çıxışda hər ikisi; girişdə yalnız «Qəbul edən» (R-26) |
| cancelled? | {reason} | giriş-ÖD ləğvi kassa qalığını aşarsa BLOK; ləğv → borc yenidən açılır |

### İşçi-şəxs (`userStaff[]`) · Texnika (`userMachines[]` + `userMachineService[]`) · Tövsiyə (`userAgroTasks[]`)
| Varlıq | Sahələr | Qeyd |
|---|---|---|
| İşçi | name*, surname, position, salary*, payday, farm*, cins*, **isDriver?, payMode (monthly\|hourly), hourRate?** | işçi=bağ (maaş həmişə öz bağının kassasından); off = `userRegOff['workers\|Ad Soyad']` → maaş siyahısından VƏ verən/ödəyən seçimlərindən çıxır (R-25/R-26, F-1). **Sürücü (R-39, 2026-07-17/18):** saatlıq (payMode=hourly) sürücü aylıq maaş + davamiyyət axınlarından ÇIXIR; sürücüdə `position` yazılmır — vəzifə avtomatik «Sürücü» (18.07) |
| Texnika | ad*, nov, model, buyYear, buyPrice*, life, baseHours, nextServiceH, farm*, **kind (ozugeden\|aqreqat), driver?** | sayğac TÖRƏMƏ (baseHours + Σ iş saatları); sayğac ≥ nextServiceH → «BAXIM VAXTIDIR»; amortizasiya düz-xətt — MƏLUMAT, mayaya girmir (R-07). **D-06 (2026-07-17):** aqreqatda motor-saat/baxım YOXDUR (mühərriksiz); iş qeydində traktor+aqreqat CÜTÜ (aqreqat seçilib traktor yoxdursa 422); növ siyahısı sinfə görə + istifadəçi növü (userMachNov); `driver` = təhkim olunmuş sürücü (yalnız özügedən) — iş qeydinə default düşür |
| Baxım | mid*, date*, atH, note*, nextH | nextH → maşının nextServiceH-ını yeniləyir |
| Tövsiyə | farm*, kvId?, text* (≥5), prio (adi/vacib/təcili), status (açıq/görülüb), createdBy, doneBy/doneNote | aqronom yazır; icra bağ rəhbərində («İş qeydinə çevir» prefill / «Görülüb») |

### Reyestr + Audit
| Varlıq | Sahələr | Qeyd |
|---|---|---|
| Partiya | name*, tip (Müştəri/Təchizatçı), phone | |
| Material kataloqu | name*, unit*, minQ?, prep? (bayraq), + preparat sahələri | minQ = minimum qalıq həddi (R-31); `prep` = «Dərman / gübrə» quşu (15.07) — preparat sahələri UI-da yalnız bu seçiləndə açılır və saxlanır |
| İşçi kateqoriyası | name*, ptype, rate (günəmuzdda MƏCBURİ), rateF? | rateF = qadın günlüyü (boşsa rate — kişi qiyməti); cins→qiymət avto — R-32 |
| Kateqoriya | name*, tip (Xərc/Sərmayə/Kanal) | |
| Vahid | name*, short* | |
| Əməliyyat növü | name*, unit\|null (müşahidə), needMat | vahid növün xüsusiyyəti; needMat → Tamamla material qapısı |
| Sort (reyestr) | name*, product*, yetişmə?, saxlama? | base 12 + user (`userRegSorts`); base EDİT yalnız yetişmə/saxlama (`userRegSortEdits[ad]` override — ad+məhsul KİLİDLİ); base SİLİNMİR, yalnız deaktiv (B7/R-33); `_varOff` ad-körpüsü: reyestr TAM adı ↔ kataloq QISA adı (F-8) — ID-əsaslı backend-də körpü LAZIMSIZDIR (R-25) |
| Aktiv bayrağı | `userRegOff['<tab>\|<ad>']` | R-25: backend-də sütun; SİSTEM qeydləri söndürülmür |
| Audit sətri | who, rol, module, action, diff, when | append-only (R-20); pul toxunan qeydlərdə verən/ödəyən/kassa adı/mənbə daxil |

### Preparat sahələri (Material kataloqunun genişlənməsi — §5 PHI modeli; G5 2026-07-13)

> Ayrıca preparat kataloqu YOXDUR — anbar/partiya/FIFO axını (R-08/R-10) eyni qalır; bunlar kataloq qeydinin OPSIONAL sahələridir.

| Sahə | Tip | Qeyd |
|---|---|---|
| phi_gün | int? | yığıma gözləmə (gün) — R-30 mənbəyi; prototipdə kataloq modalında VAR |
| aktiv_maddə | str? | etiket məlumatı (MRL/ixrac hesabatları üçün) |
| doza_norma | ədəd? | etiket norması — prototipdə kataloq modalında VAR (2026-07-15, R-36) |
| doza_vahid | enum? | `ml/100L · q/100L · l/ha · kq/ha` — iki format bir-birinə işçi məhlul həcmi (L/ha) ilə çevrilir |
| rei_saat | int? | REI — çiləmədən sonra sahəyə təkrar giriş (saat) |

### Dərmanlama qeydi əlavələri (İş qeydi `fwList` üstünə — tank mix artıq `mats[]` sətirləridir) — **İCRA OLUNDU 2026-07-15 (R-36): `solL` / `tankN` / `dozaKen`**

| Sahə | Tip | Qeyd |
|---|---|---|
| işçi_məhlul_L | ədəd? | işçi məhlul həcmi (L/ha) — `l/ha ↔ ml/100L` çevrilməsinin açarı |
| tank_sayı | int? | doza təsdiqi / çiləmə kalibrləməsi |
| doza_kənarlaşma_səbəbi | str? | doza etiket normasından kənara çıxanda MƏCBURİ (amber; BLOK YOX — sahib qərarı 2026-07-10; UI İCRA 2026-07-15 — R-36) |

## 1b. 06.10.2026 əlavələri (qəbul meyarlarından sonra §1a-ya köçürüləcək — sxem hələ dəyişə bilər)
- **Aqronom (06.10·5–6):** `userAgroTasks[].{docNo, target, mats[{name,dose,unit}], method, due, eval}` · `userAgTargets[str]` · `fwList[].{agId, agDiff, agNoRec, phiKen}` · `dozaKen.src`.
- **İtki səbəbləri (Task 10):** `userLossReasons[{name, farm}]` (köhnə mətn sətirləri = ümumi) · söndürmə `userRegOff['losses|ad|bağ']`.
- **Yararsız material (Task 9):** `userMaterials[].woMaya{kvId, date, val}` — pul hərəkətsiz, kvartal mayasına (cavan kvartalda sərmayəyə); ziyan variantı `userZiyan` `kvId` ilə.
- **Sürücü (Task 8, 4.A):** `userStaff[].{isDriver, payMode:'daily'|'hourly'|'monthly', dayRate, hourRate}` · avto borc `userFin[].drvDay` (gündə bir dəfə — server unikal açar: sürücü + gün).
- **Xəbərdarlıq (Task 26):** `userAlertSeen{açar: tarix}` — açar = kateqoriya|ikon|rəqəmsiz başlıq; istifadəçi-səviyyəli olmalıdır (serverdə user-id ilə).
- **Gəlir (12.A):** `userFin[gelir].isExport` (İxrac → `dest` məcburi, R-44); `channel` KÖHNƏLMİŞ sahə — yalnız oxunur.
- **Ödəniş qrafiki (Task 24):** `cfgPayCat['kateqoriya|bağ'] = {m:'n', n, start} | {m:'w', days[0–6]}`; due = Sİ-nin günəmuzd sətirlərindəki kateqoriyaların ən erkən növbəti günü; qrafiksiz → `cfgPayOv[tərəf]` → `cfgPayPeriod/cfgPayDay`.
- **Yeni qaydalar:** R-56 cərgə faktı ≤ kvartal (hədəf) cərgə sayı — sərt · R-57 yanacaq hərəkəti tarixi ISO saxlanır (dd.mm.yyyy FIFO sırasını pozurdu) · R-58 məşğul texnika başqa işə — xəbərdarlıq, blok yox.
- **Persist dərsi (06.10):** prototipdə yaddaş açarları əl ilə siyahılanırdı → 5 açar yazılmırdı/oxunmurdu. Server sxemi açıq miqrasiya ilə; hər yeni sahə üçün yazma + oxuma testi.

## 1c. 08.10.2026 əlavələri
- **İş növü qrupu:** `userTasks[].grp` ∈ {adi, su, dg}; baza: Suvarma→su, Dərmanlama/Gübrələmə→dg, qalan→adi; grp-siz köhnə user növü addan tanınır (server miqrasiyada sabitləsin). **R-60** dg qrupunda material sərfi məcburidir (yalnız səbəblə materialsız). Su bloku qrupa bağlıdır (əvvəl ad regex-i idi).
- **Fertiqasiya:** ayrıca növ deyil — `fwList[].fert:true` (su qrupu + material). Köhnə «Fertiqasiya (suvarma+dərman)» növü yalnız tarixi qeydlərdə (`legacyTasks`), yeni seçimlərdə yoxdur. `opForm.kvartals[].fert` → qeydə.
- **Çox-sortlu iş qeydi:** `fwList[].sorts:[str]` (≥2; 1 sort köhnə kimi `sort`); `rows` çox-sortda yazılmır. **R-61** əmək (`userFin.lines`) və material sərfi (maya) sortlar arasında CANLI AĞAC SAYI ilə bölünür (əkmə cərgə ağacları − itki + rowSorts qalığı), qəpik dəqiq, son pay qalıq; ağac 0 → bərabər. Material maya-da işin sortuna hədəflidir (əvvəl ortaq hovuz idi).
- **Aqronom:** `userAgroTasks[].sorts:[str]?` (hamısı/heç biri = bütün kvartal, yazılmır); «İş qeydinə çevir» bir sətir + sorts.
- **Preparat gözləmələri:** `userRegMats[].{phi (gün), reiH (gün, əl işləri), reiM (gün, maşınla — işdə texnika seçilibsə), wash (saat, yağış tipli suvarma; kvartal irrigation «Damla/damcı» → yoxlanmır)}`. **R-62** pozuntu = amber + məcburi səbəb (`fwList[].phiKen{reason,msg}`), blok yox; son gün = vurma tarixi + gün (wash: ceil(saat/24)).

## 2. Qayda kataloqu
## ⭐ 19.10.2026 əlavələri (mənbə: [[Decisions]] 19.10, [[log]] 19.10·1–15)
**Yeni/dəyişən açarlar:** `userFin[].kind:'kassa', op:'sayim', dir:'in'|'out', amount=|fərq|, counted, sysBal` (kassa sayımı) · `userRegParties[].tip:'Torpaq sahibi'` (Kateqoriya sahəsi yoxdur; köhnə «Təchizatçı + nov:'Torpaq sahibi'» miqrasiya ilə köçür) · `kvartal.owner` = torpaq sahibinin adı (köhnə sərbəst mətn toxunulmaz) · `userForecastPrice {kvId: '₼/kq'}` (yalnız `userForecast` tonu olanda).
**Qaydalar (server təkrar icra edir):**
- R-60 Kassa sayımı: fərq ≠ 0 → səbəb məcburi; qeyd qalığı sayılan məbləğə bərabərləşdirir; maya/mənfəətə girmir; kilidli dövrdə blok; yalnız Sahib və Maliyyə «tam» icazəli rol.
- R-61 Tərəf adı bağda TƏK tipə məxsusdur (Müştəri / Təchizatçı / Torpaq sahibi; `_nrmNm` normallaşdırması) — yaratma və ad dəyişmədə sərt blok. Səbəb: balans (ad, bağ) açarı ilə aparılır.
- R-62 Torpaq sahibinə nisyə məsrəf/ödəniş — balans tipi «Torpaq sahibi».
- R-63 Pul görməyən rol (Maliyyə icazəsi 0) ixracda maliyyə/maya/audit fayllarını ala bilməz; digər ixraclardan ₼ sütunları çıxarılır.
- R-64 Forma sahələri: telefon yalnız rəqəm/+/boşluq/()-; rəqəm sahələri mənfi qəbul etmir; qeyd/səbəb mətnləri LİMİTSİZ (server də kəsməməlidir).
- Çiləmə jurnalı ixracı: tamamlanmış dərman-gübrə işlərinin preparat sətirləri (inventar/ting yox); təhlükəsiz yığım = iş tarixi + PHI.

## ⭐ 18.10.2026 əlavələri (backend vault ↔ prototip uz laşması; mənbə: [[Decisions]] 18.10, [[log]] 18.10·6–26)
**Yeni/dəyişən açarlar:** `cfgLockByFarm {farmId: iso}` (köhnə `cfgLockDate` xəritə yoxdursa hamısına) · `cfgDozaPctF`/`cfgNormPctF {farmId: %}` (qlobal fallback) · `userStaff[].leftOn` (iso) · `fwList[].phiDone {reason,who,when}` · `userFin[gelir].phiKen {reason, export, hv[]}` · `userKvartals[].leaseHa` · `userOpMoneyMask` (birdəfəlik miqrasiya bayrağı).
**Qaydalar (server təkrar icra edir):**
- Kilid bağ-bağ; hər yazı QEYDİN bağının kilidinə baxır (transfer: hər iki bağ). Gözləyən (materialsız) işin ləğvi kiliddən keçir. Toplu qiymət: bağlı dövrdə sərf olunmuş partiyaya — sərt blok.
- Avans: maaş hesablanarkən işçinin bağdakı müsbət balansı default ödənişdən çıxılır, FIFO allokator bağlayır.
- İşdən çıxma: çıxdığı ay maaş siyahısında, `leftOn < bu gün` → bütün işçi seçimlərindən düşür.
- Tamamlanmış işi olan iş növünün vahidi dəyişmir (sərt). REI planda amber (gözləyən dərman işinin preparatı tövsiyədən).
- PHI pozulmuş yığımın satışı: ixracda da BLOK YOX — amber + məcburi səbəb; FIFO aralığı (sortun sezon yığımları tarix sırası ilə, satışlar ardıcıl) PHI partiyasına düşəndə; alış lotundan satış yoxlanmır; `phiDone` olan yığım yoxlanmır.
- Material FIFO = alış tarixi (sabit sort). Dublikat: i/ı/İ/I, ə/e, boşluq/defis bir (`_nrmNm`); dublikat yazılanda MÖVCUD ad seçilir.
- Haqq (günəmuzd/sürücü/yanacaq) işin günü ilə (gələcək plan bu gün tamamlanırsa — bu gün).
- Sərt bloklar: silinmiş/deaktiv tərəfin BALANSINA təsir edən sənədin ləğvi · yanacaq verilmiş gözləyən işin ləğvi · bağlararası köçürmə ləğvi scope-da iki bağ yoxdursa · qalığı olan materialın silinməsi · iş qeydi olan əkmənin silinməsi (arxiv yolu).
- Operator tarifi dəyişir; kateqoriyadan fərq auditdə. Pul görünməsi = Sahib və ya rolda Maliyyə icazəsi (`canSeeMoney`); Operator default görmür, Sahib matrisdən açır. Aqronom: Xəbərdarlıqlar baxır (Maliyyə sətirləri gizli).
- Doza kənarı Xəbərdarlıqda sezon açıq olduqca; norma altı 7 gün; qeyd ömürlük.
- Satışın sezonu: lotdan → lotun tarixi; lotsuz → satış tarixi; sezon açarı sort→bitki.
- İcarə: illik = haqq × müqavilə ha (yoxdursa sistem); fərq >2% amber. «Aylıq» icarə ödənişi yeni seçimdə yoxdur.
- İtki düzəlişi = ləğv (səbəb + audit), sonra yenisi.
- Davamiyyət təsdiqi prototipdə YOXDUR (kilid «açıq işlər» sayında yoxdur) — backend §41-də varsa server tərəfdə qalır.

## ⭐ BİZNES QAYDASI — bağ sayı = lisenziya (17.08; axın kodlandı 28.08)
- **Bağ yaratmaq lisenziya hüququdur:** hər yeni bağ = yeni biznes = əlavə ödəniş. Müştəriyə verilmiş limit qədər bağ yaradıla bilər (`farmLimit: N` — lisenziya parametri, MÜŞTƏRİ HESABI səviyyəsində saxlanılır). Limit dolanda «Yeni bağ yarat» satış-nöqtəsinə çevrilir (əlaqə + açar daxiletməsi). Prototip axını 28.08-də kodlandı — aşağıdakı R-50/R-51 server qaydalarıdır.
- **R-50 Lisenziya açarı SERVER-də yoxlanılır və MÜŞTƏRİYƏ BAĞLIDIR:** açar satış anında konkret müştəri hesabına (tenant-id) bağlanır — başqa hesabda ümumiyyətlə TANINMIR («düzgün açar, amma sənin deyil» halı yoxdur; cavab: «açar bu hesaba aid deyil»). Açar BİRDƏFƏLİKDİR: server istifadə anını (kim · nə vaxt · köhnə limit → yeni limit) qeyd edir; təkrar istifadə hər hansı hesabda RƏDD olunur. Prototipdəki format-yoxlama (AGRI-XXXX-N) və localStorage `userUsedKeys` siyahısı YALNIZ NÜMAYİŞDİR — müdafiə xətti deyil (baş qayda: client yoxlaması UX-dır). DƏLƏDUZLUQ SSENARİSİ (sahib, 28.08): müştəri açarla limiti artırıb açarı dostuna ötürür — dostun hesabında açar tanınmamalıdır.
- **R-51 Limit aktiv bağ sayından az ola bilməz:** endirmə açarı/əməliyyatı yalnız `yeniLimit ≥ aktiv bağ sayı` halında qəbul edilir; əks haldə əvvəl bağ bağlanmalı/silinməlidir. Limit dəyişikliyi həmişə auditə düşür (kim · açar · köhnə→yeni).

## ⭐ DÖVR KİLİDİ (28.08 — prototipdə tam əhatə ilə kodlandı)
> **25.09 sübut (Agromanager N8):** onlarda «ödənildi, geri qaytarılmaz» əmək haqqı vərəqəsi `Edit/{id}` URL-i ilə açıldı və məbləği səssizcə dəyişdi — kilid yalnız UI-da idi. Bizim bütün kilidlər (R-52, R-01, ləğv) serverdə yazma anında yoxlanmalıdır; birbaşa API çağırışı UI yolundan güclü olmamalıdır.
> **R-05a Rəqəm daxiletməsi (25.09):** server də prototipin `_pnum` qaydasını təkrarlayır (vergül/nöqtə onluq, mininlik boşluq/ayırıcı); anlaşılmayan dəyər 0-a çevrilmir, **xəta** qaytarılır. Səbəb: N8-də «12,5» → 125 və «1234.5» → 0 səssiz çevrildi.
- **R-52 Dövr kilidi SERVER-də təkrar icra olunur:** `cfgLockDate` (ISO tarix; boş = kilid yox) və əvvəli bağlı dövrdür. Effektiv tarixi ≤ kilid olan HƏR yazı RƏDD edilir: yeni qeyd (gəlir · məsrəf · sərmayə · ödəniş · kassa · anbar alışı/transferi · yanacaq · tara · ziyan · davamiyyət · sahə işi), mövcud qeydin tarix dəyişimi (hər iki uç: köhnə VƏ yeni tarix), ləğv/void, bağlı-dövr tarixli gözləyən işin tamamlanması (sərf/yığım o dövrün mayasını dəyişir). Kilidi yalnız Sahib qoyur/götürür; hər dəyişiklik auditə (kim · köhnə→yeni). Sənaye paraleli: NetSuite/QuickBooks closing date; geələcək düzəlişlər bağlı dövrə yox, CARİ dövrə yazılır (Business Central prinsipi).

**Pul:**
- **R-01 Kassa mənfiyə düşə bilməz.** Çıxış yaradan hər yol bloklanır: nağd məsrəf/sərmayə, kassa çıxışları (köçürmə/çıxış/məxaric), «Ödə», Tamamlamada «haqq verildi», maaş «ödənildi» (bağ-bağ cəmlə), pulu artıq xərclənmiş nağd gəlirin ləğvi. Çıxış yolu: «veriləcək» və ya əvvəl bağlararası köçürmə.
- **R-02 Kassa seçilmir** — pul həmişə qeydin bağının kassasından; köçürmə = «pul gətir/göndər» + bağlararası alacaq/verəcək.
- **R-03 Nisyə FIFO bağlanır** (ən köhnə satışdan); artıq ödəniş müştəri balansını azaldır.
- **R-04 Retro («köhnə qeyd»)**: siyahıya və mayaya düşür, kassaya və borca TOXUNMUR; overdraft yoxlanmır; ləğvi də kassa yoxlamasız.
- **R-05 Bölgülər qəpik-dəqiqdir**: ilk N−1 pay = round2(cəm/N), sonuncu = qalıq — yuvarlaqlama pul yaratmır/itirmir.
- **R-06 Capex təsnifatdır**: miqdarlı mal YALNIZ anbar alışından (təsnifatla Sərmayə/Məsrəf siyahısına avto düşür); «Yeni sərmayə» yalnız miqdarsız qoyuluşlar; bağ-salınma işçiliyi kapitallaşdırıla bilər (Tamamlama axınında seçim).

**Maya:**
- **R-07 Maya = sezon xərcləri ÷ yığım çəkisi** (bağın sezon başlanğıcından); hədəfli xərc öz sortuna/cərgəsinə, ortaq xərc yığım çəki payı ilə; iki səviyyə (kvartal-sort + bağ-sort); sərmayə girmir; 4 onluq. Statik maya rəqəmi YOXDUR — data yoxdursa «—».
- **R-07a Sezon (23.09):** açar `(bağ, məhsul)`; sətir {id, start, end|null, status open|closed, closedBy/At, closeReason, denomSuspect?, sortDone{sort:ISO}, zyAuto?, prevClose?}; xronoloji, boşluqsuz (bağlama son+1 gündən yeni sezonu açır). Bağlama/yenidən açma yalnız Sahib; yenidən açma yalnız son bağlı sezon (növbəti silinir). Hər qeyd TARİXİNƏ görə öz sezonuna düşür; maya «baxılan» sezon üçün hesablanır (default açıq; arxiv seçimi).
- **R-07b Ortaq xərc bölgüsü = HEKTAR:** bağ-ümumi xərc, qrup xərci, kvartalsız yanacaq → həmin tarixdə sezonu olan kvartallara ha payı ilə; kvartal DAXİLİNDƏ sortlara yığım çəkisi; maya məxrəci = yığılan kq.
- **R-07c Məcburi artıq sərf** (doza normadan artıq) məhsulun mayasına daxildir (IAS 2 normal itki), izahatda ayrıca tip ilə.
- **R-07d Yığımsız sezon** (0 kq) bağlananda xərc avto Ziyan qeydi; yenidən açma silir.
- **R-07e Cavan kvartal = sərmayə (IAS 16):** `userKvMature{kvId:il}` və ya default (ən erkən əkmə ili + N−1; Alma intensiv 3 / ənənəvi 5, Şaftalı 3, digər 3); baxılan sezonun başlanğıc ili < il → kvartalın bütün xərci sort mayasına girmir, «cavan bağ qoyuluşu» (törəmə, pul hərəkəti yox). v2: çoxillik cəm + amortizasiya.
- **R-07g Yığımdan sonrakı xərc (30.10):** `sortDone[sort]=D` olan sortda `date > D` VƏ sahə tipli xərc (Qablaşdırma/Logistika/tara amort./yığım işinin sərfi+`srcFw` əməyi XARİC) o sorta düşən hissəsi (birbaşa + kvartal hovuzunun kq payı + bağ hovuzunun ha→kq payı) bu sezon mayasından ÇIXIR; bağlanmada `carryOut{"kvId|sort":₼}` sezon sətrinə yazılır, növbəti sezonda həmin kvartal·sorta birbaşa xərc (ikinci dəfə ötürülmür); reopen silir. Yığımsız sezonun Ziyan məbləği (R-07d) ötürülən hissəsiz hesablanır.
- **R-07f Sort yığım pəncərəsi:** `userSortWin{"bağ|sort":{from:MM-DD,to:MM-DD}}` — yalnız siqnal (kənar yığım amber), sezon sərhədi DEYİL. Bağlı sezona gec qeyd: amber + səbəb məcburi (server: 422 səbəbsiz).
- **R-41a əlavə:** xərc yalnız ÖZ bağının lotuna bağlana bilər (başqa bağ → 422).
- **R-08 Sərf mənbə partiyasının qiyməti ilə** qiymətləndirilir (default götürmə = ən köhnə partiya, FIFO); qiymətsiz mənbədən sərf susqun 0 deyil — «maya NATAMAMDIR» xəbərdarlığı + Toplu qiymət yolu.
- **R-09 Yığım faktı = sort sətirlərinin cəmi** (bölgü məcburi) — sort-maya yalnız buradan.

**Anbar:**
- **R-10 Material dövrəsi (2026-07-07 YENİLƏNİB)**: hər şey əvvəl anbara; sərf YALNIZ Tamamlamada, birbaşa anbardan — partiya seçimi (default ən köhnə, FIFO), sərf ≤ anbar qalığı (eyni partiyadan sərflər CƏMLƏ yoxlanır). Səhər götürmə/qaytarma dövrəsi LƏĞV OLUNUB. İş həcmi ≠ material sərfi (iki ayrı rəqəm, iki ayrı vahid).
- **R-11 Çoxkvartallı iş (2026-07-07 yenilənib)**: günəmuzd haqqı kvartal sətirlərinə bərabər bölünür (R-05 ilə); hər jurnal sətri öz payını daşıyır; material sərfi hər sətrin ÖZ Tamamlasında yazılır — material bölgüsü YOXDUR.
- **R-12 Sayım yalnız «Anbarda»** vəziyyətinə; əskik köhnə partiyadan FIFO silinir, artıq ilk partiyaya; PULA TOXUNMUR; fərq varsa səbəb ≥3 hərf; hər sayım (uyğun olsa belə) auditə.
- **R-13 Alışın düzəlişi yoxdur** — səbəblə ləğv (kassa/borc/anbar təsiri avto geri; siyahıda üstüxətli qalır) + yenidən yaz; sahəyə götürülmüş partiya birbaşa ləğv olunmur. **Əlavə (2026-07-10, F-7):** ləğv sətri BÜTÜN siyahılarda görünür — Sərmayə-tip alış/qeyd də üstüxətli + «ləğv» çipi + səbəblə QALIR (Məsrəf pariteti); ləğvlilər cəmlərə/barlara girmir; ləğvli sətirdə «Ödə»/«Ləğv» sönülüdür.
- **R-23 Anbar bağ-bağ ayrıdır** (kassa=bağ ilə simmetrik): alış aktiv bağın anbarına; iş qeydi yalnız öz bağının anbarından götürür; ting yoxlaması əkmənin bağına; sayım bir bağın anbarı seçiləndə mümkündür; anbarlar arası köçürmə axını MVP-də yoxdur (backend: stok-transfer = kassa köçürməsi analoqu, iki tərəfli iz).
- **R-24 Ödəniş həyat dövrəsi (2026-07-07 gənişləndi)**: ödənişlər tərəf üzrə bağlanır; qeydlərin «veriləcək/qismən/ödənilib» statusu SAXLANMIR — canlı balansdan törəyir. YENİ: sətirdən «Ödə» HƏDƏFLİDİR (`recId`) — əvvəl öz qeydini örtür, qalan ümumi ödənişlər köhnədən-yeniyə (FIFO) bölünür (anonim briqada tərəflərində FIFO çaşdırıcı idi). Qalıqdan artIq ödəniş BLOKLANMIR — sarı xəbərdarlıqla avans kimi balınsa düşür; təchizatçının müsbət balansı (avans) «Ödəniş al» ilə geri alınır (istiqamət balans işarəsindən). Ödənişi olan borc qeydi birbaşa ləğv olunmur: əvvəl ödəniş ləğvi (səbəblə; giriş-ödənişin ləğvi kassa qalığını aşarsa blok), sonra qeyd. Aylıq maaş həmişə işçinin öz bağının kassasından. Sənəd №-ləri (ÖD daxil) heç vaxt təkrar istifadə olunmur. **Əlavə (2026-07-08, O1):** təmiz avans geri-alınmasında («Ödəniş al», açıq borc yox) minimum tarix = avansı yaradan son ÇIXIŞ ödənişinin tarixi — avans yox ikən geri-alma yazıla bilməz.
- **R-25 Kataloqlar reyestrdən qidalanır** — maliyyə qeydlərinin tərəf mətnləri kataloq deyil (əmək tərəfləri təchizatçı siyahısına düşmür). **Əlavə (2026-07-07):** backend-də kataloq istinadları AD-la yox, **ID ilə** qurulmalıdır — prototip qeydləri ad-əsaslı yazdığı üçün ad redaktəsi (rename) QƏSDƏN yoxdur (köhnə qeydlər yetim qalardı; həll: söndür + yenisini yarat). ID-əsaslı modeldə rename təhlükəsiz olur və AÇILMALIDIR. Kataloq qeydinin `aktiv` bayrağı (userRegOff analoqu) sxemə daxildir; SİSTEM qeydləri («Əmək», «Bağ salınma işçiliyi — podratçı» kateqoriyaları, «Məhsul yığımı» əməliyyatı, sortlar) deaktiv edilə bilməz — avto axınlar və torpaq qeydləri onlara yazır. Söndürülmüş aylıq işçi maaş hesablanmasına düşmür (işdən ayrılma semantikası). **Əlavə (2026-07-10, F-8):** sort kataloqu da aktiv-bayraq daşıyır — base sortlar DAXİL («bu sortu daha əkmirik» yolu); söndürülmüş sort yalnız YENİ əkmə seçimlərindən çıxır, tarixi əkmə/çip/tarixçə toxunulmaz. Prototip körpüsü `_varOff` (reyestr TAM adı ↔ kataloq QISA adı) ID-əsaslı backend-də LAZIMSIZDIR.
- **R-26 İki şəxs qaydası (2026-07-07, v4 — YEKUN)**: «ödəyən/qəbul edən» yalnız PUL HƏRƏKƏT EDƏNDƏ məcburidir (nağd xərc/sərmayə/alış, «Ödə» və «ödəniş al», maaş ödənildi, haqq verildi, məxaric, köçürmə); «tapşırıq verən» isə borc YARANANDA da məcburidir (öhdəliyi kim yaradıb — veriləcək/nisyə daxil) — ödəyən sonra ÖD qəbzində yazılır (zəncir: borcda verən → ödənişdə verən+ödəyən). Gəlirdə tapşırıq verən yoxdur — nağdda «Qəbul edən» məcburi. «Köhnə qeyd»də heç biri (tarixi bərpa). Hər ikisi SEÇİMDİR (istifadəçilər + İşçilər reyestri); sistemə yazan profildən ayrıca iz (`who`). Hər pul tarixçəsində görünür. Operator istisnası: onun tamamlamasında haqq bölməsi yoxdur (rol axını). **Əlavə (2026-07-08, F-1):** söndürülmüş (işdən ayrılmış) işçi verən/ödəyən seçim siyahılarına DÜŞMÜR (R-25 aktiv-bayrağının şəxslərə tətbiqi); tarixi qeydlərdə ad qalır. **Əlavə (2026-07-10, F-6):** kassa köçürməsində HƏR İKİ istiqamətdə («pul gətir» daxil) tapşıran+ödəyən MƏCBURİDİR — transfer pul hərəkətidir, şəxssiz keçə bilməz.
- **R-27 Norma nəzarəti (2026-07-07; düzəliş: MEDIAN)**: norma = son 10 tamamlanmış qeydin adam-gün məhsuldarlığının MEDIANI (fakt ÷ briqada nəfər sayı; eyni iş növü + bağ + VAHİD; ləğv/gözləyir/müşahidə sayılmır) — median kənar test dəyərlərinə davamlıdır; <5 qeyd → nəzarət passiv; fakt < median × 0.8 → «norma altı» bayrağı + səbəb ≥3 hərf MƏCBURİ; status dəyişmir; bayraq + səbəb jurnalda/auditdə görünür.
- **R-28 Nisyə tarixlidir (2026-07-07)**: nisyə satış və nisyə alış (təchizatçı borcu) `gözlənilən ödəniş tarixi` daşıyır (məcburi, KEÇMİŞ OLA BİLMƏZ — blok); tarix keçib + balans açıq → «gecikib N gün» siqnalı (blok yox).
- **R-29 Cərgə həndəsəsi (2026-07-07)**: cərgə uzunluğu ≥ ağac sayı × ara məsafə; əks halda saxlama BLOKlanır (izahla). Uzunluq default avto = ağac × ara, əl ilə artırıla bilər.

**Torpaq / əkmə:**
- **R-14 İyerarxiya**: Bağ → (meyvə qrupu — törəmə ad qatı) → Kvartal → Seksiya → Cərgə; sort və məhsul (cərgə × seksiya) SEQMENTİNDƏ həll olunur; kvartal №-si meyvə qrupu daxilində.
- **R-15 Əkmə konflikti**: eyni seqmentdə eyni sort təkrar yazılmır (blok); fərqli sort yalnız əl-sayı ilə ƏLAVƏ olunur (D-01 v2 2026-07-22: İSTƏNİLƏN kvartalda — seksiyasız/seksiyalı, bütöv-cərgə/seksiya hədəfli; cərgədə N sort, rowSorts törəməsi baza+user qeydlərdən; seksiyalıda bütöv-cərgə əlavəsi displeydə 1-ci seksiya xanasında; tutum aşımı xəbərdarlıqdır, blok deyil — interplanting); qısa cərgə çatmadığı seksiyaya əkilə bilməz (blok); whole-row qeydin üstünə seksiya-scoped yeni qeyd = avto carve-out (auditlə).
- **R-16 Say = fakt**: boş seksiya 0 ağac; tutum ayrıca «≈» ilə; qeyd olunan say həndəsi təxmini HƏR YERDƏ üstələyir; itki əkmə səviyyəsində çıxılır.

**Tarix:**
- **R-17** Əkmə tarixi > bu gün → BLOK. «Məhsul yığımı» tarixi kvartalın ən erkən əkmə tarixindən əvvəl → BLOK. Tərs filtr aralığı → xəbərdarlıq (blok yox). Gələcək tarixli iş PLANI icazəlidir (sabaha plan realdır).

**İz / dəyişməzlik:**
- **R-18 Günlük iş qeydləri dəyişməzdir**; ləğv səbəblə (jurnalda qalır, təsirlər geri); davam = YENİ qeyd, mənbə Sİ-№ istinadı ilə, plan = qalıq.
- **R-19 Master data redaktə olunur, iz məcburidir**: yaradan/redaktor profildən (yazıla bilməz), diff history + audit; kvartal redaktəsi əkmələrə dəyəndə impact-gate (klip/sil/yenidən təyin; məhsul dəyişməsi əkmə varsa hard blok).
- **R-20 Audit append-only.**

**Rol:**
- **R-21 Operator (briqadir)**: yalnız Sahə işləri + Anbar (baxış/götürmə); alış, sayım, maliyyə yox; Tamamlamada haqq addımı yox → avto «veriləcək», ödənişi sahib-müdür bağlayır. Serverdə real RBAC + bağ scope MƏCBURİ (client-də yalnız UI gizlətməsidir).

**Giriş təmizliyi:**
- **R-22** Ədədi girişlərdə mənfi kəsilir (keydown + paste + API səviyyəsi); dəyəri 0 olan xana fokusda seçilir.

**Anbar / hesabat / kataloq — yeni qaydalar (rəsmi nömrələnmə 2026-07-13; icra tarixləri qeyddə):**
- **R-31 Min-qalıq xəbərdarlığı (icra 2026-07-09):** kataloq qeydində `minQ?`; hər bağ üzrə «anbarda» qalıq CƏMİ < minQ → Xəbərdarlıqlar tabında «Anbar» siqnalı (BLOK YOX). **D-13 əlavəsi (2026-07-17):** anbar GÖRÜNÜŞÜ 4 kateqoriyaya bölünür (İnventar · Gübrə-dərman · Ting · Texnika&Aqreqat — ad-heuristika `matCatOf`) — data modeli DƏYİŞMİR, təsnifat qatıdır; Texnika&Aqreqat çipi REYESTRƏ GÜZGÜdür (fiziki maşın anbar stoku kimi İKİNCİ dəfə sayılmır — ikili uçot qadağası). Siqnal canlı TÖRƏMƏDİR — saxlanmır; serverdə eyni sorğu ilə hesablanır.
- **R-32 Davamiyyət modeli (icra 2026-07-09; F-5 düzəlişi 2026-07-10):** günəmuzd işçilər ADSIZdır — briqada sətri {kateqoriya, cins?, say, qiymət}; qiymət CİNSƏ görə kataloqdan AVTO doldurulur (kişi = rate, qadın = rateF, rateF boşsa rate; əl düzəlişi qalır); `workers[].gender` qeydə YAZILIR (F-5). Aylıq işçilər ADBAAD — `attendees[]` AXŞAM Tamamlada işarələnir (tam ad, userStaff istinadı). Ödəniş CƏM qalır — attendees/gender YALNIZ hesabat qatıdır (işçi-işçi aylıq xülasə + günlük tabel + «gün · iş sayı»); mayaya təsiri yoxdur.
- **R-33 Silinmə-surət + açar təmizliyi (icra 2026-07-10):** kataloq qeydinin silinməsi auditə qeydin SAHƏ-SAHƏ SURƏTİ ilə düşür (append-only iz — R-20; sahib qərarı f: «silinmə izi loglarda qalmalıdır»); qeydin aktiv-bayraq açarı (`userRegOff` analoqu) silinmə anında TƏMİZLƏNİR — orfan açar qalmır; base/sistem qeydləri SİLİNMİR — yalnız deaktiv (soft-delete üstün — MDM praktikası); silinmiş qeydə tarixi istinadlar toxunulmaz (kağız-dəftər).

- **R-34 Anbarlararası material transferi (icra 2026-07-14, sahib tapşırığı):** yalnız «anbarda» qalıq bağdan-bağa daşınır (0 < qty ≤ CANLI qalıq — 409; from ≠ to — 422; qismən OLAR — partiyalar FIFO bölünür, ən köhnə əvvəl). Hər çıxan partiya payı alan bağda ÖZ vahid qiyməti ilə YENİ partiya olur (maya mənbəyi dəyişmir — R-08); Σ(pay × qiymət) qədər bağlararası borc qeydi (`kind:'anbar', op:'transfer', debt:true`, TR-№) — alan bağ verənə verəcəkli (kassa köçürməsindəki borc münasibətinin QEYRİ-NAĞD əkizi; **kassa balanslarına TOXUNMUR** — ledger 'anbar' növünü kassa hesabına buraxmır). Qiymətsiz pay borca girmir (dəyər 0 → borc qeydi yaranmır — R-08 dürüstlük prinsipi, UI amber hint). Şəxslər MƏCBURİ (R-26 ruhu): `isteyen` (alan bağ) + `veren` (göndərən bağ) — 422. Ting + törəmə ağac sətirləri transferdən kənar; «sahədə işlək»/«yararsız» daşınmır. Audit tam diff (R-20). LƏĞV yolu YOXDUR — səhv əks-transferlə düzəldilir (kassa köçürməsi paraleli).

- **R-35 Bağ-scoped balanslar + bağlararası NETTİNQ (icra 2026-07-14, sahibin 6 taskı):** (a) tərəf balansları (party, BAĞ) açarı ilə aparılır — borc qeydi öz bağına (qeyd.farm / buy.farm), ödəniş öz kassasının bağına yazılır; nisyə FIFO bağlanması və R-24 allokasiyası da (party, bağ) hövzəsində — çarpaz-bağ ödəniş digər bağın borcunu örtmür (hər bağ ayrı biznes; farmsız legacy qeydlər f1). Bütün alacaq/verəcək görünüşləri seçilmiş bağa süzülür. (b) Bağlararası borc CÜT-CÜT NET: Σ(A→B borclu transferlər) − Σ(B→A) — kassa köçürmələri və R-34 material transferləri BİR hövzədə; qaytarma = əks köçürmə (ayrıca «borc ödəmə» sənədi YOXDUR); konsolidə səviyyədə alacaq=verəcək (net-0 dürüstlüyü). (c) Satış-kanal statistikası satış qeydlərindən TÖRƏMƏDİR (ayrıca saxlanmır). (d) «Gecikmiş alacaq» siqnalı = vaxtı keçmiş nisyələr (R-28 dueDate), bağ-scoped. Server: balans endpoint-ləri farm parametri TƏLƏB EDİR; bağlararası hesabat üçün transferlər cüt üzrə aqreqasiya olunur. (e) ŞƏXS SEÇİMLƏRİ (2026-07-14, sahib sualı 2): tapşıran/ödəyən/istəyən/təhvil verən siyahıları QEYDİN BAĞINA süzülür — sistem istifadəçisi scope-u («Bütün bağlar» hər yerdə) və ya işçinin farm-ı (R-26 dəqiqləşməsi); maaş (çox-bağlı) və kassa köçürməsi (iki bağ) süzgəcsiz. (f) Ödəniş qəbzləri reyestri (ÖD) kassa kitabından AYRI qalır: ləğv yalnız qəbzdən, ləğvlilər reyestrdə üstüxətli; kitab ledger-in sətir-sətir izahıdır.

- **R-36 Doza kənarlaşması (icra 2026-07-15; sahib qərarı 2026-07-10 — XƏBƏRDARLIQ + MƏCBURİ SƏBƏB, sərt blok HEÇ VAXT):** kataloq qeydində `doza_norma?` + `doza_vahid?` (ml/100L · q/100L · l/ha · kq/ha). Tamamlada hər dozalı sərf üçün faktiki doza: **/100L norması** → işçi məhlul (`solL`, cəm su L) YAZILANDA fakt qatılıq = sərf(ml|q) ÷ su(L) × 100 — məhlul yoxdursa yoxlama APARILMIR («eyni vahiddə müqayisə» prinsipi, aqronom formu təklif A); **/ha norması** → kvartal sahəsi ilə (fakt = sərf ÷ ha, `kvAreaOf`; «bütün kvartal» fərziyyəsi UI-da açıq deyilir — qismən çiləmədə yalan siqnal riski mətnlə qorunur). |fakt − norma| ÷ norma > `cfgDozaPct` (global konfiq, Tənzimləmələr, default ±20% — aqronom cavabı ilə dəqiqləşəcək; hələlik BİR global faiz, preparat-preparat override gələcək ehtiyacdır) → amber + səbəb MƏCBURİ (≥3 hərf, save qapısı); qeydə `dozaKen{reason, limit, items[{name, act, norm, u, pct}]}` + `solL?`/`tankN?` yazılır; jurnal çipi + status filtri + detal sətri + Xəbərdarlıqlar siqnalı; audit tam mətnlə. **Sahə dəqiqləşməsi (15.07):** iş qeydində `rows` intervals varsa /ha yoxlaması kvartalın tam sahəsi ilə yox, HƏMİN cərgələrin real sahəsi ilə aparılır (Σ landLen × rowSpace). Server: eyni hesablama + kənarlaşmada səbəbsiz Tamamla → 422; vahid çevrilmələri (l↔ml, kq↔q) server tərəfdə təkrarlanır.

- **R-37 Beh — nisyədə avans (icra 2026-07-17, S2c; sahib istəyi):** satış VƏ alış nisyəsində opsional «Beh»: qeyd TAM məbləğlə borc yazılır + beh AVTO HƏDƏFLİ ÖD (satışda dir=in · recId=satış; alışda dir=out · recId='mat:…') dərhal kassaya işləyir → qeyd «qismən ödənilib», qalıq nisyədə (F-N6 rezerv modeli — beh MƏHZ öz qeydini örtür, FIFO pozulmur). Validasiya (server təkrarı): 0 < beh < qeyd məbləği (beh ≥ məbləğ → 422 «nağd seçin»); alışda beh ≤ kassa qalığı (R-01); beh > 0 → satışda «Qəbul edən», alışda «Ödəyən» (D-10 siyahısı) MƏCBURİ (R-26). Ləğv zənciri: əvvəl ÖD, sonra qeyd (R-24 pariteti); beh-li qeydin birbaşa ləğvi amber xəbərdarlıqla keçir (F-S3 — pul avansa çevrilir).

- **R-38 İşçi ödəniş qrafiki (icra 2026-07-17, S2d; sahib təsdiqi):** işçi/briqada borclarına due QEYD-QEYD YAZILMIR — qrafikdən TÖRƏYİR: konfiq dövr (həftəlik / 2 həftəlik / aylıq) + gün (default Cümə); due = qeyd tarixindən sonrakı ilk qrafik günü. Tərəf-səviyyəli override (`cfgPayOv[party]`, defolta qayıdanda silinir, audit izi). Bundan avto törəyənlər: gecikmə çipləri · «BU GÜN işçi ödəniş günüdür» siqnalı (yalnız həmin gün) · tarix-aralığı cəmləri. Aylıq maaşlılara TƏSİR ETMİR (öz ay mexanizmi).

- **R-53 Kassa icazəsi (30.09, Task 5; D-10-u ƏVƏZ EDİR):** icazə = (şəxs, bağ, istiqamət out|in), default YOX; Sahib rolu həmişə. Pul-çıxan qeyddə «ödəyən», pul-girən qeyddə «qəbul edən» icazəsizdirsə 403. Bağlararası köçürmədə göndərən yalnız sistem istifadəçisi (işçi qeydi → 422). İcazəni yalnız Sahib dəyişir; audit. Prototip açarı: `userRegOff['kperm|out|Ad|f1']=1` → server: `kassa_permissions(person_id, farm_id, dir)` — ad yox, ID (Task 11).

- **R-54 Dövr kilidi həvaləsi (30.09, Task 25; R-52-yə əlavə):** `lock_managers(person_id)` — yalnız Sahib təyin edir. Həvalə alan: yeni kilid > köhnə kilid olmalıdır (əks halda 403); kilidi geri çəkmək / boşaltmaq yalnız Sahib + `reason` (≥5) məcburi (422). Həvalə alanın dəyişikliyi Sahibə bildiriş (oxunmamış → Xəbərdarlıq). Modul RBAC «yalnız baxır» olsa da həvalə yazısı keçir.

- **R-55 Reyestr istinadı ID ilə (30.09, Task 11):** serverdə qeydlər tərəf/kateqoriya/material/sort-a `*_id` ilə bağlanır; qeyddə yazılma anındakı ad `*_name_snapshot` kimi saxlanır (kağız-dəftər). Hesabat ID üzrə toplayır. Prototipdəki `userRenames` {k, farm, o, n} miqrasiyada ad→ID xəritəsi kimi istifadə olunur (zəncir: o→n→n2).

- **R-39 Sürücü əməyi (icra 2026-07-17/18):** texnika işçisi = İşçi qeydində `isDriver` + `payMode` (aylıq / saatlıq) + `hourRate` (₼/motor-saat). İş qeydində özügedən texnika seçiləndə `driver` (default təhkimatdan, dəyişdirilə bilər). Tamamlada saatlıq sürücü → motor-saat × hourRate = AYRICA əmək borc qeydi (party=sürücü, wkr, paid:false, due R-38 qrafikindən); aylıq sürücüdə motor-saat yalnız sayğac ölçüsü. **F-R2 (18.07):** fəhlə + sürücü avto-qeydlərinin sənəd №-ləri UNİKAL və ardıcıl olmalıdır (server: nömrələmə tranzaksiya içində, əvvəlki qeyd sayılmaqla). Saatlıq sürücü aylıq-maaş və davamiyyət axınlarından ÇIXARILIR.

- **F-R1 düzəlişi (18.07, A6/D-19 dəqiqləşməsi):** tərəf-səviyyəli gecikmə/«bu gün» siqnalları YALNIZ AÇIQ (FIFO ilə tam örtülməmiş) qeydlərin due-undan hesablanır — bağlanmış qeydin tarixi siqnala girmir (server: due-map allokatordan sonra, yalnız qalıqlı qeydlərdən).

## 3. Əsas axınlar (detallı — hər addımda server yoxlaması)

### Axın 1 — İş günü (iki fazalı, A3 modeli)
1. **Səhər plan**: bağ + tarix + briqada [{kateqoriya (kataloq), say, günəmuzd qiymət | aylıq, cins?}] +
   kvartal sətirləri [{kvartal, iş növü, plan MƏTNİ}] + texnika?. **Yoxlamalar:** Σ say > 0; «Məhsul yığımı»
   tarixi ≥ kvartalın ən erkən əkmə tarixi (R-17). **Nəticə:** N kvartal = N jurnal sətri (Sİ-№ ardıcıl),
   wageShare qəpik-dəqiq (R-05/R-11), status `gözləyir`. ANBAR TOXUNULMUR (R-10).
2. **[Ləğv?]** — səbəb məcburi; qeyd `ləğv` statusu ilə jurnalda QALIR (R-18); legacy götürməli qeydlərdə material anbara qayıdır.
3. **Axşam Tamamla** (hər jurnal sətri ÖZÜ):
   a. Fakt kəmiyyəti (növün vahidində); **yığımda fakt = Σ sort bölgüsü** — bölgü MƏCBURİ (R-09).
   b. **Material sərfi birbaşa anbardan**: needMat növdə sərf sətri avto gəlir (default ən köhnə partiya — FIFO,
      qiymət görünür); sərf ≤ anbar qalığı (eyni partiyadan CƏMLƏ) (R-10); boş qalarsa → material qapısı:
      «materialsız tamamla» + səbəb ≥3 hərf (nota düşür).
   c. **Norma nəzarəti** (R-27): median son-10 (növ+bağ+vahid, ≥5 qeyd); fakt/adam-gün < median×0.8 → səbəb MƏCBURİ.
   d. Texnika bağlıdırsa **motor-saat** → sayğac artır; baxım həddi → amber.
   e. **Haqq**: [verildi → kassa yoxlanır (R-01) + tapşıran+ödəyən (R-26) | veriləcək → işçi borcu + tapşıran |
      salınma → Sərmayə (R-06)]. Operator: haqq addımı yox — avto «veriləcək» (R-21).
   f. **Nəticə**: status `tamamlandı` (yeni qeydlərdə HƏMİŞƏ); matDeltas azalır; avto «Əmək» qeydi kvartala
      bağlı → maya (R-07); tamamlama ÖZ audit sətrini yazır (fakt+sərf+texnika+norma+haqq tərəfləri).

### Axın 2 — Alış (anbar forması — miqdarlı malın TƏK qapısı, R-06)
1. Form: material* (kataloq) + qty* + vahid qiymət + təsnifat (Sərmayə/Məsrəf) + ödəniş.
2. Ödəniş budaqları: **Nağd/Köçürmə** → kassa− (overdraft BLOK R-01) + tapşıran*+ödəyən* (R-26);
   **Nisyə** → təchizatçı borcu + dueDate* (keçmiş BLOK, R-28) + tapşıran*; **Köhnə qeyd** → pul/borc YOX,
   şəxslər soruşulmur (R-04, R-26 istisnası).
3. Nəticə: partiya sətri (öz qiyməti ilə — R-08 maya mənbəyi) + MA-№ + təsnifatla Maliyyə siyahısına avto sətir.
4. **Ləğv** (R-13): səbəblə — kassa/borc/anbar təsiri avto geri, siyahıda üstüxətli qalır; sahəyə sərf olunmuş
   partiya birbaşa ləğv OLUNMUR (əvvəl bağlı iş qeydləri); DÜZƏLİŞ YOLU YOXDUR — ləğv + yenidən yaz.

### Axın 3 — Satış → nisyə → ödəniş → ləğv zənciri
1. **Satış**: məhsul canlı əkmələrdən («Digər məhsul» sərbəst — amber xəbərdarlıq, maya/sort hesabına düşmür;
   boş bağda satış + yığımdan artıq satış — xəbərdarlıq, BLOK YOX). Nağd → kassa+ + «Qəbul edən»*;
   nisyə → alacaq + dueDate* (R-28); retro → pul hərəkətsiz (R-04).
2. **Gecikmə siqnalı**: dueDate keçib + balans açıq → «gecikib N gün» çipləri (Balanslar / Veriləcəklər / alacaqlar) — BLOK YOX.
3. **Ödəniş**: «Ödəniş al» / «Ödə» — istiqamət balans işarəsindən. Sətir «Ödə»si HƏDƏFLİ (recId): əvvəl öz
   qeydini örtür, qalan FIFO; ümumi ödəniş köhnədən-yeniyə (R-03/R-24). Tarix ≥ borc tarixi; max-üstü → avans
   xəbərdarlığı; çıxışda kassa qalığı BLOK (R-01). Qeydlərin «veriləcək/qismən/ödənilib» statusu SAXLANMIR —
   törəmədir (R-24).
4. **Ləğv zənciri**: ödənişi olan borc qeydi birbaşa ləğv OLUNMUR → əvvəl ÖD ləğvi (səbəblə; giriş-ÖD ləğvi
   kassa qalığını aşarsa BLOK) → borc yenidən açılır → indi qeyd ləğv oluna bilər. ÖD-№ təkrar istifadə olunmur.

### Axın 4 — Maaş ayı
1. «Maaş hesabla»: ay + işçi-işçi seçim (SÖNDÜRÜLMÜŞ işçi siyahıya DÜŞMÜR — R-25) + [ödənildi | veriləcək].
2. Ödənildi: kassa yoxlaması BAĞ-BAĞ cəmlə (R-01) + tapşıran+ödəyən; veriləcək: işçi borcu + tapşıran (R-26). **Qismən (2026-07-13):** «indi ödənilən» < maaş → qeyd TAM məbləğlə borc + AVTO hədəfli ÖD (recId) qədəri kassadan (R-01 yoxlaması indi-ödənilən cəmi ilə; ödəyən yalnız pul çıxanda — R-26); status R-24 törəməsi «qismən»; qalıq adi «Ödə» ilə (maaş ekranında da «Ödə — qalıq» düyməsi). Artıq ödəmə bu pəncərədə YOX — avans R-24 yoludur. Məsrəf məbləği TAM maaşdır — maya dəyişmir (R-07).
3. Hər işçiyə ayrıca MS-№ («Əmək») + `sal{key,month}` möhürü — eyni ay təkrar hesablanmır (ləğvli möhür sayılmır);
   `lines:null` → bağ hövuzuna çəki payı ilə (R-07). MAAŞ HƏMİŞƏ işçinin ÖZ bağının kassasından — bağ seçimi YOXDUR.
4. Borc sonra «Ödə» ilə bağlanır (Axın 3-ün qaydaları).

### Axın 5 — Kassa əməliyyatları / köçürmə
1. Əməliyyat aktiv bağa lövbərlənir (R-02): transfer = «pul gətir/göndər»; cixis (dividend — mayaya girmir);
   medaxil (kredit/subsidiya/öz pulu — satış BURADAN YOX); mexaric (dar hal, səbəb*).
2. Çıxışlar mənbə kassanın CANLI qalığı ilə BLOKlanır (R-01); çıxışlarda tapşıran+ödəyən (R-26).
3. Transfer borc münasibəti yaradır (alan bağ verənə verəcəkli); qaytarma = ƏKS köçürmə (silinmə/redaktə yox).

## 4. Serverdə təkrar icra + hazırda YALNIZ client-də olanlar
R-01…R-22 hamısı API-də məcburi. Əlavə: real auth (prototip parolsuz — qeydli e-poçt keçir, deaktiv hesab bloklanır), RBAC icrası (client-də artıq 3 qapı VAR — view · yazı/persistUser · bağ-əhatə, §5a — amma bunlar UX-dır, server 403 MƏCBURİDİR), çoxcihaz/çoxistifadəçi sinxron (indi localStorage — tək cihaz), seed/demo data rejimi («təmiz başlanğıc», [[Roadmap]] №13), localStorage sxem validasiyasının server analoqları.

## 5. Spec-ə İNDİDƏN girəcək gələcək modellər (UI sonra)
- **PHI / preparat modeli ([[Roadmap]] №18) — DETALLANDI (2026-07-08, araşdırma-əsaslı; sahib «real praktikaya əsaslan» dedi):**
  Referans: Croptracker (bağ/meyvə FMS lideri) — PHI/REI nəzarəti XƏBƏRDARLIQ modeli ilədir (çiləmə anında
  proqnoz-yığım tarixi PHI aralığına düşəndə warning; yığım axınında blok-blok PHI keçib/keçməyib göstərilir,
  amma davam etmək olur); tank mix (bir çiləmədə bir neçə preparat) standartdır; doza etiketlərdə iki formatda
  gəlir — ml·q/100L (dilute) VƏ YA l·kq/ha (konsentrat); ikisi bir-birinə işçi-məhlul həcmi (L/ha) ilə çevrilir.
  - **Preparat = Reyestr materialının genişlənməsi** (ayrıca kataloq YOX — anbar/partiya/FIFO axını onsuz da işləyir):
    `{ …mövcud sahələr, phi_gün?, aktiv_maddə?, doza_norma?, doza_vahid? (ml/100L | q/100L | l/ha | kq/ha), rei_saat? }`.
    Prototipdə BUGÜN: `phi` sahəsi + kataloq modalında «PHI — yığıma gözləmə (gün)» xanası (opsional) QURULDU.
  - **Dərmanlama qeydi**: mövcud Tamamla-sərf sətirləri tank mix-i artıq daşıyır (çox preparat = çox sətir);
    backend-də əlavə: `işçi_məhlul_L?`, `tank_sayı?` — doza təsdiqi və l/ha ↔ ml/100L çevrilməsi üçün.
  - **R-30 (yeni qayda, prototipdə QURULDU):** kvartalüzrə təhlükəsiz-yığım tarixi = max(çiləmə_tarixi + phi_gün)
    (həmin kvartala tamamlanmış qeydlərin phi-li sərfləri üzrə). Yığım tarixi bundan əVVƏLdirsə → AMBER
    xəbərdarlıq (Tamamlada; MRL/ixrac riski mətni) — BLOK YOX (retro qeydlər əzilməsin; Croptracker modeli).
    Backend: sərt blok konfiqurasiya bayrağı (məs. ixrac partiyaları üçün) + çiləmə-anı xəbərdarlığı
    (gözlənilən yığım tarixi modeli gələndə) + REI (sahəyə giriş) nəzarəti.
  - **R-30 sərt-rejim konfiq speci (G5, 2026-07-13):** `phi_mode: warn | block` — default `warn` (bugünkü prototip
    davranışı: amber + davam). Scope üstünlük sırası: **satış kanalı (ixrac → adətən block) > bağ > global**.
    `block` rejimində PHI pəncərəsi içində yığım Tamamlası → `423 LOCKED, rule:"R-30"` — istifadəçi override-ı
    YOXDUR (MRL/ixrac riski); istisna lazımdırsa konfiq dəyişilir (audit izi ilə). REI: tamamlanmış çiləmədən
    `rei_saat` keçməmiş EYNİ kvartala yeni iş PLANI → amber xəbərdarlıq (blok yox — MVP). Doza kənarlaşması
    R-30-a AİD DEYİL: həmişə amber + MƏCBURİ SƏBƏB, heç vaxt blok (sahib qərarı 2026-07-10; UI İCRA 2026-07-15 — R-36, hədd cfgDozaPct ±20% default).
- **Məhsul stoku — gələcək model (2026-07-09 eskizi; MVP-də stok SAXLANMIR — törəmədir):**
  - **MVP yolu (Task 1 — 2026-07-09 İCRA OLUNDU, sahib cavabları ilə: sezon-əsaslı · «Digər məhsul» girmir · Xəbərdarlıqlar siqnalı):** «yığılıb/satılıb/qalıq» TÖRƏMƏ hesablanır — mədaxil = yığım faktlarının `sortSplit`-i (R-09), məxaric = satış qeydləri (bağ+sort üzrə, ləğvsiz); qalıq = Σyığım − Σsatış. UI: satış formasında canlı qalıq sətri + Gəlir səhifəsində qalıq cədvəli + yığımdan artıq satışda RƏQƏMLİ xəbərdarlıq (BLOK YOX — mövcud amber davranışı saxlanılır). Serverdə eyni törəmə sorğu ilə.
  - **Soyuducu/çeşidləmə gələndə ([[Decisions]] təxirə salıb):** `product_lot` varlığı — {mənbə yığım Sİ-№, bağ, kvartal, sort, kq, yer (sahə / soyuducu / satıldı), çeşidləmə dərəcəsi?, tarix}; çeşidləmə = partiyanın dərəcələrə SPLIT-i (cəm qorunur — R-05); satış lot-a istinad edir → sort-maya satışa qədər izlənir; PHI/R-30 lot səviyyəsində də yoxlanıla bilər (ixrac partiyası). Bu, anbar-material partiya modelinin (R-08/R-10) analoqudur — backend EYNİ pattern-i təkrar istifadə etsin.
- Davamiyyət tabeli İCRA OLUNDU (2026-07-09 → **R-32**). Subsidiya (AKEA) — [[Roadmap]] Faza 3 (H3). İş norması: törəmə sürüşən ortalama QURULDU (R-27); statik norma kataloqu qatı — №16 (H3 planı, sığışmasa «backend-sonrası»). Texnika (əsas vəsait + amortizasiya + yanacaq + motor-saat) MVP-yə girdi — [[Backlog]] A7. Aqronom rolu + tabı — [[Backlog]] A8.

## 5a. 22.07→08.08 əlavələri (sinxron 2026-08-10) — yeni varlıqlar + qaydalar

> Mənbə: [[log]] 2026-08-03…08-08 girişləri. Açar adları yenə prototipindir; semantika/məcburilik serverdə eyni.

### Yeni varlıqlar
- **Davamiyyət qeydi (`userAttendance`, N2 · 11.08):** gün+bağ UNİKAL — {date, farm, staff[adbaad daimi işçilər], gm[{cat,gender,count} — günəmuzd adsız say], note, who, when, pending?, approvedBy?}. Qaydalar: yazı pəncərəsi bugün+3 gün; keçmiş günə yazı `pending` → YALNIZ Sahib təsdiqi açır; boş gün (heç kim gəlmədi) İCAZƏLİDİR; hər yazı/düzəliş/təsdiq auditə. SƏRT QAPI: iş qeydi (fwList) yaradılarkən — günəmuzd kateqoriya-cəmi ≤ həmin günün davamiyyət sayı; adbaad aylıq adlar davamiyyət staff-ında OLMALIDIR; davamiyyətli tarixdə davamiyyətsiz iş qeydi rədd (server: 409/422). İş qeydinə `plannedStaff[]` (səhər planı) və `attendees[]` (axşam faktı) yazılır; sürücü (driver) plannedStaff-a DÜŞMÜR (texnika haqqı ilə gedir — ikiqat uçot qadağası). Aylıq görünüşlər törəmədir: gəlib-günlər userAttendance-dan, işdə-günlər attendees+driver-dən.
- **Ziyan qeydi (`userZiyan` + `userLossMeta`, D-23):** kateqoriya (Məhsul/Material/Texnika/İnfrastruktur/Digər + «Sayım fərqi» avto) · təsvir*≥3 · miqdar+vahid · dəyər ₼? · səbəb · tarix · mənbə izi. Ağac itkiləri (userLosses) jurnala AVTO düşür (itki=ziyan); sayımın MƏNFİ fərqi avto-ziyan (stoka TOXUNMUR — sayım özü düzəldib, ikiqat azalma olmaz; dəyər kəsilən partiyaların FIFO qiymətindən). MATERIAL kateqoriyası REAL stok əməliyyatıdır: kvartal seçilibsə həmin kvartalın «sahədə işlək» stoku, yoxsa anbar; seçilmiş partiyadan FIFO → «yararsız» (matDeltas + extraMatRows; dəyər partiya qiymətindən avto, əl override; qalıq-cap 409). TEXNİKA kateqoriyasında maşın reyestrdən MƏCBURİ (machId; dəyər = təmir/zərər məbləği). **Ziyan MƏSRƏF DEYİL — maya hövuzuna GİRMİR, kassaya toxunmur** (ikiqat uçot qadağası). Silmə stoku QAYTARMIR (düzəliş yolu: sayım) — təsdiq + surət auditdə. CSV ixracı filtrə tabedir.
- **Proqnoz (`userForecast`, D-12):** kvartal → gözlənilən məhsul (t), YALNIZ əl inputu (avto-proqnoz YOX — 13.07 dərsi); proqnoz maya = yığılmış sezon xərci ÷ gözlənilən ton; fakt cədvəllərinə toxunmur.
- **Replant + mərkəzi itki bölgüsü:** cərgəli, doldurulmamış itkiyə «Yenidən əkin» → yeni əkmə (replantOf, yaş 1) + itkiyə filledBy/filledDate. Limit: say ≤ min(itki sayı, cərgələrin real boş yeri = tutum − canlı); yer 0 → BLOK + «yeri doldurulub — işarələ» (filledBy:'manual'). Ümumi əkmə formu itkinin cərgələrini TAM doldurursa avto-möhür; dolduran əkmə silinəndə itki yenidən açılır. Bütün itki-cərgə bölgüsü TƏK metoddan (lossRowAllocOf): XRONOLOJİ + hər əkmənin cərgə-cərgə CANLISINA cap. İtki qeydi silinə bilir (təsdiq + audit; «geri alınmır» prinsipi yalnız yanlış-qeyd təmiri üçün yumşaldılıb).
- **Əl norması (`userTaskNorm[task][farm]` + `cfgNormPct`, №16):** əməliyyat növünə BAĞ-BAĞ adambaşı/gün norması; prioritet: əl (öz bağ) → əl (digər bağdan miras) → son-10 MEDIAN (R-27); hədd cfgNormPct (default 20%, Tənzimləmələr; 0.8 hardcode getdi); qeydə norma MƏNBƏYİ (src/n) + normaAlti.heads yazılır.
- **Göl (`userGoller`):** ad* · mənbə · suvardığı kvartallar (multi) · status · qeyd — bağ-stamplı; kvartal waterSrc bura istinad edir. Sahib qərarı: gələcəkdə ayrıca böyük bölmə (məlumat gözlənilir).
- **Məhsul (`userProducts` + `userProdCats`):** ad* · kateqoriya (FAO-üslub NƏZARƏTLİ LÜĞƏT: baza qruplar + user, case-insensitive dublikat → mövcuda yönəlir) · vahid; deaktiv switch. Kvartal/əkmə/sort seçimləri CANLI productNames-dən; «Sortlar» sütunu törəmə. ekmeLifeDef yeni məhsulda boş — ömrü əkmədə əl ilə.
- **Sistem istifadəçisi (`userSysUsers`, U1):** ad* · e-poçt* (giriş açarı, dublikat yox) · rol · bağ əhatəsi (scope) · qeyd; deaktiv → login BLOK (hesab silinmir); parolsuz demo — real auth backend işidir. Yalnız Sahib idarə edir.
- **Rol icazələri (`cfgRolePerms` + `userRoles`, U2):** modul-modul 3 səviyyə — · görmür / ◐ baxır (yalnız oxu) / ✓ tam; Sahib sütunu KİLİDLİ (lockout qorunması); custom rol yalnız istifadəçisizdirsə silinir; hər dəyişiklik auditə. Nav görünürlüyü matrisdən törəyir.
- **Baza kataloq override/tombstone (`userRegPartyEdits` + `userRegBaseDel`, R3):** baza müştəri/təchizatçıda sahə-override (AD KİLİDLİ; yalnız fərqli dəyərlər saxlanır) + tombstone silmə (tarixi qeydlər adla qalır, surət auditdə, orfan açarlar təmizlənir). **Silmə qaydası 3-pilləli (BÜTÜN kataloqlara şamil):** açıq balans → BLOK («əvvəl borcu bağla») · balans 0 + istifadə var → XƏBƏRDARLIQ («tarixçə köhnə adla qalır») · istifadəsiz → sərbəst. Backend: ID-əsaslı modeldə override yerinə adi UPDATE + soft-delete (R-25) — tombstone körpüsü LAZIMSIZDIR.
- **Gəlir növü (`giKind`):** `satis` (köhnə tam form) / `other` — Xidmət⁄Digər gəlir (kateqoriya Maliyyə kateqoriyalarının GƏLİR tipindən + məbləğ; məhsul/miqdar/kanal TƏLƏB OLUNMUR, kanal gizli). incomeL 'other'-i süzür → satış xülasəsi/kanallar/maya TƏHRİF OLUNMUR; nisyə FIFO/balans eyni qaydalarla. Kassa-0 blokunda «Sahibkar qoyuluşu yaz» = mədaxil PREFILL QISAYOLU (qoyuluş = KAPİTAL, gəlir deyil — owner-draw simmetriyası; kapital reyestrinə dərin inteqrasiya AÇIQDIR).
- **Reyestr 2.0 (R1–R4):** tərəf balansı cədvəldə CANLI (finLedger-dən, statik seed rəqəmləri atıldı); müştəri/təchizatçı sahələri: Növ/Kateqoriya · Telefon · Ünvan · VÖEN · Qeyd (HAMISI opsional); sətir-klik detal modalı + ƏLAQƏLİ CANLI QEYDLƏR (müştəri: satışlar+nisyə+ödənişlər; təchizatçı: alışlar+məsrəf+ödənişlər; material: partiyalar… — hamısı bağ-süzgəcli).

### Audit siyasəti (11.08, sahib qərarı: «hər şey auditə»)
Backend-də audit MƏRKƏZİ middleware olmalıdır, endpoint-endpoint əl işi yox: HƏR mutasiya (INSERT/UPDATE/DELETE) audit sətri yaradır (user · rol · modul · action · before→after · timestamp); sessiya hadisələri (login/logout/uğursuz və deaktiv-hesab cəhdləri) və 403 RBAC rəddləri də auditə. Oxu/baxış sorğuları YAZILMIR (jurnal zibillənməsin). Prototipdə eyni model: persistUser tək yazı nöqtəsində avto-audit + «Giriş» modulu sessiya sətirləri.

### RBAC dəqiqləşməsi — R-21 genişlənməsi (U1…U3, 05–08.08)Üç qapı client-də artıq İŞLƏYİR (amma UX-dır — server təkrarı MƏCBURİ):
1. **View-qapısı:** icazəsiz view render olunmur → ilk icazəli modul + toast. Server: həmin modulun endpointləri → `403 RBAC`.
2. **Yazı-qapısı:** ◐ «Baxır» modulda BÜTÜN yazılar persistUser-də RƏDD (tək nöqtə) + dərin düymələr (Ödə/Ödəniş al/Tamamla/ləğv/Davam et/sayım/transfer/«Yeni qeyd») UI-da GİZLİ. Server: mutasiya endpointləri view-səviyyə icazə yoxlayır — ◐ → 403.
3. **Bağ-əhatə (U3):** scope konkret bağ(lar)dırsa — seçicidə yalnız öz bağları, «Bütün bağlar» YOX, kənar bağa keçid mərkəzi qapı ilə geri, yeni bağ yarada bilməz. Server: HƏR sorğuda farm-scope filtri (R-35 farm parametri ilə birləşir). **Prototip qərarı:** scope etiketi heç bir bağa uyğun gəlmirsə (bağ silinib/ad dəyişib) client AÇIQ qalır (kilidlənməmək üçün); serverdə isə **DENY-default** tut + admin xəbərdarlığı — ID-əsaslı scope (farm_id siyahısı) bu problemi kökündən aradan qaldırır (etiket-əsaslı scope prototip məhdudiyyətidir).

## 6. API eskizi (YÜNGÜL — resurs + qayda xəritəsi; endpoint konvensiyasını dev seçir)

> Prinsip: əməliyyat-əsaslı (təmiz CRUD deyil) — «düzəliş yoxdur, ləğv + yenidən yaz» (R-13/R-18) və törəmə
balanslar (R-24) REST update-ləri ilə uyğun gəlmir. Hər yazı əməliyyatı audit sətri yaradır (R-20).

| Resurs / əməliyyat | Serverdə TƏKRAR yoxlanılası qaydalar |
|---|---|
| `POST /kvartals` · `PATCH /kvartals/{id}` · `DELETE` | R-14, R-19 (impact-gate: klip/sil/yenidən təyin; məhsul dəyişməsi əkmə varsa 423), R-29 (len ≥ tpr×gap → 422), icarə başlama≤bitmə |
| `POST /plantings` · `DELETE` · `POST /plantings/{id}/losses` | R-15 (konflikt 409 / carve-out), R-16, R-17 (gələcək tarix 422), ting çıxımı yalnız «yeni əkin»də |
| `POST /work-entries` | R-05, R-11 (fan-out server tərəfdə), R-17 (yığım tarixi 422), crew>0 |
| `POST /work-entries/{id}/complete` | R-09 (sort bölgüsü 422), R-10 (sərf ≤ qalıq cəmlə 409; materialsız → səbəb), R-27 (norma səbəbi 422), R-01 (haqq verildi 409 OVERDRAFT), R-26 (şəxslər 422), R-21 (Operator → avto veriləcək) |
| `POST /work-entries/{id}/cancel` | səbəb* ; R-18 (qeyd qalır) |
| `POST /purchases` · `POST /purchases/{id}/cancel` | R-06, R-08, R-23 (aktiv bağın anbarı), R-26, R-28 (dueDate 422), R-01 (nağd 409); ləğv: R-13 (götürülmüş partiya 423 LOCKED) |
| `POST /finance` (gelir\|xerc\|sermaye\|kassa) | R-01 (409), R-02 (kassa = qeydin bağı — client dəyəri qulaqardı), R-04, R-05, R-26 (422), R-28 (422), sort×cərgə hədəfi (422), məxaric səbəb (422) |
| `POST /finance/{id}/cancel` | R-24: ödənişli qeyd 423 (əvvəl ödəniş ləğvi); pulu xərclənmiş nağd gəlir 409 |
| `POST /payments` · `POST /payments/{id}/cancel` | R-03 (FIFO server-də), R-24 (recId hədəfi; tarix ≥ borc 422; çıxış 409 OVERDRAFT; giriş-ləğv kassa 409), R-26 |
| `POST /salaries/calculate` | sal-möhür dedup (409 DUPLICATE), R-01 bağ-bağ, işçi=bağ kassası, off-işçi siyahıda yox (R-25) |
| `POST /stock-counts` | R-12 (yalnız anbarda; fərq → səbəb 422; FIFO silinmə; PULA TOXUNMUR) |
| `POST /stock-transfers` | R-34: qalıq 409 · from≠to 422 · isteyen/veren 422 · qiymət partiyadan SERVER hesabı (client dəyəri qulaqardı) · borc qeydi yalnız dəyər>0 · kassaya toxunmur · R-20 audit |
| `POST /machines` · `/machines/{id}/service` · motor-saat (complete daxilində) | sayğac törəmə; amortizasiya hesabat səviyyəsində (R-07) |
| `POST /agro-tasks` · `/{id}/done` · `/{id}/to-work-entry` | rol: yazan aqronom/sahib; icra düymələri aqronomda gizli (R-21 ailəsi) |
| `GET /catalogs/*` | R-25: ID-əsaslı, `aktiv` süzgəci YİNİ seçimlərə; sistem qeydləri deaktiv olunmur; əmək tərəfləri kataloqa sızmır |
| `GET /exports` (CSV/XLSX) · `GET /audit` | ixrac audit izi; audit append-only (R-20) — UPDATE/DELETE endpointi YOXDUR |

**Xəta kodu konvensiyası:** `409 OVERDRAFT` (R-01) · `409 CONFLICT` (əkmə seqmenti R-15, sal-dedup) ·
`423 LOCKED` (ödənişli qeyd, götürülmüş partiya, impact-gate həlli gözləyən redaktə) · `422 VALIDATION`
(məcburi sahə/şəxs, tarix qaydaları R-17/R-28, həndəsə R-29, norma səbəbi R-27) · `403 RBAC` (R-21 — rol +
bağ scope) · `404`. Xəta cavabında qayda kodu qaytarılsın (`rule:"R-01"`) — client mesajları prototipdəki
izah mətnləri ilə uyuşdurulsun.

**İxrac formatları (CSV — prototipdə bugün):** hamısı UTF-8 BOM + `;` ayırıcı + `"` qaçışı; onluqlar VERGÜLLƏ. Fayl adı: `agri-<tip>-<tarix>.csv`; hər ixrac auditə «ixrac» sətri yazır (R-20).
- **`maya-izahat` sütun spesifikasiyası (2026-07-09):** Tarix (dd.mm.yyyy) · Sənəd (GS/MS/SR/Sİ-№) · Kvartal (ad) · Sort · Tip (bölgü qaydası FAİZLƏ — məs. «ümumi bağ — çəki payı 32,8%») · Təsvir · Tərəf · Verən/Ödəyən (R-26 izi) · Pay (₼ — qeydin BU sorta düşən hissəsi, vergüllü onluq) · Qeydin cəmi (₼). Sətir mənbəyi maya iterasiyasının ÖZÜdür (R-07/R-08 bölgüləri) — panel rəqəmi ilə qəpik fərqi yuvarlaqlaşdırmadandır. Backend .xlsx-də eyni sütun semantikası saxlanmalıdır.

## 7. Qayda → test uyğunluğu ([[Regression Checklist]] v3; son TAM run **G2 2026-07-10 — #1–48: 48/48 PASS**, app bugu 0)

| Qayda | Yoxlama (v2 #) | Status |
|---|---|---|
| R-01 | #5 (məsrəf overdraft), #16 (haqq verildi) | ✓ |
| R-02 | #8 (köçürmə istiqaməti) | ✓ |
| R-03/R-24 | #9 (tarix-min, hədəfli ödəniş, ləğv zənciri), #10 (zolaq→modal→Ödə) | ✓ |
| R-04 | v3 #35 (retro gəlir + retro məsrəf: kassa/borc toxunulmur, overdraft yox) | ✓ (2026-07-09) |
| R-05 | #18 dövrələrində dolayı | qismən |
| R-06 | #11 (alış → Maliyyə siyahısı) | ✓ |
| R-07/R-08 | #16 (sərf partiya qiyməti ilə maya axınına) | ✓ (maya cədvəli vizual yoxlanılır) |
| R-09 | #19 (sort bölgüsü məcburi) | ✓ |
| R-10 | #15 (anbar toxunulmur) + #16 (sərf ≤ qalıq, FIFO) | ✓ |
| R-11 | v3 #36 (fan-out: ardıcıl Sİ-№, groupId, wageShare qəpik-dəqiq, anbar toxunulmur) | ✓ (2026-07-09) |
| R-12 | #12 (sayım: uyğun/əskik/səbəb/pul-toxunmaz) | ✓ |
| R-13 | #9-da qeyd-ləğv bloku + v3 #37 (alış ləğvi: kassa geri; matDeltas≠0 partiya kilidi) | ✓ (2026-07-09) |
| R-14–R-16 | #13 (konflikt/tarix), #14 (wizard) | ✓ (itki/tutum ayrıca yox) |
| R-17 | #13a (gələcək əkmə), #19 (erkən yığım) | ✓ |
| R-18 | v3 #38 («Davam et» prefill; mənbə qeyd dəyişməz) | ✓ (2026-07-09) |
| R-19 | #14 (wizard yaradılış) + v3 #40 (clip-gate + məhsul-blok + apply-noop) + apply-həlləri istifadəçi ilə canlı (əkmə kəsildi, itki yazılmadı, materiallar toxunulmadı, 2 audit sətri) | ✓ TAM (2026-07-09) |
| R-20/R-21 | #22 (rol möhürü), #26/#27 (nav/UI gizlətmə) — ƏSL icra BACKEND | backend-only |
| R-22 | v3 #39 (nn-səviyyə: mənfi→0, vergül qəbul) + #34 S-2 inputmode | ✓ (2026-07-09) |
| R-23 | #11/#12-də dolayı (aktiv bağ anbarı) | qismən |
| R-25 | #20 (switch/süzgəc/sistem-lock), #21 (maaş-off) | ✓ |
| R-26 | #3 (qəbul edən), #5/#6 (verən/ödəyən), #26 (Operator istisnası) + F-1 (off-işçi süzgəci) | ✓ |
| R-27 | #18 (median, səbəb, çip, filtr) | ✓ |
| R-28 | #4 (satış), #11 (alış) | ✓ |
| R-29 | #14 (uzunluq bloku) | ✓ |
| K1 (yükləmə validatoru) | #23 (corrupt-reload) | ✓ — server analoqu: sxem validasiyası |
| R-30 (PHI) | v3 #31 (kataloq-phi → alış → sərf → yığımda amber, blok yox) | ✓ (2026-07-09) |
| R-24 əlavəsi (O1) | v3 #33 (avans geri-alma min-tarixi) | ✓ (2026-07-09) |
| R-31 (min-qalıq) | #43 (minQ → «Anbar» siqnalı + anbar ₼ dəyəri zolağı) | ✓ (2026-07-09) |
| R-32 (davamiyyət) | #44 (cins→qiymət avto · attendees · tabel render; F-5 fix-run 5/5) | ✓ (2026-07-10) |
| R-33 (silinmə-surət) | #50 (yarat→söndür→sil: audit surəti + orfan açar təmizliyi) | ✓ (2026-07-10) |
| R-34 (anbar transferi) | #64 (stok köçümü + partiya qiyməti + borc + kassa-dəyişməz + audit; scripted run 14.07 PASS) | ✓ (2026-07-14) |
| R-35 (scoped balans + netting) | #66 (Test-boşluq · scope prob-raundu · net cütlər · Qaytar prefill) | ✓ (2026-07-14) |
| R-36 (doza kənarlaşması) | #72 (kataloq doza → Tamamla müqayisə → səbəb-qapı → çip/filtr/siqnal) | ◐ əl testi iPhone raundunda (2026-07-15) |
| R-37 (Beh) | #96/#98 (hər iki istiqamət tam dövrə + blok validasiyaları + ləğv zənciri; S0 run №2 18.07 PASS) | ✓ (2026-07-18) |
| R-38 (ödəniş qrafiki) | #97 (törəmə due 3 hal · gecikmə avto · payday yalnız qrafik günü; S0 run №2 PASS) | ✓ (2026-07-18) |
| R-39 (sürücü əməyi) | #109–112 (süzülmələr · təhkimat-default · 40 ₼=5×8 ayrı borc · №-unikallıq F-R2) | ✓ (2026-07-18) |
| F-6/F-7/F-8 əlavələri | #8/#37/#46 (yenilənmiş mətnlər) + #49 (Sortlar paketi) | ✓ (2026-07-10) |

**v3 İCRA OLUNDU (2026-07-09, 37/37 + R-19 raundu 5/5 = 42/42 PASS; R-19 apply-həlləri istifadəçi ilə canlı ✓):** R-04, R-11, R-13 (alış ləğvi + kilid), R-18, R-19 (tam), R-22, R-30 + O1/S-2/qeyd-görünmə/Maya alt-tabı zənciri. **Qalan açıq:** R-20/R-21 backend-only; R-05 hələ də dolayı (fan-out cəmində yoxlanır).

**G2 İCRA OLUNDU (2026-07-10): #1–48 — 48/48 PASS, app bugu 0, JS-ERR 0, snapshot bayt-dəqiq bərpa.** #49–51 (Sortlar yekunu · silinmə-surət · F-4/mobil) 5-ci sessiyada əlavə olunub — növbəti tam run-a daxildir.

## 8. Bu sənədin qalan işi
- [x] Varlıq-sahə cədvəlləri (tip, məcburilik, default) — §1a (2026-07-08)
- [x] Axın təsvirləri (iş günü, alış, satış-nisyə-ləğv, maaş, kassa) — §3 (2026-07-08)
- [x] API eskizi + xəta kodları (yüngül variant — sahib seçimi) — §6 (2026-07-08)
- [x] Qayda → test uyğunluğu — §7 (2026-07-08; v3 namizədləri qeyd olunub)
- [x] PHI/preparat modeli data-sxem kimi detallandı — §1a preparat + dərmanlama cədvəlləri, R-30 sərt-rejim konfiqi (2026-07-13, G5)
- [ ] .xlsx native ixrac formatları (backend mərhələsində)

## N3 — Yanacaq uçotu (18–27.08.2026, icra olunub)
**Mənbə:** sahib tələbi 11.08 №5 + S1–S7 form-cavabları (18.08) + web-araşdırma (fleet-fuel + regional QSM praktikası) + Agromanager №2 çıxarışı (rəqibdə yanacaq/texnika-reyestri YOXDUR — fərqləndirici) + 2 klik-tur raundu (27.08, 15+3 tapıntı). Spec: `hesabat/N3 Yanacaq analiz - 2026-08-18.md`.
**Varlıqlar:**
- `userFuelTanks` (çən/depo): { id:'ft<ts>', ad*, farm (kassa=bağ prinsipi), capL?, minL? (siqnal həddi), who, when }. REDAKTƏ olar (ad/tutum/min — qeydlər İD-yə bağlıdır, audit diff); qeydli çən SİLİNMİR (təsdiq modalı yalnız qeydsizdə).
- `userFuelMoves` (YN-№ ardıcıl, append-only, ləğv YOX — səhv sayımla düzəldilir): { id:'YN-###', kind:'alis'|'verilme'|'sayim'|'kqayit', tankId*, date*, litr*, who, when } + kind-ə görə: alis{ prc(₼/L)*, party*(təchizatçı), msId(avto MS-qeydinin id-si) } · verilme{ target:'mach'|'obj'|'kenar', machineId?+driver?(avto), objName?, party?(kənar şəxs), siId?(iş qeydi), kvId?(kvartal — Sİ seçiləndə ondan AVTO), viaSi?(1=Sİ-tamamlamadan yaranıb) } · sayim{ reason? } · kqayit{ party* }.
- Texnika kartına: `normLh?` (L/motor-saat norması, boş=yoxlamasız). İş qeydinə: `fuelL?` (tamamlamada yazılan litr — YN-verilmə ilə cüt yaranır).
- Konfiq: `cfgFuelTol` (sayım toleransı %, default 2).
**Qaydalar:**
- **R-46 Maya SƏRFDƏ:** alış = stok mədaxili — pul MS-qeydi ilə kassadan çıxır (R-01 kassa-blok; nisyə→tərəfin verəcəyi; tapşıran*+ödəyən* R-26 pariteti, şəxs-select), amma MAYA HOVUZUNA GİRMİR (`fuelStock:1` bayraqlı MS istehsal hovuzundan və izahat cədvəlindən çıxarılır). Maya verilmə anında FIFO partiya dəyəri ilə düşür: kvId varsa həmin kvartala (sort-bölgü yığım-çəki payı), yoxsa bağ hovuzuna. Verilmə PUL-HƏRƏKƏTSİZDİR (R-49 ilə birgə).
- **R-47 Sayım:** fərq = fakt − (canlı törəmə qalıq); əskik → FIFO dəyəri ilə itki (pul-hərəkətsiz, mayaya girmir) + partiyalardan silinir; artıq → son partiya qiyməti ilə mədaxil. Fərq% > cfgFuelTol → amber siqnal; 2+ ardıcıl əskik sayım → QIRMIZI (oğurluq/sızma/kalibr). Server: qalıq SAXLANMIR — moves-dən törəyir; mənfi qalıq verilmədə BLOK (422).
- **R-48 Kənar litr-borc:** target='kenar' verilmə mayaya GİRMİR — tərəf üzrə litr+dəyər borcu (netto görünüş); qayıdış (kqayit) həmin tərəfin ORTA ₼/L-i ilə çənə partiya kimi qayıdır, borc azalır. Qayıdış > açıq borc BLOK.
- **R-49 Verilmə pul-hərəkətsizdir** (pul alışda çıxıb) — heç bir kassa/ledger təsiri; yalnız stok+maya.
- **Sİ-inteqrasiya (#5, sahib təsdiqi 27.08):** İş-tamamlama formunda texnikalı işdə «yanacaq (L)» sahəsi (çən seçimi — bağın çənləri; qalıq göstərilir; qalıqdan çox BLOK) → saxlamada AVTO YN-verilmə yaranır (siId+kvId iş qeydindən, viaSi:1) + iş qeydinə fuelL yazılır. İki giriş qapısı, TƏK mənbə YN-jurnal — ikiqat yazılma yoxdur. Verilmə modalında Sİ seçiləndə kvartal Sİ-dən avto (əl-seçim gizlənir).
- **Törəmələr:** çən qalığı+dəyəri canlı · texnika kartında YN-cəm (₼+L; YN yoxdursa köhnə cat-ad-axtarışı fallback) · l/motor-saat = Sİ-bağlı verilmə litri ÷ həmin Sİ-lərin motor-saatı → normLh aşımı amber siqnal · min-qalıq siqnalı.
- **Audit:** bütün YN əməliyyatları module:'Yanacaq'.
**v2 namizədləri (Backlog):** iş-növü səviyyəli norma · sürücü qənaət-kəsimi · YN-ləğv · jurnal qruplaşdırması · FIFO/orta-çəkili metod konfiqi (⚠ yalnız KEÇİD TARİXİ ilə — retro yenidən-hesablama qadağandır).

## ⭐ BAĞ-BAĞ REYESTR — Faza 1 (24.09.2026, icra olunub): tərəflər + tara növləri
- **R-53 Tərəf BAĞA məxsusdur:** `userRegParties[{name, tip, farm, …}]` — (tip, ad, bağ) unikaldır; eyni ad iki bağda = İKİ AYRI tərəf (rekvizit, deaktivlik, borc ayrı; ledger onsuz da `party|farm` açarlıdır). Deaktiv açarı `customers|Ad|bağ`. Seçicilər FORMANIN bağına görə süzülür (satış → gi.farm, məsrəf → xc.farm, lot alışı → lot bağı). «Bütün bağlar» = YALNIZ BAXIŞ (yaratma/redaktə/import 403); siyahıda «Ad · Bağ». Yeni bağ tərəfsiz başlayır (tərəf baza data deyil — 23.09).
- **R-54 Tara növü TƏK BAĞA məxsusdur (v2, sahib 24.09: «hər bağ ayrı-ayrıdır»):** `userTaraTypes[{id, name, unit, price, off?, note?, farm}]` — eyni ad başqa bağda AYRI növdür (ad, vahid, qiymət müstəqil; qoşulma/kilid YOX). Köçürmə qəbzi `f:A → f:B`: `typeId` = A-nın növü, `typeIdTo` = B-nin növü; B-də eyni adlı (registr/boşluq fərqsiz) növ varsa ona düşür, yoxsa göndərənin ad/vahid/qiyməti ilə B-də YENİ növ yaranır + audit «yaradıldı (avto)». Balans: qəbul tərəfi `typeIdTo||typeId`. Məhdudiyyət: tərəfdən BAŞQA bağa qaytarma (p:X → f:B, tara A-nındır) — B-nin növündə qalıq 0 görünür (əvvəl A-ya qaytar + köçür).
- **Miqrasiya (bir dəfəlik, `userPartyMig=1`):** köhnə qlobal tərəf → İSTİFADƏYƏ görə bağa; ortaq tara növü → hər bağa AYRI növ (ən çox işlədən bağ köhnə id-ni saxlayır, qəbzlər öz bağının növünə yazılır) (maliyyə qeydləri, ödənişlər, anbar alışı, lot, balans, tara qəbzləri); heç yerdə işlənməyən → bütün mövcud bağlara. Baza (demo) tərəflər materializə olunur. Audit: 1 sətir «miqrasiya».
- **Faza 2 (sonra):** material, sort, əməliyyat, işçi kateqoriyası, maliyyə kateqoriyası, kanal.

- **R-54a (21.10, sahib qərarı) İnventar ↔ tara oxşar ad:** yeni tara növü İnventar materialına (və əksinə) oxşayırsa — amber + məcburi səbəb (≥3 hərf), audit diff-ə «⚠ … səbəb» yazılır; blok YOX (ad uyğunlaşdırması etibarsızdır). Oxşarlıq: ortaq ≥4 hərfli söz, kök = ilk 5 hərf, ümumi sifətlər (tara/plastik/metal/taxta/beton/böyük/kiçik/yeni/köhnə) xaric. v2: Alışda «Tara» → birbaşa tara qəbzi.

## N1 — Tara uçotu (12.08.2026, icra olunub)
**Varlıqlar:**
- `userTaraTypes` (reyestr-CRUD, seed yox): { id:'tt<ts>', name, unit (Vahidlər kataloqundan), price (₼/vahid, opsional — itki/maya dəyəri), note, off? }. Qəbzli növ silinmir → deaktiv.
- `userTaraMoves` (qəbzlər, SİLİNMİR — düzəliş əks qəbzlə): { id:'TA-###', kind: alis|gonder|qayit|satis|qaldi|itki|kocur|sayim, typeId, qty (sayim-də İMZALI fərq; total=girilən cəm), date, from, to ('f:<farmId>' | 'p:<tərəf adı>'), depozit?, note, who, when }.
**Törəmə (taraCalc):** balans[yer][növ] (mənfi yazıda BLOK) · partiya-FIFO batches[tərəf|növ]=[{date,qty}] — çıxış partiya yaradır, qayıdış ƏN KÖHNƏdən silir; «N gündür kənarda» partiyanın öz tarixindən · dep[tərəf] açıq depozit.
**Pul qaydaları (sahib təsdiqli):** alış → SƏRMAYƏ (in-modal: cəm + təchizatçı + nağd/nisyə + verən/ödəyən; mayaya DÜŞMÜR; **29.08:** nisyədə `dueDate?` İSTƏYƏ BAĞLI — yazılıbsa verəcək gecikmə/«BU GÜN» siqnallarına düşür, R-28 ailəsinin tara halı: alışda keçmiş-tarix bloku YOXDUR) · satışla-gedən qayıtmayan tara → avto Məsrəf «Qablaşdırma» retro:1 (MAYA artır, KASSA toxunulmur — pul alışda çıxıb) · itki/sayım əskiyi → Ziyan (kataloq qiymətindən) · «onlarda qaldı» → Gəlir (Xidmət/Digər) · depozit yalnız izlənir, qaytarma açıq məbləğdən çox ola bilməz.
**Satış inteqrasiyası:** Gəlir→Satışda tara sətirləri (növ + say + Qayıdır/Qayıtmır) → avto TA-qəbz(lər), qeydində GS-№ (delivery-note prinsipi).
**Siqnal:** tərəfdə tara + ən köhnə partiya > cfgTaraDays (default 30, Tənzimləmələr) → amber xəbərdarlıq.
**GƏLƏCƏK:** ~~N5 partiya-mayası~~ → ✅ 13.08 icra olundu (aşağıda §N5) · yeşik istehsalı (9-cu kind) · icarə tarası · dəyər-FIFO (indiki FIFO yalnız yaş üçündür).
**Düzəliş (13.08):** «satis» (satışla çıxış) qəbzi SAHİBLİK ÖTÜRMƏSİDİR — tərəf balansına, batches/ageing-ə DÜŞMÜR (qaytarıla bilməz, «qayıtmır» siqnalına girmir); faktiki geri gələrsə alış qəbzi / sayım artığı ilə yazılır.

## N5 — Partiya mayası / göndərmə kartı (13.08.2026, icra olunub)
**Sahib qərarları (13.08 form):** bölgü çəkiyə görə AVTO · istehsal mayası CANLI (sezon dəqiqləşdikcə yenilənir, möhür YOX) · xərc bağlama satış detalından · görünüş: satış kartı + Gəlir cədvəli + Maya tabı.
**Model:** `userFin[xerc].gsLinks: [gelirRecId, …]` — xərcin bağlandığı göndərmə(lər). Pay(yük) = qty(yük) ÷ Σ qty(bağlı yüklər); Σ çəki 0 → bərabər bölgü. TAM MAYA = istehsal (qty × canlı bağ-sort ₼/kq) + Σ pay(bağlı xərclər) + qayıtmayan tara (avto fxT qeydləri `gsLinks:[saleId]` daşıyır; 13.08-dən əvvəlkilər note «satış: GS-###» ilə tanınır). NET = satış − tam maya; istehsal mayası yoxdursa net HESABLANMIR («+ ?» göstərilir — saxta rəqəm yazılmır).
**⚠ İKİQAT SAYMA QAYDASI (server üçün kritik):** gsLinks-li xərc SORT-MAYA hovuzuna (istehsal mayası) GİRMİR — yalnız yük kartında sayılır. UI-da belə xərcdə kvartal-bölgü və texnika seçimi gizlidir.
**Atomarlıq:** «onlarda qaldı» qəbzi + gəlir qeydi TƏK TRANSAKSİYADIR — formda imtina = qəbz də yazılmır (client: pendingTaraMove state; serverdə iki sənəd bir commit).
**UI:** satış detalında PARTİYA KARTI (cədvəl: maddə·detal·pay·məbləğ·₼/kq + CƏM/SATIŞ/NET) + başlıqda «+ Xərc əlavə et» · Məsrəf formunda gsLinks çipləri + canlı bölgü faizləri · Gəlir səhifəsi + Maya tabında göndərmə-göndərmə cədvəl (saat sıralı).
**AÇIQ (14.08 dizayn):** ~~satışın BAĞLANMASI~~ → ✅ 14.08 LOT səviyyəsində həll olundu (aşağıda §5b close/lock).

## §5b — N8 Saxlama lotu + close/lock + N9 ixrac təyinatı (14.08.2026, icra olunub)
**Mənbə:** sahib tələbi 14.08 («məhsul satışsız soyuducuya gedəndə xərclər hara yazılsın?») + Agromanager demo çıxarışı (istifadəçi, canlı tenant) + 2 qərar raundu + sahib klik-turunun 12 tapıntısı. Tam spec: `hesabat/N8 Saxlama lotu dizayn - 2026-08-14.md` (R-40…R-45).
**Model:** `userLots` (§1-dəki sahələr). Satış qeydinə əlavə: `lotTake:[{lotId,sort,qty}]?` (OPSIONAL) + `dest:{country,market?}?`. Xərc qeydinə: `lotLinks:[lotId,…]?`.
**R-40 Lot:** hər göndəriş = AYRI lot; çox-sortlu lines; sortlar təkrarsız; qalıq lot×sort səviyyəsində; gələcək tarix BLOK, >30 gün köhnə tarix amber (blok yox); yaradılışda sortun SƏRBƏST qalığı (yığılıb − satılıb − açıq-lot-qalıqları) amber-yoxlanır.
**R-41 Xərc→lot:** `lotLinks` çoxlu ola bilər — bölgü lotların ÇƏKİsinə görə (R-05 qəpik-dəqiq: son lot qalığı götürür). Lot içində sort payı çəkiyə görə (hər kq-a bərabər).
**R-41a EKSKLÜZİVLİK (serverə kritik):** bir xərcdə `lotLinks` VƏ `gsLinks` eyni anda OLMAZ (422) — hər ikisi partiya-kartı yoludur, ikisi = ikiqat sayma. lotLinks-li xərc SORT-MAYA hovuzuna GİRMİR (gsLinks ilə eyni qayda). UI: biri seçiləndə o biri gizlənir/sıfırlanır.
**R-42 Close/lock:** «Yekunlaşdır» YALNIZ Sahib; bağlı lota xərc də satış da BLOK (UI: seçimlərdən çıxır); bağlananda satılmamış qalıq AVTO-ZİYAN (dəyər = qalıq×lot ₼/kq; jurnal-only — pul/maya toxunulmur); reopen YALNIZ Sahib + səbəb ≥3 hərf + avto-ziyan SİLİNİR, təkrar bağlamada cari qalıqla TƏZƏDƏN yazılır; hamısı append-only auditə.
**R-43 Satış→lot:** `lotTake` OPSİONAL (lotsuz satış = bağdan birbaşa, köhnə yol); QARİŞIQ satış OLAR: Σ lotTake ≤ qty — qalan hissə anbardan (istehsal sort-maya ilə); hər sətir lot×sort qalığına sığmalıdır (mənfi qalıq BLOK); lotdan götürülən hissənin mayası = q×lot-₼/kq (istehsal + lot xərcləri, CANLI). Açıq lot varsa formada amber tövsiyə (məcbur deyil).
**R-44 N9 təyinat:** kanal isExport → `dest.country` MƏCBURİ (boş → 422). isExport: kanal qeydində AÇIQ QUŞ (reyestr CRUD-da) + baza «İxrac» ad-törəməsi (toLowerCase-lə, İ-hərfi regex bugu var idi — serverdə locale-safe müqayisə!). Təyinat satış detalında görünür.
**R-45 Konfiq:** `cfgLotDays` (default 90) yalnız YENİ lot formasının ilkin dəyəri — hər lot öz `warnDays`-ını daşıyır, konfiq dəyişməsi köhnə lotlara toxunmur.
**Siqnallar:** yaş>warnDays (açıq lot) · mayasız lot (xərc var, istehsal yox) · qalıq-0 açıq lot («yekunlaşdır» tövsiyəsi — avto-bağlama YOXDUR).
**UI-runtime q eydi (yalnız prototip):** köhnə runtime kontrollu date-input görüntüsünü dondururdu — lot tarixi «sərbəst» input + didUpdate sinxronu ilə həll olundu; DIGƏR tarix sahələri eyni riski daşıyır (MOBİL rebuild-də düzəlməli). Serverə aid deyil.

Bağlantılar: [[Roadmap]] · [[Decisions]] · [[Regression Checklist]] · [[Finance Model]] · [[Cost Price]] · [[Materials and Stock]] · [[Land Hierarchy]] · [[Field Work and Brigadier]]

## 2026-10-27 — İlkin borc qalığı (`userOpenBal`)
- Sxem: `{id, farm, party, dir:'in'|'out', amount, date, note?, who, when, status?:'ləğv', cancelReason?, cancelBy?, cancelWhen?}`. Unikal: (farm, party, dir) üzrə bir aktiv qeyd.
- Qayda: kassa/gəlir/xərc/maya hesablarına GİRMİR; yalnız tərəf ledger-i. AR tərəfdə açılış seed-i (FIFO ilk), AP tərəfdə ən köhnə borc (`ob:id`). Ödəniş tarixi ≥ ilkin qalıq tarixi. Dəyişiklik yoxdur — ləğv + yeni qeyd (audit).
- Anbar ilkin qalığı importu: `userMaterials` qeydi `buy:null, imp:1, qty0` («Köhnə qeyd» alışı ilə eyni).

## ⭐ PLATFORMA / SUPER ADMIN (28.10.2026 — prototip: `Super Admin.dc.html`; plan: `hesabat/Super Admin planı - 2026-10-28.md`)
**Prototip həddi:** bütün axın eyni brauzerdə localStorage ilə işləyir (`saPlatform.v1` + real tenant `agriUserData.v1` YALNIZ OXU). Aşağıdakıların HAMISI serverdə icra olunmalıdır — client qapıları UX-dır.
**Varlıqlar:**
- `platform_admins` {id, name, email, role ∈ owner|support|analyst, active, created} — müştəri istifadəçilərindən AYRI cədvəl, ayrıca auth (ayrı domen/route) + MFA məcburi.
- `tenant_commercial` {tenant_id, status ∈ aktiv|sınaq|dondurulub, status_reason, plan ∈ start|std|pro, farm_limit, start, expiry} — platformanın öz datası (müştəri datası deyil). Tarif: Başlanğıc 49₼/1 bağ · Standart 119₼/3 · Pro 249₼/5; artıq hər bağ +30₼/ay (qiymətlər sahib təsdiqi gözləyir). Aylıq = 0, status ≠ aktiv.
- `tenant_notes` {tenant_id, text, admin_id, ts} — müştəriyə görünmür.
- `impersonation_sessions` {id, tenant_id, admin_id, mode ∈ A|B, reason, start, exp (=start+30 dəq), ended_at, end_code ∈ imp_end|imp_expire}.
- `platform_audit` (append-only, UPDATE/DELETE YOX) {id, ts, admin_id, admin_name, role, action, tenant_id?, mode?, reason?, detail}. action: login · imp_start · imp_end · imp_expire · imp_change · lic · status · note · admin_add · admin_role · admin_state · export.
**Qaydalar (server təkrar icra edir):**
- **P-01 Rol qapısı:** owner — hamısı; support — müştəri siyahısı/profili, impersonation, qeyd; analyst — yalnız aqreqat statistika, müştəri adları MASKALI. Qapı API-də (403 RBAC), menyu gizlətməsi kifayət deyil.
- **P-02 Son Owner qorunur:** son aktiv owner deaktiv edilə / rolu endirilə bilməz; admin özünü deaktiv edə bilməz (409).
- **P-03 Impersonation:** bir admin üçün eyni anda 1 aktiv sessiya; 30 dəq sonra token avtomatik bitir; admin dəyişəndə/çıxanda sessiya bağlanır. Token qısa ömürlü, tenant_id + session_id daşıyır; client `#saImp=` hash-i prototip əvəzidir.
- **P-04 A (auditli):** reason ≥10 simvol MƏCBURİ (422); girişin özü + sessiya ərzində HƏR mutasiya tenant auditinə `who='Shoomla dəstək (admin)'`, `rol='Shoomla dəstək'`, `saImp=session_id` ilə yazılır.
- **P-05 B (səssiz, sahib qərarı 28.10):** reason TƏLƏB OLUNMUR; tenant auditinə HEÇ NƏ yazılmır; giriş + hər mutasiya `platform_audit`-ə `imp_change` kimi (modul · əməliyyat · diff). ⚠ Qeydlərin `who/createdBy` sahələrində tenant sahibinin adı görünür — mübahisədə yeganə həqiqət mənbəyi platform_audit-dir. Hüquqi qeyd: müqavilədə/istifadə şərtlərində bu giriş növü üçün bənd lazımdır (AZ «Fərdi məlumatlar» qanunu — yazılı razılıq).
- **P-06 Lisenziya:** dəyişiklik səbəb ≥5 (422); R-51 — farm_limit < aktiv bağ → 409 (SƏRT BLOK); dəyişiklik diff-i (tarif/limit/bitmə/aylıq) audit-ə.
- **P-07 Dondurma:** səbəb ≥5; dondurulmuş tenant aylıq gəlirə girmir; data silinmir. **Sahib qərarı 28.10: tenantın BÜTÜN istifadəçiləri üçün giriş TAM bağlanır** (login → 403 + «lisenziya tələb olunur» mesajı; açıq sessiyalar ləğv olunur; cəhd tenant auditinə). Platforma dəstək sessiyası keçir.
- **P-08 Xəbərdarlıqlar (törəmə):** bitib (expiry<bu gün) · ≤30 gün qalıb · ≥14 gün aktivlik yox · farms ≥ limit.
- **P-09 Statistika:** aqreqatlar tenant datasından törəyir (sahə = Σ cərgə×uzunluq×cərgə arası; yığım = tamamlanmış yığım sortSplit; satış = ləğvsiz gəlir). Benchmark müştərilərə göstəriləcəksə — ≥3 tenant həddi (v2).
- **P-10 İxrac:** CSV ixracı özü audit-ə düşür.
