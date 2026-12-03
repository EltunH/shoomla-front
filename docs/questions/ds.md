# DS qrupu (İdarə paneli) - suallar (2026-12-03)

Qrup DS (`task_plan.md` «Phase DS»): İdarə paneli `/`. Xəritə `wiki/prototype/Dashboard Logic.md`; inventarlar
`docs/inventory/drafts/ds1-shell-hero.md`, `ds2-signals.md`, `ds3-debts-year-cards.md`, `ds4-income-expense-chart.md`,
`ds5-harvest-recent.md`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- «Default:» sətrini də dəyişə bilərsiniz; fayl diff ilə oxunur.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur): başlıq düyməsi «İxrac»dır (P:16758, P:16791;
«Hesabat» ölü kod); Operator və Aqronom paneli görmür (view guard); rəqəmləri backend hesablayır (prototipdə qrafikin
xalisi Mənfəət kartından fərqlənir, −8 562,50 / −8 469,50, P:8223, P:8227: il süzgəci yoxdur; bizdə hər ikisi backend
rəqəmidir); «Bütün bağlar» yalnız baxış (OQ-2 c); pul gizlətmə Q611-dən asılıdır (cavabsız, FF-X-5).

Cəmi: 15 sual (Q659 .. Q673; Q669 .. Q673 build zamanı çıxıb, default ilə qurulub).

---

### Q659 - Boş ildə qrafikin Y oxu

Mənbə: `ds4-income-expense-chart.md` DS4-10; xəritə §6

- Kontekst: gəlir və xərc olmayan ildə prototip Y oxunda «0, 0, 1, 1» yazır (P:8768-8771, canlı «QA-BAĞ»): yuvarlaqlaşma
  artefaktı.
- a) prototip kimi köçür.
- b) yalnız «0».
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS4 2026-12-03 (`911269b1`): boş ildə Y oxunda yalnız «0» və bir əsas xətt.

Cavab:

### Q660 - «İşçilərə borc» kartında nəfər / briqada sayı

Mənbə: `ds2-signals.md` (S1); xəritə §3

- Kontekst: prototip «{n} nəfər/briqada» yazır (P:14373). Backend yalnız `employeeCount` və `wageRowCount` qaytarır
  (`Shoomla Backend` `dashboard.service.ts`).
- a) backend-in verdiyi sayla öz mətn.
- b) prototip mətni qalsın, sayı backend versin (BR yazılır; o gələnə qədər «—»).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS2 2026-12-03: «{məbləğ} · — nəfər/briqada» (AN-336, BR-109).

Cavab:

### Q661 - Boş «Son əməliyyatlar»

Mənbə: `ds5-harvest-recent.md` DS5-28; xəritə §8

- Kontekst: iş yoxdursa prototipdə yalnız cədvəl başlığı qalır, mətn yoxdur.
- a) prototip kimi.
- b) «Hələ sahə işi yoxdur» sətri.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): iş yoxdursa yalnız cədvəl başlığı, mətn yoxdur.

Cavab:

### Q662 - Yığımda kq yazılışı

Mənbə: `ds5-harvest-recent.md` DS5-10; xəritə §7

- Kontekst: sətirdə «8035 kq» (minlik boşluğu yoxdur, P:8807), başlıqda «19,61 t».
- a) prototip kimi.
- b) «8 035 kq» (app-in rəqəm formatı).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: b, DS5 2026-12-03 (`33f884cb`): sətirdə «8 035 kq» (bir onluq, minlik boşluğu), başlıqda backend cəmi gələndə «19,61 t».

Cavab:

### Q663 - «Son əməliyyatlar» sətrinə klik

Mənbə: `ds5-harvest-recent.md` DS5-30; xəritə §8

- Kontekst: prototipdə klik heç nə etmir; backend sətri `workEntryId` və `farmId` daşıyır.
- a) klik yoxdur.
- b) iş detalını açır.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): sətir klik etmir, fokus almır.

Cavab:

### Q664 - İcazəsi olmayan rol paneli açanda toast

