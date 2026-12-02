# BF1x qrupu - suallar (2026-12-02)

Qrup BF1x: Q250 a / Q233 b-nin qalan hissəsi - Reyestrdə üç kataloqun «İmport» / «İxrac»-ı: BF1b Günəmuzd
kateqoriyaları, BF1c Sortlar, BF1d Əməliyyatlar (material kataloqu BF1-də qurulub). Prototipin xəritəsi:
`wiki/prototype/Registry Import Logic.md`; inventarlar: `docs/inventory/drafts/bf1b-workers-categories-import.md`,
`bf1c-varieties-import.md`, `bf1d-operation-types-import.md`; canlı run: `scripts/parity/bf/out/bf1b-*-proto-1280.txt`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub.
- «Default:» sətrini də dəyişə bilərsiniz; fayl diff ilə oxunur.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Burada yalnız mənbələrin cavab vermədiyi suallar var. Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq
olunur): idxalda «ya hamısı, ya heç biri», bağda olan ad (baza və ya istifadəçi sətri) toxunulmur və doldurulmur (Q160 b,
Q640 a); «İmport» yalnız yaza bilənə, «Bütün bağlar»da yox, «İxrac» hər oxuyana (Q161 b, Q162 a, Q131 b); şablon sizin
fayllarınızdır (Q164 a); ad uzunluğu formdakı kimi (Q542 b); əməliyyat importunda «Vahid» bağın vahidi olmalıdır, yoxsa
XƏTA (Q637 a kimi); norma boş və ya 0-dan böyük (Q236 a); sortun məhsulu bağın aktiv məhsulu olmalıdır (kontrakt, prototip
«naməlum məhsul»); təkrar ad qaydası formdakı kimi (AN-11).

Cəmi: 6 sual (Q641 .. Q645; Q650 BF1b qurulanda əlavə olundu).

---

### Q641 - Günəmuzd importunda boş «Kişi ₼/gün»

Mənbə: `docs/inventory/drafts/bf1b-workers-categories-import.md` W-10, W-11

- Kontekst: prototip kişi qiyməti boş olan kateqoriyanı da yazır: «Tarifsiz BF» siyahıda «— —», yalnız qadın qiyməti olan
  «Yalnız qadın BF» isə «— · 18 ₼/gün» (P:9531; canlı `bf1b-workers-proto-1280.txt` sətir 9, 10). App-in formu kişi
  qiymətini məcburi edir (`WorkerCategoryFormDialog.tsx:111`), backend də günəmuzd kateqoriyasında qiyməti tələb edir,
  qadın qiyməti isə kişi qiyməti olmadan qəbul olunmur (`api/openapi.json` `CreateWorkerCategoryRequestDTO.rate`,
  `rateFemale`, qayda 3.10.5-rate).
- a) boş «Kişi ₼/gün» sətri XƏTA «Kişi ₼/gün boşdur» (formdakı kimi); qadın qiyməti boş ola bilər.
- b) prototip kimi qiymətsiz kateqoriya yazılır; backend-ə qaydanı yumşaltmaq tələbi.
- Tövsiyəm: a (qiymətsiz günəmuzd kateqoriyası ilə davamiyyətdə əmək haqqı hesablanmır; form və backend eyni qaydadadır,
  import ondan yan keçməməlidir) [Ehtimal].
- Default: a
- Built: a (BF1b; BR-99)

Cavab:

### Q642 - Sort importunda «Yetişmə» mətni

Mənbə: `docs/inventory/drafts/bf1c-varieties-import.md` S-14

- Kontekst: prototipdə «Yetişmə» sərbəst mətndir: «Sentyabr», «Oktyabr», «Avqust», «Payız» olduğu kimi saxlanır (P:9540;
  canlı `bf1b-varieties-proto-1280.txt` sətir 14, 18). App-də yetişmə üç fəsildən biridir: «Yay», «Yay sonu», «Payız»
  (Q234 b həll olunub, `src/features/registry/schemas.ts:346`; backend `SUMMER` / `LATE_SUMMER` / `AUTUMN`). Sizin
  şablonunuzda ay adı var: «Qala alması;Alma;Sentyabr;5 ay» (`sources/import-sablonlar/5-sortlar.csv`).
