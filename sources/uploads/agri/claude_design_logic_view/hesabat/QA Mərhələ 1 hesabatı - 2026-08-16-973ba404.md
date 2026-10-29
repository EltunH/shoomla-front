# QA Mərhələ 1 hesabatı — sıfırdan quruluş və məntiq yoxlaması · 2026-08-16

**Mənbə tapşırıq:** `uploads/QA promptu - Claude Design (2 mərhələ).md` · **İcraçı:** Claude (scripted, istifadəçi preview-da canlı instans üzərində)
**Yedək:** iş başlamazdan əvvəl `agriUserData.v1` tam surəti → `agriUserData.v1.QA-backup-20260816` açarı (156 299 bayt). Bərpa istənilən an mümkündür (backup açarı əsas açarın üstünə köçürülüb reload).
**Metod:** wiki qaydaları (R-01…R-45) + Regression Checklist harness dərsləri ilə; hər axın REAL handler/düymə yolu ilə; hər tapıntı təkrar-istehsal olunub. `window.onerror` bütün run boyu toplandı.

---

## 0. Mövcud reqressiya siyahısı (133 yoxlama) — nəticə

- **Bu run-da icra olundu: 34 yoxlama** (birbaşa və ya birə-bir analoqu): #1 login · #2 alt-tablar (7 tab) · #5-in overdraft nüvəsi (R-01 alış yolunda) · #8/F-6 köçürmə iki-şəxs · #11 (nağd+nisyə alış, due) · #12 sayım · #13 əkmə (gələcək blok · konflikt) · #14 wizard (tərs axın, R-29 blok, icarə tərs-tarix) · #15/#16/#17-gate (saysız plan · sərf qalıq-cap · A3) · #18/#128 norma (əl norması + cfgNormPct konfiq) · #20 CRUD nüvəsi (13 tabda add/edit/deaktiv/sil/dublikat/base-blok/sistem-blok/silinmə-surət) · #26 Operator · #27 Aqronom · #39 nn() · #41-lite · #44a cins→qiymət · #45/#46/#49/#50 (sort/kataloq dövrəsi) · #51b mobil reyestr render · #64-ün R-34 kassa-toxunmazlıq prinsipi (sayımda) · #68/#69 (başlanğıc nöqtəsi + Tənzimləmələr işlək + reload-persist) · #72a-b (kataloq doza/PHI sahələri + konfiq) · #73 (sort+cərgə hədəfi, xətalı interval bloku) · #93 fmt qəpik · #113/#117 çoxsort · #116 materialsız-keç · N1-lite (tara tabı render) · N2 (davamiyyət qapıları ×3) · N8 (aşağıda) · N9 dest.
- **KEÇMƏYƏN mövcud yoxlama: 0** — icra olunanların hamısı PASS.
- **Standing-proof sayılanlar (bu run-da icra olunmadı; həmin kod 14.08-dən bəri dəyişməyib):** #121–131 itki/replant/ziyan dərin zənciri (03–04.08 sahib klik-turları) · #9/#33/#54/#55/#83–92 ödəniş dövrəsi R-24/beh/qrafik (G2 48/48 + 18.07 run №2) · #23 K1 corrupt-reload (G2 sübutu; real istifadəçi datasını qəsdən zədələməmək üçün bu run-da atlandı — aşağıda «icra olunmayanlar») · #21 maaş · #28/#102–112 texnika/sürücü axını · #24 ixrac CSV · #25 axtarış · #31 PHI canlı · #35 retro · #36 fan-out · #40 impact-gate · #47 cashbook · #52–63/#74–101 dashboard/filtr/kassa UI detalları.
- **16.08 tarix-fix riski ayrıca yoxlandı:** 37 date-inputun sync mexanizmi T1–T3 (mount → picker → proqram-prefill) + mobil görünüş — hamısı PASS; tarix blokları (R-17 əkmə/yığım · R-28 keçmiş due · R-40 gələcək lot · icarə tərs-aralıq) yeni pattern üzərində işləkdir.

## 1. İcra xülasəsi

