# QA MASTER — TAM VƏ ƏSASLI YOXLAMA
## `agri` prototipi · 2026-08-16 vəziyyəti · Claude Design üçün prompt

> Bu sənəd əvvəlki QA promptlarını ƏVƏZ EDİR. Beş mərhələ var, sıra pozulmur.
> Hər mərhələnin sonunda dayan, nəticəni ver, təsdiq gözlə.

---

# 0. KONTEKST

Sən `agri` bağ/əkin idarəetmə prototipi üzərində işləyirsən — tək fayllıq Design Component (`agri FMS.dc.html`), məlumat `localStorage`-da `agriUserData.v1` açarında. Tenant: AgroŞəfa MMC, AZN (₼), interfeys Azərbaycanca. Layihənin tam sənədləşməsi `wiki/` qovluğundadır.

## 0.1. Əvvəlcə wiki-ni oxu (məcburi)

| Sıra | Fayl | Niyə |
|---|---|---|
| 1 | `wiki/index.md` | Cari status bannerı — bugün harada dayanmışıq |
| 2 | `wiki/Product Overview.md` | Modul siyahısı, rollar, dizayn sistemi |
| 3 | `wiki/Backend Handoff.md` | **Qayda kataloqu R-01…R-45** + varlıq sahələri + axınlar + §5b (N8/N9) |
| 4 | `wiki/Regression Checklist.md` | 133 mövcud yoxlama |
| 5 | `wiki/Decisions.md` | Hansı davranış QƏSDƏNdir |
| 6 | `wiki/Backlog.md` | Nə açıqdır, nə təxirə salınıb |
| 7 | `wiki/log.md` | Son 2 həftənin dəyişiklikləri (16.08 · 1-dən geriyə) |
| 8 | `wiki/modules/` · `wiki/concepts/` | Konkret modula toxunanda |

## 0.2. ⚠ ƏSAS TAPINTI — CHECKLIST KÖHNƏLİB

`Regression Checklist.md`-dəki 133 yoxlama **2026-08-04-də dayanır**. Ondan sonra yazılan BÜTÜN kodun reqressiya örtüyü **YOXDUR**:

| Nə | Nə vaxt | Checklist-də |
|---|---|---|
| Perf memo (state-keyed, 14× sürət) | 10.08 | yoxdur |
| Avto-audit + sessiya hadisələri | 11.08 | yoxdur |
| **N2 gündəlik davamiyyət** (sərt qapılar, retro-təsdiq) | 11.08 | yoxdur |
| **N1 Tara uçotu** (8 qəbz növü, FIFO ageing, depozit) | 12.08 | yoxdur |
| **N5 Partiya mayası** (gsLinks, çəki bölgüsü) | 13.08 | yoxdur |
| **N8 Saxlama lotu** (userLots, lotLinks, lotTake) | 14.08 | yoxdur |
| **N9 İxrac təyinatı** (isExport, dest) | 14.08 | yoxdur |
| **Close/lock** (R-42, Sahib-only, reopen, avto-ziyan) | 14.08 | yoxdur |
| **37 date-input sync refaktoru** | 16.08 | yoxdur |
| MOBİL ×4 rebuild (bu dəyişikliklərin mobilə ilk düşməsi) | 16.08 | yoxdur |

**Nəticə:** «133-ü qaçırdım» demək kifayət DEYİL — avqust işinin heç biri örtülmür. Mərhələ 2 məhz bunun üçündür.

## 0.3. Təhlükəsizlik

1. Başlamazdan əvvəl `localStorage['agriUserData.v1']`-in tam surətini götür: `agriUserData.v1.QAMASTER-<tarix>`.
2. **Başqa QA yedək açarlarına toxunma** (məs. `agriUserData.v1.QA-backup-20260816`).
3. Dağıdıcı mərhələdən (4) əvvəl ikinci yedək götür.
4. Sonda ilkin vəziyyəti bərpa et və bərpanın **bayt-dəqiq** olduğunu təsdiq et.
5. Yaratdığın hər qeydin adında **`QA-` prefiksi** olsun.
6. Bütün run boyu `window.onerror` + `console.error` topla. **Keçid meyarı: 0 xəta.**

## 0.4. Hesabat qaydaları

