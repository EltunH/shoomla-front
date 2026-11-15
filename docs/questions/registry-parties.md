# Sahibə suallar: qrup RP (Reyestr tərəfləri: detal, silmə, «Bütün bağlar»)

Yazılıb: 2026-11-15, sessiya 32 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Nəticə (2026-11-15, sahibin cavabı «defaultları seçdim»): Q141 b, Q142 a, Q143 a, Q144 a.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir. Canlı ölçmələr sizin 03.11 datanızla
(Sahib, Quba Bağı və «Bütün bağlar»): `scripts/parity/registry-parties-g/out/`.

Təklif olunan iş (3 slice, hər birinin inventarı `docs/inventory/drafts/`-dadır):

1. RP1 (AR-09): tərəfin detal pəncərəsində «Mənbə» sətri və «ƏLAQƏLİ QEYDLƏR — CANLI» bloku: müştəridə «Satışlar»,
   «Açıq nisyə», «Alınan ödənişlər»; təchizatçı və torpaq sahibində «Anbar alışları», «Məsrəf / Sərmayə», «Verilən
   ödənişlər» («{n} qeyd · {məbləğ}» və ya «qeyd yoxdur»). Rəqəmləri backend verir (AN-3), mock maliyyə qeydlərindən
   hesablayır. `registry-detail-rp1.md`, 20 element.
2. RP2 (AR-10): «Silinsin?» pəncərəsinin üç vəziyyəti: açıq balans varsa qırmızı blok məbləğlə («Açıq balans var:
   −52 399 ₼ — …») və «Sil» bağlı; balans 0, amma qeyd varsa sarı xəbərdarlıq («Bu qeydlə bağlı 5 satış/ödəniş qeydi var
   — …»); heç nə yoxdursa «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.». `registry-delete-rp2.md`, 20 element.
3. RP3 (AR-03): «Bütün bağlar» seçiləndə Müştərilər / Təchizatçılar / Torpaq sahibləri siyahısı bütün bağlarınızdan
   birləşmiş görünür, yalnız baxış üçün: sətirdə «{ad} · {bağ}», STATUS və redaktə sütunu yoxdur, «Yeni …» düyməsi
   yoxdur, detalda düymə yoxdur. İndi tətbiq orada siyahı göstərmir, yalnız «bağ seçin» yazır.
   `registry-allfarms-rp3.md`, 20 element.

Faktlar (sual deyil):

- Tərəf siyahısındakı balans mock-da sabit rəqəm idi: Maliyyədə ödəniş yazanda Reyestrdəki balans dəyişmirdi, silmə
  bloku da köhnə rəqəmə baxırdı. RP2-də mock siyahının balansını Kassa ilə eyni hesabdan oxuyacaq. Backend-də bu onsuz
  da belədir (AN-2).
- Prototipdə blok olan tərəfdə qeyd olsa da sarı xəbərdarlıq görünmür, yalnız qırmızı blok (P:17109; canlı: Bakı
  Marketləri ASC, 2 qeyd). Prototip kimi quracağam.
- «Bütün bağlar»da axtarış bağın adına görə də tapır («test» → «Bakı Marketləri ASC · Test», canlı). Prototip kimi.
- «Bütün bağlar»da deaktiv tərəf cədvəldə solğun göstərilmir (prototip yalnız redaktə olunan siyahıda solğunlaşdırır,
  P:10053). Prototip kimi quracağam; telefonda kartın status yazısı qalır.
- «Bütün bağlar»da «İmport» və «İxrac» düymələri prototipdə görünür; tətbiqdə hələ «tezliklə»dir. Onlar import /
  ixrac qrupuna (AR-16) aiddir, bu qrupa daxil deyil.
- Əvvəlki sessiyalardan cavabsız sual qalmayıb: Q127 .. Q140 hamısı cavablanıb (`MORNING_QUESTIONS.md`,
  `docs/questions/followups-f1.md`).

## Yeni suallar

### Q141 - Torpaq sahibinin detalında «Kateqoriya» sətri

- Kontekst: prototip torpaq sahibinin detalında «Kateqoriya —» sətri göstərir (P:9837: müştəri deyilsə «Kateqoriya»).
  Torpaq sahibinin formasında kateqoriya xanası yoxdur (P:16338), ona görə bu sətir həmişə «—» olur (canlı:
  dsfersefewdfw). Tətbiqdə bu sətir yoxdur.
- Seçimlər: a) prototip kimi «Kateqoriya —» göstərilsin; b) göstərilməsin (doldurmaq üçün yer yoxdur, həmişə boşdur).
- Default: b. Səbəb: həmişə boş olan sətir istifadəçiyə nəyinsə doldurulmadığını düşündürür, amma onu doldurmaq
  mümkün deyil.
- Cavab:

### Q142 - Detalda «Mənbə» sətri

- Kontekst: prototip hər tərəfin detalında «Mənbə: istifadəçi əlavəsi» yazır (P:9840). Başqa dəyər («baza qeydi
  (demo)») yalnız prototipin köhnə demo sətirləri üçündür, sizin datanızda yoxdur. Yəni bu gün sətir həmişə eynidir.
  Gələcəkdə import (AR-16) ilə gələn tərəf üçün «import» yazmaq olar.
- Seçimlər: a) göstərilsin: backend tərəfin mənbəyini verir (`source`: əl ilə / import), indi hamısı «istifadəçi
  əlavəsi»; b) göstərilməsin.
- Default: a. Səbəb: prototipdə var, ucuzdur, import gələndə mənalı olacaq.
- Cavab:

### Q143 - «Əlaqəli qeydlər» hansı qeydləri sayır

- Kontekst: prototip əlaqəli qeydləri tərəfin ADI ilə və yuxarıda seçilmiş bağ süzgəci ilə sayır; «Açıq nisyə»ni isə
  bütün bağlar üzrə adla toplayır (P:9843-9845, P:9844). Nəticə: «Bütün bağlar»da «Bakı Marketləri ASC · Test»
  (hərəkəti yoxdur) detalında Quba-nın satışları və 52 400 ₼ ödənişi görünür (canlı). Bu, detalın öz yazısına ziddir:
  «digər bağda eyni ad AYRI tərəfdir», balans da yalnız öz bağınındır.
- Seçimlər: a) yalnız bu tərəfin öz qeydləri (öz bağında), balans kimi; b) prototip kimi: adla, seçilmiş bağ
  süzgəci ilə, nisyə bütün bağlar üzrə.
- Default: a. Səbəb: sizin «bağ-bağ» qaydanız (tərəf bağa məxsusdur) və balansla eyni məntiq; tək bağda nəticə
  prototiplə eynidir, fərq yalnız «Bütün bağlar»da və eyni adlı tərəfdə.
- Cavab:

### Q144 - Torpaq sahibini silərkən siyahının adı

- Kontekst: prototip torpaq sahibini silərkən «dsfersefewdfw — Təchizatçılar siyahısından silinəcək.» yazır (P:9704:
  torpaq sahibləri prototipdə təchizatçılar tabının içindədir). Tətbiq indi «… Torpaq sahibləri siyahısından
  silinəcək.» yazır.
- Seçimlər: a) «Torpaq sahibləri siyahısından» (tətbiqdəki kimi, istifadəçinin gördüyü siyahı); b) prototip kimi
  «Təchizatçılar siyahısından».
- Default: a.
- Cavab:

Soruşulmayanlar (mənbə cavab verir): üç vəziyyətin mətnləri və rəngləri (P:4115-4135, P:17109-17111), qeyd sayının
tərkibi (P:9688-9689), «Bütün bağlar» yalnız baxışdır (OQ-2 c), sətir adı «{ad} · {bağ}» (P:9799), detal düymələri
«Bütün bağlar»da yoxdur (P:9921-9923).
