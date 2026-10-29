# QA-SEZON — gediş faylı

Prompt: `hesabat/PROMPT - Tam sezon simulyasiyası QA-SEZON - 2026-10-21.md` · Tapıntılar: `hesabat/QA-SEZON - tapıntılar.md`

## Başlanğıc (21.10)
- Köhnə test datası silindi ([[log]] 21.10·3). Yaddaş: `agriUserData.v1` 370 932 bayt · localStorage cəmi ≈ 0,38 MB · audit 1 413.
- Rol: Sahib (Elçin Şəfa) · ekran 1586 px.
- Sahib qərarları: yeni bağ «QA-SEZON» (real dataya toxunulmur) · ölçü pillə-pillə 10 → 25 → 40 kvartal · Aqronom tapıntıları «spesifikasiyaya sual».

## Test köməkçisi + funksiya xəritəsi (21.10·14 — sahib: token qənaəti)
**Yüklə:** `await (async()=>{ const c=await (await fetch('hesabat/qa-harness.js?'+Date.now())).text(); (0,eval)(c); })()` → `await QA.go()` (UI giriş, audit +1, toast tutucu, aktiv bağ QA-SEZON). Smoke ✓ (21.10·14).
Ümumi: `QA.m(['fermalar',…])` ölçü · `QA.mobile([...])` 390px tur · `QA.D()` yaddaş (yalnız oxu) · `QA.toasts` · eval başına ≤4 ağır əməliyyat (zaman aşımı) — uzunu `QA.x()` ilə fonda başlat, sonra oxu.

| Addım | Köməkçi | Kod girişi (sətir ~) | State / qeyd |
|---|---|---|---|
| Kvartal | `QA.kv(məhsul,[[say,uz]],{irr,tenure,owner})` | `kvSave` 12788 (drawerSave→kvNext) | `kvForm` · materialsız `kvMatSkip` |
| Əkmə (retro / ting anbardan) | `QA.plant(kvId,sort,[[a,b,tpr]],{mode:'new'\|'retro',date,seks})` | `plantSave` 13165 · `plantOk` 13130 | `plantForm` · `mode:'new'` → ting stoku `tingStock` 13126 (məhsul+bağ) · gələcək tarix blok · sort×cərgə konflikti `plantHasConflict` 13114 · tutumdan artıq = amber (blok yox) 13103 · seksiya kəsimi `plantCarveRows` · ⚠ `plantOk` renderVals-da YOX → nəticə əkmə sayından |
| Ağac itkisi | `QA.loss(ekId,say,{reason,date,row})` | `lossSave` 13337 · `lossOk` 13325 | `lossAsk`+`lossForm` · səbəb kataloqu = Reyestr → İtki səbəbləri (bağ üzrə) |
| Köçürmə | `QA.loss(ekId,say,{mode:'move',mvKv,mvRow:'1-5'})` | 13316–13324 | arxiv kvartal seçilmir; yaş/əkmə ili qalır |
| İtki ləğvi | `QA.lossUndo(lossId,səbəb≥5)` | `lossDelDo` 13362 | `lossDelAsk` · canlı say geri qayıdır |
| Kvartal arxivi / silmə | `QA.kvDel(kvId,səbəb≥3)` | `kvDelConfirm` 12941 | bağlı qeyd varsa arxiv, yoxdursa tam silmə · qaytarma yalnız Sahib (`kvArchRows.restore` 12959) |
| Əkmə silmə bloku | — | `_ekDelWorks` 13266 | əkmədən sonra iş qeydi varsa blok |
| Material / alış | `QA.mat(f)` · `QA.buy(f)` | `caSave` · `matSave` (drawerSave) | M1.9 planına bax |
| Texnika redaktə | — | `editStop` → `mxAddSave` (editId) | 21.10·11 |

## QA-DƏQİQ · addım 1–2 ✓ (21.10·29, JS-skript, Sahib, QA-SEZON) — kod dəyişməyib, yaddaşa yazı yoxdur
- **1. Sinif skanı:** 15 adla-bağlanma yeri. Bağ yoxlaması YOX: 7689 → **QS-067** · 10556 → QS-066 (təsdiq) · 13531 → **QS-068** (yeni) · 14948 → **QS-069** · 12929 → rədd (bağsız iş 0). Qalan 9 yerdə `farm` yoxlaması var ✓.
- **2. Tərkib invariantı:** başqa bağa aid 199 unikal işarə (iş/fin/alış №, material adı, sort) — 13 əsas ekran · Maliyyə tabları · 38 kvartal səhifəsi · 7 eyniadlı kvartalın cərgələri (1/orta/son) · 20 iş detalı. Sızma yalnız cərgə detalında: Alma 1-ci (1/45/90 — Ana xətt turba) · Alma 4-cü (cərgə 1 — Klyonka) = QS-066. Qalanı təmiz ✓.
- **3. Vizual baxış ✓ (21.10·30):** masaüstü — İdarə paneli · kvartal (Alma 1-ci) · cərgə 1 · Sahə işləri · Maya · Xəbərdarlıqlar; mobil (`deviceOverride:'mobile'`) — İdarə paneli · kvartal. Paneldəki rəqəmlər data ilə tutuşduruldu: kassa 20 110 · olacaq −4 025 · gəlir 24 800 (10 satış) · mənfəət −9 839,50 · Golden 7 500 / Fuji 5 600 / Konfrans 4 000 kq ✓. Tapıntı: **QS-070…072**. Rədd: «Sil» üst-üstə düşməsi (render artefaktı).
- ⚠ 390px iframe skrinşota düşmür → mobil üçün `deviceOverride:'mobile'`; sonda `null`-a qaytarılır. Səhifə storage qoruyucusu ilə yenilənəndə harness yenidən yüklənir.
- **NÖVBƏTİ:** yekun hesabata QS-066…072 əlavəsi + sahib düzəliş sırası (təklif: QS-066/067/068 bir ortaq düzəlişlə — `_matInKv`, sonra QS-069).

## ▶ NÖVBƏTİ SESSİYA — QA-DƏQİQ (sahib 21.10·28: «dəqiqlik lazımdır mənə»)
Səbəb: QS-066 skriptlə tutulmadı — skript nəticəni (cəm, blok, audit) yoxlayırdı, ekran TƏRKİBİNİ yox. Kod düzəlişi YOXDUR, yalnız tapıntı.
1. **Sinif skanı «adla bağlanma»:** kodda `loc` mətni / `kvNameOf(..)===` / `w.block===` / ad ilə `find` — hər yerdə bağ (`farm`) yoxlaması varmı. Namizədlər: 7689 (parsinka norması), 10556 (QS-066), 12929 (kvartal silmə — `!w.farm` keçir), 14948 (iş detalı · işə görə — kvartal adla bütün bağlarda). Hər namizəd data ilə təsdiq/rədd.
2. **Tərkib invariantı (JS):** QA-SEZON aktiv → hər əsas ekran və detal (kvartal, cərgə, iş, material, satış, maya) — göstərilən hər qeydin `farm`-ı aktiv bağdır; eyni adlı kvartal cütü: QA-SEZON «Alma · 1-ci» ↔ Quba Bağı «Alma · 1-ci».
3. **Skrinşotlu vizual baxış (bir dəfəlik):** əsas ekranlar + detallar, masaüstü və 390px — təkrar sətir, yanlış rəqəm, boş/ziddiyyətli mətn. Sahib dəqiqliyi token qənaətindən üstün tutdu.
4. Tapıntılar QS-067…-dən; yekun hesabat yenilənir.

