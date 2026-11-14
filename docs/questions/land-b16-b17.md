# Sahibə suallar: qrup B16 + B14c + B17 (kvartal detalı: sətirlər, sətir detalı, ring, silmə / arxiv)

Yazılıb: 2026-11-14 («Group run order», repo `CLAUDE.md`). Cavabları yalnız bu faylda gözləyirəm.

Cavablar (sahib 2026-11-14): bütün «Cavab:» sətirləri boş qaldı = default: Q123 a, Q124 a, Q125 a, Q126 a. Qeyd:
`MORNING_QUESTIONS.md` «Owner answers 2026-11-14 (B16 group)».

Necə cavablamalı: hər sualın altındakı «Cavab:» sətrinə hərf (a / b / c) və ya öz sözlərinizi yazın. Boş qalan sətir =
default qəbul olunur.

Prototip = `sources/agri FMS.dc.html`, «P:sətir» onun sətir nömrəsidir (hər biri sitatdan əvvəl açılıb). Canlı ölçmələr
sizin 03.11 datanızla: `scripts/parity/s3-b16/out/` (`detail-proto-1280.txt`, `detail-proto-390.txt`,
`row-proto-1280.txt`, `extra-proto-1280.txt`).

Təklif olunan iş (5 slice, hər birinin inventarı `docs/inventory/drafts/`-dadır):

1. B16a: kvartal detalında «Cərgələr → sort» siyahısı hər sətir üzrə (sort, ağac sayı, itki, «sortsuz», «boş · əvvəl
   …») + iki əkmə xatırlatması: «2-ci seksiya boşdur — əkmə qeyd et» çipləri və «14 cərgə sortsuz — əkməni qeyd edin»
   banneri (audit LND-14 siyahı hissəsi, LND-15). `land-rows-list-b16a.md`, 17 element.
2. B16b: sətir detalı «Cərgə N»: ağac sayı, uzunluq, seksiya plitələri və «boş — əkmə qeyd et», sort bölgüsü, breadcrumb
   «› Cərgə N». `land-row-detail-b16b.md`, 18 element.
3. B16c: sətir detalının aşağı hissəsi: «İTKİ TARİXÇƏSİ» «Yenidən əkin» və itki ləğvi ilə (Q57 a), «MATERİALLAR —
   cərgənin payı» «Anbara qaytar» / «Yararsız» ilə. `land-row-detail-b16c.md`, 15 element.
4. B14c: «Sort tapıcı»da sort seçiləndə siyahıda həmin sətirlərin yaşıl halqası, qalanları solğun (Q113 a).
   `land-rows-ring-b14c.md`, 6 element.
5. B17: «Sil» iki nəticə ilə (heç nə bağlı deyilsə tam silmə; bağlıdırsa say + məcburi səbəb ilə arxiv) və arxiv
   bölməsi «Arxiv kvartallar (n)», «kim / nə vaxt», «Səbəb: …» (audit LND-18, LND-19). `land-delete-archive-b17.md`, 20
   element.

Yeni API ehtiyacları `docs/API_NEEDS.md`-də: AN-19 (sətir siyahısı, boş seksiyalar, sortsuz sətir sayı), AN-188 (sətir
detalı), AN-189 (materialın cərgə payı), AN-17 (bağlı qeyd sayları, silmə / arxiv, səbəb, kim / nə vaxt). Bütün rəqəmləri
backend hesablayır; mock onun yerini tutur.

Əvvəlki sessiyalardan açıq sual yoxdur: `docs/questions/fw19-owner-answers.md` (Q119 .. Q122) və
`docs/questions/land-b14d-b15.md` hamısı cavablanıb.

Bölmələr:

- A. Qurmağa başlamazdan əvvəl lazım olan suallar (Q123 .. Q126).
- D. Soruşulmur, çünki mənbə və ya əvvəlki cavab artıq cavab verir (məlumat üçün).

---

## A. Bu qrupun sualları

### Q123 - Qrupun tərkibi

- Kontekst: qrup böyükdür: 5 slice, 76 element sətri (əvvəlki FW-19 qrupunda 7 kiçik slice idi). Hamısı eyni ekrandadır
  (kvartal detalı), B14c B16a-nın siyahısı olmadan qurula bilməz. Bir gate bütün qrupu yoxlayır; qrup böyüdükcə gate
  raundu uzanır (son iki qrup: round 1 11 dəq 28 san və 19 dəq 8 san).
- Variantlar:
  - a) beş slice-ın hamısı bir qrupda (B16a, B16b, B16c, B14c, B17), bir gate;
  - b) indi yalnız sətirlər (B16a, B16b, B16c, B14c), B17 (silmə / arxiv) növbəti qrupda;
  - c) öz bölgünüz.
- Default: a. Səbəb: hamısı bir ekrandadır, gate eyni ekranı bir dəfə açır; B17 kiçik və müstəqildir, gate-də ayrıca
  ölçülür.

Cavab:

### Q124 - Sətir detalındakı «boş — əkmə qeyd et» hansı sətirləri doldurur

- Kontekst: «Cərgə N» kartında boş seksiyanın plitəsində «boş — əkmə qeyd et» düyməsi var. Prototipdə bu düymə əkmə
  formunu həmin seksiya ilə, amma BÜTÜN kvartalın sətirləri ilə (1-dən sonuncuya qədər) açır, yalnız bu sətirlə yox.
- Prototip: P:693-695 (düymə), P:10775 (`ranges:[{from:'1',to:String(kv2.rows)}]`). Canlı: «Şaftalı bağı · 2-ci
  kvartal», «Cərgə 1»in «2-ci seksiya» düyməsi formu «2-ci seksiya (100 m)» və sətir 1 – 65 ilə açır
  (`extra-proto-1280.txt` X2). Kvartal kartındakı «2-ci seksiya boşdur — əkmə qeyd et» çipi də eyni şeyi edir (P:10719),
  orada bu məntiqlidir.
- Variantlar:
  - a) sətir kartından: həmin seksiya və YALNIZ bu sətir (N – N); kvartal kartındakı çip prototip kimi 1 – son;
  - b) prototip kimi: sətir kartından da 1 – son.
- Default: a. Səbəb: istifadəçi bir sətirin içində düyməni basır; forma 65 sətirlə dolu açılsa və diqqət edilməsə, 65
  sətirə əkmə yazılar (səhv data, sonra itki / ləğv ilə düzəltmək lazım olur).

Cavab:

### Q125 - Baxış rolu və «Bütün bağlar»: boş seksiya çipləri və «sortsuz» banneri

- Kontekst: «2-ci seksiya boşdur — əkmə qeyd et» çipləri, «14 cərgə sortsuz — əkməni qeyd edin» banneri (düyməsi ilə)
  və sətir kartındakı «boş — əkmə qeyd et» əkmə yazır. App-də yazı düymələri yazmağa haqqı olmayan rola (Aqronom,
  Mühasib, Baxış) və «Bütün bağlar»a (OQ-2 c, yalnız baxış) göstərilmir. Amma çip və banner həm də məlumatdır: «bu
  seksiya boşdur».
- Prototip: rol yoxlaması yoxdur, hamıya göstərilir, yazı `persistUser`-də rədd olunur (P:571-577, P:639-644,
  P:693-695; P:7580-7581 «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»). Canlı: qa-baxis «Əkmə qeyd et»,
  «Redaktə», «Sil», «Yenidən əkin» və zibil qutusunu görür (`extra-proto-1280.txt` X1).
- Variantlar:
  - a) mətn qalır, düymə hissəsi gedir: «2-ci seksiya boşdur», «14 cərgə sortsuz», plitədə «boş» (klik olunmur);
  - b) baxış rolunda və «Bütün bağlar»da tamamilə gizlənir;
  - c) prototip kimi düymə görünür, kliklə rədd mesajı çıxır.
