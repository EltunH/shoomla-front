# TX qrupu (Texnika) - suallar (2026-12-04)

Qrup TX. Xəritələr `wiki/prototype/Machinery Logic.md`, `wiki/prototype/Machinery Fuel Logic.md` (`98827076`);
inventarlar `docs/inventory/drafts/tx1..tx8-*.md` (`2bea94dc`, `786a0325`). Canlı: prototip
`scripts/parity/tx/out/tx*-proto-*.txt`, real backend `scripts/parity/tx/out/tx0-backend.txt`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən
  fərqlidirsə, ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Aqreqat «Növ»süz yadda saxlananda: backend 422 verir (tip sinfə uyğun olmalıdır); app seçimdə görünən tipi göndərir.
- Formalar Escape / kənar klikə bağlanmır (Q691 a, Q679 a); sadə təsdiq dialoqları OQ-18 / OQ-24 kimi.
- Yalnız baxan rollar (Mühasib, Baxış) yazı düymələrini görmür (Q161 b, Q393 a, Q122 a; prototip banneri P:286).
- Amortizasiya və yanacaq dəyəri backend-in rəqəmidir (`machine-figures.dto.ts:10`, `:35`); frontend hesablamır.
- Texnikanı silmək və çəni silmək səbəb istəyir, 3+ simvol (Q547 a, backend 3..200).
- Aqreqata «Baxım yaz» yoxdur (vault M-6 / D-06; backend 422).
- Yanacaq yalnız özügedən texnikaya verilir (vault F-5, `fuel-issue.service.ts:111-114`).
- Sayımda fərq varsa səbəb məcburidir (backend R-12); mənfi say sahə mesajı ilə bloklanır (`countedMilli` Min 0).
- Qaytarma da dövr kilidini yoxlayır (`fuel-return.service.ts:56`, 423 R-52).
- Kənar borclar bağ üzrə oxunur (backend).
- Təchizatçı reyestr tərəf seçicisidir (Q436 a, PurchaseDrawer kimi).
- «Bütün bağlar» yalnız baxışdır (OQ-2 c).

### Q704 - Aqreqat kartının iş tarixçəsində «traktor: …» sətri telefonda

Mənbə: TX3-22 (`docs/inventory/drafts/tx3-machinery-history.md`), canlı prototip `tx3-*-proto-*.txt`

- Kontekst: aqreqat kartının «İş tarixçəsi» sətirlərində 1280-də «traktor: {ad}» yazılır; prototip 390-da bu sətri göstərmir.
- a) telefonda da göstərilsin (masaüstü ilə eyni).
- b) prototip kimi telefonda gizlənsin.
- Tövsiyəm: a (hansı traktorla işləndiyi telefonda da lazımdır; prototipdə ehtimal ki, yer üçün kəsilib) [Ehtimal].
- Default: a
- Built: TX3 (2026-12-04) on the default a: the phone row shows «traktor: {ad}» under the task, as the 1280 table
  (`MachineCard.tsx` `HistoryTab`; test tx3MachineryHistory T6).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q705 - Yanacaq verilişində yeni «kənar şəxs»in tərəf tipi

Mənbə: TX8-14 (`docs/inventory/drafts/tx8-fuel-issue-count-return.md`), P:3849, P:7493; vault F-5

- Kontekst: prototipdə «Kənar şəxs *» sərbəst mətndir («məs. Qonşu Rasim»), ad yalnız litr borcunun açarıdır. Backend
  kənar şəxsə yanacağı yalnız bağın tərəfi kimi verir (`partyId`, istənilən tipdə aktiv tərəf). Ona görə «Kənar şəxs»
  tərəf seçicisi olur, yazılan yeni adı sürətli əlavə edir (Q436 a). Tərəfin bir tipi var (Z-17 b), yeni ada tip lazımdır.
- a) yeni ad Müştəri olsun (yanacağı geri borcludur, alıcı kimi).
- b) Təchizatçı olsun.
- c) sürətli əlavə olmasın: yalnız mövcud tərəflər; «+ Yeni tərəf» tam formanı açır, tipi istifadəçi seçir.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: TX8 (2026-12-04) on the default a: «Kənar şəxs» is the picker over the orchard's active parties of every type;
  a typed new name is quick-added as a Müştəri (`useQuickParty(farmId, 'CUSTOMER')`), «+ Yeni müştəri» opens the full
  party form (`FuelIssueDialog.tsx`; test tx8FuelIssueCountReturn T4).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q706 - Operatorun Materiallar güzgüsündə texnikanın modeli

Mənbə: TX1 build (`36324745`), `docs/inventory/drafts/tx1-machinery-shell.md` «Build evidence»

- Kontekst: Operatorun Texnika oxuma hüququ yoxdur (backend 403), ona görə Materiallar güzgüsü və Ziyan jurnalı
  `/machines/options`-dan oxuyur; orada model yoxdur. Operatorun sətri indi «Traktor · Quba Bağı» olur, model olmadan.
- a) belə qalsın (model olmadan).
- b) backend `MachineOptionResponseDTO`-ya `model` əlavə etsin (BR).
- Tövsiyəm: a (Operator üçün tip və bağ kifayətdir; ayrıca BR dəyməz) [Təxmin edirəm].
- Default: a
- Built: a, TX1 (`36324745`)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)
