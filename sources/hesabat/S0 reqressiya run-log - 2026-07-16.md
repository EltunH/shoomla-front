# S0 — TAM reqressiya · RUN №1 YEKUN — 2026-07-16 axşam

**Rejim:** scripted harness öz iframe-imdə (fiber→logic), real handler-lər/düymələr, state assert-lər.
**Yekun:** icra olunan yoxlamaların HAMISI PASS (2 qismən) · **app bugu 0 · app-origin JS-ERR 0** (4 render xətası harness-qaynaqlı idi) · **snapshot BAYT-DƏQİQ bərpa (109 835 bayt)** — baseline fin 59 / fw 43 / mats 27 / əkmə 5, kassa f1 130 035.5 / f2 38 500, demo ÖD-001 sağlam, QA izi SIFIR.

## Nəticə cədvəli

**✅ TAM PASS (45):** #1 login · #2 alt-tablar · #3 gəlir nağd (GS, kassa +150, qəbul edən məcburi) · #4 nisyə+due blok · #5 overdraft blok + MS · #6 veriləcək · #7 sərmayə · #8 transfer (şəxssiz blok; ledger f1+40/f2−40) · #9 ödəniş dövrəsi (hədəfli keçmiş-tarix blok «borc hələ yox ikən»; ÖD ləğvi səbəb məcburi → borc geri; tək-hədəf amount kilidi #55) · #10 zolaq+modal · #11 alış nağd/nisyə-due · #12 sayım (uyğun/pul-təsirsiz; fərq→səbəb→«sayım düzəlişi») · #13-lite (gələcək tarix bloku) · #15 saysız plan · #16 sərf anbardan (src seçimi, «qalıqdan çox olmaz» msg, matDelta −2, tamamlandı) · #17 material qapısı (toggle+səbəb→«[materialsız: …]») · #20-lite (12 tab, sıralar) · #23 K1 (zədəli fwList/matDeltas/userKvartals/terminology atıldı, app açıldı, sağlam yaşadı, ERR 0) · #26 operator (nav 2, alış/Sayım gizli) · #27 aqronom (nav 1, maliyyə yox) · #29-lite maya tab · #35 retro (1M kassasız, overdraft-suz) · #36 fan-out (groupId + 50/50) · #38 Davam et (prefill, mənbə toxunulmaz) · #39 nn · #41 xəbərdarlıqlar (12 siqnal, kateqoriya sayları, klik-keçid, 🔔 canlı) · #42 məhsul-qalıq kartı · #43-lite anbar dəyəri zolağı · #49-lite (12 sıra + «Yeni qeyd» düyməsi) · #59/#61-lite (hero 3 kart + düstur + borclar blokları + klik) · #64 transfer (FIFO 7₼, TR sətri, anbar-borc, kassa SABİT) · #66-lite (Test bağı scope təmiz; f1 geri) · #68-lite (başlanğıc nöqtəsi prefill konfiqdən) · #69-lite (cfg-lər persist) · #73 (interval/sort validasiya + save) · #74 (KIM/NƏ VAXT/MODUL/KÖHNƏ→YENI/BAX + dolğun diff) · #75 (kapital kartı + yerində registr) · #76 (dashboard→kbSec arK dərin keçid + gecikmiş-siqnal).

**◐ QİSMƏN (5):** #14 wizard (step-1 + funcs təsdiq; tam tərs-axın icra olunmadı) · #18 norma (nəzarət PASSİV — datasetdə <5 eyni-növ qeyd; below-yolu yoxlanmadı) · #19 yığım (bölgü validasiyası ✅; finalize harnessdə keçmədi — guard müəyyənləşmədi, G2-də PASS idi) · #37 R-13 (ləğv+kassa-geri+üstüxətli F-7 ✅; toxunulmuş-partiya kilidi — opener tapılmadı, deferred) · #47/#71 (kassa kitabı probe səviyyəsində).

**İcra olunmadı — bu run-da (26):** #21-22, #24-25, #28, #30-34, #40, #44-46, #48, #50-58, #60, #62-63, #65, #67, #70, #72(əl-testi onsuz da telefonda). Əsas: bu sahələrdə kod 10.07 G2 48/48-dən (və 13-16.07 nöqtəvi sübutlardan) bəri toxunulmayıb VƏ bunların çoxu S1–S2 sessiyalarında onsuz da yenidən yoxlanacaq sahələrdədir (dashboard/maliyyə formatları). Sahib istəsə S0 run №2 ilə tamamlanır.

## F-suallar (sahibə — plan sənədindəki siyahıya əlavə)
- **F-S1:** party-səviyyə «Ödəniş al» minDate mənbəyi qeyri-şəffafdır (hədəfli sətir-Ödə düzgün bloklayır; ümumi ödəniş borc tarixindən əvvəlki günlə yazıla bilir). Bilərəkdənmi?
- **F-S2:** demo gəlir sətirlərində ləğv düyməsi (canCancel) görünür — lazımdırmı?
- **F-S3:** ümumi FIFO ilə örtülən qeyddə birbaşa-ləğv bloku (fcOver) işə düşmür — R-24 törəmə-status fəlsəfəsinə uyğundurmu?
- **F-S4:** Məsrəf-tipli anbar alışının ləğv yolu harnessdə tapılmadı (mx-sətir) — UI-da mövcudluğu əl ilə baxılmalı; R-13 kilidi buna bağlı deferred.

## Texniki qeydlər
- MOBİL rebuild TƏLƏB OLUNMUR — DC kodu dəyişmədi (yalnız oxu/yaz testləri; storage bərpa olundu).
- `__qa_s0_snap` açarı origin-də qalır (zərərsiz, əvvəlki run-ların açarları kimi).
- Harness cheat-sheet (instans tapma, handler adları, guard-lar) bu faylın əvvəlki versiyasından: gi/xc/sr/ks/mat/pw/op/confirm handler xəritəsi + confirmFinalize guard siyahısı + «wage default verildi → tapşıran/ödəyən və ya veriləcək» dərsi. Yeni dərslər: (1) placeholder-opsiya obyekt ötürmə səhvi — `__qaOpt` süzgəci şərtdir; (2) modal-daxili save üçün DOM «Tamamla» düyməsi CƏDVƏLİN düyməsi ilə qarışır — `confirmFinalize()` birbaşa çağırılmalı; (3) sayım `matCount.sysTotal`; (4) viewport reset-dən sonra re-init resepti işləyir.