- Default: a. Səbəb: məlumat itmir, amma basılıb rədd olunan düymə də yoxdur (Q122 a-da «Bu gün hələ yazılmayıb»
  üçün eyni yol seçilib).

Cavab:

### Q126 - Kvartal tam silinəndə toast mətni

- Kontekst: heç bir qeyd bağlı olmayan kvartal «Sil» ilə tam silinir. Arxivdə ayrıca toast var («… arxivə
  göndərildi.»), silmədə isə yoxdur.
- Prototip: P:13245-13251 silmə yalnız ümumi «Yadda saxlanıldı» toast-unu verir. Canlı: QA-SEZON «Albalı bağı · 4-cü
  kvartal» silindi, toast «Yadda saxlanıldı» (`detail-proto-1280.txt` D11).
- Variantlar:
  - a) bir toast: «Albalı bağı · 4-cü kvartal silindi.» (arxiv toast-u ilə eyni quruluş);
  - b) prototip kimi «Yadda saxlanıldı».
- Default: a. Səbəb: Q118 a-da «bir toast, konkret olanı» seçmisiniz; silmədə konkret toast yoxdur, «Yadda saxlanıldı»
  nəyin silindiyini demir.

Cavab:

---

## D. Soruşulmur (mənbə və ya əvvəlki cavab artıq cavab verir)

- D-1 «Yenidən əkin» və itki ləğvi sətir detalında: Q57 a (OQ-36) - sətir detalında qurulur, «Əkmələr › Tarixçə»də
  də qalır. Köçürmə sətrində düymə yoxdur, sətirsiz itki sətir detalında görünmür: Q58 a.
- D-2 Ring hansı sətirlərə: Q113 a - axtarışın həmin kvartal üçün verdiyi sətirlərə dəqiq, prototipin mətn
  uyğunluğuna yox («Gala» «Galaxy»ni halqalamır).
- D-3 Sətir detalı ünvanda saxlanılır (`?row=N`): brauzerin «Geri» düyməsi kartı bağlayır, link paylaşıla bilər.
  Prototipdə ünvan yoxdur; app-də hər ekranın öz ünvanı var (Q114 a ilə eyni yol).
- D-4 Siyahıdakı sətir düymədir (Tab + Enter ilə açılır); prototipdə `div`-dir, klaviatura ilə açılmır (P:648).
  Əlçatanlıq qaydası.
- D-5 Rəqəmlər app-in hər yerindəki kimi minlik boşluqla: «tutum ≈43 750 ağac» (prototipdə bu bir yerdə «≈43750»,
  P:666, canlı Şaftalı «Cərgə 62»).
- D-6 Arxiv dialoqu və bölməsi mətnlərində bərpa rolu «Sahib və Menecer»: Q15 və audit cavabı LND-03
  (`docs/OWNER_QUESTIONS_2026-11-03.md:437`); prototipdə «yalnız Sahib» (P:13232, P:871-873).
- D-7 «Geri qaytar» əvvəlcə təsdiq soruşur (sizin qayda: geri qaytarma / silmə hər zaman təsdiqlə); prototipdə bir
  klik (P:13256-13259).
- D-8 Dialoqlar Escape və kənar kliklə bağlanır: OQ-18 / OQ-24; prototipdə arxiv dialoqu açıq qalır (canlı D4).
- D-9 Baxış rolunun arxiv cəhdində prototip həm rədd, həm də «… arxivə göndərildi.» toast-u verir və detalı bağlayır
  (canlı X3) - prototip xətasıdır, köçürülmür: app-də baxış roluna «Sil» göstərilmir.
- D-10 «Sahə işləri jurnalındadır» linki (sətir detalı, P:752) yalnız «Sahə işləri» modulu olan rola link, qalanlarına
  mətn: Q115 b ilə eyni qayda.
