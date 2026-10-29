---
type: module
updated: 2026-07-07
tags: [module, machinery]
---
# Texnika (Machinery)

**2026-07-07-də MVP-yə əlavə olundu** (əvvəlki «MVP-dən sonra» qərarını sahib dəyişdi — [[Backlog]] A7,
[[Decisions]] 2026-07-07 bloku). Nav: «Texnika» (Operator görmür — nav süzgəci). Mənbə araşdırması:
fleet-maintenance sistemləri — baxım təqvimlə yox, MOTOR-SAATLA planlaşdırılır (yağ ~250 h); kartda
saat-başına əməliyyat xərci.

## Model
- `userMachines[]`: id, ad*, növ (Traktor/Çiləyici/Kultivator/Yük maşını/Su nasosu/Digər), model?,
  **farm (aktiv bağa stamplanır — kassa=bağ ilə simmetrik)**, alış ili, alış qiyməti*, faydalı ömür (il, default 10),
  `baseHours` (yaradılanda cari sayğac), `nextServiceH` (növbəti baxım hədəfi, saat).
- `userMachineService[]`: mid, tarix*, sayğac (atH), nə edildi* (≥3 hərf), who/when — baxım JURNALI;
  saxlananda maşının `nextServiceH`-i yenilənir. Audit «baxım» sətri.
- İş qeydi: `machineId?` (səhər seçilir, istəyə bağlı — yalnız öz bağının texnikası);
  Tamamlamada `machineHours?` (bu işdə neçə saat) → **sayğac = baseHours + Σ machineHours** (tamamlanmış, ləğvsiz).
- Məsrəf qeydi: `machineId?` — xərc texnikaya bağlanır; kartda **Yanacaq** (kateqoriyada «yanacaq»),
  **Təmir/baxım** («təmir»/«baxım»/«ehtiyat»), **Digər** cəmləri + **əməliyyat xərci/saat** = cəm ÷ istifadə saatı.

## Kart
Ad · növ · bağ · böyük sayğac (m/saat) · alış (il · qiymət · ömür) · **amortizasiya** (düz xətt: illik =
alış ÷ ömür; yığılmış; qalıq dəyər) — MƏLUMAT xarakterlidir, maya hovuzuna GİRMİR (R-07) · yanacaq/təmir/digər ·
xərc/saat · «BAXIM VAXTIDIR» amber banneri (sayğac ≥ nextServiceH) · son baxım sətri · «Baxım yaz» +
«Xərc yaz» (Məsrəf drawer-i texnika prefill ilə açılır).

## Qərarlar
- Baxımın pulu baxım modalından YAZILMIR — pul yalnız Məsrəfdən keçir (tək pul qapısı prinsipi).
- Texnika silinəndə bağlı jurnallar QALIR (kağız-dəftər) — yalnız kart itir.
- Yanacaq sərfi (litr) ayrıca izlənmir — MVP: xərc məbləği kifayətdir; litr/saat backend fazasına.
- Login statı 12 → 13 modul.
