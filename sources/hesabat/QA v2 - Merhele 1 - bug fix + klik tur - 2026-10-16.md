# QA v2 · Mərhələ 1 — bug fix-ləri + klik tur (16.10.2026)
Mənbə: `hesabat/QA v2 - Merhele 1 - YEKUN hesabat - 2026-10-16.md` (B1–B10). Suallar (§6) sahib cavabını gözləyir — onlara toxunulmadı.
Hər fix-dən sonra yoxlama real kliklə aparıldı; data snapshot-dan bayt-dəqiq bərpa olundu (339 364, audit 1219). JS xətası 0.

| № | Fix | Kod yeri | Yoxlama |
|---|---|---|---|
| B1 | Yazı formalarında bağ seçimi istifadəçinin əhatəsi ilə süzülür (`formFarms()`); iş qeydi saxlamasında `farmInScope` sərt qapısı; tara sayımında «Yer» də süzülür | `scopeFarmIds` yanında yeni metodlar; 8 forma (iş, əkmə, kvartal, göl, lot, ziyan, maliyyə, transfer) | qa@ (QA-Bağ) → Yeni iş qeydi: bağ siyahısında yalnız QA-Bağ ✓ |
| B2 | Ümumi «Ödəniş al» min-tarixi yalnız AÇIQ nisyədən | `_openPay` | QA-Müştəri: min 16.08 → 16.10 ✓ |
| B3 | Nisyə qeydi pəncərəsində hədəfli «Ödəniş al» | `ndCanPay/ndPay` + şablon | GS-031 → «Ödəniş al» → ÖD-066 `recNo: GS-031` ✓ |
| B4 | Başlıqdakı «Yeni əkmə» / «Yeni iş qeydi» aktiv bağla açılır; başqa bağdan qalan kvartal, işçi, texnika və tövsiyə bağlantısı sıfırlanır | `openCreate` | QA-Bağ → bağ QA, kvartal QA-nın, başlanğıc «QA-Cənub» ✓ |
| B5 | Damla istisnası sətir-ortası şərhdən çıxarıldı (R-62) | `_cIntWarn` | Damla → xəbərdarlıq yox ✓ · Kanal → var ✓ · əl işləri (reiH) dəyişmədi ✓ |
| B6 | Xərc-izahat çox-sortlu işin sərfini `splitBySorts` ilə bölür, tip «hədəfli» | `_mdBuild` | Golden 0.66 + QA-Aport 14.34 = 15 ₼; izahat ortası = cədvəl (1.0259 / 1.0381) ✓ |
| B7 | Reyestr və istifadəçilər cədvəli `overflow-x:auto` qabında | şablon | telefon: 4 tabda əlçatmaz düymə 0 ✓ |
| B8 | Baxır rədd toast-u «Yadda saxlanıldı» ilə əzilmir; Tara «Sayım / Tara növü» və «Toplu qiymət ver» baxır rejimində gizli | `persistUser`, `matCanWrite` | qa@ → toast «YALNIZ BAXIR…», audit «rədd edildi» ✓ |
| B9 | Rəqəm sahələri: material (PHI, reiH, reiM, wash, doza, min), göl (həcm, ölçülər, nasos, hədd) — anlaşılmayan və ya mənfi → xəta; göl səviyyəsi mənfi → xəta | `caSave`, `lkSave`, `lmErr` | «abc» → toast ✓ · «−2» → toast ✓ · «12 000» → 12000 ✓ · səviyyə «−5» → xəta ✓ |
| B10 | Əkmə detalında öz cərgələri (çoxsortlu cərgədə «—» idi) | `cergeStr`, `rowLegend` | Golden «3–5», QA-Aport «1–9» ✓ |

**Öz səhvim (tapılıb düzəldildi):** B9-un `lkSave` hissəsində şərhi sətrin ortasına qoymuşdum — arxasındakı kod söndü, göl yaratma «src is not defined» xətası verdi (bug sinfi 14). Test tutdu, şərh ayrıca blok oldu. Sonra bütün faylda sətir-ortası `//` skanı edildi: 0 hal.

## Klik tur (sahib üçün — hər addımda nə görməlisən)
1. **B4:** Başlıqda QA-Bağ seç → Əkmələr → «Yeni əkmə» → Bağ = QA-Bağ, kvartal QA-Bağın kvartalıdır. Sahə işləri → «Yeni iş qeydi» → eyni.
2. **B1:** Çıxış → qa@agroshefa.az ilə gir → Sahə işləri → «Yeni iş qeydi» → Bağ siyahısında yalnız QA-Bağ.
3. **B8:** qa@ ilə → Materiallar → Tara → «Sayım» və «Tara növü» düymələri yoxdur. Tara növündə «Aktiv» düyməsinə bas → toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı» (əvvəl «Yadda saxlanıldı» idi).
4. **B9:** Sahib → Reyestr → Materiallar → dərman preparatını redaktə et → PHI = «abc» → «Yadda saxla» → qırmızı toast, pəncərə açıq qalır. Göllər → «+ Yeni göl» → Həcm «abc» → toast; «12 000» → saxlanır.
5. **B5:** Damla kvartalında dərmanlamadan sonra eyni gün Suvarma → Tamamla → «SUVARMA XƏBƏRDARLIĞI» yoxdur.
6. **B2/B3:** Müştəriyə nisyə satış → Kassa & Balanslar → Alacaq → tərəf → «Ödəniş al» → tarixin minimumu bu satışın tarixidir. Göz ikonu → qeyd sətri → pəncərədə yaşıl «Ödəniş al» → başlıqda «· GS-№».
7. **B6:** İki sortlu iş qeydi + sərf → Maliyyə → Maya dəyəri → sort süzgəci → sətir «hədəfli», «bu sorta» məbləğləri cəmi = sərf; «Orta maya» cədvəldəki rəqəmlə eynidir.
8. **B7:** Mobil görünüş → Reyestr → Müştərilər → cədvəli sağa sürüşdür → Redaktə/Sil görünür.
9. **B10:** Əkmələr → kvartal → sort sətrində cərgə intervalı görünür («—» yox).

## Qalan (sahib cavabından sonra)
YEKUN §6 sualları (12) · risklər R1–R8 · nit-lər. Baxır rejimində tara növünün «Aktiv» açarı hələ görünür (klikdə rədd olunur) — nit. MOBİL ×4 batch — mərhələ sonu.
