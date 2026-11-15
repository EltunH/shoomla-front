# Sahibə suallar: qrup B19 + B20 (Sahə işləri detalı: kim yazıb, norma / doza; ixrac: jurnal, tabel, kvartal)

Yazılıb: 2026-11-15 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir (hər biri sitatdan əvvəl açılıb). Canlı ölçmələr
sizin 03.11 datanızla: `scripts/parity/s3-b19/out/`.

Nəticə (2026-11-15, sahibin cavabları): Q129 a, Q130 a, Q133 a, Q127 a (boş = default); Q131 b; Q132 b (bağın öz
termini, nə yazılıbsa); Q128 yeni variant: mətnlər şəkilçi istəməyən formada, bağın termini ilə («Bu kvartal arxivə
göndərilsin?», «Bu kvartal üçün bağlı qeyd yoxdur.»).

Təklif olunan iş (5 slice, hər birinin inventarı `docs/inventory/drafts/`-dadır):

1. B19a: iş qeydinin detalında «KİM» bloku: «Səhər yazan», «Tamamlayan» və bu işə bağlı maliyyə qeydləri (əmək haqqı
   MS-nömrəsi ilə və s.) (audit FW-05, AN-162). `fieldwork-detail-authors-b19a.md`, 17 element.
2. B19b: normadan aşağı və doza rəqəmləri detalda və çiplərin izahında (audit FW-06, AN-163).
   `fieldwork-norm-dose-b19b.md`, 19 element.
3. B20a: «Sahə işləri» jurnalında «İxrac» → «Sahə işləri jurnalı» CSV (audit FW-14, AN-144).
   `fieldwork-export-journal-b20a.md`, 20 element.
4. B20b: davamiyyət tabelində «İxrac» → tabel CSV (audit FW-14, AN-164). `fieldwork-export-tabel-b20b.md`, 16 element.
5. B20c: «Bağlar & Torpaq» başlığında kvartal siyahısının CSV ixracı (audit LND-01, AN-156).
   `land-export-kvartal-b20c.md`, 19 element.

Qeyd (sual deyil, fakt): prototipdə «Sahə işləri jurnalı» faylı jurnalın süzgəclərinə tabe deyil (canlı: axtarış
«Budama» ilə jurnalda 1 / 29, faylda 29 sətir). Prototip kimi quracağam.

## Yeni suallar

### Q129 - Ləğv edilmiş əmək haqqı qeydi iş detalının «KİM» blokunda

- Kontekst: işə bağlı maliyyə qeydləri «KİM» blokunda göstərilir. Prototip ləğv edilmiş əmək haqqı qeydini də canlı borc
  kimi göstərir (canlı: Sİ-092 → MS-105, Sİ-091 → MS-103, ikisi də ləğv edilib, detalda adi qeyd kimi görünür;
  maliyyə siyahısı P:8205, müəllif axtarışı P:15263).
- Seçimlər: a) ləğv edilmiş qeydi göstərmə; b) prototip kimi göstər; c) göstər, amma «ləğv edilib» işarəsi ilə.
- Default: a. Səbəb: ləğv edilmiş qeyd borc deyil, onu canlı göstərmək yanıltır.
- Cavab:

### Q130 - Müşahidə işinin «Tamamlayan»ı

- Kontekst: müşahidə (Scouting) işi tamamlananda prototip audit sətri yazmır, ona görə «Tamamlayan» həmişə «—» olur
  (P:15235-15236; canlı Sİ-064).
- Seçimlər: a) həqiqətən tamamlayanı göstər (backend bilir); b) prototip kimi «—».
- Default: a.
- Cavab:

### Q131 - Ortaq ixrac pəncərəsində hansı rol hansı faylı endirir

- Kontekst: prototipdə pul olmayan bütün fayl növlərini hər rol endirir (P:14231-14232). Nəticədə Operator «Sahə
  işləri»ndən torpaq sahiblərinin adları olan kvartal siyahısını, Mühasib isə Maliyyədən `fw` / `tabel` fayllarını
  endirə bilir. Tətbiqdə bu qayda indi belədir (gate B10a G-1, `ziyan` faylı üçün).
- Seçimlər: a) prototip kimi (hər rol hər pulsuz faylı); b) yalnız həmin modulu oxuyan rollar (bu, `ziyan` üçün G-1
  qərarını da dəyişir); c) a kimi, amma `kvartal` faylı yalnız «Bağlar & Torpaq»ı oxuyan rollara (torpaq sahibi
  məlumatı həssas sayılırsa).
- Default: a. [Subyektiv] Torpaq sahibi adları həssasdırsa, c daha doğrudur.
- Cavab: mence b olmalidir eger sen hemin modula gire bilmirsense onun datasin niye yuklemelisenki

### Q132 - Kvartal ixracında «Kvartal» sözü, bağın termini «Parsel» olanda

- Kontekst: bağın termini «Parsel» olanda da prototip seçimdə, izahda, faylın başlığında və adında «Kvartal» yazır
  (P:14232, P:14254; canlı).
- Seçimlər: a) hərfi «Kvartal» qalsın (Q128 ilə eyni); b) bağın terminini yaz.
- Default: a.
- Cavab: b bagin termini olsun adam bagin terminin parsel yox ozune mexsus bir seyde qoya biler o ne qoyursa onuda yazmalidi

### Q133 - Kvartal ixracında suvarma, icarə, torpaq sahibi, haqq sütunları

- Kontekst: prototip bu sütunları kvartal obyektindən oxuyur (P:14256). Quba «3-cü kvartal» üçün faylda boş yazır,
  halbuki detal «İcarə — Quba Bələdiyyəsi», «110 ₼/ha/il», «Su çəni (traktor)» göstərir.
- Seçimlər: a) ekranda görünəni ixrac et; b) prototip kimi boş.
- Default: a.
- Cavab:

## Əvvəlki sessiyalardan açıq qalan suallar (default tətbiq olunub, cavab yoxdur)

### Q127 - Cərgənin material payında onluq vergül, yoxsa nöqtə

- Kontekst: cərgə kartında «MATERİALLAR — cərgənin payı» 100-dən kiçik payı bir onluqla yazır. Prototip bu sətirdə
  nöqtə yazır: «Tros ≈ 14.3 metr» (P:10821, P:10826). Tətbiqin qalan bütün rəqəmləri vergüllədir.
- Seçimlər: a) vergül, tətbiqin qalanı kimi («≈ 14,3 metr»); b) yalnız bu sətirdə nöqtə, prototip kimi.
- Default: a (qurulub).
- Cavab:

### Q128 - Silmə / arxiv mətnlərində «kvartal» sözü, bağın termini başqa olanda

- Kontekst: prototip «Kvartalı sil?», «Kvartalı arxivə göndər?», «Bu kvartala bağlı qeyd yoxdur …», «Kvartal silinmir
  …» və «Arxiv kvartallar (n)» yazır (P:6904, P:6912, P:6907, P:13232, P:13263). «Parsel» və ya «Blok» terminli bağda
  Azərbaycan hal şəkilçilərini («Parseli», «Bloku», «Parsellər») termindən avtomatik qurmaq olmur.
- Seçimlər: a) hərfi söz hər yerdə qalsın, prototip kimi (qurulub); b) hər termin üçün ayrıca mətn (bağ
  parametrlərində termin formaları lazımdır, backend AN).
- Default: a.
- Cavab: sozleri ele etki sekilci isdemesin meselen: Bu kvartal arxive gonderilsin? Bu kvartal ucun bagli qeyd yoxdur. Bu formada olsa isder kvartal olsun isder parsel onsuzda sekilci lazim olmayacaq
