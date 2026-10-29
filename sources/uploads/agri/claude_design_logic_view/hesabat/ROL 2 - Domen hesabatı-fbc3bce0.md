# ROL 2 — Əkin/Bağ idarəetməsi üzrə baş mütəxəssis hesabatı
**Sual:** sistem real təsərrüfat həyatında işləyəcəkmi? (kod keyfiyyəti yox, domen doğruluğu)
**İstinadlar:** model/funksiya adları `agri FMS.dc.html`-dəki koddan; ekran adları naviqasiyadan.

---

## A) AQRONOM gözü ilə

### 1. Düzgün qurulanlar
- **Torpaq iyerarxiyası realdır:** Bağ → meyvə qrupu → Kvartal → Seksiya → Cərgə → Ağac (`baseKvartals`, `clipSegs`). Seksiyanın «texnika dönüş koridoru, kvartal-boyu tək naxış» kimi modellənməsi və qısa cərgənin son seksiyaya çatmaması (klip) — intensiv bağların dəqiq müşahidəsidir.
- **Tozlandırıcı cərgələr:** Rozblov tək-tək cərgələrdə (`baseEkmeler.e3`) — alma bağında tozlandırıcı sort praktikası düzgün əksini tapıb.
- **Çoxdan-çoxa əkmə:** bir sort bir neçə kvartalda / bir kvartalda bir neçə sort; seksiya-hədəfli əkmə + carve-out (`plantSave`) real «yarım kvartal yenidən əkildi» hallarını daşıyır.
- **Fenologiya təqvimi** məhsul üzrə mərhələlərlə (`phenology`: çiçəkləmə → bağlama → böyümə → yığım) + yaş mərhələləri (`lifeStage`: cavan/yüksələn/pik/azalan) — istiqamət doğrudur.
- **Trellis normaları** sahə kəşfiyyatından: 10 m-ə 1 parsinka (AKEA), 2 anker, məftil = sıra × uzunluq (`kvMatDefs`) — real quraşdırma normaları.
- **«Bütün kvartal» planı əkili cərgələrdən** hesablanır — boş cərgə dərmanlanmır (`plantedRowsOf`); müşahidə işi (Scouting) kəmiyyətsiz, nəticə qeydi ilə bağlanır — hər ikisi incə, düzgün qərar.
- **İtki qeydi** (quruma/şaxta/zərərverici, `lossOf`) canlı ağac sayını azaldır.

### 2. Səhv modellənənlər
- **Dərmanlama = «cərgə» sayı.** Real dərmanlama: preparat + doza (ml/100 L və ya l/ha) + işçi məhlul həcmi + tank sayı. Sistemdə doza anlayışı YOXDUR — material «götürüldü/işləndi» (litr) ilə tutulur, amma hansı preparatın hansı konsentrasiyada hara vurulduğu itir. Sərf-əsaslı maya bu üzündən təxminidir.
- **Fenologiya təqvim-sabitdir** (`startMonths` + `nowMonth`): il/hava düzəlişi yoxdur; Şamaxı üzümü Quba cədvəli məntiqi ilə gedir — region fərqi modellənməyib.
- **Yığım faktı proqnozdan kopyalanır** (`harvested = cur.actual`, 3472): sentyabr gəldi → bar 100%. Aqronomik fakt saxtadır; real yığım qeydləri (`_kvHarv` mexanizmi) var, amma bu ekrana bağlanmayıb.
- **Suvarma həcmsizdir:** «cərgə» vahidi ilə iş qeydi; su m³/saat-debit, göl su balansı yoxdur (`goller.level` statik %).
- **Replant tarixi yoxdur:** kvartalda əvvəl nə əkilib (kök xəstəlikləri, replant problemi) izlənmir — çoxillik bağda genişlənmə qərarları üçün lazımdır.

### 3. Çatışmayan kritik funksiyalar
- **PHI / gözləmə müddəti** — dərmanlamadan yığıma qalan gün. Dərmanlama ilə «Məhsul yığımı» işi tam əlaqəsizdir: PHI bitmədən yığıma XƏBƏRDARLIQ yoxdur. Qida təhlükəsizliyi + ixrac (Dubai kanalı var!) üçün kritik boşluq.
- **Preparat reyestri:** `registry.materials` yalnız konstruksiya mallarıdır; dərman/gübrə SKU (aktiv maddə, doza norması, karensiya) yoxdur.
- **Zərərverici/xəstəlik reyestri:** Scouting nəticəsi sərbəst mətn; strukturlu müşahidə (növ, şiddət, yer) → dərmanlama qərarı zənciri yoxdur.
- **Gübrələmə planı** (torpaq analizi → NPK norması) və **hava/şaxta xəbərdarlığı** yoxdur (itki səbəbləri arasında «Şaxta/dolu» var, qabaqlayıcı heç nə).

