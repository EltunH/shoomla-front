# AV qrupu (auditin «yoxlanmamış» 25 açıq sətri) - suallar (2026-12-05)

Qrup AV (`docs/process/BACKLOG-2026-12-04.md` sətir 50, `task_plan.md` Phase AV). Ölçmə:
`docs/inventory/drafts/av-not-verified-a.md` (13 sətir), `av-not-verified-b.md` (13 sətir); canlı çıxışlar
`scripts/parity/av/out/`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən
  fərqlidirsə, ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar (qərar kimi tətbiq olunur):

- M-20 «Bütün bağlar»da Kassa əməliyyatı düyməsi: OQ-2 c («Bütün bağlar» yalnız baxışdır,
  `docs/OWNER_QUESTIONS_2026-11-03.md:11`). Yalnız alt mətn «— · qalıq 0 ₼» düzəlir.
- D-15 bağ dəyişəndə lot bağlantısı: prototip bağlantını saxlayır, qırmızı yazı ilə saxlamağı bağlayır (P:15800,
  P:15832, R-42 «BAŞQA BAĞIN lotuna xərc yazıla bilməz»). App prototip kimi edir.
- AR-20, AR-22, FW-18, M-13, F-10, D-11, D-12, D-17, M-12, M-14, M-15, M-22, M-23, Y-11, Y-12, F2-04, F2-08, F2-12:
  prototipin ölçülmüş dəyəri (P:sətri ölçmə faylındadır) qəbul olunur, sual yoxdur.
- D-16 PHI sətri (AV2): mətn bağın öz termini ilə qalır («bu kvartal sahəsinə», Q128), ona görə 80 hərflik kəsim
  prototipdən fərqli yerdə bitir; məhsul yığım tarixi app-ın vahid formatı ilə dd.mm.yyyy (prototip xam `w.date`
  yazır, P:15651).

### Q711 - Bağlı sezona düşən xərc: «Yadda saxla» aktiv qalsın, yoxsa qeyd yazılana qədər bağlı

Mənbə: audit D-14; ölçmə `av-not-verified-a.md` D-14, canlı `scripts/parity/av/out/a-D-14.txt`

- Kontekst: hər iki tərəfdə qayda eynidir: tarix bağlı sezona düşürsə, xərc səbəbsiz yazılmır. Fərq yalnız görünüşdədir.
  Prototipdə «Qeyd» etiketi «(istəyə görə)» qalır, «Yadda saxla» yaşıl və aktivdir, kliklədikdə toast çıxır: «Tarix bağlı
  sezona düşür — Qeyd sahəsində səbəb yazın.» və heç nə yazılmır (P:15848, P:6028). App-də etiket «Qeyd *» olur, sahənin
  altında eyni mətn görünür, düymə qeyd yazılana qədər boz və bağlıdır (`ExpenseDrawer.tsx:306`, `:328`, `:1037-1040`).
  Prototipin öz formalarının çoxu düyməni etibarlı olana qədər boz saxlayır (audit «Other repeats»: AR-12, PL-39, FW-08);
  D-14 bunun əksidir.
- a) Prototip kimi: düymə aktiv, etiket «(istəyə görə)», saxlamada toast.
- b) App-dakı kimi: etiket «Qeyd *», mətn sahənin altında, düymə qeyd yazılana qədər bağlı.
- Tövsiyəm: a. Sizin qaydanız prototipə uyğunluqdur və audit bunu fərq kimi yazıb; qayda hər iki halda qorunur
  [Ehtimal]. b-nin üstünlüyü: səbəb tələbi açılmadan görünür, «(istəyə görə)» etiketi yanıltmır [Subyektiv].
- Default: a
- Built: a (AV2, 2026-12-05): bağlı sezon tarixində qutu qalır, «Qeyd» etiketi «(istəyə görə)», sahənin altında mətn
  yoxdur, «Məsrəfi qeyd et» aktivdir; qeyd 3 hərfdən qısadırsa klikdə toast «Tarix bağlı sezona düşür — Qeyd sahəsində
  səbəb yazın.» və heç nə yazılmır; real backend-in 422 `lateReason` cavabı sahənin altında qalır.

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q712 - Ziyan siyahısında yazılmış ₼ dəyər: düymə, yoxsa sadə mətn

Mənbə: audit F2-11; ölçmə `av-not-verified-b.md` F2-11; xəritə `wiki/prototype/Finance Ziyan Logic.md:146-147`

- Kontekst: prototipdə dəyər yazılmayıbsa sətirdə «₼ dəyər» düyməsi var (P:2042), yazılıbsa dəyər sadə mətndir, klik
  olunmur (P:2041). App-də yazan rol üçün yazılmış dəyər də düymədir, klikdə dəyər pəncərəsi açılır və dəyəri dəyişmək
  olur (`WriteOffsView.tsx:369-377`). Bu, əvvəlki review düzəlişi idi, sizin qərarınız deyil. Prototipdə yazılmış dəyəri
  başqa yerdən (detal pəncərəsindən) dəyişmək olurmu: yoxlanmayıb.
- a) App-dakı kimi qalsın: yazan rol dəyəri birbaşa düzəldə bilir (səhv yazılmış rəqəmi düzəltmək üçün).
- b) Prototip kimi: yazılmış dəyər sadə mətn, dəyişmək yoxdur.
- Tövsiyəm: a. Səhv yazılmış dəyəri düzəltmək real ehtiyacdır və düymə prototipin görünüşünü (13px / 700, sağda) dəyişmir;
  qayda «backend-də olmayan sağlam xüsusiyyət qalır» ilə uyğundur [Subyektiv].
- Default: a (kart eni 420 → 360 hər halda düzəlir)
- Built: a (AV4, 2026-12-05): yazılmış dəyər yazan rol üçün düymə qalır (klikdə dəyər kartı açılır), oxuyan üçün sadə
  mətn; «İtkinin ₼ dəyəri» kartı ən çox 360 px enindədir (1280-də 360, 390-da 350).

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q713 - Sahə işi tamamlanması: «tövsiyəsiz dərmanlama» xəbərdarlığı indi açılsınmı (Q34-ün şərti)

Mənbə: audit FW-21; ölçmə `av-not-verified-a.md` FW-21, canlı `a-FW-21.txt`; xəritə
`wiki/prototype/Field Work Complete Materials Logic.md:144-146`; `MORNING_QUESTIONS.md` Q34

- Kontekst: Q34-ə cavabınız (a, 2026-11-08): «tövsiyəsiz hal aqronomluq modulu ilə açılsın». Aqronomluq modulu artıq
  qurulub (qrup AG, 2026-12-04). Prototipdə dərmanlama / çiləmə növlü iş tövsiyəyə bağlı deyilsə qutu çıxır: «Bu
  dərmanlama aqronom tövsiyəsi olmadan aparılır. Səbəb yazın (məs. təcili sirayət, aqronom şifahi dedi) — qeydə mane
  olmur.» və səbəb sahəsi (≥ 3 hərf), qeyd yazılır (P:14917). Real backend bu halı (`NO_RECOMMENDATION`) hələ göndərmir;
  app sxemi onu artıq tanıyır (`field-work/schemas.ts:17-21`).
- a) İndi aç: mock bu halı öz datasından göndərir (dərmanlama növlü iş, tövsiyə bağlantısı yox), app qutunu və səbəbi
  göstərir; backend üçün BR yazılır.
- b) Backend göndərənə qədər gözlə.
- Tövsiyəm: a. Q34-ün şərti yerinə yetib; «əvvəl frontend məntiqi» qaydasına görə backend-in olmaması gözləmə səbəbi deyil.
- Default: a
- Built: a (AV1, 2026-12-05): mock `agronomyOf` dərmanlama / çiləmə növlü, tövsiyəyə bağlı olmayan işə
  `NO_RECOMMENDATION` göndərir; app qutunu və səbəbi pəncərə açılan kimi göstərir, səbəbsiz saxlamır, səbəb qeydə
  yazılır; «hədd ±{pct}%» doza qutusu görünəndə həmişə (preview-un rəqəmi, yoxdursa bağın `dosePct`-i). Real backend:
  AN-382, BR-153.

