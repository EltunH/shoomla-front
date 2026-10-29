---
title: "Texniki Hesabat ↔ Dizayn Deltası (2026-07-16 → 2026-08-05)"
type: synthesis
status: draft
created: 2026-08-10
updated: 2026-09-23
tags: [agri, texniki-hesabat, delta, owner-decisions, backend-spec, bloker]
---

# Texniki Hesabat ↔ Dizayn Deltası — 2026-07-16-dan sonrakı owner qərarları

> **Mənbələr:** `claude_design_logic_view/hesabat/` (22 fayl, hamısı oxunub) ×
> [[texniki-hesabat/_konvensiya]] və `texniki-hesabat/` bölmələri (qrep ilə yoxlanıb).
> **Sitat formatı:** `hesabat/<fayl>:<sətir>` və `texniki-hesabat/<fayl>:<sətir>`.
> **Qayda:** heç nə uydurulmayıb. Mənbədə tapılmayan hər şey açıq şəkildə **«mənbədə yoxdur»** yazılıb.

## 0. Yekun

| Təsnifat | Say |
|---|---|
| **BLOKER** | **26** |
| **VACİB** | **29** |
| **UI-ONLY** | **14** |
| **CƏMİ** | **69** |

**Təsnifat tərifi (tapşırıq üzrə):**
- `BLOKER` — hesabatdakı kanonu ziddiyyətə salır **və ya** hesabatda ÜMUMİYYƏTLƏ olmayan yeni backend varlığı/invariantı gətirir.
- `VACİB` — hesabatı genişləndirir, ziddiyyət yox.
- `UI-ONLY` — yalnız frontend/UX; backend spesifikasiyasına təsiri yoxdur.

**Status sütunu:** `İCRA` = prototipdə kod yazılıb · `PLAN` = plan var, sahib təsdiqi gözlənir · `AÇIQ` = qərar/araşdırma yarımçıq.

**Kritik metodoloji xəbərdarlıq:** 05.08 tarixli 5 plandan **3-ü** mətnin özündə **«Kod dəyişməyib / Kod yazılmayıb — plan təsdiq gözləyir»** yazır (`hesabat/İşçi qatları analizi - 2026-08-05.md:3`, `hesabat/Sistem girişi planı - 2026-08-05.md:3`, `hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:3`). `Kateqoriyalar restrukturu` planında belə açıq cümlə **yoxdur**, lakin son sualı — «Təsdiqdirsə **indi icra edim?**» (`hesabat/Kateqoriyalar restrukturu planı - 2026-08-05.md:29`) — icra olunmadığını göstərir. Yalnız `Reyestr auditi` icra olunub (`hesabat/Reyestr auditi və plan - 2026-08-05.md:3`). Yəni BLOKER-lərin bir hissəsi hələ **təklif səviyyəsindədir** — bu, onların backend spesifikasiyasına təsirini azaltmır, çünki hesabatın üzərinə kod yazılacaq.

---

## 1. Xronoloji owner qərar registri (2026-07-16 →)