- a) fəsil adı («Yay», «Yay sonu», «Payız», hərf fərqsiz) və ya ay adı qəbul olunur; ay fəsilə bu cədvəllə çevrilir:
  İyun, İyul → Yay; Avqust → Yay sonu; Sentyabr, Oktyabr, Noyabr → Payız; başqa mətn XƏTA «yetişmə tanınmadı».
- b) yalnız fəsil adı; ay adı XƏTA (şablonunuzun sətirləri də XƏTA olur, şablon fəsillə yenilənir).
- c) tanınmayan mətn səssiz atılır, sort yetişməsiz yazılır.
- Tövsiyəm: a (öz şablonunuz olduğu kimi işləyir; c səssiz data itkisidir). Ay → fəsil cədvəli mənim təklifimdir,
  mənbədə yoxdur: sərhədləri (xüsusən Avqust və İyun) siz təsdiqləyin [Təxmin edirəm].
- Default: a
- Built: a (BF1c; BR-101; the table stays your confirmation)

Cavab:

### Q643 - Sort importunda «Saxlama» mətni

Mənbə: `docs/inventory/drafts/bf1c-varieties-import.md` S-15

- Kontekst: prototipdə «Saxlama» sərbəst mətndir («5 ay», «3 ay», «4-6» olduğu kimi; P:9540; canlı sətir 14). App-də
  saxlama iki tam ay sayıdır: ən az və ən çox, ya ikisi, ya heç biri, ən az ≤ ən çox (Q234 b; form
  `registry.catalog.varieties.form.storageBoth` / `storageOrder`); ixracda «4-6» kimi yazılır (`varietyText.ts:12`).
- a) «5» və ya «5 ay» → 5-5; «4-6» və ya «4-6 ay» → 4-6; boş → saxlamasız; başqa mətn, kəsr və ya «6-4» XƏTA.
- b) yalnız «a-b» forması; «5 ay» XƏTA.
- Tövsiyəm: a (şablonunuz və app-in öz ixracı geri import olunur) [Ehtimal].
- Default: a
- Built: a (BF1c; BR-101)

Cavab:

### Q644 - Əməliyyat importunda boş «Vahid»

Mənbə: `docs/inventory/drafts/bf1d-operation-types-import.md` T-11, B-9

- Kontekst: prototipdə vahid boşdursa əməliyyat «cərgə» ilə yazılır (P:9544; canlı «Vahidsiz BF» siyahıda «cərgə»).
  Backend-də isə vahidsiz əməliyyat müşahidə işidir (kəmiyyətsiz) (`CreateTaskTypeRequestDTO.unitId`: «none is an
  observation task»). Prototipin ixracı müşahidə işinin vahidinə «müşahidə (kəmiyyətsiz)» yazır (P:14316).
- a) boş «Vahid» → bağın «cərgə» vahidi (prototip kimi); «müşahidə (kəmiyyətsiz)» mətni → müşahidə işi (ixrac geri
  import olunur).
- b) boş «Vahid» → müşahidə işi.
- Tövsiyəm: a (boş xana adətən unudulmuş vahiddir, müşahidə işi isə norma və kəmiyyət itirir; ixracın öz mətni ayrıca
  tanınır) [Ehtimal].
- Default: a
- Built: a (BF1d; BR-103)

Cavab:

### Q645 - «Bütün bağlar»da günəmuzd, sort və əməliyyat ixracı

Mənbə: `bf1b-workers-categories-import.md` W-23, `bf1c-varieties-import.md` S-22, `bf1d-operation-types-import.md`
T-20, T-22

- Kontekst: bu kataloqlar bağ-bağdır, dəyərləri bağa görə fərqlənir (kateqoriyanın qiyməti, sortun yetişməsi, əməliyyatın
  norması). Prototipdə «Bütün bağlar» ixracı bütün bağların sətirlərini bağ sütunu olmadan verir (canlı: günəmuzd 20,
  sort 27 sətir), əməliyyat norması isə həmişə birinci bağınkıdır (P:14313, «f1»). App-də «Bütün bağlar» siyahısı hər bağın
  öz sətrini «Bağ» sütunu ilə göstərir (Q313 a, `catalogTabs.ts:359-368`). Material ixracında (BF1, BR-97) ad bir dəfə
  yazılıb.
- a) hər bağın sətri ayrıca, sonda «Bağ» sütunu (siyahı kimi); import bu sütunu oxumur.
- b) hər ad bir dəfə, bağa görə fərqli dəyər boş.
- c) prototip kimi (bağ sütunu yox, norma birinci bağınkı).
- Tövsiyəm: a (fayl ekrandakı siyahıdır; c başqa bağın normasını bu bağınkı kimi göstərir) [Ehtimal]. Qeyd: a seçilsə,
  material ixracı da eyni qaydaya keçirilməlidir (BR-97 dəyişir).
- Default: a
- Built: a (BF1b; BR-100) · BF1c (BR-102) · BF1d (BR-104)

Cavab:

### Q650 - Günəmuzd importunda işçinin adı ilə eyni kateqoriya adı

Mənbə: BF1b qurulanda çıxdı; `docs/inventory/drafts/bf1b-workers-categories-import.md` W-8

- Kontekst: kateqoriya və işçi adları bağda bir ad sahəsidir (Q318 a): formda işçinin adı ilə kateqoriya yaradılmır
  (backend 422 `3.10.5-unique`, mock `src/mocks/handlers/workerCategories.ts` `clashOf`). Prototipin importu işçiləri
  yoxlamır. Faylda «Elşən Quliyev;30;» kimi Quba Bağının işçisinin adı olan sətir gələrsə nə olsun?
- a) XƏTA «bu ad İşçilər siyahısında var» (tərəf importundakı «bu ad başqa tərəfdə var» kimi; ya hamısı, ya heç biri).
- b) DƏYİŞİKSİZ (ötürülür, kateqoriya yaranmır, qalan sətirlər yazılır).
- Tövsiyəm: a (b-də istifadəçi kateqoriyanın yarandığını düşünür, amma yaranmır) [Ehtimal].
- Default: a
- Built: a (BF1b; BR-99)

Cavab:

### Q651 - «Bütün bağlar» ixrac faylını bir bağa geri yükləmək

Mənbə: gate BF1x round 2 G-11 (`docs/inventory/gates/bf1x-group.md`)

- Kontekst: Q645 a ilə «Bütün bağlar» ixracında hər bağın sətri ayrıca, sonda «Bağ» sütunu var. Bu faylı bir bağa
  geri yükləyəndə ikinci bağın eyni adları «faylda təkrar ad» XƏTA verir, «hamısı ya heç biri» (Q160 b) ilə 0 qeyd
  yazılır, «Yaz — 0 qeyd» bağlı qalır (dörd tabın hamısında: Materiallar, Günəmuzd, Sortlar, Əməliyyatlar). Prototipdə
  ad faylda bir dəfə yazılır (P:7642-7643), geri yükləmə işləyir. İxrac toast-ı isə «import formatı ilə uyğundur» deyir.
- a) import «Bağ» sütununu tanısın: başqa bağın sətirləri ötürülür (sayda «başqa bağ — N» kimi görünür), yalnız seçilmiş
  bağın sətirləri yoxlanır və yazılır.
- b) «Bağ» sütunu olan fayl tam rədd olunsun: «Bu fayl bütün bağların ixracıdır — bir bağın faylını yükləyin».
- c) belə qalsın (təkrar ad xətası).
- Tövsiyəm: a (öz ixrac faylı geri yüklənə bilir, heç nə itmir) [Ehtimal].
- Default: a
- Built: a (FX5d, `CatalogImportDialog.tsx`, `importConfig.ts` `catalogImportCsv`; mock `farmScopedRecords`; AN-333)

Cavab:
