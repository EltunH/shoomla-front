---
type: module
updated: 2026-09-24
tags: [module, planting]
---
# Plantings & Seasons (Əkmələr & Mövsümlər)

> **2026-09-24 — REDİZAYN (sahib təsdiqi):** Əkmələr tabı kvartal-mərkəzlidir: KPI 3 (Sahə · Ağac · Bu sezon yığım «mayaya girən + cavan ayrıca») → sezon zolağı (məhsul · tarix · N/M sort bitdi · «İdarə et» = Sezonlar 3a) → Kvartallar (məhsul başlıqları; sortlar · sahə · ağac · status məhsuldar/cavan·il · yığım; əkməsiz kvartalda «+ Əkmə») → detal: masaüstündə sağ panel, telefonda tam ekran + «‹ Kvartallar»; bölmələr Sortlar (Redaktə · İtki yaz · Sil) · Cərgə xəritəsi · Tarixçə. Yığım bütün yerlərdə `_kvHarv` (Sezonlar ilə eyni). State: `ekKvSel`, `ekTab`, `ekSzOpen`. → [[log]] 24.09·15.

> **2026-07-21/22 — S4: cərgədə çoxsortluluq (D-01 v2) + ağac itkisi v3–v8 (D-11):**
> - **Çoxsort hər yerdə:** dolu cərgəyə FƏRQLİ sort əl «ağac/cərgə» sayı ilə ƏLAVƏ yazılır (tozlayıcı 1:16 /
>   sınaq — interplanting praktikası), seksiyalı kvartalda da bütöv-cərgə açıqdır (sahib: «məcbur etmə»);
>   dolu cərgə seçilən kimi AMBER tutum paneli («Golden — 100 ağac · tutum ~100 · boş yer ~0») + SARI tpr
>   xanası «ağac sayını yazın!»; aşım amber xəbərdarlıq (bloksuz — aralara əkilir); tutum konteksti CANLI
>   sayladir (çıxarılmış cərgədə «0 ağac (70 əkilib, −70 çıxarılıb) · boş yer ~70»). Eyni sort → «onsuz da bu
>   cərgədədir → köhnə qeydi redaktə edin»; eyni-sort REPLANT hələ bağlı — bir-klik axını S5-də (sahib: «100%
>   edərik»). Bütöv-cərgə ≥2 sort → törəmə rowSorts[n] (saxlanmır); tək-sort cərgəyə törəmə yazılmır.
> - **Ağac itkisi (D-11):** səbəb kataloqu AÇIQ — 5 standart + «+ Başqa səbəb…» (persist, `userLossReasons`);
>   modal kontekst çipləri (KVARTAL / CƏRGƏLƏR / SORT / HAZIRDA); «Cərgə №si» TƏK («61») və ARALIQ («60-68»)
>   qəbul edir — valid olanda mavi info (canlı say + «başdan bölünür» izahı), say limiti seçilən cərgələrin
>   CANLI sayına düşür; kənar cərgə → qırmızı blok (say xətasından ayrı); qeyd row/rowA–rowB ilə saxlanır,
>   audit diff «cərgə 60–68»; cərgə xəritəsi/detalı/seksiya çipləri canlı azalır, cərgə detalında İTKİ
>   TARİXÇƏSİ → [[Orchards and Land]]. İtki = ZİYAN əlaqəsi D-23 ilə S5-də (sahib xatırlatması).

> **2026-07-10 — block-record səliqəsi (sahib «qarışıq» rəyi + FMS praktikası araşdırması):** genişlənmiş
> detal qridi block-record sırasına düzdülü (Sort · Kvartal · Əkim tarixi · Yaş · Ağac sayı · Sahə ·
> Cərgələr); cərgə-bölgü izahı qısaldıldı. **«Məhsuldar ömür (il)» artıq FORMA SAHƏSİDİR** (opsional):
> boş = məhsul standartı (`ekmeLifeDef`) və bar bunu açıq yazır («8 / 25 il · standart Alma»); dolu =
> qeyddə `lifespanYears` + `lifespanCustom` möhürü, editdə doldurulur. Köhnə qeydlər toxunulmaz. Checklist #48.