Mənbə: `ds1-shell-hero.md` DS1-20; gate fw19 G-5

- Kontekst: hüququ olmayan rol `/`-ü açanda (URL və ya logo, `TopBar.tsx:49`) app səssizcə başqa səhifəyə yönləndirir
  (`RequireModule.tsx:11-17`); prototip «Bu modul rolunuza açıq deyil.» toast-u göstərir (P:8591-8593).
- a) toast `RequireModule`-da, bütün app üçün.
- b) yalnız `/` üçün.
- c) toast yoxdur.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS1 2026-12-03 (`a8872b2d`): `RequireModule` toasts «Bu modul rolunuza açıq deyil.» on every module.

Cavab:

### Q665 - Bağlararası borc rəqəmi backend-də olmayana qədər

Mənbə: `ds3-debts-year-cards.md`; xəritə §4

- Kontekst: prototip «bağlararası — öz bizneslərin» sətrini hər iki borc kartına qoyur və onu kart cəminə və «Olacaq
  pul»a qatır (P:8708, P:8736-8741; canlı «Bütün bağlar» 6 605 ₼). Backend dashboard-da bu hissə yoxdur (vault
  `3.14-dashboard.md:197` №7).
- a) sətirdə «—», bar yalnız kənar rəqəmlə, cəmlər backend-in rəqəmi.
- b) sətir və bar BR gələnə qədər gizli.
- c) gözlənilən `/balances/summary` `receivableInterFarm` / `payableInterFarm` sahələrini (BR-62) oxumaq; yoxdursa «—».
- Tövsiyəm: c [Ehtimal].
- Default: c
- Built: c, DS3 2026-12-03 (`bf8bf454`): sətirlər `/balances/summary`-dən, cavab yoxdursa «—» (real backend 422); kart
  cəmləri backend-in (AN-337, BR-110).

Cavab:

### Q666 - Gələcək ayların tooltip-i

Mənbə: `ds4-income-expense-chart.md` DS4-32

- Kontekst: backend cari aydan sonrakı aylar üçün `income` / `expense` null verir («no value, not 0»); prototip
  gələcək ayda «xərc 0 ₼ · gəlir 0 ₼» yazır (change file C:200, C:139-148).
- a) «{Ay}: —».
- b) prototip kimi «0 ₼».
- c) gələcək ayda tooltip yoxdur.
- Tövsiyəm: c [Ehtimal].
- Default: c
- Built: c, DS4 2026-12-03 (`911269b1`): gələcək ay sütununda `title` yoxdur.

Cavab:

### Q667 - Məbləğ görməyən rolda qrafik

Mənbə: `ds4-income-expense-chart.md`; Q611 / OD-X-1 a

- Kontekst: qrafikin hər rəqəmi puldur; pul görməyən rolda backend 403 verəcək (`docs/backend/FINAL-2026-12.md:374-379`).
  Prototipdə panelde pul qapısı yoxdur. Q611 cavabsızdır: o gələnə qədər bu hal yaranmır.
- a) kart görünmür.
- b) kart başlığı və bir sətir «Məbləğlər gizlidir», qrafiksiz.
- c) rəqəmsiz xətt və sütunlar (backend-dən yeni forma lazımdır).
- Tövsiyəm: b [Ehtimal].
- Default: b
- Built: - (DS4 2026-12-03: Q611 gələnə qədər qurulacaq bir şey yoxdur; bu gün 403 gəlsə kartda xəta və «Yenidən»).

Cavab:

### Q668 - Sahə işlərinə baxa bilməyən rolda «Son əməliyyatlar»

Mənbə: `ds5-harvest-recent.md` DS5-31

- Kontekst: belə rolda backend 403 verir (`dashboard.service.ts:172-175`); standart rolların heç birində olmur, yalnız
  xüsusi rolda. Prototipdə bu hal yoxdur (P:8811).
- a) kart görünmür.
- b) «Sahə işlərinə baxış icazəniz yoxdur» sətri.
- c) ümumi xəta.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS5 2026-12-03 (`33f884cb`): 403 gəlsə «Son əməliyyatlar» kartı görünmür, xəta yoxdur.