## M8 — Yekun ✓ (21.10·26, JS-skript, Sahib, QA-SEZON)
- 18 ekran/rejim: DOM · klik (setState → 2 kadr) · renderVals · 4 hərəkət · yaddaş. Cədvəl: `hesabat/QA-SEZON - yekun hesabat.md` §4.
- Klik maks. 203 ms («Bütün bağlar» → Bağlar) · rv 22–47 ms · DOM > 1 500: Bağlar 1 584 · Məsrəf 1 718 · Maya 1 759 · «Yeni məsrəf» drawer 1 850 · «Bütün bağlar» Bağlar 2 027 / Məsrəf 2 064 (QS-034/062/064 sinfi, yeni QS açılmadı).
- Yaddaş: 536 758 bayt · localStorage 565 675 · audit 1 795 · heap 52 MB · JS-ERR 0. Kod dəyişməyib.
- Qeyd: `finTab` etibarsız açarda (borclar, nisye, hesabat…) boş ekran (305 DOM) — yalnız skriptlə əldə olunur, UI-də yol yoxdur [Ehtimal]; tapıntı açılmadı.
- **QA-SEZON BİTDİ.** Növbəti: sahib düzəliş sırasını seçir (yekun hesabat §2 təklifi).

## M7 — Rol turu ✓ (21.10·25, JS-skript, QA-SEZON)
Üsul: rol dəyişməsi `setState({email})` (login yazısı yox); hər icazəli modul açılır → view-qapısı · ₼ sayı · yazı düymələri · DOM.
- **Operator (Vüsal):** menyu Sahə işləri (tam) · Anbar (baxır) · Göllər (tam); qalan 9 modul → Sahə işlərinə qaytarılır ✓ · `canSeeMoney` false · Anbarda ₼ 0 ✓ · Sahə işlərində ₼ 6 = günəmuzd haqqı (18.10 ☐ 13: icazəlidir) ✓ · Anbara yazı → rədd ✓.
- **Aqronom (Orxan):** Aqronom (tam) · Göllər (baxır) · Xəbərdarlıqlar (baxır); ₼ 0 hər ekranda ✓ · Maliyyəyə keçid → Aqronoma qaytarıldı ✓ · Göllərə yazı → rədd ✓.
- **Mühasib (Aysel):** 7 modul, hamısı baxır · pul görür ✓ (QS-065 sual).
- **Baxış (Nigar):** 12 modul baxır · yazı düyməsi 0 · satış (`QA.sale`) BLOK · ödəniş al (`QA.payIn`) BLOK · Bağlar/Anbar `persistUser` false ✓ · userFin/userPays dəyişmədi ✓ · audit +4 «rədd edildi» ✓.
- **Bağ əhatəsi:** Operator `activeFarm` f1 / «all» → QA-SEZON-a qaytarıldı · `farmMatch` f1 və QA-SEZON-2 false · menyuda yalnız QA-SEZON ✓.
- **Mobil 390px:** 9 ekran (4 rol) — daşma 0, <44px 0 ✓.
- **Ölçü:** `agriUserData.v1` 536 630 bayt · audit 1 794 · JS-ERR 0 · Maliyyə Xərc DOM 1 718 / rollarda 2 289–2 355 (QS-064). Kod dəyişməyib. Sahib rolu bərpa edildi.
- **NÖVBƏTİ: M8 Yekun** (hər əsas ekranda DOM, klik gecikməsi, renderVals ms, yaddaş + yekun hesabat).

## M6 — Sezon bağlanışı ✓ (21.10·24, JS-skript, QA-SEZON)
- **Meyvə mayası:** Alma 13 100 kq · Armud 4 800 · Gilas 7 600 — kvartal cəmi = maya izahatı CSV cəmi (2 152,79 / 367,57 / 15 920,03) ✓ · MS-110 (Golden hədəfli 500 ₼, veriləcək, 30.08) → Golden 0,2481 (+23%) · Fuji 0,1414 (−30%) · orta 0,2025 → amber «2 sort ortadan ±20%-dən çox fərqlənir» ✓ (əvvəl +10/−14% — amber yox ✓) · yığımsız kvartallar 8 170 ₼ ortaq pay — izahlı ✓.
- **Proqnoz:** Alma 1-ci 15 t × «1,2» → gözlənilən gəlir 18 000 · marja +15 347,22 · proqnoz maya 0,1769 · fakt 87% ✓ · audit ✓. Fakt gəlir yanında yoxdur (QS-063).
- **CSV (8 növ):** fin 67 = 47 qeyd + 11 alış + 9 ÖD ✓ · fw 21 = 21 ✓ · maya 6 sətir = ekran ✓ · mayaiz 73 (kvartal cəmləri ekranla eyni) ✓ · audit ✓ (hər ixrac «Hesabat ixrac» audit yazır) · anbar 36 · ziyan 3 · **çiləmə jurnalı** 5 sətir = 4 dərman-gübrə işi (Si-076 iki preparat) ✓ — PHI 14, təhlükəsiz yığım 04.11, REI, doza kənarı + səbəb, aqronom tövsiyəsi ✓.
- **Sezon bağlanışı:** Gilas 01.01 → 31.08 bağlandı, yeni sezon 01.09-dan açıq ✓ · yoxlamalar: yığım ✓ · «bitməyən sort: Kordia, Napoleon, Regina» → səbəb məcburi ✓ · gələcək tarix blok ✓ · audit ✓. **QS-060:** 12.09 satışı (GS-034) yeni sezona düşdü → «QA-S Regina — satış yığımı üstələyir».
- **Dövr kilidi:** QA-SEZON 31.08 (yalnız bu bağ, QA-SEZON-2 / f1 boş ✓) · açıq işlər amberi «23 qiymətsiz partiya» — yalançı (QS-061) · kilidli dövrə yazı: satış 15.08 · məsrəf 10.08 · iş 10.08 · alış 10.08 — 4/4 blok + izah ✓ · kilidli qeydin (MS-085, 02.04) ləğvi blok ✓ · 02.09 satışı açıq ✓ · geri çəkmə «ab» blok → səbəbli açıldı ✓ (audit «31.08.2026 → — · səbəb»). Kilid sonda AÇIQDIR (M7/M8 sonrakı yazılar üçün).
- **Yaranan ID-lər:** MS-110 `fx1792596700829` · proqnoz `userForecast[u1792579484103]` · Gilas sezon arxivi (01.01–31.08) · kilid qeydi (açılıb).
- **Mobil 390px:** Maya 1 753 · Sezonlar 906 · CSV drawer 923 — daşma 0, <44px 0 ✓.
- **Ölçü:** `agriUserData.v1` 535 453 bayt · localStorage 564 370 · audit 1 787 ✓ · DOM Maya **1 714** (QS-062) · Əkmələr 990 · rv 23 ms · JS-ERR 0. Kod dəyişməyib.
- **NÖVBƏTİ: M7 Rol turu** (Mühasib, Aqronom, Operator, Baxış — pul maskası, yazma hüquqları).

