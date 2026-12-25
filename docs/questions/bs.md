# Qərarlar və suallar: Phase BS (frontend-in hazır backend-ə uyğunlaşdırılması)

Tarix: 2026-12-24. Sənin göstərişinlə iş cavab gözləmir: hər sualda «Tövsiyəm» qəbul olunur və onunla davam edilir.
Dəyişmək istəsən, cavabını «Cavab:» sətrinə yaz. Plan: `docs/process/BACKEND_SYNC_PLAN.md`.

### Q752 - Backend-in hansı versiyası əsas götürülür

Fakt: `origin/main` `e6c1b287` (2026-12-23 21:43). Ondan yeni iki branch var, hələ `main`-ə birləşməyib: `final-fix-b`
(6 düzəliş, 3 migration, son commit 2026-12-24 00:53) və `final-scenarios` (yalnız test). `openapi.json` `main` ilə
`final-fix-b`-də eynidir.

- a) `main` əsasdır; hər mərhələnin sonunda yenidən yoxlanır, `main` irəliləyibsə çəkilir və testlər təkrarlanır.
- b) Birləşməmiş `final-fix-b` indidən götürülür.
- Tövsiyəm: a. Səbəb: müqavilə eynidir, frontend kodu dəyişmir; birləşməmiş branch hələ dəyişə bilər.
- Default: a

Cavab:

### Q753 - Mock data (MSW) nə olsun

Fakt: unit testlər MSW üzərində işləyir; canlı yoxlama üçün real backend rejimi var (`npx vite --mode backend`).

- a) Mock yalnız avtomatik testlərdə qalır və cavabları backend müqaviləsinə (`openapi.json`) qarşı yoxlanılır; işin
  sonunda `npm run dev` real backend ilə açılır, mock rejimi ayrıca əmr olur.
- b) Mock tam silinir, bütün testlər yalnız real backend ilə işləyir.
- c) `npm run dev` əvvəlki kimi mock ilə açılır.
- Tövsiyəm: a. Səbəb: b seçilsə, hər commit Docker və işləyən API tələb edər, mövcud testlər yenidən yazılmalı olar.
- Default: a

Cavab:

### Q754 - İş zamanı backend-də xəta tapılsa

- a) Backend koduna toxunulmur; xəta sübutu ilə `docs/backend/BACKEND_ISSUES-2026-12.md` faylına yazılır, frontend işi
  davam edir.
- b) Backend-də də düzəldilir.
- Tövsiyəm: a. Səbəb: backend-də hazırda başqası işləyir (son commit bu gecə), paralel dəyişiklik toqquşar.
- Default: a

Cavab:

### Q755 - Backend-də olmayan frontend funksiyası

- a) Frontend-də qalır, backend üçün tələb yazılır (2026-11-30 qaydan).
- b) Gizlədilir.
- Tövsiyəm: a.
- Default: a

Cavab:

### Q756 - Push

- a) Yalnız `feat/backend-sync` branch-i GitHub-a göndərilir; `main`-ə birləşdirmə sənin baxışından sonra.
- b) Sonda `main` də irəlilədilir.
- Tövsiyəm: a.
- Default: a

Cavab:

### Q757 - Menecer tara depozitini yaza bilsinmi

Fakt: bizdə depozit sahəsi yalnız maliyyə yazan rollara görünür. Bu, Q467 b-nin standart seçimi idi, sənin cavabın olmayıb.
Hazır backend Menecerə standart icazə ilə depozit yazmağa icazə verir (`auth/models/rbac/permission-subject.ts:119-123`,
test `test/materials/tara-deposits.spec.ts:239`). Bu gün Menecer aldığı depoziti proqramda qeyd edə bilmir.

- a) Backend kimi: Menecer depoziti yazır, tara alışının pulu ondan gizli qalır.
- b) Əvvəlki kimi: sahə Menecerdən gizli qalır.
- Tövsiyəm: a. Səbəb: depoziti yerində alan adam onu yaza bilməsə, kassa düz çıxmır.
- Default: a. Geri qaytarmaq: `TaraReceiptForm.tsx`-də depozit şərtini maliyyə yazma icazəsinə bağlamaq.

Cavab:

### Q758 - İşçilərin və açılış balanslarının fayldan importu

Fakt: backend-də hər iki import var (`POST /v1/imports/employees`, `POST /v1/imports/opening-balances`), proqramda düyməsi yoxdur.

- a) İndi əlavə edilmir.
- b) Reyestrdə «İmport» düyməsi əlavə olunur (mövcud import pəncərəsi ilə).
- Tövsiyəm: a. Səbəb: bu işin məqsədi mövcud ekranları backend-ə uyğunlaşdırmaqdır; yeni ekran ayrıca iş olsun.
- Default: a

Cavab:

### Q759 - Məhsulun standart ömrü və maşın xərci sinfi formada

Fakt: backend məhsulun standart ömrünü (`lifespanYears`) və maliyyə kateqoriyasının maşın xərci sinfini saxlayır, formada bu sahələr
yoxdur.

- a) İndi əlavə edilmir.
- b) Formalara əlavə olunur.
- Tövsiyəm: a (Q758 ilə eyni səbəb).
- Default: a

Cavab:

### Q760 - Saxlanmış planın redaktəsi / kopyası və bitmiş işin ləğvi

Fakt: backend-də bunların route-u yoxdur, proqramda da ekranı yoxdur (`docs/backend/sync-2026-12/b3.md`). Bu gün planı dəyişmək üçün onu
ləğv edib yenisini yazmaq lazımdır.

- a) İndi əlavə edilmir.
- b) Backend-dən istənilir, sonra ekran qurulur.
- Tövsiyəm: a. Səbəb: iki tərəfdə də yeni funksiyadır, bu işin hədəfi deyil.
- Default: a

Cavab:

### Q761 - Yanacaq alışında bank köçürməsi və nisyənin son tarixi

Fakt: backend yanacaq alışında köçürmə ilə ödənişi və nisyə üçün son tarixi qəbul edir, formada bu iki sahə yoxdur
(`docs/backend/sync-2026-12/b5.md`).

- a) İndi əlavə edilmir.
- b) Formaya əlavə olunur (material alışındakı kimi).
- Tövsiyəm: a, Q758 ilə eyni səbəb. Yanacağı bankla alırsansa, b-ni seç: onda bu, funksiya çatışmazlığıdır.
- Default: a

Cavab:

### Q762 - Tara qəbzində bağ dəyişəndə növ

Fakt: 11 noyabr qərarına görə (Q89 a) yeni bağda eyni adlı tara növü yoxdursa, forma siyahının birinci növünü qoyur
(`TaraReceiptForm.tsx:240-243`, `TaraCountForm.tsx:81-84`). Yazılmış say qalır. Məsələn, «Yeşik 20 kq» üçün 50 yazılıb, sonra başqa
bağın yeri seçilir: forma 50 ədədi həmin bağın birinci növünə yazmağa hazır olur, backend isə səhvi tanıya bilmir.

- a) Eyni adlı növ yoxdursa, növ boş qalır və istifadəçi özü seçir.
- b) İndiki kimi qalır (Q89 a).
- Tövsiyəm: a. Səbəb: səhv növə yazılan qəbz anbar sayını iki növdə birdən pozur, bir klik isə bunun qarşısını alır.
- Default: b (sənin qərarındır, cavabsız dəyişmirəm)

Cavab: a (2026-12-25). Edildi: qəbz və sayım formalarında.

### Q763 - Dizayn: menyuda seçilmiş sətrin yaşıl yan zolağı

Fakt: indiki dizaynda açıq modulun sətri üç dəfə işarələnir: fon, rəng və yan zolaq. Pilotda (`design/unslop`,
http://localhost:5186) zolaq silinib, fon və rəng qalıb (`docs/design/UNSLOP.md`, `SidebarNav.tsx`).

- a) Zolaq silinmiş qalır.
- b) Zolaq geri qaytarılır.
- Tövsiyəm: a. Fon və rəng seçimi onsuz da göstərir.
- Default: pilot sənin sözün olmadan birləşdirilmir.

Cavab:

### Q764 - Dizayn: Alacaq / Verəcək kartındakı bölünmüş zolaq

Fakt: pilotda kənar və bağlararası payı göstərən zolaq kartın üzündən «i» pəncərəsinə keçib. Bu, 20 dekabrdakı LT2 qərarına toxunur.

- a) «i» pəncərəsində qalır.
- b) Kartın üzünə qaytarılır.
- Tövsiyəm: a. Əsas rəqəm daha tez oxunur, bölgü isə bir klik məsafədədir.
- Default: pilot sənin sözün olmadan birləşdirilmir.

Cavab:

### Q765 - Dizayn: qalan ekranlar

Fakt: pilot ortaq hissələri və bir neçə ekranı düzəldir, eyni qaydalara görə düzəliş gözləyən 109 fayl qalır (`docs/design/UNSLOP.md`).

- a) Pilot bəyənilsə, qalan fayllar da eyni qayda ilə düzəldilir, sonra hamısı birləşdirilir.
- b) Yalnız pilot birləşdirilir.
- c) Heç biri birləşdirilmir, indiki dizayn qalır.
- Tövsiyəm: a. Əks halda ekranlar bir-birindən fərqli görünəcək.
- Default: c (cavabsız heç nə birləşdirilmir)

Cavab:

## İş zamanı verilən qərarlar

Hər sətir: tarix, qərar, səbəb, sübut (fayl:sətir), geri qaytarmaq üçün nə etmək lazımdır.

- 2026-12-24, mülkiyyət payı (öz torpağı / icarə faizi): faiz backend-in göndərdiyi `ownedAreaM2` və `leasedAreaM2` sahələrindən
  ekranda göstərilir. Səbəb: backend DTO-su payı ekrana həvalə edir (`land/models/farm/farm-response.dto.ts:41-48`). Bu, «frontend
  hesablamır» qaydasından istisnadır. Geri qaytarmaq: faizi «—» et, backend-dən hazır faiz istə.

- 2026-12-24, dizayn: yeni dizaynı (`design/no-slop`) baxıb rədd etdin, branch və qovluq silindi. Əvvəlki dizayn qalır və
  `unslop` qaydaları ilə yüngül düzəldilir (`design/unslop`). İşlək versiya `archive/working-2026-12-24` branch-ında saxlanılır.
  Sənin baxışın olmadan birləşdirilmir.

- 2026-12-24, göl arxivi (A1): «Sil / Arxiv» və «Geri qaytar» Menecer və Operatorda da görünür. Prototipdə yalnız Sahibdədir.
  Səbəb: backend `VOID_LAKES` açarını bu iki rola standart olaraq açıq verir (`farm-permission.defaults.ts`). Geri qaytarmaq:
  Sahib rol redaktorunda açarı söndürür, kod dəyişmir.

- 2026-12-24, paket həddi: app 845 -> 865 KB, ən böyük hissə (finance) 245 -> 253 KB. Səbəb: B3-də app tam 845 KB oldu, qalan modullar
  isə hələ yeni rədd mətnləri və yoxlamalar əlavə edir; istifadəsiz tərcümə açarları cəmi 30-dur, silinməsi bir KB-a qədər qazandırır. Bu,
  müvəqqəti ehtiyatdır: BS7-də hədd ölçülən rəqəm + 0.1 KB-a endirilir. Geri qaytarmaq: `bundle-budget.json`.
