---
type: prototype
updated: 2026-11-06
tags: [prototype, plantings, losses, logic-map]
---
# Plantings: replant, loss void, planting delete - prototype logic map

The exact logic of three Əkmələr dialogs in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-10-26, repo copy 2026-10-29, byte-identical to the 03.11 export): replant «{sort} — yenidən əkin» (`replAsk`),
loss void «İtki qeydi ləğv edilsin?» (`lossDelAsk`), planting delete «Əkməni sil?» (`ekmeDeleteAsk`). Owner rule
[[Working Rules]] «Prototype logic map». Audit rows PL-24, PL-25, PL-30, PL-31.

Covered: markup P:712-726, P:1143-1144, P:6638-6670, P:6696-6711, P:6926-6946; logic P:10750-10760, P:13553-13565,
P:13654-13715, P:13890-13903, P:7400-7411, P:16911, P:16922, P:16926. Line fix: `task_plan.md` M1 cited the replant at
P:6552-6585 (that is the material transfer and loss modal); the replant modal is P:6638-6670. Audit PL-31
(P:6647-6652) and PL-30 (P:6927-6946, P:13553-13565) are right.

Rest of Əkmələr: markup P:905-1193 is covered by the complete inventories `docs/inventory/plantings-*.md` and
[[Season Dialogs Logic]], [[Planting Drawer Logic]]; a script check of every P:line cited by audit PL-01..PL-45
against those files found only PL-31 uncovered (now here).

## 0. Shared modal behaviour

| item | P:line | rule |
|---|---|---|
| overlay | P:6640, P:6698, P:6928 | fixed inset 0, `rgba(15,23,42,.44)`, centred, padding 20; z 71 replant, 72 void, 60 delete; no click handler: a click outside does nothing; Escape does nothing (the only Escape handler is P:10970, another control) |
| card | P:6641, P:6699, P:6929 | `.agri-modal-card`, white, radius 16, inline `max-width:430px`, padding 22, `agriFade .18s` |
| card at ≥ 960px | P:56-59 | padding `0 34px`, 26px white top / bottom border; a card with ≥ 5 direct children widens to `min(880px,92vw)`: live the replant form, the void and the blocked delete render 880 wide; the blocked replant (four children, 430 × 323, re-measured 2026-11-07) and the plain delete 430 |
| card below 960px | P:38-40 | 16px white top / bottom border, first and last child sticky (header / buttons) |
| write gate | P:7572-7585 | every write goes through `persistUser`: a non-Sahib role whose permission on the current view is 1 («Baxır») gets toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and an audit «rədd edildi»; a write without its own toast text shows «Yadda saxlanıldı» |
| `thou(n)` | P:8847 | rounded, thousands with a space: 4400 → «4 400» |
| `dateAz(iso)` | P:7974 | «2026-07-22» → «22 İyul 2026»; not 3 parts → unchanged |

## 1. Entry points

| control | P:line | show condition | effect |
|---|---|---|---|
| «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər» block | P:716-726, P:10750-10760 | Bağlar & Torpaq › kvartal › row detail, when a loss of a planting of this kvartal covers the row (`row`, or `rowA..rowB`); losses without a row are not listed; a move with a source row is listed and gets both buttons (gate A3-PR V G-3, live 2026-11-07) | label 10.5px / 700 #94a3b8, suffix #cbd5e1 / 500 |
| loss line | P:721, P:10756 | | 11.5px #b91c1c `tnum`: «−{thou(qty)} {sort}[ — cərgə {a}–{b} üzrə bölünüb] · {reason} · {dateAz(date)}[ · {who}][ → yeri doldurulub[ ({dateAz(filledDate)})]]» |
| «Yenidən əkin» | P:722, P:10757 | `!L.filledBy` (no role check) | border #bbf7d0, bg #f0fdf4, radius 7, padding 3px 10px, 11px / 700 #15803d, sprout icon 12; title «Bu itkinin yerinə eyni sortla yenidən əkin — köhnə qeyd tarixçədə qalır»; opens §2 with `replForm = {qty: String(min(L.qty, f)), date: today}` where f = Σ over rows a..b of max(0, capN − max(0, rowTrees − lostOnRow)) from the row list (P:10759) |
| trash icon | P:723, P:10757-10758 | `!L.filledBy` | border #fecaca, white, radius 7, padding 3px 8px, icon 12 #dc2626; title «Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır»; opens §3 with `lossDelAsk = {id, txt: «−{qty} {sort} · {reason or —} · {dateAz(date)}»}` |
| «Sil» | P:1144, P:8989 | Əkmələr › kvartal panel › expanded planting row (no role check) | min-height 40, border #fecaca, white, radius 9, 12px / 700 #dc2626, trash icon 13; `ekmeDeleteAsk = planting id` (§4) |

## 2. Replant «{sort} — yenidən əkin» (markup P:6638-6670, logic P:13665-13715, values P:16911)

State: `replAsk {lossId}` (default null, P:6968), `replForm {qty, date}` (default null). Shown while the loss, its
planting and kvartal exist (`replAskOpen`).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| icon | P:6643 | 38 × 38, radius 10, #dcfce7, sprout 18 #16a34a | |
| title | P:6644, P:13697 | 16px / 700 | «Fuji — yenidən əkin» |
| info | P:6646, P:13698 | 12px #64748b, line 1.55, margin-bottom 14 | «{product} bağı · {kvartal label} · cərgə {a[–b]} · çıxarılan: {thou(qty)} ağac ({reason or —}, {dateAz(loss date)})» |
| blocked note | P:6647-6649 | when `replBlocked`; #fffbeb, border #fde68a, radius 10, padding 10px 12px, info icon 14 #b45309; text 12px #92400e line 1.55 | «Bu cərgələrdə boş yer qalmayıb — yer artıq başqa əkmə ilə dolub (məsələn, fərqli sortla). Təkrar əkin mümkün deyil. İtkini «yeri doldurulub» kimi işarələyin — tarixçə qalır, düymə itir.» |
| form | P:6650-6662 | only when not blocked; grid `1fr 1fr`, gap 12 | |
| «Əkilən ağac sayı» | P:6652 | label 12px / 600 #334155; `type=number min=1`, border #e2e8f0, radius 9, padding 10px 12px, 14px | `replForm.qty`; under it 10.5px #94a3b8 «maksimum {thou(replMax)} ağac[ (boş yer)]» (suffix when free < loss qty) |
| «Əkin tarixi *» | P:6653 | star #dc2626; `type=date` (`agri-dinp`), padding 9px 12px | `replForm.date`, default today |
| qty error | P:6655-6657, P:16911 | 11.5px / 600 #dc2626 | when `replQtyBad`: «Maksimum {thou(replMax)} ağac — itki qeydi qədər.» or, when free < loss qty, «… — cərgələrdə bu qədər boş yer var (qalanı başqa əkmə ilə dolub).» |
| date error | P:6658-6660 | same | when date > today: «Əkin tarixi gələcəkdə ola bilməz.» |
| note | P:6661 | 11.5px #94a3b8 line 1.5 | «İtki qeydi tarixçədə qalır — üstünə «yeri doldurulub» yazılır. Yeni əkmə ayrıca qeyd kimi Əkmələr siyahısına düşür (yaş: 1 — ting); cərgə canlı sayı və xəritə avtomatik yenilənir.» |
| «İmtina» | P:6664 | outline #e2e8f0, radius 9, padding 10px 18px, 14px / 600 #334155 | `replAsk = replForm = null`; the next open resets the defaults |
| «Yeri doldurulub — işarələ» | P:6665 | only blocked; #b45309 white, radius 9, padding 10px 18px, 14px / 600 | `replMarkFilled` |
| «Əkildi qeyd et» | P:6666, P:13715 | only not blocked; ok #16a34a white, else #cbd5e1 white `cursor:not-allowed` (the computed cursor stays `pointer`: the style string ends with `cursor:pointer`, which wins) | `replSave`; does nothing unless ok |

Derived (P:13667-13688):
- rows `a = loss.rowA ?? loss.row`, `b = loss.rowB ?? a`; `replRowsStr` «a» or «a–b», «—» without a row.
- `replQtyN = Math.round(nn(qty))`: «1.5» → 2 (ok), «» / «0» / «-1» → not ok, no message.
- `replFreeN` (P:13677-13683): for rows a..b, planted = Σ over all plantings of the kvartal covering the row (range
  override `rr[2]`, else the seksiya share, else `rowTreesOfN`), lost = all losses of the kvartal allocated per row
  (`lossRowAllocOf`, P:7400-7411: losses sorted by date then id, each spread from row a onward up to the trees left,
  the rest on row b); free += max(0, cap − max(0, planted − lost)).
- `replMax = min(loss qty, replFreeN)`; `replBlocked` = free ≤ 0; `replQtyBad` = not blocked ∧ qty > max;
  `replDateBad` = date > today (string compare; an empty date is not bad but blocks ok).
- ok = loss ∧ planting ∧ kvartal ∧ row known ∧ not blocked ∧ qty > 0 ∧ not qtyBad ∧ date set ∧ not dateBad.

`replSave` (P:13699-13714): the qty is spread over rows a..b from row a, each row taking min(rest, max(1, the
planting's trees on that row)), the rest on the last row (one row → all on it); equal neighbours merge into one
range `[from, to, tpr]`. New planting `{id 'ue'+now, kvartalId, sort, product, seksIdx, rowRanges, plantYear,
plantDate dateAz, plantDateIso, treeAge 1, lifespanYears ekmeLifeDef[product] or 25, seasons [], createdBy,
replantOf: loss id}`; the loss gets `filledBy: new id, filledDate: date`. Audit «Əkmələr · yenidən əkin (replant)»
«{sort} ({product} bağı · {label}): cərgə {rows} → +{qty} ağac (yaş 1) · itki qeydinə «yeri doldurulub» möhürü
({dateAz(loss date)}, {reason})»; toast «Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi»; closes.

`replMarkFilled` (P:13689-13693): loss gets `filledBy 'manual', filledDate today`; audit «yeri doldurulub (işarə)»
«{sort} itkisi ({qty} ağac, cərgə {rows}) — yer başqa əkmə ilə dolub»; toast «Yadda saxlanıldı»; closes.

## 3. Loss void «İtki qeydi ləğv edilsin?» (markup P:6696-6711, logic P:13654-13664)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title | P:6700 | 16px / 700, no icon | «İtki qeydi ləğv edilsin?» |
| loss | P:6701 | `tnum` 12.5px / 600 #b91c1c | `lossDelAsk.txt` «−40 Konfrans · Quruma · 2 May 2026» |
| text | P:6702 | 12px #64748b line 1.55 | «Yanlış yazılmış qeydlər üçündür: cərgənin canlı sayı geri qayıdır, Ziyan jurnalındakı sətir də silinir. Ləğv səbəbi ilə audit jurnalına düşür — iz itmir. Düzgün say lazımdırsa, sonra yeni itki qeydi yazın.» |
| «Səbəb *» | P:6703-6704 | label 12px / 600 #334155, star #dc2626; text input, border #fecaca, radius 9, padding 10px 12px, min-height 44, 13px | placeholder «məs. say səhv yazılıb — 15 yox, 5»; state `lossDelReason` (default ''), reset on cancel and save |
| «İmtina» | P:6706 | outline | `lossDelAsk = null, lossDelReason = ''` |
| «Ləğv et» | P:6707 | always #dc2626 white pointer (never greyed) | `lossDelDo` |

`lossDelDo` (P:13659-13664): trimmed reason < 5 → error toast «Ləğv səbəbini yazın (ən azı 5 simvol).», stays open
(«   abcd   » fails); loss gone → just closes. Else removes the loss and its `userLossMeta` entry (so the Ziyan row,
built from losses, goes too), audit «itki ləğv edildi» «{txt} → — · səbəb: {reason trimmed} (canlı say geri qayıtdı)»,
toast «Yadda saxlanıldı», closes. No role check of its own (only the §0 write gate). A filled loss cannot be voided
(no button).

## 4. Planting delete «Əkməni sil?» (markup P:6926-6946, logic P:13553-13565, P:13890-13903)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| icon, title | P:6930-6933 | 38 × 38 #fee2e2, trash 18 #dc2626; 16px / 700 | «Əkməni sil?» |
| label | P:6934, P:13556 | 13.5px #334155 line 1.55 | «{sort} əkməsi — {orchard} · {product} bağı · {kvartal label} silinəcək; cərgə→sort bölgüsü strukturdan çıxacaq.» |
| seasons note | P:6935-6937, P:13557-13559, P:13564 | when the planting has `seasons` and is not blocked; #fff7ed, border #fed7aa, radius 9, padding 9px 12px, 12.5px #9a3412 | «{n} mövsüm qeydi bu əkməyə bağlıdır — tarixçəsi ilə birlikdə siyahıdan çıxacaq.» |
| block | P:6938, P:13561-13562 | when blocked; #fef2f2, border #fecaca, 12.5px #b91c1c | «Bu əkmədən sonra kvartalda {n} iş qeydi var ({first three docNo joined «, »}[ …]) — əkmə silinmir: maya, yığım və iş tarixçəsi əkməsiz qalardı. Kvartalı arxivə keçirin (Bağlar & Torpaq → kvartal → Sil → «Arxivə göndər») — hesabatda qalır.» |
| note | P:6939 | 12px #64748b | «Silinmə Audit jurnalına yazılır.» |
| «İmtina» | P:6941, P:13890 | outline | `ekmeDeleteAsk = null` |
| «Sil» | P:6942, P:13565 | min-height 44; blocked #cbd5e1 `not-allowed`, else #dc2626 pointer | `ekDelConfirm` |

Block rule (P:13560-13561): work entries of `fwList` with status ≠ «ləğv», same orchard, block = the kvartal name,
date ≥ the planting date (`plantDateIso`, else `{plantYear}-01-01`), and no sort split or a split naming this sort.
A click on the grey «Sil» shows the block text as an error toast and keeps the dialog open.

`ekDelConfirm` (P:13891-13903): a base (demo) planting gets a tombstone in `deletedEkmeler`, a user one is removed
from `userEkmeler`; audit «silindi» «{sort} əkməsi ({product} bağı · {label}) → —». When the deleted planting had
filled a loss (`filledBy` = its id), that loss reopens (`filledBy`, `filledDate` cleared) with an extra audit «itki
yenidən açıldı» ««yeri doldurulub» işarəsi götürüldü — dolduran əkmə silindi»; the replant button comes back. Toast
«Yadda saxlanıldı»; closes.

## Live checks
2026-11-06, `node scripts/parity/m1-plantings/loss-replant-delete.mjs 1280` and `… 390`, owner export
`agri-data-2026-11-03.json`, Sahib:
- Quba Bağı «2-ci kvartal» row 3: line «−1 Fuji · Mexaniki zədə · 22 İyul 2026 · Elçin Şəfa» with both buttons and
  titles. Replant opens blocked: info «Alma bağı · 2-ci kvartal · cərgə 3 · çıxarılan: 1 ağac (Mexaniki zədə, 22 İyul
  2026)», amber note, buttons «İmtina» / «Yeri doldurulub — işarələ» (#b45309), card 430 × 323 at 1280 (four children), 350 × 321 at
  390. Escape and an outside click keep it open. Mark filled → toast «Yadda saxlanıldı», line gets « → yeri doldurulub
  (6 Noyabr 2026)», buttons gone.
- Delete Fuji there: blocked «… 2 iş qeydi var (Sİ-069, Sİ-039) — əkmə silinmir: …», «Sil» #cbd5e1 not-allowed h44;
  click → error toast with the same text, stays open.
- QA-SEZON Armud «1-ci kvartal» row 5 «−40 Konfrans · Quruma · 2 May 2026 · Elçin Şəfa»: replant opens with qty 40,
  date today, «maksimum 40 ağac». qty «» / «0» / «-1» grey, no message; «1.5» green; «41» → «Maksimum 40 ağac — itki
  qeydi qədər.» grey; date 2099-01-01 → «Əkin tarixi gələcəkdə ola bilməz.»; empty date grey, click does nothing.
  İmtina, reopen → defaults back. Save 25 → toast «Yenidən əkin yazıldı — cərgə xəritəsi yeniləndi», new planting row
  «Konfrans | 6 Noyabr 2026 · 25 · 5». Its delete: plain dialog 430 × 277, «Sil» #dc2626 → toast «Yadda saxlanıldı»;
  the row 5 loss shows both buttons again (reopened).
- Void on that loss: card 880 × 298 (1280); reason «», «abcd», «   abcd   » → toast «Ləğv səbəbini yazın (ən azı 5
  simvol).», stays open; Escape / outside click keep it open; reopen → reason empty; «  abcde  » → toast «Yadda
  saxlanıldı», the row's loss history block is gone.
- Not verified live: a replant over a row range (the spread), the «(boş yer)» max suffix, the seasons note of the
  delete dialog, a non-Sahib role (read from P:7572-7585 only), the audit rows (not opened).

## What the app gets from the backend (not frontend formulas)
- Replant: `replMax`, free places and the blocked state per loss must come with the loss (or a preview endpoint) on
  open (PL-31: today a 409 tells the app); the row spread of the new planting and the `filledBy` stamp are backend
  writes. New need unless covered by the replant AN in `docs/API_NEEDS.md` (check when building).
- Void: the reason rule (trimmed ≥ 5) may stay as a form check; the backend repeats it, removes the loss and its Ziyan
  row and writes the audit (PL-25).
- Delete: the block (work entries after the planting date) and its doc numbers, the seasons count, the loss reopen on
  delete are backend facts; the dialog needs them before the click (PL-30, owner Q18).
- Pure form checks: qty integer > 0, date not in the future, reason length.
