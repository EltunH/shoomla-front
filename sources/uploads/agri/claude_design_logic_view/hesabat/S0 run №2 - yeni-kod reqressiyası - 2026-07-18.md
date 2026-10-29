# S0 RUN №2 — yeni-kod reqressiyası (Beh · qrafik · sürücü · qalan-26) — 2026-07-18

**Rejim:** scripted harness öz iframe-imdə (fiber→logic instans, real handler-lər + `drawerSave`/`confirmFinalize`/`fcConfirm`, state assert-lər). Snapshot `__qa_r0717_snap` (77 040 bayt).
**Yekun:** **32 yoxlama — HAMISI PASS · app-origin JS-ERR 0 · snapshot BAYT-DƏQİQ bərpa (77 040) · QA izi 0** (fin 67 / fw 43 / staff 3 / pays 53; istifadəçi görünüşündə də təsdiqləndi). **2 tapıntı: F-R2 (bug, orta) + F-R1 (dizayn sualı).** MOBİL rebuild TƏLƏB OLUNMUR — kod dəyişmədi.

## A. Yeni kod sahələri (16–17.07 sonrası — prioritet blok)

**S2c BEH — satış tərəfi (#96/#98) ✓ TAM DÖVRƏ:** nağdda Beh inputu YOX · nisyədə sıra Gözlənilən tarix → Beh → Qəbul edən (beh>0 olanda, altında) · beh ≥ məbləğ → qırmızı blok + save deaktiv · valid beh 2/12 → GS-012 TAM 12 ₼ borc + **avto hədəfli ÖD-054 (dir=in, recId, «Beh — satış avansı»)** + kassa +2 + nisyə sətrində «qismən ödənilib · qalıq 10».
**S2c BEH — alış tərəfi ✓ TAM DÖVRƏ:** beh ≥ cəm → blok · beh > kassa qalığı → «kassasında qalıq 129 696 — beh bundan çox ola bilməz» · valid → MA-007 + ÖD-055 (dir=out, recId='mat:…', Ödəyən məcburi) + kassa −2 + AP +4 (6 borc − 2 beh).
**Ləğv zənciri ✓:** ÖD ləğvi → kassa geri + qeyd qalığı tam açılır («qismən» etiketi gedir) · sonra qeydin özü ləğv → bütün rəqəmlər baseline-a (kassa 129 696 / AR 23 469 / AP 1156.73 / nisyə 9). Beh-li satışın birbaşa ləğvi bloklanmır — F-S3 amber «avansa çevriləcək» yolu (17.07 dizaynı ilə uyğun; aşağıda qeyd).
**S2d QRAFİK (#97) ✓:** törəmə due düz — Şb 18.07→24.07 · C 17.07→17.07 (özü) · B.e 20.07→24.07; işçi/briqada sətirlərində «həftəlik · C. · növbəti 24.07.2026» çipi (təchizatçıda yox); köhnə işçi borcları «ödəniş gecikib 8 gün» (10.07 Cümədən) — Xəbərdarlıqlarda da; **payday kartı bu gün (Şb) YOXDUR** — yalnız qrafik günü çıxır ✓.
**SÜRÜCÜ (#109–112) ✓:** saatlıq sürücü yaradıldı (payMode hourly · 8 ₼/m-saat) → salaryRows + davStaffRows + confirmStaffOpts-dan SÜZÜLÜR · Reyestr İşçilər «Ödəniş/Ödəniş qrafiki» sütunları + «Sürücü ·» nişanı + «8 ₼/motor-saat · saatlıq» ✓ · iş qeydində traktor seçiləndə sürücü seçici («QA Sürücü · saatlıq 8 ₼/m-saat») ✓ · Tamamlada «Sürücü haqqı: 40 ₼» (5×8) + finalize → **fəhlə 50 (veriləcək) + sürücü 40 (veriləcək) ayrı qeydlər**, kassa toxunulmaz, AP +90, sürücü AP sətri qrafik çipli ✓ · texnika sayğacı iş saatlarından törəyir (3200 + 81.7) ✓.
**#88 (canlı yan-sübut):** eyni siyahıda 3 fərqli qeyd-səviyyəli çip: GS-005 «gecikib 2 gün» · GS-011 «BU GÜN» · GS-012 (due 21.07) çipsiz ✓. **#93 qəpik:** 0.73 ₼ / 1156.73 ₼ sətir+cəmlərdə ✓. **#86:** «Ödəniş tarixçəsi» kartı yoxdur, tək jurnal + növ çipləri ✓. **#85 aging:** xülasə HƏMİŞƏ 4 bucket (0-30: 23 469, qalanlar 0); klik-çip yalnız DOLU bucket üçün render olunur — düzgün dizayn ✓. **17.07 «Sahibkar çıxışı» kartı ləğvi:** kartın yoxluğu təsdiqləndi ✓.

## B. Qalan-26-dan icra olunanlar

**#21 Maaş ✓** — 2026-08 boş ayda Elnur «veriləcək» → MS-049 `sal:{key,month}` möhürü, ödəyənsiz (pul çıxmır — R-26), kassa toxunulmaz; təkrar açılışda sətir «MS-049 · veriləcək» KİLİDLİ (dedup) ✓.
**#22 Audit detal ✓** — modal: Kim/**Rol**/Modul/Əməliyyat/Nə vaxt + etiketli diff (Sənəd·Məlumat·Ödəniş statusu·**Tapşırıq verən**·Kassa) ✓.
**#24 İxrac ✓** — maliyyə CSV → audit «ixrac | — → agri-maliyye-2026-07-18.csv (71 sətir)» ✓.
**#25 Axtarış + tərs aralıq ✓** — gq «parsinka» 8 aqreqasiyalı hit; audit VƏ iş jurnalında from>to → qırmızı bayraq; təmizlə işləyir ✓.
**#29-lite/#30 Maya ✓** — ORTA MAYA yalnız sort seçiləndə («— sort seçin» → 3.2156 ₼/kq); sətir-klik VAHİD modal (tarix·kvartal·sort·tərəf·ümumi 800·PAY «0,8% = 6.14 ₼»·bölgü qaydası) + «Tam qeydə bax» → fin detalı ✓ (təzə MS-049 maya hovuzuna «ümumi bağ xərci» qaydası ilə düşdü — canlı sübut).
**#33 Avans min-tarix ✓** — AgroKimya (+10 avans): minDate=08.07 (avansı yaradan çıxış ödənişi); 01.06 → qırmızı «borc hələ yox ikən ödəniş olmur», save no-op ✓.
**#34 inputmode ✓** — number inputa pointerdown → `inputmode="decimal"` ✓.
**#52/#53 ✓** — Əkmələr KPI «2026 yığım — fakt 6.5 t · 0.47 t/ha»; dashboard «Davamiyyət — cari ay» çipi yerində.
**#55 mexanizm ✓** — «Ödə» modalında açıq-qalıq sətri pick → məbləğ avto 654 + «Seç→Çıxar» toggle; yazmadan bağlandı.
**#62/63/65/70 DOM-smoke ✓** — Məsrəf: «Ödəniləsilər»+«Bütün məsrəflər»+Kateqoriya sütunu+filtr paneli+«hədəf:» alt-sətirləri; Gəlir: 8 sütun+filtrlər+«Məhsul qalığı» kartı; Sərmayə: 6 sütun, bar-qrafiksiz; Sahə işləri: Status sütunu+«Yarımçıq» filtri+axtarış+Davamiyyət tabeli seqmenti ✓.
**#67-lite ✓** — qəbul edən siyahısı qeydin bağına (f1) süzülü gəldi. **#28-lite ✓** — yuxarıda (sayğac törəməsi; baxım-amber yolu G2-də sübutlu idi, sayğac 3450 həddinə çatmır).

**Bu run-da da icra olunmadı (kod 10.07-dən toxunulmaz + əvvəlki sübut qüvvədə):** #31 PHI (G2 ✓) · #40 R-19 (07-09 scripted + istifadəçi ilə icra ✓) · #44–46/48/50/51 reyestr dərinliyi (07-10 ✓; İşçilər sütun dəyişikliyi #109-da yoxlandı) · #54 qismən maaş (07-13 ✓) · #26/27 rollar (S0 run №1 ✓) · #56–61 dashboard layout (S0 №1 #59/61 ✓) · #63d/#65 qalan detallar · #14/18/19/37 qismənləri (S0 №1 qeydləri qüvvədə).

## C. Tapıntılar

**F-R2 — BUG (orta): fəhlə + sürücü avto-borcları EYNİ sənəd №-si alır.** `_wagePatch` hər iki qeyd üçün `finDocNo('xerc')`-i persist-dən ƏVVƏL çağırır → hər ikisi **MS-047** oldu (növbəti nömrə atlanır — MS-048 yoxdur, sonrakı 049). recId-lər fərqli olduğundan ödəniş/FIFO işləyir, amma sənəd-№ istinadları (jurnal, ÖD «bağlı qeyd», audit) qeyri-unikaldır. **Həll:** driver qeydinin nömrəsini crew qeydi əlavə olunmuş siyahıya görə hesabla (count+1). 1 sətirlik fix + Checklist #112-yə «№-lər fərqlidir» assert-i.

**F-R1 — dizayn sualı (aşağı): tərəf-səviyyəli gecikmə siqnalı ÖRTÜLMÜŞ qeydin due-undan hesablanır.** Fermer Kooperativi: açıq yeganə borc GS-010 (due 17.07 → «1 gün»), amma siqnal «nisyə gecikib 2 gün» — mənbə TAM ÖRTÜLMÜŞ GS-006-nın due-u (16.07). F-N1 (17.07) qeyd-səviyyəni düzəltdi, tərəf-səviyyə şüurlu saxlanmışdı; amma bağlanmış qeydin tarixi siqnalı şişirdir. **Təklif:** _dueInMap/_dueOutMap yalnız AÇIQ (alloc≠full) qeydlərdən qidalansın. Sahib qərarı.

**Qeyd (F-namizədi, xırda):** beh-li satışın ləğv xəbərdarlığı «bu qeydə **ümumi ödənişlərdən** X pay düşüb» deyir — beh HƏDƏFLİ ÖD-dir; söz seçimi qeyri-dəqiq (davranış özü düzgün: pul itmir, ÖD əvvəl ləğv olunarsa xəbərdarlıq itir).

## D. Harness dərsləri (v7)
1. **`show_html` eyni fayla NO-OP ola bilər** — «reload olundu» fərziyyəsi ilə köhnə instansdan oxumaq DİRTİ in-memory state göstərir (storage təmiz ikən). Reload sübutu = yeni react-container / instans state-i storage ilə üst-üstə düşür.
2. `location.reload()` eval körpüsünü öldürür — bərpa yalnız show_html + gözləmə ilə; kritik assert-ləri reload-a EHTİYAC qalmadan bitir.
3. İnstans axtarışı: rekursiv fiber walk timeout verdi — iterativ stack + node-büdcəsi işlə; setup evalında `renderVals()` çağırma.
4. `openCreate()` arqumentsizdir — view-dan törəyir; drawer-i state ilə açanda canonical form init-ini openCreate-dən köçür (`giForm`, `matForm`…).
5. Guard-lar səssiz qayıdır: `confirmFinalize` üçün `confirmQty` + `confirmTapsiran` (cWageTapsOk) mütləqdir — «çağırdım, olmadı» halında əvvəl guard dəyərlərini oxu.
