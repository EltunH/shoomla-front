# aqronom-suvarma — Agromanager çıxarışı N9 · 2026-09-25

Bu qovluqda «Agromanager çıxarış tapşırığı №7 — Aqronom (məsləhətçi) axını · Suvarma və su mənbələri» tapşırığının tam nəticəsi var.

**Nömrə N9-dur:** N7 (sezon modeli, 22.09) və N8 (maliyyə, 24.09) artıq mövcuddur. Test prefiksi `AZ-N9-`.

**İki raund:**
- **1-ci raund** — tapşırığın 13 sualı.
- **2-ci raund** — sahibin göstərişi ilə («heçnə cavabsız qalmasın») açıq qalanların bağlanması. Ən vacibi: PHI testi real PHI datası ilə (Belçika preparatı, 42 gün) təkrarlandı.

## Nə haradadır

| Fayl / qovluq | Nədir |
|---|---|
| `Agromanager çıxarış N9 - Aqronom və suvarma - nəticələr.md` | **Əsas hesabat.** Yekun cədvəl (13 sual), hər sual üçün canlı test + Agromanager sənədləri, agri üçün nəticə (Göllər qəbul meyarları qaralaması daxil), açıq qalanlar, əvvəlki hesabatlara düzəlişlər, təmizlik, ekran indeksi |
| `ekranlar/` | 29 ekran şəkli |
| `subut/N9-C10-behandelingen-rapport-2026-sutunlar.txt` | Müalicə hesabatının (Excel) hərfi məzmunu: su sütunu yoxdur |
| `subut/N9-C8-sablon-irrigatie-registratie.txt` | GlobalG.A.P. suvarma qeydiyyatı formasının (Fruitconsult) mətni |
| `xam/canli-qeydler.md` | Canlı sessiyanın xam qeydləri (ingiliscə): URL-lər, Hollandca sahə adları |
| `xam/web-agromanager-docs.md` | Agromanager-in help-center, mağaza, video və mətbuat araşdırması (ingiliscə, hər tapıntıda URL) |
| `xam/task_plan.md` | İş planı (hər iki raund) |
| `xam/spraybook-ayarlar-surəti-round2.json` | Tenant ayarlarının 2-ci raunddan əvvəlki surəti (ayar dəyişmədi) |

## Ekranların adlandırılması

`N9-<sual>-<nömrə>-…` — məsələn, `N9-B6-10-…` Sual 6-ya (PHI → yığım) aiddir. `A` = məsləhətçi, `B` = PHI, `C` = suvarma, `D` = hava.

## Ən vacib 6 nəticə

1. **Tövsiyə obyekti yoxdur.** `Adviseur` rolu var (becərmə + GPS), amma «tövsiyə» yalnız müalicənin səbəb etiketidir (`Aanleiding: Advies`).
2. **Plan icraya çevriləndə plan silinir.** Faktı plandan fərqli yazdım (25 → 20/ha); plana istinad da, fərq də heç yerdə qalmadı.
3. **PHI hesablanır, amma yığımı dayandırmır.** DELAN (PHI 42 gün) ilə müalicədən 19 gün sonra yazılan yığım xəbərdarlıqsız saxlandı və aktivləşdirildi. EMOD icmalı yığımı (20/07) EMOD-un (13/08) yanında işarəsiz göstərir. Pozuntu yalnız əl ilə işə salınan yoxlamada çıxır: «Veiligheidstermijn incorrect».
4. **Suvarma və göl/su mənbəyi uçotu yoxdur.** Su yalnız GlobalG.A.P. «Waterbeheer» siyahısında (12 bənd) və kağız formadadır (həftəlik: yağış, suvarma, fertiqasiya, cəmi L/ha). Bu, agri-nin Göllər bölməsi üçün hazır qəbul meyarları qaralamasıdır (hesabatın §16 bölməsi).
5. **Becərmədə «suvarma var/yox» sahələri məcburidir, amma heç nəyə təsir etmir** — yoxlama meyarlarında, hesabatlarda və sənədlərdə yoxdur.
6. **Hava gündə bir dəfə, saat 12:00 vəziyyəti ilə yazılır** (AWS; tenant-da qoşulmayıb, API boş qaytarır). Risk modeli yoxdur.

## Əvvəlki hesabatlara düzəliş

- N5 və N7-də «müalicə tam silinir» yazılmışdı — **səhvdir.** Silinmiş müalicələr `Edit/{id}` ilə açılır (soft-delete).
- N6-dan açıq qalan «yoxlama nəticəsinin formatı» indi çıxarılıb (hesabatın §8 bölməsi).

## Açıq qalanlar (2)

Hər ikisi icazə qatı tərəfindən rədd edildi və sahibin qərarını gözləyir:
1. `Adviseur` rolu ilə canlı giriş. Test istifadəçisi yaratmaq SSO hesabı açır və e-poçt göndərir.
2. «Planning: Controleren» + «teelt manager» təsdiq axını. Tenant ayarını dəyişmək lazımdır; ayar dəyişməyib.

Ayrıca: N8-dən qalan faktura `Voltooien` / `Verzenden` sualı da hələ cavabsızdır.

## Test datası və qalıq

Hər şey `AZ-N9-` prefiksi ilə yaradılıb və silinib.

- **Silinə bilməyən:**
  - anbar yeri `AZ-N9-BE-locatie` — UI-da silmə yolu yoxdur;
  - onun yaratdığı «België» sətri preparat ölkələri siyahısında.
- **Soft-delete qalığı** (siyahılarda görünmür, yalnız birbaşa ID ilə açılır): müalicələr `Edit/5, 6, 7` · yığımlar və kodları · becərmə 4 · süjet 3 · hesabat blob-u `Download/21`.

Tam siyahı hesabatın §20 bölməsindədir.
