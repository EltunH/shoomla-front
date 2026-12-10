# Sahib sualları: Phase LIC2 (Lisenziya ödəniş qeydləri) və UPR2

Tarix: 2026-12-10. Hər sualın «Default»u ilə qurulur, cavabı gözləmədən (group run order). Cavabı «Cavab:» sətrinə yaz.
Açıq qalan köhnə suallar (default ilə qurulur): Q740 b, Q741 a, Q745 a (`MORNING_QUESTIONS.md:4970-5045`).
Mənbə: `docs/inventory/drafts/lic2-licence-payments.md` «Questions».

### Q746 - «Lisenziya» düyməsi və «Dəyiş» indi nəyi açsın

Mənbə: P:214 «Lisenziya» düyməsi, P:344 «Dəyiş» (hər ikisi tarif + limit + bitmə pəncərəsini açırdı, P:964, P:1006);
Q733 ilə bu pəncərə iki ayrı işə bölünür: ödəniş qeydi (Q734 a) və bağ limiti (BR-169).

- a) Profil başlığında «Lisenziya» düyməsi «Ödəniş qeyd et» pəncərəsini açır; «Lisenziya» tabında «Ödəniş qeyd et» və
  «Limiti dəyiş» düymələri; «Lisenziya» səhifəsində hər sətirdə «Ödəniş» və «Limit» düymələri.
- b) «Lisenziya» düyməsi profili «Lisenziya» tabına keçirir (pəncərə açmır); qalanı a kimi.
- c) Bir pəncərə qalır, içində iki hissə (ödəniş və limit).
- Tövsiyəm: a. Səbəb: ən çox ediləcək iş ödəniş qeydidir, bir kliklə açılır; limit nadir dəyişir, tabda və sətirdə
  ayrıca durur [Subyektiv].
- Default: a

Cavab:

### Q747 - Sınaq müddətini uzatmaq və «Sınaq bitir» tarixinin ilk dəyəri

Mənbə: Q737 a (status pəncərəsində «Sınaq bitir» məcburidir); DOC3 BR-168 (TRIAL → TRIAL yeni tarixlə: sınağı uzatmağın
yeganə yolu, Proposal); bu gün status pəncərəsi cari statusu təklif etmir (ST-8).

- a) Sınaqda olan müştəridə status pəncərəsi «Sınaq» seçimini də göstərir (cari tarix doldurulmuş); tarix dəyişib səbəb
  yazılanda sınaq uzanır; eyni tarix: «Heç nə dəyişməyib.». Aktiv / Dondurulub-dan «Sınağa keçir»də tarix boş açılır.
- b) a kimi, amma «Sınağa keçir»də tarix bu gün + 14 gün ilə doldurulmuş açılır.
- c) Sınaq uzadılmır: əvvəl Aktiv-ə, sonra yenidən Sınaq-a keçirmək lazımdır.
- Tövsiyəm: a. Səbəb: sınaq müddəti barədə qərar yoxdur, boş məcburi sahə admini tarixi düşünüb seçməyə məcbur edir
  (Q731 a ilə eyni yol); c iki lazımsız jurnal sətri yazır [Ehtimal].
- Default: a

Cavab:

### Q748 - Yeni sözlər (başlıqlar, sütunlar, xəbərdarlıqlar)

Mənbə: Q733 («ödənilib: ... tarixinə qədər»), DOC3 BR-165 sütun adı «Ödənilib (tarixə qədər)»; prototipdə ödəniş sözləri
yoxdur.

- a) Bu siyahı: səhifə və menyu «Lisenziya» (tarif sözü çıxır); sütun / xana «Ödənilib (tarixə qədər)», «Qalan», «Son
  ödəniş», «Sınaq bitir»; başlıq sətri «Müştəri 13.06.2026-dən · ödənilib: 10.01.2027-dək» / «· ödəniş qeydi yoxdur» /
  «· sınaq: 20.12.2026-dək»; pəncərə «Ödəniş qeyd et» (sahələr «Köçürmə tarixi», «Məbləğ, ₼», «Ödənilib (tarixə qədər)»,
  «Qəbz / ödəniş tapşırığı № (istəyə bağlı)»), toast «Ödəniş qeyd olundu»; ləğv «Ödənişi ləğv et», toast «Ödəniş ləğv
  edildi», sətirdə «Ləğv edilib · … · səbəb: …»; bölmə «Ödənişlər», boş «Ödəniş qeydi yoxdur.»; KPI «Bu ay daxil olan»
  (alt sətir «köçürmələr, ləğv edilənsiz»), «7 gündə bitən» və «Gecikən» (alt sətir «ödəniş / sınaq»); siyahı sıralaması
  «Ödəniş tarixi»; xəbərdarlıqlar «Ödəniş gecikib · N gün keçib · tarix», «Ödəniş yaxınlaşır · N gün qalıb · tarix»,
  «Ödəniş qeydi yoxdur · aktiv hesab, köçürmə qeyd olunmayıb»; jurnal «Ödəniş 250,50 ₼ · ödənilib: … → … · qəbz: …».
- b) a, amma gecikmə xəbərdarlığı prototipin sözü ilə qalır: «Lisenziya bitib · N gün əvvəl · tarix» və «Lisenziya
  bitir · N gün qalıb · tarix».
- Tövsiyəm: a. Səbəb: lisenziya artıq tarif deyil, ödənişdir; «Ödəniş gecikib» admininə nə etməli olduğunu (pulu
  soruşmaq) birbaşa deyir [Subyektiv].
- Default: a

Cavab:

### Q749 - «Lisenziya» səhifəsində KPI kartları: dörd, yoxsa beş

Mənbə: prototip P:994-998 (dörd kart: Aylıq gəlir, Bağ istifadəsi, 30 gündə bitən, Limiti dolan); DOC3 BR-183 «yaxınlaşan»
və «gecikən» sayını ayırır (Proposal); Q738 a «Bu ay daxil olan».

- a) Beş kart, prototipin şəbəkəsində (1280-də bir sıra, telefonda iki sütun): Bu ay daxil olan, Bağ istifadəsi, 7 gündə
  bitən, Gecikən, Limiti dolan.
- b) Dörd kart (prototip kimi): «7 gündə bitən» kartının alt sətrində «N gecikib».
- Tövsiyəm: a. Səbəb: gecikən ödəniş ən vacib rəqəmdir, alt sətirdə gözdən qaçar [Ehtimal].
- Default: a

Cavab:
