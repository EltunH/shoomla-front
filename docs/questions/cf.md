# CF qrupu (ortaq təsdiq pəncərəsi ConfirmDialog) - suallar (2026-12-05)

Slice CF1 (`docs/process/BACKLOG-2026-12-04.md` sətir 49, audit F2-05). İnventar `docs/inventory/drafts/cf1-confirm-frame.md`.
Canlı: prototip `scripts/parity/cf/out/cf1-proto-*.txt`, app `scripts/parity/cf/out/cf1-app-*.txt` (skriptlər
`scripts/parity/cf/cf1-proto.mjs`, `cf1-app.mjs`).

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən
  fərqlidirsə, ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Prototipdə pəncərəsi olan 10 çağırış öz prototip pəncərəsinə uyğunlaşır: en (440 / 420 / 880), kölgə, fon (.42 / .44 /
  .5), plitə (ikon kvadratı) var ya yox, «İmtina» / «Ləğv et» / «Geri» / «Bağla», düymə hündürlüyü 39 ya 44, təsdiq
  düyməsinin rəngi (lot və göndərmədə tünd #0f172a). Mənbə: hər çağırışın P:sətri inventarda (variant A-F).
- Reyestr silmə pəncərəsi (variant A) prototipdə də 1280-də 880 endədir (beş hissəli kart, P:58-59, canlı 880×297); app
  burada artıq düzdür.
- Açılanda fokus pəncərənin içinə (imtina düyməsinə) keçir və Tab pəncərədən çıxmır; prototipdə fokus səhifədə qalır.
  Əlçatanlıq qaydası (TX5-15 kimi), dəyişmir. Bağlananda fokus açan düyməyə qayıdır (indi body-yə düşür).
- Sorğu gedərkən pəncərə bağlanmır və ikinci klik sorğu göndərmir (sizin 2026-11-09 qaydanız). Dəyişmir.

### Q709 - Prototipdə pəncərəsi olmayan 14 təsdiq hansı çərçivədə olsun

Mənbə: CF1-G1 .. G4, çağırışlar CF1-C1 .. C3, C9, C12, C13, C15, C17 .. C19, C21 .. C24; canlı `cf1-app-1280.txt` DEACT

- Kontekst: sizin qaydanıza görə (ləğv, silmə, geri alma, deaktiv, bərpa həmişə təsdiqlə) app 14 yerdə təsdiq soruşur, prototip
  isə orada bir kliklə edir (məs. açar P:9737, istifadəçi açarı P:10080, göl «Geri qaytar» P:10473, arxivdən qaytarma
  P:13256) və ya pəncərəsi yoxdur (PHI geri alma, sərmayə / proqnoz silmə, rolların köçürülməsi). Bu gün hamısı reyestr silmə
  çərçivəsindədir: 1280-də 880 en, plitə, «Ləğv et». Prototipin öz qaydası: beşdən az hissəli kiçik kart genişlənmir
  («kiçik modallar kompakt qalır», P:57-59); bu təsdiqlər 3 hissəlidir (başlıq, mətn, düymələr), ona görə 880 prototip
  qaydasına uyğun deyil.
- a) Reyestr silmə çərçivəsi (plitə, «Ləğv et», xətlər), amma en 400 (P:4109), kart beş hissəli olanda (məs. içində sahə
  olan: işdən çıxma tarixi, rol seçimi) 1280-də 880.
- b) Bu gün olduğu kimi: həmişə 1280-də 880.
- c) Sadə kart (variant D, maaş başlanğıcı kimi): 440, plitəsiz, xətsiz, 15px başlıq.
- Tövsiyəm: a. Prototipin «təsdiq» nümunəsi reyestr silmədir (PATTERNS.md §12) və genişlənmə qaydası onun öz CSS-idir; 3
  hissəli kiçik sualın 880 enə yayılması həm prototipə, həm audit F2-05-ə ziddir [Ehtimal].
- Default: a
- Built: a (CF1b, 2026-12-05): `ConfirmDialog` without a `frame` is 400 (P:4109) with the tile, «Ləğv et» and the
  lines; `grows` (880 from 960px) on the registry deletes (C14, C16) and the two confirms with a field (C15 role copy,
  C22 leave date); the lake restore (C9) drops its 420. Live: 12 of 14 G confirms 400 at 1280, C15 / C22 880, all 350 at
  390 (`scripts/parity/cf/out/cf1b-app-g-1280.txt`, `-390.txt`).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q710 - Sadə təsdiq pəncərəsi Escape və kənara kliklə bağlansınmı

Mənbə: CF1-B1, B2, B9; canlı `cf1-proto-1280.txt` (heç biri bağlanmır), `cf1-app-1280.txt` (PARTY, LAKE, IRDEL bağlanmır;
DEACT, SAL, LOT, SHIP bağlanır)

- Kontekst: prototipdə heç bir təsdiq pəncərəsi Escape və kənara kliklə bağlanmır (6 pəncərə, 1280 və 390). App-də iki cür
  davranış var: reyestr tərəf / kataloq silmə, göl, suvarma qrafiki pəncərələri bağlanmır (gate G-7, prototip kimi),
  deaktiv, maaş başlanğıcı, lot və göndərmə təsdiqi isə bağlanır (OQ-18 / OQ-24 «qırağa basanda bağlansın», TX qərarı «sadə
  təsdiq dialoqları OQ-18 / OQ-24 kimi», `tx.md:16`). Səbəb yazılan təsdiqlər (göndərmə / lot yenidən açma, ziyan silmə,
  suvarma ləğvi, göl arxivi) forma kimidir: Q691 a-ya görə formalar bağlanmır.
- a) Hamısı bir qayda: səbəb sahəsi olmayan sadə təsdiq Escape və kənara kliklə bağlanır (OQ-18 / OQ-24); səbəb sahəsi olan
  bağlanmır (Q691 a). Reyestr silmə və suvarma qrafiki silmə də bağlanan olur.
- b) Prototip kimi: heç bir təsdiq Escape və kənara kliklə bağlanmır, yalnız düymə ilə.
- c) Bu gün olduğu kimi (çağırışa görə fərqli).
- Tövsiyəm: a. Sadə təsdiqdə itəcək yazı yoxdur, bağlanmaq heç nəyi silmir, sizin OQ-18 / OQ-24 qaydanızla eynidir; səbəb
  yazılanlar isə Q691 a ilə qorunur. Bir qayda, iki istisna yox [Subyektiv].
- Default: a
- Built: a (CF1b, 2026-12-05): a plain confirm closes on Escape and an outside click (now also the registry deletes C14 /
  C16, the plan delete C11 and the lake delete C8); a confirm with a typed reason stays open (`dismissible={false}`: plan
  end C10, log cancel C7, Ziyan delete C6; lake archive C8, lot reopen C5, shipment reopen C4 by their reopen / archive
  state). Never while the request runs (unchanged). Tests `src/test/cf1ConfirmFrame.test.tsx`, G-7 in
  `registryGateRp.test.tsx`; live `cf1b-app-*.txt`, real backend `cf1b-real-1280.txt`. CF1F (gate CF1 G-4): a confirm
  with a reason or an input field stays open; so the role copy (C15, the orchard select) and the staff leave (C22, the
  leave date) stay open too (`dismissible={false}`), the picked value is not lost; tests `src/test/cf1fFixes.test.tsx`
  CF1F-5 / CF1F-6.

Cavab: a; amma bəzi modallar kənara kliklə bağlanır, bəziləri yox, istifadəçi çaşır: ya hamısı bağlansın, ya heç biri - Q717 (`docs/questions/oa.md`) (sahib 2026-12-06, `owner-open-2026-12-05.md`)