### 1.1 — 2026-07-16 (sahib forması + S2 icrası eyni gecə)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-01 | 16.07 | «S0 reqressiya: BƏLİ, birinci — bu sessiyada icra olunur. Sıra S1→S6: OK.» | `hesabat/Yeni paket planı - 2026-07-16.md:101` | UI-ONLY | İCRA |
| D-02 | 16.07 | D-07 üzrə çoxrollu audit sifarişi (QA + Developer + Dizayner + istifadəçi + biznesmen) | `hesabat/Yeni paket planı - 2026-07-16.md:102` | UI-ONLY | İCRA |
| D-03 | 16.07 | D-06 texnika: «sahib özü də bilmir → webdə araşdır, gör necə olmalıdır» | `hesabat/Yeni paket planı - 2026-07-16.md:103` | VACİB | AÇIQ |
| D-04 | 16.07 | **D-02 import: hədəflər HAMISI** (İşçilər · Materiallar/qalıqlar · Sortlar · Kontragent+borclar · Kassa əməliyyatları · Əkmələr/kvartallar); format **CSV + Excel-dən yapışdırma** təsdiqləndi | `hesabat/Yeni paket planı - 2026-07-16.md:104`, axın: `:76` | **BLOKER** | PLAN (S6) |
| D-05 | 16.07 | D-08: status sadələşdirmə — «təsdiqlənmiş» etiketi çıxsın, yalnız «ləğv» görünsün | `hesabat/Yeni paket planı - 2026-07-16.md:105`, izah `:24` | UI-ONLY | İCRA |
| D-06 | 16.07 | D-03: briqada sətrində cins default «Kişi» təsdiq | `hesabat/Yeni paket planı - 2026-07-16.md:105`, risk qeydi `:45` | UI-ONLY | İCRA |
| D-07 | 16.07 | **D-22: birləşdir — TƏK jurnal + növ filtri.** «Ödəniş tarixçəsi» kartı LƏĞV; ÖD qəbzləri kassa jurnalının İÇİNDƏ, ləğv düyməsi ilə | `hesabat/Yeni paket planı - 2026-07-16.md:105`, `:30`; icra: `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:14`; sübut: `hesabat/S0 run №2 - yeni-kod reqressiyası - 2026-07-18.md:13` («#86: «Ödəniş tarixçəsi» kartı yoxdur») | **BLOKER** | İCRA |
| D-08 | 16.07 | D-09: icarə bitmə həddi **konfiqə çıxsın**, default 180 gün | `hesabat/Yeni paket planı - 2026-07-16.md:105`, `:26` | VACİB | İCRA |
| D-09 | 16.07 | **D-16 DƏYİŞDİ:** sabit pəncərə YOX — norma-altı siqnalında **dövr seçici (günlük/həftəlik/aylıq)** | `hesabat/Yeni paket planı - 2026-07-16.md:106` | VACİB | İCRA |
| D-10 | 16.07 | «Fable» — model seçimi imiş, mövzu bağlandı | `hesabat/Yeni paket planı - 2026-07-16.md:107` | UI-ONLY | — |
| D-11 | 16.07 | **D-10 ödəyən icazəsi:** işçi/istifadəçi reyestrində «kassadan ödəyə bilər» bayrağı; pul-çıxan bütün modallarda «Ödəyən» siyahısı = yalnız bayraqlılar + cari istifadəçi | `hesabat/Yeni paket planı - 2026-07-16.md:57`; icra təsdiqi: `hesabat/İşçi qatları analizi - 2026-08-05.md:10` | **BLOKER** | İCRA |
| D-12 | 16.07 | **seed (başlanğıc qalıq) = FIFO növbəsinin ƏN KÖHNƏ elementi** — ödənişlər əvvəl köhnə qalığı, sonra satışları örtür | `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:8` | VACİB | İCRA |
| D-13 | 16.07 | D-20 aging çipləri (0-30/31-60/61-90/90+) **klikləNƏN filtrlərdir** + «Hamısı ×» | `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:12`; sonrakı dəqiqləşmə: `hesabat/S0 run №2...18.07.md:13` («xülasə HƏMİŞƏ 4 bucket; klik-çip yalnız DOLU bucket üçün») | VACİB | İCRA |
| D-14 | 16.07 | **F-S3:** ümumi ödənişlə örtülmüş qeydin **ləğvi BLOK deyil** — amber «avansa çevriləcək (pul itmir)»; blok yalnız HƏDƏFLİ ödənişdə qalır | `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:18`; sual mənbəyi `hesabat/S0 reqressiya run-log - 2026-07-16.md:17` | **BLOKER** | İCRA |
| D-15 | 16.07 | D-05: dashboard-da «İşçilərə borc» siqnal kartı (cəm + nəfər sayı) → klik Balanslar; **ayrıca nav tabı ŞÜURLU şəkildə YOX** | `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:16` | VACİB | İCRA |
| D-16 | 16.07 | Alacaq-kənar sətrində rəqəmli zəncir: `əvvəlki qalıq + satışlar − ödənişlər = qalıq` | `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md:10` | UI-ONLY | İCRA |

### 1.2 — 2026-07-17

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-17 | 17.07 | **S2c BEH — hər iki istiqamətdə** (sahib: «alış nisyəsində də OLSUN»): satış nisyəsində «Beh — indi alınan» opsional; beh>0 → «Qəbul edən» məcburi; save-də satış **TAM məbləğlə borc** + avto **hədəfli ÖD** (`dir=in`, `recId=satış`); alışda əks (ÖD `dir=out`, «Ödəyən» məcburi) | `hesabat/Yeni paket planı - 2026-07-16.md:111–120` (sahib cavabı `:119`); icra sübutu `hesabat/S0 run №2...18.07.md:8–9` | **BLOKER** | İCRA |
| D-18 | 17.07 | **S2d İŞÇİ ÖDƏNİŞ QRAFİKİ — SAHİB TƏSDİQLƏDİ** («hə əla, bu cür dəyişərik»): Tənzimləmələrdə default dövr (həftəlik/2 həftəlik/aylıq) + gün; **tərəf-səviyyəli override**; sistem hər açıq işçi borcu üçün due-nu ÖZÜ törədir (qeyd tarixindən sonrakı ilk qrafik günü); **manual giriş yoxdur**; aylıq maaşlılara toxunulmur | `hesabat/Yeni paket planı - 2026-07-16.md:124–135` (təsdiq `:135`); icra sübutu `hesabat/S0 run №2...18.07.md:11` | **BLOKER** | İCRA (⚠ 28.07 narazılıq — bax §4) |

### 1.3 — 2026-07-18 (S0 run №2)

| № | Tarix | Qərar/tapıntı | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-19 | 18.07 | **SÜRÜCÜ modeli:** işçidə `payMode: hourly` + **₼/motor-saat** tarifi; iş qeydində traktor seçiləndə sürücü seçici; Tamamlada «Sürücü haqqı» **fəhlə haqqından AYRI qeyd**; texnika sayğacı iş saatlarından törəyir | `hesabat/S0 run №2...18.07.md:12` | **BLOKER** | İCRA |
| D-20 | 18.07 | **F-R2 (bug, orta):** fəhlə + sürücü avto-borcları **EYNİ sənəd №-si** alır (`MS-047` ×2, MS-048 atlanır) — sənəd-№ istinadları qeyri-unikaldır | `hesabat/S0 run №2...18.07.md:33` | VACİB | İCRA (fix təklifi) |
| D-21 | 18.07 | **F-R1 (dizayn sualı):** tərəf-səviyyə gecikmə siqnalı TAM ÖRTÜLMÜŞ qeydin due-undan hesablanır; təklif: `_dueInMap/_dueOutMap` yalnız AÇIQ qeydlərdən | `hesabat/S0 run №2...18.07.md:35` | UI-ONLY *(bax qeyd)* | AÇIQ |

> **D-21 qeydi:** hesabatın kanonu ARTIQ düzgündür — `texniki-hesabat/03-modullar/3.13-alerts.md:50` siqnal #1 şərti: «Tərəf üzrə **ən erkən AÇIQ** (tam örtülməmiş) `dueDate`…». Yəni hesabatda dəyişiklik LAZIM DEYİL; düzəliş prototip tərəfindədir. Ona görə UI-ONLY (backend spesifikasiyasına təsiri yoxdur).

### 1.4 — 2026-07-21 (S4 Aqro paketi)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-22 | 21.07 | **D-01 çoxsortluluq:** seksiyasız kvartalda **dolu cərgəyə FƏRQLİ sort + ƏL «ağac/cərgə» sayı** → yaşıl ƏLAVƏ; eyni sort → blok; `rowSorts` **saxlanmır**, əkmələrdən törəyir | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:8–12` | VACİB | İCRA |
| D-23 | 21.07 | **D-14 İNTENSİVLİK:** `ağac/ha = 10000 ÷ (cərgə arası × ağac arası)`; hədlər **<400 Ənənəvi · 400–1499 İntensiv · ≥1500 Super-intensiv**; kvartal detalında avto-etiket + wizard-da **əl override** | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:20–23`; əsaslandırma `hesabat/Yeni paket planı - 2026-07-16.md:67` | **BLOKER** | İCRA |
| D-24 | 21.07 | **D-11 ağac itkisi v1:** səbəb kataloqu 4→5 (+«Məhsuldar deyil — çıxarıldı», +«Mexaniki zədə»); modala **OPSİONAL «Cərgə №si»** + əkmə intervalı validasiyası; xəritə metasında «· −N itki»; audit diff-inə «cərgə N» | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:14–17`; düzəliş etirafı `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:23` | VACİB | İCRA |
| D-25 | 21.07 | **D-21 wizard 4-cü addım:** «Materialsız keç — hamısını söndür» ↔ «Normaları geri qaytar» | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:26–27` | UI-ONLY | İCRA |

### 1.5 — 2026-07-22 (S4 v2 / v3 / v4 / v5 — sahibin canlı rəy turları)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-26 | 22.07 | **② Tutum aşımı = AMBER XƏBƏRDARLIQ, QƏSDƏN BLOK DEYİL** («mövcud 100 + yeni 200 = 300 — nominal tutum ~100-dən artıqdır»); əsas: tozlayıcı/sınaq ağacları mövcud ağacların ARASINA əkilir (interplanting) | `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:10–11` | **BLOKER** | İCRA |
| D-27 | 22.07 | **④ «Heç vaxt məcbur etmə»:** bütöv-cərgə çoxsort **İSTƏNİLƏN kvartalda** açıldı (seksiyalı daxil); xəritədə 1-ci seksiya xanasında + banner «real yerləşmə: bütün cərgə boyu» | `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:16–17` — **21.07-nin öz qərarını geri qaytarır** (`hesabat/S4 icra...21.07.md:12`: «seksiyalı kvartalda bütöv-cərgə çoxsort QƏSDƏN bağlı») | **BLOKER** | İCRA |
| D-28 | 22.07 | **① Tutum/boş yer paneli:** dolu cərgə seçiləndə amber panel — hər cərgə qrupu üçün «Sort — N ağac · tutum ~N · boş yer ~N» | `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:7–8` | VACİB | İCRA |
| D-29 | 22.07 | ③ eyni-sort mesajının kontekstləşməsi («Golden onsuz da bu cərgə(lər)dədir — qələm ikonu ilə redaktə edin») | `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:13–14` | UI-ONLY | İCRA |
| D-30 | 22.07 | **İtki səbəb kataloqu AÇIQ:** «+ Başqa səbəb…» → yazılan mətn qeydə düşür **VƏ yadda saxlanılır** (növbəti dəfə siyahıda) | `hesabat/S4 v2 sahib rəyi icrası - 2026-07-22.md:22` | VACİB | İCRA |
| D-31 | 22.07 | **v3① cərgə-səviyyə itki çıxımı:** cərgə-hədəfli itkilər xəritə metasından, cərgə detalından və SORT BÖLGÜSÜndən də çıxılır | `hesabat/S4 v3 ikinci rəy turu - 2026-07-22.md:5–10` | VACİB | İCRA |
| D-32 | 22.07 | **v3② itki CƏRGƏ ARALIĞI + bölgü qaydası:** «61» də, «60-68» də yazıla bilər; **say cərgələrə BAŞDAN bölünür** (test: 150 @ 60–62 → 70/70/10); qeyd `rowA–rowB` ilə saxlanır; təkrar itkidə əvvəlkilər düşülür | `hesabat/S4 v3 ikinci rəy turu - 2026-07-22.md:12–16` | **BLOKER** | İCRA |
| D-33 | 22.07 | **v4② «cari sort» semantikası:** canlı sayı 0 olan cərgə «**boş · əvvəl Fuji**» (tarix qalır, cari sort yox); kvartal «Sortlar» başlığı və filtr çipləri yalnız **CANLI** sortları göstərir; əkmə qeydi (×0) + audit tarixi saxlayır | `hesabat/S4 v4 boş yer və sort etiketi - 2026-07-22.md:12–20` | VACİB | İCRA |
| D-34 | 22.07 | **SAHİB TƏSDİQİ — REPLANT:** «100% edərik — dolu vurub çıxarıla bilər, qırılıb yenidən eyni sort əkilir» | `hesabat/S4 v4 boş yer və sort etiketi - 2026-07-22.md:29` | **BLOKER** | İCRA (03.08) |
| D-35 | 22.07 | **SAHİB — «İTKİ = ZİYAN»:** D-23 dizaynında itki qeydləri ziyan jurnalında **görünməli/seçilə bilməli** | `hesabat/S4 v4 boş yer və sort etiketi - 2026-07-22.md:30`; həmçinin `hesabat/S4 v2...22.07.md:32` | **BLOKER** | İCRA (03.08) |
| D-36 | 22.07 | **v5 seksiya çipləri:** cərgə-hədəfli itki SEKSİYA BÖLGÜSÜ kartlarından da düşür (1-ci seksiyadan, sort-uyğun) | `hesabat/S4 v4 boş yer və sort etiketi - 2026-07-22.md:25–26` | VACİB | İCRA |

### 1.6 — 2026-08-03 (S5 icra hesabatı)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-37 | 03.08 | **D-23 ZİYAN JURNALI** — Maliyyənin **6-cı alt-tabı**; ağac itkiləri avto (itki=ziyan); sətirdə «iqtisadi/təbii» tag + opsional ₼; **əl ziyan qeydi** (Məhsul/Material/Texnika/İnfrastruktur/Digər); **kassaya toxunmur**; 3 stat kartı + aylıq qruplar; silmə surətlə auditə; **maya hovuzuna GİRMİR** | `hesabat/S5 icra hesabatı - 2026-08-03.md:6`; uçot əsası `hesabat/Yeni paket planı - 2026-07-16.md:71` | **BLOKER** | İCRA |
| D-38 | 03.08 | **REPLANT icrası:** İtki tarixçəsində «Yenidən əkin» → modal (say ≤ çıxarılan, tarix) → **yeni əkmə (yaş 1)** + itkiyə «**yeri doldurulub**» möhürü; kök dəyişiklik: `rowSorts` törəməsi **əkmə-id-aware** | `hesabat/S5 icra hesabatı - 2026-08-03.md:7` | **BLOKER** | İCRA |
| D-39 | 03.08 | **D-12 PROQNOZ MAYA:** Maya tabında bənövşəyi PROQNOZ bloku — kvartala «gözlənilən məhsul (t)» **əl inputu** → `proqnoz maya = sezon xərci ÷ ton`; fakt sütunu «N kq · gözlənilənin X%-i»; avto-proqnoz YOX | `hesabat/S5 icra hesabatı - 2026-08-03.md:8`; dizayn `hesabat/Yeni paket planı - 2026-07-16.md:70` | **BLOKER** | İCRA |
| D-40 | 03.08 | `fmt()` qlobal qəpik-dəqiq — «0.20 ₼ hər yerdə», dislaymer silindi | `hesabat/S5 icra hesabatı - 2026-08-03.md:10` | UI-ONLY | İCRA |

### 1.7 — 2026-08-03 (Sahib canlı raundu — 8 tapıntı, v2–v11)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-41 | 03.08 | **Material ziyanı = REAL ANBAR ƏMƏLİYYATI:** seçim + qalıq-cap + **FIFO dəyər** + `matDeltas`/«yararsız» sətri | `hesabat/Sahib canlı raundu - 2026-08-03.md:6` | **BLOKER** | İCRA |
| D-42 | 03.08 | Ziyan mənbəyi **kontekstli**: kvartal seçilibsə HƏMİN kvartalın sahə materialları, boşsa anbar | `hesabat/Sahib canlı raundu - 2026-08-03.md:7` | VACİB | İCRA |
| D-43 | 03.08 | Texnika ziyanında **reyestrdən maşın seçimi MƏCBURİ**; İnfrastruktur → sərbəst mətn + «şpaler/tros → Material+kvartal» yönləndirməsi | `hesabat/Sahib canlı raundu - 2026-08-03.md:8` | VACİB | İCRA |
| D-44 | 03.08 | **Mənfi sayım fərqi → Ziyan jurnalına AVTO** | `hesabat/Sahib canlı raundu - 2026-08-03.md:10` | **BLOKER** | İCRA |
| D-45 | 03.08 | Ziyan tabı redizaynı: kateqoriya çipləri, axtarış+aralıq, sətir-detal modalı (kvartala keçid), **CSV ixracı**; kartlar loss-run standartına | `hesabat/Sahib canlı raundu - 2026-08-03.md:12` | VACİB | İCRA |
| D-46 | 03.08 | **B1–B5 «ok»** — hamısı default ilə təsdiqləndi (Ting transferi bağlı · transfer ləğvi = əks-transfer · bağlararası avto-əvəzləşdirmə YOX · maaş/köçürmə şəxs siyahısı süzgəcsiz · «Bağlar-arası» seed yozumu). Deaktiv-switch də həmin gün qapandı (yalnız kateqoriyalar tabında) | `hesabat/Sahib qərar sənədi - 2026-07-15.md:3` (☑ QAPANDI 2026-08-03) + `:20–28` | VACİB | İCRA |

> **Əlavə sübut (D-37/38/39 üçün):** `hesabat/Sahib canlı raundu - 2026-08-03.md:9` — «persistUser açar xəritəsində **userZiyan / userLossMeta / userForecast** yox idi» → bu üç yeni **saxlanan varlıq** hesabatda ümumiyyətlə mövcud deyil (qrep: 0 nəticə).

### 1.8 — 2026-08-04 (S5 klik-turu)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-47 | 04.08 | Ziyan A bloku — 8 düzəliş: təsvir/səbəb ayrılması, mənfi işarənin götürülməsi, 3 sadə kart, «**Sayım fərqi**» **ayrıca kateqoriya**, texnika qeydində maşın adı, eyni-gün sıralama + saat, **«iqtisadi/təbii» anlayışının TAM YIĞIŞDIRILMASI** (03.08 tagının geri alınması) | `hesabat/S5 klik-turu yekunu - 2026-08-04.md:6` | VACİB | İCRA |
| D-48 | 04.08 | **Replant 3 sistem bugu bağlandı:** (1) boş-yer limiti + avto-möhür + silinəndə geri-açılma; (2) **mərkəzi `lossRowAllocOf`** — xronoloji, canlıya cap; (3) **yanlış itki qeydinin SİLİNMƏSİ** (audit izi ilə) | `hesabat/S5 klik-turu yekunu - 2026-08-04.md:8–11` | **BLOKER** | İCRA |
| D-49 | 04.08 | Ziyan görünürlüyü: **Dashboard maliyyə sırasında 4-cü kart** + Gəlir xülasəsində info-sətir (siqnal-zolaq variantı RƏDD) | `hesabat/S5 klik-turu yekunu - 2026-08-04.md:16` | VACİB | İCRA |
| D-50 | 04.08 | **№16 NORMA QATI:** bağ-bağ **ƏL norması** + **konfiq hədd** + yaradılış modalında norma sahəsi | `hesabat/S5 klik-turu yekunu - 2026-08-04.md:17`; icra sübutu `hesabat/Reyestr auditi və plan - 2026-08-05.md:16` («bağ-bağ norma inputu») | **BLOKER** | İCRA |

### 1.9 — 2026-08-05 (5 plan)

| № | Tarix | Qərar | Mənbə | Təsnif | Status |
|---|---|---|---|---|---|
| D-51 | 05.08 | **Reyestr R1 (dürüstlük):** canlı `finLedger` Balans sütunu; **Ünvan / VÖEN / Qeyd** sütunları; user əlavələrində **real «Növ» (Hüquqi/Fiziki)** | `hesabat/Reyestr auditi və plan - 2026-08-05.md:3` (icra), plan `:56–59`, qüsur `:11` | **BLOKER** | İCRA |
| D-52 | 05.08 | **Reyestr R2 (master-detail):** sətir-klik → detal modalı **8 tabda**, əlaqəli **canlı** qeydlərlə (müştəri→satışlar+borc; işçi→iş qeydləri+maaş; material→partiyalar; sort→əkmələr+itki; kateqoriya/vahid→istifadə sayı) | `hesabat/Reyestr auditi və plan - 2026-08-05.md:3`, plan `:61–63` | VACİB | İCRA |
| D-53 | 05.08 | **Reyestr R3:** **baza qeydlərinə override-edit + TOMBSTONE SİLMƏ + 3-pilləli qayda** | `hesabat/Reyestr auditi və plan - 2026-08-05.md:3`; plan `:66–68` | **BLOKER** | İCRA |
| D-54 | 05.08 | Silmə təsdiqində **istifadə sayı** («Bu müştərinin 3 satışı var») + istinadlıda deaktiv tövsiyəsi; sil düyməsi qalır, ikinci addımla | `hesabat/Reyestr auditi və plan - 2026-08-05.md:68`, araşdırma `:50` | VACİB | İCRA |
| D-55 | 05.08 | **Reyestr R4:** sort olunan başlıqlar + `tel:` linklər + boş sütun təmizliyi | `hesabat/Reyestr auditi və plan - 2026-08-05.md:3`, `:70–71` | UI-ONLY | İCRA |
| D-56 | 05.08 | **Göllər: real CRUD seçildi** (ilkin CRUD icra olundu; «ayrıca böyük bölmə sahib məlumatını gözləyir») | `hesabat/Reyestr auditi və plan - 2026-08-05.md:3`; sual `:75` | VACİB | İCRA (qismən) |
| D-57 | 05.08 | **İşçi qatları D1:** 3 tabın başına izah bannerləri («login istifadəçisi ≠ adlı işçi ≠ günəmuzd kateqoriyası») | `hesabat/İşçi qatları analizi - 2026-08-05.md:36–39` | UI-ONLY | PLAN |
| D-58 | 05.08 | **İşçi qatları D2:** aylıq maaşlı şəxslər «İşçi kateqoriyaları» cədvəlindən ÇIXSIN; **deaktiv açarı İşçilər tabına KÖÇSÜN** (03.08 qərarına yenidən baxış) | `hesabat/İşçi qatları analizi - 2026-08-05.md:41` | VACİB | PLAN |
| D-59 | 05.08 | **İşçi qatları D3:** rol matrisi **real 3 rola** (Sahib · Operator/briqadir · Aqronom) və real modul siyahısına endirilsin | `hesabat/İşçi qatları analizi - 2026-08-05.md:43`; diaqnoz `:26` («Rol matrisi butafordur») | **BLOKER** | PLAN |
| D-60 | 05.08 | **İşçi qatları D4:** users ↔ staff körpüsü — İstifadəçilər cədvəlində «İşçi qeydi» sütunu | `hesabat/İşçi qatları analizi - 2026-08-05.md:45` | VACİB | PLAN |
| D-61 | 05.08 | **U1 İstifadəçi CRUD:** «+ Yeni istifadəçi» (Ad Soyad · E-poçt · Rol · **Bağ əhatəsi** · Qeyd); `userSysUsers` persist; e-poçt kilidli; **SİLMƏ YOX — yalnız deaktiv**; deaktivlə giriş bloklanır; hər əməliyyat auditə | `hesabat/Sistem girişi planı - 2026-08-05.md:19–25` | VACİB | PLAN |
| D-62 | 05.08 | **U2 ROL İCAZƏLƏRİ CANLI:** matris xanaları Sahib üçün klik-toggle → **`cfgRolePerms[rol][modul]` PERSİST**; **nav gating matrisdən törəyir**; Sahib sütunu kilidli; dənəlik = yalnız tab görünürlüyü | `hesabat/Sistem girişi planı - 2026-08-05.md:27–31` | **BLOKER** | PLAN |
| D-63 | 05.08 | **U3 Bağ əhatəsi TƏTBİQ olunur** — «İndiki scope sadəcə mətn idi — yalan; ya tətbiq, ya çıxarılmalıdır» | `hesabat/Sistem girişi planı - 2026-08-05.md:33–34` | VACİB | PLAN |
| D-64 | 05.08 | **T1 Tənzimləmələr 4 bölmə + YENİ konfiq parametrləri:** Doza kənarlaşması · **Norma kənarlaşması (%)** · **İntensivlik hədləri** · **İşçi ödəniş dövrü** · **Ödəniş günü** · **İcarə bitmə (gün)** · **Norma-altı dövr pəncərəsi** | `hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:18–22` | **BLOKER** | PLAN |
| D-65 | 05.08 | **T3:** dəyər defaultdan fərqlidirsə «defolta qaytar» linki + «default: X» hinti | `hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:26` | VACİB | PLAN |
| D-66 | 05.08 | **T4:** hər tənzimləmə dəyişikliyi auditə («Tənzimləmələr» modulu: köhnə → yeni) | `hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:28`, boşluq `:6` | UI-ONLY *(bax qeyd)* | PLAN |
| D-67 | 05.08 | **T2/T5:** yapışqan bölmə-nav + bölmə kartları; izah dili 1 cümləyə, jarqonsuz | `hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:24`, `:30` | UI-ONLY | PLAN |
| D-68 | 05.08 | **K1:** «Kateqoriyalar» tabı = yalnız MALİYYƏ, adı «Maliyyə kateqoriyaları»; tip çipləri (Hamısı/Gəlir/Xərc/Sərmayə/Kanal); «+ Yeni qeyd» → **tip seçicili TƏK modal** | `hesabat/Kateqoriyalar restrukturu planı - 2026-08-05.md:15–18`; qüsur `:7` | VACİB | PLAN |
| D-69 | 05.08 | **K2:** **Məhsul kateqoriyaları ÖZ DOMENİNƏ köçür** — Məhsullar tabında çip-zolaq: filtr + qələm (ad dəyişmə **məhsullara yayılır**) + sil (**istifadə sayı ilə təsdiq**) + «+ Yeni kateqoriya» | `hesabat/Kateqoriyalar restrukturu planı - 2026-08-05.md:20–22` | **BLOKER** | PLAN |

> **D-66 qeydi:** hesabatın kanonu ARTIQ bunu tələb edir — `texniki-hesabat/03-modullar/3.16-cross-cutting.md:38` (`PATCH /v1/org-settings` … «**audit field-diff**»). Boşluq prototipdədir, hesabatda deyil → UI-ONLY.

---

## 2. BLOKER-lərin təfsilatı — hesabatın hansı faylı/bölməsi yenilənməlidir

Hər sətir: **niyə BLOKER** (ziddiyyət və ya tam yoxluq) + **hesabatdakı dəqiq ünvan**.

| № | BLOKER | Hesabatdakı vəziyyət (sitat) | Yenilənməli fayl/bölmə |
|---|---|---|---|
| D-04 | Excel/CSV import — 6 hədəf reyestr | Qrepdə `import` üzrə YEGANƏ nəticə: `texniki-hesabat/06-inteqrasiyalar.md:125` — «KML / Shapefile / PLT import-export → **Post-MVP epic**». Data-import səthi (fayl→sütun map→validasiya→önizləmə→yazma) hesabatda **ÜMUMİYYƏTLƏ YOXDUR** | [[texniki-hesabat/06-inteqrasiyalar]] §6.1 (ixracın yanına **idxal** alt-bölməsi) · [[texniki-hesabat/03-modullar/3.10-registry]] (idxal endpoint-ləri + validasiya) · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] (ixrac mühərriki ilə simmetrik) · [[texniki-hesabat/07-layihe-teqvimi]] (yeni faz) |
| D-07 | Tək jurnal — ÖD qəbz reyestri ayrıca DEYİL | **Ziddiyyət:** `texniki-hesabat/03-modullar/3.09-accounts.md:133` — «**Ödəniş tarixçəsi (ÖD qəbz reyestri) — sonda, kassa kitabından AYRI** (R-35 f)»; `:50` — «`GET /v1/payments` … **kassa kitabından AYRI görünüş**»; `_konvensiya.md:50` ⚡#7 — «cashbook jurnalı + 5 seçici kart + cüt-cüt NET + **ÖD qəbz reyestri**» | [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.2 (derived), §3.9.3 (`/v1/payments` semantikası), §3.9.8 (ekran müqaviləsi) · [[texniki-hesabat/_konvensiya]] §2 ⚡#7 · [[texniki-hesabat/07-layihe-teqvimi]]:186 |
| D-11 | «Kassadan ödəyə bilər» bayrağı | **Tam yoxluq:** `canPay` / «ödəyə bilər» qrepdə **0 nəticə**. `texniki-hesabat/03-modullar/3.10-registry.md:27` Employee sahələri: name/surname/position/salary/payday/farm_id/cins — bayraq yoxdur. ⚡#11 yalnız «Ödəyən məcburi» deyir, kimin ödəyə biləcəyini məhdudlaşdırmır | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 (Employee + User) · [[texniki-hesabat/03-modullar/3.02-users]] §3.2.2 · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] 3.0.1(c) R-26 paketi · [[texniki-hesabat/04-rollar-rbac]] |
| D-14 | Ümumi-FIFO örtülü qeydin ləğvi = amber, blok yalnız hədəflidə | **Ziddiyyət:** `texniki-hesabat/05-tehlukesizlik-uygunluq.md:131` — «qeydə bağlı ödəniş (ÖD) varsa, **əvvəl ödəniş(lər) ləğv olunur, sonra qeyd** — əks sıra cəhdi → **423 LOCKED**» (hədəfli/ümumi ayrımı yoxdur) | [[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.3 (R-24 ləğv sırası) · [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.4 · [[texniki-hesabat/_konvensiya]] §2 ⚡#12 |
| D-17 | BEH mexanizmi (tam borc + avto hədəfli ÖD) | **Mexanizm ziddiyyəti:** hesabatda beh = `row_type=avans` sətri, «sonrakı shipment/alış **öz partiyasına ümumi FIFO-dan ƏVVƏL offset**» (`texniki-hesabat/03-modullar/3.08-finance.md:80`, `:63`; `3.09-accounts.md:75`, `:135`). Prototip qərarı: satış **TAM məbləğlə borc** + **avto hədəfli ÖD** (`recId`) — offset deyil, ödəniş. Həmçinin hesabat bunu «SRS tərəfi, demoda ekvivalent ekran yoxdur» sayır (`3.09:135`) — bu artıq DOĞRU DEYİL | [[texniki-hesabat/03-modullar/3.08-finance]] §3.8.2 (`row_type`), §3.8.4 q.14, §3.8.8 · [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.4, §3.9.8 · [[texniki-hesabat/_konvensiya]] §2 (qayda 2 «SRS qalanlar» siyahısından beh/avans ÇIXARILMALI) |
| D-18 | İşçi ödəniş qrafiki (derived due) | **Tam yoxluq + ziddiyyət:** `payday` hesabatda **sərbəst mətn** (`texniki-hesabat/03-modullar/3.10-registry.md:27`: «`payday?` (ödəniş günləri — **sərbəst mətn**)»); `due_date` isə «nisyədə MƏCBURİ» **əl** dəyəri (`3.08-finance.md:27`). Qrafik dövrü/günü, tərəf override-i, derived due — **0 nəticə** | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 (Employee) · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 (`org_settings`) · [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.2 (derived due) · [[texniki-hesabat/03-modullar/3.13-alerts]] (siqnal #1/#2 mənbəyi) |
| D-19 | Sürücü: saatlıq/motor-saat ödəniş modeli | **Tam yoxluq:** «sürücü», «hourly», `pay_mode` → qrepdə **0 nəticə**. `texniki-hesabat/03-modullar/3.10-registry.md:27` Employee-də yalnız `salary` (₼/ay). `3.06-field-work.md:26` `work_entry_workers` = **adsız günəmuzd** kateqoriya sətri. Motor-saat yalnız texnika sayğacıdır (`3.12-machinery.md:18`), haqq bazası deyil | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 · [[texniki-hesabat/03-modullar/3.06-field-work]] §3.6.2/§3.6.4 q.13 · [[texniki-hesabat/03-modullar/3.12-machinery]] §3.12.4 · [[texniki-hesabat/03-modullar/3.17-er-hub]] (yeni sahələr) |
| D-23 | İntensivlik təsnifatı | **Tam yoxluq:** «intensiv», «sıxlıq», «density» → **0 nəticə**. Kvartalda `row_space`/`tree_gap` var (`3.03-land.md:25`), amma törəmə ağac/ha, hədlər və override sahəsi yoxdur | [[texniki-hesabat/03-modullar/3.03-land]] §3.3.2 (kvartal sahəsi) + §3.3.6 (derived) · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 (hədlər konfiqi) · [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.8 |
| D-26 | Tutum aşımı BLOK deyil, amber | **Ziddiyyət:** `texniki-hesabat/03-modullar/3.05-plantings.md:65` R-15 guard-ı yalnız BLOK dilində yazılıb; tutum/kapasit anlayışı **ümumiyyətlə yoxdur** (qrep: `tutum` yalnız gölün `capacity`-si üçün) | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.4 q.2 (R-15), §3.5.5, §3.5.8 |
| D-27 | Bütöv-cərgə çoxsort istənilən kvartalda | **Ziddiyyət:** `texniki-hesabat/03-modullar/3.05-plantings.md:65` — «**whole-over-whole overlap — BLOK**; qısa cərgə çatmadığı seksiyaya əkilə bilməz — BLOK» | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.4 q.2 (R-15 yenidən yazılmalı), §3.5.5 validasiya, §3.5.8 |
| D-32 | İtki cərgə ARALIĞI + «BAŞDAN bölgü» | **Tam yoxluq:** `texniki-hesabat/03-modullar/3.17-er-hub.md:28` — `planting_losses (ekme_id, qty, reason, loss_date ⏳Q5)`. `row_range` yoxdur, bölgü qaydası yoxdur, əvvəlki itkilərin düşülməsi yoxdur | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.2 (`planting_losses`), §3.5.4 (yeni bölgü qaydası), §3.5.6 (derived cərgə-səviyyə canlı say) · [[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2 |
| D-34/D-38 | Replant axını | **Tam yoxluq:** «replant», «yenidən əkin» → **0 nəticə**. Eyni sortun təkrar əkini üçün nə axın, nə «yeri doldurulub» möhürü, nə də əkmə-id-aware `rowSorts` var (`3.05:101`: «`rowSorts` — seksiya-indeksli … read-time törənir») | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.2 (`planting_losses` + `replanted_by`), §3.5.3 (endpoint), §3.5.4 (R-15 istisnası), §3.5.6 (rowSorts törəməsi) |
| D-35/D-37 | ZİYAN jurnalı (yeni domen) | **Tam yoxluq + 2 ziddiyyət:** «ziyan» → **0 nəticə**. (a) `_konvensiya.md:44` ⚡#1 — Maliyyə **5 alt-tab** (indi 6); (b) `texniki-hesabat/03-modullar/3.17-er-hub.md:55` — «`disposal` → «**Sərmayə itkisi**» sətri / **Məsrəf cost_allocation**», halbuki yeni qərar: ziyan **maya hovuzuna GİRMİR** | **YENİ modul faylı** (`03-modullar/3.18-damages.md` və ya `finance` daxilində) · [[texniki-hesabat/_konvensiya]] §2 ⚡#1 · [[texniki-hesabat/03-modullar/3.08-finance]] §3.8.4 (maya hovuzu istisnası) · [[texniki-hesabat/03-modullar/3.07-materials]] (`disposal_events` routing) · [[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2/§3.17.4 · [[texniki-hesabat/04-rollar-rbac]] §4.3 (yeni alt-tab xanası) |
| D-39 | Proqnoz maya | **Birbaşa ziddiyyət:** `texniki-hesabat/03-modullar/3.08-finance.md:74` — «**Pre-harvest maya GÖSTƏRİLMİR** (⚡SRS-v2 #21, owner 13.07): yığım faktı yoxdursa maya BOŞ; SRS-in «planlanan yield ilə ≈ təxmin» mexanizmi **LƏĞV** (proqnoz-kopyalama kodu **silinib**)». Eyni qadağa: `3.14-dashboard.md:67`, `:128`; `08-inkisaf-prosesi.md:111`; `02-texniki-memarliq.md:99` | [[texniki-hesabat/03-modullar/3.08-finance]] §3.8.4 q.8 (⚡#21 yenidən tərif) · [[texniki-hesabat/03-modullar/3.14-dashboard]] §3.14.4 q.10 · [[texniki-hesabat/02-texniki-memarliq]] §2.4 · [[texniki-hesabat/08-inkisaf-prosesi]] §8.4.2 golden-test 4 · [[texniki-hesabat/_konvensiya]] §2 ⚡#21 |
| D-41 | Material ziyanı = FIFO-lu real stok hərəkəti | **Ziddiyyət:** hesabatda `disposal_events` var (`3.17:30`), amma maliyyə routing-i «Sərmayə itkisi / Məsrəf cost_allocation»dır (`3.17:55`); yeni qərarda dəyər **Ziyan jurnalına** düşür və mayaya girmir | [[texniki-hesabat/03-modullar/3.07-materials]] §3.7.4 (disposal), §3.7.6 · [[texniki-hesabat/03-modullar/3.08-finance]] §3.8.4 · yeni Ziyan bölməsi |
| D-44 | Mənfi sayım fərqi → avto Ziyan | **Ziddiyyət:** `texniki-hesabat/05-tehlukesizlik-uygunluq.md:139` — «stok uyğunsuzluğu (aylıq stocktake fərq hesabatı → **adjustment/disposal event**, məcburi səbəb)»; `3.10-registry.md:34` sistem-qorunan kateqoriya «sayım-fərqi (adjustment)». Yeni: fərq **Ziyan jurnalına avto** | [[texniki-hesabat/03-modullar/3.07-materials]] §3.7.4 (stocktake) · [[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.5 · yeni Ziyan bölməsi |
| D-48 | İtki qeydinin SİLİNMƏSİ + mərkəzi bölgü | **Birbaşa ziddiyyət:** `texniki-hesabat/_konvensiya.md:70` №26 — «Ağac itkisi modalı KANONDUR (say + tarix + səbəb; … **geri alınmır**)» | [[texniki-hesabat/_konvensiya]] §2 №26 · [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.3/§3.5.4 (silmə + audit surəti) · [[texniki-hesabat/03-modullar/3.15-audit]] §3.15.4 |
| D-50 | Bağ-bağ ƏL norması + konfiq hədd | **Ziddiyyət:** `_konvensiya.md:49` ⚡#6 — «Nəzarət = **norma-median R-27**: son-10 oxşar qeydin medianı, <0.8×»; `3.13-alerts.md:34` — «norma-median pəncərəsi son-10 / 0.8× … prototipdə **sabit kodlanmış**»; `3.17:41` — norma-median **saxlanmır** (derived). Yeni: kataloqda saxlanan **əl norması** + konfiq hədd | [[texniki-hesabat/_konvensiya]] §2 ⚡#6 · [[texniki-hesabat/03-modullar/3.06-field-work]] §3.6.4 q.9 (R-27) · [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 (`task_types`) · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 · [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.9 |
| D-51 | Party: Ünvan/VÖEN/Qeyd + Növ (Hüquqi/Fiziki) | **Tam yoxluq:** `texniki-hesabat/03-modullar/3.10-registry.md:26` — Party = «`ad*` · `tip*` enum `Müştəri · Təchizatçı · Torpaq sahibi` · `telefon?`». VÖEN/ünvan qrepdə **0 nəticə** (yalnız e-poçt kontekstində «ünvan» sözü) | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 (Party) · [[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2 (`parties`) · [[texniki-hesabat/06-inteqrasiyalar]] §6.2 (mühasibat seam — VÖEN dəyəri) |
| D-53 | Baza qeydlərinə override-edit + tombstone silmə | **Birbaşa ziddiyyət:** `_konvensiya.md:68` ⚡#30 — «(b) **system/base kataloq silinmir** (R-25 deaktiv); (c) yalnız **user kataloq əlavəsi** silinə bilər»; eyni: `05-tehlukesizlik-uygunluq.md:69` — «base seed → **yalnız deaktiv**» | [[texniki-hesabat/_konvensiya]] §2 ⚡#30 · [[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.2 (lifecycle cədvəli) · [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.4 · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] 3.0.6 |
| D-59 | Rol matrisi real 3 rola | **Birbaşa ziddiyyət:** `_konvensiya.md:45` ⚡#2 — «**6 rol** … Matris **6 × 11** yenidən qurulur»; `05-tehlukesizlik-uygunluq.md:181` — «**6 statik rol (enum)**» | [[texniki-hesabat/04-rollar-rbac]] §4.1/§4.2/§4.3 · [[texniki-hesabat/_konvensiya]] §2 ⚡#2 · [[texniki-hesabat/03-modullar/3.02-users]] §3.2.2 · [[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.3 |
| D-62 | Rol-icazə matrisi CANLI (persist) | **Birbaşa ziddiyyət:** `texniki-hesabat/03-modullar/3.02-users.md:49` — «Rol-icazə matrisi **entity DEYİL** — 6 rol statik enum olduğundan matris **kod-səviyyəli sabitdir**»; `:117` — «mənbə `/v1/roles`; **redaktə YOX**»; `3.17-er-hub.md:41` — «Cədvəl OLMAYAN anlayışlar: … **rol-icazə matrisi (statik kod-sabit)**»; `04-rollar-rbac.md:27` — «DB-də ayrıca `Permission`/`RolePermission` cədvəli **yoxdur**» | [[texniki-hesabat/03-modullar/3.02-users]] §3.2.2/§3.2.3/§3.2.8 · [[texniki-hesabat/04-rollar-rbac]] §4.1/§4.3 · [[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2 (yeni cədvəl) · [[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.3 |
| D-64 | Yeni konfiq parametrləri (6 ədəd) | **Tam yoxluq:** `texniki-hesabat/03-modullar/3.16-cross-cutting.md:26` — `org_settings` YALNIZ: `cfg_start_point · cfg_row_space · cfg_doza_pct · terminology_l2/l3 · phi_mode`. `3.13-alerts.md:121` bunu ⏳ kimi qeyd edir: «Sabit hədlərin konfiqə çıxarılması: icarə **180 gün**, norma **son-10 / 0.8×**» — indi owner qərarı var | [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 · [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.2/§3.13.9 · [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.8 №5 |
| D-69 | Məhsul kateqoriyaları öz domenində + CRUD | **Tam yoxluq:** `fin_categories.tip` enum = **yalnız 4** (`Gəlir · Məsrəf · Sərmayə · Kanal` — `3.10-registry.md:34`), «Məhsul» tipi yoxdur; `products` = «`ad*` … **MVP-də siyahı sabitdir — CRUD yox**» (`3.10:32`), kateqoriya FK-sı yoxdur. «Məhsul kateqoriya» qrepdə **0 nəticə** | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.2 (Product + yeni ProductCategory), §3.10.3 (CRUD), §3.10.8 (tab müqaviləsi) · [[texniki-hesabat/03-modullar/3.17-er-hub]] §3.17.2 |

### 2.1 VACİB-lərin hesabat ünvanları (qısa xəritə)

| № | Yenilənməli fayl/bölmə | Qeyd |
|---|---|---|
| D-03 | [[texniki-hesabat/03-modullar/3.12-machinery]] §3.12.2 (`type` enum-a `özügedən/aqreqat` + «qoşulduğu texnika» FK) · §3.12.9 | Plan: `hesabat/Yeni paket planı - 2026-07-16.md:61`. **S3 hesabatı bu qovluqda YOXDUR** → icra vəziyyəti mənbədə yoxdur |
| D-08 | [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 · [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.5 siqnal #12 (`180 gün` sabit → konfiq) | `3.13-alerts.md:121` bunu ⏳ kimi saxlayır |
| D-09 | [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.3 (siyahı sorğusuna `period` parametri) | Sabit pəncərə əvəzinə istifadəçi seçimi |
| D-12 | [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.2/§3.9.6 (FIFO növbəsinin başlanğıc elementi) | ⚡#20 ilə uyğun (`_konvensiya.md:62`) — yalnız açıq yazılmalı |
| D-13 | [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.3 (`/v1/balances`-a `bucket` filtri) | Aging özü kanondadır (`3.09:34`, `:108`) |
| D-15 | [[texniki-hesabat/03-modullar/3.14-dashboard]] §3.14.4 q.4 | `3.14:61` hazırda «İşçi borcu hələlik kənar verəcəklə birdir» deyir — indi ayrıca kart |
| D-20 | [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] 3.0.5 (DocNoService) · [[texniki-hesabat/03-modullar/3.06-field-work]] §3.6.4 q.13 | Avto əmək sətirlərinin hər biri öz № almalıdır |
| D-22 | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.4 q.2 | `3.05:65` artıq «fərqli sort … əl-sayı ilə ƏLAVƏ» deyir — dəqiqləşmə lazımdır |
| D-24, D-30, D-31, D-33, D-36 | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.2 (`planting_losses.reason` kataloqu), §3.5.6 (cərgə/seksiya-səviyyə derived), §3.5.8 | Səbəb kataloqu istifadəçi-genişlənəbilən olur |
| D-28 | [[texniki-hesabat/03-modullar/3.05-plantings]] §3.5.6 (tutum/boş yer derived) | |
| D-42, D-43, D-45, D-47, D-49 | Yeni Ziyan bölməsi · [[texniki-hesabat/03-modullar/3.14-dashboard]] §3.14.8 · [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.3 (`/v1/exports?type=` — **5 tipdən 6-ya**) | İxrac tipləri: `fin\|fw\|maya\|mayaiz\|audit` (`3.16:38`) |
| D-46 | [[texniki-hesabat/_konvensiya]] §2 (⚡#3 Ting istisnası) · [[texniki-hesabat/03-modullar/3.07-materials]] · [[texniki-hesabat/03-modullar/3.09-accounts]] §3.9.4 | B1–B5 kanonu təsdiqləyir — mətnə «owner 03.08 təsdiqi» qeydi |
| D-52, D-54 | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.3 (detal + istifadə-sayı endpoint-ləri), §3.10.8 | |
| D-56 | [[texniki-hesabat/03-modullar/3.03-land]] §3.3.2/§3.3.3 | Kanonla uyğun (lakes CRUD var) — `status` enum ⏳ №55 hələ açıq |
| D-58, D-60 | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.8 · [[texniki-hesabat/03-modullar/3.02-users]] §3.2.2 (`employee_id` FK) | |
| D-61, D-63 | [[texniki-hesabat/03-modullar/3.02-users]] §3.2.3 · [[texniki-hesabat/04-rollar-rbac]] §4.4/§4.5.2 | `POST /v1/users` + `user_farm_scopes` onsuz da var (`3.02:80`, `3.17:115`) — plan kanonla UYĞUNDUR |
| D-65 | [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.2 (default dəyərlər onsuz da sənədlidir) | |
| D-68 | [[texniki-hesabat/03-modullar/3.10-registry]] §3.10.8 (tab adı 13 tab siyahısında) | `fin_categories.tip` enum artıq 4 tiplidir — yalnız UI modalı + tab adı |

---

## 3. Cavabsız owner sualları — 05.08 tarixli 5 planın «Sahibə suallar» bölmələri

**Cəmi 23 sual.** `KOD-BLOKER` = cavab olmadan backend sxeması/invariantı seçilə bilməz.

### 3.1 Reyestr auditi və plan — 6 sual (`hesabat/Reyestr auditi və plan - 2026-08-05.md:74–79`)

| # | Sual | Kod-bloker? | Vəziyyət |
|---|---|---|---|
| R-Q1 | Göllər: real reyestr edək, yoxsa tabı çıxaraq? (`:75`) | Xeyr | **CAVABLANIB** — «Göllər ilkin CRUD» (`:3`) |
| R-Q2 | Demo seed müştəri/təchizatçılar real istifadədə qalacaqmı? (`:76`) | **BƏLİ** — seed strategiyası + `is_base` semantikası | Cavab verilib («Sahibin 6 cavabı», `:3`), lakin **cavabın MƏTNİ bu mənbədə YOXDUR** → `[[log]]` 05.08 · 2–8 oxunmalıdır |
| R-Q3 | Müştəri/təchizatçı sahələri: Növ+telefon+qeyd kifayətdir, yoxsa ünvan/VÖEN də? (`:77`) | Xeyr | **CAVABLANIB** — Ünvan/VÖEN/Qeyd icra olunub (`:3`) |
| R-Q4 | Silmə istinadlı qeyddə: xəbərdarlıq+icazə, yoxsa **sərt blok**? (`:78`) | **BƏLİ** — FK guard semantikası (409 vs xəbərdarlıq) | Görünür cavablanıb (R3 icra: «sil düyməsi QALIR … ikinci addımla», `:68`), **dəqiq cavab mətni mənbədə yoxdur** |
| R-Q5 | Sıra: R1→R4 ardıcıl, yoxsa əvvəl R2? (`:79`) | Xeyr | **CAVABLANIB** — R1–R4 tam icra (`:3`) |
| R-Q6 | **«Hər reyestr bağ-bağ» prinsipi** bu paketə girsin, yoxsa ayrıca S-iş? (`:79`) | **BƏLİ** — bütün master-datanın `org`-scope → `farm`-scope keçidi demək olar (ADR-0008 tenancy modelinə toxunur) | **AÇIQ** — `hesabat/S5 klik-turu yekunu - 2026-08-04.md:24`: «ayrıca dizayn söhbəti» |

### 3.2 İşçi qatları analizi — 4 sual (`hesabat/İşçi qatları analizi - 2026-08-05.md:49–53`)

| # | Sual | Kod-bloker? | Vəziyyət |
|---|---|---|---|
| İ-Q1 | D2 təsdiq? (dublikat çıxsın + deaktiv açarı İşçilərə köçsün) (`:50`) | Xeyr | **AÇIQ** |
| İ-Q2 | Tab adları dəyişsinmi? («Sistem girişi & Rollar», «Günəmuzd kateqoriyaları») (`:51`) | Xeyr | **AÇIQ** |
| İ-Q3 | **D3 matris: canlı 3-rol versiyası, yoxsa matris ümumiyyətlə yığışsın?** (`:52`) | **BƏLİ** — 6-rol enum-un taleyi; RBAC guard-larının bütün dizaynı bundan asılıdır | **AÇIQ** |
| İ-Q4 | İcra sırası: bu paket indi, yoxsa S6 importdan sonra? (`:53`) | Xeyr | **AÇIQ** |

### 3.3 Sistem girişi planı — 5 sual (`hesabat/Sistem girişi planı - 2026-08-05.md:40–45`)

> ⚠ **LINT 2026-09-23:** S-Q2/S-Q3 əslində 05.08-də cavablanıb — prototip log 05.08·10: «U2 CANLI matris (**sahib: yeni rol + əməliyyat səviyyəsi OLSUN**)» (`claude_design_logic_view/wiki/log.md:812`); 11.08 sahib klik-turu U1–U3-ü təsdiqləyib (`wiki/log.md:693`). S-Q1 (parol) → backend-də real parol var; S-Q4 → yalnız Sahib (prototip). Owner 2026-09-23 D26②–⑥ rol konfiqurasiyasını yenidən istəyib → [[syntheses/lint-2026-09-23-design-view]] §5.

| # | Sual | Kod-bloker? | Vəziyyət |
|---|---|---|---|
| S-Q1 | Parol: MVP-də parolsuz demo qəbuldur? (`:41`) | Xeyr — backend-də bcrypt/JWT onsuz da kanondur (`texniki-hesabat/03-modullar/3.01-auth.md:18`) | **AÇIQ** |
| S-Q2 | **Rollar: yalnız 3 hazır rol + icazə konfiqi, yoxsa YENİ rol yaratmaq da olsun?** (`:42`) | **BƏLİ** — statik enum ↔ dinamik `roles` cədvəli fərqi bütün sxemi dəyişir | **AÇIQ** |
| S-Q3 | **Dənəlik: tab görünürlüyü kifayətdir, yoxsa əməliyyat səviyyəsi (əlavə et/sil) də?** (`:43`) | **BƏLİ** — RBAC guard dənəliyi + matris cədvəlinin PK-sı | **AÇIQ** |
| S-Q4 | Kim idarə edir — yalnız Sahib? (`:44`) | Xeyr (default = Sahib, `04-rollar-rbac.md:47` ilə uyğun) | **AÇIQ** |
| S-Q5 | Sıra: U1→U2 bu paketdə, U3 ayrıca? (`:45`) | Xeyr | **AÇIQ** |

### 3.4 Tənzimləmələr redizaynı planı — 5 sual (`hesabat/Tənzimləmələr redizaynı planı - 2026-08-05.md:34–39`)

| # | Sual | Kod-bloker? | Vəziyyət |
|---|---|---|---|
| T-Q1 | 4 bölmə bölgüsü razı? (`:35`) | Xeyr | **AÇIQ** |
| T-Q2 | Norma-altı dövr seçicisi bura güzgülənsin, yoxsa yalnız Xəbərdarlıqlarda? (`:36`) | Xeyr | **AÇIQ** |
| T-Q3 | «Defolta qaytar» + «default: X» hinti əlavə edilsin? (`:37`) | Xeyr | **AÇIQ** |
| T-Q4 | Cfg dəyişiklikləri auditə yazılsın? (`:38`) | Xeyr — kanon **artıq tələb edir** (`3.16-cross-cutting.md:38`) | **AÇIQ** (formal) |
| T-Q5 | **Başqa parametr əlavə etmək istədiyin var?** (`:39`) | **BƏLİ (şərti)** — `org_settings` sütun dəsti bu cavabla qapanır | **AÇIQ** |

### 3.5 Kateqoriyalar restrukturu planı — 3 sual (`hesabat/Kateqoriyalar restrukturu planı - 2026-08-05.md:26–29`)

| # | Sual | Kod-bloker? | Vəziyyət |
|---|---|---|---|
| K-Q1 | K2 forması: çip-zolaq, yoxsa Məhsullar içində «Kateqoriyalar» alt-seqmenti? (`:27`) | Xeyr (UI forma) | **AÇIQ** |
| K-Q2 | Tab adı «Maliyyə kateqoriyaları» — razı? (`:28`) | Xeyr | **AÇIQ** |
| K-Q3 | Təsdiqdirsə indi icra edim? (`:29`) | Xeyr | **AÇIQ** |

---

## 4. Əlavə: 05.08-dən ƏVVƏLKİ hələ də cavabsız owner sualları

Tapşırıqda istənməyib, amma **kod başlamazdan əvvəl** eyni dərəcədə kritikdir.

| # | Sual | Mənbə | Kod-bloker? |
|---|---|---|---|
| A-1 | **⚠ «S2d maaş qrafiki (28.07 narazılıq)»** — 17.07-də təsdiqlənən qrafik modeli 28.07-də sahibi narazı salıb | `hesabat/Sahib canlı raundu - 2026-08-03.md:18` | **BƏLİ** — D-18 BLOKER-inin statusu naməlum. **28.07 tarixli sənəd bu qovluqda YOXDUR** — narazılığın məzmunu mənbədə yoxdur |
| A-2 | S2d: həftəlik ödəniş gününün defaultu (Cümə?) | `hesabat/Yeni paket planı - 2026-07-16.md:135` | Xeyr (konfiq dəyəri) |
| A-3 | **F-S1:** party-səviyyə «Ödəniş al» minDate mənbəyi qeyri-şəffafdır — ümumi ödəniş borc tarixindən əvvəlki günlə yazıla bilir. Bilərəkdənmi? | `hesabat/S0 reqressiya run-log - 2026-07-16.md:15` | **BƏLİ** — «ödəniş tarixi ≥ borc tarixi» invariantı (⚡#12) tərəf səviyyəsində pozulur |
| A-4 | **F-S2:** demo gəlir sətirlərində ləğv düyməsi görünür — lazımdırmı? | `hesabat/S0 reqressiya run-log - 2026-07-16.md:16` | Xeyr |
| A-5 | **F-S4:** Məsrəf-tipli anbar alışının ləğv yolu tapılmadı; R-13 kilidi buna bağlı deferred | `hesabat/S0 reqressiya run-log - 2026-07-16.md:18` | **BƏLİ (lite)** — MA- qeydinin ləğv axını |
| A-6 | **F-R1:** tərəf-səviyyə gecikmə yalnız AÇIQ qeydlərdən hesablansın? | `hesabat/S0 run №2...18.07.md:35` | Xeyr — kanon artıq bunu deyir (`3.13-alerts.md:50`) |
| A-7 | D-14 hədləri (400 / 1500) münasibdirmi, yoxsa Tənzimləmələrə konfiq? | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:38` | **BƏLİ (lite)** — sabit vs `org_settings` sütunu |
| A-8 | Seksiyalı kvartalda bütöv-cərgə çoxsorta ehtiyac varmı? | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:39` | Xeyr — **CAVABLANIB** 22.07 ④ (`hesabat/S4 v2...22.07.md:16`) |
| A-9 | Köhnə itki qeydlərində «Çıxarılma» səbəb adı olduğu kimi qalır — OK? | `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md:40` | Xeyr |
| A-10 | Ziyan dəyəri üçün default təklif istəyirsən (məs. material partiya qiymətindən)? | `hesabat/S5 icra hesabatı - 2026-08-03.md:19`; təkrar `hesabat/Sahib canlı raundu - 2026-08-03.md:18` | Xeyr |
| A-11 | **Proqnoz sort səviyyəsində lazımdır, yoxsa kvartal bəsdir?** | `hesabat/S5 icra hesabatı - 2026-08-03.md:19` | **BƏLİ** — proqnoz cədvəlinin PK-sı (kvartal vs kvartal+sort) |
| A-12 | S6 import: hansı reyestrdən başlayaq? | `hesabat/S5 icra hesabatı - 2026-08-03.md:19`; `hesabat/S5 klik-turu yekunu - 2026-08-04.md:23` | Xeyr (sıra) |
| A-13 | **Aqronomun 3 cavabı** (doza həddi · işçi məhlul yeri · proqnoz praktikası) — hələ gəlməyib | `hesabat/Aqronom üçün suallar - 2026-07-13.md`; açıq statusu `hesabat/Sahib canlı raundu - 2026-08-03.md:18` | **BƏLİ (lite)** — Sual 2-nin B variantı `material_catalog`-a «default işçi məhlul» sütunu əlavə edir |
| A-14 | G3 telefon qalıqları (#72, #64–67) | `hesabat/Sahib canlı raundu - 2026-08-03.md:18` | Xeyr |
| A-15 | **Sahibin «böyük task»ı — hələ yazılmayıb** | `hesabat/S5 klik-turu yekunu - 2026-08-04.md:22` | **Naməlum** — məzmun mənbədə yoxdur |

---

## 5. Mənbə boşluqları (dürüstlük qeydi)

1. **S1 və S3 sessiya hesabatları bu qovluqda YOXDUR.** Plan `hesabat/Yeni paket planı - 2026-07-16.md:83`-də S0→S6 sırası verilir, amma yalnız S0 (×2), S2, S4 (×4), S5 (×2) hesabatları var. Nəticə:
   - **D-18 «verəcək borcda tarix OPSİONAL»** (`:47`) və **D-19 «ödəniş GÜNÜ siqnalı»** (`:48`) S1-də planlanıb; D-19-un icrası dolayı təsdiqlənir (`hesabat/S0 run №2...18.07.md:13` — «GS-011 «BU GÜN»» çipi), amma **D-18-in icrası mənbədə təsdiqlənmir**. D-18 icra olunubsa, `_konvensiya.md:56` ⚡#13 («nisyədə gözlənilən ödəniş tarixi **MƏCBURİ**») ilə **BLOKER** ziddiyyət yaranır. Hazırda sübut olmadığı üçün registrə salınmadı — **yoxlanmalıdır**.
   - **D-13 anbar kateqoriyaları** (`storeCat`: İnventar · Gübrə-dərman · Ting · Texnika · Aqreqat, `:60`) və **D-06 aqreqat modeli** (`:61`) S3-də planlanıb; **icra sübutu mənbədə yoxdur**.
2. **28.07 tarixli sənəd yoxdur** — «S2d maaş qrafiki (28.07 narazılıq)» yalnız istinad kimi mövcuddur.
3. **05.08 Reyestr planındakı «Sahibin 6 cavabı»nın mətni bu qovluqda yoxdur** — `[[log]]` 05.08 · 2–8-ə istinad verilir.
4. `hesabat/` qovluğundakı 7 fayl 2026-07-16-dan əvvəlkidir (`ROL 1`, `ROL 2`, `Audit v2`, `Qarşılaşdırma v1-v2`, `Qarşılaşdırma və Roadmap`, `Aqronom üçün suallar 13.07`, `Sahib qərar sənədi 15.07`) — registrə yalnız `Sahib qərar sənədi`nin **03.08 qapanma qeydi** (D-46) daxil edildi.

## 6. Əlaqəli səhifələr

[[texniki-hesabat/_konvensiya]] · [[texniki-hesabat/00-uz-mundericat]] · [[syntheses/demo-vs-srs-2026-07-16]] · [[syntheses/open-questions]] · [[texniki-hesabat/03-modullar/3.05-plantings]] · [[texniki-hesabat/03-modullar/3.08-finance]] · [[texniki-hesabat/03-modullar/3.09-accounts]] · [[texniki-hesabat/03-modullar/3.10-registry]] · [[texniki-hesabat/04-rollar-rbac]] · [[texniki-hesabat/03-modullar/3.16-cross-cutting]]
