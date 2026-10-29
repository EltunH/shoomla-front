# Yarımçıqlıqlar × 2 Hesabat — qarşılaşdırma + Roadmap layihəsi
**Mənbələr:** `wiki/Backlog.md` (2026-07-04), `wiki/Decisions.md`, `wiki/log.md`, `uploads/mvp-roadmap.md` (STALE), kod (`agri FMS.dc.html`), ROL 1 + ROL 2 hesabatları.

---

## 1) Sənədləşmiş yarımçıqlıqlar (wiki özü bilir)

**Backlog-da rəsmi açıq (☐):**
- B-1. Mobil test raundu + axtarış xanası (Backlog «Bu gün» #6)
- B-2. Aylıq maaşların avto axını («maaş hesabla» ödəniş günündə)
- B-3. Gəlir xülasəsində statik ≈0.37 maya → canlı mayaya keçid
- B-4. Anbar qalanları: alış qeydinin düzəlişi/ləğvi · partiya (FIFO) qiymət uçotu · anbar sayım/inventarizasiya
- B-5. Əsas vəsait reyestri (texnika, amortizasiya) — sahiblə razılaşdırılıb: MVP-dən sonra
- B-6. C12 — material qeydlərində alış qiyməti (maya modulu ilə birgə gəlməlidir, ayrıca yamaq yox)
- B-7. Bağ salınma işçiliyinin kapitallaşdırılması *(bax: aşağıda — əslində hazırdır)*
- B-8. Qəsdən kiçik məhdudiyyətlər: itki cərgə-detala paylanmır; terminologiyada statik cümlələr; araya salmada tarixi jurnal adları; köhnə test qeydlərində rowRange yoxdur
- B-9. Scope: soyuducu/çeşidləmə/logistika — şüurlu təxirə salınıb (Decisions)

**Wiki-nin STALE/ziddiyyətli yerləri (yeniləmə tələb edir):** [Əminəm — kodla tutuşdurulub]
- W-1. Backlog B-4 «toplu retro qiymət ekranı qalır» deyir — amma kodda VAR (`priceFix*`, log 07-04 ☑). Daxili ziddiyyət.
- W-2. Backlog B-7 «qurulacaq» deyir — kodda VAR (`confirmCapex` → «bağ salınmasıdır → Sərmayə», log 07-04 ☑). Tick qoyulmayıb.
- W-3. `Land Hierarchy.md:110` «Still future: bağ create + onboarding» — kodda VAR (`farmAddSave`, log 07-03 ☑).
- W-4. `Users and Roles.md` İDDİA EDİR: «Roles gate module access; scope limits which orchards a user sees» — kodda BELƏ DEYİL (heç bir gate yoxdur). Wiki reallıqdan qabağa yazıb.
- W-5. Backlog «Mat drawer kassa inteqrasiyası hələ yoxdur» qeydi köhnəlib — 07-04-dən alış kassaya işləyir (`matIsMove` → `finLedger`).

---

## 2) Qarşılaşdırma: mənim tapıntılarım × sənədləşmiş vəziyyət

### A. Artıq bilinirdi (hesabatlar təsdiqləyir, üstünə TƏSİR ölçüsü qoyur)
- **Aylıq maaş axını yoxdur** (B-2) = ROL 2 C-3-ün əsas bəndi. Fərq: wiki bunu «axın qalıb» kimi görür, ROL 2 isə nəticəsini adlandırır — **mənfəət və maya sistematik yanlışdır**. Prioritet buna görə qalxmalıdır.
- **Statik 0.37** (B-3) = ROL 1 O1 + ROL 2 C-2. Əlavə tapıntı: wiki yalnız Gəlir xülasəsini bilir; **mövsüm marjaları da** (`MAYA = 0.37`, sətir 3385) və **`CUR_YEAR = 2026`** hardcode-u sənədləşməyib — 2027-də Əkmələr KPI-ları sınır.
- **Anbar FIFO/sayım** (B-4) = ROL 2 C tapıntıları ilə üst-üstə.
- **Texnika/amortizasiya** (B-5) = ROL 2 B-3/C-3 — üstəgəl ROL 2 əlavə edir: **yanacaq sərfi** heç «Yeni sərmayə» yolunda da izlənmir.
- **Mobil raund** (B-1) = ROL 2 B-4 fərziyyə riski (15–20 toxunuşluq axın) — raund sadəcə «bax» yox, **axın qısaltma** raundu olmalıdır.

### B. Heç yerdə yox idi — YENİ tapıntılar (hesabatların əsas dəyəri)
**Kod səviyyəsi (ROL 1):**
- **K1/K2 — Məsrəf və Sərmayə formaları app-ı çökdürür** (TDZ: 5155/5175, 5202/5204; canlı repro). Wiki «maliyyə core ☑» sayır — real isə iki əsas forma istifadəolunmazdır. Bu, «mobil test raundu qalıb»ın nə qədər kritik olduğunu göstərir: 07-04 dəyişiklikləri test olunmayıb.
- **Y1 — avto əmək haqqı overdraft qaydasını keçir** (`_wagePatch` 5017): Decisions-dakı «overdraft HƏR yerdə bloklayır» iddiası kodda tam deyil.
- **Y2 — gəlir ləğvi retroaktiv mənfi kassa** yarada bilir (5282).
- **O3/O4/O5/O6 — tarix cross-check yoxdur; paste-mənfi; cap-sız böyük input; localStorage sxem validasiyası.**
- **A1 — kvartal silinəndə `extraMatRows` yetim qalır.**
- **W-4 ilə birləşən: RBAC icra olunmur** — wiki iddiası ilə kod arasında boşluq.

**Domen səviyyəsi (ROL 2):**
- **Doza modeli + preparat reyestri + PHI yoxdur** — nə Backlog-da, nə Decisions-da. Köhnə mvp-roadmap «input usage» nəzərdə tuturdu, cari prototip bunu ümumi material sərfi ilə həll edib — dərman üçün yetərsiz. İxrac kanalı olan təsərrüfatda PHI uyğunluq məsələsidir.
- **Davamiyyət tabeli / işçi adbaad bağlantı** — `userStaff` reyestri var, iş qeydinə bağlanmır; heç bir sənəddə plan yoxdur.
- **Yığım faizi proqnozdan kopyalanır** (3472) — sənədləşməmiş saxta göstərici.
- **İxrac drawer-i mock-dur** — «Mat drawer saxlamırdı» hadisəsinin təkrarı: forma var, heç nə etmir; sənədlərdə qeyd yoxdur.
- **Subsidiya izləmə yoxdur** — AKEA norması modeldə var, pul axını uçotu yox.
- **Demo↔real data qarışığı / «təmiz başlanğıc» rejimi yoxdur** — real istifadəyə keçidin qarşısındaki sənədləşməmiş maneə.
- **Materiallar çoxkvartallı işdə yalnız 1-ci kvartala düşür** (`opSave`) — maya bölgüsü əyilir; kodda şərhlə «bilinir», backlog-da yoxdur.
- **Retro pul-hərəkətsiz qeyd yalnız anbarda var** — gəlir/məsrəfdə «köhnə qeyd» yolu yoxdur; uçot intizamı riski.

### C. Mənim hesabatlarımda səhv/artıq çıxan (düzəliş)
- ROL 2-də «toplu qiymət ekranı yoxdur» demədim — düzgün; amma ROL 1 yazılarkən Backlog-un B-7 bəndinə istinadən «kapitallaşdırma qalıb» təəssüratı yarana bilərdi — kodda hazırdır (W-2). Hesabatlara düzəliş lazım deyil, roadmap-a «wiki yenilə» bəndi kimi düşür.

---

## 3) ROADMAP — TƏSDİQLƏNMİŞ (2026-07-05 cavabları ilə)

> **Trayektoriya (təsdiqlənib):** prototip tamamlanandan sonra MƏNTİQ backend developer-ə verilir, o yazmağa başlayır — hədəf ən gec 2-3 ay. Deməli prototipin son məhsulu = işlək demo + backend üçün qayda/məntiq sənədi. Real istifadə backend-dən sonra başlayır; prototipdə reala yaxın TEST datası yazılacaq.
> Prinsip: əvvəl **etibar**, sonra **bütövlük + mobil rahatlıq** (sərt tələb), sonra **rol modeli + hesabat**, sonra **domen dərinliyi (AZ-first)**, finalda **backend handoff**. Mənbə işarələri: [B]=Backlog, [R1]/[R2]=hesabatlar, [W]=wiki, [C-n]=sənin cavabın.

### Faza 0 — Stabillik (dərhal, ~1 gün)
> **Status 2026-07-05:** 1–3 TƏTBİQ OLUNDU (canlı yoxlanıldı: Məsrəf/Sərmayə formaları artıq çökmür; kassadan artıq məbləğ düyməni bloklayır; avto-haqq və gəlir ləğvi üçün overdraft bloku + qırmızı izah qutusu əlavə edildi; paste-mənfi `kvPnum`/`tpr` səviyyəsində kəsilir). 4–5 qalır.
1. ✅ K1/K2 TDZ düzəlişi — Məsrəf/Sərmayə crash [R1]
2. ✅ Y1 avto-haqq + Y2 ləğv overdraft qaydası — «kassa mənfiyə düşməz» HƏR yerdə [R1]
3. ✅ Paste-mənfi (kvPnum→clamp, tpr) [R1] · tərs tarix aralığı xəbərdarlığı — qalır
4. ☐ Wiki sinxronu: W-1…W-5 statuslarını düzəlt; Backlog-a Faza 0 bəndlərini yaz [W]
5. ☐ Mini reqressiya siyahısı: hər formanı bir dəfə doldur-saxla-yoxla (07-04 hadisəsinin təkrarlanmaması üçün)

### Faza 1 — Maliyyə bütövlüyü + Mobil rahatlıq (indi)
6. Aylıq maaş avto axını (ödəniş günü → məsrəf/borc + mayaya) [B][R2 — ən böyük domen boşluğu]
7. Canlı mayaya tam keçid: Gəlir xülasəsi + mövsüm marjaları; `CUR_YEAR` dinamik [B][R1][R2]
8. **Mobil axın qısaltma — briqadirin sahə axını** (iş qeydi + Tamamla, telefonda minimum toxunuş) [C-4: «mobil üçün çox rahat olmalıdır»][B][R2]
9. C12 + partiya (FIFO) qiymət uçotu — material qiymətləri mayaya düzgün otursun [B]
10. Çoxkvartallı işdə material bölgüsü (1-ci kvartal əyintisinin həlli) [R2]
11. Alış qeydinin düzəlişi/ləğvi [B]
12. Retro («köhnə qeyd») yolu gəlir/məsrəfə də [R2]

### Faza 2 — Rol modeli + hesabat
13. **Rol-əsaslı UI**: briqadir → yalnız Sahə işləri (+material götürmə); kassa/köçürmə/maliyyə → sahib-müdür. «Haqq verildi/veriləcək» addımı briqadir axınından sahib-müdür təsdiqinə keçsin [C-4][R1 Y4][W-4]
14. İxrac: **Excel (.xlsx) + CSV** — jurnal, maliyyə, maya [C-5][R2]
15. Tarix cross-check qaydaları (yığım ≥ əkin; gələcək tarix xəbərdarlığı) [R1][R2]
16. Axtarış xanası [B]
17. Anbar sayım/inventarizasiya [B]
18. «Təmiz başlanğıc» — prototipdə AŞAĞI prioritetə düşdü (real istifadə backend-dən sonra [C-2]); backend spec-ində «seed/demo data» rejimi kimi sənədləşsin [R2]

### Faza 3 — Domen dərinliyi (AZ-first [C-3])
19. Davamiyyət tabeli / işçi adbaad iş bağlantısı [R2]
20. Yığım faizini real faktlardan hesabla (3472 düzəlişi) [R2]
21. İş norması kataloqu (plan realistikliyi) [R2]
22. Subsidiya izləmə (AKEA) [R2]
23. Preparat reyestri + doza + PHI: UI bu fazada, amma **data modeli backend spec-inə İNDİDƏN yazılsın** — «xaricə satan bağlar az deyil» [C-3], sonra miqrasiyasız açılsın [R2]

### Faza 4 — Backend handoff paketi (hədəf: ≤2-3 ay [C-1])
24. **Məntiq sənədi**: data modeli, qayda kataloqu (overdraft, FIFO nisyə, maya bölgüsü, kassa=bağ, tarix qaydaları), axın təsvirləri — mənbə: wiki + prototip; wiki sinxronu (Faza 0.4) bunun ön şərtidir
25. **Server-side təkrar**: client-dəki BÜTÜN yoxlamalar API-də məcburi (ROL 1 kontrakt qeydi) — prototip boşluqları istehsala köçməsin
26. Auth real + RBAC icrası (rol matrisi spec kimi) [R1]
27. Çoxcihaz/çoxistifadəçi sinxron
28. MVP-sonrası: əsas vəsait reyestri + amortizasiya + yanacaq [B][R2]; hava/şaxta, zərərverici izləmə, foto [R2]; soyuducu/çeşidləmə [B-9]

---

## 4) Təsdiqlənmiş cavablar (2026-07-05)

1. **[C-1] Trayektoriya:** prototip bitəndən sonra məntiq backend developer-ə verilir; ən gec 2-3 aya hazır. → Faza 4 = handoff paketi; wiki dəqiqliyi spec-in özüdür.
2. **[C-2] Real data:** prototipdə reala yaxın TEST datası; istifadəyə veriliş backend-dən sonra. → «təmiz başlanğıc» prototipdə aşağı düşdü.
3. **[C-3] PHI/ixrac:** əvvəl Azərbaycan bazarı, ixrac sonra — amma «xaricə satan bağlar az deyil» → PHI UI Faza 3-də, data modeli backend spec-inə indidən.
4. **[C-4] Briqadir:** sahə işlərini özü yazacaq; köçürmə/maliyyə — müdür/sahib; **mobil çox rahat olmalıdır** → mobil axın Faza 1-ə qalxdı; «haqq verildi» addımı rol modelində sahib-müdürə keçməlidir.
5. **[C-5] İxrac formatı:** Excel (.xlsx) + CSV.
6. **[C-6] Kod düzəlişləri:** cavablarla ziddiyyət yoxdur → saxlanıldı (K1/K2 crash, Y1/Y2 overdraft blokları, paste-mənfi).
