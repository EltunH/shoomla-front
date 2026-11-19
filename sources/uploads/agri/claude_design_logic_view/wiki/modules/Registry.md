---
type: module
updated: 2026-09-25
tags: [module, master-data]
---
# Registry (Reyestr)

> **2026-09-25 — BAĞ-BAĞ Faza 2 (+ F2b məhsullar):** material · sort · əməliyyat · işçi kateqoriyası · maliyyə kateqoriyası · kanal · **məhsul** sətri `farm` daşıyır; **vahid ORTAQ**. Oxuma `_catRows(key, bağ)` (aktiv bağ; «Bütün bağlar» = ada görə birləşmiş baxış), yazı `_catMine` (yalnız öz bağın sətri), yeni sətir yazıldığı bağa möhürlənir (persistUser). Deaktiv açarı `tab|ad|bağ` (köhnə qlobal açar fallback — baza seed hər bağda ayrıca söndürülür); baza sort override `userRegSortEdits['ad|bağ']`; «material tələb edir» `userTaskCfg['ad|bağ']`. «Bütün bağlar»da +Yeni / import / catAdd bloklu. Miqrasiya `userCatMig=1` (istifadəyə görə, işlənməyən → bütün bağlara); məhsul üçün bağsız sətir qalıbsa yenidən işləyir. Preparat etiketi (doza/PHI) müvəqqəti bağ-bağ — B1 cavabı ilə qəti. → [[log]] 25.09·4–5, [[Decisions]] 25.09.

> **2026-09-24 — BAĞ-BAĞ Faza 1:** Müştəri/Təchizatçı sətri `farm` daşıyır (`regPartiesOf(tip,bağ)`); eyni ad iki bağda = iki ayrı tərəf; «Bütün bağlar» = yalnız baxış («Ad · Bağ», +Yeni/import bloklu); deaktiv açarı `tab|Ad|bağ`; silmə qapısı yalnız həmin bağın borcuna baxır. Miqrasiya `userPartyMig=1` (istifadəyə görə). İxrac round-trip 6 tab ✓. → [[Backend Handoff]] R-53, [[log]] 24.09·12, ·17–18.

> **2026-07-15 — Doza sahələri (R-36):** material kataloqu modalında **«Dərman / gübrə (preparat)» quş işarəsi** —
> seçiləndə opsional **PHI + «Doza norması (etiket)» + «Doza vahidi»** (ml/100L · q/100L · l/ha · kq/ha) açılır
> (sahib istəyi 15.07: bu sahələr adi materialda görünməsin); quş yoxdursa saxlanmada da yazılmır. Tənzimləmələrdə
> yeni **«Doza kənarlaşma həddi (±%)»** sətri (`cfgDozaPct`, default 20). Dozalı preparatın sərfi Tamamlada
> faktiki doza ilə müqayisə olunur — [[Field Work]] «Dose check», [[Backend Handoff]] R-36.

> **2026-07-14 — Tənzimləmələr İŞLƏK OLDU (owner: «bu tab nəyə lazımdır, heç nə dəyişilmir?»):** the
> static demo table is gone; the tab is a live config editor now: (1) **defaults** — «Kvartal başlanğıc
> nöqtəsi» and «Cərgə arası məsafə» are editable (`cfgStartPoint` / `cfgRowSpace`, persisted + K1-validated)
> and prefill the new-kvartal wizard → [[Orchards and Land]]; existing kvartals are never rewritten.
> (2) **level names** — preset chips (Kvartal/Parsel · Seksiya/Blok) PLUS a **free-text input** for a
> custom name → [[Terminology Config]]. (3) every input shows a green **✓ button while dirty** — click or
> blur saves («Yadda saxlanıldı» toast; cfgDirty is session-only). (4) Seksiya uzunluğu + AKEA info rows
> **removed for now** (owner ask); the dead static `registry.config.rows` seed was deleted. New generic
> registry cell types: `isInp` (inline input) / `isSeg` (segmented chips).

> **2026-07-10 (5-ci sessiya) — Sortlar tabı YEKUN halı + silinmə surəti:** (1) **Base seed TAMAMLANDI** —
> kataloqdakı 7 çatışmayan sort (Rozblov, Cresthaven, Redhaven, Elegant Lady, Konfrans, Williams,
> Gülöyşə) cədvələ əlavə olundu; 12 base sıra + user sortları, HAMISI switch-lə söndürülür və söndürülən
> sətir solur. (2) **F-9 bugu:** «+ Yeni qeyd» düyməsi Sortlar tabında `isCreateView` köhnə istisna
> siyahısına görə GİZLİ idi (T5 modalı qurmuşdu, siyahı yenilənməmişdi — sahib tapıntısı) — açıldı,
> add yolu UI-dan işləyir. (3) **Base sort EDİT — ad kilidli:** qələm hər base sırada; yalnız
> yetişmə/saxlama redaktə olunur (`userRegSortEdits` override; boş/baza-bərabər dəyər saxlanmır);
> modal lock-bannerlə izah edir — ad+məhsul dəyişmir (rəng/çip/tarixçə ada bağlıdır). User sortları
> tam edit+sil. (4) **Silinmə auditə SAHƏ-SAHƏ SURƏTLƏ düşür** (hər tabda: «sort: X · surət — Alma ·
> yetişmə … · saxlama …», «müştəri: X · surət — tel …») və qeydin aktiv/deaktiv açarı avtomatik
> təmizlənir (orfan qalmır). Base seed-lər yenə silinmir. → [[Decisions]] 2026-07-10 (gecə), Checklist #49–50

> **2026-07-10 — CRUD dərinliyi (sahib task paketi):** (1) **EDİT hər user əlavəsində** — qələm düyməsi
> catAdd modalını edit rejimində açır (müştəri/təchizatçı/material/günəmuzd kat./aylıq işçi/kateqoriya/
> vahid/sort/əməliyyat); ad dəyişəndə deaktiv statusu yeni ada köçür, TARİXİ qeydlər köhnə adla qalır
> (modal bunu izah edir); edit rejimində ödəniş tipi (günəmuzd↔aylıq) dəyişməz. (2) **Silmə yalnız təsdiq
> modalı ilə** («deaktiv et» məsləhəti ilə; tab möhürlənir). (3) **Sortlar tabı artıq konfiqurasiya
> olunandır:** `userRegSorts` — yeni sort əkmə formasının seçimlərinə düşür (`_sortsOf`), dublikat qoruması,
> user sortuna edit/sil; base sortlarda switch qəsdən yoxdur *(EYNİ GÜN DƏYİŞDİ: F-8 v2 bütün sıralara switch verdi, 5-ci sessiya base-ə ad-kilidli EDİT əlavə etdi — yuxarı bloka bax)*. (4) **Vahidlər «+ Yeni qeyd» işləyir** (bug
> bağlandı; qısaltma 1 hərf ola bilər). (5) Əməliyyatlar tabındakı inline əlavə zolağı SİLİNDİ — «Yeni
> qeyd» yolu hər tabda TƏKDİR. (6) Müştəri/təchizatçı telefonu cədvəldə. (7) Tab zolağı wrap (scroll yox).
> (8) products/users/goller-də «Yeni qeyd» dürüst toast izahı verir. → [[Decisions]] 2026-07-10, Checklist #45-46

> **2026-07-08 — PHI sahəsi (R-30):** material kataloqu modalında opsional **«PHI — yığıma gözləmə (gün)»**
> xanası; Reyestr cədvəlində «istifadəçi əlavəsi · PHI N gün» etiketi. Phi-li preparatın sərfi yığım
Tamamlasında amber PHI xəbərdarlığı doğurur (blok yox) — [[Backend Handoff]] §5.

> **2026-07-07 — B7: tam CRUD + AKTİV/DEAKTİV switch:** hər kataloq qeydində switch — deaktiv qeyd YENİ
> seçimlərdə görünmür, tarixi qeydlərdə qalır; base seed-lər silinmir (yalnız söndürülür), user əlavələri tam
> CRUD; SİSTEM qeydləri («Əmək», «Bağ salınma işçiliyi — podratçı», «Məhsul yığımı») söndürülə bilməz.
> Söndürülmüş işçi maaş siyahısına VƏ verən/ödəyən seçimlərinə düşmür (F-1).

> **2026-07-05:** (1) **İşçilər bağa bağlıdır** — işçi yaradılarkən aktiv bağa stamplanır; İşçilər tabı,
> maaş kartı və «Maaş hesabla» seçilmiş bağa görə süzülür (sətirdə bağ etiketi); köhnə bağsız işçilər
> f1-ə düşür. (2) **Kataloq təmizliyi prinsipi**: təchizatçı kataloqu maliyyə qeydlərinin əmək
> tərəflərini (avto haqq «Həmyəlidən gələnlər 4 nəfər», maaş, «Əmək») ÖZÜNƏ ÇƏKMİR — backend-də
> qayda: kataloqlar reyestrdən qidalanır, qeydlərdən yox.

> **2026-07-04:** Kataloqlar tam KONFİQURASİYA olunandır: hər formadakı select-in sonunda «+ Yeni … əlavə
> et» → Reyestr modalı (müştəri/təchizatçı ad*+telefon; material ad*+vahid; işçi kateqoriyası ad*+ödəniş
> tipi+günəmuzd qiyməti*; əməliyyat ad*+vahid; vahid ad*+qısaltma*; kateqoriya/kanal ad*). Yeni tab
> **İşçilər**: aylıq maaşlı şəxslər (ad, soyad, vəzifə, aylıq maaş, ödəniş günləri). «Kateqoriyalar»
> tabı (Gəlir/Xərc/Sərmayə/Kanal tipləri) maliyyə formalarının mənbəyidir. İstifadəçi əlavələri tablarda
> görünür və persist olur.

Master data, tabbed: **Müştərilər, Təchizatçılar, Məhsullar, Sortlar, Vahidlər, Materiallar,
İşçi kateqoriyaları, Göllər, Kateqoriyalar, Tənzimləmələr**.

- **Materiallar** tab = the **material catalog** feeding the [[Materials and Stock Module]] intake form.
- **İşçi kateqoriyaları** tab = worker-source categories (Həmyəlidən gələnlər, Qonaqkənddən, Göylərdən,
  Daimi briqada, Alətli işçi…) feeding the **worker select** in the [[Field Work]] entry form.
- **Tənzimləmələr** = live config (2026-07-14): **default** quarter start point + **default** row spacing
  (both feed the kvartal wizard; per-kvartal values live on each kvartal), **doza deviation limit ±%**
  (2026-07-15, R-36) and level names incl. free-text
  ([[Terminology Config]]).


## 30.09 — Ad dəyişikliyi xəritəsi (Task 11)
Tərəf / maliyyə kateqoriyası·kanal / material / sort adı redaktədə dəyişəndə `userRenames` {k, farm, o, n} yazılır. Köhnə qeydlər dəyişmir (kağız-dəftər); oxunuşda indiki ada çevrilir → balans, hesabat, xəbərdarlıq, anbar, tara BİR sətirdə. Siyahıda boz «qeyddə köhnə ad: …». Yazıdan əvvəl əsl ad bərpa olunur (`_alStrip`). → [[Decisions]] 30.09, [[Backend Handoff]] R-55.
