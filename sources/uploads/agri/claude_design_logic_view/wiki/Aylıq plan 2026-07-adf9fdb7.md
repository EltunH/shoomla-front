---
type: plan
updated: 2026-07-17
tags: [plan, roadmap, meta]
---
# Aylıq icra planı — 10 iyul → 6 avqust 2026 (YAŞAYAN SƏNƏD)

> **Format (sahib təsdiqi 2026-07-09):** 4 həftəlik skelet (məqsəd + çıxış) + YALNIZ cari həftə gün-gün
> detallı + hər həftənin sonunda «sahib qərar nöqtələri» + yenilənmə qaydası. Gün-gün detal qabaqcadan
> yalnız 1 həftəlik yazılır — bu layihədə planlar sürətlə köhnəlir (07-06 dərsi, Plan B presedenti).
> **Trayektoriya:** işlək demo + backend məntiq paketi → developerə handoff (hədəf pəncərəsi avqust,
> [[Roadmap]] ≤2-3 ay); mobil rahatlıq SƏRT tələb.

## Başlanğıc vəziyyət (2026-07-09 axşam)
Faza 0–2 bağlı · Plan B + A1–A8 bağlı · Maya alt-tabı zənciri · PHI/R-30 · Xəbərdarlıqlar tabı (canlı 🔔) ·
Task 1 məhsul qalığı · min-qalıq + anbar ₼ dəyəri · **Davamiyyət tabeli** (cins-qiymət + attendees + tabel UI) ·
Checklist v3 #1–44 · Handoff v2+ · mobil build cari. Açıq: telefon raundu (iPhone), F-2/F-4 namizədləri,
Field Work/Decisions səhifə sinxronu, #44 scripted testi.

## HƏFTƏ 1 — 10–16 iyul: «Stabilizasiya + telefon raundu»
**Məqsəd:** bugünkü böyük dəyişikliklər tam təsdiqlənsin; iPhone raundu keçsin. **Çıxış:** tam reqressiya
run-log + iPhone tapıntı siyahısı və düzəlişləri + Handoff PHI sxemi.
- **G1 (Cü, 10.07) — ☑ İCRA OLUNDU (2 sessiya):** [[Field Work]] + [[Decisions]] sinxronu ☑; scripted
  mini-test #44 ☑ (13/14, tək fail harness səhvi) — **F-5 tapıldı və düzəldildi** (gender qeydə
  yazılmırdı → tabelin cins bölgüsü işləmirdi; fix-run 5/5, JS-ERR 0); F-2 müşahidə qeydi ☑ (canlı
  attendees istifadədə); mobil build-lərə F-5 nöqtəvi tətbiqi ☑. **+ Plandankənar sahib task paketi
  (2-ci sessiya):** Reyestr CRUD dərinliyi (edit hər yerdə + sil-təsdiq + sort/vahid) · Kassa cashbook
  redizaynı · məhsuldar ömür sahəsi · tabel «gün · iş» · MOBİL TAM REBUILD — [[log]], Checklist #45-48.
  G2 (tam reqressiya) bu əlavələrə görə daha da VACİBLƏŞDİ.
