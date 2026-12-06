# OA qrupu (sahibin 2026-12-06 cavablarından çıxan iki aydınlaşdırma) - suallar

Mənbə: `docs/questions/owner-open-2026-12-05.md` (Q683 və Q710 cavablarınız). Qalan cavablar tətbiq olunur; bu iki sual
işi bloklamır: cavaba qədər bu gün qurulan qalır.

Necə cavablamalı: «Cavab:» sətrinə hərf və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.

---

### Q716 - Audit jurnalının «Modul» sütununda iki backend kodunun adı (Q683-ün aydın variantı)

Mənbə: backend `src/modules/audit/audit.constant.ts:7-37`, `src/modules/tenure/services/tenure.service.ts:35`,
`src/modules/platform/platform.constant.ts:17-22`; app `src/shared/i18n/locales/az.json:6360-6366`

Sizin sualınız: «sistem deyəsən Tənzimləmələrdir?». Xeyr, ikisi ayrı şeylərdir:

- Tənzimləmələrin öz kodu var (`settings:farm`) və jurnalda artıq «Tənzimləmələr» kimi görünür. Bu sual ona aid deyil.
- `tenure` kodu ilə yazılan qeydlər: kvartalın mülkiyyət / icarə məlumatı dəyişəndə - mülkiyyət növü, torpaq sahibi,
  icarə haqqı, ödəniş qaydası, müqavilə №, icarənin başlanğıc və son tarixi, müqavilədəki sahə.
- `platform` kodu ilə yazılan qeydlər: təşkilatın içində yox, Shoomla administratorlarının (Super Admin) sizin təşkilat
  üzərində etdiyi işlər - təşkilatın yaradılması, dəvət linkinin yenidən göndərilməsi, təşkilatın statusunun dəyişməsi
  (aktiv / dayandırılıb), bağ limitinin dəyişməsi.

Prototipdə bu iki kodun adı yoxdur. Bu gün app `tenure`-ı «Bağlar & Torpaq» (kvartalın öz dəyişiklikləri ilə eyni ad),
`platform`-u «Shoomla dəstək» yazır.

Hissə 1 - `tenure` (mülkiyyət / icarə dəyişiklikləri):

- a) «Bağlar & Torpaq» - kvartalın digər dəyişiklikləri ilə eyni modul adı (indiki kimi).
- b) «Mülkiyyət / İcarə» - app-in Bağlar ekranında bu məlumatın öz adı (`az.json:1575`).
- Tövsiyəm: b. Səbəb: jurnalda «Bağlar & Torpaq» süzgəci həm kvartal, həm icarə qeydlərini qarışdırır; «Mülkiyyət / İcarə»
  icarə müqaviləsinin kim tərəfindən, nə vaxt dəyişdiyini axtaranda dərhal tapılır [Subyektiv].
- Default / Built: a.

Hissə 2 - `platform` (Shoomla administratorunun təşkilat üzərindəki işləri):

- a) «Shoomla dəstək» (indiki kimi; «Kim» sütununda da administrator «Shoomla dəstək» kimi görünür).
- b) «Platforma».
- c) «Shoomla administrasiyası».
- Tövsiyəm: a. Səbəb: «Kim» sütunu ilə eyni addır və istifadəçi üçün aydındır - bu dəyişikliyi Shoomla komandası edib
  [Subyektiv].
- Default / Built: a.

Cavab:

### Q717 - Bütün pəncərələr üçün bir bağlanma qaydası (Q710-a əlavəniz)

Mənbə: Q710 cavabınız; kod `src/shared/ui/Modal.tsx:237-244`, `src/shared/ui/Drawer.tsx:51`; sayım 2026-12-06: 65 faylda
mərkəz pəncərə (Modal), onlardan 34 faylda pəncərə kənar kliklə bağlanmır (`dismissible={false}`), 9 faylda yan panel
(Drawer, kənar kliklə bağlanır).

- Bu gün necədir: iki qayda var. Sadə təsdiq, yalnız oxunan pəncərə və yan panel kənar kliklə bağlanır. İçində yazı
  sahəsi olan forma (məs. yeni iş, səbəb yazılan ləğv) bağlanmır ki, yazılan itməsin (Q691 a). Siz düz deyirsiniz:
  istifadəçi hansının bağlanacağını əvvəlcədən bilmir.
- a) Hamısı bağlanır (Escape və kənar klik). Formaya nəsə yazılıbsa, bağlanmazdan əvvəl kiçik sual çıxır: «Yazdıqlarınız
  yadda saxlanmayıb. Bağlansın?» - «Bəli, bağla» / «Formaya qayıt». Heç nə yazılmayıbsa, dərhal bağlanır.
- b) Heç biri kənar kliklə bağlanmır; yalnız ×, «İmtina» və Escape ilə. (Prototip təsdiqləri belədir.)
- c) Bu gün olduğu kimi (iki qayda).
- Tövsiyəm: a. Səbəb: bir qayda, sizin Q679 b və Q710 a seçimlərinizlə eyni istiqamət; yazı itmir, çünki dolu forma
  soruşur. Ən geniş yayılmış davranış da budur [Subyektiv]. Mənfi tərəfi: ən böyük işdir - 34 pəncərə faylında və 9 yan panel faylında
  «nəsə yazılıbmı» yoxlaması lazımdır, bir neçə slice [Ehtimal]. b daha ucuzdur (bir ortaq dəyişiklik), amma sizin Q679 b / Q710 a
  seçimlərinizin əksidir.
- Default / Built: c (cavaba qədər).

Cavab:
