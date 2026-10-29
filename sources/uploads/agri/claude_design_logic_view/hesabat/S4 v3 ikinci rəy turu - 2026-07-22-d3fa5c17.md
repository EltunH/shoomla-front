# S4 v3 — sahib 2-ci rəy turu icrası — 2026-07-22 (axşam)

**Nəticə:** hər iki tapıntı düzəldildi. Test: **14 scripted assert PASS · ERR 0 · storage bayt-dəqiq 728 463 (yazı yox)**. MOBİL ×2 (1 106 924 bayt) + iphone bundle. Sessiyada 2 öz-bug tutulub düzəldildi.

## ① «Cərgə 3-də 1 ağac çıxardım — hələ də 2 göstərir»
**Diaqnoz [Əminəm]:** kvartal başlığındakı cəm (6 001) itkini çıxırdı, amma cərgə-səviyyə displeylər (xəritə metası «× 2 ağac», detal «Ağac sayı 2», «Fuji ×2» çipi) əkilən sayı göstərirdi — itki cərgəyə düşmürdü.
**Fix:** cərgə-hədəfli itkilər indi cərgə səviyyəsində də çıxılır:
- Xəritə metası: «300 m · × 101 ağac · −1 itki» (100 Golden + 2 Fuji − 1)
- Cərgə detalı «Ağac sayı»: 101; SORT BÖLGÜSÜ: «Fuji ×1», Golden toxunulmaz ×100
- Qeyd: cərgəsiz yazılan itki (köhnə qeydlər) xəritəyə düşə bilməz — hansı cərgədən çıxdığı məlum deyil; əkmə/kvartal cəmində hər halda çıxılır.

## ② «Cərgə 60-da 1120 yoxdur; 60–68 Fujilərini çıxarmaq üçün bir-bir yazmalıyam?»
İki ayrı problem idi:
- **Limit səhv səviyyədə:** «HAZIRDA 1120» bütün əkmənin cəmidir (cərgə 60–75); say limiti cərgə seçiminə düşmürdü. İndi cərgə yazılanda limit seçilən cərgələrin CANLI sayıdır, xəta mətni də kontekstləşir: «Seçilən cərgə(lər)də hazırda ~630 ağac var…».
- **Aralıq dəstəyi yox idi:** İndi Cərgə №si xanasına **«61» də, «60-68» də** yazmaq olar. Valid aralıqda mavi info çıxır: «Cərgə 60–68: hazırda ~630 ağac. Say cərgələrə BAŞDAN bölünür (60 → 68) — hamısını çıxarmaq üçün 630 yazın.» Yəni: bir-bir yazmağa ehtiyac yoxdur — aralıq + ümumi say kifayətdir; istəsən cərgə-cərgə də yaza bilərsən.
- Bölgü qaydası şəffafdır: say cərgələrə başdan, hər cərgəyə əkilən qədər paylanır (test: 150 @ 60–62 → 70/70/10). Qeyd rowA–rowB ilə saxlanır, audit «cərgə 60–68». Təkrar itkidə əvvəlkilər düşülür (630−150=480 asserti keçdi), HAZIRDA da azalır (1120→970).

## Sessiyada tutulan öz-buglar (etiraf)
1. `lossRangeInfo` sətrində 1 əskik mötərizə → bütün logic sinifi eval ola bilmədi (ağ səhifə). Balans-skaner skripti ilə tapıldı. **Yeni qayda:** hər logic redaktəsindən sonra sintaks-çek — rebuild skriptinə daxil edildi.
2. `lossPlantedOf` funksiyası `lossKv`-yə elanından əvvəl toxunurdu (TDZ) → valid aralıq yazılan anda modal ağ səhifəyə düşürdü. `lossKv` yuxarı daşındı.

## Test xülasəsi
renderVals valid-aralıqla crash-sız · xəritə ×101/−1 · detal 101 · Fuji ×1 · Golden ×100 · aralıq info + BAŞDAN qaydası · qty=700 → aralıq-limitli xəta + save sönük · qty=630 → aktiv · kənar aralıq (59-68) → qırmızı format-hint · bölgü 70/70/10 · prior düşülməsi 480 · HAZIRDA 970 · storage bayt-dəqiq. («FAIL c61» — assert regexinin breadcrumb tutması, yalançı.)