- **G2 (Cü, 11.07) — ☑ İCRA OLUNDU (10.07 axşam, sahib əmri ilə bir gün tez):** TAM reqressiya v3 **#1–48**
  (07-10 paketi #45–48-i əlavə etmişdi) — **48/48 PASS · app bugu 0 · JS-ERR 0 · snapshot bayt-dəqiq bərpa.**
  Run-log [[Regression Checklist]]-də. ⚠ 3 F-namizədi sahib qərarına: F-6 (transfer dirIn tapşıransız),
  F-7 (Sərmayə-tip alış ləğvdə sətir itir), F-8 (sort deaktiv switch-i UI-da yox). H1-in qalan işi: G3 telefon raundu.
- **G2+ (Cü, 10.07 gecə — 5-ci sessiya) — ☑ İCRA OLUNDU (sabahın 1/2/5-i bir gün tez):** sahib cavab raundu
  (a–f) → 7 sort seed · base sort EDİT (ad kilidli, override) · dimmə · **F-9** («+ Yeni qeyd» Sortlarda
  isCreateView driftinə görə gizli idi — fix) · **F-4 nişanı** («silinmiş cərgəyə istinad» çipi, canlı sübut) ·
  silinmə auditə sahə-sahə SURƏTLƏ + orfan açar təmizliyi · **F-10 MOBİL KRİTİK** (Reyestr cədvəli mobil
  buildlərdə boş render olunurdu — template JS-string bootstrap-ı, hər iki build rebuild + DOM-test).
  Checklist #49–51; qərarlar [[Decisions]]-da. H2 doza qərarı: XƏBƏRDARLIQ + MƏCBURİ SƏBƏB.
- **G3 — TƏXİRƏ SALINDI (13.07 sahib qərarı: «iPhone yoxlaması hələlik dəyişsin»):** iPhone tapılan gün icra olunacaq (H2 ortasında da ola bilər). Məzmun: SƏNİNLƏ telefon raundu №1: S-1 select təsdiqi (Safari-safe
  build), A/B ssenari — səhər plan → axşam Tamamla (attendees çipləri daxil) telefonda; sürtünmə siyahısı S-3…S-n.
- **G4 (G3 ilə birgə təxirdə):** iPhone tapıntılarının düzəlişi + mobil rebuild + təkrar telefon yoxlaması.
- **13.07 icra (2-ci sessiya) — ☑:** H2-nin sahibdən/aqronomdan ASİLI OLMAYAN hissəsi erkən bağlandı: **№15** (yığım-fakt göstəriciləri, qərar A) + **davamiyyət KPI kartı** (qərar B) + **№6** ölü-kod təmizliyi. DOM-klik testlər PASS + JS-ERR 0 + MOBİL TAM REBUILD (877 186 bayt). Checklist #52–53 + plandankənar QİSMƏN MAAŞ ödənişi (#54, sahib inline istəyi — Handoff Axın 4). H2-də qalan: doza modeli (aqronom cavabları) + reqressiya-lite. → [[log]]
- **13.07 keçid qərarı (sahib):** H2 işinə (doza modeli + №15) ERKƏN başlanılır — H2 sual raundu geniş formada hazırlandı — sahib AQRONOMA göndərir (`hesabat/Aqronom üçün suallar - 2026-07-13.md`); cavablardan sonra H2 gün-gün detallanacaq. G6 həftə yekunu qaydası qüvvədə qalır.
- **G5 — ☑ İCRA OLUNDU (2026-07-13, G3/G4-dən ƏVVƏL — iPhone hələ yox idi; sıra kənarlaşması qeydə alındı):**
  Handoff paketi TAM: §1a preparat + dərmanlama sxemi (doza_vahid enum, rei_saat, işçi_məhlul_L) +
  Sort-reyestr/rateF/minQ/lifespan sətirləri; **R-31/R-32/R-33** nömrələndi; F-6→R-26 / F-7→R-13 / F-8→R-25
  qayda-mətnləri (F-9/F-10 prototip fix-ləri — qayda yox); R-30 sərt-rejim konfiq speci (phi_mode warn|block,
  kanal>bağ>global, REI amber); §7 G2 48/48 sinxronu. KOD DƏYİŞMƏYİB — reqressiya tələb olunmur. → [[log]]
- **G6 (həftə yekunu):** reqressiya-lite (toxunulan axınlar), bu sənəddə H1 statusu, H2-nin gün-gün detallanması.
- **Sahib qərar nöqtələri H1:** (a) F-2 — izahatda «qeyd üzrə qruplama» lazımdır? (b) F-4 — «kənar cərgə
  istinadı» nişanı; (c) iPhone tapıntılarının prioriteti; (d) H2 doza UI-da xəbərdarlıq bəsdir, yoxsa sərt blok?
- **14.07 icra (sahibin 13.07 axşam tapşırığı) — ☑:** ★ **anbarlararası transfer** (scope sual formu ilə → icra → istifadəçi preview-da scripted test PASS + bayt-dəqiq bərpa; R-34, checklist #64) + **Kassa/Materiallar/Audit axtarışları** + **Gəlir/Sərmayə Məsrəf-format cədvəlləri** (#65) + MOBİL rebuild. Asılılıqlar dəyişməz: aqronom cavabları (H2 doza) · iPhone (G3 — #64–67 mobil yoxlanışı siyahıya əlavə).
- **14.07 icra (2-ci yarı, sahibin 6+ canlı taskı) — ☑:** ★ **kassa/balans paketi** — bağ-scoped ledger (party,BAĞ) + bağlararası NƏT + «Qaytar» + 5 bölməli Balanslar (borclar üstdə) + canlı satış kanalları + «Gecikmiş alacaq» siqnalı (R-35, #66) + şəxs siyahıları bağa süzgəc + kassa op şəxs tələbləri + ÖD reyestri təmizliyi (#67). Sahib qərar nöqtələri [[Backlog]]-dadır. Son mobil: 962 282 bayt × 2.
- **15.07 icra — ☑ ★ H2 DOZA UI ERKƏN (qərar: aqronom cavabı BLOKER deyil, KONFİQ dəyəridir; sahib «başla» təsdiqi):** kataloq dozaN/dozaU + Tamamla doza müqayisəsi (işçi məhlul/çən · /100L yalnız məhlulla · /ha kvartal sahəsi ilə) + amber+MƏCBURİ SƏBƏB + jurnal çipi/filtri + Xəbərdarlıqlar siqnalı + `cfgDozaPct` (±20 default, Tənzimləmələr) — R-36, #72 (əl testi bugünkü iPhone raundunda). MOBİL 985 720 bayt × 2. **iPhone BUGÜN əldədir → G3 bugün.**
- **15.07 icra (2-ci yarı, sahibin canlı raundu) — ☑:** «Dərman/gübrə» quşu · ★ iş qeydində sort+cərgə hədəfi (#73) · ★ MAYA REDIZAYNI (xülasə yuxarı + sıralanan cədvəl + klik-detal; 40-kvartal fake sınaqla təsdiq, sonra təmizləndi) · Maya «İxrac» düyməsi · Sahibkar çıxışı yığcam · bağ-sıralı kvartal siyahısı · insertBefore fix. Son mobil: 1 002 620 bayt × 2. **G3 icra hesabatı GƏLMƏDİ — açıq qalır.** SABAH: sahibdən yeni datalar / mümkün «əməlli dəyişiklik» paketi. → [[log]]
- **16.07 icra (2-ci yarı, AXŞAM) — ☑ ★ YENİ PAKET PLANI + S0 REQRESSİYA RUN №1:** sahibin 23-bəndlik paketi analiz + web-araşdırma (aging bucket-lər · tozlayıcı cərgə-içi əkmə · intensivlik təsnifatı · casualty-loss uçotu · import UX) → `hesabat/Yeni paket planı - 2026-07-16.md` (S0–S6 sessiya xəritəsi; 12 sahib cavabı alındı — normaaltı=dövr seçici, import=CSV+paste/6 hədəf, D-07=çoxrollu audit, D-06=web-araşdırma). Sonra **S0 reqressiya run №1 (scripted, öz iframe):** 45 PASS + 5 qismən · app bugu 0 · app-origin JS-ERR 0 · snapshot bayt-dəqiq bərpa (109 835) · 4 F-sual · qalan 26 — G2 sübutu qüvvədə (çoxu S1–S2-də yenidən yoxlanılacaq sahələrdədir). MOBİL rebuild TƏLƏB OLUNMADI (kod dəyişməyib). → `hesabat/S0 reqressiya run-log - 2026-07-16.md`, [[Backlog]]
- **16.07 icra (3-cü sessiya) — ☑ ★ S1 XIRDA PAKET (yeni paketin ilk kod sessiyası):** D-17 ikonlar→sprout · D-09 icarə həddi konfiq (cfgLeaseDays 180) · D-16 norma-altı DÖVR SEÇİCİSİ (cfgNaPeriod çipləri + dashboard kartı) · D-19 «BU GÜN ödəniş günü» siqnalı (2 istiqamət) · D-18 alış-nisyə tarixi opsional · D-03 cins default Kişi · D-08 «təsdiqlənmiş» etiketi çıxarıldı · D-04 cavab (dublikat yoxdur — 🔔 yalnız say+keçid). 24 atomik edit · lite-test 6/6 ERR 0 · F-S1/S2/S4 sahib cavabları + F-S3 qərarı (xəbərdarlıqlı ləğv → S2) [[Decisions]]-da · Checklist #77–82 · **MOBİL REBUILD ×2 (1 011 227 bayt) + iphone bundle (1119KB)**, mobil load-test ERR 0. - **16.07 icra (4-cü sessiya, GECƏ) — ☑ ★ S2 KASSA & BALANSLAR 2.0 (çoxrollu audit D-07 daxil):** ① **FIFO↔balans uzlaşması** — seed növbənin ən köhnə elementi («Bakı 1₼» tapıntısı kökündən həll; nisyə kartı 2→3₼, cəmlər sabit) ② şəffaflıq zənciri çipi (əvvəlki qalıq+satışlar−ödənişlər=qalıq) ③ D-20 aging çip-filtrləri ④ D-22 TƏK jurnal (tarixçə kartı ləğv; kmv növ çipləri + ÖD ləğvi kitabdan, finPaysAll üstüxətli) ⑤ D-05 işçilərə-borc siqnal kartı→apK ⑥ F-S3 xəbərdarlıqlı ləğv (coveredByRec) — hesabat: `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md`. Scripted test ERR 0 · Checklist #83–87 · MOBİL ×2 + iphone bundle. VERIFIER FIX: aging çip cəmi → arRows düsturu ilə birəbir (23 463 = 23 463; əvvəl müştəri nisyəsi + təchizatçı avansı bucket-ə düşmürdü). Son mobil: 1 017 839 ×2. QALDI (S2b): D-10 ödəyən icazəsi + paymentHistory kök təmizliği.
- **17.07 icra (1-ci sessiya) — ☑ ★ SAHİB S2 ƏL-TESTİNİ ETDİ + F-N PAKETİ:** F-N1 qeyd-səviyyəli due çipi (kök bug həlli) · F-N3 jurnal sətir-detalı (+qəpik-dəqiq sütunlar) · F-N4 əmək qeydində tərəf açılışı · F-N5 verəcək növ/sort/tarix-aralığı + dashboard işçi-filtrli keçid · F-N2 Beh PLANLANDI (S2c). Checklist #88–91; mobil ×2 + iphone.
- **SABAH (18.07) BİRİNCİ İŞ — ☐ SÜRÜCÜ BORCU × ÖDƏNİŞ QRAFİKİ TESTİ (bugünkü işin son təsdiqi, sonra davam):** saatlıq sürücünün motor-saat×tarif borcu Balanslar→Verəcək-də DÜZGÜN DUE-TARİX alırmı — S2d `paySchedDueOf` (həftəlik/aylıq qrafik) ilə birləşməsi bu gün CANLI yoxlanmadı (yalnız borc yaranması + «Sürücü haqqı» göstəricisi test olundu). Addımlar: ① təhkimatlı özügedən traktor + saatlıq sürücü ilə iş qeydi → Tamamla (motor-saat ver) → əmək borcu yaranır ② Balanslar→Verəcək: sürücü party-si görünür, due çipi ödəniş qrafiki günü ilə (məs. həftəlik·Cümə) düzgün hesablanır ③ qrafik dəyişəndə due yenilənir ④ aylıq sürücüdə motor-saatın borc YARATMADIĞI (yalnız istifadə ölçüsü) təsdiq. FAIL olsa S4-dən əvvəl düzəliş. Bu təsdiqlənəndən sonra S4 (aqro/doza dərinliyi) davam.
- **17.07 icra (9-cu hissə) — ☑ SÜRÜCÜ (texnika operatoru):** sahib «operator/sürücü» sualı → web araşdırma (operator=rəsmi termin, amma «Operator» giriş rolu ilə toqquşur → «Sürücü» seçildi; rol adı saxlanıldı). İşçi kartında Sürücü bayrağı + ödəniş rejimi (aylıq/saatlıq motor-saat, saatlıq maaş axınından süzülür); texnika kartında sürücü təhkimatı (özügedən); iş qeydində default sürücü (dəyişilir); saatlıq sürücüdə Tamamlamada motor-saat×tarif = əmək borcu (veriləcək). Canlı test ERR 0 (render + seçici + «Sürücü haqqı: 40 ₼» göstərici), MOBİL ×2 + iphone. → [[log]]
- **17.07 icra (8-ci hissə) — ☑ S3 sahib əl-testi (F-C1/C2/C3):** çip sol accent aktivdə itirdi → tint fon + 5px accent (halqa silindi); vəziyyət çipləri + qrupları seçili kateqoriyaya süzülür, Ting/Gübrə üçün «Sahədə işlək» gizli (sərfli material — araşdırma); aqreqat texnikadan AYRILDI (ayrı bənövşəyi çip, reyestr güzgüsü) + aqreqat/texnika növü artıq istifadəçi tərəfindən əlavə olunur (userMachNov, Reyestr audit). Test ERR 0, MOBİL ×2 + iphone. → [[log]]
- **17.07 icra (7-ci hissə) — ☑ ★ S3 ANBAR STRUKTURU + TEXNİKA (D-13 + D-06):** web-araşdırma (özügedən vs aqreqat/implement dünya taksonomiyası) → **D-06:** reyestrə `kind` + forma sinif seçici (aqreqatda motor-saat gizli, baseHours/nextH=0) + iş qeydində traktor+aqreqat cütü (aqreqat→traktor məcburi; sabit bağlama YOX — eyni alət çox traktora qoşulur); **D-13:** 4 anbar kateqoriyası (İnventar/Gübrə-dərman/Ting/**Texnika&Aqreqat** — sahib «texnika+aqreqat birləşsin, fiziki eyni yerdə»), çip ₼ dəyəri + süzgəc, texnika çipi = reyestrə güzgü (ikili uçot yox). Scripted+vizual test (öz iframe+reload) ERR 0; test artefaktı localStorage-dan təmizləndi. Checklist #102–105. MOBİL ×2 (~1 068 KB) + iphone (1.2 MB), mobil load-test ERR 0. **NÖVBƏTİ: S4 (aqro paket — D-01 cərgədə çoxsortluluq / D-11 ağac çıxarılması / D-14 intensivlik / D-21 wizard 4-cü addım).** → [[log]]
- **17.07 icra (6-cı hissə) — ☑ sahib tapıntısı: F-B7** — «Nisyə — qeyd-qeyd» kartında «9 ₼» (məbləğ) say kimi oxunurdu; kartın altına «4 açıq satış» subtitri + başlıqda «4 satış · 9 ₼» əlavə olundu (aydınlıq).
- **17.07 icra (5-ci hissə) — ☑ sahib əl-testi (Alacaq detalı): F-B6** — çaşdırıcı inline formul silindi + AR sətri kliklenəndir/göz ikonu → açıq borcun tərkibi modalı (açılış «tam ödənilib ✓» + açıq satışlar) + ÖD «Növ»=«Beh» (izah yox). Canlı data saxlanıldı.
- **17.07 icra (4-cü hissə) — ☑ sahib əl-testi (Beh): F-B1…F-B5** — forma sırası (due→Beh→Qəbul) + nağd-beh bugu (sc-if bərpası) + nisyə sətir detal modalı + ÖD detal zənginləşdirilməsi (məzmun/cəmi/cari qalıq/Növ BEH) + ayrıca payday kartı & xəbərdarlıq. Sahibin canlı datası (GS-010/011, ÖD-051) saxlanıldı.
- **17.07 icra (3-cü hissə) — ☑ S2c BEH + S2d QRAFİK:** beh hər iki istiqamətdə (avto hədəfli ÖD; satışda Qəbul edən, alışda Ödəyən məcburi; ≥məbləğ/kassa blokları) · işçi ödəniş qrafiki (config dövr+gün default həftəlik·Cümə, törəmə due, briqada çip-istisnası, «BU GÜN» dashboard siqnalı). Test+revert tam. Checklist #96–97. NÖVBƏTİ: S3 (D-13 + D-06).
- **17.07 icra (2-ci hissə, günorta+S2b) — ☑ ★ SAHİB CANLI RAUNDU + S2b:** F-N6 hədəfli «Ödəniş al» (alacaqda R-24 pariteti, rezerv modeli) · qəpik-dəqiqlik · sahibkar kartı+registr LƏĞV (jurnal dublikatı) · jurnal filtr-izahları · ÖD alınan/verilən+cəm · ★ D-10 «Kassadan ödəyər» bayrağı (Ödəyən süzülür; Qəbul/Tapşıran yox; cari istifadəçi həmişə) · paymentHistory ölü kodu silindi. Checklist #92–95 + #75 qeydi; mobil ×2 + iphone. NÖVBƏTİ: S2c Beh + S2d qrafik (təsdiqli) → S3.
- **SABAH BİRİNCİ İŞ (☑ 17.07 icra olundu) — SAHİBİN ƏL-TESTİ (16.07 gecə test edə bilmədi, xatırlat!):** ① Balanslar→Alacaq-kənar: başlıq 23 463 = çip 23 463; çipə klik → filtr; Bakı sətrində zəncir çipi («əvvəlki qalıq 12 400 + satışlar 40 001 − ödənişlər 52 400 = 1») ② Nisyə kartı 3 ₼ — Bakı GS-006 «BU GÜN» çipi ilə orada ③ Kassa hərəkətləri: növ çipləri + «Ödənişlər (ÖD)» filtrində ləğv düyməsi; «Ödəniş tarixçəsi» kartı artıq yoxdur ④ Dashboard «İşçilərə borc» kartı → klik apK ⑤ örtülmüş qeyd ləğvində amber «avansa çevriləcək» xəbərdarlığı. Sonra: S2b (D-10) → S3.
- **16.07 icra — ☑ ★ G3 CANLI RAUND №1 (iPhone sahibin əlində — «normaldır» + tapıntı-düzəliş dövrəsi):** S-1 select problemi ÇIXMADI; 6 düzəliş CANLI: ★ S-3 iOS avto-zoom (`maximum-scale=1`, 3 fayl) · Audit → Məsrəf cədvəl formatı (#74) · dashboard→Balanslar kbSec keçidləri (#76) · «detal»→«Ətraflı bax» dili · ★ sahibkar çıxışı KAPİTAL kartı + yerində tam registr, bağ-scoped (#75; web araşdırma: owner's draw = equity) · kassa kartı izahı. Hər addımda MOBİL rebuild ×2 (son 1 006 536 bayt) + iphone bundle linki. QALIR: #72 doza axını + #64–67 telefonda təsdiq (sahib hesabatı). **NÖVBƏTİ SESSİYA: sahib «çoxlu yeni şeylər verəcəm» — plan paketə uyğunlaşacaq + TAM reqressiya #1–76 (son tam run 10.07).** → [[log]]

## HƏFTƏ 2 — 17–23 iyul: «Faza 3 domen dərinliyi I — doza modeli»
**Məqsəd:** dərmanlama doza UI (Handoff §5 speci hazırdır): l/ha ↔ ml/100L çevrilməsi + işçi məhlul hécmi,
Tamamla-sərf sətirlərinə inteqrasiya (tank mix mövcuddur); kataloqda doza_norma/doza_vahid xanaları;
**+ №15 (Roadmap F3 boşluğu, plana salındı 10.07):** yığım faizi proqnoz-kopyalamadan çıxıb REAL yığım
faktlarından hesablanır (`_kvHarv` zənciri) — demo etibarı.
**Çıxış:** doza UI ☑ (15.07 erkən — R-36, hədd konfiqlə; aqronom cavabı konfiq/format dəqiqləşməsidir) + №15 ☑ (13.07 erkən) + davamiyyət KPI kartı ☑ (13.07) + reqressiya + wiki. **Qərar nöqtələri:** doza kənarlaşması — CAVABLANDI 10.07
(xəbərdarlıq + MƏCBURİ SƏBƏB); №15 boş-fakt — CAVABLANDI 13.07 (bar boş + «hələ yığım yoxdur»);
davamiyyət KPI kartı — CAVABLANDI 13.07 (BƏLİ — kompakt kart); anbarlararası
köçürmə — bağ sahibindən GÖZLƏNİR; doza həddi/işçi məhlul/proqnoz praktikası — aqronomdan GÖZLƏNİR ([[Decisions]] 13.07).

## HƏFTƏ 3 — 24–30 iyul: «Faza 3 II — subsidiya + ixrac dərinliyi»
**Məqsəd:** AKEA subsidiya izləmə (sadə model: subsidiya qeydi medaxil tipində + etiket + hesabat sətri);
davamiyyət tabelinin CSV ixracı; .xlsx native — prototipdə mümkünlüyü yoxlanır, olmasa backend speci
detallandırılır; **+ №16 (Roadmap F3 boşluğu, plana salındı 10.07):** iş norması kataloqu — A4-ün son-10
ortalaması üstünə statik norma qatı. **Çıxış:** subsidiya axını + ixrac əlavələri + №16 + reqressiya.
**Qərar nöqtələri:** subsidiya
modeli (kassa medaxili vs ayrıca reyestr); tabel ixracının sütunları; №16 H3-ə sığışmasa → Handoff-a
«backend-sonrası» kimi yazılır (səssiz unudulma QADAĞANDIR).

## HƏFTƏ 4 — 31 iyul – 6 avqust: «Backend handoff paketinin bağlanışı»
**Məqsəd:** Handoff v3 finalı (bütün yeni qaydalar + qayda→test cədvəli v4), «təmiz başlanğıc» seed/demo
rejimi speci (Roadmap №13), TAM reqressiya v4, sənəd paketi (wiki + prototip + mobil build) oxu-sırası ilə
developer briefinqinə hazır. **Çıxış:** backend developerə verilə bilən TAM paket. **Qərar nöqtələri:**
developer seçimi/başlama tarixi; hansı modullar backend MVP-nin 1-ci sprintinə girir.

## Yenilənmə qaydası (hər həftənin son günü — pozulmaz)
1. Reqressiya-lite (həftədə toxunulan axınlar) — FAIL varsa növbəti həftə plandan əvvəl düzəliş.
2. Bu sənəddə həftə statusu: ☑/◐/☐ + kənarlaşma səbəbi (dürüstlük — «icra olunmadı» da yazılır, 07-06 kimi).
3. Növbəti həftənin gün-gün detallanması (yalnız 1 həftə irəli).
4. Sahib qərar nöqtələrinin cavabları [[Decisions]]-a, işlər [[Backlog]]-a.
> Kənarlaşma NORMALDIR: sahib qərarları həftə ortasında planı dəyişə bilər — dəyişiklik bu sənəddə
> qeyd olunub növbəti həftəyə daşınır; hədəf pəncərə (avqust handoff) sabit qalır.

Bağlantılar: [[Roadmap]] · [[Backlog]] · [[Regression Checklist]] · [[Backend Handoff]] · [[log]]
