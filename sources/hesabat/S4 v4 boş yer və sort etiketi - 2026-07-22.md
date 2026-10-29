# S4 v4 — «boş yer ~0» yalanı + «cari sort» etiketi — 2026-07-22 (gecə)

**Nəticə:** hər iki tapıntı düzəldildi. 9 assert PASS · ERR 0 · storage bayt-dəqiq. MOBİL ×2 (1 109 358) + iphone bundle.

## ① «60–63 Fujiləri çıxardım, yeni əkmə deyir yer yoxdur»
**Diaqnoz [Əminəm]:** cərgə xəritəsi v3-də canlı saya keçmişdi, amma «Yeni əkmə» drawer-inin tutum paneli (`_existOfRow`) hələ ƏKİLƏN sayı götürürdü — itkiləri çıxmırdı. Ona görə «Fuji — 70 ağac · boş yer ~0» yalanı.
**Fix:** drawer də cərgə-hədəfli itkiləri görür (xəritə ilə eyni bölgü qaydası):
- Amber panel: «Cərgə 60–63: Fuji — **0 ağac (70 əkilib, −70 çıxarılıb)** · tutum ~70 · **boş yer ~70**»
- Golden + say 70 → yaşıl ƏLAVƏ, tutum xəbərdarlığı YOX (0+70=70)
- Say 80 → «mövcud 0 + yeni 80 = 80 — tutum ~70-dən artıq» (canlı hesabla)

## ② «Fuji sözünün qalması doğrudurmu?» — web araşdırması
Cavab: **yarı-doğru idi — tarix qalmalıdır, amma «cari sort» kimi yox.** Real praktikada çıxarılmış sahənin keçmiş əkin tarixi qeyd olunur və replant qərarlarında istifadə olunur; «cari status» isə boşdur:
- WSU Tree Fruit: yeni əkin üçün «previous crop history» bilinməlidir və köhnə meyvə sahələrində replant xəstəliyi ciddi risk faktorudur — yəni «əvvəl burada Fuji olub» məlumatı silinməməlidir.
- Almond Doctor: çıxarma/yenidənəkmə qərarları məhz keçmiş qeydlərə (production records, tree stand) əsaslanır.

**İcra (tarix qalır, cari yox):**
- Canlı sayı 0 olan cərgə siyahıda: **«boş · əvvəl Fuji»** (boz, italic, sönük nöqtə) — «hansı sortdur» yox, «nə olub» deyir.
- Kvartal «Sortlar» başlığı və sort-filtr çipləri yalnız **canlı** sortları göstərir (Fuji 64–75-də qaldığı üçün hələ görünür; tam çıxarılsa düşəcək).
- Əkmə qeydi (×0 ilə) və audit jurnalı tarixi saxlayır — traceability üçün.

## Bilinçli məhdudiyyət (tənqid açıq)
Eyni sortla TƏKRAR əkin (replant) hələ bağlıdır — səbəb texniki: cərgə törəməsi sortu açar kimi işlədir, köhnə əkmənin itkisi yeni əkmənin sayına düşərdi (yanlış «0» göstərərdi). Mesaj indi bunu deyir + yol göstərir. **Bir-klik replant axını Backloga yazıldı — S5-də D-23 ilə birgə dizayn ediləcək.** Fərqli sortla əkin tam işləyir.

## Əlavə (gecə 2) — seksiya çipləri (v5)
Sahib tapıntısı: cərgə detalının SEKSİYA BÖLGÜSÜ kartları hələ «Fuji ×35 / ×35» göstərirdi (SORT BÖLGÜSÜ ×0 düz idi). Fix: cərgə-hədəfli itki seksiya çiplərindən də düşür (1-ci seksiyadan başlayaraq, sort-uyğun) → indi «Fuji ×0 / ×0», info «≈0 ağac». 4 assert PASS — mutasiyasız (sahibin öz real itki qeydləri ilə oxu-testi), storage toxunulmaz.

## Sahib təsdiqləri (22.07)
- **Replant:** «100% edərik — dolu vurub çıxarıla bilər, qırılıb yenidən eyni sort əkilir» → Backlog maddə 8-ə sahib təsdiqi ilə yazıldı, S5-də D-23 ilə birgə.
- **İtki = ziyan:** Backlog «NÖVBƏTİ» sətrində 22.07-dən yazılıdır: D-23 dizaynında itki qeydləri ziyan jurnalında görünməli/seçilə bilməli — qərar birgə veriləcək.
