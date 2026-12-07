# SA qrupu (Super Admin, backend sənədi 3) - suallar

Mənbə: prototip `sources/Super Admin.dc.html` (P:n), müştəri tərəfi `sources/agri FMS.dc.html` (FMS P:n), backend
`cdf45683` `src/modules/platform/`, Backend Handoff P-01 .. P-10 (`sources/wiki/Backend Handoff.md:573-591`), ADR-0016,
`OWNER-QERARLAR-2.md` §48 / §49 (Z-30). Backend sənədi: `docs/backend/DOC3-2026-12.md` (BR-161 .. BR-178). Heç bir ekran
hələ qurulmayıb; bu suallar backend-ə nə istəyəcəyimizi müəyyən edir. Backend yolları `src/modules/platform/` altındadır
(başqa yer olanda tam yazılıb).

Necə cavablamalı: «Cavab:» sətrinə hərf və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.

---

### Q723 - Lisenziyanın kommersiya hissəsi: tarif, qiymət, bitmə tarixi, aylıq ödəniş indi istənsinmi

Kontekst: prototipdə hər müştərinin tarifi (Başlanğıc 49 ₼ / 1 bağ, Standart 119 ₼ / 3, Pro 249 ₼ / 5, hər artıq bağ
+30 ₼), başlama və bitmə tarixi, aylıq ödənişi var; İcmal «Aylıq gəlir» göstərir, «Diqqət tələb edir» bitən
lisenziyaları sayır.

- Prototip: P:518-519 (tariflər), P:613-614 (aylıq ödəniş, dondurulmuşda 0), P:330-348 («Lisenziya & tarif» səhifəsi),
  P:460-484 (Lisenziya pəncərəsi: tarif, limit, bitmə tarixi, aylıq ödəniş), P:722-725 (bitib / ≤30 gün qalıb).
