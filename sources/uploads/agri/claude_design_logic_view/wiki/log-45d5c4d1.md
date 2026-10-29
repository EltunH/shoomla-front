---
type: log
updated: 2026-09-23
tags: [log]
---
# Build log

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
  düzəldildi), [[Income]] (Task 1 + qeyd-görünmə), [[Registry]] (PHI + B7 switch + F-1), [[Plan B — detallı
  icra planı]] status drifti (W-sinfi) düzəldildi.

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
`agri FMS.dc.html` (spec: [[Plan B — detallı icra planı]]):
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
`agri FMS.dc.html` (detallı spec: [[Plan B — detallı icra planı]]):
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
