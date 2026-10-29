# Tənzimləmələr redizaynı — plan — 2026-08-05

Sahib: «çox bərbad gündədir, hər şey qarışıb — professional düzəlt; subkateqoriyaya bölünməlidirmi araşdır». **Kod dəyişməyib — plan təsdiq gözləyir.**

## A. İndiki vəziyyət (audit)
Tək yastı cədvəl (Parametr | Dəyər | İzah), 11 parametr QARIŞIQ sırada: torpaq defaultları + aqro hədlər + maaş qrafiki + terminologiya bir-birinin içində. İzahlar uzun, texniki-jarqonlu («cfgNormPct», tarix-qeydli). Bölmə başlığı yox, vizual iyerarxiya yox. Norma-altı dövr seçicisi ümumiyyətlə başqa tabdadır (Xəbərdarlıqlar). Cfg dəyişiklikləri AUDİTƏ DÜŞMÜR (boşluq).

## B. Araşdırma — real praktika
1. **Qruplaşdırma məcburidir:** parametrlər kateqoriyalara bölünür, istifadəçi skan edərək tapır (Shopify/Spotify/Netflix section-title patterni).
2. **Üst səviyyə 4-5 kateqoriyadan çox olmasın**; alt-SƏHİFƏLƏR yalnız çox parametr olanda (bizdə 11 — səhifə içi bölmə başlıqları kifayətdir, dərin iyerarxiya əks-praktikadır).
3. **Sadə dil, jarqonsuz etiketlər**; təsvir qısa.
4. **Axtarış** çox parametrli səhifədə tapılmanı kəskin yaxşılaşdırır (bizdə hələ tezdir — böyüyəndə).
5. **Default-lar + geri qayıtma:** yaxşı səhifə cari dəyərin defaultdan fərqləndiyini göstərir və qaytarmağa imkan verir.
6. Dəyişikliklərə aydın saxlanma feedback-i (bizim dirty-✓ patterni düzgündür — qalır).

## C. Plan — «Tənzimləmələr 2.0»

**T1 — 4 bölmə (subkateqoriya = səhifə içi bölmə kartları):**
1. **Bağ & Torpaq defaultları** — Kvartal başlanğıc nöqtəsi · Cərgə arası məsafə · Səviyyə adları (Kvartal/Parsel, Seksiya/Blok)
2. **Aqro nəzarət hədləri** — Doza kənarlaşması (±%) · Norma kənarlaşması (%) · İntensivlik hədləri (İntensiv / Super-intensiv)
3. **Əmək & Ödəniş** — İşçi ödəniş dövrü · Ödəniş günü
4. **Xəbərdarlıq hədləri** — İcarə bitmə xəbərdarlığı (gün) · Norma-altı dövr pəncərəsi (Xəbərdarlıqlar tabındakı seçicinin GÜZGÜSÜ — eyni state, iki yerdən idarə)

**T2 — Layout:** solda yapışqan bölmə-nav (4 keçid, klik → həmin karta scroll), sağda bölmə kartları. Hər parametr sətri: **ad (sadə dildə)** + 1 cümləlik təsvir + kontrol + kiçik «default: X» hinti.

**T3 — Default-idarəsi:** dəyər defaultdan fərqlidirsə sətirdə «defolta qaytar» linki; qaytarma da auditə düşür.

**T4 — Audit boşluğu bağlanır:** hər tənzimləmə dəyişikliyi auditə yazılır («Tənzimləmələr» modulu: köhnə → yeni dəyər).

**T5 — İzah dili:** bütün izahlar 1 cümləyə enir, jarqon çıxır; texniki detal (kod adları, tarixlər) yalnız wiki-də qalır.

**Qəsdən EDİLMƏYƏN:** ayrıca alt-səhifələr (11 parametrə artıqdır) · axtarış xanası (parametr sayı artanda əlavə olunar) · yeni parametr uydurmaq (yalnız mövcudlar səliqələnir).

## D. Sahibə suallar
1. 4 bölmə bölgüsü razı? (dəyişmək istədiyin ad/yerləşmə?)
2. Norma-altı dövr seçicisi bura güzgülənsin, yoxsa yalnız Xəbərdarlıqlarda qalsın?
3. «Defolta qaytar» + «default: X» hinti — əlavə edilsin? (təklifim: bəli)
4. Cfg dəyişiklikləri auditə yazılsın? (təklifim: bəli — indi iz yoxdur)
5. Başqa parametr əlavə etmək istədiyin var, yoxsa yalnız mövcudlar səliqələnsin?
