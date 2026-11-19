---
type: concept
updated: 2026-10-11
tags: [concept, sezon, maya]
---
# Sezon modeli

Sezon = **maya dövrüdür**; [[Cost Price]] (₼/kq) sezon xərci ÷ sezon yığımı ilə hesablanır. **Dövr kilidi ilə qarışdırılmır:** kilid PUL dövrüdür (R-52/R-54), sezon MAYA dövrüdür ([[Decisions]] 21.09).

## 8 qərar (22.09, sahib təsdiqi)
1. Açar `(bağ, məhsul)` — kvartal səviyyəsi yox. Data: `userSeasons{'bağ|məhsul':[{start,end,status}]}`.
2. Sezon **əl ilə** bağlanır; yığımın bitməsi amber təklifdir, tətik deyil.
3. Yığımdan sonrakı işlər və satış bitəndən sonra bağlanır.
4. Bağlı sezona gec xərc səssiz keçmir: amber + seçim (yenidən aç / yeni sezona yaz).
5. Ortaq (hədəfsiz) xərc **hektar payı** ilə bölünür, çəki payı ilə yox.
6. Sort səviyyəsində maya qalır, sezon tarixi yox — yığım pəncərəsi əlavə olunur.
7. Bağlanan sezonun mayası snapshot-a kopyalanmır; bağlama qapıdır (yenidən açma: Sahib + səbəb + audit), bağlanma anındakı rəqəm audit sətrinə yazılır.
8. İş mərhələlərlə, hər mərhələdən sonra yoxlama qapısı.

## Əlavə qaydalar
- Xərc **fiziki əhatəyə** görə bölünür (22.09, «məcburi artıq sərf»).
- Yığımsız bağlanan sezonun payı (məxrəc 0) dövrün xərcidir → [[Damage Journal]].
- Əkmələr tabında sezon = zolaq + «İdarə et» (24.09).

## Tarixçə
22.09-da sezon zolağının ilk UI-ı sahib tərəfindən rədd edildi; 24.09 Əkmələr redizaynı ilə həll olundu. Agromanager-də sezon anlayışı yoxdur — bu bizim fərqləndiricimizdir.

Bağlantılar: [[Plantings and Seasons]] · [[Finance Model]] · [[Backend Handoff]] R-07
