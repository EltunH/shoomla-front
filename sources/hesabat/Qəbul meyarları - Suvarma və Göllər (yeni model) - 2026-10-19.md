# Qəbul meyarları: Suvarma və Göllər (yeni model)
**Tarix:** 19.10.2026 · **Status:** sahibin təsdiqini gözləyir. Bu sənəd 02.10 qaralamasının **B bölməsini (B1–B11) əvəz edir**.
**Əsas:** sahib qərarları (19.10):
- çıxan suyu ölçmək mümkün deyil (təzyiq, boru, damcı fərqləri) → ölçü vahidi **saatdır**;
- suvarma ayrıca bölmədir;
- suvarma klapan açmaqla edilir, əmək haqqı yoxdur;
- fertiqasiya Sahə işlərində qalır, saat məcburidir.

Kod: [[log]] 19.10·38–43.

## Köhnə B bəndləri — nə oldu
| Köhnə | Yeni vəziyyət | Səbəb |
|---|---|---|
| B1 Göl kartı | **Qalır, sadələşdi** (nasos və xəbərdarlıq həddi çıxdı) | m³ hesablanmır |
| B2 Səviyyə ölçüsü | **Çıxdı** (data saxlanır, gizlidir) | sahib: ölçülmür, mənası yoxdur |
| B3 Doldurma | **Çıxdı** (gizli) | m³ balansı yoxdur |
| B4 Suvarma m³ (saat × nasos) | **Saata çevrildi** | çıxan su ölçülmür |
| B5 Qalıq / itki | **Çıxdı** | B2–B4-dən asılı idi |
| B6 Kvartal üzrə su | **Saatla** (Bağlar & Torpaq → kvartal) | — |
| B7 Kim yazır | **Qalır** (4 rol, telefon) | — |
| B8 Aşağı səviyyə xəbərdarlığı | **Çıxdı** → yerinə suvarma günü xəbərdarlığı | — |
| B9 Su haqqı mayaya | **v2** (yalnız ödəniş olsa) | hələ ödəniş yoxdur [Ehtimal] |
| B10 Gölün xərcləri | **v2** | — |
| B11 GlobalGAP su qatı | **Şərti** (cavab B6-dan asılıdır) | — |

## S-v1. Məcburi meyarlar (8)
1. **Ayrı bölmə.** Menyuda «Suvarma & Göllər» bölməsi var, içində 3 tab: Qrafik · Jurnal · Göllər. Sahə işlərində «Suvarma» iş növü yoxdur.
2. **Suvarma qrafiki.** Sahələr: kvartal · N gündən bir · neçə saat · başlama tarixi · bitmə tarixi (istəyə bağlı) · qeyd. Formada ilk suvarma günləri əvvəlcədən göstərilir.
3. **Suvarma günü xəbərdarlığı.** Həmin gün sətirdə və Xəbərdarlıqlarda «Bu gün suvarma günüdür» görünür. Suvarma yazılanda xəbərdarlıq itir. Yazılmasa, növbəti günlərdə «Gecikib» görünür.
4. **Sonlandırma.** Bunun üçün səbəb məcburidir və audit yazılır. Sonra xəbərdarlıq çıxmır. Qrafiki başqası yaradıbsa, ona 7 gün ərzində bildiriş görünür. Bitmə tarixi keçəndə qrafik özü dayanır.
5. **Suvarma yazmaq.** «Suvarıldı» düyməsi və ya Jurnal → «Suvarma yaz». Sahələr: tarix (gələcək tarix olmaz) · saat* · göl (istəyə bağlı) · məsul* · qeyd. Həmin günə artıq yazılıbsa, amber xəbərdarlıq çıxır (blok yoxdur).
6. **Fertiqasiya.** Sahə işlərində yazılır, Tamamlamada saat məcburidir. Suvarma bölməsi onu özü sayır: qrafikdə «suvarılıb», Jurnalda və göl saatlarında görünür.
7. **Jurnal.** Bütün suvarmalar bir siyahıdadır: tarix · kvartal · göl · saat · məsul. İl cəmi göstərilir (iş sayı + saat), siyahı 30-luq hissələrlə açılır.
8. **Göl kartı.** Ad · status · bağ · həcm (məlumat üçün) · mənbə · suvardığı kvartallar · **bu il suvarma saatı**. Silmə və arxiv yalnız Sahibdədir.

## S-v1. Şərti
- 9. **GlobalGAP su qatı:** icazə və su analizi. Yalnız GlobalGAP və ya ixrac planı varsa. *[Cavab lazım: B6]*

## S — v2
Klapan üzrə qrafik (Backlog №6) · su haqqının mayaya düşməsi · gölün xərcləri · sensor və sayğac · suvarma qeydinin ləğvi (hələ yoxdur — bax: «Zəif nöqtələr»).

## S — yekun yoxlama (bölmə «tam» sayılır, əgər)
Klik turu başdan sona keçilir:
1. Qrafik yaradılır: hər 2 gündən bir, 2 saat.
2. Həmin gün xəbərdarlıq görünür.
3. «Suvarıldı» basılır → xəbərdarlıq itir, Jurnalda sətir yaranır, göl saatı artır.
4. Ertəsi gün suvarma yazılmır → «Gecikib» görünür.
5. Fertiqasiya saatla tamamlanır → qrafik «suvarılıb» olur.
6. Qrafik səbəb ilə sonlandırılır → xəbərdarlıq yoxdur, audit yazılıb.
7. Hamısı telefonda (≤480px) yoxlanılır.

## Zəif nöqtələr
- **[Əminəm]** Suvarma qeydinin hələ **ləğvi yoxdur.** Səhv yazılan saat düzəldilə bilmir. Təklif: v1-ə səbəbli ləğv əlavə edək (digər qeydlərdəki kimi).
- **[Ehtimal]** Bir kvartalı bir neçə klapan suvarırsa, «kvartal suvarılıb» nişanı yalnız birinin açıldığını göstərə bilər (v2: klapan modeli).
- Göldən çıxan su ölçülmədiyi üçün «göl nə qədər çatar» sualına sistem cavab vermir. Bu, bilərəkdən qəbul edilmiş məhdudiyyətdir.
