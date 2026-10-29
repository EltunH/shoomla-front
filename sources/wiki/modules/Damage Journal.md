---
type: module
updated: 2026-08-03
tags: [module, ziyan, d-23]
---
# Ziyan jurnalı (D-23) — Maliyyə 6-cı alt-tab

**Prinsip (sahib qərarı 22.07 + casualty-loss uçot praktikası, IRS Pub 225 analoqu):** ziyan MƏSRƏF DEYİL — maya hovuzuna və mənfəət hesabına GİRMİR; ayrıca uçotdur. Kassaya toxunmur.

## Mənbələr
1. **Ağac itkiləri — AVTO:** hər «İtki qeyd et» qeydi jurnalda görünür (sort — kvartal · cərgə · −N ağac · səbəb · kim). Sətir əməliyyatları:
   - **iqtisadi / təbii** tag (default: təbii) — `userLossMeta[lossId].cat`, dəyişmə auditə düşür;
   - **«₼ dəyər»** (opsional) — mini-modal, `userLossMeta[lossId].value`; boş saxlamaq dəyəri silir.
2. **Əl qeydləri** (`userZiyan[]`): «+ Yeni qeyd» → tarix* · kateqoriya (Məhsul / Material / Texnika / İnfrastruktur / Digər) · bağ + kvartal (ops) · təsvir* (≥3) · miqdar+vahid (ops) · dəyər ₼ (ops) · səbəb (ops). Silmə: təsdiq modalı, sahə-sahə surət auditdə qalır.
   - **MATERIAL kateqoriyası = REAL anbar əməliyyatı (sahib rəyi 03.08):** anbardan seçim (bağın «anbarda» partiyaları) → miqdar qalıq-kaplı → dəyər partiya qiymətindən AVTO (FIFO, əl override) → save: `matDeltas` FIFO azalma + `extraMatRows`-a «yararsız» sətri (loc «Ziyan — …») + audit «ANBAR: …». Pul hərəkəti YOX. Silmə stoku qaytarmır — modal xattirladır (düzəliş: Sayım). Digər kateqoriyalar yalnız jurnaldır (məhsul stok modeli — backend, Handoff §5).

## UI (03.08 redizayn)
4 stat kartı — SEÇİMƏ TABİ (ağac itkisi · bilinən dəyər · iqtisadi ziyan · qeyd sayı) → mavi dislaymer → FİLTR paneli (kateqoriya çipləri say ilə + axtarış + tarix aralığı + Təmizlə + CSV) → yararsız-ipucu (yalnız Hamısı/Material) → aylıq qruplu siyahı (tarix ↓). Sətir-klik → detal modalı (k/v + mənbə; ağac itkisindən kvartal/cərgəyə keçid). CSV: export drawer → «Ziyan jurnalı» (filtrə tabe). Bağ filtri (activeFarm) işləyir.

## Data / texniki
- `userZiyan` (K1 _AO), `userLossMeta` (K1 _O) — localStorage `agriUserData.v1`.
- Audit modulu: «Ziyan» (yaradıldı / silindi / kateqoriya).
- «Bilinən dəyər» = yalnız dəyəri yazılmış qeydlərin cəmi — ağac dəyəri avto hesablanmır (ting qiyməti yaşlı ağacı əks etdirmir; default-təklif sahib istəyinə açıqdır).

## Əlaqələr
- [[Plantings and Seasons]] — itki qeydi axını (D-11) və replant («yeri doldurulub» möhürü).
- [[Cost Price]] — maya hovuzu AYRIDIR; D-12 proqnoz bloku da orada.
