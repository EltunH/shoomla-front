# QA v2 · Mərhələ 2 · Dizayner — hissə 2b + YEKUN (16.10.2026)
Əlavə yoxlanan ekranlar: Materiallar & Anbar, Xəbərdarlıqlar, Reyestr, Tamamla pəncərəsi, Bağlar & Torpaq, Aqronomluq, Texnika. Skrinşotlar: `screenshots/m2/01–04-b.png`, `01–03-c.png`. Data yalnız oxundu, bərpa bayt-dəqiq (339 561).
Sahib qərarı (16.10): Maliyyədə gündəlik tablar — **Gəlir, Məsrəf, Kassa, Maya**; qalanları «Daha çox».
**Yoxlanmadı (səbəb — vaxt):** Göllər (2a-da və Mərhələ 1-də funksional baxılıb), Audit, Maliyyə Gəlir/Məsrəf/Maya içi, Yeni iş qeydi və Gəlir formaları. Mərhələ 3-də istifadəçi axını ilə keçiləcək.

## Tamamla pəncərəsi (briqadirin ən vacib forması)
Yaxşı işləyən: başlıqda sənəd № · iş · kvartal · briqada; «Bütün kvartal · 60 cərgə» bir kliklə doldurur; «Verildi / Veriləcək» seçimi iki böyük düymə.
Problemlər:
- **[risk] Xəta pəncərə açılan kimi qırmızı görünür** — istifadəçi heç nə yazmamış «Faktiki kəmiyyət yazılmadan iş tamamlanmaz».
  Əsaslandırma: NN/g «Inline validation: show errors after the user leaves the field, not before». Sahə — briqadir səhv etdiyini düşünür, halbuki hələ başlamayıb.
  Təklif: qırmızı mətn yalnız «İşi tamamla» basılandan və ya sahədən çıxandan sonra; əvvəl boz ipucu. Nəyi əvəz edir: indiki daimi qırmızı sətri.
- **[risk] Pəncərədə üfüqi sürüşmə zolağı var** (alt kənarda) — məzmun pəncərədən enlidir.
  Əsaslandırma: Checklist #201 (dar ekranda grid) — eyni sinif. Sahə — telefonda pəncərə yana sürüşür, düymələr qaçır.
  Təklif: içdəki iki sütunlu blokları `minmax(0,1fr)`; yeni element yox.
- **[nit] «İşi tamamla» düyməsi iki sətir** və passiv olanda boz — niyə passivdir, görünmür (səbəb aşağıdakı qırmızı sətirdədir).
  Təklif: yazı bir sətir; passiv vəziyyətdə düymənin altında qısa səbəb («Fakt yazın»). Əsaslandırma: NN/g «Disabled buttons: explain why».
- **[nit] «Səhər planı» etiketi iki sətrə bölünür** — etiket sütunu dardır. Təklif: etiket üstdə, dəyər altda (telefon nümunəsi).

## Xəbərdarlıqlar
Yaxşı işləyən: kateqoriya çipləri sayla («Maliyyə · 7»); hər siqnalda «Görüldü»; sətrə klik aid səhifəyə aparır.
Problemlər:
- **[risk] Ən üstdə «Norma-altı siqnalların dövrü» seçicisi** — bu yalnız bir siqnal növünə aiddir, amma bütün siyahının üstündə, 6 düymə ilə yer tutur.
  Əsaslandırma: NN/g «Proximity» (Gestalt) — filtr təsir etdiyi elementin yanında olmalıdır.
  Təklif: dövr seçicisi «Sahə» çipi seçiləndə və ya norma-altı siqnalın yanında görünsün. Nəyi əvəz edir: üst bloku.
- **[nit] «56 nəfər · 2 mənbə — ödəniş gecikib 98 gün»** — siqnal adı tərəf deyil, birləşmə adıdır (2a-da Kassada da). Sahə — sahib kimə borcludur, oxuya bilmir. Təklif: kateqoriya adları. **Sual** 2a-dan qüvvədə.

## Reyestr
Yaxşı işləyən: cədvəl indi sağa sürüşür (B7); telefon linkdir; axtarış.
Problemlər:
- **[risk] 13 tab 3 sətirdə** — ekranın yarısını tutur, cədvəl aşağı düşür.
  Əsaslandırma: NN/g «Tabs — too many tabs reduce scannability»; Agromanager-də kataloqlar qruplaşdırılır (Tərəflər · Məhsul · İş · Sistem) — ekran həlli kimi nümunə.
  Təklif: 4 qrup başlığı altında tablar (Tərəflər: Müştəri, Təchizatçı · İşçilər: İşçilər, Günəmuzd · Kataloq: Məhsul, Sort, Əməliyyat, Vahid, Material, İtki, Maliyyə kat. · Sistem: Giriş & Rollar, Tənzimləmələr). Nəyi əvəz edir: düz tab sətrini.
- **[nit] Müştəri adı 3 sətrə bölünür** («Bakı / Marketləri / ASC») — ad sütunu dardır, ÜNVAN/VÖEN/QEYD boşdur («—»). Təklif: boş sütunları telefonda gizlət, ad sütunu enli.

## Materiallar & Anbar
Yaxşı işləyən: kateqoriya kartları (İnventar · Gübrə-dərman · Ting · Texnika · Aqreqat) rəngli sol xətt və ikonla aydındır.
Problemlər:
- **[nit] Əsas düymə «Anbar elementi əlavə et» iki sətir** və «element» anbar dili deyil. Təklif: «+ Alış» (anbara giriş əslində alışdır). Əsaslandırma: NN/g «Speak the users' language».
- **[sual] İnventar 2 514 250 ₼** — Mərhələ 1 sual 12-dəki test qalığıdır (201 152 parsinka); sahib «toxunma» dedi — rəqəm belə qalır.

## Bağlar & Torpaq
Yaxşı işləyən: KPI-lar; kvartal sətrində sort rəng zolağı; mülkiyyət/icarə nişanı.
Problemlər:
- **[nit] Alt başlıq jarqondur:** «Çox-bağ → torpaq drill-down → blok mənfəəti» (ingilis sözü, sxem dili). Təklif: «Bağlar, kvartallar və onların sahəsi». Əsaslandırma: NN/g «Match between system and real world».
- **[risk] Eyni sahə iki ekranda fərqli:** Bağlar «21.3 ha», Əkmələr «21,2 ha» (həm format, həm rəqəm). Ehtimal: biri ümumi kvartal sahəsi, digəri əkili sahədir — amma ad eynidir («Sahə»). Təklif: Əkmələrdə «Əkili sahə». Əsaslandırma: ardıcıllıq. **Sual:** fərq qəsdəndirsə ad dəqiqləşdirilsin.
- **[nit] «Terminologiya: Kvartal / Seksiya» düymələri əsas ekranda** — nadir dəyişən tənzimləmədir. Təklif: Reyestr → Tənzimləmələr-ə. Nəyi əvəz edir: başlıq altındakı sətir.

## Aqronomluq
Yaxşı işləyən: tövsiyə kartı — prioritet nişanı, «Gecikib 5 gün» amber zolaq, iki hərəkət düyməsi.
Problemlər:
- **[nit] Səhifə başlığı digər ekranlardan fərqlidir** (böyük «Aqronomluq» başlığı yox, kiçik «Aqronom tövsiyələri»); «1 gecikmiş» nişanı mətnin üstünə düşür; «AQ-006» iki sətrə bölünür.
  Təklif: digər ekranlar kimi böyük başlıq + alt başlıq; AQ-№ `nowrap`. Əsaslandırma: ardıcıllıq (NN/g «Consistency»).

## Texnika
- **[nit] Səhifə başlığı yoxdur** — ekran birbaşa tablarla başlayır; tab yazıları («Özügedən · 2») iki sətir. Təklif: «Texnika» başlığı; tab yazısı bir sətir.

---

# MƏRHƏLƏ 2 — YEKUN

## Ən təsirli 10 dəyişiklik
1. **Telefonda Sahə işləri jurnalı — kart siyahısı**, «Tamamla» kartın altında (briqadirin əsas axını).
2. **Tamamla:** xəta yalnız cəhddən sonra; üfüqi sürüşmə aradan qalxsın.
3. **İdarə paneli:** pul kartları yuxarı, siqnal çipləri altda.
4. **Maliyyə tabları:** Gəlir · Məsrəf · Kassa · Maya görünür, qalanı «Daha çox» (sahib təsdiqi).
5. **Reyestr:** 13 tab → 4 qrup.
6. **Başlıq:** ad/rol avatar menyusuna; bağ adı bir sətir; telefonda zəng və avatar görünsün.
7. **Rəqəm formatı vahid** (vergül onluq) + eyni göstərici eyni adla (Sahə 21.3 ↔ 21,2).
8. **Xəbərdarlıqlar:** norma-altı dövr seçicisi öz siqnalının yanına.
9. **Briqada adları** («56 nəfər · 2 mənbə») → kateqoriya adı (Kassa, Xəbərdarlıqlar).
10. **Düymə yazıları sığsın** + «Anbar elementi əlavə et» → «+ Alış».

## Ardıcıllıq problemləri
Onluq ayırıcı · səhifə başlığı (Aqronomluq, Texnika fərqli/yox) · düymə yazısının bölünməsi · eyni rəqəmin fərqli adları · jarqon alt başlıqlar.

## Toxunulmamalı
3 pul kartı (məzmun və rəng) · «Tamamla» yaşıl sətir düyməsi · gözləyən qeydin sarı fonu · «gecikib N gün» nişanı · Anbar kateqoriya kartları · Aqronom tövsiyə kartı · Xəbərdarlıq çipləri sayla · «Bütün kvartal · N cərgə» düyməsi.

## Rədd etdiyim öz fikirlərim
- Xəbərdarlıqları İdarə panelinə köçürmək — rədd: panel ağırlaşar; çiplər onsuz da keçid verir.
- Reyestri ayrı-ayrı səhifələrə bölmək — rədd: yeni naviqasiya elementi olardı; qruplaşdırma kifayətdir.
- Tamamla-nı addım-addım sehrbaza çevirmək — rədd: MVP sadəliyi; briqadir bir ekranda görmək istəyir, yalnız xəta vaxtı düzəlir.
- Meyvə ikonları — Decisions-da rədd olunub.

## Sual (sahib)
1. Bağlar «21.3 ha» ↔ Əkmələr «21,2 ha» — fərq «ümumi ↔ əkili sahə»dirsə, Əkmələrdə ad «Əkili sahə» olsunmu?
2. Briqada adı «56 nəfər · 2 mənbə» — kateqoriya adı ilə əvəz edək?
3. Hansı dəyişiklikləri tətbiq edim? (siyahıdan seç — hər biri ayrıca klik turu ilə)

Layihə tamamlanmış sayılmır — Göllər və Aqronom «tam forma» meyarları razılaşdırılmayıb.
