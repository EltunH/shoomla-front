---
title: "SRS §09 — Non-functional (mobile-first, i18n, vahidlər, təhlükəsizlik, ixrac, offline-ready)"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, non-functional, mobile-first, i18n, security, export, offline, performance]
---

# §09 — Non-functional tələblər

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/05-tehlukesizlik-uygunluq]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Mənbə: master prototip qaydaları (`Master prompta əsasən prototip/CLAUDE.md` — mobile-first KİLİDLİ), [[decisions/0011-build-conventions]] (offline-ready), [[srs/02-roles-rbac]] (təhlükəsizlik siyasəti), [[srs/01-domain-model]] §4 (vahidlər), [[srs/00-index]] (session qərarları + açıq registr). Bu bölmə dərin qaydaları **təkrarlamır** — istinad edir.

## 1. Mobile-first (KİLİDLİ — master CLAUDE + §00 session qərarı)

Bütün layihə **mobile-first**dir; köhnə desktop-first yanaşma ləğv olunub ([[srs/00-index]] session qərarları). Hər ekran/komponent üçün:

- **1.1** Mobil (≤480px) layout **əvvəl** dizayn olunur və yoxlanılır, sonra tablet/desktop-a genişlənir. Yeni ekran/komponent əlavə edilərkən əvvəlcə mobil qurulur.
- **1.2** **Tap hədəfləri ≥ 44px**; telefon enində **horizontal overflow QADAĞAN**.
- **1.3** Cədvəllər mobildə ya **kart-listə** çevrilir, ya da **horizontal-scroll wrapper** alır (ekran-səviyyə seçimlər §03-də modul-modul verilir; məs. Sahə işləri jurnalı = kart-list, [[srs/03-modules]] №4).
- **1.4** Naviqasiya mobildə **off-canvas drawer**; çox-sütunlu grid-lər stack olunur; wizard/drawer-lər tam-ekran (bottom-sheet) açılır ([[srs/03-modules]] №2).
- **1.5** Rəqəm girişləri mobil klaviatura üçün `inputmode="numeric"` ([[srs/03-modules]] №4 nümunəsi — ümumi qayda kimi bütün say/məbləğ inputlarına şamil).
- **1.6** Vizual kimlik: brand green `#16a34a`/`#15803d`, slate neytrallar, **Inter** font (master CLAUDE). *(Prototipdəki JS-driven `isMobile` flag DC-nin inline-style məhdudiyyətidir — real build-də standart CSS media query/responsive framework istifadə olunur; qayda davranışa aiddir, texnikaya yox.)*

## 2. i18n və terminologiya

- **2.1 Dil:** primary **AZ**, **EN toggle** (master CLAUDE — kilidli). Bütün UI mətnləri tərcümə açarları ilə (hardcode string yox); AZ = default/fallback locale.
- **2.2 Terminology config ≠ i18n — İKİ AYRI QAT:** konfiqurasiya lüğəti (Kvartal/Parsel, Seksiya/Blok, "Bağ", işçi kateqoriyaları — [[srs/01-domain-model]] §4, Reyestr §10.5) **domen etiketi seçimidir** və dildən asılı olmayaraq tətbiq olunur; i18n isə **UI dil qatıdır**. Heç biri digərini əvəz etmir. *Architect təklifi (⏳ — Q9 həllində birgə təsdiqlənsin):* terminology seçimi hər iki dildə öz qarşılığı ilə render olunur (məs. Parsel seçilibsə EN-də də "Parcel") — mənbələr (Reyestr §10.5, Q9) EN-render davranışını təyin etmir.
- **2.3** Terminology config-in **statik mətnlərə** tam şamil olunması ⏳ (§00 **Q9** — mövcud açıq).
- **2.4** Data (istifadəçi daxil etdiyi adlar, qeydlər) tərcümə **olunmur** — yalnız sistem mətnləri i18n-dədir.

## 3. Vahidlər və format qaydaları

Saxlama qaydaları [[srs/01-domain-model]] §4-də kilidlidir (**pul = bigint qəpik, çəki = gram integer, float qadağan**); bu bölmə yalnız **göstərim** qaydalarını təyin edir:

- **3.1 Pul:** ₼ (AZN, tək valyuta — master CLAUDE); qəpik-dəqiq saxlanılır, UI-da məbləğlər 2 onluq işarə ilə göstərilir. **İstisna:** vahid/per-kq dərəcələr — **vahid maya 4 onluq dəqiqliklə** göstərilir (məs. `0.1524 ₼/kq`, [[srs/04-finance-maya]] §2); 2-onluq qayda bu dərəcələrə şamil DEYİL. Bütün rəqəm sütunları **tabular-nums** (master CLAUDE).
- **3.2 Çəki:** giriş/göstərim **kq**; böyük aqreqatlarda (bağ/mövsüm yekunu) **ton** (UI-səviyyə çevirmə); saxlama gram integer ([[decisions/0009-finance-cost-model]]).
- **3.3 Sahə:** **ha** — derived, saxlanmır ([[srs/01-domain-model]] §2); uzunluqlar **m**.
- **3.4 Təxmin markeri "≈":** geometrik/plan-əsaslı hər dəyər (ağac sayı təxmini, pre-harvest maya planlanan yield ilə) **"≈"** ilə işarələnir; qeydə alınmış say təxmini əvəz edəndə marker düşür ([[srs/01-domain-model]] §2 Cərgə; §3).
- **3.5 Tarix:** göstərim formatı `DD.MM.YYYY` (AZ konvensiyası) — *architect təklifi,* ⏳ owner təsdiqi (**#29**); saxlama ISO-8601/`date`+`timestamptz`; business-tarix və created/updated ayrı ([[decisions/0011-build-conventions]] §5).

## 4. Təhlükəsizlik

Siyasət **[[srs/02-roles-rbac]]-də** təyin olunub — burada təkrar yox, yalnız istinad + transport qatı:

- **4.1** Session/parol dəyərləri — JWT access ~60 dəq + refresh, idle ~8 saat, parol min 8 simvol + bcrypt — [[srs/02-roles-rbac]] "Təhlükəsizlik siyasəti" blokunda **təklif statusundadır** (*⏳ owner təsdiqi — registr #2*); §02-də təsdiqlənmiş yeganə dəyər **lockout 5 cəhd/15 dəq ✅**. Audit tamper-evidence → [[srs/02-roles-rbac]].
- **4.2** RBAC + bağ-scope **server-side enforce**; org-scoping hər sorğuda ([[decisions/0008-multi-tenancy-org-scoping]]). Client-side gizlətmə (düymə render olunmur) yalnız UX-dir, təhlükəsizlik sərhədi deyil.
- **4.3** Bütün trafik **HTTPS/TLS**; cookie/token secure atributlarla. *(Deployment detalı hosting qərarına bağlı — bax §8.)*
- **4.4** Operator field-level masking (Dashboard maliyyə tiles + dolayı sızma yolları) → [[srs/02-roles-rbac]] + §00 **#24** (açıq).
- **4.5** Auth endpoint rate-limiting → [[srs/10-persistence-api]] §4 (architect təklifi, registr #2 ilə birgə ⏳).

## 5. İxrac — "İ" aksiyası (§00 **#26**, ⏳ owner təsdiqi)

RBAC matrisində **İ** hüququ olan hər ekran üçün (o cümlədən read-only Dashboard/Audit — [[srs/02-roles-rbac]]):

- **5.1 Format (architect təklifi, ⏳):** **CSV** (UTF-8 BOM, universal/proqram-müstəqil) **+ Excel `.xlsx`** (mühasib iş axını üçün) — hər ikisi. İstifadəçi düymədə format seçir.
- **5.2 Sütun dəsti = ekran görünüşü:** ixrac cari **filtr + bağ-scope + rol-masking** tətbiq olunmuş görünən datanı verir ([[srs/03-modules]] №1 §1.6) — ayrıca "report builder" YOXDUR (MVP).
- **5.3** Rəqəmlər ixracda xam dəqiqliklə (qəpik/kq), "≈" dəyərlər ayrıca sütun-işarə ilə; tarixlər ISO formatında (CSV) — *təklif,* ⏳.
- **5.4** İxrac aksiyası **audit jurnalına düşür** (kim, hansı ekran, hansı filtr) — *architect təklifi,* ⏳ owner təsdiqi (§08 audit əhatəsi ilə birgə baxılmalı).

## 6. Offline-ready (KİLİDLİ — [[decisions/0011-build-conventions]] §3)

- **6.1** Sistem **online-first**dir; tam offline sync **MVP DEYİL**.
- **6.2** Field-work/mutation API-ları **idempotent + client-generated UUID** qəbul edir — yüngül offline queue sonradan **schema dəyişmədən** əlavə oluna bilsin. Təkrar göndəriş (retry) dublikat yaratmır.
- **6.3** Zəif şəbəkədə UX: mutation göndərilənə qədər düymə disable + spinner; uğursuzluqda dəyişiklik itmir (form state qalır, retry mümkün) — idempotency bunun təməlidir.
- **6.4** Offline sənəd № ardıcıllığı (Sİ-### tipli nömrələr offline növbədə) ⏳ — §00 **Q10** (multi-user concurrency ilə birgə, [[srs/10-persistence-api]] §7–8).

## 7. Performans hədəfləri (architect təklifi — konservativ, ⏳ owner təsdiqi, **#27**)

Mənbə korpusda rəqəmsal hədəf yoxdur; tək-org, ~2 bağ, az-istifadəçili sistem üçün konservativ hədəflər:

- **7.1** İlk yüklənmə (mobil 4G, cold): interaktivliyə ≤ **5 s**; təkrar giriş ≤ 2 s.
- **7.2** Ekran-daxili interaksiya (filtr, tab, siyahı): ≤ **500 ms** qavranan cavab; server list-endpointləri ≤ 300 ms (p95).
- **7.3** Maliyyə aqreqasiyaları (maya, cash-position) Postgres VIEW-lardadır ([[decisions/0011-build-conventions]] §1) — dashboard sorğuları bu view-lardan; MVP miqyasında cache tələb olunmur.
- **7.4** Siyahılar server-side pagination/limit ilə (böyük jurnallar: Audit, Sahə işləri; konvensiya → [[srs/10-persistence-api]] §10).

## 8. Backup / bərpa / monitorinq (⏳ hosting qərarına bağlı, **#28**)

- **8.1** *Architect təklifi:* **gündəlik avtomatik DB backup** + point-in-time bərpa imkanı (Postgres WAL); saxlama ≥ 30 gün — ⏳ **owner hosting qərarı** verilməmiş kilidlənə bilməz (managed Postgres bunu default verir, self-host əlavə iş).
- **8.2** No-hard-delete + append-only audit ([[decisions/0011-build-conventions]] §2) məlumat itkisi riskini azaldır, amma backup-ı **əvəz etmir**.
- **8.3** *Monitorinq (architect təklifi — korpusda sıfır qeyd; #28 ilə birgə ⏳):* tək droplet üçün minimal dəst:
  - **Health endpoint** (`/health` — DB əlaqəsi daxil) + uptime yoxlaması (xarici ping monitoru).
  - **Strukturlu log** (JSON) — hər sətirdə `request_id` ([[srs/10-persistence-api]] §4 zərfi ilə korrelyasiya); saxlama müddəti təklifi ≥ 30 gün.
  - **Error alerting** — 5xx/unhandled exception-larda e-poçt/mesaj bildirişi.
  - Uptime SLA hədəfi qoyulmur (tək-org daxili sistem) — açıq deferral.

## 9. Əlçatanlıq (minimal MVP səviyyəsi)

- **9.1** Mətn/fon kontrastı WCAG AA (≥4.5:1 normal mətn) — brand green üzərində ağ mətn yoxlanılmalı. *(Architect təklifi — ⏳ owner təsdiqi, **#30**; mənbə korpusda yoxdur.)*
- **9.2** Baza font ölçüsü ≥16px mobil (zoom bloklanmır) *(architect təklifi — ⏳ #30)*; tap ≥44px (§1.2 ilə üst-üstə — **mənbəli**, master CLAUDE).
- **9.3** Form inputları label-lı; status yalnız rənglə yox, mətn/badge ilə də bildirilir (məs. status badge-lərdə mətn var — [[srs/03-modules]]).
- **9.4** Tam WCAG uyğunluğu, screen-reader dərin dəstəyi **MVP-dən kənar** (deferred).

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])

- **#2 (mövcud)** — Təhlükəsizlik dəyərləri: session/refresh/idle/parol dəqiq dəyərləri (§4.1 — §02-də təklif statusunda, yalnız lockout ✅) + auth rate-limiting (§4.5, §10 §4) ⏳ owner.
- **#26 (mövcud)** — İxrac format spesifikasiyası: **CSV + XLSX hər ikisi, sütun dəsti = ekran görünüşü** təklifi (§5.1–5.3) ⏳ owner təsdiqi; + ixracın audit-ə düşməsi (§5.4).
- **#27 (yeni)** — Performans hədəfləri (§7.1–7.2 konservativ rəqəmlər) ⏳ owner təsdiqi.
- **#28 (yeni)** — Hosting/backup/monitorinq: managed vs self-host Postgres → gündəlik backup + PITR (§8.1) + health/log/alerting minimal dəsti (§8.3) ⏳ owner qərarı.
- **#29 (yeni)** — Tarix göstərim formatı `DD.MM.YYYY` (§3.5) ⏳ owner təsdiqi (xırda).
- **#30 (yeni)** — Əlçatanlıq minimumları: WCAG AA kontrast + ≥16px baza font (§9.1–9.2) ⏳ owner təsdiqi (xırda).
- **Q9 (mövcud)** — terminology config statik mətnlərə şamil olunsun? (§2.3) + terminology × i18n EN-render davranışı (§2.2) birgə.
- **Q10 (mövcud)** — offline sənəd № ardıcıllığı / multi-user concurrency (§6.4, [[srs/10-persistence-api]] §7–8-də təklif).
