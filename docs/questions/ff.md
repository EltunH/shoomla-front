# FF qrupu (backend sənədi 1-dən sonra kiçik düzəlişlər) - suallar (2026-12-03)

Qrup FF (`task_plan.md` «Phase FF»): Kassa «Verəcək — kənar»da təchizatçısız nisyə borcu (Q648 b, FF-g-7) və
xəbərdarlıqda balans işarəsi (FF-h-1). İnventar `docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md`.

Necə cavablamalı:

- «Cavab:» sətrinə hərf (a / b / c) və ya öz sözünüz. Boş qalan sual = «Tövsiyəm» qəbul olunub; «Tövsiyəm» «Built»dən fərqlidirsə (məs. Q674, Q684, Q678, Q679), ona ayrıca fix slice açılır.
- Builder cavab gözləmir: hər sual «Default» ilə qurulur; fərqli cavab üçün ayrıca fix slice açılır.

Mənbələrin cavab verdiyi və sual olmayanlar: xəbərdarlıqda balans yalnız mənfi olanda (tərəf bağa borcludur) mütləq
qiyməti ilə çap olunur (backend kodu `balance.service.ts:175`, FINAL AN-327); real backend bu gün `/balances/summary`
qaytarmır, ona görə orada sətir görünmür (smoke `:21`).

Cəmi: 3 sual (Q674, Q675; Q684 gate round 1-dən).

---

### Q674 - İdarə paneli «Verəcək» təchizatçısız borcu da saysınmı

Mənbə: `ff1-kassa-noparty-alert-sign.md` (Q648 b-nin əhatəsi)

- Kontekst: Q648 b cavabı yalnız Kassa «Verəcək — kənar»ı deyir. Prototipdə İdarə paneli «Verəcək» kartı Kassa ilə
  eyni sətirləri cəmləyir, «—» sətri də daxil (P:8703 `_supp`, P:8325). Backend-in panel cəmi (`payable.parties`,
  `dashboard.service.ts:91`) tərəfli balanslardan yığılır, təchizatçısız borcu saymır. Nəticə: b ilə Kassa kartı 9 ₼
  çox göstərəcək, panel isə yox.
- a) yalnız Kassa (Q648 b kimi yazılıb); panel olduğu kimi qalır.
- b) panel «Verəcək» də saysın (backend `payable.parties` və ya yeni `payable.noParty`; sənəd 2-yə BR).
- Tövsiyəm: b (iki ekranda eyni borc eyni cəm olsun) [Ehtimal].
- Default: a (app tərəfində dəyişiklik yoxdur; b olsa backend sənədi 2-yə gedir)
- Built: a; OA2 2026-12-06: b on the mock: `/dashboard/summary` `payable.noParty` (the scope's open party-less credit debt) inside `payable.total` and `expected`; the card «Verəcək», its «kənar» line and «Olacaq pul» show the backend figures as sent (no app sum; the real backend leaves the debt out until BR-157 / AN-386); `docs/inventory/drafts/oa2-kassa-dashboard.md` OA2-1 .. OA2-4

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q675 - «Təchizatçısız» sətrinin yeri və tip süzgəci

Mənbə: `ff1-kassa-noparty-alert-sign.md` FF1-6, FF1-8

- Kontekst: prototipdə «—» sətri digər sətirlərlə məbləğə görə sıralanır və tipi «Təchizatçı»dır (P:8325, canlı
  `A-bf3-proto.txt:10`). App-də siyahını backend səhifələyir və sıralayır; «Təchizatçısız» cəmi ayrıca açarla gəlir
  (`payableNoParty`), siyahının içinə düşmür.
- a) sətir siyahının sonunda; «Hamısı» və «Təchizatçı» çipində görünür, başqa tip seçiləndə gizlənir.
- b) sətir siyahının əvvəlində, hər çipdə görünür.
- Tövsiyəm: a (prototipin tipinə uyğun, sıra backend-in sırasını pozmur) [Ehtimal].
- Default: a
- Built: a (FF1)

Cavab: a (sahib 2026-12-06, `owner-open-2026-12-05.md`)

### Q684 - «Bütün bağlar»da «Təchizatçısız» bir sətir, yoxsa hər bağa bir sətir

Mənbə: FF gate round 1 G-2 (`docs/inventory/gates/ff-group.md`), inventar FF1-16

- Kontekst: prototip sətirləri «tərəf | bağ» üzrə yığır (P:8317), ona görə «Bütün bağlar»da hər bağın öz «—» sətri olur,
  bağ adı ilə. App bir sətir göstərir, bütün bağların cəmi, bağ adı olmadan (backend `payableNoParty` tək cəmdir).
  Tərəf sətirləri isə eyni görünüşdə bağ adı ilə gəlir.
- a) bir sətir, cəm (indiki kimi).
- b) prototip kimi hər bağa bir sətir, bağ adı ilə (backend-dən bağ üzrə bölgü lazımdır: backend sənədi 2-yə BR).
- Tövsiyəm: b (tərəf sətirləri ilə eyni qayda, borcun hansı bağda olduğu görünür) [Ehtimal].
- Default: a
- Built: a (FF1); OA2 2026-12-06: b: under «Bütün bağlar» one «Təchizatçısız» line per orchard, sub «Təchizatçı · {bağ} · son hərəkət —», its amount, no «Ödə», after the rows (Q675 a), from `payableNoPartyByFarm` of `/balances/summary` (mock; the name from the user's orchards, as the party rows); without the key one Σ line as before (BR-158 / AN-387); `PayablesSection.tsx`, `docs/inventory/drafts/oa2-kassa-dashboard.md` OA2-5 .. OA2-10; OA5 2026-12-06: each orchard line reads the item's `lastDate` (BR-158) as «son hərəkət {dd.mm.yyyy}», «—» when null or absent; the mock sends the newest businessDate of the orchard's open party-less OWED records; `docs/inventory/drafts/oa5-noparty-last-date.md` OA5-1 .. OA5-5

Cavab: b (sahib 2026-12-06, `owner-open-2026-12-05.md`)
