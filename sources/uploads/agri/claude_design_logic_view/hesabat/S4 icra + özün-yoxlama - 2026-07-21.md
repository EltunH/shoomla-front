# S4 Aqro paketi — icra + özün-yoxlama hesabatı — 2026-07-21

**Nəticə:** D-01 · D-11 · D-14 · D-21 hamısı icra olundu. Özün-yoxlama: **27 scripted assert PASS · konsol ERR 0 · storage-a YAZISIZ (bayt-dəqiq 726 823)**. Sessiya içində öz redaktəmdə 2 bug tutuldu və düzəldildi. MOBİL ×2 rebuild (1 091 893 bayt, tpl/logic === DC assert) + iphone bundle (1.2 MB), load-test ERR 0.

## Nə edildi

### D-01 — Cərgədə çoxsortluluq (limit 2→N)
- **Sessiya-başı kəşf (plan tələbi):** seksiya-SƏVİYYƏLİ N-sort artıq işləyirdi (03.07 + rowSorts törəməsi). Əsl boşluq: **seksiyasız kvartalda dolu cərgəyə 2-ci sort yazmaq QEYRİ-MÜMKÜN idi** (sərt konflikt).
- plantOcc strukturu massivləşdi (whole[] / seks[i][]) — bir hüceyrədə N sort dürüst izlənir; konflikt müqayisəsi interval-effektiv sortla (plantRowSortMap).
- Seksiyasız kvartalda dolu cərgəyə FƏRQLİ sort, ƏL «ağac/cərgə» sayı şərti ilə → yaşıl ƏLAVƏ (tozlayıcı 1:16 / sınaq ağacları); eyni sort → blok.
- kvartals getter-ə 2-ci törəmə: ≥2 fərqli sortlu bütöv-cərgə əkmə → rowSorts[n] (saxlanmır; əkmə silinsə iz gedir). Xəritə «Golden, Fuji» + say cəmi; cərgə detalı sort-sort; yığım/sort×cərgə zənciri işləyir.
- 2 yol-göstərən hint: say yazılmayıb → «ağac/cərgə sayını yazın»; seksiyalı kvartal → «seksiya hədəfi ilə yazın». **Qərar:** seksiyalı kvartalda bütöv-cərgə çoxsort QƏSDƏN bağlı (seqment displeyi korlanmasın) — ehtiyac olsa ayrıca iş.

### D-11 — Ağac çıxarılması
- Səbəb kataloqu 4→5: +«Məhsuldar deyil — çıxarıldı», +«Mexaniki zədə». Köhnə «Çıxarılma» tarixi qeydlərdə olduğu kimi qalır (kağız-dəftər).
- Modala OPSİONAL «Cərgə №si»: əkmənin öz cərgə intervalından kənar → qırmızı blok («Bu əkmə cərgə 60–75 üzərindədir»).
- Qeydə row?, audit diff-inə «cərgə N»; cərgə xəritəsi metasında «· −N itki» (yalnız cərgə-hədəfli itkilər; əkmə-səviyyə cəmlər onsuz da ekmeTreesOf-la azalır — İKİQAT ÇIXMA YOXDUR).
- D-23 ziyan-linki S5-də (plan üzrə).

### D-14 — İntensivlik etiketi
- kvDensityOf/kvIntensOf: ağac/ha = 10000 ÷ (cərgə arası × ağac arası). Hədlər (plan §S4 araşdırması): **<400 Ənənəvi · 400–1499 İntensiv · ≥1500 Super-intensiv** [Ehtimal — sahib təsdiqi gözlənilir].
- Kvartal detalında «İntensivlik» sətri («Super-intensiv · ~1515 ağac/ha»; əl seçimində « — əl seçimi»).
- Wizard addım 1: canlı çip + «Avto (sıxlıqdan)» seçicisi (Ənənəvi/İntensiv/Super-intensiv override; «Ənənəvi (avto: İntensiv)» şəffaflığı). Yeni MƏCBURİ input SIFIR.

### D-21 — Wizard 4-cü addım
- **Kəşf: plan fərziyyəsi köhnəlmişdi** — toggle / miqdar redaktəsi / cərgə-interval bölgüsü / sərbəst material add-sil 07-07-dən mövcuddur.
- Qalan boşluq quruldu: «Materialsız keç — hamısını söndür» ↔ «Normaları geri qaytar» + «sistem təklif edir, məcbur etmir» izahı.

## Özün-yoxlama (sahib tapşırığı) — metod və nəticə
- **Metod:** scripted harness öz iframe-imdə, instans fiber→StreamableComponent.logic; BÜTÜN testlər state-level (persistUser çağırılmadı) → istifadəçi datasına sıfır risk; sonda storage bayt-müqayisəsi: 726 823 = 726 823 ✓.
- **PASS olan 27 yoxlama:** D-14 hesab/təsnif/override ×5 · D-01 törəmə ×3 + drawer ƏLAVƏ/konflikt/hint ×4 · D-11 validasiya/xəritə/cəm ×7 · wizard çip/override ×3 · D-21 keç/geri ×3 · storage/təmizlik ×2.
- **Tutulan 2 bug (öz redaktəmdə, dərhal fix):**
  1. Cərgə-validasiya lossE.rows oxuyurdu — lossE XAM qeyddir (rows yalnız augment-də) → hər cərgə rədd olunurdu. Fix: rowRanges-dən açılır.
  2. lossQtyBad lossOk-a bağlı idi → cərgə səhvi say xətasını da yandırırdı. Fix: decouple.
- **UI təmizliyi:** modal/wizard/detal əlavələri mövcud vizual dillə (etiket + input + qırmızı izah; çip stilləri f8fafc/e2e8f0); ilk drawer-testdə select «yanlış» görünməsi html-to-image artefaktı çıxdı — DOM probe ilə təkzib edildi (harness dərsi yazıldı).

## Sahibə suallar
1. D-14 hədləri (400 / 1500) münasibdirmi, yoxsa Tənzimləmələrə konfiq çıxaraq?
2. Seksiyalı kvartalda bütöv-cərgə çoxsorta ehtiyac varmı (hazırda yol: seksiya hədəfi)?
3. Köhnə itki qeydlərində «Çıxarılma» səbəb adı olduğu kimi qalır — OK?

## Növbəti (plan üzrə)
**S5 — D-12 proqnoz maya** (ayrıca «PROQNOZ» etiketli blok, fakt göstəriciləri toxunulmaz) **+ D-23 ziyan jurnalı**. Sonra S6 import (D-02).
