---
title: "Maya (məhsulun maya dəyəri)"
type: concept
status: active
created: 2026-09-24
updated: 2026-10-20
sources:
  - "[[texniki-hesabat/03-modullar/3.08-finance]]"
  - "[[decisions/0009-finance-cost-model]]"
  - "[[decisions/0004-crop-season-first-class]]"
  - "[[CONVENTIONS]]"
  - "[[texniki-hesabat/_konvensiya]]"
  - "[[texniki-hesabat/03-modullar/3.07-materials]]"
  - "[[texniki-hesabat/03-modullar/3.06-field-work]]"
  - "[[texniki-hesabat/03-modullar/3.05-plantings]]"
  - "[[texniki-hesabat/03-modullar/3.04-tenure]]"
  - "[[texniki-hesabat/03-modullar/3.12-machinery]]"
  - "[[texniki-hesabat/03-modullar/3.17-er-hub]]"
  - "[[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]]"
  - "[[code-sessions/OWNER-QERARLAR]]"
  - "[[claude_design_logic_view/wiki/Backend Handoff]]"
  - "[[syntheses/lint-2026-09-24]]"
  - "[[syntheses/lint-2026-09-23-design-view]]"
  - "[[syntheses/mvp-roadmap]]"
tags: [finance, maya, cost, mvp-1]
---

# Maya

> ⚠ **Dizayn ↔ kod fərqləri (LINT 2026-11-03):** [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Z-01, Z-04, Z-05, Z-07, Y-04. Owner cavabına qədər bu səhifə (kod) qüvvədədir — OWNER-QERARLAR-2 §48.

> **TL;DR:** Maya bir sortun ₼/kq dəyəridir: `(bağ, məhsul)` sezonunda o sorta düşən təsdiqlənmiş Məsrəf (qəpik) ÷ o sortun yığım çəkisi. İki səviyyədə hesablanır (kvartal-sort, bağ-sort), heç yerdə saxlanmır. Sərmayə, Ziyan və amortizasiya mayaya girmir.

Ziddiyyətdə mənbə prioriteti: [[texniki-hesabat/_konvensiya|_konvensiya]] §0 b.6. [[code-sessions/OWNER-QERARLAR|OWNER-QERARLAR]]-da maya qaydası yoxdur — yalnız test datası (N2) və bölgü qaydasının düzəlişi (§9) var. [[srs/04-finance-maya]] və `concepts/*` köhnəlib — yalnız tarixçə üçün.

## 1. Tərif və vahid

- **Düstur:** `(bağ, məhsul)` sezonunun yığılan Məsrəfi ÷ yığım çəkisi; məxrəc yığılan kq-dır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5; [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07b).
- **Hər sort üçün iki səviyyə:** kvartal-sort (Golden@kv1 ≠ Golden@kv2) və bağ-sort (sortun bütün kvartallardakı xərci ÷ bütün kvartallardakı kq) ([[decisions/0009-finance-cost-model|ADR-0009]] §Decision; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5).
- **Göstərmə:** ₼/kq, 4 onluq; rəqəm yalnız hesablanır, saxlanmır; data yoxdursa «—» ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2 «Derived», §3.8.4 q.5; [[CONVENTIONS]] K-04). Bütün sortların ortalaması (blend) göstərilmir — orta maya yalnız sort seçiləndə ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.7; [[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#18).
- **Tiplər:** pul `bigint` qəpik, çəki `gram` integer, float qadağan ([[CONVENTIONS]] K-04; [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar|3.00]] §3.0.1(e)). Yığımda hər sortun kq-sı məcburidir — sort mayasının yeganə mənbəyi budur ([[texniki-hesabat/03-modullar/3.06-field-work|3.06]] §3.6.4 q.10).
- **Hesabın yeri:** versiyalı Postgres VIEW/function; golden-value test məcburi; maya cache olunmur ([[CONVENTIONS]] K-06, K-07; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.6).
- **Golden data:** ssenari mənbəyi `$RXNAUC9.json`; ~20 təmiz qeyd seçilir, adlar dəyişdirilir, nəticələr əl ilə hesablanır, real adlar git-ə düşmür ([[code-sessions/OWNER-QERARLAR|OWNER-QERARLAR]] N2, §8 «Dizayn qovluğu ilə yoxlamanın nəticəsi»).
- **MVP mərhələsi:** MVP-1-də `finance` = yalnız Məsrəf + bağ kassası, «Maya dəyəri» tabı sonrakı mərhələdədir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»; [[syntheses/mvp-roadmap|mvp-roadmap]] «MVP-1 — 7 modul»). Amma Faz 1-də riskə görə əvvəl materials + partiya-FIFO view + maya + golden dataset gəlir ([[syntheses/mvp-roadmap|mvp-roadmap]] «Sıralama prinsipi»). `tenure` (icarə) MVP-2-dədir ([[texniki-hesabat/03-modullar/3.04-tenure|3.04]] «⚡SRS-v3 göstəricilər»).

## 2. Mayaya nə girir

Yalnız təsdiqlənmiş (CONFIRMED) Məsrəf sayılır; ləğvli sətir cəmə girmir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.1, q.2, q.17).

- **Material sərfi:** hər alış sətri öz qiyməti olan partiyadır, WAC yoxdur; götürmə defaultu ən köhnə partiya (FIFO), istifadəçi Tamamlada başqasını seçə bilər; sərf mənbə partiyanın qiyməti ilə mayaya düşür; transfer partiya qiymətini daşıyır ([[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.1, q.9; [[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#4).
- **Qiymətsiz partiya:** sərf 0 sayılmır → «maya NATAMAM» amber; qiymət sonra `price_overrides` ilə yazılır (kassaya toxunmur), maya geriyə doğru yenidən hesablanır; `price_overrides`-in sahibi 3.07-dir, 3.08 yalnız oxuyur ([[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.2; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.6).
- **Günəmuzd əmək:** Tamamlada avto «Əmək» Məsrəfi yaranır, iş qeydinin sort/cərgə hədəfini daşıyır (xərc birbaşa sorta düşür); N kvartala qəpik dəqiqliyi ilə bölünür ([[texniki-hesabat/03-modullar/3.06-field-work|3.06]] §3.6.4 q.4, q.5; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.9).
- **Aylıq maaş (MW-):** Məsrəf = tam maaş; hədəfsizdirsə ortaq xərc kimi bölünür ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.15).
- **İcarə haqqı:** kvartala yazılan Məsrəf, o kvartalın sortlarına çəki payı ilə; default = `leaseFee × ha`, qəpiyə half-up; prorasiya yoxdur ([[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.4, q.5).
- **Yanacaq:** alış MS-qeydi mayaya girmir; maya verilmə anında FIFO dəyəri ilə kvartala düşür, kvartalsızdırsa bağ hovuzuna (hektar payı) ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»; [[texniki-hesabat/03-modullar/3.12-machinery|3.12]] §3.12.4 q.9).
- **Tara:** alış Sərmayədir; satışla gedib qayıtmayan tara → avto Məsrəf «Qablaşdırma», mayanı artırır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»; [[texniki-hesabat/03-modullar/3.07-materials|3.07]] «⚡SRS-v3 göstəricilər»).
- **Məcburi artıq sərf** (doza normadan artıq): məhsulun mayasına daxildir, izahatda ayrıca tip; tərifi dəyişib — §7 ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5, R-07c).
- **Köhnə (retro) qeyd:** mayaya daxildir, kassa hərəkəti yaratmır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.10; [[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#20).

**Hədəfli və ortaq xərc**
- **Hədəf ola bilər:** bütün bağ / meyvə qrupu / kvartal (bir neçə kvartala bölgü ilə) / sort / cərgə intervalı; sort seçilmiş cərgələrdə yoxdursa — BLOK ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.9; [[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#22).
- **Hədəfli xərc** yalnız öz hədəfinə düşür; kvartala yazılan xərc o kvartalın sortları arasında çəki payı ilə ([[decisions/0009-finance-cost-model|ADR-0009]] §Decision; [[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.4).
- **Ortaq xərc** (hədəfsiz bağ xərci = `cost_allocations` sətri yoxdur; meyvə qrupu xərci; kvartalsız yanacaq) iki addımda bölünür: (1) xərcin tarixində sezonu olan kvartallara **hektar payı**, (2) kvartal daxilində sortlara **yığım çəkisi payı** ([[decisions/0009-finance-cost-model|ADR-0009]] §Düzəliş 2026-09-23; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2 CostAllocation, §3.8.4 q.5; [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07b).
- Sort çəki payı saxlanmır, hər oxunuşda hesablanır ([[texniki-hesabat/03-modullar/3.17-er-hub|3.17]] §3.17.4 q.2). Bağlararası avto-bölgü yoxdur; Org xərc obyekti deyil, yalnız hesabat cəmidir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.18, q.19).

> **Bölgü invariantı:** `Σ amount = event.amount` — event ya tam bölünür, ya heç bölünmür; bölünməmiş event sətirsiz qalır və bağ hovuzuna düşür ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2). [[decisions/0009-finance-cost-model|ADR-0009]]-un ilkin `sum(allocated) ≤ event` forması buna uyğunlaşdırılıb (LINT 2026-09-24).

## 3. Mayaya nə girmir

- **Sərmayə** — mayaya yalnız Məsrəf girir. Sərmayə: durable material ([[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.6), ting ([[texniki-hesabat/03-modullar/3.05-plantings|3.05]] §3.5.4 q.1), «bağ salınma işidir» işarəli əmək ([[texniki-hesabat/03-modullar/3.06-field-work|3.06]] §3.6.4 q.13), miqdarsız «Yeni sərmayə» — quyu, torpaq işi, tikili, texnika ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.2), torpaq alışı ([[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.10), tara alışı.
- **Cavan kvartal:** bəhrə ilindən əvvəl kvartalın bütün xərci (icarə də daxil) sort mayasına girmir → Sərmayə «cavan bağ qoyuluşu» (IAS 16; pul hərəkəti yox, yalnız təsnifat). Bəhrə ili `kvMatureYear` = Sahib dəyəri (`userKvMature`) və ya ən erkən əkmə ili + N−1 (alma intensiv 3 / ənənəvi 5, şaftalı 3, digər 3) ([[decisions/0009-finance-cost-model|ADR-0009]] §Düzəliş 2026-09-23; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5; [[texniki-hesabat/03-modullar/3.05-plantings|3.05]] «⚡SRS-v3 göstəricilər»; [[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.4).
- **Amortizasiya** heç vaxt — texnika kartında yalnız info ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.3; [[texniki-hesabat/03-modullar/3.12-machinery|3.12]] §3.12.4 q.4). **Sərmayə itkisi** heç vaxt ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.4).
- **Ziyan** Məsrəf deyil — maya hovuzuna girmir, kassaya toxunmur: material ziyanı/waste, mənfi sayım fərqi, ağac itkisi, tara itkisi, lot bağlananda satılmamış qalıq, yığımsız bağlanan sezon ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.9, §3.8.9 «⚡SRS-v3 göstəricilər»; [[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.8, q.10).
- **`gsLinks` (N5) və `lotLinks` (N8) ilə bağlanan xərc** sort hovuzuna girmir (ikiqat sayma qadağası); lotdan satışın mayası = istehsal + lot xərcləri ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5, q.20).
- **Digər:** org xərcləri, «Digər məhsul» satışı, kassa sayımı düzəlişi ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5, q.13; [[texniki-hesabat/03-modullar/3.17-er-hub|3.17]] §3.17.4 q.1); davamiyyət tabeli ([[texniki-hesabat/03-modullar/3.06-field-work|3.06]] §3.6.4 q.14).
- **Soyuducu saxlama xərci** scope-dan çıxıb — lotsuz «Sezon sonu» marjası şişik görünür, xəbərdarlıqla ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.20). **Toplu «açılış xərci»** rədd edilib; əvəzi real kateqoriyalı retro qeyddir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»).

> ⚠ Çəlişki (yalnız standart istinadı): bağ salınma işçiliyi üçün «IAS 41» ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.2; [[texniki-hesabat/03-modullar/3.06-field-work|3.06]] §3.6.4 q.13; [[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#8), cavan kvartal üçün «IAS 16» ([[decisions/0009-finance-cost-model|ADR-0009]] §Düzəliş 2026-09-23; [[texniki-hesabat/03-modullar/3.05-plantings|3.05]] «⚡SRS-v3 göstəricilər»). Qayda eynidir: Sərmayə, mayaya girmir. (Ümumi IFRS qeydi, vault mənbəsi ilə yoxlanmayıb: bearer plant-lar 2016-dan IAS 16-ya aiddir.)

## 4. Zaman: sezon

- **Açar `(bağ, məhsul)`**; sətir {start, end|null, open/closed}; xronoloji, boşluqsuz — bağlanan sezonun ertəsi yeni sezon açılır ([[decisions/0004-crop-season-first-class|ADR-0004]] §Düzəliş 2026-09-23; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2 «Sezon»).
- **Hər qeyd öz tarixinə görə sezona düşür;** maya «baxılan» sezon üçün hesablanır (default açıq sezon) ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2; [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07a).
- **Bağlama əl ilə, yalnız Sahib:** yığımın bitməsi yalnız amber təklifdir; 4 yoxlama (yığım faktı · bitməmiş sort · açıq iş qeydi · satış > öz yığımı) → amber + məcburi səbəb; «satış > öz yığımı» → «məxrəc şübhəli» bayrağı; sərt blok yalnız tarix və rol ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.21).
- **Snapshot yoxdur:** bağlama qapıdır, bağlanma anındakı rəqəm audit sətrinə yazılır ([[decisions/0009-finance-cost-model|ADR-0009]] §Düzəliş 2026-09-23; [[texniki-hesabat/_konvensiya|_konvensiya]] §2).
- **Yenidən açma:** Sahib + səbəb + audit; yalnız son bağlı sezon, sonrakı sezon silinir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2).
- **Bağlı sezona gec qeyd:** amber + məcburi səbəb; səbəbsizə server 422 qaytarır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.21; [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07f).
- **Yığımdan əvvəl maya göstərilmir** — fakt yoxdursa «—»; plan yield maya hesabında işlənmir ([[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#21; [[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.8; [[texniki-hesabat/03-modullar/3.05-plantings|3.05]] §3.5.4 q.9).
- ~~**0 kq ilə bağlanan sezonun xərci → avto Ziyan** (IAS 2.13); yenidən açma bu Ziyanı silir~~ → **owner [[code-sessions/OWNER-QERARLAR-2]] §34 Q5 c (2026-10-06):** yığımsız sezonun mayası «—», «Ziyan» adı/bayrağı yoxdur; Ziyan jurnalı gələndə yenidən baxılır (kod `CreateMayaFunctions`, `SeasonCloseCheck.NO_HARVEST`; LINT 2026-10-20) ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5, R-07d; [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07d). Sortun sezon tarixi yoxdur, yalnız yığım pəncərəsi siqnalı `userSortWin` ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.21).
- **Geriyə doğru yenidən hesab avtomatikdir** (heç nə saxlanmır): sezon sərhədi dəyişikliyi (Q8), `price_overrides`, retro qeyd, bağlı sezona gec qeyd ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.21; [[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.2; [[texniki-hesabat/03-modullar/3.05-plantings|3.05]] §3.5.4 q.9). `leaseFee` dəyişməsi keçmiş qeydləri dəyişmir ([[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.10).
- **Dövr kilidi ≠ sezon:** R-52 `cfgLockDate` pul dövrünü bağlayır, sezon maya dövrüdür ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.21).

## 5. Yuvarlaqlaşdırma və bölgü

- **K-04:** pul `bigint` qəpik, çəki `gram` integer, float qadağan; bölgü largest-remainder (cəm dəyişmir); hesablanan dərəcə (₼/kq) 4 onluq, yalnız real məbləğə vurulanda yuvarlaqlanır ([[CONVENTIONS]] K-04; [[decisions/0009-finance-cost-model|ADR-0009]] §Əlavə qərarlar).
- **Tətbiq olunan qayda (əsl largest-remainder):** (1) hər pay = floor(cəm × wᵢ / Σw); (2) qalan qəpiklər ən böyük kəsr qalığına bir-bir verilir; (3) kəsrlər bərabərdirsə sətir sırası həll edir — birinci sətir əvvəl (**maya bölgüsündə kod:** bərabərlikdə kiçik kvartal id-si, sonra kiçik sort id-si — `CreateMayaFunctions`; LINT 2026-10-20). Bərabər bölgüdə wᵢ = 1: 100 ÷ 6 → 17·17·17·17·16·16 ([[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar|3.00]] §3.0.1(e)); 125 ÷ 2 → 63 + 62 ([[decisions/0009-finance-cost-model|ADR-0009]] §Əlavə qərarlar).
- Payları server hesablayır, client-in göndərdiyi paylar nəzərə alınmır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.5). Xərc izahatı ilə panel arasında qəpik fərqi yalnız yuvarlaqlaşdırmadandır ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.6).

> ✅ **LINT 2026-09-24:** spec-dəki köhnə təsvir («ilk N−1 = round(cəm/N), sonuncu = qalıq» — 5 ÷ 8-də mənfi pay verirdi) 3.00 §3.0.1(e), 3.06 q.4, 3.04 q.6 (rüblük icarə) və ADR-0009-da yuxarıdakı qayda ilə əvəzləndi; bərabərlikdə əlavə qəpik **birinci sətrə** gedir (ADR-0009 nümunəsi 125 ÷ 2 → 63 + 62). Çəkili bölgü (ha, gram) eyni qaydadır — [[code-sessions/OWNER-QERARLAR|OWNER-QERARLAR]] §9.

## 6. Tarixçə

- **2026-07-03** — ADR-0009: event spine, WAC, sezon bağlananda snapshot, bigint qəpik, largest-remainder ([[decisions/0009-finance-cost-model|ADR-0009]]).
- **2026-07-04** — owner: bölgü bazası «ağac payı» → yığım çəki payı; hədəfsiz bağ xərci bütün sortlara çəki payı (Q12); yığımdan əvvəl ≈ planlanan yield ([[decisions/0009-finance-cost-model|ADR-0009]] §Decision; [[resume]]).
- **2026-07-13** — yığımdan əvvəlki ≈ təxmin ləğv, maya boş qalır ([[texniki-hesabat/_konvensiya|_konvensiya]] ⚡#21).
- **2026-07-17** — WAC → partiya-səviyyəli uçot, default FIFO (⚡#4); retro qeyd mayaya daxil (⚡#20) ([[texniki-hesabat/_konvensiya|_konvensiya]]).
- **2026-08-03** — waste və mənfi sayım fərqi Ziyan jurnalına keçdi, mayadan çıxdı ([[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.8, q.10).
- **2026-08-12…27** — tara alışı Sərmayə (N1); `gsLinks`/`lotLinks` xərci sort hovuzundan çıxdı (N5/N8); yanacaq mayası verilmə anında (N3) ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»).
- **2026-09-22** — snapshot ləğv; ortaq xərc hektar payı ilə ([[decisions/0009-finance-cost-model|ADR-0009]] §Düzəliş 2026-09-23); «açılış xərci» rədd ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»).
- **2026-09-23** — bağ üzrə sezon başlanğıcı → `(bağ, məhsul)` sezonu; hektar qaydası yekun (C-1); cavan kvartal → Sərmayə; 0 kq sezon → Ziyan ([[decisions/0009-finance-cost-model|ADR-0009]], [[decisions/0004-crop-season-first-class|ADR-0004]] §Düzəliş 2026-09-23); «məcburi artıq sərf» yenidən təyin (C-2) ([[texniki-hesabat/_konvensiya|_konvensiya]] §2 «⚡SRS-v3 deltası» → Sezon modeli).
- **2026-09-24** — LINT: spec-dəki bölgü düsturu əsl largest-remainder ilə əvəzləndi (bərabərlikdə birinci sətir), `Σ = event` invariantı ADR-yə köçdü ([[syntheses/lint-2026-09-24|LINT 09-24]] §4.2; [[code-sessions/OWNER-QERARLAR|OWNER-QERARLAR]] §9).

## 7. Açıq suallar (mənbədə ⏳ / açıq işarəli)

- ⏳ **Faiz-məxrəc (yığımdan əvvəl):** aqronom cavabı gözlənilir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.8, §3.8.9 ⚡#21).
- ~~⏳~~ ✅ **№49 blend maya** (owner §34 Q12 a: ümumi orta maya göstərilmir, marja sort-sort; LINT 2026-10-20) — köhnə mətn: Gəlir xülasəsində canlı blend ↔ blend qadağası; müvəqqəti: per-sort çəkili, blend göstərilmir ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.7, §3.8.9).
- ~~⏳~~ ✅ **Sezon entity-si** (W4b `43ab4d2`; LINT 2026-10-20): cədvəl `seasons` (`farm_id`, `product_id`, `start_on`, `end_on`, `status OPEN·CLOSED`), `GET /v1/seasons`, `POST /v1/seasons/{id}/close` · `/reopen`, `PATCH /v1/seasons/{id}`; Mühasibin hüququ yoxdur — yalnız Sahib (§34 Q13 a). Köhnə sual: cədvəl dizaynı, sütun adları, endpoint path-ları, Mühasib hüququ ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.2, §3.8.3).
- ~~⚠~~ ✅ **Z3 «məcburi artıq sərf» tərifi** — owner §34 Q11 a: 23.09 mənası (doza normadan artıq), həmin məhsulun mayasında, izahatda ayrı növ (kod `overNorm`; LINT 2026-10-20). Köhnə ziddiyyət: 22.09 «fiziki əhatəyə görə qonşu məhsula düşən pay» ↔ 23.09 «doza normadan artıq» ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.4 q.5; [[syntheses/lint-2026-09-23-design-view|LINT 09-23]] §3 Z3).
- **Z7:** əkmənin «Mövsüm»ü `(əkmə, il)` ↔ sezon `(bağ, məhsul)` — əvəzləmə yoxsa paralel görünüş, mənbə demir ([[decisions/0004-crop-season-first-class|ADR-0004]] §Düzəliş 2026-09-23; [[texniki-hesabat/03-modullar/3.05-plantings|3.05]] §3.5.2).
- ⏳ **Spec-i yazılmayanlar:** proqnoz maya (D-12, `userForecast`), alınmış məhsulun (ticarət malı) mayası, Ziyan və N8 lot cədvəlləri ([[texniki-hesabat/03-modullar/3.08-finance|3.08]] §3.8.9 «⚡SRS-v3 göstəricilər»); Ziyan ↔ «Sərmayə itkisi» münasibəti ([[texniki-hesabat/03-modullar/3.07-materials|3.07]] §3.7.4 q.8); icarədə müqavilə sahəsi override-ı #21 ([[texniki-hesabat/03-modullar/3.04-tenure|3.04]] §3.4.4 q.5).

**Mənbədə yazılmayanlar** (⏳ işarəsi yoxdur; bu səhifənin tapdığı boşluqlar — golden testdən əvvəl bağlanmalıdır) → **✅ LINT 2026-10-20: W4b kodu cavab verir** (`main` `43ab4d2`; `CreateMayaFunctions` şərhi, golden `maya-golden.spec`, 3.08 «Kodda» W4b):
- Hektar bölgüsündə cavan kvartal məxrəcdə qalır (payı Sərmayəyə gedir), yoxsa çıxarılır? → **məxrəcdə qalır**, hektar payını alır, payı Sərmayəyə («cavan bağ qoyuluşu») gedir.
- Sezonu olan, amma 0 kq yığılan kvartalın hektar payı hara gedir (sezonda başqa kvartalların yığımı var)? → **təyin olunmamış qalır** (yığımsız kvartal öz payını saxlayır; panelin «təyin olunmamış» hissəsi).
- Sorta yazılan xərcin sortu 0 kq veribsə, xərc hara gedir? Sortsuz, yalnız cərgəyə yazılan xərc sortlara necə bölünür? → sorta adlı xərc o sortda qalır (yığım yoxdursa vahid maya «—»); sortsuz xərc kvartalın sortlarına orada yığılan çəki ilə bölünür — cərgə hədəfi sortu daraltmır ⏳ (3.08 W4b «Kodda»).
- «Sətir sırası» hansı açarla müəyyənləşir (kvartal `kv_pos`? sort adı? yaranma vaxtı?); ₼/kq-nın 4 onluğa yuvarlaqlaşdırma üsulu; hektar hansı tarixdəki sahəyə görə götürülür? → bərabərlikdə kiçik kvartal id, sonra kiçik sort id; ₼/kq-ın on mində biri, yarım yuxarı (`maya_rate_e4`); hektar — kvartalların **indiki** sahəsi (tarixçə yoxdur, owner §34 «indilik olar ⏳»).
- Hektar və çəki bölgüsü iki ayrı largest-remainder addımıdır, yoxsa bir birləşik pay? → **iki ayrı addım** (əvvəl məhsullar/kvartallar arası hektar, sonra kvartal daxilində sortlar arası çəki).

## 8. Nümunə (uydurma rəqəmlər)

**Fərziyyələr:** bir bağ, məhsul alma, sezon açıq; K1 = 3 ha, K2 = 4 ha, ikisi də bəhrəlidir və xərc tarixində sezonu var; hər bölgü addımı ayrıca largest-remainder (nümunənin fərziyyəsi — §7).
**Yığım (gram):** K1 — Golden 3 000 000, Starking 2 000 000; K2 — Golden 5 000 000, Starking 1 000 000.
**Xərclər (təsdiqlənmiş Məsrəf):**
- **E1** ortaq, hədəfsiz maaş: 100 000 qəpik.
- **E2** K1-ə dərman: P-1 partiyası (FIFO, 2 500 qəpik/L) × 8 L = 20 000 qəpik.
- **E3** K2 + Golden budama əməyi: 15 000 qəpik.

**Addım 1 — E1 hektar payı (3:4):** xam 42 857,14 / 57 142,86 → floor 42 857 + 57 142 = 99 999 → qalan 1 qəpik ən böyük kəsrə (K2, 0,86) → **K1 = 42 857, K2 = 57 143**.
**Addım 2 — kvartal daxilində çəki payı:**
- K1-də E1 (3:2): xam 25 714,2 / 17 142,8 → +1 Starking-ə → Golden 25 714, Starking 17 143.
- K1-də E2 (3:2): Golden 12 000, Starking 8 000 (qalıqsız).
- K2-də E1 (5:1): xam 47 619,17 / 9 523,83 → +1 Starking-ə → Golden 47 619, Starking 9 524. E3 → yalnız Golden@K2.

| Sətir | Xərc, qəpik | Yığım, kq | Maya, ₼/kq |
|---|---|---|---|
| Golden@K1 | 25 714 + 12 000 = 37 714 | 3 000 | 0,1257 |
| Starking@K1 | 17 143 + 8 000 = 25 143 | 2 000 | 0,1257 |
| Golden@K2 | 47 619 + 15 000 = 62 619 | 5 000 | 0,1252 |
| Starking@K2 | 9 524 | 1 000 | 0,0952 |
| **Golden (bağ)** | 37 714 + 62 619 = 100 333 | 8 000 | 0,1254 |
| **Starking (bağ)** | 25 143 + 9 524 = 34 667 | 3 000 | 0,1156 |

**Yoxlama:** 37 714 + 25 143 + 62 619 + 9 524 = 135 000 = E1 + E2 + E3 — qəpik yaranmayıb, itməyib.
**Nəticə:** kvartal daxilində yalnız çəki payı ilə bölünən xərc sortlara eyni ₼/kq verir (K1); sortlar arası fərqi yalnız sorta yazılan xərc yaradır (E3). «Alma ortalaması» (blend) göstərilmir.
