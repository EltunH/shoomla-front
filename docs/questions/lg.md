# LG qrupu (Audit jurnalı, `/audit`) - suallar (2026-12-03)

Qrup LG (`task_plan.md` «Phase LG»). Xəritə `wiki/prototype/Audit Logic.md` (`511eb6af`); inventarlar
`docs/inventory/drafts/lg*.md` (yazılır). Canlı: prototip `scripts/parity/lg/out/lg0-audit-proto-*.txt`, real backend
`scripts/parity/lg/out/lg0-backend.txt`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən fərqlidirsə (məs. Q674, Q684, Q678, Q679), ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- Hər oxucu hansı sətirləri görür: backend qaydası (oxuduğu modullar, öz bağları, girişlər yalnız Sahibə; Aqronom və
  Operator 403). RBAC backend-indir (sahib Q8, 2026-10-27), vault 3.15.4 #7; canlı: Mühasib / Menecer / Baxış 34 sətir,
  Sahib 133.
- İxrac cari filtrin nəticəsidir (vault 3.15.3 `/v1/audit/export`, 3.15.8 #5); prototip P:14252 bütün jurnalı verir.
  Backend-də export route yoxdur: funksiya qalır, backend sənədi 2-yə BR.
- Sütun sıralaması (P:10172-10176) və «{n} / {hamısı} qeyd» sayı (P:17147): funksiya qalır (sahib 2026-11-30
  «frontend məntiqi əvvəl»); backend-də `sort` / `dir` və süzgəcsiz cəm yoxdur, BR yazılır, gələnə qədər çatmayan
  rəqəm «—». Demo hissəsi («o cümlədən 6 ilkin demo qeydi») n-a: backend boş başlayır.

Cəmi: 8 sual (Q676 .. Q683; Q680 .. Q683 inventarlardan).

---

### Q676 - Axtarış: neçə hərfdən və nəyə görə

Mənbə: xəritə §3, §11; vault 3.15.8 #3

- Kontekst: prototipdə axtarış istənilən uzunluqda, azərbaycanca mətnə görə işləyir (kim, modul, əməliyyat, dəyişiklik,
  vaxt, rol; P:10129, vault 3.15.8 #3). Real backend-də `q` ən az 3 hərf istəyir və yalnız ingiliscə kodlara baxır
  (canlı: `q=giriş` 0 sətir, `q=ab` 422).
- a) 3 hərfdən backend-ə göndər, az hərfdə ipucu göstər; azərbaycanca etiketlə axtarış üçün backend sənədi 2-yə BR.
- b) yalnız yüklənmiş sətirlər arasında brauzerdə axtar (səhifələnən siyahıda natamam nəticə).
- Tövsiyəm: a (nəticə bütün jurnaldan olur; b yalnız görünən 50 sətri tapır) [Ehtimal].
- Default: a
- Built: a (LG3, 2026-12-03: `q` yalnız ardıcıl 3 hərf / rəqəmdən göndərilir, azında sahənin altında ipucu; etiketlə
  axtarış AN-351 / BR-123)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q677 - Backend-in olan, prototipdə olmayan süzgəcləri

Mənbə: xəritə §3; vault 3.15.8 #3 («UI dəsti ⏳ 3.15.9»)

- Kontekst: prototipdə yalnız tarix aralığı və mətn axtarışı var (P:2848-2861). Backend modul, işçi (kim), əməliyyat və
  «Rədd» (yalnız imtinalar) süzgəclərini də verir. Vault UI dəstini açıq saxlayır.
- a) yalnız prototipin dəsti (tarix + axtarış).
- b) üstəlik modul, əməliyyat və «Rədd» seçimləri.
- Tövsiyəm: a (prototip sahibin son UI-ıdır; b sonra ayrıca əlavə edilə bilər) [Ehtimal].
- Default: a
- Built: -; OA1 2026-12-06: b - bar-da «Modul» (hər söz bir seçim, sözün bütün backend kodları `module` kimi), «Əməliyyat»
  (hərəkət sözləri, iki kodun ortaq sözü bir seçim; real backend bir dəqiq kod alır: sözlə süzgəc BR-156 / AN-385, o
  vaxta qədər real backend-ə seçimin ilk sözü gedir) və «Yalnız rədd» (`rejected=true`); «× Təmizlə» onları da sıfırlayır,
  yeni süzgəc siyahını 50 sətirdən başladır, ixrac süzgəcləri daşıyır; 1280-də kilid mətninin sətrində sağda, 390-da öz
  sətrində, yan sürüşmə / üst-üstə düşmə yoxdur (`scripts/parity/oa/out/oa1-app-mock-*.txt`)

Cavab: b, amma UI nəzərə alınmalıdır: nə mobildə, nə desktopda problem çıxmamalıdır (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q678 - Başlıqdakı bağ seçimi jurnala təsir etsinmi

Mənbə: xəritə §2, §10

- Kontekst: prototipdə jurnal başlıqdakı bağı nəzərə almır: hər bağda eyni 1882 sətir (canlı). Backend `farmId`
  süzgəci qəbul edir; vault 3.15.4 #7 oxucunun öz bağlarını göstərir.
- a) prototip kimi: bağ seçimi jurnala təsir etmir (oxucunun bütün bağları).
- b) seçilmiş bağın sətirləri (`farmId`); «Bütün bağlar»da hamısı.
- Tövsiyəm: b (digər bütün ekranlar seçilmiş bağa görədir, jurnal da eyni olsun) [Təxmin edirəm].
- Default: a
- Built: a (LG1, 2026-12-03: sorğuda `farmId` yoxdur, bağ dəyişəndə yenidən oxunmur; LG4: «Audit jurnalı» ixracı da
  `farmId` göndərmir, ipucu «bütün bağlar» deyir); OA1 2026-12-06: b - siyahı və «Audit jurnalı» ixracı seçilmiş bağın
  `farmId`-ni göndərir, «Bütün bağlar»da heç nə; bağ dəyişəndə yenidən oxunur (50 sətirdən); ixrac ipucu bağın adını
  deyir; mock-un ixrac sətri ixracın bağını daşıyır

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q679 - Təfsilat modalı necə bağlanır

