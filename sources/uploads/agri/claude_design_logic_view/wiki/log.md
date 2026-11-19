---
type: log
updated: 2026-10-21
tags: [log]
---
# Build log

## [2026-11-03 · 1] docs | Task 22 zay — sual sənədi (Word)
- `hesabat/Zay məhsul - suallar - 2026-11-03.docx`: 5 bölmə · 13 sual — zayın tərifi, taleyi, qiymət %, normal zay %, ayrılma vaxtı, sort/kvartal izi, ölçü, siniflər · ★ maya A/B/C rəqəmli cədvəllə (tövsiyə B: əlavə məhsul, satışı xərci azaldır) · atılan zay ↔ Ziyan · kim yazır · hesabat istəkləri. Sahib doldurur (lazımsa sahədə).

## [2026-10-30 · 2] rebuild | MOBİL ×4 — 4a + R-07g
- Skelet ×2 2 501 431 bayt · tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · `_deferFP` + `chartCumG` içində ✓ · support.js eyni · bundle telefon + iphone (2,6 MB). Sahib telefona köçürür.
- Wiki: Backlog 30.10 (növbə, Aqronom 2-ci tur, v2 əlavələri: R-07g CSV, 4b kassa xətti, ildə iki əkin) · Decisions 30.10 · Handoff R-07g · log 30.10·1–2.

## [2026-10-30 · 1] feat | Dashboard 4a (12 ay) · R-07g yığımdan sonrakı xərc → gələn sezon
- **4a:** «Gəlir və xərc · 2026» — üst panel ilin əvvəlindən cəm xətləri (gəlir/xərc, «Ay: gəlir xərci keçdi» işarəsi yalnız keçid olanda), alt panel 12 ay xərc sütunu; gələcək aylar boz; cari ay qalın; mobil (M): yalnız ən böyük ayın yazısı. Ox addımı [1,1.5,2,2.5,3,4,5,6,8,10]. Test datası: 0/6k/12k/18k, xalis −8 562,50 ₼, 375px daşma yox. Köhnə 1b mobil sətir görünüşü çıxdı (12 ay sətir kimi uzun idi).
- **R-07g:** `_kvL/_kvPL` logları (tarix, məbləğ, sort, sahə?) · `_fldR` (Qablaşdırma/Logistika/srcFw yığım → saxla) · sort sətrində `def` çıxılır · `_deferFP` → `_gate.carry` → bağlamada `carryOut` · növbəti sezonda `_carryIn` birbaşa xərc · reopen silir. UI: Sezonlar sort xərci «· −X növbəti sezona» / «· +X keçən sezondan»; maya kvartal sətri «Cəm» eyni; bağlama pəncərəsində ✓ sətir.
- **Real dataya təsir (gözlənilən):** Quba · Alma — Golden/Rozblov (bitdi 25.09) 845→430 ₼, hər biri −415 ₼ növbəti sezona; Fuji (bitməyib) 1 141 dəyişmədi; sezon cəmi 2 933 → 2 102 ₼.
- **E2E (JS, istifadəçi preview, snapshot→bərpa 552 328 bayt ✓, qa qeydi 0):** f1k1-ə 30.10 tarixli Əməliyyat 900 + Logistika 600 (sortsuz) → Fuji +500 · Golden/Rozblov +200 və təxirə +300 ✓ (dəqiq) · bağlama pəncərəsi «1 431 ₼ keçəcək» ✓ · bağla → carryOut {f1k1|Golden:715,48, f1k1|Rozblov:715,48} ✓ · yeni sezon Golden/Rozblov 715 ₼ «+715 keçən sezondan» ✓ · yenidən aç → carryOut yox, 3 002 ₼ geri ✓.
- Məhdudiyyət: maya-izahat CSV ötürülən hissəni ayrıca sətir kimi göstərmir (v2 adayı).
- ⏳ MOBİL ×4: kanonik dəyişdi — növbəti batch.

## [2026-10-29 · 6] ui | Dashboard qrafikləri — təklif 1b + 2b (sahib: «1 və 2 xəşuma gəldi, 3 lazƒ±m deyil»)
- Təklif səhifəsi: `hesabat/Qrafik redizayn təklifi - 2026-10-29.dc.html` (diagram-design repo-su müzakirə olundu: birbaşa istifadə olunmur — statik diaqram alətidir; qaydaları götürüldü). 3a/3b rədd.
- **Aylıq gəlir/xərc:** sütun üstündə məbləğ (k-format) · ₼ oxu + 4 şəbəkə xətti («nice» addım) · ayın altında xalis (+ yaşıl / − qırmızı) · başlıqda 6 ayın xalisi · 210→180px. Mobil (`chartMob`): ay = sətir (üfüqi gəlir/xərc zolaqları + xalis), 44px.
- **Yığım faktı:** bir rəng #16a34a · pay % · başlıqda cəm (`seasonYieldTotal`). `_syColors` artıq istifadə olunmur (zərərsiz qalıq).
- QA (JS, istifadəçi preview, data yazısı YOX): masaüstü mətn tərkibi ✓ (0–8k ox, 6 ay, xalis −8 562,50 ₼) · yığım 120 kq, 46/42/4/4/4%, 5 bar eyni rəng ✓ · mobil 375px: 6 sətir × 44px, daşma yox ✓ · DOM 673.
- Qeyd: başlıqdakı xalis = son 6 ay (yuxarıdakı illək kartlardan fərqli ola bilər — etiketdə «son 6 ay»).
- ⏳ MOBİL ×4: kanonik dəyişdi — növbəti batch.

## [2026-10-29 · 5] qa+rebuild | #257 A-rejim rol turu PASS · MOBİL ×4 rebuild
- **#257 (JS-skript, istifadəçi preview):** snapshot sessionStorage `__qa2910U/P` (548 545 / 6 117) → A sessiyası (Nicat, support) → reload: banner ✓, müştəri auditi +1 «dəstək girişi» `who:'Shoomla dəstək (Nicat Həsənov)'`, `rol:'Shoomla dəstək'`, saImp ✓ · Bağlar & Torpaq → Kvartal→Parsel: audit +1 «avto-qeyd: terminology» eyni möhürlə ✓ · «Sessiyanı bitir» → session null, platforma imp_end ✓ · bayt-dəqiq bərpa (eqU/eqP) → reload → 548 545, audit 1 848, terminologiya Kvartal ✓. Snapshot açarları `''` (alət silməyə icazə vermir).
- **MOBİL ×4:** skelet ×2 2 492 845 bayt (tpl 987 728 + logic 1 387 946) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · `_saImpExt` içində ✓ · support.js eyni · bundle ×2 (telefon, iphone) 2,6 MB. **Sahib `agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.**
- Qalan: aqronom 2-ci tur cavabı · donma məlumatı (sahibdən) · real istifadə.

## [2026-10-29 · 4] docs | Aqronom cavabları (1-ci tur, WhatsApp) analizi + 2-ci tur sənədi
- Cavablardan qəbul edilən (aqronom təsdiqi gözlənilir): çən qarışığı bəli · fərqli icra = amber + səbəb · müşahidə həftədə 1–2, foto məcburi · sabit siyahı (16 ad) · mövsüm planı var, plandankənar tövsiyə işarələnir + müəllif məsuliyyəti · telefon + kompüter.
- Cavabsız/natamam: 13 preparat cədvəli (ad·doza·PHI) · 7a–d PHI qaydası · 14a doza % · 3 nəticə qeydi · 6 fazalar · 1b, 4b–c, 9, 10a/d/e, 11, 12 internet. Siyahıda alma qurdu və mənənə yoxdur.
- Sənəd: `hesabat/Aqronoma suallar - 2-ci tur - 2026-10-29.docx` (5 bölmə: təsdiq · ★ 6 sual + 15 sətirlik preparat cədvəli · siyahı/faza yoxlaması · istəyə bağlı · hazırlıq meyarları). Sahib aqronoma göndərir.

## [2026-10-29 · 3] feature | Sessiya uzatma «+15 dəq» (sahib: «uzatma düyməsi olsun»)
- Səbəb: 30 dəq limiti qalır (unudulmuş sessiya riski), amma iş yarımçıq qalmasın. Qayda: hər klik +15 dəq, cəmi başlanğıcdan ən çox **120 dəq**; limitdə amber toast «yeni səbəblə yeni sessiya açın». Hər uzatma platforma auditinə `imp_extend` («+15 dəq · cəmi N dəq»); müştəri auditinə yazılmır.
- Yer: Super Admin sessiya banneri + kanonik faylda narıncı pill (`_saImpExt`, eyni qayda). `imp_expire` detalı «30 dəqiqə doldu» → «vaxt doldu».
- QA (skript, bayt-dəqiq bərpa 4 989 bayt, reload sonrası session yox): düymə 44px ✓ · 1-ci klik +15 dəq, audit +1 imp_extend ✓ · 2-ci klik limitdə +0, audit +0, toast ✓. Kanonik tərəf: parse-assert PASS, canlı klik #257 turu ilə birgə.
- ⏳ MOBİL ×4: kanonik yenidən dəyişdi — növbəti batch.

## [2026-10-29 · 2] build | MOBİL ×4 REBUILD — 28.10·8/·9 yığını
- Kanonikdən: tpl 987 492 (dəyişməyib, köhnə ilə ===) + logic əvəz olundu → `agri-mobil.html` + `safari-src` 2 491 666 bayt ×2 (round-trip tpl/logic PASS) · iphone + telefon bundle 2,6 MB · support.js root ilə eyni · yükləmədə konsol xətası 0.
- Qalan: #257 A-rejim klik turu · donma ölçüsü (sahibdən tab/vaxt məlumatı gözlənilir) · tarif qiymətləri.

## [2026-10-29 · 1] perf+handoff | «tab yenə donur» ölçüsü + sessiya sonu
- Ölçü (sahibin tabında, Super Admin): DOM 446 · 8 s boş dayanmada long task 0, max boşluq 115 ms, mutasiya 0 · kliklər (Müştərilər, Profil, Aktivlik, Audit, axtarış, İcmal) 7–14 ms · localStorage 660 KB · heap 9 MB. → **Super Admin səhifəsi donmur.** Ehtimal mənbə: brauzer tabının özü — redaktor/söhbət paneli (çox uzun sessiya) və ya eyni anda açıq kanonik fayl (2,5 MB). Yeni sessiya bunu yoxlayacaq.
- **NÖVBƏTİ SESSİYA — buradan başla:**
  1. Donma: sahibdən hansı tab (Super Admin / müştəri paneli / redaktorun özü) + nə vaxt (boş / klikdə / sessiyada) — ölç: DOM, long task, `performance.now()` boşluqları. Kanonik faylda sessiyasız `_saIv` 15 s-də heç nə etmir (yoxlanılmalı).
  2. **MOBİL ×4 rebuild** — kanonik 28.10·8 və ·9-da dəyişib (render fix, «bitir HH:MM», bitir → Super Admin-ə qayıdış). Resept: `<x-dc>` arası tpl → `__tplRaw` JSON (\u003c), `text/x-dc` logic əvəz, round-trip assert, 2 skelet + super_inline_html ×2.
  3. A rejimi rol fix (`rol:'Shoomla dəstək'`) təkrar klik turu (#257).
  4. Açıq sahib qərarı: tarif qiymətləri («hələlik qalsın»).

## [2026-10-28 · 9] fix | «Müştəri panelini aç» → «preview token required»
- Səbəb: yeni tab (window.open) preview tokenini (URL query) itirirdi. Fix: keçid EYNİ tabda, cari `location.search` saxlanılır (`agri FMS.dc.html?<token>#saImp=<id>`); düymə adı «Müştəri panelinə keç». Kanonikdə «Sessiyanı bitir» → avtomatik Super Admin-ə qayıdır.
- QA (real klik, bayt-dəqiq bərpa): keçid ✓ token saxlandı ✓ banner «B — səssiz · bitir 16:12» ✓ bitir → Super Admin İcmal, session null ✓.

## [2026-10-28 · 8] perf+ux | Sahib: «bu tab dəhşət donur» + «niyə bağa keçmir»
- **Donma:** Super Admin sessiya taymeri hər saniyə BÜTÜN paneli yenidən çəkirdi; kanonik fayl sessiyada hər 15 s BÜTÜN tətbiqi (forceUpdate). Fix: panel — geri sayım öz-özünə yenilənən kiçik element (`Component.cd()`), səhifə yenidən çəkilmir (yoxlama: 3 s-də main mutasiyası 0, taymer 25:50→25:48 ✓); kanonik — yalnız sessiya vəziyyəti dəyişəndə render, banner «qalan ~N dəq» → «bitir HH:MM».
- **«Bağa keçmir»:** sessiya DEMO müştəridə idi (Zaqatala) — demo müştərinin real paneli yoxdur. Bannerə izah əlavə olundu; keçid yalnız REAL (AgroŞəfa).
- ⏳ MOBİL ×4 rebuild (kanonik dəyişdi) — növbəti batch.

## [2026-10-28 · 7] meta | Wiki tam sinxron (sahib)
- Yeni: [[Super Admin]] modul səhifəsi. Yeniləndi: index (28.10 STATUS + link) · Product Overview · Audit Log · Users and Roles · Glossary (5 termin) · Regression Checklist #255–260 · Roadmap · Decisions 28.10 · Backend Handoff «PLATFORMA» · Backlog.

## [2026-10-28 · 6] feature | SUPER ADMIN M3b — kanonik faylda sessiya inteqrasiyası
- `agri FMS.dc.html`: `_saImp/_saPlat/_saImpRoute/_saImpEnd` + persistUser-də TƏK çağırış (`patch=this._saImpRoute(patch,_st0)` — rol möhüründən əvvəl). Mount: `#saImp=<id>` → sessionStorage `saImpId`, URL təmizlənir; etibarlı sessiyada Sahib kimi açılır; A-da «dəstək girişi» müştəri auditinə. Narıncı çərçivə + aşağıda «Sessiyanı bitir» pill. Sessiya bitəndə/vaxtı dolanda (15 s yoxlama) çıxışa qayıdır.
- A: yeni audit sətirlərinin `who` = «Shoomla dəstək (admin)» + `saImp` id. B: yeni sətirlər müştəri auditindən çıxarılır → `saPlatform.v1` audit `imp_change`. Sessiyasız davranış DƏYİŞMƏYİB (hook null qaytarır).
- Panel: «Müştəri panelini aç» → `agri FMS.dc.html#saImp=<id>` · audit süzgəcinə «Səssiz dəyişikliklər».
- ✅ QA 28.10 (real UI klikləri, snapshot → bayt-dəqiq bərpa ✓): B — avto-giriş ✓, banner ✓, hash təmizləndi ✓, müştəri auditi 1846→1846 ✓, platforma +1 imp_change ✓, «Sessiyanı bitir» → session null + imp_end ✓. A — səbəbsiz başlatma BLOK ✓, giriş sətri «Shoomla dəstək (admin)» +1 ✓, çıxış +1 möhürlü ✓. Tapıntı: A sətirlərində rol «Sahib» qalırdı → `rol:'Shoomla dəstək'` (fix).
- ✅ B data-yazı turu (28.10): Bağlar & Torpaq → terminologiya «Kvartal→Parsel» — data dəyişdi ✓, müştəri auditi 1846→1846 ✓, platforma +1 imp_change («avto-qeyd: terminology») ✓. Bayt-dəqiq bərpa ✓.
- ✅ Backend Handoff: «PLATFORMA / SUPER ADMIN» bölməsi (varlıqlar + P-01…P-10).
- ✅ Dondurma (sahib 28.10: «giriş tam bağlanır, lisenziya lazımdır yazsın»): kanonikdə `_saFrozen()` — login ekranında qırmızı «Hesabınız dondurulub · lisenziya tələb olunur» kartı + səbəb; giriş BLOK + audit «⛔ giriş cəhdi · hesab dondurulub»; açıq sessiya 15 s-də çıxışa; dəstək sessiyası (A/B) keçir. QA: kart ✓ səbəb ✓ blok ✓ audit +1 ✓ bayt-dəqiq bərpa ✓. Tarif qiymətləri — sahib: «hələlik qalsın».
- ✅ **MOBİL ×4 (28.10):** skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 491 433 bayt (tpl 987 492 + logic 1 386 785) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · `_saImpRoute`/`_saFrozen`/`saImpOn` içində ✓ · support.js eyni · bundle ×2 (telefon + iphone, 2,6 MB) · load ERR 0. Sahib `agri-mobil-telefon.html`-i telefona yenidən köçürməlidir. Qeyd: Super Admin ayrı fayldır — mobil paketə girmir (eyni brauzer yaddaşı lazımdır).
- **Super Admin mərhələsi bağlandı.** Açıq: tarif qiymətləri (sahib: «hələlik qalsın»).

## [2026-10-28 · 5] feature | SUPER ADMIN — tam panel (M2–M5 bir paketdə; sahib: «əməlli başlı, funksional»)
- `Super Admin.dc.html` yenidən quruldu: sol menyu (mobil: üfüqi zolaq) · İcmal (7 KPI, «Diqqət tələb edir» xəbərdarlıqları, məhsul sahə barları, məhsul cədvəli) · Müştərilər (axtarış, status/risk çipləri, məhsul süzgəci, 6 sıralama, səhifələnmə 10, CSV) · Profil (7 tab: xülasə, bağlar, istifadəçilər, aktivlik, lisenziya, daxili qeydlər, platforma tarixçəsi) · Lisenziya & tarif (Başlanğıc 49/1 · Standart 119/3 · Pro 249/5, +30 ₼/bağ; R-51 SƏRT BLOK) · Sessiyalar (A/B, 30 dəq taymer, banner) · Super adminlər (əlavə, rol, deaktiv; son Owner + özünü qoruma) · Platforma auditi (süzgəc, «yalnız səssiz», səhifələnmə 25, CSV).
- Yaddaş: YENİ açar `saPlatform.v1` (admins, current, tov, notes, session, audit — prepend). `agriUserData.v1` yalnız oxunur. Real müştərinin limiti read-only (M4: kanonik fayl).
- Rollar: Owner hər şey · Dəstək (profil, giriş, qeyd) · Analitik (yalnız İcmal, adlar maskalı).
- **Açıq:** M3b — kanonik faylda sessiya bannerı + A/B audit yönləndirməsi (persistUser, audit sayı yoxlaması ilə).

## [2026-10-28 · 4] feature | SUPER ADMIN M1 — `Super Admin.dc.html` İcmal (sahib təsdiqi «təsdiq»)
- Yeni fayl (CLAUDE.md istisna 2). İcmal: 6 KPI · məhsul üzrə cədvəl (mobil: kart) · müştəri siyahısı · «DEMO daxil» açarı. Real tenant (AgroŞəfa) `agriUserData.v1`-dən canlı (yalnız oxu, storage hadisəsində yenilənir); 6 demo tenant (7 məhsul) kodda.
- Hesab: sahə = Σ cərgə×uzunluq×cərgə arası (yaddaşdakı kvartallar; koddakı baza kvartallar daxil DEYİL) · əkilmiş = əkmə cərgələri × cərgə payı · yığım = tamamlanmış sortSplit · satış = ləğvsiz gəlir.
- **Növbəti:** M2 — Müştərilər siyahısı (axtarış/süzgəc/səhifələnmə) + Müştəri profili.

## [2026-10-28 · 3] research+plan | SUPER ADMIN — araşdırma + plan qaralaması
- Plan: `hesabat/Super Admin planı - 2026-10-28.md` (P1–P6, M1–M6, v1/v2). Sahib təsdiq formu açıqdır — kod YOX.
- **Növbəti addım:** sahib cavabı → planı yenilə → M1 (demo tenant + İcmal).
- Sahib qərarları: ayrıca fayl · 3 rol · 6 demo müştəri (7 məhsul) · 2 giriş düyməsi: A auditli / B səssiz (müştəri auditinə heç nə, platforma auditinə hamısı, səbəb yox). Plan §6a yeniləndi; yekun «təsdiq» gözlənilir.

## [2026-10-28 · 2] decision | Sahib: SUPER ADMIN paneli — növbəti sessiyanın mövzusu
- Tetik sözü «super admin». Ardıcıllıq: web araşdırma → plan → sahib təsdiqi → kod. Detal: [[Backlog]] «SUPER ADMIN» bloku.

## [2026-10-28 · 1] decision+ui | Backlog §4 qərarları (sahib)
- Bağ-limit ☑ «indiki kimi» · Nisyə kartı ☑ (07.10·3-də çıxarılıb, köhnə bənd) · Perf + xırda nit-lər → v2 · domen shoomla.az alınıb, TM sahibdə · S2d — yer göstərildi, rəy gözlənilir.
- Kod: əkmə sətrində itki/köçürmə ayrıldı («− N itki · M köçürülüb», `L.moved`) · jurnal maaş alt-sətri «÷ N kvartal» → «÷ N sətir». Mobil ×4 — mərhələ sonu.

## [2026-10-27 · 4] rebuild | MOBİL ×4 (27.10 dəyişiklikləri: anbar ilkin qalıq importu · kvartal/tabel CSV · ilkin borc qalığı)
Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 484 786 bayt (tpl 986 066 + logic 1 381 703) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · support.js eyni · bundle ×2 (telefon, iphone) 2,6 MB. **Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.**

## [2026-10-27 · 3] feature | Tərəflərin İLKİN BORC QALIĞI (`userOpenBal`) — sahib: «kodla»
**Model:** `{id, farm, party, dir:'in'|'out', amount, date, note, who, when, status?:'ləğv', cancelReason, cancelBy, cancelWhen}`. Kassa, gəlir, xərc və maya DƏYİŞMİR — yalnız tərəf balansı. `dir:'in'` (müştəri bizə borcludur) → `seed0ByPF`-ə (FIFO-da ən köhnə, «Ödəniş al» əvvəl onu örtür; detalda «Əvvəlki (açılış) qalıq») · `dir:'out'` (biz təchizatçıya / torpaq sahibinə borcluyuq) → balans −, `_debtAlloc`-da `ob:id` ən köhnə. Ödəniş minimum tarixi ilkin qalıq tarixindən. Persist + load + setState əlavə.
**UI:** Kassa & Balanslar → «Alacaq — kənar» və «Verəcək — kənar» başlığında «+ İlkin qalıq» (yalnız yazma icazəli + pul görən rol, bağ seçilmiş). Modal: istiqamət · tərəf (Reyestrdən) · məbləğ · tarix (≤ bu gün, kilid) · qeyd; bir bağda tərəf+istiqamət üçün bir aktiv qeyd (təkrar → amber blok); siyahı + «Ləğv» (səbəb ≥3, amber: ödəniş varsa avans kimi qalır). Audit hər yazı/ləğvdə.
**JS-test (istifadəçi preview, QA-SEZON; snapshot → bayt-dəqiq bərpa 547 461 → reload ✓):** Bazar 500 «bizə borcludur» → balans +500, kassa 20 110 dəyişmədi ✓ · təkrar → blok ✓ · gələcək tarix → blok ✓ · Tara Zavodu 300 «biz borcluyuq» → −300, kassa dəyişmədi ✓ · userFin dəyişmədi, audit +2 ✓ · «Ödəniş al» 200 (max 500, min tarix 27.10) → kassa 20 310 ✓, borc 300 ✓ · «Ödə» 300 → kassa 20 010 ✓, balans 0 ✓ · ləğv: səbəb «ab» bloklu, səbəblə → Bazar balansı −200 (alınmış 200 avans kimi qalır) ✓ · JS-ERR 0 · DOM 1 157.
**Qeyd:** preview yavaşdır — eval ≤10 s limitinə görə test 1–3 addımlıq hissələrlə aparıldı; snapshot sessionStorage-da.
**Qalır:** MOBİL ×4 batch · import (ilkin qalıq CSV) — sahib istəsə.

## [2026-10-27 · 2] feature | Anbar ilkin qalıq importu · Kvartallar CSV · Davamiyyət tabeli CSV ([[Decisions]] 27.10)
**Kod:** `_impCfg.anb` — «Köhnə qeyd» alışı ilə eyni qeyd (`buy:null`; kassa/borc/məsrəf yox; tarixsiz → FIFO-da ən köhnə), material kataloqdan məcburi, kilid bu günə görə, dublikat (`imp`+ad+qty0+qiymət) → dəyişiksiz; İmport düyməsi Materiallar başlığında yalnız `canSeeMoney` rolda · modal izah mətni növə görə (`impInfoStr`) · `exOpts` + «kvartal», «tabel»; Bağlar & Torpaq başlığında İxrac; Sahə işləri Davamiyyət tabında İxrac → tabel.
**JS-test (istifadəçi preview, QA-SEZON):** snapshot 547 333 → 5 sətir: 2 yeni · 3 xəta (kataloqda yox / təkrar / miqdar 0) ✓ · yazı: Parsinka 12,5 × 3,40, Anker 4 qiymətsiz, `buy:null`, anbarda görünür ✓ · userFin/userPays dəyişmədi ✓ · audit +1 ✓ · təkrar import «2 dəyişiksiz» ✓ · kvartal CSV 39 sətir, tabel (2026-10) 7 sətir, tərkib ✓ · JS-ERR 0 · bərpa bayt-dəqiq (547 333), reload, yenə EQ ✓.
**⚠ Test intizamı dərsi:** ilk test skripti eval limitini (10 s) keçdi və bərpadan ƏVVƏL kəsildi — test datası ~1 dəqiqə yaddaşda qaldı (548 065), dərhal bərpa edildi. Snapshot səhifə yaddaşında idi, itmədi. Bundan sonra: snapshot sessionStorage-a, test 3–4 s-lik hissələrlə.
**Qeyd:** «ədəd» vahidli materiala kəsr miqdar (12,5) qəbul olunur — UI forması ilə eyni davranış, toxunulmadı.
**Qalır:** MOBİL ×4 batch (mərhələ sonunda) · tərəflərin ilkin borc qalığı — sahibə izah verildi (aşağıda).

## [2026-10-27 · 1] meta | Backlog təmizliyi · gələcək ay maaşı (artıq var) · import/ixrac tövsiyəsi
- **Backlog:** 400 sətir → 5 qrup (★ tamamlanma · sona qalan · sahibin əl işləri · sahib qərarı · real istifadə) + arayış (v2 / Backend / qaydalar / məhdudiyyətlər). Köhnə bölmələr [[Backlog arxivi]] → «⤓ 27.10 arxivi» (olduğu kimi, silinmədi). 15.10 bug 1–3 → 16.10·4 B1–B3 ilə bağlandığı yoxlandı.
- **Gələcək ay maaşı:** kod dəyişmədi — 26.10·5-dən bəri seçilmiş ay ≥ bu ay olanda amber zolaq + məcburi səbəb var (`salEarly`, qeyd və auditdə «AY BİTMƏMİŞ»). MS-066 (16.08) bu qaydadan əvvəl yazılıb. 26.10·4 tapıntısı bağlandı.
- **İmport/ixrac — indiki vəziyyət:** İmport: Sahə işləri + Reyestr 6 tab. İxrac: Sahə işləri · Anbar · Maliyyə (fin/ziyan/maya) · Reyestr 6 tab · Audit · Çiləmə jurnalı. Tövsiyə sahibə verildi, cavab gözlənilir.

## [2026-10-26 · 12] meta | Sessiya sonu — wiki yeniləndi
Sahib: «bütün dəyişiklikləri wiki-yə yaz». Yazıldı: Backlog «▶ YENİ SESSİYA BURADAN» (26.10 axşam yekunu + növbəti sessiya sırası) · index 26.10 STATUS · Decisions 26.10 (axşam) · Regression Checklist #236–250 · log 26.10·8–12. Kod son vəziyyət: avans toastı + `stop` fix; MOBİL ×4 aktualdır.

## [2026-10-26 · 11] decision | Aqronom — sual verilmir (sahib)
Sahib: «aqronom barədə heç nə sual vermə, o məlumat gələndə sənə verəcəm». Hazırlanmış meyar forması bağlandı, cavab alınmadı. Aqronom bölməsi sahib məlumat gətirənə qədər gözləmədədir; layihə bu bənd bağlanmadan BİTMİR (CLAUDE.md).

## [2026-10-26 · 10] fix+rebuild | Sahib cavabları (addım 4) · avans toastı · gizli `stop` regressiyası · MOBİL ×4
**Sahib cavabları:** Suvarma & Göllər 19.10 qəbul meyarları TƏSDİQ → bölmə ☑ (★ tamamlanma şərtinin 1-ci bəndi bağlandı) · S9 GlobalGAP su qatı → **v2** · köhnə <44px toolbar/filtr/ikon → toxunulmur (telefonda `pointer:coarse` onsuz da ≥44) · avans toastı → düzəlt · Quba iyul maaşları MS-111/112 → bilərəkdən, düzdür · Task 22 zay → sahib: «ətraflı soruşarsan, axırda edərik» (sona qaldı).
**Kod:** `salarySave` toastı — qismən say yalnız real qalıq borc qalanda; avansla tam bağlanan ayrıca: «2 maaş qeydi yaradıldı (2026-09) · 1 qismən ödəniş · 1 avansla bağlandı» (JS-test PASS, snapshot `__qa2610c` → bayt-dəqiq bərpa 547 333, reload ✓).
**Tapıntı + fix:** renderVals sonunda `stop` handleri 20.10-dan bəri `//` şərhin içində idi (26.10·5 ilə eyni sinif) → modal kartlarında `onClick="{{ stop }}"` boş idi. Şərh `/* */`-ə çevrildi, `stop` ayrıca sətirdə. Bütün logic `//`-dən sonra açar skanı: qalan 15 hit — hamısı mətn şərhi.
**MOBİL ×4:** skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 463 571 bayt (tpl 978 491 + logic 1 368 998) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · support.js eyni · bundle ×2 (telefon, iphone) 2,5 MB. **Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.**

## [2026-10-26 · 9] qa | Suvarma & Göllər — yekun 7 addım turu PASS (JS-skript) · kod dəyişmədi
Snapshot `sessionStorage.__qa2610b` (547 333) → test → bayt-dəqiq bərpa → reload → bərabər (audit 1 839) → snapshot boşaldıldı. Bağ QA-SEZON.
1. Qrafik «2 gündən bir · 2 saat» (Alma 1-ci, bu gündən) → önizləmə «26.10, 28.10, 30.10, 01.11 …» ✓.
2. Sətirdə «Bu gün suvarma günü» + Xəbərdarlıqda «Alma bağı · 1-ci kvartal — bu gün suvarma günüdür» ✓.
3. «Suvarıldı» (workGo) + Göl Şimal → xəbərdarlıq itdi, sətir «Bu gün suvarılıb», Jurnalda «26.10 · Suvarma · 2 saat · QA-S Göl Şimal · Elçin Şəfa» ✓.
4. Armud 1-ci (23.10-dan, 25.10 buraxılıb) → «Gecikib: 25.10.2026 suvarma günü idi» + xəbərdarlıq «suvarma gecikib» ✓.
5. Fertiqasiya (Alma 2-ci): saatsız → blok «neçə saat … məcburi» ✓ · gübrəsiz → blok ✓ · 2 saat + 5 kq → tamamlandı, qrafik «Bu gün suvarılıb», xəbərdarlıq itdi, Jurnalda Sİ-096 2 saat, Göl Şimal 18,5 → 20,5 saat ✓.
6. Sonlandırma: səbəb «ab» (<3) → dəyişmir ✓ · «QA sezon bitdi» → status ended, audit «qrafik sonlandırıldı … səbəb», xəbərdarlıq itdi ✓.
7. Telefon 390px: Qrafik / Jurnal / Göllər tabları + yeni qrafik, suvarma yaz, sonlandır pəncərələri — üfüqi daşma yox ✓.
**Bölmə statusu:** tur PASS, amma bölmə ☑ deyil — 19.10 qəbul sənədi hələ «sahibin təsdiqini gözləyir» + S9 GlobalGAP sualı açıq (CLAUDE.md: «tam forma» meyarları sahiblə yazılı razılaşdırılır).

## [2026-10-26 · 8] qa | REQRESSİYA (Backlog «YENİ SESSİYA» addım 1) — PASS · kod dəyişmədi
Üsul: JS-skript (`hesabat/qa-harness.js`), istifadəçi preview-u, bağ QA-SEZON. Snapshot `sessionStorage.__qa2610` (547 333 bayt, girişdən ƏVVƏL) → test → bayt-dəqiq bərpa → reload → yenə bərabər (547 333, audit 1 839) → snapshot boşaldıldı (alət açarı silməyə icazə vermədi; `''` yazıldı, tab bağlananda gedir).
- **Avto-hazırlanma:** başlanğıc ayı 2026-08 (audit «dəyişməz») → Avq n10 · 7 580,50 · ödəniş günü 01.09 ✓ · Sen n6 (4 qeydli düşdü) ✓ · Okt yoxdur (ay bitməyib) ✓ · işə giriş (Sen 10) → Sen-ə düşür, giriş Okt → Sen-ə düşmür, çıxış 15.08 → Sen-ə düşmür ✓ (yalnız yaddaşda setState, persist yox).
- **Kassa → Bu gün:** maaş sətirləri ayrıca («Avqust 2026 maaşları · 10 işçi · gecikib 55 gün · hesaba düşməyib — əvvəl təsdiq»), cəmə DÜŞMÜR (5 885 = sətirlər cəmi) ✓ · Vəli «2 ay maaş (Avq, Sen)» 1 400 ✓.
- **Pəncərə 1a (Avq):** 700 (kart 800) səbəbsiz → blok, səbəblə açıq ✓ · borc / qismən 300 / söndürülmüş · cəm «6 630,50 · kassadan 5 280,50 · borca 1 350» ✓ · saxla → 9 qeyd + ÖD-075 300 hədəfli, kassa 20 110 → 14 829,50 ✓ (dəqiq) · audit +10 ✓.
- **Hesablanmış ay:** Əli «700 ₼ · kartda 800 → bu ay 700 · səbəb» ✓ · Nərgiz «QİSMƏN — qalıq 400» ✓ · Sen-də «əvvəlki aylardan qalıq: 950 (Avqust)» / «400 (Avqust)» ✓ · «Ödə» → max 400, MS-122 hədəfli → «ödənilib — ödənişlə bağlanıb», kassa −400 ✓.
- **Bitməmiş ay (Okt):** amber mətn + səbəbsiz blok, səbəblə MS-129, qeyddə və auditdə «AY BİTMƏMİŞ — səbəb» ✓.
- **Avans:** ümumi ÖD 200 → balans +200 → Sen Leyla «avans 200 çıxılır · kassadan 550» (QS-045 defolt 550 ✓) · cəm «avansdan: 200» ✓ · saxla → kassa −550, balans 0, «ödənilib — ödənişlə bağlanıb» ✓.
- `finScopeStr` «Avqust 2026 maaşı · kartda 800 ₼ — QA-SEZON» ✓ · `_nqF` format («4 280,50 ₼») ✓ · QS-049: boş «növbəti» → hədəf 1 500 qaldı ✓.
- **Qısa tur:** Sahə işi gündəlik Tamamla «haqq verildi» kassa −40 ✓ · işə görə (ağac, 2 ₼) 12 600 ağac → MS-132 25 200 borc ✓ · davamiyyət yoxdursa / adam-gün çoxdursa blok ✓ · Satış nağd +15 ✓, nisyə GS-042 qalıq 20 ✓, PHI səbəbsiz blok ✓, qalıqdan çox — amber, mane olmur ✓ · Ziyan material 1 kq → anbarda 200 → 199 ✓. Suvarma addım 3-də (yekun tur).
- **Tapıntı (aşağı, kosmetik):** avansla TAM bağlanan maaşda toast «1 qismən ödəniş» deyir — status düzgün («ödənilib»). Sahib qərarı ilə düzəldilir.

## [2026-10-26 · 7] meta | Sessiya sonu — növbəti sessiya planı Backlog-da
Sahib: «hər şeyi wiki-yə yaz, yeni sessiyada Aqronom meyarları olmadan qalan bütün işi bitirək». **Növbəti addım:** [[Backlog]] → «YENİ SESSİYA BURADAN» 1→6 (reqressiya → checklist → Suvarma yekun turu → qərar formu → mobil ×4 → Shoomla yalnız istəyəndə). Context doldu — yeni sessiya.

## [2026-10-26 · 6] ui | Maaş qeydlərində AY görünür + Kassa → Bu gün işçi sətrində «N ay maaş (Avq, Sen)»
Sahib: «Elnur/Bəxtiyar/Nərmin 2 dəfə yazılıb — birləşməlidir?» → **birləşmir** (hər ayın ödəniş günü/gecikməsi, qismən/avans bağlanması, məbləğ düzəlişi, maya ayı ayrıdır); problem görünüş idi: hamısı 26.10 15:40-da təsdiqlənib, Təsvirdə ay yox idi.
**Kod:** `finScopeStr` — `sal` qeydində «Avqust 2026 maaşı [· kartda X] — Bağ» · Bu gün `_tdOut` maaş aylarını yığır → «2 ay maaş (Avq, Sen)». Bu gün artıq tərəf üzrə bir sətir idi (Elnur 1 600 · Bəxtiyar 1 200 · Nərmin 1 000 ✓).
**JS:** MS-113 «Avqust 2026 maaşı — Quba Bağı», MS-116 «Sentyabr…», MS-119 «Oktyabr 2026 maaşı · kartda 400 ₼ — QA-Bağ» ✓ · Məsrəf cədvəli DOM ✓ · JS-ERR 0 · EQ true.
**Sahibə sual (açıq):** Quba iyul maaşları (MS-111/112) da 26.10-da yazılıb — niyyət idimi?

## [2026-10-26 · 5] feature+fix | Maaş: əvvəlki aylardan qalıq sətri + bitməmiş ay amber/səbəb · REGRESSİYA düzəldi
Sahib: «elə» (26.10·4 təklifləri).
**Kod:** hər işçi sətrində (gözləyən və hesablanmış) amber «əvvəlki aylardan qalıq: 250 ₼ (Sentyabr 2026)» + «Ödə» → hədəfli ödəniş modalı ən köhnə açıq maaş qeydi ilə (FIFO örtüyü çıxılır) · seçilmiş ay bitməyibsə (ay ≥ bu ay) amber zolaq «… hələ bitməyib — əvvəlcədən yazırsınız» + məcburi səbəb; qeyd mətni və audit «AY BİTMƏMİŞ — səbəb».
**⚠ Regressiya (26.10·4 öz səhvim):** `salaryStr` sətrinə qoyduğum `//` şərhi eyni sətirdəki `amtN, pN, isPart, cardAmt…` açarlarını şərhə çevirmişdi → parse OK, amma `amtN` undefined → seçilən 0, «Təsdiqlə» bloklu. ~1 saat aktiv idi; bu müddətdə yeni maaş yazılmayıb (MS-119 ondan əvvəl). Düzəliş: `/* */`. **Dərs:** obyekt literalında sətir-sonu `//` qoyulmur; parse-assert kifayət deyil — dəyər yoxlaması da lazımdır.
**JS-yoxlama:** QA-Aygün Okt: «250 ₼ · kartda 400 → bu ay 250 · Test ucundur» + «qalıq 250 (Sentyabr 2026)» ✓ · «Ödə» → MS-066, max 250 ✓ · Noyabr: 9 seçilib, zolaq ✓, səbəbsiz bloklu ✓, səbəblə saxlandı, note+audit ✓ · Sentyabr (bitib): zolaq yox ✓ · məbləğ 100 → indi ödənilən 100, səbəb tələb ✓ · JS-ERR 0 · EQ true, reload.

## [2026-10-26 · 4] fix | Maaş pəncərəsi: hesablanmış ayda QEYDİN məbləği (kart yox) + «kartda X → bu ay Y · səbəb»
Sahib tapıntısı (QA-Aygün, Oktyabr 250 «ödənildi», səbəb «Test ucundur»): pəncərə 400 göstərirdi → `salaryStr` hesablanmış ayda `ex.amount`, alt sətir `cardAmt`/`amtWhy`-dən. JS: «250 ₼ · kartda 400 ₼ → bu ay 250 ₼ · Test ucundur» ✓, EQ true.
**«Hələ 250 borc» — səhv DEYİL:** borc Oktyabrdan yox, **Sentyabr** maaşından (MS-066, 400, qismən 150 → qalıq 250). 17.08-dəki 270 ₼ ödəniş (ÖD-062) ləğv edilib («rgdy»), ona görə borc bağlanmayıb. Oktyabr MS-119 «ödənildi» — düzgün.
**Tapıntı (sahib qərarı gözləyir):** MS-066 Sentyabr maaşı **16.08-də** (ay başlamamış) yazılıb — gələcək ay üçün maaş hesablamaq bloklanmır.

## [2026-10-26 · 3] ui | Maaş pəncərəsi 1a «Kompakt sətir» (sahib seçimi) + ayrıca təsdiq pəncərəsi ləğv — TƏK yol
Sahib: «dizayn çox qarışıq» → 3 variant (1a kompakt / 1b cədvəl / 1c iki addım, müvəqqəti fayl — seçimdən sonra silindi) → **1a**.
**Kod:** başlıq «Oktyabr 2026 maaşları · bağ · ⓘ necə işləyir» (5 sətirlik izah gizləndi) · hər işçi bir sətir: ☑ (44px) · ad + alt sətir (dəyişibsə amber «kartda X · dəyişib») · məbləğ inputu (fərqdə amber çərçivə) · «Ödənildi | Veriləcək» seqmenti · altında yalnız lazım olanda: səbəb (məcburi), avans sətri, «qismən ödə ›» → «indi ödənilən», xəta · kassa çipi sətirlərdən çıxdı → altda bir dəfə «X kassası qalıq» · düymə «Təsdiqlə».
**Səhv düzəldi (sahib skrinşotu):** məbləğ dəyişəndə «indi ödənilən» köhnə qalırdı (600 > 400 qırmızı xəta) → onAmt payNow-u sıfırlayır; qismən yalnız açıq olanda tətbiq olunur.
**Sadələşdirmə:** 26.10·1-2 ayrıca təsdiq pəncərəsi (`salAppAsk`, `_salApprove`) SİLİNDİ — zəng və Kassa → Bu gün → «Təsdiqlə» indi maaş pəncərəsini həmin ayla açır. Səbəb: iki pəncərə = iki fərqli qayda riski; maaş pəncərəsində avans/qismən/kassa yoxlaması artıq var idi.
**JS-yoxlama:** Bu gün → Sentyabr → pəncərə «Sentyabr 2026 maaşları», 6 gözləyən ✓ · 750→400: «kartda 750 · dəyişib», indi ödənilən 400, səbəbsiz bloklu ✓ · qismən 150 → «qalıq 250 borc» ✓ · Veriləcək seqmenti ✓ · saxla: 6 qeyd, rec 400/cardAmt 750/paid:false + hədəfli ÖD 150 ✓ · Sentyabr Bu gün-dən çıxdı ✓ · hədəflər ≥44px ✓ · JS-ERR 0 · DOM 1 114 · EQ true, reload. Vizual baxış (Quba, 3 işçi) ✓.

## [2026-10-26 · 2] feature | Bu ayın maaş məbləği əl ilə (təsdiq pəncərəsi + maaş pəncərəsi) — kart dəyişmir, fərqdə səbəb məcburi
Sahib: «əllə düzəliş edib bu ayın maaşını dəyişə bilir, hə?» → yoxlama: **YOX idi** (26.10·1 cavabım səhv idi — maaş pəncərəsində məbləğ kartdan gəlirdi, yalnız «indi ödənilən» dəyişirdi; qeyd detalında yalnız tarix). Sahib təklifi təsdiqlədi.
**Kod:** təsdiq pəncərəsi — hər işçi sətrində məbləğ inputu (defolt kart; «kartda X» alt sətri), fərqdə amber «Səbəb (məcburi)» inputu, canlı cəm + çatışmayan say, düymə səbəbsiz bloklu · `_salApprove(fid,m,draft)` · maaş pəncərəsi — «Bu ayın məbləği (₼)» (44px) + fərqdə səbəb; `salaryOk` səbəbsiz/0 məbləğdə false · qeyddə `cardAmt`, `amtWhy`, qeyd mətni «kartda 750 → 493,55 (səbəb)», audit «kartdan fərqli: …».
**JS-yoxlama:** Sentyabr təsdiqi — Leyla 750 → 493,55: cəm 4 280,50 → 4 024,05 ✓, səbəbsiz saxlanmadı ✓, səbəblə: qeyd 493,55 / cardAmt 750 / paid:false ✓, audit ✓, kart 750 qaldı ✓ · Maaş pəncərəsi (Avqust) — 800 → 400: «indi ödənilən» defolt 400 ✓, səbəbsiz bloklu ✓, səbəblə qeyd 400 / cardAmt 800 ✓ · JS-ERR 0 · DOM 1 027 · EQ true, səhifə dərhal yeniləndi.
**Qalır:** təsdiqlənmiş qeydin məbləği hələ də yalnız «Ləğv + yenidən» ilə dəyişir (FIFO/maya zənciri — 28.08 qərarı).

## [2026-10-26 · 1] feature | Maaş AVTO-hazırlanır → insan TƏSDİQ edir (25.10·12 siqnalını əvəz edir) + Kassa «Verəcəyik — bu gün»də maaş sətri
Sahib: «hər ay ne hesablasın» → tövsiyə qəbul: 1) təsdiqli variant, 2) qeyd ay SONUNDA hazırlanır.
**Səbəb (aylıq qeyd niyə qalır):** borc hansı aya aiddir · avans/qismən ödəniş bağlanması · maaş artımı keçmiş ayları dəyişməsin · maya/aylıq mənfəət · ay ortası giriş/çıxış. Əl ilə hesablama yox — sistem hazırlayır.
**Kod:** `_salPending()` (sinif metodu) — başlanğıc ayından (`userSalStart`), işə giriş ayından, çıxdığı ay daxil; ay BİTİBSƏ (m < bu ay) qeydi olmayan aylıq işçilər bağ × ay qrupu · `_salApprove(fid,m)` — qrup üçün MS-№ «veriləcək» qeydləri (`salAuto:1`, tam kart məbləği), 1 audit sətri · Zəng: «Avqust 2026 maaşları hazırdır — təsdiq gözləyir · N işçi · X ₼», ödəniş günü keçib → qırmızı, əks halda amber; klik → təsdiq pəncərəsi (işçi siyahısı, «Hamısını təsdiqlə» / «Düzəliş et» → maaş pəncərəsi həmin ayla) · Kassa → Bu gün → «Verəcəyik»: ödəniş günü gəlmiş/keçmiş təsdiqsiz qrup amber sətir «Maaş · təsdiq gözləyir» + «Təsdiqlə» (44px); **cəmə DÜŞMÜR** (sənəd yoxdur — ikiqat sayılmasın), təsdiqdən sonra adi işçi sətirləri kimi «Ödə» ilə gəlir.
**Əlavə düzəliş:** `_nqF` qəpikli məbləği «13465.5 ₼» yazırdı → `fmt` («13 465,50 ₼»).
**JS-yoxlama (tərkib):** QA-SEZON, başlanğıc 2026-08: Avqust 10 işçi 7 580,50 · Sentyabr 6 işçi 4 280,50 (25.10·12 əl cəmi ilə eyni) · Oktyabr yox (ay bitməyib) ✓ · Bu gün cəmi təsdiqdən əvvəl 5 885 (dəyişmədi) ✓ · təsdiq: +10 qeyd, hamısı paid:false, sal.month 2026-08, +1 audit; Avqust zəngdən/Bu gün-dən çıxdı, Sentyabr qaldı ✓ · JS-ERR 0 · DOM 310 · EQ true, səhifə dərhal yeniləndi.
**Açıq (v2-yə):** ay ortası giriş/çıxışda maaş tam yazılır (proporsional deyil) — «Düzəliş et» ilə dəyişdirilir.

## [2026-10-25 · 12] feature | Hesablanmamış aylıq maaş siqnalı (zəng) + maaş uçotu başlanğıc ayı (bir dəfə, dəyişməz) + işə giriş tarixi
Sahib qərarları: əvvəlcədən xəbərdarlıq YOX · başlanğıc ayı bir dəfə yazılır · çıxdığı ay son maaş daxildir · yalnız zəng · hər bağın öz ayı · işə giriş tarixi (tövsiyələr qəbul).
**Düzəliş (əvvəlki təhlil):** hesablanmış, amma ödənməmiş maaş zəngə ARTIQ düşürdü (balans sətri «ödəniş gecikib N gün»). Boşluq yalnız «heç hesablanmayıb» idi.
**Kod:** `userSalStart {fid:{month,who,when}}` (persist+load) · Tənzimləmələr → Əmək & Ödəniş: «Maaş uçotunun başlanğıc ayı» — yalnız Sahib, ay seçimi → təsdiq pəncərəsi → yazılandan sonra yalnız oxunur («Sentyabr 2026-dən · kim · nə vaxt»), audit «(dəyişməz)» · işçi formasında «İşə giriş tarixi» (`hiredOn`, istəyə bağlı; çıxış < giriş → blok) · Xəbərdarlıqlar: bağ × ay sətri «Avqust 2026 maaşı hesablanmayıb — N işçi · X ₼», ödəniş günü (növbəti ayın N-i) bu gün → amber, keçib → qırmızı; klik maaş pəncərəsini həmin ayla açır · başlanğıc ayı yazılmayıb → amber · ödəniş günü boş aylıq işçi → amber. Sərt blok yoxdur.
**JS-yoxlama (tərkib):** QA-SEZON, başlanğıc 2026-08: Avqust 10 işçi · 7 580,50 ✓ (əl cəmi), Sentyabr 6 işçi · 4 280,50 ✓ (Leyla/Samir/Tural/Aynur/Elvin/Günel — qeydsizlər, Aynur çıxdığı ay daxil) · Oktyabr yox (ödəniş günü noyabrda) ✓ · təsdiq axını: yaddaşa yazıldı + audit ✓, sonra sahə yalnız mətn ✓ · ay xanası 44px ✓ · JS-ERR 0 · DOM 538 · EQ true (539 809), səhifə dərhal yeniləndi.
**Real data:** başlanğıc ayı heç bir bağa YAZILMAYIB — sahib özü yazmalıdır.

## [2026-10-25 · 11] fix | Maaş cəm sətri: avansdan bağlanan hissə ayrıca — «avansdan: X», «borca» yalnız real borc
Sahib: «davam» (25.10·10 tapıntısı). **Kod:** `_salAdvN` = seçilmiş «ödənildi» sətirlərində min(avans, maaş − indi ödənilən); «borca» = cəm − kassadan − avansdan. Səbəb: kassir «borca 200» görüb işçiyə əlavə ödəyə bilərdi.
**JS-yoxlama (yaddaşa yazı yoxdur — avans yalnız state-də, giriş auditi bərpa ilə geri):** Əli 800, avans 200 → «indi kassadan: 600 ₼ · avansdan: 200 ₼» ✓ · indi 300 → «300 · avansdan 200 · borca 300» ✓ · + Vəli 950 veriləcək → «1 750 · 600 · avansdan 200 · borca 950» ✓ · DOM 735 · EQ true (539 809), səhifə dərhal yeniləndi.
**Qeyd (test üsulu):** giriş özü audit yazır (`_sesAud`) — snapshot GİRİŞDƏN ƏVVƏL götürülməlidir.

## [2026-10-25 · 10] qa | QS-045 · QS-049 canlı yazı testi — PASS (snapshot → yazı → bayt-dəqiq bərpa → dərhal reload)
Snapshot yalnız səhifə yaddaşında (storage açarı yaradılmadı). **QS-045:** QA-S Əli Həsənov-a test avansı 200 ₼ (ÖD-QA45) → maaş pəncərəsi (10.2026): «indi ödənilən» defolt **600** (800 − 200) ✓, izah «Avans 200 ₼ maaşdan çıxılır … qalan 200 ₼ avansdan bağlanır — status «ödənilib»» ✓ → yalnız Əli seçilib saxlandı: MS-111 800 ₼ (tam məbləğ, R-07) + hədəfli ÖD-076 600 ₼ → sətir «MS-111 · ödənilib — ödənişlə bağlanıb» ✓. **QS-049:** Belarus MTZ-82 (növbəti baxım 3 250) → baxım, «Növbəti» boş → hədəf **3 250 qalır** ✓, qeyddə nextH null ✓; ikinci baxım 3 500 yazıldı → 3 500 ✓.
**Tapıntı [kiçik UX]:** maaş pəncərəsinin cəm sətri avans halında «… indi kassadan: 600 ₼ · borca: 200 ₼» yazır — 200 borca yox, avansdan bağlanır (sətir izahı düzgündür, cəm sətri yox). Düzəliş sahib qərarı ilə.
**Bərpa: EQ true (539 809 = 539 809), ÖD-QA45 / QA-49 qeydləri yoxdur, MTZ 3 250, audit 1 818, səhifə dərhal yeniləndi.**

## [2026-10-25 · 9] fix | QS-040 ikinci yarı: tabel gün sətrində «artıq yazılıb» siqnalı
**Kod:** Davamiyyət → gün sətri günəmuzdu artıq cəm üzrə deyil, KATEQORİYA (briqada) üzrə müqayisə edir. Qrup qeydi (groupId) bir dəfə sayılır, `_dayOverOf` ilə eyni qayda. İşə yazılan > gələn → ayrıca amber blok: «Artıq yazılıb — X: gəlib 6, iş qeydlərində 7 adam-gün (+1)…». Gələn > yazılan → «N nəfər işsiz» yalnız həmin kateqoriya üçün. Köhnə «×1,5-dən çox» həddi çıxdı. Səbəb: +1 adam-gün = 1 gündəlik haqq; köhnə hədd 6 nəfərlik briqadada 9-a qədər səssiz qalırdı.
**JS-yoxlama:** QA-SEZON 21.10 → «Dəvəçi briqadası: gəlib 6, iş qeydlərində 7 adam-gün (+1)» ✓ (ekranda 1 blok) · həmin gün yalançı günəmuzd «işsiz» artıq yoxdur, yalnız daimi işçilər ✓ · JS-ERR 0 · yaddaş bayt-dəqiq (Δ 0) ✓ · DOM 520.
**Qeyd:** tabel yalnız tamamlandı/yarımçıq qeydləri sayır, iş formasındakı `_dayOverOf` isə bütün ləğvsiz qeydləri. Planlı iş tabeldə görünmür, formada sayılır. Bu, qəsdən belədir: forma gələcək ikiqat yazının qarşısını alır, tabel isə faktı göstərir.

## [2026-10-25 · 8] perf | F paketi: QS-034 · QS-062 · QS-064 səhifələndi (ümumi büdcə); QS-014 toxunulmadı
**Kod:** yeni köməkçi `_pgBudget(lens,keys,over,def,budget)` — qruplu siyahıda hər qrup defolt ≤def sətir, CƏMİ ≤budget; büdcə 3-dən az qalanda qrup yalnız başlıq + «Göstər — N» (1/5 kimi qırıq dilim yox); «daha çox» yalnız həmin qrupu +25 açır. Səbəb: əvvəlki «qrup başına 25» qrup sayı ilə xətti artırdı (10 kateqoriya → 250 sətir ≈ 8 000 DOM).
- **QS-034** Bağlar & Torpaq reyestri: qrup 10 / cəmi 25 (`lgOver`), masaüstü + mobil düymə (44px). Qrup başlığındakı kvartal/ha/ağac TAM qalır.
- **QS-064** Maliyyə → Xərc: kateqoriya 10 / cəmi 25 (`xpOver`; köhnə `xpLimit` çıxdı). Borc sətirləri əvvəlki kimi qrupun başında.
- **QS-062** Maya → «Kvartallar üzrə»: ilk 20 + «Daha 20» (`myKvLim`); sort/məhsul süzgəci dəyişəndə sıfırlanır; say «N kvartal» bütün siyahı üzrə.
**JS-yoxlama (QA-SEZON):** Bağlar 1 584 → **1 201** · «Bütün bağlar» 2 027 → **1 369** · Xərc 1 718 → **1 105** · Maya 1 759 → **1 439** (hamısını açanda 1 759, gözlənilən) · «daha çox» kliki sətir artırır ✓ · mobil 390px: 1 132 / 1 099 / 1 433, <44px 0 ✓ · JS-ERR 0 · yaddaşa yazı yoxdur (yalnız QA.go giriş auditi +1).
**QS-014** (120 cərgəli kvartal səhifəsi 1 432) — həddən aşağıdır, toxunulmadı.
**Açıq:** Xərc süzgəcləri dəyişəndə `xpOver` sıfırlanmır (zərərsiz). Mobil ×4 batch rebuild mərhələ sonunda.

## [2026-10-25 · 7] fix | QS-005 — variant (a): eyni sort adı başqa məhsulda → avtomatik «Ad (məhsul)»
Sahib seçimi (a). **Kod:** sort əlavəsində dublikat yalnız EYNİ məhsulda (sərt rədd); ad başqa məhsulda varsa `«Ad (məhsul)»` kimi yazılır + toast izahı; fərqləndirilmiş ad da artıq varsa rədd. Səbəb: stok/yığım/satış/maya açarları `bağ|sort` — eyni ad iki məhsulda olsa hesablar qarışardı.
**JS-test (snapshot → yazı → bayt-dəqiq bərpa → dərhal reload; snapshot yaddaşda dəyişəndə idi, açar yaradılmadı):** Albalı «QA-S Napoleon» → «QA-S Napoleon (albalı)» ✓ · təkrar → rədd ✓ · Gilas «QA-S Napoleon» → rədd ✓ · bərpadan sonra 539 041 bayt, test sortu yox ✓.

## [2026-10-25 · 6] fix | E paketi — sahib cavabları tətbiq olundu (QS-004/010/011/022/028/029/031/063/065); QS-005 SAXLANILDI (risk); QS-017 → v2; QS-038/042 → qəbul meyarları
**Kod:** QS-004 Reyestr → Sortlar və CSV: əkmələrdən gələn sortlar yalnız aktiv bağın kvartallarından · QS-010 aqreqat formasında «Çiləyici baraban tutumu (L)» (saxlama yolu artıq hər iki növdə `tankL` yazırdı) · QS-011 yeni kvartalda torpaq sahibi defolt BOŞ · QS-022/065 `_rolePermDefault`: Aqronom + Bağlar & Torpaq / Sahə işləri baxır · Mühasib Maliyyə tam, digər əsas modullar baxır · yeni sabit «Baxış» rolu (hamısı baxır); mövcud açıq icazələrə birdəfəlik miqrasiya `_rolePerm25Mig` (audit «QS-022 sahib qərarı 25.10: …», təkrar işləmir) · QS-028 qiymətsiz material banneri yalnız aktiv bağ (`matVisible`) · QS-029 `_kassaMinFrom(fid,iso)` — tarixli kassa axını; keçmiş tarixli nağd/köçürmə alış həmin gündən sonra kassanı mənfiyə salırsa SƏRT blok + izah («Köhnə qeyd» yolu göstərilir) · QS-031 PHI «0» saxlanır (≠ boş), «-» yazılanda toast + Saxla passiv · QS-063 Maya → Proqnoz: bağ × məhsul sətri «gözlənilən gəlir · faktiki satış · %».
**JS-yoxlama:** miqrasiya auditi ✓ (Mühasib·Maliyyə 2, Aqronom 1/1, Baxış 1) · PHI −3 → passiv, 0 və 14 → aktiv ✓ · 10.02 nağd 250 ₼ → blok, «ən aşağı qalıq −150 ₼» ✓ · proqnoz «Alma: 18 000 · faktiki 10 900 · 61%» ✓ · banner 11 → 6 ✓ · QA-SEZON sortlarında QA-Aport yox ✓ · yaddaş: test addımları yazısız ✓ (miqrasiya yükləmədə 1 audit sətri yazdı — sahib qərarının tətbiqi).
**QS-005 SAXLANILDI:** eyni sort adı iki məhsulda olsa, kod çox yerdə `bağ|sort` açarı ilə işləyir (stok/yığım/satış/maya `_stk`, `_farmSort`, `prodOfSort` ilk tapılanı qaytarır) — eyni bağda Gilas «Napoleon» və Albalı «Napoleon» yığımı/satışı QARIŞAR. Sahibə alternativ: avtomatik fərqləndirici ad («Napoleon (albalı)») və ya bütün açarların `bağ|məhsul|sort`-a köçürülməsi (böyük iş).

## [2026-10-25 · 5] fix | D paketi: QS-040 günün adam-günü (sahib: «davam» — amber + məcburi səbəb)
**Kod:** `_dayOverOf(of)` — eyni gün + bağ, ləğvsiz iş qeydləri (qrup bir dəfə sayılır) + yeni iş, kateqoriya üzrə > davamiyyətdə gələnlər → iş formasında amber blok + səbəb ≥5; səbəbsiz «Saxla» toast ilə dayanır; səbəb iş qeydində `dayOverReason`. Tək işin öz həddi (köhnə N2 sərt qapısı) dəyişmədi.
**JS-yoxlama:** QA-SEZON 21.10 (Dəvəçi 6 gəlib, 7 artıq yazılıb) + 1 nəfər → «7 + 1 = 8, gəlib 6» amber ✓ · 0 nəfər → yox ✓ · səbəbsiz saxla → toast, qeyd 0 ✓ · yaddaş bayt-dəqiq ✓. **Qalıb:** tabel gün sətrində «artıq yazılıb» siqnalı (QS-040-ın ikinci yarısı) — ayrıca kiçik iş.

## [2026-10-25 · 4] fix | C paketi: QS-054 · QS-056 · QS-060 (sahib: «razıyam» — amber + səbəb, blok yox)
**Kod:** QS-054 lot formasında (öz yığımı, alış lotu xaric) sətir miqdarı sərbəst qalıqdan (yığılıb − satılıb − açıq lotlar) çoxdursa amber blok + MƏCBURİ səbəb ≥5 (`overReason` lot qeydində + auditdə «⚠ yığımdan çox — səbəb»). QS-056 satış formasında öz-lot hissəsi daxil cəmi satış > yığım → amber (Xəbərdarlıqlarla eyni; alış lotu xaric; yazıya mane olmur). QS-060 sezon bağlama pəncərəsinə 5-ci yoxlama: son tarixdən sonrakı lotsuz satışlar (GS-№ siyahısı) → amber → mövcud məcburi səbəb.
**JS-yoxlama (yazısız, dry):** lot Golden 99 999 → səbəb tələb, düymə passiv ✓ · səbəb yazıldı → aktiv ✓ · satış 5 000 LT-010-dan → «yığımdan 6 000 kq ÇOXDUR» amber, yazı mümkün ✓ · Gilas bağlama (son 31.08) → «GS-034 · 12.09 — yeni sezona düşəcək» ✓ · yaddaş bayt-dəqiq ✓. Qeyd: QA-SEZON-da Golden üçün 10 kq lot da səbəb istəyir — LT-010 (99 999) sərbəst qalığı sıfırlayıb; bu test datasıdır, düzgün davranışdır.

## [2026-10-25 · 3] fix | B paketi: QS-045 · QS-049 · QS-061 · QS-023 (+QS-024) · QS-025
Sahib: «davam». **Kod:** QS-045 maaşda «İndi ödənilən» defoltu = maaş − avans (əvvəl tam maaş göstərirdi, hesab isə avansı çıxırdı) · QS-049 «Növbəti baxım» boş qalanda köhnə hədəf QALIR · QS-061 dövr kilidində «qiymətsiz partiya» yalnız anbarda + ağac/ləğv xaric · QS-023 ödəyən/qəbul edən/tapşıran siyahılarına sistem istifadəçiləri (`allSysUsers`, deaktivlər xaric) daxil oldu — əvvəl yalnız 3 baza login + işçilər idi (2 yer: `_persOptsFor`, `_fuPersOpts`) · QS-024 mədaxil auditində «qəbul edən» · QS-025 bağlararası köçürmədə «Digər bağ» / «Haraya» defolt boş + «— bağ seçin *» (seçilməsə yazı yoxdur, mövcud `ksOk` qaydası).
**JS-yoxlama:** Sərmayə ödəyən siyahısında «QA-S Mühasib Aysel» ✓ · köçürmə formasında ilk seçim «— bağ seçin *» (hər iki select) ✓ · QA-SEZON kilid sayı 23 → 0 ✓ · yaddaş bayt-dəqiq dəyişməyib ✓. QS-045/049: kod səviyyəsində (canlı yazı testi snapshot tələb edir — mərhələ sonu reqressiyasında).

## [2026-10-25 · 2] fix | QS-071 kəsr cərgə SƏRT blok · QS-037 işə görə defolt vahid = cərgə; §2 düzəliş sırası təklif edildi
Sahib: «cərgə tam ədəd olmalıdır — doğrudur» + «sıranı sən de, ona uyğun hərəkət edək». **Kod:** Tamamlamada vahid «cərgə» olanda kəsr fakt → sərt blok (mövcud `cRowsOver` yolu: qırmızı mətn + düymə passiv + toast); «hər işçiyə ayrıca»da kəsr cərgə də blok. QS-037: `opPieceTasks` cərgə işində seçim sırası ['cərgə','ağac'] → defolt işin öz vahidi; «ağac» yalnız açıq seçimlə. **JS-yoxlama:** «4.7» və «4,7» → blok + toast, status «gözləyir» qalır ✓ · «4» → keçir ✓ · yeni işə görə formasında Dərmanlama defolt «cərgə» ✓ · yaddaş bayt-dəqiq dəyişməyib ✓ (test qeydi yalnız yaddaşda, geri götürüldü).
**Sıra (təklif, [[Backlog]]):** A ☑ QS-037 + kəsr cərgə → B pul UI defoltları QS-045, 049, 061, 023, 025 → C yığım–lot–satış QS-054 → 056 → 060 → D QS-040 (adam-gün cəmi) → E sahib sualları (15, bir forma) → F miqyas paketi (QS-014/034/062/064).

## [2026-10-25 · 1] fix | QS-066/067/068 (ortaq _matInKv) · QS-069 · QS-070 · QS-071 (qismən) bağlandı; QS-072 sahib qərarı: briqada adına qalır
Sahib: «təsdiq edirəm». **Kod:** `_matInKv(m,kvId)` (matVisible yanında) — əvvəl `kvId`; `loc` mətni yalnız kvId-siz köhnə qeyddə və yalnız `matFarmOf(m)===kv.farm` olanda. 3 yer (kvQtyFor parsinka, cərgə detalı kvMatRecs, ziyan sahədən siyahısı) köməkçiyə keçdi; layihədə başqa loc-ad bağlanması qalmadı (skan). QS-069: iş detalı kvartalı əvvəl `e.kvId`, sonra ad + bağ ilə tapır. QS-070: «Əldə olan pul» / «Olacaq pul» mənfi olanda ağ kart + qırmızı rəqəm. QS-071: Maya kq minlik boşluğu (3 yer) · işə görə qeydində «5000×0,3» vergül.
**JS-yoxlama (QA-DƏQİQ tərkib):** 79 sahədəki qeyd × bütün kvartallar — bağ sızması 0 · köhnə/yeni fərq YALNIZ silinmə (+0): QA Alma 1-ci −[4,6,7,9,10], QA Alma 2/3/4-cü, QA Şaftalı 2/3-cü kvartallarından Quba qeydləri çıxdı; **əks istiqamət də var idi:** Quba Alma 1-ci QA-nın 6 qeydini sayırdı (parsinka planı Qubada da az çıxırdı). Parsinka planı QA Alma 2/3/4 = 1 360 / 1 900 / 980 ✓ (gözlənilən). «Olacaq pul» −4 025 ₼: fon ağ, rəqəm #dc2626 ✓. DOM 576.
**QS-072:** sahib — «pulu briqadir alıb briqadaya paylayır, şəxs-şəxs mənasızdır» → indiki model düzgündür, dəyişiklik yox ([[Decisions]]).
**Açıq qalır:** QS-071 «4.7 cərgə» — kəsr cərgə bloklanmır (sahib qərarı: sərt blok / amber). Mobil ×4 batch rebuild mərhələ sonunda.

## [2026-10-21 · 31] decision | Sahib: «bütün dəyişiklikləri wiki-yə yaz, düzəlişə birisi gün (23.10) baxacağıq»
QA-DƏQİQ yekunu + QS-066…072 + təklif olunan düzəliş sırası [[Backlog]] başına yazıldı (sahib qərarı gözlənilir). Kod dəyişməyib. Test datası (QA-SEZON) yaddaşda qalır.

## [2026-10-21 · 30] qa | QA-DƏQİQ addım 3 (vizual): QS-070 (mənfi «Olacaq pul» yaşıl), QS-071 (rəqəm formatı), QS-072 (hər işçiyə rejimində borc briqada adına)
8 skrinşot (6 masaüstü, 2 mobil); panel rəqəmləri data ilə ✓. Kod dəyişməyib, yaddaşa yazı yoxdur.

## [2026-10-21 · 29] qa | QA-DƏQİQ addım 1–2: QS-067 (parsinka planı başqa bağdan azalır), QS-068 (ziyan formasında f1 partiyası), QS-069 (gizli); tərkib invariantı — sızma yalnız QS-066 yerində
Kod dəyişməyib, yaddaşa yazı yoxdur. Növbəti: addım 3 (skrinşotlu baxış).

## [2026-10-21 · 28] decision | Sahib: «dəqiqlik lazımdır mənə» → QA-DƏQİQ
QS-066 skriptdən yan keçdi (nəticə yoxlanırdı, ekran tərkibi yox). Qərar: (1) «adla bağlanma» sinif skanı (namizədlər 7689, 10556, 12929, 14948), (2) tərkib invariantı — hər ekranda qeyd aktiv bağa aiddir, (3) əsas ekranlara bir dəfəlik skrinşotlu baxış. CLAUDE.md QA qaydasına əlavə. Kod dəyişməyib. Növbəti sessiya: `hesabat/QA-SEZON - gediş.md` → «NÖVBƏTİ SESSİYA — QA-DƏQİQ».

## [2026-10-21 · 27] qa | QS-066 YÜKSƏK — kvartal materialları başqa bağdan qarışır (sahib skrinşotu)
QA-SEZON · Alma 1-ci cərgə detalında Məftil/Tros/Gripler/Anker iki dəfə: Quba Bağının baza qeydləri (id 4/6/7/9/10, f1) + kvartalın öz qeydləri. Səbəb: `kvMatRecs` (10556) və parsinka norması (7689) qeydi `loc` mətni ilə bağlayır, bağ yoxlanmır. Kod dəyişməyib (sahib: düzəliş sonra). Yekun hesabat yeniləndi: yüksək 2.

## [2026-10-21 · 26] qa | QA-SEZON M8 Yekun ✓ — QA-SEZON BİTDİ
18 ekran/rejim ölçüldü (Sahib, masaüstü): klik maks. 203 ms · renderVals 22–47 ms · DOM > 1 500 olan 6 ekran/rejim (ən ağırı «Bütün bağlar»: Bağlar 2 027, Məsrəf 2 064) — QS-034/062/064 sinfi. Yaddaş 536 758 bayt (~0,55 MB) · audit 1 795 · JS-ERR 0. Yekun: `hesabat/QA-SEZON - yekun hesabat.md` — 64 tapıntı (açıq 60: yüksək 1 · orta 24 · aşağı ~23 · sual 15). Kod dəyişməyib (sahib: «hələ düzəliş yox, yalnız QA»). Növbəti: sahib düzəliş sırasını seçir.

## [2026-10-21 · 25] qa | QA-SEZON M7 Rol turu ✓ · QS-064, QS-065
JS-skript (rol = `setState({email})`): Operator / Aqronom / Mühasib / Baxış — view-qapısı ✓ · pul maskası ✓ (Operator yalnız günəmuzd haqqı, Aqronom ₼ 0) · Baxışda yazı düyməsi 0, satış + ödəniş + 2 birbaşa yazı BLOK, audit +4 «rədd edildi» · bağ əhatəsi f1/«all» qaytarılır ✓ · mobil 9 ekran ✓. Tapıntı: QS-064 Xərc tabı DOM 1 718–2 355 · QS-065 sual (Mühasib Maliyyədə «baxır»). Ölçü: 536 630 bayt · audit 1 794 · JS-ERR 0. Kod dəyişməyib. Növbəti: M8 Yekun.

## [2026-10-21 · 24] qa | QA-SEZON M6 Sezon bağlanışı ✓ · QS-060…063
JS-skript: meyvə mayası + ±20% amber (MS-110 ilə Golden +23% / Fuji −30%) ✓ · proqnoz 18 000 ₼ ✓ · 8 CSV ekranla tutuşdu ✓ (çiləmə jurnalı 5 sətir) · Gilas sezonu 31.08 bağlandı · dövr kilidi 31.08: 4 yazı + 1 ləğv blok ✓, səbəbli açıldı. Tapıntı: QS-060 sezon bağlanandan sonrakı lotsuz satış yeni sezona düşür (xəbərdarlıq yox) · QS-061 kilid «23 qiymətsiz partiya» yalançı (ağac + infrastruktur) · QS-062 Maya DOM 1 714 · QS-063 sual (proqnoz vs fakt gəlir). Ölçü: 535 453 bayt · audit 1 787 · mobil ✓. Kod dəyişməyib. Növbəti: M7 Rol turu.

## [2026-10-21 · 23] fix | QS-057 bağlandı (sahib: «lazımdırsa icazə verilsin, yoxsa datanı köçürə bilmərik»)
Nisyə ödəniş tarixi: < satış tarixi → sərt blok · keçmiş amma ≥ satış tarixi → amber + məcburi səbəb ≥5 (`giDueLate`, `dueLateReason`, audit). Səbəb: dəftərdən köçürülən vaxtı keçmiş borc uydurma gələcək tarixlə yazılsaydı gecikmə siqnalı yaranmazdı. JS test: 4 ssenari PASS · GS-040 → «Gecikmiş alacaq — nisyə» ✓ · reload sonrası JS-ERR 0 · mobil 390px ✓. Mobil ×4 batch rebuild mərhələ sonunda.

## [2026-10-21 · 22] qa | QA-SEZON M5 Satış ✓ · QS-056…059
JS-skript (harness: `QA.sale/payIn/shipClose`): GS-031…039 — nağd, nisyə, beh (ÖD-071), ixrac + tara (avto MS-109 160 ₼), PHI/MRL ixrac, lotdan qarışıq FIFO (LT-009), LT-010-dan 5 t, Williams > yığım amber, köhnə qeyd; ödəniş al hədəfli/ümumi/artıq (ÖD-072…074); GS-034 göndərmə bağlandı. Kassa 2 310 → 20 110 ✓. Tapıntı: QS-052 satışa yayılır (hər Golden/Fuji satışında yalançı PHI səbəbi) · QS-056 lotdan satış > yığım formada səssiz · QS-057 sual (gecikmiş alacaq retro yazılmır) · QS-058/059 aşağı. Ölçü: 531 320 bayt · audit 1 771 · rv 28 ms · mobil ✓. Kod dəyişməyib. Növbəti: M6.

## [2026-10-21 · 21] fix | QS-053 bağlandı (sahib: «təsdiq edirəm»)
`confirmFinalize`: status ≠ «gözləyir» → toast + modal bağlanır; 400 ms `_cfLock` (drawerSave nümunəsi). JS test: ikiqat çağırış → 1 haqq qeydi (Sİ-094 / MS-107) ✓ · tamamlanmışa təkrar → blok ✓ · blok → səbəbli təkrar cəhd (Sİ-095) ✓. Audit 1 752. Mobil ×4 batch rebuild mərhələ sonunda (qayda 21.09).

## [2026-10-21 · 20] qa | QA-SEZON M4 Yığım ✓ · QS-052…055 · QS-053 YÜKSƏK
JS-skript: çox sortlu yığım (Sİ-089…093), PHI səbəb + «Partiya həll edildi», «yığım bitdi» → təkrar yığım səbəbi, lot LT-009/010 + bağlama avto-ziyan + yenidən açma (R-42). **QS-053:** `confirmFinalize` status/kilid qoruyucusuz → ikiqat çağırışda işçi haqqı 2 dəfə (artefakt MS-103/105 UI ilə ləğv). Orta: QS-052 (yığımdan sonrakı dərman PHI verir), QS-054 (lot yığımı yoxlamır, 99 999 kq → 21 608 ₼ ziyan). Ölçü: 516 116 bayt · audit 1 748 · rv 41 ms. Mobil ✓. Kod dəyişməyib. Növbəti: M5 Satış.

## [2026-10-21 · 19] qa-data | Köhnə snapshot `__qaBak1021` silindi (sahib: «heç nəyə təsir etməyəcəksə sil»)
Yoxlama: kodda istinad yoxdur, 21.10·7 test surəti. Sahib konsoldan sildi. Sonra: açarlar `shoomlaDemo.v1` + `agriUserData.v1` · localStorage 943 916 → 532 123 bayt · audit 1 728 (toxunulmayıb ✓).

## [2026-10-21 · 18] qa | QA-SEZON M3 ✓ · QS-046…051
JS-skript: alış nağd/nisyə (MA-022/023, kassa bloku) · transfer TR-004 (FIFO, borc 120 ₼) · material silmə bloku (qalıqlı blok, qalıqsız silindi) · yanacaq (çən, alış, verilmə + Sİ, kənar, sayım) · texnika baxımı · Məsrəf ümumi + kvartal/sort/cərgə bölgüsü (MS-098/099) · kassa sayımı (KS-021/022) · ziyan + son 14 gün. Kassa QA-SEZON 2 310. Mobil 390px ✓. Ölçü: 503 206 bayt · audit 1 728 · rv 27 ms. Kod dəyişməyib. Orta: QS-047 (çən tutumu yoxlanmır), QS-049 (baxım hədəfi boş xana ilə silinir). Növbəti: M4 Yığım.

## [2026-10-21 · 17] qa | QA-SEZON M3 davamı (yarımçıq) · QS-039…045
JS-skript: Aqronom AQ-007…010 (bloklar 3, gecikmə → iş → avto «icra olunub», doza səbəbi, təkrar/təsirli, görülüb) · fertiqasiya Sİ-087 (su + doza −96%) · davamiyyət (pəncərə bloku, retro avto-təsdiq, iş ↔ davamiyyət bloku) · REI plan amber + tamamlama səbəbi · Suvarma modulu (qrafik/jurnal/ləğv/sonlandır/Təkrarla/Sil, göl saatı 16,5 ✓) · maaş (kassa bloku, qismən, veriləcək, avans çıxma, işdən çıxma). Kassa QA-SEZON 3 155,50. Ölçü: 490 967 bayt · audit 1 704 · rv 25 ms. Kod dəyişməyib. Diqqət: QS-040 (adam-gün cəmlənmir) və QS-045 (avanslı maaş xanası) — pul. Növbəti: alış/transfer/material silmə.

## [2026-10-21 · 16] qa | QA-SEZON M3 başladı (yarımçıq) · QS-037 YÜKSƏK, QS-038
Harness: `QA.op` / `QA.done` / `QA.fw`. 11 iş qeydi (Sİ-075…084, 1 qrup) — günəmuzd (kişi/qadın), aylıq, işə görə briqada / hər işçiyə, texnika+sürücü, materiallı/materialsız, müşahidə, suvarma; 7 blok PASS. **QS-037:** cərgə işində ödəniş vahidi defolt «ağac» → Ot biçini 15 200 ₼ kassadan verildi, siqnal yox. QS-038: suvarma 0 m³. Kod dəyişməyib. Qalan M3 siyahısı gediş faylında.

## [2026-10-21 · 15] qa | QA-SEZON M2 Əkin ✓ · QS-035, QS-036
JS-skript (`QA.plant/loss/lossUndo/kvDel`): 12 retro əkmə + 1 yeni (ting 2 000 → 80 ✓) + tozlandırıcı · 4 blok ssenarisi PASS · itki 2 + ləğv 1 + köçürmə 1 ✓ · boş kvartal silindi, əkməli kvartal arxivə ✓. Tapıntı: QS-035, QS-036 (hər ikisi aşağı). Ölçü: 456 375 bayt · audit 1 645 · Bağlar & Torpaq DOM 1 584 · rv 82 ms. Kod dəyişməyib. Növbəti: M3.

## [2026-10-21 · 14] qa-infra | QA köməkçisi `hesabat/qa-harness.js` + funksiya xəritəsi (sahib: token qənaəti)
`QA.*`: go · m (ölçü) · mobile (390px) · kv · plant · loss / köçürmə · lossUndo · kvDel · mat · buy. Yükləmə sətri və M2 xəritəsi (addım → köməkçi → kod sətri → state) gediş faylının başında. Smoke ✓ (yazısız: 40 kv, handler-lər var, rv 21 ms). Kod dəyişməyib. ⚠ Prompt qaydası «QA zamanı kod düzəldilmir» — 21.10·11 (sahib təsdiqi ilə) və 21.10·13 «Borclar» fix (təsdiqsiz, mənim səhvim) bu qaydadan kənara çıxıb.

## [2026-10-21 · 13] qa+fix | QA-SEZON M1 mobil tur ✓ (JS, 390px iframe) + İdarə paneli «Borclar» daşması düzəldi
Üsul: istifadəçi preview-da 390×844 iframe, login `setState({loggedIn:true})` ilə (yaddaşa yazı YOX — storage qoruyucusu ana səhifəni yeniləməsin; ilk cəhddə iframe «Daxil ol» audit yazdı → ana səhifə yeniləndi, audit +1, zərərsiz). Masaüstü brauzerdə `pointer:coarse` qaydaları işləmir → həmin 3 qayda iframe-ə əl ilə yeridildi (telefonu təqlid). 12 modul (40 kvartal datası ilə): toxunma hədəfi <44px **0** ✓ · üfüqi daşma yalnız **İdarə paneli** (430 > 381 px — «Borclar» sütunu: grid `1fr` = minmax(auto) uzun sətrə görə genişlənirdi). Fix: `blocksRow`/`borcGrid` → `minmax(0,1fr)` + sütuna `min-width:0` (masaüstü nisbəti eyni). Təkrar: QA-SEZON və «Bütün bağlar» 381 = 381 ✓. DOM mobil: Bağlar & Torpaq 1 526 · Audit 1 457 · Xəbərdarlıqlar 1 041 (QS-034, M2-dən sonra). Növbəti: **M2**.

## [2026-10-21 · 12] qa | QA-SEZON pillə 25 → 40 kvartal ✓ (ölçü) · QS-034
JS-skript (`kvForm` → `kvMatSkip` → addım 4 → `drawerSave`), bağ QA-SEZON, hamısı Mülkiyyət, materialsız. 30 yeni kvartal (60–150 cərgə; 6 məhsul) → **40 kvartal / 3 250 cərgə**. Nömrələmə məhsul daxilində avto ✓ (Alma 4…11-ci). Yaratma 1,6 → 2,7 s/kvartal (yavaş artır). Ölçü pillə 25 / 40: `agriUserData.v1` 437 639 / 447 524 bayt (+~660 bayt/kvartal) · localStorage cəmi 0,88 / 0,89 MB (yedək daxil) · audit 1 606 / 1 621 · renderVals 32 ms · DOM: İdarə paneli 495 · **Bağlar & Torpaq 1 204 / 1 624 ⚠ (QS-034)** · kvartal 120 cərgə 1 432 · Xəbərdarlıqlar 792 / 1 047 · Əkmələr 995 · Əməliyyatlar 374 · üfüqi daşma yox. Sahib qeydi: yedək açarı problem deyil (5 MB limitin ~18 %-i). **Sahib qərarı: QS-034-ə hələlik toxunulmur, M2-dən sonra yenidən ölçülür.** Növbəti: mobil tur (M1 sonu, JS: ≤480px daşma/hədəf) → M2. Kontekst dolanda yeni sessiyada davam.

## [2026-10-21 · 11] ui+qa | Texnika «Redaktə» (QS-033, sahib: «1-cini elə») + QA-SEZON M1.11 sürücü ↔ texnika ✓
Tapıntı: sürücü yalnız yaratmada seçilirdi, redaktə yox idi [Əminəm]. Kod: özügedən texnika detalında «Redaktə» → eyni modal redaktə rejimində. Dəyişən: sürücü · növbəti baxım · norma L/saat · müayinə · çiləyici tutumu. Dəyişməyən (amortizasiya/motor-saat tarixçəsi qorunsun): ad, sinif, növ, alış ili/qiyməti, ömür, başlanğıc sayğac. Audit «redaktə» — sahə: köhnə → yeni; dəyişiklik yoxdursa yazılmır. Sürücü siyahısı texnikanın öz bağından. Keçmiş iş qeydləri öz sürücüsünü saxlayır.
QA (JS, real QA-SEZON datası): MTZ-1 → Kamran · MTZ-2 → Fərid · GAZ → Kamran · Kombayn → Fərid ✓ · alış qiyməti/sayğac toxunulmadı ✓ · boş redaktə → audit yox ✓ · MTZ-1 norma 5 + müayinə 01.11.2026 → audit düzgün ✓. Audit 1 584 → 1 590 (+1 giriş +5 redaktə) · DOM Texnika 481. ⚠ `__qaBak1021` hələ qalır. Növbəti: pillə 25/40 + ölçülər.

## [2026-10-21 · 10] ui | İnventar ↔ tara oxşar ad: amber + məcburi səbəb (sahib: «et»)
Sahib qərarı (21.10·9 sualına): qadağa yox, bağlantı v2 — xəbərdarlıq. Səbəb: ad uyğunlaşdırması etibarlı deyil (sərt blok ya buraxar, ya səhv bloklayar); iki modulun hesab modeli fərqlidir (FIFO partiya vs say/depozit/amortizasiya). Kod: `_simNm` (ortaq ≥4 hərfli söz, kök = ilk 5 hərf, ümumi sifətlər xaric) · Tara → «Tara növü» (yeni) İnventar materialına oxşar → amber + səbəb ≥3 hərf, auditdə «⚠ … səbəb» · Reyestr → yeni İnventar materialı tara növünə oxşar → eyni (Gübrə-dərman/Ting-də yox) · tara formasına qayda sətri. QA (JS, snapshot→bərpa bayt-dəqiq ✓): tara oxşar → boz düymə/blok/səbəb «ab» boz/səbəblə yazıldı + audit ✓ · material oxşar → blok + audit ✓, dərmanda xəbərdarlıq yox ✓ · `_simNm`: qayçı/qayçısı ✓, yeşik/yeşiklər ✓, damcı borusu↔plastik yeşik yox ✓, metal↔metal yox ✓. Məhdudiyyət: 3 hərfli sözlər («Bel») tutulmur. v2: Alışda «Tara» seçiləndə birbaşa Tara modulu.

## [2026-10-21 · 9] qa | QA-SEZON M1.10 tara ilkin qalıq ✓
JS-skript (`taraOpenType` → `ttSave`), bağ QA-SEZON: 4 tara növü — Plastik yeşik 400×3,50 · Karton qutu 1000×0,80 · Taxta yeşik 150×6 · Paletka (ilkin yox) 12 ₼. Qəbz TA-029…031 `sayim ilkin:1` ✓. Blok ✓: ilkin 50 qiymətsiz · ilkin −5 · dublikat «qa-s PLASTİK…». UI: «Bizdə 1550 · 3 növ» ✓, cədvəl say/qiymət ✓ (dəyər 3 100 ₼ — əl hesabı). Audit +4 (1575) · `agriUserData.v1` 425 417 bayt · DOM Tara 559. Sual (tapıntı deyil, [Ehtimal]): «QA-S Yeşik» həm İnventar materialı (Anbar dəyəri), həm tara növü ola bilir → eyni əşya iki yerdə dəyərləndirilə bilər — sahib qərarı lazım. Skript zamanı səhifə özü login ekranına qayıtdı (səbəb aydın deyil; data itməyib ✓). Kod dəyişməyib. Növbəti: sürücü↔texnika.

## [2026-10-21 · 8] qa | QA-SEZON M1.9 yığcam təkrar ✓ (sahib seçimi: ~12 material + ~15 partiya)
Reyestr: 12 QA-S material (5 dərman PHI/REI/doza · 2 gübrə · 2 ting · 4 inventar), JS-skriptlə `caSave`. Alış 16 ssenari (`drawerSave`): 11 yazıldı (2 nağd · 2 köçürmə · 1 keçmiş tarixli nağd · 4 nisyə: dueDate var/yox, beh 100 · 2 köhnə qeyd) + 1 yararsız · 4 blok ✓ (overdraft · beh=cəmi · keçmiş due · təchizatçısız nisyə). Tutuşdurma: kassa 25 000 → **22 715 ✓** · anbar **13 721 ₼ ✓** · nisyə 10 860 − beh 100 = verəcək **10 760 ✓** · audit 1 543→1 569 (+1 giriş +12 reyestr +12 alış +1 beh ÖD ✓) · localStorage 423 166 bayt.
Tapıntı təkrarı: **QS-027 qalır** (köhnə qeyd alışında `buy:null` → tarix 10.03, Tip «Sərmayə», təchizatçı itir; qeydin tarixi YOXDUR → FIFO sırası təxmini) · **QS-029 qalır** (15.01 nağd alış qəbul olundu; kassa 01.03-də açılıb → 15.01-də tarixi qalıq −150) · **QS-031: «-3» indi XƏTA ilə bloklanır ✓ (16.10 fix); PHI «0» hələ də itir** (`phi:undefined` — «0 gün» ilə «yazılmayıb» fərqlənmir). Skript artefaktı: «QA-S Ting Gilas Gisela» crop seçilmədən yazıldı → «Alma» (UI-da select ilk dəyəri göstərir — bug deyil [Ehtimal]) → ☑ redaktə ilə «Gilas»-a düzəldildi (sahib icazəsi, audit). Kod dəyişməyib. ⚠ Yedək açarı `__qaBak1021` (~411 KB) qalıb — sahib icazə verdi, amma sistem silməni bloklayır — sahib əllə silməlidir (DevTools → Application → Local Storage). Növbəti: tara ilkin qalıq.

## [2026-10-21 · 7] insident | QA-SEZON M1.9 datası yaddaşdan İTİB
Sessiya başında yoxlama: Anbar «0 qiymətli partiya», Gübrə-dərman 0 qeyd, QA-S material 0. `agriUserData.v1` 411 654 bayt (M1.9 sonu 450 920 idi) · audit 1 542 (1 628 idi) = M1.8 sonu 1 539 + 3 «giriş etdi» (15:17 · 15:19 · 15:24). Səbəb [Ehtimal]: M1.9-dan ƏVVƏL açılmış başqa səhifə (login ekranında qalan tab) «Daxil ol» ilə öz köhnə yaddaşını bütöv yazdı — `persistUser` bütün state-i yazır, digər tabın yazısını yoxlamır [Əminəm, kod 7429–7431]. Yedək yoxdur (`uploads/test.json` köhnədir). M1.1–M1.8 qalıb. Bu sessiyada data dəyişməyib (snapshot → bayt-dəqiq bərpa → reload). Sahib qərarı (21.10·7): başqa açıq tab yoxdur (preview paneli də ayrıca səhifədir — ehtimal mənbə) → **storage hadisəsi qoruyucusu əlavə edildi**: başqa səhifə `agriUserData.v1` yazanda bu səhifə avtomatik yenilənir. **QA üsulu dəyişdi:** hibrid (skrinşotlu klik turu) ləğv, yalnız JS-skript (CLAUDE.md). Növbəti: M1.9 skriptlə yenidən qurulur (köhnə partiya siyahısı sənədlənməyib → yeni rəqəmlər, tutuşdurma yenidən).

## [2026-10-21 · 6] qa | QA-SEZON M1.9 ilkin anbar ✓
Reyestr: 32 QA-S material (11 dərman PHI/REI/doza · 6 gübrə · 5 ting · 11 inventar/tara) + 1 sınaq · Alış 55 partiya (27 köhnə qeyd · 23 nisyə · 5 nağd) → Anbar 46 528 ₼ ✓ · kassa 23 960 ✓ · verəcək 30 672 ✓. Tapıntı QS-027…032 (əsas: QS-027 köhnə qeyd alışında tarix/Tip/təchizatçı itir → FIFO; QS-029 keçmiş tarixli nağd alış tarixi mənfi qalıq yaradır; QS-031 PHI 0 itir, «-3»→3). Kod dəyişməyib. Audit 1 540→1 628 · localStorage 479 837 bayt · DOM Anbar 1 254. Növbəti: tara ilkin qalıq.

## [2026-10-21 · 5] qa | QA-SEZON M1 davamı (yarımçıq)
İcarə şərtləri 4 kvartal (hesab ✓, amber/qırmızı ✓) · maliyyə kat. 5 (biri «Əmək» Gəlir — QS-018) · kassa icazəsi 3 nəfər · istifadəçi 4 + rol «QA-S Baxış» · ilkin sərmayə 250 000 (köhnə qeyd) · KS-019 +60 000 · SR-007 (borc 18 500) · SR-008 (25 000) · ÖD-066 (10 000 hədəfli) → kassa 25 000 ✓. Yeni tapıntı QS-016…026 (əsas: QS-023 — sistem istifadəçisinin kassa icazəsi ödəniş formasında işləmir; QS-020 tək-bağ əhatəsi). QS-012 bağlandı. Kod dəyişməyib. Audit 1 497→1 539 · localStorage 440 187 bayt. Növbəti: ilkin anbar.

## [2026-10-21 · 4] qa | QA-SEZON M1 — qurulum (yarımçıq, davamı növbəti sessiyada)
Bağlar QA-SEZON `uf1792578915586` + QA-SEZON-2 `uf1792578918311` (bağ limiti 4→7 UI lisenziya açarı ilə, audit) · məhsul/sort (6 məhsul) · iş növləri + normalar · vahid · 7 günəmuzd · 10 aylıq + 2 sürücü · 8 alıcı / 5 təchizatçı / 3 torpaq sahibi · 6 texnika · 3 göl · 10 kvartal. Tapıntılar QS-001…014 (`hesabat/QA-SEZON - tapıntılar.md`); səhvən yaranan «qa-bağ» bağı (QS-001). Yaddaş 0,43 MB · audit 1 496 · JS-ERR 0. Gedış: `hesabat/QA-SEZON - gediş.md` → «QALIR (M1)».

## [2026-10-21 · 3] qa-data | Köhnə test datası SİLİNDİ (sahib: «əvvəlki test datasını sil») + QA-SEZON hazırlığı
Silindi (yalnız sənədli test qeydləri): bağ `ufqa50` + 50 kvartal `qa50k*` + 2 göl `qa50g*` + 50 qrafik + 693 jurnal · Sİ-075…Sİ-091 (17, `qaSeed`) · MS-080…MS-091 (12, `qaSeed`) · davamiyyət `qaAtt20`. Toxunulmadı: «Test» və «QA-Bağ» bağları (24.09 qərarı — sıfırlamaya qədər qalır), real suvarma qrafiki/jurnalı (1 + 2), audit. Nəticə: 559 448 → **370 932** bayt, audit 1 413 = 1 413, qalıq iz 0, səhifə yeniləndi. Yedək: `sessionStorage.__qaDelPre` (tab bağlananda silinir).
QA-SEZON sahib qərarları: yeni bağ «QA-SEZON» yaradılır, real dataya toxunulmur · ölçü pillə-pillə (10 → 25 → 40 kvartal, hər pillədə yaddaş + DOM) · Aqronom tapıntıları «spesifikasiyaya sual» kimi · Product Overview M8-də yenilənir.

## [2026-10-21 · 2] ui | Sahə işləri jurnalında PHI nişanı + süzgəc (sahib: «hamısını elə, baxaq»)
Tapıntı: «norma altı» və «doza kənarı» çipləri jurnalda və süzgəcdə ARTIQ var idi, yalnız PHI detalda gizli idi. İndi status altında amber **⚠ PHI** (üstündə izah, klik → detal); həll ediləndən sonra boz «PHI · həll edildi». Status süzgəcinə «PHI pozulmuş» əlavə olundu. Tamamlamada PHI xəbərdarlığı + məcburi səbəb əvvəldən var idi (`cPhiWarn`).
**Test datası (⚠ silinməli, `qaSeed:1`):** Sİ-091 (20.10, Alma 1-ci kv, yığım 20 kq Fuji) — PHI + norma altı + doza kənarı birlikdə; Sİ-085-dən klonlanıb, audit yazılmayıb.
**Klik tur:** ① Sahə işləri → Sİ-085 sətrində amber «PHI» ② üstünə gəl → mesaj ③ klik → detal açılır ④ Sahib «Partiya həll edildi» → çip boz ⑤ status süzgəci «PHI pozulmuş» → yalnız həmin qeydlər.

## [2026-10-21 · 1] fix | Modal fon kliki + «Yeni iş qeydi» çökməsi (sahib skrinşotu)
- **Çökmə:** 20.10·10 F14 «Ləğv et → qaralama sil» `opForm:null` qoyurdu; render `of.farm` oxuyanda `Cannot read properties of null (reading 'farm')` — səhifə ağ qalırdı. İndi bağlananda TƏZƏ boş forma qurulur (bağ saxlanır, bugünkü tarix) + `of` üçün null-qoruyucu.
- **Fon kliki:** 74 modal/drawer-in fonuna klik artıq pəncərəni BAĞLAMIR (yarımçıq forma itmirdi deyə — sahib istəyi). Bağlamaq yalnız «×» / «Bağla» / «Ləğv et» ilə.
Yoxlama: forma aç → fona klik (açıq qalır) → «Ləğv et» → yenidən aç: xəta yox, JS-ERR 0.

## [2026-10-20 · 11] qa-data | Sahə işləri TEST qeydləri qaytarıldı (sahib: «baxım, deyəndə silərsən») — ⚠ SİLİNMƏLİDİR
16 iş qeydi Sİ-075…Sİ-090 (`qaSeed:1`, id `qaV*`, plan «QA-V…»): V1 dərmanlama+texnika+aqreqat · V2 gübrələmə 2 kvartal (biri ləğv) · V3 fertiqasiya · V4 işə görə ₼/cərgə · V5 fakt 0 · V15 hər işçiyə ayrıca · V6 parsinka · V7 materialsız · V8 ot biçini · V9 yığım 2 sort + PHI · V10 scouting yarımçıq · V13 aylıqlar (20.10) · V14 sürücü · V16/V17 gözləyən (Tamamla sınamaq üçün). 12 Məsrəf qeydi MS-* (`qaSeed:1`) + davamiyyət 20.10 (`qaAtt20`). Audit YAZILMAYIB; anbar qalığı azalmayıb (material sətirləri yalnız qeyddədir). Snapshot `sessionStorage.__qaSeedSnap` (541 267).
**Silmə:** fwList / userFin / userAttendance-dan `qaSeed` işarəlilərini süzmək.

## [2026-10-20 · 10] fix | Sahə işləri QA tapıntıları düzəldi (sahib: «razıyam, düzəlt hər şeyi»)
- **F8** Onluq xanalar vergül qəbul edir (`type=text inputmode=decimal`, `_pnum`): fakt, sort kq, sərf, məhlul L, çən, ağac sayı, bölgü miqdarı, motor-saat, yanacaq, işə görə qiymət, işçi tarifi (13 xana). Telefonda rəqəm klaviaturası.
- **F6** Fertiqasiyada material siyahısı yalnız gübrə/dərman (`matCatOf==='gubre'`); boş anbar mətni ayrıca. **F5** Fertiqasiyada «Materialsız tamamla» gizli, qapı mətni «suya qatılan gübrə/dərman məcburi».
- **F1** 0 nəfərlik boş işçi sətri qeydə düşmür. **F2** Aylığa keçəndə seçilmiş işçi adı (Reyestrdə varsa) qalır.
- **F9** Qiymət vergüllə «1,5 ₼». **F10** «İşi tamamla» rəngi: yığım-bitdi səbəbi, bağlı sezon səbəbi, suvarma saatı da nəzərə alınır. **F11** Müşahidə: «Müşahidə yarımçıq qeyd edildi / tamamlandı». **F12** Səhər formu səssiz blokda toast səbəbi deyir (sort×cərgə, cərgə, işçi).
- **F13** Tabel: işə yazılan günəmuzd adam-gün gələnlərin 1,5 qatından çoxdursa amber «haqq təkrar sayıla bilər». **F14** Formada «Ləğv et» / bağla → qaralama silinir.
Yoxlama: Sİ-090 Tamamla «12,5» → 288 ağac × 0,3 = 86,40 ₼; JS-ERR 0.

## [2026-10-20 · 9] qa | Sahə işləri — BÜTÜN variantlar klik turu (snapshot → test → bayt-dəqiq bərpa)
Snapshot `sessionStorage.__qaSI` (541 139, demo suvarma datası daxil). 14 variant real kliklə:
- **V1 Dərmanlama** + texnika + aqreqat · material 2 L · məhlul/çən · tövsiyəsiz səbəb · motor-saat/yanacaq · verildi → MS-080 100 ₼ ✓
- **V2 Gübrələmə 2 kvartal** (qadın 3×20) → 60 ₼ ÷ 2 = 30/30 ✓ · materialsız + səbəb · veriləcək borc ✓
- **V3 Fertiqasiya** — saatsız blok ✓ · materialsız blok ✓ · fakt > cərgə sayı blok ✓ · göl+2 saat+material → tamamlandı ✓
- **V4 Budama işə görə ₼/cərgə** 20 × 1,5 = 30 ₼ ✓ · qiymət yaddaşı (yeni qeyddə 1,5 + vahid avto) ✓
- **V5 işə görə fakt 0** → pulsuz bağlandı ✓ + norma altı səbəbi ✓
- **V6 Parsinka** 40 ədəd anbardan ✓ · **V7 İplə bağlama** metr, materialsız, borc ✓ · **V8 Ot biçini** «Bütün kvartal · 65 cərgə» (boş cərgələr daxil) ✓
- **V9 Məhsul yığımı** Fuji 120 + Golden 80 = 200 kq ✓ · PHI xəbərdarlığı (V1 dərmanından, 14 gün) + səbəb ✓ · «yığım bitdi» sort səbəbi ✓
- **V10 Scouting** nəticəsiz blok ✓ → yarımçıq ✓ · **V11 Ləğv** səbəbsiz boz → səbəblə ləğv, audit ✓ · **V12 sort×cərgə** «Fuji 1–5-də yoxdur» blok ✓
- **V13 aylıq maaşlı bu gün**: davamiyyətsiz blok ✓ → davamiyyət yazıldı → günəmuzd 4 nəfər davamiyyətdə yoxdur blok ✓ → aylıqlarla saxlandı, haqq yox, iştirak çipi avto ✓
- **V14 texnika + sürücü** 2,5 m-saat × 2 ₼ = 5 ₼ ayrıca borc (MS-090) ✓
**TAPINTILAR:** F1 boş aylıq sətir (0 nəfər) silinmir, qeydə «+ Daimi briqada» kimi düşür · F2 «Aylıq maaşlı»ya keçəndə seçilmiş ad silinir · F5 Fertiqasiyada «Materialsız tamamla» görünür (blok var, seçim lazımsız) · **F6 Fertiqasiyada istənilən material seçilir, defolt ilk anbar maddəsi (Parsinka)** · **F8 vergüllü rəqəm səssizcə BOŞ qalır: işə görə qiymət, motor-saat (type=number)** · F9 «1.5 ₼» nöqtə ilə · F10 «yığım bitdi» səbəbi boşkən düymə yaşıl · F11 yarımçıq bağlananda toast «İş tamamlandı» · F12 sort×cərgə blokunda toast yoxdur · F13 [sual] tabel 19.10: «gəldi 4 kişi» — «işdə 40 adam-gün» (10 ayrı qeyd eyni briqada) · F14 [sual] formada «Ləğv et»dən sonra qaralama qalır (V12 sortu V13-ə keçdi).
**Bərpa: EQ true (541 139 = 541 139), audit 1400, QA qeydləri yoxdur, səhifə yeniləndi.**

## [2026-10-20 · 8] ui | Suvarma: süzgəc + bitmiş qrafik (Təkrarla / Sil) + Göllər eni (sahib)
- **Süzgəc** (Qrafik + Jurnal, ortaq): axtarış (kvartal · məsul · qeyd · göl · səbəb) · meyvə bağı (Alma bağı…) · tarix aralığı · «Təmizlə». Jurnalda süzgəc cəmi «Süzgəc: N suvarma · X saat». Xəbərdarlıqlar süzgəcdən asılı DEYİL.
- **Qrafik statusu:** Aktiv (defolt) · Bitmiş · Hamısı — «Müddəti bitib» və «Sonlandırılıb» defolt gizli. Bitmiş sətirdə **Təkrarla** (eyni kvartal/qayda/saat, bu gündən, əvvəlki müddət qədər — formada dəyişilə bilər) və **Sil** (təsdiq pəncərəsi; `status:'archived'` — siyahıdan çıxır, jurnal qeydləri və saatlar qalır, audit «qrafik silindi»). Kvartal sırası rəqəmlə (1, 2 … 10).
- **Göllər** tabı eni = Qrafik/Jurnal (1281 px ölçüldü); «Yeni göl» 44 px.
Yoxlama (demo bağ): Bitmiş + Gilas → 12 qrafik; Jurnal Alma · 10–12.08 → 21 suvarma · 47 saat; DOM 630; JS-ERR 0.

## [2026-10-20 · 7] qa-data | DEMO suvarma datası (sahib: «görünüşə baxım, sonra silərik») — ⚠ SİLİNMƏLİDİR
Bağ `ufqa50` «Demo — Böyük Bağ (50 kv)»: 50 kvartal `qa50k1…50` (Alma 18 · Armud 10 · Gilas 12 · Şaftalı 10), 2 göl `qa50g1/g2`, 50 qrafik `qa50p*` (01–03.08 → 31.08; 5-i 20.08-də sonlandırılıb), 693 jurnal qeydi `qa50l*` (avqust; ~5% buraxılmış, ~7% bir gün gec, 25 ləğvli). Audit yazılmayıb (birbaşa yaddaş). Sessiya snapshotu `sessionStorage.__qa50snap` (368 567).
**Silmə:** userFarms/userKvartals/userGoller/userIrrPlans/userIrrLog-dan `qa50`/`ufqa50` prefiksliləri süzmək (real qeydlər toxunulmur). Jurnal DOM 717 ✓.

## [2026-10-20 · 6] fix | Detal: hər ödəniş ayrıca + aylıq işdə «Günəmuzd 0 ₼» yox
«KİM» blokunda işə bağlı hər Məsrəf qeydi ayrıca: «İş haqqı · 480 ₼» / «Sürücü haqqı · 4 ₼» — kimə · verildi (ödəyən) / borc · MS-№. Hamısı aylıq maaşlıdırsa günəmuzd cəmi gizli, «Aylıq maaşlı — günəmuzd haqqı hesablanmır» görünür.

## [2026-10-20 · 5] change | «Fertiqasiya» SİSTEM iş növü + detalda işçi bloku birləşdi (sahib)
- **Fertiqasiya** (`sysTasks`): Sahə işlərində seçilir; su qrupu (göl + saat MƏCBURİ, Suvarma qrafikində «suvarılıb», Jurnal) + material MƏCBURİ — «Materialsız tamamla» bu növdə keçmir (toast: «gübrəsiz suvarma Suvarma bölməsində yazılır»); «Suya gübrə qatılıb» açarı bu növdə gizli (həmişə açıq). Reyestrdə söndürülə bilməz (`regOff` false); baza növüdür — silinmir, adı dəyişmir. Köhnə «Suvarma + material» və «Fertiqasiya (suvarma+dərman)» qeydləri toxunulmaz.
- **Detal:** yuxarıdakı «İŞÇİLƏR» bloku ÇIXDI; «KİM» blokunun altında tam enli **«İcra edənlər»** — hər sətir: ad · N nəfər · Kişi/Qadın · işə görə | X ₼/gün | aylıq maaşlı · məbləğ. Günəmuzd işdə «Günəmuzd haqqı» cəmi qalır.
**Klik tur:** ① Yeni iş qeydi → iş növü «Fert» → «Fertiqasiya» ② Tamamla → material sətri məcburi, «Suya gübrə qatılıb» açarı yoxdur ③ materialsız → toast ④ saat boş → toast ⑤ tamamlandıqdan sonra Suvarma qrafiki «Bu gün suvarılıb» ⑥ Reyestr → Əməliyyatlar → Fertiqasiya söndürülmür ⑦ detal → «İcra edənlər» (cinslə), yuxarıda işçi bloku yoxdur.

## [2026-10-20 · 4] ui | İş detalı: «KİM» bloku + «Davam et» banneri ÇIXDI (sahib)
Yeni blok (hər iş növü): **Məsul şəxs** (`resp`) · **İcra edən** (işçilər/briqada) · **Səhər yazan** + vaxt (audit «yaradıldı») · **Tamamlayan** + vaxt (audit «tamamlandı») · haqq varsa **Tapşırıq verən** + **Ödəyən** (bağlı Məsrəf qeydindən; borcdursa «hələ ödənilməyib · MS-№»). İşə görə blokundakı «tapşıran» təkrarı çıxdı. «Bu iş yeni günün qeydi kimi davam etdirilə bilər» banneri + «Davam et» düyməsi detaldan silindi (məntiq kodda qalır, çağırılmır). Real Sİ-073 ilə yoxlandı, JS-ERR 0.
**Tapıntı (sahibə sual):** Sahə işlərində «Fertiqasiya» iş növü YOXDUR. Səbəb: köhnə model «Fertiqasiya = Suvarma + material» idi (`legacyTasks`), 19.10·41-də «Suvarma» Sahə işlərindən çıxanda fertiqasiyanın giriş yolu da itdi — 19.10·42 qərarı («fertiqasiya Sahə işlərində qalır») kodda pozulub.
**Klik tur:** ① Sahə işləri → tamamlanmış iş → 👁 ② «KİM» bloku: məsul, icra edən, yazan, tamamlayan ③ haqlı işdə tapşırıq verən + ödəyən ④ aşağıda «Davam et» banneri yoxdur.

## [2026-10-20 · 3] ui | İş detalında İŞƏ GÖRƏ ÖDƏNİŞ bloku (sahib: «detal pəncərəsində bütün detal yazılmalıdır — oxunaqlı»)
Əvvəl detal işə görə işdə «4 nəfər × 0 ₼/gün · 0 ₼ · Günəmuzd haqqı 0 ₼» göstərirdi. İndi: işçi sətri «4 nəfər · işə görə», günəmuzd sətri gizli; yeni blok — 2 sütunlu kartlar: **Ağac başı qiymət** (0,30 ₼) · **Görülən iş (fakt)** · **Budanan cərgələr** (unikal say + «cərgə 1-10, 20-24») · **Ödənilən ağac** (əl ilə dəyişdirilibsə «hesablanan 1 050»); «Hər işçiyə ayrıca» siyahısı (ad · miqdar · ₼); yaşıl alt zolaq **Ümumi iş haqqı** + düstur («1 040 ağac × 0,30 ₼»); altında bağlı Məsrəf qeydi (MS-№ · verildi / veriləcək borc · tapşıran). Gözləyən işdə: qiymət + plan cərgələr + «Tamamlamada hesablanır». Fix: TDZ (`dPiece` elan sırası) — test zamanı tutuldu, real dataya yazı olmayıb (bərpa EQ, 366 112).
**Klik tur:** ① Sahə işləri → işə görə tamamlanmış iş → 👁 ② «İŞƏ GÖRƏ ÖDƏNİŞ»: qiymət, fakt, cərgələr, ağac ③ «Hər işçiyə ayrıca» varsa adlar + məbləğ ④ alt zolaqda cəm və düstur ⑤ MS-№ sətri ⑥ gözləyən işə görə işdə «Tamamlamada hesablanır» ⑦ telefonda kartlar bir sütuna düşür.

## [2026-10-20 · 2] fix | Reqressiya №2 tapıntıları (sahib: «qalan şeyləri elə»)
- **T1** Tamamla fakt xanası: sətir `flex-wrap` — input+vahid öz qrupunda (min 160px, 44px), «Plan qədər/Bütün kvartal» düymələri ayrıca, telefonda alt sətrə keçir.
- **T5 (sahib qaydası):** işə görə ödənişdə **fakt > 0 → haqq MÜTLƏQ > 0** (sərt blok + qırmızı mətn + toast); fakt 0 → pulsuz bağlana bilər. «Hər işçiyə ayrıca»da boş sətir də düyməni boz edir.
- **T4** «İşi tamamla» düymə rəngi blok şərtləri ilə uyğunlaşdı (cərgə aşımı, 0 ₼, boş bölgü sətri).
- **T3** Jurnal: işə görə sətri «İşə görə · 0,3 ₼/ağac»; tamamlanandan sonra ödənilən məbləğ + miqdar + «N işçiyə ayrıca»; kvartal altında ödənilən cərgələr.
- **T2 QƏRAR (sahib):** səhər formunda tək aralıq qalır; xəta mətni çoxlu aralığın Tamamlamada yazıldığını deyir.
- **T6** Suvarma «Yeni qrafik / Suvarma yaz / Suvarıldı / Sonlandır» 40 → 44px.
- **T8** Suvarma «Neçə saat» (qrafik + yazı) `type=number` → mətn + `inputmode=decimal` (`_pnum` vergülü qəbul edir). Səbəb: rəqəm xanası brauzer dilinə görə «1,5»-i səssizcə boş sayırdı.
- **T7 QƏRAR (sahib):** yığımsız sortun xərci meyvə mayasında QALIR.
**Klik tur:** ① telefon görünüşü → Sahə işləri → Tamamla: fakt xanası tam enlidir, «Bütün kvartal» alt sətirdə ② işə görə işdə fakt 10, ağac sayı 0 → qırmızı «haqq 0 ₼ ola bilməz», düymə boz, basanda toast ③ fakt 0 → tamamlanır ④ tamamlanmış işə görə sətri jurnalda məbləğ + «₼/ağac» ⑤ Suvarma → Yeni qrafik → saat «1,5» → önizləmə görünür ⑥ telefonda Suvarma düymələri 44px.

## [2026-10-20 · 1] qa | REQRESSİYA №2 — N4 · Suvarma gecikmə/ləğv · Ziyan · N1 · N3 · mobil (snapshot → test → BAYT-DƏQİQ bərpa)
Snapshot `sessionStorage.__qa2010` (365 728). Sahib təsdiqi: «tövsiyə etdiyin kimi» (N4 əvvəl).
**PASS:** N4 — iş növü qiyməti avto 0,3 ₼/ağac ✓; Tamamlamada cərgə «1-2 4-6 8-12 12-25» → **23** unikal cərgə / 1610 ağac (dəqiq) ✓ (19.10·36-dakı «24» nümunəsi səhv idi — 12 bir dəfə sayılır); əl ilə 1600 → amber + «Hesablanana qaytar» ✓; «Hər işçiyə ayrıca» Əli 1000 + Vəli 600 = 480 ₼ ✓; yaddaş: `pieceTreesCalc 1610 / Manual 1600 / pieceSplit`, MS-079 480 ₼ `paid:false`, audit üstünə (+3) ✓ · Ziyan — kvartal seçiləndə son 14 gün işləri + Məsul (Sİ-074 → Rəşad Hüseynov) ✓ · Suvarma — keçmiş başlanğıclı qrafik (14.10, 2 gündən bir) → «Gecikib: 18.10.2026…», başlıq «1 gecikmə», 🔔 +1 ✓; 18.10 tarixli yazı gecikməni bağladı ✓; ləğv → sətir xətli «LƏĞV — səbəb», il cəmi 6·5,5 → 5·4 saat, «Gecikib» geri qayıtdı ✓ · N1 Texnika tarixçəsi 2 iş · 8,5 saat · 30 L → 3,53 L/saat ✓ · N3 Alma 1 687 ₼ ÷ 15 kq = 112,41; Fuji +29%, Golden −24% ✓ · mobil Suvarma qrafiki — daşma yox ✓.
**TAPINTILAR (düzəliş sahib qərarı ilə):**
- **T1 [kritik, mobil]** Tamamla → «Axşam: faktiki kəmiyyət» xanası telefonda **31 px** en (vahid + «Bütün kvartal» düyməsi sıxışdırır) — əsas xana görünmür.
- **T2 [funksional]** Səhər formunda (və Xərc bölgüsündə) cərgə yalnız TƏK aralıq qəbul edir (`_opRowsBadOf`, `xcRowsBadOf`); «1-2,4-6» → qırmızı blok. Çoxlu aralıq yalnız Tamamlamada. Aşağı axın (fakt avto-doldurma 14417, /ha sahə 14595, sort×cərgə 13626, Məsrəf `lines.rows`) da tək aralıq fərz edir.
- **T3 [UX]** Jurnalda işə görə sətri «0 ₼ · 4×0 ₼» göstərir; tamamlanandan sonra da «cərgə 1-25» (ödənilən cərgələr fərqli idi).
- **T4 [UX]** «İşi tamamla» düyməsi boz rəngdə görünür, amma aktivdir (ödəniş bölməsi doldurulanda).
- **T5 [risk]** «Hər işçiyə ayrıca» cəmi 0 olanda Tamamla aktivdir → haqq 0 ₼ ilə bağlana bilər (yalnız amber).
- **T6 [mobil]** Suvarma «Yeni qrafik/Suvarıldı/Sonlandır» 40 px (qayda ≥44).
- **T7 [sual]** N3: yığımı olmayan sortun xərci (Gala 100 ₼, 0 kq) meyvə mayasına daxildir → 112,4 (Gala-sız 105,8).
- **T8 [kiçik]** Suvarma «Neçə saat» `type=number` — vergüllü «1,5» bəzi brauzerlərdə boş qalır.
**Bərpa: EQ true (365 728 = 365 728), audit 1382, Sİ-075/MS-079/QA qrafiki yoxdur, səhifə dərhal yeniləndi.** `__qa2010` sessionStorage-dadır (tab bağlananda silinir; localStorage-a yazılmayıb). Qalan: N2 İlkin sərmayə turu.

## [2026-10-19 · 46] meta | Sessiya bağlanışı — 20.10-a
Sahib: «dəyişiklikləri wiki-yə yaz, sabah davam edək». Yazıldı: Backlog «▶ 20.10 — BURADAN BAŞLA» · Decisions 19.10 (meyvə mayası, baxım bloku, texnika kartı) · Suvarma qəbul meyarları sənədi (təsdiqli). Real data toxunulmayıb (reqressiya bərpası EQ true). Kanonik = `agri FMS.dc.html`; `mobil/` 19.10 dəyişikliklərindən GERİDƏDİR.

## [2026-10-19 · 45] qa | REQRESSİYA №1 — Suvarma yekun klik turu (snapshot → test → BAYT-DƏQİQ bərpa)
Snapshot `sessionStorage.__qa1910b` (365 728 bayt). Real kliklər (iframe, Sahib): ① menyu «Suvarma & Göllər» açılır, başlıq+3 tab ✓ ② Yeni qrafik (Alma 1-ci kv · 2 gündən bir · 2 saat · bu gün) → toast, sətir ✓; həmin gün sahibin öz suvarması olduğu üçün çip «Bu gün suvarılıb», başlıq «suvarma günü yoxdur» — DÜZGÜN ✓ ③ Jurnal → «Suvarma yaz» → Alma 1-ci kv · 1,5 saat → saxla → il cəmi 4 → **5,5 saat**, 5 → 6 iş ✓ ④ «Ləğv» → səbəbsiz düymə boz ✓ → «QA test» → ləğv edildi ✓ ⑤ Qrafik → «Sonlandır» → səbəb → çip «Sonlandırılıb» + «Sonlandırdı: … · səbəb» + toast «xəbərdarlıq çıxmayacaq» ✓. **Bərpa: EQ true (365 728 = 365 728), QA qrafiki yoxdur, səhifə dərhal yeniləndi.** JS-ERR 0. Qeyd: sessionStorage test açarı tab bağlananda özü silinir (localStorage-a yazılmayıb).
Qalan: N1–N4 turları (Texnika · Sərmayə · Maya · İşə görə Tamamla) · gecikmə vəziyyəti (ertəsi gün — tarix simulyasiyası lazımdır) · mobil ≤480px · Mobil ×4.

## [2026-10-19 · 44] decision+code | Suvarma qəbul meyarları TƏSDİQLƏNDİ + suvarma qeydinin səbəbli ləğvi
Sahib S1–S8 hamısını təsdiqlədi, yekun klik turu qəbul şərtidir, GlobalGAP «bilmirəm hələ» (S9 şərti açıq). Ləğv v1: Jurnalda modul suvarması sətrində «Ləğv» → səbəb* → `cancelled {who,when,reason}`; sətir xətli + «LƏĞV — səbəb» qalır; il cəmi, qrafik «suvarılıb», göl saatı, ikiqat-yazı yoxlaması ləğvliləri saymır; audit «suvarma ləğv edildi». Köhnə Sahə işi suvarmaları Sahə işlərindən ləğv olunur.

## [2026-10-19 · 43] code | «Suvarıldı» modalında ikiqat yazı xəbərdarlığı (sahib: «əlavə et»)
Seçilən gün + kvartala artıq tamamlanmış fertiqasiya/suvarma Sahə işi və ya modul suvarması varsa amber: «Bu gün bu kvartala artıq yazılıb: Sİ-075 Fertiqasiya, 2 saat … — yenə yazırsınız? Saat iki dəfə sayılacaq.» Blok yoxdur.

## [2026-10-19 · 42] change | Fertiqasiya: Sahə işlərində qalır, Tamamlamada SAAT MƏCBURİ (sahib)
Müzakirə nəticəsi: fertiqasiya = gübrə qeydi (anbar, maya, doza, tövsiyə zənciri, sertifikasiya) → Sahə işləri; Suvarma bölməsi onu oxuyur (qrafik «suvarılıb», jurnal, göl saatı). Saat yazılmadan Tamamla bloklanır (toast + qırmızı ulduz). Sahib: «fertiqasiyanı əvvəlcədən planlaşdırmayacaqlar» → «planlı gübrəli suvarma» ipucu təklifi LƏĞV.

## [2026-10-19 · 41] change | «Suvarma» iş növü Sahə işlərindən ÇIXDI (sahib: «çıxsın»)
Yeni iş qeydinin iş növü siyahısında «Suvarma» yoxdur (köhnə qeydlər toxunulmaz, oxunur; Reyestrdə qalır). «Fertiqasiya» qalır (material sərfi). Sahib: «suvarma adətən bir klapanı açmaqla olur» → suvarma qeydində əmək haqqı OLMAYACAQ (qərar).

## [2026-10-19 · 40] change | Suvarma MODULUN ÖZÜNDƏ yazılır (sahib: «Sahə işlərində açılmamalıdır — ayrıca bölmə dedik»)
Qrafikdə «İş qeydi yaz» (Sahə işi formunu açırdı) → **«Suvarıldı»** (bu gün və gecikmədə): kiçik modal — kvartal (qrafikdən sabit) · tarix (bu gün; gələcək olmaz) · saat (qrafikdən avto) · göl (istəyə bağlı, bağın gölləri) · məsul* (defolt siz) · qeyd. Jurnal tabında «+ Suvarma yaz» (kvartal seçilir). Yeni yaddaş `userIrrLog` (persist+load). Qrafik «suvarılıb»/«gecikib», Jurnal, göl «bu il saat» həm yeni qeydləri, həm köhnə Sahə işi suvarmalarını sayır (tarixçə itmir). Audit «suvarma yazıldı». Əmək haqqı/material bu qeyddə YOXDUR.
Açıq sual (sahibə): Sahə işlərindəki «Suvarma»/«Fertiqasiya» iş növləri qalsın? (fertiqasiya material sərfi iş qeydindən keçir); suvarma qeydinin ləğvi hələ yoxdur.

## [2026-10-19 · 39] fix | N5 düzəlişləri (verifier)
TDZ çöküşü (N5 bloku `fwList`-i elan olunmamış oxuyurdu → bütün tətbiq ağ) — `s.fwList||this.fieldWork` ilə düzəldi, yaddaşa yazı olmayıb. Göl kartında «Suvarır» sətrindəki «bu sezon X m³» çıxdı; Bağlar & Torpaq → kvartal «Bu sezon su» m³ · m³/ha → **saat** (klik → Jurnal tabı). Modula başlıq + alt sətir əlavə olundu.

## [2026-10-19 · 38] code | ☐ N5 Suvarma & Göllər modulu (★ tamamlanma şərti)
Menyu «Göllər» → **«Suvarma & Göllər»**; 3 tab: **Suvarma qrafiki** (defolt) · **Jurnal** · **Göllər**.
- **Qrafik** (`userIrrPlans` — persist+load əlavə): kvartal · N gündən bir · saat · başlama · bitmə? · qeyd; önizləmə «Suvarma günləri: …». Status çipi: «Bu gün suvarma günü» (amber) / «Bu gün suvarılıb» (yaşıl — həmin gün o kvartala Suvarma işi tamamlanıb) / «Növbəti: tarix» / «Başlayır» / «Müddəti bitib» / «Sonlandırılıb». Əvvəlki suvarma günündən bu günə qədər iş yoxdursa «Gecikib». «İş qeydi yaz» → Sahə işi formu kvartal + Suvarma ilə açılır. **Sonlandır**: səbəb məcburi, audit, sonra xəbərdarlıq yox; başqası sonlandırıbsa yaradana 7 gün Xəbərdarlıq. 4 rol yarada bilir (göl yazı icazəsi `lkCanW` ilə).
- **Xəbərdarlıqlar:** kateqoriya «Suvarma» — bu günün suvarma günləri + gecikmələr; köhnə göl səviyyə/qalıq siqnalları ÇIXDI.
- **Jurnal:** bütün suvarma işləri (tarix · Sİ · kvartal · göl · saat · məsul), il cəmi (iş sayı + saat), 30-luq səhifə.
- **Göllər:** kart sadələşdi — ad/status/bağ · həcm (məlumat) · mənbə · suvardığı kvartallar · **bu il suvarma saatı**. Gizləndi (data silinmədi): nasos, qalıq/itki/«neçə gün çatar», səviyyə, doldurma, son qeydlər, «Suvarma yaz/Doldurma/Səviyyə» düymələri; göl formunda nasos və aşağı-səviyyə xanaları.
- **Tamamla (suvarma):** «Həcm (m³)» bölməsi çıxdı — yalnız göl + saat; m³ xəbərdarlıqları çıxdı.
**Klik tur:** ① menyu «Suvarma & Göllər» → Qrafik ② «Yeni qrafik» → Alma 1-ci kv · 2 · 2 saat · bu gün · bitmə boş → önizləmə günləri → yarat ③ sətir «Bu gün suvarma günü» + 🔔 Xəbərdarlıqlarda «Suvarma» ④ «İş qeydi yaz» → form kvartal+Suvarma ilə → saxla → Tamamla (saat 2) → Qrafik «Bu gün suvarılıb», xəbərdarlıq itir ⑤ Jurnal → iş görünür, il cəmi ⑥ Göllər → «Bu il suvarma 2 saat» (göl seçilibsə) ⑦ «Sonlandır» → səbəbsiz boz → «havalar düzəldi» → sonlandırılır, xəbərdarlıq yox ⑧ telefonda tablar sarınır.
⚠ B1–B11 qəbul meyarları bu modelə görə yenidən yazılmalıdır (sahib təsdiqi).

## [2026-10-19 · 37] ui | Tamamlamada işə görə qiymət xanası → yalnız oxunur (sahib: «işi başladanda qiymət yazırıq, tamamlamada lazım deyil»)

## [2026-10-19 · 36] fix | Cərgə yazılışı (sahib: «1-2 4-6 8-12 12-25» yazıla bilmirdi)
Parser bütün boşluqları silirdi → «1-24-68-…» pozulurdu, səssizcə təxminə düşürdü. İndi ayırıcı: vergül / boşluq / «;»; «1 - 5» də olar; tərs aralıq (5-1) düzəlir; təkrar cərgə BİR dəfə sayılır (8-12 + 12-25 → 12 bir dəfə). Səhv yazılışda amber izah (««x» anlaşılmadı», «kvartalda 84 cərgə var») + nümunə. Nümunə: 2+3+5+14 = 24 cərgə → fakt 10 ilə fərq ⚠.

## [2026-10-19 · 35] change | Ağac sayı əl ilə dəyişilə bilər + «Cərgələr» İSTƏYƏ BAĞLI (sahib + araşdırma)
Tamamla → İŞƏ GÖRƏ: «Ödəniləcək ağac sayı» xanası (avto hesablanan dəyərlə dolur, dəyişilə bilər: 700 → 698); dəyişdiriləndə amber «əl ilə dəyişdirilib — hesablanan 700» + «Hesablanana qaytar»; qeyddə `pieceTreesCalc` + `pieceTreesManual` (iz). Cərgə dəyişəndə əl dəyəri sıfırlanır.
**«Cərgələr» lazımdırmı — QƏRAR: saxlanır, amma istəyə bağlı.** Araşdırma: Hectre (pruning/thinning) işçiyə CƏRGƏ təyin edir + «Trees for Row» əl ilə düzəldilir; Croptracker işi «cərgəyə qədər» yazır; piece-rate qeydində vahid + yer (blok/cərgə) tələb olunur. Səbəb: (1) cərgə nömrəsi dəqiq ağac sayı verir (cərgələr fərqli uzunluqdadır — orta təxmin səhv edir); (2) hansı cərgənin kim tərəfindən budandığı izi — ziyan/keyfiyyət yoxlaması (N4b məsul şəxs) üçün; (3) amma məcburi etmək briqadirə sürtünmədir — ağac sayı onsuz da əl ilə düzəldilir.

## [2026-10-19 · 34] change | İşə görə: ÖDƏNİŞ VAHİDİ ≠ İŞ VAHİDİ (sahib: «budamada qiymət ağac başına, iş cərgə ilə yazılır — konflikt»)
Səhər formunda cərgə ilə ölçülən işdə qiymətin yanında seçim «₼ / ağac | ₼ / cərgə» (defolt ağac; iş növü üçün yadda qalır — `userTaskPieceU`); qeyddə `pieceUnit`. Tamamlamada «İş görülən cərgələr» xanası (iş qeydinin cərgələri avto; «1-25» / «1-10,15-20»): **dəqiq** ağac sayı kvartalın hər cərgəsinin öz ağacından (`rowTreesOfN` — cərgə qrupları/tpr nəzərə alınır), yaşıl; cərgə nömrəsi yoxdursa fakt × orta cərgə-ağacı «təxmini», amber; yazılan cərgə sayı ≠ fakt → amber ⚠. Haqq = ağac × qiymət; «hər işçiyə ayrıca» miqdarları ağacla, cəm ağacla müqayisə olunur. Əlavə: qiymət xanasının placeholder-i «0,30» → «qiymət» (dəyər kimi görünürdü, sahib qırmızı mesajı səhv saydı); alt cəm «Günəmuzd haqqı 100 ₼» işə görə rejimində → «İş haqqı · Tamamlamada».

## [2026-10-19 · 33] code | ☐ N4 İşə görə ödəniş + Məsul şəxs
**İşə görə:** iş qeydi formunda İşçilər kartında «Ödəniş: Günəmuzd | İşə görə» (qarışıq yox). İşə görə → hər iş növü üçün «₼ / vahid» xanası (iş növünün son qiyməti `userTaskPiece`-dən avto, dəyişilə bilər; saxlananda yadda qalır); işçi sətirlərində gündəlik qiymət gizlənir («işə görə ödənilir»). Müşahidə işi işə görə olmaz (blok). Qeyd: `payMode:'piece'`, `pieceRate`; `pay` rate=0. **Tamamla:** yaşıl «İŞƏ GÖRƏ ÖDƏNİŞ» bloku — qiymət (dəyişilə bilər) + «Briqadaya ümumi» (fakt × qiymət, adambaşı göstərilir) | «Hər işçiyə ayrıca» (ad + miqdar sətirləri, aylıq adlar avto-dolur; cəm ≠ fakt → amber). Haqq = miqdar × qiymət (groupN payı tətbiq olunmur); avto Məsrəf qeydinin qeydində bölgü yazılır; iş qeydinə `pieceQty`, `pieceSplit`. Maya axını eynidir.
**Məsul şəxs:** iş qeydi formunda məcburi select (defolt = yazan; sistem istifadəçiləri + bağın işçiləri) → `resp`. **Ziyan** formunda kvartal seçiləndə «Bu kvartalda son 14 gündə görülən işlər» — tarix · Sİ · briqada · Məsul (köhnə qeydlərdə «məsul yazılmayıb»).
⚠ Məhdudiyyət [Ehtimal]: «hər işçiyə ayrıca»da borc TƏK qeyddə (briqada adına) yaranır — şəxs-şəxs borc izlənmir; lazımdırsa v2.
**Klik tur:** ① Sahə işləri → Yeni iş qeydi → «Məsul şəxs» = siz (dəyiş) ② iş növü Budama → «İşə görə» → 0,30 ₼/ağac ③ saxla ④ Tamamla → fakt 100 → «Fakt 100 ağac × 0,3 = 30 ₼» → haqq 30 ₼ ⑤ «Hər işçiyə ayrıca» → Əli 60, Vəli 40 → cəmi 30 ₼; 50 yazsan amber ⑥ Məsrəf → avto qeyd 30 ₼, qeyddə bölgü ⑦ yeni iş qeydində Budama seçəndə 0,30 avto ⑧ Ziyan → + Yeni → həmin kvartal → son işlər + Məsul.

## [2026-10-19 · 32] ui | Maya «Diqqət» bloku YIĞCAM (sahib: «çox gözə batır»)
Defolt bağlı: tək ağ sətir «Maya hesabında diqqət tələb edən N məqam · Göstər» (amber fon yox); klik → köhnə siyahı açılır (`mayaAttnOpen`). Sahib: Proqnoz düyməsinin üst-üstə düşməsi «qalsın».

## [2026-10-19 · 31] ui | Meyvə mayası başlığındakı (i) izah düyməsi + açılan panel ÇIXDI (sahib: «bu qədər info lazım deyil, səhifə onsuz da qarışıqdır»)

## [2026-10-19 · 30] code | ☐ N3 Meyvə mayası ƏSAS (sahib 19.10)
Maliyyə → Maya → yaşıl blok «Bağ üzrə meyvə mayası»: hər sətir = bağ × meyvə (Alma, Şaftalı…), maya = Σ sort xərci ÷ Σ sort kq (çəkili orta, eyni sezon hovuzu), satış = çəkili orta satış qiyməti, marja. Klik → sortlar açılır (köhnə sort sətirləri, klik → xərc-izahat süzgəci — dəyişmədi). Sort mayası meyvə ortasından ±20%-dən çox fərqlənirsə amber «+35% ortadan»; meyvə sətrində «N sort ortadan … fərqlənir». Cədvəl → div-grid (min 640px, mobil üfüqi scroll-wrapper). Hesab mühərrikinə toxunulmayıb — yalnız qruplaşdırma.
**Klik tur:** ① Maliyyə → Maya → yaşıl blok başlığı «meyvə mayası» ② «Alma» sətri: yığım, xərc, maya ₼/kq ③ klik → Fuji/Golden… açılır, ox 90° ④ sort sətrinə klik → aşağıda xərc-izahat həmin sorta süzülür ⑤ fərqli sortda amber nişan ⑥ «Bütün bağlar» → sətir altında bağ adı ⑦ telefonda cədvəl üfüqi sürüşür.

## [2026-10-19 · 29] ui | Ümumi məsrəf — sezon çipləri → İL seçimi (sahib)
Açılan siyahı: datada olan illər + cari il (azalan) + «Bütün illər»; defolt cari il; təqvim ili. Alt sətir «2026 il · işçilik…». 19.10·28-in sezon məntiqi çıxdı.

## [2026-10-19 · 28] ui | Məsrəf: «Maya dəyəri» keçid kartı ÇIXDI + «Ümumi məsrəf» sezon seçimli
Sahib: «maya onsuz da yuxarıda ayrıca tabdır» → keçid kartı silindi. Sual: «ümumi məsrəf bu sezonundur? keçən sezona necə baxım?» — CAVAB: əvvəl BÜTÜN dövrlərin cəmi idi (sezonsuz). İndi kartda öz seçimi: **Bu sezon** (defolt, bağın `userSeasonStart`-ından, yoxdursa 1 yanvar) · **Keçən sezon** (bir il əvvəlki başlanğıcdan bu sezon başlanğıcının bir gün əvvəlinədək) · **Hamısı**; alt sətir dövrü yazır. Siyahı filtrinə toxunmur (Veriləcəklər köhnə sezonda da görünməlidir). [Ehtimal] sezon bağ səviyyəsində bir tarixdir; məhsul-sezonları fərqlidirsə, kart bağ tarixini götürür.

## [2026-10-19 · 27] ui | «İllik məsrəf» kartı Sərmayədən → Məsrəfə (sahib: «istifadəçi ümumi məsrəfi görmək üçün sərmayəyə girməli deyil»)
Sərmayə tabından çıxdı; Məsrəf tabının başında «Ümumi məsrəf (təkrarlanan)» kartı (eyni `mesrefTotalStr`, bağ süzgəcli). Məsrəfdə əvvəl ümumi cəm kartı YOX idi.

## [2026-10-19 · 26] change | N2 YENİDƏN: İlkin sərmayə = TƏK RƏQƏM (sahib: «heç nə qeyd olunmamalıdır, sadəcə bir inputa rəqəm; bu boyda sidebar lazım deyil») + «Bütün bağ» seçimi
- 19.10·25 «Köhnə qeyd» düyməsi formadan ÇIXDI (məntiq qalır, istifadə olunmur). Yerinə Sərmayə səhifəsində ilk kart **«İlkin sərmayə»**: «Dəyiş» → yerində input → Saxla/Enter (Esc ləğv). `userFarmCapital {bağId: ₼}` (persist + load açarları əlavə olundu — 22.09 dərsi). Yalnız Sahib dəyişir, «Bütün bağlar»da cəm göstərilir, dəyişmək olmur. Audit «ilkin sərmayə: köhnə → yeni». Kassa/borc/maya toxunulmur.
- «Ümumi sərmayə» kartı → «Qeyd olunan sərmayə» + alt sətir «ilkin ilə cəmi X». İdarə panelindəki Sərmayə kartı = ilkin + qeydlər.
- **Bug fix (sahib №1):** obyekt siyahısında «bağ — bütün kvartallar» əlifba sırası ilə ortaya düşürdü (görünmürdü) → `kvOptsSorted` boş dəyərli seçimi HƏMİŞƏ başa qoyur (bütün kvartal seçimlərində). Etiket: «Bütün bağ — Quba Bağı».
**Klik tur:** ① Maliyyə → Sərmayə → ilk kart «İlkin sərmayə · yazılmayıb» → «Dəyiş» ② 2000000 → Saxla → «2 000 000 ₼», toast ③ Kassa qalığı dəyişməyib ④ Audit → «ilkin sərmayə» sətri ⑤ «Bütün bağlar» → cəm, «Dəyiş» yoxdur ⑥ «Sərmayə əlavə et» → Obyekt → siyahının başında «Bütün bağ — Quba Bağı».

## [2026-10-19 · 25] code | ☐ N2 Tarixi sərmayə — «Köhnə qeyd»
Maliyyə → Sərmayə → «Sərmayə əlavə et» → Ödəniş: **Ödənildi · Veriləcək · Köhnə qeyd** (3-cü yeni). Köhnə qeyd = `retro:1` (Məsrəfdəki mövcud pattern): kassa bloku YOX, kassa/borc hesablarına girmir, mayaya girmir (sərmayə onsuz da girmir), Sərmayə siyahısında «köhnə qeyd» statusu ilə, cəmdə görünür. Tapşıran/ödəyən soruşulmur; **qeyd məcburi** (≥3 hərf), tarix məcburi; audit «yaradıldı». Boz izah bloku formada.
**Klik tur:** ① Maliyyə → Daha çox → Sərmayə → «Sərmayə əlavə et» ② kateqoriya seç, məbləğ 2 000 000 ③ «Köhnə qeyd» → boz izah çıxır, kassa qırmızı bloku YOXDUR, tapşıran/ödəyən gizlənir ④ qeyd boş → düymə boz; «2018–2025 bağ salınması» yaz → yaşıl ⑤ saxla → siyahıda «köhnə qeyd» çipi, cəm +2 000 000 ⑥ Kassa & Balanslar → qalıq DƏYİŞMƏYİB, Veriləcəkdə yoxdur ⑦ telefonda 3 düymə sarınır.

## [2026-10-19 · 24] ui | Baxım siyahısı: «Baxım anında» + «Növbəti baxım» sütunları (sahib: «baxımın olacağı saatı göstərməli deyil?»)
Sağdakı rəqəm baxım ANINDAKI sayğac idi (etiketsiz → çaşqınlıq). İndi başlıq sətri + 2 sütun. Yeni qeydlərdə `nextH` servis sətrinə də yazılır (əvvəl yalnız texnikada saxlanırdı → tarixçə itirdi); köhnə qeydlərdə audit diff-dən («növbəti X h») oxunur, yoxdursa «—».

## [2026-10-19 · 23] change | Baxım bloku DARALDI (sahib dəqiqləşdirməsi: «2 və ya daha çox baxım yazıla bilər, biri 3500, o biri 3400 — fərqli işlər»)
19.10·22-nin ①②③ ardıcıllıq yoxlamaları ÇIXDI. Qalan sərt blok: sayğac boş/0 olmaz · **növbəti baxım > max(yazılan sayğac, texnikanın cari motor-saatı)** (sahibin əsl istəyi: «indiki 3208-dirsə növbəti baxım 3100 ola bilməz»).

## [2026-10-19 · 22] code | Baxım sayğacı ardıcıllığı — SƏRT BLOK (sahib: «mümkün olmasın»)
«Baxım yaz»da sayğac: ① əvvəlki (tarixcə ≤) baxımın sayğacından az OLA BİLMƏZ ② sonrakı tarixli baxımın sayğacından çox ola bilməz (retro qeyd) ③ bugünkü/gələcək tarixdə texnikanın cari motor-saatından az ola bilməz ④ boş/0 olmaz ⑤ növbəti baxım saatı sayğacdan böyük olmalıdır. Qırmızı izah modalda, «Baxımı yaz» boz. Sahib 1: 610 L Sİ-siz verilmə «necədirsə qalsın».
⚠ Mövcud data ziddiyyəti (toxunulmadı): MTZ-82 18.07 baxımı 3 276,7 saat, 19.10 baxımı 3 208,5 saat; cari sayğac 3 208,5 < 18.07 rəqəmi → başlanğıc sayğac (baseHours 3200) və ya 18.07 qeydi səhvdir. Blok yeni qeydlərdə işləyir.
**Klik tur:** Texnika → MTZ-82 → «Baxım yaz» → sayğac 2500 → qırmızı «3 276,7 saatdan az ola bilməz…», düymə boz ② növbəti baxım 3000 (sayğacdan az) → qırmızı ③ düzgün dəyər → düymə yaşıl.

## [2026-10-19 · 21] fix | L/saat — litr və saat CÜT sayılır (verifier tapıntısı)
YN-003 (600 L) və YN-011 (10 L) mövcud olmayan Sİ-yə (`1783521244864-0`) bağlıdır → litr sayılırdı, saat yox (640 ÷ 8,5 = 75,29). İndi Sİ üzrə litr yalnız həmin işin saatı tapılanda düşür → 30 L ÷ 8,5 = 3,53 L/saat. `_mxFuelInfo` (norma xəbərdarlığı) da düzəldi. ⚠ Data tapıntısı: 610 L verilmə silinmiş/olmayan işə bağlıdır — sahibə deyildi.

## [2026-10-19 · 20] fix | Növbəti baxım «təyin olunmayıb» + Xərclər/Dəyər tam en (sahib skrinşotu)
① Saxlama düz idi (data: MTZ-82 nextServiceH 3276) — 19.10·19 kodunun öz bugu: KPI və başlıq `m.nextServiceH`-i sətir obyektindən oxuyurdu (orada yox idi) → `_nextH` əlavə olundu. İndi: «67,5 saat qalıb · hədəf 3 276 saat» + zolaq. ② Xərclər və Dəyər tabları Baxım kimi tam enli çərçivəli siyahı (560px limit çıxdı), sətir ≥44px, «Cəmi»/«Qalıq dəyər» boz fonla.

## [2026-10-19 · 19] ui+fix | Texnika kart detalı REDİZAYN (sahib skrinşotu: «daha aydın, qarışıq olmasın, senior dizayner necə edərdi»)
Araşdırma (fleet UI praktikası): üstdə 3–5 əsas göstərici, qalan detal tələbatla (drill-down); semantik rəng. İcra: 3 bərabər kart (İstifadə/Xərclər/Dəyər) + alt sətir → **4 KPI plitəsi** (Motor-saat · Növbəti baxım «X saat qalıb» + irəliləyiş zolağı · Yanacaq L/saat vs norma · Xərc/saat) + **tablar** İş tarixçəsi (defolt) · Xərclər · Baxım (siyahı) · Dəyər. Təkrarlar çıxdı («növbəti baxım» 3 yerdə idi). Tarixçə desktopda sütunlu cədvəl (Tarix·İş·Kvartal·Sürücü·Saat·Yanacaq), mobil kart. Rəqəmlər AZ formatı (3 208,5). «Sil» ayrı, kiçik qırmızı mətn düyməsi (əsas əməllərlə yanaşı deyil). Aqreqatda 3 plitə (İş saatı · Xərclər · Qalıq dəyər).
**BUG FIX:** L/saat bütün verilmə litrini işə bağlı saatlara bölürdü (MTZ-82: 680 L ÷ 8,5 = 80 L/saat; real ~3,5). İndi yalnız Sİ-bağlı litr ÷ həmin işlərin saatı (Handoff §N3 spec-inə uyğun). Xərc/saat <20 qeydli saatda amber «hələ dəqiq deyil».

## [2026-10-19 · 18] code | ☐ N1 Texnika iş tarixçəsi
Texnika → kart aç → «İş tarixçəsi» bölməsi (Dəyər kartlarının altında). Mənbə: `fwList` (machineId VƏ ya aqreqatId = bu texnika, ləğvsiz) — yeni data yoxdur. Sətir: iş · kvartal · tarix · Sİ-№ · sürücü · (aqreqatda) traktor · saat · litr (`fuelL`). Gözləyən iş amber «gözləyir», cəmə girmir. Süzgəc: Son 30 gün / Bu il / Hamısı (`mxHistPer`); 20-lik səhifə «Daha 20 göstər» (`mxHistLim`). Yalnız açıq kartda hesablanır (DOM qaydası).
**Klik tur:** ① Texnika → Özügedən → maşın kartına klik → «İş tarixçəsi» görünür, başlıqda «N iş · X saat · Y L» ② «Son 30 gün» → siyahı daralır ③ texnikasız dövr → «iş qeydi yoxdur» mətni ④ Aqreqat tabı → aqreqat kartı → sətirdə «traktor: …» ⑤ 20+ iş varsa «Daha 20 göstər» ⑥ telefonda (≤480px) sətirlər sarınır, üfüqi daşma yoxdur.

## [2026-10-19 · 17] plan | Yeni paket N1–N5 (sahib təsdiqi) → [[Backlog]] «19.10 axşam»
Sahib 7 tapşırıq verdi, sual forması cavablandı, plan təsdiqləndi («hər şey uyğundur, başla»). Sıra: kiçiklər əvvəl.

## [2026-10-19 · 16] meta | Sessiya bağlanışı — 20.10+-a
Sahib: «hələlik heç nəyə ehtiyac yoxdur, bütün dəyişiklikləri wiki-yə yaz, yeni sessiyada davam edək». Yazıldı: Backlog «▶ 20.10+ — BURADAN BAŞLA» · Decisions 19.10 (genişləndi) · Backend Handoff «⭐ 19.10 əlavələri» · index status · Regression #218–235. Brauzer: real data 358 422 bayt (KS-018 + torpaq sahibi miqrasiyası daxil); `sessionStorage.__qa1910snap` test açarı sessiya bağlananda özü silinir (localStorage-a yazılmayıb). Kanonik = `agri FMS.dc.html`; mobil/ ×4 sinxron.

## [2026-10-19 · 15] revert | Görünüş düyməsi QAYITDI · cərgə qrupları LƏĞV (sahib)
① Sahib: «iş bitəndə mən deyərəm, silərik» → 🖥/📱 düyməsi geri qaytarıldı (19.10·14-dən əvvəlki kimi). Backlog-a: layihə sonunda sahibin əmri ilə silinəcək. ② Sahib: «demək olar hər cərgədə tozlandırıcı olur — qrup etməyə imkan verməyəcək, əvvəl necə idisə elə olsun» → qruplaşdırma və səhifələmə çıxdı, cərgə siyahısı 19.10·12-dən əvvəlki kimi (bütün cərgələr bir siyahıda). Səbəb haqlıdır: qrup açarı sort etiketidir, tozlandırıcılı cərgə «Golden, Gala» kimi fərqli etiket alır → real bağda qrup 1–2 cərgəlik olardı. Nəticə: kvartal səhifəsində DOM ~1 244–1 388, klik ~150 ms — performans borcu AÇIQ qalır (həll variantları: cərgə sətrini sadələşdirmək 8 → 4 element, və ya renderVals-ı bölmələrə ayırmaq). Data bərpa ✓. MOBİL ×4 yeniləndi.

## [2026-10-19 · 14] ui+perf | Görünüş düyməsi çıxdı · cərgələr səhifə yox, QRUP (sahib)
① Başlıqdakı 🖥/📱 (masaüstü/mobil önizləmə) düyməsi silindi — sahib: «lazım deyil, yer tutur». Görünüş yalnız ekran eninə görə (≤820 px mobil). ② Sahib: «25-25 bölmə pisdir» → səhifələmə LƏĞV. Yeni: ardıcıl eyni cərgələr (sort + uzunluq + ağac + status eyni) bir sətir — «Cərgə 1–9 · Golden · 9 cərgə · 210 m · × 75 ağac» + ox; qrupa klik → cərgə-cərgə açılır (sol xəttlə içəri), tək cərgə birbaşa seçilir; seçilmiş cərgənin qrupu avtomatik açıq; altda «84 cərgə · 14 qrup». Bütün cərgələr bir siyahıdadır. Ölçü (1-ci kvartal): DOM 570 (əvvəl 1 388), qrup açma 80 ms, cərgə seçimi ~110 ms (əvvəl 150–166). Data bərpa ✓. MOBİL ×4 yeniləndi.

## [2026-10-19 · 13] qa+docs | Kiçik qalan işlər
① Forma qaydası audit: şablonda telefon inputu yalnız Reyestr formasındadır (tel ✓); `maxLength` heç yerdə qalmayıb — 37 qeyd/səbəb sahəsi limitsiz; `type=number` inputların hamısında `min` var; mətn-rəqəm (decimal) sahələri `nn()` ilə oxunur (mənfi → 0). Qeyd: formalardakı qeyd sahələri tək sətirlidir (limitsiz, amma uzun mətn görünmür) — sahib istəsə textarea-ya keçirilir. ② Regression Checklist: #218–235 (18–19.10 turları), updated 19.10.

## [2026-10-19 · 12] perf | «Bu tab çox donur» — Bağlar & Torpaq kvartal səhifəsi
Ölçü (qayda: əvvəl DOM): 1 388 element, renderVals 25–40 ms, amma klik 150–166 ms (long task 155). Bölgü: «Cərgələr → sort» 84 cərgə × 8 = 672 element (səhifənin yarısı) hər klikdə yenidən çəkilirdi; lucide 4 ms, layout 5 ms — günahsız. Fix: cərgə siyahısı 25-lik səhifə («Cərgə 1–25 / 84», Əvvəlki/Növbəti; seçilmiş cərgənin səhifəsi avtomatik; kvartal dəyişəndə sıfırlanır). Nəticə: DOM 1 388 → 653–925, klik 150–166 → 75–100 ms. Qalan ~50 ms bütün bölmələrdə sabitdir (Göllər 496 DOM-da da 50 ms) — runtime + böyük şablon xərci; daha da azaltmaq renderVals-ı bölmələrə görə bölməyi tələb edir (böyük refaktor, sahib qərarı). Data bərpa ✓. MOBİL ×4 yenidən quruldu (2 316 470 bayt, round-trip ✓, parse ✓, bundle ×2).

## [2026-10-19 · 11] rebuild | MOBİL ×4 — 18–19.10 bütün yığını
Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 314 792 bayt (tpl 932 865 + logic 1 271 210) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · yeni identifikatorlar (kcSave, landOwnersOf, _partyNameClash, userForecastPrice, tlChips, cilame, _loMig, matMoneyShow, caretDeg) içində · support.js eyni. Bundle ×2 (telefon, iphone) 2,4 MB — açılır, JS xətası 0, giriş ekranı «4 bağ · 12 modul». **Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.**

## [2026-10-19 · 10] code | ☐ 10 Kvartalın tam tarixçəsi
Bağlar & Torpaq → kvartal → «Tarixçə» (açılır blok) indi bir zaman xətti: struktur (yaradıldı/redaktə/arxiv) · əkmələr (sort, cərgə, ağac) · itkilər (cərgə, səbəb, «yeri doldurulub») · sahə işləri (Sİ-№ · növ · status · fakt/plan · briqada · sərf olunan material; yığım narıncı, ləğv boz). Yeni → köhnə. Süzgəc: Hamısı / Sahə işləri / Əkmə & itki / Struktur (sayla). Səhifələmə: 15 + «Daha çox göstər (N qalıb)». Klik (1-ci kvartal): 21 hadisə (15 iş · 5 əkmə/itki · 1 struktur) ✓ · süzgəc ✓ · «Daha çox» 6 qalıbdan sonra yox olur ✓ · DOM 1 268–1 326 (hədəf ≤1 500 ✓). Yalnız oxuma — data yazılmır. v2 təklifi: maliyyə qeydləri (kvartal bölgüsü) və material qeydləri də xəttə.

## [2026-10-19 · 9] code | ☐ 11 Gözlənilən qiymət → gözlənilən gəlir
Maliyyə → Maya dəyəri → «Proqnoz»: «Gözlənilən» xanasında ton × **₼/kq** (yeni input, yalnız rəqəm/vergül), yeni sütun «Gözlənilən gəlir» = ton × 1000 × qiymət + alt sətirdə «marja = gəlir − sezon xərci» (müsbət yaşıl, mənfi amber); tonu var, qiyməti yoxdursa «qiymət yazın». Yaddaş: `userForecastPrice {kvId: '1,20'}` (persist üçlüyü: state default + yükləmə + persistUser ✓); qiymət yalnız ton olanda saxlanır; silmə ikisini də silir. Audit: «… → 20 t · qiymət 1,20 ₼/kq → gözlənilən gəlir 24 000 ₼». Klik (1-ci kvartal, xərc 1 408,65): 20 t × 1,20 → 24 000 ₼ · marja +22 591,35 ✓ · audit ✓. Data bərpa ✓. Pul görünüşü: Maya Maliyyə tabındadır — Operatora gizli.

## [2026-10-19 · 8] change | Torpaq sahibi AYRI TİP + forma qaydaları (sahib 5 bənd)
Sahib: «torpaq sahibi təchizatçıda görünməsin, ayrı tipdir» · «Test həm təchizatçı, həm torpaq sahibi olsa qarışıqlıq» · «kateqoriya niyə var» · «qeyd limitli olmamalıdır» · «telefon tipli olsun, rəqəm mənfi olmasın — bunu mən deməməliyəm». ① `userRegParties.tip='Torpaq sahibi'` (19.10·6-dakı «Təchizatçı + kateqoriya» modeli LƏĞV); Təchizatçılar siyahısında görünmür; Torpaq sahibləri cədvəlində Kateqoriya sütunu yoxdur; ayrıca forma (Ad · Telefon · Ünvan · VÖEN · Qeyd). Balans: ledger-də nisyə məsrəf/ödəniş tərəfi torpaq sahibidirsə tip «Torpaq sahibi». Məsrəf formasında tərəf seçimində torpaq sahibləri də var (icarə haqqı). ② Ad bağda TƏK tərəfə məxsusdur: Müştəri/Təchizatçı/Torpaq sahibi arasında eyni ad yaradılmır və ad dəyişdirilmir (sərt blok — balans ad|bağ açarı ilə aparılır, məntiq bütövlüyü). ③ Reyestr formalarında: telefon `type=tel` + yalnız rəqəm/+/boşluq/()-; «num» sahələri yalnız rəqəm/vergül/nöqtə (mənfi yox); Qeyd = textarea, LİMİTSİZ; ad ≤120. Əvvəl bütün mətn sahələri (qeyd daxil) 90 simvol idi — başqa limit tapılmadı (yalnız import ad ≤90). 3 `type=number` inputa min əlavə edildi (anbar miqdar/qiymət ≥0, texnika alış ili ≥1950). ④ Miqrasiya `_loMig` (birdəfəlik, audit «Sistem · tip dəyişdi»): real datada «dsfersefewdfw» Təchizatçı → Torpaq sahibi. Klik: Test adı → qırmızı toast, yazı yox ✓ · telefon «abc» süzüldü ✓ · 600 simvol qeyd saxlandı ✓ · Təchizatçılarda görünmür ✓ · kvartal seçimində ✓. Test datası bərpa, miqrasiya qaldı (audit 1336).

## [2026-10-19 · 7] code | ☐ 12 Çiləmə jurnalı ixracı (sahib: «təklif etdiyin kimi»)
İxrac → «Çiləmə jurnalı (dərman/gübrə işləri — sertifikasiya)». Mənbə: tamamlanmış `taskGroup==='dg'` işləri, hər PREPARAT bir sətir (inventar/ting sərfi düşmür — ilk versiyada parsinka düşürdü, düzəldi). Sütunlar: sənəd · tarix · bağ · kvartal · sort · iş · preparat · miqdar · vahid · işçi məhlul · etiket norması · PHI · təhlükəsiz yığım (iş günü + PHI) · sahəyə çıxış əl/maşın · texnika·sürücü · briqada · AQ-№ · doza kənarı·səbəb · qeyd. ₼ sütunu yoxdur (Operatora da açıqdır). Kataloqda PHI/REI boşdursa sütun boş — data sahibdən. Klik (Bütün bağlar): Sİ-047 · QA-Dərman · 5 litr · 100 L · 100 ml/100L · PHI 14 · 30.08.2026 · «4900% · səbəb» ✓. Data bərpa ✓.

## [2026-10-19 · 6] code | ☐ 9 Torpaq sahibləri (sahib: «Reyestrdə tərəflərdə yoxdur axı»)
Qərar [Ehtimal — sahib təsdiqi gözlənilir]: torpaq sahibi = **Təchizatçı, Kateqoriya «Torpaq sahibi»** — icarə haqqı ona verəcəkdir, balans/ödəniş/borc/deaktiv/silmə mexanizmi hazırdır; ayrıca tip 20+ yerdə budaq tələb edərdi. Reyestr → Tərəflər → **«Torpaq sahibləri»** (yan menyu + Reyestr naviqasiyası) = təchizatçıların süzülmüş görünüşü; başlıq və düymə «Torpaq sahibləri / Yeni torpaq sahibi», forma Kateqoriyanı «Torpaq sahibi» ilə doldurur. Kvartal formasında «Torpaq sahibi» sərbəst mətn → seçim (bağın torpaq sahibləri + «+ Yeni torpaq sahibi…»; köhnə mətn «(köhnə mətn — Reyestrdə yoxdur)» kimi görünür, toxunulmur). Klik: Reyestrdən «QA Test Bələdiyyəsi» → siyahıda ✓; kvartal redaktəsində seçimlər: köhnə «Quba Bələdiyyəsi» + QA ✓; formadan «+ Yeni» → modal → «QA İkinci Sahib» seçildi ✓. Saxlama edilmədi, data bərpa ✓. Ağ ekran insidenti: viewTitle-da artıq «)» — sintaksis xətası 1 dəqiqə içində düzəldi, parse-assert əlavə edildi.

## [2026-10-19 · 5] ui | Kassa sayımı fərq rəngi (sahib skrinşotu)
Əskik — amber (olduğu kimi), artıq — yaşıl, uyğun — yaşıl. **Qeyd:** sahib real data-da KS-018 sayımı yazıb (6 800 ₼, əskik −0,50) — test bərpaları buna toxunmadı (yeni snapshot ondan sonra götürüldü).

## [2026-10-19 · 4] code | ☐ 8 Kassa sayımı
Maliyyə → Kassa kartında «Kassanı say» (yalnız Sahib + Maliyyə «tam» icazəli rol) + «son sayım: tarix · fərq». Modal: sistem qalığı · sayılan məbləğ · canlı fərq (artıq/əskik); fərq ≠ 0 → səbəb məcburi (≥5). Yazı: `userFin` kind:'kassa', op:'sayim', dir in/out, amount=|fərq|, counted, sysBal, KS-№; ledger qalığı sayılana bərabərləşir, mayaya girmir; kilid yoxlanır (bu günün tarixi). Fərq 0 olanda da qeyd yazılır (amount 0, uzlaşma sübutu). Kassa kitabında «Kassa sayımı — əskik/artıq çıxdı · sayılan …». Klik (snapshot → bərpa): 6 800,50 → 6 750 yazıldı → səbəbsiz «Sayımı qeyd et» yazmadı ✓ · səbəblə KS-018, qalıq 6 750 ✓, audit ✓, kart «son sayım: 19.10.2026 · −50,50» ✓. Yan fix: kassa kitabında onluq «−50.5 ₼» → fmt (vergül).

## [2026-10-19 · 3] fix | removeChild — dinamik lucide oxları sabit SVG-yə
Əkmələr sətir oxu (p.caret), Bağlar sətir/kart oxu (r.caret), Anbar material oxu (m.caret), kvartal tarixçəsi oxu — `<i data-lucide="{{ … }}">` → inline SVG + rotate (26.09 Xərc-izahat fix-i ilə eyni sinif). Stres: desktop 18 + mobil 47 klik (kvartal ↔ sort ↔ tab) — xəta 0. Kök səbəb [Ehtimal]: lucide `<i>`-ni `<svg>` ilə əvəzləyir, React köhnə qovşağı silməyə çalışır. Qalan dinamik ikonlar (nav, KPI, xəbərdarlıq) toggle olmur — risk aşağı; təkrarlanarsa eyni üsul.

## [2026-10-19 · 2] fix | Pul maskası — Operator CSV sızması + Anbar
Rol-rol yoxlama (Rəşad · Operator): menyu yalnız Sahə işləri / Anbar (baxış) / Göllər; Texnika və transfer düyməsi görünmür (transfer/Texnika qiyməti üçün risk yoxdur). **Ciddi tapıntı:** İxrac pəncərəsi Operatora Maliyyə / Maya / Maya izahatı / Audit CSV-sini verirdi (default Maliyyə). Düzəldi: `canSeeMoney` yoxdursa bu 4 seçim çıxır; Anbar və Ziyan CSV-dən ₼ sütunları atılır. Anbarda «Anbar dəyəri» zolağı, «qiymətsiz partiya» banneri gizli; axtarış qiymətlə uyğunlaşmır, placeholder «material və ya yerə görə». Klik (Operator): zolaq ✗, banner ✗, ixrac seçimləri = Ziyan · Sahə işləri · Anbar ✓.

## [2026-10-19 · 1] qa | Canlı klik: əkmə silmə bloku + itki ləğvi — PASS
① Quba · Alma 1-ci kvartal · Golden → Sil: qırmızı blok (10 iş qeydi: Sİ-071, 068, 067…), «Sil» basılır → yazı yox (bayt eyni) ✓. Tapıntı + fix: blokda amber «4 mövsüm … siyahıdan çıxacaq» ziddiyyət yaradırdı → blokda gizli; «Sil» blokda boz (cursor not-allowed); yol mətni düzəldi: «Bağlar & Torpaq → kvartal → Sil → «Arxivə göndər»» (köhnə «→ Arxiv» düyməsi mövcud deyil). ② 2-ci kvartal · Cərgə 3 · «−1 Fuji · Mexaniki zədə» → zibil ikonu → səbəbsiz: toast, yazı yox ✓ · «abc»: yazı yox ✓ · səbəblə: itki 3→2, audit «itki ləğv edildi · səbəb…» ✓, Fuji ×1→×2, kvartal 6 001→6 002 ✓. Data bərpa: 355 960 bayt, audit 1327 (hər testdən sonra bayt-dəqiq + reload). Qeyd: kvartal kartında «Sil» düyməsinin «Ölçü» üstünə düşməsi skrinşot alətinin artefaktıdır (DOM ölçüsü düzgün).

## [2026-10-18 · 27] meta | Sessiya bağlanışı — 19.10-a
Sahib: «bütün dəyişiklikləri wiki-yə yaz». Yazıldı: Backlog «▶ 19.10 — BURADAN BAŞLA» (növbəti: verifier nəticəsi → ☐ 8, 9, 11, 10, 12 → zəif nöqtələr → MOBİL ×4) · Backend Handoff «⭐ 18.10 əlavələri» (yeni açarlar + 13 qayda) · Decisions 18.10 (①–⑫ + PHI/FIFO + işdən çıxma). Brauzer: real data 355 832 bayt; `sessionStorage.__qa1810snap/meta` test açarları sessiya bağlananda özü silinir (localStorage-a yazılmayıb). MOBİL ×4 — 18.10 dəyişiklikləri hələ `mobil/`-də yoxdur.

## [2026-10-18 · 26] code | ☐ 14 (2–4/4) itki ləğvi · icarə sahəsi · Aylıq/Subicarə
① İtki silmə → «İtki qeydi ləğv edilsin?», səbəb məcburi (≥5), audit «itki ləğv edildi · səbəb»; canlı say geri qayıdır (köhnə mexanizm). ② Kvartal formasında «Müqavilə sahəsi (ha)» (`leaseHa`); detalda «illik ≈ 420 ₼ (müqavilə 3,5 ha)» + amber «müqavilədəki 3,5 ha sistemin 3,96 ha-sından fərqlidir» ✓ (test). ③ Ödəniş qrafikində «Aylıq» yoxdur (köhnə qeyddə «Aylıq (köhnə — artıq seçilmir)»); «Subicarə» icarə tiplərində onsuz da yox idi. İtki ləğvi canlı kliklə yoxlanmadı (parse ✓) — verifier. Bərpa bayt-dəqiq ✓ (355 832). JS 0.

## [2026-10-18 · 25] code | ☐ 14 (1/4) iş qeydi olan əkmə silinmir
Əkmə silmə pəncərəsində: əkmə tarixindən sonra kvartalda ləğvsiz iş qeydi varsa (yığımda sort uyğun) qırmızı blok + «kvartalı arxivə keçirin»; Sil basılsa da yazı yoxdur (ikinci qapı). İndiki datada simulyasiya: 6 əkmənin hamısında 1–10 iş qeydi tapılır → hamısı bloklanır. UI-da pəncərə canlı açılmadı (dar önizləmədə əkmə sətri tapılmadı) — verifier yoxlayacaq. Test zamanı bir dəfə «removeChild» çöküşü göründü (Əkmələrdə sətirə klik); reload-dan sonra təkrarlanmadı [Ehtimal: köhnə lucide+React münaqişəsi] — Backlog-a. Data bərpa ✓ (355 704). Qalır: ağac itkisinin ləğvi · icarə ha amber · Aylıq/Subicarə.

## [2026-10-18 · 24] code | ☐ 13 Operator pul görmür · Aqronom xəbərdarlıqları görür
Sahib: a + «istədiyim vaxt dəyişə biləyəm». Birdəfəlik miqrasiya (`userOpMoneyMask`): Operator · Maliyyə baxır → görmür + audit («Sistem»). Sahib matrisdən yenidən açdı → reload-dan sonra 1 qaldı (miqrasiya təkrarlanmır) ✓. `canSeeMoney()` = Sahib və ya Maliyyə icazəsi: Anbar kartları/qiymət/dəyər, Xəbərdarlıqların Maliyyə sətirləri, yanacaq itki dəyəri gizli. Aqronom default «Xəbərdarlıqlar: baxır» (Maliyyə · 0, ₼ yox) ✓. Klik: kamran → nav-da Maliyyə yox, Anbarda ₼ 0 ✓ · Sahə işlərində günəmuzd haqqı görünür (qərara uyğun) ✓ · zaur (Aqronom) → Xəbərdarlıqlar 21 siqnal, Maliyyə 0 ✓. **Real data dəyişdi (qərar):** Operator Maliyyə → görmür, audit +1 (1325). Testlərdən sonra bərpa bayt-dəqiq ✓ (355 704). JS 0.

## [2026-10-18 · 23] code | ☐ 7k köçürmə ləğvi scope · ☐ 7l lotdan satışın sezonu
① Maliyyə ləğvində bağlararası kassa/anbar köçürməsi (kassa ≠ kassaTo) üçün hər iki bağ istifadəçinin scope-unda olmalıdır — sərt blok. Klik: KS-017 üçün UI-da ləğv düyməsi heç bir rolda yoxdur (Operator test icazəsi ilə də) — blok ikinci qapı kimi qalır; birbaşa canlı sınaq mümkün olmadı [Ehtimal]. ② Göndərmələrdə satışın sezonu: lotdan → lotun tarixi, lotsuz → satış tarixi. **Gizli bug tapıldı və düzəldi:** sezon açarı satış etiketi ilə («Fuji alma») axtarılırdı, sezon isə bitki üzrədir («Alma») → həmişə virtual sezon, satış ili. İndi sort→bitki. Klik (test: 2025 bağlı sezon, LT-001 tarixi 2025-09-01): «Sezon 2025» seçimi yarandı, GS-015/016 orada, GS-030 yox ✓. Bərpa bayt-dəqiq ✓ → reload. JS 0.

## [2026-10-18 · 22] change | 7g geri alındı — Operator tarifi dəyişə bilər (sahib)
Xana hər kəs üçün açıq, saxlama qapısı çıxdı. Kateqoriya tarifindən fərqlənəndə yaradılma auditinə «tarif kateqoriyadan fərqli — Həmyəlidən gələnlər: 25 → 30 ₼/gün» (blok/səbəb yox). Klik: kamran → 30 ₼ ilə Sİ-074 yazıldı, audit ✓. Bərpa bayt-dəqiq ✓ → reload.

## [2026-10-18 · 21] code | ☐ 7j material silmə bloku
Reyestr → Materiallar → Sil: anbarda/sahədə qalığı olan materialda qırmızı blok («Material silinmir — 34,16 litr qalıq… qalığı sıfırlayın və ya deaktiv edin»), «Sil» boz, basılanda heç nə olmur. **Planla fərq:** «canlı əkmədə ting» yoxlaması yazılmadı — əkmə qeydi material adını saxlamır, ağac sayı əkmədən törəyir, ting adının silinməsi ağaclara toxunmur (risk yoxdur). Klik: Test derman → blok ✓, Reyestrdə qaldı ✓. Bərpa bayt-dəqiq ✓ → reload. JS 0.

## [2026-10-18 · 20] code | ☐ 7i doza kənarı sezon açıq olduqca
Xəbərdarlıqlarda doza kənarı yalnız işin sezonu açıq olanda; sezon bağlanınca düşür, iş detalında qeyd qalır. Norma altı 7 günlük pəncərədə (dəyişmədi). Sahə işləri süzgəcində «Doza kənarı» artıq var idi (istənilən tarix aralığı). Klik (QA-Bağ, Sİ-047): açıq sezonda xəbərdarlıq ✓ · sezon bağlanıb (test) → yox ✓ · süzgəc + tarix 01.01-dən → Sİ-047 görünür ✓. Bərpa bayt-dəqiq ✓ → reload. JS 0.

## [2026-10-18 · 19] code | ☐ 7g Operator tarifi dəyişmir
Yeni iş formasında Operator üçün «₼/gün» xanası yalnız oxunan mətn (title: tarif Reyestrdən); onRate Operator üçün işləmir; saxlamada Operator yazısında tarif həmişə kateqoriyadan (kişi/qadın) — ikinci qapı. opSave-də `ws` surətə keçdi (state mutasiyası olmasın). Klik: kamran (Operator) → «25» mətn, input yox ✓ · Sahib → input 25 ✓. Bərpa bayt-dəqiq ✓ (giriş auditi də geri) → reload. JS 0.

## [2026-10-18 · 18] code | ☐ 7f sərt bloklar — silinmiş/deaktiv tərəf · yanacaqlı gözləyən iş
Maliyyə ləğvi: sənəd tərəf BALANSINA təsir edirsə (nisyə qeyd / ödəniş; nağd qeyd yox) və tərəf deaktivdirsə (açar `tab|ad` və `tab|ad|bağ`) ya Reyestrdən silinibsə (auditdə «silindi» + reyestrdə yoxdur) → qırmızı blok, yol göstərilir. Sahə işi ləğvi: gözləyən işə yanacaq verilibsə (siId) → blok, «tamamlayın (fakt 0)». Klik (test): Sİ-070 + YN 5 L → blok ✓ · QA-T18 deaktiv → blok ✓ · QA-T18 silinmiş → blok ✓ · MS-078 (canlı işçi) → ləğv olunur ✓. **Test zamanı tapıldı:** `regPartiesOf` maliyyə qeydlərindəki adları da qatır — «canlı» yoxlaması reyestrin özünə keçirildi. Bərpa bayt-dəqiq ✓ → reload. JS 0.

## [2026-10-18 · 17] code | ☐ 7e haqq işin günü ilə
Tamamlamada avto əmək haqqı, sürücü haqqı və yanacaq verilməsi `_cWorkIso` = işin tarixi (gələcək tarixli plan bu gün tamamlanırsa — bu gün). Klik (test): Sİ-071 (14.10 Ot biçini) 18.10-da tamamlandı → MS-079 50 ₼ tarixi 2026-10-14 ✓. Bərpa bayt-dəqiq ✓ (354 023) → reload. JS 0.

## [2026-10-18 · 16] code | ☐ 7d dublikat (i/ı/İ/I, ə/e) + CSV «Fərq» sütunu
28 dublikat yoxlaması `_nrmNm` ilə (maliyyə kat., itki səbəbi, məhsul, sort, göl, rol, istifadəçi, tara, material, günəmuzd, tərəf). **Gizli bug tapıldı və düzəldi:** dublikat ad yazılanda yeni qeyd yaranmırdı, amma formaya YAZILAN variant düşürdü («aaf meyve mmc» ≠ «Aaf Meyvə MMC») → balans iki ada bölünərdi; indi mövcud ad seçilir + toast (müştəri, təchizatçı, kateqoriya, material, günəmuzd, tərəf seçimi). Ad dəyişəndə başqa mövcud ada → SƏRT BLOK. Seçim axtarışı (mkSel) i/ı/İ/I və ə/e fərqini nezərə almır. Sahə işləri CSV-dən boş «Fərq» sütunu çıxdı. **Öz səhvim:** toplu regex bir yerdə ifadəni səhv bürdü (aylıq işçi dublikatı) — 28 yerin haması gözdən keçirildi, düzəldi. Klik: «aaf meyve mmc» əlavə → yeni tərəf yox, formada «Aaf Meyvə MMC» ✓; axtarışda «aaf meyve» tapır ✓. Bərpa bayt-dəqiq ✓ (353 895) → reload. JS 0.

## [2026-10-18 · 15] code | ☐ 7b Toplu qiymət kilidi · ☐ 7c material FIFO alış tarixi ilə
① Toplu qiymətdə bağlı dövrdə sərf olunmuş partiya sətrində «KİLİDLİ: bağlı dövrdə sərf olunub (Sİ-№ · tarix)»; saxlamada SƏRT BLOK (heç nə yazılmır). Klik (test: Quba kilidi 17.10, Test derman qiymətsiz): sətir kilidli ✓, saxla → qırmızı toast, audit 0, override yox ✓. ② `_rawMaterials`: partiyalar alış tarixi ilə sabit sıralanır (tarixsiz əvvəl) — bütün FIFO istehlakçıları bu sıranı oxuyur. Klik (test: QA-FIFO 10.10 əvvəl, 01.09 sonra yazıldı) → transferdə «FIFO (ƏN KÖHNƏ ƏVVƏL)» 01.09 partiyası (5 ₼) ✓. Real datada sırasız alış yoxdur — mövcud rəqəmlər dəyişmir. Yan fix: 7 yerdə miqdar onluğu vergül («34,16 litr»). Bərpa bayt-dəqiq ✓ (353 895) → reload. JS 0.

## [2026-10-18 · 14] fix | PHI satış xəbərdarlığı — FIFO aralığı + «həll edildi» (sahib: a + b)
Sahib: «hər satışda xəbərdarlıq bezdirər»; mənim ilk nümunəm səhv idi (köhnə 100 t satılana qədər də xəbərdarlıq verirdi — sahib tutdu). Düzəldi: ① sortun bu sezon yığımları tarix sırası ilə aralıqlara (kq) düzülür, satışlar da ardıcıl; xəbərdarlıq YALNIZ bu satışın aralığı PHI partiyasının aralığına düşəndə (mətndə hər iki aralıq). ② Yığım detalında Sahib üçün «Partiya həll edildi» (səbəb ≥5, audit, «Geri al»). Klik (test: Sİ-065 Cresthaven 50–55 kq): 20 kq → xəbərdarlıq yox ✓ · 52 kq → var ✓ · həll edildi → 52 kq xəbərdarlıq yox ✓, audit ✓. Bərpa bayt-dəqiq ✓ (353 767) → reload. JS 0. Qeyd: satış yığımı üstələyəndə (Golden: 5 kq yığım, 1 516 kq satış) artıq satış FIFO-da yer tapmır → xəbərdarlıq yox; bu, «məxrəc şübhəlidir» siqnalı ilə artıq görünür.

## [2026-10-18 · 13] code | ☐ 7 PHI satışda — amber + məcburi səbəb
Gəlir forması: eyni bağ + sortun açıq sezonda phiKen-li tamamlanmış yığımı varsa amber blok + səbəb xanası (≥5 simvol, olmasa «Gəliri qeyd et» boz); ixracda MRL mətni; yalnız alış lotundan satış yoxlanmır. Qeyddə `phiKen {reason, export, hv}` + auditdə «⚠ PHI pozulmuş yığım (İXRAC): Sİ-035 · səbəb». Klik (test: Sİ-035-ə phiKen): Golden yerli → xəbərdarlıq ✓ · İxrac → MRL mətni ✓ · səbəblə saxlanıldı, qeyd + audit ✓. Test zamanı diaqnostika log-u əlavə edilib silindi. Bərpa bayt-dəqiq ✓ (353 767) → reload. JS 0.

## [2026-10-18 · 12] fix | 2 zəif nöqtə bağlandı (sahib təsdiqi)
① Planda sahəyə çıxış: gözləyən dərman işinin preparatı Aqronom tövsiyəsindən. Klik (test qeydi: 20.10 Dərmanlama ← AQ-006, Test derman reiH 7) → 21.10 Budama planında «20.10-da vurulması planlaşdırılıb (… · AQ-006) — 27.10-dən təhlükəsizdir» ✓. ② İş növü redaktəsində vahid sahəsi kilidli izahla (QA-Tor çəkmə: «metr — dəyişmir: 2 tamamlanmış iş») ✓; işsiz növdə (QA-Baxış işi) seçim açıq ✓. Bərpa bayt-dəqiq ✓ (353 767) → reload. JS 0.

## [2026-10-18 · 11] code | ☐ 5 vahid bloku · ☐ 6 planda sahəyə çıxış
⑤ İş növü redaktəsində vahid dəyişəndə tamamlanmış/yarımçıq iş varsa SƏRT BLOK (qırmızı toast, yazı yox). Klik (QA-Bağ, QA-Tor çəkmə): metr → ədəd → «2 tamamlanmış iş var — vahid dəyişmir», vahid metr qaldı, audit 0 ✓. ⑥ Yeni iş formasında (plan) kvartala vurulmuş dərmanın reiH/reiM müddəti pozulursa amber sətir (blok yox; səbəb tamamlamada). Klik: Test derman reiH=7 (test) → Alma 3-cü kvartal · Budama · 18.10 → «17.10-da vurulub, əl işləri 7 gün — 24.10-dən təhlükəsizdir» ✓; traktor seçiləndə (reiM boş) xəbərdarlıq yox ✓. Bərpa bayt-dəqiq ✓ (353 639) → reload. Zəif nöqtə 2 yeni → Backlog.

## [2026-10-18 · 10] fix | Zəif nöqtələr bağlandı (3)
① Giriş/çıxış toast-u: `_silent` — girişdən sonra toast yoxdur ✓. ② Vergül onluq: mny/qtyKgStr + 15 hektar/₼·kq yeri + ton — Gəlir 6,41 t · 1,14 · 1,20 ₼/kq, Bağlar 21,3 ha ✓; Yeni gəlir forması inputları boş/30 (pozulmayıb) ✓. ③ Davamiyyət təsdiqi — prototipdə anlayış yoxdur, kodsuz bağlandı (səbəb Backlog-da). Yoxlama yazısız (real data oxundu), JS 0.

## [2026-10-18 · 9] ui | İşçilər siyahısında işdən çıxma görünür (sahib skrinşotu)
Nərmin (real data, sahib 17.10 yazdı) siyahıda digərləri kimi görünürdü. İndi: status sütununda «İşdən çıxıb · 17.10.2026» (açar yox), sətir opacity .5, detalda «İşdən çıxma tarixi · seçimlərdə görünmür». Yoxlama sahibin real datasında, yazısız ✓. JS 0.

## [2026-10-18 · 8] fix | İşdən çıxma — tarix inputu + seçimlərdən çıxır · zəif nöqtələr
Sahib: tarix input date olsun; çıxıbsa seçimlərdə görünməsin; zəif nöqtələr atlanmasın. Formada `date` sahə tipi (agri-dinp) · `regOff('workers')` leftOn < bu gün → bütün işçi seçimlərindən düşür. Klik: Elnur 15.09 → iş formasında Elnur 0, Bəxtiyar/Nərmin 1 ✓; redaktədə tarix geri dolur ✓. **Bug tapıldı və düzəldi:** aylıq işçi redaktəsi hər dəfə yalançı ad dəyişikliyi yazırdı (audit + userRenames). Kilid: yanacaq/tara/davamiyyət/transfer/import qeydin bağı ilə. Başlıq «Reyestr · Sistem». **Öz səhvim:** regOff-a sətir-ortası `//` şərh qoydum → logic class yüklənmədi (ağ ekran), log-dan tutuldu, `/* */` ilə düzəldi; data toxunulmayıb (hash eyni). Backlog-da «Zəif nöqtələr — izlənir» siyahısı açıldı. Bərpa bayt-dəqiq ✓ (351 373) → reload.

## [2026-10-18 · 7] code | ☐ 3 avans maaşdan · ☐ 4 işdən çıxma tarixi
③ Maaş pəncərəsi işçinin bu bağdakı avansını (müsbət balans) görür: default «indi ödənilən» = maaş − avans, qalanı FIFO allokatoru avansla bağlayır; izah «Avans 200 ₼ maaşdan çıxılır · İndi 400 ₼ kassadan · qalan 200 ₼ avansdan — ödənilib»; auditdə «avansdan çıxılır». Klik: test avansı 200 → MS-079 600 = ÖD 400 + avans → «ödənilib — ödənişlə bağlanıb» ✓. ④ Aylıq maaşlı işçi redaktəsində «İşdən çıxma tarixi» (`leftOn`, gg.aa.iiii yoxlaması, audit); maaş siyahısı: çıxdığı ay və əvvəl qalır (deaktiv olsa da), sonra düşür. Klik: Elnur 15.09 → oktyabr yox, sentyabr var ✓. Qalır: leftOn-dan sonra işçi seçim siyahılarında hələ görünür (deaktiv etmək ayrıca). Bərpa bayt-dəqiq ✓ (351 245) → reload.

## [2026-10-18 · 6] code | ☐ 1 (+7a) kilid bağ-bağ · ☐ 2 norma/doza faizi bağ-bağ
① `cfgLockByFarm {farm: iso}` — xəritə yoxdursa köhnə `cfgLockDate` hamasına; `lockIso(f)`/`lockBad(d,f)` — 15 çağırış yerinə qeydin bağı verildi (verilməyən yerdə aktiv bağ, «Bütün bağlar» = ən sərt). Pəncərədə: bağ-bağ cəri kilid siyahısı · «Yalnız X / Bütün bağlara eyni (N)» · açıq işlər amber (gözləyən plan + qiymətsiz partiya; Quba 30.09 → «26 qiymətsiz partiya») · audit «dövr kilidi · Quba Bağı: — → 30.09.2026» · çip «Kilid: bağ-bağ». 7a: gözləyən (materialsız) işin ləğvi kiliddən keçir. ② `pctOf(key,f)` + `cfgDozaPctF/cfgNormPctF` — Tənzimləmələrdə aktiv bağa yazılır, «Bütün bağlar» = hamasına; Tamamlamada işin bağının həddi. Klik: Quba doza 15 → xəritə {f1:15}, qlobal 20, Şamaxı 20 ✓, audit ✓. Hər testdən sonra bərpa bayt-dəqiq ✓ (351 245) → reload. Nit: Tənzimləmələr başlığında «Reyestr · 0 qeyd». MOBİL ×4 — mərhələ sonu.

## [2026-10-18 · 5] decision | Yoxlama sessiyası bağlandı
Sahib: A24/material silmə/A14 tövsiyə ilə (☐ 7i–7k) · A10 = a (☐ 7l: lotdan satış lotun sezonuna). A10 kodla bağlandı (`seasonAt` satış tarixi ilə), test lazım olmadı. Növbəti: kod 1–7l.

## [2026-10-18 · 4] qa | Yoxlama hissə 4 (kod) + Reyestr icazəsi
Sahib: Reyestr/Tənzimləmələr/Rollar icazəsi indiki kimi (rol matrisi), kod dəyişmir; risk yoxlandı — rol matrisini yalnız Sahib dəyişir ✓. A13 ☐ 7g. Kod oxunuşu: A24 fərq (doza kənarı pəncərəsiz) · A28 uyğun · material silmə boşluq (əkmə/qalıq bloklamır) · A14 fərq [Ehtimal] · A10 açıq. Yazı yoxdur.

## [2026-10-18 · 3] qa | Yoxlama hissə 2–3 + sahib qərarları
Sahib: A3 icazə · A4/FIFO/dublikat → kod (☐ 7a–7d) · A16 haqq planın günü (☐ 7e) · A17/A18 sərt blok (☐ 7f) · A27 müştəri məcburi qalır. Klik: A22 ✓ · net-0 ✓ (6 485 = 6 485) · A29 ✓ · A25 fərq (baxış rolu davamiyyəti görür) · A13 fərq (Operator tarifi dəyişə bilir). Mühasib nav-ında Tənzimləmələr görünür. Bərpa bayt-dəqiq ✓ → reload ✓ (350 092 / 1287). Qalır: A10, A14, A24, A28, material silmə.

## [2026-10-18 · 2] qa | Backend vault yoxlamaları — kod + data oxunuşu (hissə 1)
Sahib tövsiyələri qəbul etdi (icra sırası, icarə ha fərqi amber). Kodla bağlandı: A3 fərq (gözləyən iş ləğvi də kilidlə bloklanır) · A4 boşluq (Toplu qiymət kilidi yoxlamır) · A8 uyğun · FIFO: yanacaq tarixlə ✓, material yazılış sırası ilə ✗ · CSV «Fərq» sütunu həmişə boş · dublikat yoxlaması yalnız iş növündə i/ı/İ/I-ni tutur · net-0 uyğun [Ehtimal]. 13 bənd klik testinə qaldı. Yazı yoxdur, data toxunulmayıb (350 092 / 1287). → `hesabat/Backend vault - yoxlama sessiyası - 2026-10-18.md`.

## [2026-10-18 · 1] decision | Backend vault sual forması cavablandı
12 sual: v1 = kassa sayımı, torpaq sahibi tərəf, kvartal tarixçəsi, gözlənilən gəlir, çiləmə jurnalı ixracı · v2 = 8 bənd · rədd = WhatsApp, verəcəyin yaşı, aylıq anbar sayımı · 9 qayda (Operator pul maskası, Tənzimləmələr yalnız Sahib, əkmə yalnız arxiv, itki ləğvi, icarə müqavilə ha, Aylıq/Subicarə çıxır və s.). → [[Decisions]] 18.10, [[Backlog]] ☐ 8–14. Kod dəyişmədi.

## [2026-10-17 · 12] meta | Sessiya bağlanışı — backend vault analizi bitdi, suallar 18.10-a
Sahib formanı cavablamadı: «sabah edək, hər şeyi wiki-yə yaz, sabah ilk iş bu olsun». Yazıldı: `hesabat/Backend vault analizi - SAHİB SUALLARI (18.10 ilk iş).md` (12 sual, default-larla) · Backlog «▶ 18.10 İLK İŞ» (suallar → test sessiyası → kod → wiki qaydaları) · Decisions 17.10 (4 ziddiyyət, 6 funksiya, Shoomla/AI). Kod bu sessiyada: 17.10·1–6 (fix-lər + mobil ×4); analiz zamanı kod dəyişmədi. Brauzer: real data bərpa olunub (349 836 bayt, audit 1285); `sessionStorage.__qa1710snap/meta` test açarları sessiya bağlananda öz-özünə silinir (localStorage-a yazılmayıb). `__snapB0610` hələ localStorage-dadır (sahib qərarı).

## [2026-10-17 · 11] research | Backend vault — Hissə 6 + yekun sual forması
`_konvensiya`, KOD-QERARLARI, MVP-1 audit, oyun-xəritə planı oxundu. Əsas: backend «SRS tərəfi qalanlar»ı kanon sayır (kassa sayımı, aylıq anbar sayımı, torpaq sahibi = tərəf, icarə 4 tip, retro tavanı) — bizim wiki-də hər biri üçün qərar yoxdur; ad müqayisəsində i/ı/İ/I bir hərf (prototipdə yoxlanmalı); unikallıq qaydaları wiki-yə yazılmalı. Hissə 2–6 sualları bir formada sahibə göndərildi. → `hesabat/Backend vault analizi - Hissə 6 …`.

## [2026-10-17 · 10] research | Backend vault — Hissə 5: rəqiblər (SoftFarm, LiteFarm)
17.06 rəqib araşdırması bağçılıq gözü ilə süzüldü: götür — kvartalın tam tarixçəsi (data var, v1) · gözlənilən qiymət → gözlənilən gəlir (kiçik, v1) · illik plan/büdcə + plan↔fakt (v2) · çiləmə sertifikasiya jurnalı ixrac üçün · hava inteqrasiyası · oflayn iş qeydi (frontend tələbi) · yardım düyməsi. Götürülmür: NDVI/VRA, GPS telemetriya, kadastr API, heyvandarlıq. İrad: rəqib araşdırması köhnədir, prototipin üstünlükləri marketinq üçün yazılmayıb. → `hesabat/Backend vault analizi - Hissə 5 - rəqiblər - 2026-10-17.md`.

## [2026-10-17 · 9] research | Backend vault — Hissə 2b (anbar/maliyyə/kassa) + 2c (qalan modullar); sahib qərarları wiki-yə
Sahib 4 ziddiyyəti bağladı (Decisions 17.10: kilid bağ-bağ · yığımsız sezon prototip kimi · maaş tarixi prototip kimi · norma/doza faizi bağ-bağ) + 6 funksiya Backlog-a (☐ 1–7). 2b: kassa sayımı (backend `cash_counts`, prototipdə yox) · ümidsiz borc · verəcəyin yaşı · FEFO · çox vahid · FIFO sırası alış tarixi ilə (prototip massiv sırası — yoxlanmalı). 2c: Operator pul maskası · «Torpaq sahibləri» reyestri · icarə xatırlatması · sahə işləri CSV-də köhnə «Fərq» sütunu (yoxlanmalı) · REI siqnalında prototip qabaqdadır. Sahib suallarının yekun forması analiz sonunda (sahib: b). → `hesabat/Backend vault analizi - Hissə 2b|2c …`.

## [2026-10-17 · 8] research | Backend vault — Hissə 2: owner qərarları §30–§44 ↔ prototip
Sahib: prototip + bizim wiki KANONDUR; backend sonra bizim wiki-ni götürüb uyğunlaşacaq. OWNER-QERARLAR-2 + 3.06 oxundu: 30 qərar müqayisə olundu — 4 ziddiyyət (dövr kilidi bağ-bağ ↔ qlobal; yığımsız sezon Ziyan ↔ «—»; maaş tarixi ayın son günü ↔ bu gün; norma/doza faizi bağ-bağ ↔ qlobal), 14 «yoxlanmalı», prototipə əlavə namizədləri (kilid açıq-iş sayı, avans maaşdan çıxılır, işdən çıxma tarixi, vahid dəyişmə qadağası, REI planda amber, phi_mode ixrac bloku). Brend Shoomla qəti + AI planı (§39) bizim wiki-də yoxdur. → `hesabat/Backend vault analizi - Hissə 2 - owner qərarları - 2026-10-17.md`.

## [2026-10-17 · 7] research | Backend vault (Obsidian «agri») analizi — Hissə 1
Sahib backend developerin vault-unu yüklədi (`uploads/agri/`). Oxundu: CLAUDE, NOW, index, ACIQ-SUALLAR, project-overview, mvp-roadmap, lint-09-23, SESSION-STATE, PLAN-mvp2, 3.03, 3.11. Əsas tapıntı: backend prototipin **23.09** surətinə bağlıdır (`claude_design_logic_view/`); 24.09–17.10 dəyişiklikləri (strukturlu Aqronom, Göllər B1–B8, REI gün əl/maşın, çox-sortlu iş, fertiqasiya modeli, ödəniş günləri) backend-də yoxdur; yığımsız sezon üzrə owner cavabları ziddir (prototip Ziyan ↔ backend Q5 c). → `hesabat/Backend vault analizi - Hissə 1 - 2026-10-17.md`. Kod dəyişmədi.

## [2026-10-17 · 6] fix + rebuild | Mərhələ 3 hissə 2 fix-ləri (sahib: «dediklərini elə») · MOBİL ×4
① CSV (Maliyyə): aktiv bağa tabe («Bütün bağlar» → hamısı; modalda hansı bağ yazılır) · Ödəniş sütunu canlı (`_debtAlloc`: ödənildi / qismən (qalıq) / veriləcək) · anbar alışları («Anbar alışı · Məsrəf/Sərmayə») və ÖD qəbzləri (alınan/verilən) daxil · tarixə görə azalan. Yoxlama: QA-Bağ 40 sətir, yalnız QA-Bağ; Məsrəf cəmi CSV = ekran 2 223 ₼; MS-066 «qismən (qalıq 250)» = ekran. ② «İş qeydinə çevir» işçi default-u bağın öz kateqoriyasından (QA-Bağ → QA-Fəhlə · 30 ₼) ✓. ③ Telefon başlığı: söz-loqo gizli, bağ adı 84 px, ikinci cihaz düyməsi yığıldı, gap 6 → 403/403 ✓, zəng + avatar görünür. ④ Aqronom formasında preparat altında «PHI N gün · sahəyə çıxış əl/maşın · suvarma gözləməsi» (yazılmayıbsa deyir) ✓. ⑤ Dövr kilidi bir toast ✓ · sezon bağlamada 0 ₼ halında düzgün mətn · jurnal default aralığında köhnə «gözləyir» qeydləri də görünür · Ödə/Maaş pəncərəsində Sahib üçün tapşıran/ödəyən default özü. Geri götürülən nit: «kilid blokunda Ödə pəncərəsi bağlanır» — yanlış (test köməkçisi toast-u modal sandı; kod bağlamır). Bərpa bayt-dəqiq ✓ (349 964), JS 0. MOBİL ×4: skelet ×2 2 241 737 bayt — tpl round-trip ✓ · logic === DC ✓ · parse ✓ · yeni identifikatorlar ✓ · support.js eyni; bundle ×2 (2,3 MB) açılır, JS 0. Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir. Qeyd (yeni, düzəldilmədi): Gəlir tabında «0.49 t», «1.53 ₼/kq» — nöqtəli onluq.

## [2026-10-17 · 5] qa | Mərhələ 3 hissə 2 — YEKUN (Mühasib işləri Sahiblə, sezon, Aqronom, telefon)
Maaş → qismən ödəniş (FIFO) → kassa → dövr kilidi → kilidli tarix bloku PASS; sezon bağlama PASS; Aqronom tövsiyə PASS. Tapıntılar: CSV ekrandan fərqli (status köhnə, anbar alışı və ÖD qəbzləri yox, bütün bağlar) · «İş qeydinə çevir» işçi default-u Quba kateqoriyası (sərt kod) · telefon başlığı 484/403 · Aqronom PHI/REI görmür · kassa uzlaşdırması yoxdur. → `hesabat/QA v2 - Merhele 3 - hesabat (hissə 2) - 2026-10-17.md`. Kod dəyişmədi; bərpa bayt-dəqiq ✓ (349 836, audit 1285), JS 0.

## [2026-10-17 · 4] fix | Sərmayə siyahısı — anbar alışı sətirləri (sahib skrinşotu)
Anbar alışı (MA-…) sətirlərində tarix yalnız il idi, tərəf «—», sənəd № yox, status çipi yox; sıra «əvvəl SR, sonra MA» idi. İndi: tam tarix · tərəf · MA-№ · status (nağd → ödənilib, nisyə → veriləcək/qismən/ödənilib `_debtAlloc['mat:id']`) · siyahı tarixə görə azalan (MA-012 17.10 üstdə). Tarix süzgəci alış sətirlərini də tutur (əvvəl tarixsiz idi — süzgəcdə itirdi). Status süzgəcində «təsdiqlənmiş» çıxdı (ödəniş statusu deyil; yalnız ödənişi izlənməyən köhnə qeyd varsa «köhnə qeyd» kimi görünür). Yoxlandı: real datada 9 sətir, JS 0, yazı yoxdur.

## [2026-10-17 · 3] fix | Mərhələ 3 hissə 1 bug-ları (sahib: «bugları düzəlt»)
① İdarə paneli Alacaq: bütün müsbət balanslar (təchizatçıya artıq ödəniş də) — Kassa ilə eyni (Quba: 6 030 + 6 485 = 12 515 ✓); etiketlər «kənar tərəflər». ② Maya/lot/göndərmə ₼/kq — vergül onluq (18 yer); Maya tabında təkrar «+ İxrac» düyməsi çıxdı. ③ Yeni iş qeydində iş növü BOŞ başlayır (5 default yeri, Aqronom «İş qeydinə çevir» strukturlusuz da); seçilməsə qırmızı toast, yazı yoxdur. ④ Baxış rejimi: üstdə «rolunuz yalnız baxışdır» zolağı; gizləndi — Maaş hesabla, Məsrəf «Ödə» çipləri, Aqronomluq (Tövsiyə yaz / İş qeydinə çevir / Görülüb / nəticə), Texnika əlavə. ⑤ Eyni toast 1,5 s ərzində təkrar çıxmır. Sahib qərarı: Mühasib hüququ test datasıdır, dəyişmir. Aqronom girişi `aqronom@agroshefa.az` (Zaur Əliyev) — yaza və qiymətləndirə bilir ✓. Klik tur: ①②③④ PASS (Mühasib: Maliyyə/Kassa/Aqronomluq/Bağlar/Texnika — yazı düyməsi 0), JS 0, audit dəyişmədi, bərpa bayt-dəqiq ✓ (348 823). MOBİL ×4 — mərhələ sonunda.

## [2026-10-17 · 2] qa | Mərhələ 3 hissə 1 (sahib: «təsdiq gözləmədən keç») + doza mesajı litrlə + AQ-006 nəticəsi silindi
Doza kənarı mesajı: «bu sahəyə tövsiyə ilə X L lazımdır, yazılıb Y L». AQ-006 «təkrar lazımdır» nəticəsi silindi (sahib göstərişi; audit +1 → 1276). Mərhələ 3: Sahib (pul/borc, maya, gecikmiş tövsiyə), Briqadir (davamiyyət → plan → Tamamla), Mühasib (maaş — rol baxışdır, bloklandı); Aqronom istifadəçisi yoxdur. Əsas: panel Alacaq 0 ↔ Kassa 6 030 bug · Maya tabı nöqtəli 4 onluq (reqressiya) · iş növü default «Parsinka» riski · baxış rejimində yazı düymələri aktiv. → `hesabat/QA v2 - Merhele 3 - hesabat (hissə 1) - 2026-10-17.md`. Bərpa bayt-dəqiq ✓ (348 168), JS 0. Kod dəyişikliyi yalnız 17.10·1–2 fix-ləri.

## [2026-10-17 · 1] fix | Sahib tapıntıları (5 skrinşot): toast növü · davamiyyət banneri · «Təkrar lazımdır» · Aqronomluq axtarışı
Sessiya əvvəli: 16.10·17 Reyestr vizual yoxlaması verifier-ə verildi; data kompüterdə 345 KB, audit 1268. ① `_toastKind`: bloklanan əməliyyat mesajları (23 yer: «deyil», «yoxdur;», «olunmur», «silinmir», «yalnız Sahib/bu gün/öz», «Əvvəl …») yaşıl əvəzinə qırmızı. ② Davamiyyət: pəncərədən kənar tarixdə amber «DÜZƏLİŞ kimi yazılacaq» əvəzinə qırmızı «yalnız baxmaq olar, saxlanmır». ③ «Təkrar lazımdır»: nəticə yalnız təkrar tövsiyə yazılanda saxlanır (`agEvalPend`), eval-a `repeat: AQ-№`, audit həmin anda; × / Ləğv → heç nə yazılmır. ④ Aqronomluq: siyahı üstündə axtarış (AQ-№, hədəf, mətn, preparat, kvartal, status, tarix). Doza sualı (AQ-006 → 4 L / 1,84 ha = 2,17 L/ha, +117%) — kod düzgün, izah sahibə verildi. Parse ✓. MOBİL ×4 — mərhələ sonunda.

## [2026-10-16 · 18] meta | Mərhələ 3 başlamadı — data bu cihazda yoxdur
Sahib telefondan girib; brauzer yaddaşı cihaza bağlıdır → burada yalnız ilkin 3,6 KB (audit 2). Real data (339 KB, audit 1223) sahibin kompüterindədir. Heç nə yazılmadı/silinmədi. Sabah kompüterdən davam: Mərhələ 3 (İstifadəçi) — `hesabat/QA v2 - Merhele 3 - Istifadeci - 2026-10-15.md`. Əvvəl verifier nəticəsi (Reyestr bütün bölmələr) yoxlanacaq.

## [2026-10-16 · 17] ui | Reyestr: yumşaq SVG ox + yeni üslub BÜTÜN bölmələrdə (sahib)
Ox: 16 px SVG chevron, boz dairəvi fonda, 0.32 s cubic-bezier fırlanma; alt siyahı keçidi eyni əyri. Bütün bölmələrdə: sətirdə yalnız «Redaktə», «Sil» redaktə pəncərəsinin içində (qırmızı); başlıq = bölmə adı + «Reyestr · N qeyd»; konkret əsas düymə; telefonda kart (Tənzimləmələr, Giriş & Rollar, Əməliyyatlar xaric — onların öz görünüşü var). Bütün sütunlar görünür. Viewport bu dəfə əlçatmaz idi — vizual yoxlama verifier-ə verildi. Parse ✓, mobil skelet yeniləndi.

## [2026-10-16 · 16] ui | Reyestr menyusu — açılan siyahı (ox + yumşaq keçid) · bütün sütunlar geri (sahib)
Menyuda «Reyestr»in sağında ▾ ox; Reyestrdə ikən kliklə aç/bağla (grid-template-rows 0.28 s keçid, ox 180° fırlanır); başqa bölmədən klik → Reyestrə keçir və açılır. Müştərilər/Təchizatçılar: Ad · Növ · Telefon · Ünvan · VÖEN · Qeyd · Balans · Status — hamısı görünür (sahib: «heç bir sütun yığışdırılmasın»); telefon bir sətir; balans sağa; «Sil» redaktə pəncərəsində; başlıq + «Yeni müştəri» qaldı. JS 0. Bundle-lar sonrakı sessiyada yenilənməlidir (quota).

## [2026-10-16 · 15] ui | Reyestr cədvəli səliqəyə salındı — Müştərilər/Təchizatçılar (sahib «hamısını et»)
Sütunlar: Ad (altında növ · telefon) · Balans (sağa) · Status · Redaktə; ünvan/VÖEN/qeyd «Ətraflı bax»da. Sətirdə «Sil» yoxdur — redaktə pəncərəsinin içində (qırmızı, solda). Başlıq: bölmə adı («Müştərilər»), alt sətir «Reyestr · N qeyd»; əsas düymə konkret («Yeni müştəri» …). Telefonda kart (ad, növ·telefon, balans, Aktiv/Deaktiv, «Redaktə»). Sətir hover artıq var idi. Sabit başlıq — cədvəl üfüqi scroll qabında olduğu üçün işləmir, tətbiq edilmədi. Qalan 11 bölmə köhnə cədvəldədir (sahib baxışından sonra). JS 0, bərpa ✓.

## [2026-10-16 · 14] ui | Reyestr bölmələri əsas sol menyuda, «Reyestr»in altında (sahib)
Reyestr açıq olanda menyuda alt siyahı: qrup başlıqları (Tərəflər · İşçilər · Kataloq · Sistem) + 13 bölmə, aktiv yaşıl; menyu yığılanda gizlənir; telefonda menyu çekmecəsində də var. Səhifə içindəki sol panel çıxarıldı (cədvəl tam en). Telefonda «Bölmə» seçim qutusu qaldı. JS 0, bərpa ✓, MOBİL ×4 yeniləndi.

## [2026-10-16 · 13] ui | Reyestr — solda şaquli bölmə siyahısı (Təklif 1, sahibə göstərilir) + «[object Object]» toast fix
Masaüstü: 220 px sol panel, qrup başlıqları (Tərəflər · İşçilər · Kataloq · Sistem) klik tələb etmir, 13 bölmənin hamısı görünür, aktiv yaşıl fon + sol xətt; sağda cədvəl. Telefon: «Bölmə» seçim qutusu. Əsas: NN/g vertical nav, SKY UX vertical tabs. Toast: tərəf adı obyekt xanasından (`_cellName`). Təklif 2 (cədvəl səliqəsi) sahib qərarını gözləyir. JS 0, bərpa ✓.

## [2026-10-16 · 12] ui | Toast react-toastify üslubunda · Reyestr qrupları geri alındı (sahib)
Toast: sağ-yuxarı yığın (maks 4), növ mətndən — xəta qırmızı «!» 6 s, xəbərdarlıq amber, uğur yaşıl «✓» 4 s; sol rəng xətti, «×», alt irəliləmə zolağı, klikdə bağlanır (`_fireToast(msg, kind?)` — köhnə çağırışlar dəyişmədi). Reyestr: 4-qrup görünüşü bəyənilmədi → 13 düz tab qaytarıldı. Öz səhvim yenə: tab sətrinə şərhi sətir ortasına qoydum — tab adları boş göründü, skrinşotda tutuldu, `/* */` ilə düzəldi. MOBİL ×4 yeniləndi.

## [2026-10-16 · 11] ui | Mərhələ 2 təklifləri tətbiq olundu (sahib: «hamısı, səbəbi düzgündürsə»)
«Əkili sahə» (Əkmələr KPI) · briqada adı yeni qeydlərdə kateqoriya adları («Həmyəlidən gələnlər + Qonaqkənddən · 56 nəfər»; köhnə qeydlər dəyişmir) · İdarə paneli: pul kartları yuxarı · Maliyyə: Gəlir · Məsrəf · Kassa · Maya + «Daha çox» · Reyestr: 4 qrup (Tərəflər · İşçilər · Kataloq · Sistem) · başlıq: ad/rol dar ekranda avatar title-ında, bağ adı bir sətir · pul formatı vergül onluq + bölünməz boşluq · norma-altı dövr seçicisi yalnız «Sahə» süzgəcində · əsas düymələr bir sətir, Anbar düyməsi «Alış» · Tamamla: xəta yalnız cəhddən sonra, üfüqi sürüşmə bağlandı · Bağlar alt başlığı sadə dil. **Tətbiq olunmadı (D1 — telefonda jurnal kartları):** Əməliyyat sütunu artıq `position:sticky` — «Tamamla» sürüşmədə də görünür; əsaslandırma zəiflədi, yeni element olardı. JS 0, bərpa bayt-dəqiq. MOBİL ×4 yeniləndi (2 218 903 ×2 + bundle ×2).

## [2026-10-16 · 10] ux | QA v2 Mərhələ 2 — hissə 2b + YEKUN
7 ekran əlavə (Materiallar, Xəbərdarlıqlar, Reyestr, Tamamla, Bağlar, Aqronomluq, Texnika). Sahib: Maliyyə gündəlik tabları = Gəlir · Məsrəf · Kassa · Maya. Top-10 dəyişiklik, 3 sual. Kod dəyişmədi, bərpa 339 561. Hesabat: `hesabat/QA v2 - Merhele 2 - Dizayner - YEKUN - 2026-10-16.md`.

## [2026-10-16 · 9] ux | QA v2 Mərhələ 2 (Dizayner) — hissə 2a
4 ekran (İdarə paneli, Sahə işləri, Kassa, Əkmələr) dar masaüstü + telefon. Əsas təkliflər: pul kartları yuxarı · telefonda jurnal kart siyahısı · başlıq ad/rol avatar menyusuna · vahid onluq ayırıcı · Maliyyə tabları 4 + «Daha çox» · düymə yazıları sığsın. Kod dəyişmədi, data bərpa olundu. Hesabat: `hesabat/QA v2 - Merhele 2 - Dizayner - hesabat 2a - 2026-10-16.md`. Qalan 2b: 8 ekran + formalar.

## [2026-10-16 · 8] rebuild | MOBİL ×4 — Mərhələ 1 sonu (bütün 16.10 fix-ləri)
Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 216 192 bayt (tpl 911 919 + logic) — tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · yeni identifikatorlar (formFarms, _salDueOf, ndCanPay, cDoneBad, expenseGroupsP, matCanWrite, loginFarmsStr) içində · support.js eyni. Bundle ×2 (telefon, iphone) 2,3 MB — açılır, JS 0, giriş ekranında «4 bağ · 12 modul». Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.

## [2026-10-16 · 7] data | Günəmuzd kateqoriyaları T44 Dəstə, Budama ustası, Yığım fəhləsi → yalnız Quba (sahib)
Şamaxı/Test/QA-Bağ surətləri (9 sətir) silindi — heç bir qeyddə işlənməmişdi (fwList, davamiyyət, maliyyə yoxlandı). Audit +1 (1222 → 1223). Reyestr → Günəmuzd tabı da bağa görə süzülür (baza yalnız Quba + işlətmiş bağ): QA-Bağ = QA-Fəhlə, Şamaxı = boş.

## [2026-10-16 · 6] fix | Maaş ödəniş günü — növbəti ay (sahib: B)
`_salDueOf`: oktyabr maaşı → 10 noyabr. Yoxlama: sentyabr maaşı (MS-066) «gecikib 6 gün», yeni oktyabr maaşı gecikmə siyahısına düşmür. Bərpa bayt-dəqiq.

## [2026-10-16 · 5] fix | Sahib cavabları (12 sual) + risklər R1–R10
S1 kanal istisnası · S3 maaş ödəniş günü (Bu gün + siqnal) · S4 sahəyə çıxış/suvarma siqnalı · S5 köçürmə yaşı · S6 bitdi sortu amber · S7 günəmuzd/işçi bağa məxsus · S8 «Yeni satış (göndərmə)» · S9 «son hərəkət» · S11 giriş mətni canlı + audit demo izahı + Checklist #26/#27 · R1 Audit 50 / Məsrəf 25 (DOM 2 533 → 1 383, 2 441 → 1 558) · R3 dərman default · R4 göl sırası · R6 tara «Aktiv» · R7 toast mətnləri · R8 «bütün bağlar» → bağ adı · R9 import növ/telefon · R10 «Məni xatırla» çıxdı. R5 yanacaq tarixi — artıq oxunuşda ISO-ya çevrilir (06.10 fix), dəyişiklik lazım olmadı. Hamısı real kliklə yoxlandı, JS 0. Öz səhvim: 2 yerdə şərhi sətrin ortasına qoymuşdum (göl sırası, audit səhifəsi) — skan tutdu, düzəldi. Checklist #203–#217. Bərpa bayt-dəqiq 339 492 (verifierin girişi +1 audit). MOBİL ×4 — mərhələ sonu.

## [2026-10-16 · 4] fix | QA v2 Mərhələ 1 — 10 bug fix (B1–B10)
Sahib: «sualları saxla, qalan bugları fix elə». B1 bağ əhatəsi formada + saxlama qapısı · B2 ödəniş min-tarixi açıq nisyədən · B3 nisyə pəncərəsində hədəfli «Ödəniş al» · B4 Yeni əkmə/iş qeydi aktiv bağla · B5 Damla istisnası şərhdən çıxdı · B6 izahat çox-sortda `splitBySorts` · B7 Reyestr mobil scroll · B8 baxır rədd toast + düymələr gizli · B9 rəqəm validasiyası (material, göl) · B10 əkmə cərgələri. Hamısı real kliklə yoxlandı, JS 0; öz səhvim (lkSave-də sətir-ortası şərh) test zamanı tutuldu və düzəldi, bütün faylda skan 0. Bərpa bayt-dəqiq 339 364 / audit 1219. Sənəd: `hesabat/QA v2 - Merhele 1 - bug fix + klik tur - 2026-10-16.md`. MOBİL ×4 — mərhələ sonu.

## [2026-10-16 · 3] qa | QA v2 Mərhələ 1 — hissə 1g (30.09–11.10 işləri + rollar)
Real kliklə, QA-Bağ. Yeni **bug**: Damla kvartalında suvarma xəbərdarlığı (sətir-ortası `//` ~13874) · Operator bağ əhatəsindən kənara (Quba) yazır · Xərc-izahat çox-sortlu işi çəki ilə, maya cədvəli ağac sayı ilə bölür · PHI/göl həcmi «abc», göl səviyyəsi «−5» səssiz qəbul · Tara sayımında baxır rədd + «Yadda saxlanıldı» · əkmə detalında «Cərgələr —». 4 risk, 4 sual. Göllər-matris sualı geri götürüldü. Bərpa bayt-dəqiq 339 364, audit 1219. Kod dəyişmədi.

## [2026-10-16 · 2] qa | QA v2 Mərhələ 1 — hissə 1f (Checklist qalanı)
Sahib qaydası (16.10): yalnız test, heç nə düzəldilmir; fix və suallar test bitəndən sonra. #1 #2 #10 #13b #14 #16 #17 #18 #20–#25 #28 PASS · #19 qismən. Yeni: **bug** Reyestr cədvəlləri telefonda `overflow-x:hidden` (Status/Redaktə/Sil əlçatmaz) · **bug** iş qeydi formunda kvartal başqa bağdan («f1k1») · risk: başqa bağın işçiləri seçimdə · 2 nit, 3 sual. Bərpa bayt-dəqiq 339 364 → reload, audit 1219. Kod dəyişmədi. Detal: gediş hesabatı «Hissə 1f».

## [2026-10-16 · 1] meta | QA v2 sessiya bağlanışı
Mərhələ 1 hissə 1a–1e yekunu Backlog-a köçürüldü («NÖVBƏTİ SESSİYA (16.10+)»): 4 bug, 5 risk/nit, 6 sahib sualı, qalan iş siyahısı və işləyən test texnikası. Kod dəyişmədi; real data bayt-dəqiq (339 364).

## [2026-10-15 · 6] qa | QA v2 Mərhələ 1 — hissə 1e (#9 qalan, #27)
**BUG/REQRESSİYA:** gəlir nisyəsində hədəfli «Ödəniş al» yoxdur (nisyə pəncərəsində yalnız «Bağla»), izah mətni isə onu göstərir — ehtimal 07.10 «Nisyə — qeyd-qeyd» kartının çıxarılması. Ümumi ödənişlə örtülmüş nisyənin ləğvi F-S3 üzrə keçir ✓. #27: tövsiyə + audit ✓, maliyyə yox ✓, axtarış görünür amma rol filtrli (sual). Göllər Operator/Aqronom nav-ında, matrisdə yox (sual). Bərpa bayt-dəqiq → reload ✓. Kod dəyişmədi.

## [2026-10-15 · 5] qa | QA v2 Mərhələ 1 — hissə 1d
Davamiyyət yaz ✓ · davamiyyətdən çox işçi blok ✓ · #15 Sİ plan ✓ · #196 ✓ · #16 materialsız ✓. #26 Operator: nav-da Maliyyə (matris icazəsi) + Göllər (matrisdə yox) — sual. Baxır rejimində «Toplu qiymət» yazısı bloklanır + audit ✓, amma bildiriş «Yadda saxlanıldı» (risk, Ehtimal). Bərpa bayt-dəqiq → reload ✓. Kod dəyişmədi.

## [2026-10-15 · 4] qa | QA v2 Mərhələ 1 — hissə 1c (#12, #13, #15)
#12 PASS · #13a/#13c PASS · #13b icra olunmadı (boş cərgə yoxdur) · #15 N2 davamiyyət qapısı düzgün bloklayır. **BUG:** «+ Yeni əkmə» və «Yeni iş qeydi» aktiv bağ əvəzinə Quba Bağını açır (`plantForm` ilkin `farm:'f1'`, başlıq düyməsi sıfırlamır). Audit +1 ✓. Bərpa bayt-dəqiq → reload ✓. Kod dəyişmədi.

## [2026-10-15 · 3] qa | QA v2 Mərhələ 1 — hissə 1b (Checklist #3–#11)
QA-Bağ-da real kliklə: #3 #4 #5 #6 #7 #8 #11 PASS. **#9 REQRESSİYA:** ümumi «Ödəniş al»da min-tarix köhnə (ödənmiş) nisyədən götürülür → ödəniş açıq borcdan əvvəlki tarixlə yazılır (kod ~8628, gəlir sətrində `_debtAlloc` şərti yoxdur). Ödəniş ləğvi borcu açır ✓. Nit: boz düyməyə klikdə izah yoxdur. Suallar: giriş «2 bağ» (4 var), Alacaq «son ödəniş» etiketi. Audit hər yazıda +1 ✓. Bərpa bayt-dəqiq (339 364) → reload ✓. Kod dəyişmədi.

## [2026-10-15 · 2] qa | QA v2 Mərhələ 1 — hissə 1a smoke
12 ekran × masaüstü/telefon: JS xətası 0. DOM: Audit 2 533 (>1 500, risk), qalanı ≤1 080. Telefon önizləməsində başlıq 469>403 (zəng/avatar kəsilir; ehtimal prototip toggle-ı). Suallar: «11 modul» vs nav 12 · audit 1226 vs yaddaş 1220. **14.10 «39 px düymə» tapıntısı geri götürüldü** — pointer:coarse qaydası var, ölçü yanlış mühitdə alınıb. Bərpa bayt-dəqiq (339 364) → reload ✓; snapshot sessionStorage-da (localStorage-a yazılmadı). Hesabat: `hesabat/QA v2 - Merhele 1 - hesabat -gedis- - 2026-10-15.md`.

## [2026-10-15 · 1] meta | QA promptu v2 (QA · Dizayner · İstifadəçi)
`hesabat/QA promptu v2 - QA Dizayner Istifadeci - 2026-10-15.md` (+ 3 ayrı fayl `hesabat/QA v2 - Merhele 1|2|3 - …`) — köhnə 2 promptu (uploads/, toxunulmadı) əvəz edir. Yeniləndi: Checklist #1–202, R-01…R-61, 16.08 sonrası kod cədvəli (sezon, lot, bağ-bağ reyestr, kassa icazəsi, arxiv, Göllər v1, Aqronom v1, iş qrupları, PHI/reiH/reiM/wash, ödəniş günləri), CLAUDE.md test intizamı (snapshot yaddaşa yazılmır, bərpa → reload, audit +1), DOM ≤1 500, 18 bug sinfi. Yeni: Mərhələ 3 — rol-rol real iş günü (sahib, briqadir, aqronom, mühasib).

## [2026-10-14 · 1] test | Ödəniş günləri — klik tur real kliklə (kanonik)
Tur: giriş → Reyestr → İşçilər → Yeni qeyd → Aylıq maaşlı (Ad, maaş 800). Nəticə 8/9 PASS: «156-965» → «15-96» + «Gün 1 ilə 31 arasında» ✓ · «1-8» → xəta yox, «Əlavə et» yaşıl ✓ · «1-9» → «Aralıq ən çox 1 həftə…» + düymə boz, klik heç nə etmir ✓ · «8-3» → «sonu əvvəlindən kiçik» ✓ · «abc5» → «5» ✓ · «0» → 1–31 xətası ✓ · «25-31» OK ✓ · «5» OK ✓. **Tapıntı (mobil):** modal düymələri 39 px (<44 qaydası); xəta mətni düymələrin altında qalır, görmək üçün scroll lazımdır. Qeyd yazılmadı (Ləğv et); `agriUserData.v1` dəyişmişdi (giriş/görünüş) → bayt-dəqiq bərpa ✓ → reload ✓; localStorage-a snapshot açarı yazılmadı.

## [2026-10-13 · 1] meta | Sessiya bağlanışı — qərarlar wiki-yə
Sahib: demo saxlanılır, iş kanonikdə davam edir. Yazıldı: [[Decisions]] 13.10 (demo statusu + sinxron qaydası), 11.10 (demo data məntiqi, ödəniş günləri). [[Backlog]] «▶ NÖVBƏTİ SESSİYA» — 6 bəndlik sıra. Kod dəyişikliyi yoxdur.

## [2026-10-12 · 1] marketing | Shoomla Demo — post üçün data dəqiqləşməsi (yalnız demo fayl)
Jurnal: «· demo» fakt mətnindən çıxdı; import qeydlərində `noWage:1` → əmək haqqı sütunu/detal sətri gizli (əmək xərci 3 MS qeydindədir — 3 475 ₼; jurnalda 25 ₼ ilə hesablasaq 3 625 ₼ olardı, uyğunsuzluq). İşçi sətirləri kateqoriyaya bağlandı (A → Yığımçı, B → Fəhlə, Kişi). Davamiyyət: 19 gün (15.09–07.10), say = jurnal. Sİ-028 07.10 norma altı (8 nəfər, 4 100 kq, səbəb «Yağış…»), `cfgNaPeriod:0` (Hamısı) — kart tarixdən asılı olmadan görünür. Sİ-029 gözləyən plan — `demoToday`: hər açılışda bu günün tarixi. Tara: növ + TA-001…004; yeşik alışı Anbardan Taraya köçdü (SR-001 sərmayə 1 200 ₼, MA-002 silindi — ikiqat sayılmasın). GS-002: beh 2 400 + nisyə 4 000 (30.10). Kartlar: Əldə 6 805 · Olacaq 10 805 · Mənfəət 12 005 ₼.

## [2026-10-11 · 4] marketing | Shoomla Demo.dc.html — Instagram üçün demo nüsxə (sahib təsdiqi)
Kanonik fayla və `agriUserData.v1`-ə toxunulmayıb. Nüsxədə: ad/loqo Shoomla (1c işarəsi `brend/shoomla/svg`), təşkilat «Nümunə təsərrüfat», istifadəçi «Bağ sahibi» (BS), giriş demo@shoomla.az; bütün base demo seed-lər boşaldıldı (2 bağ, satışlar, anbar, jurnal, reyestr sətirləri, baseTaskDefs); yaddaş açarı `shoomlaDemo.v1`; daxili `_demoSeedStr` (7 reyestr/jurnal + 27 Sİ + 2 alış + 3 əmək + 2 satış). «Prototip» nişanı (telefon önizləməsində çərçivə içində) → toxunuş = demo datanı sıfırla. Uyğunlaşdırmalar: kvartal həndəsəsi (40 cərgə × 150 m, 3,5×1,2 m), sort əkmələri 2019; 20 000 kq satış 2 sorta bölündü (12 000 Golden Delicious + 8 000 Qızıl Əhmədi, 0,80 ₼/kq); Mis oksixlorid və yeşik = anbar alışı (Məsrəf); briqada A/B jurnalda sərbəst mətn, əmək 0 ₼ (import «köhnə qeyd» semantikası), əmək xərci 3 maliyyə qeydindədir. Yoxlama (mobil): İdarə paneli, Sahə işləri (jurnal + davamiyyət), Maya dəyəri, Materiallar — qadağan söz 0, konsol xətası 0; maya 0,0501 ₼/kq, marja 14 998 ₼, kassa 10 805 ₼.

## [2026-10-11 · 3] wiki | 4 konsept səhifəsi + scope dəqiqləşməsi (sahib təsdiqi)
Yeni: [[PHI and Waiting Periods]] · [[Season Model]] · [[Tara]] · [[Shipments and Storage Lots]] — mənbə Decisions + Backend Handoff (yeni qayda yoxdur, yalnız toplama). Scope qeydi: [[WIKI-SCHEMA]], [[Product Overview]], [[Decisions]] 11.10. Index Concepts + Glossary linkləri yeniləndi.

## [2026-10-11 · 2] lint | Wiki sağlamlıq yoxlaması
45 səhifə yoxlandı. Düzəldildi: 7 qırıq link (Plan B / Görüş — tire fərqi, «Materials and Stock (module)») · 4 yetim + 6 index-də olmayan səhifə → index «Research» və «Meta» bölmələri · ziddiyyətlər: [[Sales Channels]] (12.A kanal çıxdı), [[Product Overview]] (nav 12, Maliyyə 8 alt-tab, Aqronom rolu), [[Aqronomluq]] (07.07 → v1 A1–A8), [[WIKI-SCHEMA]] (dil: faktiki AZ). [[Glossary]]-ə 16 termin. Açıq (sahib): scope qaydası «soyuducu kənarda» ↔ Saxlama lotları; ayrıca konsept səhifələri (PHI, Sezon modeli, Tara, Göndərmə/Lot) yaradılsınmı.

## [2026-10-11 · 1] fix | Aylıq maaşlı işçi — «Ödəniş günləri» validasiyası
Sahib skrinşotu: «156-965», «12-65» qəbul olunurdu. İndi: yalnız rəqəm + bir tire yazılır (hər hissə ≤2 rəqəm, «–» avtomatik «-»); qəbul: tək gün (5) və ya aralıq a-b, 1≤a≤b≤31, b−a≤7 (məs. 1-8). Səhvdə qırmızı izah, «Əlavə et» bağlı. Məhdudiyyət: ay keçidli aralıq (28-3) qəbul olunmur; köhnə sərbəst mətnli qeydlər redaktədə düzəldilməlidir. Fayl: `caDefFields` payday tipi, `_pdClean/_pdErr`, `caOk`, şablon err sətri.

## [2026-10-10 · 1] brand | Shoomla loqosu — 4 variant → sahib seçimi 1c «Kvartallar» · brend dəsti
- Sessiya əvvəli: wiki + layihə analizi, hesabat sahibə verildi (kod dəyişmədi; 08.10-dan iş yox idi).
- Sahib tapşırığı: «Shoomla» (= agri FMS məhsulunun adı) üçün hər yerdə işləyən loqo. Sahib cavabları (forma): işarə + yazı · ciddi/peşəkar + təbii + müasir texnoloji · yaşıl tonlar · istifadə: telefon ikonu, veb başlıq, çap, qutu etiketi, sosial.
- **Variantlar** (`Shoomla Loqo.dc.html`, Tur 1; işarə komponenti `Shoomla Mark.dc.html`): 1a Cərgələr (Sora) · 1b Yarpaq + nöqtə (Manrope) · 1c Kvartallar (Space Grotesk) · 1d S-dövr (Outfit). Hər biri ağ fon / ikon / 48·32·16 px / tünd / tək rəng sınağı + «niyə belə» + zəif tərəf.
- **Seçim: 1c** (mənim tövsiyəm də idi). Səbəb: işarə məhsulun öz modelidir (bağ → kvartallar, yuxarıdan plan), bir sahə yarpaqdır (data + canlı bitki); kvadrat forma ikonu doldurur; 16 px-də 4 variantdan ən oxunaqlısı.
- **Brend dəsti** `brend/shoomla/` (25 fayl): svg/ — işarə (rəngli/ağ/qara), üfüqi loqo (rəngli/ağ/qara), şaquli loqo (rəngli/ağ), ikon (yuvarlaq/kvadrat) · png/ — ikon 1024/512/192, apple-touch 180, play-store 512, favicon 48/32/16, işarə 1024 (rəngli/ağ), loqo 2000 (rəngli/ağ/qara), sosial avatar 1080, örtük 1500×500. Yazı ƏYRİYƏ çevrilib (Space Grotesk 600, OFL) — şrift quraşdırmadan eyni görünür. Qaydalar səhifənin Tur 2 bölməsində (rənglər, boş sahə, minimum ölçü, hansı fayl harada).
- **Rənglər:** #15803d əsas · #65a30d yarpaq (ağ fonda) · #bef264 yarpaq (tünd fonda) · #14532d tünd fon · #0f172a yazı — proqramın mövcud yaşılı.
- Yoxlanmadı: şaquli SVG şəkil baxıcısında açılmadı (kod təmiz, brauzerdə açılmalıdır [ehtimal]). `agri FMS.dc.html`-ə loqo QOŞULMAYIB (sahib qərarı). «Shoomla» əmtəə nişanı / domen yoxlanmayıb.

## [2026-10-08 · 8] meta | Sessiya sonu — wiki yeniləndi
- index: 08.10 status · Backlog: «NÖVBƏTİ SESSİYA (09.10+)» (sahibdən gözlənilənlər · canlı yoxlanmamış 3 bənd · köhnə kiçik işlər) · Decisions: 08.10 qərarları (fertiqasiya, iş qrupu, çox-sort, Task 20 amber, çıxış günlə, çən sahələri, sort siyahısı) · Backend Handoff §1c (grp, fert, sorts, sort bölgüsü R-61, preparat gözləmələri R-60/R-62) · task sənədi: Task 18 və 20 ☑ klik turları ilə.
- Kod: `agri FMS.dc.html` (08.10·1–7). Mobil ×4 aktualdır (08.10·7). Bütün testlər snapshot → bayt-dəqiq bərpa ilə; real dataya toxunulmadı. Test nüsxə açarları yalnız sessionStorage-dadır (__snap0810*, __maya0810) — tab bağlananda silinir.

## [2026-10-08 · 7] feat + rebuild | Sahəyə çıxış GÜNLƏ, əl / maşın ayrı (sahib: a) · MOBİL ×4
- Səbəb: AZ bazarındakı preparatların çoxu rus nümunəli etiketdir — «əl işləri üçün çıxış 7 gün, mexanikləşdirilmiş 3 gün» [ehtimal; sahib etiketdə yoxlayacaq]. Etiketdən birbaşa köçürülür, iş qeydi də gün dəqiqliyindədir.
- Reyestr → Gübrə-dərman: `reiH` (əl işləri, gün) + `reiM` (maşınla işlər, gün) + `wash` (suvarma, saat — qalır). Tamamla: iş qeydində texnika seçilibsə `reiM`, yoxsa `reiH`; mesaj «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI … əl/maşınla işləri üçün N gün». 08.10·6-dakı `rei` (saat) sahəsi əvəz olundu (real datada yox idi — test bərpa olunmuşdu).
- **MOBİL ×4:** skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`) 2 200 406 bayt (tpl 909 947 + logic) — tpl JSON round-trip ✓ · logic parse ✓ · yeni identifikatorlar (fwSortsOf, splitBySorts, taskGroup, cDozaTankShow, agSortOptsM, reiH, _cIntWarn, cPhiReasonPh) ✓ · bundle ×2 (telefon / iphone) 2,3 MB. Telefon faylı açıldı: giriş → Sahə işləri (qrup filtri ✓) → Yeni iş qeydi (sort düyməsi ✓), üfüqi daşma yox. ≤480px ayrıca ölçülmədi (yeni elementlər flex-wrap / 100% en).
- Storage bərpa 336 110. Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.

## [2026-10-08 · 6] ui+feat+qa | Sort seçimi açılan siyahı (aylıq işçi kimi) · Task 20 ☑ (sahib: a + amber)
- **Sort:** Yeni iş qeydi sətrində və Aqronom «Yeni tövsiyə»də çiplər → düymə «Sort: Fuji, Golden» + açılan siyahı (✓ ilə çoxlu seçim, «Bütün sortlar (bütün kvartal)», «Bağla») — aylıq işçi seçimi ilə eyni nümunə (`opSortDdI`, `agSortDd`).
- **Task 20:** Reyestr → Materiallar → Gübrə-dərman: PHI (gün) yanında **İşçi girişi (saat, `rei`)** və **Suvarma (saat, `wash`)**. Tamamla: adi qrupun əl işi (budama, seyreltmə…) REI bitmədən → amber «İŞÇİ GİRİŞİ XƏBƏRDARLIĞI» + məcburi səbəb; su qrupu (yağış tipli; kvartal «Damla/damcı»dırsa yoxlanmır) → «SUVARMA XƏBƏRDARLIĞI». Gün dəqiqliyi: son gün = vurma + ceil(saat/24). PHI ilə eyni blok və `phiKen` saxlanışı; auditdə «gözləmə müddəti pozuldu». Gübrə intervalı YOX (etiket praktikasında yoxdur).
- **Klik tur (özüm, 6/6 PASS):** ① sort düyməsi → siyahı → Fuji + Golden ✓, düymə «Sort: Fuji, Golden», cərgə xanası gizləndi ② Aqronomda eyni ③ Test derman → İşçi girişi 12, Suvarma 6 saxlandı ④ Dərmanlama Sİ-071 (04.10, Test derman 1 L) → Budama Sİ-072 (04.10) Tamamla: «İŞÇİ GİRİŞİ … 05.10-dən təhlükəsizdir» ⑤ səbəbsiz → qalır «gözləyir»; səbəb → tamamlandı, `phiKen.reason`, audit ✓ ⑥ Suvarma Sİ-073 (Alma 1 = Damla) → xəbərdarlıq YOX (qayda üzrə). Yağış tipli kvartalda suvarma xəbərdarlığı — kod izi (REI ilə eyni yol). Storage bayt-dəqiq bərpa 335 854 + reload. Mobil ×4-də YOXDUR.

## [2026-10-08 · 5] feat+qa | Bir iş qeydi — BİR NEÇƏ SORT (sahib təsdiqi) · material sərfi sorta hədəfli
- Səbəb (sahib): iki ayrı sətir = iki Tamamla. Yoxlandı: əmək iki dəfə YAZILMIRDI (wageShare), amma 50/50 bərabər bölünürdü (sort ölçüsünə baxmadan).
- **Model:** `fwList[].sorts:[…]` (≥2 sort; 1 sort köhnə kimi `sort`). `fwSortsOf(w)` · `sortTreesIn(kvId)` (əkmələrin canlı ağacı − itki + rowSorts-un eid-siz qalığı) · `splitBySorts(kvId,sorts,amt)` qəpik dəqiq, son pay qalıq.
- **Forma:** Yeni iş qeydi → sort çipləri «Bütün sortlar» + kvartalın sortları (çoxlu seçim). ≥2 sortda cərgə xanası gizlənir + izah «əmək və material ağac sayına görə bölünür».
- **Əmək:** Tamamla → avto Məsrəf/sürücü qeydinin `lines` hər sort üçün ayrıca (ağac payı). **Material:** maya-da işin sortuna hədəfli (`_addKvCost(kv, amt, sort)`; əvvəl HƏMİŞƏ ortaq hovuza düşürdü — real datada sortlu+materiallı qeyd 0 idi, rəqəm dəyişmədi).
- Aqronom «İş qeydinə çevir»: artıq BİR sətir + `sorts` (08.10·3-dəki sort-sətir bölgüsü ləğv). Jurnal/detal «Fuji, Golden»; «Davam» sortları ötürür.
- **Yoxlama:** Maya dəyəri tabının mətni dəyişiklikdən əvvəl/sonra EYNİ (3 336 simvol). Klik tur (özüm, 5/5 PASS): çiplər ✓ → Fuji (cərgə xanası var) → + Golden (cərgə yox, izah var) → saxla Sİ-071 `sorts:[Fuji,Golden]`, jurnalda «Fuji, Golden» → Tamamla 100 ₼ → lines Fuji 19,08 + Golden 80,92 = 100,00. Storage bayt-dəqiq bərpa 335 726 + reload. Mobil ×4-də YOXDUR.

## [2026-10-08 · 4] ui+qa | Fertiqasiyada çən sahələri gizləndi (sahib: «bəli») · Task 20 qərarı: amber + səbəb
- Tamamla → Doza yoxlaması: fertiqasiya açarı yanılı olanda «İşçi məhlul», «Çən sayı», çən doldurma sırası və baraban təklifi GİZLİ; yerinə mavi izah «çən yoxdur … doza hektara görə (sərf ÷ sahə = L/ha)». Dərmanlamada dəyişmədi (`cDozaTankShow = !cFert`).
- Klik tur (özüm, 3/3 PASS): yeni Suvarma + işarə → Sİ-071 `fert:true` → Tamamla: Doza bloku var, çən sahələri yox, izah var → açarı söndür: Doza bloku yox. Storage bayt-dəqiq bərpa 335 598 + reload.
- **Task 20 (sahib 08.10): amber + məcburi səbəb** (sərt blok yox). Qalan sual: 4 interval tərkibi (aşağıda cavaba görə).
- Sahib iddiası «iki sətir = 100 ₼ iki dəfə» yoxlandı: YANLIŞ — `opSave` əməyi sətirlərə bölür (`wageShare`, qəpik dəqiq), Tamamla payı yazır. Real zəiflik: bərabər bölgü (sortun ölçüsünə baxmır) + iki dəfə Tamamla.

## [2026-10-08 · 3] ui+qa | Aqronom sortu — bir neçə sort seçimi (sahib: «həm Fuji, həm Golden»)
- Sort select → çiplər: «Bütün kvartal» + kvartalın sortları, çoxlu seçim. `userAgroTasks[].sorts:[…]` (hamısı seçilsə və ya heç biri — bütün kvartal, sahə yazılmır); köhnə tək `sort` oxunur.
- «İş qeydinə çevir»: hər sort AYRICA sətir (eyni kvartal, eyni iş növü) → hər biri öz Sİ-№-si, maya düz sorta düşür; əmək sətirlər arasında bölünür (mövcud çox-sətir qaydası). Kartda «· Fuji, Golden».
- Klik tur (özüm, 4/4 PASS): çiplər defolt «Bütün kvartal» ✓ → Fuji + Golden ✓ → AQ-007 `sorts:[Fuji,Golden]`, kartda «Fuji, Golden» → İş qeydinə çevir → 2 sətir (Fuji / Golden). Storage bayt-dəqiq bərpa 335 470 + reload.

## [2026-10-08 · 2] feat+qa | Aqronom tövsiyəsində SORT · yeni iş formasında «fertiqasiya» işarəsi (sahib skrinşotları)
- **Sort:** Yeni tövsiyə → kvartal seçiləndə «Sort (boş = bütün kvartal)» (kvartalın əkmə/cərgə sortlarından). `userAgroTasks[].sort`; kartda «… · 1-ci kvartal · Golden»; «İş qeydinə çevir» sətrə sort ötürür; «Təkrar» sortu saxlayır. Kvartal/bağ dəyişəndə sort sıfırlanır.
- **Fertiqasiya işarəsi:** Yeni iş qeydi → iş növü su qrupundadırsa sətirdə «Suya gübrə / dərman qatılacaq (fertiqasiya)» (`opForm.kvartals[].fert` → `fwList[].fert`). Jurnalda gözləyən iş də «Suvarma · fertiqasiya». Tamamla-da açar bu dəyərlə açılır.
- **Klik tur (özüm, 6/6 PASS):** ① Yeni tövsiyə → Alma 1-ci kv → Sort: Fuji/Rozblov/Golden ② Golden + fertiqasiya → AQ-007, kartda «· Golden» ③ İş qeydinə çevir → kvartal, Suvarma, sort Golden, işarə yanılı ④ iş növü Budama → işarə yox; Suvarma → var ⑤ işarə söndür/yandır işləyir ⑥ saxla (04.10) → Sİ-071 «Suvarma · fertiqasiya … Golden», `fert:true`.
- Sahib sualı (cavab verildi, qərar gözlənir): «İşçi məhlul» = çəndəki su+preparat cəmi (L), /100L doza üçündür; fertiqasiyada mənasızdır → fertiqasiyada gizlətmək təklifi.
- Storage: snapshot → bayt-dəqiq bərpa 335 342 + reload. Parse ✓. Mobil ×4-də YOXDUR.

## [2026-10-08 · 1] feat+qa | Task 18 — fertiqasiya = Suvarma + material · iş növünə QRUP (Adi / Suvarma / Dərman-gübrə) (sahib: B + «3 qrup» təsdiqi)
- Səbəb (sahib): suvarma/fertiqasiya/dərmanlama/gübrələmə qarışıq idi. Araşdırma: farmOS (activity vs input log), Agrivi (irrigation kateqoriyası + bir tapşırıqda su+gübrə), Agromanager N-fert (onlarda suvarma hadisəsi yoxdur). Qərar: 3 ayrı bölmə YOX — bir jurnal, qrup formanı idarə edir.
- **Qrup:** `taskGroup(name)` — baza: Suvarma→su · Dərmanlama/Gübrələmə→dg · qalanları adi; user iş növündə `userTasks[].grp` (modalda «Qrup» seçimi); grp-siz köhnə user növü addan tanınır. `_isIrrType` = qrup su (əvvəl ad regex-i idi — ad dəyişəndə su bloku itirdi).
- **dg = material HƏMİŞƏ məcburi** (`taskNeedMat` dg-də true; Reyestr sütunu «həmişə (dərman-gübrə)», toggle yoxdur).
- **Suvarma Tamamla:** su blokundan əvvəl açar «Suya gübrə / dərman qatılıb (fertiqasiya)» → material bloku + qapı + doza yoxlaması; söndürəndə yazılmış sərf təmizlənir. Saxlanış `fwList[].fert:true`; jurnalda «Suvarma · fertiqasiya», auditdə «· fertiqasiya».
- **Fertiqasiya növü:** yeni formada/Reyestrdə görünmür (`legacyTasks`); köhnə qeyd varsa su qrupu + açar defolt açıq. Real datada 0 qeyd idi.
- **Aqronom:** üsul «fertiqasiya» → «İş qeydinə çevir» Suvarma + `fert` (əvvəl ad uyğunsuzluğundan Dərmanlama açılırdı — bug).
- **Jurnal:** «Bütün iş qrupları / Adi işlər / Suvarma / Dərman-gübrə» filtri (mövcud select üslubu — toolbar dolu olduğu üçün çip yox). **Göllər:** düymə «Suvarma yaz».
- **Klik tur (özüm real kliklə, 7/7 PASS):** ① Reyestr → Əməliyyatlar: «Qrup» sütunu, Dərmanlama/Gübrələmə «həmişə», Fertiqasiya sətri yox ② Yeni iş qeydi → iş növü siyahısında Fertiqasiya yox ③ jurnal filtri: Suvarma 3 + Adi 4 + Dərman-gübrə 0 = 7/7 ④ Suvarma (Sİ-070) → Tamamla: açar söndürülü, material bloku yox → yandır: material + qapı + doza → söndür: yox olur ⑤ material 2 əd + 2 saat (80 m³) → tamamla: bir qeyddə `fert:true` + su + sərf, haqq bir dəfə ⑥ AQ-006 (fertiqasiya) → İş qeydinə çevir → Suvarma, Tamamla-da açar ARTIQ yanılı ⑦ Göllər → «Suvarma yaz».
- Qeyd: N2 davamiyyət qapısı (bu gün davamiyyətsiz iş yazılmır) — test 04.10 tarixi ilə keçdi; dəyişikliklə əlaqəsi yoxdur.
- Storage: snapshot → bayt-dəqiq bərpa 334 255 (audit 1196) + reload. Parse ✓. Mobil ×4-də YOXDUR.

## [2026-10-07 · 13] meta | Sessiya sonu — wiki yeniləndi
- index: 07.10 status · Backlog: «NÖVBƏTİ SESSİYA (08.10+)» (P4 18 → 20 · mobil rebuild · açıq kiçik işlər · sahibə qeydlər) · Decisions: 07.10 qərarları (Task 1, 3, 6, 17, Kassa kartları) · Regression Checklist #198–202 · araşdırma [[Araşdırma - Bağ intensivliyi 2026-10-07]].
- Kod: `agri FMS.dc.html` (07.10·1–12). Mobil ×4: 07.10·9-a qədər; 07.10·10–12 YOXDUR. Storage test öncəsi ilə bayt-dəqiq (333 999); test açarları sessionStorage-dadır (__snap0710*, __snapT6 — tab bağlananda silinir).

## [2026-10-07 · 12] qa+fix | Task 6 — Test bağında REAL klik tur (sahib tapşırığı) · 1 fix
- Test bağında real kliklə: 2 kvartal yaradıldı (sehrbaz: 5 × 20 və 4 × 20, materialsız) → 1-ci kv-a Golden əkməsi cərgə 1–5 (100 ağac, bar ili 2028) → Əkmələr → Golden → «İtki / köçür» → «Başqa yerə köçürmə» → 10 ağac · köhnə cərgə 5 (~20 ağac göstərdi) · Hara: siyahıda YALNIZ Test bağının 2-ci kvartalı ✓ · yeni cərgə 1 → toast «10 ağac köçürüldü» ✓.
- **FIX (tur tapdı):** Əkmələr siyahısında kvartal ağac sayı + «Ağac» KPI itki/köçürməni çıxmırdı (1-ci kv 100 qalır, cəm 110). İndi `treesLive` = əkilən − itki: 1-ci kv 90 · 2-ci kv 10 · cəm 100 ✓, reload-dan sonra da ✓. Bağlar & Torpaq: 1-ci kv «90 ağac · tutum ≈100», cərgə 5 «× 10 ağac» ✓. Ziyan jurnalı: 0 qeyd (köçürmə düşmür) ✓. Audit: «ağac köçürüldü … ziyan deyil, maya köçmür» + 2 yaradılma sətri; 1194 → 1199, əvəzlənmədi ✓.
- **Diqqət (sahibə):** fix bütün bağlara aiddir — Quba-da Əkmələr «Ağac» KPI və kvartal sayları indi köhnə itkiləri də çıxır (rəqəm azalacaq; düzgündür).
- **Qalan kiçik nöqsan:** cərgə xəritəsində köçən ağac «−10 itki» yazılır (köçürmə/itki ayrılmır) — sonra.
- Storage bayt-dəqiq bərpa 333 999 + reload. Parse ✓. Mobil ×4-də yoxdur.

## [2026-10-07 · 11] feat+qa | Task 6 — ağacı başqa yerə köçürmə (sahib: 1A nadir · maya KÖÇMÜR)
- Əkmə detalı → «İtki / köçür» (əvvəl «İtki yaz») → modalda seçim «İtki (ziyan)» / «Başqa yerə köçürmə». Köçürmədə: köçən say · tarix · Hara (eyni bağın arxivsiz kvartalları) · yeni yerdə cərgə (tək / aralıq, kvartal cərgələri içində) · köhnə yerdə cərgə (istəyə bağlı).
- Saxlanış: `userLosses` {reason:'Köçürüldü', moved:{kvId, ekmeId}} (köhnə əkmədə −N) + `userEkmeler` yeni qeyd eyni sort, plantYear/treeAge köhnədən (bar ili dəyişmir), `movedFrom`. Ziyan jurnalı və ziyan kartları `moved`-i saymır. Maya köçmür — sonrakı xərc yeni kvartala (sahib qərarı). Audit «ağac köçürüldü».
- Klik tur (özüm): Golden 3 ağac 1-ci kv → 2-ci kv cərgə 2 → toast «3 ağac köçürüldü» ✓ · loss + yeni əkmə + audit ✓ · 2-ci kv 6 002 → 6 005 ✓ · Ziyan jurnalında yoxdur (2 ağac itkisi qeydi əvvəlki kimi) ✓ · audit artdı, əvəzlənmədi ✓. Storage bayt-dəqiq bərpa 333 871 + reload. Parse ✓.
- **Tapıntı (köhnə davranış, toxunulmadı):** Əkmələr siyahısında kvartal ağac sayı və «Ağac» KPI itkini çıxmır (1-ci kv 6 205 qaldı; əkmə səviyyəsində «hazırda» düzgün azalır). Adi itkidə də belədir [ehtimal] — sahibə sual.
- Mobil ×4-də yoxdur (növbəti rebuild).

## [2026-10-07 · 10] P4 | Task 2 (izah, kod yox) · Task 3 (izah sətri)
- **2:** cərgə uzunluğu fiziki ölçüdür; tozlandırıcı ya ağacın yerini tutur, ya aralıq kiçilir; sistemdə ikinci sort kimi yazılır (imkan var). Sual aqronoma: «tozlandırıcı ağacın yerini tutur, yoxsa ayrıca?».
- **3:** Reyestr → Əməliyyatlar → iş növü detalı → «Necə hesablanır» sətri (həcm ÷ nəfər · son 10 qeydin medianı · cins ayrılmır). Cins üzrə norma yalnız məhsuldarlıq fərqi təsdiqlənsə. Parse ✓.
- Mobil ×4-də bu sətir YOXDUR (növbəti rebuild). Növbəti: Task 6 (ağac köçürmə) — 2 sual.

## [2026-10-07 · 9] rebuild+qa | MOBİL ×4 (06.10·12 → 07.10·8 yığını) + ≤480px
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): ~2,18 MB (tpl 903 KB + logic 1,16 MB); tpl JSON round-trip ✓ · parse ✓ · yeni identifikatorlar (mxRowsV, _psPatch, tdOutRows, mxAddLbl, myProdVal) içində ✓ · support.js eyni. Bundle ×2 (telefon / iphone) 2,3 MB.
- ≤480px (telefon önizləməsi ~410px): Texnika siyahı + detal · Texnika modalı · Kassa «Bu gün» · Maya dəyəri · Reyestr Günəmuzd — üfüqi daşma 0 (başlıq sətri istisna).
- **FIX:** Texnika modalında 2 sütunlu grid (1fr 1fr) + «yeni növ» inputu dar ekranda daşırdı → `repeat(auto-fit,minmax(min(100%,150px),1fr))` + `min-width:0`.
- Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.
- Növbəti: P4 (2, 3, 6, 18, 20) — sahib: «təsdiq gözləmədən keç».

## [2026-10-07 · 8] feat | Task 1 — intensivlik BAĞLANDI (sahib: «qlobala çıxacağıq» + bar ili A)
- Səbəb (sahib): sinif adları/hədləri ölkəyə bağlıdır (AZ DSK: alma 650/1250; Avstraliya 2500+). Neytral rəqəm — sıxlıq (ağac/ha) — qalır.
- UI: kvartal sehrbazı «İNTENSİVLİK» + əl seçimi → «SIXLIQ ~N ağac/ha» + «bar ili: əkmədən sonra 3-cü il (Sezonlar-da dəyişir)» · kvartal detalı «Sıxlıq · bar ili: ~1515 ağac/ha · bar ili: 2020» · Tənzimləmələr: 400/1500 hədləri çıxdı.
- Pul: `kvMatureDefault` artıq sinifdən asılı deyil — hamısı əkmə ili + 2 (A). Yoxlama: user alma kvartallarının hamısı ≥1333 ağac/ha idi (köhnə qaydada da 3-cü il), `userKvMature` boş → maya/sərmayə DƏYİŞMƏDİ [baza demo kvartallar üçün ehtimal]. Bar ili Sezonlar → «məhsuldarlıq ili» ilə (yalnız Sahib) düzəlir — mövcud axın.
- Data toxunulmadı: köhnə `kv.intensity`, `cfgIntens1/2` yaddaşda qalır, oxunmur (`kvIntensOf` funksiyası zərərsiz qalır). Parse ✓. Yaddaşa yazı yoxdur.
- v2 (qlobal): ölkə/meyvə üzrə bar ili defoltu — [[Araşdırma - Bağ intensivliyi 2026-10-07]].

## [2026-10-07 · 7] research | Task 1 intensivlik — sahib: A + B, «yarı-intensiv nədir bilmirəm, Azərbaycanda araşdır»
- Tapıntı: DSK rəsmi təsnifatı (7-kt göstərişi, 2020) — sinif MEYVƏ NÖVÜNƏ görə (alma 650 / 1250; nar 450 / 833 …). Kodda bütün meyvələrə 400 / 1500 — uyğunsuz. Bar ili rəsmi: ənənəvi 7–8, intensiv 3–7 (calaqaltıdan asılı), super 2–3; kodda ənənəvi 5. «Yarı-intensiv» rəsmi təsnifatda yoxdur.
- Sənəd: [[Araşdırma - Bağ intensivliyi 2026-10-07]] (cədvəl + 4 sahibkar sualı + təklif). Kod dəyişmədi — sahib təsdiqi gözlənilir.

## [2026-10-07 · 6] ui | Texnika (sahib skrinşotu): detal 3 qrupa · «əlavə et» yuxarı-sağa
- Detal: etiket solda / dəyər ekranın o biri ucunda idi (oxunmurdu) → 3 qrup kartı (grid, ≥230px): **İstifadə** (motor-saat + iş qeydindən artım, sürücü, yanacaq sərfi, müayinə, növbəti baxım) · **Xərclər** (yanacaq + litr, təmir, digər, xərc/saat) · **Dəyər** (alış ili, qiyməti, ömür, amortizasiya/il, yığılmış, qalıq). Birləşik mətnlər («2026 · alış 45 000 · ömür 10 il») ayrı sətirlərə bölündü. Aqreqatda yanacaq və xərc/saat gizli.
- «+ Özügedən / Aqreqat əlavə et» tab sırasının sağında yaşıl düymə (Yanacaq tabında və boş vəziyyətdə gizli — boşda mərkəz düyməsi qalır). Aşağıdakı düymə silindi.
- Yoxlama: Belarus MTZ-82 + Test aqreqati açıldı ✓. Parse ✓. Yaddaşa yazı yoxdur.

## [2026-10-07 · 5] ui | Task 17 — sahib: Variant A + düymə qısa və tab-a görə
- Variant B (kiçik kart) və sınaq seçicisi silindi (`mxView` yoxdur). Siyahı (A) qaldı.
- «Texnika əlavə et» tam enli qırıq düymə → yığcam yaşıl düymə: Özügedən tabında «+ Özügedən əlavə et», Aqreqat tabında «+ Aqreqat əlavə et» (boş vəziyyət düyməsi də). Modal başlığı Sinif seçiminə görə: «Yeni özügedən texnika» / «Yeni aqreqat».
- Klik tur (özüm): ① Texnika → Özügedən · 2 → 2 sətir, altda «+ Özügedən əlavə et» ✓ ② Aqreqat tabı → «+ Aqreqat əlavə et» → modal «Yeni aqreqat», Sinif = Aqreqat ✓ ③ sətrə klik → detal + Baxım yaz / Xərc yaz / Sil ✓. Yaddaşa yazı yoxdur. Parse ✓.
- Tapıntı (köhnə, toxunulmadı): dar önizləmədə (~680px) texnika modalında üfüqi scroll zolağı görünür — mobil batch-də ≤480px yoxlanacaq.

## [2026-10-07 · 4] ui (wip) | Task 17 — Texnika: Özügedən / Aqreqat ayrı tab + yığcam görünüş, 2 variant (sahib: A + B)
- Task 16 artıq qismən həll idi (Texnika ayrıca menyu bölməsidir) — sahibə deyildi.
- Tablar: «Özügedən · N» · «Aqreqat · N» · «Yanacaq» (köhnə `mxTab:'texnika'` = Özügedən, yeni 'aqr'). «+ Texnika əlavə et» Aqreqat tabında növü aqreqat açır.
- Variant A (siyahı): hər texnika bir sətir — ad · növ/model/bağ/sürücü · Motor-saat · Növbəti baxım (vaxtıdırsa sarı) · Xərc/saat; klik → tam detal + Baxım yaz / Xərc yaz / Sil. Variant B (kiçik kart): 230px+ grid, eyni 3 rəqəm, klik → detal. Aqreqatda Motor-saat → «Təmir / baxım», Xərc/saat → «Qalıq dəyər».
- Müvəqqəti seçici «Görünüş (sınaq — birini seçin)» (`mxView`) — sahib seçəndən sonra biri silinir. `mxRows` (xəbərdarlıqlar) dəyişmədi; şablon `mxRowsV` (tab süzgəcli) oxuyur. Parse ✓. Yaddaşa yazı yoxdur (yalnız baxış).

## [2026-10-07 · 3] ui | Sahib («tövsiyə etdiyini elə»): Kassa & Balanslar — «Nisyə — qeyd-qeyd» kartı ÇIXDI · bağlararası kartları 0-da boz/yığcam
- Səbəb: vaxtı çatan nisyə «Bu gün → Alacağıq»da, qeyd-qeyd tərkib «Alacaq — kənar» → 👁 detalında — kart təkrar idi. `kbSec:'nisye'` (İdarə paneli «Gecikmiş alacaq — nisyə» keçidi) → 'today'. Template bloku zərərsiz qalır (`kbNisye=false`), `nisyeRows` hesabı da (detal üçün).
- Bağlararası kartı 0 olanda: kiçik padding, boz fon, qırıq çərçivə, 14px boz rəqəm; klik işləyir. Yoxlama (Quba): «Verəcək — bağlararası 0 ₼» boz ✓, «Alacaq — bağlararası 6 485» adi ✓. Parse ✓.
- Qeyd: bu testdə snapshot götürülmədi; yeganə yazı giriş zamanı tətbiqin öz «Yadda saxlanıldı» yazısıdır (data dəyişikliyi yoxdur) [ehtimal].

## [2026-10-07 · 2] ui | Sahib (07.10): Maya → «Kvartallar üzrə» məhsul çipləri → SELECT · Reyestr Günəmuzd cədvəlinə «Ödəniş qrafiki» sütunu
- **Select:** «Hamısı / Alma bağı / Nar bağı …» çipləri açılan siyahı oldu (sahib: 20 bağ olsa yan-yana sığmaz). State eyni (`myProdFilter`). Yoxlama: Nar bağı → «1 kvartal» ✓.
- **Sütun:** Reyestr → Günəmuzd kateqoriyaları → «Ödəniş qrafiki» (`_payCatLbl`, qrafiksizdə «ümumi»). Yoxlama ✓.
- **Sual (sahib):** «Verəcək — bağlararası» və «Nisyə — qeyd-qeyd» kartları nəyə lazımdır — izah verildi, qərar gözlənilir.
- Storage bayt-dəqiq bərpa 331 428 + reload · parse ✓. Mobil ×4 — mərhələ sonu.

## [2026-10-07 · 1] feat+qa | Task 24 + 21 UI — kateqoriya qrafiki · «Bu gün» (Verəcəyik + Alacağıq) · ödəniş günü siqnalı
- **24 ①:** Reyestr → Günəmuzd kateqoriyası pəncərəsi (yeni + redaktə, baza kateqoriya da): «Ödəniş qrafiki» Ümumi / Hər N gündən bir (+ ilk ödəniş günü, boşsa bu gün; N 1–60) / Həftə günləri (multi, ən azı 1). `_psPrefill` / `_psPatch` → `cfgPayCat['ad|bağ']`; ad dəyişəndə açar köçür; Ümumi seçiləndə açar silinir. Audit diff: «ödəniş qrafiki: köhnə → yeni».
- **21 ②:** Kassa & Balanslar → ilk kart «Bu gün» (DEFOLT bölmə — mənim qərarım, səbəb: sahib «səhər bir ekranda»). Verəcəyik = açıq xərc/sərmayə qeydləri (due, işçidə kateqoriya qrafiki) + nisyə material alışları, due ≤ bu gün; FIFO örtükləri çıxılır, məbləğ tərəf balansı ilə məhdud. Alacağıq = açıq nisyə qeydləri, due ≤ bu gün. Sətirdə «bu gün» / «gecikib N gün», «Ödə» / «Ödəniş al». «Nisyə — qeyd-qeyd» kartı qaldı.
- **③:** «BU GÜN işçi ödəniş günüdür» (İdarə paneli kartı + Xəbərdarlıqlar) indi bu günə düşən işçi qeydlərindən (kateqoriya qrafiki; qrafiksiz kateqoriya ümumi qrafiklə), adlarla; klik → «Bu gün».
- **Klik tur (özüm, 7/7 PASS):** Həmyəlidən → hər 10 gün · 07.10 → audit diff ✓ · Bu gün sətri «bu gün» + qrafik adı ✓ · panel kartı + zəng 21→22 ✓ · redaktədə prefill ✓ · Həftə günləri boş → toast ✓ · Cümə → kart itdi (çərşənbə), zəng 22→21 ✓ · reload → `{m:'w',days:[5]}` ✓. Audit sayı 1174 → 1178 (əvəzlənmədi). Storage bayt-dəqiq bərpa 331 300 + reload. Parse ✓.
- **Qeyd:** Reyestr cədvəlində qrafik sütunu YOXDUR (yalnız pəncərədə görünür) — sahib istəsə əlavə olunur. Tərəf-səviyyəli D-19 «BU GÜN ödəniş günüdür (verəcək)» siqnalı işçi üçün əlavə sətir verə bilər (köhnə davranış).
- ⏳ Mobil ×4 — 06.10·12–13 + 07.10·1 hələ mobil/-də YOXDUR (mərhələ sonu).

## [2026-10-06 · 13] meta | Sessiya sonu — wiki yeniləndi
- Decisions: 06.10 axşam 7 qərar (Task 24/21 cavabları, 12.A, 4.A, P2 cavabları, cərgə həddi, «suallar bir-bir») · index: 06.10 axşam status · Backend Handoff §1b (06.10 sahələri + R-56…R-58 + persist dərsi) · Backlog: sahib işləri (audit yoxlaması, Nisyə kartı sualı, «Görüldü» təkrarı, snapshot silmə, telefon köçürmə) · Regression Checklist #193–197.
- Kiçik fix: kvartal «Sahədəki materiallar» oxu dinamik ikon adı idi (#192 qadağası) → statik ikon + rotate. İlk cəhddə sətir-ortası `//` şərhi qalan sətri söndürdü (parse ERR — #190 dərsi təkrarlandı), `/* */` ilə düzəldi, parse ✓. Mobil ×4-də bu fix YOXDUR (növbəti rebuild-ə).

## [2026-10-06 · 12] wip | Task 24 + 21 — sahib cavabları + mühərrik (UI YARIMÇIQ)
- Sahib (bir-bir): 24 qrup = günəmuzd kateqoriyası (A) · aylıq maaş ayrıca (A) · qrafik «hər N gündən bir» VƏ «həftə günü», kateqoriyada seçilir (C) · bayram/istirahət nəzərə alınmır (A) · 21 «Bu gün» tabında Verəcəyik + Alacağıq (A).
- KODDA: `cfgPayCat['ad|bağ']` = {m:'n',n,start} | {m:'w',days} · `_payCatDue` · `_payCatsOfRec` (Sİ-nin günəmuzd sətirlərindən) · `_payCatOfParty` · `paySchedDueOf(iso,party,rec)` kateqoriya qrafikini üstün tutur · `paySchedLbl(party,farm)`.
- **FIX:** `cfgPayPeriod/cfgPayDay/cfgPayOv` və `userMachNov` HEÇ persist olunmurdu (reload-da defolt) → builder + loader. **FIX (kritik):** `mxAddNov` audit massivini 1 sətirlə ƏVƏZ edirdi (persistUser qaydası) → `...userAudit`.
- **QALIR (növbəti sessiya):** ① Reyestr → Günəmuzd kateqoriyası modalında «Ödəniş qrafiki» sahələri (Ümumi / Hər N gün + başlanğıc / Həftə günləri multi) + saxlanış (`cfgPayCat`, ad dəyişəndə açar köçür) ② Kassa & Balanslar → «Bu gün» kartı: Verəcəyik (`_dueOutMap` ≤ bu gün, İşçi + təchizatçı) + Alacağıq (`_dueInMap` ≤ bu gün) ③ «BU GÜN işçi ödəniş günüdür» siqnalı kateqoriya qrafikinə keçsin ④ klik tur + mobil.

## [2026-10-06 · 11] rebuild+qa | MOBİL ×4 (06.10·8–10 yığını)
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): 2 151 171 bayt (tpl 893 752 + logic 1 151 465); tpl JSON round-trip ✓ · logic parse ✓ · yeni identifikatorlar (lossReasonsOf, opMachBusyStr, woMaya, userAlertSeen, cRowsOver, giLocalStyle, kvMatItems, drvDay) içində ✓ · support.js eyni ✓. Bundle ×2 (telefon / iphone) 2,2 MB.
- ≤480px (telefon önizləməsi 403px): İtki səbəbləri · Xəbərdarlıqlar · kvartal «Sahədəki materiallar» · Gəlir · Gəlir forması · Sürücü forması — üfüqi daşma 0 (scroll-wrapper və başlıq istisna).
- Sahib `mobil/agri-mobil-telefon.html`-i telefona yenidən köçürməlidir.

## [2026-10-06 · 10] feat | Sahib qərarları: 4.A Sürücü ayrıca növ · 12.A «Kanal» çıxdı
- **4.A:** Reyestr → İşçilər → Növ: Günəmuzd / Aylıq maaşlı / **Sürücü** (əvvəl «Aylıq maaşlı» içində quş idi). Sürücüdə Vəzifə yoxdur; Ödəniş rejimi: ₼/gün (defolt) · motor-saat · aylıq. Saxlanış eyni (`userStaff.isDriver`), redaktədə köhnə sürücülər «Sürücü» kimi açılır. Yoxlama: «Test Sürücü0610 · günəmuzd 40 ₼/gün» iş formasının Sürücü siyahısında ✓. Qeyd: «QA-Samir Sürücülü» adsız günəmuzd KATEQORİYASIDIR — sürücü deyil, olduğu kimi qaldı.
- **12.A:** Kanal anlayışı çıxdı — Reyestr baza «Kanal» sətirləri (Sezon / Sezon sonu / İxrac), çip, Tip seçimi; gəlir formasında kanal seçimi → **«Satış növü: Yerli / İxrac»** (`isExport`; İxracda «Təyinat — HARA» məcburi, R-44 qorunur). Gəlir cədvəli sütunu, filtr və «Satış kanalları» kartı → Yerli / İxrac. Köhnə qeydlərdə `channel` qalır (kağız-dəftər, detalda «Kanal (köhnə qeyd)»); köhnə «İxrac» kanallı satışlar İxrac sayılır. Yoxlama ✓. Storage bayt-dəqiq bərpa 330 742 + reload.
- Backend Handoff: `userFin[].isExport` (gəlir), `channel` köhnəlmiş sahə.

## [2026-10-06 · 9] fix | Sahib turu (06.10 axşam, 7 skrinşot) — 4 fix + 3 müzakirə
- **Cərgə faktı:** 60 cərgəlik kvartalda 2500 yazmaq olurdu → `cRowsOver` SƏRT blok (məntiq bütövlüyü) + qırmızı sətir; hədəf cərgə varsa onların sayı. Köhnə Sİ-069 «61 cərgə» qeydi olduğu kimi qalır (kağız-dəftər).
- **Yanacaq (sahib: «15 L yazdım, çəndən azalmadı»):** Tamamlamadan gələn verilmə tarixi dd.mm.yyyy idi → `fuelCalc` sıralamasında ən əvvələ düşürdü: FIFO 0 ₼, sonrakı 27.08 sayımı qalığı əzirdi. Fix: `fuelCalc` tarixi ISO-ya normallaşdırır + yeni yazı ISO. Yoxlama: Əsas çən 90 → 75 L, YN-013 FIFO 19.50 ₼.
- **Task 9:** düymələr yalnız cərgə detalında idi (sahib görməyib) → kvartal kartında «Sahədəki materiallar · N qeyd» (açılan) + «Anbara qaytar» / «Yararsız».
- **Task 26:** «göstər» rejimi indi YALNIZ görülənləri, əks rejim yalnız görülməyənləri göstərir; başlıq «N «görüldü» siqnal» · «← Aktiv siqnallara qayıt». Persist + reload ✓. Sahibin əvvəlki 7 «görüldü»sü yaddaşda yox idi — səbəb dəqiq bilinmir [təxmin: köhnə açıq səhifə yaddaşı].
- **Müzakirəyə (sahib):** Task 12 «Satış kanalı» məntiqi · Task 8 sürücü — günəmuzd kateqoriyası adında «Sürücülü» + yuxarıda «sürücü seçilməyib» · Yeni tövsiyə formasının izahı.
- Storage: snapshot → bayt-dəqiq bərpa 328 372 + reload ✓.

## [2026-10-06 · 8] feat+qa | P2 tasklar (4, 7, 8, 9, 10, 12, 13, 26) + keçilməmiş Aqronom klik addımları + yükləmə fix
- Sahib forması (06.10): 4 hər işdə ayrıca · 7 boz standart · 8 A, gündəlik + motor-saat · 9 hər dəfə soruşulsun ziyan/maya · 10 bağ-bağ · 12 bəli · 13 yoxla · 26 istisna yox.
- **12:** «Kanal» → «Satış kanalı» (çip, izah sətri, gəlir forması/filtr/sütun); daxili tip açarı 'Kanal' qalır. **7:** artıq var (placeholder, dəyər yazılmır) — kod yox.
- **13:** səbəb — çənsiz bağda yanacaq sahəsi səssiz gizlənirdi (`confirmFuelNoTank` hesablanırdı, şablonda yox idi) → izah bloku.
- **10:** Reyestr → «İtki səbəbləri» (`registry.losses` baza 5 + `userLossReasons` {name,farm}; köhnə mətn sətirləri ümumi) · açar/redaktə/sil · `_catTab`-a daxil (bağ-bağ söndürmə) · `lossReasonsOf(farm)` itki formasını qidalandırır · askLoss defolt 'Quruma' çıxdı (söndürülə bilər).
- **4:** iş formasında texnika/aqreqat «gözləyir» işdədirsə amber (`opMachBusyStr`), blok yox.
- **9:** cərgə detalında user material sətrinə «Anbara qaytar» / «Yararsız» (mövcud matRetAsk/matZyAsk modalları, `src:'kv'`) · yararsızda məcburi seçim Ziyan / Maya · Maya = `userMaterials[].woMaya{kvId,date,val}` → `_addKvCost` + izahat sətri «Yararsız material» (pul hərəkəti yox; cavan kvartalda sərmayəyə) · Ziyan = userZiyan kvId ilə.
- **8:** sürücü payMode 'daily' + `dayRate` · Tamamlamada gündə BİR dəfə borc (`userFin[].drvDay`) · maaş siyahısı/davamiyyətdən kənar.
- **26:** `userAlertSeen` {açar: tarix}; açar = kateqoriya|ikon|rəqəmsiz başlıq · «Görüldü»/«Geri qaytar» · gizlənənlər toggle · zəng sayı görülməmişləri sayır · həll olunub itən açarlar növbəti yazıda təmizlənir.
- **FIX (yan tapıntı):** yükləmə validatoru `userLossReasons`-ı HEÇ oxumurdu, `userAgTargets` massivini `_O` ilə atırdı → reload-da itirdi. İndi `_A` + tip süzgəci. Snapshot-da hər ikisi boş idi — real itki yox.
- **Klik turlar (özüm, real kliklə + state fixture):** 10 4/4 · 26 3/3 · 4 2/2 · 13 1/1 · 8 3/3 · 9 5/5 (maya izahatı f1k1-də fixture ilə) · 12 ✓. **B (Aqronom):** tövsiyəsiz dərmanlama səbəbsiz → toast, səbəblə → `agNoRec` + audit ✓ (köhnə harness problemi: siyahıdakı «Tamamla» düyməsi formanı sıfırlayırdı) · PHI 14 günlük test preparatı → yığımda PHI xəbərdarlığı, səbəbsiz blok, səbəblə `phiKen` + audit ✓ · 10 gün əvvəl icra olunmuş tövsiyə → «AQ-990 — nəticə qiymətləndirilməyib (10 gün)» ✓.
- Storage: snapshot → bayt-dəqiq bərpa 318 063 + reload ✓. `__snapB0610` açarını silmək alınmadı — sahib «Brauzer yaddaşı» kartından silir.
- Backend Handoff-a gözləyən yeni sahələr (+06.10·7 siyahısı): `userLossReasons[].{name,farm}`, `userMaterials[].woMaya`, `userStaff[].{payMode:'daily',dayRate}`, `userFin[].drvDay`, `userAlertSeen`.
- ⏳ Mobil ×4 — 06.10·8 dəyişiklikləri hələ mobil/-də YOXDUR (mərhələ sonu).

## [2026-10-06 · 7] meta | Sessiya sonu — wiki yeniləndi
- Backlog: «NÖVBƏTİ SESSİYA (07.10+)» — ★ sahibdən Aqronom + Göllər məlumatları gözlənilir (gələndə: qaralama ilə tutuşdur → düzəlt → şərti bəndlər → qəbul → yekun tur) · Decisions: 06.10 beş qərar · index: 06.10 status. Kod: `agri FMS.dc.html` (06.10·1–6). Mobil ×4 aktual (06.10·6). Storage test öncəsi ilə bayt-dəqiq (317 931); snapshot açarı boşdır. Backend Handoff-a yeni sahələr hələ yazılmayıb: `userRegWorkerEdits`, `userAgTargets`, `userAgroTasks[].{docNo,target,mats,method,due,eval}`, `fwList[].{agId,agDiff,agNoRec,phiKen}`, `dozaKen.src` — qəbul meyarları təsdiqlənəndən sonra bir dəfə (sxem hələ dəyişə bilər).

## [2026-10-06 · 6] feat | AQRONOM v1 · Hissə 2 — plan↔fakt · nəticə · hədəf siyahısı · tövsiyəsiz dərmanlama · PHI səbəbi (qaralama A3 · A5 · A6 · A7 · A8) + MOBİL ×4
- **A3:** tövsiyədən gələn işdə doza müqayisəsi TÖVSİYƏ dozası ilə («fakt 0.26 vs tövsiyə 2 L/ha · 3.88 ha (−87%)»), kataloq norması yalnız tövsiyəsiz işdə · ±hədd (Tənzimləmə, defolt 20%) keçəndə mövcud amber + məcburi səbəb (`dozaKen.src`) · preparat fərqi (tövsiyədə var, sərfdə yox / əlavə preparat) → amber + səbəb (`fwList[].agDiff`) · tövsiyə kartında «Fakt: Sİ-№: preparat sərf → L/ha (%) · səbəblər».
- **A5:** icra olunmuş tövsiyədə (Aqronom + Sahib) «Təsirli oldu» / «Təkrar lazımdır» (`rec.eval`, audit «nəticə») · «Təkrar» yeni tövsiyə formasını hazır açır (kvartal · hədəf · preparat · doza · vacib · «Təkrar: AQ-№») · icradan ≥5 gün keçib qiymətləndirilməyibsə kartda amber + Xəbərdarlıqlar «Aqronom».
- **A6:** «Başqa (yaz)» hədəfi saxlananda `userAgTargets` siyahısına düşür (persist+load, audit «hədəf siyahısı»), növbəti formada seçilir. Reyestr tabı YOX (sadə siyahı kifayətdir — sahib istəsə v2).
- **A7:** Dərmanlama/çiləmə tövsiyəsiz tamamlananda amber «aqronom tövsiyəsi olmadan» + məcburi səbəb (`agNoRec`), blok yox.
- **A8:** «yarımçıq» çiləmə PHI-yə 26.09-dan düşür (yoxlandı) · PHI keçmədən yığım tamamlananda səbəb indi MƏCBURİDİR (`phiKen`), auditdə «PHI keçmədən yığım: …». Gün sayımı qaydası (7b) cavab gözləyir — indiki: çiləmə günü + N.
- **Forma:** eyni preparat iki sətirdə → saxlama bloku + izah.
- **Klik tur (özüm):** dublikat → düymə boz ✓ · «Başqa» hədəf → növbəti formada siyahıda ✓ · tövsiyədən iş → tamamlamada «vs tövsiyə 2 L/ha» + preparat fərqi amber ✓ (preparat seçiləndə itir) · doza −87% → səbəb məcburi → tamamlandı ✓ · kartda «Fakt: … (−87%) · doza səbəbi» ✓ · «Təkrar lazımdır» → AQ-007 hazır doldurulmuş, «Təkrar: AQ-006» ✓ · tövsiyəsiz Dərmanlama → amber + səbəbsiz «tövsiyəsiz dərmanlama üçün səbəb yazın» toast ✓. **Keçilmədi:** tövsiyəsiz işin səbəblə saxlanması (test zamanı «Tapşırıq verən» seçimi harness ilə alınmadı — eyni save sətri AQ-006 işində işlədi) · PHI səbəbi (kataloqda PHI-li preparat yoxdur) · ≥5 gün qiymətləndirmə xəbərdarlığı (tarix lazımdır). Storage bayt-dəqiq bərpa 317 931 + reload.
- **MOBİL ×4:** skelet ×2 2 129 957 bayt (tpl 888 478 + logic 1 136 002), round-trip ✓ · parse ✓ · bundle ×2 2,2 MB.
- **Aqronom v1 məcburi A1–A8 kodda ☑.** Qalır: sahib/aqronom qəbulu · real preparat siyahısı (13b) · hədəf adları (5) · PHI gün qaydası (7a/7b) · şərti A9–A12.

## [2026-10-06 · 5] feat | AQRONOM v1 · Hissə 1 — strukturlu tövsiyə + ID bağlantısı + gecikmə (qaralama A1 · A2 · A4; sahib: «tövsiyə ilə qur»)
- **A1 forma:** Bağ · Kvartal* · Hədəf* (siyahı [tövsiyə]: Alma meyvə qurdu, Unlu şeh, Qotur, Yarpaq biti, Gənə, Monilioz, Mildiu, Qidalanma çatışmazlığı, Alaq otu + «Başqa (yaz)») · Preparat+doza+vahid* (kataloqdan «Gübrə-dərman» kateqoriyası; «+ preparat» = çən qarışığı; kataloqda doza norması varsa avto) · Üsul (çiləmə / fertiqasiya / kök altı) · Son icra tarixi (defolt +5 gün; keçmişdədirsə amber) · Prioritet · Qeyd. Çatmayan sahələr qırmızı «Doldurun: …». Sort seçimi YOXDUR (hələ — kvartal səviyyəsi).
- **A2 ID:** hər tövsiyə `AQ-№` (köhnə 5 qeydə yaradılış sırası ilə AQ-001…005 göstərilir, yazılmır). «İş qeydinə çevir» → Dərmanlama (fertiqasiyada Fertiqasiya, varsa) + plan «Aqronom tövsiyəsi AQ-№: hədəf · preparat doza · üsul» + `fwList[].agId` + auditdə «· tövsiyə AQ-№». Status TÖRƏYİR (yazılmır): açıq → «iş qeydində: Sİ-…» (çevir düyməsi gizlənir) → iş tamamlanan/yarımçıq olanda «icra olunub», açıq sayından çıxır. İş ləğv olunsa tövsiyə yenə açıqdır. «Görülüb» (əl ilə) qalır.
- **A4 gecikmə:** son tarix keçən açıq / iş qeydində olan tövsiyə — kart sarı çərçivə + «Gecikib N gün», siyahının başına çıxır, başlıqda «N gecikmiş» (aqronom öz səhifəsində görür) · Xəbərdarlıqlar: yeni kateqoriya «Aqronom» → klik Aqronomluq.
- **Köhnə qeydlər:** yalnız mətnli tövsiyələr əvvəlki kimi görünür və əvvəlki kimi işə çevrilir. Miqrasiya yoxdur.
- **İş düymələri ≥44px (06.10·4):** `@media(pointer:coarse){button{min-height:44px}}` — toxunuş cihazında bütün düymələr; masaüstü dəyişmir (input/select/ikon üçün qayda 22.09-dan var idi — dünkü ölçü masaüstü görünüşdə idi).
- **Klik tur (özüm, 8/8 PASS):** ① Aqronomluq → «+ Tövsiyə yaz» → boş formada «Doldurun: kvartal, hədəf, preparat», düymə boz ② 1-ci kvartal · Unlu şeh · Test derman 2 L/ha · çiləmə → saxla → kart AQ-006 (köhnələr AQ-001…005) ③ «İş qeydinə çevir» → forma: Dərmanlama + «Aqronom tövsiyəsi AQ-006: …» → saxla → Sİ-069 ④ kart «iş qeydində» + «İş qeydində: Sİ-069 · gözləyir», çevir düyməsi yox ⑤ Sİ-069 tamamla → kart «icra olunub», Açıq 5→4 ⑥ son tarix 01.10 ilə tövsiyə («Başqa» hədəf + 2 preparat) → formada amber, kart sarı «Gecikib 5 gün», başlıqda «1 gecikmiş» ⑦ Xəbərdarlıqlar → «Aqronom · 1» → klik Aqronomluq açır ⑧ Audit: tövsiyə (AQ-№ · hədəf · preparat · son tarix) + Sİ yaradıldı «· tövsiyə AQ-006». Storage bayt-dəqiq 317 803 + reload.
- **Tapıntı (kiçik):** eyni preparat iki sətrdə seçilə bilir («Test derman + Test derman») — Hissə 2-də xəbərdarlıq. Kataloqda yalnız 1 Gübrə-dərman material var — real preparat siyahısı (sual 13b) lazımdır.
- **Qalır (Hissə 2):** A3 plan ↔ fakt (doza fərqi ±20% + səbəb) · A5 nəticəni qiymətləndir · A6 hədəf siyahısı Reyestrə · A7 tövsiyəsiz dərmanlama amber · A8 PHI yarımçıq. Mobil ×4 — Hissə 2-dən sonra.

## [2026-10-06 · 3] rebuild+qa | MOBİL ×4 (01.10 + 02.10 + 06.10 yığını) + rollar + ≤480px
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): 2 105 838 bayt (tpl 878 467 + logic 1 123 013); tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · yeni identifikatorlar (`_wkRates`, `userRegWorkerEdits`, `dwSave`, `lkDelGo`, `waterStrOf`) içində · support.js eyni. Bundle ×2 (iphone/telefon) 2,2 MB.
- **≤480px (telefon önizləməsi, ~403px):** Göllər · Sahə işləri · Bağlar & Torpaq · Reyestr · Maliyyə · Xəbərdarlıqlar — üfüqi daşma 0 (başlıq sətri istisna: önizləmədə cihaz düyməsi görünür, real telefonda yoxdur). **FIX:** Göl kartında «Bütün qeydlər» və qeyd «Ləğv» düymələri 36 → 44px.
- **Köhnə borc (dəyişmədi, sahib qərarı):** toolbar (İmport/İxrac 36px), filtr inputları (31–35px), cədvəl ikon-düymələri (32px) 44px-dən kiçikdir — bütün modullarda, 02.10-dan əvvəlki kod.
- **Rollar:** Operator (Rəşad) — menyu Sahə işləri · Materiallar · Maliyyə · Göllər; Göllərdə + Yeni göl / Suvarma / Doldurma / Səviyyə / Redaktə var, «Sil / Arxiv» YOX ✓ · Aqronom (Zaur) — menyu Aqronomluq · Göllər; Göllərdə heç bir yazı düyməsi yox (baxır) ✓.
- Storage: snapshot → bayt-dəqiq bərpa 317 803 + reload + snapshot boşaldıldı.

## [2026-10-06 · 2] feat | Sahib (06.10): Reyestr → Günəmuzd kateqoriyaları — «Daimi briqada» çıxdı · Kişi/Qadın qiyməti ayrıca · göl «Suvarır» faktiki · statik suvarma kartları silindi
- **Daimi briqada:** baza sətri silindi (aylıq maaşlılar İşçilər tabındadır). Köhnə iş qeydlərində ad qalır (kağız-dəftər).
- **Kişi / Qadın:** cədvəldə «Nümunə» əvəzinə «Kişi» + «Qadın» sütunları (qadın boşdursa «kişi qiyməti»). Baza kateqoriyalarına (Həmyəlidən, Qonaqkənddən, Göylərdən, Alətli işçi) da qələm: ad kilidli, yalnız iki qiymət → `userRegWorkerEdits{ad:{rate,rateF}}` (persist+load) + audit «kişi X → Y · qadın X → Y». `_wkRates(ad,bağ)` — iş formasında Kişi/Qadın seçəndə qiymət həm baza, həm istifadəçi kateqoriyasından avto düşür (əvvəl yalnız istifadəçi kateqoriyası).
- **Göl «Suvarır»:** bağlı kvartallar ∪ faktiki suvarılan kvartallar (göl qeydləri + Sahə işi su faktı, ləğvsiz).
- **Bağlar & Torpaq:** statik «Damla / Su çəni / Kanal» kartları silindi (template; `irrigationTypes` massivi zərərsiz qalır).
- **Klik tur:** ① Reyestr → Günəmuzd kateqoriyaları → «Daimi briqada» YOXDUR, sütunlar Kişi · Qadın ② Həmyəlidən gələnlər → qələm → ad xanası yoxdur, kişi 25 · qadın 20 → Yadda saxla → sətirdə «25 ₼/gün · 20 ₼/gün», audit ③ Sahə işləri → Yeni iş → Həmyəlidən gələnlər → «Qadın» → 20 ₼ · «Kişi» → 25 ₼ ④ Göllər → Testtttt → Suvarır-da «Alma bağı · 1-ci kvartal — bu sezon 60 m³» ⑤ Bağlar & Torpaq → Göllər & Suvarma altında Damla/Su çəni/Kanal kartları yoxdur. Özüm keçdim: 5/5 PASS. Storage bayt-dəqiq bərpa 316 738 + reload.
- Qərar (sahib 06.10): tamamlanmış Sahə işinin ləğvi YOXDUR (qəsdən) — su səhvi «Su faktını düzəlt» ilə.

## [2026-10-06 · 1] qa+fix | 02.10 klik turları (15 · 16 · 17 · 18) — özüm real kliklə: 22/23 PASS · 1 fix · 1 addım keçilə bilmir
- **16 suvarma tək qapı (8):** ① Göl → «Suvarma» → forma: kvartal + Suvarma + «Göldən suvarma — QA-Göl» ✓ ② Tamamla → göl avto, «4 saat × 40 = 160 m³» ✓ ③ göl kartı «Suvarma · Sİ-069 · 160 m³», qalıq 6 720→6 560 ✓ ④ kvartal «Bu sezon su» +160 ✓ ⑤ «Göl yoxdur» 2 saat · 30 m³ → kvartal +30, göllər dəyişmədi ✓ ⑥ **KEÇİLƏ BİLMİR:** tamamlanmış Sahə işinin UI-da ləğvi yoxdur (× yalnız gözləyən işdə) → «ləğvdə su çıxır» yolu yalnız kodda var ⑦ Səviyyə pəncərəsi: yalnız Doldurma/Səviyyə ✓ ⑧ Dərmanlama tamamlamada Su bloku yox ✓.
- **17 su sətri (6/6):** jurnalda sarı «Su yazılmayıb» → detal → «Su faktını yaz» → 4 saat → 160 m³ → mavi sətir · göl/kvartal yeniləndi · audit ✓.
- **18 düzəliş səbəbi (3/3):** düzəlişdə amber + səbəb xanası, səbəbsiz düymə boz və klik heç nə etmir · səbəblə 4→3 saat, audit «… → … · səbəb: klik tur testi» · ilk yazıda səbəb xanası yoxdur ✓.
- **15 arxiv/sil (6/6):** qeydli göl → arxiv (səbəb məcburi) · arxivdə kvartal su tarixçəsi qalır · Geri qaytar · qeydsiz göl tam silinir · Bağlar & Torpaq blokunda yalnız real göllər · kvartal sehrbazında real göllər ✓.
- **FIX (tur zamanı tapıldı):** göl silmə yalnız `userLakeMoves`-u sayırdı, Sahə işlərindəki su faktlarını yox. 02.10·16-dan suvarma əsasən Sahə işindən yazılır → yalnız Sahə işi suvarması olan göl «qeydsiz» sayılıb TAM silinərdi, su faktları yetim qalardı. İndi say = göl qeydləri + `fwList[].water.lakeId`. Yoxlama: QA-Göl 5 → 7.
- **Tapıntılar (kod dəyişmədi, sahib qərarı):** ① Göl kartının «Suvarır» siyahısı yalnız bağlı kvartalları göstərir — Sİ-068 Testtttt-dən 1-ci kvartala 60 m³ verib, kartda bu kvartal görünmür (qalıqda sayılır); kvartal detalında «Su mənbəyi» də yalnız QA-Göl ② kvartal sehrbazında «Su mənbəyi» = «seçilməyib», detalda isə «QA-Göl» (göl tərəfdən bağlıdır) ③ Bağlar & Torpaq → «Göllər & Suvarma» blokunun altında statik suvarma üsulu kartları (Damla / Su çəni / Kanal — «Taxıl üçün») — demo mətn kimi görünür ④ Göl → «Suvarma» axını yeni gündə davamiyyət yazılmayıbsa saxlanmır (mövcud qayda, toast izah edir).
- Storage: snapshot (sessionStorage) → bayt-dəqiq bərpa 315 524 + reload + snapshot boşaldıldı. Desktop görünüş; ≤480px Mobil batch-də.

## [2026-10-02 · 19] meta | Sessiya sonu — wiki yeniləndi
- Backlog: «NÖVBƏTİ SESSİYA (03.10)» + Göllər tamamlanma şərti ◐ · Decisions: 02.10 dörd qərar. Kod: `agri FMS.dc.html` (02.10·1–18). Mobil ×4 köhnədir. Storage test öncəsi ilə bayt-dəqiq (309 581, 02.10·14 turdan sonra); test açarı yoxdur.

## [2026-10-02 · 18] rule | Su faktının sonradan düzəldilməsi (sahib: «nə tövsiyə edirsənsə»)
- Boş su faktını yazmaq — səbəbsiz (yeni məlumat). Yazılmış su faktını dəyişmək — amber izah + **səbəb məcburi** (≥3 hərf), audit «köhnə → yeni · səbəb: …». Rol məhdudiyyəti YOX (yazı icazəsi olan hər kəs; briqadir öz səhvini düzəldir — iz kifayətdir). Bağlı dövrdə düymə gizli (mövcud). Su haqqı mayaya girəndə dövr kilidi avtomatik tətbiq olunur.
- Klik tur: ① su yazılmış iş → detal → «Su faktını düzəlt» → sarı izah + səbəb xanası; səbəbsiz «Yadda saxla» boz ② səbəb yaz → saxla → Audit «su faktı: … → … · səbəb: …» ③ su yazılmamış iş → «Su faktını yaz» → səbəb xanası YOXDUR.

## [2026-10-02 · 17] ui | Su faktı Sahə işlərində də görünür + sonradan yazılır (sahib: «suvarmaya yalnız Göllərdən baxmalıyam?» — xeyr)
- **Jurnal:** «Axşam: fakt» sütununda faktın altında mavi «Su: <göl> · 4 saat · 160 m³»; suvarma/fertiqasiya tamamlanıb, su yazılmayıbsa sarı «Su yazılmayıb».
- **Detal pəncərəsi:** fakt qutularının altında su sətri + «Su faktını yaz / düzəlt» (yazı icazəsi olan, dövr kilidi xaricində): göl (və ya «göl yoxdur») · saat · həcm (nasos sərfi varsa avto) → saxla → audit «su faktı: köhnə → yeni». Köhnə (02.10 əvvəli) suvarmalara — məs. Sİ-068 — su sonradan əlavə olunur.
- **Klik tur:** ① Sahə işləri → Sİ-068 sətrində «84 cərgə» altında sarı «Su yazılmayıb» ② göz ikonu → detalda sarı su sətri + «Su faktını yaz» ③ göl seç · 4 saat → (nasos varsa) «4 × 40 = 160 m³» → Yadda saxla → sətir mavi «Su: … · 160 m³» ④ jurnal sətrində də mavi ⑤ Göllər → göl kartında Sİ-068 suvarması, qalıq azalıb ⑥ Audit → «Sahə işləri · su faktı».

## [2026-10-02 · 16] feat | SUVARMA TƏK QAPI = Sahə işləri (sahib: A + «göl yoxdur» seçimi)
- **Problem (sahib):** suvarma iki yerdə yazılırdı — Sahə işləri «Suvarma/Fertiqasiya» (əmək, maya) və Göllər «Suvarma» (m³) → ikiqat yazı, uyğunsuzluq.
- **İndi:** «İşi tamamla» pəncərəsində (iş növü adında «suvarma» və ya «fertiqasiya» varsa) mavi «Su» bloku: Göl (bağın gölləri; bu kvartalı suvaran avto seçilir) və ya «Göl yoxdur (su çəni / kanal)» · Neçə saat · Həcm (nasos sərfi varsa «saat × sərf» avto, yoxsa sayğacdan m³). Boşdursa/həcmsizdirsə amber izah, blok yox. Fakt `fwList[].water {lakeId|null, kvId, hours, m3, m3Mode, pump}` · audit sətrinə «· su: …».
- **Göllər tərəfi:** göl kartı + kvartal «Bu sezon su» + qalıq + xəbərdarlıq Sahə işi faktını OXUYUR (Sİ-№ ilə); Sahə işi ləğv olunsa su da çıxır. Göl kartındakı «Suvarma» düyməsi Sahə işi formasını açır (göl kvartalı + «Suvarma» + plan mətni hazır). Göl qeydi pəncərəsində yalnız Doldurma və Səviyyə. Göldən yazılmış köhnə suvarma qeydləri (test) oxunur, ləğv oluna bilir.
- **Klik tur:** ① Göllər → göl kartında «Suvarma» → Sahə işləri formasında kvartal + «Suvarma» + «Göldən suvarma — …» → saxla ② Sahə işləri → bu iş → «İşi tamamla» → mavi «Su» bloku, göl avto seçilib → 4 saat → «4 × 40 = 160 m³» → tamamla ③ Göllər → kartda «Son qeydlər: Suvarma · Sİ-xxx · … · 160 m³», qalıq 160 azalıb ④ Bağlar & Torpaq → kvartal → «Bu sezon su» 160 m³ ⑤ Göl seçimində «Göl yoxdur» + 2 saat + 30 m³ → kvartalda su artır, heç bir gölün qalığı dəyişmir ⑥ Sahə işini ləğv et → göl və kvartaldan su çıxır ⑦ Göl kartında «Səviyyə» pəncərəsində yalnız Doldurma/Səviyyə çipləri ⑧ «Dərmanlama» işini tamamla → Su bloku YOXDUR.

## [2026-10-02 · 15] feat | Göllər: silmə/arxiv + demo göllər çıxdı (sahib: «təklif etdiklərini elə»)
- **Sil / Arxiv** (göl redaktə pəncərəsində, yalnız Sahib): qeydi olan göl → ARXİV (səbəb məcburi; siyahıdan, kvartal su mənbəyi seçimindən, xəbərdarlıqlardan çıxır; kvartalların su tarixçəsi qalır) · qeydsiz göl → tam silinir · Göllər bölməsinin altında «Arxiv göllər (N)» + «Geri qaytar» (Sahib) · audit: arxivə göndərildi / silindi / arxivdən qaytarıldı.
- **Demo göllər:** Bağlar & Torpaq → «Göllər & Suvarma» bloku indi REAL göllərdən (ad · status · həcm · qalıq zolağı · mənbə · kvartallar); boşdursa izah sətri. Kvartal sehrbazının «Su mənbəyi» seçimi real göllərdən (bağa görə). Kvartal detalında demo «Göl №1» artıq yazılmır. Köhnə kvartallarda demo `waterSrc:'g1'` dəyəri qalır, sadəcə göstərilmir.
- **Sizin iş:** Göllər → «QA-Göl» → Redaktə → «Sil / Arxiv» → səbəb «test gölü» → Arxivə göndər (4 test qeydi var → arxiv).
- **Klik tur:** ① Göllər → istənilən göl → Redaktə → solda qırmızı «Sil / Arxiv» (Sahibdə) ② qeydli gölün pəncərəsində «arxivə gedir» izahı + səbəbsiz düymə boz ③ arxivlə → kart itir, altda «▸ Arxiv göllər (1)» → aç → «Geri qaytar» ④ qeydsiz yeni göl → «Sil» → tam silinir ⑤ Bağlar & Torpaq → Göllər & Suvarma blokunda yalnız real göllər, «78%» demo kartları yoxdur ⑥ kvartal → Redaktə → Su mənbəyi siyahısında real göllər.

## [2026-10-02 · 14] qa | Göllər v1 klik turu — özüm real kliklə: 9/9 PASS · 2 fix · sənəd sahibə
- Sənəd: `hesabat/Klik-tur Göllər v1 - 2026-10-02.dc.html` (hər addım: klik → görməlisən → nəticə + skrinşot `screenshots/goller-tur/`).
- **FIX 1:** formada ard-arda seçimlər (mənbə/kvartal) köhnə state ilə bir-birini silirdi → `lkSetF/lmSetF` + çip toggle-ları funksional setState. **FIX 2:** mənbəsiz göldə boş başlıq → «yazılmayıb». + bütün göl inputlarına `min-width:0` (dar ekranda grid daşmasının qarşısı).
- **Sahibə 2 sual:** ① göl silmə yoxdur (Reyestr tabı çıxdı) — yaddaşda verifier-dən qalmış «QA-Göl» + 4 qeyd var; təklif: Sahib · qeydli göl → arxiv ② Bağlar & Torpaq demo göl kartları + kvartal detalında demo «Göl №1» real göllə yan-yana.
- Keçilmədi: Operator/Aqronom rolu, ≤480px. Storage: snapshot → bayt-dəqiq bərpa (309 581) + reload.

## [2026-10-02 · 13] feat | GÖLLƏR v1 · Hissə 5 — aşağı səviyyə xəbərdarlığı + «neçə gün çatar» (qaralama B8)
- **Hədd göl kartındadır** (formada «Aşağı səviyyə xəbərdarlığı %», defolt 30; lotun warnDays nümunəsi — hər gölün öz həddi). Audit diff-də «hədd X% → Y%».
- **Kartda:** qalıq < hədd → amber «Səviyyə həddən aşağıdır: N% · hədd X%»; zolaq rəngi həddən asılı (aşağı qırmızı, hədd+15-ə qədər sarı) · «Bu sürətlə ≈ N gün çatar» = qalıq ÷ son 14 günün orta suvarması (yalnız həcmli suvarma).
- **Xəbərdarlıqlar:** yeni kateqoriya «Göllər» · ① səviyyə həddən aşağı (+ neçə gün çatar) ② son ölçüdən 7 gündən çox keçib (yalnız ən azı bir ölçü olan göldə — boş göllər lenti doldurmur). Status «Plan»/«Tikilir» göllər siqnal vermir. Klik → Göllər.
- **Klik tur:** ① göl redaktə → hədd 30 ② Səviyyə 60 sm (dərinlik 3 m → 20%) → kartda amber «20% · hədd 30%», zolaq qırmızı ③ Xəbərdarlıqlar → «Göllər · 1» çipi → «… su səviyyəsi aşağıdır» → klik Göllər açır ④ 4 saat × 40 suvarma → «≈ N gün çatar» ⑤ hədd 15 → amber itir ⑥ statusu Plan → siqnal itir ⑦ ≤480px.
- **Göllər v1 məcburi bəndləri (B1–B7) kodda ☑.** Şərti B8 (hədd) ☑ indi; B9 su haqqı · B10 göl xərcləri · B11 GlobalGAP — sahib cavabı gözləyir.

## [2026-10-02 · 12] feat | GÖLLƏR v1 · Hissə 4 — kvartal üzrə su (qaralama B6)
- **Bağlar & Torpaq → kvartal detalı:** «Su mənbəyi» indi real göllərdən (gölün kvartal siyahısı + köhnə sehrbaz əlaqəsi `waterSrc`; demo göl adı yalnız real uyğunluq yoxdursa) · yeni «Bu sezon su»: m³ · m³/ha (kvartal sahəsi) + «N suvarma · X saat · sezon dd.mm.yyyy-dən» (+ həcmsiz suvarma sayı). Klik → Göllər bölməsi. Sezon = bağ + məhsulun açıq sezonunun başlanğıcı.
- **Göl kartı → Suvarır:** hər kvartalın yanında «bu sezon X m³».
- **Footing:** hər iki rəqəm EYNİ `userLakeMoves` suvarma qeydlərindən (ləğvsiz) yığılır → göl tərəfi = kvartal tərəfi.
- **Klik tur:** ① Göllər → göl (1-ci kvartal bağlı) → Suvarma 4 saat × 40 = 160 m³ ② göl kartında «Alma bağı · 1-ci kvartal — bu sezon 160 m³» ③ Bağlar & Torpaq → 1-ci kvartal → «Su mənbəyi: <göl adı>» + «Bu sezon su: 160 m³ · X m³/ha · 1 suvarma · 4 saat» ④ yazıya klik → Göllər açılır ⑤ suvarmanı ləğv et → kvartal detalında blok itir ⑥ ≤480px.

## [2026-10-02 · 11] feat | GÖLLƏR v1 · Hissə 3 — təxmini qalıq + itki (qaralama B5) + həcmsiz suvarma boşluğu (sahib təsdiqi)
- **Qalıq:** son səviyyə ölçüsü m³-ə çevrilir (% → həcm × %; sm → həcm × sm ÷ dərinlik — göl düzbucaqlı fərz edilir [ehtimal]) + ondan SONRAKI doldurmalar − suvarmalar. Kartda «≈ X m³ · N%» + zolaq (<20% qırmızı, <40% sarı) + izah sətri. Ölçü/həcm/dərinlik yoxdursa nə lazım olduğu yazılır. Mənfi və ya həcmdən çox → amber «qeydlər ölçü ilə uyğun deyil».
- **İtki:** son iki ölçü arası gözlənilən − faktiki = itki (buxarlanma + sızma + qeydsiz suvarma), gündəlik orta ilə; mənfidirsə «qeydsiz giriş (yağış / yazılmamış doldurma)».
- **Zəif nöqtə (həcmsiz suvarma):** ① suvarma formasında nasos sərfi yoxdursa xana çıxır → həcm «saat × sərf» ilə hesablanır və sərf göl kartına yazılır (audit «nasos — → X, suvarma formasından») ② kartda amber «N suvarmada həcm yoxdur — qalıq dəqiq deyil». Məcburi həcm RƏDD (sərt blok yox qaydası).
- **Klik tur:** ① həcm 12 000, dərinlik 3 m göl → «Qalıq üçün ilk səviyyə ölçüsünü yazın» ② Səviyyə 180 sm → «≈ 7 200 m³ · 60%» ③ Doldurma 500 → 7 700 ④ Suvarma 4 saat × 40 → 7 540, izahda «+ doldurma 500 − suvarma 160» ⑤ Səviyyə 170 sm → yeni qalıq 6 800 + «itki: 740 m³ · N gündə» ⑥ nasossuz göldə suvarma → formada «Nasos sərfi» xanası → 30 yaz · 2 saat → «2 × 30 = 60 m³» → saxla → kartda nasos 30 m³/saat ⑦ nasossuz, sərf yazmadan suvarma → kartda amber «1 suvarmada həcm yoxdur» ⑧ suvarmanı ləğv et → qalıq geri qayıdır ⑨ ≤480px.

## [2026-10-02 · 10] feat | GÖLLƏR v1 · Hissə 2 — doldurma · səviyyə ölçüsü · suvarma qeydləri (qaralama B2–B4)
- **Data:** yeni `userLakeMoves[]` {id GL…, lakeId, kind fill|level|irr, date, who, when, note; fill: m3, src · level: lvl, unit sm|%, pct (sm + dərinlik varsa) · irr: kvId, hours, m3, m3Mode calc|meter, pump}. persist + load + avto-audit etiketi əlavə olundu.
- **Kartda:** 3 düymə (Suvarma · Doldurma · Səviyyə, 44px) · «Son ölçü: X sm · N gün əvvəl» (ölçü yoxdursa və ya >7 gün → amber) · son 3 qeyd · «Bütün qeydlər (N)» → 20-lik səhifələmə + «Ləğv» (Sahib və ya müəllif; səbəb məcburi; qeyd silinmir, xətli qalır).
- **Forma (telefonda 1 ekran):** növ çipləri (Suvarma/Doldurma/Səviyyə) · tarix (gələcək → amber, blok yox) · **Suvarma:** kvartal (gölün kvartalları; 1 dənədirsə avto) · saat* · həcm: nasos sərfi varsa «saat × sərf» canlı hesab, yoxsa «sayğacdan m³»; həcmsiz suvarma amber ilə yazılır · **Doldurma:** m³* + haradan (gölün mənbələri) · **Səviyyə:** sm (reyka) və ya % · sm + göl dərinliyi → «≈ N%». Audit modul «Göllər».
- **Qəsdən yoxdur:** dövr kilidi (pul yoxdur — kilid Maliyyə + sahə işi əhatəsindədir) · qalıq hesabı (Hissə 3).
- **Klik tur:** ① Göllər → kartda «Səviyyə hələ ölçülməyib» (sarı) + 3 düymə ② Suvarma → kvartal seç · 4 saat → (nasos 40) «4 × 40 = 160 m³» → saxla → «Son qeydlər»də «Suvarma · bu gün · … · 4 saat · 160 m³ (saat × sərf)» ③ nasossuz göldə Suvarma → «Sayğacdan» xanası; boş saxla → amber «həcm yoxdur», yazılır ④ Doldurma 500 m³ · Kanal → qeyd ⑤ Səviyyə 180 sm (dərinlik 3 m) → «≈ 60%» → kartda «Son ölçü: 180 sm · bu gün» (sarı itir) ⑥ saatsız/kvartalsız saxla → qırmızı səbəb mətni ⑦ «Bütün qeydlər (3)» → Ləğv → səbəbsiz düymə sönük → səbəblə → xətli + «ləğv: …» ⑧ Audit: suvarma / doldurma / səviyyə ölçüsü / ləğv edildi ⑨ reload → qeydlər qalır ⑩ ≤480px: 3 düymə bir sırada, forma daşmır.

## [2026-10-02 · 9] ui | Reyestr → «Göllər» tabı çıxarıldı (sahib: ayrıca Göllər bölməsi var). Səbəb: eyni `userGoller` datasına iki giriş qapısı idi — redaktə tək yerdə (Göllər bölməsi). Data/kod məntiqi qalır (tab sadəcə siyahıdan çıxıb). Klik tur: Reyestr → tab sırasında «Göllər» yoxdur; Göllər bölməsində göllər eynidir.

## [2026-10-02 · 8] feat | GÖLLƏR v1 · Hissə 1 — ayrıca «Göllər» bölməsi + göl kartı (qaralama B1; sahib: «başla», cavablar gəlməyib → tövsiyə ilə)
- **Nav:** «Göllər» (Aqronomluq-dan sonra; A11-A, 05.08 qərarı). İcazə defoltu: Operator tam (A10 tövsiyəsi: suvarmaçı/briqadir yazır), Aqronom baxır. Səhifə başlığındakı ümumi «+» bu bölmədə gizlidir.
- **Kart:** ad · bağ («Bütün bağlar»da) · status · Həcm (m³; ölçülərdən hesablanıbsa «en × uzunluq × dərinlik») · Nasos sərfi (m³/saat) · Mənbə çipləri · Suvarır (kvartallar) · qeyd · Redaktə. Boş vəziyyət kartı.
- **Forma (yeni/redaktə):** Ad* (bağ daxilində təkrar ad blok) · Bağ · Status (Aktiv/Tikilir/Plan) · Necə dolur (çox seçim: Kanal/çay · Quyu · Yağış/qar · Başqa göldən) · Həcm: «m³ yazıram» və ya «ölçülərdən» (canlı = m³) · həcm yoxdursa amber izah (blok yox) · Nasos sərfi · kvartal çipləri (bağın aktiv kvartalları) · Qeyd. Hamısı 44px. Audit modul «Göllər» (yaradıldı / redaktə + nə dəyişdi).
- **Data:** `userGoller` (Reyestr R1 ilə EYNİ massiv) + yeni sahələr `id, src[], vol, dims, pump`; `source` mətni çiplərdən yığılır → Reyestr cədvəli işləməyə davam edir. Köhnə sətirlər (id-siz) ad ilə tanınır, ilk redaktədə id alır. Miqrasiya YOXDUR (yükləmədə yaddaşa yazı yoxdur). Suvarır = `kvIds` ∪ kvartal sehrbazındakı `waterSrc`.
- **Toxunulmayan:** Bağlar & Torpaq → «Göllər & Suvarma» demo kartları (4 demo göl) qalır, başlığa «Göllər bölməsi →» keçidi əlavə olundu. Demo göllər yeni bölmədə görünmür (yalnız real göllər).
- **Klik tur:** ① sol menyu → «Göllər» → boş vəziyyət (və ya mövcud Reyestr gölləri) ② «+ Yeni göl» → Ad «Test göl» · Kanal/çay + Yağış · «Ölçülərdən» 50 × 80 × 3 → «= 12 000 m³» · nasos 40 · 1-ci kvartal → Yadda saxla ③ kartda 12 000 m³ · 50 × 80 × 3 m · 40 m³/saat · 2 mənbə çipi · «Alma bağı · 1-ci kvartal» ④ Redaktə → ad boşalt → Yadda saxla sönük; eyni bağda mövcud adı yaz → qırmızı xəta ⑤ həcmi sil → amber izah, saxlamaq olur → kartda «yazılmayıb» sarı ⑥ Audit jurnalı → «Göllər · yaradıldı / redaktə» ⑦ Reyestr → Göllər tabında eyni göl, mənbə «Kanal / çay + Yağış / qar» ⑧ Operator rolu: menyuda Göllər var, yaza bilir; Aqronom: baxır, «+ Yeni göl» yoxdur ⑨ ≤480px: kartlar tək sütun, forma üfüqi daşmır.

## [2026-10-02 · 7] docs | Aqronom + Göllər qəbul meyarı QARALAMASI yazıldı (tamamlanma şərti)
- `hesabat/Qəbul meyarları QARALAMA - Aqronom və Göllər - 2026-10-02.md`: hər bölmə üçün v1 məcburi (yoxlana bilən cümlə) · şərti (cavab №) · v2 · yekun klik-tur ssenarisi. Əsas: 25.09 sual sənədləri (cavabsız) + N9 + araşdırma. Kod dəyişmədi. Sahib ✓/✗ gözlənilir.

## [2026-10-02 · 6] ui | Maya düsturu — ⓘ KLİKLƏ açılır, × və ya ⓘ ilə bağlanır (sahib: desktopda da belə olsun; mobil-də hover yoxdur). «Bağ üzrə sort mayası» başlığı, 44px hədəf. Klik tur: ⓘ bas → başlıq altında düstur → × bas → bağlanır.

## [2026-10-02 · 5] ui | Maya düsturu ipucu kimi qaytarıldı (sahib: «qaytarmaq istəyirsənsə qaytar»): «Bağ üzrə sort mayası» başlığında ⓘ + mouse üstündə düstur; «Kvartallar üzrə» → MAYA sütun başlığında eyni ipucu. Ekranda əlavə sətir yoxdur. Klik tur: başlığın üstünə mouse gətir → düstur görünür.

## [2026-10-02 · 4] ui | «ⓘ Necə hesablanır» bloku silindi (sahib: «lazım deyil»). Maya düsturu və sezon izahı ekranda göstərilmir; JS dəyərləri (mayaHow*) istifadəsiz qalır, zərərsiz. Klik tur: Maya dəyəri → «Diqqət» kartından sonra birbaşa «Bağ üzrə sort mayası».

## [2026-10-02 · 3] ui | Maya dəyəri: «Diqqət (N)» kartı + Proqnoz cədvələ köçdü (sahib formu: hər ikisində 1-ci variant)
- **Xəbərdarlıqlar:** 3 rəngli banner (Məxrəc · Cavan kvartallar · Yığımsız kvartallar) → bir «Diqqət · N» kartı, hər problem 1 sətir (başlıq + rəqəm) + «Ətraflı ▸» (tam mətn klikdə). Yalnız Məxrəc amber (rəqəmi yanlışlaşdırır), qalan ikisi neytral (izahdır). Səbəb: Adobe Spectrum — eyni anda çox banner göstərilmir; alert blindness. 2 boz izah sətri (#94a3b8, kontrast ~2,6:1 < 4,5) → «ⓘ Necə hesablanır ▸» (açılanda #334155).
- **Proqnoz:** ayrıca blok silindi → «Kvartallar üzrə» başlığında «Proqnoz · N» düyməsi; basanda cədvələ «Gözlənilən (t)» + «Proqnoz maya» sütunları və bənövşəyi izah sətri əlavə olunur. Bağ filtri/sıralama ortaqdır. Xananı boşaldıb Saxla = silinir (audit, köhnə məntiq). Xana klikində sətir açılmır (stopPropagation). `userForecast` modeli dəyişmədi; düymə vəziyyəti saxlanmır (hər girişdə bağlı).
- **Klik tur:** ① Maya dəyəri → yuxarıda bir «Diqqət · 3» kartı, 3 qısa sətir; Məxrəc sarı, digərləri ağ ② «Ətraflı ▸» → tam mətn açılır, «Bağla ▴» bağlayır ③ «Necə hesablanır ▸» → 2 izah tünd rəngdə ④ Proqnoz bloku YOXDUR ⑤ «Kvartallar üzrə» → «Proqnoz» → 2 bənövşəyi sütun; Alma bağı · 1-ci kvartal 15 t görünür ⑥ Nar bağı · 1-ci kvartal xanasına 2 yaz (sətir açılmamalı) → Saxla → proqnoz maya çıxır, düymə «Proqnoz · 2» ⑦ xananı boşalt → Saxla → silinir, «Proqnoz · 1» ⑧ «Proqnoz» yenidən bas → sütunlar gizlənir ⑨ ≤480px: kart sətirləri sarılır, cədvəl üfüqi scroll.

## [2026-10-02 · 2] ui | Proqnoz bloku — yalnız doldurulmuş kvartallar (sahib: variant C)
- Səbəb (sahib): 40 kvartalda hər biri boş input sətri olardı. İndi sətir yalnız proqnozu olan və ya yeni əlavə olunan kvartalda görünür; başlıqda «N / M kvartal» + «+ Proqnoz əlavə et» seçimi (qalan kvartallar, ad · xərc). Proqnoz yoxdursa blok bir başlıq sətridir. Sətirdə × — saxlanmış proqnozu silir (audit), saxlanmamışı sadəcə gizlədir. Data modeli (`userForecast`) dəyişmədi.
- **Klik tur:** ① Maya dəyəri → Proqnoz başlığında «1 / 5 kvartal», cədvəldə yalnız Alma bağı · 1-ci kvartal (15 t) ② «+ Proqnoz əlavə et» → Nar bağı · 1-ci kvartal → yeni boş sətir ③ 2 yaz → Saxla → «2 / 5», seçimdən Nar çıxır ④ × → sətir itir, «1 / 5», Auditdə «Nar bağı · 1-ci kvartal: gözlənilən məhsul → silindi» ⑤ ≤480px: başlıq sarılır, cədvəl üfüqi scroll-wrapper-dədir.

## [2026-10-02 · 1] ui | Maya dəyəri tabından «Göndərmələr — partiya mayası» cədvəli çıxarıldı (sahib)
- Səbəb: eyni cədvəl 01.10-dan ayrıca «Göndərmələr» tabında var (filtr + səhifələmə ilə). Maya tabında təkrar idi və səhifələnmədən bütün sətirləri çəkirdi (DOM). 35 sətir markup silindi; `shipRows` hesabı qalır (Göndərmələr tabı istifadə edir). Data/maya toxunulmadı. Mobil ×4 — mərhələ sonunda.
- **Klik tur:** ① Maliyyə → Maya dəyəri → «Bağ üzrə sort mayası» cədvəlindən sonra sarı «Göndərmələr» bloku YOXDUR, birbaşa Proqnoz bloku gəlir ② Maliyyə → Göndərmələr → eyni sətirlər (GS-030…) Tam maya / Net mənfəət ilə görünür.

## [2026-10-01 · 13] meta | Sessiya sonu — wiki yeniləndi
- Backlog: «NÖVBƏTİ SESSİYA (02.10)» başlanğıc nöqtəsi yazıldı (22 · qaralama · qalan P2 · sahib yoxlamaları) · Decisions: 01.10 sahib qərarları bloku. Kod: `agri FMS.dc.html` — Task 19, 23, 27, 28 (yoxlama), Göndərmələr bölməsi, 29/14 (artıq var), 15 + 15b. Mobil ×4 hələ köhnədir. Storage 303 229, test açarı yoxdur.

## [2026-10-01 · 12] feat+qa | Task 15b — material kateqoriyası KATALOQDAN (sahib: «addan seçməsin»)
- **Kod:** Reyestr material formasında «Kateqoriya *» (İnventar / Gübrə-dərman / Ting) — köhnə «Dərman/gübrə» quş işarəsini əvəz edir (Gübrə-dərman → PHI/doza sahələri açılır) · Ting seçiləndə «Hansı bitkinin tingi *» · `userRegMats.cat/crop` · `matCatOf`: əvvəl kataloq, yalnız kateqoriyasız köhnə/baza sətirlərdə addan təxmin (`_matCatGuess`) · alışda ting partiyasına `crop` kataloqdan yazılır.
- **Tapılan əlavə səhv:** istifadəçinin aldığı ting partiyasında `crop` YOX idi → Əkmə forması onu heç vaxt görmürdü (yalnız demo «Ting (alma)» görünürdü). Düzəldi.
- **Test:** «QA Golden 2 yaş» (adında «ting» yox) → Ting/Alma · Anbarda Ting 4→5 qeyd · Əkmə ting siyahısında 50 ✓ · tamamlama sərfində YOX ✓ · storage bayt-dəqiq 303 229 + reload.
- **Qalır:** baza (sistem) kataloq sətirləri redaktə olunmur → onlarda addan təxmin qalır (hamısı düzgün adlıdır). Köhnə istifadəçi materialları: kateqoriya boşdursa Reyestrdə redaktə → seçmək lazımdır.

## [2026-10-01 · 11] qa+fix | Task 29 · 14 · 15
- **Task 29 (tabel aylara):** ARTIQ VAR — Sahə işləri → «Davamiyyət tabeli»: ay seçimi (`davAy`, defolt cari ay), bütün sayğaclar ayla süzülür. Kod dəyişmədi.
- **Task 14 (tamamlamada çox material):** ARTIQ VAR — «İşi tamamla» → Material sərfi → «+ material» (hər sətir öz partiyası, siyahı ən köhnədən). Yalnız Reyestrdə «material tələbi» açıq iş növlərində görünür. Test: QA saxta qeyd (yaddaşa yazılmadı) → 2 sətir ✓.
- **Task 15 (ting/inventar):** 2 boşluq tapıldı və düzəldi: ① tamamlamada ting sərf kimi seçilə bilirdi (ağac sayı artmadan xərc mayaya düşərdi) → çıxarıldı; ② Əkmə forması tingi yalnız «Ting…» adı ilə tanıyırdı, anbar isə «calaq/şitil»i də ting sayırdı → hər ikisi `matCatOf` ilə eyni qayda. Test: tamamlama siyahısında Ting yox, Parsinka var ✓ · storage bayt-dəqiq 301 816 + reload.
- **Qalan risk [Ehtimal]:** kateqoriya addan törəyir — adında açar söz olmayan ting (məs. «Golden 2 yaş») İnventar sayılar. v2: alışda kateqoriya seçimi.

## [2026-10-01 · 10] plan | Task 22 (zay məhsul) — 02.10-a saxlanıldı
- Sahib sualları sahədə dəqiqləşdirəcək: ① zay satılır/atılır ② sort+kvartal bilinirmi ③ nə vaxt ayrılır (yığım/çeşidləmə/saxlama) ④ normal ildə zay faizi. Cavabdan sonra 2 variant rəqəmli nümunə ilə.

## [2026-10-01 · 9] qa | Task 28 — Quba → Test 12 parsinka (TR-003, 26.09) yoxlaması · PASS, kod dəyişmədi
- Pul: kassaya DÜŞMÜR (kind:anbar, kassa jurnalında yoxdur) ✓ · Anbar: Quba partiyasından 12 çıxdı (matDeltas), Test anbarında 12 ədəd «7 ₼/ədəd» yarandı ✓ · Borc: 12×7 = 84 ₼, «Test → Quba» borclu; Balanslar → Bağlararası: Test Qubaya net 85 ₼ (84 + KS-017 1 ₼) ✓ · Audit sətri var ✓ · Maya: transfer anında heç bir bağın mayasına düşmür; Test-də sərf/quraşdırma olanda Test-in mayasına (sərmayə tipi) — sahib qərarı «borc» ilə uyğun.
- Qeyd: mənbə partiya (#3) qiymətsiz görünür, amma dəyər 7 ₼ `matPriceOf`-dan gəlir (qiymət düzəlişi) — gözlənilən.
- Borc hələ qaytarılmayıb (TR-003 açıq). Storage toxunulmadı (yalnız oxu), 301 816.

## [2026-10-01 · 8] ui | Göndərmələr: sezon filtri + oxunaqlı başlıq (sahib)
- Filtr sırasına «Bütün sezonlar / Sezon YYYY» seçimi (defolt hamısı). Sezon = satış tarixinin düşdüyü bağ+məhsul sezonunun başlanğıc ili (`seasonAt`); sezon qeydi yoxdursa satış ili. Açıq/Sonlandırılmış sayğacları və cəm sezona görə.
- Boz izah mətni silindi; yerinə 3 rəqəm kartı: Göndərmə · Gəlir · Net mənfəət (+ «N tam-mayalı · M natamam»).
- Test: Quba → «Sezon 2026», kartlar 16 / 7 288.50 / −590 157.02 · storage bayt-dəqiq + reload.

## [2026-10-01 · 7] feat+qa | Göndərmələr ayrıca bölmə + xatırlatma günü (sahib: hamısı təsdiq)
- **Kod:** Maliyyə → yeni tab «Göndərmələr» (Maya dəyəri ilə Saxlama lotları arasında); blok Gəlir-dən köçdü · Açıq / Sonlandırılmış / Hamısı (defolt Açıq, sayğaclı) + axtarış (sənəd/alıcı/məhsul) + 20 sətir/səhifə «Daha çox» · cəm filtrə görə · «+ Yeni gəlir» bu tabda gəlir formasını açır.
- **Xatırlatma günü (lotun warnDays nümunəsi):** Yeni gəlir formasında «Göndərmə xatırlatması (gün)» (defolt 30, `rec.shipWarnDays`) · partiya kartında dəyişmək olur (`userShipWarn{id:gün}`, blur-da yazılır + audit) · hədd keçəndə sətirdə amber «N gündür açıqdır · hədd X» · Xəbərdarlıqlar: ≤3 ayrıca, çox olanda BİR yığım siqnalı. Köhnə satışlarda (sahə yox) 30 gün.
- **Test:** 27 göndərmə → səhifə 20 + «7 qalıb» · GS-030 hədd 30→5 (audit) → «7 gündür açıqdır · hədd 5» · sonlandır → Açıq 26 / Sonlandırılmış 1 · axtarış «Aaf» → 6 · xəbərdarlıq Quba: «14 göndərmə xatırlatma həddini keçib» · DOM 679 · storage bayt-dəqiq 301 542 + reload.
- **Tapıntı:** mövcud datada 25 göndərmə artıq 30 günü keçib (iyul–avqust test satışları) → yığım siqnalı edildi ki, lent dolmasın.

## [2026-10-01 · 6] ui | Task 27: düymə «Göndərməni sonlandır» adı ilə pəncərənin sağ-aşağısına, «Bağla»-nın yanına (lot kimi); «Yenidən aç» da ora. Mətnlər «bağlandı»→«sonlandırıldı». Sahib sualı: Göndərmələr cədvəli böyüyəcək — filtr/səhifələmə təklif edildi, təsdiq gözlənir.

## [2026-10-01 · 5] feat+qa | Task 27 İCRA — göndərməni bağlamaq (donmuş partiya kartı) · klik tur 8/9
- Sahib: «satdın, çatdı, bitdi — niyə açıq qalsın?» (Maliyyə → Gəlir → Göndərmələr). Lot bağlama artıq var idi.
- **Kod:** `userShipClosed{saleId:{who,when,w,full,net,pct,rows,tot}}` (persist+load) · partiya kartında «Göndərməni bağla» / «Yenidən aç» (yalnız Sahib; açmada səbəb məcburi) · bağlı kart və Göndərmələr cədvəli DONMUŞ snapshot-dan · «+ Xərc əlavə et» gizli · məsrəf formasında bağlı göndərmə seçimdən çıxır + saxlama bloku · natamam mayalı yük bağlanmır · audit.
- **Test:** GS-030 bağla → snapshot 32/+16 · cədvəldə «bağlı» · seçimdən çıxdı · səbəbsiz açma blok · səbəblə açıldı · renderVals ✓ · storage bayt-dəqiq 299 438 + reload. Klik tur 8/9: 7-ci bənd (bağlı göndərməyə xərc saxlama bloku) yalnız kodda yoxlandı, 9-cu (natamam mayalı yük) canlı keçilmədi.

## [2026-10-01 · 4] feat+qa | Task 23 İCRA — tara ilkin qalığı + amortizasiya mayaya · klik tur 7/8
- **Kod:** tara növündə `life` (il, defolt 5) + «İlkin qalıq (say)» (yalnız qəbzsiz növdə; varsa qiymət MƏCBURİ) → `sayim` qəbzi `ilkin:1`, pul qeydi yoxdur · `taraAmort` getter: partiyalar (alış / ilkin / müsbət sayım) × növ qiyməti ÷ (ömür×12) hər ay; itki/satış/qaldı/əskik sayım FIFO azaldır; köçürmə partiyanı qəbul edən bağa daşıyır · maya: `_addPool(farm, AAAA-AA-15, amt)` (hektar payı) · izahat: «Tara amortizasiyası» sətirləri (TAM-AAAA-AA).
- **Test:** T23-Bim 120×12 ₼ Quba → TA-029 · maliyyə eyni · izahatda 10 amortizasiya sətri · renderVals 4 görünüş ✓ · storage bayt-dəqiq 298 882 + reload.
- **Qalır (v2):** itki ziyanı tam qiymətlə (amortizasiya çıxılmır) · köhnə qiymətsiz növlər amortizasiyasız.
- **Diqqət (sahibə):** mövcud qiymətli tara növləri üçün amortizasiya İNDİDƏN mayada görünür → maya rəqəmləri artdı (gözlənilən).

## [2026-10-01 · 3b] decision | Sahib formu: Task 19 ①–④ təsdiq · bağ (ferma) silmə LAZIM DEYİL · Task 27 «qalıq ziyan + bağla» · Task 28 BORC (alan bağ qaytarır)
- Task 27 tapıntısı: lot bağlama (qalıq→ziyan) ARTIQ VAR (Saxlama lotu → Lotu yekunlaşdır, yalnız Sahib). Sahibin qeydi ehtimal «Maya → Göndərmələr — partiya mayası» cədvəlinədir — orada bağlama yoxdur. Dəqiqləşdirmə soruşulur.

## [2026-10-01 · 3] decision | Task 23 — qayıdan tara AMORTİZASİYA ilə mayaya (sahib: A)
- Sahib sualı: «tara alınırsa mayaya girməlidir, sərmayə olmamalıdır?». Cavab: qismən haqlıdır — indi qayıdan taranın dəyəri mayaya heç vaxt düşmür (12.08 «amortizasiya v1-ə girmir» boşluğu). Amma bütöv alış mayaya yox: çox dövrlü qayıdan qab PP&E-dir, ömrü üzrə amortizasiya (KPMG IAS 2.3(b) · IFRIC 2008 · CAS-9 istifadə sayına bölgü).
- **QƏRAR A:** birdəfəlik tara → dərhal maya (var) · qayıdan tara → alış SƏRMAYƏ qalır + tara növündə «ömür (il)» (defolt 5) → hər sezon alış÷ömür bağın mayasına · itki → qalıq dəyər ziyan · ilkin qalıq SAY + QİYMƏT.
- Decisions-a yazılır; kod Task 23 icrasında.

## [2026-10-01 · 2] fix | Task 19: yeni kvartal silinmirdi (sahib skrinşotu — Nar bağı)
- **Səbəb (01.10·1 mənim kodum):** kvartal sehrbazının öz quraşdırma materialları (Anker, Məftil, Tros, Suvarma şlanqı, Gripler — `state:sahede`, `price:'—'`) «bağlı qeyd» sayılırdı → boş kvartal arxivə yönləndirilirdi.
- **Fix:** bu materiallar kvartalın tərkibidir, sayılmır və kvartalla birgə silinir (köhnə davranış). Yoxlama: Nar 1-ci kv → «Kvartalı sil?» qırmızı · tam silmə. Sahib özü silir (real data). Storage bayt-dəqiq 298 882 + reload.
- **Düzəliş:** Task 19 sahibin «bəli»si ilə yox, TÖVSİYƏLƏRLƏ qurulub — sahib suallara hələ cavab verməyib (01.10). Təsdiq soruşulur.

## [2026-10-01 · 1] feat+qa | Task 19 İCRA — kvartal arxivi + klik tur 8/9 PASS (1 keçilmədi)
- **Sahib qərarları (01.10):** P1 suallarının hamısına «bəli» · Task 22 AYRICA (araşdırma, əlavə sual riski) · işçinin öz pulundan ödəməsi (işçiyə borc) — hələlik SAXLANIR, task deyil · Aqronom/Göllər qəbul meyarı qaralaması yazılır (söhbət gözlənilir).
- **Tapıntı:** bağ (ferma) silmə UI-da yoxdur; risk yalnız kvartal silməsində idi.
- **Kod:** `userKvArchive{id:{who,when,iso,reason}}` (persist + load) · `kvArch/kvArchAfter` · silmə modalı: bağlı qeyd (əkmə/iş/material/maliyyə) varsa → arxiv, səbəb məcburi (amber), yoxdursa köhnə tam silmə · arxiv kvartal Bağlar & Torpaq siyahısından, KPI/sahədən, «əkməsiz kvartal» amberindən, yeni qeyd seçimlərindən çıxır (`kvOptsSorted(arr,cur)` cari dəyəri saxlayır) · `this.kvartals` dəyişmir → maya/hesabat eyni · arxiv tarixindən sonrakı qrup xərci arxiv kvartala bölünmür · «Arxiv kvartallar (N)» bloku, «Geri qaytar» yalnız Sahib · audit «arxivə göndərildi / arxivdən qaytarıldı».
- **Test:** klik tur 8/9 PASS, 9 (boş kvartalın tam silinməsi) canlı keçilmədi + qeyri-Sahib rolunda «Geri qaytar» gizlənməsi yoxlanmadı (task sənədində) · maya 24 açar hash eyni · renderVals 5 görünüş ✓ · storage bayt-dəqiq 296 615 + reload, snapshot JS dəyişənində idi (açar yaradılmadı).
- MOBİL ×4 — mərhələ sonunda (Task 5/25/11/19).

## [2026-09-30 · 6] docs | GÜN YEKUNU — sahib qeydləri: 3 task bağlandı (5 · 25 · 11)
- **Plan:** sahibin 29 qeydi → `hesabat/Sahib qeydləri - 29 task - 2026-09-30.md` (hər qeyd = task: növ · prioritet · indi · edirik · etmirik · suallar). Sıra P1 → P2 → P3 → P4, hamısına baxılır.
- **☑ Task 5** kassa icazəsi (şəxs × bağ × verir/qəbul, default yox) — klik tur 12/12. **☑ Task 25** dövr kilidi həvaləsi — 10/10. **☑ Task 11** ad dəyişikliyi xəritəsi — 7/7. Təfsilat 30.09·1–5.
- **Yan fixlər:** Audit jurnalı səhifələndi (donma səbəbi) · çıxışda modallar bağlanır · Mühasib «yalnız baxır» həvalə yazısını bloklayırdı · İstifadəçilər izah mətni.
- **Qaydalar CLAUDE.md-yə:** hər bitən taskda klik tur + özüm real kliklərlə keçib hesabat · testdən əvvəl iframe reload · bərpadan sonra dərhal reload.
- **Sabah:** Task 19 (suallar verilib, cavab gözlənilir) → Backlog «NÖVBƏTİ SESSİYA (01.10)».
- Storage yekun: 295 482 bayt (bu günün test öncəsi ilə eyni), test açarı yox. MOBİL ×4 hələ yenilənməyib (mərhələ sonu).

## [2026-09-30 · 5] feat+qa | Task 11 İCRA — ad dəyişikliyi xəritəsi + klik tur 7/7 PASS
- Kod: `_alMap/aliasOf/_alRec/_alStrip/userMatsA` · finList/finPaysAll/ekmeler/materials/taraCalc oxunuşu çevrilir, əsl ad `r._al`-da · **persistUser yazıdan əvvəl `_alStrip`** (əsl ad bərpa olunur; istifadəçi sahəni özü dəyişibsə yeni dəyər qalır — test ✓) · ledger `touch()` da çevirir · catAdd edit (AE) ad dəyişəndə `userRenames` yazır · siyahı alt yazısı «qeyddə köhnə ad» · redaktə modalının izah mətni yeniləndi.
- **Test zamanı tapılan boşluqlar (düzəldildi):** ① ilk versiyada balans İKİYƏ bölündü (−35 köhnə / +10 yeni) — anbar alışının `buy.party`-si və birbaşa `state.userMaterials` oxunuşları çevrilmirdi → 32 oxunuş `userMatsA()`-ya keçdi. ② Tara tərəfi (`p:Ad`) köhnə adla qalırdı → taraCalc moves çevrilir.
- Klik tur (Yara Azerbaijan → Yara AZ MMC, real kliklər): Kassa & Balanslar tək sətir 25 ₼ + «gecikib 75 gün», Verəcək cəmi 507 dəyişmədi ✓ · Məsrəf 5 sətir yeni ad + «qeyddə köhnə ad» ✓ · Xəbərdarlıq (borc + tara) yeni adla ✓ · audit «Yara Azerbaijan → Yara AZ MMC · Quba Bağı» ✓ · yaddaşda köhnə qeydlər toxunulmaz (fin 5 · mat 1 · ödəniş 1 · tara 1), `_al` sızması yox ✓ · reload sonrası qalır ✓. Kassa qalığı və məsrəf cəmi eyni.
- Kateqoriya / material / sort adı eyni mexanizmlə gedir — klik turu yalnız tərəf üzrə keçildi.
- ⚠ Test intizamı: reload snapshot-u yaddaşdan sildi (JS dəyişəni) — əl ilə təmizləndi, yekun bayt-dəqiq 295 482.

## [2026-09-30 · 4] qa+fix | Task 25 klik turu — real kliklərlə 10/10 PASS + 3 yan tapıntı (2 düzəldildi)
- Addımlar 1–9 real düymə klikləri ilə (form sahələri native setter): həvalə → «dövr kilidi» xülasəsi · Mühasib modalında boz qeyd, «Kilidi götür» yox · «Keçən ayın sonu» → 31.08 saxlandı · 31.07 qırmızı + Saxla sönük + blok toast · Sahibdə xəbərdarlıq (18→19) + klik modal açır · səbəbsiz Saxla sönük · səbəblə 31.07 saxlandı · «Gördüm» (t25-9-da real klik) → sətir itir.
- **FIX 1 — Audit jurnalı donurdu** (~1 000 sətir birdən, DOM ~8 000+; 21.09 performans qaydasının pozuntusu; Task 5 turundakı «harness donması» da ehtimal bu idi): 100-lük hissələr + «Daha 100 göstər (N qalıb)»; axtarışda limit sıfırlanır. İndi DOM 2 526, keçid ~1 ms.
- **FIX 2 — çıxışda açıq pəncərələr qalırdı** (əvvəlki istifadəçinin audit detalı yeni girişdə görünürdü): logout view + bütün modal state-lərini sıfırlayır.
- **FIX 3 — köhnəlmiş mətn:** İstifadəçilər cədvəlinin altındakı D-10 «Kassadan ödəyər» izahı yeni «Kassa icazəsi» + həvalə mətni ilə əvəzləndi.
- **Artefakt (bug deyil):** kilid modalında tarix xanası screenshot-da boş görünür — DOM value=2026-08-31 (html-to-image date input dəyərini çəkmir).
- Storage: hər dövrədən sonra bayt-dəqiq bərpa (295 482) + reload + snapshot silindi. ⚠ Dərs: kod dəyişikliyindən sonra iframe-i yeniləmədən test etdim (köhnə kod) — test əvvəli reload məcburidir.

## [2026-09-30 · 3] feat+qa | Task 25 İCRA — dövr kilidi həvaləsi (10/10 PASS)
- Kod: `canLock(n)` (Sahib | userRegOff['lockmgr|Ad'] + sistem istifadəçisi) · `lockNotice()` (auditdən: son Sahib-olmayan kilid dəyişikliyi, «kilid bildirişi görüldü»-dən əvvəl) · lockSave: geri çəkmə həvalə alanda BLOK, Sahibdə səbəb məcburi, səbəb audit diff-inə · «Kilidi götür» düyməsi yalnız Sahibdə · Kassa icazəsi modalında «Dövr kilidini idarə edir» açarı + xülasədə «dövr kilidi».
- **Test zamanı tapılan bug (düzəldildi):** Mühasib rolunun Maliyyədə «yalnız baxır» icazəsi həvalə yazısını rədd edirdi → lockSave-də `_force:1`.
- Test (Test Testov · Mühasib): həvalə ✓ · irəli 31.08 yazıldı, audit rol=Mühasib ✓ · geri 31.07: qırmızı xəbərdarlıq + Saxla sönük + blok toast, kilid dəyişmədi ✓ · «Kilidi götür» gizli ✓ · Sahibdə Xəbərdarlıq ✓ · Sahib geri səbəbsiz blok ✓ · səbəblə 31.07 + audit-də səbəb ✓ · «Gördüm» → xəbərdarlıq itdi (19→18) ✓. Storage bayt-dəqiq bərpa (295 482) + reload + snapshot silindi.

## [2026-09-30 · 2] qa | Task 5 klik turu — özüm yoxladım: 12/12 PASS
- 1 sütun ✓ · 2 Sahib toast, modal açılmır ✓ · 3 Rəşad/Quba «Pul verir» → kassaCan true, audit ✓ · 4 Məsrəf Ödəyən = Sahib + Rəşad ✓ · 5/7 Gəlir Qəbul edən: icazədən sonra Bəxtiyar əlavə olunur ✓ · 6 işçi modalında yalnız öz bağı + «köçürmədə seçilmir» ✓ · 8 köçürmədə işçi yoxdur ✓ · 9 Şamaxıda Rəşad yoxdur (yalnız f1) ✓ · 10 audit (İstifadəçilər · kim · bağ · istiqamət) ✓ · 11 reload sonrası icazələr qalır ✓.
- Yan tapıntı yoxlandı: Şamaxıda Məsrəf formasında «Bağ» Quba görünürdü — screenshot artefaktı (DOM value = f2), bug deyil.
- ⚠ Harness donması (2 dəfə): ardıcıl setState + renderVals zəncirində səhifə dondu; real UI yolu (düymə klikləri) ilə təkrarlanmadı [ehtimal: test artefaktı].
- ⚠ DƏRS (test intizamı): storage bərpasından sonra səhifə YENİDƏN YÜKLƏNMƏLİDİR — köhnə səhifənin yaddaşı növbəti yazıda (login auditi) test datasını geri yazdı. Aşkarlandı, əl ilə təmizləndi, yekun storage 295 354 = test öncəsi, kperm açarı 0.

## [2026-09-30 · 1] feat | Sahib qeydləri → 29 task planı + Task 5 İCRA (kassa icazəsi)
- Sahibin 29 qeydi → `hesabat/Sahib qeydləri - 29 task - 2026-09-30.md` (hər qeyd = task; sıra: P1 → P2 → P3 → P4, hamısına baxılır; hər taskdan əvvəl suallar).
- **Task 5:** tapıntı — D-10 «Kassadan ödəyər» switch-i artıq vardı (qlobal, default AÇIQ, yalnız ödəmə, cari istifadəçi həmişə siyahıda). Yeni model: `userRegOff['kperm|out|in|Ad|fid']=1` ON-bayraq; `kassaCan(n,dir,fid)` (Sahib həmişə true; fid yoxdursa istənilən bağ). `_persOptsFor`/`_fuPersOpts` payer-rejimi kassaCan ilə; qebulOpts da icazə istəyir; köçürmədə Ödəyən yalnız sistem istifadəçisi. UI: İstifadəçilər və İşçilər cədvəlində «Kassa icazəsi» xülasə düyməsi → modal (bağ × Pul verir / Pul qəbul edir, 44px hədəflər). Köhnə `payer|` açarları oxunmur (qalır, zərərsiz).
- Test: snapshot (JS dəyişəni, localStorage açarı YOX) → Rəşad Hüseynov · Quba · Pul verir → kassaCan false→true, in=false, Sahib f2=true, audit +1 (module İstifadəçilər, rol Sahib) → storage bayt-dəqiq bərpa (295 226). Parse ✓, konsol xətası yox.
- ⚠ Sahibə: default YOXDUR → hazırda Ödəyən/Qəbul edən siyahılarında yalnız Sahib görünür; icazələri Reyestr → Sistem girişi / İşçilər-də verməlidir.

## [2026-09-27 · 2] ui | Sərmayə Kateqoriyası da axtarışlı seçim (sahib: «hə, onu da keçir»)
- `mkSel('srCat')` — Məsrəf ilə eyni: yaz→süzül→kliklə, ×, sonda «+ Yeni kateqoriya əlavə et…» (≥2 hərf → dərhal, boş → modal `srcat`). Default boş («kateqoriya axtar və seçin…») — əvvəl də «— seçin» idi.
- Real klik: açıldı (6 kateqoriya + «yeni») · «Quyu / su infrastrukturu» seçildi → forma + input ✓ · kənar klik bağlayır ✓ · xəta 0 · storage hash eyni · renderVals 3 bağ × 4 görünüş ✓. MOBİL ×4 yenidən.

## [2026-09-27 · 1] fix | Yeni məsrəf: Kateqoriya axtarışlı seçim + Tərəf kənar-klikdə bağlanmırdı (sahib skrinşotu)
- **Tərəf:** kənar-klik tutucusu `_selOut` yalnız `selDd` açıq olanda işləyirdi; Tərəf öz `xcPartyDd` açarı ilə açılır → heç vaxt bağlanmırdı. Fix: `if(!st.selDd&&!st.xcPartyDd) return`.
- **Kateqoriya:** native select → `mkSel('xcCat')` (Tapşırıq verən/Ödəyən ilə eyni): yaz→süzül→kliklə, × təmizlə, sonda «+ Yeni kateqoriya əlavə et…» (≥2 hərf yazılıbsa dərhal əlavə, yoxsa modal). Default «Əməliyyat» qalır.
- **Real klik (yalnız aç/bağla, saxlanmadı; storage hash eyni):** Kateqoriya açıldı (10 + «yeni») · kənar klik → bağlandı · Tərəf açıldı → kənar klik → bağlandı ✓ · «Əmək» seçildi → forma + input ✓ · xəta 0 · renderVals 3 bağ × 4 görünüş ✓.
- **Qalır (sahibə sual):** Sərmayə formunda Kateqoriya hələ native select-dir (eyni köhnə görünüş).
- MOBİL ×4 yenidən.

## [2026-09-26 · 11] GÜN YEKUNU — 26.09
**Bağlananlar:** ① PHI «yarımçıq» xətası (+ öz regressiyam, verifier tutdu) ② norma medianı ③ alınmış məhsul `giSoldKg` ④ tara bağ-bağ yaş/siqnal ⑤ Reyestr «yalnız baxış» sətri ⑥ Əkmələr köhnə kodu silindi ⑦ **F-2 Maya izahatı** (qruplaşdırma + qəpik/footing + səviyyə etiketi) ⑧ removeChild xətası (sahib skrinşotu) ⑨ MOBİL ×4 (3 dəfə).
**Rəqəmlər:** storage heç bir testdə dəyişmədi (hash `bcbbae10:291208`); maya cəmləri cədvəllə eyni; yalnız izahat başlığı 1 677,92 → 1 678,03 (köhnə yuvarlaq sürüşməsi düzəldi).
**Sahib qərarları (26.09):** Database → v2 · Aqronom/Göllər qaralaması cavabdan sonra · Əkmələr köhnə kodu silinsin · F-2 dizaynı (tam məbləğ əsas, bölgü bağlı) ✓ · maya kvartal + bağ üzrə · səviyyə etiketi ✓.
**Dərslər:** (1) parse-assert runtime xətanı tutmur → renderVals «Bütün bağlar» + bağ (#190) (2) sətir ortasına `//` yox (3) şərti blokda dinamik lucide ikon yox, aç/bağla real kliklə yoxlanır (#192) (4) hot-reload-dan sonra logic nüsxəsi yenidən tapılır (köhnə istinad yalançı nəticə verdi).
**Sabah:** [[Backlog]] «▶ NÖVBƏTİ SESSİYA (27.09-dan)» — İLK: sahib Xərc-izahatı yoxlayır.

## [2026-09-26 · 10] ⚠ fix | Xərc-izahat klikində «removeChild» qırmızı xətası (sahib skrinşotu)
- **Səbəb (26.09·6 mənim kodum):** qrup oxu `<i data-lucide="{{ md.caret }}">` şərti (`sc-if`) və dinamik idi — lucide `<i>`-ni SVG ilə əvəz edir, React bağlama/dəyişmədə köhnə `<i>`-ni silmək istəyir → «Failed to execute removeChild», səhifə ağ.
- **Fix:** ox mətn simvolu (▸/▾), ikon yox. Əlavə: aç/bağla funksional setState ilə (ardıcıl sürətli kliklərdə köhnə vəziyyət üstünə yazılmırdı — test tutdu).
- **Yoxlama:** reload → qrup aç/bağla/başqasını aç — xəta 0, hissələr 3 → 0 → 3. Sonra sahib canlı işlədiyi üçün test dayandırıldı.
- **DƏRS (Checklist #192):** yeni `sc-if`/`sc-for` içində `data-lucide` + `{{ }}` QOYULMUR — şərti/dinamik ikon üçün mətn simvolu və ya sabit ikon. Runtime yoxlaması yalnız renderVals deyil, REAL KLİK (aç → bağla) da olmalıdır — renderVals test bunu tutmadı.
- MOBİL ×4 yenidən (1967737 bayt, round-trip ✓).

## [2026-09-26 · 9] ui | İzahatda orta mayanın səviyyə etiketi (sahib: «hə et»)
- Kvartal süzgəci → «ORTA MAYA — bu kvartal üzrə» (Fuji 1-ci kv 109,14) · süzgəcsiz → «— bağ üzrə (bütün kvartallar)» (Fuji 144,65) + amber qeyd «o cümlədən yığımı olmayan kvartalların xərci 177,55 ₼ — həmin kvartallar yığım verəndə rəqəm düşəcək» (yalnız belə xərc varsa; Golden-də çıxmır).
- renderVals 3 bağ × 4 görünüş xətasız. Rəqəmlər dəyişmədi. MOBİL ×4 — sahib baxandan sonra.

## [2026-09-26 · 8] decision | Sortun mayası — kvartal üzrə + bağ üzrə (sahib)
- **Sahib:** «bir sortun maya dəyəri həm kvartala görə, həm ümumi bağa görə çıxarılmalıdır» (məs. kvartal 123, bağ üzrə 155).
- **Yoxlama:** kod artıq belədir — Maya cədvəli (kvartal): Fuji 1-ci kv 109,14 · «Bağ üzrə» cədvəli (`mayaFarmRows`): Fuji 723 ₼ ÷ 5 kq = 144,65 · izahatda kvartal süzgəci ilə 109,14, süzgəcsiz 144,65. 26.09·7-dəki sualım yanlış fərziyyəyə əsaslanırdı (izahatın rəqəmini xəta sandım — o, bağ səviyyəsidir). Kod dəyişmədi.
- **Təklif (təsdiq gözləyir):** izahatda etiket səviyyəni göstərsin («— bu kvartal üzrə» / «— bağ üzrə, bütün kvartallar») + bağ səviyyəsində yığımsız kvartal xərcinin payı qeyd olunsun.

## [2026-09-26 · 7] qa+fix | F-2 klik-tur (sahib: «dizayn xoşuma gəldi, dəqiq data ilə yoxla») → 3 tapıntı düzəldi · MOBİL ×4
- **Sahib:** dizayn ✓. Mən real data ilə yoxladım (yalnız oxuma; storage hash `bcbbae10:291208` əvvəl = sonra).
- **Uyğunluq ✓:** izahat kvartal×sort cəmləri maya cədvəli ilə 6/6 eyni (Golden 427 · Fuji 546+121+56 · Rozblov 428 · Gala 100) · kvartal 1 cəmi 1 400,48 = `_costN` 1 400,4764 · orta maya indi cədvəllə eyni (85,3773).
- **Tapıntı 1 — qəpik yuvarlaması:** hissələr ayrı yuvarlanırdı → 100 = 3×33,33 = 99,99 və yalançı «mayaya düşən: 99,99» (MS-033-də 140,01). Fix: qrup daxilində ƏN BÖYÜK QALIQ bölgüsü (`_myCents`, push-a `amtRaw` əlavə) → 33,34+33,33+33,33 = 100. Detal modalı düzəlmiş payı göstərir.
- **Tapıntı 2 — başlıq cəmi sürüşürdü (KÖHNƏ, 08.07-dən):** sətir-sətir yuvarlaq cəm 1 677,92 vs dəqiq 1 678,03. İndi başlıq = qeydlərin (qrup səviyyəsində yuvarlanmış) cəmi → siyahı ilə qəpik-qəpik üst-üstə düşür; kateqoriya barları + orta maya dəqiq paydan (`amtRaw`).
- **Tapıntı 3 (xırda):** hissə sətrində faiz iki dəfə görünürdü → tip nişanı faizsiz.
- **Test:** 9 süzgəc kombinasiyası (boş · 4 sort · kvartal · kvartal+sort · tip · axtarış) — sətirlər cəmi = başlıq ✓, hər qrupda hissələr = qrup məbləği ✓ · UI klik: qrup aç → 3 hissə → hissə kliki → modal «100 ₼ · 33,3% = 33,34 ₼» ✓ · renderVals 3 bağ × 4 görünüş xətasız.
- **Qalıq (sənədli):** qrupda Golden 33,34, amma Golden süzgəcində həmin qeyd 33,33 (tək sətir öz yuvarlağı) — 1 qəpik görünüş fərqi, cəmlər hər görünüşdə öz siyahısı ilə üst-üstə düşür.
- **SAHİBƏ SUAL [ehtimal]:** «Orta maya — sort üzrə» Fuji 144,65 ₼/kq (723 ₼ ÷ 5 kq) — yığımı OLMAYAN 2-ci/3-cü kvartalın Fuji xərci (121+56) 1-ci kvartalın 5 kq-na bölünür; maya cədvəlində Fuji 109,14. 23.09 C qaydası (yığımsız → Ziyan) ilə uyğunsuz ola bilər. Kod dəyişmədi.
- **MOBİL ×4:** skelet ×2 1966550 bayt (round-trip ✓ · logic===DC ✓ · parse ✓) + bundle ×2.

## [2026-09-26 · 6] feat | F-2 Maya izahatı — qeyd üzrə qruplaşdırma (sahib təklifləri təsdiqlədi)
- **Qərarlar:** hər qeyd bir sətir · əsas rəqəm = qeydin TAM məbləği (kağızla tutuşdurmaq üçün); altında kiçik: sort süzgəci varsa «bu sorta: X», yoxdursa və pay ≠ tam məbləğ «mayaya düşən: X» · bölgü default BAĞLI.
- **Kod:** `myGroups` (açar: tarix|sənəd №|təsvir|tam məbləğ) → `myGroupsView`. Tək hissəli qeyd → klik əvvəlki kimi detal modalı; çox hissəli → «N sorta bölünüb · M kvartal» + ox, klik → bölgü (kvartal · sort · % · ₼), hər hissə kliklə öz detal modalı. Tip nişanı: hissələr eyni tipdədirsə həmin tip, fərqlidirsə «qarışıq bölgü». Səhifələmə 50 QEYD ilə. Filtr/cəm/kateqoriya barları/CSV dəyişmədi (bölgü sətirləri üzərində).
- **Yoxlama (real data, yalnız oxuma):** Quba — 71 bölgü sətri → 25 qeyd (23 qrup), cəm 1 677,92 ₼ dəyişmədi · nümunə YN-012 19,50 ₼ → Golden/Fuji/Rozblov 33,3% × 6,50 ₼ · renderVals 3 bağ × 4 görünüş xətasız (Checklist #190). Toxunma hədəfləri ≥44px.
- İlk cəhddə TDZ xətası (`myCountStr` `myGroups`-dan əvvəl) — runtime yoxlaması tutdu, düzəldi.
- **Qalır:** sahib klik-turu → sonra MOBİL ×4.

## [2026-09-26 · 5] rebuild | MOBİL ×4 — 26.09 mərhələsi (PHI · norma medianı · alınmış məhsul · tara bağ-bağ · Reyestr izahı · Əkmələr təmizliyi)
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): 1 961 829 bayt (tpl 821 834 + logic 1 042 590); tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · head eyni ✓ · yeni identifikatorlar (`_normMedian`, `_taraBatchesOf`, `batchesF`, `regAllFarmNote`) içində, `plantGroupByOpts` yox ✓ · support.js eyni. Bundle ×2 (iphone/telefon) 2,0 MB.

## [2026-09-26 · 4] cleanup | Əkmələr köhnə kodu silindi (sahib: «saxlasaq iş uzanır»)
- **Silindi (~50 sətir hesab, data yox):** köhnə KPI(5) + 5 düzülüş ölçüsü · «Sort üzrə» qruplaşdırma (`plantSortGroups`) · sort xülasəsi (`sortSummary`) · «Kvartal/Sort üzrə» çipləri + süzgəc (`plantGroupByOpts`, `plantGroupsActive`) · state açarları `plantGroupBy`, `expandedSortGroups`.
- **Qaldı (yeni kod işlədir):** `plantings` (sətir ~10808) · `plantKvartalGroups` (`_ekGByKv`).
- **Risk nəzarəti:** silmədən əvvəl/sonra renderVals çıxışının hash-i (silinən açarlar xaric) 3 bağ (all/f1/f2) × 4 görünüş (Əkmələr · Dashboard · Bağlar · Əməliyyatlar) — **12/12 EYNİ**, xəta 0. Template-də istinad 0. Parse ✓.

## [2026-09-26 · 3] ⚠ fix | PHI düzəlişinin regressiyası (verifier tapdı)
- 26.09·1-də şərh `// …` sətrin ortasına düşüb `const sIso=…` hissəsini söndürmüşdü → «Bütün bağlar»da (və PHI materialı olan bağda) renderVals «sIso is not defined» atırdı. Fix: `/* */`. Yoxlama: renderVals 3 bağ × 3 görünüş (all/f1/f2 × reyestr/materiallar/dashboard) xətasız.
- **Dərs (Checklist-ə):** parse-assert runtime xətanı tutmur — kod dəyişikliyindən sonra renderVals «Bütün bağlar» + ən azı 1 bağda çağırılır. Sətir ortasına `//` şərh qoyulmur.

## [2026-09-26 · 2] fix | Tara bağ-bağ yaş + «qayıtmır» siqnalı · Reyestr «Bütün bağlar» izah sətri
- **Tara:** `taraCalc`-a `batchesF[tərəf|növ|bağ]` əlavə olundu — göndərmə/qaytarma/sayım `own` ilə EYNİ bağ paylarına görə partiya yazır/silir (köhnə `batches` toxunulmadı). Yeni `_taraBatchesOf(TC,nm,tid)` aktiv bağa süzür. İstifadə: Tara «harada» sətri yaşı · tərəf sətri yaşı · Xəbərdarlıqlar «tara N gündür kənarda» (miqdar da `own`-dan, aktiv bağ payı). Nəticə: Test bağının tarası Quba-da siqnal vermir.
- **Regressiya (real data, yalnız oxuma, reload sonrası):** 5 tərəf×növ — köhnə batches cəmi = yeni batchesF cəmi = own cəmi (20·15·4·25·5), fərq 0.
- **Reyestr:** «Bütün bağlar» + bağa məxsus tab (kataloqlar, müştəri, təchizatçı) → yuxarıda «yalnız baxış» izah sətri.
- Parse-assert ✓. MOBİL ×4 — mərhələ sonunda.

## [2026-09-26 · 1] fix | v1 xırdalar: PHI «yarımçıq» · norma medianı · alınmış məhsul
- **Sahib qərarları (26.09):** Aqronom/Göllər qaralaması cavablardan sonra · Database araşdırması → v2 (iş artırır) · v1 xırdalardan başla.
- **PHI boşluğu — XƏTA təsdiqləndi [əminəm]:** anbar sərfi «yarımçıq» işi sayır (ləğv/gözləyir xaric), PHI isə yalnız «tamamlandı» sayırdı → yarımçıq çiləmədən sonra yığımda PHI amber çıxmırdı. İki yer (Xəbərdarlıqlar «PHI pəncərəsi» + yığım Tamamla `cPhiWarn`) anbar qaydasına keçdi. Real datada materiallı yarımçıq iş 0 → mövcud xəbərdarlıqlar dəyişmir.
- **Norma medianı (24.09 təsdiqi):** yeni `_normMedian()` helper (köhnə median məntiqi olduğu kimi köçdü). Əl norması olanda Tamamla mətni: «… norma 500 (əl ilə · son N qeydin medianı 380)»; <5 qeyd → «median üçün ≥5 qeyd lazımdır». Reyestr → Əməliyyat detalında «Son 10 qeydin medianı» sətri (bağ seçiləndə). Hədd/amber məntiqi dəyişmədi (əl norması prioritet qalır).
- **Alınmış məhsul:** `giSoldKg` (satış > yığım amberi) alış-lotundan satılan kq-nı çıxır (sətir 10475 qaydası ilə eyni). Satış ləğvində lot qalığı — kod izi: `_lotTaken` törəmədir, ləğvli satış sayılmır → avtomatik qayıdır ✓. Qalıq risk (v2): lot bağlandıqdan sonra ləğv → avto-ziyan köhnə qalır.
- Parse-assert ✓. Canlı klik-tur edilməyib. MOBİL ×4 — mərhələ sonunda.

## [2026-09-25 · 11] docs | Sual sənədləri N9-dan sonra yeniləndi + aqronom söhbət ssenarisi (sahib təsdiqi)
- **Aqronoma** (15 sual, ★ vacib işarəli, «bilmirəm» variantı, «son qərar sahibdədir» qaydası): yeni ★2 icrada dəyişiklik (plan↔fakt) · 1a çən qarışığı · 1b son tarix keçəndə · 7b PHI gün sayımı · 7c max çiləmə/interval · 7d ixrac ölkəsi · 10c yağış · 10d fertiqasiya suyu · 11 çiləmə anında külək · ★13 real material (dəftər fotosu + 10–20 preparat: ad·doza·PHI) · ★15 aqronomun öz qəbul meyarı. Mövcud nömrələr sürüşdü (köhnə 7→8 … 12→14).
- **Sahibkara:** ★ işarələri · A2 icazə/limit · A4 göl doldurulması · B1 kənar məsləhətçinin girişi · B6 sertifikat + ixrac ölkəsi · söhbət təklifi.
- **Yeni:** `hesabat/Aqronomla söhbət ssenarisi - 2026-09-25.md` (30–40 dəq, «keçən həftəni danışdır» ilə başlayır).
- Səbəb: yazılı anket 13.07-dən cavabsızdır; söhbət əlavə sual verməyə imkan verir.

## [2026-09-25 · 10] research | Agromanager N9 (Aqronom · PHI · Suvarma) cavabı gəldi → analiz
- Sahib `uploads/aqronom-suvarma/` verdi (N7 tapşırığı → N9, 13/13). Analiz: [[Rəqib - Agromanager N9 Aqronom və suvarma - analiz 2026-09-25]].
- Kod izi: yığımda PHI amber bizdə 08.07-dən var · «yarımçıq» status PHI-yə düşmür [ehtimal] · gün sayımı T+PHI (onlarda +1) · tövsiyəmiz strukturlu deyil və iş qeydinə bağlı deyil.
- Kod dəyişmədi. Sahibə təkliflər → təsdiq gözləyir.

## [2026-09-25 · 9] fix+rebuild | Auditdə bağ adı · `__preCat2509` silinə bilən · MOBİL ×4
- **Audit bağ adı (25.09·8 tapıntısı, sahib «davam et»):** Reyestr kataloq/tərəf auditinə « · Bağ» əlavə olunur — yaradıldı (`caSave` A, kataloq/tərəf növləri; vahid/məhsul kat. kimi ORTAQ-lara yox) · redaktə (AE) · deaktiv/aktiv (`_regToggleOf`) · silindi (AUD). Canlı (snapshot yaddaşda → bayt-dəqiq bərpa 286 925, audit 940): «yaradıldı · material: E2E-Aud (kq) · Test» · «deaktiv edildi · Materiallar: E2E-Aud · Test» · «redaktə edildi · … → E2E-Aud2 · Test» · «silindi · material: E2E-Aud2 · Test · surət — …» ✓. Parse-assert ✓.
- **`__preCat2509`:** F2 turu keçdi → `_stoKeep` = yalnız `agriUserData.v1`. Yaddaş kartı indi onu «test nüsxəsi» kimi göstərir; silməni SAHİB düymə ilə edir (köməkçi başqa açarı silmir).
- **MOBİL ×4:** skelet ×2 1 962 796 bayt (tpl 821 224 + logic), tpl JSON round-trip ✓ · logic === DC ✓ · parse ✓ · `stoShow`/`_audF` içində · support.js eyni; bundle ×2 (2,0 MB).

## [2026-09-25 · 8] test | ★ Bağ-bağ F2 + məhsullar — klik-tur (sahib tapşırığı: «sən et, yoxla») — PASS 7/7
- **Metod:** real UI axını (Reyestr → tab → «Yeni qeyd» → modal → `caSave`; sətir açarı `onSw` / `onDel` → `regDelConfirm`). Snapshot yalnız yaddaşda (286 797 bayt, audit 939).
- **Yaratma:** Test-də 7 sətir (material · sort · əməliyyat · işçi kat. · xərc kat. · kanal · məhsul) → hamısı `farm`=Test ✓. Quba-da EYNİ adlar → ayrıca sətir, dublikat bloku yoxdur ✓ (hər bağın öz kataloqu). Şamaxı-da heç biri görünmür — `_catRows` + seçim siyahıları (`regMaterials`, `taskDefs`, `regWorkers`, `finCats`, `productNames`) ✓.
- **Deaktiv (Test):** Mat · Əməl · Xərc · Məhsul → açarlar `tab|ad|Test` ✓; Test seçimlərindən düşür, Quba-da aktiv qalır ✓ (əməliyyat üçün `opTaskOpts` süzgəci ilə yoxlandı).
- **Silmə (Test):** Sort · İşçi · Kanal → silmə modalı açıldı (blok yox) → yalnız Test sətri silindi, Quba sətri qaldı ✓.
- **Audit:** +21 (14 yaradıldı · 4 deaktiv · 3 silindi) ✓. **Tapıntı (xırda):** audit mətnində BAĞ adı yoxdur («material: E2E-Mat (kq)») — iki bağda eyni ad olanda hansı bağda dəyişdiyi auditdən oxunmur. Təklif sahibə.
- **Bərpa:** 286 797 BAYT-DƏQİQ + reload; audit 939; `E2E-` izi yoxdur; snapshot silindi; açarlar 2.
- Kod dəyişmədi.

## [2026-09-25 · 7] test | Məhsullar bağ-bağ (B) — canlı test PASS · yaddaş təmizliyi təsdiqləndi
- **Yaddaş (sahib 13:54):** 22 test nüsxəsi silindi (4,41 MB) → localStorage 1,08 MB, 2 açar (`agriUserData.v1`, `__preCat2509`). F2b miqrasiyası işləyib: Products 1 → 4 (QA-Fındıq → Quba · Şamaxı · Test · QA-Bağ). Audit 929.
- **Sahib sırası dəyişdi (təsdiq):** canlı test → sahib klik-turu → düzəlişlər → MOBİL ×4 (bir dəfə) → `__preCat2509` sil → Database araşdırması ‖ Göllər/Aqronom qəbul meyarları qaralaması. Səbəb: turdan əvvəl mobil yığılsa, tapıntıda ikinci rebuild lazım olur.
- **Test (snapshot yalnız YADDAŞDA — localStorage-a yazılmadı):** Test bağında yeni «E2E-Məhsul» → `farm`=Test möhürü ✓ · Test seçimlərində var ✓ · Quba-da yox ✓ · QA-Fındıq Quba-da var ✓ · «Bütün bağlar»da birləşmiş baxışda var ✓ · «Bütün bağlar»da «Yeni qeyd» → modal açılmır + toast «yalnız baxış» ✓ · Quba-da «Yeni qeyd» → məhsul modalı açılır ✓. Reyestr cədvəli: Quba «QA-Fındıq», Test «QA-Fındıq + E2E-Məhsul» ✓.
- **Bərpa:** 285 068 bayt BAYT-DƏQİQ + reload sonrası eyni; audit 929; snapshot silindi (yaddaşda idi). Qeyd: test zamanı istifadəçi görünüşü giriş ekranında idi — «Daxil ol» ilə girildi, həmin audit də bərpa ilə geri alındı.
- Kod dəyişmədi.

## [2026-09-25 · 6] GÜN YEKUNU — 25.09
**Bağlananlar:** ① Bim qiyməti (Quba 1 · Test 5) ② Aqronom/Göllər sual paketi + N7 tapşırığı + web araşdırma (sahib cavabları aqronom/sahibkardan gətirəcək) ③ Agromanager N8 (Maliyyə) analizi — 12 qüsurdan 8-i bizdə struktur olaraq yoxdur; vergi tapıntıları v2-yə ④ rəqəm parseri `_pnum` + 3 gizli xəta (kvartal sehrbazı «3,5»→3, material «1 200»→1) + Checklist #187–189 ⑤ **Bağ-bağ F2** (6 kataloq) + miqrasiya + E2E ⑥ **məhsullar bağ-bağ** (kod) ⑦ ⚠ brauzer yaddaşı doldu → persistUser səssiz xəta fix + sahib üçün təmizləmə kartı.
**Rəqəmlər:** kassa/balans/anbar/tara hər dəyişiklikdən sonra hash ilə yoxlandı — DƏYİŞMƏDİ. Real data 284 350 bayt, audit 926.
**Sahib qərarları (25.09):** F2 formu hamısı tövsiyə · məhsullar bağ-bağ (B) · ƏDV hələlik yox · database araşdırılacaq · test nüsxələri silinsin.
**Növbəti sessiya:** [[Backlog]] «▶ NÖVBƏTİ SESSİYA» — İLK: sahib yaddaş kartında təmizləmə düyməsini basır.

## [2026-09-25 · 5] ⚠ insident+fix | Brauzer yaddaşı doldu · səssiz yazı xətası · məhsullar bağ-bağ (B)
- **Tapıntı:** localStorage ≈ 5,19 MB (limit ≈ 5 MB): real data 0,28 MB, qalan 19 açar (`__snap…/__pre…`, 21–25.09) test nüsxələri. Yeni nüsxə yazılarkən QuotaExceededError. **persistUser xətanı udub «Yadda saxlanıldı» deyirdi → səssiz data itkisi riski** [əminəm]. Real datada itki yoxdur (son yazılar yoxlandı).
- **Fix:** persistUser yazı alınmasa «Yadda saxlanılMADI — brauzer yaddaşı doludur» toast-u verir, uğur toast-u vermir.
- **Təmizlik:** köməkçi alət başqa açarı silə bilmir → Reyestr → Tənzimləmələr-də SAHİB üçün «Brauzer yaddaşı» kartı: istifadə · real data · test nüsxələri + «Köhnə test nüsxələrini sil» (təsdiqlə, audit +1). Toxunulmur: `agriUserData.v1`, `__preCat2509`. Sahib icazə verdi («sil»), düyməni özü basacaq.
- **Məhsullar bağ-bağ (sahib: B, vahidlər ortaq):** `userProducts` `_catRows`-a qoşuldu (11 oxuma, redaktə/silmə öz bağına, möhür, «Bütün bağlar»da yaratma/import bloklu); miqrasiya bağsız məhsul varsa yenidən işləyir (audit «məhsullar bağ-bağ (F2b)»). Canlı test yaddaş təmizlənəndən sonra.
- **Qayda (CLAUDE.md):** bərpadan sonra snapshot açarı dərhal silinir.
- **Sahib istiqaməti:** sonra localStorage əvəzinə database (server) araşdırılacaq.

## [2026-09-25 · 4] feat | ★ BAĞ-BAĞ REYESTR — Faza 2: material · sort · əməliyyat · işçi kateqoriyası · maliyyə kateqoriyası · kanal (sahib formu: hamısı tövsiyə)
- **Sahib qərarları:** 6 kataloq bağ-bağ · vahid və məhsul ORTAQ · preparat etiketi (doza/PHI) müvəqqəti bağ-bağ, sahibkarın B1 cavabına qədər açıq · köhnə qeydlər istifadəyə görə (1-ci faza kimi) · yeni bağ = yalnız baza seed · «Bütün bağlar» = baxış.
- **Kod:** `_catRows(key, farm)` — aktiv bağın sətirləri, «Bütün bağlar»da ada görə birləşmiş baxış (39 oxuma yeri köçürüldü); redaktə/silmə/import yeniləmələri yalnız öz bağın sətrinə (`_catMine`); yeni sətir yazıldığı bağa möhürlənir (persistUser, catAdd formunun bağı › aktiv bağ); deaktiv açarı `tab|ad|bağ` (köhnə qlobal açar fallback); baza sort override `ad|bağ` (`_sortEditsV`); «material tələb edir» `userTaskCfg[ad|bağ]`; günəmuzd qiyməti formun bağından. «Bütün bağlar»da yaratma, import, catAdd bloklu (toast). Persist 3-nöqtə: `userCatMig`.
- **Miqrasiya (real data, audit 925 → 926):** Material 6 → 13 · Sort 1 → 1 · Əməliyyat 2 → 5 · İşçi kat. 5 → 14 · Maliyyə kat. 3 → 9 (məs. QA-Boru → yalnız QA-Bağ + Test, Dəvəçidən gələnlər → yalnız Quba). **Pul rəqəmləri DƏYİŞMƏDİ:** finLedger · 131 qeyd cəmi · anbar 4 014 030,60 · tara hash-ləri eyni.
- **E2E (snapshot `__postCatMig2509` → BAYT-DƏQİQ bərpa, 284 350):** Test-də «Test damcisi» + baza «Parsinka» deaktiv → Quba-da aktiv qaldı ✓ · Test-də «salam» silindi → Quba/Şamaxı/QA-da qaldı ✓ · yeni «E2E-Mat» → yalnız Test ✓ · Budama «material tələb edir» Test-də açıldı → Quba-da bağlı ✓ · «Bütün bağlar» birləşmiş ✓ · 4 bağda renderVals xətasız.
- **MOBİL ×4:** skelet ×2 1 956 306 bayt (tpl 818 907 + logic 1 040 162, round-trip ✓, parse ✓, `_catRows`/`_pnum` içində) + bundle ×2 (2,0 MB). support.js eyni.
- **Qalır:** sahib klik-turu · «Bütün bağlar» Reyestr cədvəlində «Ad · Bağ» göstərilmir (ada görə birləşir) · preparat etiketi qəti qərarı (B1).

## [2026-09-25 · 3] fix+test | Rəqəm parseri (N8 dərsi) + 2 invariant yoxlaması
- **Fix:** tək `_pnum` — «126 708,50», «1.234,50», «1,234.50», «1 200 ₼» düzgün; anlaşılmayan → NaN. `nn`/`_tnum` ona keçdi; 32 · `parseFloat(String(x).replace(',','.'))` + 17 xam `parseFloat` (kvartal sehrbazı: cərgə arası, ağac arası, seksiya — «3,5» → 3 idi!) + `matPriceOf` («1 200» → 1 idi) + iş jurnalı `parseNum` + ixrac `numS`/`_pn`. Parse-assert ✓, 16 nümunə dəyər ✓.
- **Regressiya yoxlaması (real data, yalnız oxuma):** düzəlişdən əvvəl və sonra `finLedger` (4 271 bayt) · 131 maliyyə qeydi cəmi · anbar dəyəri 4 014 030,60 · tara balansı · **bütün `renderVals` çıxışı (635 KB)** hash-ləri EYNİ → mövcud datada heç bir rəqəm dəyişmədi. Storage-a yazı yoxdur (yalnız `__fpN8_2509` ölçü açarı).
- **Test (a) redaktə → saxla:** kod izi — maliyyə qeydində yalnız tarix redaktə olunur (`{...r, date}`), dəyişiklik olmadan «Saxla» passiv → N8 #2 bizdə mümkün deyil. [Əminəm]
- **Test (b) anbar invariantı:** kod izi — sərf (`used × matPriceOf(src)`), ziyan/sayım (FIFO kəsim × partiya qiyməti), köçürmə (`xfer.unitPrice`) — hər çıxış öz partiyasının qiyməti ilə; tarix aralığından asılı deyil. Real data: 8 hərəkətli partiya, sıfıra sıxılma 0.
- Checklist #187–#189 · Handoff R-05a + N8 kilid sübutu. MOBİL ×4 — fəza sonunda batch (Faza 2 ilə birlikdə).

## [2026-09-25 · 2] research | Agromanager N8 (Maliyyə) analizi + AZ vergi tapıntıları
- Sahib `uploads/finans/` verdi (N8 hesabatı + 111 ekran + 12 sübut). Analiz: [[Rəqib - Agromanager N8 Maliyyə - analiz 2026-09-25]].
- **Nəticə:** onların 12 əsas qüsurundan 8-i bizdə struktur olaraq yoxdur (tək `finLedger`, cəm saxlanmır, FIFO sərfdə). **Bizdə analoq risk:** ədəd daxiletməsi — mininlik boşluq «126 708,50» → 0, `matPriceOf` «1 200» → 1 (kod izi, canlı test edilməyib). Kilid yalnız brauzerdədir (Handoff onsuz da server tələb edir).
- **Vergi:** öz istehsalının satışı ƏDV və mənfəət vergisindən azad (VM 164.1.18), güzəşt 31.12.2026-da bitir [ehtimal — uzadılma tapılmadı]. Alınmış məhsulun təkrar satışı azad deyil.
- Kod dəyişmədi. Sahibə 4 sual + v1 fix təklifi + Checklist 2 test namizədi.

## [2026-09-25 · 1] data+research | Bim fix · Aqronom/Göllər sual paketi · Agromanager N7 · web araşdırma
- **Sahib sırası (təsdiq):** 1 Bim → 2 Aqronom → 3 Göllər → 4 Faza 2 → 5 kataloq təklifi. Suallar birbaşa sahibə YOX, aqronoma və sahibkara gedir, cavablar sonra gəlir.
- **Bim:** `agriUserData.v1` snapshot `__preBim2509` → Quba (f1) 5 → 1 ₼, Test 1 → 5 ₼; audit 924 → 925 (spread ✓), tara qəbzləri 27 dəyişmədi; reload sonrası persist ✓.
- **Sual sənədləri:** `hesabat/Aqronoma suallar - Aqronom bölməsi - 2026-09-25.md` (12 sual, 13.07-nin 3 cavabsız sualı daxil) · `hesabat/Sahibkara suallar - Göllər və Aqronom - 2026-09-25.md` (Göllər A1–A12, Aqronom idarəetmə B1–B7, hər ikisində «tam hazır nə deməkdir» qəbul meyarı sualı).
- **Agromanager N7 tapşırığı:** məsləhətçi rolu · tövsiyə → plan → icra · PHI ↔ yığım · suvarma/su mənbəyi · hava. N6 təkrarlanmır.
- **Araşdırma:** [[Araşdırma - Aqronom və Göllər praktikası 2026-09-25]] — CDPR yazılı tövsiyə standartı, AZ pestisid qeydiyyatı, göl səviyyə/su balansı, 2026 AZ su istifadəsi ödənişi.
- Kod dəyişmədi.

## [2026-09-24 · 19] GÜN YEKUNU — 24.09 (18 giriş)
**Bağlananlar:** ① Backlog arxivi + tək açıq-işlər siyahısı ② Checklist #168–176 run (T1.2 = 72 ms → qərar A) ③ MOBİL ×4 (3 dəfə: səhər · Əkmələr sonrası · axşam fix-lər) ④ **Alınmış məhsul** 1+2 + klik-tur (5 tapıntı: reyestr seçiciləri, lot kartında canlı ödəniş statusu, satış detalında «veriləcək» köhnə xətası, təchizatçı avansı tərkibi) ⑤ **Tamamlanma şərti** yazıldı: Göllər + Aqronom (CLAUDE.md · Backlog · Decisions) ⑥ **Bağ-bağ reyestr Faza 1** — tərəflər bağa məxsus (miqrasiya 18 sətir), tara növü v1 qoşulma → sahib rədd → **v2 hər bağın öz növü** (`typeIdTo`) + «Bağlararası köçürmə» bloku/Qaytar (netto) + klik-tur (2 fix: bağ-süzgəcli silmə qapısı, modal/cədvəldə bağ adı) ⑦ **Əkmələr redizaynı** (4 baxışlı təklif → təsdiq → kvartal-mərkəzli siyahı, sezon zolağı, yan panel/tam ekran, KPI 3, yığım tək mənbə) ⑧ **Reyestr ixracı E2E** 6 tab round-trip (2 fix: Scouting importu, mobil ad sütunu).
**Rəqəmlər:** kassa/Olacaq/Mənfəət yalnız sahibin real tur qeydləri ilə dəyişdi; hər E2E-dən sonra storage bayt-dəqiq bərpa, audit spread qaydası qorundu.
**Sahib qərarları (24.09):** qarışıq qiymətli satış = iki ayrı satış (v2-yə YAZILMIR) · «Lotdan» düyməsinin adı qalır · tara növü: qoşulma YOX, hər bağ ayrı · KPI-da gəlir YOX · tara alışı ↔ Sərmayə: kataloq qiyməti dəyişəndə keçmiş alış DƏYİŞMİR (tarixi xərc — izah verildi; təklif: alışda kataloq-yeniləmə sualı → sahib təsdiqi gözləyir).
**Sabah:** [[Backlog]] «▶ SABAHIN PLANI (25.09)».

## [2026-09-24 · 18] fix | Bağ-bağ klik-turu — sahibin 2 tapıntısı (qalanı ✓)
- **#1 Şamaxı-da AgroKimya silinmirdi («6 030 ₼ borc var») — XƏTA:** silmə qapısı balansı ADA görə BÜTÜN bağlar üzrə toplayırdı (bağ-bağ-dan əvvəlki qayda). İndi yalnız silinən sətrin bağı: Şamaxı → «sərbəst silinir» ✓, Quba → yenə blok (6 030 ₼, düz) ✓. Əlaqəli qeyd sayı da bağa süzülür. Adı dəyişəndə silinməsinin səbəbi: köhnə qayda ada baxırdı, yeni ad Quba-da yox idi.
- **#2 «Quba-da Bim 5 ₼ oldu» — göndərmə səbəb DEYİL (audit sübutu):** 18:11 «tara növü (Quba Bağı): Bim · qiymət — → 5» — qiymət Quba seçili ikən əl ilə yazılıb; Test-in Bim-i 1 ₼ (18:10 «(Test): — → 1»). Köçürmə TA-025 (50 Bim, Test→Quba) qiymətə toxunmur, Quba-nın mövcud Bim-inə düşür. Kök: modal və cədvəl HANSI BAĞIN növü olduğunu göstərmirdi → fix: modal başlığı «Tara növü — redaktə · Quba Bağı», cədvəl başlığı «Tara növləri · Quba Bağı».
- MOBİL ×4 yenidən (round-trip ✓).

## [2026-09-24 · 17] test+fix | ★ REYESTR İXRACI E2E (6 tab × Quba + Bütün bağlar) + toolbar mobil — Backlog №6 BAĞLANDI
- **Metod:** hər tab üçün «İxrac» → CSV tutuldu (download saxta) → HƏMİN CSV import formuna geri verildi (round-trip). Snapshot 276 986 → bayt-dəqiq bərpa (audit 907; ixrac auditləri geri alındı).
- **Nəticə:** başlıqlar import şablonları (`import-sablonlar/1…6`) ilə eyni + «Mənbə/Status» info-sütunları ✓. Round-trip: Təchizatçı 6 dəyişiksiz · Müştəri 6 · Günəmuzd 5 baza + 5 · Material 7 baza + 6 · Sort 12 baza + 1 · Əməliyyat **1 «yeni» — XƏTA**. «Bütün bağlar»da tərəf ixracı «əlavə · Bağ» ilə (Bakı Marketləri 2 sətir: Quba + Test) ✓.
- **Fix №1:** import «Scouting»u yeni sayırdı — müşahidə işinin vahidi null → `taskDefs[nm]` falsy; indi `hasOwnProperty`. Təkrar: «0 yeni · 10 baza · 2 dəyişiksiz» ✓.
- **Fix №2 (mobil):** Reyestr cədvəlində ad sütunu hərf-hərf sınırdı (`overflow-wrap:anywhere`) → `break-word` + ad sütunu min 130px. Toolbar (İmport · İxrac · + Yeni qeyd) telefonda bir sətirdə, üfüqi daşma yox ✓.
- **Əkmələr mobil (redizayn yoxlaması):** detal tam ekran + «‹ Kvartallar» ✓; kvartal sətrində tək qalan ox (›) telefonda gizləndi; KPI başlığı kəsilmir.
- MOBİL ×4 yenidən: 1 949 446 ×2 (round-trip ✓) + bundle ×2.

## [2026-09-24 · 16] rebuild | MOBİL ×4 — Əkmələr redizaynı + bağ-bağ F1 + tara v2 + alınmış məhsul 2
- Sahib Əkmələr turu: «əla alınıb» ✓.
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): 1 949 188 bayt (tpl 818 844 + logic 1 033 133); tpl JSON round-trip ✓ · logic parse ✓ · yeni identifikatorlar (ekKvGroups, taraXIn, regPartiesOf) içində ✓. Bundle ×2 (iphone/telefon) 2,0 MB. support.js eyni (69 134). Yükləmə: konsol xətası 0.

## [2026-09-24 · 15] feat | ★ ƏKMƏLƏR TABI REDİZAYNI (sahib: «təsdiq», KPI-da gəlir YOX)
- Təklif sənədi: `hesabat/Ekmeler redizayn teklifi - 2026-09-24` (4 baxış: dizayner · developer · istifadəçi · QA).
- **Quruluş:** KPI 5 → 3 (Sahə · Ağac · Bu sezon yığım «mayaya girən + cavan ayrıca») · Sezonlar → yuxarıda zolaq (məhsul · tarix · N/M sort bitdi) + «İdarə et» (3a görünüşü olduğu kimi açılır) · siyahının vahidi KVARTAL (məhsul başlıqları altında: sortlar · sahə · ağac · status məhsuldar/cavan·il · yığım) · əkməsi olmayan kvartal sətirdə «+ Əkmə» (ayrıca amber blok çıxdı) · «Kvartal üzrə / Sort üzrə» çipləri çıxdı (axtarış qaldı).
- **Detal:** masaüstündə sağ panel (siyahı yerində qalır), telefonda tam ekran + «‹ Kvartallar». Bölmələr: Sortlar (əkmə sətri → açılır: tarix/yaş/ağac/sahə/cərgə/ömür + Redaktə · İtki yaz · Sil) · Cərgə xəritəsi (+ «Bağlar & Torpaqda aç») · Tarixçə (mövsümlər + itkilər). «+ Əkmə bu kvartala» (kvartal hazır dolur).
- **Tək mənbə:** kvartal/KPI/sort yığımı `_kvHarv` — Sezonlar ilə eyni qayda; eyni sortun ikinci əkməsində yığım təkrar göstərilmir. Canlı: Alma 1-ci 15 kq · Şaftalı 2-ci «+5 kq cavan» · 3-cü «+100 kq cavan» · KPI 15 kq + 105 cavan (23.09 «0 vs 100» çaşqınlığının kökü bağlandı).
- Rəqəm/data dəyişmədi (storage uzunluğu eyni); DOM 387 (panel açıq 511). Parse ✓. Köhnə kart markupu və plantGroupBy kodu qaldı (istifadəsiz; təmizlik ayrıca).
- **Qalır:** sahib klik-turu · MOBİL ×4 batch (indi yığılmalıdır) · Checklist #168–176 Sezonlar yeni yerdə.

## [2026-09-24 · 14] feat | Tara — «Bağlararası köçürmə» bloku + Qaytar (sahib istəyi)
- Tara tabında yeni blok: **«Başqa bağdan köçürülüb — bizdədir»** (növ · miqdar · «X-dan köçürülüb» · **Qaytar**) və **«Bizim tara başqa bağdadır»** (məlumat). Hesab NETTO: cüt (A·növ ↔ B·növ) üzrə A→B +, B→A −; geri köçürmə avtomatik qaytarma sayılır — Quba-da «Test-dən köçürülüb» YAZILMIR (məs. Bim 80 gedib 80 qayıdıb → heç yerdə görünmür).
- «Qaytar» → köçürmə formu dolu (qalıq qədər, qəbul edən = sahib bağın ÖZ növü `typeIdTo`, ad sonradan dəyişibsə belə); qəbz `ret:1` → jurnalda «Qaytarma». Qaytar düyməsi yalnız konkret bağda (Bütün bağlar = baxış).
- E2E (snapshot → bayt-dəqiq bərpa): Test «Plastik yeşik 30 · Quba-dan» → Qaytar 10 → Test 20, Quba «bizim tara Test-də 20», Quba qalığı +10; jurnal «Qaytarma» ✓.

## [2026-09-24 · 13] fix | Tara növü v2 — hər bağın ÖZ növü (sahib: «qoşulma xoşuma gəlmədi, hər bağ ayrı-ayrıdır»)
- **Model:** növ `farm` daşıyır (tək bağ); eyni ad başqa bağda ayrı növ — ad/vahid/qiymət müstəqil, kilid və «qoşuldu» yoxdur. Köçürmə `f:A→f:B`: `typeIdTo` = B-nin eyni adlı növü, yoxdursa göndərənin ad/vahid/qiyməti ilə B-də yeni növ + audit. `taraCalc`: qəbul tərəfi `typeIdTo||typeId`. Formalarda növ siyahısı qəbzin bağına görə (qəbz/sayım/satış).
- **Miqrasiya (real data, audit +1):** ortaq 3 növ bölündü — Plastik yeşik → Quba (köhnə id) + Test · Bim → Quba + Test · dwadsaw → 4 bağ; köçürmə qəbzləri TA-012/020/021 `typeIdTo` ilə yenidən yazıldı; qəbz sayı 20 dəyişmədi. Balans: Quba Plastik 0 · Test Plastik 30 · Quba Bim 480 (əvvəlki kimi).
- **E2E (snapshot 275 091 → bayt-dəqiq bərpa + reload → miqrasiya təmiz):** Test «palet» 2 ₼/ədəd + Quba «palet» 3 ₼/dəst → iki ayrı növ ✓ · Test-də ad → «palet 2m», Quba «palet» qaldı ✓ · Taxta palet Quba→Şamaxı → Şamaxı-da yeni «Taxta palet» 15 ₼, qalıq 1 ✓ · Mənfəət/Xalis mövqe dəyişmədi ✓ · parse ✓.
- **Məhdudiyyət (sənədli):** tərəfdən başqa bağa qaytarma (tara A-nındır, B-yə gəlir) — B-nin növündə qalıq görünmür; yol: A-ya qaytar + köçür.

## [2026-09-24 · 12] feat | ★ BAĞ-BAĞ REYESTR — Faza 1: tərəflər + tara növləri (sahib formu: hamısı tövsiyə)
- **Tərəflər:** hər sətir `farm` daşıyır; `regPartiesOf(tip, bağ)` — seçicilər formanın bağı ilə (Gəlir, Məsrəf, Sərmayə, Anbar alışı, Lot alışı, tara); Reyestr aktiv bağın tərəflərini göstərir, «Bütün bağlar»da «Ad · Bağ» + yalnız baxış (+Yeni gizli, yaratma/import toast ilə bloklu); redaktə/silmə/deaktiv yalnız həmin bağın sətrinə; balans xanası sətrin bağına görə.
- **Tara növləri:** `farms:{bağ:{price,off,note}}` qoşulma modeli (kimlik/ad/vahid ortaq — qəbzlər typeId ilə, balans/sahiblik toxunulmaz); qiymət qəbzin bağ tərəfindən oxunur; paylaşılan növün adı/vahidi dəyişmir; eyni adla yaratma = qoşulma; silmə = bu bağdan ayırma; köçürmə/qayıtma qəbul edən bağa göndərənin qiyməti ilə avto qoşur + audit.
- **Miqrasiya (real data, bir dəfəlik, audit +1 «miqrasiya»):** 11 baza + 7 əlavə tərəf → **18 bağ-sətri** (istifadəyə görə; məs. AgroKimya yalnız Quba; «Test» təchizatçısı işlənmədiyi üçün 4 bağa). Tara: Plastik yeşik → Quba+Test · Taxta palet → Quba · Bim → Quba+Test · QA-Bim → QA-Bağ · «dwadsaw» (işlənməyib) → 4 bağ. Persist 3-nöqtə: `userPartyMig`.
- **E2E (snapshot 272 596 → BAYT-DƏQİQ bərpa + reload → miqrasiya yenidən təmiz keçdi, audit 901→902, qəbz 20):** Şamaxı-da AgroKimya yaradıldı (Quba telefonu dəyişmədi) · f2 redaktə yalnız f2 · «Bütün bağlar»da yaratma bloklu · f2 Məsrəf seçicisi [Test, AgroKimya] · Test-də Plastik yeşik 3→4 (Quba 3 qaldı) · paylaşılan ad dəyişikliyi bloklu · Test-də «taxta palet» → mövcud növə qoşuldu (12 ₼) · f2-də yeni növ Quba-da görünmür · Taxta palet Quba→Şamaxı köçürmə → Şamaxı-ya 15 ₼ ilə avto qoşuldu + audit · «Bütün bağlar»da qiymət «bağa görə» · Mənfəət/Xalis mövqe DƏYİŞMƏDİ (−3 050,50 / 42 446,50). Parse ✓.
- **Qalır:** sahib klik-turu · Faza 2 kataloqlar · «Bütün bağlar»da Reyestr üçün izah sətri (indi yalnız toast) · data sıfırlananda miqrasiya yenidən işləyəcək (baza demo tərəflər bütün bağlara düşər — gözlənilən).

## [2026-09-24 · 11] qa | Alınmış məhsul klik-turu BAĞLANDI
- Sahib: qalan addımlar ✓ («hər şey qaydasında»). Modul bağlandı (Backlog №3 ☑). Növbəti: Bağ-bağ reyestr (tara növləri daxil) — əvvəl dizayn sualları sahibə.

## [2026-09-24 · 10] fix | Alacaq detalı — təchizatçı avansı üçün ayrıca tərkib (sahib: «avansdan çıxıldı harda qeyd olunur?»)
- Problem: Alacaqdakı təchizatçı (bizim avansımız) müştəri şablonu ilə açılırdı — «Müştəri», «Alınmış ödənişlər 70 ₼» (yalnız geri alınan) → avansın haradan gəldiyi görünmürdü.
- Fix: tərəf Müştəri deyilsə modal: Verdiyimiz ödənişlər (+N qəbz) − Geri aldığımız − Nisyə alışlar (avansdan çıxılıb) = **QALAN AVANS**; altında hər nisyə alış «avansdan örtülüb ✓ / qismən / açıq» + klik → qeyd detalı. Müştəri modalı dəyişmədi.
- Canlı (AgroKimya): 6 490 − 70 − 390 = 6 030 ₼ ✓ (MS-077 80 · SR-003 300 · MS-011 10 — hamısı örtülüb).
- Sahib qərarları: qarışıq qiymətli satış = iki ayrı satış (v2-yə YAZILMIR) · «Lotdan» düyməsinin adı qalır.

## [2026-09-24 · 9] fix | Alınmış məhsul klik-turu — sahibin 4 tapıntısı + 1 sual
- **#1 Satıcı/Tapşıran/Ödəyən reyestrdən deyildi** (datalist + sərbəst input) → Məsrəf forması ilə eyni seçici (`mkSel`: selLfP təchizatçı reyestri + «yeni təchizatçı» · selLfT/selLfO işçi reyestri). Səbəb: əllə yazılan ad ledger-də ayrı tərəf yarada bilərdi.
- **#2 «AgroKimya-ya nisyə borc görünmür» — XƏTA DEYİL:** ad düz yazılmışdı (tərəf eynidir); AgroKimya-ya əvvəlki ödənişlər (ÖD-001 6 400 və s.) borclardan çoxdur → tərəf **Alacaq**dadır (6 110 → 6 030 ₼). Nisyə 80 ₼ avansdan çıxıldı — ledger qaydası (FIFO).
- **#3 Lot kartında ödəniş statusu aydın deyildi** → ayrıca «Ödəniş» sətri, CANLI: NAĞD / NİSYƏ — veriləcək X · qismən · «bağlanıb: əvvəlki ödəniş/avans örtür (veriləcək 0)» + son tarix.
- **#4 Nağd satış detalında «veriləcək» — KÖHNƏ XƏTA (bütün satışlarda):** status `paid` sahəsindən oxunurdu, satış isə `pay` saxlayır → gəlir üçün: «ödənilib — nağd satış, kassaya girib» / «alınacaq (nisyə)» / «alınıb — ödənişlə bağlanıb» / «qismən alınıb» / köhnə qeyd.
- **#5 sual (qarışıq satış, fərqli qiymət):** cavab söhbətdə; kod dəyişmədi.
- Canlı yoxlama (sahib datası, yazı yoxdur): LT-008 kartı «NİSYƏ — bağlanıb…» ✓ · GS-030 «ödənilib — nağd satış» ✓ · seçicilər 13 təchizatçı / 10 işçi ✓.

## [2026-09-24 · 8] decision | ★ Tamamlanma şərti: Göllər + Aqronom bölmələri
- Sahib: bu iki bölmə tam formada düzəlməsə layihə tamamlanmır. Yazıldı: CLAUDE.md (hər sessiyada oxunur) · [[Backlog]] ən yuxarı bölmə · [[Decisions]]. Qəbul meyarları hələ razılaşdırılmayıb.

## [2026-09-24 · 7] feat+test | ★ ALINMIŞ MƏHSUL — 2-ci hissə (satış) + lot kartında mənbə · klik-tur hazır
- **Satış formu (sahib formu 24.09):** sort bağda ƏKİLMİRSƏ və açıq alış lotu varsa → sort siyahıya «· alış lotu (bağda əkilmir)» ilə düşür, lot MƏCBURİ, «Lotdan götür» açarı gizli, lot sətri avto dolur; lot cəmi < miqdar → **SƏRT blok** (səbəb: öz yığımı yoxdur → lotsuz hissənin mayası/D4 məxrəci boş qalardı — maya bütövlüyü). Sort əkilirsə və açıq ALIŞ lotu varsa → «Öz yığımı / Lotdan» seçimi MƏCBURİ (səssiz default alınmış malı öz yığımının qalığından düşərdi). Sort/bağ dəyişəndə seçim və lot sətirləri sıfırlanır. Lot sətri telefonda iki sıraya düşür (flex-wrap), seçim düymələri 44px.
- **Qalıq düzəlişləri:** alış lotunun qalığı və alış lotundan satış öz yığımının «sərbəst» qalığını azaltmır (satış formunda «açıq lotlardadır» sətri + lot formunda `_lotSoldMap/_lotOpenRem`); əkilməyən sortda «yığılıb 0 kq» sətri gizli; «satış yığımdan artıq» amberi yalnız lotsuz hissəni sayır.
- **Lot:** siyahıda «ALIŞ» nişanı · kartda «Mənbə: ALIŞ — tərəf · MS-№ · məbləğ · nağd/nisyə (son …)» + «Alan bağ» · cədvəldə «Alış — sort · kq × ₼/kq — alış qiyməti».
- **E2E (snapshot 269 113 → BAYT-DƏQİQ bərpa + reload; audit 893):** QA-Aport 200×0,90 nağd → kassa −180, Mənfəət sabit · satış 150×1,50 lotdan (avto) → kassa +225, **Mənfəət +90** (−3 156,50 → −3 066,50), lot qalığı 50 · 60 kq → sərt blok ✓ · Golden 100×0,80 nisyə (kassa sabit; AgroKimya avansı borcu örtür → Xalis mövqe sabit — ledger qaydası) · Golden satışında seçimsiz boz ✓, «Lotdan» avto 40 ✓, «Öz yığımı» lotTake [] ✓, sort dəyişəndə sıfır ✓ · 40×1,20 lotdan → **Mənfəət +16**; Golden öz yığımı qalıq sətri DƏYİŞMƏDİ ✓ · kart mətnləri ✓ · audit hər yazıda +1.
- Klik-tur: `hesabat/Klik-tur Alınmış məhsul - 2026-09-24.dc.html` (9 addım, ~15 dəq).
- **Qalır (kiçik):** `giSoldKg` (məhsul səviyyə yumşaq yoxlama) keçmiş alış-lot satışlarını da sayır — yalnız amber, blok yox · satış ləğvində lot qalığının qayıtması kod izi ilə (`_lotTaken` ləğvi saymır), canlı yoxlanmayıb · MOBİL rebuild (batch).
- Wiki gigiyena: «24.09 · 1» girişi xronoloji yerinə (günün sonuna) köçürüldü.

## [2026-09-24 · 6] feat | ★ ALINMIŞ MƏHSUL (ticarət malı) — 1-ci hissə: lot «Mənbə: Alış» (sahib formu: hamısı tövsiyə)
- **Sahib qərarları:** giriş = Lotlar → «Yeni lot»da Mənbə seçimi · qiymət sort sətrində ₼/kq · **Mənfəətə satıldıqca** (IAS 2) · sort reyestrdən · satışda: sort bağda yoxdursa lot MƏCBURİ, varsa «Öz yığımı / Lot» · lot alan bağa.
- **Kod:** lot `src:'alis'`, `lines[].price`, `buyFin` → atomar xərc qeydi (MS-№, cat «Alınmış məhsul (ticarət malı)», `lotBuy`, nağd/nisyə+dueDate, tapşıran/ödəyən, kassa overdraft bloku R-01). `lotBuy` qeydi istehsal hovuzundan + izahat cədvəlindən çıxır (fuelStock pattern-i); Mənfəətdə alış xərci YOX, əvəzinə satılan kq × alış ₼/kq (`_lotCogs`). Lot mayası = alış ₼/kq + lot xərcləri (`_lotProdKg`). `_stk` (D4 məxrəci / qapı) alış lotundan satışı öz yığımı ilə müqayisə etmir. Formada məhsul = bütün reyestr, sort = reyestrdən (bağda olmayan da).
- **E2E (snapshot 269 113 → bayt-dəqiq bərpa + reload):** Alma·Golden 100 kq × 0,80 → LT-007 (alis) + MS-076 80 ₼ nağd · kassa 126 708,50 → 126 628,50 · Olacaq −80 · **Mənfəət dəyişmədi** (−3 156,50) · maya ₼/kq sətirləri eyni · audit +1.
- **QALIR (2-ci hissə):** satış formasında «sort bağda yoxdursa lot məcburi / varsa seçim» · lot kartında mənbə nişanı · MOBİL rebuild (Əkmələr redizaynı ilə batch).

## [2026-09-24 · 5] rebuild | MOBİL ×4 (21.09-dan bəri ilk) — sezon B/C/C-4/D + UI 3a + tara sahibliyi + №103
- Skelet ×2 (`agri-mobil.html` = `agri-mobil-safari-src.html`): 1 901 552 bayt (tpl 808 306 + logic 997 349); tpl JSON round-trip ✓ · logic parse ✓ · head DC ilə eyni ✓ · yeni kod identifikatorları içində ✓. Bundle ×2 (iphone/telefon) 2,0 MB. support.js eyni (69 134). `src.html` köhnə artefakt — toxunulmadı.
- Növbəti rebuild: Əkmələr redizaynından sonra.

## [2026-09-24 · 4] test+fix | Checklist run — 2-ci hissə (snapshot 269 113 → BAYT-DƏQİQ bərpa + reload)
- **№103 fix (sahib: «reyestr sözünü götür»):** Anbar → Texnika kartında «57 500 ₼ · reyestr» → «57 500 ₼» (klik davranışı — filtr — dəyişmədi).
- **#170 PASS:** Alma bağlı ikən Məsrəf formasında 01.08 → amber «BAĞLI sezona düşür (Alma 08.07–23.09)»; bu günə keçəndə itir. **#175 PASS:** «+ lota bağla» siyahısında yalnız Quba lotu (LT-001); QA-Bağ lotu əl ilə bağlananda xcLotBad=true. **#173 PASS:** Şaftalı 3-cü məhsuldarlıq ili 2028 (avto) → 2026 → cavan=false, localStorage-a düşdü, audit +1.
- **Operator davamiyyəti — kod izi PASS [ehtimal]:** Tamamla-da işçi seçimi (confirmStaffOpts) və yazı (attendees) rol şərtinə bağlı deyil; Operatorun Sahə işlərində tam icazəsi var. Canlı Operator girişi ilə yoxlanmayıb.
- **Nəticəsiz (datada şərait yoxdur):** №55 — AgroKimya-nın 2 borcu ayrılmış (FIFO ilə örtülüb) → Ödə-modalında sətir 0; kod izi: «Seç» məbləği seçilmişlərin qalıq cəmi ilə doldurur. #172 — Şamaxı·Üzüm-də sezon obyekti yoxdur (21.09 qərarı) → bağlama qapısı açılmır. №51a — fixture tələb edir.
- Audit: arada sahibin öz girişi (12:36) yazılıb — real data, saxlanıldı.

## [2026-09-24 · 3] test | Checklist run — 1-ci hissə (sahibin canlı önizləməsində, snapshot → BAYT-DƏQİQ bərpa 268 985 / audit 892)
- **T1.2 ölçmə → QƏRAR A (olduğu kimi qalır):** Gəlir→Maya keçidi **72 ms** (ilk rəngləmə), ən uzun longtask 52 ms; DOM Maya 1 973 · Əkmələr 1 010 (mobil 946). 21.09-da 1 023 ms idi — runtime per-node xərci kəskin azalıb. Telefon 3–5× yavaş olsa belə ≤ ~0,3 s. Mobil görünüşdə üfüqi daşma 0 (Maya, Əkmələr) → #176 daşma hissəsi PASS.
- **#168 PASS:** Quba·Alma bağlandı → Dashboard hero DƏYİŞMƏDİ (126 708,50 / 42 353,50 / −3 156,50); Şaftalı kvartal rəqəmləri sabit (cavan 664 / 249, yığımsız 402); yenidən açma → Maya ₼/kq sətirləri bayt-bayt geri. Qeyd: Şaftalının məhsuldar sort mayası sətri yoxdur (bütün yığımlı Şaftalı kvartalları cavandır) — sort-səviyyə müqayisə bu datada boşdur.
- **#169 PASS:** son<başlanğıc (2000-01-01) → heç nə yazılmadı · bağlama → növbəti sezon ertəsi gün (24.09) avto · audit +1 hər addımda (892→893→894, spread ✓).
- **#174 PASS:** Cresthaven 01.08–31.08 → persist ✓ · 15.07 kənar=true · 10.08 kənar=false · audit +2.
- **QA №33 PASS:** minDate-dən əvvəl tarix → payDateBad + mesaj, yazı bloklu. **№110 köhnəlib** — 17.08-də düzəldilib (kartda sürücü sətri var). **№103 [izah]:** Anbar → Texnika kartındakı «57 500 ₼ · reyestr» klikdə FİLTR açır (matCat), naviqasiya etmir — içində «reyestrə keçid» sətirləri var; etiket çaşdırıcı ola bilər → sahibə sual.
- **QALIB (2-ci hissə):** №55 Ödə-modalı işarə→məbləğ · №51a (fixture) · Operator davamiyyəti · #170 · #171 · #172 · #173 · #175.
- Harness dərsi: `eval_js_user_view` 10 s limiti — uzun ssenari arxa planda `window.__x`-ə yazır, sonra oxunur; reload `__app` istinadını itirir (yenidən fiber ilə tapılır). Bərpadan sonra in-memory state üçün reload MƏCBURİDİR.

## [2026-09-24 · 2] wiki | Backlog arxivləndi + sahib qərarları (F-2 · norma · C-bəndləri)
- `Backlog.md` 558 → ~70 sətir: cari plan + mövzu üzrə TƏK «AÇIQ İŞLƏR» siyahısı (v1 · sahib gözləyir · Checklist-ə daxil · v2 · Backend · qaydalar · sənədli məhdudiyyətlər). 93 ☐/◐ işarəsi tək-tək yoxlandı; köhnəlmişlər (iş görülüb, işarə qalıb) arxivdə. `Backlog arxivi.md` = köhnə bölmələrin BAYT-DƏQİQ surəti (80 916 simvol), heç nə silinmədi.
- Sahib: QA «GÖZ» 4 bəndi + №110 və Operator davamiyyəti Checklist run-a · **F-2 çaşdırır** → qeyd üzrə qruplaşdırma v1 · median — web araşdırması (ölçülmüş / tarixi / rəhbər-təyinli norma): bizim sistem artıq rəhbər-norma → miras → median sırasındadır; v1 = əl normasının yanında median göstərilsin, v2 = sort/mövsüm üzrə median.

## [2026-09-24 · 1] fix | Tara: tərəfdəki taranın SAHİBİ bağdır (sahib bug-raportu, 3 ekran) + yeni sıra
- **Sahib sırası dəyişdi (təsdiqli):** Checklist → Mobil ×4 → Alınmış məhsul → Əkmələr redizaynı → Bağ-bağ reyestr (+tara növləri, MƏCBURİ) → Reyestr ixracı → QA bağları (SİLİNMİR, sonda data sıfırlanır). T1.2: Checklist run-da ölçülür (telefon >2 s → C, yoxsa A). Backlog arxivi: açıq bəndlər siyahısı sahibə təsdiqə.
- **Bug:** Tara növləri siyahısı «Plastik yeşik 45», modal 75, QA-Bim Quba-da 15. Kök: `p:Tərəf` balansı heç bir bağa aid deyildi (13.08 #6 «bağ-aqnostik» qərarı) + modal filtrə baxmırdı. Web (SAP returnable packaging: plant × partner hesabı) + 23.09 «hər bağ ayrıca biznes» qərarı → sahiblik bağa.
- **Kod:** `taraCalc.own['p:X'][farm][type]` + `depOwn` — göndərmə göndərən bağa yazılır; qaytarma əvvəl qəbul edən bağın payından, sonra digərlərindən (kənar hal: başqa bağa qaytarma = köçürmə); tərəfdə sayım + → ən çox payı olan bağa. UI (növ siyahısı «bağda X · kənarda Y», modal «…-nın tarası» + «Digər bağlarda», balans sətirləri, depozit, «Bütün bağlar»da «X-dan» mənbəyi) scoped `_tBalS/_tDepS`; **forma validasiyası fiziki cəmlə qalır** (taraBalOf). Data dəyişmədi.
- Gözlənilən (real qəbzlərdən): Quba — plastik 45 (0+45), QA-Bim 0, başlıq «Kənarda 54 — 3 tərəfdə». Parse-assert PASS.
- Qalan (kiçik): «qayıtmır» siqnalı bağa süzülmür · tərəfdə yaş (gün) bağlara bölünmür.

## [2026-09-23 · 8] GÜN YEKUNU — sezon modeli B · C · C-4 · D + UI 3a · wiki tam sinxron
**Bugün (7 giriş):** ① səhər hesabatı + 22.09 test son tarixi silindi + CLAUDE.md qaydası «HƏR mövqenin səbəbi» ② sezon UI wireframe (1a→2a) ③ **B** — sezon-şüurlu hesab (hər qeyd öz sezonuna) + Sezonlar + bağla/yenidən aç/arxiv + gec qeyd amberi ④ sahib turu 5 tapıntı (lot↔bağ, «yarımçıq» açıq deyil, kvartal adları, Maya başlığı, «bütün kvartal» faktı) ⑤ **C** — hektar açarı, məcburi artıq sərf mayada (C-2 dəyişdi), yığımsız sezon → Ziyan ⑥ **C-4** — cavan kvartal = sərmayə (web araşdırma: IAS 16, calaqaltı/şaftalı normaları) ⑦ **D** — sort yığım pəncərəsi ⑧ Sezonlar UI **3a** (oxunan cədvəl + sətir pəncərəsi). Qərarlar: bağ-bağ reyestr — yeni bağ yalnız baza datası, tərəflər də bağ-bağ.
**Rəqəmlər:** canlı maya 27,1087 → 16,7855 ₼/kq (C-1 hektar) → C-4 ilə cavan kvartallar çıxdı; kassa/Olacaq/Mənfəət DƏYİŞMƏDİ. Hər E2E-dən sonra storage bayt-dəqiq bərpa; audit spread qaydası hər yeni yazıda yoxlandı.
**Wiki:** log · Backlog · Decisions · Regression Checklist #168–176 · Backend Handoff R-07a…f + R-41a.

**SABAHIN PLANI (24.09) — sahib sırası:**
1. **MOBİL ×4 batch** (21.09-dan yığılmayıb — bütün sezon işi) + mobil smoke (Sezonlar 3a telefonda, sort pəncərəsi modalı).
2. Checklist #168–176-nın scripted run-u (snapshot → run → bayt-dəqiq bərpa).
3. **Əkmələr tabı redizaynı** (sahib: «qarışıqdır») — əvvəl blok seçimi, sonra kod.
4. Alınmış məhsul (ticarət malı, lot «mənbə = alış») · 5. Bağ-bağ reyestr kodu · 6. Reyestr ixracı E2E · 7. QA/Test bağları təmizliyi (Quba içindəki QA qeydləri sualı açıq).

## [2026-09-23 · 7] fix | Sezonlar UI — variant 3a (sahib: «çox qarışıqdır»)
- Wireframe raund 3 (`hesabat/Sezon UI variantları`): 3a seçildi. Sort sətri YALNIZ OXUNUR: Sort · Pəncərə · Status · Yığım · Xərc · Maya (inputsuz, 44px); siqnallar tək Status sütununda (prioritet: bitdi › pəncərə bitib › kənar yığım › davam). Sətrə klik → sort pəncərəsi (yığım pəncərəsi tarixləri · «Yığım bitdi» · «Maya izahatına bax»). Kvartallar (məhsuldarlıq ili) və Arxiv bir sətirlik bağlı bölmələrə keçdi (açılır). Başlıqdakı «yığımsız» çipi çıxdı (Maya panelində qalır).
- Rəqəm/data dəyişmədi; DOM Əkmələr 1 029. Sahibin pəncərə testləri auditdədir (özü təmizləyib).

## [2026-09-23 · 6] fix | ★ MƏRHƏLƏ D İCRA OLUNDU — sort yığım pəncərəsi (bağ-bağ, hər il təkrarlanır)
- **Model:** `userSortWin{"bağ|sort":{from:"MM-DD",to:"MM-DD"}}` (persist 3-nöqtə ✓) · `sortWinOf · sortWinOut` (ili keçən pəncərə də dəstəklənir) · `_sortWinSet` (Sahib, audit spread). Sezon tarixi DEYİL (22.09) — yalnız siqnal, blok yox.
- **UI:** Sezonlar sort sətrində «pəncərə [başlanğıc]–[son]» (44px-ə yaxın sahələr) · amber «N yığım pəncərədən kənar» · pəncərə bitib və sort işarələnməyibsə «pəncərə bitib — Yığım bitdi işarələyin?» (avto işarə YOX — sahib 23.09). İşi tamamla (yığım) — tarix sort pəncərəsindən kənardırsa amber.
- **Risk qərarı:** redaktə generik `catAdd` modalına ƏLAVƏ OLUNMADI (29.08 xəbərdarlığı: bütün reyestr formalarına təsir edir) — Sezonlar sətrində, bağ-bağ qərarına da uyğun (sort pəncərəsi regiona görə dəyişir).
- E2E: Quba · Cresthaven 01.08–31.08 → «2 yığım pəncərədən kənar» (15.07 + 23.09) + «pəncərə bitib» ✓ · audit +2 ✓ · bərpa bayt-dəqiq.

## [2026-09-23 · 5] fix | Sezonlar: «0 kq» ↔ «100 kq» çaşqınlığı (sahib sualı)
- Səbəb: sort sətirləri və məhsul cəmi yalnız MAYAYA GİRƏN (məhsuldar kvartal) yığımı sayır; Şaftalı 3-cü (100 kq) və 2-ci (Sİ-065, 5 kq) CAVAN kvartaldır → sərmayə, cəmə girmir. Rəqəm düz idi, etiket yox idi.
- Fix: məhsul sətri «mayaya: N kq · ₼ · cavan kvartallarda +M kq (sərmayə)»; sort sətrində «0 kq (+100 cavan)». Sahib qərarı: test yığımları — kvartallar CAVAN qalır.

## [2026-09-23 · 4] fix | ★ C-4 İCRA OLUNDU — cavan kvartal = sərmayə (məhsuldarlıq ili avtomatik, sahib düzəldir)
- **Araşdırma (web):** IAS 16 bearer plants — ticari məhsula qədər xərc kapitallaşır; cavan plantasiyaya dolayı xərc əkilmiş HEKTARA görə paylanır (Wilmar praktikası — C-1 ilə eyni açar). Alma: cırtdan calaqaltı (M9/B9) 2–3 ildə, standart 5–7 ildə; Şaftalı: 3-cü ildə bar, 5-cidə tam.
- **Model:** `kvMatureYear` = sahib dəyəri (`userKvMature`, persist 3-nöqtə ✓) VƏ YA avtomatik: ən erkən əkmə ili + N−1 (Alma intensiv/super-intensiv 3 · ənənəvi 5 · Şaftalı 3 · digər 3 [təxmin]). Baxılan sezonun başlanğıc ili < məhsuldarlıq ili → kvartal CAVAN: bütün xərci (birbaşa + hektar payı) sort mayasına və izahata GİRMİR, «Cavan kvartallar — SƏRMAYƏ» sətrinə düşür (pul hərəkəti yox). Yığımsız sezonun Ziyanı (C-3) cavan kvartalı daxil etmir.
- **UI:** Maya panelində bənövşəyi sətir (kvartal · qoyuluş · məhsuldar ili; cavan kvartalda yığım varsa xəbərdarlıq) · Əkmələr → Sezonlar-da hər məhsulun kvartalları: əkmə ili · status (cavan/məhsuldar) · məhsuldarlıq ili (input, «avtomatik/əl ilə», «Avtomatik»a qaytar) · cavan kvartalda yığım → «Bu sezondan məhsuldar» (Sahib).
- **Real datada:** cavan = Şaftalı 2-ci (664 ₼) · Şaftalı 3-cü (249 ₼, **100 kq yığım var** → sahib qərarı gözlənilir) · Alma 4-cü (12 ₼) — hamısı 2026 əkmə → məhsuldar 2028. Saxlanma: sort 1 678 + yığımsız pay 1 128 + cavan 924 = 3 730 ₼ ✓. Kassa dəyişmədi.
- E2E: Şaftalı 3-cü → 2026 (audit +1, persist ✓, Cresthaven mayaya qayıtdı 3,4867) → bərpa bayt-dəqiq.
- v2: yığılmış qoyuluşun çoxillik cəmi + amortizasiya (ekmeLifeDef).

## [2026-09-23 · 3] fix | ★ MƏRHƏLƏ C İCRA OLUNDU — ortaq xərc HEKTAR payı · məcburi artıq sərf alma mayasında (etiketli) · yığımsız sezon → Ziyan
- **Sahib qərarları:** C-1 «dediyin kimi» (hektar yalnız ORTAQ xərcin kvartallar/məhsullar arası bölgüsüdür; kvartal daxilində sortlara bölgü və maya məxrəci kq qalır) · C-2 **sahib praktikası qəbul** — məcburi artıq sərf alma mayasına girir (IAS 2: normal/qaçılmaz itki maya; anormal → Ziyan), 22.09 «(a)+(c) Ziyan» qərarı DƏYİŞDİ.
- **Kod:** `_kvHa` (kvAreaOf) — `_szW` (qrup xərci) və `_poolSh` (bağ-ümumi xərc + kvartalsız yanacaq) HEKTAR çəkisi; hektar payı yığımsız kvartala da düşür → `_kvIdsM`-ə `_kvPoolSh` açarları əlavə; Maya panelində amber «Yığımsız kvartallarda N ₼ ortaq xərc payı — sort mayasına girmir» + Sezonlar sətrində çip. İzahatda doza-artıq sərfli material sətri tip «məcburi artıq sərf» (izahlı). **C-3:** yığım faktı 0 olan sezon bağlananda yığılmış xərc avto Ziyan qeydi (`zySZ-<sezonId>`, kateqoriya Məhsul); yenidən açanda silinir.
- **Sort mayası cədvəli:** «Alma · Golden» formatı + məhsul→sort sırası (sahib istəyi).
- **Əl yoxlaması (hektar):** Şaftalı 3-cü kvartal (0,684 ha / bağ 21,248 ha) = birbaşa 200 + ortaq hovuz 1 512 × 0,684/21,248 = **248,67 ₼** — mühərrik ilə qəpik-dəqiq ✓. **Saxlanma:** bütün blokların cəmi 3 730,50 ₼ = müstəqil hesab (xərc 2 933 + sərf 7 + yanacaq 790,5) ✓.
- **Rəqəmlər DƏYİŞDİ (gözlənilən):** canlı maya 27,1087 → **16,7855 ₼/kq** · Cresthaven 16,15 → 3,49 · Fuji 140,11 → 145,38 ₼/kq · yığımsız kvartallarda ortaq pay görünür. Kassa/Olacaq/Mənfəət DƏYİŞMƏDİ (126 704,50 / 42 353,50 / −3 156,50) — maya bölgüsü pula toxunmur.
- **C-3 E2E:** Şamaxı · Üzüm sezonu bağlandı → Ziyan +1 (50 ₼), audit +1 → yenidən açıldı → Ziyan geri 12, audit +1 ✓. Storage bayt-dəqiq bərpa (252 996).
- **Düzəliş:** LT-006 barədə səhv dedim — o, QA-Bağ-ın MS-067 xərcinə bağlıdır; ekrandakı Quba forması SAXLANMAMIŞ qaralama idi.
- **Açıq sual (sahibə):** cavan (hələ bar verməyən) kvartalın hektar payı — sezon xərci kimi qalsın, yoxsa sərmayə (IAS 16 «bearer plants» — yetişənə qədər kapitallaşdırılır)?

## [2026-09-23 · 2] fix | Sahib turu 5 tapıntı + B-nin qalan hissəsi (gec qeyd amberi) + «bütün kvartal» faktı
- **Lot ↔ bağ (pul bütövlüyü):** Məsrəf formasında lot siyahısı bağa görə süzülmürdü (QA-Bağ LT-003…006 Quba xərcində görünürdü) → yalnız formadakı bağın lotları; başqa bağın lotu bağlıdırsa qırmızı + yazılmır.
- **«Açıq iş qeydi» səhvi (mənim qaydam):** qapı «yarımçıq»-ı açıq sayırdı (Sİ-037 Scouting 14.07). «Yarımçıq» son statusdur (fakt yazılıb, mayaya girir) → açıq = yalnız «gözləyir»; mesaj sənəd №/növ/tarixlə + «İlk qeydi aç».
- **Əkmələr «Kvartal üzrə»:** ad «Alma · 1-ci kvartal» (iki «1-ci kvartal» çaşdırırdı) + sıra məhsul → kvartal.
- **Maya başlığı:** çox bağda çip yığını → «Bütün sezonlar cari · N»; çip yalnız ARXİV görünüşündə.
- **Sort siyahısı:** sahib qərarı — «bu sezon məhsul yoxdur» avtomatı LƏĞV; cavan ağacın da xərci var → «yığım bitdi» əl ilə (səbəb: xərc daşıyan sortun sezonu səssiz keçməsin).
- **B tamamlandı — bağlı sezona gec qeyd:** Məsrəf formasında və İşi tamamla-da tarix bağlı sezona düşürsə amber + Qeyd MƏCBURİ; məsrəf qeydinə «[bağlı sezona: …]» izi yazılır.
- **Yeni (sahib təklifi):** İşi tamamla-da **«Bütün kvartal · N cərgə/ha/ədəd»** düyməsi (hədəf cərgə varsa «Hədəf cərgələr · N»). Səbəb: suvarma kimi bütöv-kvartal işlərində cərgə sayını yadda saxlamaq səhv mənbəyidir; fakt yenə cərgə ilə saxlanır → doza/ha hesabı dəyişmir.
- Reqressiya: maya 27,1087 ✓ · lot siyahısı Quba-da tək LT-001 ✓ · storage bayt-dəqiq bərpa (251 492).
- **Müzakirədə (sahib):** C-1 (hektar açarı nəyə tətbiq olunur) · C-2 (məcburi artıq sərf alma mayasına — sahib praktikası).

## [2026-09-23 · 1] fix | ★ MƏRHƏLƏ B İCRA OLUNDU — sezon-şüurlu hesab + Sezonlar (2a) + bağlama/yenidən açma · 22.09 test tarixi silindi
- **Səhər qərarları (sahib):** Alma 22.09 son tarixi TEST idi → silindi (audit 739→740) · retro yığım YOX (data sonda sıfırlanır) · qapıda «satış > öz yığımı» → məcburi səbəb + «məxrəc şübhəli» · **alınmış məhsul (ticarət malı)** v1, C-dən sonra → [[Backlog]] · sezon = MƏHSUL, sort fərqi yığım pəncərəsi/«yığım bitdi» ilə (sahib: «sən haqlısan»). CLAUDE.md-yə qayda: HƏR mövqenin (razılaşma daxil) səbəbi yazılır.
- **UI seçimi:** wireframe `hesabat/Sezon UI variantları - 2026-09-23.dc.html` — sahib **1a → 2a** seçdi (Əkmələr → Sezonlar, məhsul sətri + sort alt-sətirləri).
- **B/C YENİDƏN BÖLÜNDÜ (sahib təsdiqi):** kodda tapıldı — ortaq (bağ-səviyyə) xərc bağın TƏK tarixi ilə süzülürdü; Alma bağlanan an 08.07–23.09 ortaq xərci çəki ilə tamamilə Şaftalıya düşərdi. Həll B-yə keçdi: **hər qeyd tarixinə görə öz sezonuna**; ortaq xərc yalnız həmin tarixdə sezonu olan məhsulların kvartalları arasında YIĞIM ÇƏKİSİ ilə (açar C-də hektara). C-də qalan: açar çəki→hektar · məcburi artıq sərf · yığımsız sezon → Ziyan.
- **Kod:** metodlar `prodOfSort · szViewId · inSzView · _isoAny · _isoAdd · _seasonClose · _seasonReopen · _seasonSortDone`; maya mühərriki `_kvHarvAll` (kv#sezon) + `_poolSh/_addPool` (tarixli bölgü); izahat cədvəli · yanacaq · material sərfi · məhsul qalığı (`_stk`) · dashboard yığımı eyni qaydaya keçdi. Maya başlığındakı sərbəst tarix inputları ÇIXDI → oxunan çiplər + «ARXİV / Cari sezona qayıt» + «Sezonları idarə et».
- **Sezonlar (Əkmələr):** (bağ · məhsul) sətri — status «açıq · N/M sort bitdi» / «bağlamağa hazır» · sort sətirləri (yığım · xərc · maya · «Yığım bitdi» işarəsi) · arxiv (bağlı sezonlar, «məxrəc şübhəli» nişanı, «Mayaya bax», «Yenidən aç» — yalnız son bağlı). **Bağlama pəncərəsi:** 4 yoxlama (yığım faktı · bitməyən sort · açıq iş qeydi · satış>yığım) — amber + məcburi səbəb; SƏRT blok yalnız tarix (son<başlanğıc, gələcək) və rol (Sahib). Növbəti sezon son tarixin ertəsi avto açılır. Yenidən açma: səbəb məcburi, növbəti sezon silinir (qeydlər geri qayıdır), `prevClose` izi saxlanır.
- **Tapıntı-fix:** yanacaq verilməsində köhnə «27.08.2026» (dmy) tarixi — string müqayisəsində həmişə «sezon daxili» sayılırdı; arxiv görünüşündə 21 ₼ fərq verdi → `_isoAny` normalizasiyası. Açıq görünüşdə rəqəm dəyişmədi.
- **★ YOXLAMA QAPISI B — PASS:** Əldə olan pul 126 704,50 ✓ · Olacaq pul 42 353,50 ✓ · Mənfəət −3 156,50 ✓ · **maya 27,1087 ₼/kq ✓** · xəbərdarlıq 17 ✓ · məxrəc 41× ✓ · DOM Maya 2 022 / Əkmələr 997.
- **E2E (canlı, sonra BAYT-DƏQİQ bərpa 240 257 → 240 257, audit 740):** Alma bağlandı (səbəb, denomSuspect, növbəti sezon 24.09) → **Şaftalı DƏYİŞMƏDİ** (807/707 ₼) · arxiv «Mayaya bax» = bağlamadan əvvəlki rəqəmlər (401/701/402 ₼) · yenidən açma → 27,1087 geri · «yığım bitdi» ×3 → «bağlamağa hazır» · hər addımda audit +1 (spread qaydası ✓).
- **QALAN:** bağlı sezona gec qeyd üçün amber (qeyd formalarında) · MOBİL ×4 batch (mərhələ sonu) · Checklist · Handoff R-07 yenilənməsi.

## [2026-09-22 · 5] GÜN YEKUNU — təmiz başlanğıc · sezon araşdırması · Mərhələ A · audit insidenti
**Bugünkü gün (5 giriş):** ① təmiz başlanğıc — demo maliyyə qatı açarla söndürüldü (marja −2,3 mln → −161 600 ₼) ② Agromanager canlı + web araşdırması (10 sual · 106 URL · 51 ekran) sahib tərəfindən Claude Code ilə icra olundu → 8 dizayn qərarı ③ sezon modeli **Mərhələ A** (obyekt + miqrasiya + audit) — yoxlama qapısı PASS, maya 27,1087 dəyişmədi ④ **audit jurnalı silindi (726→1) və tam bərpa olundu**, yeni qayda CLAUDE.md-yə ⑤ D4 maya məxrəci xəbərdarlığı + mobil 44px qaydası ⑥ sezon zolağı UI-ı sahib tərəfindən rədd → B dayandırıldı.

**Sahibin 22.09 qərarları (hamısı [[Decisions]]-da):** açar (bağ, məhsul) · əl ilə bağlama · sezon yığımdan sonrakı işlərdən sonra bağlanır · bağlı sezona gec xərc səssiz keçmir · ortaq xərc hektar payı ilə · sort səviyyəsində maya QALIR, sezon tarixi YOX, yığım pəncərəsi əlavə olunur · dondurma yox (qapı + audit) · 4 mərhələli yoxlama qapısı · **məcburi artıq sərf: (a)+(c)** · açılış xərci LƏĞV.

**SABAHIN PLANI (23.09):**
1. ★ **Sezon zolağının REDİZAYNI** (sahib bəyənmədi) — suallar: Maya tabında qalsın yoxsa ayrıca yer · sətir-sətir yoxsa kart/cədvəl · 4+ məhsulda görünüş · «Sezonu bağla» düyməsinin yeri. → [[Backlog]] 0b
2. **Mərhələ B** — bağlama qapısı + ilkin şərtlər + Sahib-only yenidən açma + sezon seçici (arxiv) + bağlı sezona xərcdə amber. (Redizayndan SONRA.)
3. **Mərhələ C** — ortaq xərc hektar payına + əhatəyə görə bölgü + «məcburi artıq sərf» sətri. Rəqəmlər DƏYİŞİR — A/B təmiz keçəndən sonra.
4. **Mərhələ D** — sort yığım pəncərəsi (generik catAdd modalına toxunur — ehtiyatla) + MOBİL ×4 batch + Checklist.
5. Növbədə: Mərhələ 2 (Reyestr ixracı E2E) · QA/Test bağlarının təmizliyi.

## [2026-09-22 · 4] fix | D4 maya məxrəci xəbərdarlığı + sezon zolağı UI-ı sahib tərəfindən RƏDD (redizayn 23.09)
- **Sahib rəyi:** «sezonun bu formada olmasını bəyənmədim, sabah dəyişəcəyik» (ekran: `uploads/pasted-1790088659501-0.png`). Sahib Alma sezonuna son tarix 22.09.2026 yazıb — hesaba təsir etmir (A-da son tarix yalnız qeyd olunur).
- **QƏRAR: Mərhələ B DAYANDIRILDI** — B-nin UI-ı (bağla düyməsi · sezon seçici · ilkin şərtlər) məhz bu zolaqdadır; bəyənilməyən UI-ın üstünə tikmək iş itkisidir. B redizayndan SONRA. → [[Backlog]] 0b
- **D4 İCRA OLUNDU (rəqəmə toxunmayan iş):** maya məxrəci xəbərdarlığı. Səbəb: «Məhsul qalığı» kartı boşluğu sort-sort deyirdi, amma MAYA RƏQƏMİNİN yanında demirdi. İndi iki yerdə amber sətir: **Gəlir xülasəsində** (yalan marja məhz orada görünür) + **Maya panelində**.
  - Düstur: `_stk`-dən (mövcud törəmə) bağ-scoped cəm — yığılıb ↔ satılıb; nisbət ≥2 → amber; yığım 0 & satış >0 → ayrı mətn («məxrəc yoxdur — hesablana bilmir»).
  - Sahibin real datasında: **«Məxrəc şübhəlidir: satış yığımı 41× üstələyir — yığılıb 115 kq, satılıb 4 716 kq»**. (4 716 ≠ 6 220: `_stk` yalnız sorta uyğunlaşan satışları sayır — «Digər məhsul» girmir, 09.07 sahib qərarı.)
  - Blok yox, amber (app dizayn dili). Maya 27,1087 ₼/kq DƏYİŞMƏDİ · DOM 2 013 · JS-ERR 0.
- **Mobil:** toxunuş cihazında input/select `min-height:44px` (helmet, `@media(pointer:coarse)` — `.agri-icbtn` qaydasının form sahələrinə tətbiqi). Sezon tarix sahələri 35px idi; düzəliş app-dakı 39 tarix sahəsinin hamısına şamil olunur, masaüstü sıxlığı dəyişmir.
- **D1 (sort yığım pəncərəsi) TƏXİRƏ SALINDI:** onun UI-ı da sezon/Sortlar ekranındadır + generik `catAdd` modalına toxunur (29.08 xəbərdarlığı: generator bütün reyestr formalarına təsir edir) → redizaynla birgə.

## [2026-09-22 · 3] fix | ★ MƏRHƏLƏ A İCRA OLUNDU — sezon obyekti (bağ, məhsul) + miqrasiya · ⚠ AUDİT JURNALI SİLİNDİ və BƏRPA OLUNDU
- **Model:** `userSeasons{'bağ|məhsul':[{id,start,end,status,migrated}]}` — köhnə `userSeasonStart{bağ:tarix}` OXUNUR (virtual sezon → miqrasiyasız bağlar), YAZILMIR. Metodlar: `seasonKey · seasonsFor · _seasonVirtual · openSeasonFor · seasonAt · seasonStartFor · prodOfKv · prodsOfFarm · _migrateSeasons · _seasonSetDate`.
- **K1 validator:** açar «bağ|məhsul» şablonu, `start` ISO məcburi, `end` ISO və ya null, sətirlər xronoloji sortlanır; zədəli sətir/açar atılır.
- **Miqrasiya (auditli — 21.09 qüsurunun cavabı):** `{f1:'2026-07-08'}` → **f1|Alma** + **f1|Şaftalı**, ikisi də `start:2026-07-08, end:null, status:open, migrated:true`. Tətik: yükləmə setState-i boşaldıqdan sonra `setTimeout(0)` (this.kvartals state-ə bağlıdır). Şamaxıya sezon qoyulmadı (21.09 qərarı).
- **Çağırış nöqtələri məhsul-şüurlu oldu** (kvId mövcud olan yerlər): `_kvHarv` · material sərfi · yanacaq (2 yer) · izahat cədvəli (3 yer) · `_pHarv`. Məhsul törəməyən yerlər (ümumi maliyyə hovuzu, gəlir/stok) virtual sezona düşür → rəqəm dəyişmir; onlar Mərhələ B/C işidir.
- **UI:** Maya tabında sezon zolağı `(bağ · məhsul)` sətirlərinə çevrildi — başlanğıc + **SON** tarix + «köçürülmüş» nişanı (tooltip: real başlanğıcı düzəldin). Aydınlıq sətri əlavə olundu: «son tarix qeyd olunur, hesaba hələ daxil olmur — bağlama axını növbəti addımda».
- **★ YOXLAMA QAPISI A — PASS (şərt: rəqəm DƏYİŞMƏMƏLİDİR):** Əldə olan pul 126 704,50 ₼ ✓ · Olacaq pul 42 353,50 ₼ ✓ · Mənfəət −3 156,50 ₼ ✓ · **maya 27,1087 ₼/kq ✓** · xəbərdarlıq 17 ✓ · JS-ERR 0 · DOM Maya tabı 1 993 → **2 008** (+15, sezon sətirləri).
- **E2E:** Şaftalı sezonuna son tarix 2026-09-20 yazıldı → `userSeasons` düzgün, «köçürülmüş» nişanı öz-özünə itdi, audit sətri «Quba Bağı · Şaftalı — sezon sonu: — → 2026-09-20» ✓. Test qeydi geri alındı (bayt-dəqiq).

### ⚠ İNSİDENT — audit jurnalı (726 sətir) SİLİNDİ, TAM BƏRPA OLUNDU
- **Nə oldu:** `_migrateSeasons` `persistUser({userAudit:[yeni_sətir]})` çağırdı. Bu app-da `persistUser`-ə verilən `userAudit` mövcud jurnalı **ƏVƏZ EDİR** (data xəritəsi: `patch.userAudit!==undefined ? patch.userAudit : s.userAudit`) — bütün çağırış nöqtələri `[{yeni}, ...(s.userAudit||[])]` yazır. Mən spread-i buraxmışdım → 726 → 1.
- **Aşkarlanma:** localStorage 238 311 → 117 897 bayt (dərhal gözə dəydi). Açar-açar müqayisə: **yalnız userAudit** itmişdi; qalan 62 açar (23 iş qeydi · 125 maliyyə · 64 ödəniş · 38 material · 13 əkmə · 6 kvartal · 12 ziyan · 18 tara · 12 yanacaq · 7 davamiyyət) toxunulmamış.
- **Bərpa:** `uploads/test.json` (21.09 tam localStorage dump-ı) → `agriUserData.v1.userAudit` = 726 sətir → geri yazıldı, üstünə miqrasiya sətri. **Doğrulama:** mənbə dump-ın 63 açarı ilə cari vəziyyət **bayt-dəqiq üst-üstə düşür** (hər açarın uzunluğu + element sayı); yeganə fərqlər gözlənilən: `userSeasons` əlavə, `userAudit` 726→727.
- **Kod düzəldi:** hər iki yeni çağırışa `...(s.userAudit||[])` əlavə olundu.
- **★ YENİ QAYDA (CLAUDE.md-yə):** `persistUser`-ə `userAudit` verən HƏR yeni kod mütləq `[{yeni}, ...(s.userAudit||[])]` formasında yazır — patch əvəz edir, əlavə etmir. Yeni persistUser çağırışından sonra **audit sayı yoxlanılır**.
- **Dərs:** 05.08-dəki «persistUser üçlüyü» sinfinin yeni üzü. Mövcud çağırış nöqtəsinin formasını **kopyalamaq** lazımdır, yaddaşdan yazmaq deyil.

## [2026-09-22 · 1] fix | ★ TƏMİZ BAŞLANĞIC (T3.1) — DEMO MALİYYƏ QATI SÖNDÜRÜLDÜ + yeni tapıntı: yığım faktı boşluğu
- **Sahib qərarı (C — paralel):** əvvəl demo↔real qarışığı kəsilir, sezon dizaynı paralel gedir. Səbəb: yeni sezon pəncərələrini demo tonnajın üstündə test etmək testin siqnalını batırır.
- **İcra (silmə YOX, açar):** `demoFinOn = false` + `_dz(a)` süzgəci — 10 istehlak nöqtəsində. Əhatə: `income` (8 demo satış · 90,22 t) · `expenses` · `sermaye` · `interTransfers` (Şamaxı→Quba 25 000) · `dividends` · `balances` (başlanğıc qalıqlar — Bakı 12 400 və s.) · `nisye` (40 000 + 27 000). Massivlər KODDA QALIR — demo təqdimatı lazım olsa bir simvolla geri qayıdır.
- **Əhatədən kənar (sahib 21.09 qərarları qüvvədədir):** baseMaterials (Quba 475 · Mərkəzi 1515) · baseAudit (kağız-dəftər) · baseEkmeler.seasons (mövsüm tarixçəsi, açıq «gözlənilir» etiketi ilə) · baseKvartals/baseFarms (struktur).
- **Ölçmə (canlı, real data 63 açar · fwList 23):** Əldə olan pul 126 704,50 → **126 704,50 ₼** (dəyişmədi — demo qat kassaya toxunmurdu) · Olacaq pul 179 713,50 → **42 353,50 ₼** · Xalis marja **−2 300 000 → −161 600,50 ₼** · Satış gəliri demo 90,22 t → **7 015,50 ₼ / 6,22 t** (sahibin öz qeydləri) · Xəbərdarlıq 19 → 17.
- localStorage BAYT-DƏQİQ toxunulmadı (238 311 → 238 311); JS-ERR 0.
- **★ YENİ TAPINTI — əsl boşluq indi görünür:** marja hələ də mənfidir, amma artıq DÜRÜST mənfidir. Səbəb demo deyil, **yığım faktlarının çatışmaması**: satış 6 220 kq (GS-001 Cresthaven 1,5 t · GS-002 Fuji 3,8 t · xırdalar) ↔ tamamlanmış yığım faktı ~105 kq (Cresthaven 50 · Elegant Lady 50 · Fuji 5). Maya = 5 283 ₼ ÷ 105 kq = 27,1087 ₼/kq — məxrəc balaca olduğu üçün nəhəngdir. App bunu ONSUZ DA tutur: «Məhsul qalığı» kartı «Fuji qalıq −3 195 kq · satış yığımı üstələyir» amber siqnalını verir. **Nəticə: sezon modeli tək bunu düzəltmir** — yığım qeydi intizamı ayrıca məsələdir (sahibə sual verildi).
- Sezon modeli üçün 10 dizayn sualı sahibə göndərildi (9 Backlog sualı + yığım-boşluğu sualı).

## [2026-09-21 · 5] data | ★ SAHİB DATASI YÜKLƏNDİ (localStorage köçürməsi) + maya rəqəmlərinin diaqnozu + sezon modeli tələbi
- **Köçürmə:** sahib köhnə brauzerin BÜTÜN localStorage-ını verdi (`uploads/test.json` — 4,79 MB · 24 açar). Analiz: `hesabat/Data analizi (localStorage) - 2026-09-21.dc.html`. Canlı açar YALNIZ `agriUserData.v1`-dir (237 799 bayt · 63 açar); qalan 23 açar yedək/QA-snapshot-dur (~4,5 MB — brauzer həddi ~5 MB, ona görə yalnız canlı açar yazıldı, yedəklər fayl kimi qalır).
- **İcra (sahib qərarı «üzərinə yaz»):** cari açarın yedəyi (`__preImport2109`, 1 544 bayt) → `agriUserData.v1` = faylın dəyəri. Baza/demo qatı KODDA olduğu kimi qalır (user qatı onun üstünə oturur — sistemin öz modeli). Yükləmə sonrası: 23 iş qeydi · 125 maliyyə · 64 ödəniş · 726 audit · 38 material · 18 tara · 12 yanacaq · 6 lot · 12 ziyan · 7 davamiyyət · 13 əkmə · 6 kvartal · 4 bağ (lisenziya 4/4).
- **Yoxlama:** İdarə paneli — Əldə olan pul 126 704,50 ₼ · Olacaq pul 179 713,50 ₼ · İşçilərə borc 1 052 ₼ · 19 xəbərdarlıq. Bütün modullar açılır, render 7–17 ms, DOM 455–1 993. **Maya tabı real datada 90 sətir → T1.2 səhifələməsi işləyir** («Daha çox» düyməsi çıxır). JS-ERR 0.
- **AUDİT İZİNDƏN TARİXÇƏ (boşluğun cavabı):** 31.08 — yalnız 4 giriş, DATA YAZISI YOXDUR (yarımçıq sessiya yalnız kodda işləyib) · 01.09 giriş · **03.09 12:50–12:51 sahib 30.08 Reyestr ixracını CANLI işlətdi** (`agri-reyestr-customers-2026-09-03.csv`, 7 sətir) + günəmuzd importu (2 yeni) · 11.09 rol matrisi yoxlaması (Mühasib·Əkmələr baxır→görmür→baxır) · 21.09 giriş (ixrac üçün).
- **MAYA RƏQƏMİNİN DİAQNOZU (sahib: «mayamı nə pozur?»):** ilk fərziyyəm SƏHV idi — «Ana xətt turba 25 000 m × 100 ₼» (`pm1783078802000`, 03.07 dövrü, bağsız, MA-№-siz) sadəcə ANBAR QALIĞIdır: heç bir iş qeydi ondan sərf etməyib (`fwList.mats` istinadı yox, `matDeltas` hərəkəti yox) → yalnız «İnventar 2 514 334 ₼» kartını şişirdir, mayaya GİRMİR. **Əsl səbəb:** Quba sezonu 08.07-dən başlayır, həmin dövrdə aktiv sezon xərci ~5 283 ₼ (36 qeyd), yığım faktı isə YALNIZ 115 kq (Sİ-042 100 + Sİ-035 15) → ₼/kq nəhəng çıxır (ekranda 27,1087); sonra Gəlir xülasəsi bu ₼/kq-ı 90,22 TONA vurur — o tonnaj isə KODDAKI DEMO satışlardır → −2,3 mln ₼ «marja». Yəni bu, hesab xətası deyil, **demo↔real qarışığıdır** (ROL 2 C-4; həlli «təmiz başlanğıc» T3.1).
- **SEZON BAŞLANĞICI — 3 tapıntı:** ① dəyər (`userSeasonStart={f1:'2026-07-08'}`) sistem tərəfindən avto yazılmayıb — kod açar yoxdursa cari ilin 01-01-ini götürür və heç nə saxlamır; deməli 08.07 sessiyasında ƏL ilə yazılıb (ən köhnə yedəkdə — 16.07 S0 snapshot — artıq var). ② **QÜSUR: bu sahə auditə DÜŞMÜR** — 726 sətirdə «sezon» qeydi yoxdur, halbuki parametr BÜTÜN maya rəqəmlərini dəyişir (R-20 «hər şey auditə» pozulur). ③ **Sezon SONU anlayışı yoxdur** — üst sərhəd «bu gün»dür; başlanğıcı irəli çəkmək köhnə sezonun mayasını ekrandan silir (arxiv yoxdur).
- **Ləğv-sualına cavab (sənədləşdirmək üçün):** ləğv edilən xərc mayaya TƏSİR ETMİR — balans/maya heç vaxt saxlanmır, hər dəfə `finAct()` (status≠ləğv) üzərindən yenidən hesablanır; ləğv edilmiş iş qeydi və onun sərfi də çıxır. Nüans: sərf olunmuş partiyanın alışını ləğv etmək sərf dəyərini də sakitcə silərdi — məhz buna görə R-13 «toxunulmuş partiya» ləğvini bloklayır.
- **Sahib qərarları (21.09 axşam):** turba qeydi HƏLƏLİK QALIR (mane olmur) · QA/Test bağları siləcəyik (icra SABAHA — açıq sual: Quba içindəki QA qeydləri də silinsin?) · Şamaxıya sezon başlanğıcı qoyulmur (orada iş görülmür) · `cfgRowSpace=3,8` sahibin özü qoymuşdu — QALIR · norma-altı pəncərəsi «bu gün» QALIR · bu data proyekt bitənə qədər iş datasıdır.
- **★ YENİ TƏLƏB (sahib, 21.09) → sabahın böyük işi:** sezon MƏHSUL və SORT səviyyəsində olmalıdır (başlanğıc + SON); tam yığımdan sonra sezon bağlanmalı, sonrakı xərclər YENİ sezona yazılmalı; həm məhsulun ümumi sezonu, həm istəyə bağlı sort-səviyyə sezonu yazıla bilməli. Dizayn sualları → [[Backlog]] 22.09 planı.

## [2026-09-21 · 4] fix+rebuild | ★ T1.2–T1.4 İCRA OLUNDU — maya səhifələmə (A) + debug qoşqusu çıxdı + MOBİL ×4 + Yol A köçürmə
- **Yol A (sahib: «heç nəyin kopyasını yaratma»):** `uploads/Fayl analizi və wiki/` qovluğu KÖKƏ DAŞINDI (kopya deyil) — kök = köhnə layihənin quruluşu (agri FMS.dc.html · wiki/ · hesabat/ · mobil/ · import-sablonlar/ · screenshots/ · uploads/). Dublikatlar silindi (kök kopyaları ilə uploads-dakı orijinallar birləşdi; `uploads/Master prompta əsasən prototip/wiki` köhnə surəti silindi — kanonik `wiki/`). Köhnə layihənin CLAUDE.md-si `uploads/Master prompta əsasən prototip/LAYİHƏ QAYDALARI (orijinal).md` adı ilə saxlandı (sistem CLAUDE.md adını daşımağa icazə vermir); «MOBILE-FIRST IS MANDATORY» qaydası kök CLAUDE.md-yə köçürüldü. Bugünkü hesabatlar `hesabat/…- 2026-09-21` adlarına.
- **T1.2 (variant A, sahib seçimi):** «Xərc-izahat» cədvəli səhifələnir — `myLimit` (default 50), «Daha çox göstər — qalan N sətir (+50)» düyməsi (44px), «Göstərilir: ilk X / Y» etiketi; filtr/kateqoriya-çip/clear → pəncərə 50-yə sıfırlanır; `myCountStr`, `mySumN`, `myCats`, `mayaiz` CSV TAM siyahıdan (dəyişməz). **Ölçmə (eyni stress 60/100):** DOM 8 887 → **1 560** · tək longtask 5 532 → **1 023 ms** (5,4×) · renderVals 3,8 ms. «Daha çox» kliki: 2 610 element, 1 594 ms (tam re-render — runtime xərci). Filtr kv1: 132/50 · sətir-modal ✓ · bərpa BAYT-DƏQİQ 1288/1288.
- **⚠ Hədəf ≤1 s TAM ALINMADI (1,02 s):** Maya tabının BAZA DOM-u (sort-maya cədvəli + kvartal blokları + kartlar) ~1 100 elementdir — sətirsiz də ~0,7 s. Növbəti addım sahib qərarı: səhifə 50→25 (−~200 ms) və/və ya baza blokların yığcamlaşdırılması (C variantı).
- **T1.3:** RV-WATCHDOG throw · `__rvLast` localStorage yazısı · MDBUILD-LOOP sayğacı ÇIXARILDI. `__rvT` ölçü nöqtələri QALDI (yalnız `performance.now()` + push → `window.__rvMarks`; xərc ~0; növbəti diaqnozda «renderVals, yoxsa DOM?» sualına 1 dəqiqədə cavab verir). Parse-assert PASS.
- **T1.4:** Checklist #164–166 əlavə · **MOBİL ×4** (mərhələ sonu qaydası): skelet 1 829 705 ×2 (tpl 785 342 + logic 950 939; round-trip + parse-assert PASS) + iphone/telefon bundle 1,9 MB; support.js eyni (69 134). Mobil load-test: login → Maliyyə → Maya ✓, ERR 0.
- CLAUDE.md-yə **performans qaydası** yazıldı: «yavaşdır» → əvvəl DOM element sayı (hədəf ≤ ~1 500), sonra hesab.
- QALAN (Mərhələ 2): Reyestr ixracı E2E · toolbar mobil görünüşü · sahib klik-turu.

## [2026-09-21 · 2] araşdırma | ★ MAYA DONMASININ KÖK SƏBƏBİ TAPILDI — renderVals YOX, DOM ölçüsü × runtime per-node xərci
- **Repro (sintetik stress, snapshot→bərpa bayt-dəqiq 1288/1288):** 60 yığım (sortSplit-li) + 100 xərc (lines-li) qeydi → Gəlir tabından Maya tabına keçid = **tək 5 532 ms longtask**, brauzer 7 s+ cavabsız (2 dəfə təkrarlandı).
- **renderVals TƏMİZDİR:** eyni renderdə renderVals 41,5 ms, `_mdBuild` 12 çağırış, render sayı 1 (17 `__rvLast` yazısı = 1 render). 31.08 watchdog-u (RV-WATCHDOG 4 s) və MDBUILD-LOOP sayğacı SƏHV QATA baxırdı — ona görə heç vaxt işə düşmədi.
- **Əsl səbəb:** DC-runtime-ın per-node render xərci ~0,65–0,8 ms/node (Gəlir tabı 539 node → 424 ms; Maya tabı 8 887 node → 5 532 ms — xətti). Maya tabı DOM-u 539 → 8 887 node böyüdür (16×): «Xərc-izahat qeyd-qeyd» cədvəli bütün sətirləri (kvartal×sort × xərc/sərf) səhifələməsiz render edir.
- **Nəticə:** həll memoizasiya deyil — **DOM-u kiçiltmək**dir (izahat cədvəlinə səhifələmə/limit + sətir-başına node sayının azaldılması). Real datada (fwList 56 + MS-075…) eyni miqyas; telefonda 3–5× pis.
- **Debug qoşqusu (RV-WATCHDOG throw · `__rvLast` localStorage · MDBUILD-LOOP throw)** kodda hələ QALIR — T1.3-də çıxarılacaq (sahib təsdiqi gözlənilir, hesabat: `Mərhələ 0-1 hesabatı - 21.09.dc.html`).
- Metod qeydi: lucide `createIcons` 3 çağırış ≈ 0 ms — günahsız; `componentDidUpdate` setState döngüsü YOXDUR.

## [2026-09-21 · 1] infra | LAYİHƏ YENİ MÜHİTƏ KÖÇDÜ (abunəlik fasiləsi 31.08→21.09) + wiki canlandı
- Kanonik `agri FMS.dc.html` kökə köçürüldü (uploads/ arxivdir); `wiki/` (sxem: WIKI-SCHEMA.md), `hesabat/`, `mobil/`, `import-sablonlar/` kökdədir; kök CLAUDE.md layihə qaydaları ilə yeniləndi. Açılış smoke: login → dashboard → Maliyyə → Maya, JS-ERR 0.
- **30–31.08 yarımçıq sessiyası bərpa olundu** (mobil 29.08 buildi ilə logic-diff: 3 191 identifikatordan 1 yeni — `_regExGo`): ① Reyestr 6 tab CSV İXRACI kodlanıb (round-trip sütunlar, «Mənbə/Status» info-sütunları, balans qəsdən yox) — test/mobil/wiki YOX; ② maya donması diaqnostikası kodda qalıb, kök səbəb yazılmayıb. Tam tapıntı: `Yarımçıq iş tapıntısı - 30-31.08.2026.md`.
- **Sahib qərarları (21.09):** plan sırası təsdiq (yara → ixrac → təmiz başlanğıc) · kök səbəb axtarılsın · wiki-ni assistent yazır · MOBİL ×4 mərhələ sonunda batch · spec-dondurma tarixi YOX (yeni məlumatlar «v1/v2» etiketilə qərara bağlanır).

## [2026-08-29 · 10] GÜN YEKUNU — wiki tam sinxron + SABAHIN PLANI
**Bugünkü gün (10 giriş):** sahib səhər turu 7 tapıntı → hamısı həll (z-index kökü · paralel-açılma · partiya-etiket · Sİ-060 audit-sübutu · tara selTmP · nisyə dueDate) · 7a RƏSMƏN BAĞLI (Vahid native — «A») · təmizlik borcları silindi · böyük scripted reqressiya (MS-075/TA-020 E2E + bayt-dəqiq bərpa) · 7d bağlandı / 7e doldurma-sırası ipucu (WALES) / 7f v2 · ★ S6 İMPORT: 6 reyestr + Sahə işləri jurnalı («köhnə qeyd» semantikası) · import-simmetriya araşdırması (törəmə hesabat/audit import olunmur — bilərəkdən) · toolbar dizaynı (file-input/file-output ikonları, 4 bölməyə yayıldı) · 7 nümunə CSV sahibə verildi · MOBİL ×4 gün ərzində 7 dəfə sinxron. Ağ-ekran insidenti (mötərizə) verifier ilə tutulub düzəldildi; rebuild skriptinə parse-assert əlavə olundu.

**SABAHIN PLANI (30.08) — sahib: «import/export tam bitməyib, bu kimi şeyləri düzəldəcəyik»:**
1. **İmport/İxrac boşluq xəritəsi:** Reyestr tablarında İXRAC YOXDUR (import var) → 6 reyestr üçün CSV ixracı (mövcud toolbar İxrac düyməsi reyestrdə də çıxsın, tab-a görə); əks istiqamətdə: Əkmələr/Bağlar kimi tablarda nə import nə ixrac — sahiblə siyahı dəqiqləşsin.
2. **Anbar ilkin qalıq importu** (import-xəritənin növbəti bəndi — priceOverrides yolu ilə, maliyyəyə düşmədən).
3. İxrac tab-presetlərinin canlı yoxlanışı (Maliyyə ziyan/maya/fin · Anbar) + toolbar-ın mobil görünüşü.
4. Sahib turu: toolbar + import axınları real fayllarla (7 nümunə CSV verilib).
5. Qalan v1 böyükləri: Göllər (sahib məlumatı) · S2d redizayn · «hər reyestr bağ-bağ» · təmiz başlanğıc.

## [2026-08-29 · 9] Toolbar HƏR YERƏ yayıldı + ikon konvensiyası (sahib: «dizayn əladır, ikonlar səhv kimi»)
- **İkon araşdırması:** upload/download «göndər/endir» oxunur — import/ixrac üçün sənaye konvensiyası input/output cütüdür. Lucide: **file-input** (ox sənədə girir) = İmport · **file-output** (ox sənəddən çıxır) = İxrac. Modal başlıq ikonu da file-input oldu.
- **Yayılma:** başlıq-toolbarı indi: Sahə işləri (İmport fwj + İxrac fw-preset) · Reyestr 6 import-tabı (İmport, tab-a görə; tab-daxili köhnə düymə SİLİNDİ) · Materiallar & Anbar (İxrac anbar-preset) · Maliyyə (İxrac: ziyan-tabda ziyan, maya-tabda maya, qalanda fin) — exType preseti zyCsv patterni ilə. Audit tabının mövcud primary İxracı toxunulmaz.
- MOBİL ×4 sinxron (1 823 185 ×2 + bundle).

## [2026-08-29 · 8] İmport/İxrac TOOLBAR dizayn-testi (yalnız Sahə işləri) + 7 nümunə CSV
- Sahib istəyi (FleetTruck skrinşotları ilə): import/ixracı olan tabda düymələr YUXARIDA — səhifə başlığında, «+ Yeni iş qeydi» yanında. TEST: yalnız Sahə işlərində (impHdrBtnsOn) — «İmport» + «İxrac» ghost cütü primary düymənin solunda; filtr-zolağındakı köhnə İmport düyməsi ORADAN ÇIXARILDI. Sahib bəyənsə bütün import/ixraclı tablara yayılacaq (İxrac hazırda ümumi ixrac pəncərəsini açır — tab-preseti yayılma addımında).
- 7 nümunə CSV (`import-sablonlar/`, BOM+`;`, real-tipli sətirlərlə) sahibə zip kimi verildi.
- MOBİL ×4 sinxron.

## [2026-08-29 · 7] ★ JURNAL İMPORTU — Sahə işləri («köhnə qeyd» semantikası) + import-simmetriya qərarı
- **Sahib fərziyyəsi araşdırıldı:** «hər ixracın importu olmalıdır» — real praktikada TƏSDİQLƏNMİR: import = mənbə data (siyahılar + ehtiyatla əməliyyatlar); TÖRƏMƏ hesabatlar (maya cədvəli/izahatı) və AUDİT heç vaxt import olunmur (QuickBooks: GL ixracı var, importu yoxdur — qəsdən). Xəritə: reyestrlər ✓ · sahə işləri ✓ (bu giriş) · anbar ilkin qalığı → NÖVBƏTİ · maliyyə əməliyyatları → backend (tam-təsirli B-variant, tranzaksiyalı) · ziyan/yanacaq → v2 · maya/audit → BİLƏRƏKDƏN YOX.
- **Sahə işləri importu (A-variant, sahib təsdiqli):** sətir → «tamamlandı» jurnal qeydi, PUL/ANBAR/DAVAMİYYƏT zənciri İŞƏ DÜŞMÜR (rate 0, mats yox — mövcud «köhnə qeyd» prinsipi). Sütunlar: Tarix* · İş növü* · Kvartal · Briqada · Say · Fakt · Qeyd. Validasiya: tarix format + ay/gün həddi + DÖVR KİLİDİ · iş növü kataloq-məcburi (tanınmasa xəta) · kvartal adı aktiv bağda TAM ADA normallanır («3-cü kvartal» → «Alma bağı · 3-cü kvartal»; tanınmasa mətn kimi qalır) · fayl-daxili + baza dublikatı (tarix+iş+kvartal+fakt açarı).
- **E2E (canlı):** 5-sətirlik fayl → «2 yeni · 3 xəta» (naməlum iş · ay-13 · təkrar sətir) → yazı ✓ · docNo **Sİ-063** (MAX+1) ✓; bütün test qeydləri təmizləndi, baza sahib halında (fwList 56).
- **2 tapıntı-fix:** ① «İ hərfi tələsi» avto-map-də (header-normalizasiyaya İ→i / I→ı əvəzi — #142 dərsinin import halı) ② docNo count→MAX+1 (MS-073 dərsi).
- Harness dərsi: dc hot-reload assistant-iframe-inə düşmür — logic dəyişikliyindən sonra E2E-dən əvvəl TƏZƏ show_html.
- MOBİL ×4 sinxron (1 822 491 ×2 + bundle 1.9 MB).

## [2026-08-29 · 6] ★ S6 İMPORT İCRA OLUNDU (D-02 — v1-in son böyük borcu; sahib 3 qərarı ilə)
- **Sahib qərarları (form):** hədəf = BÜTÜN 6 reyestr (müştəri · təchizatçı · günəmuzd kateqoriyası · material · sort · əməliyyat növü) · dublikat = «YENİLƏ — yalnız boş sahələri doldur» (mövcud dəyər əzilmir) · giriş = hər reyestr tabında «İmport» düyməsi.
- **Axın (16.07 planı üzrə):** CSV faylı (FileReader) VƏ YA Excel-dən copy-paste (TSV) → ayırıcı avto (tab/`;`/`,`, dırnaq-dəstəkli CSV parser) → başlıq-sətri açarı + SÜTUN UYĞUNLAŞDIRMA (sinonim-əsaslı avto-map + əl düzəlişi selectləri) → TAM validasiya (ad ≥2/≤90 · faylda təkrar · rəqəm sahələri · sortda məhsul mövcudluğu) → önizləmə (status çipləri: YENİ / YENİLƏMƏ / BAZA-keçilir / DƏYİŞİKSİZ / XƏTA + say zolağı) → «Yaz — N qeyd». Nümunə şablon CSV düyməsi (BOM-lu, Excel açır).
- **Yazı formaları catAdd ilə EYNİ:** userRegParties / userRegWorkers / userRegMats (phi/doza→prep:1) / userRegSorts / userTasks (+userTaskNorm aktiv bağa). Baza qeydi ilə eyni ad TOXUNULMUR (keçilir, hesabatda). Audit: «import — <reyestr>: N yeni · M yeniləndi · …» + toast.
- **E2E test (canlı, snapshot-restored):** customers-ə 4 sətir → «1 yeni · 1 baza · 2 xəta» (gözlənilən), yazı `{name,tip,phone,voen}` düzgün shape-də (boşlar düşmür), audit sətri ✓, bərpa BAYT-DƏQİQ ✓, JS-ERR 0.
- **Kassa əməliyyatları importu QƏSDƏN YOXDUR** (16.07 qərarı: maliyyə semantikası riskli — 2-ci mərhələ/backend).
- MOBİL ×4: 1 817 702 ×2 (parse+round-trip PASS) + bundle 1.9 MB.
- Harness qeydi: köhnə iframe-sessiya dc-editləri görmür — E2E-dən əvvəl MÜTLƏQ təzə show_html (bu gün 2-ci dəfə təsdiqləndi).

## [2026-08-29 · 5] BÖYÜK SCRIPTED REQRESSİYA (sahib nahar fasiləsində; DOM-hadisə üsulu, snapshot-restored)
**Nəticə: 2 tam yaz-sakla axını PASS · single-open invariantı PASS · tarix-sync PASS · JS-ERR 0 · bərpa BAYT-DƏQİQ (250 473; MS-075/TA-020 test qeydləri silindi, sahibin MA-011-i yerində).**
- **Məsrəf E2E:** Tərəf (pilot-mkSel «AgroKimya MMC») + Tapşıran/Ödəyən (mkSel «Elçin Şəfa» ×2) + tarix + 55 ₼ → **MS-075 yazıldı** (bütün sahələr düz düşdü).
- **Tara-alış E2E (BUGÜNKÜ yeni kod):** kind=alis · say 4 · Hara (selTmT2) · Təchizatçı **selTmP** «Box Pak MMC» · Nisyə + **yeni dueDate sahəsi 2026-09-05** · Tapşıran → **TA-020 + SR-006** (cat «Tara — Plastik yeşik», paid:false, **dueDate düşdü** ✓, balans 481→485 canlı).
- **Single-open:** Tərəf-pilot açıq ikən mkSel fokusu → açıq panel = 1 (bu səhərki fix sübutlu).
- **Qismən (kod-trace):** Tamamla toast-guard — pending sətirdə «Tamamla» düyməsinə dərin-klik lazım idi, dayandırıldı; valid-yol MS-075 ilə sübutlu, invalid-yol tək toast-ternary-dir (parse OK). Sahibin növbəti Tamamla-sında canlı görünəcək.
- **YENİ HARNESS DƏRSLƏRİ (v6):** ① DC runtime hole-mətnini daxili node-a bükür — dropdown item seçimində `children.length===0` filtri İŞLƏMİR (boş massiv verir); mətn-bərabərliyi ilə axtar, ən dərin uyğunluğu kliklə (bubbles handler-ə çatır). ② Native select-ə dəyər yazanda `input`+`change` İKİSİNİ birgə dispatch et. ③ Addımlar-arası DOM istinadı saxlama — hər addımda təzə sorğu (köhnə node detached olur, hadisələri React-ə çatmır). ④ MessageChannel-tick yield → bir addımda tam axın mümkündür.

## [2026-08-29 · 4] 7d–7f QƏRARLARI (sahib: «araşdır, əsaslandır, özün qərar ver») + doldurma-sırası ipucu İCRA
- **7f Scouting → v2** (sahib özü dedi).
- **7e araşdırma-əsaslı qərar:** (a) **Doldurma sırası İCRA OLUNDU** — WALES standartı (Top Crop Manager / Virginia Tech / Bayer / Corteva: toz WP-WG → qarışdır → maye SC → yağ-əsaslı EC → surfaktant; etiket həmişə üstündür) — Tamamla modalının DOZA YOXLAMASI blokunda 1 sətirlik ipucu. (b) **Preparat partiya-girişi → v2, əsaslı:** real audit vərəqələri batch-№ saxlayır, GlobalG.A.P. izlənəbilirlik tələb edir — QLOBAL məqsəd üçün LAZIM OLACAQ, amma N8 lot-modelinin giriş tərəfidir (struktur işi, tələsik əlavə səhv model doğurar). (c) **«neçə ha örtdüm» → v2** — solL=suvarma-suyu konvensiyası sənədləşmədən (7c) düstur yanıltıcı olar. (d) **Qalıq-maye → BAĞLANDI** — AZ-də tələb yoxdur; Avropa sertifikat halı üçün Backlog-da global-v2 qeydi qaldı.
- **7d → BAĞLANDI, əsaslar:** ① yoxlamalarımız BLOKLAMIR (amber + məcburi səbəb) — söndürməyə ehtiyac yaradan aqressiv rejim yoxdur; ② həddlər ONSUZ DA konfiqdir (cfgNormPct · cfgFuelTol · cfgLockDate…) — tənzimləmə yolu var; ③ qayda-qayda söndürmə audit-izini zəiflədir (kilid/doza səbəbləri sertifikat auditinin materialdır); ④ rəqibdə panel BLOK-rejimlərinə görə lazdır — bizdə analoqu yoxdur. Global geləcəkdə ölkə-qaydaları fərqlənəndə hədd-konfiqlər kifayətdir.
- MOBİL ×4 sinxron. Qərarlar Backlog 7d/7e/7f sətirlərinə yazıldı.

## [2026-08-29 · 3] TƏMİZLİK BORCLARI BAĞLANDI + mobil ×4
- **Silinən gizli selectlər (3):** tara Haradan/Hara (tmFromVal/onTmFrom · tmToVal/onTmTo) + tara-alış Ödəyən (odeyenOpts kopyası) — display:none qalıqları template-dən çıxdı.
- **Silinən ölü inline-add kodu:** giParty ailəsi (giPartyOpts/IsNew/onGiNewParty/addGiParty) + matParty ailəsi (eyni 4-lük) — selGi/selMp mkSel-lə əvəzlənmişdi (28.08·17); exposure istinadları da təmizləndi (13243/13368/13370). Silmədən əvvəl tam istinad-xəritəsi grep ilə yoxlandı — qalıq istinad 0 (ağ-ekran dərsi).
- **Qalan şüurlu native-lər:** Kanal/Kateqoriya inline-add yolları (xcCatIsNew, giChanIsNew…) — hələ İSTİFADƏDƏDİR, silinmədi.
- MOBİL ×4: 1 795 396 ×2 (parse+round-trip PASS) + bundle 1.9 MB.

## [2026-08-29 · 2] 7a RƏSMƏN BAĞLANDI — Vahid sahəsi NATIVE QALIR (sahib qərarı «A»)
- Məsləhətçi mövqeyi təqdim olundu: vahid siyahısı 5-8 elementdir — axtarış dəyəri yox, catAdd paylaşılan kod riski var. Sahib A variantını seçdi: native qalır. 7a-nın BÜTÜN bəndləri bağlı (54 axtarışlı seçim + 1 şüurlu istisna).

## [2026-08-29 · 1] SAHİB SƏHƏR TURU — 7 tapıntı, hamısı işləndi (6 fix + 1 araşdırma-təsdiq)
- **№1+№3+№7 KÖK SƏBƏB:** bütün 41 data-selbox qutusunda DAİMİ inline z-index:60 — bağlı input (DOM-da sonrakı) açıq siyahının üstünə, seçilmiş «Zaur Əliyev» inputları modalın sticky-futerinin (z5) üstünə çıxırdı. FİX: helmet-də 2 qayda — `[data-selbox]{z-index:auto!important}` + `:focus-within{z-index:70!important}` — yalnız fokuslu (açıq) qutu qalxır; 41 instansa toxunulmadı.
- **№1 (iki siyahı paralel):** Məsrəf Tərəfi pilot state-də idi (xcPartyDd) — mkSel selDd ilə eyni anda açıla bilirdi. FİX: qarşılıqlı reset (mkSel onQ/focus ↔ xpH onQ/focus).
- **№2 (parsinka çoxluğu):** BUG DEYİL — FIFO partiyalarıdır; amma etiket fərqləndirmirdi. FİX: sərf-sətri seçimində yer + qiymət («Parsinka (stolba) — 475 ədəd · Quba anbarı · 7 ₼/ədəd»).
- **№4 (Sİ-060 «tamamladım, ləğv etdi»):** BUG DEYİL — audit sübutu: 28.08 13:08 yaradılıb, 13:09 sahib özü «sadwa» səbəbi ilə ləğv edib. UX dərsi işləndi: Tamamla modalında «Ləğv et»→«Bağla» (title: qeydə toxunmur) + passiv «İşi tamamla» artıq SƏSSİZ DEYİL — çatışmayanı toast deyir (fakt/sərf/sort/kassa/3 səbəb/Tapşıran, ilk çatışmayan).
- **№5 (tara Təchizatçı):** native select → axtarışlı (selTmP 'tmP'; catAdd tgt:'tm' yaz-geri; «+ Yeni təchizatçı… tam forma») — köhnə select SİLİNDİ (display:none borcu artmadı). CƏMİ 54 axtarışlı seçim.
- **№6 (nisyə «nə vaxt ödəməliyəm»):** tara alışı nisyəsinə «Gözlənilən ödəniş tarixi» (istəyə bağlı — D-18 alış pattern-i); fr.dueDate mövcud gecikmə/«BU GÜN» siqnallarına avto qoşulur.
- **MOBİL ×4:** skelet 1 797 763 ×2 (tpl 778 274 + logic 926 799, round-trip + parse-assert PASS) + iphone/telefon bundle 1.9 MB.
- ⚠ VERIFIER CRASH TUTDU (3-cü dəfə bu silsilədə): cm-etiket map-ində bağlanmamış mötərizə → logic eval FAIL, ağ ekran. Fix + mobil TƏKRAR yığıldı. YENİ QAYDA: mobil rebuild skripti artıq logic-i `new Function` ilə PARSE-ASSERT edir — sınıq logic skeletə düşə bilməz.
- QALAN (günün planından): Vahid sahəsi (catAdd) · təmizlik borcları · QA mini-reqressiya · __cleanBak2808 qərarı.
 GÜN YEKUNU — wiki tam sinxron + SABAHIN PLANI
**Bugünkü gün (möhtəşəm həcm, 27 giriş):** klik-tur 6/6 + 4 sual-cavab · telefon real-cihaz testi ✓ · tarix-təqvim turu 5/5 + 3 tapıntı fix (detal tarix-redaktəsi · jurnal sırası · 20265-il) · retro-çip · DÖVR KİLİDİ TAM (araşdırma-əsaslı, R-52) · N8/N9 + Tara+N5 turları kod-trace ilə BAĞLANDI · test-data təmizliyi (16 qeyd, ehtiyat nüsxə __cleanBak2808) · lisenziya açar axını (birdəfəlik+endirmə, R-50/R-51) · **7a TAM: 53 axtarışlı seçim, 6 raund, 2 verifier-crash fix (payExecOpts · lotSortSelOpts TDZ)** · MOBİL ×4 gün ərzində 8 dəfə sinxron.

**SABAHIN PLANI (29.08):**
1. **Sahib səhər turu (~10 dəq):** F5 → 53 seçimdən əsas axınları gəz (Yeni əməliyyat tam dolduruş · Tamamlama+sərf · Tara qəbzi · Yeni əkmə · Yeni kvartal) — təzə rejimlərdə reqressiya ovu; telefona təzə faylı at.
2. **Vahid sahəsi** (generik catAdd modalında) axtarışlıya keçsin — 7a-nın son qalığı [ehtiyatlı: generator bütün reyestr formalarına təsir edir].
3. **Təmizlik borcları:** tara from/to + tmAlisOdeyen display:none select qalıqları · ölü __new inline-add kodları (giPartyIsNew və s.) · __cleanBak2808 taleyi (sahib təsdiqi ilə sil).
4. **QA mini-reqressiya** 7a üzərində: hər formada 1 qeyd tam yaz-sakla (crash 2 dəfə turşuduğu üçün) + boş-ekran smoke.
5. Sonra növbədə: 7d–7f MVP qərarı (sahibdən) · «ayı bağla» sihirbazı · scouting modulu · mobil «iç-içə» skrinşotları (sahib göndərəndə).

## [2026-08-28 · 26] verifier 2-ci CRASH tapıntısı FİX — TDZ (lotSortSelOpts)
- 6-cı raundda lot-sətir sel-i öz siyahısına təyindən ƏVVƏL istinad edirdi (TDZ) → ağ ekran. Fix: lot və rg sel-ləri siyahını inline qurur (lotSortOptsAll/plantSortOpts — hər ikisi builder-dən YUXARIDA). 5 istinad üçün avtomat TDZ-yoxlaması yazılıb keçdi (def<ref index təsdiqi).
- DƏRS (2-ci dəfə təkrarlandı): renderVals-a yeni istinad əlavə edəndə const-un MÖVQEYİ yoxlanmalıdır — exposure adları və aşağıda təyin olunan listlər builder-lərdə birbaşa işlədilməməlidir.
- Mobil ×4 + bundle-lar fix-lə TƏKRAR yığıldı.

## [2026-08-28 · 25] 7a — 6-cı raund: SORT/MƏHSUL selectləri HƏR YERDƏ axtarışlı (+9, CƏMİ 53)
- Keçənlər: Maya-izahat sort FİLTRİ (selMyS) · Yeni kvartal Meyvə (selKvP; redaktədə kilidli-oxu variantı — köhnə disabled-select əvəzi) · lot sətir sortu (ln.sel) · yığım-tamamlama sort sətirləri (cs.sel) · əkmə-interval sort-fərqləndir (rg.sel) · iş qeydi sətir sortu (q.sortSel) · xərc-bölgü sətir sortu (l.sortSel).
- MOBİL ×4 + bundle-lar yeniləndi.

## [2026-08-28 · 24] 7a — 5-ci raund (sahib 2 rəyi): Əkmə Məhsul+Sort axtarışlı · kvartal sıralaması QLOBAL möhürləndi
- ① «Yeni əkmə» Məhsul (selPlP) + Sort (selPlS) axtarışlı seçimə keçdi.
- ② Qalan qarışıq-sıralı kvartal siyahıları da kvOptsSorted-ə bağlandı: Sahə-işləri jurnal FİLTRİ (fwKvOpts — sahibin skrinşotu) + aqro-tapşırıq modalı (agKvOpts). myKvOpts onsız da sıralı idi. QİYMƏT: kvartal siyahısı İNDİ HƏR YERDƏ bağ-bağ + nömrə-sıralı gəlir.
- CƏMİ 44 axtarışlı seçim. MOBİL ×4 + bundle-lar yeniləndi.

## [2026-08-28 · 23] 7a — 4-cü raund (sahib 2 rəyi): 2-KLİK problemi + aşağı-uzanma LƏĞV
- **2-klik kök səbəb:** görünməz fixed-overlay ilk kliki udurdu (bağlayırdı, seçmirdi). 41 overlay SİLİNDİ; kənar-klik indi document-pointerdown tutucusundadır (_selOut) — hadisə udulmur: eyni klik həm köhnə siyahını bağlayır, həm yeni hedəfi seçir. Konteynerlər data-selbox markeri aldı (41 yer).
- **Aşağı-uzanma:** modal formalarındakı 19 flow-dropdown üzən absolute panelə çevrildi (məzmunu itələmir; modal kənarında kəsilmə riski qəbul edildi — sahib seçimi).
- MOBİL ×4 + bundle-lar yeniləndi. QEYD: run_script ilə template red. — dc-runtime kopiyası ilə fərq mümkündür; növbəti dc_html edit öncə təzə oxu tələb edir.

## [2026-08-28 · 22] 7a — 3-cü raund (sahib 4 rəyi): iş-növü · əkmə-kvartalı · 5-option hündürlük · KVARTAL SIRALAMASI
- ① İş qeydi İŞ NÖVÜ sətirləri axtarışlı (q.taskSel, 'opt'+i; «+ Yeni əməliyyat növü…» catAdd task qi write-back ilə) ② dropdown hündürlüyü hər yerdə 200px (~5 option) ③ «Yeni əkmə» kvartalı axtarışlı (selPlK) ④ **kvOptsSorted** — bütün kvartal siyahıları az-locale+numeric sıralı (Alma bağı 1→2→3→4 → Şaftalı 1→2→3; əvvəl yaranma sırası qarışıq gəlirdi) — op-sətir · xərc-bölgü · sərmayə · yanacaq · ziyan · əkmə.
- CƏMİ: 42 axtarışlı seçim. Qalıq: 1 köhnə hündürlük (davamiyyət çox-seçimli siyahısı 220px — o başqa patterndir, toxunulmadı).
- MOBİL ×4 yeniləndi.

## [2026-08-28 · 21] 7a — 2-cİ RAUND (sahib siyahısı: sort · kvartal · vahid · günəmuzd · tara-yer) — +10 seçim, CƏMİ 39
- **Keçənlər:** Gəlir sort (selGiS) · Sərmayə obyekt/kvartal (selSrK) · Yanacaq-verilmə kvartal (selFuK) · Ziyan kvartal (selZyK) · Tara Haradan+Hara (selTmF/selTmT2 — yer+tərəf qarışıq siyahı, sahib: «getdiyi yerlər çox ola bilər») · İş qeydi kvartal SƏTİRLƏRİ (q.kvSel, 'opk'+i) · Günəmuzd kateqoriyası SƏTİRLƏRİ (w.whoSel, 'ww'+i — +Yeni işçi modalı wi write-back ilə) · Xərc-bölgüsü kvartal sətirləri (l.kvSel, 'xck'+i, qrup-seçimlər daxil).
- Tara from/to köhnə selectləri display:none saxlanıldı (təmizlik borcu, təsirsiz).
- **Vahid seçimi KEÇMƏDİ [səbəb]:** vahid selectləri generik reyestr-modalının (catAdd) daxilindədir — ora toxunmaq bütün reyestr formalarını riskə atar; ayrıca səliqəli iş kimi Backloga.
- **MOBİL ×4:** 1 732 221 ×2 (round-trip PASS) + iphone/telefon 1.8 MB.

## [2026-08-28 · 20] verifier CRASH tapıntısı FİX — payExecOpts
- 28.08·19 instanslarından selPwO mövcud olmayan lokal `payExecOpts`-a istinad edirdi (o yalnız exposure-də inline hesablanır) → renderVals atırdı, BÜTÜN app ağ ekran. Fix: `(payDirIn?qebulOpts:odeyenOpts)` inline. DƏRS: yeni instans əlavə edəndə istinad olunan adın LOKAL const olduğunu yoxla — exposure açarları lokal deyil.
- Mobil ×4 + iphone/telefon bundle düzəlişlə TƏKRAR yığıldı (sınıq versiya telefona düşmədən əvəzləndi).

## [2026-08-28 · 19] 7a — TAM AUDİT + 29 SEÇİM axtarışlı oldu (sahib: «proqramı 0-dan oxu, hamısını əvəz et»)
- **mkSel class metoduna köçdü** ({v,label} dəstəyi; '__newW'/placeholder süzgəci; bir açıq dropdown selDd+selQ).
- **Yeni keçənlər (flow-dropdown — modal skrollunda kəsilmə yox, davamiyyət-pattern):** Ödəniş modalı Tapşıran+İcraçı · Tamamlama-haqqı Tapşıran+Ödəyən · Maaş modalı Tapşıran+Ödəyən · Yanacaq-alış Tapşıran+Ödəyən · Tara-alış Tapşıran+Ödəyən (köhnə select display:none qaldı — bilərək) · Transfer İstəyən+Təhvil-verən · Texnika modalı Sürücü · Ziyan Material · TAMAMLAMA SƏRF SƏTİRLƏRİ material seçimi (sətir-sətir, 'cm'+i açarı). Əvvəlki 15-lə birlikdə CƏMİ 29.
- PİLOT etiketi çıxarıldı. Şüürlu qalan native-lər: sort/kvartal/kateqoriya/vahid kİçİK siyahıları + tara yer-seçimləri (qarışıq f:/p: kodları) + günəmuzd kateqoriya sətirləri — «bu tip» (böyük ad-siyahısı) deyillər.
- **MOBİL ×4:** tpl 763 757 + logic 921 386 → 1 720 332 ×2 (round-trip PASS) + iphone/telefon 1.8 MB.

## [2026-08-28 · 18] 7a TAM YAYILMA (sahib: «hər yerdə dedim») — 15 axtarışlı seçim + «+ Yeni işçi» MƏRKƏZİ + MOBİL ×4
- **Axtarışlıya keçən 15 yer:** Məsrəf Tərəf+Tapşıran+Ödəyən · Gəlir Müştəri+Qəbul-edən · Sərmayə Tərəf+Tapşıran+Ödəyən · Anbar-alışı Material+Təchizatçı+Tapşıran+Ödəyən · Kassa Tapşıran+Ödəyən+Qəbul-edən.
- **«+ Yeni işçi əlavə et…» MƏRKƏZİ:** _persOptsFor və _fuPersOpts siyahılarının sonuna çıxdı — BÜTÜN şəxs-selectlərində var (ödəniş · tamamlama-haqqı · maaş · yanacaq · tara-alış · transfer modalları daxil); seçim document-səviyyəli _newWGuard-da tutulur (stopPropagation → dəyər sahəyə yazılmır), işçi modalı açılır — heç bir handler-ə toxunulmadı.
- **Şüürlu sərhəd [texniki səbəb]:** MODAL-lardakı şəxs-selectləri (ödəniş · tamamlama · maaş · yanacaq · tara · transfer) native qaldı — .agri-modal-card overflow-y:auto absolute dropdown-u KƏSİR; onlara «+ Yeni işçi» opsiyası mərkəzdən düşdü. İstənilsə v2: portal-dropdown.
- Köhnə __new inline-add yolları (giPartyIsNew və s.) ölü kod qaldı. Tamamlama sərf-sətri material seçimi nəzərdən keçmədən qaldı (dəyişkən sıra).
- **MOBİL ×4:** tpl 744 000 + logic 918 942 → 1 697 312 ×2 (round-trip PASS) + iphone/telefon 1.8 MB.

## [2026-08-28 · 17] 7a YAYILMA — axtarışlı seçim 5 yerdə + MOBİL ×4 (günün 3-cü batch-i)
- **_mkSel generatoru** (bir açıq dropdown: selDd+selQ; 50-lik süzgəc; sticky add-sətri; × təmizlə; quick-add ≥20 hərf / tam-forma modalı).
- **Keçən selectlər:** Məsrəf Tərəf (pilot) · GƏLİR Müştərisi (catAdd customer tgt gi) · SƏRMAYƏ Tərəfi (tgt sr) · ANBAR ALIŞI Təchizatçısı (tgt mat) · ANBAR ALIŞI Material seçimi (yalnız tam-forma — vahid/doza/PHI lazımdır). Köhnə __new inline-add yolları ölü qaldı (zərərsiz).
- **QALAN (növbəti təsdiqdə):** şəxs-selectlərinə «+ Yeni işçi» yalnız Məsrəfdədir — sərmayə/gəlir-qəbul/ödəniş formalarına yayılması ayrı addım; Tamamlama sərf-sətirlərinin material seçimi (indeksli sıra) v1-də toxunulmadı.
- **MOBİL ×4:** tpl 729 729 + logic 916 766 → 1 680 305 ×2 (round-trip PASS) + iphone/telefon 1.8 MB — günün HAMISI (kilid+retro+lisenziya+7a) mobildə.

## [2026-08-28 · 16] 7a pilot — sahibin 3 rəyi İCRA OLUNDU («eladi tətbiq edək» təsdiqi ilə)
- ① Dropdown sırası: uyğun seçimlər ƏVVƏL, add-sətri SONDA (sticky bottom — skrollda da görünür).
- ② Boş axtarışda da add görünür: «+ Yeni təchizatçı əlavə et… (tam forma)» → supplier catAdd modalı (tgt:'xc' yaz-geri); ≥2 hərf yazılıbsa sürətli yol qalır (_addParty).
- ③ Tapşırıq verən · Ödəyən · Texnika selectlərinə «+ Yeni…» opsiyası (yalnız MƏSRƏF formunda — pilot hələ yayılmayıb): işçi → catAdd worker modalı (Aylıq maaşlı default; tgt xcTaps/xcOdeyen yaz-geri); texnika → mövcud mxAdd modalı (mxFromXc bayrağı — yaranan texnika xərcə AVTO bağlanır).
- ⚠ Açıq sual (D-10): Ödəyənə yeni yaradılan işçi «Kassadan ödəyər» icazəsi olmadan yazılır — icazə süzgəci ilə toqquşma mümkündür; sahibə göstəriləndə danışılacaq.
- NÖVBƏTİ: sahib bu 3 düzəlişi təsdiqləyəndə pattern-in yayılması (gəlir müştərisi · material · kvartal · ödəniş/yanacaq/tara tərəfləri) + mobil batch.

## [2026-08-28 · 15] 7a PİLOT — Məsrəf «Tərəf» axtarışlı seçimə keçdi (sahib: «bir selecti test kimi görüm»)
- Pattern = işçi-dropdown: input yaz→süzül→kliklə seç; seçilmiş ad inputda, × ilə təmizlə; siyahıda olmayan adı yazanda yaşıl «+ «X» — yeni təchizatçı kimi əlavə et» sətri (köhnə __new yolu əvəzi); overlay-klik bağlayır; maks 50 nəticə. «AXTARIŞLI — PİLOT» mavi etiketi qoyuldu.
- Bəyənilsə yayılacaq siyahı (7a): gəlir müştərisi · sərmayə tərəfi · material seçimi (tamamlama+alış) · texnika · kvartal · ödəniş tərəfi · yanacaq/tara tərəfləri. Mobil paritet yayılmadan sonra bir dəfəyə.

## [2026-08-28 · 14] TEST-DATA TƏMİZLİYİ (sahib əmri) — 16 qeyd silindi, tam ehtiyat nüsxə var
- Silinənlər (canlı localStorage-da, hesabatla): texnika 1 («asdwa»+servis qeydləri) · iş növü 1 («Iple baglama» dubleti + cfg/norm açarları) · material 2 + anbar sətri 2 + ziyan 3 (QA-Orphan ailəsi, matDeltas açarları ilə) · maliyyə 1 (MS-073, 1 ₼ sınaq) · sahə işi 6 («Ləğv: Test/tes/dwa/awddwa/dwawd…» zibil-səbəblilər).
- **Ehtiyat nüsxə:** silinmədən əvvəlki TAM data brauzerdə `__cleanBak2808` açarında — «geri qaytar» deyilsə bərpa olunur. QEYD: doc-№ ardıcıllığı count-əsaslıdır — MS-073 silindiyi üçün gələcək bir MS nömrəsi təkrarlana bilər (prototip riski, qəbul edildi).
- Mobil skrinşotlar sahib qərarı ilə SONRAYA qaldı.

## [2026-08-28 · 13] KÖHNƏ TURLAR BAĞLANDI — N8/N9 + Tara+N5 (sahib: «mənim yerimə klik et» → kod-yoxlama üsulu)
- **Üsul:** canlı datada probe-klik əvəzinə HƏR gözləntinin arxasındakı qayda kodda izləndi (grep-trace) — data risksiz, məntiq zəmanətli; vizual tərtibatı sahib 13–14.08 raundlarında onsız da görüb.
- **N8/N9 D+E (8/8 PASS):** close-modal qalıq+ziyan-dəyəri ilə · baglandi statusu + avto «Lot qalığı» ziyanı + kassa toxunulmaz · bağlı lot xcLotAddOpts-dan çıxır + köhnə bağlantıda «YEKUN — bağlıdır!» blok · gi-tövsiyə yalnız açıq lotlar · Sahib-only (render+funksiya iki qat) · reopen ≥3 hərf + avto-ziyan silinməsi + reopened[] tarixçəsi · təkrar-bağlama ziyanı cari qalıqla təzədən yazır.
- **Tara+N5 (bütün qruplar PASS):** alış→avto SƏRMAYƏ (9210) · FIFO _bCons · depozit iz + açıq-depozit tutuşdurması (9186) · «onlarda qaldı» pendingTaraMove imtina-toast · itki→avto ziyan (9215) · balans-aşım blokları (9185, 12191) · partiya kartı canlı + çəki bölgüsü (12331).
- Hər iki tur faylına «BAĞLANDI 28.08» banneri qoyuldu. Qərar: bundan sonra tur-təsdiqi istəyəndə əvvəl kod-trace təklif edəcəm.
- QALAN: test-data təmizliyi (sahib əmri) · mobil «iç-içə» skrinşotları.

## [2026-08-28 · 12] TARİX-TƏQVİM TURU BAĞLANDI (5/5 ✓, sahib: «hamısın eledim işləyir»)
- 16.08 «37 input → sərbəst+data-dval» düzəlişi SAHİB TƏSDİQLİ oldu — Backlog 16.08 bənd 3-ün tarix-test yarısı qapandı. Turdan çıxan 3 tapıntı (detal-redaktə · sıralama · 20265) elə bu gün düzəldilmişdi (28.08·5).
- Sırada: N8/N9 turu (açıldı) → Tara+N5 → test-data təmizliyi.

## [2026-08-28 · 11] MOBİL ×4 REBUILD — lisenziya+açar daxil (günün 2-ci batch-i)
- tpl 724 080 + logic 910 767 → skelet ×2 (1 668 416 bayt; round-trip PASS) + iphone/telefon bundle 1.8 MB. Yığına daxil: bağ menyusunda «Lisenziya» sətri · 2-rejimli modal · açar aktivləşdirmə (birdəfəlik, endirmə qaydası ilə) · Handoff R-50–R-52 əddəbi.
- Desktop≡mobil PARİTET yenidən tamdır.

## [2026-08-28 · 10] lisenziya açarı: BİRDƏFƏLİK + endirmə qaydası (sahib rəyi «qaydasındadır» + dələduzluq qeydi)
- **Birdəfəlik açar (sahib tələbi):** istifadə olunan açar userUsedKeys-də persist olunur; təkrar cəhd → «bu açar artıq istifadə olunub». Ssenari: sahib artırıb açarı dosta ötürür — ikinci bağda işləmir. QEYD kodda açıq yazılıb: real qoruma SERVER-dədir (açar müştəri hesabına bağlanır); localStorage variantı nümayişdir.
- **Endirmə açarı (sahib istəyi «4-ə ensin»):** açar artıq hər istiqamətdə işləyir; yeganə sərhəd — limit aktiv bağ sayından az ola bilməz; eyni limitə açar → «dəyişiklik etmir» xətası.
- Sahib canlı test etdi: artırma+endirmə ✓. Mobil batch hələ gözləyir (28.08·9 ilə birgə).

## [2026-08-28 · 9] BAĞ-LİMİT LİSENZİYA v2 — açarla artırma + lisenziya görünüşü (sahib: «bununla davam edək»; form doldurulmadı → default qərarlar məndən)
- **Default qərarlar (form əvəzi):** artırma yolu = əlaqə + LİSENZİYA AÇARI nümayişi · görünüş yeri = bağ menyusunda «Lisenziya» sətri (Tənzimləmələr kartı yox — bağ=lisenziya vahidi, menyu təbii yerdir) · müddət = birdəfəlik (abunə v2) · qiymət göstərilmir («zəng») · deaktiv-bağ yolu yoxdur (limit=farms.length).
- **Kod:** cfgFarmLimit override (persist+loader validator; default license.farmLimit=5) · bağ menyusunda «Lisenziya · N/M bağ» sətri (limit dolmamış da açılır) · modal indi 2 rejim: dolu=«Bağ limitiniz dolub» / açıq=«Lisenziyanız» (fakt mətni) · modala AÇAR blok: format AGRI-XXXX-N (N=yeni limit), format/kiçik-limit xətaları sətir-altı, uğurda persist+audit («lisenziya yeniləndi: 5 → 8»)+toast; demo açar modalda yazılıb (AGRI-K7M2-8).
- Mobil rebuild bu dəyişikliyi HƏLƏ almır — sahib rəyi gözlənilir, sonra batch (28.08·8 üstündn).

## [2026-08-28 · 8] MOBİL ×4 REBUILD — 28.08 bütün yığını telefonda
- tpl 722 482 + logic 907 963 → skelet ×2 (agri-mobil + safari-src, 1 663 949 bayt; tpl/logic round-trip PASS) + iphone bundle 1.7 MB + agri-mobil-telefon.html (sahibin endirdiyi fayl) yeniləndi. support.js sinxron idi.
- Yığına daxil (28.08 günü): dup-guard · jurnal tarix-sıralaması · 5-rəqəmli il kəsici · fd tarix-redaktəsi · retro-çiplər · DÖVR KİLİDİ (tam əhatə) · anbar-CSV təmiz qiymət · alt-izah təmizliği.
- Sahib dövr kilidini desktopda test etdi ✓. Açıq: «iç-içə girən yerlər» skrinşotları (mobil) — gələndə düzəliş.
- Mobil paritet borcu BAĞLANDI.

## [2026-08-28 · 7] DÖVR KİLİDİ TAM (sahib: «v2-ni gözləmə, yarımcıq qalmasın» + web-araşdırma təsdiqi)
- **Araşdırma:** NetSuite (AR/AP/Payroll modul-modul kilid), Zoho Books (edit+delete qadağası), Business Central (anbarın backdated qeydləri də bağlı; geİkmiş düzəliş CARİ dövrə düşür), QuickBooks (closing date + parol; void da qadağan) — real praktikada kilid PULA TƏSİR EDƏN HƏR ŞEYİ örtür.
- **28.08·6-nın üstünə ƏLAVƏ guard-lar (lockBad→toast):** ziyan (zySave) · anbar alışı (matSave) · yanacaq alış/verilmə/sayım (fuBuySave·fuGiveSave·fuCntSave) · tara qəbzi + tara sayımı · davamiyyət (attSave) · iş tamamlanması (confirmFinalize — işin öz tarixi ilə; sərf/yığım bağlı dövrün mayasını dəyişməsin) · iş ləğvi (fwcConfirm) · kassa əməliyyatları (ksSave) · anbar transferi (matXferSave, bugünün tarixi ilə). Modal izahı tam siyahı ilə yeniləndi.
- **Əhatədən kənarda qalan (şüürlu):** lot yaratma/bağlama (xərclər mənbədə bağlıdır) · reyestr redaktələri (tarixsiz) · aval qeydlər. Backlog 11 «v2» bu bloku çıxmaqla yalnız «ayı bağla» sihirbazına daralır.
- Mobil paritet borcu qalır (kilid + retro-çip mobildə yox).

## [2026-08-28 · 6] retro-tarix çipi + DÖVR KİLİDİ v1 (sahib təsdiqi: «tovsiyyə etdiklərini ele… aylıq hesabatın bağlanmasın edek»)
- **Qərar yolu:** sahibin «boş+required tarix» ideyası arqumentlə RƏDD edİldİ (ən tez-tez hal=bugün; əl yazısı=daha çox səhv; 1C/QB standartı default-bugün) — sahib qəbul etdi. Saxladıqdan-sonra tarix redaktəsi QALIR (sahib: ləğv+yenidən artıq işdir).
- **Retro-çip:** 4 yaratma formasında (gəlir · məsrəf · sərmayə · sahə işi) tarix bugündən əvvəl seçiləndə amber «Keçmiş tarixə yazırsınız: 13.08.2026 (15 gün əvvəl)» (_retroStrOf).
- **Dövr kilidi v1:** cfgLockDate (persist+loader validator). UI: Maliyyə tab sırasının sağında kilid çipi (boş: «Dövr kilidi» boz-daşlı; dolu: amber «Kilid: 31.07.2026») → modal: izah + date + «Keçən ayın sonu» preset + «Kilidi götür»; yalnız Sahib yaza bilir (başqa rola amber qeyd + boz düymə), audit «dövr bağlandı/kilid götürüldü».
- **Enforcement v1 (lockBad ≤ kilid tarixi → toast+block):** giSave · xcSave · srSave · paySave · fcConfirm (fin/alış/ödəniş ləğvi) · opSave · fd tarix-redaktəsi (hər iki uç: köhnə və yeni tarix).
- **v2-yə qalan (bilərək):** ziyan qeydi, tamamlama (bağlı dövrə aid gözləyən işin təsdiqi), anbar alışı, tara/yanacaq hərəkətləri, davamiyyət — kilid yoxlaması yoxdur. Mobil paritet borcu artır (retro-çip+kilid mobildə yox).

## [2026-08-28 · 5] tarix-təqvim turundan 3 tapıntı DÜZƏLDİ (sahib skrinşotları)
- **#1 Maliyyə detalında tarix redaktəsi:** detal modalı tam oxu idi — istifadəçi qeydlərində (userFin, ləğv-olmayan) «TARİXİ DÜZƏLT» bloku: date input + «Tarixi saxla»; guard — yeni tarix hədəfli ödənişdən gec ola bilməz; audit «tarix dəyişdi» + toast. Məbləğ/tərəf QƏSDƏN bağlı (FIFO/maya zənciri) — «Ləğv + yenidən» yolu qalır; avto/demo/ləğv qeydlərdə boz izah sətri.
- **#2 Sahə işləri jurnal sırası:** yaradılış ardıcıllığı idi (13.08-ə yazılan yeni iş 27.08-lərin üstündə) → gözləyənlər üstdə, qalanlar İŞ TARİXİ ilə yenidən-köhnəyə (fwOrdered).
- **#3 5-rəqəmli il («20265»):** bütün 37 date inputu mərkəzdən örtən capture-listener (_yr4) — il 4 rəqəmə kəsilir, React düzəlmiş dəyəri oxuyur.
- **Mobil paritet borcu (artır):** dup-guard + bu 3 düzəliş mobildə yoxdur.
- Tur 1–2/5 ✓ (yazarkən donma yoxdur); 3–5 gözləyir.

## [2026-08-28 · 4] tarix-təqvim təsdiq-turu AÇILDI
- `hesabat/Klik-tur Tarix-təqvim - 2026-08-28.dc.html` — 5 addım (yeni qeyddə əllə yazma · redaktə · sahə işi tarixi · aralıq filtrləri+tərs-aralıq · davamiyyət günü). 16.08 «37 input → sərbəst+data-dval» düzəlişinin sahib təsdiqi üçün ([[Backlog]] Çərşənbə bənd 3-ün 1-ci yarısı). Sonra: N8/N9 turu.

## [2026-08-28 · 3] telefon real-cihaz testi ✓ (iPhone · Chrome+Safari)
- Bundle linki ilə açıldı (`mobil/agri-mobil-telefon.html`). **Scroll/toxunma qaydasındadır** (sahib təsdiqi).
- **Açıq nit:** «iç-içə girən yerlər var» — sahib sonra konkret ekranları göstərəcək; düzəliş o zaman.
- Qalan böyük addımlar: köhnə təsdiq-turlar (tarix-təqvim · N8/N9 · Tara+N5) → bağ-limit dizaynı.

## [2026-08-28 · 2] klik-tur BİTDİ (6/6) + sahibin 4 sualı + mini-düzəlişlər
- **Tur nəticəsi (sahib ekran-sübutları):** ③ anbar-CSV Excel-də düzgün açılır (BOM+«;») ④ fertiqasiya iş növü siyahıda ⑤ doza-sağlamlıq: 36L sərf / 2L məhlul → «fiziki mümkün deyil» amber + səbəb məcburi İŞLƏYİR ⑥ müayinə-siqnalı: «29.08.2026 — 1 gün qalıb» amber kartda. 1–2 dünən canlı təsdiqlənmişdi → TUR TAM.
- **Sual-cavab:** (a) sistem iş növləri (10 baza) SİLİNMİR — sil/redaktə yalnız istifadəçi növlərində, baza yalnız DEAKTİV edilə bilir. Agromanager paraleli: müalicə tipləri sabit sistem siyahısı (ad dəyişmir), TimeRegistration fəaliyyətləri sərbəst ad+redaktə. (b) l/ha·kq/ha normaları VAR — material kataloqunda dozaN+dozaU (ml/100L · q/100L · l/ha · kq/ha), l/ha tamamlamada kvartal sahəsi ilə yoxlanır (cərgə intervalı varsa yalnız o sahə).
- **Düzəlişlər:** ① «L/m-saat» → «L/motor-saat» — sahib GERİ QAYTARDI (28.08: «bu formada qalsın»), yalnız izahı verildi: L/m-saat = litr/motor-saat ② Yeni texnika modalı: 4 alt-izah SİLİNDİ (müayinə·baraban·sürücü·alt-paraqraf); sürücü boş-siyahı ipucu select-in boş opsiyasına köçdü ③ anbar-CSV: Qiymət sütunu təmiz rəqəm («2.00 ₼/m»→«2», vergüllü onluq; başlıq «Qiymət (₼/vahid)»), «—»→boş, orphan sütunu BƏLİ/boş — Excel cəmləyə bilir ④ iş-növü DUBLİKAT QORUYUCUSU (diakritik-normalizə, «İplə bağlama»≈«Iple baglama»): quick-add mövcudu seçir (toast), katalog-modalda yaradılma və ad-dəyişmə bloklanır. Mövcud «Iple baglama» QA-zibili QALIR (sahib: QA-data «özüm deyəcəm») — Reyestr → Əməliyyatlar-dan silinə bilər.
- **Mobil paritet borcu:** dup-guard mobildə yoxdur (texnika modalı mobildə yoxdur; quick-add yolu yoxlanmalı).

## [2026-08-28 · 1] gün-açılışı | uploads köhnə surət SİLİNDİ + Backlog sinxron + klik-tur qalıqlarına start
- **Sahib form-qərarları:** ① klik-tur qalıqlarına başlanır (sahib klikləyir, assistant düzəldir) ② uploads köhnə surət SİL ③ QA test-datası QALIR («özüm deyəcəm») ④ Backlog sinxron ET.
- **Silindi (27.08·17 insident mənbəyi):** `uploads/Master prompta əsasən prototip/` içindən `agri FMS.dc.html` + `agri-mobil-test.html` + `support.js`(+bak). Wiki, CLAUDE.md və çıxarış ekranları TOXUNULMAZ qaldı. Canonical fayl: kökdəki `agri FMS.dc.html`.
- **Backlog sinxron:** #8 qlobal kontrast ☑ (27.08-də icra olunmuşdu — 81 yer, tick düşməmişdi); bənd 2 yeniləndi (№6 işlənib, klik-tur 28.08 başlandı); frontmatter tarixləri.
- **Gündəm:** `hesabat/Klik-tur 27.08 axşam - qalıqlar.dc.html` sahibə açıldı — 6 bənd üzrə tur.
- **Düzəliş (sahib haqlı çıxdı):** tur 1–2 (orphan çipi + qismən-bölgü) 27.08 19:06-da CANLI EDİLMİŞ imiş — localStorage/audit sübutu («2 ədəd → Quba Bağı anbarı»; 3-ü yararsizda). Tur 4 addıma endirildi (anbar-CSV · fertiqasiya · doza-sağlamlıq təkrarı · müayinə-siqnalı) — bunların izi YOXDUR (test-texnika 0, CSV/fertiqasiya auditsiz).

## [2026-08-27 · 22] çıxarış-N6 nəticələri | Müşahidə/Teeltfiche/Nəzarət açıldı + N5 [Ehtimal] DÜZƏLİŞİ — çıxarış silsiləsi bağlandı
- **№6 gəldi** (`hesabat/Agromanager çıxarış N6 - nəticələr.md` + 12 ekran; AZ-N6 datası silindi — QİSMƏN, aşağıda): ① Müşahidə = ad + GPS-nöqtələr + rəqəm + radius; zərərverici kataloqu YOXDUR (semantika istifadəçidə) — bizə də sadə başlanğıc yetər; heatmap 5-rəng əfsanəsi hazır UX nümunəsi. ② Foto KAMPANİYA səviyyəsində (nöqtəyə bağlanmır — zəiflik, biz nöqtə-səviyyəli edərik). ③ Müşahidə→müalicə körpüsü YOXDUR — bizdə olsa FƏRQLƏNDİRİCİ. ④ Teeltfiche = yalnız çiləmə-jurnalı kəsimi (gübrə/yığım/müşahidə/xərc YOX) — bizim kvartal-pasport ideyası ondan GENİŞDİR; PDF/Excel server-side + tarix-aralığı parametrli (pasport üçün yanaşma nümunəsi). ⑤ **AKTİV MADDƏLƏR bloku (kq/ha, cəmi kq)** — sertifikat/qalıq auditinin əsas rəqəmi, bizdə tam yoxdur → namizəd. ⑥ **N5 [Ehtimal]-ı SƏHV idi — düzəldildi:** qaydalar 6/7 AÇIQ imiş; boş olan DATA-dır (AZ preparat kataloqunda icazə №/doza/PHI boş, qlobal paylaşılan reyestr — yazmaq təhlükəli, qəsdən toxunulmadı). Nəticə: nəzarət motoru AZ bazarında Agromanager-də də İŞLƏMİR → bizim yol: əl-doldurulan limit cədvəli (doza·interval·PHI) — R-36 xətti ilə üst-üstə düşür. ⑦ **Soft-delete dərsi:** silinmiş qeyd birbaşa URL-lə hələ açılır («sildim deyib silmirsən») — bizim tombstone davranışına əks-yoxlama: silinmiş qeydə birbaşa giriş də bağlı olmalıdır.
- **Backlog 7f açıldı** (gələcək-modul namizədləri, MVP-dənkənar). Çıxarış silsiləsi (№1–№6) BAĞLANDI — dizayn-blokedici heç nə qalmadı.

## [2026-08-27 · 21] gün-yekunu | 27.08 sessiyası bağlandı — sabah üçün bərpa nöqtəsi
- **Bugünkü tam yekun (·5→·20):** Sİ-yanacaq #5 + E2E · MOBİL ×4 (pusher v3 blank-fix) · Handoff §N3 (R-46–49) + QA #154–157 · nit-yığın 9 bənd (kontrast 81 yer · ikon 32/44 · tt-unit · müayinə-tarixi 14g · baraban · 1900-amber · işçi-bağ etiket · orphan-qısayol · kassa-blok yoxlandı) · nit-qalıqları (anbar-CSV+orphan sütunu · 527→90 limit · mobil 16px) · Agromanager №3/№4/№5 çıxarışları emal (fertiqasiya=növ təsdiqi; suvarma+yanacaq=fərqləndirici; R-36 inline ÜSTÜN; 7c/7d/7e namizədləri) · fertiqasiya iş növü · orphan «diqqət» çipi + «anbara qaytar»/«ziyan yaz» birbaşa modallar + QİSMƏN bölgü (FIFO split) · «hər çənə ~X» ipucu (7d icra) · doza susqunluğu bağlandı (sağlamlıq + «norma yoxdur» sətri) · səhv-fayl diaqnozu (uploads köhnə surət!).
- **SABAH İLK:** ① sahib klik-tur qalıqları: qismən-bölgü modalları (3 ziyan/2 anbar) · doza sağlamlıq (36L/2L → amber+səbəb) · «hər çənə» ipucu · fertiqasiya növü · anbar-CSV · müayinə-siqnalı ② №6 çıxarış nəticəsi gəlsə wiki-yə işlə ③ telefon real-cihaz (toxunma hissi).
- **SONRA (sahib seçimi):** köhnə təsdiq-turlar (tarix-təqvim · N8/N9 · Tara+N5) / 7e çıxarış-dərsləri formu / bağ-limit lisenziya dizaynı.
- **Təmizlik borcları:** QA test-datası («saxla» rejimində) · QA-Orphan fixture qalıqları (2-si anbarda «QA-Orphan sınaq materialı», bir hissə yararsızda/ziyanda ola bilər — sahib bitirəndə sil) · «Test derman» + test-texnikalar (sahib yaradıb) · uploads-dakı köhnə surət (sahib qərarı: sil ya saxla).
- **Diqqət:** sahib DÜZGÜN fayl kökdəki `agri FMS.dc.html`-dir — uploads içindəki surəti AÇMASIN (27.08·17 dərsi).

## [2026-08-27 · 20] klik-tur-7 #3 | Doza SUSQUNLUĞU bağlandı: sağlamlıq yoxlaması + «norma yoxdur» sətri
- **Sahib tapıntısı:** 2 L məhlula 36 L sərf — heç nə çıxmırdı. Kök səbəb: «Test derman» kataloq qeydində dozaN/dozaU YOXDUR → R-36 yoxlaması səssiz ötürdü (susqunluq = görünməz boşluq).
- **Fix (2 qat):** (a) SAĞLAMLIQ: sərf (L/ml/kq/q→L) işçi məhluldan böyükdürsə — normasız materialda da amber «fiziki mümkün deyil» + pct:9999 → SƏBƏB MƏCBURİ (R-36 intizamı); (b) normasız sərf artıq SUSMUR — boz sətir «kataloqda etiket norması yoxdur, doza yoxlanmır (Reyestr → norma yazın)».
- MOBİL ×4 sinxron (1 648 ktək ×2 + iphone).

## [2026-08-27 · 19] klik-tur-7 #2 | Orphan QİSMƏN bölgü (3 ziyan / 2 anbar) + «hər çənə» ipucu (7d İCRA)
- **Qismən miqdar (sahib ssenarisi «5-in 3-ü yararsız, 2-si anbara»):** hər iki orphan modalına «miqdar (maks N)» xanası (default tam) — partiya FIFO sırası ilə bölünür (transfer patterni: qeyd parçalanır, qalan hissə sahədə istinadlı qalır → ikinci qərar ayrıca verilir). Maks-üstü qırmızı + blok; ziyan dəyəri götürülən hissəyə mütənasib (valT per-record); audit «qismən — N sahədə qaldı» qeydi.
- **«Hər çənə ~X» ipucu (Backlog 7d → İCRA, sahib «v2 gözləmə indi əlavə et»):** doza sətirlərində çən sayı yazılıbsa hər preparat sətrinin sonuna « · hər çənə ~500 ml» əlavə olunur (litr/kq <1 olanda avto ml/q-a çevrilir) — briqadir dili; DosagePerTank-ın törəmə qarşılığı, əl-giriş yox.
- MOBİL ×4 sinxron (1 646 906 ×2 + iphone bundle).

## [2026-08-27 · 18] klik-tur-7-fix | Orphan «ziyan yaz» DALANI bağlandı — birbaşa təsdiq modalı
- **Tapıntı (sahib ekranı):** orphan «ziyan yaz» generik Ziyan formunu açırdı → formun material-selecti YALNIZ ANBAR qalığını göstərir, orphan isə «sahədə»dir → «Bu bağın anbarında qalıqlı material yoxdur» dalanı.
- **Fix:** «ziyan yaz» indi matRet-in simmetrik TƏSDİQ MODALINI açır (amber): «N ədəd X → Yararsız qrupuna köçür + ziyan jurnalına yaz (FIFO dəyəri varsa göstərilir); pul hərəkəti yoxdur; salamatdırsa anbara qaytar». Confirm: userMaterials→yararsiz (kv/cərgə istinadı təmizlənir) + userZiyan qeydi (cat Material, reason «cərgə azaldılması») + audit + toast. Köhnə prefill-yol orphanFixOld adı ilə saxlanıldı (istinad).
- **Sahib sualı «8000 L nədir»:** cavablandı — işçi məhlul (su) həcmi = baraban × çən; preparat payı YOX. «Hər çənə nə qədər dərman» = Backlog 7d (v2). MOBİL ×4 sinxron.

## [2026-08-27 · 17] diaqnoz+fix | «Düzəlişlər görünmür» = KÖHNƏ SURƏT açılıb + baraban aqreqat-lookup
- **Diaqnoz [Əminəm]:** sahibin 3 ekranı (çip yox · ixracda 5 tip · fertiqasiya yox) — hamısı `uploads/Master prompta əsasən prototip/agri FMS.dc.html` KÖHNƏ ORİJİNAL surətindən idi; işlək fayl kökdəki `agri FMS.dc.html`-dir. localStorage ortaq olduğundan (QA-Orphan datası görünürdü) qarışıqlıq hiss olunmurdu. Sahibə düzgün fayl açıldı; köhnə surətin silinməsi/yenilənməsi sahib qərarına buraxıldı.
- **Fix:** doza baraban-təklifi indi barabanı ƏVVƏL aqreqatda (çiləyici traktora qoşulan alətdir), sonra özügedəndə axtarır (entry.aqreqatId mövcud sahədir — 11114). MOBİL ×4 sinxron.
- Çən-sayı testi sahibə addım-addım verildi (baraban texnika kartına → dərmanlama qeydi → Tamamla → çən sayı → yaşıl təklif).

## [2026-08-27 · 16] nit-qalıqları | anbar-CSV + 527-limit + mobil-16px kodlandı; toast-qalığı təriflənə bilmədi
- **anbar-CSV (17.08 tapıntısı BAĞLANDI):** İxrac drawer-inə yeni tip «Anbar balansı» — sütunlar: Material·Vəziyyət·Bağ·Yer·Miqdar·Vahid·Qiymət·**Silinmiş cərgəyə istinad (BƏLİ/—)** (orphan bayrağı `_rowRefOrphan` ilə); matVisible süzgəcinə tabe (bağ-əhatə qorunur).
- **527-limit:** generik kataloq-modalının (caFields) bütün mətn inputlarına `maxLength="90"` — Reyestr formlarının hamısını bir yerdən örtür (cədvəl 45-kəsmə R1 qüvvədə qalır).
- **mobil input:** `@media(pointer:coarse)` altında input/select/textarea 16px (HIG/Material minimumu) — yalnız toxunuş cihazında, masaüstü sıxlığı dəyişmir.
- **toast-qalığı [nit]:** QA YEKUN xülasəsində «toast-qalığı blokda» sətri var, amma M5 detalında tərif YOXDUR — repro bilinmir; kod-baxış: _fireToast id-yoxlamalı 2.6s avto-silmə düzgündür. Backloqda «təkrar-müşahidə lazımdır» qeydi ilə qalır (uydurma düzəliş edilmədi).
- MOBİL ×4 sinxron (1 637 862 ×2 + iphone). Sahib paralel №6 çıxarışı Claude Code-da işlədir.

## [2026-08-27 · 15] çıxarış-N5 nəticələri | Tank-miks axını TAM açıldı — çıxarış fazası bağlana bilər
- **№5 gəldi** (`hesabat/Agromanager çıxarış N5 - nəticələr.md` + 16 ekran; AZ-N5 test-datası yaradıldı→işlədildi→TAM silindi, N4-lə ziddiyyət yox): ① Tank-miks AYRICA SƏNƏDDİR (MIX/2026/0001): istifadəçi yalnız «doldurulan litr» yazır, preparat AVTO = litr÷su_l/ha×doza/ha (canlı matris-sübut 2000→100). ② Çən tutumu GİRİŞ HƏDDİ DEYİL (3000>2000 səssiz keçdi) — bizim solL-tutum amber fikri onlardan üstündür. ③ Qarışdırma vərəqi: doldurma SIRASI (Vulvolgorde) + preparat PARTİYA-girişi + qalıq maye (Restvloeistof) — üçü də bizdə yoxdur, real praktikadır. ④ Plan→icra YENİ sənəd yaradır, tank-miks əlaqəsi İTİR (izlənilmə boşluğu — R-42 üçün əks-dərs) + hava avto-yazılır. ⑤ Boş məcburi-select formu SƏSSİZ kilidləyir (ExecutorID) — K1-ə dərs: boş kataloqlu məcburi selectdə aydın mesaj/inline-yarat. ⑥ Düstur fərqi: onlar litr→ha→doza (sahə-örtüyü çıxır), biz faiz (sadə, örtük çıxmır) — wiki-də belə tələb yoxdur, R-36 dəyişmir.
- **Backlog 7e:** qalıq-maye · doldurma-sırası · preparat partiya-girişi (N8-in giriş tərəfi) · «neçə ha örtdüm» düstur qeydi · K1 boş-referens qaydası · R-42 alt-qeyd görünürlüyü dərsi.
- **Qiymətləndirmə [Əminəm]:** N3/doza fazası üçün rəqib-araşdırma TAMDIR — kritik əskik yoxdur. Qalan 2 merak (Nəzarət qayda-bazası konfiqi · meteo-stansiya) dizayna təsirsizdir. №6 İSTƏYƏ BAĞLI yazıldı (Müşahidələr/scouting + Becərmə vərəqi — bizim obs/kvartal-pasport gələcəyi üçün) — blokedici deyil; tövsiyə: build işinə qayıtmaq.

## [2026-08-27 · 14] çıxarış-N4 nəticələri | Doza-nəzarət: bizim inline model ÜSTÜNLÜK; tank-miks yarımçıq → №5 tapşırığı
- **№4 gəldi** (`hesabat/Agromanager çıxarış N4 - nəticələr.md` + 4 ekran): ① «Tank qeydiyyatları» ayrıca sənəd DEYİL — planlı müalicələri tank-doldurmaya qruplaşdırma aləti; çən anlayışı 3 yerə dağılıb (maşında Vatinhoud · preparatda DosagePerTank · icrada Su/ha). ② Doza limiti DÖVLƏT preparat bazasından avto-dolur (Affirm→25 canlı görüldü) — AZ-də belə baza YOXDUR → bizim əl-kataloq yolu məcburi və düzgün. ③ İnline doza-yoxlama onlarda YOXDUR (9999 yazıldı — nə blok, nə xəbərdarlıq); nəzarət toplu validatordur (7 qayda, il üzrə, PHI default sönülü!) — auditor məntiqi; bizim R-36 «saxlama anında amber+məcburi səbəb» operator məntiqidir — sahibin briqadir-problemi üçün ÜSTÜNLÜK, saxlanılır. ④ «Yenidən planlaşdır»=toplu R-18 analoqu; toplu-tamamlama ekranı var. Tərcümə tələləri sənəddə.
- **Namizədlər (Backlog 7d):** doza blokunda «bu çənə ~N ml» törəmə ipucu · yoxlamaların qayda-qayda aç/söndür konfiqi (MVP-dənkənar, yalnız qeyd).
- **№4-də görünməyən 3 bənd** (tank-miks sütunları · cəm-su hesabı · maşın-konfiq) planlı müalicə + maşın olmadığına görə açılmadı → **№5 tapşırığı yazıldı** (`hesabat/Agromanager çıxarış tapşırığı N5 - 2026-08-27.md`): AZ-N5 müvəqqəti test-datası İCAZƏLİ + sonda silmə intizamı.

## [2026-08-27 · 13] çıxarış-N3-fert nəticələri | Suvarma = FƏRQLƏNDİRİCİ (rəqibdə hadisə-uçotu YOXDUR) + fertiqasiya memarlığı təsdiq
- **№3 çıxarış gəldi** (`hesabat/Agromanager çıxarış N-fert - nəticələr.md` + 3 ekran): ① `Fertigatie` onlarda AYRICA TİP (ID 5, sabit 6-lıq siyahı, forma dəyişmir) — bizim tur-6 «növ kimi» qərarı sənaye-təsdiqli; üstünlüyümüz: bizim növ-kataloq istifadəçiyə açıqdır (T1'). ② Su norması `WaterPerArea` (L/ha) MAŞIN sətrinə bağlıdır + «maşınsız» default-işarəli → su default yazılmır; bizim solL iş-qeydinə bağlı cəmi-L modeli doza üçün düzgündür — KOPYALANMIR. ③ Suvarma HADİSƏ kimi YOXDUR (yalnız Bəli/Xeyr atributları + su-mühafizə bayrağı); su mənbəyi/sayğac YOXDUR → suvarma+Göllər reyestrimiz yanacaq kimi FƏRQLƏNDİRİCİ siyahıya girdi. ④ AZ-tərcümə tələləri sənəddə (Bemesting=Fertigatie eyni söz).
- **Backloga düşdü (7c):** solL yanında törəmə «L/ha» göstəricisi · fertiqasiya qeydində solL=suvarma suyu konvensiyası · göllər genişlənəndə su-mühafizə bayrağı.
- **№4 tapşırığı yazıldı** (`hesabat/Agromanager çıxarış tapşırığı N4 - 2026-08-27.md`): №3-ün kənarda qoyduğu 2 qonşu mövzu — «Tank qeydiyyatları» (bizim baraban×çən modelinə birbaşa paralel!) + «Müalicələri yoxlayın» doza-nəzarət analoqu (limit mənbəyi, blok davranışı). Sahib Claude Code ilə icra edəcək.

## [2026-08-27 · 12] research | Fertiqasiya web-təsdiqi + Agromanager çıxarış tapşırığı №3
- **Web (chemigation/fertigation praktikası):** rəsmi qayda (məs. Kanzas chemigation qanunu) BİR tətbiq qeydi tələb edir — kimyəvi + miqdar + tarix + su-mənbəyi + sahə(ha) + bitki bir yerdə; fermer soft-ları (Farmable, Croptracker) fertiqasiyanı BİR hadisə kimi yazır: su + preparat birgə. → Bizim «Fertiqasiya (suvarma+dərman)» tək-qeyd həlli sənaye praktikası ilə üst-üstə düşür [Əminəm]. Əlavə fikir: fertiqasiya qeydində doza-blokun «işçi məhlul (L)» xanası = suvarma suyunun həcmi kimi istifadə oluna bilər (su-uçotu istəyəndə).
- **Çıxarış tapşırığı №3 yazıldı:** `hesabat/Agromanager çıxarış tapşırığı N-fert - 2026-08-27.md` — A: suvarma iş növü/su həcmi/sayğac · B: Spraybook su-norması (L/ha) + tətbiq-üsulu + suvarma-bağlantısı · C: müqayisə planı. Sahib Claude Code ilə icra edəcək; blokedici deyil.

## [2026-08-27 · 11] klik-tur-6 | Fertiqasiya İŞ NÖVÜ oldu + orphan «diqqət» nişanı qrup sətrində
- **#1 Fertiqasiya (sahib: «suvarma da dərmanlama qədər vacibdir, ikisi də yazılmalıdır»):** kataloqa yeni iş növü **«Fertiqasiya (suvarma+dərman)»** (baseTaskDefs, cərgə-planlı) — BİR qeyddə həm suvarma faktı, həm dərman sərfi; 2 ayrı qeyd rədd edildi (əmək 2× yazılardı). Doza-blok regexi tipə düşür (adında «dərman» var). Təmiz suvarma günü adi «Suvarma» qalır. Sahib öz əlavə növlərini Reyestr → Əməliyyatlar-dan da yarada bilər (T1' mövcud mexanizm).
- **#2 Orphan görünürlüyü:** qrup BAĞLI ikən də bilinsin — materialın adının yanında amber «⚠ diqqət» çipi (tooltip: sətri aç → anbara qaytar / ziyan yaz). Sətir açılanda tam 3-element blok (çip + 2 düymə).
- MOBİL ×4 sinxron.

## [2026-08-27 · 10] klik-tur-5 davamı | Orphan: «ANBARA QAYTAR» əsas yol oldu (sahib iradı) + fertiqasiya cavabı
- **Sahib iradı (düz idi):** orphan material çox vaxt itməyib — tək «ziyan» yolu yanlış default idi. İndi orphan sətrində 3 element: amber çip (izah, tooltip) + **«anbara qaytar»** (yaşıl, əsas yol) + «ziyan yaz» (yalnız həqiqi itki). «Anbara qaytar» → təsdiq modalı (fuTankDel patterni): qeyd(lər) state:'anbarda' + bağın anbarı, kvId/rowRange təmizlənir, note-da mənşə, audit «Anbar / anbara qaytarıldı», toast; pul-hərəkətsiz. Material yenidən götürmə/sərf/transferə açılır.
- **Fertiqasiya sualı (suvarma+dərman birgə):** cavab — İKİ QEYD LAZIM DEYİL; bir iş qeydi (tip «Dərmanlama» məsləhət) + dərman sərfi; suvarma üsuldur. Baraban/çən-sayı YALNIZ çiləyicili işdə çıxır — fertiqasiyada görünmür, işçi-məhlul yazılmır, doza-yoxlama məcbur deyil. Wiki-qeyd: v2-yə «tətbiq üsulu» sahəsi namizədi (çiləmə/fertiqasiya/əl) — Backlog.
- ⚠ Öz-test qeydi: preview iframe-im reload-döngüsündə ilişdi — modal axını canlı YOXLANMADI [Ehtimal]; kompilyasiya OK, pattern birə-bir fuTankDel-dir; verifier + sahib turu yoxlayacaq. Avto-test artefaktı yazılmayıb (yoxlandı), pm-orphan-test yerindədir.
- MOBİL ×4 sinxron.

## [2026-08-27 · 9] klik-tur-5-fix | «[object Object]» KÖKÜNDƏN + doza bloku həmişə-görünən + orphan test-fixture
- **#1 «[object Object]» (tur-5):** kök səbəb — pozuq unit HƏM obyekt, HƏM DƏ hazır «[object Object]» MƏTNİ kimi datada idi (QA-Bim); taraCalc sanitize yalnız typeof yoxlayırdı. Düzəliş 3 qat: istifadəçi DATASINDA pozuq qeyd «ədəd»ə çevrildi (1 qeyd) + taraCalc + növlər-cədvəli/say-mətnləri «[object» filtrli. Canlı: Tara tabında object YOX.
- **#3 Dərmanlamada çən-sayı görünmürdü:** doza bloku (İşçi məhlul + Çən sayı + baraban-təklif) yalnız cDozaRows dolu olanda çıxırdı — yəni SƏRF yazılmamış görünmürdü. İndi dərmanlama/çiləmə tipli işdə HƏMİŞƏ görünür (təklif məhz sərfdən əvvəl lazımdır).
- **#2 baraban izahı sahibə verildi:** doza yoxlaması ml/100L üçün cəm su litri lazımdır; traktorçu «N çən vurdum» deyir — baraban tutumu yazılıbsa sistem N×tutum litri özü çıxarır.
- **Orphan test-fixture quruldu (sahib istəyi):** istifadəçi datasına `pm-orphan-test` qeydi (state:'sahede', kv «Şaftalı·2-ci» 65 cərgə, rowRange 66–68) — Materiallar&Anbar → axtarış «QA-Orphan» → sətri aç → sarı çip → klik → Ziyan prefill. QEYD: çip-render yolu 17.08 QA-fixture ilə sübutlu idi; mənim iframe-DOM klik-testim qrupu aça bilmədi [Ehtimal — sahib gözü ilə yoxlanacaq]; test bitəndə fixture silinəcək.
- MOBİL ×4 sinxron (1 632 161 ×2 + iphone).

## [2026-08-27 · 8] nit-sessiya | ⭐ NİT-YIĞIN BAĞLANDI (9 bənd) + kontrast keçidi + rəqib-qənimətləri — canlı test PASS
- **Kontrast (QA #6, 2.56:1→4.75:1):** eyni style-da font-size ≥12px + #94a3b8 olan 81 yer → #64748b (dark-bg cütü 0 — yoxlanıldı); xırda dekorativ etiketlər (10–11.5px) bilərəkdən boz qaldı. Canlı: 12px+ boz mətn 0.
- **İkonlar (QA #5, 26×26):** template-də 21 «agri-ghost» ikon-düyməsi `.agri-icbtn` sinfi aldı — masaüstü 32px, toxunuş cihazında (pointer:coarse) 44px; logic-string 25 halda 26→32px bump. Canlı: 32px təsdiq.
- **tt-unit (#144):** taraCalc oxu nöqtəsində unit string-məcburiyyəti («[object Object]» sızması bağlandı; K1 intizamı).
- **Müayinə/sığorta tarixi (rəqib-qəniməti; sahib: 14 gün):** texnika formunda `inspDate` + kartda sətir (14 gün qala amber «N gün qalıb», keçəndə qırmızı «VAXTI KEÇİB») + Xəbərdarlıqlarda amber/qırmızı siqnal. Canlı: form sahələri var.
- **Baraban tutumu (rəqib-qəniməti):** texnika formunda `tankL`; Dərmanlama tamamlanışında işçi-məhlul boşdursa yaşıl təklif «baraban × çən = X L → Yaz» (R-36 dozaya avto-giriş). ⚠ İlk buraxılışda TDZ (cMach hoisting) app-ı yıxdı — dərhal tapılıb düzəldildi (machinesAll lookup), crash 0.
- **1900-tarix (QA [sual] → amber):** əkmə tarixi <1990 → sarı xəbərdarlıq sətri, blok yox.
- **İşçi-formada bağ (QA [sual]):** işçi modalının başlığı altında «Bu qeyd X bağına yazılacaq» etiketi (select v2-yə — Backlog).
- **Orphan-çip qısayolu (17.08):** «silinmiş cərgəyə istinad» çipi klik-lənəndir → Ziyan formu material+bağ+təsvir prefill ilə açılır («düzəliş yaz»). QEYD: cari datada orphan qeyd yoxdur — çip render yolu QA-fixture ilə əvvəl sübutlu. Orphan-CSV: anbar CSV ixracı ÜMUMİYYƏTLƏ yoxdur (export tipləri: ziyan/fw/maya/mayaiz/audit/staff/users/products) — «anbar CSV + orphan sütunu» Backloga.
- **Alış kassa-blok mesajı (16.08 nit):** yoxlanıldı — matOverdraftStr artıq kassa-qalıq + «Nisyə seçin» yolu göstərir; nit BAĞLI sayılır (dəyişiklik tələb olunmadı).
- Sahib qərarları: müayinə 14 gün · jurnal Briqada sütunu OLDUĞU KİMİ (adlar yalnız detalda — «details açılanda yazır kimdi»). Skip-lər tövsiyə ilə: ikon mobil-44/masa-32 · 1900 amber · işçi-bağ etiket.
- MOBİL ×4 sinxron (1 631 705 ×2 + iphone bundle). QALAN xırdalar Backloqda: toast-qalığı · 527-limit · mobil input 12.5px · anbar-CSV.

## [2026-08-27 · 7] klik-tur-4-fix | Axtarışlı işçi-seçimi + detal texnika bloku alt-alta (canlı test PASS)
- **#1 AXTARIŞLI SEÇİM:** adbaad işçi dropdown-una süzgəc-input (yazdıqca süzülür, «uyğun ad tapılmadı», bağlananda sıfırlanır). Canlı: 4 ad → «mirzə» → 1 → reset 4 — PASS. SAHİB PRİNSİPİ: gələcəkdə BÜTÜN böyük selectlər bu formaya keçəcək → Backlog 7a.
- **#2 ALT-ALTA:** Sİ detalında tək uzun sətir → «TEXNİKA» bloku 3 sətir: Texnika/m-saat · Yanacaq (15 L · YN-012 · FIFO 19.50 ₼) · Sürücü (6.5 × 2 ₼ = 13 ₼ borc). Canlı PASS.
- MOBİL ×4 sinxron (1 625 745 ×2 + iphone bundle).

## [2026-08-27 · 6] klik-tur-3-fix | Tur-3: 3 düzəliş + responsive öz-yoxlama + MOBİL ×4 təkrar-sinxron
- **#1** Səhər-plan işçi sətrində «Aylıq maaşlı» seçiləndə Kişi/Qadın seqmenti GİZLƏNİR (cins günəmuzd qiyməti üçündür; aylıqda mənasız idi). Canlı test: günəmuzd 2 düymə · aylıq 0 · geri 2 — PASS.
- **#2** Sİ detal modalı: aylıq sətirdə «Daimi briqada» əvəzinə SEÇİLƏN ADLAR (names.join) + aylıqda cins yazılmır; texnika sətri zənginləşdi: «… 6.5 m/saat · yanacaq 15 L (YN-012 — 19.50 ₼) · sürücü Mirzə Hüseynli (6.5 × 2 = 13 ₼ borc)» (fuelL/YN-lookup + payMode hourly hesabı; yanacaqsızda «yanacaq yazılmayıb»). QEYD: jurnal SİYAHISINDAKI «Briqada» sütunu hələ köhnə crew-stringdir («Daimi briqada · 1 nəfər») — yaradılış anında yazılır; istənsə displayi adlara keçirilə bilər (nit).
- **#3** «QEYDİN ÜMUMİ MƏBLƏĞİ» tam ədədə yuvarlanırdı (19.50→20) — Math.round → qəpik-dəqiq (izahat sətir fullStr da). Canlı: 19.50 ₼ PASS.
- **Responsive öz-yoxlama (istifadəçi sualına cavab):** app-ın öz telefon-toggle-u ilə mobil rejimdə smoke İCRA OLUNDU (modal düymələri <32px yox; axınlar işləyir) — real-cihaz turu yalnız toxunma/scroll hissi üçün qalır.
- **MOBİL ×4 təkrar-sinxron** (bu 3 düzəliş + tur-3 kodu ilə): skelet ×2 1 623 910 bayt + iphone bundle + support.js (dəyişməyib).

## [2026-08-27 · 5] feature+rebuild+handoff | ⭐ Sİ-YANACAQ (#5) KODLANDI + E2E TEST + MOBİL ×4 + HANDOFF §N3 + QA #154–157
- **#5 kodu:** Tamamlama formunda texnikalı işdə «yanacaq (L)» sahəsi (+ çoxçənli bağda çən seçimi; qalıq göstərilir; qalıqdan çox → qırmızı + düymə blok) → saxlamada avto-YN-verilmə {siId, kvId (iş qeydindən), viaSi:1, driver avto} + fw.fuelL + audit sətrində «yanacaq: X L (YN-№)». Reset/closeConfirm sahələri təmizləyir.
- **E2E TEST (probe-pattern, istifadəçi datası toxunulmaz):** probe-Sİ inject → Tamamla → yanacaq 3 L → 99999 blok təsdiqi → save → **YN-012 yarandı (kvId f1k1 avto, viaSi:1)** → maya izahatında «Yanacaq sərfi — 3 L · Belarus MTZ-82» kvartal-filtrlə göründü → kvartal-select sırası PASS → probe+YN+audit HƏDƏFLİ silindi (say-təsdiqli). Kompilyasiya OK.
- **MOBİL ×4 REBUILD (16.08-dən yığılan borc bağlandı):** tpl 705 745 + logic 883 869 → skelet ×2 (1 622 473 bayt, tpl/logic round-trip PASS) + iphone bundle 1.7 MB + support.js sinxron. **BUG tapıldı+düzəldi:** köhnə pusher böyüyən logic-in async qeydiyyatı ilə yarışda BLANK səhifə verirdi — pusher v3: push-dan sonra dc-root DOLUB-DOLMADIĞI yoxlanır, boşsa 600×-ə qədər təkrar. Mobil smoke: boot + login + Yanacaq tabı (çən kartı/jurnal/YN-011/qələm) PASS; iphone boot PASS.
- **Handoff §N3 yazıldı** (R-46 maya-sərfdə · R-47 sayım-itki+siqnallar · R-48 kənar litr-borc · R-49 pul-hərəkətsiz verilmə + Sİ-inteqrasiya + varlıq cədvəlləri + v2 qeydi «metod dəyişikliyi yalnız keçid tarixi ilə»); status sətri 27.08. **QA Checklist #154–157** əlavə olundu (updated 27.08).
- QALAN: sahib klik-turu (⑤ — sənəd növbəti mesajda) · sonra nit-yığın/B-təsdiqlər.

## [2026-08-27 · 4] qərar-qeyd | Tur-2 yekun: #5 TƏSDİQ (Sİ-formada yanacaq → avto-YN), #8 v2-yə (retro-qeyd Backloqda)
- Sahib #5-i başa düşüb TƏSDİQ etdi: «hər iş qeydindən sonra yanacaq işlənibsə qeyd olmalıdır» — Backlog #6 təsdiqli-N3 statusuna keçdi (MOBİL ×4 ilə birgə kodlanacaq).
- #8 sahib qərarı: «hardasa qeyd edək, gələcəkdə baxarıq» — Backlog #7-yə RETRO-MƏSƏLƏ + keçid-tarixi tələbi yazıldı (metod yalnız irəliyə; sadə konfiq keçmişi dəyişərdi).
- NÖVBƏTİ SESSİYA: ① Sİ-tamamlamada «yanacaq (L)» sahəsi (#5) ② MOBİL ×4 rebuild (YN-modul + #5) ③ Handoff §N3 (R-46–R-49) ④ QA sətirləri.

## [2026-08-27 · 3] feature | ÇƏN REDAKTƏSİ (sahib təsdiqi ilə) + #1 faiz təsdiqi + #8 retro-sual cavabı
- **Çən-edit kodlandı:** kartda qələm → modal (ad/tutum/min-hədd); qeydlər çən İD-sinə bağlıdır → ad dəyişəndə KÖHNƏ qeydlər də yeni adla görünür (axtarış yeni adla), köhnə ad auditdə diff kimi qalır («redaktə» qeydi). Silmə qaydası dəyişməz.
- **#1 təsdiq:** izahat payı = MÖVSÜM yığımının kq-sı (GS-qeydlər) — yığımsız kvartal pay almır.
- **#8 sahibə cavab:** metod dəyişikliyi bizdə RETROAKTİV olardı (dəyər canlı hesablanır, qeyddə litr saxlanılır) — real mühasibatlıqda metod yalnız irəliyə dəyişməlidir; orta-çəkili = FIFO-ya paralel 2-ci hesablama qatı (yanacaq+material) = ORTA HƏCMLİ İŞ. Tövsiyə: v2, indi N3 mobil+handoff önə. Backlog #7 qeydinə «retro-məsələ + keçid-tarixi tələbi» əlavə olunmalı görüləndə.
- #5 ətraflı izah + #14 çən-ad sualı chatda cavablandı.

## [2026-08-27 · 2] klik-tur-2-fix | Tur-2: 3 düzəliş + 2 izah + çən-edit TƏKLİFİ (təsdiq gözləyir)
- **#2** Yanacaq alışında Tapşırıq verən/Ödəyən əl-yazı → ŞƏXS SELECT-ləri (digər pul modalları ilə paritet; D-10 payer-bayrağı, cari istifadəçi ödəyəndə həmişə var; çənin bağına görə süzülür).
- **#3** Kvartal select-ləri SIRALANDI (bağ adı → kvartal №, az-locale numeric): verilmə modalı `fuKvOpts` + maya-izahat filtri `myKvOpts`.
- **#7** Sİ-tamamlamada material sətirləri tək-tək keçib CƏMİ anbarı aşanda düymə SƏBƏBSİZ blok idi (475+350+350>475) — indi qırmızı izah bloku: «sətirlərin cəmi X, anbarda Y — endirin» (cəm-yoxlama onsuz da vardı, yalnız izah yox idi).
- **#1 izah (kod dəyişmədi):** istifadəçinin YN-003-ü kvartalsız (ümumi bağ) yazılıb → izahat cədvəli qeydi bağın BÜTÜN hədəf kvartal+sortlarına YIĞIM ÇƏKİSİ (kq payı) ilə bölür; çipdəki % = sətir payı ÷ qeyd cəmi (219.19/680=32.2%). Kvartal seçilsə 100% ora (sort içi yenə kq-pay).
- **ÇƏN-EDİT TƏKLİFİ (#4/#5, sahib təsdiqi gözləyir):** kartda qələm → redaktə modalı (ad/tutum/min-hədd; qeydlərə toxunmur; audit diff); silmə qeydsiz çəndə qalır; v2 — «arxivlə» (qeydli çəni gizlət). Sahib «təsdiq» deyəndə kodlanacaq.
- Qərar-izahlar chatda verildi: #5 iki-qapı (v2 avto-YN), #8 FIFO/orta-çəkili, #14 sənəd-izi vs netto.

## [2026-08-27 · 1] klik-tur-fix | N3 KLİK-TUR (sahib, 26 addım) → 15 tapıntı → 12 düzəliş + 3 qərar-mövzu
- **Sahib turu keçdi** (YN-001…010 real yazıldı). Düzəlişlər:
  - **#10 KRİTİK:** maya İZAHAT cədvəli yanacaq alış MS-lərini də göstərirdi (hovuz düz idi, izahat ikiqat görüntü verirdi) — `fuelStock` izahatdan çıxarıldı; indi yalnız YN-sərf sətirləri (litr göstərir → #13 də bağlandı).
  - **#1** çən silmə → təsdiq modalı («silinsin?») · **#2/#3** YN sətrinə klik → tam detal modalı (miqdar/tapşıran/ödəyən/MS-sənəd/Sİ/kvartal/FIFO/yazan) · **#4** MS detalına «Təsvir» sətri (fuelStock) · alışa «Ödəyən» sahəsi (nağdda məcburi, avto-doldurulur).
  - **#9** verilmədə Sİ seçiləndə kvartal İŞ QEYDİNDƏN avto (yaşıl bağlantı sətri), əl-seçim gizlənir — toqquşma yoxdur.
  - **#6/#7** kontrast: kassa-qalıq 12.5px tünd, çən «dəyəri» tünd, bütün yanacaq köməkçi mətnləri #94a3b8→#64748b. QLOBAL kontrast keçidi → Backlog.
  - **#15** yanacaq audit-qeydləri module:'Yanacaq' (Texnika yox).
  - **#12 BUG DEYİL:** hər 3 siqnal canlı yoxlamada İŞLƏYİR (qırmızı «2+ ardıcıl ƏSKİK» + amber «fərq 5.4%» + amber min-qalıq) — istifadəçidə köhnə yüklənmiş səhifə idi; F5 tövsiyəsi klik-tura yazıldı.
- **Qərar-mövzular analiz §11-ə:** #5 Sİ-tamamlamada yanacaq (hər iki qeyd qalır; v2: tamamlama formunda «yanacaq L» → avto-YN) · #8 FIFO vs ORTA ÇƏKİLİ (global metod konfiqi v2 — materiallara da aid) · #14 jurnal sətir-sətir düzgündür (borc NETTO onsuz da var).
- QALAN: sahib təkrar-tur (F5-dən sonra) → MOBİL ×4 → Handoff §N3.

## [2026-08-18 · 5] feature | ⭐ N3 YANACAQ MODULU KODLANDI (desktop) + syntax-fix + klik-tur sənədi
- **YN-modul icra olundu** (spec §9 tam): Texnika → «Yanacaq» tabı — çən kartları (qalıq/dəyər/doluluq/partiya-FIFO bölgüsü) · YN-qəbzlər: alış (avto MS, `fuelStock:1`, R-01 kassa-blok, nisyə→verəcək) · verilmə (texnika+avto-sürücü / obyekt / kənar; opsional Sİ-№ + kvartal; mənfi-qalıq BLOK) · sayım (fərq→FIFO itki + siqnal) · kənardan qayıdış (orta ₼/L) · YN-jurnal (60 son qeyd).
- **Maya inteqrasiyası (R-46):** alış maya hovuzundan ÇIXARILDI (`fuelStock` skip), verilmə FIFO dəyəri hovuza+izahat cədvəlinə düşür («yanacaq sərfi» sətri, kvartal payı ilə); kənar verilmə mayaya girmir. Texnika kartında dəqiq YN-cəm (₼+L, köhnə cat-axtarış fallback) + l/m-saat + norma sapması amber; texnika formunda «Yanacaq norması» sahəsi. 4 siqnal: min-qalıq · son-sayım fərqi >cfgFuelTol(2%) · 2+ ardıcıl əskik (qırmızı) · norma sapması. Konfiq: Tənzimləmələr→«Yanacaq sayım toleransı».
- **BUG-FIX (öz kodum):** taraCalc bu faylda inline-callback formasında imiş (`this._m('taraCalc',()=>{…})`) — getter-insert onun `}); }` quyruğunu qırmışdı → «missing ) after argument list», app açılmırdı. Prefiks-bisect ilə tapıldı, quyruq bərpa olundu. Kompilyasiya OK · konsol təmiz.
- **Klik-tur:** `hesabat/Klik-tur N3 Yanacaq - 2026-08-18.dc.html` (26 addım, A–F: çən→alış→verilmə→sayım→kənar→norma).
- QALAN: sahib klik-turu → MOBİL ×4 rebuild (YN mobildə YOXDUR hələ) → Handoff §N3 (R-46–R-49) → QA checklist sətirləri. QEYD: YN-ləğv v1-də yoxdur (sayımla düzəliş) — v2 namizədi.

## [2026-08-18 · 4] çıxarış-yekun | AGROMANAGER №2 ÇIXARIŞI GƏLDİ — fərziyyə SÜBUTLA TƏSDİQ, spec dəyişmir
- İstifadəçi Claude Code ilə icra etdi: `uploads/Agromanager çıxarış N3 - nəticələr.md` + `uploads/agromanager-screens-n3/` (6 ekran). Metod ciddi: 25 səhifə xam-HTML açar-söz taraması (yalançı-müsbətlər təmizlənib) + naviqasiya ağacları + form-müayinəsi; yeni test qeydi yaradılmadı.
- **Yanacaq: YOXDUR (sıfır uyğunluq).** Texnika reyestri də yox — «Maşın» = çiləyici yoxlama qeydi (tarix-əsaslı `Keurtermijn`, motor-saatsız). Stok = kataloq-bağlı preparatlar; mənfi qalıq icazəli + «yenidən hesabla» snapshot (bizim canlı-törəmə+blok seçimi ÜSTÜNDÜR, saxlanılır). TimeRegistration-da maşın ölçüsü yox; müalicə qeydi pul-suz uyğunluq sənədidir.
- **N3 = fərqləndirici xüsusiyyət.** Spec (§9) toxunulmaz. Rəqibdən 2 backlog-namizəd: ① baraban-tutumu × çən sayı → işçi məhlul həcmi törəməsi (R-36 doza modelinə) ② tarix-əsaslı texniki-müayinə/sığorta sahəsi texnika kartına.
- NÖVBƏTİ: YN-modul desktop kodu (təsdiq gözlənilir) → smoke → MOBİL ×4 → Handoff §N3 → klik-tur.

## [2026-08-18 · 3] research+tapşırıq | Regional QSM-praktika təsdiqi + Agromanager çıxarış tapşırığı №2
- **Regional araşdırma (post-sovet QSM uçotu):** yanacaq=ehtiyat, sərf-sübutu yol vərəqi/motosaat, sayım-aktı silinməsi, norma İŞ NÖVÜ üzrə, qənaət-mükafat praktikası — R-46/R-47/Sİ-bağlantısı TƏSDİQ. V2 namizədləri backloga: iş-növü norması · sürücü qənaət-kəsimi.
- **Çıxarış tapşırığı yazıldı:** `hesabat/Agromanager çıxarış tapşırığı N3 - 2026-08-18.md` (istifadəçi Claude Code ilə icra edəcək; 14.08 formatı). Fərziyyə: yanacaq YOXDUR — sübutla yoxlanacaq + maşın-reyestr dizaynı istinad. Blokedici deyil — kod çıxarışı gözləmir.

## [2026-08-18 · 2] research+spec | N3 QƏRARLAR + YEKUN SPEC (web-təsdiqli) — kod başlaya bilər
- **S1–S7 CAVABLANDI (18.08 forması):** çən bağda VAR · yazan sahib/anbardar · bağlantı texnika+Sİ+kvartal · partiya FIFO · **maya SƏRFDƏ (R-46 — alış-günü-maya davranışı yanacaq üçün ləğv)** · 3 siqnal (sayım-fərq/l-saat/min-qalıq) · texnikasız sərflər var (generator, qonşuya borc).
- **Web-araşdırma:** barışdırma düsturu (açılış+mədaxil−verilmə vs dip) · sənaye siqnal həddi (aylıq >0.5% və ya ardıcıl itki nümunəsi) · verilmə-jurnalı standartı (maşın+litr+operator, mobil, iş-order bağlantısı). **Agromanager-də yanacaq modulu YOXDUR (təsdiq)** — GPS-telemetriya+baxım xatırlatması; çıxarış lazım deyil (aşağı-prioritet Machines-reyestr istisna).
- **YEKUN SPEC:** `hesabat/N3 Yanacaq analiz - 2026-08-18.md` §8–10 — userFuelTanks + userFuelMoves (alis/verilme/sayim, YN-№) · alış pul=MS-avto amma maya-sız · verilmə FIFO ₼→maya (kvartal payı) · sayım→ziyan+siqnal · qonşu-borc litr tərəf-balansında (R-48) · l/motor-saat norma · cfgFuelTol 2%. Qaydalar R-46–R-49.
- NÖVBƏTİ: ① YN desktop kodu ② smoke ③ MOBİL ×4 ④ Handoff §N3 ⑤ klik-tur.

## [2026-08-18 · 1] analiz | N3 YANACAQ ANALİZİ + dizayn sualları (sahib cavabı gözlənilir)
- QA-datası sahib qərarı ilə SAXLANILIR (18.08 forması). Növbəti iş N3 seçildi (analiz-əvvəl yolu).
- **Analiz yazıldı:** `hesabat/N3 Yanacaq analiz - 2026-08-18.md` — kod vəziyyəti (A7: yanacaq yalnız ₼-cəm, `cat` ad-axtarışı ~8232; litr/partiya/verilmə YOX) · **kritik uçot məsələsi: maya alışda düşür, sərfdə düşməlidir (S5 sahib qərarı)** · 3 model variantı (C — ayrıca YN-modul, Tara patterni — tövsiyə) · mobil/RBAC sualı · Agromanager-də yanacaq YOXDUR (istinad faydasız) · S1–S7 sahib sualları.
- Gözləmədə: S1–S7 cavabları → spec → kod (① spec ② YN desktop ③ maya-vaxtı ④ MOBİL ×4 ⑤ Handoff §N3 ⑥ klik-tur).

## [2026-08-17 · 4] qa-son | №51a FİXTURE-TESTİ + Sİ-133 TAM BAĞLANDI + sahib-canlı baxış
- **№51a (F-4 «silinmiş cərgəyə istinad» çipi) fixture ilə yoxlandı və KEÇDİ:** QA-Bağda kvartal 9 cərgə ikən rowRange[10,12] möhürlü «sahədə» material qeydi quruldu → anbar loc-sətrində amber çip + tooltip göründü; qeyd nə silinir, nə bloklanır (kağız-dəftər) — F-4 spec-inə uyğun. Sahib öz gözü ilə gördü; fixture + köməkçi 2₼ alış tam təmizləndi. QEYD: alış formu materiala kvartal/cərgə ünvanı yazmır (loc='Sahə') — ünvanlı qeydlər yalnız kvartal-wizard materiallarından gəlir.
- **CƏDVƏL SON MÖHÜR: 133 yoxlama — 124 KEÇDİ · 0 qismən · 9 KÖHNƏLDİ (şüurlu əvəzlənmə) · KEÇMƏYƏN 0 · JS-ERR 0.** Sahib əl-testləri: №33 (avans+minDate) · №55 (Seç-toggle) · №103 (reyestr-keçid) · №110 (Sürücü sətri fix-i) — 4/4 təsdiq.
- **№51a davranış-araşdırması (sahib sualı «bu doğrudurmu?»):** web-təsdiqli verdikt — saxla+işarələ+izah et modeli soft-delete/audit praktikasına uyğundur, məntiq xətası YOXDUR. 2 yeni [nit] Backloga: ① çipdən düzəliş-qısayolu yoxdur (tooltip yol deyir, düymə yox) ② orphan-bayraq yalnız Anbar ekranındadır — CSV ixracına/hesabatlara düşmür.
- Sabaha: **N3 Yanacaq analizi** (təzə sessiya) · QA-datasının taleyi qərarı · telefon real-cihaz testi (təzə iphone faylı) · nit-yığın.

## [2026-08-17 · 3] qa-möhür | 133 YOXLAMANIN YEKUNU + №40 fix + sahib əl-testləri
- **Cədvəl MÖHÜRLƏNDİ: 123 keçdi · 1 qismən (№51a — fixture-gözləyən xüsusi hal) · 9 KÖHNƏLDİ · KEÇMƏYƏN: 0 · JS-ERR: 0.** Son raundlar: dərin-keçid (skript handler-lərlə) + SCREENSHOT-keçid + sahib əl-testləri (№33/55/103/110 — 4/4).
- Aşkarlanan qaydalar: «Fakt = sortların cəmi» (№19) · transfer TR-cütü net-0 + kassa-toxunulmaz (№64) · «Baxır»-göz təsdiqi.
- **№110 FIX:** texnika kartına «Sürücü» sətri əlavə olundu (sürücüsüzdə gizli) + MOBİL ×4 rebuild (1 542 527 ×2 + iphone).
- Test-datası artımları (QA-Bağda qalır): bugünkü davamiyyət · Sİ-051 yığım (60+30) · TR-001/002 cütü · GS-028 (ləğvli) · sahib əl-testinin 2 avans-ödənişi (ləğv vəziyyəti sahibdən soruşulacaq).

## [2026-08-17 · 2] qa+feature | BAZA-DATA QA (18/18) + ⭐ BAĞ-LİMİT LİSENZİYA AXINI
- **Baza-data qarışığı QA-sı (ayrıca sessiya):** 18/18 PASS · ERR 0 · yeni bug yox — baza kvartalına user əkməsi (eyni-sort bloku baza ilə də işləyir, birgə render, override-sız persist) · baza əkmə silmə → tombstone+audit+reload · baza sort deaktivi · legacy farmsız (23 qeyd körpü ilə) · f1k1/f1k2 override. Sonda f1 TAM bərpa olundu (e10 geri, test əkməsi silindi). Yedək: QABAZA-20260817. → M4 §4.2
- **⭐ Bağ-limit lisenziya axını KODLANDI (sahib təsdiqi «bizimlə əlaqə» variantı):** `license={farmLimit:5}` · bağ-menyusunda «N / 5 bağ» sayğacı · limit dolanda «Yeni bağ yarat» əlaqə-modalı açır (tel + satis@agroshefa.az, «Aydındır») · farmAddSave-də defense-qapı. 7/7 smoke PASS. Backend: müştəri-səviyyəli farmLimit sahəsi.
- MOBİL ×4 rebuild (1 541 996 ×2 + iphone 1.6 MB) — bağ-limit daxil. ⏳ Sahib telefon testi + təzə faylın cihaza köçürülməsi QALIR.
- QA- datası sahib qərarı ilə hələ SAXLANILIR (təmizlik əmri sahibdən gələndə).

## [2026-08-17 · 1] fix+ux | №40 bağlandı (yanlış-pozitiv) + modal/amber mətnləri lori dildə + MOBİL ×4
- **№40 clip-modal kök-analizi:** bug ÇIXMADI — sahibin redaktəsində əkmələr yeni cərgə sayının içində qaldığından modal haqlı susub, dəyişiklik yazılıb (QA-kvartal 20→10 cərgə, qruplar tək qrupa düşüb). Düzgün şərtlə (10→2, əkmə c.1–9) modal AÇILIR, imtina təmizdir. Cədvəl: 92 keçdi · KEÇMƏYƏN 0.
- **Clip-modal mətni lori dilə çevrildi** (sahib «başa düşmədim» rəyi): başlıq «Diqqət: kəsilən cərgələrdə əkilmiş ağaclar var» + bend-mətni «N-dən sonrakı cərgələr çıxarılacaq, 1–N toxunulmaz» + düymələr «Razıyam / Geçi qayıt — heç nə dəyişməsin» formasında.
- **Lot formu amber-izahı (16.08 «maya niyə yoxdur» çaşqınlığı):** yığım faktı olmayan sortda açıq deyilir — «YIĞIM FAKTI YOXDUR … maya hesablanMAYACAQ («+ ?») … əvvəl Sahə işlərində yığımı tamamlayın» (fakt olan sortda köhnə «sərbəst: N kq» qalır).
- **MOBİL ×4 rebuild ×2** (17.08): 1 538 917 bayt ×2 + iphone 1.6 MB — bütün 16-17.08 fixləri (3 bug-fix + amber + modal-mətn) telefonda. ⏳ Sahib telefon testi VƏ təzə iphone faylının cihaza köçürülməsi QALIR.
- Təmizlik: «Yepyeni bağ» + GS-027 test qeydi silindi. Əl-turu nəticələri: Ⅰxrac CSV ✓ · kvartal-sil xəbərdarlığı ✓ · nisyə «Ödəniş al» ✓ · qarışıq satış ✓ (GS-026) · maya-axını sübutu ✓ (Sİ-050 1000 kq → 1.7330 ₼/kq).
- ⭐ Biznes qaydası qeydə alındı (kodlanmayıb): **bağ sayı = lisenziya** (`farmLimit: N`) — limit dolanda «Yeni bağ» satış-nöqtəsidir. → [[Backlog]], [[Backend Handoff]].
- Müzakirə (qeyd): ağac köçürməsi 2 addımla olunur (itki «köçürüldü» + retro-tarixli yeni əkmə); ayrıca «Köçürmə» axını ideyası açıqdır.

## [2026-08-16 · 2] qa+fix | QA MASTER 5 mərhələ + 3 bug düzəlişi + checklist #134–153
- **QA MASTER icra olundu** (5 mərhələ; yekun: `hesabat/QA TAM HESABAT - 2026-08-16.md`): 133 köhnə yoxlama — 88 keçdi · 34 qismən (əl-siyahı: `hesabat/QA - el yoxlama siyahisi.md`) · REQRESSİYA 0 · JS-ERR 0. QA-Bağ fixture-i (kataloq→lot dövrəsi) saxlanılıb; yedəklər: QA-backup/QAMASTER/QAMASTER-M4.
- **3 bug FIX (sahib təsdiqi):** ① «Yeni bağ yarat» — U3 şərhi `const id/who/when`-i udmuşdu → ReferenceError (~6424; şərh ayrı sətrə) ② `drawerSave` 400ms giriş-kilidi — ikiqat sürətli klik dublikat qeyd yaradırdı (M4 tapıntısı) ③ login email-qapısı — qeydsiz e-poçt (köhnə demo gunel@/tural@) girib «tanınmayan rol → tam» yolu ilə Bütün qapılardan keçirdi; indi yalnız baza 3 + userSysUsers girişi. Smoke 6/6 PASS. MS-062 (999 999 ₼ retro-test) ləğv olundu.
- **Regression Checklist:** #134–153 (avqust işinin örtüyü — N8/N9/N1/N2/N5/tarix-sync/perf/RBAC) köçürüldü + 5 köhnəlmiş işarə (#45g/58/60/75/84); updated 2026-08-16.
- Test-konfiqlərə toxunulmuş dəyərlər QA-öncəsi hala QAYTARILDI (startPoint/rowSpace/doza/norma/icarə/tara/lot + terminologiya).
- QALAN: **MOBİL ×4 rebuild (3 fix mobildə yoxdur!)** · əl klik-turu (34 qismən) · baza-data qarışığı sessiyası · nit/sual yığını (TAM HESABAT §I).

## [2026-08-16 · 1] fix+ops | TARİX-SYNC BÜTÜN İNPUTLARA + MOBİL ×4 REBUILD (sahib təsdiqli plan)
- 14.08·6 lot-həlli GENERİKLƏŞDİ: **37 kontrollu `input[type=date]`** (gəlir·xərc·sərmayə·maaş·əkmə·texnika·ziyan·davamiyyət·BÜTÜN filtrlər) «sərbəst input + `data-dval` sync» patternə keçdi — value bağlantısı YOXDUR; componentDidUpdate yalnız dəyər DƏYİŞƏNDƏ və ya input təzə mount olanda DOM-a yazır (yarımçıq klaviatura daxiletməsi kənar render-də pozulmur; filtr-təmizləmə düymələri də görüntünü sinxonlayır). Lot inputu öz sınanmış blokunda toxunulmaz qaldı.
- **MOBİL ×4:** agri-mobil.html + safari-src **1 537 124 bayt ×2** (tpl+logic round-trip assert PASS) · iphone bundle 1.6 MB · support.js sinxron. 13.08 (N5+16 tapıntı) və 14.08 (N8/N9+12 tapıntı) dəyişiklikləri İLK DƏFƏ mobilə düşdü — 10.08-dən yığılan drift bağlandı.
- QALAN: sahibin tarix-təqvim testi (indi BÜTÜN tarix sahələrində) + N8/N9 klik-turunun qalan addımları · N3 Yanacaq analizi (N8 stabil sayılandan sonra).

## [2026-08-14 · 7] sync | GÜN YEKUNU — wiki tam sinxron (sabah davam)
- Handoff §5b yazıldı (R-40…R-45 server qaydaları + lotTake/dest/lotLinks sxemi + İ-hərfi locale xəbərdarlığı) · data modelinə `userLots` · index status 14.08 axşam · Backlog: N8 ☑ N9 ☑ close/lock ☑ · Decisions yeniləndi.
- VƏZİYYƏT: N1+N2+N5+N8+N9 desktop TAM. SABAH: **MOBİL ×4 rebuild** (10.08-dən yığılır — N8 lot axını + bütün tarix sahələrinin «sərbəst input + sync» patterninə keçirilməsi daxil) · N3 Yanacaq · istifadəçi klik-turla tarix düzəlişini təsdiqləyəcək.

## [2026-08-14 · 6] fix | TARİX-BUGU KÖK SƏBƏBİ TAPILDI — lot tarixi GÜN/AY/İL selectlərinə keçdi
- Sahibin 3 dəfə qaytardığı «keçmiş tarix seçilmir, 14-ə atır» bugunun kökü: bu layihənin KÖHNƏ runtime-ı kontrollu `input[type=date]`-in GÖRÜNTÜSÜNÜ state-ə sinxron saxlamır (handler işləyir, state düz — LT-001-in 13.08 alması buna görə idi; ekran isə donub qalırdı). Selectlərdə də seçili dəyər mount-da ekrana yazılmır (app-da indiyədək bilinmirdi, çünki bütün selectlərin defaultu = birinci option idi).
- HƏLL (yekun, sahib istəyi ilə NORMAL TƏQVİM saxlandı): input «sərbəst» qoşulur (value bağlanmır — donduran məhz kontrollu bağlantı idi), görüntünü componentDidUpdate sinxronu idarə edir: yalnız state≠DOM olanda yazır (açılışda bugün; seçimdən sonra state=DOM → toxunmur). Sübut-test: açılış=bugün ✓ 11-i seç → qalır ✓ gələcək → qalır + qırmızı xəta ✓.
- ⚠ QALAN RİSK: appdakı BÜTÜN digər date-inputlar (gəlir/xərc/filter tarixi) eyni görüntü-donması riskini daşıyır — istifadəçi picker-lə keçmiş tarix seçəndə ekran köhnə qalır (state düz olur). MOBİL rebuild-də hamısı lot-patterninə keçirilməlidir.

## [2026-08-14 · 5] fix | KLİK-TUR 1 NƏTİCƏLƏRİ — 12 tapıntı: 9 kod düzəlişi + 1 dizayn qərarı + 2 izah
- **BÖYÜK TAPINTI (#12): Azərbaycan «İ» hərfi JS regex /i bayrağından keçmir** (U+0130 kiçilməsi «i̇» iki kod-nöqtəsidir) — «İxrac» kanalı heç vaxt ixrac sayılmırdı, N9 təyinat sahəsi çıxmırdı. Fix: toLowerCase().indexOf. + Reyestr kanal detalına «İxrac kanalı: bəli/xeyr» sətri.
- **#2 QƏRAR: lot BİR MƏHSUL qaldı** (izlənmə praktikası + Agromanager modeli); qarışıq maşın = məhsul-məhsul lotlar + xərcin çoxlu-lota çəki bölgüsü (mövcud mexanizm). Forma izahı yazıldı.
- **#7 QARIŞIQ SATIŞ:** R-43 yumşaldı — Σ lotTake ≤ miqdar; fərq avto «anbardan» (partiya kartında ayrıca sətir); toggle açanda lot sətri miqdarla avto dolur (ikiqat yazma bitdi).
- Digərləri: #1 tarix max+sıxma · #3 «Lot xərci — LT-…» təsviri · #4 məsrəf saat-sırası · #5 sort-sort CƏM sətirləri · #7a/#8 «sərbəst: X kq» + satış yoxlaması yalnız anbar hissəsinə · #9 boş lot-bloku gizlənir · #6/#10/#11 izah (kod yox: eksklüzivlik=gizlətmə; reopen→maya artımı+ziyan-yenilənmə düzgün davranışdır; siqnal şərtləri yaranmamışdı).
- Tur addımları 2/9/12 yeniləndi. Spec: kanonik faylın sonunda «Klik-tur 1» bölməsi.

## [2026-08-14 · 4] design+ops | isExport QUŞU reyestrə + 26-addımlıq N8/N9 klik-turu verildi
- Sahib «reyestrdə tapa bilmirəm» → haqlı idi: bayraq gizli ad-qaydası idi. İndi Kanal qeydində GÖRÜNƏN «İxrac kanalıdır» quşu (yeni + redaktə; edit prefill mövcud effektiv dəyəri göstərir). Ad-qaydası («ixrac/export») baza «İxrac» kanalı üçün qalır; quş açıq boolean kimi üstündür.
- `hesabat/Klik-tur N8 Lot+N9 - 2026-08-14.dc.html`: A lot yarat (5) · B xərc-bağlama+eksklüzivlik (5) · C lotdan satış+lotsuz satış (5) · D close/lock+rol (5) · E reopen+ziyan-silmə (3) · F siqnallar+N9 (3) = 26 addım, hər addımda GÖZLƏNTİ.

## [2026-08-14 · 3] feature | N8 SAXLAMA LOTU + close/lock + N9 İCRA OLUNDU (spec R-40…R-45 + 4 düzəliş)
- **Varlıq `userLots`** (LT-###, çox-sortlu `lines[]`, `warnDays` lot-öz sahəsi, `loc` öz/kənar) — persist ÜÇLÜYÜ tam (K1 validator + persistUser data + state default; `cfgLotDays` konfiq default 90).
- **Maliyyə → «Saxlama lotları» tabı** (maya ilə ziyan arasında): axtarış+status çipləri, cədvəl (ilkin/qalıq/tam maya/₼-kq/yaş), sətir→LOT KARTI (sort-qalıq cədvəli + MADDƏ·DETAL·PAY maya kartı + «+ Xərc əlavə et»).
- **Xərc→lot:** Məsrəf formasında «Lota bağla» (çips+bölgü faizləri; çəkiyə görə R-05 qəpik-dəqiq); **R-41a eksklüzivlik kodda** — lot seçiləndə gsLinks sıfırlanır və əksinə; lot xərci sort-maya hovuzuna GİRMİR (iki nöqtədə qadağa).
- **Satış→lot:** «Lotdan götür» (opsional, R-43) — lot-sətirlər qalıq yoxlamalı (cəm=miqdar, aşım BLOK); açıq lot varsa AMBER tövsiyə; partiya kartında istehsal sətri LOT ₼/kq-ı ilə («Lotdan — LT-001»).
- **Close/lock (R-42):** «Yekunlaşdır» yalnız Sahib; qalıq→avto-Ziyan (dəyər prefill lot mayası ilə); bağlıya xərc/satış BLOK; reopen səbəb≥3 hərf + avto-ziyan silinir; hamısı auditə.
- **Siqnallar ×3:** warnDays aşımı · mayasız lot · qalıq-0 açıq lot. **N9 (R-44):** isExport kanalda Təyinat* + bazar sahəsi, save-blok, satış detalında görünür; ⚠ isExport v1-də addan törəyir (İxrac/export) — SAHİBLƏ BAXILACAQ.
- Verifier yoxlamasındadır; MOBİL ×4 rebuild növbədədir.

## [2026-08-14 · 2] design | N8+close/lock+N9 SPEC TƏSDİQLƏNDİ — Agromanager çıxarışı (istifadəçi Claude Code ilə) + 2 qərar raundu + 4 boşluq düzəlişi
- İstifadəçi Agromanager demo çıxarışını ÖZÜ icra etdi (canlı tenant, 14 ekran, INV/SOL sənədləri yaradıldı) və paketi `uploads/hesabat/` verdi: çıxarış-nəticələr · N8 spec (R-40…R-45) · qərarlar (4 memarlıq + 5 detal).
- Bizim analiz 4 BOŞLUQ tapdı, sahib hamısını təklifimizlə qəbul etdi: ① gsLinks×lotLinks EKSKLÜZİV (R-41a — ikiqat sayma qadağası) ② lotsuz satış QALIR (lotTake opsional + amber tövsiyə) ③ reopen avto-Ziyanı SİLİR (yenidən bağlananda təzədən yazılır) ④ N9 məcburiliyi kanal adına yox `isExport` bayrağına (⚠ kodda yazılanda sahiblə yenidən baxılacaq).
- Kod-yoxlama: Ziyan jurnalı (D-23) və Kanal sahəsi mövcuddur — spec-in söykəndiyi hər şey yerindədir. Kanonik spec: `hesabat/N8 Saxlama lotu dizayn - 2026-08-14.md`. NÖVBƏTİ: icra §11 sırası ilə.

## [2026-08-14 · 1] backlog | Sahib 2 YENİ tapşırıq verdi — N8 satışsız saxlama lotu (soyuducu) + N9 ixrac təyinatı
- **N8:** yığılan məhsul satışsız soyuducuya gedə bilir («müştəri çıxanda satarıq» / «4 ay sonra baha»); bu müddətdə logistika · soyuducu haqqı · çeşidləmə · tara xərcləri yığılır — GƏLİR YAZMADAN qeyd olunmalı, sonrakı satışa keçməlidir. ⚠ N5-in gsLinks→saleId modeli satışsız hala çatmır → «lot» ayrıca varlıq namizədidir; close/lock dizaynı da LOT səviyyəsində düşünülməlidir. N6/N7 (⏸) mövzuları qismən aktivləşir.
- **N9:** ixracda HARA ixrac olunduğu MƏCBURİ qeyd (təyinat ölkə/bazar; hesabat kəsimi).
- Backlog-a «2026-08-14 — Sahib SƏHƏR tapşırıqları» bölməsi yazıldı. Close/lock işi bunlarla BİRGƏ dizayn olunacaq (əvvəl Agromanager lot modelinə baxış).

## [2026-08-13 · 5] ui | Sahib raund №3 — kart oxunaqlığı + naviqasiya
- Partiya kartı modalı 700px, şriftlər böyüdü; PAY sütunu mənbəli: «500 ₼ × 80%» (+ detalda «qeydin cəmi»); «+ Xərc əlavə et» kartın BAŞLIĞINA köçdü (uzun kartda skrolsuz görünmürdü).
- Maliyyə alt-tab zolağı STICKY (header 60px altında; sahib «position:fix olsun» — sticky ilə layout sürüşmür).

## [2026-08-13 · 4] fix+design | Sahib raund №2 — 4 tapıntı: SATIŞLA ÇIXIŞ = SAHİBLİK ÖTÜRMƏSİ · «qaldı» atomarlığı · kart CƏDVƏL
- **«Qayıtmayanı qaytarsaq nə olar?» → kök düzəliş:** «satis» qəbzi tərəf balansına DÜŞMÜR (tara alıcıya satılıb) — qaytarıla bilməz, «qayıtmır» siqnalına girmir, batches/lastOut-a yazılmır. Faktiki geri gələrsə: Alış qəbzi / Sayım artığı (maya qeydi ayrıca ləğv olunur).
- **«Qaldı» + gəlir ATOMİKDİR (sahib: «imtina etdimsə siyahıya düşməməlidir»):** qəbz dərhal yazılmır — pendingTaraMove (yalnız state, persistə düşmür), gəlir SAXLANANDA qəbz+gəlir birgə yazılır; drawer imtina ilə bağlansa componentDidUpdate pending-i atır + toast «heç nə yazılmadı». Köhnə imtinalı TA-009 storage-dan silindi.
- Qəbz balans-sətrindən «— maksimum» sözü çıxdı (aşımda «say AŞIR!» qalır).
- **Partiya kartı k/v → CƏDVƏL:** MADDƏ · DETAL · PAY · MƏBLƏĞ · ₼/KQ; hər maddə tək-tək (istehsal «2000 kq × 0.3970 — canlı», xərclər tərəf+tarix+ödəniş statusu, tara avto+TA-№), yekun 3 sətir (CƏM MAYA / SATIŞ / NET) — hamısı ₼/kq ilə.

## [2026-08-13 · 3] fix | Sahib klik-tur raundu №1 — 12 tapıntı, hamısı icra (o cümlədən İKİQAT SAYMA)
- **⚠ KRİTİK (#10, sahibin «kvartal bölgüsü məntiqlidir?» sualından çıxdı):** gsLinks-li xərc HƏM sort-mayaya (ümumi-bağ çəki payı) HƏM partiya kartına düşürdü — İKİQAT. Düzəliş: göndərmə xərcləri istehsal hovuzuna + Maya izahat cədvəlinə GİRMİR; belə xərcdə «əhatə/kvartal bölgüsü» və «texnika» seçimləri GİZLİ (izah yazılır).
- Modal enləri: tara qəbzi 480→640 · satış detalı 440→700 · TA-detal 460→580; sticky başlıq/düymə kölgəsi → nazik 1px xətt (bütün modallar).
- «Gəlir kimi saydı» şübhəsi → YOXLANDI: gəlir yazılmamışdı (probe sübutu); qəbz detalına «Pul qeydi» status sətri gəldi → 13.08·4-də atomarlıqla kökündən həll olundu.
- Qəbz formunda seçilən növün CANLI balans sətri (alışda «hazırda X → qəbzdən sonra Y»; çıxışlarda yer balansı, aşımda qırmızı «AŞIR»).
- Növ sətrinə klik → «harada nə qədər» modalı (yer-yer + gün-yaş + cəm; bağ süzgəcindən asılı deyil).
- Bağ-scope (sahib «belə olmalıdır?» sualı, web-praktika ilə): qəbz jurnalı + bağ-anbar sayları AKTİV BAĞA süzülür; TƏRƏF balansı bağ-aqnostik qalır (custody tərəfdədir — multi-location standartı).
- Satış sort-seçimində «yığılıb X · qalıq Y» (kq/t) · satış-tara «anbarda: N» oxunaqlı · göndərmələr eyni gündə SAAT sırası (id-möhürü) · CƏM MAYA ₼/kq.

## [2026-08-13 · 2] ops | Tara test-datası SIFIRLANDI + 29-addımlıq klik-tur verildi
- Silindi (sahib tapşırığı): 14 növ · 93 qəbz · 1 bağlı pul qeydi (ehtiyat backup: __taraQaBak1308 brauzerdə). Test satışlarına toxunulmadı.
- `hesabat/Klik-tur Tara+N5 - 2026-08-13.dc.html`: A–H Tara (21 addım — növ→alış(3 rejim)→göndərmə+FIFO-yaş→siqnal→qayıtma→depozit→qaldı→itki→sayım→köçürmə→satış-tara→qoruyucular) + İ–J Partiya mayası (8 addım — kart→xərc bağlama→çox-yük 80/20→Gəlir/Maya cədvəlləri→canlılıq). Sahib eyni gün başladı — 2 raund rəy gəldi (↑·3, ·4).

## [2026-08-13 · 1] feature | N5 PARTİYA MAYASI İCRA OLUNDU — göndərilən yükün FULL-LANDED mayası
- **Sahib form-qərarları:** bölgü ÇƏKİYƏ görə avto (misalla izah istədi — verildi) · maya CANLI (möhür yox) · xərc bağlama SATIŞ DETALINDAN · görünüş 3 yerdə.
- **Model:** xerc qeydinə `gsLinks:[saleId,…]`; pay = yük çəkisi ÷ Σ bağlı çəkilər; tam maya = istehsal (çəki × canlı bağ-sort ₼/kq) + bağlı xərclər + qayıtmayan tara (fxT avto-qeydlər gsLinks daşıyır, köhnələr note-dan tanınır). İstehsal yoxdursa dürüst «+ ?» — saxta net yazılmır.
- **UI:** satış detalında PARTİYA KARTI + «Xərc əlavə et» (Məsrəf formu avto-dolu; gsLinks çipləri + «başqa göndərməni bağla» + canlı bölgü faizləri) · Gəlir səhifəsində «Göndərmələr — partiya mayası» cədvəli · Maya tabında eyni cədvəl (amber çərçivə).
- Handoff §N5 yazıldı. **SABAHA sahib 3 tapşırığı (13.08 axşam):** ① «Satış nə zaman BİTMƏLİDİR?» — close/lock dizaynı (bağlı sənədə xərc yazılmasın) ② Agromanager DEMO ACCESS alınıb — Claude Code ilə çıxarış (baxış siyahısı bizdən) ③ wiki sinxronu ✓ (bu qeydlər).

## [2026-08-12 · 7] design+fix | Satış tara-sətirlərində QAYIDIR/QAYITMIR + partiya-modal UI + SABAH: N5
- Satış formunda hər tara sətrində [Qayıdır|Qayıtmır] seçimi: Qayıtmır → TA-«satışla çıxış» + AVTO Məsrəf (Qablaşdırma · retro:1 — MAYA artır, KASSA toxunulmur; pul alışda çıxıb — ikiqat çıxış olmaz), sətir altında dəyər önizləməsi; qiymətsiz növdə xəbərdarlıq.
- Partiya görünüşü: inline mətn paraqraf kimi uzanırdı (sahib stress-testi) → sətirdə yığcam «ən köhnəsi N gün · M partiya», altında partiya-sətirləri (tarix + N gündür, max 4 + «daha N»).
- Backend Handoff-a N1 tam spec yazıldı (varlıqlar · FIFO batches · pul qaydaları · satış inteqrasiyası).
- **SABAH İLK İŞ (sahib 12.08 axşam): N5 «Partiya mayası» dizayn sualları** — logistika/soyuducu/çeşidləmə/tara xərclərinin GÖNDƏRİLƏN yükün mayasına bağlanması (Backlog-da N5 namızəd). Sonra N3 Yanacaq · MOBİL batch. Tara test-datası (14 növ · 90 qəbz) hələ brauzerdədİr.

## [2026-08-12 · 6] feature | N1 tamamlama: PARTIYA-FIFO ageing + SATIŞ↔TARA bağlılığı (sahib qərarları) + balans UI yekunu
- **Partiya-FIFO (sahib: «4 əd 27 gün + 4 əd 5 gün ayrı görünməlidir»):** taraCalc-da hər çıxış öz tarixli partıyadır (batches[tərəf|növ]); qayıdan ƏN KÖHNƏdən silinir (_bCons FIFO); sayım artığı/əskiyi də partiyaya düşür. Detal modalında növ sətri: «4 əd — 27 gün · 4 əd — 5 gün (+N partiya)»; tərəf sətrində ən köhnəsi; «qayıtmır» siqnalı da ən köhnə partiyadan.
- **Satış formunda TARA bölməsi (sahib №3 təsdiqi; delivery-note praktikası — məhsul+tara BİR sənəddə):** Gəlir→Satışda switch «Yüklə qayıdan tara getdi» → növ+say sətirləri (anbar balansı göstərilir, aşma BLOK) → saxlayanda avto TA-göndərmə qəbzi(ləri), qeydində GS-№ (ikitərəfli iz). Birdəfəlik/qayıtmayan üçün hint → «Satışla çıxış» (maya axını dəyişmədi).
- **Balans UI yekunu (sahib rəy turu):** kart seli → yer-sətirli ledger → sətrə klik → MODAL (növ-növ + Qaytar); Qaytar sayı avto-dolur; «Haradan» REYESTRDƏN yox BALANSDAN (çıxış=reyestr, geri=balans qaydası); depozit sahəsi qayıtmada YALNIZ açıq depozit varsa («açıq: X» başlıqla); qəbz jurnalı cədvəl + filtr/axtarış/səhifələmə + klik-detal; növlər AD→SAYI→QİYMƏT; alış qəbzində verIn/ödəyən məcburi; TA-bağlı SR ləğvində modal xatırlatma (→Sayım).
- QALIQ: 14-növlü/89-qəbzli test datası brauzerdədir — sahib «sil» deyəndə təmizlənəcək. Sonra: N3 Yanacaq · MOBİL batch.

## [2026-08-12 · 5] fix+design | TARA ALIŞI = SƏRMAYƏ (sahib təsdiqi + web-araşdırma) — avto-Məsrəf SƏHV İDİ, geri çəkildi
- Sahib sualı («5000 bim × 100₼ hara yazılır?») → web: uzunömlürlü qayıdan tara AKTİVDİR (amortizasiya olunur), alışda məsrəf yazmaq mayanı şişirdir. Alışın Qablaşdırma-məsrəf axını (12.08·4-ün son əlavəsi) LƏĞV.
- Yeni: alış qəbzində pul sahələri MODALIN İÇİNDƏ (anbar-alış pattern-i, form açılmır): switch «pul qeydi yazılsın — SƏRMAYƏ» (default açıq) + cəm məbləğ (boş = say × kataloq) + təchizatçı (reyestrdən, opsional) + Nağd/Nisyə → avto SR-qeyd (kind:'sermaye', cat:'Tara — <növ>', qəbz № qeyddə; nisyə → verəcək avtomatik). Maya toxunulmur.
- Dövrə (sahib təsdiqlədi): itki/zədə/əskik → ZİYAN · yenisinin alışı → SƏRMAYƏ · satışla gedən → MAYA · ayrıca satılan → GƏLİR. Amortizasiya v1-Ə GİRMİR.
- Backlog-a yazıldı: gələcək «Yeşik istehsalı» = 9-cu qəbz növü (İstehsal) — sahib MVP-ni şişirtməməyi tapşırdı, indi yazılmır.

## [2026-08-12 · 4] feature | N1 TARA UÇOTU İCRA OLUNDU — qəbz-əsaslı qayıdan tara (spec: hesabat/N1 Tara dizayn - 2026-08-12.md)
- **İki yeni varlıq:** `userTaraTypes` (REYESTR-CRUD, seed yox — ad·vahid·qiymət·qeyd + deaktiv + qeydsiz-sil) · `userTaraMoves` (TA-### qəbzlər). Persist ÜÇLÜYÜ tam: K1 validator + setState yükləmə + persistUser xəritəsi + _kl avto-audit adları + cfgTaraDays.
- **Balans TÖRƏMƏDİR** (taraCalc memo): yer('f:id'|'p:ad') × növ; mənfi balans save-qapısında BLOK; düzəliş = ƏKS QƏBZ (silmə yoxdur, kağız prinsipi).
- **7 qəbz növü + sayım:** alış · satışla çıxış · göndərmə(Quba) · qayıtma · onlarda qaldı · itki(→AVTO ZİYAN) · bağlararası köçürmə · sayım («CƏM YAZ, fərqi sistem tapsın» — əskik → avto-ziyan, D-23 pattern-i).
- **UI:** Materiallar & Anbar → «Anbar | Tara» seqmenti. Tara tabı: «kimdə nə var» balans kartları (tərəf kartında «N gündür kənarda» + 1-klik «Qaytarma qəbzi» + açıq depozit) · növlər reyestri · qəbz jurnalı (son 60). 4 modal (qəbz sticky-strukturlu · sayım · növ · sil-təsdiq).
- **Pul axınları (sahib qərarlarına uyğun):** depozit OPSİONAL sahə — yalnız izlənir (tərəf kartında), kassaya toxunmur · export-maya: «satışla çıxış»da ✓ → Məsrəf formu AVTO-DOLU açılır (Qablaşdırma; kassa blokları işləsin deyə birbaşa arxa-plan yazısı QƏSDƏN yox) · «onlarda qaldı»da ✓ → Gəlir formu (Xidmət/Digər) avto-dolu.
- **«Qayıtmır» siqnalı:** tərəfdə tara + son göndərmədən > cfgTaraDays (Tənzimləmələr → Xəbərdarlıq hədləri, default 30) → Xəbərdarlıqlarda amber siqnal, klik → Tara tabı.
- **Sahib inline rəyi (12.08):** növ modalında Vahid sərbəst mətn idi → REYESTRDƏN SEÇİM (ədəd/dəst/kq/litr/metr + Vahidlər kataloqu + «+ Yeni vahid…» — material formaları ilə eyni qayda; UoM idarə olunan lüğətdir, sərbəst mətn dublikat yaradır).
- MOBİL hələ 12.08 səhər buildindədİr — N3-dən sonra batch. NÖVBƏTİ: sahib klik-turu + N3 Yanacaq.

## [2026-08-12 · 3] build | MOBİL ×4 REBUILD — 10–12.08 yığını (perf memo · avto-audit · N2 tam dəst · adbaad təyinat · modal sticky)
- tpl 560 621 / logic 742 674 → 1 329 685 bayt ×2 (agri-mobil + safari-src); round-trip assert PASS (tpl===DC · logic===DC); iphone bundle 1.4 MB yenidən yığıldı.
- `mobil/support.js` root ilə sinxronlandı (69 134 → 60 135 — köhnə runtime qalığı idi).
- Yığına daxil: state-keyed memo 14× perf · avto-audit + sessiya hadisələri · sahə işi «yaradıldı» auditi · N2 davamiyyət tam (modal · dirty-Saxla · retro-təsdiq · 3-vəziyyətli banner · axtarışlı çox-seçim · aylıq təqvim) · adbaad aylıq təyinat + sürücü-kilid · modal sticky CSS. src.html köhnə artefakt — toxunulmadı.
- NÖVBƏTİ: N1 Tara kodu (spec: `hesabat/N1 Tara dizayn - 2026-08-12.md`) → N3 Yanacaq.

## [2026-08-12 · 2] design | N1 Tara DİZAYNI QƏTİLƏŞDİ — sahib 7 form-cavabı + web-praktika axırması
- Sahib FORMLA 7 qərar verdi (hamısı təklif variantları): iki sinif (qayıdan/birdəfəlik) · sadə yer modeli (bağ+tərəf) · sahiblik v1-də YOX · export-tara avto-mayaya · 8 qəbz-hadisəsi · «cəm yaz» sayım istəyəndə · Anbarda «Tara» tabı. Netting qaydası: mənfi sətir yalnız «onlarda qaldı» seçimindən törəyir.
- Sahib tapşırığı ilə web-araşdırma: itki 10–15%/il (RPA) · ➕tərəf-balans ekranı («kimdə nə var») · ➕«qayıtmır» siqnalı (cfgTaraDays, icarə-pattern) · ⚑depozit və ⚑icarə-tarası sahib təsdiqində. Spec: `hesabat/N1 Tara dizayn - 2026-08-12.md`.
- Qalan 3 sual CAVABLANDI (12.08 axşam): depozit v1 HƏ-opsional · icarə ⏸ təxirə · seed yox, növlər reyestr-CRUD. Sonra: MOBİL ×4 → N1 kodu → N3.

## [2026-08-12 · 1] research | Rəqib analizi — Agromanager (BE): sayt + 5 video-transkript · sahib qərarları A1–A4
- Sayt (5 modul) + AM8 videoları + 3 webinar transkripti analiz olundu → `research/Rəqib — Agromanager (BE) 2026-08-12.md` («Video-transkriptlərdən dərin tapıntılar» bölməsi).
- **Sahib qərarları:** ✅A1 qəbz-əsaslı tara modeli + ✅A2 qablaşdırma netting («kim ödəyir», fakturada mənfi tara sətri) → N1 dizayn girişi · ⏸A3 validate-only TƏXİRƏ («hər gün girib təsdiq verməyə bilərəm — lazım olsa edərik») · ✅A4 sahib redaksiyası: yığım cavabdehliyi QRUP/kateqoriya səviyyəsində (məs. «həmyerlilər»), adbaad YOX (adsız günəmuzd qaydası qorunur) + **zədəli yeşiyin qrupa geri-izi YADDAŞA** (ehtiyac sonra yoxlanacaq, bəlkə lazım olmadı).
- Ən dəyərli tapıntılar: leeggoed-netting · eigenaar-change (virtual qəbz-cütü ilə sahiblik dəyişimi — Quba/N6 modeli) · klus «cəm yaz, fərqi sistem tapsın» · qrup-QR yeşik bağlantısı · keyfiyyət nümunəsi foto ilə · AM8 «400 ticket → canlı səsvermə» (bizim sahib-təsdiq qaydasının validasiyası).
- Qeyd: onların hər mexanizmi barkoda söykənir — bizim N1 kağız-birinci qurulmalıdır. MOBİL ×4 + N1/N3 gündəmdə qalır.

## [2026-08-11 · 8] yekun | Gün bağlandı: klik-tur SAHİB İCRA ETDİ ✓ · N2 canlı rəylə cilalandı · QA datası silindi · sabah mobil+N1/N3
- **Klik-tur:** sahib öz sözü ilə icra etdi («operator yaradıb icazələr verib yoxlamışam») — problem bildirilmədi → U1–U3 + audit sahib təsdiqi sayılır.
- **N2 sahib canlı-rəy raundu (6 inline rəy, hamısı icra):** ① form → MODAL (açıq «xiyarskoy» kart rədd) ② dirty-Saxla + boş gün icazəsi (heç kim gəlməyən gün yazıla bilir) ③ modal sticky başlıq/düymə (bütün modallara) ④ çip divarı → axtarışlı çox-seçim; sonra taglar da çıxarıldı (100 işçi arqumenti) — seçilənlər siyahı başında ⑤ «gəldi 11 / işdə 4» qarışıqlığı → «Gəldi (davamiyyət) / İşdə (fakt)» etiketləri + günəmuzd işsiz-fərq siqnalı ⑥ Mirzə görünmürdü → cədvəl bütün daimi işçiləri göstərir, sürücü günləri driver sahəsindən.
- **Aylıq adbaad təyinat** (11.08·7) sahibin «sürücü 2 dəfə seçilir» tapıntısı ilə tamamlandı: sürücü seçilən ad işçi siyahısında kilid + driver dəyişəndə adlardan avto-çıxarma. Sahib sualı «texnikasız sürücü?» → web-əsaslı cavab: sürücü sahəsi yalnız texnika ilə (mövcud davranış düz), texnikasız gündə sürücü ADİ işçidir.
- **QA test datası:** 61 davamiyyət + 31 iş qeydi (iyun–avq) yazıldı, sahib baxdı, id-prefikslə silindi (real qeydlər toxunulmaz; `__attQaBak1108` ehtiyat backup açarı brauzerdə qalır — 1 həftə sonra silinə bilər).
- **SABAH (12.08):** ① MOBİL ×4 rebuild (10-11.08 bütün yığını) ② N1 Tara → N3 Yanacaq. Gözləmədə: Göllər · S6 seçimi · aqronom · G3.

## [2026-08-11 · 7] feature | Aylıq maaşlı iş sətri SAY → ADBAAD seçim (sahib sualı + web-təsdiq: crew-lər adla təyin olunur)
- «Yeni əməliyyat»da Aylıq maaşlı seçiləndə say xanası əvəzinə axtarışsız çox-seçimli işçi siyahısı (bağın adbaad işçiləri, ✓ ilə); say adlardan törəyir. Günəmuzd köhnə kimi say+cins (adsız qayda toxunulmaz).
- Seçilən adlar `plannedStaff` kimi qeydə düşür → **Tamamla iştirak çipləri avto-dolur** (attendees varsa onlar, yoxsa plan); davamiyyət SƏRT qapısı indi səhər planında da adbaad işləyir (gəlməyən ad → blok).
- Rasional: aylıq sayı heç nəyə xidmət etmirdi (haqq hesablanmır); dünya praktikası daimi heyəti işə ADLA təyin edir (Croptracker/Oracle work-order modeli), say yalnız anonim kütlədə.

## [2026-08-11 · 6] fix+feature | N2 sahib rəyi (3 bənd): banner məntiqi · retro-TƏSDİQ axını · çip sıralaması
- ① **Sarı banner 3 vəziyyətli oldu** («ekrandan getmir» şikayəti): TƏSDİQ GÖZLƏYİR (tünd amber + Sahibdə «Təsdiqlə» düyməsi) / istifadəçi nəyisə DƏYİŞİBSƏ «düzəliş yazılacaq» (amber) / toxunulmayıbsa sakit boz «qeyd göstərilir — dəyişməsən heç nə yazılmır».
- ② **Retro-təsdiq (sahib: «3 gün geri yazı təsdiqlə olsun» — təsdiq SAHİBDƏNDİR):** keçmiş günə yazı `pending` bayrağı ilə düşür (Sahib özü yazanda avto-təsdiq + approvedBy izi); Xəbərdarlıqlarda «Təsdiq gözləyən davamiyyət» siqnalı (klik → həmin tarix açılır); «Təsdiqlə» yalnız Sahib rolunda; təsdiq auditə.
- ③ **Çip sıralaması (100 işçi sualı):** həm davamiyyət kartı, həm Tamamla çipləri əlifba (az-locale); 12+ işçidə «işçi axtar…» xanası; Tamamlada gəlməyənlər sona; davamiyyət kartında «Hamısını seç / Təmizlə» + «N/M seçilib» sayğacı.
- ④ **Günəmuzd kartda qalır (web-əsaslandırma):** muster roll praktikası — günəmuzd/mövsümi əmək gündəlik davamiyyət reyestrinə DAXİLDİR (kənd təsərrüfatı klassik istifadə sahəsi); bizim sərt qapı günəmuzd cap-ını bu saydan alır. Qeyd: tam muster-roll günəmuzdu ADBAAD yazır — sahib «adsız say» qaydasını saxlayıb; hüquqi tabel istənsə gələcək genişlənmədir.

## [2026-08-11 · 5] feature | N2 DAVAMİYYƏT İCRA OLUNDU — gündəlik «gələnlər» qeydi + sərt iş-bağlantısı + aylıq təqvim
- Sahib 5 qərarı (form): adbaad YALNIZ daimi işçilər (09.07 «günəmuzd adsız» qaydası QORUNUR — günəmuzd say+cins) · briqadir yazır · bugün+3 gün retro (kənar tarix BLOK, hər düzəliş auditə) · SƏRT bağlantı · mövcud Davamiyyət tabeli genişlənir.
- **Yeni varlıq `userAttendance`** [{date,farm,staff[],gm[{cat,gender,count}],note,who,when}] — gün+bağ unikal, təkrar saxlama=düzəliş (audit «davamiyyət düzəlişi»). Persist ÜÇLÜYÜ tam: xəritə + yükləmə + _kl avto-audit adı.
- **UI:** Sahə işləri → Davamiyyət tabeli başına yaşıl «Günlük davamiyyət» kartı (tarix + bağ seçimi (çoxbağda) + işçi çipləri + günəmuzd kateqoriya/cins/say sətirləri + qeyd). Mövcud qeyd → amber «düzəliş» xəbərdarlığı.
- **Sərt qapılar:** ① opSave — davamiyyətli gündə iş qeydi kateqoriya üzrə «gələnlər»dən ÇOX işçi apara bilməz (cap kateqoriya səviyyəsində, cins yox — yalnış blok olmasın); davamiyyətsiz günə (retro pəncərədə) iş qeydi BLOK — amma yalnız attList boş deyilsə (köhnə demo axınlar qırılmır). ② Tamamla çipləri — davamiyyətdə olmayan adbaad işçi «— gəlməyib» boz/kilidli.
- **Görünüşlər:** aylıq işçi sətrində «N gün gəlib · M gün işdə · K gün TƏYİNATSIZ» · işçi modalında AY TƏQVİMİ (yaşıl gəlib·işdə / sarı təyinatsız / bənövşəyi davamiyyətsiz işdə) · günlük tabeldə «Gəldi:» sətri + təyinatsız amber · Xəbərdarlıqlarda bu günün təyinatsız siqnalı.
- Mənbə: Səlahəddin bəy müsahibəsi №1 ağrı («girib arxa qapıdan çıxır») + sahib ikiqatlı model qərarı. Web-doğrulama: crew-leader entry + günlük qeyd + istisna-yoxlama standart praktikadır.
- MOBİL hələ köhnə kodda — klik-tur sonrası batch. Sabah üçün: sahib canlı testi.

## [2026-08-11 · 4] audit | Sahib qərarı: «HƏR ŞEY auditə düşməlidir, əl ilə sadalamadan» — AVTO-AUDİT + sessiya hadisələri
- **Avto-audit (persistUser, tək nöqtə):** audit sətri gətirməyən HƏR yazı üçün generik sətir avto-yaranır — kim · modul (cari view) · «dəyişiklik» · hansı məlumat toxundu (açar→AZ ad xəritəsi, ~38 açar). Zəngin əl qeydləri üstünlüyünü saxlayır (onlar varsa avto yaranmır). Gələcək funksiyalar da avtomatik örtülür — handler unudsa belə.
- **Sessiya hadisələri:** giriş etdi · çıxış etdi · ⛔ deaktiv hesabla cəhd · ⛔ icazəsiz rol cəhdi — hamısı «Giriş» modulu ilə auditə.
- **Təhlükəsizlik hadisəsi:** «Baxır» rejimində RƏDD EDİLƏN yazı cəhdi də auditə (əvvəl yalnız toast idi).
- Texniki: persistUser-ə `_force` bypass (audit-only yazılar qapıdan keçsin — məs. Baxır-view-da çıxış, rədd qeydi); recursion yox (force çağırışlar userAudit daşıyır → avto-branch işləmir).
- Baxılmadı (bilərəkdən): klik/baxış hadisələri — web praktikası «state change + security decision» deyir, baxışlar jurnalı zibilləyir. Sahib istəsə sonra əlavə olunar.

## [2026-08-11 · 3] fix | Sahib tapıntısı: sahə işinin YARADILMASI auditə düşmürdü — opSave-ə audit sətri əlavə olundu
- Boşluq: fwList üçün yalnız «ləğv edildi» + «tamamlandı» auditə yazılırdı; «yaradıldı» YOX idi (klik-tur addım 9 bunu tələb edirdi). İndi hər jurnal sətri (multi-kvartal qrupda hər biri) ayrıca audit sətri: `— → Sİ-0XX Növ (blok) · qrup N-dən`.
- Module adı canlı qeydlərlə eyni: «Sahə işləri» (baseAudit-dəki köhnə «Əməliyyatlar» demo seed-dir, toxunulmadı).

## [2026-08-11 · 2] backlog | Müsahibə namizədləri — sahib qərarı: ✅N1 tara · ✅N3 yanacaq · ✅N2 aylıq davamiyyət (redaktə ilə) · ❌N4 GPS · ❌N5 plan-axını · ⏸N6/N7
- Backlog-a 3 bənd yazıldı (2026-08-11 bölməsi); N2 sahib redaksiyası: per-işçi jurnal yox — AYLIQ görünüş (hansı günlər işdə). N4 rədd («texnika saatı onsuz da qeyd olunur, GPS-ə ehtiyac yoxdur»), N5 rədd («gündəlik plan olduğu kimi qalsın»). Research faylında statuslar işarələndi.

## [2026-08-11 · 1] research | Müştəri müsahibəsi №1 — Səlahəddin bəy (Meladora, İsmayıllı, 120 ha) saxlandı + analiz
- Xam: `uploads/Səlahətdin müsahibə 1ci hisse.txt` → analiz: `wiki/research/Görüş — Səlahəddin bəy 2026-08-11.md`.
- Validasiya: norma-altı qeyd, dərman-anbar qalığı (FIFO+sahədə işlək), məsrəf-maya, rol modeli — onun ağrılarına birbaşa oturur.
- 7 YENİ namizəd (N1–N7: tara uçotu · per-işçi davamiyyət · yanacaq · texnika saatı/GPS · plan→təsdiq axını · 3-cü tərəf anbar · soyuducu xərc bloku) — **sahib qaydası ilə Backlog-a YAZILMADI**, təsdiq gözləyir.
- ⚠ YENİ QAYDA (sahib, 10.08): research → Backlog keçidi yalnız sahib təsdiqi ilə; scope böyütmə qadağandır.

## [2026-08-10 · 2] perf | «Dona-dona işləyir» — KÖK SƏBƏB: törəmə getter-lər hər müraciətdə sıfırdan hesablanırdı → STATE-KEYED MEMO (1 klaviş ≈950 ms → ~70 ms, 14×)
- **Diaqnoz (canlı ölçü, istifadəçi görünüşündə):** 1 klaviş vuruşu = 977 ms; data kiçik (110 KB, parse 1 ms), DOM kiçik (650 node) → yük hesablama qatında. renderVals ≈ 1130 ms.
- **Kök səbəb:** kvartals · ekmeler · materials · finLedger · expensesL və s. GETTER-dir — bir render içində onlarla dəfə oxunur, hər oxunuşda tam FIFO/törəmə yenidən qaçırdı (O(n²) effekti).
- **Həll:** `_m(k,fn)` state-keyed memo (hər setState yeni state obyekti → keş avto-boşalır; bir render içində hər getter 1 dəfə). 21 getter + lossRowAllocOf(kvId) sarındı. QAYDA: state-i yerində mutasiya etmək olmaz (onsuz da qadağa idi).
- **Bonus alət:** renderVals-a 14 `__rvT` ölçü-markeri (window.__rvMarks) — gələcək yavaşlıq şikayəti blok-blok saniyəsində tapılır; overhead ~0.
- **⚠ Köhnə runtime dərsi təkrarlandı:** JS düzəlişi HOT-RELOAD-la tətbiq olunmur — tam reload lazımdır (istifadəçi sessiyası köhnə kodda qaldığından ilk ölçülər çaşdırıcı idi). Reload sessiyanı login-ə atdı — sahib avtomatik geri daxil edildi.
- Yoxlama (login sonrası, Sahə işləri): nav klik 1 ms · input 68 ms · renderVals 22 ms · >8 ms blok YOXDUR.
- MOBİL ×4 rebuild GÖZLƏYİR — klik-tur + bu perf düzəlişi birgə batch.

## [2026-08-10 · 1] docs | HANDOFF SİNXRONU — 22.07→08.08 dəyişiklikləri Backend Handoff-a köçdü + Cost Price ziddiyyəti düzəldi
- Sahib sualı («wikini backend devə versəm, anlayacaq?») → audit 2 boşluq tapdı: ① Cost Price.md-in köhnə abzası sort bölgüsünü «ağac sayı payı» ilə yazırdı — qərar ÇƏKİ ilədir (R-07/Decisions); üstəlik ölü ≈0.37 demo bloku qalmışdı (05.07-də silinmişdi). ② Handoff 22.07-də donmuşdu — 03–08.08 işi yalnız log-da idi.
- **Cost Price.md düzəldildi:** bölgü çəki-əsaslı (90/10 misalı + hədəfli xərc qaydası ilə), 0.37 bloku çıxdı, D-12 proqnoz + D-23 «ziyan mayaya girmir» qeydləri əlavə.
- **Backend Handoff §5a (YENİ) + status/§4 yeniləndi:** D-23 Ziyan (stok-təsirli material ziyanı, sayım-əskiyi avto, maya/kassa toxunulmaz) · D-12 proqnoz · replant + lossRowAllocOf · №16 əl norması (userTaskNorm+cfgNormPct) · Göllər · Məhsullar+FAO kateqoriya · U1 userSysUsers · U2 cfgRolePerms/userRoles (3 səviyyə, Sahib kilidi) · R3 override/tombstone + 3-pilləli silmə · gəlir növü giKind + qoyuluş-prefill · Reyestr 2.0 canlı balans/detal. RBAC bölməsi: 3 client qapısı (view · yazı · bağ-əhatə) + server tövsiyəsi — etiket-scope əvəzinə ID-scope, uyğunsuzluqda DENY-default.
- Qalan handoff borcu: kapital reyestrinə qoyuluş inteqrasiyası spec-i (Backlog Backend xətti) · .xlsx ixrac formatları.

## [2026-08-08 · 1] U3 İCRA OLUNDU — bağ-əhatə tətbiqi + «Baxır» dərin düymə gizlətmə
- **Bağ-əhatə (scope):** scopeFarmIds (etiket→farm-id; 'Bütün bağlar'/Sahib/tapılmayan etiket → null=məhdudiyyətsiz — kilidlənmə əvəzinə açıq, prototip qərarı) + **MƏRKƏZİ BAĞ-QAPISI** (view-qapısı pattern-i): əhatədənkənar bağ / «Bütün bağlar» RENDER OLUNMUR → əhatənin birinci bağı + toast. Bağ seçicisində yalnız öz bağları; «Yeni bağ yarat» gizli + farmAddSave guard. 5297 köhnə «backend vəzifəsi» şərhi yeniləndi.
- **«Baxır ◐» dərin düymələr (_cwCur):** Ödə/Ödəniş al (_openPay guard-toast + canPay ×3: kassa sətirləri · balans cədvəli · məsrəf sətirləri) · sahə işi Tamamla/ləğv (sətir + detal modalı) + «Davam et» · anbar sayım + transfer düymələri gizli. persistUser YAZI-QAPISI son qapı olaraq qalır (bu qat yalnız görünüş dürüstlüyüdür).
- Qalan: kapital reyestrinə qoyuluş inteqrasiyası (Backend xətti) · server R-21. MOBİL ×4 rebuild GÖZLƏYİR — sahib klik-turu nəticələri ilə birgə batch.
- Paralel: sahibə 05.08 yenilikləri üçün klik-tur marşrutu verildi (A rol/icazə · B gəlir növü · C kassa-0 qoyuluş · D məhsullar · E tənzimləmələr).

## [2026-08-05 · 18-son] Gün bağlandı — yekun-yekunu (18-dən SONRAKI 3 xırda + QƏTİ mobil sinxron)
- 18-ci girişdən sonra: ① gəlir formunda **Kanal** «Xidmət/Digər» rejimində GİZLƏNİR (satış anlayışıdır — verifier tapıntısı) ② sahib sualı: «Mədaxil elə kassaya pul qoyuluşu deyil?» — BƏLİ, eyni şeydir; «Sahibkar qoyuluşu yaz» düyməsi yeni mexanizm YOX, həmin mədaxilə prefill QISAYOLdur (dublikat anlayış yoxdur — təsdiqləndi) ③ mobil ×4 QƏTİ yekun rebuild: tpl 546 694 / logic 711 666 → 1 284 164 bayt ×2 (round-trip tpl===DC · logic===DC PASS) + iphone bundle 1.4 MB. Root DC ilə TAM sinxron.
- Sabahın gündəmi dəyişmədi → [[Backlog]] «SABAHA (06.08)» bloku.

## [2026-08-05 · 18] GÜNÜN YEKUNU — sistem intizamı günü: Reyestr 2.0 + işçi qatları + istifadəçi/icazə + Tənzimləmələr + Məhsullar + Gəlir növü — MOBİL ×4 SİNXRON
- **Günün tam siyahısı (girlər 1–17):** ① mobil ×4 səhər rebuild-i ② REYESTR 2.0 R1–R4 (canlı balans · 7 sütun · detal modalı 8 tabda + əlaqəli canlı qeydlər · baza override-edit + tombstone silmə + 3-pilləli qayda · sort başlıqları · tel: linklər · 45-simvol kəsmə) ③ işçi qatları (bannerlər · dublikat getdi · deaktiv İşçilərdə · real rol matrisi · user↔işçi körpüsü) ④ U1+U2 istifadəçi CRUD + CANLI icazələr (rol modalı · ◐/✓ · view-QAPISI · persistUser YAZI-QAPISI — «Baxır» ARTıq heç nə yaza bilmir) ⑤ Tənzimləmələr 2.0 (4 bölmə · sadə dil · audit) ⑥ Məhsullar real reyestr + FAO-üslublu kateqoriya kataloqu (çip-zolaq, Maliyyə kateqoriyaları tip-seçicili) ⑦ Gəlir NÖVÜ (satış / xidmət-digər) + Sahibkar qoyuluşu qısayolu.
- **İki KİRİTİK öz-tapıntı:** setState yükləmə xəttində 3 açar çatışmırdı (persist üçlüyü → ÜÇ NÖQTƏ dərsi) · TDZ xətası (_canWriteReg) — ikisi də dərhal bağlandı.
- **MOBİL ×4 REBUILD (gecə):** tpl 546 694 / logic 711 666 → 1 284 164 bayt ×2 (round-trip PASS) + iphone bundle 1.4 MB; load-test ERR 0. src.html köhnə artefakt.
- **SABAHA:** ① sahib klik-turu (bugünkü BÜTÜN yeniliklər — xüsusilə rol/icazə ss-ləri və gəlir növü) ② Göllər bölməsi (sahib məlumat verəcək) ③ S6 import ④ «hər reyestr bağ-bağ» S-işi ⑤ U3 bağ-əhatə tətbiqi + «Baxır» dərin form-bloku (backend R-21 xətti) ⑥ təmiz başlanğıc ⑦ S2d qrafik narazılığı. → [[Backlog]]

## [2026-08-05 · 17] GƏLİR NÖVÜ + SAHİBKAR QOYULUŞU (sahib 2 tapıntısı, araşdırmalı)
- **«Yeni gəlir yalnız məhsul satışıdır»:** real praktikada (fermer uçotu) gəlirə custom work/xidmət, subsidiya, icarə və s. daxildir → formda «Gəlir növü» seqmenti: **Məhsul satışı** (köhnə tam form, dəyişməz) / **Xidmət ⁄ Digər gəlir** (Kateqoriya — Maliyyə kateqoriyalarının Gəlir tipindən, +yeni yolu ilə · Məbləğ birbaşa · məhsul/miqdar/kanal TƏLƏB OLUNMUR). Qeydə giKind:'other'+cat yazılır.
- **Təcrid:** incomeL 'other'-i süzür → Satış xülasəsi/kanallar/maya TƏHRİF OLUNMUR; Gəlir səhifəsində ayrıca «Xidmət / Digər gəlir» kartı (say·cəm, satır-satır, ləğv düyməsi — mövcud finCancel axını). Nisyə FIFO/balans uçotu eyni qaydalarla işləyir (nAll note məhsulsuz qeyddə kateqoriyanı yazır). Kassa: nağd digər gəlir kassaya düşür ✓.
- **«Kassa 0 ikən məsrəf»:** blok ƏSLİNDƏ VARDI (xcKassaOver/srKassaOver/matOverdraft — «nağd ödəniş BLOKLANIB…») — sahib görüntüsü başqa reijm (retro/veriləcək) ilə bağlı idi. ƏLAVƏ OLUNDU: blok mesajında **«Sahibkar qoyuluşu yaz (mədaxil)»** düyməsi — Kassa əməliyyatı draweri mədaxil rejimində, çatışmayan məbləğ və «Sahibkar qoyuluşu» qeydi ilə PREFILL açılır (qoyuluş = kapital, GƏLİR DEYİL — 16.07 owner-draw simmetriyası). Kapital reyestrinə dərin inteqrasiya → Backend/Backlog.
- İki köməkçi düzəliş: fincat modalı gəlir formundan açılanda (tgt:'gi') seçim avto qayıdır; openCreate gəlir prefill-inə giKind/cat/amount əlavə.

## [2026-08-05 · 16] Məhsul KATEQORİYASI — 3 iterasiya sahiblə: sabit siyahı → sərbəst mətn → ÇIXARILDI → FAO-üslublu İDARƏ OLUNAN SEÇİM
- Sahib zənciri: «kateqoriya hardan gəlir?» (uydurma sabit siyahı idi) → sərbəst mətn edildi → «meyve≠meyvə — bu kateqoriya olmalı deyil?» → çıxarıldı → «kateqoriya OLMALIDIR, webdə araşdır harda yazılır».
- **Araşdırma (FAO ICC):** bitki təsnifatı NƏZARƏTLİ LÜĞƏTdİr — məhsul aqro-istifadəsinə görə qrupa BİR dəfə təyin olunur; siyahı yerli şəraitə uyğunlaşdırılır.
- **İcra:** Kateqoriya = SEÇİM (baza qruplar: Meyvə · Tumlu · Çəyirdəkli · Giləmeyvə · Qərzəkli · Sitrus · Üzüm · Tərəvəz · Dənli · Digər + userProdCats) + «+ Yeni kateqoriya əlavə et» (tək nöqtə, case-insensitive dublikat → mövcuda yönəlir). Yeni modal sahə-tipi: addcat (tək-inputlu addable). userProdCats persist üçlüyü tam. Cədvəl/detal/edit/audit kateqoriyanı göstərir.

## [2026-08-05 · 15] MƏHSULLAR REAL REYESTR OLDU (sahib: «təkcə Alma/Üzüm — nə qədər məntiqlidir?» → təsdiq)
- Köhnə «MVP-də sabitdir» toast-u getdi — «+ Yeni qeyd» real modal açır: Ad* · Kateqoriya (Meyvə/Giləmeyvə/Üzüm/Qərzəkli/Tərəvəz/Digər) · Vahid. userProducts persist (3 nöqtə tam); user sətirlərində edit/sil (istifadə təsiri: kvartal+sort sayı), hər sətirdə deaktiv switch.
- **Seçimlər CANLI:** kvartal wizard-ın və əkmə formunun Məhsul siyahısı, sort modalının Məhsul sahəsi artıq productNames getter-indən (baza sortsByProduct açarları + userProducts − deaktivlər). Yeni məhsul dərhal seçilə bilir; deaktiv məhsul BÜTÜN seçimlərdən düşür.
- **«Sortlar» sütunu CANLIDIR** (_sortsOf — statik köhnəlmiş siyahı getdi) + detal modalı (kateqoriya/vahid + canlı sortlar + kvartal sayı).
- Qeyd: ekmeLifeDef yeni məhsullarda boşdur — ömrü əkmə formasında əl ilə yazılır (mövcud yol); kataloq-ömrü R3+ təkmilləşdirməsidir.

## [2026-08-05 · 14] TƏNZİMLƏMƏLƏR 2.0 İCRA OLUNDU (sahib: «yaz baxaq»)
- Yastı 11-sətirli cədvəl getdi → **4 bölmə kartı**: Bağ & Torpaq defaultları (başlanğıc nöqtəsi · cərgə arası · səviyyə adları) · Aqro nəzarət hədləri (doza ±% · norma % · intensivlik ×2) · Əmək & Ödəniş (dövr + gün) · Xəbərdarlıq hədləri (icarə günü + norma-altı pəncərə GÜZGÜSÜ — Xəbərdarlıqlar tabı ilə eyni cfgNaPeriod state-i, iki yerdən idarə).
- Solda yapışqan bölmə-nav (klik → karta scroll); hər parametr: sadə ad + 1 cümlə təsvir (jarqon/tarix qeydləri çıxdı) + kontrol + **«default: X» hinti** + dəyər fərqlidirsə **«defolta qaytar»** (null yazılır → default oxunur).
- **AUDİT BOŞLUĞU BAĞLANDI:** hər dəyişiklik «Tənzimləmələr» modulu ilə auditə düşür (köhnə → yeni; cfgPrev snapshot-u ilə); seqment seçimləri və defolta-qayıtma da daxil.
- Dirty-✓ patterni qorunur; «Baxır» rejimində kontrollar dəyər-mətnə dönür (oxunuş). Köhnə config-cədvəl yolu və registryCols config sahəsi ölü qaldı (oxunmur).
- Qəsdən edilməyən (plan üzrə): alt-səhifələr, axtarış xanası (parametr sayı art anda), yeni parametr.

## [2026-08-05 · 13] Sahib sübutu: «Baxır rejimində 1 ₼ borc ödədim» → MƏRKƏZİ YAZI-QAPISI (persistUser)
- Yazı-blok əvvəl yalnız «+ Yeni qeyd» + reyestr elementlərini örtürdü — dərin düymələr (Kassa «Ödə», drawer-lər, Tamamla…) keçirdi. Kök həll: BÜTÜN yazılar persistUser-dən keçir (tək nöqtə) → guard: cari view «Baxır (◐)»dırsa yazı RƏDD olunur + toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı».
- Semantika: ◐ modulda düymələr görünə bilər, amma NƏTİCƏ yazılmır (pul, qeyd, konfiq — heç nə). Sahib və tanınmayan köhnə rollar toxunulmur; «Tam» view köhnə kimi.
- UI-görünüş gizlətmələri (dərin düymələrin özü) modul-modul backend R-21 xəttində qalır — artıq təhlükəsiz: basılsa da yazılmır.

## [2026-08-05 · 12] Sahib sızma tapıntısı — MƏRKƏZİ VIEW-QAPISI + «Baxır» yazı-bloku
- **«Briqadir hər yeri gəzə bilir» (kart kliki → texnika/maliyyə, bell → xəbərdarlıqlar…):** nav gizli olsa da daxili keçidlər yoxlanılmırdı. FIX — MƏRKƏZİ QAPI renderVals-da: icazəsiz view RENDER OLUNMUR → ilk icazəli modula setState + toast («Bu modul rolunuza açıq deyil»). Hansı yolla gəlməsindən asılı deyil — tək nöqtədə bağlanır; drawer da bağlanır.
- **«Baxır (◐) olsa belə hər şeyə müdaxilə edir» — yazı-blok tətbiqi:** ① «+ Yeni qeyd» düyməsi ◐ modulda GİZLİ (isCreateView) + openCreate guard-toast ② REYESTR ◐-də OXUNUŞ: switch→«aktiv/deaktiv» mətni, material-toggle→mətn, norma-input→dəyər, rəng palitrası gizli, edit/sil qələmləri yox, detal modalında Redaktə/Sil gizli, Tənzimləmələr input/seçiciləri dəyər-mətnə dönür. QEYD (dürüst hədd): dərin forma-içi düymələr (məs. iş qeydi Tamamla) hələ mərhələlidir — backend R-21-in əsas işi.
- **«İşçi qeydi nədir?»:** bannerə izah cümləsi — login↔işçi körpüsü (işçidirsə «qeydə bax», deyilsə «—»).

## [2026-08-05 · 11] Sahib rəyi — matris klik-dövrəsi rədd edildi → ROL İCAZƏ MODALI + Qeyd görünürlüyü
- **«Kliklə dəyişir, × edən kimi silinir — çox pisdir»:** xəna-klik dövrəsi və başlıqdakı × SİLİNDİ. İndi: başlıqda qELƏM → «Rol icazələri» modalı — hər modul üçün Görmür/Baxır/Tam seqmenti (seçim dərhal persist + audit); «Rolu sil» İKİ-ADDIMLI təsdiqlə (yalnız custom + istifadəçisiz; istifadəçili rolda izah). Matris özü oxunuş görünüşü qaldı (tooltip ilə).
- **«Qeyd yazıram, ekranda yoxdur»:** istifadəçi Qeydi indi adın altında (e-poçtdan sonra kəhrəba sətir, 45 simvol kəsmə).
- body-scroll kilidi rolePermAsk-ı tanıyır.

## [2026-08-05 · 10] U1+U2 İCRA OLUNDU — istifadəçi CRUD + CANLI rol-icazə matrisi (+KİRİTİK persist tapıntısı)
- **⚠ KRİTİK ÖZ-TAPINTI:** bugünkü 3 açar (userGoller/userRegPartyEdits/userRegBaseDel) K1+persistUser-də VAR İDİ, amma setState YÜKLƏMƏ xəttində YOX idi — yazılırdı, reload-da İTİRDİ. Düzəldi. **DƏRS YENİLƏNDİ: persist zonası ÜÇ nöqtədir — K1 validator + setState yükləməsi + persistUser xəritəsi («persist üçlüyü» artıq həqiqətən 3 yerdir).**
- **U1 İstifadəçi CRUD (sahib cavabları: parolsuz demo · yalnız Sahib idarə edir):** «+ Yeni qeyd» Sistem girişi tabında işləyir → sysuser modalı (Ad* · E-poçt* giriş açarı · Rol · Bağ əhatəsi · Qeyd; e-poçt/ad dublikat yoxlaması). userSysUsers persist (3 nöqtə tam). Cədvəl: ad altında e-poçt · user sətirlərində deaktiv switch (hesab SİLİNMİR) + qELƏM · İşçi qeydi körpüsü. Deaktiv hesabla LOGİN BLOKLANIR («hesab deaktiv edilib»). Yaradılan istifadəçi öz e-poçtu ilə girir — currentUserName/Role state-dən oxuyur; girişdə ilk icazəli modula düşür.
- **U2 CANLI matris (sahib: yeni rol + əməliyyat səviyyəsi OLSUN):** xərcə 3 səviyyə — · görmür / ◐ baxır (yalnız oxu) / ✓ tam; Sahib xanaya kliklə dövrə edir (cfgRolePerms persist + audit «icazə dəyişdi»); Sahib sütunu KİLİDLİ (lockout qorunması). «+ Yeni rol» → userRoles (default: heç nə görmür, Sahib açır); custom rol istifadəçisizdirsə × ilə silinir. Nav görünürlüyü artıq matrisdən törəyir (_navAllowed → _permOf; Operator/Aqronom defaultları köhnə davranışla eyni). _canWriteView hazırlanıb — ◐ səviyyəsinin yazı-blok tətbiqi (create düyməsi və s.) NÖVBƏTİ addımdır.
- **Reqressiya fix:** users siyahası «Operator (briqadir)» etiketindən sonra isOperator yoxlaması startsWith-ə keçdi (davranış qorundu). Matris modul adları nav.az-dan (verifier tapıntısı — label sahəsi yox idi).
- Qalan: ◐ yazı-blok tətbiqi · U3 bağ-əhatə tətbiqi · U4 Handoff R-21 genişlənməsi · MOBİL rebuild batch. → [[Backlog]], plan: `hesabat/Sistem girişi planı - 2026-08-05.md`

## [2026-08-05 · 9] İŞÇİ QATLARI PAKETİ — sahib «web-ə görə düzəlt» dedi, D1–D4 İCRA OLUNDU
- **Analiz + araşdırma:** `hesabat/İşçi qatları analizi - 2026-08-05.md` — 3 qat (login / adlı heyət / günəmuzd kateqoriyaları) düzgündür, təqdimat zəif idi.
- **D1 İzah bannerləri:** İşçilər · Günəmuzd kateqoriyaları · Sistem girişi tablarının başında 1-2 cümləlik info-kart (taskTab patterni).
- **D2 Dublikat + deaktiv:** aylıq maaşlı ŞƏXSLƏR «Günəmuzd kateqoriyaları» CƏDVƏLİNDƏN çıxdı (regWorkers seçiciləri TOXUNULMAZ — iş qeydində hər ikisi lazımdır); **deaktiv açarı İşçilər tabına gəldi** (_staffSwOf) — KÖHNƏ 'workers|Ad' açarını yazır: dim, süzgəclər, mövcud data dəyişmədi. İşçilər cədvəli indi Status + Kassadan ödəyər + əməliyyatlar (7 sütun). 03.08 «switch yalnız kateqoriyalarda» qərarına yenidən baxıldı — real çaşqınlıq sübutu.
- **D3 Rol matrisi DÜRÜSTLƏŞDİ:** butafor 5 rol × 7 modul getdi → REAL 3 rol (Sahib · Operator · Aqronom) × canlı nav modulları; dəyərlər _navAllowed mənbəyindən. roleNames/roleModules/rolePerms sahələri ölü qaldı (oxunmur).
- **D4 user↔işçi körpüsü:** Sistem girişi cədvəlinə «İşçi qeydi» sütunu — login adı userStaff-da varsa «qeydə bax» (staff detal modalına keçid), yoxdursa «—».
- **Tab adları:** «İşçi kateqoriyaları»→«Günəmuzd kateqoriyaları» · «İstifadəçilər & Rollar»→«Sistem girişi & Rollar».
- MOBİL rebuild gÖZLƏYİR (bu paketlə birgə batch).

## [2026-08-05 · 8] GÜNÜN YEKUNU — REYESTR 2.0 TAM PAKET (R1–R4) + mobil ×4
- **R4:** reyestr cədvəl başlıqları SORT olunur (asc→desc→sönür; balans/qiymət ədədi, mətn az-locale; config xaric) + telefon xanaları tel: linkidir (klik zəng, stopPropagation — detala mane olmur).
- **Günün tam mənzərəsi:** R1 dürüstlük (canlı balans · real sahələr · Göllər CRUD) → sahib 2 rəy turu (sütunlar · detal · işarə-yönləndirmə · ardıcıl çiplər) → R2 detal modalı 8 tabda + əlaqəli canlı qeydlər → R3 baza override-edit + tombstone silmə + 3-pilləli qayda → R4 konsistensiya.
- **MOBİL ×4 REBUILD:** tpl 525 942 / logic 683 877 bayt → agri-mobil + safari-src (1 234 677 bayt, round-trip assert PASS) + iphone bundle 1.3 MB; load-test ERR 0. Günün BÜTÜN dəyişiklikləri mobildədir.
- Qalan açıq: Göllər ayrıca bölmə (sahib məlumatı gözlənilir) · S6 import · «hər reyestr bağ-bağ» S-işi · S2d qrafik narazılığı. → [[Backlog]]

## [2026-08-05 · 7] Sahib tapıntısı: baza tərəflərdə sil yox idi → TOMBSTONE silmə açıldı
- Sahib: «Yara Azerbaijan-da sil/edit düyməsi yoxdur, qaydanı yoxlaya bilmirəm» — köhnə B7 «base seed silinmir» qaydası sahibin «seed-lərdə də hamısı olsun» cavabı ilə EVEZLƏNDİ (yalnız müştəri/təchizatçıda).
- **Mexanizm:** userRegBaseDel tombstone xəritəsi (deletedKvartals patterni) — baza sətri cədvəldən VƏ seçimlərdən (regCustomers/regSuppliers filtri) çıxır; tarixi qeydlər adı ilə qalır; surət auditdə («müştəri (baza)»); orfan userRegPartyEdits açarı da təmizlənir. Persist üçlüyü tam.
- Baza tərəf sətirlərində artıq qELƏM+ZİBİL ikisi də var; detal modalında da Sil (regDetailCanDel). 3-pilləli qayda qoruyur: borclu Yara (−25) silinməz — qırmızı blok.
- Digər tabların baza qeydləri dəyişmədi (sortlar: sahib qərarı 07-10; materials/tasks/units: məntiqə bağlı — «təmiz başlanğıc» həll edəcək).

## [2026-08-05 · 6] R3 İCRA OLUNDU — baza override-edit + 3-pilləli silmə qaydası
- **Silmə qaydası (sahib təsdiqli):** təsdiq modalı artıq TƏSİRİ deyir — _regDelImpact: ① açıq balans (BÜTÜN bağlar üzrə, tərəf-tablarda) → qırmızı blok kartı + Sil düyməsi sönülü («əvvəl borcu bağla») ② balans sıfır + istifadə var → amber xəbərdarlıq «N qeyd var — tarixçə köhnə adla qalır» ③ istifadəsiz → «sərbəst silinir». İstifadə sayı tab-tab: müştəri=satış+ödəniş · təchizatçı=alış+məsrəf/sərmayə+ödəniş · işçi/kateqoriya=iş qeydləri · material/vahid=anbar sətirləri · sort=əkmələr · əməliyyat=iş qeydləri · kateqoriya=maliyyə qeydləri. regDelConfirm blocked-də işləmir.
- **Baza müştəri/təchizatçı OVERRIDE-EDIT (sorts patterni genişləndi):** cədvəldə baza tərəf sətirlərində artıq qELƏM var (edit-only, sil yox); modal ad-kilidli (caBaseNote generik oldu), Növ/Telefon/Ünvan/VÖEN/Qeyd redaktə olunur → userRegPartyEdits['customers|Ad'] (yalnız bazadan fərqli/dolu dəyərlər; boş sahə = baza qalır; boş obyekt → açar silinir). Cədvəl + detal modalı override-i göstərir («baza qeydi · redaktə edilib»). Persist üçlüyü: K1 _O + persistUser xəritəsi + oxunuş.
- **Detal modalı:** Redaktə düyməsi indi baza tərəflərdə + baza sortlarda da (regDetailCanEdit); Sil yalnız user qeydlərində; baza-hint mətni tab-a görə dürüst (materials/tasks/units → «təmiz başlanğıc» işinə bağlı olduğu deyilir).
- QƏRAR (məsləhətçi, log üçün): materials/tasks/units/workers baza redaktəsi QƏSDƏN açılmadı — bu sahələr məntiqə bağlıdır (PHI/doza yoxlamaları, vahid axınları, avto-qiymət); yanlış override siləntı yaradır. «Təmiz başlanğıc» gələndə baza seed-lər çıxarılacaq və məsələ kökündən həll olunacaq.
- QALAN: R4 (sort başlıqları · tel: linklər · konsistensiya) + MOBİL rebuild paket sonunda. → [[Backlog]]

## [2026-08-05 · 5] R2 İCRA OLUNDU — detal modalı BÜTÜN əsas tablarda + əlaqəli canlı qeydlər
- **Detal-açan tablar genişləndi:** müştəri/təchizatçı + İşçilər · Materiallar · Sortlar · Əməliyyatlar · İşçi kateqoriyaları · Vahidlər · Kateqoriyalar — plain mətn xanaları kliklidir (switch/input/balans/action obyekt-xanaları toxunulmaz; goller/config qəsdən yox).
- **ƏLAQƏLİ CANLI QEYDLƏR bloku (modalın altı):** müştəri — satışlar (say·cəm) + açıq nisyə + alınan ödənişlər; təchizatçı — anbar alışları + məsrəf/sərmayə + verilən ödənişlər; işçi/kateqoriya — iş qeydləri sayı + balans (veriləcək işarəsi); material — partiyalar (say·cəm qalıq) + vəziyyət bölgüsü; sort — əkmə qeydləri (say·kvartal); əməliyyat — vahid/material tələbi/norma mənbəyi + iş qeydləri; vahid — anbar istifadəsi; kateqoriya — tip üzrə qeyd sayı·cəmi (Kanal → satışlar). Hamısı bağ-süzgəcli, finAct/finPays/fwList/materials/ekmeler-dən CANLI.
- Modal: Balans sətri yalnız tərəflərdə (regDetailShowBal); baza-hint mətni dinamik; user qeydlərində Redaktə/Sil (kateqoriyada tip-açarlı _rArr).
- QALAN R-işlər: R3 (edit/delete normallaşması: baza override-edit + silmə qaydası borc→blok/xəbərdarlıq/sərbəst) → R4 (sort başlıqları, tel: linklər, konsistensiya). MOBİL rebuild paket sonunda.

## [2026-08-05 · 4] Sahib rəyi 2 — sütunlar + TƏRƏF DETAL modalı (R2 ilk parça)
- **Alt-yazı rədd edildi → SÜTUNLAR:** Müştəri/Təchizatçı cədvəli 7 sütun oldu — Ad · Növ/Kateqoriya · Telefon · Ünvan · VÖEN · Qeyd · Balans (canlı); baza qeydlərində yeni sahələr «—». isTwo alt-yazı yolu atıldı (template tipi qaldı, istifadə olunmur).
- **Sətrə-klik DETAL (sahib: «uzərinə basanda details açılsın»):** hər mətn xanası kliklidir → regDetail modalı: bütün sahələr k/v + Mənbə (baza/istifadəçi) + CANLI balans (klik → Kassa & Balanslar) + user qeydində Redaktə/Sil düymələri (mövcud _regEditOf/_regAskDel axınlarına keçid); baza qeydində dürüst izah. Balans/status/edit düymələri öz işini görür (yalnız mətn xanaları açır). body-scroll kilidi regDetail-ı da tanıyır.
- **Təchizatçı Ünvan placeholder-i boş idi** → «şəhər / rayon, küçə, bina…».
- Qeyd: R2-nin qalanı (əlaqəli qeydlər — satışlar/alışlar/borc tarixi — digər tablarda detal) NÖVBƏDƏDİR.

## [2026-08-05 · 3] Sahib canlı R1 rəyi — 4 düzəliş + Göllər qaydası
- **«İnputları doldurdum, cədvəldə görünmür»:** Ünvan/VÖEN/Qeyd artıq ad xanasının ALTINDA kiçik meta sətridir (isTwo hüceyrə tipi; «VÖEN: …» prefiksli, « · » ayırıcı) — həm müştəri, həm təchizatçı; axtarış meta mətnində də axtarır. Açar/edit/sil təhlükəsizliyi: _cellName helper — 1-ci sütun obyekt olanda da ad mətn hissəsindən götürülür (userRegOff açarları dəyişmədi).
- **Balans kliki:** tip yox, İŞARƏ həlledicidir — müsbət→Alacaq (arK), mənfi→Verəcək (apK); tooltip da istiqaməti deyir (sahib: «təchizatçıda +10 alacaqdır, verəcəyə atırdı»).
- **Ünvan placeholder:** «Sədərək bazarı» getdi → neytral «şəhər / rayon, küçə, bina…» (sahib: «vulqar qalır»).
- **Kvartal çipləri ardıcıl:** bağ → məhsul → kvartal №-si sort-u (əvvəl qarışıq gəlirdi: 2-ci Şaftalıdan sonra 4-cü Alma).
- **GÖLLƏR QAYDASI (sahib):** «ayrıca böyük bölmə olmalıdır — ətraflı məlumat verəndə düzəldərik, plana yaz» → Backloga yazıldı (6b), R1 CRUD-u ilkin hal kimi qalır, əlavə iş DAYANDI.

## [2026-08-05 · 2] R1 İCRA OLUNDU — Reyestr 2.0 birinci mərhələ (dürüstlük)
- **Sahib cavabları (6 sual):** Göllər=real reyestr · seed-lərə «təmiz başlanğıc» GƏLƏCƏK amma edit HAMISINDA olsun · sahələr: Növ+telefon+ünvan+VÖEN+qeyd (HEÇ BİRİ məcburi deyil) · sıra R1→R4 · bağ-bağ ayrıca S-iş · **silmə qaydası (sahib təsdiqi): açıq borc → BLOK (əvvəl borcu bağla), borc sıfır + tarixi qeyd → xəbərdarlıqla silinir, istifadəsiz → sərbəst (R3-də icra).**
- **R1a — Balans CANLI:** Müştəri/Təchizatçı cədvəlində statik seed rəqəmləri atıldı — _regBalCell finLedger.balanceRows-dan (bağ süzgəcli cəm); klik → Kassa & Balanslar (arK/apK); hərəkətsiz tərəfdə dürüst «— hərəkət yoxdur». Yeni hüceyrə tipi isBtn (link-stil düymə).
- **R1b — Real sahələr:** müştəri modalına Növ (Fiziki/Hüquqi), təchizatçıya Kateqoriya + hər ikisinə Ünvan/VÖEN/Qeyd (hamısı opsional, boş sahə açar kimi yazılmır — _tv); user sətirlərində «İstifadəçi əlavəsi» yazısı getdi → real Növ/Kateqoriya görünür; edit prefill tam.
- **R1c — Göllər REAL reyestr:** userGoller (bağ-stamplı, farmMatch süzgəci) — add modalı (kind:'gol': ad* · mənbə · suvardığı kvartallar MULTI-ÇİP seçimi · status · qeyd), edit/sil (audit surətli), switch hər sətirdə (goller _regSwitchTabs-a düşdü), «+ Yeni qeyd» düyməsi açıldı (isCreateView istisnasından çıxarıldı). «Suvarır» sütunu kvartal etiketlərindən törəyir. Yeni modal sahə-tipi: multi (çip toggle).
- **Persist üçlüyü tam (03.08 dərsi):** userGoller → K1 validator (_AO) + persistUser açar xəritəsi + state oxunuşu.
- Texniki: regRowsSrc artıq hüceyrə-obyektləri də daşıyir (cells map obyekt-safe); regQ axtarışı onsuz da c.v üzrə işləyirdi.
- Qalan: R2 (detal drawer) → R3 (edit/delete normallaşması + silmə qaydası) → R4 (konsistensiya). MOBİL rebuild R-paketinin sonunda batch. → [[Backlog]]

## [2026-08-05] Mobil ×4 rebuild — 04.08 borcu bağlandı
- Root DC-dən (agri FMS.dc.html) tpl 519 596 + logic 655 672 bayt çıxarılıb skeletlərə yazıldı: `agri-mobil.html` + `agri-mobil-safari-src.html` (hər biri 1 199 797 bayt; JS-string escape, round-trip assert tpl===DC · logic===DC PASS) + iphone bundle yenidən yığıldı (1.3 MB). Load-test hər ikisində ERR 0.
- Əhatə: 04.08-in BÜTÜN dəyişiklikləri artıq mobildə — №16 norma qatı · Ziyan tabı redizaynı · Sayım fərqi kateqoriyası · replant qorumaları (lossRowAllocOf, boş-yer limiti, itki silmə) · Dashboard ziyan kartı + Gəlir info-sətri.
- `mobil/src.html` QƏSDƏN toxunulmadı (köhnə artefakt — 07-10 qərarı).
- Növbədə: sahibin «böyük task»ı (yazanda plan+suallar) → S6 import. → [[Backlog]]

## [2026-08-04] GÜNÜN YEKUNU — S5 KLİK-TURU TAM KEÇDİ ✅ (A/B/C/D) + Ziyan redizaynı + №16 Norma qatı
- **S5 rəsmən bağlandı.** Sahib bütün blokları real kliklə keçdi: A (Ziyan jurnalı + filtrlər/detal/CSV), B (sayım əskiyi → avto-Ziyan), C (replant — 3 bug çıxdı, hamısı düzəldi), D (proqnoz maya — «bənövşəyi blok işləyir» təsdiqi). Klik-tur cəmi ~15 düzəliş çıxartdı — hamısı həmin gün bağlandı.
- **C blokunun yekun təmiri (söhbətin sonu):** sahibin «sildim» dediyi yanlış «Fuji · 60–63 · 280 · 04.08» replant qeydi əslində datada qalmışdı (probe ilə təsdiqləndi) — assistant birbaşa storage-də sildi: qeyd çıxarıldı, −280 itki «yeri doldurulub (Golden əkməsi)» aldı, audit sətri yazıldı. Son vəziyyət probe ilə təsdiqləndi: f1k1-də yalnız baza + Golden(60–63×70); cərgə 60–63 = Golden×70 · −70 itki; cərgə 64 = Fuji×70. Modal ↔ xəritə ziddiyyəti bitdi.
- **Ziyan tabı redizaynı (sahib 5 rəyi əsasında):**
  1. «Obyekt» jarqonu → «Nə itib / zədələnib» (material/maşın adı + yer); istifadəçi mətni ayrıca «Təsvir» sətri; səbəb boşsa «— yazılmayıb».
  2. Mənfi işarə getdi (jurnalda hər şey onsuz da itkidir): «280 ağac», ay cəmində «281 ağac itki».
  3. Baş kartlar 4→3: Ümumi dəyər · Ağac itkisi · Qeydlər (əl/avto bölgüsü). «Kateqoriya bölgüsü» kartı silindi — çiplər eyni işi görür.
  4. **Sayım fərqi ayrıca kateqoriyadır** (öz çipi/rəngi) — oğurluq şübhəsi «Material» altında gizlənmirdi, görünür oldu. Köhnə qeydlər sayim bayrağından törəyir, migrasiyasız.
  5. **Texnika qeydində obyekt = maşın adı** (reyestrdən) — «hansı texnika» sualı bitdi.
  6. Eyni gündə sıra: son yazılan üstdə (id-timestamp); tarixin altında kiçik saat (yeni qeydlərdə), detalda «· saat HH:MM».
  7. Səbəb qabarıq: ikinci sətirdə tünd/qalın, quyruq (yazan · mənbə) sönük.
  8. **İqtisadi/təbii anlayışı TAMAM yığışdırıldı** (sahib: əvvəl A-variant «avto sinif» istədi, baxıb «yığışdır» dedi) — çip, kart bölgüsü, CSV sütunu, detal işarəsi hamısı getdi; userLossMeta.cat datada qalır, oxunmur.
- **Ziyan görünürlüyü (sahib qərarı A+B):** (A) Dashboard-da ziyan kartı siqnal zolağından «Gəlir–xərc · Sərmayə» maliyyə sırasına köçdü — 4-cü kart «Ziyan — 2026: X ₼ · N qeyd · mənfəətə girmir», klik → tab (sahib siqnal-zolaq variantını bəyənmədi, bu yerləşməni təsdiqlədi). (B) Gəlir → Satış xülasəsində amber info-sətir «Ziyan — bu il: X ₼ · N qeyd — mənfəətə/mayaya daxil deyil». Prinsip qorunur: ziyan MƏSRƏF DEYİL (ikiqat uçot olmaz) — izahat banneri genişləndi.
- **Norma qatına yaradılış-anı sahəsi (sahib: “add zamanı da olmalıdır”):** «Yeni əməliyyat növü» / edit modalında opsional «Norma — adambaşı/gün (bu bağ üçün)» — aktiv bağa yazılır, edit-də prefill+silmə, müşahidə işində yoxdur; audit normanı qeyd edir.
- Sabaha: mobil ×4 rebuild (bugünkü BÜTÜN dəyişikliklər mobildə yoxdur!) + sahibin «böyük task»ı (hələ yazmayıb) + S6 import növbəsi. → [[Backlog]]

## [2026-08-04] Klik-tur C — itki bölgüsü mərkəzləşdi + itki qeydi silmə (sahib zidd-görüntü bugu)
- **Bug:** modal «F60–64-də Fuji ~0» deyəndə xəritə «Fuji ×70» göstərirdi — iki fərqli qeyd (baza Fuji vs silinməmiş 280 replant). Üstəlik yeni −70 itki MÜSTƏQİL «başdan» bölünüb artıq ÖLÜ 60-cı cərgəyə yazıldı (−140), canlı isə 64-də idi.
- **Fix 1 — lossRowAllocOf (mərkəzi metod):** bütün itki bölgüsü XRONOLOJİ + hər əkmənin cərgə-cərgə CANLISINA cap-lənmiş. İstehlakçılar: xəritə lossRowInfo, seksiya çipləri, replFreeN, plantSave avto-doldurma — 4 nadirən-sinxron nüsxə 1 metoda endərildi.
- **Fix 2 — itki qeydi silmə:** İtki tarixçəsində doldurulmamış qeydlərdə zibil düyməsi → təsdiq modalı → userLosses-dan silinir (userLossMeta təmizlənir, audit «itki qeydi silindi»). «Geri alınmır» prinsipi yanlış-qeyd təmiri üçün yumşaldıldı — iz auditdə.
- **Fix 3 — modal aydınlığı:** «~N ağac» mətni indi «bu əkmə qeydində» deyə dəqiqləşir + həmin cərgələrdə başqa əkmə varsa qeyd əlavə olunur; «BAŞDAN bölünür» → «canlısı olan cərgələrə bölünür».
- Sahib təmir yolu (3 addım): stray −70 itkini sil (yeni düymə) → 280 Fuji replant əkməsini sil → açılan 280 itkidə «Yenidən əkin» → bloklu modal → «Yeri doldurulub — işarələ». → [[Regression Checklist]] #131

## [2026-08-04] Klik-tur C — replant ikiqat doldurma bugu (sahib skrini: cərgə 140/70)
- **Bug:** Golden ümumi «Əkmə qeyd et» forması ilə ölü Fuji cərgələrinə əkiləndən SONRA itki qeydi açıq qaldığı üçün «Yenidən əkin» hələ işləyirdi — 280 Fuji üstünə əkildi, cərgə 140/70 oldu. Üç qat düzəliş:
  1. **Boş-yer limiti:** replant maksimumu = min(itki sayı, cərgələrdəki real boş yer: tutum − canlı). Yer 0-dırsa əkin bloklanır — modal amber izah + «Yeri doldurulub — işarələ» düyməsi (filledBy:'manual').
  2. **Avto-möhür:** ümumi əkmə formu açıq itkinin cərgələrini TAM doldurursa itki avto «yeri doldurulub» alır (filledBy = yeni əkmə id) + audit «yeri dolduruldu (avto)».
  3. **Geri-açılma:** dolduran əkmə silinəndə itki yenidən açılır (filledBy təmizlənir) + audit.
- Replant modal default sayı da boş yerlə məhdudlaşır; «çıxarılan: N» mətni orijinal itki sayını göstərməyə davam edir.
- Sahibə təmir yolu: yanlış 280 Fuji replant qeydini Əkmələr siyahısından silmək → itki açılır → «Yenidən əkin» → bloklu modal → «işarələ». → [[Regression Checklist]] #130

## [2026-08-04] Klik-tur C bloku — çoxsortlu cərgə bugları (sahib skrini: cərgə 60–63)
- **Bug 1 «Fuji ölüb, etiketdə hələ var»:** cərgə siyahısında sort etiketi indi yalnız CANLI sortları göstərir (cərgə-sort canlı = əkilən − həmin sortun itkisi, lossRowInfo.bySort). 70 Fuji ölüb + 70 Golden əkilib → etiket «Golden», nöqtə rəngi canlı sortun. Hamısı ölübsə köhnə «boş · əvvəl X» qaydası dəyişməz; ölən sort detalda tarix kimi qalır.
- **Bug 2 «bütün cərgə boyu seçdim — ancaq 1-ci seksiyaya yazdı»:** D-01 v2 sadələşməsi düzəldildi — əl-saylı bütöv-cərgə əkməsi seksiyalara TUTUMA MÜTƏNASİB paylanır (35+35), boş xanalar baza sortu ilə dolur; cəmi dəyişmir, yer düz olur.
- QEYD: «−70 itki» nişanı QALIR — itki tarixi faktdır; «yeri doldurulub» yalnız cərgə detalındakı «Yenidən əkin» axını ilə yazılır. Ümumi əkmə formu ilə əkilən replantın itkiyə avto-bağlanması = açıq təklif (sahibə verildi). → [[Regression Checklist]] #129

## [2026-08-04] №16 Norma qatı — əl norması (bağ-bağ) + konfiq hədd + norma blokunun aydın dili
- **Sahib rəyi 1 («bir cümlədə hamısını soxursan aydın olmur»):** iş detalındakı norma-altı bloku sətir-sətir oldu — işçi sayı · «yığmalı idilər (N nəfər × norma)» · «faktiki yığıblar» · «normadan az (X — Y% az)» · səbəb ayrıca xətlə. İşçi sayı YENİ qeyddə normaAlti.heads-dən, KÖHNƏDƏ qeydin öz workers[].count cəmindən (sahib düzəlişi: «köhnədə də adam sayı var»). Jurnal çip tooltip-i eyni dildə.
- **Sahib rəyi 2 («norma necə hesablanır?») → plan təsdiqi → №16 icra olundu:**
  - **Əl norması:** Reyestr → Əməliyyatlar cədvəlində yeni «Norma — adambaşı/gün» sütunu (base + user işlərdə; müşahidə işində bağlı). **BAĞ-BAĞ saxlanır** (userTaskNorm[task][farm]) — sahib modeli: «ikinci bağ birinci kimi doldurulsun, dəyişən öz yaddaşında qalsın» → aktiv bağın öz dəyəri yoxdursa digər bağın dəyəri placeholder-də «digər bağdan: X» görünür və hesabda miras işləyir; yazılan yalnız aktiv bağa düşür. «Bütün bağlar» rejimində redaktə bağlı (oxunuş).
  - **Prioritet:** əl (öz bağ) → əl (digər bağdan miras) → son-10 median (köhnə yol, dəyişməz).
  - **Konfiq hədd:** Tənzimləmələr «Norma kənarlaşma həddi (%)» (cfgNormPct, default 20; 0.8 hardcode getdi). persist üçlüyü tam: state + K1 + persistUser (03.08 dərsi).
  - **Şəffaflıq:** Tamamla mesajları və detal bloku norma MƏNBƏYİNİ deyir («reyestrdə əl ilə təyin» / «son N qeydin medianı»); qeydə src/n yazılır. Task rename-də userTaskNorm açarı köçür.
- **QEYD (açıq prinsip, sahib sözü):** «hər reyestr bağ-bağ olsun, ikinci bağ birincidən köçürülsün» — ÜMUMİ reyestr prinsipi kimi Backloga yazıldı (işçi kateqoriyaları və s. — ayrıca S-iş, sahiblə dizayn).
- Mobil ×4 rebuild GÖZLƏYİR (klik-tur düzəlişləri ilə birgə batch). → [[Backlog]], [[Regression Checklist]] #128

## [2026-08-03] GÜNÜN YEKUNU — S5 + sahib canlı raundu (8 tapıntı, v1–v11) — HAMISI BAĞLANDI
- **İcra:** S0 mini-run (26 PASS) → S5 tam (D-23 Ziyan + Replant + D-12 Proqnoz) → sahib canlı raundu: qəpik/fmt (v0) · ziyan-material REAL anbar əməliyyatı (v2) · mənbə kontekstli sahə/anbar (v3) · Texnika reyestr seçimi + İnfrastruktur qərarı (v4) · persistUser bugu + 2 qeydin BƏRPASI (v5 — KRİTİK) · sayım əskiyi → Ziyan avto (v6) · material adı + FIFO dəyər bərpası (v7) · Ziyan tabı REDİZAYNI: filtr/axtarış/aralıq/detal/CSV (v8) · kartlar loss-run standartına (v9) · texnika-xərc görünürlüyü (v10) · sol-accent klik bugu (v11).
- **Sabaha (04.08+):** ① sahib klik-turu: Ziyan tabı (filtr+detal+CSV), replant düyməsi, proqnoz «Saxla» — real qeydlə ② S6 import — sahib cavabları: CSV+copy-paste təsdiqi, hansı reyestrdən başlamaq ③ hesabatdakı 2 sual (ziyan default-dəyər təklifi; proqnoz sort səviyyəsi) ④ S2d maaş qrafiki narazlığı (28.07 qeydi) gündəmdə qalır.
- Sinxron: root + mobil ×4 (1 178 617 / iphone 1.3 MB) · wiki: log v1–v11 + Backlog + Checklist #121–127 + Damage Journal + index · hesabat ×2.

## [2026-08-03] S5 İCRA OLUNDU — D-23 Ziyan jurnalı + Replant + D-12 Proqnoz maya
- **Əvvəl S0 mini-run:** 26 assert PASS · JS-ERR 0 · storage bayt-dəqiq (89 356 — bu brauzerdə yeni real dataset). → [[Regression Checklist]]
- **D-23 Ziyan (Maliyyə 6-cı alt-tab):** ağac itkiləri AVTO düşür (itki=ziyan — sahib 22.07) — sətirdə «iqtisadi/təbii» tag + opsional ₼ dəyər (userLossMeta); əl qeydi modalı (userZiyan: Məhsul/Material/Texnika/İnfrastruktur/Digər, təsvir≥3, miqdar+vahid, dəyər, səbəb — kassaya TOXUNMUR); silmə təsdiqlə, surət auditdə; 3 stat kartı + aylıq qruplar + yararsız-material ipucu. Maya hovuzuna GİRMİR (dislaymer). Real data: 2 itki (−281 ağac) avto göründü. → [[Damage Journal]]
- **Replant («Yenidən əkin»):** cərgə detalı → İtki tarixçəsi sətrində düymə (yalnız cərgəli, doldurulmamış itki) → modal (say ≤ çıxarılan, tarix; gələcək tarix blok) → yeni əkmə (yaş 1, replantOf) + itkiyə filledBy/filledDate möhürü (tarixçə «yeri doldurulub»). KÖK DƏYİŞİKLİK: rowSorts törəməsi əkmə-id-aware oldu — eyni sort FƏRQLİ əkmələrdən TOPLANIR («95 köhnə + 5 replant»), yalnız eyni əkmə öz yazısını əvəz edir; seks çipləri sort üzrə birləşir; _existOfRow sorts unikal (itki ikiqat çıxmır). Simulyasiya (real qeyd f1k2 c3 Fuji): canlı 101→102, çip Fuji×1→×2, düymə söndü, lossOf(köhnə) dəyişməz ✓. Eyni-sort blok mesajı yeni axına yönləndirir. Backlog #8 QAPANDI.
- **D-12 Proqnoz maya (Maya tabı, bənövşəyi PROQNOZ bloku):** kvartal-kvartal «gözlənilən məhsul (t)» ƏL inputu (userForecast; avto-proqnoz YOX — 13.07 dərsi) → proqnoz maya = yığılmış xərc ÷ ton; fakt sütunu «N kq yığılıb · gözlənilənin X%-i»; «Saxla» yalnız dirty-də; fakt cədvəlləri TOXUNULMAZ. Real data: 10 t → 0.1310 ₼/kq ✓.
- **v2 (günorta, sahib rəyi şəkillə — «inputa yazmaqla nə azaldı?»):** MATERIAL kateqoriyası REAL anbar əməliyyatı oldu — anbardan seçim (baxılan bağın «anbarda» partiyaları, ad+qalıq), miqdar qalıq-kap (över → blok + qırmızı sətir), dəyər partiya qiymətindən AVTO (FIFO; əl override), save → matDeltas FIFO azalma + «yararsız» extraMatRows sətri (loc: «Ziyan — səbəb · tarix») + audit «ANBAR: … anbardan → yararsız». Pul hərəkəti YOXDUR. Silmə stoku QAYTARMIR — təsdiq modalında amber xəbərdarlıq (düzəliş yolu: Sayım). Digər kateqoriyalar üçün dürüst izah: yalnız jurnal (məhsul stok modeli backend işi). Test (real anbar): Parsinka 2250 ədəd siyahıda, 2 ədəd → ≈14 ₼ FIFO, 999999 → blok ✓.
- **v3 (günorta 2, sahib rəyi — «kvartal seçirəm, anbardan ziyan olur?»):** material mənbəyi KONTEKSTLİ oldu — kvartal seçilibsə HƏMİN kvartalın «sahədə işlək» materialları (kvId/loc uyğunluğu, rowMats qaydası; etiket «sahədən — kvartal»), kvartal boşdursa anbar. Boş-scope amber izahı; yararsız sətrinin loc-una mənbə əlavə olunur («· sahə: kvartal» / «· anbar»); audit «STOK: … sahədən/anbardan → yararsız». Test: f1k1 → Məftil 8400 m sahədən, 1 m → ≈0.80 ₼ ✓.
- **v4 (axşam, sahib rəyi — «Texnikada texnikalar çıxmalıdır»):** TEXNİKA kateqoriyasında reyestrdən maşın seçimi MƏCBURİ oldu (bağın userMachines-i, label: ad+növ+model+alış qiyməti; seçim → təsvir avto; hint: «dəyər = təmir/zərər məbləği, maşının tam qiyməti deyil»; reyestr TOXUNULMUR, machId/machName qeyddə+auditdə). Maşın yoxdursa amber yönləndirmə. İNFRASTRUKTUR (sahib qərarsız idi — məsləhətçi qərarı): reyestrsiz obyektlər üçün sərbəst mətn QALIR + formda yönləndirmə «şpaler/tros/boru → Material+kvartal yolu» (quruluş materialları onsuz da sahə stokudur). Test: 2 real maşın siyahıda, seçimsiz save bağlı ✓.
- **v5 (axşam 2, sahib 2 bug tapdı — İKİSİ DƏ DÜZƏLDİ + BƏRPA):** ① KRİTİK: persistUser-in açar xəritəsində userZiyan/userLossMeta/userForecast YOX idi — əl ziyan qeydi jurnala DÜŞMÜRDÜ (stok hissəsi isə yazılırdı — asimmetriya sahibin şəklində); xəritəyə 3 açar əlavə olundu, sahibin itmiş 2 qeydi (Ana xətt turba 10+10 m) anbar izlərindən (zyx.zyId) BƏRPA olundu — audit «bərpa» sətri ilə. ② «Toplu qiymət ver» siyahısı yararsızları da sayırdı — state!=='yararsiz' filtri (yararsız maya-da iştirak etmir, qiymət soruşulmur; say 2→0). Əlavə: «₼ dəyər» düyməsi artıq ƏL qeydlərində də işləyir (zyValAsk lossId|zid) — bərpa olunanlara dəyər yazmaq üçün. DƏRS: persist zonasına yeni açar = K1 + persistUser İKİSİ birlikdə — çek-listə düşdü.
- **v6 (axşam 3, sahib — «sayımda əskik yazıram, hara düşdü?»):** sayımın MƏNFİ fərqi artıq Ziyan jurnalına AVTO düşür — «Sayım əskiyi — [material] ([vəziyyət])», qty+vahid, səbəb sayım formasından, dəyər kəsilən partiyaların FIFO qiymətindən; matMoved YOX (stoku sayım onsuz da düzəldib — ikiqat azalma olmur); sətir altında «sayım fərqindən avto» izi; sayım modalının izahı yeniləndi; audit diff-inə «Ziyan jurnalına düşdü» əlavə. Sahibin bugünkü 1 litr əskiyi (Test derman, səbəb: Test) auditdən jurnala köçürüldü (dəyər 5 ₼). Artıq (müsbət) fərq ziyan deyil — yalnız audit.
- **v7 (sahib şəkillə — «turbaların olduğu bilinmir; dəyər niyə boşdur?»):** ① jurnal sətri material ADını həmişə göstərir — təsvirdə ad yoxdursa önə yazılır («Ana xətt turba (160-lıq) — Desildi turba»); ② bərpa olunmuş 2 qeydə itmiş FIFO dəyəri partiya qiymətindən geri yazıldı (10 m × 2.30 = 23 ₼ hərəsi; audit «dəyər (bərpa)») — yeni qeydlərdə avto-dəyər onsuz da işləyir, boş dəyər yalnız qiymətsiz partiyada qalır.
- **v8 (gecə — sahib tapşırığı: «dizayner+dev+QA şapkası ilə tabı düzəlt, filtr və s.») — ZİYAN TABI REDİZAYNI:** shrinkage-jurnal standartı (dövr+kateqoriya+səbəb filtri, kateqoriya cəmləri, mənbə izi, ixrac) app konvensiyaları ilə: ① kateqoriya ÇİP filtri (say ilə, toggle) ② axtarış (obyekt/səbəb/kim) + tarix aralığı + tərs-aralıq çipi + Təmizlə (Xərc-izahat patterni) ③ xülasə kartları SEÇİMƏ TABİ («— SEÇİM» etiketi) + YENİ «İQTİSADİ ZİYAN» kartı (tag-ın mənası görünür) ④ sətir-klik DETAL modalı (k/v cədvəli + mənbə izahı + ağac itkisindən «Kvartal/cərgə detalına keç» — replant oradadır; düymələr stopPropagation) ⑤ CSV ixracı (export drawer-ə «Ziyan jurnalı» tipi, FİLTRƏ TABİ; filtr sırasında CSV düyməsi) ⑥ yararsız-ipucu yalnız Hamısı/Material filtrində; boş-vəziyyət mətni filtrə uyğunlaşır. Qərar əsası: qrafik/cədvəl Y OX — az qeydlə süni doldurma; kart-list heterogen sətirlərə uyğundur. QA (state-level, real data): çiplər 5/2/3 · Material filtri 3 qeyd 51 ₼ · axtarış «turba»→2 · aralıq Avqust→3 · tərs-aralıq çip · detal+keçid · CSV 5 sətir — hamısı PASS, storage bayt-dəqiq.
- **v9 (sahib: «baxş kart niyə ağac itkisidir — ziyan təkcə ağac deyil»; loss-run standartı araşdırıldı: total incurred + claim count baş yerdə, növ bölgüsü mənbələri göstərir):** kartlar yenidən quruldu — ① ÜMÜMİ ZİYAN DƏYƏRİ (₼; sub «dəyəri yazılmış X/N qeyd») ② KATEQORİYA BÖLGÜSÜ (sətirli kart: növ · say → ən mənalı ölçü; sətir klik = həmin kateqoriyaya filtr; AğAC İTKİSİ artıq BİR SƏTİRDİR, headline deyil) ③ İQTİSADİ/TƏBİİ (iqtisadi ₼ + təbii sayı/ağac) ④ QEYDLƏR (əl/avto bölgüsü). QA: kartlar real datada düz, bölgü-klik filtri işləyir, storage bayt-dəqiq.
- **v10 (sahib: «texnikaya assign eləmişəm, ona dair heçnə yoxdur»):** machineId zənciri var idi (drawer seçimi → qeyd → Texnika kartı Təmir/baxım cəmi) amma GÖRÜNMÜRDÜ — indi Məsrəf sətrinin təsvirində «texnika: Belarus MTZ-82» və detal modalında ayrıca «Texnika» sətri (kart cəminə düşdüyü izahı ilə). Yoxlama: MS-047 (150 ₼, Tekeri deyisildi) sətirdə+detalda görünür, kart Təmir/baxım 400 ₼ ✓.
- **v11 (sahib: «klikdən sonra sol border itir», Anbar kartları):** kök — border shorthand aktivdə RƏNG dəyişəndə React onu yenidən yazıb dəyişməyən border-left-i əzirdi (shorthand/longhand konflikti). Hər iki kart dəstində (kateqoriya çipləri + vəziyyət kartları) tərəflər ayrıca yazıldı — sol 5px accent klikdən sonra da qalır.
- K1 validator: +userZiyan (_AO), +userLossMeta/+userForecast (_O). Audit: «Ziyan» modulu, «Maya/proqnoz», «Əkmələr/yenidən əkin».
- Sinxron: root + mobil ×3 TAM rebuild (tpl 505 907 / logic 622 236 bayt) + iphone bundle yenidən yığıldı.

## [2026-08-03] Qəpik dəqiqliyi — fmt() qlobal (sahib rəyi, şəkillə)
- Sahib (Xərc-izahat, «PUL HARA GEDİB»): Logistika/Qablaşdırma/Təmir/Əməliyyat 0.20 ₼ ola-ola «0 ₼» görünürdü; tələb — «ümumiyyətlə hər yerdə qəpiyinə qədər».
- Kök səbəb: fmt() tam manata yuvarlaqlayırdı; kateqoriya cəmi üstəlik Math.round(v) idi.
- Düzəliş: fmt() qəpik saxlayır (tam: «221 ₼», kəsirli: «0.20 ₼») — fmt işlədən BÜTÜN ekranlara şamil (dashboard, kassa, satış…). myCats/mySumStr/myCountStr Math.round təmizləndi; «qəpik fərqi yuvarlaqlaşdırmadandır» dislaymeri silindi (fərq artıq yoxdur).
- Sinxron: agri FMS.dc.html + mobil ×4 (iphone bundle escape variantı ilə).

## [2026-07-22 · 8] docs | Wiki sinxron raundu + sahibə 4-sort demo
Sahib «4-5 sort əkilib çıxarılsa necə görsənəcək» istədi — öz iframe-imdə müvəqqəti demo (state-level, saxlanmadan): cərgə 61-ə Qala×5/Rozblov X×4/Elegant Lady×3/Crimson Snow×2 əkilib çıxarıldı — İTKİ TARİXÇƏSİ-ndə 5 sətir (real −280 Fuji «cərgə 60–64 üzrə (başdan bölünüb)» + 4 sınaq), hər iki seksiya boş-rejim; screenshot `screenshots/demo - cərgə 61 - 4 sort əkilib çıxarılıb.png` sahibə göstərildi — «aydındır» təsdiqi. Sonra state bərpa olundu.
Wiki sinxronu (21.07 · bənd 6 borcu bağlandı): [[Orchards and Land]] (S4 callout — intensivlik · canlı say · «boş · əvvəl…» · İTKİ TARİXÇƏSİ · wizard-keç) + [[Plantings and Seasons]] (D-01 v2 çoxsort + D-11 v3 açıq kataloq/aralıq/canlı limit) + [[index]] banneri (S4 tam → növbəti S5).

## [2026-07-22 · 7] fix | v7 reqressiyası: əl-saylı baza cərgələri «boşalmış» görünürdü (v8) + cərgə detalına İTKİ TARİXÇƏSİ
Sahib: «real datama toxunmusan — cərgə 1–9 ağacları çıxarılıb». ARAŞDIRMA: data SİLİNMƏYİB (hər run-da storage bayt-dəqiq assert-lə sabit) — DİSPLEY reqressiyası idi: v7-də ro xəritəsindən ƏL-SAYLI intervalları çıxarmışdım, amma f1k1 bazasının Golden əkməsi rr[1,9,75] əl-saylıdır → cərgə 1–9 fallback-siz «sortsuz · tutum ≈70» göründü. Fix (v8): iki xəritə — ro=istənilən whole-row (tək-əkmə cərgələr, əl-saylı daxil → 1–9 ×75 qayıtdı), roAuto=yalnız avto-saylı — CELL-li (çoxsort) cərgələrdə fallback yalnız roAuto (v7-nin məqsədi — saxta «CS ×35» — qorunur). Əlavə dərs-fix: əl-saylı tək əkmənin DETAL sayı artıq tprMap-dən (×75), həndəsi 35+35=70 yox — siyahı ilə uyğunsuzluq bitdi (pre-existing idi).
İkinci sahib xahişi — «cərgə 61-də sədəcə Fuji yazıb, başqa nə olub görsənmir»: cərgə detalına İTKİ TARİXÇƏSİ bloku — bu cərgəyə düşən hər itki qeydi: «−280 Fuji — cərgə 60–64 üzrə (başdan bölünüb) · Quruma · 22 İyul 2026 · Elçin Şəfa» (sort əkmədən, aralıq qeydi açıq yazılır).
Test (sahibin REAL datası ilə, mutasiyasız): c1 Golden ×75 qayıtdı ✓ · c61 tarixçə+etiket ✓ · UI bloku ✓ · storage bayt-dəqiq 728 823 ✓. Sintaks-çek · MOBİL ×2 + bundle. DƏRS: fallback-xəritə dəyişikliyi baza datasının BÜTÜN formaları ilə (əl-saylı baza intervalları!) reqressiya-test olunmalıdır — Checklist #120

## [2026-07-22 · 6] fix | Sahibin 4-sort stress-testi: saxta fallback çipi (v7) + uzun «boş · əvvəl…» etiketi qısaldı
Sahib istehsal ssenarisi istədi: cərgə 61-ə 4 fərqli sort əkib hamısını çıxartdıq (state-level, saxlanmadan). Tapıldı: 2-ci seksiyada SAXTA «Crimson Snow ×35» qalırdı. Kök səbəb: `ro` (bütöv-cərgə fallback sort xəritəsi) SON əkmənin sortunu götürürdü — əl-saylı (rr[2]) əlavələr də daxil. Fix: əl-saylı intervallar ro-ya yazılmır (onlar rowSorts cell-lərində yaşayır); fallback yalnız avto-saylı (baza) əkmənindir. Əlavə: siyahı etiketi >2 sortda qısalır — «boş · əvvəl Fuji, Qala +3». Test: çıxarılmış hal 5/5 PASS (hər iki seksiya boş-rejim, SORT BÖLGÜSÜ boş, cəm 0, etiket qısa) · əkili reqressiya düz (2 «FAIL» assert-gözlənti səhvi idi — sahibin real Fuji−70 qeydi aktiv) · storage toxunulmaz · sintaks-çek · MOBİL ×2 + bundle. → Checklist #119 (f)

## [2026-07-22 · 5] fix | ×0 çipləri tamamı ilə çıxarıldı (v6, sahib: «4 sort çıxarılsa yazı əlindən yer olmaz»)
Canlı sayı 0 olan sort çipləri artıq NƏ seksiya kartında, NƏ SORT BÖLGÜSÜndə görünür (filter trees>0); tam çıxarılmış seksiya «boş — əkmə qeyd et» rejiminə düşür (mövcud boş-seksiya görünüşü), info «tutum ≈35». Tarix siyahı etiketində («boş · əvvəl Fuji») və əkmə/audit qeydlərində qalır. Canlı çiplər (Fuji ×1, Golden ×100) toxunulmaz — assert. Siyahı metasındakı «× 0 ağac · −70 itki» QƏSDƏN qalır (say+itki faktları). Test 3 PASS + 1 yalançı FAIL (assert bütün səhifədə «× 0» axtarırdı — siyahı metası legəl mənbədir) · storage toxunulmaz · MOBİL ×2 + bundle. → Checklist #119 (a/e) yeniləndi

## [2026-07-22 · 4] fix | Seksiya çipləri də canlı say (v5) + sahib təsdiqləri
Sahib: cərgə detalının SEKSİYA BÖLGÜSÜ kartları «Fuji ×35/×35» qalmışdı (SORT BÖLGÜSÜ ×0 düz idi). Fix: cərgə-hədəfli itki seksiya çiplərindən də ardıcıl düşür (comp → _remBy, sort-uyğun; segT comp cəmindən). 4 assert PASS — MÜTASİYASIZ (sahibin öz real itki qeydləri ilə oxu-testi) · storage toxunulmaz. Sahib təsdiqləri qeydə alındı: REPLANT «100% edərik» (Backlog #8-ə yazıldı — dolu/qırılma → eyni sort yenidən) · itki=ZİYAN xatırlatması (Backlog NÖVBƏTİ-də artıq var idi, təsdiqləndi). MOBİL ×2 + iphone bundle. → Checklist #119 (e) bəndi

## [2026-07-22 · 3] fix | Sahib 3-cü tapıntı: çıxarılmış cərgədə «boş yer ~0» yalanı + «cari sort» etiketi (D-01/D-11 v4)
Sahib 60–63-ün BÜTÜN Fujilərini çıxarıb yenidən əkmək istədi — drawer «Fuji — 70 ağac · boş yer ~0» dedi. Səbəb: plan drawer-inin tutum konteksti (_existOfRow) əkilən sayı götürürdü, cərgə-hədəfli itkiləri ÇIXMIRDI (xəritə artıq canlı idi, drawer yox). Fix: plantLossRow xəritəsi (ardıcıl bölgü, landDetail ilə eyni qayda) → amber panel indi «Fuji — 0 ağac (70 əkilib, −70 çıxarılıb) · tutum ~70 · boş yer ~70»; overcap da canlı hesabla (0+80>70 → xəbərdarlıq, 0+70=70 → təmiz).
İkinci sual — «sortu çıxardım, Fuji sözü qalır — doğrudurmu? webdə araşdır»: araşdırma nəticəsi — tarix QALMALIDIR (replant disease/previous crop history — WSU Tree Fruit), amma «cari sort» kimi GÖSTƏRİLMƏMƏLİdir. İcra: canlı sayı 0 cərgə siyahıda «boş · əvvəl Fuji» (boz italic, sönük nöqtə), kvartal «Sortlar» header-i yalnız CANLI sortları sayır (kvSortsL ekmeTreesOf>0 filtri — sort filtr çiplərinə də təsir edir, məqbul); əkmə qeydi və audit tarixi saxlayır. Eyni-sortla TƏKRAR əkin (replant) hələ bağlıdır — mesaj indi səbəbi deyir + «bir-klik replant S5-də»; Backloga replant axını maddi əlavə olundu (törəmə/itki əkmə-id uzlaşması tələb edir — bu turda açmaq riskli idi, şüurlu qərar).
Test: 9 assert PASS («FAIL c60» — assert pəncərə darlığı, funksiya amber+etiketlə təsdiqləndi) · ERR 0 · storage bayt-dəqiq 728 823 · sintaks-çek rebuild-ə daxil. MOBİL ×2 — 1 109 358 + iphone bundle. → [[Regression Checklist]] #119

## [2026-07-22 · 2] fix+feat | Sahib 2-ci rəy turu: cərgə-səviyyə CANLI say + itki ARALIQ dəstəyi (D-11 v3)
Sahib 2 tapıntı verdi — hər ikisi əsaslı:
① **«Cərgə 3-də 1 ağac çıxardım, itki yazır amma hələ də 2 göstərir»** — doğrudur: kvartal cəmi ekmeTreesOf-la azırdı, amma cərgə xəritəsi metası, cərgə detalının «Ağac sayı»-ı və SORT BÖLGÜSÜ çipləri itkini ÇIXMIRDI. Fix: lossRowInfo xəritəsi (row/rowA–rowB + əkmədən sort) → xəritə metası «× CANLI say · −N itki», detal sayı və sort çipləri də canlı. İndi cərgə 3: ×101 (100 Golden + 2 Fuji − 1) · Fuji ×1.
② **«Cərgə 60-da 1120 yoxdur; 60–68-in Fujilərini çıxarmaq üçün bir-bir yazmalıyam?»** — modal limiti əkmə-səviyyə idi (1120), cərgə kontekstinə düşmürdü, və aralıq dəstəyi yox idi. Fix: Cərgə №si xanası TƏK («61») və ARALIQ («60-68») qəbul edir (type=text, format-validasiyalı); valid olanda mavi info: «Cərgə 60–68: hazırda ~630 ağac. Say cərgələrə BAŞDAN bölünür (60→68) — hamısını çıxarmaq üçün 630 yazın»; say limiti seçilən cərgələrin CANLI sayına düşür (prior cərgə-itkiləri çıxılmaqla — 630−150=480 asserti), xəta mətni də kontekstləşir. Qeyd rowA/rowB ilə saxlanır, xəritədə bölgü ardıcıl doldurma ilə (70/70/10 asserti), audit «cərgə 60–68».
**2 öz-bug sessiyada:** ① lossRangeInfo-da 1 əskik paren → BÜTÖV logic eval FAILED (ağ səhifə; balans-skaner skriptlə tapıldı — dərs: hər logic redaktəsindən sonra new Function sintaks-çeki skriptdə MÜTLƏQdir, indi rebuild skriptinə daxil edildi); ② lossPlantedOf lossKv-yə elanından ƏVVƏL toxunurdu (TDZ) → lossKv yuxarı daşındı. Harness dərsi: instans seçimi state.plantForm + işlək ekmeler filtri ilə (çoxlu React kökü var). Test: 14 assert PASS (tək «FAIL c61» regex-in breadcrumb tutması — yalançı) · ERR 0 · storage bayt-dəqiq. MOBİL ×2 — 1 106 924 + iphone bundle. → [[Regression Checklist]] #114 v3, #118

## [2026-07-22 · 1] feat+fix | Sahibin canlı-test rəyi: D-01 v2 (hər yerdə çoxsort + tutum konteksti) · D-11 v2 (kontekst çipləri + açıq səbəb kataloqu)
Sahib çoxsortu ÖZÜ sınadı (f1k2-yə real Fuji ×2 cərgə 3 + itki −1 cərgə 3 yazdı) və 4 tənqid verdi — hamısı əsaslı:
① **«Yaşıl xana doldurulana qədər başa düşülmür»** → dolu cərgə seçilən kimi AMBER tutum paneli: hər cərgə qrupu üçün «Golden — 100 ağac · tutum ~100 · boş yer ~0» + «YAŞIL xanaya sayı yazın» təlimatı; tpr xanası həmin anda SARI olur, placeholder «ağac sayını yazın!». Köhnə uzun konflikt-mesaj öldü.
② **«Cərgə doludursa +100 necə olur — məntiq səhvi?»** → haqlı boşluq idi: indi ƏLAVƏ-də tutum yoxlanılır — aşımda amber «mövcud 100 + yeni 200 = 300 — nominal tutum ~100-dən artıqdır». QƏSDƏN bloklamadım: tozlayıcı/sınaq ağacları mövcud ağacların ARASINA əkilir (Penn State interplanting), nominal tutum həndəsi təxmindir — xəbərdarlıq + düzəliş yolu (sayı düzəlt / əvvəl itki yaz).
③ **«Golden üstünə Golden → qırmızı — belə olmalıdır?»** → BƏLİ (üst-üstə yazılmır), amma mesaj generik idi; indi adı ilə: «Golden onsuz da bu cərgədədir — sayı dəyişmək üçün köhnə qeydi redaktə edin (qələm ikonu)».
④ **«Seksiyalıda da məcbur etmə — istəyən bütöv cərgə boyu»** → D-01 v2: bütöv-cərgə çoxsort İSTƏNİLƏN kvartalda (seksiyalı da) açıldı; klassifikasiya cərgədəki BÜTÜN sortları (bütöv+seksiya-hədəfli) görür. GÖSTƏRMƏ dürüstlüyü: əl-saylı əlavə seksiyalı kvartalda 1-ci seksiyanın xanasına yazılır, banner açıq deyir «real yerləşmə: bütün cərgə boyu» (cəm düz, yer təqribi).
**KRİTİK öz-bug (sahib ssenarisindən çıxdı):** törəmə YALNIZ userEkmeler-i sayırdı — baza Golden + user Fuji cütü xəritəyə düşmürdü (sahibin real datasında Fuji görünməli idi, amma sayı cəmdə yox idi). Fix: baza qeydləri də törəməyə girir (tombstone/override filtri ilə, sonsuz rekursiyasız — ekmeler getter-i yox, baseEkmeler+state birbaşa).
**D-11 v2:** modalda kontekst çipləri (KVARTAL · CƏRGƏLƏR · SORT · HAZIRDA — sahib: «məcbur iki iş gördürür» → artıq gördürür YOX); cərgə-hint həmişə görünür («Bu əkmə: cərgə 60–75»); səbəb kataloqu AÇIQ — «+ Başqa səbəb…» → yazılan userLossReasons-a persist olunur, növbəti dəfə siyahıda («Başqa sort…» patterni). Audit diff-inə «cərgə N» əlavə olundu — 21.07 hesabatında səhvən «var» yazılmışdı, əslində yox idi (düzəliş etirafı). D-23 qeydi Backloga: itki ZİYANDIR — ziyan jurnalı dizaynında birgə qərar.
Test: 17 assert PASS (təmizlik «FAIL»ı yalançı — sahibin öz real Fuji qeydinin törəməsi) · ERR 0 · storage bayt-dəqiq 728 463. MOBİL ×2 — 1 102 965 bayt + iphone bundle. → [[Regression Checklist]] #113–114 v2, #117

## [2026-07-21 · 3] feat | D-14 hədləri Tənzimləmələrə çıxdı (sahib cavabı ①: «konfiq olsun»)
`cfgIntens1` (default 400) + `cfgIntens2` (default 1500) — D-09 pattern-i: Tənzimləmələrdə 2 sətir (izahlı), persist + K1 validator + kvIntensOf hədləri state-dən oxuyur (əl override konfiqdən üstün qalır). Test: 1515 @hədd2000 → İntensiv ✓ · override üstün ✓ · Tənzimləmələr sətirləri görünür ✓ · storage toxunulmaz ✓ (view açarı dərsi: reyestr, registry YİX; tab açarı: config). MOBİL ×2 — 1 093 803 bayt + iphone bundle. Checklist #115 yeniləndi. Sahib ②③ üçün əl-test marşrutu göndərildi — cavab gözlənilir.

## [2026-07-21 · 2] qa | S4 özün-yoxlaması — 27 assert PASS · ERR 0 · storage toxunulmaz + 2 öz-bug elə sessiyada tutulub düzəldildi
Scripted, öz iframe, YAZISIZ rejim (bütün testlər state-level — persistUser çağırılmadı; storage bayt-dəqiq 726 823 qaldı). PASS: D-14 sıxlıq/təsnif/override (2.2×3→1515 Super-intensiv · 4×4→625 İntensiv · 6×5→333 Ənənəvi) · D-01 törəmə (f1k2 rowSorts[3]=Golden 100+Fuji 2, tək-sort cərgəyə iz yazılmır, xəritədə «102 ağac») · drawer ƏLAVƏ/konflikt/hint zənciri · D-11 cərgə-validasiya (99→qırmızı, düz cərgə→təmiz) + xəritədə «−2 itki» + kvartal cəmi 7002−2 · wizard canlı hesab (3.8×3→877 İntensiv) + override «(avto: İntensiv)» · D-21 keç (matOff 6, çeklər 6→0) / geri qaytar (0→6). **2 tapıntı (öz redaktəmdə, dərhal fix):** ① lossE XAM qeyddir — .rows yox, rowRanges: cərgə-validasiya hər dəyəri rədd edirdi → aralıq rowRanges-dən açılır; ② lossQtyBad lossOk-a bağlanmışdı — cərgə səhvi say xətasını da yandırırdı → decouple. Screenshot-artefakt dərsi: html-to-image select-lərin GÖRÜNƏN dəyərini yanlış çəkə bilir — select şübhəsi DOM probe ilə yoxlanmalıdır (selValue/selectedIndex), şəkillə yox. → [[Regression Checklist]] #113–116

## [2026-07-21 · 1] feat | S4 AQRO PAKETİ (D-01 · D-11 · D-14 · D-21) — plan üzrə növbəti sessiya
**D-01 cərgədə çoxsortluluq:** boşluq dəqiqləşdi — seksiya-səviyyəli N-sort ONSUZ DA işləyirdi (07-03 + törəmə), əsl limit SEKSİYASIZ kvartalda bütöv cərgəyə 2-ci sortun sərt konflikti idi. Həll: plantOcc whole/seks sahələri MASSİV oldu; seksiyasız kvartalda dolu cərgəyə fərqli sort ƏL AĞAC SAYI ilə ƏLAVƏ yazılır (tozlayıcı 1:16 / sınaq ağacları — Penn State pattern), eyni sort blok qalır; kvartals getter-ə 2-ci törəmə: ≥2 fərqli sortlu bütöv-cərgə əkmələr rowSorts[n]-ə (tək seqment) düşür → cərgə xəritəsi «Golden, Fuji», say cəm, sort×cərgə/yığım zənciri işləyir. Konflikt mesajına 2 yol-göstərən hint: say yazılmayıbsa «ağac/cərgə sayını yazın», seksiyalı kvartalda «seksiya hədəfi ilə yazın» (seksiyalı+bütöv-cərgə qarışığı QƏSDƏN bağlı — seqment displeyi korlanmasın). Konflikt müqayisəsi plantSortFinal-dan interval-effektiv sorta (plantRowSortMap) keçdi.
**D-11 ağac çıxarılması:** səbəb kataloqu 4→5 («Məhsuldar deyil — çıxarıldı» + «Mexaniki zədə»; köhnə «Çıxarılma» adı tarixi qeydlərdə olduğu kimi qalır — kağız-dəftər); modala OPSİONAL «Cərgə №si» (əkmənin öz intervalından — kənar → qırmızı blok); qeydə row?, audit diff-inə «cərgə N»; cərgə xəritəsində «−N itki» çipi (yalnız cərgə-hədəfli itkilər; əkmə-səviyyə cəmlər onsuz da ekmeTreesOf-la azalır — ikiqat çıxma YOXDUR).
**D-14 intensivlik:** kvDensityOf/kvIntensOf — 10000/(cərgə arası × ağac arası); hədlər (plan §S4 web-araşdırması): <400 Ənənəvi · 400–1499 İntensiv · ≥1500 Super-intensiv. Kvartal detalında «İntensivlik» sətri; wizard addım 1-də canlı çip («~877 ağac/ha — İntensiv») + istəyə bağlı əl override (kvObj.intensity; «Ənənəvi (avto: İntensiv)» şəffaflığı). Yeni MƏCBURİ input SIFIR (plan şərti).
**D-21 wizard addım 4:** kəşf — tam redaktə (toggle/miqdar/interval/sərbəst sətir add-sil) 07-07-dən VARDI, plan fərziyyəsi köhnəlmişdi; qalan boşluq «keç» yolu idi: «Materialsız keç — hamısını söndür» / «Normaları geri qaytar» + «sistem təklif edir, məcbur etmir» izahı. Boş addım 4 valid save yolu onsuz da işləyirdi.
MOBİL rebuild ×2 — 1 091 893 bayt (tpl===DC, logic===DC round-trip assert) + iphone bundle 1.2 MB; load-test ERR 0. → [[Backlog]], [[Regression Checklist]] #113–116, [[Backend Handoff]] (Kvartal intensity · itki row · R-15 v2), hesabat: `hesabat/S4 icra + özün-yoxlama - 2026-07-21.md`

## [2026-07-18 · 4] fix | Sahib sürücü-testi: Vəzifə sahəsi + deaktiv solğunluq (2 tapıntı)
① **Sürücüdə Vəzifə sahəsi YOXDUR** (sahib: «onsuz da avtomatik sürücüdür») — quş seçiləndə sahə gizlənir, saxlamada position boş yazılır; görünüşlərdə (Reyestr İşçilər sətri + davamiyyət tabeli) vəzifə avtomatik «Sürücü» — köhnə «Sürücü · Sürücü» dublikatı da getdi (position görünüşdə artıq isDriver-də oxunmur). ② **İşçilər tabında deaktiv işçi solğunlaşır** — kök: dim açarı `staff|Ad` yoxlanırdı, deaktivləşdirmə isə (İşçi kateqoriyaları tabı) `workers|Ad` yazır — staff sətri üçün açar `workers|`-ə yönəldildi (opacity .5, digər tablarla eyni). Test: scripted — quş ON→Vəzifə yox+rejim var / OFF→Vəzifə qayıdır ✓ · workers|-off → sətir dim ✓ · ERR 0 (test açarı state-only, persist yox). MOBİL ×2 (1 078 779 bayt) + iphone bundle. → [[Regression Checklist]] #109

## [2026-07-18 · 3] fix | İşçi modalında yad «PHI və doza» izahı (sahib inline şərhi: «bura niyə belə şey yazıb?»)
Kök: generik quş-sahəsinin izah mətni template-də HARDCODED idi (15.07 material modalı üçün yazılmışdı) — 17.07 «Sürücü» quşu eyni `chk` tipini işlədəndə səhv mətni miras aldı. Həll: izah artıq sahə-sahədir (`chkHint` — def-in 7-ci slotu; boşdursa görünmür): Sürücü → «— seçilsə ödəniş rejimi (aylıq / motor-saat) açılır» · Dərman/gübrə → «— seçilsə yığıma-gözləmə (PHI) və doza sahələri açılır». Test: hər iki modal DOM-da düz mətn, köhnə mətn yoxdur, ERR 0. MOBİL ×2 nöqtəvi (1 078 455 bayt) + iphone bundle. → [[Regression Checklist]] #109 qeydi

## [2026-07-18 · 2] fix | F-R2 + F-R1 + beh-mətni — reqressiya tapıntıları İCRA OLUNDU (sahib: «indi düzəlt»)
★ **F-R2 (bug):** `_wagePatch`-də sürücü qeydinin №-si artıq crew qeydi NƏZƏRƏ ALINMAQLA hesablanır (finList sayı + recs-dəki xerc sayı + 1) — sübut: fəhlə MS-047 + sürücü **MS-048** (əvvəl hər ikisi MS-047, sonrakı № atlanırdı). **F-R1:** `_dueInMap` artıq `_led.nisyeRows`-dan (yalnız AÇIQ qeydlər) qurulur — köhnə `_dueEligible`/finAct yolu silindi; sübut: Fermer «gecikib 1 gün» (açıq GS-010 due 17.07; əvvəl bağlı GS-006-dan «2 gün»), Bakı «2 gün» düz qaldı. Yan təsir (şüurlu): tam örtülü qeyddə «BU GÜN» siqnalı da ta çıxmır — yığılacaq pul yoxdur (D-19 v2-nin avans-halı bununla əvəzləndi). **Mətn:** beh-li ləğv xəbərdarlığı «ödənişlərdən (beh / hədəfli / ümumi)». Test: canlı klik-zənciri (QA2 sürücü 3×6=18 → MS-047/MS-048 fərqli ✓ · alert-lər ✓ · warn mətni ✓), ERR 0, snapshot bərpa (79 674 — sahibin gündüzki yeni datası ilə). Checklist #112-yə №-unikallıq assert-i. **MOBİL ×2 nöqtəvi tətbiq (1 078 246 bayt; yeganə kod-dəyişiklik — 07-10 F-5 presedenti; src.html toxunulmadı) + iphone bundle (1.2 MB), load-test ERR 0.** → [[Backlog]], [[Regression Checklist]]

## [2026-07-18 · 1] qa | S0 RUN №2 — yeni-kod reqressiyası (Beh · qrafik · sürücü · qalan-26): 32/32 PASS + 2 tapıntı
Sahib qərarı: «birinci reqressiya». Scripted, öz iframe, snapshot-restore. **32 yoxlama HAMISI PASS · app-origin ERR 0 · bərpa BAYT-DƏQİQ (77 040) · QA izi 0** (istifadəçi görünüşündə də təsdiq). Yeni-kod bloku: Beh satış+alış TAM dövrə (blok-validasiyalar · avto hədəfli ÖD ±2 ₼ · ləğv zənciri → baseline bərpası) · S2d qrafik (törəmə due 18→24.07 / 17→17 · «gecikib 8 gün» avto · payday kartı yalnız qrafik günü) · Sürücü (saatlıq 8 ₼ → siyahılardan süzülmə · reyestr sütunları · «Sürücü haqqı: 40 ₼» → fəhlə 50 + sürücü 40 ayrı borclar · sayğac 3200+81.7). Qalan-26-dan: #21 (dedup ✓) · #22 · #24 · #25 · #29-lite/#30 · #33 · #34 · #52/53 · #55 · #62/63/65/70 DOM-smoke · #67-lite · #28-lite. **TAPINTILAR: ★ F-R2 (bug, orta) — fəhlə+sürücü avto-borcları EYNİ docNo (MS-047 ×2; finDocNo persist-dən əvvəl 2 dəfə) → 1-sətirlik fix növbəti sessiyada; F-R1 (dizayn sualı) — tərəf-səviyyəli «gecikib N gün» ÖRTÜLMÜŞ qeydin due-undan gələ bilir (Fermer «2 gün» ← bağlı GS-006; açıq ən köhnə 17.07) → sahibə: siqnal yalnız açıq qeydlərdən?** + xırda: beh-li ləğv xəbərdarlığında «ümumi ödənişlərdən» sözü (hədəfli beh üçün qeyri-dəqiq). MOBİL rebuild LAZIM DEYİL (kod dəyişmədi). Run-log: `hesabat/S0 run №2 - yeni-kod reqressiyası - 2026-07-18.md`. Harness v7 dərsləri orada (show_html no-op / reload körpünü öldürür / openCreate arqumentsiz / confirmFinalize guard-ları). → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 9] feat | Sürücü (texnika operatoru) — ödəniş rejimi + təhkimat + saatlıq borc
Sahib sualı: «operator olmalı deyil? sürücü — traktoru kim sürəcək?» → texnika işçisi modeli. **Web araşdırma:** rəsmi/sənaye termini «operator»dur (Agricultural Equipment Operator — O*NET/DOT; traktor sürülmür yalnız, aqreqatla iş görür), amma sistemdə «Operator» ARTIQ giriş ROLUdur (Sahib/Mühasib/Menecer/Operator/Baxış — briqadir mənası, RBAC standartına uyğun) → toqquşmanı önləmək üçün texnika işçisinə **«Sürücü»** adı (sahib qərarı; sonra dəyişilə bilər). Rol adı «Operator» RBAC-a uyğundur — saxlanıldı.
**4 blok:**
① **İşçi kartı** (userStaff) — «Sürücü» bayrağı + ödəniş rejimi: aylıq maaş / saatlıq (₼·motor-saat). Saatlıq → hourRate (salary/payday gizli); saatlıq sürücü aylıq maaş axını (salaryRows) + davamiyyət «aylıq» siyahılarından (davStaffRows, confirmStaffOpts) SÜZÜLÜR (payMode!=='hourly'). Reyestr İşçilər sütunları «Ödəniş»/«Ödəniş qrafiki»; sürücü nişanı + rejim-uyğun dəyər.
② **Texnika kartı** (özügedən) — «Sürücü» təhkimat sahəsi (sürücü işçilərindən; aqreqatda yox).
③ **İş qeydi** — traktor seçiləndə sürücü DEFAULT təhkimatdan avto-gəlir (opHandlers.machine), dəyişilə bilər; qeydə driver yazılır.
④ **Maliyyə** — Tamamlamada saatlıq sürücüdə motor-saat × tarif = AYRI əmək borcu (_wagePatch: party=sürücü, «veriləcək»/işçi borcu, dövr sonu qrafiklə); aylıqda motor-saat yalnız istifadə ölçüsü. Fəhlə+sürücü borcu bir userFin patch-də.
Test (canlı, backup/restore ilə izolə): Reyestr İşçilər — «Sürücü·Mexanizator·Quba · 8 ₼/motor-saat · saatlıq» / aylıq «900 ₼/ay·qrafik» ✓ · iş qeydi drawer — texnika seç → sürücü seçici, default «Test Saatlı·8 ₼/m-saat» avto ✓ · Tamamla modalı — motor-saat 5 → «Sürücü haqqı: 40 ₼» (5×8) göstəricisi ✓. ERR 0. Qeyd: natamam obs-qeyd inject-i (workers:[]) render dondurdu — REAL UI axını donmadı, inject artefaktı (kod deyil). Checklist #109–112. MOBİL ×2 + iphone. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 8] fix+feat | S3 sahib əl-testi — çip accent + kateqoriya statistikası + aqreqat ayrılığı (F-C1/C2/C3)
Sahib S3-ü canlı sınadı (3 screenshot) — 3 tapıntı, hamısı bağlandı:
**F-C1 (accent itir):** kateqoriya + vəziyyət çiplərində sol rəngli accent SEÇİLƏNDƏ itirdi — səbəb: aktiv halda `box-shadow:0 0 0 3px color22` halqası 4px sol accent-i vizual udurdu (eyni ton yan-yana). Həll: halqa silindi, aktiv göstərici = açıq tint fon (color12) + 1px border color + sol accent 4→5px; accent artıq HƏMİŞƏ (aktiv/passiv) görünür.
**F-C2 (kateqoriya statistikası + sahede məntiqi):** vəziyyət çipləri (Sahədə/Anbarda/Yararsız) BÜTÜN materialları sayırdı — Ting seçili ikən «Sahədə işlək 42» qalırdı (Ting yalnız anbarda). İndi çiplər + siyahı qrupları SEÇİLİ kateqoriyaya süzülür (matCatF). **Araşdırma:** Ting/gübrə-dərman SƏRFLİ materialdır — səpilir/əkilir, tükənir; «sahədə işlək» statusu qalmır (yalnız İnventar/infrastruktur sahədə quraşdırılıb qalır). Ona görə Ting/Gübrə seçiləndə «Sahədə işlək» çipi + qrupu GİZLƏNİR (anbarda + yararsız qalır).
**F-C3 (aqreqatı ayır + növ əlavəsi):** sahib m0349-dakı «birləşsin» qərarını dəyişdi — aqreqat texnikadan AYRILDI (araşdırma da dəstəkləyir: öz mühərriki yox, sərf/amortizasiya profili fərqli). Anbarda ayrı «Aqreqat» çipi (bənövşəyi #7c3aed, reyestrə güzgü, kind-ə süzülür); güzgü başlığı seçiliyə görə «Texnika»/«Aqreqat». Aqreqat/texnika NÖVÜ artıq hardcoded deyil — texnika formasında «+ yeni növ əlavə et» ilə istifadəçi əlavə edir (userMachNov[kind], dərhal seçilir, Reyestr auditinə düşür).
Test (öz iframe + reload): 5 çip sol accent (aktivdə tint+accent qalır) ✓ · Ting seçili → «Sahədə işlək» yox, Anbarda 4/Yararsız 0 ✓ · Aqreqat çipi ayrı (0 maşın, bənövşəyi, güzgü «Aqreqat») ✓ · növ əlavə → «Yadda saxlanıldı» toast + siyahıya düşür ✓ (×4). Kind chip real işləyir (pick=nav onClick pattern, m0373 aqreqat yaradılışı); avtomat `.click()` bu düymədə tetikləmədi — kod-etibarı ilə keçildi. Test artefaktları (userMachNov) təmizləndi. ERR 0. Checklist #106–108. MOBİL ×2 + iphone. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 7] feat | S3 — Anbar strukturu (D-13) + Texnika modeli (D-06)
Yeni paketin S3 sessiyası. Sahib təsdiqi: 3 qərar «hə» + anbar «texnika+aqreqat BİR kateqoriyada birləşsin» (fiziki eyni yerdə saxlanır → 5 yox, 4 kateqoriya).
**D-06 texnika modeli (web-araşdırma əsaslı):** dünya taksonomiyası — özügedən (self-propelled, öz mühərriki) vs aqreqat/implement (traktora qoşulur, öz gücü yox); bir traktor çox aqreqatı əvəz edir (az kapital, çox iş). Tətbiq: reyestrə `kind` (ozugeden/aqreqat) + formada sinif seçici (2 düymə) → növ siyahısı sinfə görə (özügedən: Traktor/Kombayn/Yük maşını/Su nasosu; aqreqat: Kotan/Diskli mala/Kultivator/Çiləyici/Səpici/Frez/Qoşqu) + aqreqatda motor-saat sahələri GİZLİ (mühərrik yox → sayğac/baxım yazılmır, baseHours/nextServiceH=0). Kartda kind nişanı (yaşıl «Özügedən» / kəhrəba «Aqreqat»), aqreqat kartında «motor-saatsız». İş qeydində traktor+aqreqat CÜTÜ: iki select (opTractors/opAqreqats); aqreqat seçilib traktor yoxdursa amber blok + opSave gate. Aqreqat sabit traktora BAĞLANMIR (sahib qərarı) — cütləşmə iş qeydində, çünki eyni alət müxtəlif traktorlara qoşulur (web: uyğunluq hitch/güclə müəyyən olunur, sahiblik yox).
**D-13 anbar kateqoriyaları:** matCatOf(name) — ad heuristikası (Ting/gübrə-dərman xüsusi, qalanı İnventar). 4 kateqoriya çipi (matCatChips) səhifə üstündə hər biri ₼ dəyəri + say ilə. Çipə klik → materialGroups o kateqoriyaya süzülür (matCatF). Texnika&Aqreqat çipi = REYESTRƏ GÜZGÜ (machMirror) — fiziki maşın anbar stoku kimi İKİNCİ dəfə sayılmır (ikili uçot səhvi); hər sətir «Reyestrdə bax» → view:texnika. Anbar dəyəri banner + vəziyyət çipləri yalnız stok kateqoriyalarında (matCatStock sc-if).
Test (scripted, öz iframe + reload): 4 çip düz dəyərlərlə (İnventar 2 516 000 / Gübrə 190 / Ting 3 300 / Texnika 1 maşın·reyestr) ✓ · Texnika çipi→güzgü (Belarus MTZ-82 [Özügedən] · Reyestrdə bax, stok yox) ✓ · Ting çipi→süzülür ✓ · modal sinif seçici (Özügedən→sayğac görünür / Aqreqat→sayğac gizli, növ=Kotan) ✓ · aqreqat yaradıldı→kartda [Aqreqat]·motor-saatsız ✓ · iş qeydi traktor+aqreqat cütü, aqreqat seçilib traktorsuz→amber blok ✓ · test artefaktı localStorage-dan təmizləndi (yalnız Test Kotan filtr, sahib datası toxunulmaz). app-origin ERR 0. Checklist #102–105. MOBİL ×2 (src+safari-src+agri-mobil, ~1 068 KB) + iphone bundle (1.2 MB), mobil load-test ERR 0 + kateqoriya çipləri mobil render ✓. NÖVBƏTİ: S4 (D-01/11/14/21 aqro paket). → [[Backlog]], [[Regression Checklist]], [[Aylıq plan 2026-07]]

## [2026-07-17 · 6] fix | Nisyə kartı «9 ₼» say/məbləğ qarışıqlığı — F-B7
Sahib: «4 nisyə var ama 9 nisyə yazır». Kök: «Nisyə — qeyd-qeyd» kartı açıq qalıqların MƏBLƏĞ cəmini (9 ₼) göstərirdi, sahib bunu QEYD SAYI kimi oxudu (siyahıda 4 sətir görünür). Kiçik məbləğ + ₼ simvolu say kimi qavranırdı. Data bug DEYİL — labelinq/aydınlıq. Həll: kart böyük rəqəm «9 ₼» (məbləğ, qardaş kartlarla eyni ölçü) + altında muted subtitr «4 açıq satış»; bölmə başlığı sağında «4 satış · 9 ₼». nisyeCountN = _led.nisyeRows.filter(farmMatch).length (məbləğlə EYNİ bazadan — həmişə sinxron). Test: scripted (CARD-SUB ✓) + vizual (kart 9 ₼ / 4 açıq satış, başlıq 4 satış · 9 ₼). Checklist #101. MOBİL ×2 + iphone. → [[Regression Checklist]]

## [2026-07-17 · 5] fix+feat | Sahib əl-testi (Alacaq detalı) — F-B6
Sahib «Alacaq — kənar tərəflər» siyahısını sınadı (Aaf Meyvə, Bakı Marketləri) və 3 tapıntı:
**F-B6a (çaşdırıcı formul)** — sətrin altındakı «əvvəlki qalıq X + satışlar Y − ödənişlər Z = qalıq» zolağı SİLİNDİ. Sahib: köhnə açılış qalıqları çoxdan ödənilib, cari 4/1 ₼ son satışların ödənişidir — kumulyativ formul çaşdırır.
**F-B6b (detal + göz ikonu)** — AR sətri artıq KLİKLƏNƏNDİR + «Ödəniş al»ın yanında GÖZ ikonu → tərəfin açıq borcunun tam tərkibi modalı: açılış qalığı (FIFO ilə örtülübsə «tam ödənilib ✓»), nisyə satışlar cəmi, alınmış ödənişlər, cari qalıq + AÇIQ SATIŞLAR siyahısı (hər biri kliklənəndir → satışın öz F-B3 detalı). Sahib jurnalda axtarmır.
**F-B6c (Növ sadələşmə)** — ÖD detalında «Növ» sətri artıq yalnız «Beh» yazır; uzun izah («…qabaqcadan ödəniş: qeyd TAM borc yazılır…») çıxarıldı (sahib: izah gərəkmir). Dead-tail comment də təmizləndi.
Test: scripted — FORMULA-GONE ✓, sətir cursor:pointer + klik → modal (açılış «tam ödənilib ✓», açıq satışlar GS-011/GS-007) ✓, açıq satış sətrinə klik → nisyə detalı (GS-011 · 3 ₼ · Beh 2 ₼ ÖD-053) ✓, Növ=«Beh» ✓. Canlı data toxunulmaz. MOBİL ×2 + iphone. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 4] fix+feat | Sahib əl-testi (Beh) — 5 tapıntı: F-B1…F-B5
Sahib Beh-i canlı sınadı (GS-010: 5 ₼ nisyə + 1 beh → ÖD-051) və 5 tapıntı verdi; hamısı icra olundu:
**F-B1** — forma sırası: Gözlənilən tarix → Beh → Qəbul edən (beh yazanda Qəbul edən BEHİN ALTINDA çıxır; əvvəl yuxarıda peyda olub çaşdırırdı).
**F-B2 (bug)** — nağd satışda Beh görünürdü: direct-edit zamanı Beh bloku sc-if-dən çölə düşübmüş — sc-if giBehOn-a qaytarıldı; nağdda artıq YOXDUR.
**F-B3** — nisyə sətri KLİKLƏNƏNDİR → tam detal modalı: müştəri, bağ/kassa, satış tarixi, məhsul (miqdar × qiymət), kanal, ümumi məbləğ, Beh (qəbz №-ləri ilə), sonrakı hədəfli ödənişlər, ümumi hovuzdan pay, QALIQ, gözlənilən ödəniş (+gecikmə çipi), yaradan, qeyd + «BU QEYDİN ÖDƏNİŞ QƏBZLƏRİ» siyahısı.
**F-B4** — ÖD detal modalı zənginləşdi: «Qeydin məzmunu» (nisyə satış · məhsul × qiymət / anbar alışı / məsrəf), «Qeydin cəmi», «Qeydin CARİ qalığı», beh qəbzində «Növ: BEH — satış anında qabaqcadan ödəniş…» izahı (recId ilə tapılır).
**F-B5** — «BU GÜN ödəniş günü» kart başlığında «qaynayırdı» (sahib görməmişdi): AYRICA qabarıq amber kart oldu («BU GÜN işçi ödəniş günüdür — Cümə» + məbləğ + «Ödə» yönləndirməsi), yalnız həmin gün mövcuddur (qeyri-gündə boz çip kimi də görünmür) + Xəbərdarlıqlara amber siqnal düşür (zəng sayına daxil).
Test: scripted, reload sonrası: nağdda Beh yox ✓, nisyədə sıra due→Beh→Qəbul (beh=0-da Qəbul gizli, beh yazanda altında çıxır) ✓, GS-010 sətir-klik modalı bütün sahələrlə ✓, ÖD-051 detalında məzmun/cəmi/cari qalıq/Növ BEH ✓, dashboard ayrıca payday kartı ✓. Sahibin canlı test datası (GS-010/011, ÖD-051) TOXUNULMAZ. Checklist #98–99. MOBİL ×2 + iphone. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 3] feat | S2c BEH (hər iki istiqamət) + S2d İŞÇİ ÖDƏNİŞ QRAFİKİ
**S2c Beh:** satış nisyəsində «Beh — qabaqcadan ödəniş» inputu — satış TAM borc yazılır, beh AVTO HƏDƏFLİ ÖD (dir:'in', recId=satış) kassaya girir, F-N6 rezerv modeli behi məhz öz qeydinə bağlayır → qeyd «qismən ödənilib», qalıq nisyədə. Beh ≥ məbləğ → blok («bu, nağd satışdır»); beh yazılanda Qəbul edən MƏCBURİ. Alış güzgüsü: mf nisyəsində beh → ÖD out (recId='mat:…'), Ödəyən məcburi (D-10 siyahısı), kassa qalığından çox beh blok. Formlar açılanda beh/due sıfırlanır.
**S2d Qrafik:** Tənzimləmələr + 2 sətir — «İşçi ödəniş dövrü» (Həftəlik/2 həftəlik/Aylıq seg-çiplər) + «günü» (B.e…B., default Cümə). paySchedDueOf: due qeyd tarixindən TÖRƏYİR (həftəlik→növbəti qrafik günü; 2h→cüt həftə; aylıq→ay sonu); qeyd-qeyd tarix YAZILMIR. İşçi/briqada Verəcək sətrində amber qrafik çipi («həftəlik · C. · növbəti 17.07») — klik dövrü tsiklləyir (tərəf istisnası cfgPayOv; defolta qayıdanda silinir, audit izi). «gecikib N gün» çipləri törəmə due-dan AVTO; dashboard «İşçilərə borc — BU GÜN ödəniş günü» (bu gün qrafik günüdürsə); F-N5 aralıq cəmi işçidə törəmə due ilə. Aylıq maaşlılara TOXUNMUR.
Test (canlı klik-zənciri, sonra tam revert): satış beh 5₼ → GS-009 «qismən ödənilib» qalıq 15, kassa +5, ÖD-049 «Be h— satış avansı» detallı ✓ → ləğv; alış beh 2₼ → kassa −2, Box Pak +4, ÖD-050 ✓ → ləğv; aralıq nəticələr: kassa 129 703 / verəcək 1131.73 / alacaq 23 462 tam bərpa (test qeydləri səbəbli ləğv kimi jurnalıda qaldı). S2d: config çiplər aktiv (Həftəlik*, C.*), çip tsikli 3 klik → defolta qayıtdı, «gecikib 7 gün» avto, dashboard siqnalı ✓. ERR 0. Checklist #96–97. MOBİL ×2 + iphone. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 2] feat+fix | GÜNORTA RAUNDU (sahib canlı tapıntıları) + S2b İCRA (D-10 + paymentHistory təmizliyi)
**① Sahib canlı raundu (6 iş):** ★ **F-N6 hədəfli «Ödəniş al»** — nisyə sətrindən modal QEYDİN qalığı ilə açılır (başlıqda sənəd №), ödəniş MƏHZ o qeydi örtür — alacaq tərəfdə out-side R-24 pariteti (ledger-də recId-li mədaxil REZERV modeli: əvvəl öz qeydi, sonra pool FIFO) · **qəpik-dəqiqlik** (nisyə/alacaq/verəcək sətirləri + başlıqlar + jurnal sütunları — 0.50 «1» görünürdü, fmt tam-yuvarlaqlaşdırma) · **bənövşəyi «Sahibkar çıxışı» kartı + registr paneli LƏĞV** (sahib: jurnalla dublikat; köhnə demo çıxarışlar artıq görünmür — jurnal yalnız real qeydlərdən; sahibə deyilib) · **jurnal filtr-izahları** («bir neçə satış var, 1 görünür» — bug deyil: nisyə pul yaratmır; Satış/Anbar-alışı çiplərində info sətri) · ★ **ÖD alınan/verilən bölgüsü + cəm zolağı** («Cəmi alınan: +X · N qəbz» — bütün filtrlənmiş qəbzlər, ləğvlilər yox).
**② S2b:** ★ **D-10 ödəmə icazəsi** — userRegOff['payer|Ad'] (R-25 pattern, K1 əhatəsində): İstifadəçilər tabı + Aylıq maaşlı tabında «Kassadan ödəyər» switch-i; pul-ÇIXAN modalların «Ödəyən» siyahısı yalnız icazəlilər + cari istifadəçi HƏMİŞƏ; «Qəbul edən» (yeni qebulOpts — gi/ks-mədaxil/pay-IN) və «Tapşıran» bayraqdan asılı deyil; toggle auditə düşür. **paymentHistory ÖLÜ KODU SİLİNDİ** (D-22 qalığı; renderVals açarları da).
Test (scripted, canlı klik-zənciri): F-N6 modal «GS-008 · 1 ₼» ✓ · ÖD cəmləri +90 613·15 / −9706.27·31 ✓ · D-10 toggle OFF→Ödəyən siyahısında YOX + Qəbul siyahısında VAR→toggle ON bərpa ✓ (2 real audit sətri qaldı) · ERR 0. Checklist #92–95 + #75 qeydi. MOBİL ×2 + iphone hər addımda. → [[Backlog]], [[Regression Checklist]]

## [2026-07-17 · 1] feat+fix | SAHİBİN S2 ƏL-TESTİ — 5 tapıntı: 4 İCRA (F-N1/N3/N4/N5) + Beh PLANI (F-N2)
Sahib S2-ni özü test etdi (dünənki marşrut) — 5 tapıntı gətirdi, hamısı bu sessiyada bağlandı:
1. ★ **F-N1 BUG (kök həll):** nisyə qeyd-qeyd çipi tərəfin ƏN KÖHNƏ due-undan gəlirdi — eyni tərəfin (Fermer Kooperativi) bu günkü satışı da «gecikib 1 gün» görünürdü. İndi çip QEYDİN ÖZ dueDate-i ilə (ledger nAll-a dueDate daşındı); sətirdə «ödəniş: tarix» açıq yazılır; tarixsiz köhnə demo qeyddə çip yoxdur. Tərəf-səviyyəli siqnallar (Xəbərdarlıqlar, dedup) toxunulmaz. Sübut: GS-006 (due 16.07) «gecikib 1 gün» ↔ GS-008 (due 17.07) «BU GÜN ödəniş günü».
2. **F-N3:** kassa jurnalı SƏTİR-KLİK DETALI — modal: növ başlığı + qəpik-dəqiq məbləğ (ləğvdə üstüxətli) + tarix/kassa/tərəf/sənəd №/bağlı qeyd/tapşıran/icra/qeyd/ləğv statusu + hər növ üçün izah mətni (satış/məsrəf/alış/köçürmə/mədaxil-məxaric/çıxış/ÖD-FIFO). ÖD ləğv düyməsi modal açmır (stopPropagation). Yanaşı fix: jurnal Mədaxil/Məxaric sütunları qəpik-dəqiq oldu — 0.27 ₼ «−0» görünürdü (fmt tam-yuvarlaqlaşdırır; _xpFmt dərsi təkrarı).
3. **F-N4:** «56 nəfər · 2 mənbə» avto əmək qeydinin detalında **TƏRƏFİN AÇILIŞI** — mənbə iş qeydindən (srcFw, yoxdursa notdakı sənəd №) briqada · nəfər · qiymət sətirləri + mənbə qeyd adı.
4. **F-N5:** Verəcək-kənar: NÖV çipləri (başlıq cəmi filtrlə dəyişir — aging pattern) + sort (Məbləğ↓/Tarix↓, lastIso) + TARİX ARALIĞI → amber «Bu aralıqda veriləcək: X · N açıq qeyd» (açıq qeydlərdən, FIFO örtükləri çıxılmaqla; tarix=due, yoxdursa yaranma). Dashboard «İşçilərə borc» kartı birbaşa İşçi/briqada filtri ilə açır.
5. **F-N2 (PLAN, kod yox):** «Beh» — nisyə satışda ilkin ödəniş. Plan: `hesabat/Yeni paket planı` S2c — R-24 qismən-maaş mexanizmi satışa köçürülür (satış tam borc + beh məbləği avto HƏDƏFLİ ÖD dir=in). Sahibdən: alış nisyəsində də lazımdır?
Test: scripted klik-zənciri (nisyə çipləri → apK çip+aralıq 1339·6 → jurnal modal −0.27 → MS-007 açılış) + tam reload ×2 (⚠ köhnə runtime HOT-RELOAD-u TƏTBİQ ETMİR — JS dəyişikliyi yalnız tam reload-dan sonra görünür, test edərkən nəzərə al). ERR 0. Checklist #88–91. MOBİL REBUILD ×2 (1 031 470 bayt) + iphone bundle. → [[Backlog]], [[Regression Checklist]]

## [2026-07-16 · 8] docs | GÜN YEKUNU — YENİ PAKET PLANI + S0 REQRESSİYA + S1 + S2 (4 sessiya bir gündə)
**① PLAN:** sahibin 23-bəndlik paketi → `hesabat/Yeni paket planı - 2026-07-16.md` (S0–S6 xəritəsi; web-araşdırma: aging/tozlayıcı/intensivlik/casualty-loss/import-UX; 12 sahib cavabı: reqressiya birinci · sıra OK · import CSV+paste 6 hədəf · status sadələşdir · kişi-default · jurnal birləşdir · normaaltı=dövr seçici · icarə konfiq · D-06 web · D-07 çoxrollu audit).
**② S0 REQRESSİYA run №1 (scripted):** 45 PASS + 5 qismən · app bugu 0 · JS-ERR 0 · snapshot bayt-dəqiq bərpa · 4 F-sual (F-S1 bilərəkdən · F-S2 qalır · F-S3→xəbərdarlıqlı ləğv qərarı · F-S4 UI-da var) → `hesabat/S0 reqressiya run-log - 2026-07-16.md`, [[Decisions]].
**③ S1 XIRDA PAKET:** D-17 ikon→sprout · D-09 icarə konfiq (cfgLeaseDays 180) · D-16 normaaltı dövr seçicisi (cfgNaPeriod; yalnız normaaltıya — etiket + şərti görünmə) · D-19 «BU GÜN ödəniş günü» siqnalı (2 istiqamət + sətir çipi) · D-18 alış-nisyə tarixi opsional · D-03 cins default Kişi · D-08 etiket çıxdı · D-04 cavab (dublikat yoxdur). + Sahib tapıntıları: Fermer touch-bugu · ikon-sürüşmə (rowKey) · alert sub-u «qalıq borc (balans)». Checklist #77–82.
**④ ⚠ PLATFORMA İNSİDENTİ + RELOKASİYA:** runtime yenilənməsi → önizləmə uploads/-dakı DC-ni açmadı (ağ ekran; məzmun sağlam — mobil sübut). **Canonical fayl indi KÖKDƏ: `agri FMS.dc.html`**; uploads kopyası sinxron arxiv; support.js təzələndi (.bak qaldı).
**⑤ S2 KASSA & BALANSLAR 2.0 (D-07 audit):** FIFO↔balans uzlaşması (seed növbədə — «Bakı 1₼» kök həlli) · zəncir çipi (əvvəlki qalıq+satışlar−ödənişlər=qalıq) · D-20 aging çip-filtrləri (cəm=başlıq 23 463, verifier fix) · D-22 TƏK jurnal (tarixçə kartı ləğv, növ çipləri, ÖD ləğvi kitabdan) · D-05 işçilərə-borc kartı→apK · F-S3 amber xəbərdarlıq → `hesabat/S2 audit + Kassa 2.0 - 2026-07-16.md`. Checklist #83–87. Son MOBİL: **1 017 839 ×2 + iphone bundle**.
**SABAH BİRİNCİ İŞ — SAHİBƏ XATIRLAT (özü istədi):** S2-nin əl-testi — marşrut [[Backlog]] başında. Sonra S2b (D-10 + paymentHistory təmizliği) → S3 (D-13 anbar + D-06 texnika web-araşdırma). Açıq: aqronom 3 cavabı · B1–B5 · G3 telefon qalıqları (#72, #64–67).

## [2026-07-16 · 7] docs | GÜN YEKUNU — G3 CANLI RAUND №1 + wiki sinxronu
**Günün mənzərəsi (6 kod girişi):** sahib REAL iPhone-da yoxladı («normaldır») — S-1 select problemi ÇIXMADI; raund tapıntı-düzəliş dövrəsi kimi işlədi: S-3 avto-zoom · Audit Məsrəf-format (#74) · kbSec dərin keçidlər (#76) · «detal» dili · ★ sahibkar çıxışı kapital kartı + yerində registr (#75) · kassa kartı izahı. Hər addımda MOBİL TAM REBUILD ×2 (son 1 006 536 bayt) + iphone bundle + təzə link. Server qaydası dəyişməyib (hamısı UI/dil) — Handoff toxunulmadı; yalnız dividendsL-ə farm sahəsi (R-35 scope pariteti).
**NÖVBƏTİ SESSİYA (sahib: «çoxlu yeni şeylər verəcəm — planlayaq, davam edərik»):** (a) sahibin yeni paketi — plan ona uyğunlaşacaq; (b) G3 qalıqları: #72 doza axını telefonda uçdan-uca + #64–67 mobil təsdiqi + sürtünmə siyahısı — sahib hesabatı; (c) **tam reqressiya #1–76 VACİB** (son tam run 10.07 G2 48/48 — 6 gün dəyişiklik yığılıb); (d) açıq cavablar: aqronom 3 cavabı · Sahib qərar sənədi B1–B5.

## [2026-07-16 · 6] ui | Kassa qalıq kartlarına izah (sahib: «burdakı pul nədir bilinmir — sadəcə rəqəm»)
Başlıq «{bağ} — kassa qalığı» + alt sətir «indi kassada olan real pul» (dashboard hero dili ilə eyni). MOBİL rebuild.

## [2026-07-16 · 5] feat | ★ SAHİBKAR ÇIXIŞI REDİZAYNI — kapital kartı + YERİNDƏ registr (sahib: «bərbaddır, uzanır, görünmür — webdə araşdır necə olmalıdır»)
Araşdırma: owner's draw = EQUITY çıxarışı — xərc deyil, P&L-ə girmir; uçot proqramlarında ayrıca equity hesabıdır, registrə TƏLƏBATLA baxılır. İcra: dibdəki uzun tarixçə kartı LƏĞV (kassa kitabının dublikatı idi) → kassa qalıq kartları sırasında bənövşəyi «Sahibkar çıxışı — cəmi» kartı (bağ-scoped: dividendsL-ə farm əlavə olundu — əvvəl bütün bağların cəmi idi, R-35 pozuntusu) → klik kartların altında YERİNDƏ «tam registr» paneli (max-height 340 + daxili scroll; demo/köhnə çıxarışlar DAXİL, ən yenisi üstdə; «× Bağla»/təkrar klik yığır). İterasiya: (1) kitab-süzgəc yolu ATILDI — demo çıxarışlar kitabda sətir deyil, «əvvəlki tarixçə görünmür» (sahib tapıntısı); (2) modal quruldu → sahib «modal istəmirəm» → inline panel. Checklist #75. → [[Decisions]]

## [2026-07-16 · 4] ui | «detal» sözü UI-dan çıxdı → «Ətraflı bax» (sahib: «məni çaşdırdı, bilmədim nədir»)
«Cərgə N — detal» → «Cərgə N» (doldurucu söz atıldı — məzmun özünü izah edir); göz-düymə tooltipləri vahid «Ətraflı bax» (7 yer, «Təfsilata bax» da daxil); Audit sticky sütunu «Bax»; «qeydin detalı…» köməkçi mətnləri təbii dilə. Səbəb: rus mənşəli söz, texnika kontekstində «hissə» mənası. → [[Decisions]]

## [2026-07-16 · 3] fix | Dashboard → Balanslar keçidləri BÖLMƏNİ də seçir (sahib: «hansına bassam yenə default yerə atır, ikinci klik lazım olur»)
«Alacaq» kartı → kbSec arK · «Verəcək» → apK · «Gecikmiş alacaq — nisyə» siqnalı → nisye (əvvəl SƏHVƏN arK-ya gedirdi). Xəbərdarlıqlar tabı sətirləri onsuz da düz bölməyə ötürürdü — toxunulmadı. Checklist #76.

## [2026-07-16 · 2] feat | Audit jurnalı → MƏSRƏF CƏDVƏL FORMATI (sahib: «reyestrdə falan düzəltdiyimiz kimi olsun»)
14.07 «yaxşı olsa hər yerdə tətbiq edərik» qərarının Audit-ə tətbiqi: fixed-layout + min-width 900 + yuxarı scrollbar (scaleY hiyləsi) + SORTLU başlıqlar (Kim/Nə vaxt/Modul/Əməliyyat — applySort 'aud', when üçün iso+saat açarı) + «Köhnə → Yeni» 1 sətir ellipsis (tam mətn sətir-klik/göz detalında) + sticky «Bax» sütunu. Axtarış/tarix filtri/say çipi dəyişməz. Checklist #74.

## [2026-07-16 · 1] fix | ★ S-3: iOS input-fokus AVTO-ZOOM (G3-ün ilk tapıntısı — sahib screenshot: «bəzi yerlərdə belə scrollar əmələ gəlir, normaldır?»)
Kök səbəb LAYOUT DEYİL: form kontrollarının şrifti <16px → iOS Safari fokusda səhifəni ~19–28% böyüdür və geri qaytarmır → sağdan kəsilmə + üfüqi sürüşmə görüntüsü (kəsilmə nöqtəsi 16/13.5≈1.19× hesabı ilə üst-üstə düşdü). Fix: viewport meta-ya `maximum-scale=1` (avto-zoom sönür; barmaq pinch-zoom iOS-da işlək qalır) — 3 fayl: DC + iki mobil skelet. G3 mexanikası quruldu: tək-fayl bundle + qısamüddətli link, hər düzəlişdən sonra təzələnir.

## [2026-07-15 · 12] docs | GÜN YEKUNU + NÖVBƏTİ SESSİYA PLANI
**Günün mənzərəsi (11 giriş):** (1) ★ H2 DOZA MODELİ — aqronomu gözləmədən, hədd konfiqlə (R-36, #72); (2) material modalında «Dərman / gübrə» quşu — PHI/doza sahələri yalnız seçiləndə; (3) Sahibkar çıxışı kartı yığcam (son 5 + toggle); (4) ★ iş qeydində SORT + CƏRGƏ hədəfi (#73) — maya düz sorta düşür, doza /ha real cərgə sahəsi ilə; (5) kvartal siyahısı bağ sırası ilə; (6) Maya tabında «Yeni məsrəf» → «İxrac» (sahib tənqidi haqlı — hesabat yaratmır); (7) QA FAKE 40-kvartal miqyas sınağı; (8) ★ MAYA TABI REDIZAYNI — xülasə yuxarı + tək sıralanan cədvəl + sətir-klik detalı; (9) insertBefore fix (dinamik lucide qadağası — harness qaydası); (10) cədvəl başlıqları görünən; (11) QA FAKE TƏMİZLƏNDİ. **Son mobil: 1 002 620 bayt × 2.** Sahib rəyi: redizayn «əla».
**NÖVBƏTİ SESSİYA (sahib sözü: «sabah yeni datalar verəcəm, bəlkə əməlli dəyişiklik oldu»):** (a) sahibin yeni datası/tapşırıq paketi — GÖZLƏNİLİR, plan ona uyğunlaşacaq; (b) gözləyənlər qüvvədə: aqronom 3 cavabı (doza konfiqi) · G3 iPhone raundu İCRA HESABATI YOXDUR (telefon dünən əldə idi — S-1 + #64–67 + #72–73 mobil yoxlanışı hələ təsdiqsiz) · `hesabat/Sahib qərar sənədi - 2026-07-15.md` B1–B5 cavabları; (c) reqressiya-lite namizədi: bugün toxunan axınlar (Tamamla-doza · iş qeydi sort/cərgə · maya cədvəli · kataloq modalı).

## [2026-07-15 · 11] data | QA FAKE TƏMİZLƏNDİ (sahib: «dataları qaytar yerinə»)
Cərrahi silinmə qaf-prefiks filtri ilə (istifadəçi preview-da, KOD DƏYİŞMƏYİB): 40 kvartal + 120 əkmə + 36 yığım + 1 xərc qeydi çıxarıldı. Yoxlama: əvvəl kv 45 / əkmə 125 / fw 78 / fin 59 → sonra kv 5 / əkmə 5 / fw 42 / fin 58 — sahibin real qeydləri TOXUNULMAZ. `agriQaFakeBackup` açarı zərərsiz qalır (köhnə __qa açarları presedenti). Redizayn sınağı məqsədinə çatdı: 45-kvartal görünüş sahib tərəfindən «əla» qiymətləndirildi.

## [2026-07-15 · 10] ui | Maya cədvəl başlıqları GÖRÜNƏN oldu + bağ-üzrə cədvələ başlıq sətri (sahib: «güclə görünür»)
(a) «Bağ üzrə sort mayası» cədvəlinə başlıq sətri əlavə olundu (əvvəl yox idi): Bağ · Sort · Yığım · Sezon xərci · Maya · Satış · Marja (yaşıl temaya uyğun #166534, alt-xətt #dcfce7). (b) «Kvartallar üzrə» cədvəlinin başlıqları 10.5px #94a3b8 → 11.5px #475569 (Sortlar 600→700). MOBİL rebuild: 1 002 620 bayt × 2.

## [2026-07-15 · 9] fix | Maya cədvəli: Şaftalı çipində `insertBefore` çöküşü (sahib tapıntısı, dərhal)
Kök səbəb 2 qat idi: (a) sətir içindəki DİNAMİK lucide ikonu (`data-lucide="{{ kt.chev }}"`) — lucide `<i>`-ni SVG ilə əvəz edir, React süzgəc/sıralamada sətirləri köçürəndə yad node-da `insertBefore` atır; (b) sc-for iterasiyasının İKİ kök elementi (sətir div + qonşu sc-if açılışı). FIX: chevron ikon → adi mətn oxu (▲/▼); hər iterasiya TƏK bükücü div-ə salındı (border-top bükücüyə köçdü). **YENİ HARNESS QAYDASI: sıralanan/süzülən siyahı sətirlərinin İÇİNDƏ dinamik-adlı lucide ikonu QADAĞANDIR — mətn işarəsi və ya sabit ikon işlət; sc-for iterasiyası həmişə tək kök element olsun.** Div-balans yoxlaması rebuild skriptinə əlavə olundu (7/7 OK). MOBİL rebuild: 1 001 435 bayt × 2.

## [2026-07-15 · 8] ui | ★ MAYA TABI REDIZAYNI — 3 qat (sahib «qur baxaq»; 40-kvartal fake sınağı kart-yığınının miqyaslanmadığını sübut etdi)
Kart-yığını (hər kvartala ayrıca blok+cədvəl) LƏĞV — səbəb: kart formatı müqayisə/anomaliya-tapma tapşırığını dəstəkləmir (NN/g: cədvəl müqayisə+miqyas üçün; kartlar arası göz-yenidənoriyentasiya). Yeni struktur: (1) **XÜLASƏ YUXARI** — «Bağ üzrə sort mayası» (satış/marja ilə) birinci bloka qalxdı; (2) **Kvartallar TƏK sıralanan cədvəl** (div-grid): Kvartal · Sortlar · Yığım · Sezon xərci · Maya (min–max aralığı) · status çipi («yığım yoxdur»/«sortsuz yığım») + meyvə qrupu çipləri (Hamısı/Alma/Şaftalı — yalnız >1 qrup olanda) + başlıq-klik sıralama (`myKvTblSort`: bağ sırası default; kg/xərc/maya desc-first) + «N kvartal» sayı; (3) **detal sətir-klikdə açılır** (`myKvOpen` accordion) — köhnə sort-sort cədvəli olduğu kimi orada, sort sətri kliki əvvəlki kimi xərc-izahatı süzür. CSV ixracı dəyişməyib (mayaKvBlocks-dan oxuyur). View-state persist olunmur. MOBİL rebuild: 1 001 416 bayt × 2. Qeyd: bəyənilməsə dəyişəcəyik (sahib şərti).

## [2026-07-15 · 7] data | QA FAKE miqyas datası (sahib istəyi: «20+20 kvartal, hərəsinə 3 sort — görək necə görsənir; sonra deyərəm silərsən»)
KOD DƏYİŞMƏYİB — yalnız localStorage (`agriUserData.v1`), istifadəçi preview-da yazıldı. Məzmun: Quba (f1) bağına 40 kvartal — Alma 5–24, Şaftalı 4–23 (hərəsi 20 cərgə × 150 m); hər kvartala 3 sort əkməsi (Alma: Golden/Fuji/Gala; Şaftalı: Cresthaven/Redhaven/Elegant Lady — cərgə 1-7/8-14/15-20, sortsuz cərgə siqnalı yaranmır); 36 yığım faktı (900–2400 kq, sort bölgülü; 4 kvartal xərc-yalnız → sarı «yığım yoxdur» banneri, 4-ü yığım-yalnız) + TƏK retro xərc qeydi 36 sətirlə (250–850 ₼/kvartal; «köhnə qeyd» — kassaya/borca TOXUNMUR; QA-FAKE docNo — rəqəmsiz, Sİ/MS nömrələnməsini şişirtmir; briqada 1 nəfər × 0 ₼ — əmək xərci yaranmır). **SİLİNMƏ RESEPTİ:** id prefiksləri `qafk` (kvartal) / `qafe` (əkmə) / `qaff` (yığım) / `qafx` (fin) — filtrlə çıxarılır; ehtiyat: `agriQaFakeBackup` açarı (yazılış-önü tam snapshot; DİQQƏT — bərpa fake-dən SONRAKI real qeydləri də silər, yalnız fəlakət üçün). K1 yükləmə yoxlaması PASS (state: 40/120/36/1). Mobil rebuild LAZIM DEYİL — eyni origin storage.

## [2026-07-15 · 6] fix | Maya tabında «Yeni məsrəf» → «İxrac» (sahib tənqidi HAQLI çıxdı)
Sahib sual etdi: «maya dəyəri tabında yeni məsrəf olmalıdır?» — araşdırma + öz 2026-07-04 qərarımız (hesabatlar YARADILMIR, törəyir; oxu-yalnız ekran İXRAC edir) təsdiqlədi ki, düymə drift idi: `actionMap.maliyye` maya üçün fallback kimi «Yeni məsrəf» daşıyırdı və openCreate maya→xerc drawer-inə yönləndirirdi. Ziddiyyət arqumenti («maya baxarkən çatışmayan xərci elə oradan yazmaq rahatdır») rədd edildi: qarışıqlıq riski qısayol faydasından böyükdür — istifadəçi hesabat səhifəsini giriş yeri sanır; xərc 1 klik uzaqda Məsrəf tabındadır. FIX: Maya tabında başlıq düyməsi «İxrac» — export drawer `exType:'maya'` (Maya dəyəri cədvəli CSV) önseçili açılır; köhnə maya→xerc yolu silindi (ölü kod). MOBİL rebuild: 994 203 bayt × 2.

## [2026-07-15 · 5] ui | İş qeydi kvartal siyahısı BAĞ SIRASI ilə (sahib: «yaradılış sırasına görə yox»)
`opKvOpts` sıralandı: meyvə qrupu (az-locale) → qrup daxilində kvartal nömrəsi artan («Alma 1,2,3,4 → Şaftalı 1,2,3»; əvvəl user kvartalları sona yığılırdı). QEYD: eyni qarışıq sıra başqa kvartal select-lərində də var (Məsrəf hədəfi, əkmə forması) — sahib istəsə eyni sort tətbiq olunacaq. MOBİL rebuild: 993 759 bayt × 2.

## [2026-07-15 · 4] feat | ★ İş qeydində SORT + CƏRGƏ İNTERVALI hədəfi (sahib: «1-ci kvartalda ilk 10 cərgədə iş / sırf Golden budaması necə yazılır?»)
Kvartal sətrinə OPSIONAL «Sort» (kvartaldakı sortlardan; boş = bütün sortlar) + «Cərgə intervalı» («1-10»; boş = bütün kvartal) — Məsrəf hədəfindəki sort×cərgə pattern-inin iş qeydinə köçürülməsi. Yoxlamalar: interval formatı + kvartal cərgə sayı daxilində; sort həmin cərgələrdə yoxdursa BLOK (rowsOfSort — Məsrəflə eyni qayda); kvartal dəyişəndə sort sıfırlanır. TƏSİRLƏR: (1) qeydə `sort`/`rows` yazılır; (2) Tamamlanın avto əmək-haqqı Məsrəf sətri hədəfi daşıyır (`lines[{kvId,amount,sort,rows}]`) → maya BİRBAŞA həmin sorta düşür (əvvəl kvartal hovuzuna gedib çəki ilə bölünürdü); (3) doza /ha yoxlaması cərgə intervalı varsa YALNIZ o cərgələrin real sahəsi ilə (landLenOf×rowSpace cəmi) — «bütün kvartal» fərziyyəsi aradan qalxır, UI mətni «cərgə 1-10» deyir; (4) jurnal kvartal xanasında bənövşəyi alt-sətir «cərgə 1–10 · Golden», detal başlığında «· cərgə 1–10 · yalnız Golden»; (5) «Davam et» prefill-i sort/rows daşıyır; (6) yığım Tamamlasında sort bölgüsü qeydin sortu ilə prefill olunur. Köhnə qeydlər toxunulmaz (sahəsiz → köhnə davranış). Checklist #73 (əl testi iPhone raundunda), Handoff İş qeydi sahələri + R-36 sahə qeydi. MOBİL rebuild: 993 350 bayt × 2.

## [2026-07-15 · 3] ui | Sahibkar çıxışı kartı YIĞCAM (sahib: «olduqca uzana-uzana gedəcək?»)
Bütün çıxarışları sonsuz sadalayan siyahı → cəm başlıqda + «N çıxarış» sayı + SON 5 sətir; artığı «+N daha — hamısına bax» / «Yığcamlaşdır — son 5» toggle-u ilə (B5 Veriləcəklər pattern-i; divExpanded view-state, persist yox). MOBİL rebuild: 988 534 bayt × 2. QEYD (sahibə sual): `dividendsL` hələ QLOBALDIR (bağ süzgəci yoxdur) — 14.07 scoped-kassa xəttindən drift; «bu kart da seçilmiş bağa süzülsün?» cavabı gözlənir (demo seed-lər legacy-f1 qaydası ilə f1-ə düşərdi).

## [2026-07-15 · 2] ui | Material modalı: «Dərman / gübrə» QUŞ İŞARƏSİ (sahib inline şərhi: «bu 3 şey sırf gübrəyə-dərmana aiddirsə quş qoyaq, seçilsə açılsın»)
PHI + Doza norması + Doza vahidi artıq DEFOLT GİZLİDİR — modalda «Dərman / gübrə (preparat)» checkbox-u seçiləndə açılır (Minimum qalıq HƏR materiala aiddir — çöldə qaldı). İcra: caDefFields-ə material üçün dinamik branch (worker pattern-i); generik modala yeni `chk` sahə tipi (isChk/notChk + chkVal/onChk — bütün digər kataloq modalları toxunulmaz); saxlanmada guard — quş YOXDURSA phi/dozaN/dozaU YAZILMIR (əvvəl yazılıb sonra çıxarılanda da təmizlənir); `prep:1` bayrağı qeyddə saxlanır, edit prefill `prep||phi||dozaN`-dan törəyir (köhnə phi-li qeydlər avto-işarəli açılır); audit «· dərman/gübrə» etiketi. MOBİL rebuild: 987 223 bayt × 2. Doza axını özü dəyişməyib (#72 qüvvədə — iPhone əl testi).

## [2026-07-15 · 1] feat | ★ H2 DOZA MODELİ (R-36) — aqronomu GÖZLƏMƏDƏN, hədd konfiqlə (sahib «başla» təsdiqi)
Strategiya: aqronomun 3 cavabı davranışı yox PARAMETRLƏRİ dəyişir → UI bugün quruldu, cavablar konfiqə düşəcək. İcra (`agri FMS.dc.html`): (1) kataloq material modalına «Doza norması (etiket)» + «Doza vahidi» (ml/100L·q/100L·l/ha·kq/ha) opsional sahələr (edit prefill + audit mətni); (2) Tənzimləmələrə «Doza kənarlaşma həddi (±%)» sətri — `cfgDozaPct` default 20, persist + K1 validator; (3) Tamamlada «DOZA YOXLAMASI» bölməsi (yalnız dozalı sərf varsa): işçi məhlul (cəm L) + çən sayı opsional; /100L norması YALNIZ məhlul yazılanda (fakt qatılıq=sərf÷su×100 — sahə fərziyyəsiz, aqronom formu təklif A), /ha norması kvartal sahəsi ilə (kvAreaOf, «bütün kvartal fərz olunur» açıq mətn); hədd aşımı → amber sətir + MƏCBURİ SƏBƏB ≥3 hərf (düymə sönülü) — BLOK YOX (10.07 qərarı); (4) qeydə solL/tankN/dozaKen{reason,limit,items} + audit «işçi məhlul N L · DOZA KƏNARI … · səbəb» + toast; (5) jurnal amber «doza kənarı» çipi (tooltip) + status filtri + detal sətri + Xəbərdarlıqlar «Sahə» siqnalı. Dozasız axınlar DƏYİŞMİR. REI UI qəsdən kənar (rei_saat spec-də qalır). Checklist #72 (əl testi bugünkü iPhone raundunda — G3 ilə birgə), Handoff R-36. **MOBİL rebuild: 985 720 bayt × 2** (temp-ASCII resepti). Qalan: iPhone raundu BUGÜN (telefon əldədir) + sahib qərar sənədi.

## [2026-07-14 · 16] docs | AXŞAM SESSİYASI YEKUNU + wiki sinxronu
Axşam raundu (sahibin canlı düzəlişləri, 5 iş): ★ kvartal BAŞLANĞIC NÖQTƏSİ sahəsi (·11) · ★ Tənzimləmələr İŞLƏK oldu (·12) · Sahə işləri jurnalı Məsrəf-formatına keçdi + Fərq LƏĞV (·13) · yarımçıq qərarı — scouting saxlayır (·14) · kassa kitabı sıralama fix-i (·15). Checklist #68–71 yazıldı (icra yoxlanışı əl testində). MOBİL son: 974 037 bayt × 2 (hər addımda rebuild + marker yoxlaması PASS). Wiki sinxronu: [[Orchards and Land]], [[Registry]], [[Terminology Config]], [[Field Work]], [[Cash and Balances]], [[Decisions]], [[Backend Handoff]], [[Regression Checklist]], index. **SABAH davam (sahib sözü):** növbəti düzəliş paketi; gözləyənlər ·10-dakı kimi qüvvədə (aqronom 3 cavabı → H2 · iPhone → G3 · 14.07 qərar nöqtələri).

## [2026-07-14 · 15] fix | Kassa kitabı: eyni günün hərəkətləri YARADILIŞ SIRASI ilə (sahib: «ən son 1 ₼ sahibkar çıxışı düz yerdə görünmür»)
Kök səbəb: komparator bərabər tarixdə 0 qaytarmırdı (qeyri-sabit müqayisə — eyni-günlü sətirlər ixtiyari düşürdü) + gün daxilində ikinci açar yox idi. Fix: **iso DESC → eyni gündə seq DESC** (seq = qeyd id-sindəki Date.now timestamp; 9 mənbə-yolun hamısına yazıldı: satış / məsrəf / sərmayə / köçürmə×2 / sahibkar çıxışı / mədaxil / məxaric / ödənişlər / anbar alışı). Demo seed-lərin kiçik id-ləri təbii «daha köhnə» sayılır. → [[Cash and Balances]], Checklist #71.

## [2026-07-14 · 14] docs+fix | Yarımçıq statusu qərarı — SCOUTING SAXLAYIR, filtr qaldı
Sahib əvvəl «filtrdə yarımçıq olmasın» dedi → çıxarıldı; web araşdırması təqdim olundu (FarmQA: in-progress → davam / completed — üçüncü final status yoxdur; Agrio: əhatə coverage-data kimi; tövsiyəm: binar status + «Davam et»). **Sahib qərarı: scouting-də (müşahidə Tamamlasında) «Baxıldı / Yarımçıq» teması QALIR → filtr seçimi geri qaytarıldı.** Yekun hal: yarımçıq = scouting statusu (+ legacy plan-kəmiyyətli qeydlər); filtr tam siyahını göstərir. → [[Field Work]], [[Decisions]].

## [2026-07-14 · 13] ui | Sahə işləri jurnalı → MƏSRƏF CƏDVƏL FORMATI + Fərq LƏĞV (sahib: «fərq teması yoxdur daha»)
(a) **Fərq sütunu + detal modalındakı «Fərq (fakt − plan)» sətri SİLİNDİ** — A3-dən bəri plan kəmiyyətsizdir, dəyər həmişə «—» idi; köhnə qeydlərin diff datası toxunulmaz (heç yerdə göstərilmir). (b) Jurnal əsl cədvəl oldu: fixed-layout, scrollbar yuxarıda (scaleY(-1)), ellipsis+tooltip, **sticky «Əməliyyat» sağda sabit slotlarla (Tamamla 96 / göz 26 / X 26)** — sütunlar sətirdən-sətrə oynamır; **Status ayrıca MƏRKƏZ sütun** — gözləyən qeyddə də «gözləyir» nişanı (+ norma-altı çipi); iş növü sütunu «İş» adlandı; pending sətrin sarı fonu sticky hüceyrədə də (actBg). → [[Field Work]], Checklist #70.

## [2026-07-14 · 12] feat | ★ TƏNZİMLƏMƏLƏR İŞLƏK OLDU (sahib: «bu tab nəyə lazımdır, heç nə dəyişilmir?»)
Statik butafor cədvəl LƏĞV → canlı konfiq: (1) **Default-lar redaktə olunur** — «Kvartal başlanğıc nöqtəsi» + «Cərgə arası məsafə» (`cfgStartPoint`/`cfgRowSpace`, persist + K1 validator) → YENİ kvartal formasına avto düşür (`_kvFormDefault` state-dən oxuyur); mövcud kvartallara TOXUNMUR. (2) **Səviyyə adları SƏRBƏST MƏTN ola bilir** — hazır çiplər (Kvartal/Parsel · Seksiya/Blok) + input; `tt()` artıq sabit «Parsel/Blok» yox, SEÇİLMİŞ ADLA əvəzləyir (az-locale böyük/kiçik formaları); boş → baza ada qayıdır. (3) **Dəyişəndə yaşıl ✓ düyməsi** (cfgDirty, sessiya-daxili) — klik və ya blur saxlayır. (4) Seksiya uzunluğu + AKEA məlumat sətirləri sahib istəyi ilə YIĞIŞDIRILDI (hələlik); registry.config statik rows ölü data kimi silindi. Yeni generik reyestr-hüceyrə tipləri: isInp / isSeg. → [[Registry]], [[Terminology Config]], Checklist #69.

## [2026-07-14 · 11] feat | ★ KVARTAL BAŞLANĞIC NÖQTƏSİ — hər kvartalın öz sahəsi (sahib: «hər kvartal yaradanda yazılmalıdır»)
Sual formu ilə scope: sərbəst mətn · MƏCBURİ · 3 yerdə görünsün · köhnələr «Kənd tərəfi» (sahib: «getdiyimiz bağda cərgələr kənd tərəfdən sayılıb»). İcra: wizard addım 1-də «Başlanğıc nöqtəsi *» (default Tənzimləmələrdən prefill; boşdursa qırmızı xəta + addım keçilmir + kvSave qoruması); redaktədə dəyişilir — dəyişiklik tarixçə + audit diff-inə düşür («başlanğıc nöqtəsi «X» → «Y»»). Görünür: kvartal detal kartı · Cərgələr kartı başlığı («Cərgə 1 · başlanğıc: …») · sahə işi drawer-ində hər kvartal sətrinin altında ipucu («cərgə 1 oradan sayılır»). `kvStartOf` fallback: köhnə/base kvartallar «Kənd tərəfi» — konfiq sonradan dəyişəndə tarixi kvartallar DƏYİŞMİR. → [[Orchards and Land]], [[Backend Handoff]] (kvartal.startPoint), Checklist #68.

## [2026-07-14 · 10] docs | GÜN YEKUNU + NÖVBƏTİ SESSİYA PLANI
**Günün mənzərəsi (9 giriş):** (1) ★ ANBARLARARASI TRANSFER — R-34, scripted test PASS, checklist #64; (2) filtr qalıqları + Gəlir/Sərmayə Məsrəf-format cədvəlləri — #65; (3) ★ KASSA/BALANS PAKETİ (sahibin 5 screenshot + 6 taskı) — bağ-scoped ledger (party,BAĞ) + bağlararası NƏT cütlər + «Qaytar» + 5 bölməli Balanslar + canlı satış kanalları + «Gecikmiş alacaq» siqnalı — R-35, #66, scope-probe PASS (Test bağı tərtəmiz); (4–9) canlı UI raundu: işçilər/kvartal kartları simmetrik · kmv yerli çiplər ləğv · Ödəniş tarixçəsi vs Kassa kitabı fərqi + demo sətirlər silindi · şəxs siyahıları BAĞA süzüldü (_persOptsFor) · pul çıxan hər kassa op-unda tapşıran+ödəyən, mədaxildə qəbul edən · tab-məzmun məsafəsi · borclar bölməsi ən yuxarı · kassa kartları scoped. MOBİL son: 962 282 bayt × 2. Checklist #64–67.
**NÖVBƏTİ SESSİYA:** (a) gözləyənlər — aqronom 3 cavabı → H2 doza modeli; iPhone → G3 (artıq #64–67-nin mobil yoxlanışı da siyahıdadır); (b) sahib qərar nöqtələri — [[Backlog]] «14.07 qərar nöqtələri» bloku (transfer qismən miqdarı təsdiq · ting açılışı · transfer ləğvi/R-13 pariteti · maaş+kassa köçürməsində şəxs süzgəci istənirmi · demo seed balanslarının f1 yozumu); (c) istəyə bağlı — reqressiya-lite (bugün toxunan axınlar: transfer/balans/ödəniş) və G6 həftə yekunu.

## [2026-07-14 · 9] ui | Kassa qalıq kartları scoped (sahib: «ümumi lazım deyil — seçilən bağ göstərilsin, bəsdir»)
Seçilmiş bağda yalnız HƏMİN bağın kassa kartı; «Ümumi kassa qalığı» kartı və digər bağlar YALNIZ «Bütün bağlar» rejimində (kassaAccounts farmMatch + kassaAllMode bayrağı). MOBİL rebuild — 962 282 bayt × 2.

## [2026-07-14 · 8] ui | Balanslar: BORCLAR BÖLMƏSİ ƏN YUXARI (sahib: «girən kimi ödəməli olduğum şeylər birinci, tarixçə yox»)
Kassa & Balanslar sırası dəyişdi: 5 seçici kart + seçilmiş bölmə siyahısı → kassa qalıq kartları → Kassa hərəkətləri → Ödəniş tarixçəsi → Sahibkar çıxışı (əvvəl: qalıqlar + kitab üstdə idi). data-comment-anchor köçən elementlə birlikdə daşındı. MOBİL rebuild — 961 912 bayt × 2 (sanity: kbCards tək, sıra assert PASS).

## [2026-07-14 · 7] ui | Maliyyə alt-tab zolağı ilə məzmun arası məsafə (sahib: «iç-içə giriblər»)
finTabs sırasına margin-bottom:14px — tab çipləri ilə aşağıdakı kartlar arası hava. MOBİL rebuild — 961 899 bayt × 2.

## [2026-07-14 · 6] feat | Kassa əməliyyatı: PUL ÇIXAN hər op-da tapşıran+icra edən (sahib: «pulun çıxacağı hər yerdə olmalıdır»)
ksTapsNeed-ə «Sahibkar çıxışı» da əlavə olundu — indi transfer/məxaric/cixis üçlüyünün hamısı Tapşırıq verən* + Ödəyən* tələb edir (R-26). Mədaxil (pul GİRİR) simmetriya ilə yalnız «Qəbul edən*» istəyir (nağd satışdakı kimi — əvvəl heç kim soruşulmurdu). Saxılan qeyddə odeyen hər iki halda yazılır. Əlavə: kassa drawer-ində qeyri-transfer op-lar üçün şəxs siyahıları MƏNBƏ KASSANIN bağına süzülür (_persCtx 'odenisler' budaqı; transferdə süzgəcsiz — iki bağ iştirak edir). MOBİL rebuild — 961 764 bayt × 2.

## [2026-07-14 · 5] feat+docs | Sahibin 2 sualı: Ödəniş tarixçəsi vs Kassa kitabı fərqi + şəxs siyahıları BAĞA süzüldü
**Sual 1 («kassa hərəkətləri ilə ödəniş tarixçəsinin fərqi nədir, ayrı olmalıdır?») — araşdırma cavabı:** ayrı QALIR amma fərq indi açıq yazılıb. Kassa hərəkətləri = kassa KİTABI (cash book) — balınısın sətir-sətir izahı, BÜTÜN pul hərəkətləri (satış/məsrəf/alış/köçürmə/ÖD), oxu-yalnız. Ödəniş tarixçəsi = ÖD SƏNƏDLƏRİNİN reyestri — qəbz səviyyəli idarəetmə: LƏĞV yalnız buradan (R-24), ləğv olunmuşlar üstüxətli QALIR (kassa kitabında yox olur — təsir geri qayıdıb), tapşıran/ödəyən izi. ÖD-lər hər ikisində görünür — bu dublikat yox, iki fərqli linzadır (ERP-lərdə cash ledger vs payment register). İCRA: hər iki karta izahlı subtitle; Ödəniş tarixçəsindəki 3 STATİK demo «qismən ödəniş» sətri SİLİNDİ (heç bir hesaba bağlı deyildilər — fake data); tarixçə qlobal bağ seçiminə SÜZÜLDÜ (p.kassa) + boş-hal mətni.
**Sual 2 («hansı bağa işçi əlavə edirəm, hər yerdə hamısı çıxır?») — cavab: belə olmamalıdır, düzəldildi.** Yeni `_persOptsFor(farm)` — tapşırıq verən/ödəyən siyahıları QEYDİN BAĞINA görə: sistem istifadəçiləri scope-la («Bütün bağlar» hər yerdə; «Quba Bağı» yalnız Qubada), reyestr işçiləri öz farm-ı ilə (işçi=bağ prinsipinin seçimlərə yayılması — R-26 dəqiqləşməsi). Kontekst: məsrəf/sərmayə/gəlir/anbar alışı → formadakı bağ; Tamamla → işin bağı; ödəniş modalı → kassa bağı; anbar transferi → İSTƏYƏN alan bağdan, TƏHVİL VERƏN göndərən bağdan (2 ayrıca siyahı). Süzgəcsİz qalanlar (qəsdən): maaş modalı (çox-bağlı hesabat) və kassa köçürməsi (iki bağ iştirak edir). MOBİL rebuild — 960 373 bayt × 2. → [[Backend Handoff]] (R-26 əlavəsi)

## [2026-07-14 · 4] ui | Kassa hərəkətləri: yerli kassa çipləri LƏĞV (sahib: «yuxarıda bağı dəyişə bilirəm — burda ehtiyac deyil»)
Hərəkətlər jurnalı QLOBAL bağ seçiminə tabedir (farmMatch(m.kassa)); mətn axtarışı + «N nəticə» çipi qalır. kmvChips/kmvKassa kodu silindi (köhnə kmvKassa state-i ölü, oxunmur). MOBİL rebuild — 957 756 bayt × 2.

## [2026-07-14 · 3] feat | KASSA/BALANS PAKETİ — sahibin 6 taskı: bağ-scoped balanslar + NET bağlararası + bölməli Balanslar + canlı kanallar + gecikmiş-alacaq siqnalı
Sahib 5 screenshot-la 6 task verdi — hamısı icra olundu (`agri FMS.dc.html`):
1. **T1 — Satış kanalları CANLI:** statik demo paylar (55/30/15, «~0.80») LƏĞV — kanallar seçilmiş bağın təsdiqlənmiş satışlarından hesablanır: məbləğ payı (bar), çəkili orta ₼/kq, qeyd sayı + cəm; boş bağda dürüst «hələ satış yoxdur» (№15 fake-data prinsipi).
2. **T2+T3 — Balanslar BAĞ-SCOPED:** `finLedger` (party, BAĞ) açarına keçdi — hər qeyd öz bağına (qeyd.farm / buy.farm / ödəniş kassası); farmsIz demo seed-lər f1-ə (legacy-f1 qaydası); nisyə FIFO bağlanması da (party,bağ) daxilində; R-24 allokatoru eyni açarla. NƏTİCƏ: Alacaqlar/Verəcəklər/nisyə/aged çiplər/Məsrəf «Veriləcəklər» zolağı/dashboard borc kartları — hamısı SEÇİLMİŞ bağın rəqəmləridir; Test bağı TƏRTƏMİZ (probe: AR 0 · AP 0 · nisyə 0). «Bütün bağlar»da bucket-lər ayrı sətir + bağ prefiksi. Ödəniş modalına farm ötürülür (nisyə max + kassa prefill həmin bağ).
3. **T4 — Bağlararası NET + «Qaytar»:** yeni `interNet` getter — bütün borclu transferlər (kassa + R-34 anbar) «ALAN borcludur» qaydası ilə cüt-cüt cəmlənir, əks istiqamət ÇIXILIR → tək net sətir; demo seed-lər eyni qayda ilə oxunur (köhnə dir/note perspektiv etiketləri idi — yozum log-da). Hər sətirdə «Qaytar» — kassa köçürmə drawer-ini borclu→alacaqlı istiqaməti və məbləğlə hazır açır (aktiv bağ üçüncüdürsə scope borclu bağa keçir). Dashboard _iA/_iV NET cütlərdən — dünən qeyd etdiyim asimmetrik verecek-yığını DÜZƏLDİ (konsolidədə alacaq=verəcək). Sahibin «Test-ə 100 gəlib, ödəməyə yer yoxdur» probleminin həlli: Test scope → «Verəcək — bağlararası 100 ₼ · Test, Quba Bağı-a borcludur · Qaytar».
4. **T5 — Balanslar bölməli:** köhnə AR/AP iki sütun + 3-kart qrid əvəzinə 5 SEÇİCİ kart (İdarə paneli üslubunda): Alacaq—kənar / Alacaq—bağlararası / Verəcək—kənar / Verəcək—bağlararası / Nisyə — hansına basırsan, altında TAM genişlikdə həmin siyahı (kbSec state). Sahibkar çıxışı + Ödəniş tarixçəsi ayrıca qalır.
5. **T6 — Siqnal düzəldi:** Dashboard «Gecikmiş borc» (bizim gecikdirdiyimiz, klik→Məsrəf) → **«Gecikmiş alacaq — nisyə»** (BİZƏ gecikdirilən), klik → Kassa & Balanslar / Alacaq—kənar. Bizim gecikən verəcəklər Xəbərdarlıqlar tabında qalır; alert klikləri də düzgün bölməyə (kbSec) aparır.
- **Probe (istifadəçi preview, oxu-yalnız, state bərpa):** Test {AR 0 · AP 0 · apb «Test→Quba 100» · kanal boş} · Quba {AR 3/23 460 · arb 25 100 · kanallar 52/29/20% canlı} · all {arb=apb=25 100 — net simmetrik} — ERR 0.
- **MOBİL:** iki build rebuild — 958 306 bayt. Checklist #66 (köhnə #56/#59 invariantlarını ƏVƏZ EDİR — artıq scoped/net). → [[Backend Handoff]] (R-35), [[Regression Checklist]], [[Decisions]]

## [2026-07-14 · 2] ui | Sahə işləri drawer: İşçilər/Kvartal kartları SİMMETRİK (sahib: «soldakı nə uzunluqdadırsa sağdakı da elə — amma süni height yox»)
`.agri-2col`-un bu instansına `align-items:stretch` (qlobal class toxunulmadı — başqa drawer-lərdə field-cütlükləri stretch olunmamalıdır); hər iki kart flex-column; sol kartda cəm-footer, sağda opMultiKv bölgü qeydi `flex:1` spacer-lə kartın DİBİNƏ yapışır — boşluq kartın içində təbii paylanır, məzmun uzadılmır. Sol footer-in margin-top:12px → spacer min-height:12px (məsafə qorunur). Mobil tək-sütunda təsirsiz (stretch yox, spacer 0/12px). MOBİL rebuild — 944 475 bayt × 2.

## [2026-07-14 · 1] feat | ★ ANBARLARARASI TRANSFER + filtr qalıqları + Gəlir/Sərmayə cədvəlləşməsi (+MOBİL rebuild, scripted test)
Sahibin 13.07 axşam tapşırdığı 3 bənd bir sessiyada icra olundu (`agri FMS.dc.html`). Scope sual formu ilə dəqiqləşdirildi: yalnız «anbarda» · qiymət partiya ilə gedir · dəyəri qədər AVTO bağlararası borc · iki tərəfdə şəxs · sətir-üstü düymə.
1. **★ Anbarlararası transfer:** Materiallar səhifəsində «anbarda» qrup sətrində «Transfer» düyməsi (Sayımın yanında; Ting + törəmə ağac sətirləri XARİC — sahib seçimi; ≥2 bağ tələbi, operator görmür) → modal: haradan (aktiv bağda kilidli — R-02 paraleli) / haraya / miqdar (**qismən icazəli** — partiya FIFO bölünür; formada seçilməsə də praktiki zərurətdir, sahibə açıq bildirildi) / tarix / **İstəyən (qəbul edən bağ) + Təhvil verən (göndərən bağ)** — hər ikisi məcburi (sahib nümunəsi: «Şamaxıdan Eltun istədi, Qubadan Orxan təhvil verdi») / qeyd. Canlı **FIFO partiya bölgüsü paneli** (hər partiyanın qiyməti + dəyər payı) və «Dəyər N ₼ — alan bağ borclu yazılacaq» sətri. SAXLAMA: mənbə partiyalardan `matDeltas` çıxımı + alan bağda partiya-partiya YENİ «anbarda» sətirlər (qiymət daşınır — maya düz qalır; TR-№ + `xfer{from,to,isteyen,veren,srcId}` izi) + **`kind:'anbar' op:'transfer' debt:true`** fin qeydi (dəyər>0 olduqda) → interTransfersL/Balanslar «Bağlararası» + Dashboard «Verəcək — bağlararası»; **kassalara TOXUNMUR** (finLedger 'anbar'ı qəsdən tanımır). Qiymətsiz pay borca girmir — amber hint («Toplu qiymət» yolu). Audit «transfer» tam diff; CSV fin ixracında «Anbar transferi» növü.
2. **Filtr qalıqları:** Kassa hərəkətlərində axtarış (+«N nəticə» çipi) · Materiallar səhifəsində ad+yer+qiymət axtarışı (boş vəziyyət qrupları gizlənir; sayım/transfer TAM stoku görməkdə davam edir) · Audit jurnalında mətn axtarışı (kim+modul+diff+rol; Təmizlə axtarışı da sıfırlayır).
3. **Gəlir + Sərmayə cədvəlləşməsi (Məsrəf formatı, sahibin «bəyənilsə hər yerdə» şərti — təsdiq):** fixed-layout + sticky «Əməliyyat» + scrollbar yuxarıda (scaleY(-1)) + status/məbləğ mərkəzdə. Gəlirdə YENİ Müştəri/Sənəd + Tarix sütunları, sort başlıqları qalır, göz (user qeydinin detalı) əlavə; Sərmayədə bar-qrafik ləğv, Tarix/Tərəf/Sənəd sütun oldu, Ödə/göz/X slotları Məsrəflə birəbir.
- **Scripted test (istifadəçi preview-da):** fiber→logic instans (`dc-root`→StreamableComponent.logic), 1 ədəd Parsinka f1→f2 (qiymət 7): yeni f2 sətri «7 ₼/ədəd» + TR-001 + matDeltas −1 + 'anbar' fin qeydi + interTransfersL +1 + **kassa dəyişməz** + audit tam diff — HAMISI PASS; storage snapshot açar-açar bərpa (fərq 0, removeItem işlədilmədi), login ekranı geri. JS-ERR 0.
- **MOBİL:** hər iki build rebuild — **944 275 bayt** (tpl JSON-string === DC template, logic blok === DC — marker yoxlaması ilə).
- Checklist #64–65; R-34 Handoff-a yazıldı. → [[Backlog]], [[Regression Checklist]], [[Backend Handoff]], [[Materials and Stock]]

## [2026-07-13 · 23] docs | GÜN YEKUNU (UI/UX raundu) + SABAH PLANI — ★ ANBARLARARASI TRANSFER (sahib xatırlatma istədi)
Bu günün 2-ci yarısı bütövlükdə sahibin canlı rəyi ilə UI/UX iterasiyası idi: Dashboard KPI redizayn seriyası (#9 iyerarxiya → #10 «çempion» → #11 v3 simmetrik minimalist — son hal 3 bərabər kart + Borclar proporsiya zolağı; #12 bərabər hündürlük) · #13 hover oxunaqlıq fix-i (filter:brightness) · MƏSRƏF TƏKAMÜLÜ #14→#21: qrupdaxili sıralama → «Ödəniləsilər» üst kartı → ƏSL cədvəl (sticky Əməliyyat, ellipsis) → FLAT siyahı + Kateqoriya sütunu → Ödə/göz/X sırası → scrollbar yuxarıda → status çipi mərkəzdə (sahib öz edit-ləri ilə) → tam FİLTR paneli · #22 filtr yayılması (Gəlir/Sərmayə/Sahə işləri/Reyestr). Ayrıca: fake-data QA raundu (100 borc seed→təmizləndi), «ləğv yalnız auditə düşür?» və «köhnə qeyd kassaya təsir edir?» izahları (kod-əsaslı). SABAH (14.07): ★ ANBARLARARASI TRANSFER scope + icra (Backlog başında), filtr qalıqları (Kassa/Materiallar/Audit), Gəlir/Sərmayə cədvəlləşməsi (bəyənilsə). → [[Backlog]]

## [2026-07-13 · 22] feat | FİLTR YAYILMASI: Gəlir + Sərmayə + Sahə işləri + Reyestr (sahib: «Məsrəfdəki filtri hər yerə tətbiq et»)
(1) GƏLİR: cədvəlüstü filtr paneli — axtarış (məhsul/müştəri/partiya/məbləğ/sənəd№) + Kanal + Ödəniş (nəğd/nisyə/köhnə qeyd — dinamik) + Status (dinamik) + tarix aralığı; filtr xətti raw incomeL-ə tətbiq olunur (sort toxunulmaz); «N / M qeyd» sayğacı. (2) SƏRMAYƏ: axtarış + Status (törəmə chipTxt üzrə: veriləcək/qismən/ödənilib/təsdiqlənmiş/ləğv) + Kateqoriya (dinamik cat) + tarix; index-əsaslı filter (sermayeRows[i]↔sermayeF[i] sıra eyni). (3) SAHƏ İŞLƏRİ: mövcud tarix/kvartal/status filtrlərinə AXTARIŞ inputu əlavə (sənəd№+iş+kvartal+briqada+plan+fakt); fwHasFilter/fwClear/fwFilterCountStr fwQ-nu əhatə edir. (4) REYESTR: aktiv tab cədvəlinin üstündə «bu siyahıda axtar…» — registryRows hüceyrə mətnində contains (return-nöqtəsində filter; taskTab daxil, users tab xaric). Bütün state-lər sessiya-daxili (persist yox). MOBİL rebuild 918 192 bayt. Checklist #63.

## [2026-07-13 · 21] feat | Məsrəf: FİLTR paneli — axtarış + status + kateqoriya + tarix aralığı (sahib istəyi)
Cədvəllərin üstündə filtr kartı: (1) mətn axtarışı — tərəf+sənəd№+təsvir+kateqoriya+məbləğ+tarix string-lərində (case-insensitive contains); (2) status select (veriləcək/qismən/ödənilib/təsdiqlənmiş/ləğv/köhnə qeyd); (3) kateqoriya select (expCats açarlarından dinamik, əlifba); (4) tarix aralığı 2 date input (iso üzrə from/to daxil). Filtr HƏR İKİ karta tətbiq olunur — «Ödəniləsilər (N)» sayı və cəmi FİLTRLƏNMİŞ sətirlərdən; «Bütün məsrəflər» başlıq cəmi ümumi qalır (təsdiqlənmişlər, bilərəkdən). Aktiv filtrdə yaşıl «N nəticə» çipi + «Təmizlə». State: xfQ/xfStatus/xfCat/xfFrom/xfTo (persist YOX — sessiya-daxili, başqa filtrlərlə eyni prinsip). MOBİL rebuild OK. Checklist #62-yə əlavə.

## [2026-07-13 · 20] ui | Məsrəf cədvəli: Status çipi MƏRKƏZDƏ (sahib özü th/td-ləri ortaladı, çipin flex-end div-ini mən center etdim)
Sahib vizual editorla Status+Məbləğ sütunlarını text-align:center etmişdi — həmin edit style atributunu yenidən yazarkən {{ r.strikeStyle }} hole-unu silmişdi → hər iki td-yə hole GERİ əlavə olundu (ləğv sətri yenə üstüxətli), sahibin center seçimi saxlanıldı. Çip div-i justify-content:flex-end→center. MOBİL rebuild OK. DƏRS: birbaşa editor düzəlişləri template hole-larını silə bilər — belə yerlərdə hole-u qaytar, istifadəçi stilini saxla.

## [2026-07-13 · 19] ui | Məsrəf cədvəli: üfüqi scrollbar YUXARIDA (sahib referansına uyğun) — scaleY(-1) fəndi
Wrapper + table hər ikisi transform:scaleY(-1) — görüntü düz qalır, scrollbar cədvəlin ÜSTÜNDƏ görünür (uzun cədvəldə dibə enmədən sürüşdürmək üçün). Sticky Əməliyyat sütununa təsiri yoxdur. MOBİL rebuild OK.

## [2026-07-13 · 18] ui | Məsrəf cədvəli: Əməliyyat sütununda sıra dəyişdi — Ödə · göz · X (sahib: «view/edit/delete ən axırda, Ödə əvvəl»)
Slot sırası: Ödə 58px → göz 26px → X 26px (əvvəl göz birinci idi). Sabit enlər qaldı. MOBİL rebuild OK.

## [2026-07-13 · 17] ui | Məsrəf: kateqoriya kartları LƏĞV — tək FLAT cədvəl + «Kateqoriya» sütunu (sahib: «əla, tam istədiyim kimidir — kateqoriya ayrıca field, list kimi»)
İndi 2 kart: (1) «Ödəniləsilər — borc qalan qeydlər (N)» (köhnə tarix əvvəl, cəm=qalıqlar) və (2) «Bütün məsrəflər» — BÜTÜN qeydlər bir cədvəldə, yeni tarix üstdə, cəm = bütün təsdiqlənmişlərin cəmi. Kateqoriya hər sətirdə AYRICA SÜTUN (130px, ellipsis) — desc-dəki kateqoriya prefiksi silindi (catName). Sütunlar: Tərəf/Sənəd 230 · Tarix 96 · Kateqoriya 130 · Təsvir auto · Status 104 · Məbləğ 110 · Əməliyyat 136 sticky (min-width 900). MOBİL rebuild OK. Checklist #62 yeniləndi.

## [2026-07-13 · 16] ui | Məsrəf siyahısı → ƏSL CƏDVƏL: sütun başlıqları + sticky «Əməliyyat» sütunu + ellipsis təsvir (sahib referans şəkli ilə; «yaxşı olsa hər yerdə tətbiq edərik»)
Hər kateqoriya kartının içi indi table-dir (table-layout:fixed, min-width:820px, overflow-x:auto wrapper): Tərəf/Sənəd 230px · Tarix 96px · Təsvir (auto, ellipsis + title tooltip — uzun yazılar «...») · Status 104px (sağa) · Məbləğ 110px (sağa) · Əməliyyat 136px STICKY right (dar ekranda üfüqi skrolda yerində qalır — referansdakı kimi). JS: sub → dateStr + desc sütunlara bölündü; «Ödəniləsilər» kartında desc-ə kateqoriya prefiksi. Sabit slotlar (göz 26 / Ödə 58 / X 26) cədvəl içində qaldı. Ləğv sətri td-lərdə üstüxətli. Yalnız Məsrəf — bəyənilsə Gəlir/Sərmayə/Kassaya yayılacaq. QEYD: sc-for/sc-if table içində işləyir (mövcud Jurnal/Gəlir cədvəlləri presedenti); col void tag — </col> yazılmır. MOBİL rebuild OK. Checklist #62 yeniləndi.

## [2026-07-13 · 15] feat | Məsrəf: BÜTÜN ödəniləsilər səhifənin ƏN ÜSTÜNDƏ tək kartda (sahib: «borcunu qaytaracağım adamların hamısı yuxarıda — Əmək dibdə qalır»)
#14 qrupdaxili sıralama BƏS ETMƏDİ — kateqoriya sırası (Əmək aşağıda) borcları gözdən salırdı. Həll: canPay sətirlər kateqoriya kartlarından ÇIXARILIR, səhifənin başında «Ödəniləsilər — borc qalan qeydlər (N)» kartında toplanır; sub-a kateqoriya adı prefiks olunur; sıra: köhnə tarix əvvəl; kart cəmi = qalıqların cəmi (remN). Ödənən kimi qeyd öz kateqoriyasına qayıdır. Boşalan kateqoriya kartı gənsız göstərilmir (filter rows.length>0). Kateqoriya cəmləri dəyişmədi. Veriləcəklər zolağı (tərəf-tərəf çiplər) öz yerində qalır — zolaq «kimə nə qədər», kart «hansı qeydlər» cavabıdır. MOBİL rebuild OK. Checklist #62 yeniləndi.

## [2026-07-13 · 14] ui+feat | Məsrəf siyahısı: sağ sütunlar BƏRABƏR (sabit slotlar) + ödəniləsi sətirlər qrupda YUXARI (sahib rəyi — şəkilli)
Sahib: «simmetriyadan söhbət gedə bilməz + ödəniləsi ödənişlər yuxarıda ard-arda». (a) Sətir sağ relsi sabit enli slotlara keçdi: status çipi 96px (sağa yaslı) · məbləğ 110px (var idi) · göz 26px · «Ödə» 58px · X 26px — düymə olmayanda BOŞ YER qalır, sütunlar sətirdən-sətrə oynamir. (b) expenseGroups.rows stabil partition: canPay=true (verəcək qalıqlı) sətirlər qrupun başında ard-arda, daxili tarix sırası pozulmur; qalanlar (ödənilib/ləğv/təsdiqlənmiş) aşağıda. Qrup sırası (kateqoriyalar) DƏYİŞMƏDİ. Yalnız Məsrəf tab-ına aiddir (Gəlir table-layout, Sərmayə bar-layout — toxunulmadı). MOBİL rebuild OK. Checklist #62.

## [2026-07-13 · 13] fix | Hover: yaşıl (aktiv) düymələrdə yazı oxunmurdu — .agri-ghost:hover background→filter
Sahib: «üzəri yaşıl olan bütün buttonların hover zamanı içinin yazısı oxunmur». Səbəb: `.agri-ghost:hover{background:#f1f5f9 !important}` inline yaşıl fonu (aktiv seqment/çip — məs. «Bütün kassalar») açıq boz ilə əvəz edirdi, ağ mətn ağ-boz fonda itirdi. Həll: background əvəzinə `filter:brightness(0.955)` — ağ düymə yüngül bozarır, yaşıl düymə yüngül tündləşir, mətn həmişə oxunur (universal, klass əlavə etmədən). `.agri-btn:hover` (dolu yaşıl → tünd yaşıl) dəyişmədi. Qeyd: transparent-fonlu ghost-larda hover feedbackı zəiflədi — qəbul edilmiş güzəşt. MOBİL rebuild OK.

## [2026-07-13 · 12] ui | Dashboard: Borclar / Gəlir–xərc sırası BƏRABƏR hündürlük (sahib: «2si uzundu, o birələri qısa»)
blocksRow align-items:start→stretch; iki sütun wrapper-i flex-column oldu, borcGrid/ilGrid flex:1 — beş kart (Alacaq · Verəcək · Gəlir · Xərc · Sərmayə) indi eyni hündürlükdədər (sıranın hündürlüyü = Borclar kartı). Məzmun dəyişmədi. MOBİL rebuild OK. Checklist #61 qüvvədə (əlavə: kartlar bərabər hündürlük).

## [2026-07-13 · 11] ui | Dashboard hero v3: çempion kart GERİ ÇƏKİLDİ → 3 simmetrik minimalist kart (sahib: «hoqqa çıxarma — sadə, simmetrik; amma birinci çox sadə idi»)
Orta yol: tünd yaşıl anchor-kart, pul-axını körpüsü, wallet çipi və mənfəət sparkline SİLİNDİ (bridgeSteps/spark* kodu çıxarıldı); hero = 3 BƏRABƏR kart (repeat(3,1fr)): Əldə olan pul + Olacaq pul (yaşıl #f0fdf4 fon + 1.5px #4ade80 border — sahibin #58 seçimi) + Mənfəət—il (ağ kart; mənfidə qırmızı). 30px tnum, sub-lar qaldı («Olacaq» sub-da düstur). Borclar kartlarındakı proporsiya zolağı + dot-lar QALDI (sakit data-ink, şikayət olunmayıb). Klik marşrutları və rəqəm invariantları dəyişmədi. MOBİL rebuild OK. Checklist #61.

## [2026-07-13 · 10] ui | Dashboard «çempion» hero: tünd yaşıl pul-hekayəsi kartı + körpü + mənfəət sparkline (sahib: «bəsit qalır»)
Hero sırası (2 kart, 1.55fr/1fr — moneyRow): (1) TÜND YAŞIL anchor-kart «Əldə olan pul» (42px tnum, radial brend-yaşıl #1c6f3c→#14532d, wallet çipi) + pul-axını KÖRPÜSÜ «+alacaq → −verəcək → =OLACAQ PUL (ağ çip)» — Olacaq düsturu vizual hekayəyə çevrildi; klik → Kassa & Balanslar. (2) «Mənfəət — 2026» kartı REAL aylıq sparkline (mAgg g−x, polygon sahə + zero-line mənfi ay olanda, vector-effect non-scaling); klik → Gəlir. Borclar kartlarına kənar/bağlararası PROPORSİYA ZOLAĞI (6px; kənar rəngli / bağ boz #cbd5e1) + xətt-dotlar. Rəqəm invariantları, marşrutlar, «son 6 ay» pəncərəsi DƏYİŞMƏDİ. heroRow/heroGrid silindi (bridgeSteps/moneyRow/heroDark/profitCard gəldi). MOBİL rebuild 902 797 bayt (src 883 890). Checklist #60.

## [2026-07-13 · 9] feat | Dashboard KPI blokunun REDIZAYNI — iyerarxiya + qruplar (sahib «A» seçdi; web-əsaslı tənqid raundu)
Sahib bütün KPI blokunu işarələyib «düzdürmü?» soruşdu → tənqid: 11+4 bərabər çəkili qutu = anti-pattern («evenly distributing all KPIs … worst decision»), 4–6 əsas KPI qaydası, semantik qruplar yoxdur, «Ümumi xərc» ≡ «İllik məsrəf» DUBLİKAT (41 494 iki kartda!), bağlararası 40 000 qırmızı qışqırırdı. Yeni quruluş:
- **Hero (3 böyük rəqəm, 29px, qutusuz, hairline ayırıcı):** Əldə olan pul · Olacaq pul (sub-da düstur: «əldə + alacaq − verəcək») · Mənfəət—{il} (mənfidə qırmızı). Mobildə hero kartlaşır (pul kartları yaşıl 1.5px #4ade80 — sahibin sevdiyi border qalır).
- **«BORCLAR» bloku (2 kart):** Alacaq (cəm; sətirlər: kənar—müştərilər · o cüml. nisyə X [mavi] / bağlararası [BOZ]) · Verəcək (cəm; kənar—təchizatçı+işçi [qırmızı] / bağlararası [BOZ]). Qırmızı YALNIZ real kənar borca.
- **«GƏLİR–XƏRC · SƏRMAYƏ» bloku (3 kart):** Gəlir · Xərc—illik məsrəf (dublikat SİLİNDİ, tək kart) · Sərmayə (capex; ilCards.push — capexSummary sonra hazır olur).
- **Siqnal zolağı — «management by exception»:** yalnız AKTİV siqnal kart qalır; «yoxdur» + Davamiyyət kompakt boz ÇİPə yığıldı (sigAlarms/sigChips).
Rəqəm invariantları DƏYİŞMƏDİ: Alacaq cəm = kənar+bağ (41 870=26 870+15 000 ✓), Verəcək 41 409=1 409+40 000 ✓, Olacaq düsturu eyni (131 466 ✓). Klik marşrutları qaldı. finRow/sigCards → heroRow/borcCards/ilCards/sigAlarms/sigChips; R-ə heroGrid/blocksRow/borcGrid/ilGrid. MOBİL rebuild 897 411 bayt. Checklist #59 (köhnə #56–58 layout təsvirlərini ƏVƏZ EDİR; pul-həqiqət invariantları qalır).

## [2026-07-13 · 8] ui | Dashboard: yaşıl pul kartlarına dolğun border + capex/məsrəf kartları finRow-a köçdü (sahib rəyi — şəkilli)
Sahib şəkildə işarələdi: (a) «Əldə olan pul» + «Olacaq pul» yaşıl kartlarının borderi dolğun yaşıl olsun — fnC(true): 1px #dcfce7 → 1.5px #4ade80 (ağ kartlar 1px #e2e8f0 QALDI); (b) «Ümumi sərmayə (capex)» + «İllik məsrəf (təkrar)» ayrıca aşağı sıradan ÇIXARILIB «Olacaq pul»un yanına — finRow.push(…) ilə (capexSummary finRow-dan sonra hesablandığı üçün push, array literala girmir); border-left aksentləri (mavi/narıncı) və go marshrutları (Sərmayə/Məsrəf) saxlanıldı. Template-dəki standalone capex qrid bloku silindi (goSermayeTab/goXercTab və capexSermaye/capexMesref expose-ları artıq istifadəsiz — zarərsiz). İndi finGrid 4×: r3 = Alacaq-kənar · Verəcək-bağ · Verəcək-kənar · Əldə olan; r4 = Olacaq · capex · məsrəf. ƏLAVƏ (eyni gün): siqnal zolağı (Gecikmiş borc / Norma altı / Texnika / Davamiyyət) KPI qridindən ayırıldı — altına 1px #e2e8f0 xətt + 18px hava (sahib: «çox iç-içədir, göz qarışır»). MOBİL rebuild 892 879 bayt (src.html 874 227). Checklist #58.

## [2026-07-13 · 7] feat | Dashboard: «Nisyə» kartı «Alacaq — kənar»-a birləşdirildi + BÜTÜN KPI kartları klikləndi (sahib təsdiqi + tənqidi)
Sahib: «müştəri borcu onsuz da nisyə demək deyil?» — web araşdırma TƏSDİQLƏDİ (AR bir rəqəmdir; sənəd-sənəd detal aging hesabatıdır, ayrıca KPI deyil; köhnə bölgü mənbə fərqi idi — balans seed vs nisyə qeydləri — məna fərqi yox). Düzəliş: «Alacaq — kənar» = müştəri balansları + nisyə CƏMİ (sub: «o cümlədən nisyə X»); «Nisyə» KPI kartı ÇIXARILDI (qeyd-qeyd nisyə + gecikmə çipləri Kassa & Balanslarda qalır). «Olacaq pul» düsturu dəyişmədi.
+ Bütün finRow kartlarına go: İdarə paneli→Maliyyə tab marşrutları (gəlir→Gəlir, xərc/Verəcək-kənar/İllik məsrəf→Məsrəf, Mənfəət→Gəlir, Alacaq-lár/Əldə olan/Olacaq→Kassa & Balanslar, Ümumi sərmayə→Sərmayə) + cursor:pointer. DOM-klik testləri: Verəcək—kənar→Məsrəf (Veriləcəklər 1 409 = kart ✓), Əldə olan pul→Kassa & Balanslar ✓, capex→Sərmayə ✓; JS-ERR 0. MOBİL rebuild 893 508 bayt. Checklist #57. QEYD (test dərsi): template text-holes köhnə runtime-da SPAN-a bükülür, kart style-ı DOM-da «cursor: pointer» (boşluqla) serializasiya olunur — DOM-probe el.style.cursor ilə yoxlamalı.

## [2026-07-13 · 6] feat | Dashboard Alacaq/Verəcək kartları BÖLÜNDÜ: bağlararası (öz bizneslər) AYRICA, kənar tərəflər AYRICA (sahib qərarı)
Sahib: «Alacaq/Verəcək öz bizneslərim arasında olmalıdır, mənə borcu olan şirkət və mənim borcum olan işçilər ayrı olmalıdır». Köhnə qarışıq 2 kart («debitor + bağ» / «təchizatçı + bağ») 4-ə bölündü:
«Alacaq — bağlararası» (_iA) · «Alacaq — kənar» (_custRecv; nisyə öz kartında qalır) · «Verəcək — bağlararası» (_iV) · «Verəcək — kənar» (_supp: təchizatçı + işçi/briqada — sahib: işçi borcu hələlik kənarla bir yerdə, «lazım olsa deyəcəm ayırarsan»). Cəm/«Olacaq pul» düsturu DƏYİŞMİR (bölgü yoxlanıldı: 15 000+23 450 = köhnə 38 450). Canlı render ✓, JS-ERR 0. MOBİL rebuild 892 872 bayt. + Fake 100 QA borcu sahib «yığışdır» dedikdən sonra cərrahi silindi (140→40, real data toxunulmadı). Checklist #56.

## [2026-07-13 · 5] feat+fix | Ödəniş modalında QEYD-QEYD borc açıqlaması + əmək tərəflərində «İşçi / briqada» tipi (sahib tapıntıları)
**v4 (eyni gün, sahib: «459.93 borca 460 yazır — çaşdırır»):** qalıq göstərimi QƏPİK-DƏQİQ oldu — breakdown remStr + maaş «Ödə — qalıq»/«QİSMƏN — qalıq» + Vəriləcəklər çipləri/cəmi + «hamısına bax» modalı (sahib eyni gün ikinci dəfə göstərdi) kəsirli məbləği olduğu kimi göstərir (fmt yuvarlaqlaması yalnız tam ədədlərdə); məbləğ inputu ilə üst-üstə düşür. Mobil rebuild 892 190 bayt. + QA görünüş sınağı: sahib istəyi ilə 100 fake «veriləcək» qeydi (qaFake marker, MS-QA-№) MÜVƏQQƏTİ əlavə olundu — B5 zolağı (5 çip + «+99 tərəf — hamısına bax» modalı) yoxlanıldı; sahib «sil» dedi — marker ilə cərrahi silindi (140→40 qeyd, 100 fake; real data toxunulmadı).
**v3 (eyni gün, sahib: «Ödə yox SEÇ yazılsın, bir neçəsini eyni anda seçmək olsun»):** sətirlər ÇOX-SEÇİMLİ oldu — «Seç/Çıxar» toggle (s.paySel), məbləğ seçilmişlərin qalıq CƏMİ ilə avto dolur; saxlamada hər seçilmiş qeydə AYRICA hədəfli ÖD (köhnədən-yeniyə, R-05 yuvarlaqlama), artıq qalsa ümumi FIFO ÖD; tək xarici hədəf (sətir-Ödə / maaş qalığı) = 1 elementli seçim — eyni mühərrik. Canlı sınaq: MS-006+MS-015 seç → məbləğ 175 → save → ÖD-039 (75→MS-006) + ÖD-040 (100→MS-015), Verəcəklər 370→195 · 2 qeyd, toast «2 ödəniş qeydi — hədəfli»; snapshot bayt-dəqiq bərpa (87 492), JS-ERR 0. Mobil rebuild 891 623 bayt.
**v2 (eyni gün, sahib: «ödəyə basanda hansı ödəniləcəklər ÖNƏ ÇIXSIN»):** açıqlama sətirlərinin ÖZ «Ödə» düyməsi var — klik modalı MƏHZ o qeydə bağlayır (recId + qalıq prefill), seçili sətir «SEÇİLİB» çipi ilə; canlı sınaq: «Həmyəlidən gələnlər 370» → MS-006 75 · MS-015 100 · MS-010 95 · MS-026 100, sətir-Ödə → hədəfli 75 prefill. Mobil rebuild 888 052 bayt.
Sahib: «56 nəfərə pul ödəyirəm, sadəcə məbləğ yazıram — proqram nə bilir kimə nə qədər ödədim, nə qaldı? Özləri də təchizatçıdır ki?»
1. **Qeyd-qeyd açıqlama:** «Ödə» modalında tərəfin borcunun AÇIQ QALIQLARI siyahısı — docNo · tarix · təsvir (kateqoriya+note, mənbə Sİ-№ daxil) · qalıq (allokator R-24 ilə eyni; fin qeydləri + nisyə alışları) + izah: ümumi ödəniş FIFO, konkret qeyd üçün sətir-«Ödə». **Dürüstlük sərhədi:** günəmuzd ADSIZdır (sahib qərarı — R-32) → iz ŞƏXS-ŞƏXS yox, QEYD-QEYD (hansı günün/işin haqqından nə qalıb). Şəxs-şəxs izləmə istənilsə — model dəyişikliyidir, sahib qərarı tələb edir.
2. **Tip düzəlişi:** finLedger-də borc tərəfinin tipi qeydin `wkr` bayrağından — avto-haqq/maaş tərəfləri «İşçi / briqada» (əvvəl hamsı «Təchizatçı» idi — yalançı etiket); Veriləcəklər zolağı + AP kartı + balanslarda görünür.
- Test (oxu-yalnız, istifadəçi datasında): «56 nəfər · 2 mənbə — İşçi / briqada 655» → Ödə → modal açıqlaması «MS-007 · 06.07.2026 · Əmək · Avto — Sİ-017 … · 655»; Box Pak «Təchizatçı» qaldı. JS-ERR 0; storage-a yazı YOX. Checklist #55.
- MOBİL: hər iki build rebuild — 886 527 bayt. → [[Backlog]], [[Regression Checklist]]

## [2026-07-13 · 4] feat | QİSMƏN MAAŞ ÖDƏNİŞİ (sahib inline istəyi: «maaşı hissə-hissə verə bilər») + hesablanmış sətirdə qalıq-«Ödə»
Dizayn qərarı: YENİ ledger semantikası YOX — qismən = qeyd TAM məbləğlə «veriləcək» + dərhal HƏDƏFLİ ÖD (R-24 mühərrikinin təkrar istifadəsi); status törəmə «qismən», qalıq mövcud «Ödə» ilə. Məsrəf/maya TAM maaşdır (R-07 pozulmur).
1. **«İndi ödənilən (₼)» inputu** hər «ödənildi» sətrində (default tam; 0 = tam veriləcək; aralıq = qismən; maaşdan çox YAZILMIR — avans R-24 yoludur); canlı amber hint + footer «indi kassadan/borca»; overdraft R-01 indi-ödənilən cəmi ilə; ödəyən yalnız pul çıxanda (R-26 dəqiqləşdi — əvvəl borc qeydinə də yazılırdı).
2. **Sahibin 2-ci tapıntısı eyni gün («300 ödəmişəm, ödəməyə yer qoymayıb»):** hesablanmış sətir (a) statusu TÖRƏMƏ allokatordan göstərir («QİSMƏN — qalıq 300»; köhnə statik «veriləcək» yalançı idi), (b) **«Ödə — qalıq X» düyməsi** hədəfli ödəniş modalını qalıq-prefill ilə açır (maaş modalı bağlanır — modal-stacking tapıntısı eyni raundda fix).
- **Test:** scripted 2026-08 raundu (MS+ÖD cütü · Verəcəklərdə 400 · toast · snapshot bayt-dəqiq bərpa 85 692) + istifadəçi datasında oxu-yalnız yoxlama (300 → prefill). JS-ERR 0. → [[Regression Checklist]] #54.
- **MOBİL:** hər iki build rebuild — 883 145 bayt. → [[Backend Handoff]] Axın 4, [[Backlog]]

## [2026-07-13 · 3] feat+fix | H2 erkən başlanğıc: №15 yığım-fakt göstəriciləri + davamiyyət KPI kartı + №6 ölü-kod təmizliyi (+MOBİL rebuild)
Sahib «başla» dedi — H2-nin aqronomdan asılı olmayan hissəsi icra olundu. `agri FMS.dc.html` (11 nöqtəvi edit):
1. **№15 (qərar A):** Əkmələr səhifəsinin «2026 məhsul» zənciri PROQNOZ-KOPYALAMA idi (demo seasons.actual) — indi `_pHarv` (tamamlanmış «kq» qeydlərinin sort bölgüsü, sezon başlanğıcından — _kvHarv süzgəci): KPI «2026 yığım — fakt» (canlı 6.4 t) + «Orta verimlilik — fakt» (0.49 t/ha), kvartal/sort qrup başlıqları kq faktı (faktsızda «—»), əkmə sətri fakt kq + kq/ha / «hələ yığım yoxdur». Mövsüm tarixçəsi QALDI — gözlənti yalnız orada, açıq «gözlənilir» etiketi ilə (dürüstlük prinsipi). Ölü delta-çip + harvestBar proqnoz kodu silindi (Y2 prinsipi).
2. **Davamiyyət KPI kartı (qərar B):** Dashboard sigCards-a 4-cü kart «Davamiyyət — cari ay» — canlıda «152 işçi-gün · günəmuzd 150 · aylıq 2» (tabellə eyni mənbə/süzgəc — R-32; info-stil, amber deyil); klik → Sahə işləri → Davamiyyət tabeli (davAy = cari ay); boş ayda boz «bu ay hələ qeyd yoxdur».
3. **№6:** users/goller çatılmaz toast yolları silindi (düymə o tablarda qəsdən gizlidir — isCreateView; DOM-probe sübutu: btn=YOX hər iki tabda); products yolu qalır.
- **Test (DOM-kliklərlə, storage-a yazı YOX):** login → dashboard → kart kliki → tabel · Əkmələr KPI/qruplar · users/goller probe — hamısı PASS, JS-ERR 0. → [[Regression Checklist]] #52–53 + run log.
- **MOBİL TAM REBUILD:** resept (ASCII temp copy → template+logic çıxarımı → __tplRaw JS-string) hər iki buildə — 877 186 bayt; mobil DOM-test: login + kart + Reyestr cədvəli dolu, JS-ERR 0.
- Qalan H2: doza modeli — aqronom cavabları gözlənir (sual sənədi hazır). → [[Backlog]], [[Aylıq plan 2026-07]]

## [2026-07-13 · 2] plan | H2 qərar raundu (qismən) + aqronom sual sənədi yenidən quruldu
İstifadəçi tənqidi haqlı çıxdı: ilkin sual paketindəki 3 sualın çoxu aqronom sahəsi deyildi — bölgü yenidən quruldu (araşdırma ilə: proqnoz-qiymətləndirmə nümunə-ağac sayımı + tarixi fakt praktikasıdır → aqronom sualı; dashboard/logistika → idarəetmə qərarı). `hesabat/Aqronom üçün suallar - 2026-07-13.md` YALNIZ 3 aqronom sualı ilə yenidən yazıldı (doza həddi ±% · işçi məhlul yeri + çən vərdişi · proqnoz praktikası a/b/c).
- **Qərarlar (13.07):** №15 boş-fakt = **A** (bar boş + «hələ yığım yoxdur», proqnoz göstərilmir) · Dashboard davamiyyət KPI kartı = **B — BƏLİ** (kompakt «cari ay: N işçi-gün · günəmuzd · aylıq» kartı, klik tabelə) — H2 çıxışına əlavə olundu.
- **Gözlənilir:** anbarlararası köçürmə (bağ sahibi) + aqronomun 3 cavabı — gələn kimi [[Decisions]]-a yazılacaq. → [[Decisions]], [[Backlog]], [[Aylıq plan 2026-07]]

## [2026-07-13] docs | G5 Handoff paketi İCRA OLUNDU (iPhone yoxdur → G3 gözləmədə, G5 önə çəkildi — sahib təsdiqi)
Sahib «iPhone yoxdur, təklifini edək» dedi — H1-in G5 sənəd işi kod işindən asılı olmadan bağlandı. [[Backend Handoff]] v2+ (updated 2026-07-13):
1. **§1a genişlənməsi:** «Preparat sahələri» cədvəli (phi_gün · aktiv_maddə · doza_norma · **doza_vahid enum** ml/100L|q/100L|l/ha|kq/ha · **rei_saat**) + «Dərmanlama qeydi əlavələri» (işçi_məhlul_L — çevrilmə açarı · tank_sayı · doza_kənarlaşma_səbəbi) + Reyestr cədvəlinə **Sort sətri** (userRegSorts + base-edit kilidi + `_varOff` körpüsü, «ID-əsaslı backend-də körpü LAZIMSIZ» qeydi) + İşçi kateqoriyasına **rateF** + Material kataloquna **minQ** + Əkməyə **lifespanYears/lifespanCustom**.
2. **Qayda nömrələnməsi:** **R-31** min-qalıq (törəmə siqnal, blok yox) · **R-32** davamiyyət (günəmuzd adsız + cins-qiymət avto + attendees hesabat qatı; F-5 gender-yazma daxil) · **R-33** silinmə-surət + orfan açar təmizliyi (soft-delete üstün; sahib f-qərarı).
3. **F-fix qayda-mətnləri:** F-6 → R-26 (transferdə hər iki istiqamətdə şəxslər) · F-7 → R-13 (Sərmayə ləğv pariteti — üstüxətli, cəmə girmir) · F-8 → R-25 (sort aktiv-bayrağı base daxil). F-9/F-10 prototip UI/build fix-ləridir — server qaydası ÇIXMIR (qəsdən).
4. **R-30 sərt-rejim konfiq speci:** `phi_mode: warn(default)|block`; scope kanal(ixrac)>bağ>global; block → 423 LOCKED override-sız; REI → yeni plana amber; doza kənarlaşması R-30-dan AYRI — həmişə amber + MƏCBURİ SƏBƏB (sahib 2026-07-10).
5. **§7 sinxronu:** başlıq G2 48/48; R-31/R-32/R-33 + F-6/7/8 sətirləri (#43/#44/#49/#50); §8 PHI bəndi [x].
- **Backlog №6 QƏRARI:** users/goller «Yeni qeyd» düymələri qəsdən gizli qalır; çatılmaz toast kodu ölü koddur → H2 kod sessiyasında silinəcək (2 sətir üçün ayrıca mobil rebuild açılmır).
- **KOD DƏYİŞMƏYİB** — reqressiya/mobil rebuild tələb olunmur. Qalan H1: G3 (iPhone gözlənir) → G4 → G6 (həftə yekunu 16.07-dək: reqressiya-lite + H2 gün-gün detallanması).

## [2026-07-10 · gecə +] plan | Roadmap F3 boşluğu plana salındı: №15 → H2, №16 → H3
Auditlə üzə çıxan 2 planlaşdırılmamış Faza 3 bəndi (sahib «yaz» təsdiqi): **№15 yığım faizi real
faktlardan** (proqnoz-kopyalama saxta göstəricidir — demo etibarı; H2-də doza ilə yanaşı) və **№16 iş
norması kataloqu** (H3; sığışmasa Handoff-a «backend-sonrası» — səssiz unudulma qadağandır).
[[Backlog]] №4–5 + [[Aylıq plan 2026-07]] H2/H3 yeniləndi; H2-nin doza qərar nöqtəsi «cavablandı» kimi işarələndi.

## [2026-07-10 · 5-ci sessiya] feat+fix | Sortlar paketi (seed + base-edit + F-9 add-düymə bugu) · F-4 nişanı · silinmə surəti · F-10 MOBİL kritik template fix-i
Sahib sual raundunun (a–f) cavabları ilə icra — «sabahın (11.07) planı»nın 1/2/5 bəndləri bir gün tez bağlandı. Hamısı scripted DOM-testlə; storage bayt-dəqiq bərpa (85 092), QA izi 0 (aralıq test toggle-larının 4 audit sətri content-yoxlama ilə cərrahi silindi).
1. **Sortlar seed:** kataloqda olub cədvəldə OLMAYAN 7 base sort reyestr cədvəlinə əlavə olundu (Rozblov · Cresthaven · Redhaven · Elegant Lady · Konfrans · Williams · Gülöyşə) — 12 base sıra, hamısı switch-lə idarə olunur. Yetişmə/saxlama ümumi bağçılıq biliyi ilə; naməlumda dürüst «—».
2. **F-9 (sahib tapıntısı TƏSDİQLƏNDİ):** «+ Yeni qeyd» düyməsi Sortlar tabında GİZLİ idi — `isCreateView`-un köhnə istisna siyahısı (`['varieties','goller','config','users']`) T5-dən sonra yenilənməmişdi; T5-in scripted testi `openCreate`-i birbaşa çağırdığı üçün bugu görməmişdi (**dərs:** handler testi UI-yolu (düymənin görünməsini) əvəz etmir). `'varieties'` siyahıdan çıxarıldı — düymə + «Yeni sort» modalı (4 sahə) işləyir.
3. **Base sort EDİT — ad kilidli:** hər base sırada qələm → modalda yalnız yetişmə/saxlama + lock-banner («ad və məhsul dəyişmir — rəng, çip və tarixçə ada bağlıdır»); override `userRegSortEdits[ad]`-a yazılır (K1 validatoru + persist), boş VƏ YA baza ilə eyni dəyər saxlanmır (açar yığılmasın); cədvəl override-ı göstərir. User sortlarında tam edit+sil qalır; base silinmir (B7).
4. **Dimmə kosmetiği bağlandı:** söndürülən sort sətri (base+user) opacity .5 ilə solur (#46-nın «qalan xırda»sı).
5. **F-4 nişanı (sahib «hər şey aydın olsun»):** «sahədə» material sətrində `rowRange[1] > kv.rows` → amber «silinmiş cərgəyə istinad» çipi + tooltip (tarix qorunur — kağız-dəftər; düzgün yol: ağac→itki qeydi, material→anbara qaytar/yararsız). Yalnız rowRange möhürlü qeydlər yoxlanır. Canlı sübut: inject-material ssenarisi (cərgə 998–999) → çip göründü → təmizləndi.
6. **Silinmə surəti + orfan açar (f cavabı + MDM araşdırması):** reyestr silinməsi auditə SAHƏ-SAHƏ SURƏTLƏ düşür — bütün 9 tabda («sort: X · surət — Alma · yetişmə … · saxlama …», «müştəri: X · surət — tel …» və s.); silinən qeydin `userRegOff` açarı silinmə anında təmizlənir (G2 orfan müşahidəsi bağlandı; köhnə orfanlara retro-sweep QƏSDƏN edilmədi — görünən təsiri yox).
7. **F-10 — MOBİL KRİTİK FIX:** mobil skelet template-i `<template>`+`innerHTML`-dən keçirirdi — brauzer parseri `<tbody>` içindəki `<sc-for>`-u foster-parenting ilə cədvəldən kənara atırdı → **Reyestr cədvəli mobil buildlərdə BOŞ render olunurdu** (indiyədək mobildə yalnız login/sahə axını yoxlanıldığından görünməmişdi). Yeni bootstrap: template JS-string kimi (`window.__tplRaw`; `</`→`<\/`, `<!--`→`<\!--` escape) — HTML parserindən ümumiyyətlə keçmir. Ara-variant (fetch location.href) İŞLƏMİR — serving qatı sənədi bükür. Hər iki build TAM rebuild (875 321 bayt); mobil DOM-test: 12 sıra + «Yeni qeyd» + 12 qələm, dc-runtime warn-ları da yox oldu.
- **Scripted sübutlar:** base-edit «2-4» cədvələ düşdü → boşaldılınca açar silindi · Rozblov off→dimmə+`_sortsOf` süzdü→on · «QA Silmə Testi» yarat→söndür→sil: audit0 = «silindi | sort: … · surət — …», offClean ✓ · Checklist #49–51 əlavə olundu.
- **Sahib cavabları (a–f):** (a) F-2 dəymə-izlə · (b) F-4 nişan + araşdırma · (c) H2 doza = xəbərdarlıq + MƏCBURİ SƏBƏB (blok yox) · (d) iPhone «olan kimi xəbər edəcəm» · (e) seed + add/edit OK · (f) silinmə izi loglarda qalmalıdır. → [[Decisions]]
- **Araşdırma xülasəsi:** (b) real praktikada tarixçə silinmir — ağac çıxarılması ayrıca hadisədir (itki/utilizasiya), blok-səviyyə izlənilənlik ixrac/audit tələbidir; (f) MDM praktikası = soft-delete üstün, silinmədə tam surət auditə. → [[Registry]], [[Materials and Stock Module]]

## [2026-07-10 · 4-cü sessiya] fix×3 | F-6/F-7/F-8 — G2 tapıntıları sahib təsdiqi ilə bağlandı
Sahib hər üç tapıntını «düzəlt» dedi. `agri FMS.dc.html` + hər iki mobil build (nöqtəvi, 8 edit):
1. **F-6:** `ksTapsNeed` — transferdə HƏR İKİ istiqamətdə tapşıran+ödəyən məcburi (əvvəl «pul gətir» şəxssiz keçirdi — R-26 ruhu bərpa olundu).
2. **F-7:** `sermayeL` artıq `finList()` + cancelled alışları saxlayır → ləğv sətri üstüxətli + «ləğv» çipi + səbəb note-da; cəm/bar ləğvləri saymayır; canCancel/canPay sönür (Məsrəf paritetı).
3. **F-8 (v2 ilə):** Sortlar tabında BÜTÜN sıralarda B7 switch (`_swCell`) + «Status» sütunu. v1 yalnız user sortlarına qoymuşdu — sahib dərhal tapıntı verdi («switch harda?» — reyestrdə hələ yalnız base sıralar var). v2: base sortlar da söndürülür; **ad-körpüsü** `_varOff` — reyestr TAM ad («Golden Delicious») ↔ kataloq QISA ad («Golden»; dəqiq ad VƏ YA «qısa ad + boşluq» prefiksi). Scripted V4: off→«Golden» seçimlərdən çıxdı, on→qayıtdı, bərpa bayt-dəqiq. Qalan xırda: söndürülən sətirdə opacity-dimmə yoxdur (switch boz — kifayət sayıldı). QEYD: kataloqda olub reyestr cədvəlində OLMAYAN base sortlar (Rozblov, Konfrans, Cresthaven…) hələ söndürülə bilmir — reyestr seed-i natamamdır, ayrıca data işi.
- **Scripted təsdiq:** MF6 {needIn:true, blockedNoTaps:true, needOut:true} · MF7 {SR-003 stillVisible+strike+chip:ləğv, canCancel:false, total dəyişmədi} · MF8 {user sortunda switch, base-də yox, off→süzüldü} · bərpa bayt-dəqiq (84 809; fin 39, QA izi 0). JS-ERR 0 (bir `remStr` template warn-ı da elə oradaca söndürüldü).
- Checklist #8/#37/#46 mətnləri düzəliş qeydləri ilə yeniləndi (növbəti run yalançı uyğunsuzluq verməsin).
- Harness qeydi: «No preview pane» xətası verən multi_screenshot addımı da İCRA OLUNA bilər (MF6 sübutu) — v5 dərsi-3-ün ekran-kanal analoqu.

## [2026-07-10 · 3-cü sessiya] qa | G2: TAM reqressiya v3 icrası — 48/48 PASS, app bugu 0, JS-ERR 0, snapshot bayt-dəqiq bərpa
Sahib «G2» əmri (plan 11.07 idi — bir gün tez, 07-10 paketi tam run-u vacibləşdirmişdi). Scripted harness istifadəçi preview-da, fiber→logic instans + state-driven axın, real save handler-ləri ilə; snapshot `__qa_snap_g2`-də.
- **Nəticə: #1–48 HAMISI PASS.** Yeni #45–48 bəndləri (Reyestr CRUD dərinliyi · sort reyestri→seçimlər · Kassa cashbook · məhsuldar ömür) ilk tam reqressiyadan keçdi; #23 K1 zədəli-açar ssenarisi reload ilə sübut olundu (zədəlilər atıldı, 62 sağlam qeyd yaşadı).
- **⚠ Sahibə 3 sual (F-namizədləri):** F-6 — transferdə (dirIn) tapşıran/ödəyən tələb olunmur (Checklist #8 mətni ilə uyğunsuz); F-7 — Sərmayə-tip alış ləğvdə siyahıdan tam itir (üstüxətli sətir yalnız Məsrəfdə); F-8 — user sortunda deaktiv switch UI-da yoxdur (mexanizm hazır, yol çatmır). + orfan `userRegOff` açarı xırdalığı. Backlog-a yazılmadı — sahib qərarı gözlənir.
- **Harness v5 dərsləri** (Checklist-ə yazıldı): commit-async oxunuş → yield; fon tabda setTimeout throttle → MessageChannel; timeout=çox vaxt icra olunub → idempotentlik yoxlaması; körpü itəndə öz-iframe+console kanalı.
- Run ortasında istifadəçi preview-u bağlandı (K1 reload mərhələsində) — bərpa öz iframe-dən aparıldı, sonda istifadəçi tabı təmiz storage-dan yenidən açıldı; **istifadəçi datası bayt-dəqiq (84 809) bərpa olundu, QA izi 0.**

## [2026-07-10 · 2-ci sessiya] feat×6 | SAHİB TASK PAKETİ: Reyestr CRUD dərinliyi + Kassa cashbook redizaynı + məhsuldar ömür + tabel iş sayı
Sahib 6 task verdi (plan→icra→hər taskdan sonra scripted test, təsdiqsiz). Hamısı `agri FMS.dc.html`-də:
1. **T1 Əkmələr:** web araşdırma (block-record praktikası) → detal qridi block-record sırasına düzüldü (Sort·Kvartal·Əkim·Yaş·Ağac·Sahə·Cərgələr), rowMapNote qısaldıldı; **«Məhsuldar ömür (il)» sahəsi formada** (boşsa məhsul standartı — ekmeLifeDef; qeyddə `lifespanYears`+`lifespanCustom`; barda «8/25 il · standart Alma» şəffaflığı; editdə doldurulur). Data itkisi YOX — yalnız təqdimat + yeni opsional sahə. Test 7/7 PASS.
2. **T2 Davamiyyət:** aylıq işçi sətrində gün sayı yanında **qeyd (iş) sayı** — «1 gün · 3 iş» (eyni gündə 50 iş ≠ 5 iş, sahib istəyi). `_davStaffWorks` sayğacı.
3. **T3 Kassa & Balanslar REDİZAYN (cashbook praktikası):** (a) **YENİ «Kassa hərəkətləri» jurnalı** — bütün pul giriş-çıxışları xronoloji (satış+, ödənilmiş məsrəf/sərmayə−, köçürmə ±, mədaxil/məxaric, borc ödənişləri ±, nağd anbar alışı−) — şərtlər finLedger.kassa ilə BİRƏBİR (drift yox), kassa filtri çipləri, son 25 + «daha çox» qeydi; (b) qarışıq «Balanslar» cədvəli **Alacaqlar (bizə borcludurlar — nisyə daxil, tərəf-cəm) / Verəcəklər (biz borcluyuq)** kartlarına bölündü, hərəsində cəm + «Ödəniş al/Ödə»; (c) «Borc yaşı» böyük kartı Alacaqlar başlığında kompakt çiplərə çevrildi; (d) Nisyə kartı qalır («qeyd-qeyd; cəmi Alacaqlarda» izahı ilə). Canlı: jurnal 25 sətir, AR 23 460 ₼ / AP 1 115 ₼, kartlar tutarlı.
4. **T4 Reyestr tabları:** üfüqi scroll pill-ləri (çirkin scrollbar) → **flex-wrap** — hamısı görünür.
5. **T5 Sortlar:** `userRegSorts` reyestri (K1+persist inteqrasiyalı) — «+ Yeni qeyd» sort modalı (ad·məhsul·yetişmə·saxlama), dublikat qoruması; **`_sortsOf()`** — user sortları əkmə formasının bütün sort seçimlərinə düşür (deaktivlər süzülür); cədvəldə user sortuna edit/sil.
6. **T6 Reyestr dərin audit:** (a) **EDİT hər user əlavəsində** — catAdd modalı edit rejimi (`ca.editKey`), 9 kind (müştəri/təchizatçı/material/günəmuzd/işçi/kateqoriya/vahid/sort/task); ad dəyişəndə userRegOff açarı köçür; «köhnə qeydlər tarixi adla qalır» izah banneri; (b) **silmə TƏSDİQ modalı** (regDelAsk — tab möhürlənir; «deaktiv et» məsləhəti); (c) Əməliyyatlar tabındakı inline «yeni əməliyyat» zolağı SİLİNDİ (headerlə dublikat idi) — task əlavəsi/editi vahid modalda; (d) **Vahidlər «yeni qeyd» bugu bağlandı** (unit kind); (e) müştəri/təchizatçı telefonu cədvəldə görünür (itirdi); (f) products/users/goller tablarında düymə dürüst toast verir (sükut əvəzinə).
- **Scripted testlər:** Reyestr paketi 18/18 PASS · T1 7/7 · T3 K1-K5 · SMOKE bütün 11 view + 5 maliyyə + 12 reyestr tabı render err=0 · storage hər raundda bayt-dəqiq bərpa.
- **MOBİL TAM REBUILD** (resept: ASCII temp copy → template+logic çıxarımı → hər iki skeletə) — 846 938 bayt, login təmiz.
- Qeyd: test mühitində preview screenshot kanalı qeyri-stabil idi (kod icra olunur, capture itir) — nəticələr console/overlay ilə təsdiqlənib.

## [2026-07-10] qa+fix | G1: scripted mini-test #44 (13/14) → F-5 tapıntısı+düzəlişi (gender qeydə yazılmırdı) + Field Work/Decisions sinxronu
- **Scripted mini-test #44 (H1-G1 planı):** fiber→logic instans + state-driven axın, snapshot-restore ilə.
  Nəticə 13/14 PASS: (a) kataloq kişi25/qadın18 · sətrə bağlanma · Qadın→18 avto · Kişi→25 avto · əl
  düzəlişi qalır — hamısı PASS; (b) aylıq işçi → plan → Tamamla çipləri (n=3) → attendees yazıldı → tabel
  3 kartı render — PASS. Tək «FAIL» harness səhvi idi (crew «Ad N nəfər» formatındadır — assert dəqiq ad
  gözləyirdi; 07-09 dərsi təkrarı). JS-ERR 0; storage bayt-dəqiq bərpa (restore täsdiqi PASS).
- **F-5 TAPINTISI (testin gətirdiyi real bug):** `opSave` qeydə `workers[].gender`-i YAZMIRDI — cins
  formada qiyməti düzəldirdi, amma izi qeyddə itirdi → tabelin günəmuzd kateqoriya-cins kartı HƏMİŞƏ
  «cins seçilməyib» qrupuna düşürdü (07-09 funksiyasının yarısı faktiki ölü idi), detal cins-suffiksi də
  yeni qeydlərdə itirdi. **Düzəliş:** workersArr map-inə `gender:(w.gender||undefined)` (1 sətir + şərh).
  Təkrar test (reload sonrası, hot-reload köhnə instansı əvəz etdiyi üçün): Qadın→18 · qeyddə gender ·
  tamamlandı · tabel «4 adam-gün / Qadın / 72 ₼» — 5/5 PASS, JS-ERR 0, restore bayt-dəqiq. Köhnə qeydlər
  toxunulmaz («cins seçilməyib» qrupunda — kağız-dəftər). MOBİL: F-5 hər iki build-ə nöqtəvi tətbiq olundu
  (yeganə koddəyişiklik olduğu üçün tam rebuild-ə ehtiyac yox idi; src.html köhnə artefakt — toxunulmadı).
- **Wiki sinxronu (07-09-un qalığı bağlandı):** [[Field Work]] — crew-lines cins→qiymət avto (A1 cümləsi
  əvəzləndi) + Tamamla attendees bəndi + «Attendance sheet» bölməsi (3 kart + ay filtri + F-5 qeydi);
  [[Decisions]] — 07-07 «avto təsir yox» bəndinə ⚠ işarəsi + yeni «2026-07-09 davamiyyət tabeli» bloku
  (cins-qiymət ƏVƏZ EDİR · günəmuzd adsız · aylıqlar adbaad · ödəniş cəm · hesabat dəsti).
- Müşahidə: istifadəçinin ÖZ qeydlərində bu ay artıq canlı attendees var (Bəxtiyar V. / Elnur M. 1 gün)
  — funksiya real istifadədədir; F-2 üçün istifadə müşahidəsi davam edir.

## [2026-07-09] feat | DAVAMİYYƏT TABELİ (Faza 3 №14) — sahib dizaynı ilə TAM icra
Sual raundu qərarları: günəmuzd ADSIZdir (kateqoriya+CİNS+say; **qiymət cinsə görə** — A1-dəki «qiymətə avto
təsir yox» QƏRARI DƏYİŞDİ, qeyd kodda); aylıqlar ADBAAD (tabel nöqtəsi = AXŞAM TAMAMLADA); ödəniş CƏM qalır
(hesabat qatıdır, R-24-ə toxunmur); say-yol qalır. İcra (`agri FMS.dc.html`):
1. Kataloq: işçi kateqoriyasında **kişi/qadın günlüyü** (`rate`/`rateF`, user qeydlərində; Reyestr etiketində).
2. Briqada sətri: cins seçiləndə qiymət AVTO həmin cinsin kataloq qiymətinə (əl düzəlişi qalır).
3. Tamamlada «İştirak edən aylıq işçilər» çipləri → qeydə `attendees:[adlar]` (obs daxil; reset closeConfirm/_reset/detailConfirm-də).
4. Sahə işlərində «Jurnal | Davamiyyət tabeli» seqmenti: ay seçimi + 3 kart — aylıqlar adbaad (gün sayı; klik →
   iştirak qeydləri modalı → qeyd detalına keçid), günəmuzd kateqoriya-cins (adam-gün + qazanılan ₼),
   günlük tabel (gün-gün aylıqlar + günəmuzd cəmi). Body-lock modala bağlı. Mənbə: tamamlanmış/yarımçıq qeydlər, farmMatch.
QALAN SİNXRON: [[Field Work]] və [[Decisions]] səhifələrinə bu blok köçürülməlidir (növbəti sessiya); Checklist #44 əlavə olundu; mobil rebuild edildi.

## [2026-07-09] qa+feat | Mini-reqressiya 10/10 + Paket 2: min-qalıq xəbərdarlığı & anbar ₼ dəyəri
- **Mini-reqressiya (günün 2-ci run-u; alerts+Task1+F-3 renderVals-a toxunduğu üçün):** 10/10 PASS, JS-ERR 0 —
  #41 alerts (10 siqnal; istifadəçinin öz Fuji satışından CANLI deficit siqnalı daxil), #42 stok kartı, gəlir nağd,
  overdraft blok, veriləcək, alış, plan→Tamamla (delta −2) və **F-3 sübutu**: audit sətrində «sərf: Test derman 2 litr»
  (undefined yox). Snapshot-restore ilə; istifadəçi qeydləri toxunulmaz.
- **Min-qalıq xəbərdarlığı (ROL 2 çatışmayanı bağlandı):** material kataloqu modalında opsional **«Minimum anbar
  qalığı»** sahəsi (`minQ`, PHI pattern-i ilə userRegMats-da; Reyestr etiketində «min qalıq N»); BAĞ-BAĞ yoxlama
  (yalnız partiya sətri OLAN bağda — yalançı siqnal olmasın), qalıq = Σ(qty+matDeltas) «anbarda»; hədd altı →
  Xəbərdarlıqlarda amber «alış planla» siqnalı; yeni **«Anbar» kateqoriya çipi**. Canlı test: minQ 50 → «qalıq 38 < min 50»
  siqnalı + çip sayı; minQ silinəndə siqnal söndü.
- **Anbar ₼ dəyəri (v1 audit açığı bağlandı):** Materiallar səhifəsi başında zolaq — «Anbar dəyəri: X ₼ · N qiymətli
  partiya (· M qiymətsiz cəmə girmir — Toplu qiymət)»; yalnız «anbarda» vəziyyəti, partiya qiyməti ilə (R-08 ruhu),
  aktiv bağ scope. Canlı: Quba 2 514 035 ₼ · 7 partiya.
- Mobil build CƏMİ DƏYİŞİKLİKLƏRLƏ yenidən yığıldı (aşağıdakı qeyddən sonra 2-ci dəfə).

## [2026-07-09] fix+build | F-3 (audit «sərf: undefined») + mobil Safari-safe build CARİ KODDAN yenidən yığıldı
- **F-3 (sahib «davam» dedi):** iş-tamamlama audit sətrində material adı artıq mənbə partiyadan gəlir
  (srcId→name/unit; ad yoxdursa «material») — «sərf: undefined 8» sinfi bağlandı. Köhnə audit sətirləri
  toxunulmaz (kağız-dəftər). Backlog F-3 ☑.
- **Mobil rebuild:** `mobil/agri-mobil.html` + `agri-mobil-safari-src.html` cari `agri FMS.dc.html`-dən
  yenidən quruldu (template `<template id="__tpl">` daşıyıcısında — S-1 Safari select həlli saxlanıb):
  Xəbərdarlıqlar tabı + Task 1 qalıq + F-3 daxil. Canlı test (iframe): 10 siqnal (o cümlədən YENİ «Fuji —
  satış yığımı üstələyir −200 kq» — istifadəçinin öz canlı satış qeydindən!), stok kartı 3 sətir, JS-ERR 0.
  iPhone təsdiqi istifadəçidə qalır (Backlog №3 ◐).
- **Wiki dərin sinxron (№4 ☑):** [[Cost Price]] (Maya alt-tabı zənciri + «canlı bölgü» köhnəlmiş cümləsi
  düzəldildi), [[Income]] (Task 1 + qeyd-görünmə), [[Registry]] (PHI + B7 switch + F-1), [[Plan B - detallı icra planı]]
   status drifti (W-sinfi) düzəldildi.

## [2026-07-09] feat | Task 1 — məhsul qalığı (TÖRƏMƏ, sahib təsdiqli): forma sətri + Gəlir kartı + Xəbərdarlıq siqnalı
Sahib 4 suala cavab verdi: sezon-əsaslı (maya ilə eyni, seasonStartOf) · «Digər məhsul» HİSABA GİRMİR ·
qalıq-mənfi Xəbərdarlıqlar tabına düşsün · cədvəl yeri məndən (üstdə kompakt kart). `agri FMS.dc.html`:
- **Hesab (stok modeli YOX):** `_stk[bağ|sort] = Σ _kvHarv.bySort (R-09, sezon) − Σ sezon satışları`
  (product→sort: «sort + boşluq» prefiksi, ən uzun ad öncə — sort universumu əkmələrdən; retro daxil, ləğvli xaric).
- **Satış forması:** sort seçiləndə canlı «Bu sezon: yığılıb X · satılıb Y · qalıq Z kq»; yazılan miqdar qalıqdan çoxdursa
  amber izah («qeydə mane olmur») — BLOK YOX; «Digər məhsul»da görünmür.
- **Gəlir səhifəsi:** «Məhsul qalığı — bu sezon» kartı (satış siyahısından əvvəl): bağ+sort sətirləri, qalıq yaşıl/qırmızı,
  mənfidə izah sətri; boş hal dürüst.
- **Xəbərdarlıqlar:** qalıq<0 → amber «satış yığımı üstələyir» siqnalı (Maliyyə kateqoriyası, klik → Gəlir).
- Canlı test: qalıq Fuji 3600 / Golden 1300 / Rozblov 1500 kq (satılıb 0 — sezon satış qeydi yoxdur); formada Fuji
  seçimi → sətir göründü; 99999 kq → amber «96399 kq ÇOXDUR»; deficit yox → siqnal yox — hamısı PASS, JS-ERR 0.
- Handoff §5 «MVP yolu» artıq İCRA OLUNDU statusundadır; [[Income]] konsepti bu kartla yenilənməlidir (dərin sinxron növbədə).

## [2026-07-09] qa | Checklist v3 + TAM scripted reqressiya — 42/42 PASS (app bugu 0, JS-ERR 0)
Backlog 07-09 №1 icra olundu. [[Regression Checklist]] v3-ə qaldırıldı: +12 yoxlama (#29–#40) — Maya alt-tabı
zənciri (panel/izahat/filtr/vahid modal/klik-filtr/ORTA-MAYA-yalnız-sortda/kateqoriya-bar), PHI R-30 amber
(E2E: kataloq-phi → alış → sərf → yığımda xəbərdarlıq, blok yox), qeyd-görünmə (4 yer), O1 avans-minDate,
S-2 inputmode, R-04 retro, R-11 fan-out, R-13 alış ləğvi + partiya kilidi, R-18 «Davam et», R-19 impact-gate
(clip-gate + məhsul-blok + apply-noop — 5/5; yalnız apply-həllərinin tətbiqi əl testində), R-22 mənfi-kəsmə;
F-1 #20-yə hopdu.
**Əlavə (günərzi):** R-19 apply-həlləri sahiblə canlı yoxlandı — 4-cü kvartal (Alma/Golden) 4→3 cərgə: əkmə [1,4]→[1,3] kəsildi (canlı ağac 580→435, itki yazılmadı — düzgün semantika), materiallar toxunulmadı (dizayn; «cərgə 1–4» istinadlı tarixi qeydlər qalır — gələcək «kənar istinad» nişanı namizəd), 2 audit sətri düzgün. Sonra data cərrahi bərpa olundu (history-dəki dəqiq köhnə qruplar; test audit izləri silindi; yalnız 153-qrupun tpr-i avto-191 təxminidir — ağac sayına təsirsiz). AÇIQ TAPINTI F-3: köhnə Sİ-033 audit mətnində «sərf: undefined 8» — material adı audit sətrinə düşməyib (kosmetik, hesaba təsirsiz) — sahib qərarı gözləyir.
İcra: iframe-də logic-instance harness (snapshot-restore) — **37/37 + R-19 raundu 5/5 = 42/42 PASS**. İlk cəhd FAIL-larının hamısı harness
səhvi idi (stale-closure / opForm:null zəhərlənməsi / boş sort-seed) — Checklist «Harness dərsləri» bölməsinə yazıldı.
Storage bərpası bayt-dəqiq (79 135); istifadəçi datası (o cümlədən «Test derman», «Test» bağı) toxunulmaz.
Həmçinin [[Backend Handoff]] yeniləndi: §5 «məhsul stoku — gələcək model» eskizi + Maya-izahat CSV sütun spec-i,
§7 cədvəli v3 nəticələri ilə (R-04/R-11/R-13/R-18/R-22/R-30 ✓).

## [2026-07-09] feat | «Xəbərdarlıqlar» tabı (sahib istəyi) — bütün aktiv siqnallar bir yerdə + 🔔 zəng CANLI oldu
Sahib istədi: «bütün xəbərdarlıqlar bir tabda çıxsın». `agri FMS.dc.html`:
- **Yeni nav bölməsi «Xəbərdarlıqlar»** (nav 10→11; Reyestrlə Audit arasında; Operator/Aqronom GÖRMÜR) —
  8 siqnal növü bir siyahıda: gecikmiş verəcək/alacaq (R-28, qırmızı) · norma-altı işlər (R-27) · tarixi keçmiş
  «gözləyir» planlar · aktiv PHI pəncərələri (R-30) · texnika BAXIM VAXTIDIR · icarə keçib (qırmızı)/<180 gün ·
  sortsuz cərgələr · maya-NATAMAM (R-08). Sortlama: qırmızı üstdə.
- Kateqoriya çipləri sayla (Hamısı/Maliyyə/Sahə/Torpaq/Texnika); sətrə klik aid səhifəyə (norma-altı → detal
  modalı; icarə/sortsuz → həmin kvartalın torpaq detalı; borc → Kassa & Balanslar; PHI → Sahə işləri).
- **Header 🔔 zəngi REAL oldu** (statik «3» idi — ROL 2 tapıntısı bağlandı): canlı say + klik → tab; siqnal 0-dırsa
  say gizli; Operator/Aqronomda gizli. Login statı «11 modul».
- Canlı test (iframe): 9 siqnal (1 qırmızı icarə + 5 norma-altı + PHI pəncərəsi + icarə-yaxınlaşır + sortsuz),
  çip filtri (Maliyyə→0 → boş hal), klik-keçid (fermalar), operator gating — hamısı PASS, JS-ERR 0.
- Wiki: [[Product Overview]] nav 11, index modul xəritəsi, [[Regression Checklist]] #41 + #1 «11 modul».

## [2026-07-08] fix | Maya detalı: «KİMƏ NƏ QƏDƏR» briqada sətirləri + sənəd-№ sıralaması (sahib)
- Vahid detal modalında briqada artıq sətir-sətir: «Həmyəlidən gələnlər — 4 nəfər × 25 ₼/gün = 100 ₼»
  (aylıqlarda · aylıq maaşlı). Mənbə: avto-Əmək qeydinin srcFw → iş qeydinin workers[]; material-sərf sətirləri üçün də eyni.
- İzahat siyahısı eyni gündə SƏNƏD №-yə görə DESC sıralanır — sonuncu əməliyyat həmişə üstdə. Test PASS, JS-ERR 0.

## [2026-07-08] fix | Maya izahat sətri → VAHİD tam-detal modalı (sahib düzəlişi: «iki fərqli modal olmasın»)
İzahat sətrinə klik artıq iki fərqli modala (fin-detal / iş-detal) apartırmır — vahid «maya sətri detalı» modalı:
tarix · kvartal · sort · tərəf · verən/ödəyən · materialda «miqdar × vahid qiymət = cəmi» · QEYDİN ÜMUMİ
MƏBLƏĞİ · BU SORTA DÜŞƏN PAY (₼ + %) · bölgü qaydasının İZAHI (hədəfli / kvartal-ortaq / ümumi bağ /
material sərfi — hansı faizlə niçün düşdüyü). «Tam qeydə bax» düyməsi köhnə modala (maliyyə/iş detalı)
aparır. Body-lock daxil. Canlı test: ümumi+pay+qayda+faiz+keçid — PASS, JS-ERR 0.

## [2026-07-08] fix | Maya tabı — sahib düzəlişləri: «ümumi maya» çıxarıldı, kateqoriya barları KLİKLİ oldu
Sahib haqlı tutdu: filtr boş olanda «ORTA MAYA» bütün sortları qarışdırıb blend rəqəm verirdi — öz prinsipinə
(0.37 dərsi: ümumi maya yoxdur, hər sortun özü) zidd idi. Düzəlişlər:
- **ORTA MAYA yalnız SORT seçiləndə** göstərilir (boşda «— sort seçin»); kateqoriya/tip/axtarış filtrləri
  MAYANI ƏYMİR — maya həmişə sortun BÜTÜN xərcləri ÷ yığım (ayrıca myMayaSumN).
- **Kateqoriya barları klikli**: «Əmək» barına bas → alt siyahı həmin kateqoriyaya süzülür (toggle, yaşıl vurğu,
  Təmizləyə daxil); barların bazası kateqoriya-filtrsiz qalır (seçim başqa kateqoriyaları gözdən itirmir).
Canlı test: boş → «sort seçin»; Fuji → 0.1424 ₼/kq; Fuji+Əmək → xərc 450 ₼-a süzüldü, maya DƏYİŞMƏDİ (0.1424) — PASS, JS-ERR 0.

## [2026-07-08] feat | Maya tabı zənginləşdi (A+B, sahib təsdiqi): xülasə + «pul hara gedib» bölgüsü + satış/marja
- **A — Xülasə + kateqoriya bölgüsü** (Xərc-izahat kartının başında, FİLTRLƏRƏ TABE): «Seçim üzrə xərc · Yığım ·
  Orta maya» zolağı + «PUL HARA GEDİB» barları — kateqoriya-kateqoriya ₼ + % (sort seçiləndə həmin sorta
  düşən pulları göstərir — sahibin «fəhlələrə bu qədər, materiala bu qədər» tələbi). mənbə: myRows aqreqasiyası.
- **B — Bağ-sort yekununa satış & marja**: sortun öz satışlarından (ləğvsiz, demo-suz — finAct) çəkili orta qiymət +
  kq-başına marja (yaşıl/qırmızı); satışsız sortda dürüst «— satış yoxdur». Canlı test: xülasə+barlar+marja
  render; Fuji seçimində strip «513 ₼ · 3600 kq · 0.1424 ₼/kq» — panel rəqəmləri ilə üst-üstə. PASS, JS-ERR 0.

## [2026-07-08] feat | Maliyyə → «Maya dəyəri» alt-tabı (sahib təsdiqi) — panel köçdü + filtrli qeyd-qeyd xərc-izahat
Modal dar gəlirdi → 5-ci maliyyə alt-tabı (nav 10-da qalır): (1) maya paneli Məsrəfdən bura KÖÇDÜ (Məsrəfdə
keçid kartı qaldı); (2) altında «Xərc-izahat — qeyd-qeyd»: kvartal · sort · tip · axtarış filtrləri, hər sətir
tarix · sənəd№ · təsvir · tərəf · verən/ödəyən · kvartal · sort · PAY · qeydin cəmi · tip çipi FAİZLƏ
(«ümumi bağ — çəki payı 32,8%»); sətrə klik → maliyyə-detal / iş-detal modalı. Panel sətirlərinə klik artıq
modal yox — aşağı cədvəli SÜZÜR (dünənki drill-down modalı çıxarıldı — ölü kod saxlanmadı). İxrac drawer-inə
«Maya izahatı (qeyd-qeyd)» CSV tipi əlavə olundu. «+ Yeni» bu tabda Məsrəf drawer-ini açır. Canlı test:
tab+panel+izahat render, filtr 108→16, panel-klik→filtr (f1k3/Fuji), Məsrəfdə panel yoxdur+keçid var — PASS, JS-ERR 0.
Qeyd: təklifdəki tarix-aralığı filtri ŞÜİRLİ buraxıldı — sezon başlanğıcı onsuz da çərçivədir (MVP-sadəlik).

## [2026-07-08] feat | Task 2 — Maya XƏRC-İZAHAT drill-down (sahib istəyi): maya sətrinə klik → qeyd-qeyd xərclər
Maya panelində hər kvartal-sort sətri VƏ bağ-sort yekun sətri KLİKLİdir → modal: həmin sorta düşən BÜTÜN
xərc sətirləri, hər biri ilə: tarix · sənəd№ · təsvir (kateqoriya / material sərfi partiya qiyməti ilə / avto-əmək)
· tərəf · verən/ödəyən (R-26) · sorta düşən PAY məbləği · tip çipi (hədəfli / ortaq — çəki payı / ümumi bağ —
çəki payı / material sərfi) · qeydin tam cəmi. Hesab maya iterasiyasının ÖZÜdür (eyni bölgü qaydaları — R-07/R-08):
hədəfli sətir tam, kvartal-ortaq çəki payı, qrup-xərc çəki bölgüsü, bağ-ümumi ikiqat pay, sərf partiya qiyməti.
Bağ-səviyyə (yaşıl blok sətri) — bütün kvartalların cəmi. Body-lock + «panel rəqəmi ilə qəpik fərqi
yuvarlaqlaşdırmadandır» izahı. Canlı test: kvartal-scope 19 sətir + bağ-scope 48 sətir, verən/ödəyən görünür — PASS, JS-ERR 0.
Task 1 (gəlirə törəmə məhsul-qalığı) — sahib təsdiqi gözləyir (3 bəndlik təklif verildi).

## [2026-07-08] feat | PHI modeli — araşdırma + minimal prototip icrası (R-30) + Handoff §5 detallandı
Sahib PHI suallarına «web-də araşdır, real praktikaya əsasən et» dedi. Araşdırma nəticəsi (Croptracker —
bağ/meyvə FMS lideri; AWRI/UVM çiləmə kalibrləmə sənədləri):
- PHI nəzarəti real app-larda XƏBƏRDARLIQ modelidir (yığım axınında PHI keçib/keçməyib göstərilir, davam etmək olur) — blok deyil.
- Tank mix (bir çiləmədə bir neçə preparat) standartdır — bizim Tamamla çox-sətirli sərfi onsuz da dəstəkləyir.
- Doza etiketlərdə iki formatda: ml·q/100L (dilute) və ya l·kq/ha — backend sxemində hər ikisi (doza_vahid enum).
İcra (`agri FMS.dc.html`):
- Reyestr materialına **`phi` (gün) sahəsi** — kataloq modalında opsional «PHI — yığıma gözləmə (gün)» xanası;
  Reyestr cədvəlində «istifadəçi əlavəsi · PHI N gün» etiketi.
- **R-30 xəbərdarlığı**: yığım Tamamlasında kvartala vurulmuş phi-li preparatların son çiləmə+PHI tarixi
  yığım tarixindən gələcəkdədirsə → amber «PHI XƏBƏRDARLIĞI… təhlükəsiz yığım <tarix>-dən» (blok yox).
- Canlı test (snapshot-restore): kataloq-phi → alış → dərmanlama sərfi → yığım Tamamlasında amber + qeydə
  mane olmur — 3/3 PASS, JS-ERR 0.
- [[Backend Handoff]] §5 tam detallandı (preparat=material genişlənməsi, R-30, backend sərt-rejim konfiqi, REI).
Qeyd: doza norması UI-sı (l/ha ↔ ml/100L + işçi məhlul) Faza 3-də qalır — spec hazırdır.

## [2026-07-08] fix | Qeydlər «yoxa çıxırdı» — 4 yerdə görünmə əlavə olundu (istifadəçi tapıntısı)
İstifadəçi: «demək olar bütün əməliyyatlarda qeyd bölməsi var, amma yazdığım qeydlər bir-iki əməliyyatdan
başqa heç birində görünmür». Diaqnoz: qeydlər SAXLANIRDI (bütün save-lər note yazır), amma 4 görünmə
nöqtəsində çəkilmirdi (görünənlər yalnız: Sərmayə sətri, ödəniş tarixçəsi, mədaxil/məxaric, nisyə, dividend).
Düzəlişlər (`agri FMS.dc.html`):
- **Gəlir sətirləri** (incomeL): məhsul altındakı doc№+tarix sətrinə qeyd əlavə olundu.
- **Məsrəf sətir sub-u** (expensesL): sub = hədəf-əhatə + «qeyd: …».
- **Bağlararası köçürmə sətirləri** (interTransfersL): A → B · qeyd.
- **Maliyyə qeydi DETAL modalı** (fdLines): «Qeyd» sətri — bütün fin qeydləri üçün həmişəlik yer.
Canlı test (state+persist, snapshot-restore): gəlir/məsrəf(sətir+detal)/transfer — 3/3 PASS, JS-ERR 0.
Qeyd: anbar alışı formasında qeyd sahəsi YOXDUR (item deyil, form; ehtiyac yaranarsa ayrıca əlavə olunar).

## [2026-07-08] fix+audit | Audit v2 «İlk 3 addım» bağlandı: Sərmayə pariteti + siqnal KPI-ları (kodda İMİŞ — sənəd drifti), O1 düzəldildi
- **Aşkarlama (W-sinfi drift təkrarı):** Sərmayə pariteti (törəmə ödəniş çipi + sətirdən hədəfli «Ödə»,
  qalıq, ləğv/göz) VƏ Dashboard siqnal KPI-ları (Gecikmiş borc · Norma altı işlər · Baxım vaxtı çatan
  texnika — kliklə aid səhifəyə) artıq KODDA İMİŞ («Audit v2» şərhli, əvvəlki sessiya) — amma Backlog/
  hesabat sənədləri «açıq» sayırdı. Bugün CANLI SÜBUT olundu: SR verilecek → çip «veriləcək» + Ödə →
  hədəfli ödəniş (min-tarix qeydin tarixi, keçmiş blok) → çip «ödənilib»; 3 siqnal kartı Dashboard-da.
- **O1 (Audit v2, orta) DÜZƏLDİLDİ:** təmiz avans geri-almasında («Ödəniş al», açıq borc yox) minDate boş
  qalırdı → keçmiş tarixli qəbz yazıla bilirdi. İndi: açıq borc yoxdursa və istiqamət girişdirsə, minimum =
  avansı yaradan SON ÇIXIŞ ödənişinin tarixi (R-24 ailəsi). Canlı test: QA tərəf → 30 borc → 50 ödəniş
  (avans +20) → «Ödəniş al» min=bu gün, dunənki tarix BLOK. Qeyd: demo-seed nisyələri tarixsizdir —
  onlarda min yoxdur (dürüst məhdudiyyət, retro-demo).
- Mini-reqressiya: PARITET + SIGCARDS + O1-AVANS — 3/3 PASS, JS-ERR 0, storage snapshot-restore olundu.

## [2026-07-08] fix | Telefon raundu başladı — iOS Safari 2 tapıntı: S-1 select-lər boş (həll: Safari-safe build), S-2 klaviatura
İstifadəçi real iPhone-da açdı (İCRA YARIMCIQ — davamı istifadəçi testində):
- **S-1 (kritik, cihaz-spesifik):** bütün select-lərin içi iOS Safari-də BOŞ gəlirdi. Kök səbəb: Safari sənəd
parseri `<select>` daxilindəki qeyri-standart elementləri (sc-for) ATıR — runtime şablonu DOM-dan oxuyanda
(dc.innerHTML) opsiyalar artıq itmişdi; desktop Chrome-da probləm yoxdur (yeni parser select içində ixtiyari
məzmunu saxlayır). Runtime-ın öz fetch-heal yolu var (location.href-i MƏTN kimi yenidən oxuyur), amma
verdiyimiz sandbox linki məhdud-fetch olduğu üçün işləmədi. **Həll:** `mobil/agri-mobil.html` — xüsusi
Safari-safe build: şablon `<template id="__tpl">` daşıyıcısında (template-mode parsinqi select məhdudiyyətlərini
TƏTBİQ ETMİR), boot-dan sonra `__dcUpdate(rootName,'html',…)` ilə runtime-a püşkürülür; boş `<x-dc>` boot üçün
qalır. Desktop yoxlaması: 6/6 select dolu. Mənbə wrapper: `mobil/agri-mobil-safari-src.html` (yenidən build
üçün); ana DC faylına TOXUNULMAYIB. iPhone təsdiqi qalır.
- **S-2 (kodda düzbəldi):** iOS type=number xanalarına hərf yazırdı («15djsjsj») — dəyər 0-a düşürdü, bloklar
işləyirdi, amma UX pis idi. `componentDidMount`-da pointerdown ilə `inputmode="decimal"` stamplanır — iPhone
yalnız rəqəm klaviaturası göstərir; UI dəyişməyib (MVP-sadəlik). R-22 ailəsinə aiddir.
Qeyd: istehsal kodu (backend fazası, əsl React render) S-1-dən TƏSİRLƏNMİR — bu, prototip-çatdırılma məhdudiyyətidir.

## [2026-07-08] docs | Backend Handoff v2 — genişlənmiş paket (Backlog 07-08 №5, sahib təsdiqli plan)
[[Backend Handoff]] skeletdən tam paketə çıxarıldı (~13KB → ~28KB), R-01…R-29 blokuna TOXUNULMADAN:
- **§1a Varlıq-sahə cədvəlləri** — 12 varlıq (Bağ, Kvartal+meta, Əkmə+itki, Material-partiya+buy,
  İş qeydi, Maliyyə×4 kind, Ödəniş, İşçi-şəxs, Texnika+baxım, Tövsiyə, Reyestr, Audit) — prototipin REAL
  storage açarları ilə (uydurma sahə yox), hər sətrdə məcburilik + R-istinad.
- **§3 axınlar detallandı** — 5 axın addım-addım (iş günü A3 modeli; alış 3 ödəniş budaqı; satış→nisyə→
  ödəniş→ləğv zənciri; maaş ayı; kassa/köçürmə) — köhnə §3-dəki STALE «səhər material götürmə» mətni silindi.
- **§6 API eskizi (YÜNGÜL — sahib seçimi)** — əməliyyat-əsaslı resurs cədvəli + hər endpointdə təkrar
yoxlanılası R-qaydalar + xəta kodu konvensiyası (409 OVERDRAFT/CONFLICT, 423 LOCKED, 422 VALIDATION,
  403 RBAC; cavabda `rule:"R-##"`).
- **§7 Qayda→test cədvəli** — R-01…R-29 + K1 → Checklist v2 yoxlama nömrələri; örtülməyənlər açıq yazıldı:
  v3 namizədləri = R-04 retro, R-11 fan-out, R-13 alış ləğvi, R-18 davam, R-19 impact-gate, R-22 paste-mənfi;
  R-20/R-21 backend-only.
- §8 qalan iş: PHI data-sxem detallanması (Faza 3 öncəsi) + .xlsx native ixrac.

## [2026-07-08] fix | F-1 — söndürülmüş işçi «Tapşırıq verən / Ödəyən» siyahılarından süzüldü (sahib təsdiqi)
Reqressiya tapıntısı sahibə izah olundu, «süzək» təsdiqi alındı. `_tapsNames` artıq `regOff('workers', ad)`
ilə süzülür — işdən ayrılmış işçi YENİ pul qeydlərində verən/ödəyən seçilə bilmir (B7 prinsipinin tətbiqi);
tarixi qeydlərdə ad mətn kimi qalır; «köhnə qeyd» yolu şəxs soruşmur — retro ssenari təsirlənmir.
Canlı test (state-only, storage toxunulmadı): aktiv görünür → off görünmür → başqaları qalır — 3/3 PASS.
→ [[Decisions]], [[Backend Handoff]] R-26.

## [2026-07-08] fix+audit | K1 validatoru + Y2 ölü kod + Checklist v2 + TAM reqressiya (27/27 PASS)
Sabahın planı (Backlog 07-08) 1–3 bitdi. `agri FMS.dc.html`:
- **K1 (Audit v2)**: localStorage yükləmə validatoru — hər açar tip-yoxlanır (`_AO` qeyd massivi + obyekt-olmayan elementlər süzülür, `_A` id-massivi, `_O` xəritə, terminology l2/l3 string), zədəli açar ATılır → default işləyir. Canlı sübut: 5 zədəli açarla reload → app açıldı, sağlam qeyd yaşadı.
- **Y2 (Audit v2)**: opKvLines-dakı A3-dən qalmış ölü plan-qty/fullKv/unit hesabları SİLİNDİ (kvQtyFor çağırışı, qty/qtyStyle/fullKvHint/onQty/onUnit/onFullKv sahələri, `opUnitOpts` + exposure), köhnə form yazıları təmizləndi (initial state, opAddKv, onTask/addNewTask, catAdd task-branch). `kvQtyFor`/`plantedRowsOf` metodları SAXLANILDI — render yolundan çıxdılar, gələcək plan-proqnozu üçün dururlar.
- Y1 artıq kodda idi (07-07 gecə düzəlişi) — reqressiyada sübut olundu (#17).
- **[[Regression Checklist]] v2**: köhnə plan-qty gözləntiləri silindi, A3/A4/A5/A6/A7/A8 + B4/B5/B7/B9 axınları + K1 yoxlaması əlavə olundu (28 yoxlama).
- **TAM reqressiya icra olundu** (iframe-də skriptlə, snapshot-restore): 27 unikal yoxlama — HAMISI PASS, app bugu 0, JS-ERR 0. İlk-cəhd FAIL-larının hamısı harness səhvi idi (detal Checklist run-log-da).
- **Açıq tapıntı F-1 (sahibə sual)**: söndürülmüş işçi «Tapşırıq verən/Ödəyən» siyahılarında qalır — B7 prinsipi ilə uyğunsuzluq riski; maaş siyahısı düzgün süzülür.
- **Wiki modul sinxronu (Backlog 07-08 №4)**: [[Product Overview]] (nav 10 + Maliyyə alt-tabları + rollar), [[Field Work]] A3/A4 modelinə tam yenidən yazıldı, [[Materials and Stock]] (A3 dövrəsi), [[Operating Cost]] (B4/R-26/R-28/A7 qeydi), index modul xəritəsi yeniləndi.

## [2026-07-07] fix | Switch-təhlükə auditi (istifadəçi sualı: «başqa belə problem var?») — BƏLİ, 2 tapıldı+bağlandı
- **Sistem qeydləri kilidləndi**: «Əmək» + «Bağ salınma işçiliyi — podratçı» (kateqoriya) və «Məhsul yığımı»
  (əməliyyat) söndürülə bilməz — avto axınlar (haqq/maaş) və yığım+maya onlara yazır; switch yerinə
  «sistem qeydi — söndürülmür».
- **Söndürülmüş aylıq işçi maaşdan çıxdı**: İşçi kateqoriyaları tabında off = işdən ayrılıb → «Maaş hesabla»
  siyahısına və sayğaca düşmür (əvvəl söndürülmüş adama maaş hazırlanırdı). Tarixi qeydlər qalır.
- [[Backend Handoff]] R-25 genişləndi: backend-də kataloq istinadları ID-əsaslı (rename orada açılır),
  `aktiv` bayrağı sxemdə, sistem qeydləri deaktiv olunmur. Sortlarda switch prototipdə QƏSDƏN yoxdur.

## [2026-07-07] feat | PLAN B icrası — 2-ci dəstə: B8+B4+B7+B9+B2 → PAKET TAM BAĞLANDI (10/10)
`agri FMS.dc.html` (spec: [[Plan B - detallı icra planı]]):
- **B8**: İstifadəçilər & Rollar nav-dan çıxdı → Reyestrə «İstifadəçilər & Rollar» tabı (cədvəl + rol matrisi,
  mobildə üfüqi sürüşən + R-21 qeydi).
- **B4**: Gəlir+Məsrəf+Sərmayə+Kassa → TƏK «Maliyyə» nav (finTab alt-tabları). Bütün keçidlər yeniləndi:
  openCreate (_cv), gq axtarış hitləri, sigCards, texnika openCost. Nav 14→10; login «10 modul».
- **B7**: Reyestr CRUD + switch — `userRegOff` (persist+load); getter süzgəcləri (finCats/regMaterials/
  regCustomers/regSuppliers/regWorkers/regUnitNames/opTaskOpts) — deaktiv qeyd YENİ seçimlərdə yoxdur,
  tarixi qeydlərdə qalır; cədvəldə iOS-stil switch (base=yalnız switch, user əlavələri +sil), off sətir solgun;
  hər toggle/sil auditə. «+ Yeni qeyd» aktiv taba uyğun catAdd modalını açır; modalsız tablarda düymə gizli.
  QƏSDƏN YOX: sort/göl switch (sort adları seqment qeydlərinə bağlıdır); ad RENAME yoxdur (istinadlar ad-əsaslıdır — qağız-dəftər).
- **B9**: Audit təfsilat modalı (göz + sətrə-klik): kim/ROL/modul/əməliyyat/vaxt + diff hissə-hissə ETIKETLİ
  sətirlər (Sənəd/Ödəniş statusu/Xərcin əhatəsi…); 2 sütunlu geniş layout (mobildə alt-alta); xam f1/f2
  ekranda bağ adına çevrilir. persistUser YƏNİ audit qeydlərinə ROL möhürü vurur. PUL toxunan BÜTÜN audit
  yazıları zənginləşdi: ÖD (q eydə-bağlı/ümumi + tapşıran + ödəyən/qəbul edən + kassa ADİ + qeyd),
  Məsrəf/Sərmayə/Gəlir (nisyə due-date daxil), kassa əməliyyatları, anbar alışı, maaş, avto-haqq (mənbə Sİ-№)
  + İŞ TAMAMLAMA artıq ÖZ audit sətrini yazır (fakt+sərf+texnika saatı+norma-altı səbəb+haqq tərəfləri).
- **B2**: Əkmələr təmizləndi — «Bu mövsüm» SAXTA kartı (sabit fenologiya + proqnozdan kopyalanan yığım barı +
  demo gözlənilən məhsul) SİLİNDİ (audit O2 + «həqiqəti əks etdirməyən»); sortSummary dublikat paneli silindi
  (qrup siyahısı onsuz da sort görünüşü verir); YİNİ: əkməsiz kvartallar amber zolağı (+ Yeni əkmə düyməsi).
  Saxlanıldı: KPI-lar (canlı), kvartal/sort qruplu axtarışlı siyahı (səhifənin onurğası), kart daxili real
  bloklar (identity, cərgə xəritəsi, mövsüm tarixçəsi, itki, edit/davam).
Qeyd: köhnə audit qeydləri retro zənginləşdirilməyib (uydurma olardı) — yalnız göstəriş tərcüməsi (f1→ad).

## [2026-07-07] feat | PLAN B icrası — 1-ci dəstə: B3+B10+B6+B5+B1 (5/10)
`agri FMS.dc.html` (detallı spec: [[Plan B - detallı icra planı]]):
- **B3**: Sahə işlərində 3 işçi-tipi info kartı silindi; jurnal yuxarı qalxdı.
- **B10**: «göz» (detala bax) düyməsi — Sahə işləri jurnalı (hər sətir), Məsrəf sətirləri, Sərmayə sətirləri
  (finId/buyMatId → finDetail — Sərmayədən detal İLK DƏFƏ açılır). Mavi 26px ikon; sətrə-klik qalır.
- **B6**: Kassa — «Ödəniş tarixçəsi» sağ dar sütundan səhifə altına TAM-EN karta köçdü; payRow = Balanslar | Borc yaşı.
- **B5**: Veriləcəklər — ən böyük 5 çip + «+N tərəf · cəm — hamısına bax» → axtarışlı modal (xpAllOpen, body-lock əlavə).
- **B1**: Dashboard — «Cari mövsüm məhsulu» hardcode tonnajdan CANLI yığım faktlarına keçdi (sortSplit,
  sezon başlanğıcından, boş halda izah) — audit O2; «Məhsul xülasəsi» demo kartı SİLİNDİ; «Son əməliyyatlar»
  canlı fwList-dən + tam-en; kpis ölü exposure çıxarıldı.
Qalan: B8, B4, B7, B9, B2.

Append-only. Newest at bottom. Format: `## [YYYY-MM-DD] kind | title`.

## [2026-06-29] init | Wiki created
Documented the full agri prototype state into this vault: 12 modules, 9 concepts,
decision log, discovery mapping, glossary. Source of truth: `agri FMS.dc.html`.

Key state captured:
- Hierarchy reworked to Bağ → Kvartal → Seksiya → Cərgə → Ağac (see [[Land Hierarchy]]).
- Cold storage / sorting removed; MVP = orchard/planting only (see [[Decisions]]).
- Operations + Labor merged into [[Field Work]].
- Dashboard shows 8 financial KPIs in a 2×4 grid (see [[Dashboard]], [[Cash Position]]).
- "Ferma" wording replaced with "Bağ" everywhere.

## [2026-06-30] fix | Seksiya & sort model corrected from field-discovery doc
Re-read the owner discovery doc (`uploads/_seksiya_doc.txt`) and fixed a wrong assumption:
- **Seksiya** = owner-defined *lengthwise* cut for machinery turning — optional at any length
  (NOT a >100 m rule, rows do NOT renumber). One row crosses all seksiyalar; trees show
  per-seksiya membership. Seksiyasız 300 m quarters supported. → [[Land Hierarchy]]
- **Sort** = tree-count runs within a row; a single row may hold multiple sorts. → [[Cost Price]]
- Replaced `kvartals.sections` (wrong row-range groups) with `seksiyalar` + `rowSorts`;
  [[Orchards and Land]] row detail now shows seksiya split + sort split + whole-row materials.
- Data-entry (add bağ/kvartal/cərgə; empty-orchard onboarding) deferred to a future step.

## [2026-06-30] fix | Sort tracked per seksiya (not whole-row)
Owner confirmed sort is chosen **inside each seksiya** (a seksiya can hold a different sort, or be
split across sorts). Reworked `rowSorts` to be **seksiya-indexed** (`{ [rowNo]: [ [{sort,trees}], … ] }`);
whole-row totals are derived by summing across seksiyalar. [[Orchards and Land]] row detail now nests
each seksiya's sort composition inside the seksiya card (answering "which seksiya holds the 24 Fuji?"),
with a whole-row roll-up below. Seksiyasız rows keep whole-row counts only. → [[Land Hierarchy]], [[Decisions]]

## [2026-07-01] fix | Owner Q&A re-review — 6 model clarifications
Re-read the raw owner interview (`uploads/umumi ses.txt`) against the wiki + prototype and locked six
points **with the owner**:
- **Sort per (cərgə × seksiya) segment — confirmed** (a row can hold a different sort in each seksiya;
  sort location = row + seksiya). The existing model was right. → [[Land Hierarchy]]
- **Meyvə (fruit) grouping** added under Bağ: quarters numbered per fruit; kvartal usually single-fruit
  but may mix — product resolved at the segment like sort. → [[Land Hierarchy]], [[Decisions]]
- **Per-worker daily rate** (not one price per crew). → [[Field Work and Brigadier]], [[Field Work]]
- **Cost→sort allocation two-level** (per kvartal, then per-bağ roll-up). → [[Cost Price]]
- **Cash = per business unit** with inter-unit alacaq/verəcək; MVP keeps 2 bağ, extensible. → [[Decisions]]
- Bağ is multi-fruit; demo orchard labels ("Üzümlük") to be neutralised in the prototype. → [[Product Overview]]

Next: apply #3 (per-worker rate) and #6 (fruit-grouped land tree) in `agri FMS.dc.html`.

## [2026-07-01] fix | Consistency pass — module count, demo orchards, stale docs flagged
- Login stat **"10 modul" → "12 modul"** (matches the 12-item nav). → `agri FMS.dc.html`
- [[Product Overview]] "Two orchards (demo)" corrected to the **live** demo: **Quba Bağı** = alma (3 kvartal)
  + şaftalı (1 kvartal) — a multi-fruit bağ; **Şamaxı Bağı** = üzüm (2 kvartal). Dropped the stale
  "Quba Alma Bağı / Şamaxı Üzüm Bağı" single-fruit names and old ha figures.
- Flagged the three May-2026 planning docs (`uploads/project-overview.md`, `uploads/mvp-roadmap.md`,
  `uploads/agri-claude-prompt.md`) as **STALE / superseded** (old scope: cold storage, 10 modules, deep
  `Site→…→Bed` hierarchy) with a banner pointing to the `wiki/` vault + `agri FMS.dc.html` as the
  current source of truth.

## [2026-07-01] feat | Field Work — two-phase flow, per-worker rate, multi-quarter
Reworked [[Field Work]] in `agri FMS.dc.html` from the owner Q&A:
- **Per-worker daily rate** entry (worker lines: category × count × rate; live günəmuzd haqqı).
- **Worker category = select** from [[Registry]] *İşçi kateqoriyaları* (was free text); fixed a journal bug
  where mixed sources all showed as the first one ("6 nəfər · 3 mənbə" now).
- **Two-phase plan→confirm:** morning "Yeni iş qeydi" files a *gözləyir* row; a **"Tamamla"** button opens
  the axşam-faktı modal; **fərq = fakt − plan** computed, coloured by sign (+green / −red).
- **Row → details modal** (crew source/count/rate breakdown, plan/fakt/fərq).
- **Multi-quarter:** each kvartal line has its **own kvartal + task + plan**; one crew across N quarters →
  N journal rows, günəmuzd haqqı split evenly per quarter. → [[Field Work and Brigadier]], [[Decisions]]

## [2026-07-02] feat | Kvartal CRUD wizard + profile trace (data entry, phase 1)
Built the first owner data-entry flow in `agri FMS.dc.html` — [[Orchards and Land]] "Kvartal əlavə et":
- **4-step drawer wizard**: Yer (bağ, meyvə, spacing, irrigation, tenure) → Cərgələr → Seksiya → Material/Xülasə.
- **Row groups** (`rowGroups:[{count,len,tpr}]`): a quarter holds rows of different lengths (15×150 m + 5×180 m);
  tree count auto = len ÷ treeGap with manual override per group. → [[Land Hierarchy]]
- **Seksiya cuts are quarter-wide**; a short row simply doesn't reach the last seksiya (clip preview per group:
  200 m → 2 seksiya, 300 m → 3). Auto-split button at ~105 m (Registry standard).
- **Trellis materials** auto-計 from the discovery-doc norms per group (10 m → 1 parsinka, 2 anker, məftil rows
  2→7, tros, şlanq, gripler) — editable/deselectable; on create they enter [[Materials and Stock]] as **sahədə işlək**.
- **Full CRUD**: edit (materials untouched) + delete with linked-record warning; user data persists in
  `localStorage` (`agriUserData.v1`) merged over demo data; demo quarters deletable via tombstones.
- **Profile trace**: creator stamped automatically from the logged-in profile (locked field), every edit appends
  to a per-kvartal **history** (who/when/what changed) and to [[Audit Log]]. Kvartal numbering auto per fruit group.

## [2026-07-02] feat | Field Work — quantity model, task units, continuation, doc №
Reworked [[Field Work]] entry semantics after owner testing:
- **Quantity is a first-class numeric field** (qty + unit) on both morning plan and evening fakt — fərq is
  computed **only** from these numbers; note text ("plan 300 idi…") never parsed. Submit blocked without qty.
- **Task units in field language**: dərmanlama/suvarma/gübrələmə/budama/ot biçini → **cərgə** (nobody measures
  ha in the field — ha derivable later from geometry); parsinka → ədəd, iplə bağlama → metr, məhsul yığımı → kq.
- **Scouting = observational task** (unit null): no qty asked; closes with a mandatory **result note** and a
  Baxıldı/Yarımçıq choice; fərq "—".
- **"Bütün kvartal"** checkbox: plan qty auto-computed from the quarter's own geometry per unit (rows / ha /
  trees / Σ m) — land data pays off; kq excluded (mass unknowable up front).
- **Wage split is kopek-exact**: 125 ₼ ÷ 2 = 62.50 + 62.50 (first N−1 = round2(total/N), last = remainder) —
  no money invented by rounding. Journal shows the per-quarter share big + breakdown small; kvartal column bold.
- **Journal date-range filter**, default = last month (today−1ay → today), with count badge + clear/empty states.
- **Sənəd №** (Sİ-001…) on every entry (sequential); shown in journal/detail/confirm headers.
- **Yarımçıq stays yarımçıq** — daily records are immutable (paper-ledger practice). A "Qalığı davam etdir"
  button on a yarımçıq detail pre-fills a **new** entry: same kvartal/task, plan = remainder, plan text
  references the source **sənəd №** ("Davam — Sİ-004 №-li qeydin qalığı"), materials pre-filled from the
  unconsumed leftover. → [[Decisions]]

## [2026-07-02] feat | Materials — field issue & consumption loop closed
Fixed the logic gap the owner caught ("cərgə measures the WORK, but who deducts the gübrə from anbar?"):
work quantity and material consumption are **two different numbers in two different units**. → [[Materials and Stock]]
- **Morning**: optional material lines on "Yeni iş qeydi" — picked from anbar stock with live availability;
  cannot take more than anbarda qty. On save: anbar row decreases, a **sahədə işlək** row appears (loc = kvartal).
- **Evening (Tamamla)**: per-material **faktiki sərf** inputs (default = taken); consumed disappears,
  **leftover auto-returns to anbar** (taken − used); used ≤ taken enforced.
- Parsinka only *looked* fine before because work unit = material unit by coincidence; now gübrə/dərman follow
  the same honest loop. Session-scoped like the journal (demo resets on reload).

## [2026-07-02] feat | Plantings — cərgə/sort doldurma (data entry, phase 2)
Rebuilt "Yeni əkmə" in `agri FMS.dc.html` on the live kvartal model (was a dead-end form on the legacy
tree: save was a no-op, options came from stale `this.tree`, age options weren't wired):
- **Two modes**: Mövcud əkinin qeydi (retro, default — no warehouse movement) / Yeni əkin (ting checked
  + deducted from anbar, session-scoped like field-work take).
- **Multi-interval rows** (1–9 + 11–19; pollinators 10, 20, 30), **conflict guard** (occupied rows redden
  in the live strip preview, save blocked), **seksiya scope** ("Hara əkilib") with clip warning; sort
  select per product + "Digər sort…" free text (deterministic palette colors for new sorts).
- **Derived rowSorts**: seksiya-scoped user əkmələr overlay the kvartal's rowSorts at read time (sparse;
  holes fall back to the whole-row sort) — delete the əkmə, the split disappears.
- **Persistence + trace**: `userEkmeler` in `agriUserData.v1` (demo records editable copy-on-write by id,
  deletable via tombstones; kvartal delete purges its plantings); creator stamp; Audit rows ("Əkmələr").
- **List UX**: pencil/trash on every planting row, "SİZİN QEYD" badge, empty-seasons note; geometry-true
  trees/area (clip-aware per row, seksiya share); [[Orchards and Land]] shows an amber "Əkmə qeyd et"
  banner on quarters with sortless rows, prefilling the drawer. → [[Plantings and Seasons]], [[Decisions]]

## [2026-07-02] feat | Owner-testing round: counts, carve-out, gap, stock trees, declutter
Same-day fixes in `agri FMS.dc.html` from the owner's live testing:
- **Standing trees in stock**: derived sahədə-işlək rows per əkmə ("Ağac (Alma) — Golden"; "Tənək" for
  üzüm) — computed live, never consumable; retro qeyd anbara toxunmur. → [[Materials and Stock]]
- **ağac/cərgə override** per interval (green field, auto = geometry placeholder); recorded counts beat
  estimates in row list / row detail / seksiya box headers; "≈" only on estimates. → [[Decisions]]
- **Carve-out**: seksiya-scoped əkmə over a whole-row record auto-splits it on save (blue banner, audit
  trail) — the red block stays only for same-segment overlap. Ağac yaşı → free number input.
- **seksGap**: wizard step 3 records the machinery-turn gap; ha includes it, planted lengths don't
  (100+100+8 → 200 m əkili / 208 m torpaq). Demo quarters keep 0. → [[Land Hierarchy]]
- **Land detail declutter** (owner: "gözü yorur"): collapsed Tarixçə (N), slim sortless banner, muted
  "sortsuz" labels, dash chips removed; per-row "len · × N ağac" meta kept by owner request.

## [2026-07-02] audit | Bağlar & Torpaq deep review → backlog created
Line-by-line audit of the land module from a business-owner lens. Findings filed in [[Backlog]] (P1–P8):
fake per-row materials (P1), kvartal-edit orphaning plantings (P2), dead Filtr button (P3), incomplete
lease data (P4), vanished terminology toggle (P5), decorative Göllər (P6), estimate-only rollups (P7),
dead legacy land code (P8) + earlier deferred items consolidated. Next session: continue from [[Backlog]] P1.

## [2026-07-03] fix | P1 — Row materials now derived from real records
Killed the trust-breaking fake: `rowMaterials` (one hardcoded list for every row of every quarter) deleted
from `agri FMS.dc.html`; legacy dead-view reference stubbed to `[]`. Row detail now derives materials from
the quarter's **real «sahədə işlək» records** (wizard-created via `kvId`, demo & field-work takes via `loc`
match; derived tree rows excluded). Per-row share is an allocation, marked **≈**: Anker/Gripler split by row
count (per-row constants), everything else by this row's length ÷ quarter's total row length; note shows the
source quantity ("kvartalda 500 ədəd"). Header reads "cərgənin payı, kvartal qeydlərindən" + info footnote
that no per-row ledger exists. Quarters with no records (şaftalı f1k4, üzüm f2k2) show an honest empty state
pointing to Materiallar & Anbar. → [[Materials and Stock]], [[Orchards and Land]], [[Backlog]] (P1 closed).
Next: [[Backlog]] P2 — kvartal edit orphans plantings.

## [2026-07-03] feat | Owner testing round 2 — T1–T4 + sort colors
Live owner testing produced 4 tasks + 1 question; all landed in `agri FMS.dc.html`:
- **T1 — Custom materials in wizard step 4**: "+ Material əlavə et" — free name (Registry datalist),
  qty, unit, optional **cərgə intervalı** ("1-15"); saved to stock as «sahədə işlək» with `kvId` (+`rowRange`).
  Owner must never be constrained to the 6 norm materials.
- **T3 — Row-interval materials**: per-material **"cərgə üzrə fərqləndir"** in wizard — intervals with
  aralıq(m)→auto /cərgə (owner's case: rows 1–5 @10 m, 6+ @20 m because parsinka ran out); each interval
  becomes its own stock record with `rowRange`. Row detail shows **exact** figures for rowRange records
  (≈ stays only for kvartal-level allocation); wizard shows "≈ N/cərgə" per material. Field-work material
  takes got an optional **"cərgə"** box → `rowRange`+`kvId` on the sahədə-işlək row, so later additions
  (buy → anbar → iş qeydi) keep row-level material live.
- **T2 — Multi-sort planting in ONE entry**: per-interval **"sort/tarix fərqləndir"** (sort select incl.
  custom + own date + own age). Overlapping intervals with different sort/date keys are blocked (red strip
  segment + save disabled). Save groups intervals by `sort|date|age` into **separate əkmə records**
  (model "1 əkmə = 1 sort" preserved; edit keeps id/seasons on first group); strip preview colors each
  interval by its own sort; one audit row per record.
- **T4 — Land-side planting entry**: permanent **"Əkmə qeyd et"** button on the quarter card + amber
  **"boş — əkmə qeyd et"** action inside empty seksiya boxes (prefills kvartal, seksiya, selected row).
  Rationale (owner discussion): planting decisions are made standing on the land; Əkmələr & Mövsümlər
  stays the season journal. Both entry points now exist.
- **Sort colors are user-configurable**: Reyestr → Sortlar gained a **Rəng** column — 12-swatch curated
  palette, pick persists in `userSortColors` (localStorage) and overrides the fixed map; user-created
  sorts appear as extra rows; color binds to the chip-name ("Golden Delicious" → "Golden").
→ [[Materials and Stock]], [[Plantings and Seasons]], [[Orchards and Land]], [[Registry]], [[Decisions]]
Next: [[Backlog]] P2 (kvartal edit impact gate) — plan approved, not yet built.

## [2026-07-03] fix | Owner testing round 3 — input hygiene, split UI simplified, kvartal note
- **Number inputs can't go negative**: global capture-phase keydown guard blocks `-`/`+`/`e` in every
  `type="number"` input (+ `min` attrs added to əkmə interval inputs). Owner typed "-7" as a row start.
- **Aralıq (m) removed from material intervals** — owner called it a logic error: spacing only makes
  sense for parsinka, and "ədəd" units got meter-spacing UI. Interval row is now just
  `cərgə A–B · [N] unit/cərgə · = total`; placeholder shows the bare auto number (was clipped "avto 3…").
- **Kvartal material note** (`matNote`): free-text "Qeyd" at the bottom of wizard step 4 (create AND edit,
  edit logs "qeyd yeniləndi" to history); shown as an amber sticky-note block on the quarter card.
  Owner's case: "parsinkalar yerin 3 m dərinliyinə basdırılıb".
- Explained məftil (thin training wire, 2→7 rows, m = sıra×len) vs tros (thick tension cable anchored
  row-end-to-row-end, ~1/cərgə) distinction to the owner in chat.
- **Custom materials got the same interval logic as norm materials** (owner: "əlavə material ümumi
  kvartala gedir, cərgə-cərgə ayırmır"): "cərgə üzrə fərqləndir" on each custom row → intervals with
  per-interval total qty (+ derived ≈N/cərgə hint); each interval saved as its own rowRange stock record.
  Single-qty + optional "cərgə" box remains the simple default.
- **Body scroll lock**: while any drawer/sidebar (right drawer or mobile nav) is open, `body` overflow is
  locked — background page no longer scrolls behind the panel; restored on close/unmount.
- Default farm on open = **Quba Bağı** (`activeFarm:'f1'`); "Bütün bağlar" stays as a menu option.

## [2026-07-03] fix | Deep audit of the round — 9 issues closed (A1–A4, B5, B7–B10)
Owner asked for a deep review of everything shipped this session; found & fixed:
- **A1** Same-sort overlapping intervals in one əkmə entry were stored as-is → trees double-counted in
  stock/rollups. Save now normalizes each group to a row-set and rebuilds merged ranges (tpr-aware).
- **A2** Allocation base bug in row-detail materials: a kvartal-level record was spread over ALL rows even
  where same-name rowRange records exist → double display on covered rows, understated share elsewhere.
  Now interval-covered rows are excluded from the plain record's base AND the plain record is hidden there.
- **A3** Negative numbers via paste reached wage math (−25 ₼/gün → negative günəmuzd). New `nn()` clamp
  (0 floor) on all worker count/rate, mat cost, and split per-values.
- **A4** Field-work "cərgə" box accepted anything when no kvartal picked (fallback max 99999 → 0 = invalid).
- **B5** Empty-seksiya "əkmə qeyd et" now prefills ALL rows (1–N), not just the row being viewed.
- **B7** Quarter card shows amber chips for fully-empty seksiyalar ("2-ci seksiya boşdur — əkmə qeyd et",
  click = prefilled drawer) — previously visible only inside row detail.
- **B8** Fractional custom-material quantities no longer round in CƏMİ (0.5 kq shows «0,5 kq»).
- **B9** Multi-kvartal work entry now states materials (and the cərgə box) bind to the FIRST kvartal line.
- **B10** Interval override date input color fixed (gray → ink).
Open for discussion (next): **B6** (custom-material interval semantics: total vs /cərgə), **C11** (per-material
notes), **C12** (interval records carry no price), **C13** (per-row consumption history vs journal).

## [2026-07-03] fix | Owner round 4 — capacity ≠ fact; short-row planting is a hard error
Two owner questions, both judged valid against real practice:
- **Tree counts no longer mix capacity with fact.** Empty seksiya = **0 trees** (its geometric figure shows
  as "tutum ≈33 ağac" inside the box); row totals sum ONLY planted segments (30-cu cərgə: 73 → **40**);
  fully-unplanted rows show "tutum ≈N" in the row list instead of "× N ağac"; row header gets a small
  "tutum" note when nothing is planted. Quarter/bağ rollups still capacity-based — that's [[Backlog]] P7.
- **Planting into a seksiya a short row doesn't reach is now a BLOCKING red error** (was: silent exclusion
  + orange note, and those rows still triggered a misleading carve message). Clipped rows are excluded
  from conflict/carve analysis; save is disabled until the interval is corrected.

## [2026-07-03] fix | Owner round 5 — validation must BLOCK, not warn
Owner caught three enforcement gaps (his words: "bunları sən tapmalısan əslində" — fair):
- **Wizard material interval error didn't block creation**: overlapping split intervals showed the red
  note but "Kvartalı yarat" still saved → duplicate stock records (2×"cərgə 1–50: 100 000"). Now any
  `splitBad`/`intBad`/`rowsBad` disables step-4 save (`kvMatsBad` gate in kvStepOk + kvSave guard).
- **Same rows + same sort + different tree count silently took the last value**: claim map now includes
  the tpr — overlapping intervals with different ağac sayı are a blocking mix-conflict, not last-wins.
- **Reversed interval (48→43) blocked save invisibly**: now inline red state on the "son" input (dynamic
  `min` = from, red border) + per-row "Son cərgə başlanğıcdan kiçik ola bilməz" + a visible red error box
  for out-of-range/reversed intervals.
NOTE: the duplicated parsinka records the owner created while testing live in his localStorage — delete
and recreate that kvartal (or clear data) to clean them.

## [2026-07-03] feat | Full-list execution — P2–P8, persistence, C11/C13, farm create, losses & more
Owner ordered the whole remaining queue executed without per-item approval. All shipped in `agri FMS.dc.html`:
- **P2 — Kvartal edit impact gate**: editing a quarter now diffs against its əkmələr — row-count shrink
  (clip/delete per əkmə), seksiya-count change (per-əkmə reassign select or delete), product change with
  plantings (hard block), stored rowSorts + seksiya change (hard block). Resolutions apply via a modal
  ("Dəyişiklik mövcud əkmələrə toxunur"), every resolution → audit + history. Also fixed a latent bug:
  edits were baking the getter-DERIVED rowSorts into storage; now copied from raw base only.
- **P7 — Rollups count PLANTED trees**: kvGeomL sums ekmeTreesOf (recorded counts win); quarter cards,
  bağ/fruit-group summaries, ledger KPI "Ümumi ağac" all planted-based; capacity shows as "tutum ≈N"
  (quarter detail + empty quarters). 
- **Persistence**: fwList (work journal incl. Tamamla results), matDeltas, extraMatRows now persist in
  `agriUserData.v1` — reload keeps field work, material moves, ting deductions. Closes two deferred items.
- **P8 — Dead code purged**: legacy tree view (walk/treeRows/termToggle-old), fake P&L (nodeDetail/prodMap/
  sortCost render block), legacy breadcrumb removed from renderVals + exposures (landBagSections
  unexposed). No fake data can resurface.
- **P5 — Terminology returned (light)**: Kvartal⇄Parsel, Seksiya⇄Blok toggle buttons on the land page;
  choice persists; render-time tt()/deepTT translate dynamic UI (titles, cards, drawer labels, seksiya
  labels, modals) — historical data strings unchanged. 
- **P3 — Filtr → Sort tapıcı**: header button live only on land view; opens a panel with sort chips;
  picking one lists "kvartal — cərgə X–Y · N cərgə" hits (click → open quarter) and highlights/dims rows
  in the quarter row list. Elsewhere the dead button is hidden.
- **P4 — Lease data**: wizard step 1 İcarə block (haqq ₼/ha/il, müqavilə bitmə, ödəniş qrafiki); quarter
  card shows terms + amber expiry warning (<180 gün / keçib); demo lease data added (f1k3 expires
  2026-11-15 → warning visible).
- **P6 — Göllər wired**: wizard "Su mənbəyi" select (Registry göl siyahısı); quarter card shows the link;
  göl cards' "Suvarır" now aggregates real kvartal↔göl links (demo text stays with "qeyd yoxdur" suffix).
- **C11 — Per-material notes**: note input on every norm material row (+ interval records inherit);
  stored on the stock record, shown as amber sticky-note line in row-detail materials.
- **C13 — Journal link**: row-detail materials footnote links to Sahə işləri (consumption history lives
  in the journal; per-row consumption ledger deliberately NOT built — fake precision).
- **Bağ yaratma + onboarding**: "+ Yeni bağ yarat" in the farm switcher (modal: ad, bölgə; persists,
  audits, switches to the new bağ); empty bağ shows an onboarding card ("İlk kvartalı yarat" → wizard
  prefilled with that farm). kvOpen now presets the active farm.
- **Seqmentdə 2 sort**: planting into an occupied seksiya segment is allowed when tree count is entered
  manually (green info "yeni sort ƏLAVƏ yazılacaq"); rowSorts overlay APPENDS different sorts (same sort
  updates) — "24 Fuji + 16 Golden" per segment now enterable; without a manual count it stays a conflict.
- **Araya salma**: wizard step 1 "Sıra nömrəsi" — inserting renumbers later quarters in the fruit group
  (copy-on-write for demo ones), user materials' loc strings updated, history + audit rows; historical
  work-journal block names intentionally keep the old label.
- **Ağac itkisi**: leaf button on every planting row → loss modal (say ≤ mövcud, səbəb, tarix); records
  persist (userLosses), ekmeTreesOf subtracts (stock standing-tree rows follow), red "− N itki" chip on
  the row, audit action 'itki'. Row-map counts stay as recorded (loss is per-əkmə) — documented.
Audit finding parked in [[Backlog]]: the "Yeni anbar elementi" drawer never saved purchases (pre-existing).

## [2026-07-03] fix+audit | Audit journal date filter + Field-work deep review
- **Audit jurnalı** got the same date-range filter as the work journal: Tarix from–to (default = last
  month), "N / M qeyd" chip, Təmizlə, empty state. Infinite scroll dump is gone.
- **Field-work deep review** — three logic bugs found & fixed immediately:
  1. New work entry defaulted to a HARDCODED date (2026-06-18) both on first open and after each save —
     now defaults to today; post-save reset also keeps the selected bağ.
  2. Two material-take lines from the SAME stock row each passed the per-line stock check but could
     jointly exceed the stock — takes are now summed per source before allowing save.
  3. A crew of 0 workers could be saved (wage 0, "0 nəfər" record) — save now requires headcount > 0.
- Review findings needing an owner decision (reported in chat): monthly-salaried workers can't be marked
  in the entry form (only demo rows carry `monthly`); "bütün kvartal" plan quantities count unplanted
  rows too (capacity vs planted); pending (gözləyir) entries can't be cancelled/edited — 'ləğv' status
  exists in styling but nothing sets it; journal lacks kvartal/status filters; worker rate isn't
  prefilled from Registry categories.

## [2026-07-03] feat | Field-work package — material gate, monthly workers, planted plans, cancel, filters
Owner approved the whole review package ("he ele"):
- **Material gate (M)**: dərmanlama / gübrələmə / parsinka basdırma / iplə bağlama with NO material lines
  now shows an amber gate — save is blocked until materials are added OR "Materialsız davam et" is ticked
  WITH a mandatory reason (≥3 chars); the reason lands in every entry's plan text ("[materialsız: …]").
  Rationale: consumption trace matters (anbar, maya dəyəri, dərman tarixi), but hard-block would be wrong —
  material sometimes arrives outside the warehouse. Consumables-free tasks (budama, suvarma, yığım,
  scouting) stay unconstrained.
- **B1 — Monthly-salaried workers**: per-worker "aylıq" toggle in the entry form (rate input disabled,
  wage excluded from günəmuzd totals/splits); Registry categories with "Aylıq maaşlı" auto-set it;
  detail modal shows "aylıq maaşlı / —".
- **B2 — "Bütün kvartal" plans use PLANTED rows** (kvQtyFor got planted-aware branches for cərgə/ha/ədəd/
  metr; plantedRowsOf helper). Full-land tasks (Ot biçini) still use all rows. Fixes false "yarımçıq"
  when half the quarter is empty.
- **B3 — Pending entries can be cancelled**: × button next to Tamamla → reason-required modal; entry stays
  in the journal as 'ləğv' (paper-ledger), morning material takes fully return to anbar, audit
  "ləğv edildi" row. Completed entries remain immutable.
- **B4 — Journal filters**: kvartal + status selects joined the date range; Təmizlə resets all.
- **B5 — Rate prefill**: picking a worker category pulls its typical günəmuzd rate from Registry
  (still editable); "Aylıq maaşlı" categories flip the monthly toggle instead.

## [2026-07-03] fix | Owner round — configurable task catalog, worker row redesign, parsinka logic
- **Əməliyyat kataloqu konfiqurasiya olunandır** (owner: "sabah başqa bağa inteqrasiyada o hardan biləcək
  hansı iş material tələb edir? 0-dan qurulacaq kimi yanaş"): new Reyestr → **Əməliyyatlar** tab lists
  every task (base + user) with unit and a per-task **"Material tələbi"** toggle (persists, userTaskCfg);
  new task form (ad + vahid incl. müşahidə + material tələbi) → userTasks; work-entry task options and
  the material gate now read from this catalog, not hardcoded maps.
- **Worker row redesigned** (owner: "aylıq seçimi çox pisdir"): card layout — line 1: kateqoriya · say
  nəfər · sil; line 2: **[Günəmuzd | Aylıq maaşlı]** segmented switch; günəmuzd shows × rate ₼/gün + line
  total, aylıq shows "günəmuzd haqqı hesablanmır". No more cryptic inline "aylıq × 25 aylıq".
- **Journal/detail monthly display fixed**: all-monthly crews show "Aylıq maaşlı" (not "0 ₼ · 4×0 ₼");
  mixed crews show the günəmuzd breakdown + "N nəfər aylıq".
- **Parsinka «bütün kvartal» = qalan ehtiyac**: norma (10 m-ə 1 × cərgə uzunluqları) MINUS kvartalda
  mövcud sahədə-işlək parsinka → repeat-planting auto-plan is the remaining gap, 0 when fully done
  (manual qty still allowed for densification).
- **Təkrar/sıxlaşdırma material qeydi görünməz olmurdu**: when every row is already covered by same-name
  rowRange records, a new kvartal-wide record was hidden from every row's detail — now it spreads over
  the whole quarter as its own line (records stay separate lines per row, so "hansı cərgəyə nə qədər"
  reads record-by-record).
- **Follow-up (same day)**: material section now renders ONLY when a selected task requires materials
  (hidden section's leftover lines are ignored on save); "Aylıq maaşlı" workers hide the günəmuzd
  category select entirely — a fixed "Daimi işçi — aylıq maaşlı" label shows instead (who='Daimi briqada').
  Tomorrow's plan written at the top of [[Backlog]] (finance modules → C12/maya → live KPIs → mobile round).
→ [[Land Hierarchy]], [[Materials and Stock]], [[Plantings and Seasons]], [[Orchards and Land]],
[[Field Work]], [[Water Management]], [[Terminology Config]], [[Decisions]]

## [2026-07-03] fix | Owner round 6 — materials must not leak onto rows added later
Owner: "yeni salınmış cərgədə material qeydi aparmaq olmurdu axı — bu necə ora anker/məftil yazıb?"
Root cause: kvartal-level material records were allocated across ALL current rows, so editing a quarter
to add rows 61–65 silently spread the original (1–60) materials onto rows that never got any — and
diluted the real rows' shares.
- **Creation stamp**: every wizard material record now carries `rowRange:[1, rows-at-creation]` (norm
  aggregates AND custom rows without an explicit interval). Rows added later fall outside every range →
  honest empty state ("material qeydi yoxdur").
- **Range-aware allocation**: rowRange shares now split by row LENGTH within the range (Anker/Gripler by
  row count), with ≈ when the range mixes row lengths; range end clipped to current row count.
- **Capacity unified**: row-detail header tutum now uses the same source as the row list (group ağac/cərgə
  override if present, else geometry) — the ≈750 vs ≈43750 mismatch is gone (43750 was the owner's own
  group tpr entry; now it shows consistently and is visibly his to correct).
- Edit-mode step-4 banner states explicitly: rows added in edit get NO material records.
Legacy caveat: records created BEFORE this fix have no rowRange and still spread over all rows — owner
recreates test quarters anyway.

## [2026-07-03] fix | Owner round 7 — custom materials are per-row too (B6 resolved by usage)
Owner wrote 250 + rows 1–50 MEANING "hər cərgəyə 250" — the system read it as a range total (5/cərgə).
He was right that this contradicted the norm-material semantics, so **B6 is now resolved his way**:
- Custom material quantity is **/cərgə** everywhere (simple row AND intervals), same as norm materials;
  the green per-row field auto-computes the total ("= 12 500 ədəd · 50 cərgə") live; CƏMİ and saved
  record quantities are per×rows. Empty-state hint states "miqdar hər cərgəyə yazılır".
- **Wizard step 2 sanity warning**: if a group's "Ağac/cərgə" exceeds 2× the geometric capacity
  (len÷ağac arası), an amber note flags it ("yəqin cəm rəqəm yazılıb — bu xana hər cərgəyə düşən sayı
  gözləyir") — catches the 43750-on-a-750-capacity-row class of entry error at the source.

## [2026-07-04] feat | Böyük icra günü — maliyyə core-dan maya ekranına
Sahiblə səhər Q&A (nisyə tam dövrə, çəki-əsaslı maya, sort-lu yığım, sezon sərhədi, kassa=aktiv bağ,
capex=alışın təsnifatı) → bütün gün ardıcıl icra + canlı test raundları. `agri FMS.dc.html`-də:
- **Maliyyə core**: Gəlir/Məsrəf/Sərmayə/Kassa real qeyd + persist + kassa təsiri; nisyə→alacaq→«ödəniş al»
  (FIFO), «veriləcək»→borc; ləğv səbəblə (təsir avtomatik geri); overdraft HƏR yerdə bloklayır.
- **Kassa aktiv bağa bağlıdır**; köçürmə = «pul gətir/göndər»; məxaricdə səbəb məcburi.
- **Capex modeli**: mal alışı YALNIZ anbar formasından (miqdar+qiymət+təsnifat+ödəniş, MA-№) →
  Sərmayə/Məsrəf siyahılarına avto; «Yeni sərmayə» yalnız miqdarsız qoyuluşlar.
- **Reyestr sistemi**: hər kataloq select-i «+ Yeni əlavə et» → modal; aylıq işçi = şəxs qeydi
  (ad, soyad, vəzifə, maaş, ödəniş günləri) → yeni «İşçilər» tabı; günəmuzd qiyməti + vahid qısaltması məcburi.
- **Hədəf 3 səviyyə**: bütün bağ / meyvə bağı / kvartal(+cərgə); sort×cərgə uyğunsuzluğu bloklanır.
- **Vahid əməliyyat növünə bağlıdır** — qeyddə read-only çip (jurnal müqayisəsi qorunur).
- **Tamamla**: haqq verildi/veriləcək → avto Əmək məsrəfi (kvartala bağlı; veriləcək = İşçi borcu);
  «bağ salınmasıdır → Sərmayə»; yığım (kq) faktı MƏCBURİ sort bölgüsü ilə (fakt = cəm).
- **Toplu qiymət ekranı** (retro qiymət pul hərəkətsiz, priceOverrides) + anbar partiya birləşməsi.
- **Sezon sərhədi bağ üzrə** + **Maya paneli** (Məsrəf view): kvartal-sort cədvəli (yığım/hədəfli/ortaq
  pay/cəmi/maya 4-onluq) + bağ-sort yekunu; qrup xərcləri çəki ilə; material sərfi qiymətli qeydlərdən.
- **UI**: toast, modal scroll-lock, məcburi sahələrdə qırmızı *, 0-prefiks düzəlişi, Dashboard sahə KPI canlı,
  device-override düzəlişi.
Qalan: mobil raund, axtarış; Income xülasəsi hələ ≈0.37 statik maya istifadə edir (canlı maya-ya keçid
data yığılandan sonra). → [[Backlog]]

## [2026-07-05] audit+fix | Kənar iki-rollu audit → 2 kritik crash düzəldildi, roadmap təsdiqləndi
- **İki-rollu kənar audit** (QA tester + bağ-domen mütəxəssisi) bütün prototip + wiki üzrə aparıldı.
- **KRİTİK:** Məsrəf və Sərmayə drawer-ləri doldurulanda bütün app ağ ekrana düşürdü (07-04 overdraft
  dəyişikliyinin yan təsiri: `xcOk`/`srOk` hələ elan olunmamış `xcKassaOver`/`srKassaOver`-i oxuyurdu —
  TDZ; boş formada short-circuit gizlədirdi, sahələr dolan kimi partlayırdı). Overdraft sabitləri
  yoxlamadan yuxarı köçürüldü; canlı repro ilə təsdiqləndi.
- **Overdraft boşluqları bağlandı:** Tamamla-da «haqq verildi» kassa qalığını aşanda və pulu xərclənmiş
  nağd gəlirin ləğvində indi BLOK + qırmızı izah (çıxış yolu: bağlararası köçürmə) — «kassa mənfiyə
  düşməz» qaydası artıq avto-yollarda da işləyir.
- **Paste-mənfi** kvPnum/tpr səviyyəsində kəsildi (keydown qoruması paste-i tutmurdu).
- **Wiki sinxronu:** Backlog-dakı köhnəlmiş statuslar (toplu qiymət ☑, kapitallaşdırma ☑, mat-drawer
  kassa qeydi), Land Hierarchy «bağ create still future» sətri, Users & Roles-un «rollar icra olunur»
  iddiası (display-only həqiqəti yazıldı) düzəldildi.
- **[[Roadmap]] yaradıldı** (istifadəçi cavabları ilə təsdiqlənmiş fazalar): backend handoff hədəfi
  ≤2-3 ay; mobil rahatlıq sərt tələb (Faza 1); rol modeli — briqadir yalnız sahə işləri, maliyyə
  sahib-müdür (Faza 2); PHI data modeli backend spec-inə indidən (Faza 3). Açıq: reqressiya siyahısı,
  tərs tarix aralığı xəbərdarlığı.

## [2026-07-05] feat | Aylıq maaş axını — Roadmap Faza 1.1 bağlandı
Ən böyük domen boşluğu (aylıq işçi əməyi maya/mənfəətdə görünmürdü) bağlandı. `agri FMS.dc.html`:
- **Məsrəf səhifəsində «Aylıq maaşlar» kartı**: N aylıq işçi · ay · «X hesablanıb, Y qalır»; boş vəziyyətdə
  «İşçi əlavə et» Reyestr işçi modalını (Aylıq maaşlı preset) birbaşa açır.
- **«Maaş hesabla» toplu ekranı** (priceFix pattern-i): ay seçimi (type=month), işçi-işçi checkbox +
  bağ seçimi + [Ödənildi | Veriləcək] seqmenti, seçilən cəmi, bağ-bağ kassa overdraft BLOKU (ödənilməli
cəm > qalıq → qırmızı izah + «veriləcək/köçürmə» yolu).
- **Qeyd modeli**: hər işçi üçün ayrıca `xerc` qeydi — cat «Əmək», MS-№ ardıcıl, `sal:{key,month}`
  möhürü (eyni ay təkrar hesablanmır; ləğv olunmuş möhür sayılmır → ləğvdən sonra yenidən hesablamaq olar),
  `lines:null` → ümumi bağ xərci kimi maya hovuzuna çəki payı ilə; ödənilməmiş maaş Balanslarda borc
  («Ödə» ilə bağlanır); ləğv mövcud finCancel axını ilə işləyir.
- **Canlı E2E test** (iframe-də, snapshot-restore ilə storage qorundu): işçi yaradıldı → 800 ₼ maaş
  hesablandı → Əmək qrupu 9 800→10 600 ₼, maya hovuzu 1 500→2 300 ₼, dedup «Bu ay üçün hesablanıb —
  MS-004», modal üst-üstə qatları düzgün.
Qeyd: ödəniş günü gələndə avtomatik XATIRLATMA hələ yoxdur (payday sərbəst mətndir) — gələcək
iterasiya üçün qeyd olunur. Növbəti: [[Roadmap]] Faza 1.2 — canlı maya keçidi.

## [2026-07-05] feat | Canlı mayaya tam keçid — Roadmap Faza 1.2 bağlandı
Statik ≈0.37 ₼/kq demo rəqəmi sistemdən çıxarıldı («iki fərqli maya» ziddiyyəti bitdi). `agri FMS.dc.html`:
- **Gəlir xülasəsi**: maya və xalis marja artıq canlı qələndərilmiş (blend) mayadan — Σ sort xərci ÷ Σ yığım
  çəkisi (yalnız maya panelinə düşən „sizin“ qeydlər, farmMatch əhatəsi). Data yoxdursa «—» + izah;
  alt qeyd canlı əmsalı 4 onluqla göstərir. Köhnə «≈0.37 backend tərəfindədir» footnote silindi.
- **Mövsüm marjaları** (Əkmələr kartları): marja yalnız CARİ il + həmin bağ|sort üçün canlı maya varsa
  hesablanır; tarixi/demo mövsümlərdə saxta rəqəm əvəzinə «— maya qeydi yoxdur» (P8 fake-data prinsipi).
  İki-fazalı icra: plantings əvvəl render olunur, maya bloku hesablanandan sonra post-pass marjaları doldurur
  (TDZ-siz həll — blok yerdəyişməsi yox).
- **CUR_YEAR dinamikdir** (`NOW_YEAR = new Date().getFullYear()`): «2026 gözlənilən» KPI-sı və dashboard
  «təsdiqlənmiş · 2026» etiketləri ildən asılı — 2027-də sınma yoxdur (demo seasons-da 2027 olmadığı
  üçün «—» görünəcək — dürüst davranış).
- Köhnə statik `mayaKg`/`mayaTotal` sahələri və ölü exposures silindi; mövsüm kartı altındakı «≈ 0.37»
  izah mətni yeniləndi. Canlı yoxlama: Gəlir xülasəsi «—» + izah; 2023/24 kartlarında «— maya qeydi yoxdur».
Növbəti: [[Roadmap]] Faza 1.3 — mobil axın qısaltma (briqadir axını).

## [2026-07-05] feat | Mobil axın qısaltma, hissə 1 — «Son işi təkrarla» çipləri
Roadmap 1.3-ün ilk parçası. Briqadir müşahidəsi: eyni iş günlərlə təkrarlanır — ən baha addımlar
(kvartal seçimi, iş növü, briqada sətirləri, material mənbələri) hər gün eyni idi. `agri FMS.dc.html`:
- **Yeni iş qeydi drawer-inin başında yaşıl blok**: jurnalın son 3 unikal (iş növü + kvartal)
  kombinasiyası çip kimi (iş adı + kvartal · tarix · briqada). 1 toxunuş → forma doldurulur:
  bağ, kvartal, iş növü (vahidi ilə), briqada sətirləri (kateqoriya×say×qiymət/aylıq), material
  mənbələri (yalnız hazirda anbarda olanlar; miqdar boş — yeni günün sərfi). Tarix = bugün;
  həcm boş — fakt yeni günündür. Ləğv olunmuş qeydlər mənbə sayılmır.
- **Saxlamada toast**: «İş qeydi yaradıldı — Sİ-№» (çoxkvartallıda say).
- Canlı yoxlama: istifadəçinin öz jurnalından 3 çip yığıldı; çipə toxunuş kvartal=f1k1 + Qonaqkənddən
briqadasını prefill etdi (DOM-probe ilə təsdiqləndi).
Qalan (1.3 davamı): istifadəçi ilə real telefonda sürtünmə raundu — input ölçüləri/hit-target 44px,
drawer daxili skrol, Tamamla modalı toxunuş sayı. Növbəti: [[Roadmap]] 1.4 — C12 + partiya (FIFO).

## [2026-07-05] fix | «Son işi təkrarla» çipləri YİĞIŞDIRILDI — MVP sadəlik qərarı
İstifadəçi qərarı: «MVP üçündür, maksimum sadə olsun ki, çaşdırmasın — əlavə şeylərə ehtiyac yoxdur».
Çip bloku tam çıxarıldı (template + logic + exposure); saxlamadakı sənəd №-li toast qaldı — 07-04
toast konvensiyasına uyğundur. Qərar prinsip kimi [[Decisions]]-a yazıldı: mobil/axın rahatlığı işi
bundan sonra YALNIZ mövcud addımların yüngülləşdirilməsi ilə (yeni UI elementi yox).

## [2026-07-05] feat | C12 + partiya (FIFO) qiymət uçotu — Roadmap 1.4 bağlandı
MVP-sadəlik prinsipinə uyğun: yeni UI elementi YOX, mövcud nöqtələr gücləndirildi. `agri FMS.dc.html`:
- **Partiya modeli təsdiqləndi və görünən edildi:** hər alış ayrıca anbar sətridir (öz qiyməti ilə);
  götürmə konkret sətirdən gedir → sərf HƏMİN partiyanın qiyməti ilə mayaya düşür; default seçim ən
  köhnə partiyadır (FIFO). İş qeydində material seçiminin opsiyalarına qiymət əlavə olundu
  («Parsinka — anbarda 1185 ədəd · 4.50 ₼/ədəd» və ya «· qiymətsiz») — briqadir/mühasib hansı
  partiyadan götürdüyünü görür.
- **Qiymətsiz sərf artıq susqun deyil:** maya hesabında mənbəyi qiymətsiz olan sərflər toplanır və Maya
  panelində amber xəbərdarlıq çıxır: «Sezonda N material sərfinin mənbəyində alış qiyməti yoxdur —
  maya NATAMAMDIR: … Həll: Toplu qiymət ver». C12-nin əsas qorxusu («yarımçıq qiymət datası aldadıcıdır»)
  belə həll olunur: data yarımçıq ola bilər, amma aldatmır — özünü elan edir.
- Retro qiymətləndirmə yolu dəyişmədi: priceOverrides (Toplu qiymət, pul hərəkətsiz).
Canlı yoxlama: götürmə opsiyalarında «· qiymətsiz» suffiksi təsdiqləndi. Qalan anbar işləri: alış
qeydinin düzəlişi/ləğvi, sayım — [[Backlog]]. Növbəti: [[Roadmap]] 1.5 — çoxkvartallı material bölgüsü.

## [2026-07-05] fix | Çoxkvartallı işdə material bölgüsü — Roadmap 1.5 bağlandı (B9 məhdudiyyəti aradan qalxdı)
Əvvəl: çoxkvartallı işdə götürülən materialların hamısı İLK kvartal sətrinə bağlanırdı → sərf yalnız onun
mayasına düşürdü (əyinti). İndi (`opSave`): götürülən miqdar kvartal sətirlərinə BƏRABƏR bölünür —
haqq bölgüsü ilə eyni prinsip və eyni qəpik-dəqiq yuvarlaqlama (ilk N−1 = round2(cəm/N), sonuncu qalıq).
Hər jurnal sətri ÖZ payını daşıyır: Tamamla-da öz sərfi, ləğvdə öz qaytarımı; «sahədə işlək» sətri öz
kvartalının kvId/loc-u ilə yaranır → cərgə detalında düzgün kvartalda görünür. «Cərgə» xanası əvvəlki
kimi yalnız ilk kvartala aiddir (drawer qeydi yeniləndi). Canlı E2E (snapshot-restore ilə): 2 kvartal +
100 ədəd parsinka → mats [50]+[50], extraMatRows f1k1:50 / f1k2:50, toast «2 iş qeydi yaradıldı».
Növbəti: [[Roadmap]] 1.6 — alış qeydinin düzəlişi/ləğvi.

## [2026-07-05] feat | Alış qeydinin ləğvi — Roadmap 1.6 bağlandı (yeni UI YOX — mövcud modal genişləndi)
- Məsrəf («Material alışı» sətirləri) və Sərmayə («— anbar alışı» sətirləri) artıq × düyməsi daşıyır —
  mövcud maliyyə-ləğv modalı alışlara da baxir (finCancelAsk='buy:<matId>').
- Ləğv → userMaterials qeydinə `cancelled:{reason,who,when}` möhürü: anbar sətri siyahıdan çıxır,
  kassa/təchizatçı-borc təsiri avtomatik geri qayıdır (finLedger skip), Məsrəfdə sətir üstüxətli «ləğv»
  qalır (kağız-dəftər), Sərmayədən çıxır; audit «ləğv edildi» sətri.
- **Qoruma:** sahəyə götürmə olmuş (matDeltas≠0) partiya ləğv olunmur — qırmızı izah «əvvəl bağlı iş
  qeydlərini ləğv edin».
- **Qərar:** düzəliş formu QƏSDƏN yoxdur — ləğv + yenidən yaz ([[Decisions]]).
- Canlı E2E (snapshot-restore): alış MA-001 (10 əd × 5 ₼) → Sərmayə 254 150 → × + səbəb → 254 100-ə
  qayıtdı, cancelled möhürü yazıldı, sətir siyahıdan çıxdı.
Növbəti: [[Roadmap]] 1.7 — retro («köhnə qeyd») yolu gəlir/məsrəfə.

## [2026-07-05] feat | Retro «köhnə qeyd» yolu gəlir və məsrəfdə — Roadmap 1.7, FAZA 1 KOD TƏRƏFİ BİTDİ
Anbar alışındakı «Köhnə qeyd — pul hərəkəti yoxdur» yolu Gəlir və Məsrəf drawer-lərinə də gəldi
(ödəniş seqmentində 3-cü düymə). Semantika: qeyd siyahılara, cəmlərə və MƏSRƏFDƏ MAYAYA düşür
(sezon sərhədi ilə), amma kassaya və borc/nisyəyə TOXUNMUR; overdraft bloku retro-da tətbiq olunmur;
belə gəlirin ləğvi də kassa yoxlamasından keçmir. Jurnal göstərişi: gəlirdə ödəniş niani «köhnə qeyd»,
məsrəfdə status «köhnə qeyd» (boz). Motiv (R2 domen auditi): real sahib çox vaxt cibindən ödəyib sonra
yazır — retro yol olmasa ya saxta mədaxil yazılacaqdı, ya qeyd atılacaqdı.
Canlı yoxlama: 250 000 ₼ məsrəf (kassadan artıq) — normal rejimdə BLOK, «Köhnə qeyd» seçiləndə saxlama
açıldı. **Faza 1 yekunu:** 1 (aylıq maaş), 2 (canlı maya), 4 (C12/FIFO), 5 (çoxkvartallı material),
6 (alış ləğvi), 7 (retro) ☑; 3 (telefon raundu) istifadəçi ilə birgə qalır. Növbəti: [[Roadmap]] Faza 2.

## [2026-07-05] feat | Rol-əsaslı UI (əsas hissə) — Roadmap F2-8
C-4 cavabının icrası (briqadir sahə işlərini özü yazır, maliyyə sahib-müdürdə). `agri FMS.dc.html`:
- **Operator rolu** (login e-poçtundan): nav yalnız **Sahə işləri + Materiallar & Anbar**; girişdə ilk
  ekran Sahə işləri; Materiallar-da «Anbar elementi əlavə et» gizli (baxış + götürmə iş qeydindən).
- **Tamamla-da haqq addımı Operator-dan çıxarıldı**: verildi/veriləcək seqmenti və capex checkbox-u
  gizli; haqq avto «veriləcək» (işçi borcu) düşür, izah sətri göstərilir — ödənişi sahib/müdür
  Kassa & Balanslarda «Ödə» ilə bağlayır.
- **Header profili dinamikləşdi** (statik «Elçin Şəfa/Sahib» idi): ad, rol, inisiallar logindən.
- Canlı yoxlama: resad@ (Operator) → 2 bəndli nav, Sahə işləri açılır, alış düyməsi yox, header «Rəşad
  Hüseynov · Operator». Bağ scope + əsl enforcement backend-də ([[Roadmap]] Faza 4).
Növbəti: F2-9 — Excel (.xlsx) + CSV ixrac.

## [2026-07-05] feat | CSV ixrac — Roadmap F2-9 («İxrac» drawer-i mock idi, real oldu)
«Mat drawer saxlamırdı» sinfinin son nümunəsi bağlandı: Dashboard/Audit-dəki İxrac drawer-i heç nə
etmirdi. İndi: 4 hesabat tipi — **Maliyyə qeydləri** (docNo/növ/tarix/bağ/kateqoriya/tərəf/məbləğ/ödəniş
status/qeyd), **Sahə işləri jurnalı** (plan/fakt/fərq/briqada), **Maya cədvəli** (kvartal-sort), **Audit**.
CSV UTF-8 BOM + ';' — Excel azəri hərflərlə birbaşa açır (C-5: Excel+CSV; native .xlsx backend-də).
Drawer-də canlı sətir sayı hinti; yükləmə audit-ə «ixrac» sətri yazır; toast. Canlı yoxlandı (tip seçimi
→ hint yeniləndi → yükləmə + toast). Növbəti: F2-10 tarix qaydaları.

## [2026-07-05] fix | Tarix cross-check qaydaları — Roadmap F2-10 (əsas hissə)
R1/R2 auditlərinin «domen tarix yoxlamaları yoxdur» tapıntısına minimal-blok cavab (toast-guard, yeni UI yox):
- **Əkmə (plantSave):** tarix > bu gün → BLOK + toast («əkmə tarixi gələcəkdə ola bilməz») — retro qeyd
artıq əkilmiş bağ üçündür.
- **İş qeydi (opSave):** «Məhsul yığımı» sətri olan qeyddə iş tarixi həmin kvartalın ən erkən əkmə
tarixindən (plantDateIso, yoxdursa plantYear-01-01) əvvəldirsə → BLOK + toast.
Gələcək-tarixli iş PLANI qəsdən bloklanmır (sabaha plan yazmaq realdır). Inline-izahlı xəbərdarlıq
UI-ları və tam qayda kataloqu backend spec-ə ([[Roadmap]] Faza 4 — server təkrarı məcburi).
Növbəti: F2-11 axtarış.

## [2026-07-05] feat | Qlobal axtarış — Roadmap F2-11 (header xanası dekorativ idi, real oldu)
Header axtarışı (≥2 hərf) 8-ə qədər hit göstərir: kvartallar (→ Bağlar & Torpaq + seçim), əkmələr
(→ Əkmələr + sort filtri), materiallar (→ Anbar), iş qeydləri sənəd №/iş/kvartal üzrə (→ jurnal +
detal modalı), maliyyə qeydləri (→ aid səhifə), müştəri/təchizatçı (→ Reyestr). Hitə klik xananı
təmizləyib keçid edir. Operator-a yalnız Sahə işləri + Anbar hitləri çıxır (rol modeli ilə uzlaşıq).
Backloqdakı son «Bu gün» bəndi (axtarış) bağlandı. Canlı yoxlama: «parsinka» → anbar hitləri yerləri ilə.
Növbəti: F2-12 anbar sayım/inventarizasiya.

## [2026-07-05] feat | Anbar sayımı / inventarizasiya — Roadmap F2-12
Klassik stoktake: fiziki sayı sistem qalığı ilə tutuşdurulur. Hər «Anbarda» material sətrində «Sayım»
düyməsi (clipboard-check) → modal: solda sistem qalığı (dəyişməz), sağda fiziki sayım input-u. Fərq
canlı göstərilir — uyğun (yaşıl) / əskik (qırmızı «anbardan siləcək») / artıq (mavi «əlavə olunacaq»).
Fərq VARSA səbəb məcburidir (≥3 hərf — ləğv/finCancel ilə eyni konvensiya); uyğunda səbəb istənmir.
Tətbiq: əskik → partiyalardan FIFO (köhnədən) silinir (matDeltas mənfi, Math.max(0) qoruması var);
artıq → ilk partiyaya (mövcud qiymətlə) əlavə. **Pula TOXUNMUR** — material alışda onsuz da məsrəf/
capex kimi yazılıb; sayım yalnız fiziki qalığı düzəldir (sahib «balanslar qeydlərdən törəyir» +
R2 auditi). Hər sayım (uyğun olsa belə) Audit jurnalına düşür: «2685 → 2600 · əskik 85 · səbəb: …».
Əhatə qərarı: yalnız «Anbarda» vəziyyəti sayılır — sahədəki materiallar və ağaclar əkmə/iş qeydlərindən
törəyir, onları sayımla dəyişmək ikinci həqiqət mənbəyi yaradardı. Rol: yalnız sahib/müdür; operatorda
düymə gizli (alış düyməsi ilə eyni qapı). Canlı yoxlama (sahib): Parsinka Anbarda 2685→2600 (əskik 85,
səbəb «qışda külək dirəkləri sındırdı») → cəm düşdü, audit yazıldı, kassa/gəlir toxunulmadı; uyğun (2600)
→ səbəbsiz saxlandı; artıq (2750) → mavi banner + səbəb tələbi. Operator: 0 Sayım düyməsi (təsdiqləndi).
Növbəti: F2-13 «təmiz başlanğıc» (aşağı prioritet) — yaxud istifadəçi işarəsi.

## [2026-07-05] fix | Axtarış-anbar dil uyğunsuzluğu (istifadəçi tapıntısı)
İstifadəçi tutdu: axtarış «Parsinka» üçün 7 ayrı hit tökürdü (15, 1500, 1170 ədəd...) — bunlar XAM
partiya sətirləri idi; anbar səhifəsi isə partiyaları ad üzrə birləşdirib «2 685 ədəd» göstərir →
dropdown-dakı qeydlər səhifədə «tapılmırdı». Düzəliş: axtarış materialları ad+vəziyyət üzrə cəmləyir
(səhifənin qruplaşdırması ilə eyni), sub-da vəziyyət etiketi + cəm + yerlər; hitə klik → Materiallar
səhifəsi + həmin vəziyyət filtri + sətir açıq (expandedMat). Yoxlama: «Anbarda · 2 685» hiti →
səhifədə eyni rəqəm, sətir açıq. Dərs: yeni görünüş qurulanda mövcud səhifənin AQREQASİYA dili ilə
danışmalıdır — xam data strukturu ilə yox.

## [2026-07-05] fix+audit | Faza 0 bağlandı — tərs tarix xəbərdarlığı + 34-bəndlik reqressiya; Handoff skeleti
Path A («bağla və hazırla») istifadəçi ilə razılaşdırıldı və icra olundu:
- **Tərs tarix aralığı xəbərdarlığı**: iş jurnalı və Audit jurnalı filtrlərində başlanğıc > son olduqda
  qırmızı «Aralıq tərsdir» çipi (`fwRangeBad`/`audRangeBad`); blok yox — filtr onsuz da boş nəticə verir,
  çip səbəbi izah edir. `agri FMS.dc.html`.
- **[[Regression Checklist]] yaradıldı və TAM icra olundu** (iframe-də skriptlə, storage snapshot-restore ilə):
  16 axın, 34 yoxlama — **30 PASS, 4 FAIL-ın hamısı test skriptinin öz səhvi, app bugu 0, JS xətası 0**.
  Yol boyu SÜBUT olunanlar: K1/K2 TDZ crash qayıtmayıb (Məsrəf/Sərmayə overdraft məbləğləri ilə dolduruldu),
  overdraft bloku «BLOKLANIB» mətni ilə işləyir, əkmə konflikt qoruması dolu cərgəni blokladı (skriptin
  «boş cərgə» seçimi səhv idi — düzgün davranış), fakt<plan → avto «yarımçıq» (dizayn üzrə), gələcək-tarixli
  əkmə toast-la bloklandı, retro əkmə yeni kvartala yazıldı, sayım auditə düşdü (pula toxunmadı), maaş
  hesablama sal-möhürlə MS-№ yaratdı, CSV ixrac + audit izi, axtarış aqreqasiyalı hitlər, Operator rol
  modeli (2 modul + gizli alış/sayım). Bir boşluq: işçi-ŞƏXS modalı skript preset səhvinə görə bu raundda
  əhatə olunmadı (səhər canlı test edilmişdi) — checklist-də qeyd olundu.
- **[[Backend Handoff]] skeleti yaradıldı** (Roadmap №19, dil: AZ — oxucu backend dev): 10 varlıq modeli,
  **R-01…R-22 qayda kataloqu** (kassa/maya/anbar/torpaq/tarix/iz/rol/giriş), 5 əsas axın, server-təkrar
  tələbi, PHI data modeli üçün yer. Qalır: sahə-sahə cədvəllər, axın diaqramları, API eskizi.
- Wiki sinxronu: Backlog (Faza 0 bağlı), Roadmap (Faza 0 ✅, №19 skelet), index (2 yeni səhifə).
Növbəti: [[Backend Handoff]]-un genişlənməsi (sahə cədvəlləri) və ya istifadəçi ilə telefon raundu (Roadmap 1.3).

## [2026-07-05] fix | Briqada adları təchizatçı siyahısına sızırdı (istifadəçi tapıntısı)
İstifadəçi anbar alışı formasında təchizatçı siyahısında «Həmyəlidən gələnlər 4 nəfər» və
«Qonaqkənddən 4 nəfər» gördü. Kök səbəb: `regSuppliers` kataloqu BÜTÜN məsrəf/sərmayə qeydlərinin
`party`-sini özünə çəkirdi — Tamamlamada yaranan avto əmək-haqqı qeydlərinin party-si isə briqada
mənbəyidir (kateqoriya + say). Düzəliş: kataloq törəməsi əmək tərəflərini süzür — `auto`/`wkr` möhürlü
avto qeydlər, `sal` möhürlü maaş qeydləri, «Əmək» və «Bağ salınma işçiliyi — podratçı» kateqoriyaları
kataloqa düşmür. Data migrasiyası lazım olmadı (törəmə-vaxtı filtr). Canlı yoxlama: siyahı 8 bəndə
düşdü, yalnız real təchizatçılar (Trans Logistik kimi legit expense-tərəfləri qalır). Demo «Brigada —
A/B bloku» sətirləri də («Əmək») artıq görünmür. Qeyd: müştəri kataloqunda analoji risk yoxdur —
gəlir tərəfi həmişə müştəri select-indən gəlir. → [[Registry]], [[Backend Handoff]] R-katalouna
namizəd: «kataloqlar maliyyə qeydlərindən yox, reyestrdən qidalanır» prinsipi backend-də sərtləşməlidir.

## [2026-07-05] feat | Anbar bağ-bağ ayrıldı (istifadəçi tələbi)
İstifadəçi: «hansı bağı seçirəm, eyni anbarı görürəm — hər biznesin anbarı ayrı olmalıdır». Haqlıdır —
kassa=bağ prinsipi ilə ziddiyyət idi (iki bağ ayrı bölgələrdədir). `agri FMS.dc.html`:
- **Model**: hər material sətri `farm` daşıyır; `matFarmOf` törəməsi: farm → kvId-nin bağı → buy.farm →
  null (köhnə sətirlər — hər yerdə görünür, təxmin-miqrasiya YOX); törəmə ağac sətirləri kvartalın bağını alır.
- **Demo data**: baseMaterials 17 sətrin hamısı bağ-stamplı; «Mərkəzi anbar» → «Quba anbarı» / «Şamaxı
  anbarı» (Məftil 3200 + Ting üzüm → Şamaxı; qalan anbar stoku → Quba).
- **Süzgəclər**: Materiallar səhifəsi (qruplar + vəziyyət sayğacları), axtarış aqreqasiyası, sayım
  (matCountOpen) — hamısı seçilmiş bağa; sayım «Bütün bağlar»da GİZLİ (bir fiziki anbar bir dəfəyə sayılır).
- **Axınlar**: yeni alış aktiv bağın anbarına (farm + loc yazılır); iş qeydinin material mənbələri yalnız
  öz bağının anbarı; ting stoku/çıxımı əkmənin bağına görə.
- Canlı yoxlama (7 assert, JS-ERR 0): f1↔f2 anbar məzmunu ayrıldı, «Bütün bağlar»da 6 Sayım düyməsi → 0,
  f1 iş qeydində Ting (üzüm) mənbə kimi çıxmır. Qeyd: istifadəçinin köhnə bağsız test alışları (retro)
  hər iki bağda görünür — sənədləşmiş fallback; silib yenidən yazmaqla təmizlənir.
- Anbarlar arası köçürmə axını QƏSDƏN əlavə olunmadı (MVP sadəlik) — [[Decisions]]-a yazıldı.
→ [[Materials and Stock]], [[Backend Handoff]] (R-23), [[Decisions]]

## [2026-07-05] fix | Boş bağda satış xəbərdarlığı + «Köhnə qeyd» düymələrinin itmiş stili (istifadəçi sualları)
İki istifadəçi sualı, iki tapıntı (`agri FMS.dc.html`):
- **«Məhsulum yoxdursa necə satış edə bilirəm?»** — Domen cavabı: bloklamaq SƏHV olardı — retro
  onboarding (əkmələr hələ yazılmayıb, köhnə satışlar yazılır) və qeyri-məhsul gəliri (budama odunu,
  material satışı) real praktikadır; məhsul stoku modeli MVP-də yoxdur (soyuducu/çeşidləmə təxirdə),
  ona görə satış yığıma yalnız YUMŞAQ tutuşdurulur (mövcud giWarn konvensiyası). Amma boşluq var idi:
  heç əkməsi olmayan bağda (istifadəçinin «Test» bağı) heç bir siqnal çıxmırdı və «Digər məhsul…» yolu
  giWarn-dan tam yayınırdı. İndi: əkməsiz bağda amber xəbərdarlıq — «bu bağda əkmə qeydi yoxdur —
  bağı düzgün seçdiyinizi yoxlayın» (blok yox). Yığım-üstü satış xəbərdarlığı olduğu kimi qalır.
- **«Köhnə qeyd» düyməsi boz-default görünürdü** — səbəb: 1.7 sessiyasında `giPayRetroStyle` və
  `xcRetroStyle` hesablanmışdı, amma renderVals-dan EXPOSE olunmamışdı → şablon hole boş → düymə
  brauzerin default stilində. Hər ikisi exposure-a əlavə olundu. Canlı yoxlama (3 assert, JS xətası 0):
  düymə öz stilini aldı, seçiləndə yaşıl olur, boş bağ xəbərdarlığı çıxır.
Dərs (Regression Checklist üçün): yeni template hole = exposure yoxlaması; «hole boşdursa default
görünüş» sinfi xətalar gözlə tutulmur — DOM-probe lazımdır.

## [2026-07-05] fix | İstifadəçi raundu: «Digər məhsul» şəffaflığı, köhnə anbar sətirləri, işçi=bağ
Üç istifadəçi tapıntısı (`agri FMS.dc.html`):
- **«Digər məhsul» satışı** («xeyrim nədi, maya nə idi?»): sərbəst yazılan ad əkmə/yığım qeydlərinə
  bağlanmır → maya və sort-mənfəət hesabına düşmür (yalnız gəlir cəmi + kassa). Bloklamırıq (retro
  qeyd + qeyri-məhsul gəliri real praktikadır, məhsul stoku modeli MVP-də yoxdur) — amma indi formada
  bunu AÇIQ deyən amber xəbərdarlıq çıxır. Məhsul-stok üzləşməsi backend fazasının işidir (Handoff §5-ə
  namizəd).
- **Köhnə bağsız anbar sətirləri** Test bağında görünürdü («heç nə olmamalıdır axı») — əvvəlki
  «hər yerdə görün» fallback-i istifadəçi rədd etdi. İndi bağı bilinməyən sətirlər DEFAULT olaraq
  f1-ə (Quba) düşür; yeri səhvdirsə yol: sayımla sıfırla + düzgün bağda yenidən yaz. «3 qeyd / 2
  material» qarışıqlığı izah olundu: qeyd = partiya sətri (2 Parsinka partiyası + 1 turba).
- **İşçi bağa bağlandı** («Qubada əlavə etdiyim işçi o biri bağda da görsənir, kassaya təsir edir»):
  işçi qeydi yaradılanda aktiv bağa stamplanır; maaş kartı, «Maaş hesabla» siyahısı və Reyestr
  İşçilər tabı seçilmiş bağa görə süzülür (sətirdə bağ etiketi görünür); maaş sətrinin kassa
  default-u işçinin öz bağıdır. Köhnə bağsız işçilər f1-ə düşür — istifadəçinin işçisi məhz Qubada
  yaradılmışdı, düzgün yerə oturdu.
Canlı yoxlama: 5/5 PASS, JS xətası 0 (Test anbarı 0 qeyd; Quba köhnə sətirləri saxlayır; Test-də
maaş kartı boş; Qubada dolu; «Digər məhsul» xəbərdarlığı çıxır).

## [2026-07-05] fix | Maaş sətrindəki bağ seçimi çıxarıldı — kassa=bağ qaydasının dəliyi bağlandı
İstifadəçi tutdu: «Qubadakı işçinin maaşını Şamaxı bağını seçərək onun kassasından ödəyə bilirəm —
bu nə qədər düzgündür?» Düzgün DEYİL [təsdiq]: (a) Şamaxının maya hovuzuna Qubanın əməyi düşərdi —
maya əyintisi; (b) bağlararası borc münasibəti qeydsiz ötüşərdi — «kassa=bağ, çatışmazlıq köçürmə
ilə» qaydasından yayınma yolu idi. Seçim işçilər bağsız olan dövrün qalığı idi (dünən işçi bağa
bağlandı, seçim isə qalmışdı). Düzəliş: maaş sətrində bağ SELECT-i yoxdur — maaş HƏMİŞƏ işçinin öz
bağının kassasından çıxır / borcuna düşür; sətirdə oxunaq çip («X kassası · qalıq …»), modal izahı
yeniləndi. Kassa çatmırsa mövcud yol: «veriləcək» və ya bağlararası köçürmə (overdraft bloku artıq
bağ-bağ işləyirdi). Canlı yoxlama: 3/3 PASS, JS xətası 0. → [[Backend Handoff]] R-01/R-02 əhatəsinə
maaş axını da daxildir; [[Decisions]].

## [2026-07-05] feat | Məsrəfdən birbaşa ödəmə + «Veriləcəklər» zolağı (istifadəçi istəyi)
İki istək bir həlldə (`agri FMS.dc.html`):
- **Sətirdən ödəmə**: Məsrəf siyahısında «veriləcək» statuslu istifadəçi qeydlərinin yanında yaşıl
  «Ödə» düyməsi — Kassa & Balanslardakı EYNİ ödəniş modalı açılır (yeni forma yox); max = tərəfin
  CANLI verəcək balansı (ödənişlər tərəf üzrə FIFO işlədiyi üçün qeyd-səviyyə qalıq ayrıca izlənmir;
  balans 0-dırsa düymə çıxmır — qeyd faktiki bağlanıb).
- **«Veriləcəklər» zolağı** Məsrəf səhifəsinin başında: bütün ödənilməmiş qeyri-müştəri borcları
  (təchizatçı + işçi) tərəf-tərəf çiplərlə — ad · tip · məbləğ · «Ödə»; cəm göstərilir. Motiv:
  istifadəçinin Nəqliyyat qrupundakı borcu siyahının dərinliyində itirdi. Balans tərəf üzrədir
  (bütün bağlar) — çip mətnində qeyd olunub.
Canlı yoxlama: 3/3 PASS, JS xətası 0 (zolaq görünür; Ödə → payAsk dir=out, max=100 — istifadəçinin
öz işçi borcu). Sərmayə siyahısına eyni düymə istənilsə əlavə oluna bilər (soruşulacaq).

## [2026-07-05] fix | «Veriləcək» nişanı ödənişlə İNTEQRASİYA olundu (istifadəçi tapıntısı)
İstifadəçi Bəxtiyarın maaş borcunu Kassada ödədi — Məsrəf sətri yenə «veriləcək» göstərirdi. Kök
səbəb: ödənişlər TƏRƏF üzrə bağlanır (balans canlıdır), sətir nişanı isə qeyddəki köhnə `paid:false`
bayrağından oxunurdu — qeyd dəyişməzdir (kağız-dəftər), nişan isə köhnəlirdi. Düzəliş: nişan artıq
TÖRƏMƏDİR — tərəfin canlı verəcək balansı qeydlərə FIFO (köhnədən) bölüşdürülür: tam örtülən qeyd
«ödənilib» (+ sub «ödənişlə bağlanıb»), yarı örtülən «qismən», qalan «veriləcək»; tam örtülənlərdə
«Ödə» düyməsi çıxmır. Bölgü bazasına xerc/sərmayə borc qeydləri + nisyə anbar alışları daxildir
(tərəfin bütün borc mənbələri — pay səhv qeydə düşməsin). Qeydin özü yenə dəyişmir. Məhdudiyyət
[sənədli]: demo seed balansı olan tərəflərdə (məs. AgroKimya) ödəniş əvvəl seed borcunu «yeyir» —
istifadəçi qeydi konservativ olaraq veriləcək qalır. Canlı yoxlama: 3/3 PASS (MS-005 ödənilib,
MS-006 veriləcək+Ödə, JS xətası 0). Sərmayə siyahısının note-daxili «veriləcək» mətni hələ köhnə
bayraqdan gəlir — istifadəçidən Sərmayə üçün də istənilsə, eyni allokator tətbiq olunacaq.

## [2026-07-05] fix | Ödənilmiş borc qeydinin ləğvi BLOKLANDI (istifadəçi sualı)
İstifadəçi: «pul ödəniləndən sonra × etmək olur — bu nə qədər düzgündür?» Düzgün DEYİL: borc qeydi
ləğv olunsa, ona edilmiş ödəniş ortada qalır — tərəf balansı süni artıya düşür, kassadan çıxmış pul
isə geri qayıtmır (ödəniş qeydi ayrıca yaşayır). Düzəliş: ləğv modalında yeni qoruma —
`_fcPaidTouched`: borcuna ödəniş düşmüş (tam və ya qismən, _debtAlloc üzrə) xerc/sərmayə qeydi və
nisyə anbar alışı birbaşa ləğv olunmur; qırmızı izah + təsdiq düyməsi deaktiv (fcOver pattern-i —
gəlir-overdraft və toxunulmuş-partiya qoruması ilə eyni sinif). Çıxış yolu mətndə: səhv ödənişi
əvvəl Kassada əks əməliyyatla düzəlt, sonra qeydi ləğv et. Ödənməmiş qeydlərin ləğvi dəyişməyib.
Canlı yoxlama: 3/3 PASS (MS-005 ləğvi bloklu + düymə deaktiv; MS-006 ləğvi açıq; JS xətası 0).
Qeyd: ÖD (ödəniş) qeydlərinin öz ləğv axını MVP-də yoxdur — [[Backlog]] namizədi.

## [2026-07-05] feat | ÖD (ödəniş) qeydinin ləğvi — «əvvəl ödəniş, sonra sənəd» dövrəsi tamamlandı
İstifadəçi sualına araşdırma (Xero/Clio: ödənişli sənəd silinmir — ƏVVƏL ödəniş çıxarılır) → (b) yolu
təsdiqləndi və quruldu. `agri FMS.dc.html`:
- **Model**: `finPays()` = aktiv ödənişlər (ləğvlilər süzülür — ledger/balans/nisyə/kassa təsiri avto
  geri qayıdır, hamısı törəmədir); `finPaysAll()` = tam siyahı — ÖD-№ nömrələnməsi buradan (№ təkrar
  istifadə olunmur), paySave da tam siyahıya yazır (ləğvlilər storage-dan itmir).
- **UI**: Ödəniş tarixçəsində istifadəçi ödənişlərinin yanında × — mövcud maliyyə-ləğv modalı
  (`finCancelAsk='pay:<id>'`): səbəb məcburi, ləğvli sətir üstüxətli + «ləğv: səbəb» qırmızı qeydi.
- **Qoruma**: «ödəniş al» (giriş) ləğvi kassa qalığını aşarsa BLOK (pulu xərclənmiş gəlir ləğvi ilə
  eyni pattern); «ödə» (çıxış) ləğvi sərbəst — kassaya pul qayıdır.
- **Zəncir işləyir**: ödəniş ləğvi → borc yenidən açılır (Veriləcəklər zolağı + sətir «veriləcək»
  qayıdır, _debtAlloc törəmə) → indi qeydin özü ləğv oluna bilər (əvvəlki turda qoyulmuş blok azad olur).
Canlı E2E (snapshot-restore ilə): ÖD-009 (Bəxtiyar 600 ₼) ləğv → möhür + toast, balans −600 yenidən,
MS-005 «veriləcək», tarixçə üstüxətli, audit sətri — 5/5 PASS, JS xətası 0. Yol boyu tapılan mötərizə
balansı xətası dərhal düzəldildi. → [[Decisions]] («ləğv + yenidən yaz» prinsipi indi ödənişlərə də
şamildir), [[Backend Handoff]] R-13 ailəsi.

## [2026-07-07] feat | A1 — kiçik dəstə: icarə tarixləri, «+ əlavə et» mövqeyi, anker/gripler, cinsiyyət
2026-07-07 istifadəçi paketi ([[Backlog]] A1–A8; qərarlar [[Decisions]] 2026-07-07 bloku). `agri FMS.dc.html`:
- **İcarə iki tarixli (№1)**: wizard addım 1-də «Müqavilə başlayır» + «bitir» (2×2 grid); başlama > bitmə →
  qırmızı xəta + addım saxlanmır (`kvLeaseBad`, kvStepOk-a bağlı, TDZ-siz — kvf-dən birbaşa). Kvartal kartı
  «müqavilə: başlama → bitmə» göstərir (`leaseTermStr`); bitmə xəbərdarlığı (180 gün) dəyişmədi. Demo icarə
  kvartallarına (f1k2/f1k3/f2k1/f2k2) başlama tarixləri verildi; kvartalMeta/kvSave/kvOpenEdit leaseStart daşıyır.
- **«+ əlavə et» sonuncu sətrin altında (№4)**: iş qeydi drawer-ində İşçi/Kvartal/Material düymələri başlıqdan
  siyahının altına köçdü (tam-en kəsik-xətli düymə); wizard «Əlavə materiallar» və əkmə «İnterval əlavə et» də.
  Qrup/seksiya/xərc-sətri düymələri onsuz da aşağıda idi. Səbəb: 50 sətir əlavə edəndə yuxarı scroll əziyyəti.
- **Anker/gripler seksiya-düzgün (№11, sahib izahı)**: avto-default anker = 2 × seksiya sayı (hər seksiyanın
  başı+sonu; seksiyasızda 2), gripler = məftil sırası × seksiya sayı (hər seksiyanın məftili ayrı) — yeni
  `kvSegCount(len,f)` cərgənin çatdığı seksiyaları sayır (clip-uyğun). Giriş əvvəlki kimi SAYLA, redaktə olunur;
  yalnız avto düstur dəyişdi. Reyestr cədvəli + wizard izah mətni yeniləndi. Köhnə/demo qeydlər toxunulmadı.
- **Cinsiyyət (№3)**: işçi ŞƏXS modalında məcburi Kişi/Qadın seçimi (`cins`, Reyestr İşçilər sətrində görünür);
  iş qeydinin briqada sətrində istəyə bağlı [Kişi|Qadın] seqmenti (təkrar klik ləğv edir) — kişi/qadına fərqli
  qiymət verilə bilər deyə, amma qiymətə AVTO təsir yoxdur (sahib qərarı: qiymət sətirdə əllə). Detal modalında
  «· Kişi/Qadın» suffiksi. Jurnal/maya axınlarına təsir yoxdur (gender yalnız məlumatdır).

## [2026-07-07] feat | A2 — kvartal wizard TƏRS axını: ağac sayı → uzunluq (R-29)
«Uzunluq əsas, ağac törəmə» qaydası sahib istəyi ilə tərsinə çevrildi. `agri FMS.dc.html` addım 2:
- Sahə sırası: Cərgə sayı → **Ağac/cərgə** → Uzunluq (m, «avto» etiketli yaşıl xana). Ağac sayı yazılan kimi
  uzunluq placeholder-i avto rəqəmi göstərir (ağac × ara məsafə, 1 onluq); xana boş qalsa saxlanan dəyər avto olur.
- Uzunluq redaktə olunandır; əl ilə yazılan uzunluq saya sığmırsa (tutum = round(len÷ara) < ağac sayı) qrupda
  QIRMIZI xəta + «Növbəti» bloklanır (`kvLenBad` → kvStepOk). Mətn: «X m ara ilə N ağac minimum Y m tələb edir…».
- Köhnə yol işləyir: yalnız uzunluq yazılsa ağac təxmini əvvəlki kimi (≈ badge). Köhnə 2× «cəm rəqəm» amber
  xəbərdarlığı yeni formada yaşayır: uzunluq avto >500 m çıxanda «CƏM yox, hər cərgəyə düşən say» qeydi
  (lenBad onu 1×-də sərt blokla əvəz etdiyi üçün köhnə şərt ölü qalırdı).
- kvVG effektiv uzunluqla qurulur → seksiya (addım 3), materiallar (addım 4), sahə/ağac xülasəsi və kvSave
  avto-uzunluğu görür; saxlanan rowGroups həmişə konkret len daşıyır — köhnə kvartallara toxunulmur.
Hər iki addım canlı yoxlamaya göndərildi (verifier). → [[Decisions]] 2026-07-07, [[Backend Handoff]] R-29.

## [2026-07-07] feat | A3 — sahə işi modeli: plan KƏMİYYƏTSİZ, sərf yalnız Tamamlamada (R-10/R-11 yeniləndi)
Ən böyük model dəyişikliyi — «say olmadan saxlama bloklanır» (2026-07-02) və səhər götürmə dövrəsi sahib
qərarı ilə əvəz olundu. `agri FMS.dc.html`:
- **Səhər planı**: iş növü + kvartal + briqada + təsvir. Kəmiyyət xanası, «Bütün kvartal», AKEA qırmızı qeydi,
  material bölməsi və material qapısı — hamısı səhər formasINDAN ÇIXDI. opSave artıq anbara toxunmur
  (matDeltas/extraMatRows yazılmır); yeryığım tarix qaydası (F2-10) qalır; haqq bölgüsü dəyişmədi.
- **Tamamla**: fakt kəmiyyəti (+yığımda sort bölgüsü) + YENİ «Material sərfi — birbaşa anbardan» bölməsi:
  partiya seçimi (qiymət görünür, default ən köhnə — FIFO), sərf ≤ anbar qalığı (eyni partiyadan CƏMLƏ),
  sərf matDeltas ilə anbardan düşür, qeydə mats{taken=used} yazılır → maya axını (used×partiya qiyməti)
  DƏYİŞMƏDƏN işləyir. Material qapısı da Tamamlaya köçdü: material tələb edən iş sərfsiz → amber +
  «Materialsız tamamla» + səbəb ≥3 hərf (nota «[materialsız: …]» düşür).
- **Legacy uyğunluq**: A3-dən əvvəl yaradılmış gözləyən qeydlər (mats-lı) köhnə qayda ilə bağlanır
  (sərf ≤ götürülən, qalıq anbara qayıdır); ləğv axını da onlara götürüləni qaytarmağa davam edir.
  Tarixi qeydlərdə plan/fərq rəqəmləri görünməyə davam edir (kağız-dəftər).
- **Status**: avto-«yarımçıq» (fakt<plan) yalnız legacy planlı qeydlərdə qalır; yeni qeydlər həmişə
  «tamamlandı» (nəzarət A4-də norma-ortalamasına keçir). Müşahidə işlərində Baxıldı/Yarımçıq qalır.
- **Davam**: «Qalığı davam etdir» → ümumi «Davam et» — hər tamamlanmış/yarımçıq qeyddə; kvartal + iş növü +
  briqada prefill (legacy qeydlərdə qalıq mətnə düşür); material prefill yoxdur (sərf axşam yazılır).
- **Çoxkvartallı**: material bərabər bölgüsü ÖLDÜ — hər jurnal sətri öz Tamamlasında öz sərfini yazır
  (daha dəqiq); haqq bölgüsü əvvəlki kimi qəpik-dəqiq bölünür.
- «Sahədə işlək» vəziyyəti artıq yalnız kvartal-quruluş materialları + canlı ağaclar üçündür.
Qeyd: köhnə morning-flow köməkçi kodlarının bir hissəsi (opKvLines-dakı qty/fullKv sahələri) ölü qalır —
template onları oxumur; A4 reqressiyasında təmizlənəcək. → [[Decisions]], [[Backend Handoff]] R-10/R-11.

## [2026-07-07] fix | İstifadəçi test raundu ×2 — ödəniş UX + HƏDƏFLİ ödəniş modeli (R-24 gənişləndi)
A1–A3 canlı testindən 7 tapıntı, hamısı icra olundu (`agri FMS.dc.html`):
- **Tamamla modalı scroll** olmurdu (uçu — alt düymələr görünmürdü): daxili kart max-height:85vh + overflow-y — detal modalında var idi, bunda unudulmuşdu.
- **Max-üstü ödəniş SƏSSİZ bloklanırdı** (düymə boz, səbəb yox) → əvvəl qırmızı izah, sonra istifadəçi qərarı ilə BLOK GÖTÜRÜLDÜ: sarı xəbərdarlıq («artıq N ₼ avans kimi düşəcək») + icazə. Kassa overdraft bloku qalır (R-01).
- **HƏDƏFLİ ödəniş**: sətirdəki «Ödə» FIFO ilə ən köhnə qeydə düşürdü — istifadəçi haqlı etiraz etdi («Həmyəlidən gələnlər» kateqoriyadır, hər gün eyni adamlar deyil). İndi sətir «Ödə»si konkret qeydə bağlanır (ödəniş `recId`+`recNo` daşıyır, modal başlığında № görünür); allokasiya: əvvəl hədəfli məbləğ öz qeydini örtür, qalan hovuz FIFO. Zolaq/Balanslardan ödəniş əvvəlki kimi ümumidir.
- **Maliyyə qeydi DETAL modalı** (istifadəçi istəyi): Məsrəf sətrinə klik → tarix+kim, məbləğ, status, ödənilib (hədəfli + FIFO payı ayrıca), QALIQ, bu qeydə hədəfli ödənişlərin siyahısı (ÖD-№ · tarix · kassa). Sətir sub-ına yaranma tarixi əlavə olundu.
- **Təchizatçı avansı düyməsiz qalırdı** (AgroKimya +40 ₼): «Ödəniş al / Ödə» istiqaməti tərəf tipindən yox, balansın işarəsindən gəlir — avans geri alına bilir.
- **Çip vs sətir çaşqınlığı** («yuxarıda 655, aşağıda 1155»): qismən sətrin əsas rəqəmi indi QALIĞI göstərir (sub-da «qeydin cəmi»), zolaq çipinə «· N qeyd» sayı əlavə olundu (200 = 100+100 izahı).
- Ləğv məntiqi istifadəçiyə izah olundu (1 sənəd nağd vs 2 sənəd borc+ÖD) — davranış düzgündür, dəyişiklik yoxdur.
→ [[Backend Handoff]] R-24 yeniləndi. A4 (norma nəzarəti) növbədədir.

## [2026-07-07] feat | A4 — norma nəzarəti: sürüşən ortalama + «norma altı» bayrağı (R-27)
İş norması TÖRƏMƏDİR — kataloq yox. `agri FMS.dc.html`:
- **Metrika**: adam-gün məhsuldarlıq = fakt ÷ briqada nəfər sayı (aylıqlar da sayılır). **Ortalama**: son 10
  tamamlanmış qeyd (eyni iş növü + bağ; ləğv/gözləyir/müşahidə sayılmır); <5 qeyd → nəzarət passiv.
- **Tamamlamada**: stats varsa yaşıl info sətri («Adam-gün: X · ortalama Y — normaldır»); fakt < ortalama×0.8 →
  amber blok + SƏBƏB məcburi (≥3 hərf) — yazılmadan «İşi tamamla» deaktiv. Status DƏYİŞMİR.
- **Qeyddə saxlanır**: `normaAlti:{reason, val, avg, unit}`; jurnal sətrində amber «norma altı» çipi (tooltip-də
  rəqəmlər + səbəb), status filtrində «Norma altı» seçimi, detal modalında amber blok (val vs avg + səbəb).
- Toast: «İş tamamlandı · norma altı (səbəblə)». → [[Decisions]] 2026-07-07, [[Backend Handoff]] R-27.

## [2026-07-07] feat | A5 — ödənişdə İKİ ŞƏXS: tapşıran + ödəyən (R-26)
Kassadan pul ÇIXAN hər nöqtəyə «Tapşıran» seçimi (istifadəçilər + İşçilər reyestri, MƏCBURİ) + «Ödəyən»
(profildən avto, dəyişilməz) əlavə olundu. `agri FMS.dc.html`:
- Əhatə (7 nöqtə): «Ödə» modalı (yalnız çıxış istiqaməti), Məsrəf (nağd; veriləcək/retro-da soruşulmur),
  Sərmayə (nağd), anbar alışı (nağd/köçürmə; nisyədə yox), Kassa (məxaric + köçürmə-göndər),
  Tamamlamada «haqq verildi» (Operator-da haqq avto «veriləcək» — soruşulmur), «Maaş hesabla» (ödənilənlər üçün bir tapşıran).
- Seçim boş qaldıqca saxlama düyməsi deaktiv (hər formada öz Ok-şərtinə bağlı); qeydlərdə `tapsiran`+`odeyen`
  sahələri saxlanır; Maliyyə qeydi detal modalında «Tapşıran / Ödəyən» sətri görünür.
- Girişlərdə («ödəniş al», nağd satış) tapşıran YOXDUR — qəbul edən profildən (R-26 qərarı).
Qeyd: köhnə qeydlərdə tapsiran yoxdur — detalda «—» görünür (retro miqrasiya QƏSDƏN yox).

## [2026-07-07] feat | A6 — nisyə GÖZLƏNİLƏN ödəniş tarixi + gecikmə siqnalları (R-28)
`agri FMS.dc.html`:
- **Satış nisyəsi** (Gəlir, «Nisyə (borc)» seçiləndə): «Gözlənilən ödəniş tarixi» MƏCBURİ (tarixsiz saxlama yoxdur);
  qeyddə `dueDate` saxlanır.
- **Alış nisyəsi** (anbar alışı, Nisyə): eyni məcburi tarix — `buy.dueDate`.
- **Gecikmə çipləri** (qırmızı «gecikib N gün», alarm-clock ikonu; BLOK YOX — siqnal): Veriləcəklər zolağı çipləri,
  Balanslar cədvəli (tərəf adının yanında; çıxış tərəfi «ödəniş gecikib» / müştəri tərəfi «nisyə gecikib»),
  Nisyə (alacaqlar) kart sətirləri. Hesab: tərəf üzrə ən erkən AÇIQ (tam örtülməmiş, _debtAlloc≠full) dueDate.
- **Detal modalı**: «Gözlənilən ödəniş: tarix — GECİKİB N gün» sətri.
Köhnə nisyə qeydləri tarixsizdir — siqnal çıxmır (dürüst; retro tarix yazmağa məcbur etmədik). → R-28.

## [2026-07-07] feat | A7 — TEXNİKA modulu (yeni nav bölməsi; «MVP-dən sonra» qərarı sahib dəyişdi)
Araşdırma əsası: baxım təqvimlə yox MOTOR-SAATLA (yağ ~250 h); saat-başına əməliyyat xərci. `agri FMS.dc.html`:
- **Reyestr**: «Texnika» nav (Operator görmür); kart şəbəkəsi + «+ Texnika əlavə et» modalı (ad*, növ, model,
  alış ili/qiyməti*, ömür, cari sayğac, növbəti baxım saatı); aktiv bağa stamplanır; audit sətirləri.
- **Motor-saat**: iş qeydində istəyə bağlı «Texnika» seçimi (öz bağının maşınları) → Tamamlamada «Motor-saat»
  input-u → sayğac = başlanğıc + Σ iş saatları (ləğvsiz tamamlanmışlar).
- **Yanacaq/təmir**: Məsrəf drawer-ində «Texnika» seçimi → kartda Yanacaq / Təmir-baxım / Digər cəmləri +
  xərc/saat; kartdakı «Xərc yaz» Məsrəf drawer-ini texnika prefill ilə açır (tək pul qapısı qorunur).
- **Baxım jurnalı**: «Baxım yaz» modalı (tarix*, sayğac, nə edildi*, növbəti baxım saatı) → userMachineService;
  sayğac ≥ hədəf → kartda amber «BAXIM VAXTIDIR».
- **Amortizasiya**: düz xətt (alış ÷ ömür) — illik/yığılmış/qalıq kartda; MƏLUMAT üçündür, mayaya GİRMİR (R-07).
- persistUser + localStorage yükləməsinə `userMachines`+`userMachineService` açarları; body-scroll kilidi 3 yeni
  modalı tanıyır; login statı «13 modul»; header «+ Yeni» texnika səhifəsində gizli (əlavə kartdan gedir).
Spec: [[Texnika]] modul səhifəsi. Qalan (bilərəkdən): litr-əsaslI yanacaq uçotu backend-ə; texnika redaktəsi MVP-də yox (sil + yenidən).

## [2026-07-07] feat | A8 — AQRONOM rolu + Aqronomluq tabı (14-cü modul)
`agri FMS.dc.html`:
- **3-cü rol**: aqronom@agroshefa.az → Zaur Əliyev (users + login map); girişdə ilk ekran Aqronomluq;
  nav-ı: Aqronomluq · Sahə işləri · Bağlar & Torpaq · Əkmələr · Materiallar — maliyyə GİZLİ (R-21 client-görünüş).
- **Tövsiyə axını** (`userAgroTasks`): + Tövsiyə modalı (bağ, kvartal?, mətn* ≥5, prioritet adi/vacib/təcili);
  açıqlar üstdə, prioritet rəngli çip; audit «tövsiyə».
- **İcra bağ rəhbərində** (aqronomda düymələr gizli): «İş qeydinə çevir» — iş drawer-i prefill (plan =
  «Aqronom tövsiyəsi: …»); «Görülüb» — profil + qeyd, audit «görülüb».
- **Müşahidə lenti**: tamamlanmış skautinq işlərinin son 8 nəticəsi.
- persist + localStorage: `userAgroTasks`; body-lock 2 yeni modal; login statı «14 modul».
Spec: [[Aqronomluq]] modul səhifəsi. → A1–A8 PAKETİ TAM BİTDİ.

## [2026-07-07] fix | İstifadəçi test raundu ×3 — A5v2 (iki seçim), norma MEDIAN, aqronom dar nav, detal zenginləşdi
7 tapıntı (`agri FMS.dc.html`):
- **A5 v2**: «Tapşıran» → «Tapşırıq verən»; «Ödəyən» artıq PROFILDƏN YOX — hər iki şəxs SEÇİLİR və məcburidir
  (yazan müdür ola bilər, ödəyən kassir — istifadəçi dəqiqləşdirməsi); yazan profildən `who` kimi ayrıca iz.
  Əhatə genişləndi: Məsrəf/Sərmayə VəRİLƏCƏK (nisyə) hallarında da; anbar nisyə alışında da; «ödəniş al»
  girişində də (ikinci etiket «Qəbul edən»). «Köhnə qeyd» istisna. Bütün pul tarixçələrində görünür:
  Ödəniş tarixçəsi sətirləri, mədaxil/məxaric sətirləri, Məsrəf sətir sub-ı («verən: X, icra: Y»), detal modalı.
- **A6**: gözlənilən ödəniş tarixi KEÇMİŞ ola bilməz — qırmızı izah + blok (satış və alış nisyəsi).
- **Xərc tərəfi**: yalnız «veriləcək»də məcburi (borc kiməsə yazılmalıdır); nağd/retro-da opsional (boş → «—»);
  əyri label düzəldildi.
- **Norma MEDIAN**: köhnə test qeydlərindəki nəhəng rəqəmlər ortalamanı 125024-ə şişirdirdi — indi median +
  vahid uyğunluğu süzgəci (planUnit fərqli qeydlər sayılmır). R-27 yenilənməlidir: MEDIAN.
- **Detal modalı zəngin**: texnika + motor-saat sətri, material sərfi siyahısı (cins onsuz da işçi sətirlərində).
- **Davam et** texnikanı da prefill edir.
- **Aqronom nav**: yalnız Aqronomluq (kvartal/iş yaratmaq onun işi deyil — istifadəçi); qlobal axtarış aqronomda söndürüldü.

## [2026-07-07] fix | İstifadəçi test raundu ×4 — plan-parse reqressiyası + material auto-sətir + iki-şəxs İSTİSNASIZ
- **KRİTİK tapıntı**: Tamamlada «Plan: -21 ədəd» — köhnə mətn-parse fallback-i «Davam — Sİ-021…» mətnindən
  «-21» çıxarırdı (Sİ-021 → -21!). parseNum fallback-ləri SİLİNDİ (cPlanQty/dPq/dAq + not-parse branch) — plan
  kəmiyyəti yalnız LEGACY qeydlərin saxlanmış planQty sahəsindən. Fakt xanasında «-» artıq yazıla bilmir (sanitize).
- **Material sərfi AUTO-sətir**: material tələb edən işin Tamamlası açılanda sərf sətri özü gəlir (FIFO partiya
  prefill) — düymə basmaq lazım deyil; materialsız yol = sətri sil → gate (checkbox + səbəb).
- **İki şəxs İSTİSNASIZ**: «Veriləcək» haqq-da da (Operator istisna — rol axını avto-borc), maaş veriləcəkdə də,
  xərc köhnə qeyddə də, GƏLİRDƏ də (Tapşırıq verən + Qəbul edən) — R-26 v3: bütün maliyyə qeydlərində.

## [2026-07-07] fix | R-26 v4 — YEKUN model: ödəyən yalnız PUL HƏRƏKƏT EDƏNDƏ (sahib mənim v1 mövqeyimə qayıtdı)
Sahib soruşdu «hansı doğrudur?» — peşəkar cavab: iki-şəxs nəzarəti KASSA hərəkətinə bağlıdır. Yekun:
- «Tapşırıq verən»: borc yarananda da məcburi (veriləcək/nisyə daxil) — öhdəliyi kim yaradıb.
- «Ödəyən»: yalnız pul çıxanda; veriləcəkdə sonra ÖD qəbzində (zəncir tam qalır).
- Gəlir: tapşırıq verən YİĞIŞDIRILDI (satışda süni idi); nağdda «Qəbul edən» məcburi; nisyə/retro-da heç biri.
- «Köhnə qeyd»: heç biri. «Ödəniş al» girişi: yalnız Qəbul edən. Formalarda şərti görünürlük + izah mətnləri.
→ [[Backend Handoff]] R-26 v4.

## [2026-07-07] fix | Ödəniş tarixi borcun yaranmasından ƏVVƏL ola bilməz (R-24 əlavəsi)
İstifadəçi tapıntısı: bu gün yaranan «veriləcək» borcu 1 ay əvvəlki tarixlə ödəmək olurdu. İndi «Ödə»/«ödəniş al»
modalında minimum tarix: hədəfli ödənişdə QEYDİN tarixi, ümumi ödənişdə tərəfin ƏN KÖHNƏ açıq borcunun tarixi —
date input `min` + qırmızı izah + saxlama bloku. Backend qaydasına namizəd: ödəniş tarixi ≥ borc tarixi.