- Dil: **Azərbaycanca**. **Emoji və simvol YOXDUR.** Ciddilik sözlə: `bug` · `risk` · `nit` · `sual` · `təklif`.
- Hər tapıntı: addımlar → gözlənilən → faktiki → təsir → sübut.
- **Uydurma yoxdur.** Ölçmədiyini «ölçdüm» demə. Təkrar-istehsal edə bilmədiyini «bug» yazma.
- **Öz səhvini app-ın bug-u kimi yazma.** Bu layihədə dəfələrlə «FAIL» əslində test skriptinin səhvi olub.
- **Tapıntı çıxmayan sahəni də yaz.** Sükut «yoxlanmadı» sayılır.

---

# MƏRHƏLƏ 1 — MÖVCUD 133 YOXLAMA (hamısı)

Riskə görə seçmə YOXDUR. **133-ün hamısını icra et.**

Hər yoxlama üçün ayrıca sətir olan cədvəl ver:

| № | Yoxlamanın adı | Nəticə | Qeyd |
|---|---|---|---|

Nəticə yalnız: **keçdi · keçmədi · qismən · icra olunmadı**.

**«İcra olunmadı» üçün yalnız üç səbəb qəbul olunur:** fiziki imkansızlıq (real cihaz/printer) · ön şərtin qurulmaması (izah et) · yedəksiz dağıdıcılıq riski.

**«Kod dəyişməyib, keçmiş sayıram» QƏBUL OLUNMUR.** Belə yazsan sətir «icra olunmadı» sayılır. Səbəb: 10.08–16.08 arası kod geniş dəyişib (0.2 bölməsi) və 37 tarix xanasının refaktoru demək olar ki, hər formaya toxunur.

**Keçməyən yoxlama = REQRESSİYA** — ən yüksək prioritet, dərhal ayrıca bildir.

---

# MƏRHƏLƏ 2 — ÖRTÜLMƏMİŞ AVQUST İŞİ (yeni yoxlamalar qur)

Checklist-də olmayan hər funksiya üçün **yoxlama dəsti qur, icra et, sonra checklist formatında yaz**. Nəticədə layihə daimi örtük qazanır.

## 2.1. N8 — Saxlama lotu (R-40…R-45, Handoff §5b)

**Lot yaradılışı:** çox-sortlu `lines[]` (sortlar təkrarsız — təkrar sort yazmağa çalış) · gələcək tarix BLOK · 30 gündən köhnə tarix AMBER (blok yox) · yaradılışda sortun sərbəst qalığı (yığılıb − satılıb − açıq lotlar) amber-yoxlaması · `warnDays` konfiqdən prefill, sonra əl dəyişikliyi · `loc` öz bağ və kənar tərəf (Quba) variantları.

**Xərc → lot (R-41):** bir lota bağla · **çox lota bağla** (çəki bölgüsü — payların cəmi ilkin məbləğə qəpik-dəqiq bərabər olmalı; son lot qalığı götürür) · lot içində sort payının çəkiyə görə bölünməsi.

**R-41a EKSKLÜZİVLİK (kritik):** bir xərcdə `lotLinks` və `gsLinks` eyni anda ola bilməz. UI-da biri seçiləndə o biri gizlənir/sıfırlanır — **bunu pozmağa çalış** (əvvəl göndərmə seç, sonra lot seç; tərsinə; ikisini bir formada saxlamağa cəhd). Lot xərcinin **sort-maya hovuzuna girmədiyini** Maya tabında təsdiq et.

**Satış → lot (R-43):** lotdan tam götürmə · **qarışıq satış** (Σ lotTake < miqdar → qalan hissə anbardan; partiya kartında ayrıca sətir) · lotsuz satış (köhnə yol işləməlidir) · lot×sort qalığından çox götürməyə cəhd → BLOK · açıq lot varkən amber tövsiyənin çıxması.

**Close/lock (R-42):** Sahib «Yekunlaşdır» → qalıq varsa avto-Ziyan (dəyər = qalıq × lot ₼/kq; jurnal-only, pul/maya toxunmur) · bağlı lota xərc bağlamağa cəhd → BLOK/seçimdən çıxmalı · bağlı lotdan satış → BLOK · **Operator və Mühasib rollarında «Yekunlaşdır» görünmür/işləmir** · reopen: səbəb <3 hərf → blok; səbəblə → avto-ziyan SİLİNİR · təkrar bağlamada cari qalıqla təzədən yazılır · hər addım auditə.