Mənbə: xəritə §7 (P:448, P:8394)

- Kontekst: prototipdə «Audit qeydinin təfsilatı» yalnız × ilə bağlanır; Escape və kənara klik onu açıq saxlayır
  (canlı). Modal yalnız oxumaq üçündür, itəcək məlumat yoxdur.
- a) prototip kimi: yalnız ×.
- b) Escape və kənara klik də bağlasın.
- Tövsiyəm: b [Subyektiv].
- Default: a
- Built: a (LG4, 2026-12-03: Escape və kənara klik modalı açıq saxlayır, yalnız × bağlayır; bağlananda fokus sətrin
  «Bax» düyməsinə qayıdır); OA1 2026-12-06: b - Escape və kənara klik də bağlayır, fokus sətrin «Bax»-ına qayıdır

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q680 - Çıxışdan sonra jurnal neçə sətirlə başlayır

Mənbə: `lg3-audit-filters-paging.md` LG3-18

- Kontekst: prototip jurnalı 50 sətirlə açır (P:10178), amma çıxış (sign-out) həddi 100-ə qoyur (P:16735): eyni
  tabda yenidən girəndə jurnal 100 sətirlə başlayır. Bu koddan oxunub, canlı yoxlanmayıb.
- a) hər açılış 50 sətirlə başlasın.
- b) prototip kimi: çıxışdan sonrakı giriş 100 ilə.
- Tövsiyəm: a (b prototipin təsadüfi yan təsiridir) [Ehtimal].
- Default: a
- Built: a (LG3 `630a4759`, 2026-12-03)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q681 - Dəyişiklik mətnində id və xam vahidlər (backend adları göndərənə qədər)

Mənbə: `lg4-audit-detail-export.md` LG4-22, LG4-23

- Kontekst: backend `diff` xam dəyər saxlayır (canlı: `productId` uuid, `rowSpacingCm` 400, `status` «ACTIVE»);
  prototip hazır mətn yazırdı (P:10145-10168). Adlar üçün backend sənədi 2-yə BR yazılır.
- a) app adlandıra bildiyini adlandırsın (bağlar, oxucunun öz siyahıları, bilinən vahidlər), qalanı xam dəyər.
- b) adlandıra bilmədiyi id «—».
- c) belə sahələr backend adları göndərənə qədər göstərilməsin.
- Tövsiyəm: a (məlumat itmir, oxunan hissə oxunur) [Subyektiv].
- Default: a
- Built: a (LG4, 2026-12-03: təfsilatda bilinən sahə adları, oxucunun bağ id-si → bağın adı, `…Cm` → metr, `amount` →
  ₼, tarix və vaxt; qalanı xam, AN-350 / BR-122, AN-352 / BR-125; gate LG G-1, 2026-12-03: cədvəlin «Köhnə → Yeni»
  sətri və audit faylı da eyni adları yazır, ixracın öz sətri «— → {fayl} ({n} sətir)»)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q682 - Sütun sıralaması bugünkü backend-də

Mənbə: `lg2-audit-table.md` LG2-7

- Kontekst: dörd sıralanan başlıq qalır, backend-ə BR yazılır (sual olmayan qərar yuxarıda). Bugünkü backend tanımadığı
  sorğu açarına 422 verir (`Shoomla Backend/src/app.module.ts:122-123` `forbidNonWhitelisted`), yəni `sort` göndərmək
  bütün siyahını xətaya salır. Prototip Modul və Əməliyyatı azərbaycanca etiketə görə sıralayır (P:10171-10172),
  backend isə kodla sıralayacaq.
- a) `sort` / `dir` indidən göndərilsin (mock cavab verir); bugünkü backend-də başlığa klik siyahı xətası göstərir,
  backend açarları əlavə edənə qədər; Modul / Əməliyyat kod sırası ilə.
- b) backend `sort` verənə qədər yalnız yüklənmiş sətirlər brauzerdə sıralansın.
- c) a kimi, üstəlik BR backend-dən etiketə görə sıralama da istəsin.
- Tövsiyəm: a (xəbərdarlıqlardakı `seen` presedenti, `src/mocks/contractDrift.ts:30-36`) [Ehtimal].
- Default: a
- Built: a (LG2, 2026-12-03: `sort` / `dir` göndərilir, mock cavab verir; real backend 422 → siyahı xətası; BR-120)

Cavab: tövsiyə etdiyin kimi (a) (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q683 - Mənbələrdə olmayan modul adları

Mənbə: `lg2-audit-table.md` (Modul sütunu)

- Kontekst: backend modul kodlarından `tenure` və `platform`-un prototipdə adı yoxdur; backend sonra əlavə etdiyi kodun
  da adı olmayacaq.
- a) `tenure` «Bağlar & Torpaq», `platform` «Shoomla dəstək», tanınmayan kod olduğu kimi, boz.
- b) `tenure` «İcarə», `platform` «Sistem», tanınmayan kod «—».
- Tövsiyəm: a [Subyektiv].
- Default: a
- Built: a (LG2, 2026-12-03)

Cavab: a; «sistem deyəsən tənzimləmələrdir?» - aydın sual kimi soruşulsun: Q716 (`docs/questions/oa.md`) (sahib 2026-12-06, `owner-open-2026-12-05.md`)
