# Reyestr dərin auditi + plan — 2026-08-05

**STATUS (05.08 gecə): R1–R4 TAM İCRA OLUNDU.** Sahibin 6 cavabı + 2 canlı rəy turu ilə: canlı Balans · Ünvan/VÖEN/Qeyd sütunları · detal modalı 8 tabda (əlaqəli canlı qeydlərlə) · baza override-edit + tombstone silmə + 3-pilləli qayda · sort başlıqları + tel: linklər · Göllər ilkin CRUD (ayrıca böyük bölmə sahib məlumatını gözləyir). Detallar: [[log]] 05.08 · 2–8.

Sahib taskı: reyestrin bütün tablarını 4 şapka ilə analiz et (UI dizayner · QA · Full-stack dev · «ən tupoy istifadəçi»), edit/delete-in dünya praktikasını araşdır, plan çıxar. **Kod hələ dəyişməyib — plan təsdiq gözləyir.**

## A. Tab-tab audit (13 tab)

| Tab | Vəziyyət | Əsas problemlər |
|---|---|---|
| Müştərilər | base 5 seed + user əlavələri | **Balans sütunu STATİKDİR** (seed-də «12 400 ₼» yazılıb — canlı finLedger balansı ilə əlaqəsi yoxdur; QA: yalan data). User sətrində «Növ» sütununa «İstifadəçi əlavəsi» yazılır — real Növ (Hüquqi/Fiziki) seçilə bilmir. Detal yoxdur, sətir kliklənmir. |
| Təchizatçılar | eyni pattern | Eyni: statik Balans + user sətri «Kateqoriya»sını itirir («İstifadəçi əlavəsi» yazılır). |
| İşçilər | tam user CRUD | Nisbətən sağlam. Deaktiv vəziyyəti «İşçi kateqoriyaları»ndakı açardan törəyir (sahib qərarı 03.08 — switch bu taba çıxmır, silmə var). Detal yoxdur: işçinin iş qeydləri/maaş borcu görünmür. |
| Məhsullar | STATİK | «+ Yeni qeyd» dürüst toast verir (Sortlara yönləndirir) — qəbul edilmiş MVP qərarı, amma tupoy-user üçün «niyə bura toxunulmur» sualı qalır. |
| Sortlar | ən zəngin tab | Rəng seçici + base edit (ad/məhsul kilidli) + user tam CRUD — YAXŞI NÜMUNƏDİR, digər tablar bundan geri qalır. |
| Əməliyyatlar | işlək | Material tələbi toggle + bağ-bağ norma inputu + switch. Sistem qeydi kilidi («Məhsul yığımı») düzgün. |
| Vahidlər | base + user | Switch yalnız user sətrində; base-lər üçün heç bir əməliyyat yox (boş xanalar). |
| Materiallar | base + user | Edit yalnız user qeydlərində; kataloq (reyestr) ↔ anbar (partiyalar) fərqi UI-da izah olunmur. |
| İşçi kateqoriyaları | işlək | Cins-qiymət (rate/rateF) var. Problemsizə yaxın. |
| Göllər | TAM STATİK | 4 demo sətir, add düyməsi gizli, heç bir CRUD. Ölü tab — qərar lazımdır. |
| Kateqoriyalar | base + user | Sistem kilidi (Əmək və s.) düzgün. Edit yalnız ad. |
| İstifadəçilər & Rollar | statik + pay switch | Rol matrisi görünüş səviyyəsi (R-21 backend) — sənədlidir, qalır. |
| Tənzimləmələr | işlək | 14.07-dən real konfiqdir — problem görünmür. |

## B. Kəsişən (cross-cutting) tapıntılar

**Tupoy-user şapkası (ən kritik):**
1. **Affordance xaosu:** eyni cədvəldə bəzi sətirlərdə qələm+zibil var, bəzilərində boş xana — İZAHSIZ. İstifadəçi «niyə bunu redaktə edə bilmirəm» sualına cavab tapmır.
2. **Sətir klik olunmur** — appın qalan hissəsində (kassa jurnalı, audit, məsrəf) sətir-klik detal açır; reyestrdə yox. Öyrənilmiş davranış pozulur.
3. Telefon nömrələri klik olunmur (tel:), boş sütunlar «—» ilə yer tutur.

**QA şapkası:**
4. Statik Balans (müştəri/təchizatçı) — canlı sistemlə zidd; ən pis sinif bug: «həqiqəti əks etdirməyən data».
5. Silmə təsdiqi İSTİFADƏ TƏSİRİNİ demir: müştərini silərkən onun N satışı/borcu olduğu göstərilmir.

**UI dizayner şapkası:**
6. Başlıqlar sort olunmur (Audit/Məsrəf cədvəlində var — pattern hazırdır).
7. Detal görünüşü yoxdur → hər tab «düz siyahı» hissi verir; sahibin «çox bəsit» qiyməti buradandır. Dərinlik = master-detail.

**Dev şapkası:**
8. Edit modalı sahələri minimal: müştəri = ad+telefon; Növ/kateqoriya yazıla bilmir → data modeli sütunlarla uyğunsuz.
9. Base seed qeydləri redaktə olunmur (sorts istisna) — override qatı pattern-i (userRegSortEdits) mövcuddur, təkrar istifadəyə hazırdır.
10. Silmə: user qeydinin hard-delete-i + auditə sahə-sahə surət (07-11 MDM qərarı) — iz qalır, bu düzgündür; çatışmayan yalnız istinad yoxlamasıdır.

## C. Web araşdırması — edit/delete standartları və əsaslandırma

1. **Sətir əməliyyatları:** 3-ə qədər tanınan ikon sətrin sağında (bax/redaktə/sil); artıq olsa kebab menyu. Bizdə 2 ikon var — düzgün istiqamət, amma yalnız user sətirlərində.
2. **Master-detail:** siyahıdan ayrılmadan detal paneli/drawer — kontekst (scroll, filtr) itmir; detalda əlaqəli qeydlər göstərilir (müştəri → satışları). Bu, «bəsitlik» probleminin kök həllidir.
3. **Soft delete / deaktiv:** maliyyəyə toxunan və istinad olunan master-data qeydləri silinmir — deaktiv edilir (bərpa oluna bilir); MDS/master-index sistemlərində «delete» əslində deaktivdir. Bizim switch+audit-surət modeli bu standarta uyğundur; boşluq — istinadlı qeyddə xəbərdarlıq yoxdur.
4. **Silmə təsdiqi təsiri deməlidir** («N qeyddə istifadə olunub») — təsadüfi silmə əsas risk sayılır.
5. **İnline edit** sadə tək-dəyər xanalar üçündür (bizdə norma inputu artıq belədir) — çoxsahəli qeydlər modal/drawer ilə.
6. Bulk seçim + pagination bizim həcmdə (onlarla qeyd) LAZIM DEYİL — süni mürəkkəblik olmasın.

## D. Plan — «Reyestr 2.0» (4 mərhələ, hər biri ayrıca sessiya-parçası)

**R1 — Dürüstlük (QA düzəlişləri):**
- Müştəri/Təchizatçı Balans sütunu canlı finLedger-dən (klik → Kassa & Balanslar filtri).
- User əlavələrində real «Növ»/«Kateqoriya» sahəsi (add/edit modalına düşür); «İstifadəçi əlavəsi» yazısı ayrıca kiçik nişana çevrilir.
- Göllər üçün sahib qərarı: ya real CRUD, ya tabı çıxarmaq.

**R2 — Detal görünüşü (master-detail; «dərinlik»):**
- Hər tabda sətir-klik → detal drawer: bütün sahələr + əlaqəli canlı qeydlər + əməliyyat düymələri (redaktə/deaktiv/sil) + son audit izləri.
- Əlaqələr: müştəri→satışlar+borc; təchizatçı→alışlar+borc; işçi→iş qeydləri+maaş; material→partiyalar/qalıq; sort→əkmələr+itki; kateqoriya/vahid/əməliyyat→istifadə sayı.

**R3 — Edit/Delete normallaşması:**
- Base qeydlərə override-edit (sorts pattern-i genişlənir: telefon, kateqoriya və s. userRegEdits qatına) — ad kilidli qalır.
- Edit modalı bütün sütun-sahələri daşıyır; rename izahı («tarixi qeydlər köhnə adla qalır») qalır.
- Silmə təsdiqində istifadə sayı: «Bu müştərinin 3 satışı var» + istinadlıda tövsiyə: deaktiv; sil düyməsi QALIR (sahib xətti), amma ikinci addımla.

**R4 — Konsistensiya & əl-çatanlıq:**
- Sort olunan başlıqlar (Audit pattern-i), tel: linklər, boş sütun təmizliyi, hər sətirdə eyni action yeri (base-də: bax + deaktiv), action-ların izah tooltipləri, mobil sıxlıq yoxlaması.
- Hər mərhələdən sonra: özün-yoxlama + Checklist + mobil rebuild günün sonunda batch.

## E. Sahibə suallar (təsdiqdən əvvəl)
1. **Göllər:** real reyestr edək (add/edit/sil), yoxsa tabı çıxaraq?
2. **Demo seed müştəri/təchizatçılar:** real istifadədə qalacaqlarmı? (Qalacaqsa override-edit; qalmayacaqsa «təmiz başlanğıc» ayrıca söhbətdir.)
3. **Müştəri/təchizatçı sahələri:** Növ + telefon + qeyd kifayətdir, yoxsa ünvan/VÖEN də lazımdır?
4. **Silmə istinadlı qeyddə:** xəbərdarlıq + icazə (təklifim), yoxsa sərt blok?
5. **Sıra:** R1→R4 ardıcıl, yoxsa əvvəl R2 (detal — ən görünən dəyişiklik)?
6. **«Hər reyestr bağ-bağ» prinsipi** (04.08 qeydi) bu paketə girsin, yoxsa ayrıca S-iş qalsın? (Təklifim: ayrıca — bu paket UI/UX-dur, o, data-model restrukturizasiyasıdır.)
