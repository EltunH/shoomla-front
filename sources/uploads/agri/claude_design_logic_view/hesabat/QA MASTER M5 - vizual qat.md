# QA MASTER — Mərhələ 5: dizayn + ÖLÇÜLMÜŞ vizual qat · 2026-08-16

> Ekran-ekran dizayn analizi (ilk 5 saniyə · iyerarxiya · düymə yeri · forma axını · dil · «toxunulmamalılar» · rədd edilən fikirlər) bu gün ayrıca sənəddə verilib: **`hesabat/QA Mərhələ 2 hesabatı - dizayn - 2026-08-16.md`** — qüvvədədir, təkrarlanmır. Aşağıda onun ÜSTÜNƏ ölçülmüş vizual qat gəlir (getComputedStyle + getBoundingClientRect, təxmin yox).

## 5.2. Ölçülmüş vizual cədvəl

| Ölçü | Dəyər | Meyar | Nəticə |
|---|---|---|---|
| Əsas mətn #0f172a / #f8fafc | **17.06:1** | ≥4.5 | keçdi (AAA) |
| Amber xəbərdarlıq #b45309 / #fffbeb | **4.84:1** | ≥4.5 | keçdi |
| İzah mətni #64748b / ağ | **4.76:1** | ≥4.5 | keçdi (sərhəddə) |
| Sub-mətn #94a3b8 / ağ | **2.56:1** | ≥4.5 | **keçmir** — [risk] |
| Sətir ikon düymələri (göz/×/qələm) | **26×26 px** | ≥32 (sıx cədvəl) / ≥44 (mobil) | **keçmir** — [risk] |
| Mobil input şrifti | **12.5px** | ≥16 (iOS zoom) | [nit] — `maximum-scale=1` ilə zoom qarşısı alınıb (S-3 16.07 qərarı), amma oxunaqlıq telefonda kiçikdir |
| JS-ERR (bütün 5 mərhələ) | **0** | 0 | keçdi |

## Tapıntılar (əsaslandırma ilə)

### risk · bütün ekranlar · sub-mətn #94a3b8 kontrastı 2.56:1
Tarix/izah/etiket qatının böyük hissəsi bu tondadır (11–12px ölçüdə). WCAG AA normal mətn üçün 4.5:1 tələb edir — 2.56 günəşli sahədə telefonla oxunmaz həddir.
**Əsaslandırma:** WCAG 1.4.3 (AA) + sahə reallığı (briqadir çöldə, parlaq işıq).
**Təklif:** sub-mətn tonunu `#94a3b8` → `#64748b` (4.76:1, sistemdə artıq mövcud ton — yeni palitra deyil) keçirmək; #94a3b8 yalnız dekorativ/ikincili detallarda qalsın. Nəyi əvəz edir: heç nə — mövcud tonun yayılması.

### risk · cədvəllər · sətir əməliyyat-ikonları 26×26
Göz/×/qələm 26px — mobil 44px minimumundan xeyli aşağı; qonşu ikonlar bitişikdir (səhv toxunuş → yanlış sətirdə ləğv modalı).
**Əsaslandırma:** Apple HIG 44pt · sahə reallığı (əlcəkli əl). Sətir-klik detal açır (yaxşı) — amma × ləğv-modalı yanlış açıla bilər.
**Təklif:** MOBİL görünüşdə ikon slotunu 40–44px-ə böyütmək (sticky sütun eni onsuz da sabitdir — mövcud slot ölçüsünün media-şərtlə dəyişməsi, yeni element yox). Masaüstündə 26px qala bilər (siçan dəqiqdir).

### nit · mobil · input şrifti 12.5px
Zoom-atlaması `maximum-scale=1` ilə həll edilib (sənədli S-3), amma 12.5px mobil formada oxunaqlıq üçün kiçikdir; Material/HIG forma inputu üçün ≥16px tövsiyə edir. Briqadir formaları telefonda doldurur (N2/Tamamla). Təklif: mobil rejimdə input font 14–16px (mövcud isMobile şərti var — tək qayda).

## 5.1 qeydi
Ekran-gəzinti bu run-da bütün 11 modul + 7 alt-tab üzərindən keçib (M1 icrasının özü); boş/dolu/xəta/uğur halları M1-M4-də sənədlənib. Dizayn təklifləri + «toxunulmamalılar» + Decisions-yoxlanışı: səhərki dizayn hesabatında (8 prioritet, hamısı mövcud-pattern köçürməsi).

## M5 yekunu
3 ölçülmüş tapıntı (2 risk + 1 nit) — hamısı mövcud dizayn-sistem tonları/şərtləri ilə həll oluna bilər, yeni UI elementi tələb etmir.