Perennial plantings, each expandable to its yearly **season** timeline (yield per year, status).
Since 2026-07-02 this module owns **data-entry phase 2: cərgə/sort fill-in** — the "Yeni əkmə" form
actually creates records (before, it was a dead-end demo form on the legacy tree model; its save was a no-op).

## Əkmə record
`{ id, kvartalId, sort, product, seksIdx (null = whole row), rowRanges:[[a,b]…], plantYear, plantDate,
treeAge, lifespanYears, seasons[], createdBy }` — one sort's rows in one quarter (many-to-many).
User records live in `localStorage` (`agriUserData.v1` → `userEkmeler`); a user record with a demo id
**overrides** the demo record (editing demo = copy-on-write), deleted demo records are tombstoned
(`deletedEkmeler`). Entries appear in [[Orchards and Land]] instantly (strips, row detail, sort lists).

## "Yeni əkmə" form — rebuilt 2026-07-02
- **Two modes:** **Mövcud əkinin qeydi** (retrospective, default — orchard already planted; NO warehouse
  movement) vs **Yeni əkin** (ting stock checked and deducted from anbar). The old form wrongly blocked
  retrospective entry on ting stock. → [[Materials and Stock]]
- **Location:** Bağ → Kvartal (fruit-grouped labels from the live kvartal model, user-created quarters
  included) → optional **seksiya scope** ("Hara əkilib": bütün cərgə boyu / one seksiya).
- **Rows = multi-interval:** repeatable from–to lines (1–9, 11–19; pollinator rows 10, 20, 30…), each with an
  optional **ağac/cərgə** count (green field): empty = geometric auto (len ÷ tree gap, shown as the
  placeholder), filled = the owner's real count, which **overrides** geometry everywhere (lists, stock,
  land view); estimates alone carry "≈".
- **Conflict guard, two kinds:** same-seksiya (or whole-over-whole) overlap **blocks** (red banner);
  a seksiya-scoped entry over an existing **whole-row** record does NOT block — on save the old record is
  **auto-split (carve-out)**: the chosen seksiya goes to the new sort, remaining seksiyalar stay with the
  old sort as scoped records (blue info banner; every step logged to Audit). Manual counts don't transfer
  on split — geometry default returns for the fragments.
- **Clip warning:** with seksiya scope, short rows that don't reach that seksiya are excluded (amber note).
- **Product + Sort** free (multi-fruit bağ); curated sort list per product + **"Digər sort…"** free text
  (new sorts get a deterministic palette color).
- **Geometry read-only from the kvartal record** (row length / row spacing / tree spacing); trees ≈
  Σ per-row, clip-aware; area from geometry. Live calc: selected rows, trees, ha (+ ting stock in new mode).
- **Əkim tarixi** (date → plantYear); **ağac yaşı (alınarkən)** is a free number input (0 = qələmə /
  toxmacar) — old orchards buy tings of any age, a 0–3 select was an artificial cap.
- Save expands the quarter + planting, stamps the **creator** from the profile and writes an
  [[Audit Log]] row (module "Əkmələr") on create / edit / delete.

## Edit / delete
Every planting row has **pencil / trash** buttons. Edit re-opens the same drawer prefilled; seasons and
creator survive. Delete asks confirmation and warns how many season records go with it. User-touched rows
show a **"SİZİN QEYD"** badge; records with no seasons show an empty-state note ("Mövsüm tarixçəsi hələ yoxdur").

## Seksiya-scoped plantings → rowSorts
A seksiya-scoped əkmə does NOT paint whole rows. The kvartal getter **derives** `rowSorts` (seksiya-indexed
splits) from such records at read time — delete the əkmə and the split disappears; no stored duplicate.
→ [[Land Hierarchy]]

See also: [[Cost Price]] (per-sort maya) · [[Decisions]].