**Siqnallar ×3:** yaş > warnDays · mayasız lot (xərc var, istehsal yoxdur) · qalıq-0 açıq lot. Üçünü də tetiklə, klik hədəfini yoxla.

**Maya:** lot ₼/kq = (istehsal + lot xərcləri) ÷ qty; istehsal yoxdursa «+ ?» dürüst göstərici (saxta rəqəm yazılmamalı).

## 2.2. N9 — İxrac təyinatı (R-44)

- Reyestr → Kanal qeydində **«İxrac kanalıdır» quşu** (yeni + redaktə, prefill).
- Quş açıq kanalda satış → **`dest.country` MƏCBURİ**, boş → save BLOK.
- Adi kanalda tələb YOXDUR.
- **«İ» hərfi tələsi (14.08·5 #12):** Azərbaycan «İ» (U+0130) JS `/i` regex bayrağından keçmir. Ad-törəməsi ilə işləyən yolu ayrıca yoxla — «İxrac» adlı kanal həqiqətən ixrac sayılırmı? Böyük/kiçik hərf variantları ilə sına.
- Təyinat satış detalında görünür; hesabatda kəsim mümkündür.

## 2.3. N1 — Tara uçotu

8 qəbz növünün hamısı (alış · satışla çıxış · göndərmə · qayıtma · onlarda qaldı · itki · bağlararası köçürmə · sayım) · balansın törəmə olması · mənfi balans BLOK · **partiya-FIFO ageing** («4 əd 27 gün + 4 əd 5 gün» ayrı görünməli) · qayıdanın ən köhnədən silinməsi · depozit izləmə + açıq depozit bloku · alış → SƏRMAYƏ (modal içi pul sahələri) · satışla çıxış → avto Məsrəf (maya artır, kassa toxunmur) · **«qaldı» + gəlir ATOMİKLİYİ** (drawer imtina ilə bağlansa qəbz də yazılmamalı) · «qayıtmır» siqnalı (cfgTaraDays) · satış formasında tara bölməsi (anbar aşımı BLOK).

## 2.4. N5 — Partiya mayası

`gsLinks` çoxlu göndərməyə bağlama · çəki payı bölgüsü (80/20 halı) · **ikiqat sayma qadağası** (gsLinks-li xərc sort-mayaya girmir; belə xərcdə kvartal-bölgü və texnika seçimləri gizli) · partiya kartı cədvəli (MADDƏ·DETAL·PAY·MƏBLƏĞ·₼/KQ) · istehsal yoxdursa «+ ?».

## 2.5. N2 — Gündəlik davamiyyət

Gün+bağ unikallığı (təkrar saxlama = düzəliş, auditə) · boş gün icazəsi · **retro yazı (bugün+3 gün) → `pending` → yalnız Sahib təsdiqi** · kənar tarix BLOK · **sərt qapılar:** davamiyyətsiz günə iş qeydi BLOK · günəmuzd kateqoriya-cap («6 istənir, 4 gəlib») · Tamamla çiplərində gəlməyən işçinin kilidli olması · sürücünün plannedStaff-a düşməməsi · aylıq görünüş (gəlib/işdə/təyinatsız) · Xəbərdarlıqlarda təsdiq-gözləyən siqnalı.

## 2.6. 37 date-input sync refaktoru (16.08) — GENİŞ RİSK

Bu, hər formaya toxunur. **Hər tarix xanasında** bu üç halı yoxla:
1. **Mount** — açılışda düzgün dəyər görünürmü (adətən bugün)?
2. **Picker seçimi** — keçmiş tarix seç → **ekranda qalırmı** (əvvəl 14-ə atırdı)?
3. **Proqram prefill** — «Davam et», «Xərc əlavə et», avto-dolan formalar → DOM-a yazılırmı?
4. **Kənar render** — yarımçıq klaviatura daxiletməsi zamanı başqa yerdə setState olsa dəyər pozulurmu?
5. **Filtr təmizləmə** düymələri görüntünü sinxronlayırmı?

Əhatə: gəlir · xərc · sərmayə · maaş · əkmə · texnika · ziyan · davamiyyət · lot · sayım · **bütün filtr tarix aralıqları**. Hər birində tarix blokları da işləməlidir (gələcək əkmə, keçmiş due, erkən yığım, tərs aralıq).

## 2.7. Perf + avto-audit + RBAC

- **Perf:** 50+ qeydli siyahılarda klaviş basışından ekrana qədər gecikməni ölç. 10.08-də 950 ms → 70 ms düzəlişi olub — reqressiya varmı?
- **Avto-audit:** audit sətri gətirməyən hər yazı üçün generik sətir yaranırmı? Sessiya hadisələri (giriş/çıxış/deaktiv cəhd/icazəsiz rol) düşürmü?
- **RBAC üç qapı:** view-qapısı (icazəsiz modul render olunmur) · **yazı-qapısı («Baxır» rejimində HEÇ NƏ yazılmır — cəhd auditə düşür)** · bağ-əhatə (kənar bağa keçid mərkəzi qapı ilə geri).

## 2.8. Nəticə — checklist-ə yeni sətirlər

Yuxarıdakı hər blok üçün mövcud checklist üslubunda **yeni yoxlama mətnləri yaz** (nömrələri #134-dən başlat). Bu, layihənin daimi qazancıdır.

---

# MƏRHƏLƏ 3 — SIFIRDAN QURULUŞ + VARİANT MATRİSİ

## 3.1. Yeni bağı sıfırdan qur

⚠ **Əvvəlcə yoxla:** «Yeni bağ yarat» işləyirmi? Əvvəlki QA-da `ReferenceError: id is not defined` bugu tapılmışdı (təxminən 6424-cü sətir; `//` şərhi `const id/who/when` bəyannamələrini udmuşdu). Düzəlibsə — normal yolla bağ yarat. Düzəlməyibsə — **bunu birinci bildir**, çünki bağ yaratma axını heç vaxt real sınanmayıb.

Ardıcıllıq: bağ → Tənzimləmələr (8 konfiq + sərbəst-mətn terminologiya) → 13 kataloq tabı → kvartal (fərqli uzunluqlu qruplar, seksiyalı/seksiyasız, icarəli) → əkmələr (retro · yeni əkin · çoxsort · seksiya-scoped · carve-out · itki · replant) → texnika (özügedən + aqreqat + sürücü) → anbar (4 ödəniş yolu, partiyalar, sayım, transfer) → davamiyyət → iş planı + Tamamla (sərf · norma · doza · motor-saat · haqq) → maliyyə (gəlir 5 variant · məsrəf 3 səviyyəli hədəf · sərmayə · kassa 4 əməliyyat · ödənişlər · maaş) → tara → lot → satış → close → reopen → aqro tövsiyə → ixrac CSV → axtarış.

**Hər addımdan sonra reload** — məlumat qalırmı?

## 3.2. Variant matrisi — hər ekranı bu ölçülərdə

| Ölçü | Variantlar |
|---|---|
| Məlumat həcmi | 0 · 1 · 10-20 · **100+** · uzun mətnli · böyük rəqəmli |
| Rəqəm | 0 · mənfi (yaz və **yapışdır**) · onluq (nöqtə/vergül) · `1e10` · boşluqlu |
| Mətn | boş · 1 simvol · limitə qədər (250/500) · limitdən çox · HTML teqi · yalnız boşluq |
| Tarix | keçmiş · bugün · gələcək · tərs aralıq · 1900 · 2100 |
| Kassa | kifayət · çatmır · **tam bərabər** |
| Qeyd vəziyyəti | aktiv · gözləyən · tamamlanmış · **ləğv (üstüxətli)** · qismən ödənilmiş · bağlanmış · deaktiv · gecikmiş |
| Rol | Sahib · Mühasib · Menecer · Operator · Aqronom · **«Baxır»** |
| Bağ əhatəsi | tək bağ · çox bağ · «Bütün bağlar» · məhdud əhatəli istifadəçi |
| Cihaz | masaüstü geniş · masaüstü dar · **mobil** |
| Terminologiya | Kvartal → Parsel → sərbəst mətn |

Hər ekran üçün matris cədvəli ver: hansı hallar sınandı, hansında problem çıxdı.

## 3.3. Məlum bug sinifləri — məqsədli axtar

1. **Saxlanmayan məlumat** — yeni məlumat növü üçün ÜÇ yer dəyişməlidir (state default + K1 validator + persistUser xəritəsi). Yoxlama: yarat → reload → var?
2. **Forma doldurulanda çökmə (TDZ)** — hər formanı TAM doldur, açıb-bağlama.
3. **Saxlanmış status** — ödəniş statusu, qalıq, balans saxlanmamalı, hesablanmalıdır. Ləğv et → hamısı özü düzəlirmi?
4. **Qəpik itkisi** — bölünən məbləğlərin cəmi ilkinə dəqiq bərabər olmalıdır.
5. **Unudulmuş kassa bloku** — kassanı mənfiyə salan yol varmı?
6. **Yarımçıq ləğv zənciri** — kassa, borc, anbar, maya, siqnal — hamısı geri?
7. **Deaktiv qeydin sızması** — yeni seçimlərdə görünməməli, köhnə qeydlərdə qalmalı.
8. **Görünməyən düymə** — hər tabda əlavə etmə yolu UI-dan işləyirmi?
9. **Mobil render fərqi** — hər siyahını mobil rejimdə də aç.
10. **İkon sürüşməsi** — filtr dəyişəndən sonra sətir məzmunu ikonla uyğundurmu?
11. **Statik rəqəm qalığı** — ekrandakı hər rəqəm canlı qeyddən gəlirmi?

---

# MƏRHƏLƏ 4 — DAĞIDICI, LEGACY VƏ SƏRHƏD

Yedək götür, sonra:

## 4.1. Silmə və ləğv zəncirləri
Əkməsi/iş qeydi/materialı olan kvartalı sil · bağı sil · ödənişi və lot bağlantısı olan maliyyə qeydini ləğv et · lotu bağla→aç→bağla (ziyan ikiqat yaranırmı) · itki qeydini sil (replant nə olur) · ardıcıl 10 ləğv (sənəd nömrələri təkrarlanırmı).

## 4.2. Baza (demo) data ilə qarışıq — tarixən ən bug-zəngin sahə
Demo bağda yeni qeyd · baza kvartalına user əkməsi (törəmə baza+user birgə görürmü) · baza sortunu deaktiv (tarixçə toxunulmaz?) · baza müştərisini redaktə (override) · tombstone silmə · **bağı bilinməyən legacy qeydlər hansı bağda görünür** · cinssiz köhnə iş qeydləri · plan-kəmiyyətli köhnə qeydlər.

## 4.3. Storage
Zədəli açar yaz → reload (K1 validatoru) · açarı tam sil · limitə yaxın data · iki tabda eyni anda dəyişiklik.

## 4.4. İstismar
İkiqat sürətli klik (dublikat qeyd?) · modal açıqkən arxa fon əməliyyatı · bütün rəqəm sahələrinə mənfi yapışdırma · çox uzun mətn.

---

# MƏRHƏLƏ 5 — DİZAYN VƏ İSTİFADƏÇİ TƏCRÜBƏSİ

**Giriş şərti:** Mərhələ 3 bitməli, hər ekranda real məlumat olmalıdır.

## 5.1. Ekran-ekran (hamısı)

Dashboard · Bağlar & Torpaq · Əkmələr · Sahə işləri (jurnal + Tamamla + Davamiyyət tabeli) · Materiallar & Anbar (+ Tara) · Maliyyə 7 alt-tab (Gəlir · Məsrəf · Sərmayə · Kassa & Balanslar · Maya · **Saxlama lotları** · Ziyan) · Aqronomluq · Texnika · Reyestr 13 tab · Xəbərdarlıqlar · Audit · İxrac · Axtarış · Login.

Hər ekran üçün: ilk 5 saniyə · məlumat iyerarxiyası · düymələrin yeri · siyahı formatı · forma axını · vəziyyətlər (boş/yüklənmə/xəta/uğur) · mobil · ardıcıllıq · dil.

## 5.2. Vizual qat — ÖLÇ, təxmin etmə (`getComputedStyle`)

- **Kontrast:** hər mətn/fon cütü üçün nisbəti hesabla. Meyar: normal mətn 4.5:1, iri mətn 3:1 (WCAG AA). Xüsusi diqqət: sönük slate tonları, çip üzərindəki mətn, amber xəbərdarlıqlar, `opacity:.5` deaktiv sətirlər.
- **Rəng tək daşıyıcı olmamalıdır** — status yalnız rənglə ifadə olunursa, mətn/forma fərqi varmı?
- **Toxunuş hədəfi:** ≥44×44 px (mobil); sıx cədvəllərdə ≥32px + qonşular arası ≥8px boşluq. Xüsusi diqqət: sətir ikonları (göz, ×, qələm), çiplər, sticky sütun düymələri.
- **Tipoqrafiya:** neçə fərqli ölçü var, ardıcıl şkalaya oturur? Sətir hündürlüyü ≥1.4? Rəqəm sütunlarında tabular-nums həqiqətən işləyirmi? **Mobil input şrifti ≥16px** (iOS avto-zoom)?
- **Boşluq:** ardıcıl şkala (4/8/12/16/24) var, yoxsa təsadüfi dəyərlər?
- **Fokus və klaviatura:** Tab ilə formanı keç — fokus halqası görünürmü, sıra məntiqlidirmi? Modalda fokus tələsi, Esc, bağlananda fokusun qayıtması.
- **Hərəkət:** keçid müddəti; `prefers-reduced-motion`.

## 5.3. Hər təklif üçün əsaslandırma MƏCBURİ

Ən azı biri: **(a)** veb prinsipi (NN/g, Material, Apple HIG, WCAG, Baymard — adını yaz) · **(b)** Agromanager müqayisəsi (⚠ onlar xidmət SATAN tərəfdir, bizim istifadəçi MÜŞTƏRİdir — yalnız ekran həllərini nümunə götür, sənəd modelini yox) · **(c)** sahə reallığı (bağ sahibi Bakıda · briqadir telefonla sahədə · aqronom · mühasib).

Əsaslandıra bilmirsənsə yazma.

## 5.4. Məhdudiyyətlər

1. **MVP sadəliyi** — yeni UI elementi əvvəlcə mövcud addımı yüngülləşdirməklə əvəz olunmağa çalışılmalıdır. Yeni element təklif edirsənsə: **«MVP-dənkənar» etiketi** + nəyi əvəz edir + qiyməti. Qərar sahibindir.
2. **«detal» sözü qadağandır** — «Ətraflı bax» / «Bax».
3. **Uydurma rəqəm yoxdur** — hər göstərici real qeyddən.
4. **Blok yerinə amber + məcburi səbəb** — istisna yalnız pul və məlumat itkisi.
5. **Mobil birinci.**
6. **Kağız-dəftər prinsipi** — gündəlik qeydlər dəyişməz; düzəliş = ləğv + yenidən yaz.
7. Rəng sistemi: `#16a34a`/`#15803d`, slate, Inter, tabular-nums, lucide, sağ drawer. Yeni palitra təklif etmə.
8. **`Decisions.md`-də rədd edilmiş fikirləri yenidən qaldırırsansa** — niyə indi fərqli olduğunu izah et.

---

# HESABAT STRUKTURU

1. **İcra xülasəsi** — mərhələlər, ekran/hal sayı, yedək izi.
2. **Mərhələ 1** — 133 sətirlik tam cədvəl (keçməyənlər üstdə).
3. **Mərhələ 2** — örtülməmiş avqust işi: tapıntılar + **checklist-ə əlavə üçün yeni yoxlama mətnləri (#134+)**.
4. **Mərhələ 3** — sıfırdan quruluş nəticəsi + variant matrisi cədvəlləri.
5. **Mərhələ 4** — dağıdıcı/legacy nəticələr; məlumat itkisi varmı.
6. **Mərhələ 5** — ekran-ekran dizayn + ölçülmüş vizual cədvəl + təkliflər.
7. **Birləşmiş prioritet siyahısı** — bütün mərhələlər üzrə, təsirə görə.
8. **Təmizləmə siyahısı** — yaradılan QA datası.
9. **Bərpa təsdiqi** — yedək geri qaytarıldı, bayt-dəqiq.

## Son qeyd

Məqsəd **çox tapıntı** deyil, **boşluq qoymamaqdır**. «Yoxlandı, problem yoxdur» cümlələri hesabatın yarısını təşkil edə bilər — bu normaldır və dəyərlidir.