## M5 — Satış ✓ (21.10·22, JS-skript, QA-SEZON)
Harness-ə əlavə: `QA.sale(f,{dry})` (giForm → bayraqlar / `drawerSave`) · `QA.payIn(party,məbləğ,{recId,recNo,max,minDate,date,odeyen})` · `QA.shipClose(id)` · `QA.kassa()` · `QA.nisye()`.
- **Daxili nağd:** GS-032 Golden 1 000 × «1,2» (vergül ✓ → 1,2) = 1 200 · Bazar → kassa 2 810 → 4 010 ✓ · bloklar: qəbul edən boş · qiymət 0 · qiymət «-2» ✓.
- **Nisyə:** GS-033 Fuji 1 500 × 1 · Market MMC · son tarix 15.11 → kassa dəyişmir ✓ · son tarixsiz / keçmiş son tarix blok ✓.
- **Beh:** GS-031 Konfrans 2 000 × 1,5 = 3 000 · Topdan Bakı · beh 500 → ÖD-071 (hədəfli, «Beh — satış avansı») kassa 2 310 → 2 810, nisyə qalıq 2 500 ✓ · beh 3 000 ≥ satış blok ✓.
- **İxrac + tara:** GS-034 QA-S Regina 2 000 × 4 = 8 000 · Rusiya Export · Rusiya/Moskva · plastik 100 (qayıdır) + karton 200 (qayıtmır) → tara 400→300 / 1 000→800 ✓ · avto **MS-109** Qablaşdırma 160 ₼ retro (kassa hərəkətsiz, gsLinks ✓) · təyinatsız blok ✓ · tara 500 > 400 blok ✓.
- **PHI/MRL:** GS-035 Golden 500 × 2 ixrac BƏƏ · Dubay → «İXRAC — PHI POZULMUŞ YIĞIM… MRL» + səbəb məcburi ✓ (səbəb «LAB-…») — lakin siqnal yalançıdır (QS-052 → satışa yayılır).
- **Lotdan FIFO:** GS-036 Golden 2 000 = LT-009 1 500 + anbar 500 («Bölgü» mətni ✓) · Soyuducu Quba · LT-009 qalıq 2 000 → 500 → 1 000 sətri blok ✓ · lot cəmi > miqdar blok + mətn ✓ · eyni lot 2 sətir — səssiz blok (QS-058).
- **Satış > lot/yığım:** GS-037 Golden 5 000 LT-010-dan → yazıldı, formada siqnal YOX, Xəbərdarlıqlarda «Golden — satış yığımı üstələyir» (QS-056) · GS-038 Williams 1 000 > yığım 800 → amber «200 kq ÇOXDUR», yazıldı ✓.
- **Köhnə qeyd:** GS-039 QA-S Kordia 300 × 3 (01.07) → kassa dəyişmir ✓.
- **Ödəniş al:** tarix < borc tarixi blok + mətn ✓ · qəbul edənsiz blok ✓ · ÖD-072 hədəfli GS-034 3 000 → qalıq 5 000 ✓ · ÖD-073 ümumi Market MMC 1 500 → GS-033 bağlandı ✓ · ÖD-074 Topdan Bakı 3 000 > 2 500 → amber «artıq 500 ₼», yazıldı → balans −500 (artıq qəbul) ✓. Kassa **20 110** = 12 610 + 3 000 + 1 500 + 3 000 ✓.
- **Göndərmə bağlanışı:** GS-034 sonlandırıldı → donmuş kart: 2 t · tam maya 4 349,48 · net +3 650,52 · marja 45,6% ✓. Göndərmələr: 8 açıq «N gündür açıqdır · hədd 30» ✓, Xəbərdarlıqlarda «7 göndərmə həddi keçib» + «Rusiya Export — tara 39 gündür kənarda» ✓.
- **Gecikmiş alacaq:** əvvəl bloklanırdı (QS-057) → ☑ 21.10·23 fix: GS-040 `fg1792596357681` Kordia 200 × 3 nisyə 10.07 → 10.08 + səbəb → İdarə paneli «Gecikmiş alacaq — nisyə» ✓. Audit 1 773.
- **Açıq nisyə (sonda):** GS-034 Rusiya 5 000 · GS-035 Dubay 1 000 (15.11/01.12).
- **Yaranan ID-lər:** GS-031…039 (`fg1792595856637` · `…876617` · `…877559` · `…907153` · `…925322` · `…928176` · `…929813` · `…930766` · `…957719`) · MS-109 `fxT1792595907153` · ÖD-071…074 · tara qəbzləri (GS-034).
- **Mobil 390px:** Gəlir 828 · Göndərmə 368 · Kassa 519 · Lotlar 350 · satış formu (ixrac+tara+lot) 693 — daşma 0, <44px 0 ✓.
- **Ölçü:** `agriUserData.v1` 531 320 bayt · localStorage 560 237 · audit 1 754 → 1 771 ✓ · DOM Gəlir 834 · Göndərmə 549 · Kassa 850 · Xəbərdarlıqlar 1 286 · rv 28 ms · JS-ERR 0. Kod dəyişməyib (yalnız harness).
- Tapıntılar: QS-056…059 + QS-052 əlavəsi.
- **NÖVBƏTİ: M6 Sezon bağlanışı** (maya ±20%, gözlənilən vs fakt, hesabatlar + CSV, çiləmə jurnalı, dövr kilidi, kilidli dövrə yazı).

## M4 — Yığım ✓ (21.10·20, JS-skript, QA-SEZON)
- **Çox sortlu yığım:** Sİ-089 Alma 1-ci 20.08 Golden 3 000 + Fuji 2 000 = 5 000 kq ✓ (səbəbsiz PHI blok ✓ · boş kq sətri blok ✓ · tapşıran/ödəyən məcburi ✓) · Sİ-090 Armud 1-ci 01.09 Konfrans 4 000 + Williams 800, PHI yox ✓ (Kaptan 10.04+21).
- **PHI:** Sİ-091 Alma 1-ci 20.04 Golden 500 (Kaptan 10.04, PHI 21) → səbəb məcburi ✓ · «Partiya həll edildi»: «abc» blok (≥5) ✓ · səbəbli → `phiDone`, toast «satışda xəbərdarlıq verilməyəcək» ✓. **QS-052:** yığımdan sonra vurulan dərman da PHI verir.
- **Bugünkü yığım** → davamiyyət bloku (0 nəfər gəlib) ✓ (M3.5 qaydası).
- **«Yığım bitdi»:** Golden işarələndi (audit ✓) → Sİ-093 25.08 Golden 4 000 → amber + səbəb məcburi ✓ (QS-055) · norma altı səbəb ✓.
- **QS-053 YÜKSƏK:** ikiqat `confirmFinalize` → 2 haqq qeydi (MS-104/105). Artefaktlar MS-103, MS-105 UI ilə ləğv edildi.
- **Lot:** LT-009 Alma Golden 2 000 + Fuji 1 000, kənar «QA-S Alıcı Soyuducu Quba» ✓ · bloklar: gələcək tarix · dublikat sort · hədd 0 · kənar adsız ✓ · **LT-010 Golden 99 999 kq yazıldı (QS-054)** → bağlama: qalıq 21 608 ₼ avto-ziyan ✓ (R-42) → yenidən açma «ab» blok, səbəbli → açıq, avto-ziyan silindi ✓. LT-010 açıq qalır (M5 sınağı üçün).
- Xəbərdarlıqlar: yığımçı ödənişi gecikib (retro tarixlər) · norma altı ×2 · «Alma 1-ci — PHI pəncərəsi aktivdir» ✓. Mobil 390px: Əkmələr 906 · Sahə işləri 500 · Lot 299/474 — daşma 0, <44px 0 ✓.
- **Ölçü:** `agriUserData.v1` 516 116 bayt · localStorage 545 033 · audit 1 748 · DOM Əkmələr 995 · Maliyyə 464 · rv 41 ms. Kod dəyişməyib.
- ⚠ Uzun skript `eval_js_user_view` zaman aşımına düşəndə FONDA davam edir (Sİ-091 iki dəfə tamamlandı) → uzun skriptlər yalnız `window.__o` + sleep üsulu ilə.
- **NÖVBƏTİ: M5 Satış** (daxili nağd/nisyə/beh, ixrac + tara + MRL/PHI, lotdan FIFO, satış > yığım / > lot (LT-010), ödəniş al hədəfli/FIFO).

