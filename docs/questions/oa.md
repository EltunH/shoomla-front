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

Cavab: hisse1:b, hisse2;a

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

Cavab:a

### Q718 - Audit «Əməliyyat» süzgəci real backend-də, backend söz üzrə süzgəci verənə qədər

Mənbə: OA1 (`docs/inventory/drafts/oa1-audit.md` OA1-8), canlı `scripts/parity/oa/out/oa1-app-real-1280.txt`; AN-385 /
BR-156

- Kontekst: Q677 b ilə «Əməliyyat» süzgəci quruldu. Seçimlər sözdür («yaradıldı», «dəyişdi», «giriş etdi» ...); bir söz
  backend-in bir neçə koduna uyğundur (məs. «yaradıldı» = `parcel_created`, `party_created` ...). Bugünkü backend yalnız
  bir dəqiq kod qəbul edir. Mock-da süzgəc tam işləyir; real backend-də «giriş etdi» və «çıxış etdi» işləyir, qalan
  sözlər boş siyahı verir (canlı: `operation=created` 200, 0 sətir). Backend-ə BR-156 yazılıb: söz üzrə və bir neçə
  dəyərlə süzgəc.
- a) Belə qalsın: real backend-də çox söz boş siyahı göstərir, backend BR-156-nı edəndə özü düzələcək.
- b) Real backend-də yalnız işləyən sözlər (dəqiq kodu olanlar) siyahıda olsun, qalanları BR-156 gələnə qədər görünməsin.
- c) Real backend-də süzgəc heç nə göndərməsin (seçim siyahını dəyişmir).
- Tövsiyəm: b. Səbəb: a istifadəçiyə «belə qeyd yoxdur» deyə yalan nəticə göstərir; c seçimin heç nə etməməsi ilə eyni
  dərəcədə çaşdırır; b-də görünən hər seçim düz nəticə verir [Ehtimal]. Sizin Q685 cavabınız (real backend-in çatışmazlığı
  backend-dən tələb olunur) a-nı dəstəkləyir, ona görə Default a-dır.
- Default / Built: a (OA1).
- Qeyd (sual deyil, Q678 b-nin nəticəsi): bağ seçiləndə bağa aid olmayan qeydlər (girişlər, təşkilat səviyyəli
  dəyişikliklər) görünmür, çünki backend bağa görə süzür; onlar «Bütün bağlar»da görünür.

Cavab:b eger backendde bize lazim olacaq statuslar yoxdursa isteyekde ondan ya hamisin basa dusub yaza bileceksen ora?

Q717 a-nın tətbiqindən çıxan üç kiçik sual (2026-12-07, mənbə `docs/inventory/drafts/ob-close-rule-research.md`). İş
bloklanmır: Default ilə qurulur.

### Q720 - Altdakı «İmtina» / «Ləğv et» düyməsi dolu formada da soruşsun?

- Kontekst: Q717 a ilə ×, Escape və kənar klik dolu formada «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» soruşur.
- a) Bəli, «İmtina» da soruşsun: bağlamağın bütün yolları eyni davranır.
- b) Xeyr, «İmtina» dərhal bağlasın: istifadəçi düyməni bilərək basıb.
- Tövsiyəm: a. Səbəb: bir qayda; «İmtina» ilə «Yadda saxla» yan-yanadır, səhvən basılır [Ehtimal].
- Default / Built: a.

Cavab: a (sahib 2026-12-07: «3nüdə default qəbul edirəm»)

### Q721 - Bağlananda yazılanı özü saxlayan yan panellər (Əkin paneli, Alış paneli) soruşsun?

- Kontekst: Əkin paneli bağlananda qaralamanı saxlayır və yenidən açanda qaytarır (OQ-30 a,
  `src/test/plantingDrawerGate.test.tsx:108`); Alış paneli də formanın bir hissəsini saxlayır. Bunlarda yazı itmir.
- a) Soruşmasın, dərhal bağlansın: heç nə itmir.
- b) Digərləri kimi soruşsun.
- Tövsiyəm: a. Səbəb: sual yalnız yazı itəndə lazımdır; itməyən yerdə artıq klikdir [Ehtimal].
- Default / Built: a.

Cavab: a (sahib 2026-12-07)

### Q722 - Açılanda dəyərlə gələn forma «dolu» sayılsın?

- Kontekst: bəzi pəncərələr dəyərlə açılır (məs. sahədəki materialın qaytarışında miqdar tam miqdarla gəlir).
- a) Yox: yalnız istifadəçi açılış dəyərini dəyişibsə soruşsun.
- b) Bəli: sahədə dəyər varsa soruşsun.
- Tövsiyəm: a. Səbəb: istifadəçi heç nə dəyişməyibsə, itən bir şey yoxdur [Ehtimal].
- Default / Built: a.

Cavab: a (sahib 2026-12-07)

### Q719 - Bütün bağa yazılan aqronom tövsiyəsinin kartında «bütün bağ» sözü

Mənbə: OA3 (`docs/inventory/drafts/oa3-agronomy-quarter.md`), Q688 b; prototip P:11834

- Kontekst: Q688 b ilə kvartal istəyə bağlı oldu. Kvartalsız tövsiyənin kartında prototip yalnız bağın adını yazır
  («07.07.2026 · Quba Bağı · yazdı: …»). OA3 bağın adından sonra «· bütün bağ» əlavə etdi; axtarış da bu sözlə tapır.
- a) «bütün bağ» qalsın: oxuyan kvartalın unudulmadığını, tövsiyənin bütün bağa verildiyini görür.
- b) Prototip kimi yalnız bağın adı.
- Tövsiyəm: a. Səbəb: kvartalı olan kartlarda kvartal yazılır; kvartalsız kartda heç nə yazılmasa, «kvartal unudulub»
  və «bütün bağa» fərqlənmir [Ehtimal].
- Default / Built: a (OA3).

Cavab:a