- Backend: yalnız bağ limiti var (`services/platform-organization.service.ts:322-357`); tarif, tarix, qiymət yoxdur.
  Sizin qeydləriniz: «açar sistemi MVP-dən sonra» (`OWNER-QERARLAR.md:655`), qiymətlər «təxmin, hələlik qalsın»
  (`wiki/modules/Super Admin.md:19`), Z-30 bənd h «qeyd üçün; qərar deyil» (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:253`).

- a) Hamısı indi: tarif, qiymət cədvəli, tarixlər, aylıq ödəniş və İcmal-da «Aylıq gəlir» (prototip kimi; backend hesablayır).
- b) İndi yalnız bağ limiti (səbəblə); tarif, tarix və pul sonra.
- c) İndi tarif və tarixlər (başlama, bitmə, sınaq sonu) + bitmə xəbərdarlıqları; qiymət və aylıq ödəniş qiymətlər təsdiq
  olunanda.
- Tövsiyəm: c. Səbəb: «lisenziyası bitən müştərini görmək» panelin əsas işidir və qiymətdən asılı deyil; qiymətləri isə
  özünüz «təxmin» adlandırmısınız, backend-ə təsdiqsiz rəqəm yazdırmaq sonra köçürmə işi yaradır [Ehtimal].
- Default: c.

Cavab: c (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q724 - «Sınaq» müştəri: ayrıca status, yoxsa lisenziyanın bir sahəsi; bitəndə nə olur

Kontekst: prototipdə üç status var: Aktiv, Sınaq, Dondurulub. Backend-də iki: ACTIVE və SUSPENDED.

- Prototip: P:527 (üç status), P:169 (status çipləri), P:723 (sınaq müddəti bitəndə yalnız xəbərdarlıq), P:613 (sınaqda
  aylıq ödəniş 0).
- Backend: `models/organization/organization-status.enum.ts:2-5` (ACTIVE, SUSPENDED); SUSPENDED-də üzvlər daxil ola
  bilmir (`controllers/platform-organization.controller.ts:187`).

- a) Üçüncü status TRIAL (üzvlər aktiv kimi daxil olur); sınaq bitəndə yalnız xəbərdarlıq.
- b) Status iki qalır; sınaq lisenziyanın «sınaq sonu» tarixidir, siyahıda «Sınaq» yazısı ondan çıxır; bitəndə yalnız
  xəbərdarlıq.
- c) b kimi, amma sınaq və ya lisenziya bitəndə hesab avtomatik dondurulur.
- Tövsiyəm: b. Səbəb: sınaq «girişə icazə» yox, «ödənişin vəziyyəti»dir, statusa qoşulsa hər giriş yoxlamasına yeni hal
  girir; prototip də bitəndə bağlamır, yalnız xəbər verir (P:723), c isə müştərini xəbərsiz kəsir [Ehtimal].
- Default: b.

Cavab: a (sahib 2026-12-07)

### Q725 - Dondurulmuş müştəri girəndə nə görsün

Kontekst: prototipdə dondurulmuş müştərinin giriş ekranında qırmızı kart çıxır: «Hesabınız dondurulub. Panelə giriş üçün
lisenziya tələb olunur… Məlumatlarınız silinmir» və səbəb. Backend bu gün belə istifadəçiyə ümumi «E-poçt və ya parol
yanlışdır» cavabını verir.

- Prototip: FMS P:123-129 (kart, səbəb), FMS P:8391 (açıq sessiya 15 saniyədə bağlanır), P:1075 (pəncərənin izahı).
  Handoff P-07: «login → 403 + «lisenziya tələb olunur» mesajı; cəhd tenant auditinə» (sizin 28.10 qərarınız).
- Backend: `src/modules/auth/services/auth.service.ts:73-87` (dondurulmuş təşkilatın üzvü parol yoxlanmadan ümumi 401
  alır). Deaktiv hesab üçün siz eyni sualda «düzgün paroldan sonra xüsusi mesaj» seçmisiniz (OQ-7 a, BR-04).

- a) Düzgün paroldan sonra dondurulma kartı və səbəb; yanlış parolda ümumi mesaj; cəhd müştərinin auditinə yazılır.
- b) Bu gün kimi: ümumi «E-poçt və ya parol yanlışdır».
- Tövsiyəm: a. Səbəb: kart yalnız parolu bilən adama çıxır, yəni yad adam heç nə öyrənmir; b-də müştəri parolunu səhv
  sanıb bərpa edir və yenə girə bilmir, sizə zəng edir. Deaktiv hesabda seçdiyiniz qayda ilə də eynidir [Əminəm].
- Default: a.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q726 - Platforma auditinə hansı əməliyyatlar yazılsın

Kontekst: prototipin «Platforma auditi» bütün super admin əməliyyatlarını göstərir; müştəri profilindəki «Platforma
tarixçəsi» də. Backend-in platforma jurnalı bu gün yalnız sessiyaları (başladı, uzadıldı, bitdi) və səssiz girişdəki
dəyişiklikləri yazır.

- Prototip: P:526 (əməliyyatlar: panelə giriş, sessiyalar, lisenziya, status, daxili qeyd, ixrac), P:406 («Bütün super
  admin əməliyyatları, silinməz»), P:319-327 (profilin tarixçəsi). Handoff `:580` eyni siyahı; P-10 «ixrac auditə düşür».
- Backend: icazə verilən əməliyyatlar yalnız 4 sessiya kodudur
  (`src/infrastructure/database/migrations/1790394700000-AddPlatformAuditActionCheck.ts:13`); status, bağ limiti, təşkilat
  yaradılması, dəvət linki yalnız müştərinin öz jurnalına gedir (`services/platform-organization.service.ts:147-166`,
  `:303-309`, `:347-353`). Panelə girişin yazılmaması sizin 09-23 qərarınızdır (ADR-0016 P5 b); 11-04-də isə ayrıca
  platforma jurnalını seçdiniz (Z-30.5 b), siyahısını yazmadan.

- a) Hamısı: panelə giriş, təşkilat yaradılması, dəvət linki, status, lisenziya / limit, daxili qeyd, ixrac (prototip
  kimi; müştərinin öz jurnalındakı sətirlər də qalır).
- b) a kimi, amma panelə giriş yazılmır (09-23 qərarı qalır).
- c) Bu gün kimi: yalnız sessiyalar və səssiz dəyişikliklər.
- Tövsiyəm: a. Səbəb: tək parol bütün müştəriləri açır (MFA yoxdur, Z-30.6 a); kimin nə vaxt panelə girdiyi yazılmasa,
  oğurlanmış parolla girişi heç nə göstərmir. Digər sətirlər onsuz da müştəri jurnalında var, platforma jurnalı onları
  bir yerdə göstərir [Ehtimal].
- Default: a.

Cavab: a (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

### Q727 - Yeni müştəri yaratma və dəvət linki ekranları, telefon və rayon

Kontekst: prototipdə yeni müştəri yaratmaq və sahibin dəvət linkini yenidən göndərmək üçün ekran yoxdur; profil isə
sahibin telefonunu və rayonu göstərir. Backend-də hər iki əməliyyat var, telefon və rayon yoxdur.

- Prototip: P:208 (profil: sahib · rayon · e-poçt · telefon), P:182 və P:898 (siyahıda rayon, axtarışda rayon); yaratma
  düyməsi yoxdur (P:161-199, P:375-402-də yalnız admin əlavə etmək var).
- Backend: `POST /v1/platform/organizations` {ad, sahibin adı, e-poçtu}, bir dəfəlik link qaytarır
  (`controllers/platform-organization.controller.ts:68-81`, `models/organization/create-organization-request.dto.ts:14-51`);
  dəvət linkini yeniləmək (`:113-130`); təşkilatda yalnız ad saxlanır (`models/organization/organization.type.ts:8-12`).

- a) İki ekran qurulur (yeni müştəri: ad, sahibin adı, e-poçtu, linki kopyala; İstifadəçilər tabında «Linki yenilə»);
  telefon saxlanmır, rayon bağların yerindən götürülür.
- b) Ekran qurulmur; müştəri backend API ilə yaradılır.
- c) a + təşkilata telefon və rayon sahələri (yaradanda və sonra dəyişmək olar).
- Tövsiyəm: c. Səbəb: ekran olmasa hər yeni müştəri üçün proqramçı lazımdır; telefon isə lisenziya bitəndə zəng etmək
  üçündür (prototipin qeyd nümunəsi də «12.11-də zəng», P:308) [Ehtimal].
- Default: c.

Cavab: c (sahib 2026-12-07: «qalanları hamısı tövsiyəyə uyğun»)

---

## Mənbə cavab verdiyi üçün soruşulmayanlar

- Rollar (Owner / Dəstək / Analitik), «Super adminlər» səhifəsi, admin seçicisi, adların gizlədilməsi: tək admin (sizin
  Z-30.1 a, `OWNER-QERARLAR-2.md:322`).
- MFA: yoxdur (Z-30.6 a).
- İki giriş rejimi A / B, dondurulmuş müştəriyə giriş, 30 / +15 / 120 dəqiqə, ayrıca platforma jurnalı, «Shoomla dəstək»
  adı: Z-30.2 .. Z-30.7; backend-də qurulub.
- A girişinin özü və səbəbi müştərinin auditində: Z-30.2 «normal giriş müştəri auditində görünür» (BR-167).
- Status və limit dəyişikliyində səbəb ≥5: Handoff P-06 / P-07 (BR-168, BR-169).
- Müştəri statistikası: «indiki hamısı + gələcəkdə hamısı» (sizin P3, `OWNER-QERARLAR.md:521`; BR-173).
- Xəbərdarlıq hədləri 30 və 14 gün: Handoff P-08 (BR-172).
- Daxili qeydlər: prototipdə var, backend-də yox; «frontend məntiqi əvvəl» qaydanız (2026-11-30) ilə BR-175 yazıldı.
- R-51-in kodu (Handoff 409, backend 422): §48 - kod qalır.
- «DEMO müştərilər» açarı: yalnız prototipin datasıdır (plan: «server-də yoxdur»).
- Platformaya parolla giriş səhifənin yenilənməsindən sonra: texniki məsələdir, backend-ə BR-178 kimi yazıldı.

## Əvvəlki sessiyalardan açıq suallar

`MORNING_QUESTIONS.md`-də «Cavab:» sətri boş olan 216 sualdan (Q345 .. Q673) 138-i «Boş qalan = Tövsiyəm» qaydalı
fayllarla (`docs/questions/open-2026-11-23.md:10`, siz 2026-11-30-da qaytarmısınız; `OPEN-2026-11-19.md:10`) bağlanıb,
Q649 geri götürülüb. Aşağıdakı 73 sual sizə heç vaxt cavab üçün göndərilməyib və heç bir faylda cavabı yoxdur; hamısı
«Default» ilə qurulub. Cavabı öz yerində yazın (`MORNING_QUESTIONS.md`, sətir nömrəsi ilə).

Diqqət: bu 4 sualda Tövsiyəm qurulandan fərqlidir, cavab qurulanı dəyişə bilər:

| Q    | mövzu                                        | sətir | Tövsiyəm | qurulan |
| ---- | -------------------------------------------- | ----- | -------- | ------- |
| Q604 | Maaş pəncərəsində işçinin gəldiyi günlər     | 3647  | b        | a       |
| Q616 | «Satış xülasəsi»ndə eyni satış üçün iki maya | 3827  | b        | a       |
| Q617 | Önbaxışsız PHI satışında 422 `phiReason`     | 3846  | b        | a       |
| Q673 | Çox kiçik məbləğli ildə qrafikin Y oxu       | 4647  | b        | a       |

Q667 (məbləğ görməyən rolda qrafik, sətir 4558): Tövsiyəm b, heç nə qurulmayıb (Q611-i gözləyirdi; Q611 2026-12-06-da
cavablandı).

Qalan 68 sual (Tövsiyəm = Default = qurulan):

| suallar                    | mövzu                                                               | sətirlər  |
| -------------------------- | ------------------------------------------------------------------- | --------- |
| Q586 .. Q589               | §48 kataloq qərarları, göl oxusu, rol adı / əsas rol                | 3349-3426 |
| Q590                       | Suvarma modulunun 13 açıq sualı (IQ-1 .. IQ-13)                     | 3430-3444 |
| Q591 .. Q603, Q605, Q606   | materiallar, tara, maliyyə (BW8h3 .. BW8j9)                         | 3448-3687 |
| Q607 .. Q610               | «Tamamla», Aqronom və icarə, günəmuzd «Bütün bağlar», tərəf importu | 3691-3747 |
| Q612 .. Q615               | tara vergülü, anbar axtarışı, `shipReminderDays`, Menecer × ləğv    | 3779-3825 |
| Q618, Q619                 | axtarış xətası, material «Bütün bağlar»                             | 3865-3890 |
| Q632 .. Q640, Q646, Q647   | Xəbərdarlıqlar, material importu, tara                              | 4073-4233 |
| Q641 .. Q645, Q650, Q651   | kataloq importu / ixracı                                            | 4155-4305 |
| Q652 .. Q658               | xəta mətnləri, hədlər                                               | 4311-4421 |
| Q659 .. Q666, Q668 .. Q672 | İdarə paneli                                                        | 4444-4645 |

Qeyd: Q594, Q596, Q600-da Tövsiyəm sonradan düzəlişlə qurulub; Q640 yalnız Claude-un faylında «Q640 a» kimi keçir, sizin
cavab yoxdur.

Cavablandı (sahib 2026-12-07: «q724-a / qalanlari hamisi tovsiyyene uygun»): Q724 a, qalan hamısı Tövsiyəm ilə; hər
sualın «Cavab:» sətri öz yerində doldurulub. Qurulanı dəyişənlər (Q604 b, Q616 b, Q617 b, Q667 b, Q673 b, Q728 a və
yoxlamada tapılan Q589 a: `NewRoleDialog.tsx:9` hələ 120 simvol) `task_plan.md` Phase OC-dədir.
