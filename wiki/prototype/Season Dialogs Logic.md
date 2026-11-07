---
type: prototype
updated: 2026-11-06
tags: [prototype, plantings, seasons, logic-map]
---
# Season dialogs - prototype logic map

The exact logic of the three season dialogs of «Əkmələr & Mövsümlər» in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): the sort modal (`szs`), «Sezonu bağla»
(`szc`) and «Sezonu yenidən aç» (`szr`), with the writes they call. Owner rule [[Working Rules]] «Prototype logic map»
(2026-11-05): a slice reads this page, not the prototype code; the live check stays. Every line names its P:line.
Re-check the P:lines after a new owner export.

Covered: markup P:1007-1068, logic P:14416-14518 (the parts the dialogs read), helpers P:7258-7333, P:8210, P:8338,
P:12163, P:16695. Already built and inventoried, so only referenced: the season strip, the «Sezonlar» panel blocks,
sort rows, kvartal rows and archive rows (`docs/inventory/plantings-parcel-panel.md` I-53..I-97).

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| season key | P:7261 | \`farm|product\`: a season belongs to one orchard and one product; all its sorts close together |
| `seasonsFor(farm, product)` | P:7262 | the chronological array `userSeasons[key]`, or null when none |
| virtual season | P:7263 | no array: `{id:'v|farm', start: userSeasonStart[farm] or {this year}-01-01, end:null, status:'open', virtual:true}` |
| `openSeasonFor` | P:7264 | the last non-closed season of the array, else the last one; no array → the virtual season |
| `seasonAt(farm, product, iso)` | P:7265-7266 | the season whose `start ≤ iso ≤ end` (open end = no limit); virtual: iso ≥ start |
| `szViewId` | P:7277-7278 | the season the Maya tab views (`mayaSzView[key]`, when it exists in the array), else the open one |
| `sortWinOf(farm, sort)` | P:7294 | `userSortWin[farm|sort]` when both `from` and `to` are `MM-DD`, else null (one side set = no window) |
| `sortWinOut(farm, sort, iso)` | P:7295 | outside the window: `from ≤ to` → `md < from or md > to`; a window over new year (`from > to`) → `md < from and md > to` |
| `_isoAdd(iso, d)` | P:7302 | ISO date plus d days at local noon |
| `_szLbl(farm, product)` | P:7304 | «{orchard label} · {product}» |
| `dmy(iso)` | P:8210 | `YYYY-MM-DD…` → «DD.MM.YYYY»; anything else unchanged |
| `fmt(n)` | P:8338-8344 | money: rounded to qepik, thousands with a no-break space, decimal comma only when qepik ≠ 0, minus «−», « ₼»: 1143 → «1 143 ₼», 0.2 → «0,20 ₼» |
| `_fmt4(v)` | P:12163 | `v.toFixed(4)` with a comma: 1.5 → «1,5000» |
| `_todayIso0` | P:9112 | local today `YYYY-MM-DD` |
| `szCan` | P:14419 | the user is Sahib (`_isSahibUser`, P:10092); every write below checks the role again |

Per block (orchard, product) the panel builds `_gate` (P:14477): `kgT` sum of the sorts' kg into the maya, `hT` / `sT`
harvest / sales kg (stock), `notDone` sorts without «yığım bitdi», `openFw` work entries of the product's kvartals with
status «gözləyir» dated on or after the season start (P:14451; «yarımçıq» counts as done), `start` the open season
start, `costAllP` season cost of the product's kvartal blocks, `noHarvP` cost on blocks with no harvest, `carry` the
R-07g cost moved to the next season (`_deferFP`). All only while the viewed season is the open one (P:14434).

## 2. Sort modal «{product} · {sort}» (markup P:1007-1026, logic P:14481-14486)

Opened by a click on a sort row of an open block (`sr.open`, P:14445: `szSortEdit = {farm, prod, sort}`); shown while
that row exists (`_sseR`), so a closed block or a removed sort closes it.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:1008 | fixed, `rgba(15,23,42,.45)`, z 80, centred, padding 16 | no click handler: a click outside does nothing, Escape does nothing |
| card | P:1009 | white, radius 16, `max-width:440px`, padding 20, column gap 14 | |
| title | P:1010 | 16px / 700 | «Alma · Golden» (product · sort) |
| subtitle | P:1010 | `tnum` 12px #64748b, 3px under the title | «{kgStr} · {costStr} · maya {mayaStr}» from the row: kg «5 kq» or «5 kq (+100 cavan)», cost `fmt` + carry suffixes « · −415 ₼ növbəti sezona» / « · +N ₼ keçən sezondan», maya `_fmt4(cost/kg)` «229,6000 ₼/kq» or «—» with no kg |
| warning | P:1011 | only when the row is out of window or the window ended; 12.5px #92400e on #fffbeb, border #fde68a, radius 10, padding 9px 11px | parts joined « · »: «{n} yığım pəncərədən kənar», «pəncərə bitib» |
| window grid | P:1012 | `repeat(auto-fit,minmax(150px,1fr))`, gap 10 | two cells |
| «Yığım pəncərəsi — başlanğıc» | P:1013 | label 11.5px / 600 #475569, gap 5; `type=date` (`agri-dinp`), min-height 44, radius 9, padding 0 10px, 13px | value `{season year}-{from}` or '' (P:14438: the year of the open season start); handler `_sortWinSet(farm, sort, 'from', value)` |
| «Pəncərə — son» | P:1014 | same | `{season year}-{to}`; `_sortWinSet(…, 'to', …)` |
| note | P:1016 | 11.5px #64748b line 1.5 | «Pəncərə hər il təkrarlanır (yalnız ay-gün), bu bağ üçündür. Dəyişikliklər auditə düşür.» |
| «Maya izahatına bax ›» | P:1018 | text button 12.5px / 600 #16a34a, min-height 44 | closes the modal, goes to Maliyyə › Maya filtered on the sort (`mySort`, clears kvartal, type and search filters, P:14486) |
| «Bağla» | P:1020 | outline #e2e8f0, radius 9, padding 0 16, 13.5px / 600 #334155 | `szSortEdit = null` |
| done toggle | P:1021 | Sahib only (`szsCan`); filled #16a34a, white, 13.5px / 700 | «Yığım bitdi» or «Geri al» when done; `_seasonSortDone`; the modal stays open (the row re-renders) |

Window inputs are not disabled for a non-Sahib: the change is dropped by the role check in `_sortWinSet` (P:7296), so
the field keeps showing the old value on the next render.

`_sortWinSet(farm, sort, field, iso)` (P:7296-7300): Sahib only; a full ISO date keeps its `MM-DD`, anything else
removes that side; both sides removed → the window entry is deleted; the same value again → nothing (no audit); else
writes `userSortWin` and an audit «{orchard} · {sort} — pəncərə başlanğıcı|sonu: {old or —} → {new or —}», toast
«Yığım pəncərəsi yeniləndi». A window with one side only is not a window (`sortWinOf` null: row «— təyin edin»).

`_seasonSortDone(farm, product, sort)` (P:7328-7331): Sahib only; on the last season of the array (virtual → a new array
of one open season, `_szArr` P:7303) toggles `sortDone[sort]`: set to today, or removed; audit «{orchard · product} ·
{sort} — «yığım bitdi» işarəsi qoyuldu|götürüldü»; no own toast, so the generic «Yadda saxlanıldı» of `persistUser`
(P:7572) shows (live 2026-11-07, `scripts/parity/a3-sz/sort.mjs`; this line said «no toast» before).

## 3. «{orchard · product} — sezonu bağla» (markup P:1028-1050, logic P:14488-14511)

Opened by «Sezonu bağla» on a block (Sahib only, P:14476, P:14479): `szClose = {farm, prod, end: today, reason: ''}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:1029 | as §2 | no outside click, no Escape |
| card | P:1030 | white, radius 16, `max-width:520px`, `max-height:calc(100vh - 32px)`, scroll, padding 20, gap 14 | |
| title | P:1031 | 16px / 700 | «Quba Bağı · Alma — sezonu bağla» |
| checklist | P:1032-1034 | column gap 8; row `flex, gap 8, align start, 13px, line 1.5`, ok #0f172a / not ok #92400e; icon 700, flex none, «✓» #16a34a / «!» #b45309 | the six checks below, in order |
| «Son tarix» | P:1036 | label as §2; `type=date`, padding 0 11px | default today |
| «Növbəti sezon avto açılır» | P:1037 | read-only box min-height 44, #f8fafc, border #e2e8f0, radius 9, 13px #475569 | «{dmy(end + 1 day)} →»; «—» while the date has an error |
| date error | P:1039 | 12.5px #b91c1c / 600 | see the rules below |
| reason | P:1040-1042 | only when any check is not ok; label 11.5px / 600 #92400e «Səbəb (məcburi — amber bəndlər var)»; textarea rows 2, placeholder «Niyə indi bağlanır?», border #fde68a, background #fffbeb, radius 9, padding 10px 11px, 13px, resize vertical | |
| note | P:1043 | 11.5px #64748b line 1.5 | «Yalnız Sahib bağlayır və yenidən açır (səbəb + audit). Son tarixdən sonrakı qeydlər növbəti sezona düşür; rəqəmlər canlı qalır.» |
| «Ləğv» | P:1045 | outline as «Bağla» | `szClose = null` |
| «Sezonu bağla» | P:1046 | min-height 44, radius 9, padding 0 18, 13.5px / 700; ok: #16a34a white pointer; else #cbd5e1 white not-allowed | click does nothing until ok (`szcSave` returns) |