Cavab:

### Q669 - Ödəniş günü kartı (S0) backend adları verməyənə qədər

Mənbə: `ds2-signals.md` DS2-5 (build zamanı çıxdı)

- Kontekst: prototip ödəniş günü «BU GÜN işçi ödəniş günüdür» kartında bu günün cəmini, qrup sayını və adları yazır
  (P:14372). Backend `payroll-today` yalnız qrup üzrə `today` / `open` bayrağı verir: cəm və ad yoxdur (AN-335, BR-108).
- a) kart ödəniş günü görünür, məbləğ və say «—», adsız.
- b) BR gələnə qədər kart heç görünmür.
- Tövsiyəm: a (ödəniş günü siqnalı itmir) [Ehtimal].
- Default: a
- Built: a, DS2 (`213cdda3`)

Cavab:

### Q670 - `payroll-today` oxunmayanda siqnal zolağı

Mənbə: `ds2-signals.md` (build zamanı çıxdı)

- Kontekst: zolaq iki sorğu oxuyur (`/dashboard/signals`, `/finance/payroll-today`). İkincisi uğursuz olanda bütün zolaq
  «Yenidən cəhd et» ilə xəta göstərir; prototipdə xəta halı yoxdur.
- a) bütün zolaq xəta (indiki).
- b) yalnız S0 gizlənir, qalan kartlar görünür.
- Tövsiyəm: a (xəta gizlədilmir) [Ehtimal].
- Default: a
- Built: a, DS2 (`213cdda3`)

Cavab:

### Q671 - «Sərmayə (capex)» kartı «İlkin sərmayə» olmadan

Mənbə: `ds3-debts-year-cards.md` DS3-19 (DS3-QB)

- Kontekst: prototip «ilkin {X} + qeydlər {Y}» cəmini göstərir (P:10961-10962, P:10973; canlı Quba «1 370 676 ₼»).
  Backend dashboard-da yalnız `capexAllYears` (qeydlər) var; ilkin sərmayə ayrı route-dadır və Baxış onu oxuya bilmir
  (AN-338, BR-111).
- a) backend-in `capexAllYears`-ı, alt mətn «birdəfəlik investisiya · bütün illər».
- b) «—».
- c) kart görünmür.
- Tövsiyəm: a [Ehtimal].
- Default: a
- Built: a, DS3 (`bf8bf454`)

Cavab:

### Q672 - «Ziyan — {il}» kartı backend rəqəmi olmadan

Mənbə: `ds3-debts-year-cards.md` DS3-20 (DS3-QC)

- Kontekst: prototip ilin ziyan dəyərini, qeyd və ağac sayını göstərir (P:10977-10980; canlı Quba «2 567 ₼»). Backend-də
  il rəqəmi yoxdur (AN-339, BR-112).
- a) «—», alt mətn «mənfəətə/mayaya girmir».
- b) «—», alt mətn «bu il qeyd yoxdur».
- c) kart görünmür.
- Tövsiyəm: a (b yalan deyə bilər: qeyd ola bilər) [Ehtimal].
- Default: a
- Built: a, DS3 (`bf8bf454`)

Cavab:

### Q673 - Çox kiçik məbləğli ildə qrafikin Y oxu

Mənbə: `ds4-income-expense-chart.md` DS4-9 (build zamanı çıxdı)

- Kontekst: Q659 b yalnız tam boş ilə «0» yazır. İlin ən böyük cəmi 0 ilə 1,5 ₼ arasında olanda addım 0,4 ₼ çıxır və
  ox yenə «0, 0, 1, 1» yazır (eyni yuvarlaqlaşma artefaktı, change file C:160-183).
- a) belə qalsın.
- b) kiçik addımda kəsr göstər («0, 0,4, 0,8, 1,2»).
- Tövsiyəm: b (oxun yalan rəqəmi olmasın) [Ehtimal].
- Default: a (nadir hal; cavab b olsa ayrıca fix)
- Built: a, DS4 (`911269b1`)

Cavab:
