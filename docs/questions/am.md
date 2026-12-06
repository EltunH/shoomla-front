# AM qrupu (auditin mock-da qurula bilən sətirləri) - suallar (2026-12-04)

Qrup AM (`docs/process/BACKLOG-2026-12-04.md` sətir 47-48). İnventarlar `docs/inventory/drafts/am1..am5-*.md`. Canlı:
prototip `scripts/parity/am/out/am-*-1280.txt` (skript `scripts/parity/am/am-proto.mjs`).

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən
  fərqlidirsə, ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Ləğv blokunun qaydası backend-indir: bu günə qədər hər gün kassa ≥ 0 olmalıdır; bu gün çatmırsa OVERDRAFT, keçmiş gün
  çatmırsa HARD_CAP_RETRO (`cash-balance.service.ts:29-57`). Prototip yalnız bugünkü qalığa baxır; app backend-in iki halını
  da göstərir (AM2-3).
- Yanacaq sayım fərqi siqnalı backend-də hər iki istiqamətdə işləyir (əskik də, artıq da; `|fakt − gözlənilən|`,
  migration `1790383000000-AddMachineFuelFigures.ts:193`). Xəritə «əskik» deyir; mock backend-ə uyğun qurulur (AM5-10).
- Tolerantlıq sətri tam ədəd 0..100 qəbul edir (Q517 a, backend limiti); prototip hər yazını qəbul edib oxuyanda 2-yə
  düşürdü (AM5-3).
- Tənzimləmələrdəki yanacaq tolerantlığı sətri Q339 b-yə görə Texnika gələnə qədər «tezliklə» idi; Texnika qurulub, sətir
  işə düşür (AM5-2).
- Gölün «Doluluq» faizi: göl hərəkətləri qurulmur (Q590, IQ-1 default), kartda həmişə «ölçü yoxdur» və boş zolaq (AM4-6).
- `fuel_recount_due` siqnalı: app-də yanacaq alışının ləğvi yoxdur (TX7-45 n-a), ona görə bu hal yarana bilmir (AM5-15 n-a).
- Kassa qrafik çipinə kim klikləyə bilər: prototipdə Mühasib də dəyişir (canlı K4), app-də yalnız Sahib (backend
  `writesPaySchedules` = `PAY_SCHEDULES` UPDATE, `grant-rules.ts:66` `ownerOnly`, `worker-category.service.ts:222-225`;
  oxuyan rola yazı düyməsi yoxdur qaydası Q161 b / Q393 a). Düzəliş: AM gate G-1 (əvvəl «kateqoriyanı yazan rollar»
  yazılmışdı).

### Q707 - Kassa «Verəcək» sətrindəki ödəniş qrafiki çipi backend-in kateqoriya qrafikinə necə bağlansın

Mənbə: AM1-10 (`docs/inventory/drafts/am1-kassa-pay-schedule.md`), canlı prototip `am-kassa-1280.txt` K3, audit F-4

- Kontekst: prototipdə briqada sətrindəki çipə klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq → həftəlik, briqadanın öz
  «istisnası» kimi saxlanır, ümumi qrafikə bərabər olanda silinir (P:9238-9244; canlı: «Elnur Məmmədov — qrafik: 2
  həftəlik», audit «… (briqada istisnası)» / «(ümumi defolt)»). Kateqoriyanın öz qrafiki varsa (hər N gündən bir / həftə
  günləri), o istisnadan üstündür (P:7799). Backend-də briqada üçün belə istisna yoxdur: yalnız kateqoriyanın öz qrafiki
  (`EVERY_N` / `WEEKDAYS`, AN-254) və bağın ümumi qrafiki (həftəlik / 2 həftəlik / aylıq) var. Backend-in kateqoriya
  qrafikində «aylıq (ay sonu)» rejimi yoxdur.
- a) Prototip kimi: çip briqadanın (kateqoriyanın) ayrıca dövr istisnasını yazır (həftəlik / 2 həftəlik / aylıq / ümumi),
  mock-da qurulur, backend-dən yeni sahə istənir (BR); kateqoriyanın öz qrafiki varsa, o qalib gəlir.
- b) Çip kateqoriyanın öz qrafikini yazır: həftəlik → həftə günü (ödəniş günü), 2 həftəlik → hər 14 gündən bir, aylıq → backend-ə
  yeni rejim (BR).
- c) Çip klik olunmur; klik Reyestr → Günəmuzd kateqoriyaları → kateqoriya redaktəsini açır.
- Tövsiyəm: a. Prototipin davranışı və mətnləri (toast, audit) olduğu kimi qalır, backend-in mövcud qrafik modelinə
  toxunmur; b iki fərqli anlayışı (ödəniş dövrü və qrafik rejimi) qarışdırır [Ehtimal].
- Default: a
- Built: a (AM1, 2026-12-04): çip mock-da briqadanın öz dövrünü yazır (`PUT /v1/worker-categories/{id}/pay-period`,
  AN-378, BR-149), ümumiyə bərabər olanda silinir, kateqoriyanın öz qrafiki qalib gəlir. Klik yalnız Sahibdə: backend-də
  ödəniş qrafikini yalnız Sahib dəyişir (`writesPaySchedules`, `worker-category.service.ts:222-225`); Mühasib, Menecer və
  «Bütün bağlar» çipi mətn kimi görür (prototipdə Mühasib də dəyişir, K4).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q708 - Maya izahatında sezon keçidi sətrində «Tam qeydə bax» hara aparsın

Mənbə: AM2-16 (`docs/inventory/drafts/am2-void-block-maya-source.md`), audit Y-8

- Kontekst: auditin cavabı «Tam qeydə bax həmişə görünsün» deyir (Y-8). Sətrin mənbəyinə görə hədəflər prototipdə canlı
  yoxlanıb: xərc qeydi → qeyd detalı, material → iş detalı, yanacaq → Texnika › Yanacaq, tara → Materiallar › Tara
  (`am-maya-1280.txt`, `am-maya2-1280.txt`). Backend-də daha iki mənbə var: əvvəlki sezondan keçən xərc (CARRY_IN) və
  növbəti sezona keçən xərc (CARRY_OUT, mənfi sətir) (`maya-source.enum.ts`); onların sənəd nömrəsi və id-si yoxdur.
  Prototipin xəritəsində bu sətirlər üçün hədəf yoxdur, sahibin datasında belə sətir tapılmadı.
- a) Düymə həmin sezonun (keçidin gəldiyi və ya getdiyi sezonun) Maya görünüşünü açır.
- b) Bu iki sətirdə düymə göstərilmir.
- c) Düymə göstərilir, amma söndürülüb, izahla («sezon keçidi — ayrıca qeydi yoxdur»).
- Tövsiyəm: a. «Həmişə görünsün» qərarına uyğundur və istifadəçi xərcin haradan gəldiyini görə bilir; backend-dən sezon id-si
  lazım ola bilər (yoxdursa BR) [Təxmin edirəm].
- Default: a
- Built: a (AM2, 2026-12-04): keçid sətrində «Tam qeydə bax» həmin sezonu Maya görünüşündə açır (bağlı sezon arxiv
  görünüşü kimi, açıq sezon cari kimi) və Xərc-izahatı o sezona keçirir. Backend sətirdə sezon id-si göndərmir: `carrySeasonId`
  istənildi (AN-380, BR-151); o gələnə qədər düymə görünür, amma söndürülüb. Mock-un Maya-sında keçid sətri yoxdur, davranış
  testlə yoxlanıb (`src/test/am2VoidBlockMayaSource.test.tsx` «AM2-16»).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)