### 4. Real həyatda işləməyəcək fərziyyələr
- «Material sərfi = dəqiq maya» — doza, çiləmə itkisi, tank qalığı olmadan dərman xərci sahəyə düzgün oturmayacaq.
- «Fenologiya hər il eynidir» — 2027-də mərhələlər real bağdan sürüşəcək, istifadəçi inamı itəcək.
- «Ağac sayı = uzunluq ÷ ara» (`rowTreesOf`) — başlanğıc/son boşluqları, buraxılan yerlər; «tutum ≈» etiketi qismən xilas edir, amma subsidiya sənədləri DƏQİQ say istəyir — əl ilə tpr yazmaq məcburiyyəti qalır.

---

## B) BRİQADİR gözü ilə

### 1. Düzgün qurulanlar
- **Səhər plan → axşam fakt → fərq** dövrü (`opSave` → `confirmFinalize`, plan/actual/diff) briqadir praktikasının özüdür; «yarımçıq» statusu və qalığın yeni günə avto-dolması (`detailContinue`) — dəftər vərdişinə uyğun.
- **Briqadir cərgə sayır, hektar yox** — vahid sistemi buna qurulub (şərh 2817); ha-ya çevirməni hesabat özü edir. Çox düzgün domen qərarı.
- **İşçi-səviyyəli qiymət:** eyni briqadada 4×25 + 1×30 ₼ (`pay` massivi), alətli işçi ayrı qiymət, günəmuzd/aylıq ayrımı — real əmək strukturu.
- **Material dövrü:** anbardan götür → sərf yaz → qalıq qayıdır (`matTakes`, `applyMatConsumption`); götürüləndən çox sərf yazılmır; materialsız iş yalnız səbəblə keçir (`opMatGate`).
- **Yığımda sort bölgüsü məcburidir** (`cSortsOk`) — sort-maya üçün lazım olan fakt sahədə tutulur.
- **Sənəd №** (Sİ-001…) hər qeydə — davam istinadları kağız intizamına uyğun.

### 2. Səhv modellənənlər
- **İşçi anonim saydır:** «Həmyəlidən 4 nəfər» — KİM gəldi yoxdur. `userStaff` reyestri (ad/maaş/ödəniş günü) mövcuddur, amma iş qeydinə bağlanmır. Əmək haqqı kateqoriya×say×qiymət ilə hesablanır — real briqadir adbaad siyahı aparır; mübahisə günü sistem cavab verə bilməyəcək.
- **Materiallar yalnız ilk kvartala bağlanır** (`opSave`: `mats` → `entries[0]`, `kvId` ilk sətirdən): çoxkvartallı iş günündə dərman sərfi tam birinci kvartalın mayasına düşür — sort/kvartal mayası əyilir.
- **Aylıq işçinin əməyi 0 ₼ kimi keçir** (rate 0, aylıq axın yoxdur): daimi briqadanın gördüyü işin dəyəri mayada HEÇ görünmür — xərclər sistematik aşağı.
- **Gündə tək fakt rəqəmi:** yığımda çəki maşın-maşın gəlir; günün sonunda tək rəqəm qaba yaxınlaşmadır (qəbul edilə bilər, amma tərəzi qəbzləri ilə üzləşməyəcək).

### 3. Çatışmayan kritik funksiyalar
- **Davamiyyət tabeli** (kim işə çıxdı, neçə gün) — günəmuzd hesablaşmasının və mübahisələrin əsas sənədi.
- **İş norması kataloqu** (1 nəfər/gün ≈ N parsinka, N cərgə budama) — plan realistikliyi və işçi qiymətləndirməsi üçün; hazırda plan rəqəmi tam sərbəstdir.
- **Texnika/alət/yanacaq izləmə YOXDUR:** traktor, çiləyici, yanacaq sərfi nə reyestrdə, nə iş qeydində («Alətli işçi» yalnız qiymət fərqidir). Sahibin «yanacaq qalığı» tələbi (C bölməsi) burada başlayır.
- **Foto qeyd** (görülən işin şəkli) — briqadir hesabatlılığının standart vasitəsi.
- **Çoxcihaz sinxronu:** localStorage tək cihazdır — briqadirin telefonu ilə ofis kompüteri ayrı «dünyalardır». Prototip üçün normal, amma pilot istifadəyə keçən kimi ilk sınacaq yer budur.

### 4. Real həyatda işləməyəcək fərziyyələr
- **«Briqadir formu sahədə özü doldurur»:** iş qeydi drawer-i (kvartal sətirləri + işçi sətirləri + material sətirləri) və Tamamla modalı (fakt + sərf + sort bölgüsü + haqq) 15–20 toxunuşdur. Real axın: briqadir zəng/səslə deyir, mühasib yazır. Mobil layout var, amma axın «ofis adamı» üçün qurulub. [Ehtimal — istifadəçi testi yoxdur]
- **«Haqqı iş tamamlayan verir»:** «verildi/veriləcək» seçimini tamamlama edən şəxs edir; real pulu sahib/mühasib verir. Rol icrası olmadığından (ROL 1 Y4) bu, kassa uçotu səhvlərinə açıqdır.