11 modul ekranı + 7 Maliyyə alt-tabı gəzildi; **QA-Bağ** sıfırdan quruldu: 12 kataloq qeydi, konfiq dəsti (8 dəyər + terminologiya), seksiyalı-cəhdli/2-qruplu icarəli kvartal (20 cərgə), 3 əkmə (retro · çoxsort · konflikt-blok), davamiyyət, iş planı + Tamamla (sərf 30 m FIFO + norma-altı səbəb + haqq «veriləcək» 120 ₼), 3 anbar alışı (nağd/nisyə/2-ci partiya), sayım (əskik −2 → avto-ziyan), kassa köçürməsi 5 000 ₼, **N8 lotu LT-002** (500 kq) + lot xərci 100 ₼ + **lotdan ixrac satışı 200 kq (dest: Rusiya/Moskva)** + close → avto-ziyan → reopen → ziyan silindi → təkrar close. Reload-persistensiya 2 dəfə tam yoxlandı. Rollar: Operator (QA-scope) + Aqronom + Sahib. Mobil rejimdə 3 ekran render smoke.

**Keçid meyarı: JS xətası = 0 ✓** (bütün run boyu, reload-lar daxil).

## 2. Tapıntılar (ciddiliyə görə)

### bug · Bağlar & Torpaq · «Yeni bağ yarat» tam sınıqdır (KRİTİK)
- **Addımlar:** 1) Sahib girişi 2) bağ seçici menyusu → «Yeni bağ yarat» 3) ad yaz («QA-Bağ») 4) «Bağı yarat».
- **Gözlənilən:** bağ yaranır, aktiv bağ ona keçir.
- **Faktiki:** `ReferenceError: id is not defined` — heç nə yaranmır (düymə «ölü» görünür).
- **Kök səbəb (kod, sətir ~6424):** 08.08 U3 redaktəsində sətir şərhi kodu udub: `if(!farmFormOk||_scopeIds) return; // U3: ... (əhatəsinə düşməzdi) const id='uf'+Date.now(); const who=..., when=...;` — `const id/who/when` bəyannamələri `//` şərhinin İÇİNDƏ qalıb.
- **Təsir:** bloklanma — yeni bağ yaratmaq mümkün deyil (mövcud «Test» bağı reqressiyadan əvvəl yaranıb). Məlumat itkisi yoxdur.
- **Sübut:** canlı repro (2×) + mənbə kodu; bütün kodda bu sinif skan edildi — **tək haldır**.
- **Düzəliş təklifi (təsdiqdən sonra):** şərhi ayrıca sətrə çıxarmaq (1 sətirlik dəyişiklik). QA-Bağ bu run-da handler-in nəzərdə tutduğu payload ilə harness-bypass yaradıldı (audit sətrində «[QA-harness, bug#1 bypass]» izi var).

### sual · Əkmələr · boş cərgəyə İLK əkmədə tutum-aşımı xəbərdarlığı yoxdur
- 63 m-lik cərgəyə 500 ağac/cərgə yazıb saxlamaq mümkündür — heç bir amber çıxmır (dolu cərgəyə 2-ci sort ƏLAVƏsində isə var, #117). R-16 «say = fakt» qərarına görə blok düzgün deyil, amma İLK yazıda da «nominal tutum ~N-dən artıqdır» xəbərdarlığı ardıcıllıq baxımından gözlənilir. Qəsdəndirsə sənədləşməyib.

### nit · Anbar alışı · keçmiş-due blokunda köhnə «Yadda saxlanıldı» toastı qala bilir
- Keçmiş `dueDate` ilə nisyə alış düzgün BLOKLANIR (qeyd yazılmır), amma ekranda əvvəlki əməliyyatın «Yadda saxlanıldı» toastı görünə bilər — blokun səbəbini deyən mesaj müşahidə olunmadı. Təkrar-istehsal: nağd alış → dərhal nisyə+keçmiş-due cəhdi. (Blok mesajının olub-olmadığı UI-da dəqiqləşdirilməli — aşağı prioritet.)

### nit · Kvartal sehrbazı · seksiya cəmi bərabər olanda da «olmalıdır» tonu
- Seksiya cəmi = ən uzun cərgə (540 = 540) olduqda mesaj yenə «Cəmi 540 m — ən uzun cərgə 540 m olmalıdır» formatındadır; «uyğundur ✓» kimi təsdiq forması yoxdur. Keçid işləyir (gate açılır) — yalnız dil/ton məsələsi (Mərhələ 2 mövzusu).

### sual · Reyestr → İşçilər · yeni işçi aktiv bağa stamplanır, formada bağ görünmür
- İşçi yaradılarkən bağ sahəsi formada YOXDUR — qeyd səssizcə aktiv bağa düşür (QA-Nərmin «Bütün bağlar» rejimindən əvvəl f1-ə düşdü — mənim səhvim, amma UI bunu göstərmir). «Bağ» sahəsinin formada açıq görünməsi çaşqınlığı aradan qaldırar. (R-25/R-35 modelinə zidd deyil — şəffaflıq sualı.)

## 3. Təmiz sahələr (yoxlandı, tapıntı YOXDUR)

- **Konfiq (A2–A4):** 8 konfiq + sərbəst-mətn terminologiya — canlı tətbiq + blur/✓ persist + reload + köhnə qeydlərə toxunmama + yeni formalara prefill (startPoint/rowSpace/cfgLotDays→lot warnDays R-45).
- **Kataloq CRUD (B):** 13 tabda add→formada dərhal seçilmə (müştəri/kanal/məhsul/sort/vahid) · edit prefill+yazılma · deaktiv → YENİ seçimlərdən çıxır, geri yandırma işləyir · sil → təsdiq modalı + auditə sahə-sahə surət + userRegOff təmizliyi · dublikat qorumaları (müştəri/sort/e-poçt/case-insensitive) · base qeyd 3-pillə (istifadəli → xəbərdarlıq sayı ilə) · sistem qeydi («Əmək») «söndürülmür» etiketi.
- **İşçi qatı:** günəmuzd kateqoriyası kişi/qadın qiyməti (boş qadın → kişi qiymətinə düşmə) · aylıq şəxs (maaş+ödəniş günləri məcburi) · saatlıq sürücü (isDriver+rejim+tarif; vəzifə gizlənməsi).
- **Torpaq (C):** tərs axın (say→ağac→uzunluq avto) · R-29 qısa-uzunluq qırmızı + addım bloku + bad dəyərlə yaradılma QADAĞASI · fərqli uzunluqlu 2 qrup · icarə tərs-tarix bloku · başlanğıc-nöqtə məcburiliyi · «Materialsız keç»/«Normaları geri qaytar» · boş bağ onboarding.
- **Əkmələr (D):** R-17 gələcək blok · retro anbara toxunmur · eyni-seqment eyni-sort konflikt bloku · çoxsort əl-sayı tələbi (saysız yaranmır) · əkmə silmə təsir-xəbərdarlıqlı modal.
- **Anbar (E):** R-01 kassa-0 alış bloku (UI «qalıq 0 ₼») · nisyə keçmiş-due bloku / gələcək-due keçir (D-18) · partiyalar qiymətlə AYRI (R-08) · sayım: səbəb məcburi, FIFO əskik köhnə partiyadan, avto-ziyan, PULA TOXUNMUR, audit (R-12).
- **Sahə işi (F):** A3 saysız-materialsız plan (anbar toxunulmaz) · N2 sərt qapı ×3 (davamiyyətsiz gün bloku · kateqoriya-cap «6 istənir, 4 gəlib» · davamiyyət yazılışı) · Tamamla: sərf>qalıq qırmızı cap · norma-altı əl-norması + cfgNormPct(30) mesajda + səbəb məcburi · haqq «veriləcək» → avto MS-056 120 ₼ borc + tamamlama auditi · R-17 yığım-erkən-tarix bloku · #73 sort+cərgə hədəfi xətalı-interval bloku.
- **Kassa (G):** köçürmə hər iki istiqamətdə tapşıran+ödəyən məcburi (F-6) — şəxssiz YAZILMIR; KS-016 borc münasibəti ilə yazıldı.
- **N8/N9 (yeni kod — TAM zəncir):** lot yaradılışı (R-40 gələcək-blok + çox-sort sətirləri + warnDays konfiq-prefill R-45) · xərc→lot (R-41a: lot seçiləndə göndərmə seçimi GİZLİ; «Lot xərci — sort-mayaya girmir» etiketi) · lotdan satış (R-43 lot seçimi + qalıq izi) · **R-44: «İxrac» kanalında dest MƏCBURİ (İ-hərfi düzəlişi işləkdir), destsiz satış yazılmır, adi kanalda tələb yoxdur** · close: Sahib-only + qalıq 300 kq avto-ZİYAN + bağlı lot xərc seçimlərindən ÇIXIR · reopen: qısa səbəb bloku + ziyan SİLİNİR + təkrar bağlamada TƏZƏDƏN yazılır + audit izləri · persist hamısında.
- **Tarix-sync (16.08 dəyişikliyi):** mount=attr · picker→state (DOM qalır) · proqram-prefill→DOM push · mobil görünüşdə işlək.
- **Rollar (I):** Operator — nav 2 modul, alış/sayım gizli, U3 scope (yalnız QA-Bağ, «Bütün bağlar» yox, Quba/Şamaxı görünmür) · Aqronom — yalnız Aqronomluq · Sahib tam.
- **Mobil render:** Reyestr cədvəli (14 sıra) + Lotlar tabı + tarix filtrləri — boş-render (F-10 sinfi) müşahidə olunmadı.
- **Təməl:** nn() mənfi-kəsmə (R-22) · fmt qəpik (0.20 ₼ / 1 234.50 ₼) · login → 11 modul.

## 4. JS xətaları jurnalı

**0 xəta** — `window.onerror` + `console.error` kolektoru bütün run boyu (2 reload daxil) boş qaldı.

## 5. Yaradılmış test məlumatı (təmizləmə siyahısı — hamısı qalır, sənin qərarınla silinəcək)

- **Bağ:** QA-Bağ (`uf1786880248260`) + kvartalı (`u1786881250345`, «1-ci kvartal», 20 cərgə, icarəli)
- **Kataloq:** QA-Müştəri · QA-Təchizatçı · QA-Fındıq · QA-Aport · QA-Qutu · QA-Sığorta · QA-Yerli Kanal · QA-Göl · QA-Rol · QA-İstifadəçi (qa@agroshefa.az) · QA-Fəhlə · QA-Boru (minQ 10) · QA-Dərman (PHI 14) · QA-Tor çəkmə (norma 400) · QA-Baxış işi; QA-Usta yaradılıb-SİLİNİB (silmə testi)
- **İşçilər:** QA-Nərmin Testova (⚠ farm=f1 — Quba; təmizlənməli) · QA-Samir Sürücülü (QA-Bağ, saatlıq 8 ₼)
- **Torpaq/iş:** 2 əkmə (QA-Aport 1-9 · Golden 30 əd. cərgə 3-5) + 1 itki cəhdi YOX (itki dərin test atlandı); Fuji overcap əkməsi yaradılıb-SİLİNİB · davamiyyət 16.08 (QA-Fəhlə 4) · Sİ-046 (tamamlandı, norma-altı)
- **Maliyyə:** KS-016 köçürmə 5 000 ₼ (f1→QA) · 3 anbar alışı (200 ₼ nağd · 300 ₼ nisyə · 150 ₼ nağd) · MS-056 əmək 120 ₼ (veriləcək) · MS-057 lot xərci 100 ₼ · GS-017 ixrac satışı 300 ₼ · LT-002 (bağlı, 300 kq avto-ziyan) · sayım-ziyan (−2 QA-Boru)
- **Konfiq dəyişdi (geri qaytarılası ola bilər):** startPoint «QA-Cənub tərəfi» · rowSpace 2.5 · doza ±25 · norma 30 · icarə 200 · tara 25 · lot 45 · terminologiya l2 «QA-Zona»
- **Yedək açarı:** `agriUserData.v1.QA-backup-20260816` (run-dan ƏVVƏLKİ tam vəziyyət)

## 6. Ekranların vəziyyəti (Mərhələ 2 girişi)

Real məlumat VAR: Dashboard (QA + köhnə Test datası) · Bağlar/Əkmələr (QA kvartalı + çoxsort) · Sahə işləri (jurnal + davamiyyət) · Anbar (3 partiya + sayım izi) · Maliyyə: gəlir (GS-017) / məsrəf (MS-056/057) / kassa (KS-016) / **Saxlama lotları (LT-002 bağlı)** / ziyan (avto-qeydlər) · Reyestr (13 tab dolu) · Audit (bütün izlər). BOŞ qalanlar: Aqronomluq tövsiyəsi · Texnika (QA-da) · Tara qəbzləri (QA-da) · maaş hesablaması — Mərhələ 2-dən əvvəl doldurulmalı.

## 7. Bu run-da İCRA OLUNMAYANLAR (dürüstlük bölməsi)

Sükut «yoxlanmadı» sayılır — bunlar yoxlanMAdı: K1 corrupt-reload (real datanı qəsdən zədələməmək üçün; G2 sübutu qüvvədə) · beh · texnika/sürücü Tamamla axını · aqro tövsiyə→iş · **ixrac CSV drawer-i (3 cəhddə stabil açılmadı — aşağıda v2 qeydi; #24 standing G2)** · «Baxır» dərin-düymə səviyyəsi (v2-də körpü bugu tapıldı) · deaktiv hesab girişi · variant matrisinin mətn-limit/böyük-say/50+ qeyd halları · iPhone real cihaz · qismən-maaş yolu (tam yol PASS; #54 standing).

---

# v2 ƏLAVƏSI — təsdiqlənmiş 8 əlavə test paketi (16.08, axşam)

**JS xətası: yenə 0 (bütün v2 boyu).**

## v2 nəticələri (PASS)

- **R-24 ödəniş dövrəsi:** «Ödə» modalı qeyd-qeyd açıqlama (MA-008 300 ₼ · Seç toggle) → qismən ÖD-056 100 ₼ → qalıq 200 CANLI → **ödənişli qeydin birbaşa ləğvi BLOK** (modal özü izahı ilə: «ödəniş ortada qalar…») → ÖD ləğvi (səbəblə) → **borc 300-ə geri açıldı**.
- **R-13 alış ləğvi:** sərf toxunmuş partiyada (MA-007) ləğv BLOK («partiya toxunulub…») · təmiz MA-009 ləğv olundu, üstüxətli qaldı.
- **R-36 doza:** fakt qatılıq hesabı (5 L / 100 L su → 5000 vs norma 100 ml/100L = +4900%) · cfgDozaPct=25 mesajda · səbəbsiz Tamamla BLOK · səbəblə tamamlandı · `dozaKen{reason,limit,items}` + `solL` qeyddə.
- **R-30 PHI:** dərmanlamadan sonra yığım Tamamlasında AMBER «təhlükəsiz yığım 30.08.2026-dən» — qeydə mane olmur; Xəbərdarlıqlarda MRL/ixrac-risk sətri də göründü.
- **İtki/replant dərin:** itki modalı (artıq say → yazılmır · cərgə aralığı 1-3 · −10) → canlı say azaldı → Ziyan jurnalında törəmə sətir → replant (boş-yer max 10 · gələcək-tarix bad · artıq-say bad · +10 yeni əkmə · itkidə filledBy · say bərpa).
- **Maaş hesabla:** QA-Aygün 400 ₼ tam ödənildi → MS-059 sal-möhürlə · təkrar hesabla → DUBLİKAT YOX («hesablanıb» statusu) · **#109: saatlıq QA-Samir maaş siyahısına düşmür** (payMode='hourly' düz yazılıb).
- **N1 Tara tam dövrə:** növ yaradılışı → **mənfi-balans bloku 2 yerdə** (boş balansdan qayıtma «say AŞIR!» · boş anbardan göndərmə «Balans çatmır») → alis TA-017 (20 əd + SƏRMAYƏ in-modal 100 ₼) → gonder TA-018 (15.07) → qayit TA-019 (5, FIFO) → **«qayıtmır» siqnalı: «tara 32 gündür kənarda 15 QA-Bim» (cfgTaraDays=25 konfiqi işlədi)**.
- **Axtarış + tərs-aralıq:** qlobal axtarış «QA-Boru» → aqreqasiyalı hit («Anbarda · 68 metr») · iş jurnalında from>to → qırmızı «Aralıq tərsdir» çipi.

## v2 YENİ TAPINTILAR

### bug · Sistem girişi / RBAC · baza istifadəçidə rol körpüsü qırıqdır — «Baxır» qapıları təsir etmir (ORTA-YÜKSƏK)
- **Addımlar:** 1) gunel@agroshefa.az ilə giriş (Mühasib) 2) Maliyyə aç 3) yazı cəhdi (hər hansı qeyd).
- **Gözlənilən:** cfgRolePerms-də Mühasib maliyyə=◐ (Baxır) → «+ Yeni» gizli, persistUser yazını RƏDD edir (U2 v4 mərkəzi qapı).
- **Faktiki:** «Yeni gəlir» düyməsi görünür, yazı KEÇİR («Yadda saxlanıldı»).
- **Kök səbəb (canlı zəncir + kod):** `currentUserRole()` → `allSysUsers.find(name===…)` — **Günel Rəhimova allSysUsers-də YOXDUR** (gunelRec=null; giriş keçir, çünki e-poçt ayrıca hardcoded siyahıdadır) → rol '' → «tanınmayan rol → tam» güzəşti → BÜTÜN qapılar açıq. QA-İstifadəçi (userSysUsers-də yaradılan Operator) üçün isə qapılar DÜZGÜN işləyir — qırıqlıq yalnız baza-demo hesablardadır.
- **Təsir:** rol matrisində «Baxır» təyin edilmiş baza istifadəçi əslində TAM yazma hüququndadır — sahib matrisə etibar edə bilməz. (UI-da «yazı-blok tətbiqi mərhələlidir» qeydi var — amma persistUser qapısı MÖVCUDDUR və konfiqlənmiş rola işləməlidir; körpü bugu onu keçilməz edir.)
- **Sübut:** zəncir dump: `{name:"Günel Rəhimova", role:"", known:false}` · yazı 3→4 · zərrə təmizləndi.

### nit · Tara növü · vahid seçimi validasiyasız — zibil dəyər UI-ya sızır
- Harness səhvən unit-ə obyekt ötürdü → sistem qəbul etdi, UI-da «0 [object Object] — say AŞIR!» göründü. İstifadəçi UI-dan bunu edə bilməz (select-dir), amma tt-save dəyəri yoxlamadan yazır — K1-üslublu tip-yoxlama tövsiyə olunur. (QA-Bim qeydində zibil unit QALIR — təmizləmə siyahısına əlavə edildi.)

### yoxlanmadı · İxrac CSV draweri
- `openExport()` çağırışı bir dəfə drawer açdı, sonra təkrar açılmadı; «İxrac et» kliki audit sətri yaratmadı. Harness-detached problemi ilə app-problemi ayırd edilə bilmədi — **sahib klik-turunda 1 dəqiqəlik əl yoxlaması tövsiyə olunur** (#24-ün son sübutu G2 10.07).

## v2 test məlumatı (əlavə təmizləmə siyahısı)
ÖD-056 (ləğvli) · MA-009 (ləğvli) · Sİ-047 dərmanlama (dozaKen) · Sİ-048 yığım (gözləyir, PHI-amber) · QA-Aygün işçi + MS-059 maaş · QA-Bim növü (zibil unit!) + TA-017/018/019 · itki −5 (cərgə 2) + itki −10→replant +10 · QA-Dərman sərfi 5 L.

---
**Növbəti addım (sənin təsdiqinlə):** ① bug №1 düzəlişi (1 sətir) ② «icra olunmayanlar»dan hansıları bu run-a əlavə edim ③ QA- datasının taleyi (saxla / təmizlə / yedəkdən tam geri qayıt) ④ Mərhələ 2-yə keçid.
