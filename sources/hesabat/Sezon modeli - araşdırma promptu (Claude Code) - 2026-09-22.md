# Sezon modeli — araşdırma tapşırığı (Claude Code üçün prompt)

> **İstifadə:** aşağıdaki «PROMPT BAŞLAYIR» ilə «PROMPT BİTİR» arasındakı mətni bütöv şəkildə Claude Code-a verin.
> Hesabat gələndə mənə ötürün — 10 qərarı onun üzərində bağlayacağıq.

---

## PROMPT BAŞLAYIR

Sən aqro-ERP sahəsində araşdırma aparan analitiksən. Mənim üçün **hesabat** yazacaqsan — kod yazmayacaqsan, heç bir fayl dəyişməyəcəksən.

### Kontekst

Azərbaycanda bağ/üzümlük idarəetmə sistemi (FMS) qururuq. Sistem meyvə bağlarının torpaq → əkmə → sahə işləri → maliyyə → **maya dəyəri** zəncirini aparır.

**Maya dəyərinin hazırkı düsturu:**
```
maya (₼/kq) = sezon xərcləri ÷ yığım çəkisi
```
Sort-hədəfli xərc öz sortuna yazılır, ortaq xərclər yığım çəkisi payı ilə sortlar arasında bölünür.

**Sezonun hazırkı modeli (dəyişdirmək istədiyimiz):**
- Sezon **yalnız BAĞ səviyyəsində** saxlanır: `{bağ_id: başlanğıc_tarixi}`.
- **Yalnız başlanğıc var, son YOXDUR** — üst sərhəd həmişə «bu gün».
- Keçmiş sezon arxivi yoxdur: başlanğıcı irəli çəksən köhnə sezonun mayası ekrandan itir.
- Sezon dəyişikliyi audit jurnalına düşmür.

**Problem (bağ sahibinin öz sözü):** «hər meyvənin, sortun öz sezon başlanğıcı və sonu olmalıdır. Almanın ümumi sezonunu da yazmaq olsun, sortlarını da istəsə ayrıca. Tam yığılandan sonra sezon sonlanmalı ki, yeni xərclər yeni sezona yazılsın.» Alma ilə şaftalının sezonları üst-üstə düşmür — tək bağ-sərhədi mayanı əyir.

### İki mənbədən araşdır

**A) Agromanager (Belçika mənşəli aqro-ERP) — girişimiz var.** Sistemə daxil ol, aşağıdaki sualların hər biri üçün **real ekranlara bax**. Hər tapıntıda **ekranın/menyunun adını** yaz (məs. «Beheer → Percelen → Oogstjaar»), mümkünsə sahə adlarını orijinal dildə (NL/EN) və tərcüməsini ver. Ekran şəkli çəkə bilsən — çək.

**B) Web — real praktika + SƏBƏB.** Sadəcə «kim nə edir» deyil, **niyə belə edir** maraqlandırır. Mənbə tipləri:
- Aqro-ERP sənədləri: Microsoft Dynamics 365 Business Central (agriculture/crop-year), Agrivi, Conservis, Granular, FarmERP, Trimble Ag, Croptracker, AgriWebb.
- Mühasibat standartları: IAS 41 (biological assets / bearer plants), IAS 2 (inventory cost), FASB ASC 905 (Agriculture) — **xüsusən «crop year» / «growing period» anlayışı və xərc toplanmasının hansı dövrə bağlandığı**.
- Kənd təsərrüfatı uçot metodikaları: USDA ERS cost-of-production reports, EU FADN metodologiyası, universitet extension sənədləri (Cornell, UC Davis, Penn State) — çoxillik bitkilərdə (perennial / orchard) xərc ilinin necə kəsildiyi.
- Praktik məqalələr: «crop year vs fiscal year», «orchard cost accounting», «post-harvest cost allocation», «multi-crop cost allocation».

**QADAĞA:** uydurma yoxdur. Ekran adı və ya URL yazılmayan tapıntı hesabata düşmür. «Belə olmalıdır» yazma — «onlarda belədir, mənbə budur» yaz. Tapmadığın şeyi «TAPILMADI» kimi qeyd et — bu da qiymətli cavabdır.

### 10 sual — hər biri üçün Agromanager + web

**1. Sezon hansı səviyyədə saxlanır?**
- Agromanagerdə: sezon/məhsul ili (oogstjaar / campagne / season) hansı obyektə bağlıdır — təsərrüfata, parsel/sahəyə, bitkiyə (crop), yoxsa sorta (variety)? Bir təsərrüfatda paralel iki fərqli məhsul ili ola bilirmi?
- Webdə: ERP-lərdə «crop year» sahənin (field), yoxsa məhsulun (crop) atributudur? Çoxmeyvəli bağda sənaye necə həll edir?

**2. Sezon SONU necə qoyulur?**
- Agromanagerdə: sezonu bağlayan düymə/status var? Əl ilədir, avtomatikdir, yoxsa tarix cütü əvvəlcədən yazılır? Bağlanandan sonra sistem nə deyir?
- Webdə: «season close» / «crop year close» axını — əl ilə təsdiq, yoxsa son yığımdan avto? Hansı yanaşma niyə seçilir?

**3. Bağlı sezona sonra gələn xərc nə olur?**
- Agromanagerdə: bağlı dövrə/sezona xərc yazmağa cəhd etsən nə baş verir — bloklanır, xəbərdarlıq verir, yoxsa səssizcə yeni sezona düşür?
- Webdə: mühasibat prinsipi — bağlı dövrə post etmək (period lock) vs sezon (crop-year) sərhədi. **Bu ikisi eyni şeydirmi, yoxsa müstəqil iki oxdur?** Bizim fərziyyə: kilid PUL dövrüdür, sezon MAYA dövrüdür — təsdiq et və ya təkzib et.

**4. Retro xərc (tarixi bağlı sezona düşən) hansı sezona yazılır?**
- Agromanagerdə: keçmiş tarixlə xərc yazanda hansı sezona düşür — sənədin tarixinə, yoxsa aktiv sezona görə?
- Webdə: «backdated transaction» + closed period praktikası; köhnə maya rəqəminin retro dəyişməsi qəbul olunurmu?

**5. Paralel sezonlarda ORTAQ xərc necə bölünür?**
- Agromanagerdə: heç bir bitkiyə/parselə bağlanmayan ümumi təsərrüfat xərci (icarə, mühafizə, inzibati) bölünürmü? Hansı açarla — sahə (ha), çəki, gün, yoxsa əl ilə?
- Webdə: «overhead allocation» çoxməhsullu təsərrüfatda — hektar payı, çəki payı, gəlir payı, yoxsa gün-payı (pro-rata)? Hansı hansı halda tövsiyə olunur və NİYƏ?

**6. Bağlanan sezonun mayası dondurulur, yoxsa canlı qalır?**
- Agromanagerdə: keçmiş sezonun maya/nəticə rəqəmi sonradan yeni qeyd yazılanda dəyişirmi? Hesabat «snapshot»dırmı?
- Webdə: standing cost / frozen standard vs live recalculation. Sənaye niyə dondurur (audit izi?), dondurmayanlar niyə dondurmur?

**7. Keçmiş sezonlara baxış/arxiv necə təqdim olunur?**
- Agromanagerdə: sezon seçici var? Sezon-sezon müqayisə ekranı var? Necə görünür?
- Webdə: crop-year comparison hesabatları MVP-də olurmu, yoxsa sonra əlavə olunan şeydir?

**8. Miqrasiya praktikası.**
- Agromanagerdə: sistemə keçid edən təsərrüfat köhnə dövrü necə qeyd edir — «başlanğıc qalıq» sezonu kimi, yoxsa sıfırdan?
- Webdə: ERP-yə keçiddə yarımçıq crop-year necə açılır?

**9. Sort (variety) səviyyəli sezon real praktikada VARMI?**
- Agromanagerdə: sort/variety səviyyəsində tarix sahəsi var, yoxsa sort yalnız yığım qeydinin atributudur?
- Webdə: variety-level season tracking mövcuddurmu? Kim edir, niyə edir, niyə etməyənlər etmir? **Bu sualda «yoxdur» cavabı da vacibdir** — o zaman sort-səviyyəni v2-yə atacağıq.

**10. Yığım faktı ↔ satış uyğunsuzluğu.**
Bizdə real problem: sahib 6 220 kq satmış, tamamlanmış yığım faktı isə ~105 kq. Maya məxrəci buna görə balacadır (27,1 ₼/kq — həqiqətdən qat-qat yuxarı).
- Agromanagerdə: satış qeydi yığım/lot qeydinə **məcburi** bağlanırmı? Yığımı olmayan məhsulu satmağa icazə verirmi? Nə deyir?
- Webdə: FMS-lərdə harvest→sale bağlantısı sərtdir, yoxsa yumşaq (xəbərdarlıq)? İzlənəbilirlik (traceability) tələbləri (GlobalG.A.P.) bunu məcburi edirmi?

### Hesabat formatı (məcburi)

Hər 10 sual üçün ayrı blok:

```
## Sual N — [başlıq]

**Agromanager:** [tapıntı]
Ekran: [menyu yolu / ekran adı]  ·  Sahə adları: [orijinal → tərcümə]
Status: TAPILDI / QİSMƏN / TAPILMADI

**Web:** [tapıntı]
Mənbələr: [URL-lər]
SƏBƏB (niyə belədir): [izah]

**Tövsiyə:** [bizim app üçün konkret variant]
**Əminlik:** yüksək / orta / aşağı
```

Sonda **2 bölmə**:

**Yekun cədvəl** — 10 sual × tövsiyə × əminlik, bir baxışda.

**«Fikrimi dəyişdirən tapıntılar»** — araşdırma zamanı gözlənilmədən çıxan və layihə sahibinin xəbəri olmalı olan şeylər (məs. «onlarda sezon ümumiyyətlə yoxdur, dövr kilidi ilə həll olunub», ya «hamı ha-payı ilə bölür, çəki payı yanlış nəticə verir»). Bu bölmə ən dəyərlisidir — burada nəzakət etmə, tapdığını yaz.

## PROMPT BİTİR

---

## Hansı tapıntı hansı qərarımı dəyişir (məndən — Claude Code-a verməyin, sizin üçündür)

Araşdırma dekorasiya olmasın deyə, hazırkı tövsiyələrimi və onları ləğv edəcək sübutu açıq yazıram:

| Sualım | Hazırkı tövsiyəm | Məni dəyişdirəcək tapıntı |
|---|---|---|
| 1. Açar səviyyəsi | (bağ, məhsul) + opsional sort | ERP-lərin çoxu sezonu PARSEL/sahəyə bağlayırsa — bizdə də kvartal səviyyəsi lazım olacaq |
| 2. Sezon sonu | əl + amber təklif | avto-bağlamanın sənaye standartı olduğu və şikayət doğurmadığı sübut olunsa |
| 3. Bağlı sezona xərc | avto yeni sezona | «period lock» və «crop year» real sistemlərdə EYNİ mexanizmdirsə — ayrı ox qurmaq səhv olar |
| 5. Ortaq xərc bölgüsü | açıq sezonlar · çəki payı | çəki payının çoxməhsullu halda sistematik əyilmə verdiyi göstərilsə (ha-payı üstündürsə) |
| 6. Köhnə maya | dondurulsun | dondurmanın praktikada «rəqəm düzəlmir» şikayətinə gətirdiyi göstərilsə |
| 9. Sort-səviyyə sezon | v1-də yalnız yığım pəncərəsi | heç kimin sort səviyyəsində sezon saxlamadığı çıxsa — bunu sahibə açıq deyib v2-yə atmağı təklif edəcəyəm |
| 10. Yığım↔satış | retro yığım qeydləri (kod dəyişmir) | traceability tələbinin məcburi bağlantı istədiyi çıxsa — o zaman kod işi olur |

**Bir xəbərdarlıq [Ehtimal]:** Agromanager Belçika şəraiti üçün qurulub — orada məhsul ili subsidiya/deklarasiya təqvimi ilə bağlıdır (dövlət kampaniya ili). Azərbaycanda belə bir xarici təqvim məcburiyyəti yoxdur, ona görə onların modeli bizə **birbaşa** düşməyə bilər. Hesabatda «bu, dövlət tələbinə görədir, yoxsa uçot məntiqinə görə?» ayrımı olsun — Claude Code-a bunu sual 1 və 3-də xüsusi soruşdum.