Checks (P:14490-14502), each `{ok, txt}`:
1. harvest: `kgT > 0` → ok «Yığım faktı var — {kgT} kq» + when `noHarvP > 0` « · yığımsız kvartallarda {fmt(noHarvP)}
   xərc qalır (mayaya girmir)»; else not ok: with season cost «Bu sezonda mayaya girən yığım faktı yoxdur —
   {fmt(costAllP)} sezon xərci maya verməyəcək; bağlananda Ziyan jurnalına «yığımsız sezon» kimi yazılacaq (C-3).»,
   without cost «Bu sezonda mayaya girən yığım faktı və sezon xərci yoxdur — bağlamaq heç nə yazmır (Ziyan yaranmır).»
2. sorts: all done → ok «Bütün sortların yığımı bitib»; else «Yığımı bitməyən sort: {names joined «, »} — bağlasanız,
   sonrakı yığım yeni sezona düşəcək.» (with no sort at all `notDone` is empty → ok).
3. open work: none → ok «Tamamlanmamış (gözləyən) iş qeydi yoxdur»; else «{n} iş qeydi hələ «gözləyir»: {first three as
   «{docNo} · {type} · {date}» joined «; »}{« …» when more than 3} — tamamlanmasa sezona düşməyəcək.» + link
   «İlk qeydi aç» (12.5px / 700 #92400e, underline): closes the dialog and opens the first entry's detail. docNo =
   `w.docNo` or «Sİ-» + id padded to 3 (P:7849).
4. late lot-free sales (QS-060): end not a full ISO date → ok; sales income rows (`kind 'gelir'`, not other income) of the
   orchard with qty > 0, no lot taken, dated after the end, whose product is one of the block's sorts (equal or starting
   with «{sort} ») → «Son tarixdən ({dmy(end)}) sonra {n} lotsuz satış var: {first three «{docNo} · {product} {qty} kq ·
   {dmy(date)}» joined «; »}{« …»} — bunlar YENİ sezona düşəcək, köhnə sezonun qalığı keçmir. Məhsul anbardadırsa
   əvvəl qalığı saxlama lotuna ayırın, satışı lotdan yazın.»; none → ok «Son tarixdən sonrakı lotsuz satış yoxdur».
   It follows the typed end date live.
5. carry (only when `carry` has entries): ok «Yığımı bitmiş sortlardan sonrakı sahə xərci — {fmt(sum)} — yeni sezonun
   həmin sortlarının mayasına keçəcək (R-07g).»
6. denominator: `sT > hT` → «Satış öz yığımını üstələyir — yığılıb {hT} kq, satılıb {sT} kq. Maya məxrəci şübhəlidir;
   arxivdə «məxrəc şübhəli» nişanı qalacaq.»; else ok «Satış öz yığımını üstələmir».
kg figures are `Math.round`.

Date error (P:14504): not `YYYY-MM-DD` → «Son tarixi seçin.»; before the season start → «Son tarix sezon başlanğıcından
({dmy(start)}) əvvəl ola bilməz.»; after today → «Gələcək tarixlə sezonu bağlamaq olmaz.» Shown at once, no save needed.
Ok (P:14505) = Sahib ∧ no date error ∧ (all checks ok ∨ trimmed reason ≥ 3 characters).

Save `_seasonClose(farm, product, end, reason trimmed, flags)` (P:14510, P:7306-7318): flags `denomSuspect` (check 6
failed), `carryOut` (check 5), `zyValue` = season cost rounded to qepik when there is no harvest and cost > 0. Sahib
only; the last season of the array (virtual → a new array) must be open and `end ≥ start`. The season becomes
`{end, status 'closed', closedBy, closedAt «DD.MM.YYYY HH:MM», closeReason, denomSuspect?, carryOut?}` (migrated flag
dropped); with zyValue > 0 it gets `zyAuto: 'zySZ-{id}'` and a Ziyan row is written (`auto`, date end, category
«Məhsul», «Yığımsız sezon — {orchard · product} {dmy(start)} – {dmy(end)}», value, reason «Sezon yığım faktı olmadan
bağlandı[ · {reason}]»). A new open season starts the next day. The Maya tab's archive view for the key is reset. Audit
«{orchard · product} — sezon {dmy(start)} → {dmy(end)} bağlandı; yeni sezon {dmy(next)}-dən açıldı[ · səbəb: …][ · məxrəc
şübhəli][ · yığımsız sezon → Ziyan {fmt}]»; toast «Sezon bağlandı»; the dialog closes.

## 4. «{orchard · product} — sezonu yenidən aç» (markup P:1052-1066, logic P:14513-14518)

Opened by «Yenidən aç» on an archive row: only the newest closed season, only when the last season is open, Sahib only
(P:14456). State `szReopen = {farm, prod, sid, reason:'', rangeStr «{dmy(start)} → {dmy(end)}», nextStr dmy(next start)}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay, card | P:1053-1054 | as §2, `max-width:480px` | no outside click, no Escape |
| title | P:1055 | 16px / 700 | «Quba Bağı · Alma — sezonu yenidən aç» |
| text | P:1056 | 13px #92400e on #fffbeb, border #fde68a, radius 10, padding 10px 12px, line 1.55 | «Sezon {rangeStr} yenidən açılır. {nextStr}-dən açılmış növbəti sezon silinir və həmin tarixdən sonrakı qeydlər bu sezona qayıdır — maya rəqəmləri dəyişəcək.» |
| «Səbəb (məcburi)» | P:1057 | label 11.5px / 600 #475569; textarea rows 2, border #e2e8f0, radius 9, padding 10px 11px, 13px, no placeholder | |
| «Ləğv» | P:1059 | outline | `szReopen = null` |
| «Yenidən aç» | P:1060 | as «Sezonu bağla»; ok #b45309 white pointer, else #cbd5e1 not-allowed | ok = Sahib ∧ trimmed reason ≥ 3 |

Save `_seasonReopen(farm, product, sid, reason)` (P:7320-7327): Sahib only; the season must be closed, second to last,
and the last one open. The two become one open season `{…old, end null, status 'open', reopenedBy, reopenedAt,
reopenReason, prevClose{end, by, at, reason}}` without `closedBy / closedAt / closeReason / denomSuspect / zyAuto /
carryOut`; its auto Ziyan row is removed. Records dated in the deleted next season fall back into it (dates decide the
season, `seasonAt`). Audit «{orchard · product} — sezon {dmy(start)} → {dmy(end)} yenidən açıldı; növbəti sezon
({dmy(next start)} →) silindi, qeydləri bu sezona qayıtdı · səbəb: {reason}»; toast «Sezon yenidən açıldı»; the Maya
archive views are reset.

## Live checks
2026-11-06, `scripts/parity/a3-sz/dialogs.mjs proto 1280 [close]`, owner export `agri-data-2026-11-03.json`, Sahib:
- Sort modal on «Alma · Fuji»: card 440 × 311; subtitle «5 kq · 1 143 ₼ · maya 228,5193 ₼/kq»; warning «1 yığım
  pəncərədən kənar · pəncərə bitib»; window inputs 2026-09-25 / 2026-10-08; buttons «Maya izahatına bax ›» (#16a34a
  text), «Bağla», «Yığım bitdi» (#16a34a). Escape and a click outside keep it open.
- Close «Quba Bağı · Alma — sezonu bağla»: card 520 × 560; checks ✓ «Yığım faktı var — 15 kq · yığımsız kvartallarda
  2 168 ₼ xərc qalır (mayaya girmir)», ! «Yığımı bitməyən sort: Fuji — …», ✓ open work, ✓ late sales, ✓ carry «… 831 ₼
  …», ! «Satış öz yığımını üstələyir — yığılıb 15 kq, satılıb 4716 kq. …» (kg not grouped); end today, next
  «07.11.2026 →»; reason shown (amber checks); save #cbd5e1 not-allowed. End 2099-01-01 → «Gələcək tarixlə sezonu bağlamaq
  olmaz.»; 2000-01-01 → «Son tarix sezon başlanğıcından (08.07.2026) əvvəl ola bilməz.» and check 4 turns to «Son
  tarixdən (01.01.2000) sonra 11 lotsuz satış var: GS-014 · Fuji alma 500 kq · 13.08.2026; GS-013 · …; GS-012 · … … — …»;
  empty → «Son tarixi seçin.». Reason «ab» grey, «abc» green #16a34a. Escape keeps it open. Save closes it.
- Reopen (after that close): card 480 × 301; «Sezon 08.07.2026 → 06.11.2026 yenidən açılır. 07.11.2026-dən açılmış
  növbəti sezon silinir …»; label «Səbəb (məcburi)» (no star); reason «ab» grey, «abc» #b45309 pointer.
- Not verified live: the toasts «Sezon bağlandı» / «Sezon yenidən açıldı» (the probe did not catch them), the open-work
  link, a non-Sahib (the buttons are not rendered for other roles, P:14476, P:14456).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the checks and their figures (kg, cost, open work entries, late sales,
carry, denominator) are `season_close_checks` (PM:239) and must come before the save (the prototype shows them on
open, PL-07): today the app learns them from a 422 R-07a-checks only; the sort row figures and window state come with
the season reads (AN-135 and the panel inventory). Pure input checks stay in the form: date format, reason length,
end before start / after today as a first check (the backend repeats them).