Cavab: a; backend-dən lazımi sahələri və datanı istəməyi backend sənədinə yaz (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q714 - Xərcin göndərməyə bağlanması: siyahıda başqa bağların yükləri olsunmu

Mənbə: audit F2-16; ölçmə `av-not-verified-b.md` F2-16, canlı `b-proto-1280.txt` SHIP, `b-app-1280-b.txt` SHIP; xəritə
`wiki/prototype/Finance Expense Drawer Logic.md:75-91`

- Kontekst: prototipdə «+ başqa göndərməni də bağla…» siyahısı bütün bağların açıq satışlarını göstərir (≤ 40; Quba Bağı
  formasında QA-SEZON-un GS-040 .. GS-031 də var, P:12472, P:15816). Lot üçün isə prototip başqa bağın lotunu qadağan edir
  (R-42). App göndərmə siyahısını formanın bağı ilə məhdudlaşdırır (`ShipmentLinks.tsx:40`). Başqa bağın yükünə xərc
  bağlansa, xərc bir bağda, maya başqa bağın partiya kartında olur.
- a) Prototip kimi: bütün bağların açıq yükləri.
- b) App-dakı kimi: yalnız formanın bağının yükləri (lotdakı R-42 qaydası ilə eyni).
- Tövsiyəm: b. Bağlar arası xərc bölgüsü maya hesabını qarışdırır və lot üçün prototip özü bunu qadağan edir [Ehtimal].
- Default: b (bağlı yük üçün sahə altındakı mesaj saxlama toast-u ilə əvəz olunur, P:15848; bu hissə sual deyil)
- Built: b (AV4, 2026-12-05): «+ başqa göndərməni də bağla…» siyahısı yalnız formanın bağının açıq yükləridir; bağlı yük
  olanda sahə altında qırmızı yazı yoxdur, «Məsrəfi qeyd et» aktiv qalır, klikdə toast «Bağlanmış göndərməyə xərc yazıla
  bilməz — bağlantını çıxarın və ya göndərməni Sahib yenidən açsın.» və heç nə yazılmır; başqa bağın / silinmiş yükün
  qırmızı yazısı (D-15) qalır.

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q715 - PHI xəbərdarlığı sətrinin mətni: backend səpilmə tarixini və gözləmə gününü göndərənə qədər

Mənbə: audit D-16; ölçmə `av-not-verified-a.md` D-16

- Kontekst: prototipin sətri «{docNo} · {tarix} · partiya {a} – {b} · PHI XƏBƏRDARLIĞI: «{material}» {səpilmə tarixi}-də bu
  kvartala vurulub, gözləmə {n} gündür — təhlükəsiz yığım {tarix}-dən başlayır. …» (80 hərfə qədər; P:15651, P:15047).
  Backend-in preview cavabında səpilmə tarixi və gözləmə günü yoxdur (`finance/schemas.ts:1139-1145`).
- a) Sahələr `sprayedOn` / `phiDays` sxemə əlavə olunur (nullable), mock göndərir, app prototip mətnini göstərir; backend
  göndərməyəndə bugünkü qısa mətn qalır; BR yazılır.
- b) Backend əlavə edənə qədər bugünkü mətn.
- Tövsiyəm: a.
- Default: a
- Built: a (AV2, 2026-12-05): preview-un PHI sətrində nullable `sprayedOn` / `phiDays`; mock öz PHI bayrağından
  göndərir; app Sahə işlərinin PHI xəbərdarlığı mətnini (bağın termini ilə: «bu kvartal sahəsinə», Q128) 80 hərfə qədər
  göstərir, sahələr gəlməyəndə bugünkü qısa mətn. Real backend: AN-383, BR-154.

Cavab: a; backend-dən lazımi sahələri və datanı istəməyi backend sənədinə yaz (sahib 2026-12-06, `owner-open-2026-12-05.md`)

## Əvvəlki sessiyalardan cavabsız qalan suallar (hamısı Default ilə qurulub)

Cavab öz fayllarında yazılır:

- Q611 Maliyyə «Baxır», amma «Pul məbləğlərini görür» bağlı rol: `MORNING_QUESTIONS.md` Q611.
- Q674, Q684 İdarə paneli «Verəcək» və «Təchizatçısız» sətir: `docs/questions/ff.md`.
- Q676 .. Q683 Audit jurnalı (axtarış, süzgəclər, bağ seçimi, təfsilat, sətir sayı, id-lər, sıralama, modul adları):
  `docs/questions/lg.md`.
- Q685 Audit: real backend-də sıralama xətasından sonra başlıqlar: `MORNING_QUESTIONS.md` Q685.
- Q688 Aqronomluq: kvartal məcburidirmi: `docs/questions/ag.md`.
- Q701 Aqronomluq strukturlu sahələr, Q702 sortlar importu, Q703 branch-ın `main`-ə keçməsi: `MORNING_QUESTIONS.md`.
- Q704 .. Q706 Texnika: `docs/questions/tx.md`.
- Q707, Q708 Kassa qrafik çipi, Maya keçid sətri: `docs/questions/am.md`.
- Q709, Q710 təsdiq pəncərəsi: `docs/questions/cf.md`.