---

## C) BAĞ SAHİBİ gözü ilə

### 1. Düzgün qurulanlar
- **«Əldə olan pul» vs «olacaq pul»** (dashboard `finRow`): nisyə ticarət reallığının dəqiq modeli; FIFO nisyə bağlanması, bağlararası borc münasibəti (`finLedger`) — Azərbaycan təsərrüfat praktikasına uyğun, sistemin ən güclü tərəfi.
- **Sərmayə (capex) ≠ Məsrəf** ayrımı + «sərmayə mayaya girmir» — düzgün uçot qərarı.
- **Sort-səviyyəli canlı maya** (sezon sərhədi, hədəfli xərc birbaşa, ortaq xərc çəki payı ilə — `_kvCost`/`_kvHarv`): «Golden mənə neçəyə başa gəlir?» sualına cavab verən nadir modeldir.
- **İcarə bitmə xəbərdarlığı** (180 gün, `_lw`) və kvartal drill-down — praktik sahib alətləri.
- **Satış kanalları** (sezon 0.80 / anbar sonrası 1.55 / ixrac 3.00 ₼) — real qiymət strategiyası modeli.

### 2. Səhv modellənənlər
- **İki müxtəlif maya rəqəmi:** Gəlir xülasəsi statik 0.37 ₼/kq (3746), Məsrəf səhifəsi canlı maya — sahib hansına inansın? Qərar səhvinə birbaşa aparan ziddiyyət.
- **`nodeDetail` P&L rəqəmləri statikdir** və canlı maliyyə ilə əlaqəsizdir — kod şərhi «P5/P8 silindi» deyir, amma statik plan/fakt cədvəlləri UI-da qalır → yanlış inam.
- **Anbar dəyəri yoxdur:** miqdarlar var, «anbarda nə qədər pul yatır» (qiymət × qalıq cəmi) heç yerdə görünmür.
- **Məhsuldarlıq müqayisəsi dağınıqdır:** t/ha ayrı-ayrı kartlardadır; «hansı kvartal/sort zəif işləyir» reytinq cədvəli yoxdur.

### 3. Çatışmayan kritik funksiyalar
- **Aylıq maaş axını** (backloqda etiraf olunub): daimi işçi xərci nə mayada, nə P&L-də — **mənfəət sistematik şişirdilir.** Sahib qərarları üçün ən təhlükəli boşluq.
- **Hesabat ixracı mock-dur:** «İxrac» drawer-i heç nə generasiya etmir (`drawerFieldMap.export`). Mühasib/bank/subsidiya üçün Excel-PDF kritikdir.
- **Subsidiya izləmə:** AKEA norması modeldə VAR, amma subsidiya ərizəsi/alınan məbləğ qeydi yoxdur — bağçılıqda böyük pul axını uçotsuz qalır.
- **Amortizasiya / geri-ödəmə:** capex illərə bölünmür; «bağ neçə ilə özünü ödəyir», «ağacbaşına qoyuluş» cavabsız.
- **Plan/büdcə:** sezon xərc planı vs fakt yoxdur.

### 4. Real həyatda işləməyəcək fərziyyələr
- **«Hər pul hərəkəti dərhal qeyd olunur»:** overdraft blokları sərtdir, amma real sahib cibindən ödəyib sonra yazır. «Köhnə qeyd — pul hərəkətsiz» yolu yalnız anbar alışında var; gəlir/məsrəfdə retro qeyd yolu yoxdur → istifadəçi ya saxta mədaxil yazacaq, ya qeydi atacaq. Uçot intizamı tədricən pozulacaq.
- **«Kassa = bağ»:** iki bağ kassası + məcburi rəsmi köçürmə — kiçik təsərrüfatda pul faktiki sahibin cibində TƏK yerdədir; süni bürokratiya istifadəni öldürə bilər. [Ehtimal — sahiblə yoxlanmalı]
- **Demo + real data qarışığı:** istifadəçi öz bağını yazanda demo maliyyə qeydləri (Bakı Marketləri, 24 000 ₼…) silinmir, cəmlərə qarışır — real istifadəyə keçiddə «təmiz başlanğıc» rejimi yoxdur.

---

## İlk 3 addım (ROL 2)

1. **Aylıq maaş axını qur və aylıq əməyi mayaya sal** — hazırda mənfəət və maya sistematik yanlışdır; bütün maliyyə görünüşlərinin etibarı buna bağlıdır.
2. **Dərmanlama modelini dozaya keçir:** preparat reyestri (aktiv maddə, doza norması, PHI) + iş qeydində l/ha–kq/ha + yığımda PHI xəbərdarlığı. İxrac kanalı olan təsərrüfat üçün bu, uyğunluq məsələsidir.
3. **Sahib alətlərini realdan işlət:** ixrac (heç olmasa CSV), anbar qalıq dəyəri cəmi, statik `nodeDetail` P&L və 0.37 qalıqlarının canlı mənbəyə keçirilməsi.
