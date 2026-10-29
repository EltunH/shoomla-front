# Backend vault analizi — Hissə 2b: Anbar · Maliyyə · Kassa (3.07 · 3.08 · 3.09) ↔ prototip

17.10.2026 · Kanon = prototip + bizim wiki. Məqsəd: backend spec-ində olan, prototipdə olmayan və götürülməyə dəyər qaydaları və açıq sualları tapmaq.

## 1. Prototipdə olmayan, backend spec-ində yazılmış funksiyalar

| # | Nə | Backend mənbəyi | Prototip | Tövsiyə |
|---|---|---|---|---|
| M1 | **Kassa sayımı (uzlaşdırma):** fiziki pul ↔ sistem qalığı; fərq varsa səbəb məcburidir; fərq avtomatik düzəliş hadisəsi olur (artıq = giriş, kəsir = çıxış), ayrıca kateqoriyada, mayaya girmir | 3.09 `cash_counts` (SRS, saxlanır) | yoxdur (yoxlandı). Mərhələ 3-də təklif kimi yazmışdım | **götür (v1).** Mühasibin ay sonu işinin yarımçıq qalan yeganə addımıdır |
| M2 | **Ümidsiz borcun silinməsi** (90+ gündən sonra nə edilir) | 3.08/3.09 ⏳ Q7 — siyasət yazılmayıb | yoxdur | sahibə sual: v1 yoxsa v2? |
| M3 | **Verəcəyin yaşı (aged payable)** — alacaqdakı 0–30 / 31–60 / 61–90 / 90+ qruplarının verəcəkdə də olması | 3.09 ⏳ №49 | yalnız alacaqda | sahibə sual |
| M4 | **«Bütün bağlar» cəmində bağlararası borcların netləşməsi.** Bir bağın digərinə borcu təşkilat səviyyəsində 0-dır; ikiqat sayılmamalıdır | 3.09 ⏳ №46 | ehtiyac yoxlanmalı [Ehtimal: Olacaq pul «Bütün bağlar»da şişə bilər] | **yoxla** — pul bütövlüyüdür |
| M5 | **Material son istifadə tarixi (FEFO)** — dərmanın müddəti bitəndə əvvəl o partiya sərf olunsun | 3.07 ⏳ #17 | yoxdur (yoxlandı) | v2 namizədi; dərmanlar üçün real ehtiyacdır |
| M6 | **Alış vahidi ≠ anbar vahidi** (məs. 20 L-lik kanistr alınır, anbar litrlə gedir) | 3.07 ⏳ #16 — backend tək vahidlə bağladı | tək vahid | v2; sahibə qeyd |
| M7 | **Yararsız materialın geri qaytarılması** (təmirdən sonra yenidən istifadə) | 3.07 ⏳ #19 | yoxdur | v2 |
| M8 | **Sifariş təklifi** — minimum qalıq siqnalından sonra «nə qədər almalı» | 3.07 ⏳ #18 | yalnız siqnal | v2 |
| M9 | **Trellis normaları:** məftil cərgə sayı 2→7 yaşa görə; kvartal kiçildiləndə artıq trellis materialının taleyi | 3.07 ⏳ #14 / #15 | yalnız F-4 nişanı | sahibə / aqronoma sual |

## 2. Prototipdə var, backend-in bilmədiyi və ya fərqli etdiyi (bizim wiki-də dəqiq yazılmalıdır)

- **Material silinməsi:** backend «qalığı varsa **və ya tingi canlı əkmədədirsə** → blok» edir (§22 a). Prototipdə ikinci şərt var? — yoxlanmalı.
- **Sayım bir addımdır**, köhnə «sistem qalığı» ilə göndərilən sayım rədd olunur (409). Prototip tək istifadəçilidir, problem yoxdur, amma wiki-də qayda kimi yazılmalıdır ki, backend saxlasın.
- **FIFO sırası:** backend alış tarixinə görə (`received_on`), prototip massiv sırasına görə [Ehtimal]. Köhnə tarixli «köhnə qeyd» alışı sonradan yazılanda iki sıra fərqli nəticə verir. Wiki-də «FIFO = alış tarixi» yazılmalıdır, prototip də buna uyğunlaşmalıdır. [Əminəm: backend 3.07 «~~prototip massiv sırası~~» yazıb]
- **Satış:** «Digər məhsul» sezon xülasəsinə düşmür (C11 ⏳) — prototipdə necədir, yoxlanmalı.
- **Alınmış məhsul (ticarət malı, IAS 2):** backend «açıq, hələ qurulmayıb» yazır. Prototipdə 24.09-dan var (lot «mənbə = alış»). Wiki-də tam yazılmalıdır.

## 3. İradlar

1. **FIFO sırası** kiçik görünür, amma maya rəqəmini dəyişir. Backend bunu düzgün həll edib; prototip massiv sırası ilə işləyirsə, bu, prototipdə gizli bug-dır. Növbəti test sessiyasında yoxlanmalıdır. [Ehtimal]
2. **Kassa sayımı** həm SRS-də, həm backend spec-ində var, amma prototipdə yoxdur. Bu, prototipin yeganə «qaçırılmış» ay sonu addımıdır. [Əminəm]

## 4. Sahibə suallar (sonda ümumi formaya)

- M1 kassa sayımı v1-ə girsin? (tövsiyə: bəli)
- M2 ümidsiz borcun silinməsi — v1 / v2?
- M3 verəcəyin yaşı — v1 / v2?
- M5 dərmanların son istifadə tarixi — v1 / v2?
- M6 alış vahidi ≠ anbar vahidi — v1 / v2?

## 5. Növbəti

Hissə 2c: 3.03 land · 3.04 tenure · 3.05 plantings · 3.10 registry · 3.12 machinery · 3.13 alerts · 3.16 cross-cutting.