## M3 — Mövsüm işləri ✓ (21.10·16–18)
Köməkçi: `QA.op(rows,workers,o)` · `QA.done(id,{confirm*})` · `QA.fw(id)` (harness-ə əlavə edildi). ⚠ Harness təkrar yükləndikdə `await QA.go()` mütləq — `activeFarm` 'f1'-ə düşür, QA-S iş növləri/material kateqoriyaları görünmür. Uzun skript: `window.__d` + sleep (tab gizli → rAF yoxdur).
- **3.1 İş × ödəniş rejimi ✓:** Sİ-075 Budama günəmuzd 6×35 = 210 ₼ verildi ✓ · Sİ-076/077 Dərmanlama 2 kvartal qrup, aylıq (Əli+Vəli), MTZ-1 + Kamran → sürücü borcu 40 ₼ ✓ · Kaptan 20 → 16,5, Koraqen 5 → 4,5 ✓ · Sİ-078 Ot biçini işə görə briqada · Sİ-079 Budama işə görə hər işçiyə (Akif 5 000 + Bəhruz 7 000 ağac × 0,3 = 3 600 ₼ veriləcək) ✓ · Sİ-080 Gübrələmə kişi 3×28,5 + qadın 2×22 · Sİ-081 Scouting (müşahidə) ✓ · Sİ-082/084 norma altı → səbəb məcburi ✓ · Sİ-083 Suvarma göl + saat məcburi ✓ · Sİ-084 materialsız → səbəb məcburi ✓.
- **Bloklar PASS:** materialsız dərmanlama · tövsiyəsiz dərmanlama səbəbi · sərf > anbar · doza −96% səbəbi · norma altı səbəbi · suvarma saatı · Scouting işə görə ödənilmir.
- **Tapıntılar:** QS-037 (Sİ-078: 2 ₼ «cərgə» düşünülüb, defolt vahid «ağac» → 7 600 × 2 = **15 200 ₼ kassadan verildi**, xəbərdarlıq yoxdur) · QS-038 (Suvarma m³ 0 qəbul olunur — Göllər spesifikasiyasına sual).
- Xəbərdarlıqlar: 38 siqnal — norma altı ×2, doza kənarı, sürücü/briqada borcu, icarə ✓; 15 200 ₼ üçün siqnal yoxdur.
- **3.2 ✓:** əkmə silmə bloku — Golden (Alma 1-ci, Sİ-075/076 var) silinmir, izahlı toast ✓ · işsiz əkmə (Alma 4-cü Fuji 1–5) silindi ✓ · iş ləğvi Sİ-085: səbəb «ab» → qalır, səbəbli → «ləğv» ✓.
- **3.3 Aqronom ✓ (21.10·17):** AQ-007…010 (`agAddForm` → `rv.agAddSave`). Bloklar: preparatsız · dublikat preparat · kvartalsız ✓. AQ-007 son tarix 15.10 → «Gecikib 6 gün», agLateN 1 ✓ → `toWork` (Dərmanlama, plan mətni, agId) → Sİ-086 → «iş qeydində» → tamamla (Koraqen 0,2 L / 1000 L = 20 ml/100L) → **avto «icra olunub»**, gecikmə siqnalı 0 ✓ · doza 50 ml/100L → səbəb məcburi ✓ · «Təkrar lazımdır» → forma prefill, × → heç nə yazılmır ✓ · «Təsirli oldu» ✓. AQ-008 sort QA-S Regina ✓ · AQ-010 yeni hədəf siyahıya + «Görülüb» qeydlə ✓.
- **3.4 Fertiqasiya ✓:** AQ-009 → Suvarma + fert → Sİ-087 · saatsız blok ✓ · NPK 50 kq / 4,7 ha = −96% → səbəb məcburi ✓ · su: Göl Şimal 6 saat 120 m³ (sayğac) ✓ · NPK 950 → 900 ✓.
- **3.5 Davamiyyət ✓:** gələcək / −5 gün blok ✓ · bu gün 2 adbaad + Dəvəçi 4K+2Q ✓ · retro −2 (Sahib → avto-təsdiq) + düzəliş audit ✓ · iş: 8 > 6 blok ✓ · gəlməyən aylıq işçi blok ✓.
- **3.6 REI ✓:** plan 25.10 → amber «02.11-dən təhlükəsizdir» ✓ · 03.11 yox ✓ · Sİ-088 tamamlama səbəb məcburi ✓ (toast mətni səhv — QS-039).
- Tapıntılar: QS-039…043. Kod dəyişməyib.
- **3.7 Suvarma modulu ✓:** qrafik blokları (kvartalsız · every 0 · saatsız · bitmə<başlama) ✓ · P1 Alma 3-cü 3 gündən bir 4,5 saat 15.10→15.11 · P2 Gilas 2-ci 7 gündən bir · «İşi yaz» prefill → gələcək / 0 saat blok ✓ · L1 4,5 saat Göl Şimal → P1 «Bu gün suvarılıb» ✓ · eyni gün təkrar → amber «saat iki dəfə sayılacaq» ✓ · ləğv «ab» yox, səbəbli ✓ (xətli, cəmə düşmür) · sonlandırma səbəbli ✓ → Təkrarla (start bu gün) → P3 ✓ · Sil → archived, jurnal qalır ✓ · Göl Şimal 16,5 saat = Sİ-087 6 + L1 4,5 + Sİ-083 6 ✓ (ləğv 2 saat daxil deyil). QS-044.
- **3.8 Maaş / avans / işdən çıxma / tabel ✓:** Sentyabr: hamısı ödənildi 7 580,50 > kassa 6 705,50 → blok + izah ✓ · MS-090 Əli tam · MS-091 Vəli qismən 500 (qalıq 450) · MS-092 Nərgiz veriləcək · MS-093 Rəşad (900 > 850 → «maksimum 850») → kassa 6 705,50 − 2 150 = **4 555,50** ✓ · MS-092 «ödəniş gecikib 16 gün» (payday 5) ✓ · Nərgizə Ödə 900 (700 borc + 200 avans) → balans +200 · Oktyabr Nərgiz: avans 200 çıxılır → kassadan 500, MS-094 «ödənilib», balans 0 ✓ (kassa 3 155,50) · Aynur leftOn «30.09» blok, 2026-09-30 ✓ → sentyabr siyahıda, oktyabr YOX, davamiyyət siyahısında yox ✓ · tabel: «gəlib, iş faktında yoxdur», «3 nəfər işsiz» ✓. QS-045.
- **3.9 Alış ✓ (21.10·18):** MA-022 nağd Koraqen 2×45 → kassa 3 155,50 → 3 065,50 ✓ · MA-023 nisyə NPK 500×«1,2» (vergül ✓) → kassa dəyişmir, Aqrokimya verəcək 2 360 ✓ · nağd 5 000 > kassa → inline blok «bundan artıq nağd/köçürmə alış olmaz» ✓ · say 0 blok ✓.
- **3.10 Transfer ✓:** TR-004 NPK 100 kq QA-SEZON → QA-SEZON-2 (FIFO MA-017 @1,20) → 1 400 → 1 300 / 0 → 100 ✓ · borc 120 ₼ bağlararası, kassaya düşmür ✓ · 99 999 → `mtQtyBad` ✓ · istəyən/verən məcburi (kod).
- **3.11 Material silmə ✓:** qalıqlı (Bel 10, Ting M9 80) → «Sil» qeyri-aktiv + izah ✓ · qalıqsız «QA-S Sil sınağı» → silindi, audit surəti ✓. QS-046.
- **3.12 Yanacaq ✓:** çən «QA-S Əsas çən» 2 000/200 L · alış nağd 300×«1,8» → kassa −540 ✓ · nağd 3 600 > kassa blok ✓ · nisyə 200 + 1 800 → **2 300 L > tutum, siqnal yox (QS-047)** · verilmə 99 999 blok ✓ · MTZ-1 120 L + Sİ-076 → kvartal Alma 1-ci, sürücü Kamran avto ✓ · kənar adsız blok, «QA-S Qonşu Fermer» 30 L ✓ · sayım 2 140 (−10) səbəbsiz yazıldı (QS-050) · FIFO dəyər 3 862 ₼ əl hesabı ilə ✓ · siqnal «MTZ-1 sərf 40 L/saat > norma 5» ✓.
- **3.13 Texnika baxımı ✓:** sayğac 0 / qeyd «ab» / növbəti ≤ 3 203 → blok ✓ · düzgün (növbəti 3 453) ✓ · gələcək tarix qəbul (QS-048) · növbəti boş → hədəf silindi (**QS-049**; MTZ-1 indi «Təyin olunmayıb»).
- **3.14 Məsrəf ✓:** MS-098 ümumi 200 nağd → kassa 2 325,50 ✓ · MS-099 bölgü veriləcək Alma 1-ci 300 (Golden 1–45) + Gilas 1-ci 200 → Texnika Servis verəcək 9 000 ✓ · sort×cərgə uyğunsuz (Golden 50–60) blok + izah ✓ · cərgə 1–999 blok ✓ · nağd 9 999 blok ✓.
- **3.15 Kassa sayımı ✓:** uyğun «2325,5» ✓ · əskik səbəbsiz / «abc» blok ✓ · mənfi blok ✓ · KS-021 −25,50 · KS-022 +10 → kassa **2 310** ✓, audit «sistem → sayılan · səbəb» ✓.
- **3.16 Ziyan + 14 gün ✓:** təsvir «ab» blok ✓ · Koraqen 0,5 L → anbar 6,3 → 5,8, FIFO dəyər 47,50 ✓ · 999 blok ✓ · Texnika maşınsız blok ✓ · Alma 1-ci dolu 1 200 → «son 14 gün» Sİ-088 Budama + Sİ-086 Dərmanlama, məsul + briqada ✓ · silmə səbəbsiz (QS-051).
- Scouting (Sİ-081) və ləğvlər (3.2) əvvəl ✓. Mobil (390px, JS): Materiallar 954 · Texnika 435 · Maliyyə 394 — daşma 0, <44px 0 ✓.
- **Ölçü (M3 sonu):** `agriUserData.v1` 503 206 bayt · localStorage 943 916 → **532 123** (21.10·19: `__qaBak1021` sahib konsoldan sildi) · audit 1 728 · DOM Materiallar 965 · Texnika 446 · rv 27 ms. Kod dəyişməyib.
- **M3 ✓ (21.10·18). NÖVBƏTİ: M4 Yığım** (çox sortlu yığım, PHI pozulmuş + «həll edildi», «yığım bitdi», lotlar, zay).
- (köhnə siyahı) Suvarma qrafiki/jurnal/ləğv/Təkrarla/Sil · davamiyyət/tabel/maaş/avans/işdən çıxma · alış nağd/nisyə, transfer, material silmə bloku · yanacaq · texnika baxımı · Məsrəf (kvartal bölgüsü, sort/cərgə) · kassa sayımı · ziyan + 14 gün.

## M2 — Əkin ✓ (21.10·15, JS-skript, QA-SEZON)
- **Retro əkmə (12):** Alma 1-ci Golden 1–45 / Fuji 46–90 (2019) · Armud 1-ci Konfrans 1–60 / Williams 61–70 (2018) · Alma 2-ci Gala 1–80 · Gilas 1-ci Regina 1–50 / Kordia 51–80 · Şaftalı 1-ci Redhaven · Albalı 1-ci Şpanka · Qoz-fındıq 1-ci Ata-baba (2017) · Gilas 2-ci Napoleon · Armud 2-ci Nar armudu (12 000 ağac).
- **Yeni əkin (ting anbardan):** Alma 3-cü `u1792579666065` Ağ Sinap cərgə 1–12 = 1 920 ağac → ting 2 000 → **80** ✓ (audit «anbardan 1 920 ting»). Çatmazlıq 1–100 → «Çatmır — 14 000 ting əskik», saxlanmır ✓.
- **Konflikt:** eyni sort eyni cərgə → blok + «onsuz da» ✓ · başqa sort sayısız → blok + «ağac sayını yazın!» ✓ · Gala 1–2 × 5 tozlandırıcı → yazıldı ✓ · tutumdan artıq → amber «Bloklanmır» ✓ · gələcək tarix → toast blok ✓. QS-036.
- **İtki:** Golden −25 (cərgə 3) · Konfrans −40 (cərgə 5) ✓ · 999 999 → blok ✓ · **ləğv** Golden −25 → canlı 6 725 → 6 750 ✓ (səbəb «ab» qəbul olunmadı ✓).
- **Köçürmə:** Fuji 10 ağac Alma 1-ci → Alma 3-cü cərgə 13–14 → yeni əkmə `[13,13,10]` (tutuma görə hamısı 13-cü cərgədə — dizayna uyğun), mənbə 5 850 → 5 840 ✓, «ziyan deyil, maya köçmür» ✓.
- **Kvartal:** Alma 11-ci (boş) → tam silindi · Albalı 1-ci (əkməli) → arxiv, səbəb məcburi ✓ · arxiv köçürmə hədəfində (37 seçim) və əkmə formasında görünmür ✓. QS-035.
- **Ölçü:** `agriUserData.v1` 456 375 bayt · audit 1 645 · əkmə 28 · 39 kvartal (+1 arxiv) · DOM Bağlar & Torpaq 1 584 (QS-034 qalır) · Əkmələr 990 · renderVals 82 ms (M1 sonu 38).
- ☑ Köhnə snapshot açarı `__qaBak1021` (411 782 bayt) 21.10·19-da silindi (sahib qərarı, konsoldan).
- ⚠ Preview tabı gizli olanda `requestAnimationFrame` dayanır → `QA.m(views)` asılır; fonda `window.__r` + setTimeout ilə ölçülür.
- **Növbəti: M3.** Əkmə silmə bloku (`_ekDelWorks`) M3 iş qeydlərindən sonra.

## M1 — Qurulum
### M1.1 Bağlar ✓
- Bağ limiti 4/4 idi → UI «Lisenziya» açarı: `AGRI-QASZ-6` (4→6), `AGRI-QAS2-7` (6→7), audit «lisenziya yeniləndi». ⚠ Sahib sonra azaltmaq istəsə: yeni açar `AGRI-XXXX-N` (N ≥ aktiv bağ sayı).
- Yaradıldı: **QA-SEZON** `uf1792578915586` · **QA-SEZON-2** `uf1792578918311` (bölgə «QA-S Quba»).
- Səhvən (dublikat sınağı, QS-001): «qa-bağ» `uf1792578860352` — silmə siyahısına.
- PASS: boş ad → düymə qeyri-aktiv.
### M1.3a Məhsullar/sortlar (QA-SEZON) ✓
- Məhsul: Gilas, Albalı, Qoz-fındıq (yeni, `farm: uf1792578915586`); Armud/Şaftalı əlavə olunmur (QS-002), sortları isə mövcuddur.
- Sort (11): QA-S Ağ Sinap (Alma) · QA-S Nar armudu (Armud) · QA-S Napoleon/Regina/Kordia/Sweetheart (Gilas) · QA-S Şpanka/Lyubskaya (Albalı) · QA-S Ata-baba/Bolu (Qoz-fındıq). Mövcud: Alma 4 + Ağ Sinap = 5 · Armud Konfrans/Williams + 1 = 3 · Şaftalı 3.
- PASS dublikat: «alma», «QOZ-FINDIQ», «qa-s ata-baba» bloklandı. QS-005: başqa məhsulda eyni sort adı da bloklanır.
- Audit: 1 413 → 1 429 (artır ✓). DOM Reyestr ~880.
### M1.3b Əməliyyatlar / vahidlər / günəmuzd ✓
- İş növü: QA-S Seyrəltmə (cərgə, norma 8) · QA-S Torpaq yumşaltma (ha, «1,5») · QA-S Qış çiləməsi (dərman-gübrə, material tələb olunur; norma «-5» atıldı). Normalar: Budama 6 · Dərmanlama 25 · Ot biçini 15 · Məhsul yığımı 600 · Parsinka 150 (QA-SEZON). Dublikat «qa-s seyrəltmə» blok ✓.
- Vahid: QA-S Ağac (ağ) · QA-S Yeşik (yşk) — ⚠ qlobal (QS-008). «KİLOQRAM» blok ✓.
- Günəmuzd (7): QA-S Dəvəçi 25/20 · Xaçmaz 28,5/22 · Quba kəndi 30/25 · Qusar 25 · Yığımçılar 30/30 · Budamaçılar 35 · «QA-S Mənfi» («-10»→10, test qeydi). Dublikat blok ✓.
### M1.4 Tərəflər / işçilər / texnika ✓
- Aylıq (10): QA-S Əli Həsənov 800 · Vəli Quliyev 950 (briqadir) · Nərgiz Əliyeva 700 · Rəşad Məmmədov 850 · Leyla Hüseynova 750 · Samir Babayev 780,50 · Tural Kərimov 600 · Aynur Qasımova 550 · Elvin Rzayev 800 · Günel Abbasova 800. Sürücü: QA-S Kamran Sürücüyev 40 ₼/gün · QA-S Fərid Saatçı 2,5 ₼/m-saat. PASS: dublikat «qa-s əli HƏSƏNOV» blok, ödəniş günü «1-9» blok.
- Alıcı (8): QA-S Alıcı Bazar / Market MMC / Soyuducu Quba / Topdan Bakı / Kənd Dükanı (daxili) · Rusiya Export / Dubay Fresh / Gürcüstan Agro (ixrac). Təchizatçı (5): Aqrokimya MMC · Ting Fidanlığı · Tara Zavodu · Yanacaq Stansiyası · Texnika Servis. Torpaq sahibi (3): Kamal Əliyev · Bələdiyyə · Səbinə Quliyeva. PASS: dublikat alıcı blok; təchizatçı adı torpaq sahibi kimi blok (izahlı).
- Texnika (6): özügedən QA-S Traktor MTZ-1 `mx1792579332356` · MTZ-2 `mx1792579355298` · Yük maşını GAZ `mx1792579360898` · Kombayn `mx1792579362064`; aqreqat QA-S Çiləyici 2000L · QA-S Ot biçən. QS-006 (vergül itir), QS-010.
- Ölçü (M1.4 sonu): localStorage 419 899 bayt (~0,42 MB) · audit 1 483 (artır ✓) · DOM Texnika 367 · JS-ERR 0.

### M1.4b Göllər ✓
- QA-S Göl Şimal `gol1792579444168` 12 000 m³ (kanal) · QA-S Göl Cənub `gol1792579445248` «8 500,5» → 8500,5 ✓ (quyu) · QA-S Göl Kiçik `gol1792579446348` 3 000 (yağış).
### M1.2 Kvartallar — PILLƏ 10 ✓
- u1792579484103 Alma 1-ci · 90 cərgə (60×150 + 30×120) · Mülkiyyət · 6 material sətri «sahədə işlək»
- u1792579602340 Armud 1-ci · 70 · Mülkiyyət
- u1792579639442 Alma 2-ci · 80 · İcarə — Kamal Əliyev
- u1792579647183 Gilas 1-ci · 80 (60×100 + 20×80) · İcarə — Bələdiyyə
- u1792579651310 Şaftalı 1-ci · 90 · Mülkiyyət
- u1792579655512 Albalı 1-ci · 65 · Mülkiyyət (Kanal)
- u1792579662336 Qoz-fındıq 1-ci · 60 · İcarə (pai) — Səbinə Quliyeva (Su çəni)
- u1792579666065 Alma 3-cü · 100 · Mülkiyyət
- u1792579670558 Gilas 2-ci · 75 · Mülkiyyət
- u1792579677888 Armud 2-ci · 120 · İcarə — Kamal Əliyev
- PASS: nömrə meyvə qrupu daxilində avto · «Materialsız keç» · cərgə qrupları · göl seçimi. Tapıntı: QS-006, QS-011…014.
- **Ölçü (pillə 10):** localStorage 428 875 bayt · audit 1 496 · DOM kvartal səhifəsi 1 432 (120 cərgə) · Bağlar & Torpaq açılışı ~550 ms · kvartal yaratma ~4 s · JS-ERR 0.
- Tozlandırıcı və sort×cərgə əkmə ilə yazılır → M2.

### M1.2b İcarə şərtləri (kvartal Redaktə → addım 1) ✓
- Alma 2-ci `u1792579639442`: 120,5 ₼/ha · müqavilə 4,9 ha · Rüblük · 01.03.2021→15.12.2026 → «illik ≈ 590 ₼» ✓ (120,5×4,9) · amber «müqavilə 4,9 ≠ sistem 4,70 ha» ✓ · «55 günə bitir» ✓.
- Gilas 1-ci `u1792579647183`: 95 · ha boş → sistem 6,08 → ≈578 ₼ ✓ · İllik · 2020→2030.
- Qoz-fındıq 1-ci `u1792579662336` (pai): 80 · 10,8 ha · Rüblük · 10.01.2022→30.09.2026 → qırmızı «vaxtı keçib» ✓.
- Armud 2-ci `u1792579677888`: 110 · 5 ha · İllik · 2019→2029 · amber yoxdur ✓ (5,0 = sistem).
- PASS: başlama > bitmə → «Başlama tarixi bitmə tarixindən sonra ola bilməz», addım 1 keçilmir ✓ · Xəbərdarlıqlar: 2 icarə xəbərdarlığı (qırmızı + amber) ✓.
- Tapıntı: «120,5» / «4,9» vergüllə itir (QS-006-ya əlavə) · QS-012 bağlandı (sahələr addım 1-dədir) · QS-016, QS-017.
- ⚠ Avtomatlaşdırma səhvi: Alma 2-ci 5 dəfə saxlanıldı (bir dəfə Qoz-fındıq dəyərləri ilə) → UI ilə düzgün dəyərlərə qaytarıldı; audit-də 5 «kiçik düzəliş» sətri.
### M1.5 Maliyyə kateqoriyaları ✓
- Yaradıldı (QA-SEZON): QA-S İcarə haqqı (Xərc) · QA-S Subsidiya (Gəlir) · QA-S Sığorta (Xərc) · QA-S Hasar (Sərmayə) · **«Əmək» (Gəlir)** — dublikat sınağı, prefikssiz → silmə siyahısına (QS-018).
- PASS: «əmək» (Xərc), «QA-S İCARƏ HAQQI» bloklandı. Boş ad → səssiz (QS-019).
### M1.6 Kassa icazələri ✓
- QA-S Vəli Quliyev: verir + qəbul edir (QA-SEZON) · QA-S Nərgiz Əliyeva: qəbul edir (verir aç→bağla sınağı, audit 2 sətir ✓) · QA-S Mühasib Aysel: verir + qəbul edir.
- PASS: modalda yalnız işçinin bağı görünür; işçi üçün «bağlararası köçürmədə seçilmir» izahı ✓; audit hər açar üçün ✓.
### M1.7 İstifadəçilər / rollar ✓
- İstifadəçi (scope QA-SEZON): QA-S Mühasib Aysel `qa-muhasib@qa.az` · QA-S Aqronom Orxan `qa-aqronom@qa.az` · QA-S Operator Vüsal `qa-operator@qa.az` · QA-S Baxış Nigar `qa-baxis@qa.az`.
- Rol: **QA-S Baxış** (12 modul «Baxır») — defolt «Baxış» rolu yoxdur.
- PASS: e-poçt «abc» blok ✓ · «SAHIB@agroshefa.az» dublikat blok ✓ · «qa-s aqronom orxan» ad dublikatı blok ✓ · rol «mühasib» dublikat blok ✓ · boş ad səssiz (QS-019).
- Tapıntı: QS-020…022.
- **Ölçü:** localStorage cəmi 431 350 bayt (~0,43 MB) · audit 1 497 → 1 534 (artır ✓) · DOM: Xəbərdarlıqlar 514, İşçilər 554, Bağlar & Torpaq 784.

### M1.8 İlkin sərmayə + kassa ✓
- **Köhnə qeyd:** Sərmayə → «İlkin sərmayə» Dəyiş → 250 000 ₼ (audit «0 ₼ → 250 000 ₼», kassaya toxunmur ✓). «-5000» səssiz atıldı.
- **KS-019** Mədaxil (digər) 60 000 ₼ · 01.03.2026 · qəbul edən QA-S Vəli Quliyev · «QA-S Sahibin nağd qoyuluşu».
- **SR-007** Quyu / su infrastrukturu 18 500 ₼ · 05.03.2026 · QA-S Təchizatçı Texnika Servis · veriləcək. PASS: qalıq 0 ikən «Ödənildi» → «nağd ödəniş BLOKLANIB» ✓ (sərt blok, mənfi qalıq).
- **SR-008** Torpaq işləri 25 000 ₼ · 10.03.2026 · obyekt «Alma bağı — bütün kvartallar (3)» · ödənildi · amber «keçmiş tarixə (225 gün)» ✓.
- **ÖD-066** SR-007-yə hədəfli qismən ödəniş 10 000 ₼ · 15.04.2026 → status «qismən qalıq 8 500 ₼» ✓.
- Tutuşdurma: kassa 60 000 − 25 000 − 10 000 = **25 000 ₼** ✓ · «Verəcək — kənar» 8 500 ₼ ✓ · «Qeyd olunan sərmayə» 43 500 ₼ ✓.
- Tapıntı: QS-023…026. Vergül «18500,50» məbləğdə də itir (QS-006).
- **Ölçü:** localStorage cəmi 440 187 bayt · audit 1 539 · DOM Kassa 455.

### M1.9 İlkin anbar ✓ (21.10·6)
- **Reyestr → Materiallar (QA-SEZON): 32 QA-S material** + 1 sınaq («QA-S Sınaq vergül» → silmə siyahısına).
  - Dərman (PHI/REI əl·maşın/suvarma/doza): Mis kuporosu 21 gün · Bordo 14 · Skor 250 EC 7 · Koraqen 14 · Aktara 14 · Kalipso 30 · Hores 21 · Delan 28 · Mineral yağ 0 (QS-031) · Raundap 60 · Bor 7.
  - Gübrə (doza kq/ha): Karbamid · Ammofos · Kalium sulfat · NPK 20-20-20 · Kalsium nitrat · Peyin.
  - Ting (5): Gilas Regina/Kordia · Alma Ağ Sinap · Albalı Şpanka · Qoz-fındıq Ata-baba.
  - İnventar (11): Parsinka beton/metal · Məftil 2,2 mm · Bağlama ipi · Damcı borusu · Plastik yeşik (QA-S Yeşik) · Karton qutu · Taxta yeşik · Dolu toru · Budama qayçısı.
- PASS: dublikat «qa-s MİS KUPOROSU» → «artıq var — mövcud material seçildi» ✓ · vergül «1,5» / «2,5» bu formada düzgün (QS-006 burada yoxdur) ✓ · audit hər material üçün ✓.
- **Alış: 55 partiya** (MA-013…): 27 Köhnə qeyd (01.2026) · 23 Nisyə (Aqrokimya / Ting Fidanlığı / Texnika Servis / Tara Zavodu, 02–07.2026) · 5 Nağd (ödəyən QA-S Vəli Quliyev). FIFO üçün 2–3 partiya fərqli qiymətlə: məs. Mis kuporosu 100@8 (köhnə) · 50@9,5 (10.04 nisyə) · 30@10 (20.05 nağd). Ting/parsinka/məftil/damcı/dolu toru — Tip Sərmayə.
- Tutuşdurma: Anbar dəyəri **46 528 ₼** = İnventar 21 340 + Gübrə-dərman 16 913 + Ting 8 275 ✓ (əl hesabı İnventar ilə üst-üstə ✓) · kassa 25 000 − 1 040 nağd = **23 960 ₼** ✓ · Verəcək — kənar 8 500 + 22 172 nisyə = **30 672 ₼** ✓ · kateqoriya sayları 20 + 34 + 7 = 61 = 55 anbarda + 6 sahədə ✓.
- QS-023 təsdiq: Alış → «Ödəyən» siyahısında QA-S Mühasib Aysel yoxdur.
- Tapıntı: QS-027…032.
- **Ölçü:** `agriUserData.v1` 450 920 bayt · localStorage cəmi 479 837 (~0,48 MB) · audit 1 540 → 1 628 · DOM Anbar 1 254 (55 partiya — limitə yaxın, pillə 25/40-da yenidən) · Kassa 512 · JS-ERR 0.
- Mobil tur: M1 sonunda (QALIR siyahısı).

### QALIR (M1)
- **⚠ 21.10·7 İNSİDENT: M1.9 datası yaddaşdan itib** (köhnə tab yazısı, [[log]] 21.10·7). M1.9 yenidən icra olunmalıdır; yuxarıdakı M1.9 rəqəmləri hazırda yaddaşda YOXDUR.
- **M1.9 təkrarı — HAZIR PLAN (yeni sessiya, JS-skript):** başlanğıc: `agriUserData.v1` 411 654 bayt · audit 1 542 · userMaterials 51 · userRegMats 13 · rol Sahib.
  - Logic instansı: DOM fiber → `stateNode.logic` (persistUser olan). `Daxil ol` klik → `I.setState({activeFarm:'uf1792578915586', view:'materiallar'})`.
  - Material: `I.setState({catAdd:{kind:'material', f:{name,unit(ədəd/metr/kq/litr/dəst),cat('Gübrə-dərman'|'Ting'|'İnventar'),crop,phi,reiH,reiM,minQ,dozaN,dozaU}}})` → `I.renderVals().caSave()`.
  - Alış: `I.setState({drawer:'materiallar', matForm:{material,qty,price,pay('Nağd'|'Köçürmə'|'Nisyə'|'Köhnə qeyd'),type('Sərmayə'|'Məsrəf'),party,tapsiran,odeyen,date,state:'anbarda'}})` → `renderVals().drawerSave()` (400 ms kilid — addımlar arası ≥450 ms). Toast: `_fireToast` patch ilə topla.
  - Təchizatçılar: «QA-S Təchizatçı Aqrokimya MMC / Ting Fidanlığı / Tara Zavodu / Texnika Servis / Yanacaq Stansiyası»; ödəyən QA-S Vəli Quliyev.
  - Həcm: 15 material · 25 partiya (8 Köhnə qeyd 6 950 ₼ · 12 Nisyə 8 235 ₼ · 5 Nağd 1 102 ₼) → gözlənilən: anbar +16 287 ₼ · kassa 25 000 → 23 898 · verəcək +8 235.
- **Koddan təsdiq (21.10·7):** QS-027 [Əminəm] — `matIsMove=false` («Köhnə qeyd») → `buy:null` (sətir 13600/13889). QS-031 «-3→3» [Əminəm] — xana `on()` rəqəm olmayanları atır (16025); PHI 0 → `phi:undefined` (16137). QS-029: overdraft yoxlaması CARİ qalığa baxır, tarixə yox (13602).
- **Yeni sessiyanın 1-ci addımı (hibrid qayda, CLAUDE.md 21.10):** M1.9 formalarına skrinşotlu real klik gedişi — Reyestr → Yeni material (dərman) · Alış: Köhnə qeyd / Nisyə / Nağd → `screenshots/qas-m19-*`; QS-027…031 əl ilə təkrar → əminlik yenilənir.
Göllər ✓ · kvartallar pillə 10 ✓ · icarə ✓ · maliyyə kat. ✓ · kassa icazələri ✓ · istifadəçilər/rollar ✓ · ilkin sərmayə ✓ · ilkin anbar ✓ → tara ilkin qalıq ✓ (21.10·9: 4 növ, TA-029…031, 3 blok PASS) → sürücülər texnikaya bağlandı ✓ (21.10·11: Redaktə əlavə edildi, QS-033 bağlandı; MTZ-1/GAZ → Kamran, MTZ-2/Kombayn → Fərid) → pillə 25/40 ✓ (21.10·12: 40 kvartal / 3 250 cərgə; Bağlar & Torpaq DOM 1 624 — QS-034, sahib: M2-dən sonra ölç) → **mobil tur ✓** (21.10·13: 12 modul, hədəf <44px 0, İdarə paneli daşması düzəldi) → **NÖVBƏTİ: M2**. Logic instansı skriptdə: DOM fiber → `stateNode.logic`; login ekranında əvvəl «Daxil ol» kliki. Kvartal skripti: `setState({drawer:'kvartal',kvWizStep:1,kvForm:{..._kvFormDefault(),farm,product,groups,irrigation,tenure,startPoint}})` → `renderVals().kvMatSkip()` → `kvWizStep:4` → `renderVals().drawerSave()` (~2,5 s/kvartal; eval başına ≤4).
