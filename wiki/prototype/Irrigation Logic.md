---
type: prototype
updated: 2026-11-30
tags: [prototype, irrigation, lakes, logic-map]
---
# Irrigation: «Suvarma & Göllər» - prototype logic map

The exact logic of the «Suvarma & Göllər» module (view id `goller`, English nav label «Irrigation & Ponds», icon
`waves`, P:6994) in the canonical prototype `sources/agri FMS.dc.html`: the three tabs «Suvarma qrafiki» (schedules),
«Jurnal» (water facts) and «Göllər» (lake cards), their forms and dialogs, the alerts the schedules raise, and the
legacy lake-move code that is no longer reachable. Owner rule [[Working Rules]] «Prototype logic map». Re-check the
P:lines after a new owner export.

Covered: markup P:2362-2517 (view), P:3614-3707 (lake modals, lake-move modals); logic P:10310-10587, P:7847-7849,
P:7615-7629, P:7864-7869, P:8585-8588, P:14687-14688; nav P:6994. Referenced only: the lakes card on «Bağlar & Torpaq»
([[Land Orchards Logic]] §8, P:881-902), the kvartal detail cells «Su mənbəyi» / «Bu sezon su» ([[Land Kvartal Detail
Logic]], P:556-561, P:10695-10701), the kvartal wizard water source select (P:5451, P:13071, P:13099), the field-work
water fact and fertigation ([[Field Work Complete Pay Logic]], [[Field Work Complete Materials Logic]]), the shell
read-only banner and hidden «+» ([[Shell Logic]]).

## 0. Owner rules that shape this module

| rule | source | effect on the screen |
|---|---|---|
| N5 (owner 19.10): irrigation is its own section, unit = hours | P:10323, P:10328 comments; P:13968 | schedules + journal + simple lake card; field work no longer offers the base task «Suvarma» (`opTaskOpts` filters `t!=='Suvarma'`, comment «suvarma yalnız «Suvarma & Göllər» bölməsində yazılır») |
| N5: lake level / balance signals removed («çıxan su ölçülə bilmir») | P:14687, P:4913 | `_lkAlerts` is still computed (P:10503-10520) but never added to alerts; m³ inputs gone from field work |
| 02.10 «A — SUVARMA TƏK QAPI = Sahə işləri» | P:10492-10493 | superseded by N5; the lake-move UI of 02.10 is left in the code but has no trigger (§8) |
| Z-25 b | `sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:317` | «ayrıca modul, saatla, qrafik + jurnal, əmək haqqı yox; fertiqasiya Sahə işlərində» (no wage, no material, no cash in this module) |
| decision 7 a (2026-11-30) | `MORNING_QUESTIONS.md:3293` | «backend kimi, «Sahə işləri» oxusu olmadan suvarma yoxdur» (backend `grant-rules.ts:104`: IRRIGATION depends on FIELD_WORK) |
| decision 3 a, 5 a (2026-11-30) | `MORNING_QUESTIONS.md:3289`, `:3291` | fertigation always needs material (field work); the water correction of a work is Sahib and Menecer only |

## 1. State and persistence

Persisted (written through `persistUser`, which also refuses a read-only role, [[Shell Logic]]):

| key | P:line | record |
|---|---|---|
| `userIrrPlans` | P:10367 | `{id 'ir'+ms, farm (of the kvartal), kvId, every (int), hours (number), start ISO, end ISO \| null, note, status 'active', who, when 'DD.MM.YYYY HH:MM'}`; end adds `status 'ended', endReason, endWho, endWhen, endIso` (P:10376); delete adds `status 'archived', archWho, archWhen, prevStatus` (P:10372) |
| `userIrrLog` | P:10397 | `{id 'il'+ms, farm (of the kvartal), kvId, date ISO, hours, lakeId \| null, resp (name text), note, planId \| null, who, when}`; cancel adds `cancelled {who, when, reason}` (P:10408) |
| `userGoller` | P:10480-10484 | `{id 'gol'+ms, name, farm, status 'Aktiv'\|'Tikilir'\|'Plan', src [keys], source (labels joined « + »), vol m³ \| null (2 decimals), dims {w,l,d} m \| null, pump \| null, warnPct (30), kvIds [], note}`; archive adds `archived {who, when, reason}` (P:10469); restore sets `archived undefined` (P:10473). The same array feeds the Registry `goller` seed (P:9578, P:9638, P:9824; not a Registry tab, [[Registry Logic]]) |
| `userLakeMoves` | P:10565-10568 | legacy fill / level / irrigation moves (§8); still read by the land lakes card and the kvartal season water |
| `userAudit` | every save | modules «Suvarma» (schedules, logs) and «Göllər» (lakes) |

UI state (not persisted, kept while the page lives; live: the tab stayed «Göllər» after a farm switch):
`irTab` ('qrafik' default, P:10324), `irFP` (product), `irFFrom`, `irFTo`, `irFQ` (search), `irFSt` ('aktiv' default,
P:10338), `irJLim` (30), `irAdd` + `irF` + `irTried` (new schedule form), `irDelAsk`, `irEndAsk` + `irEndReason`,
`irLogAsk {planId}` + `irLF` + `irLTried`, `irCxAsk` + `irCxReason`, `lkForm {key, f}`, `lkDel {key, name, n, reason}`,
`lkArchOpen`, and the dead `lmForm`, `lmCancel`, `lmOpenMap`, `lmLimMap`. The filters are shared by Qrafik and Jurnal.

## 2. Helpers and rules (code)

| name | P:line | rule |
|---|---|---|
| `_isIrrType(t)` | P:7847, P:7615, P:7629 | task group 'su': «Suvarma», «Fertiqasiya», «Fertiqasiya (suvarma+dərman)», a user type with `grp 'su'`, or a name matching /suvarma\|fertiqasiya/i |
| `_irWorks` | P:10327 | field-work entries of the scope list (`fwList`) of a 'su' type, status ≠ «ləğv» (pending «gözləyir» included) |
| `_irLog` | P:10329 | `userIrrLog` without the cancelled ones |
| `_irDoneIn(farm, kvName, a, b)` | P:10330 | true when a non-cancelled module log of that farm and kvartal name has a date in [a, b], or a field work of that farm with `block` = kvartal name, not pending, has its date in [a, b] (fertigation counts) |
| `_irRule(p)` | P:10336 | «hər gün» when every = 1, else «{N} gündən bir»; then « · {hours, dot → comma} saat» |
| `_irInfo(p)` | P:10331-10335 | ended → `ended`; `ev = max(1, parseInt(every) \|\| 1)`; today < start → `future` (next = start); end set and today > end → `expired`; else `k` = days start → today, `due = k % ev === 0`; `prev` = due ? (k ≥ ev ? today − ev : none) : start + ⌊k/ev⌋·ev; `next` = due ? today : start + (⌊k/ev⌋+1)·ev; `done` = due and watered today; `overdue` = prev set and no water in [prev, today]; state `done` / `due` / `wait`. Days by local noon (`T12:00:00`), today = browser clock (`_todayIso` P:7977) |
| `_irFinished(p)` | P:10345 | state `ended` or `expired` |
| `_irProdOf` | P:10339 | product of the kvartal (or the text before « bağı» of a field-work block) for the product filter |
| `_lkKey(g)` | P:10312 | `g.id` or «ug:{name}» |
| `_lkKvOf(g)` | P:10314 | kvartals the lake waters: `g.kvIds` ∪ kvartals with `waterSrc` = lake ∪ kvartals of legacy irrigation moves ∪ kvartals of field-work water facts from the lake (not cancelled); non-archived kvartals only |
| `_lkHrs` | P:10390 | hours of the current calendar year per lake: non-cancelled module logs with a lake + field works (not pending, not cancelled) with `water.lakeId` |
| hours number format | P:10336, P:10385 | `String(h).replace('.', ',')` (no rounding); sums `round(x·10)/10` then comma |

## 3. Page head and tabs (P:2363-2373, P:10416-10418)

| # | element | P:line | action → result |
|---|---|---|---|
| H1-H3 | tabs «Suvarma qrafiki» · «Jurnal» · «Göllər» | P:2367, P:10417 | click → `irTab`; style `_irTabS` P:10416: min-height 44, padding 0 14px, 13.5px, active 700 #0f172a with bottom border 2px #16a34a, else 500 #64748b transparent (live 44 high) |
| H4 | «Yeni qrafik» | P:2369 | Qrafik tab and writer only → opens the inline form (§4.3) with `kvId '', every '1', hours '', start today, end '', note ''` (P:10432) |
| H5 | «Suvarma yaz» | P:2370 | Jurnal tab and writer only → log dialog, free kvartal (§5.3) |
| H6 | «Yeni göl» | P:2371 | Göllər tab and writer only → lake dialog empty (§6.2) |

Title «Suvarma & Göllər» 22px / 700 #0f172a; sub «Suvarma qrafiki, suvarma jurnalı və göllər — ölçü saatla» 13px
#64748b. Add buttons: #16a34a, white, radius 9, padding 0 16px, min-height 44, 13px / 600, `plus` 15. The shell «+»
header button is hidden on this view ([[Shell Logic]] P:16791).

## 4. Qrafik tab (P:2375-2429)

### 4.1 Head line and filters (P:2376-2383, P:10420-10431)

- Due line 13px / 600 #334155 (`irDueStr` P:10431): «{n} kvartal bu gün suvarılmalıdır» or «Bu gün suvarma günü
  yoxdur», then « · {o} gecikmə» when o > 0. n and o are counted from the rows on screen (after the filters and the
  segment), so on «Bitmiş» the line says «Bu gün suvarma günü yoxdur» (code read).

| # | element | P:line | action → result |
|---|---|---|---|
| F1 | search, placeholder «Axtar: kvartal, məsul, qeyd, göl…», `search` icon | P:2378, P:10425 | `irFQ`, `irJLim 30`; plans match kvartal name, note, creator, end reason (lower-case «az»), P:10342 |
| F2 | product select «Bütün bağlar» + «{product} bağı» | P:2379, P:10420, P:10424 | products of the scope's non-archived kvartals, sorted «az»; plans whose kvartal has the product |
| F3 / F4 | dates, titles «Başlanğıc tarix» / «Son tarix», separator «—» | P:2380 | plans with `end` empty or ≥ from, and `start` ≤ to |
| F5 | «Təmizlə» (`x`) | P:2381, P:10426 | shown when F1-F4 has a value; clears F1-F4, `irJLim 30`; the segment stays |
| F6-F8 | segments «Aktiv ({n})» · «Bitmiş ({n})» · «Hamısı» | P:2382, P:10427 | `irFSt`; Aktiv = not finished, Bitmiş = ended or expired; counts after F1-F4; box #f1f5f9 radius 9 padding 3, segment min-height 36 12.5px / 600, active white with shadow |

Inputs: border #e2e8f0, radius 9, min-height 44, 13px. Archived schedules never show (P:10341).

### 4.2 Rows (P:2402-2417, P:10346-10357)

Rows sorted by: running first, then «due» first, then kvartal name («az», numeric). Each row: flex wrap, padding
12px 16px, top border #f1f5f9.

| part | P:line | value |
|---|---|---|
| kvartal | P:2404 | 14px / 700 #0f172a «{product} bağı · {label}» |
| state chip | P:10347 | 11.5px / 700 radius 999: «Bu gün suvarma günü» (#fffbeb / #92400e / #fde68a), «Bu gün suvarılıb» (#f0fdf4 / #15803d / #bbf7d0), «Növbəti: {DD.MM.YYYY}» or «Başlayır: {date}» (#f8fafc / #475569 / #e2e8f0), «Müddəti bitib» or «Sonlandırılıb» (#f1f5f9 / #64748b / #e2e8f0) |
| rule | P:2405 | 13px / 600 #334155 `_irRule` |
| period + meta | P:2406, P:10348-10350 | 11.5px #64748b «{start}-dən {end}-dək» or «{start}-dən · bitmə tarixi yoxdur», « · Yaradan: {who} · {when}» |
| note | P:2407 | 11.5px #64748b, only when set |
| overdue | P:2408, P:10349 | running only: 11.5px / 600 #92400e «Gecikib: {prev} suvarma günü idi, iş yazılmayıb» |
| ended | P:2409, P:10350 | «Sonlandırdı: {endWho} · {endWhen} · səbəb: {endReason}» 11.5px #64748b |

`rowOpacity` (P:10351) is computed but not bound in the markup: finished rows are not dimmed.

| # | button | P:line | shown when | action → result |
|---|---|---|---|---|
| R1 | «Suvarıldı» (green #16a34a, min-height 44, 12.5px / 600) | P:2411, P:10356 | running, writer, state due or overdue | log dialog with the kvartal fixed, `date today, hours String(p.hours), lakeId '', resp current user` (§5.3) |
| R2 | «Təkrarla» (`repeat`, #f0fdf4 / #15803d / border #bbf7d0), title «Eyni kvartal, qayda və saatla yeni qrafik — bu gündən» | P:2412, P:10354 | finished, writer | opens the form prefilled: same kvartal, every, hours (comma), note, start today, end = today + the old start → end length (empty when the old one had no end), `irTried false`; scrolls to top |
| R3 | «Sil» (`trash-2`, outline #64748b), title «Qrafik siyahıdan çıxır — jurnal qeydləri qalır» | P:2413 | finished, writer | delete dialog (§4.4) |
| R4 | «Sonlandır» (outline #fecaca / #b91c1c) | P:2414 | running, writer | end dialog (§4.5) |

### 4.3 New schedule form (inline panel, P:2384-2399, P:10362-10369, P:10432-10435)

Panel above the rows on the Qrafik tab: white, border #bbf7d0, radius 14, padding 16; title «Yeni suvarma qrafiki»
14px / 700. Grid `repeat(auto-fit, minmax(min(100%,180px),1fr))` gap 12. Labels 12px / 600 #334155, required «*»
#dc2626, optional «(istəyə bağlı)» #94a3b8.

| # | field | P:line | rule |
|---|---|---|---|
| P1 | «Kvartal *» select, first «— kvartal seçin» | P:2388, P:10363 | non-archived kvartals of the scope (`kvOptsSorted`) |
| P2 | «Neçə gündən bir *» number min 1, placeholder «1 = hər gün» | P:2389 | `parseInt` (so «2,5» = 2) |
| P3 | «Neçə saat *» text decimal, placeholder «məs. 2» | P:2390 | `_pnum` (comma accepted) |
| P4 | «Başlama *» date | P:2391 | default today; past and future allowed |
| P5 | «Bitmə (istəyə bağlı)» date | P:2392 | |
| P6 | «Qeyd (istəyə bağlı)», placeholder «məs. aqronom tövsiyəsi — isti havada» | P:2393 | trimmed on save |
| P7 | «Ləğv et» (outline) | P:2397 | `irAdd false` (values kept until the next open resets them) |
| P8 | «Qrafiki yarat» | P:2397, P:10433 | green when valid, #cbd5e1 when not (pointer in both); invalid → `irTried true`, error shown; valid → save |

Validation (first failing, P:10365), shown 12px / 600 #b91c1c only after a save try:
«Kvartal seçin.» · ««Neçə gündən bir» 1 və ya çox olmalıdır.» · «Suvarma müddəti (saat) yazılmalıdır.» · «Başlama
tarixi yazılmalıdır.» · «Bitmə tarixi başlamadan əvvəl ola bilməz.» No upper limits (hours, days).
Preview (P:10435) 12px #15803d, only when valid: «Suvarma günləri: {d1}, {d2}, {d3}, {d4} …» (up to 4 days from start
by `every`, stops after `end`; « …» only when 4 days shown). `irTried` is reset only by «Təkrarla», not by «Yeni
qrafik» (code read: after one failed try the error shows at once on the next open).
Save (P:10366-10369): writer only; record §1; audit «qrafik yaradıldı», diff «— → {kv} · {rule} · {start}[ – {end}]»;
toast «Suvarma qrafiki yaradıldı»; form closes.

### 4.4 «Qrafiki sil» dialog (P:2418-2422, P:10370-10373)

Overlay fixed rgba(15,23,42,.5) z 80 padding 20; card white radius 14 padding 20 max-width 440 gap 12.
Title «Qrafiki sil» 15px / 700; line «{kv} · {rule} · {start}[ – {end}]» 13px #334155; body 12.5px #475569 «Qrafik
siyahıdan çıxır. Bu qrafik üzrə yazılmış suvarmalar Jurnalda qalır, saat cəmləri dəyişmir. Audit jurnalına yazılır.»

| # | button | action → result |
|---|---|---|
| D1 | «Bağla» | closes |
| D2 | «Sil» (#dc2626) | soft delete (`status 'archived'`); audit «qrafik silindi» diff «… (jurnal qeydləri qalır)»; toast «Qrafik silindi — jurnal qeydləri qalır» |

### 4.5 «Qrafiki sonlandır» dialog (P:2423-2428, P:10374-10377)

Same frame. Title «Qrafiki sonlandır»; line «{kv} · {rule}»; note 11.5px #64748b «Sonlandırılandan sonra bu qrafik
üzrə xəbərdarlıq çıxmır. Qrafiki başqası yaradıbsa, ona bildiriş gedir.»

| # | element | action → result |
|---|---|---|
| E1 | «Səbəb *» input, placeholder «məs. havalar düzəldi, yağış başladı» | `irEndReason`; ok when trimmed length ≥ 3 |
| E2 | «Bağla» | closes (`irEndAsk null`; the reason is cleared on the next open) |
| E3 | «Sonlandır» | #dc2626 when ok, else #cbd5e1 (pointer); not ok → nothing; ok → status ended, `endReason` trimmed, `endWho`, `endWhen`, `endIso` today; audit «qrafik sonlandırıldı» diff «{kv} · {rule} · səbəb: {r}[ · yaradan: {creator}]»; toast «Qrafik sonlandırıldı — xəbərdarlıq çıxmayacaq» |

## 5. Jurnal tab (P:2452-2471, P:10378-10415, P:10438-10439)

### 5.1 Rows source (P:10380-10388)

Two kinds, merged and sorted by ISO date descending:
- field-work rows: `_irWorks` of the scope (incl. pending, excl. cancelled; fertigation included);
- module rows: every `userIrrLog` of the scope with a kvartal (cancelled included, struck through).

| part | P:line | module log | field work |
|---|---|---|---|
| kvartal (13px / 600 #0f172a) | P:2465 | kvartal name | `block` or «—» |
| sub line 11.5px #64748b | P:2465 | «{DD.MM.YYYY} · Suvarma · {note or «qeyd yoxdur»} · məsul: {resp}»; cancelled: type part «LƏĞV — {reason} ({who})» | «{date as stored} · {docNo Sİ-nnn} · {type} · məsul: {resp or —}» |
| lake 12px #475569 | P:2466 | lake name or «göl yoxdur» | lake name; «göl yoxdur» when `lakeId null`; empty when no water fact |
| hours 13px / 700 right | P:10385-10387 | «{h} saat» #0f172a; cancelled #94a3b8 line-through | pending «gözləyir» #b45309; «{h} saat»; «—» when 0 |
| J6 «Ləğv» (outline #fecaca / #b91c1c, min-height 40, title «Ləğv et») | P:2467 | not cancelled and writer → cancel dialog | never |

Filters F1-F5 of §4.1 (same state, same look, no segments) apply: product, date in [from, to], search over kvartal,
note, resp, lake name, cancel reason (logs) or kvartal, docNo, type, resp, actual (works) (P:10382-10383).

### 5.2 Lines, empty states, paging

| element | P:line | text |
|---|---|---|
| year line 13px / 600 #334155 | P:10438 | «{YYYY} il: {n} suvarma işi · {h} saat»: rows of the current calendar year, not pending, not cancelled, of the scope; the filters do not change it |
| filter line 12.5px / 600 #15803d | P:10428 | when F1-F4 set: «Süzgəc: {n} suvarma · {h} saat» + « · {k} ləğv/gözləyən» when k > 0 |
| no match | P:2461 | «Süzgəcə uyğun suvarma qeydi yoxdur.» |
| empty | P:2462 | «Hələ suvarma yazılmayıb. «Suvarma yaz» və ya qrafikdə «Suvarıldı» ilə yazın.» |
| J7 «Daha 30 göstər ({rest} qalıb)» | P:2469, P:10439 | page of 30 (`irJLim`); click +30; any filter change resets to 30 |

### 5.3 «Suvarma yaz» dialog (P:2430-2444, P:10391-10404, P:10410-10414)

Overlay rgba(15,23,42,.5) z 80 padding 16; card radius 14 padding 20 max-width 460, max-height 90vh scroll. Rendered
outside the tab blocks, so it opens from Qrafik («Suvarıldı») and Jurnal («Suvarma yaz»).

| # | field | P:line | rule |
|---|---|---|---|
| L1 | «Kvartal *» select (free mode) or the fixed name 14px / 600 (from a schedule) | P:2432-2433 | options as P1; change clears the lake |
| L2 | «Tarix *» date | P:2435 | default today |
| L3 | «Neçə saat *» text decimal | P:2436 | from a schedule prefilled with its hours (`String(hours)`, a dot); free mode empty |
| L4 | «Göl (istəyə bağlı)» select | P:2438, P:10393 | «— göl yoxdur / bilinmir» + non-archived lakes of the kvartal's farm (f1 when no kvartal) |
| L5 | «Məsul şəxs *» select | P:2439, P:10395 | current user, every system user, staff of the kvartal's farm («name surname»), unique; default the current user |
| L6 | «Qeyd (istəyə bağlı)» | P:2440 | trimmed |
| L7 | «Bağla» | P:2443 | closes |
| L8 | «Yadda saxla» | P:2443, P:10396 | green when valid else #cbd5e1; invalid → `irLTried`, error shown; valid → save |

Validation (P:10394), 12px / 600 #b91c1c after a try: «Kvartal seçin.» · «Tarix yazılmalıdır.» · «Gələcək tarixə
suvarma yazılmır.» · «Neçə saat suvarıldığını yazın.» · «Məsul şəxs seçin.» (resp trimmed ≥ 2). No upper limit.
Same-day warning (P:10401-10404), amber box (12px / 600 #92400e, #fffbeb, border #fde68a, radius 8, padding 8px 10px),
never blocks: «Bu gün bu kvartala artıq yazılıb: {items joined « · »} — yenə yazırsınız? Saat iki dəfə sayılacaq.»;
items: a field work of the same farm, block and date (not pending) «{docNo} {type}[, {h} saat]», a non-cancelled log
of the same kvartal and date «suvarma, {h} saat ({resp})». The text says «Bu gün» for any chosen date.
Save (P:10396-10399): record §1 (`planId` when opened from a schedule; it is not shown anywhere); audit «suvarma
yazıldı», diff «— → {kv} · {date} · {h} saat[ · {lake}] · məsul: {resp}»; toast «Suvarma yazıldı».

### 5.4 «Suvarma qeydini ləğv et» dialog (P:2445-2450, P:10405-10411)

Frame as §4.4. Title «Suvarma qeydini ləğv et»; line «{kv} · {date} · {h} saat»; note «Qeyd silinmir — jurnalda
xətli qalır, cəmlərə və qrafikə düşmür.»

| # | element | action → result |
|---|---|---|
| C1 | «Səbəb *», placeholder «məs. səhv kvartal seçilmişdi» | ok when trimmed ≥ 3 |
| C2 | «Bağla» | closes |
| C3 | «Ləğv et» | #dc2626 when ok else #cbd5e1; ok → `cancelled {who, when, reason}`; audit «suvarma ləğv edildi», diff «{kv} · {date} · {h} saat → ləğv · səbəb: {r}»; toast «Suvarma qeydi ləğv edildi». A cancelled log leaves the sums, the schedule state and the lake hours |

Only module logs are cancelled here; a field-work water fact is changed in Sahə işləri.

## 6. Göllər tab (P:2473-2515, P:10310-10322, P:10441-10489)

### 6.1 Lake cards

Grid `repeat(auto-fill, minmax(min(100%,300px),1fr))` gap 12. Non-archived lakes of the scope (`farmMatch`, farm f1
when unset). Card white, border #e2e8f0, radius 14, padding 16, gap 12; texts pass `T()` (terminology).

| part | P:line | value |
|---|---|---|
| icon + name | P:2485 | `waves` 18 #0ea5e9 in a 34 tile #f0f9ff; name 15px / 700; farm label 11.5px #64748b only in «Bütün bağlar» |
| status chip | P:2486, P:10313, P:10318 | Aktiv #f0fdf4 / #15803d, Tikilir #fffbeb / #b45309, Plan #f1f5f9 / #475569; 11px / 700; unknown → Aktiv |
| «Həcm» (CSS upper-case) | P:2489, P:10319 | «{thou(vol)} m³» 16px / 700 #0f172a, or «yazılmayıb» #b45309; dims line «{w} × {l} × {d} m» 11px #64748b (raw numbers, live «10 × 20 × 2.5 m» with a dot) |
| «Mənbə» | P:2492-2493 | chips #f0f9ff / #0369a1 12px / 600, or «yazılmayıb» |
| «Suvarır» | P:2495, P:10534 | `_lkKvOf` names joined « · » (12.5px #334155) or «kvartal seçilməyib» #64748b |
| note | P:2496 | 12px #475569 when set |
| «Bu il suvarma» | P:2497, P:17013 | «{h} saat» (`_lkHrs`) or «bu il suvarma yazılmayıb», 14px / 700 |
| K1 «Redaktə» (`pencil`, outline, min-height 44) | P:2498, P:10322 | writer → lake dialog with the values (mode «dim» when dims exist; kvIds = `_lkKvOf`) |

Empty (P:2474-2479): dashed box, `waves` 32 #0ea5e9, «Hələ göl yoxdur» 14px / 700, «Gölü əlavə edin: həcmi, necə
dolduğu, nasosun sərfi və suvardığı kvartallar.» 12.5px #475569 (the pump field it names no longer exists, §6.2).

### 6.2 Lake dialog «Yeni göl» / «Gölü redaktə et» (P:3614-3640, P:10442-10489)

Overlay rgba(15,23,42,.42) z 60 padding 20; card `.agri-modal-card` radius 16 padding 22px 24px max-width 480,
max-height 85vh; live 880 wide at 1280 (global ≥ 5 children rule, [[Land Tenure Archive Logic]] §4) and 350 at 390.
Chips `_lkChip` P:10445: min-height 44, radius 10, padding 0 13px, 12.5px / 600; on #0ea5e9 / #f0f9ff / #0369a1,
off #e2e8f0 / white / #334155.

| # | field | P:line | rule |
|---|---|---|---|
| N1 | «Ad *», placeholder «məs. Göl №1» | P:3619 | trimmed ≥ 2; duplicate in the same farm (`_nrmNm`, case-insensitive) → «Bu bağda bu adla göl artıq var.» 12px #dc2626 |
| N2 | «Bağ» select | P:3621, P:10446 | only in «Bütün bağlar» (`formFarms`); default the active farm (f1 in «Bütün bağlar»); change clears the kvartals |
| N3 | «Status» chips Aktiv · Tikilir · Plan | P:3622 | one; default Aktiv |
| N4 | «Necə dolur — bir neçəsini seçmək olar» chips | P:3623, P:10311 | multi: «Kanal / çay» (kanal), «Quyu / artezian» (quyu), «Yağış / qar» (yagis), «Başqa göldən (nasos)» (nasos) |
| N5 | «Həcm» mode chips «Həcm yazıram (m³)» · «Ölçülərdən hesabla» | P:3624 | `volMode` m3 / dim |
| N6 | m³ input, placeholder «məs. 12000», suffix «m³» | P:3625 | m3 mode |
| N7-N9 | «en, m» · «uzunluq, m» · «dərinlik, m» | P:3626, P:10448 | dim mode; line 12.5px / 600 #0369a1 «= {thou(w·l·d)} m³» or «en × uzunluq × dərinlik (m)» |
| warn | «Həcm məlumat üçündür — istəyə bağlı.» | P:3627 | amber, when the name is valid and the volume is not > 0 |
| N10 | «Suvardığı kvartallar» chips | P:3631, P:10452 | non-archived kvartals of the chosen farm, sorted by name; multi |
| N11 | «Qeyd», placeholder «istəyə görə» | P:3632 | trimmed |
| N12 | «Sil / Arxiv» (outline #fecaca / #dc2626, left) | P:3634, P:10460 | edit and role «Sahib» only → §6.3 |
| N13 | «İmtina» | P:3635 | closes |
| N14 | «Yadda saxla» | P:3636, P:10476 | #16a34a pointer when name ok and no duplicate, else #cbd5e1 not-allowed (click does nothing) |

Save (P:10476-10489): a non-empty volume / dimension (also the hidden pump and threshold) that does not parse or is
negative → toast ««{Həcm \| En \| Uzunluq \| Dərinlik \| Nasos sərfi \| Aşağı səviyyə həddi}» sahəsində rəqəm
anlaşılmadı və ya mənfidir: «{raw}».» and nothing saved. Record §1: `vol` = typed m³ or w·l·d (round 2 decimals,
null when not > 0), `dims` only in dim mode with a product > 0, `source` = labels joined « + »; pump and warnPct are
kept from the record (no inputs since N5, P:3628-3629 and P:2490 are empty). Audit module «Göllər»: new «yaradıldı»
«— → {name} · {vol m³ or «həcm yox»}[ · nasos {p} m³/saat] · {n} kvartal»; edit «redaktə» «{name}: {changes joined
« · »}» (ad, həcm, nasos, hədd, status, mənbə, kvartal count) or «{name}: qeyd». Toast «Göl əlavə edildi» / «Göl
yeniləndi».

### 6.3 Delete or archive (P:3642-3654, P:10459-10471)

`n` = legacy lake moves of the lake (cancelled too) + field-work entries with `water.lakeId` = lake (any status).
Module logs (`userIrrLog`) are not counted (P:10461, code read; prototype defect, §11). Overlay z 62, card max-width 420
(live 420 at 1280, 350 at 390).

| case | title | body | reason | button |
|---|---|---|---|---|
| n = 0 | «Gölü sil: {name}» | «Bu gölün heç bir qeydi yoxdur — tam silinir.» | none | «Sil» #dc2626 → removed; audit «silindi» «{name} → —»; toast «Göl silindi» |
| n > 0 | «Gölü arxivə göndər: {name}» | «Bu gölün {n} qeydi var (suvarma, doldurma, ölçü). Göl silinmir — arxivə gedir: siyahıdan, kvartal seçimindən və xəbərdarlıqlardan çıxır, kvartalların su tarixçəsi qalır. Arxivdən geri qaytarmaq olar.» | A1 «Səbəb *», placeholder «məs. test gölü», trimmed ≥ 3 | A3 «Arxivə göndər» #dc2626 pointer when ok, else #cbd5e1 not-allowed → `archived {who, when, reason}`; audit «arxivə göndərildi» «{name} — səbəb: {r} · {n} qeyd qalır»; toast «Göl arxivə göndərildi» |

A2 «İmtina» closes the small dialog only. Saving closes both dialogs. Handler checks `lkIsSahib` again (P:10468).

### 6.4 «Arxiv göllər» (P:2502-2514, P:10472-10474)

Shown when the scope has archived lakes. Box white border #e2e8f0 radius 14 padding 6px 16px.

| # | element | action → result |
|---|---|---|
| K2 | «▸ Arxiv göllər ({n})» / «▾ …» (13px / 700 #475569, min-height 44) | toggles `lkArchOpen` (default closed) |
| row | name 13.5px / 700; «arxiv: {when} · {who} · səbəb: {reason}» 12px #64748b | |
| K3 | «Geri qaytar» (outline, min-height 44) | Sahib only; no confirm; `archived` removed; audit «arxivdən qaytarıldı» «{name}»; toast «Göl arxivdən qaytarıldı» |

An archived lake leaves the cards, the log lake options (P:10393), the kvartal water source name (P:10696) and the
land lakes card.

## 7. Alerts and entry points from other screens

Alerts (P:10358-10360, P:14688): category «Suvarma», amber, icon `droplets`; click → `view goller, irTab qrafik`.
- running schedule, state due: «{kv} — bu gün suvarma günüdür», sub `_irRule`;
- else overdue: «{kv} — suvarma gecikib», sub «{prev} suvarma günü idi · {rule}»;
- a schedule the current user created, ended by someone else within 7 days: «{kv} — suvarma qrafikinizi {endWho}
  sonlandırdı», sub «səbəb: {reason}» (reads all `userIrrPlans`, archived and other farms too, code read).

| # | entry | P:line | action |
|---|---|---|---|
| X1 | «Göllər bölməsi →» on the land lakes card | P:886 | `view goller` (tab kept) |
| X2 | «Bu sezon su» cell of the kvartal detail | P:559-560, P:10701 | `view goller, irTab jurnal`; its hours read legacy moves + field-work water only, not module logs (P:10698) |
| X3 | alert rows | P:14688 | as above |

## 8. Legacy lake moves (dead UI since N5)

P:10490-10580 and the modals P:3655-3707 (fill «Doldurma», level «Səviyyə ölçüsü», irrigation with m³ / pump, cancel
«Qeydi ləğv et?», balance, loss, low-level alerts) have no trigger in the markup: `goFill`, `goLevel`, `goIrr`,
`cancelGo`, `allToggle`, `recent`, `lvlStr`, `balStr` are never bound (grep of the markup), and live the lake cards
show no «Doldurma» / «Səviyyə» / «Son ölçü» / «Bütün qeydlər». Surviving readers: the land lakes card «Doluluq {pct}»
from the old balance ([[Land Orchards Logic]] §8; live «Doluluq ölçü yoxdur» on QA-SEZON, «Doluluq 56%» on QA-Göl
there), `_lkKvOf` (kvartals of old irrigation moves) and the kvartal «Bu sezon su». `goIrr` (P:10531-10533) would open
Sahə işləri with the task «Suvarma», which N5 removed (P:13968). Status for the app: n-a unless the owner says
otherwise (IQ-1).

## 9. Roles (P:7864-7869, P:8585-8588, P:10312, P:10460)

`_canWriteView('goller')` = Sahib, an unknown role, or matrix value 2. Defaults (`_rolePermDefault`): Sahib 2,
Operator 2, Aqronom 1, Baxış 1, Mühasib 0 (no nav); custom roles from `cfgRolePerms`.

| role | nav | write buttons (H4-H6, R1-R4, J6, K1) | «Sil / Arxiv», «Geri qaytar» |
|---|---|---|---|
| Sahib | yes | yes | yes |
| Operator (briqadir) | yes | yes | no |
| Aqronom, Baxış, custom 1 | yes, shell banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» | hidden | hidden |
| Mühasib (default 0) | no | - | - |

The schedule end / delete and the log cancel have no extra rule: any writer ends or cancels anybody's record.

## 10. Empty and error states

Qrafik: no schedule in scope → «Hələ suvarma qrafiki yoxdur. «Yeni qrafik» ilə kvartalı, neçə gündən bir və neçə
saat suvarılacağını yazın — suvarma günü gələndə xəbərdarlıq çıxacaq.» (P:2400); schedules but none after filters /
segment → «Bu süzgəcə uyğun qrafik yoxdur. Bitmiş qrafiklər üçün «Bitmiş» seçin.» (P:2401). Jurnal §5.2. Göllər §6.1.
No request errors exist in the prototype (local storage); a read-only role's write is refused by `persistUser`.

## 11. Prototype defects (do not copy)

1. Lake delete count ignores module logs (P:10461): a lake used only by «Suvarma yaz» is hard-deleted and its journal
   rows then show an empty lake name (code read). The backend counts logs and works (`lake.repo.ts:55-62`).
2. «Bu sezon su» ignores module logs (P:10698); the backend season water includes them (W12-11).
3. `irTried` survives a reopen of the form (P:10432): the error shows before any try.
4. Due line and segment counts follow the filters, the due line even follows the segment (P:10421, P:10431).
5. Same-day warning says «Bu gün» for any date (P:10404).
6. Dimensions show with a dot (P:10319), hours with a comma.
7. The «ended by other» alert ignores the farm scope and the archived flag (P:10360).
8. Lakes empty text names a pump field that no longer exists (P:2478).

## 12. Phone layout (390)

Live: no horizontal overflow on Qrafik, Jurnal and Göllər (scrollWidth 390); tabs 44 high; dialogs 350 wide (log
dialog 358, overlay padding 16), lake dialogs 350. From the markup (not measured): the tab bar and the add button
share a wrapping row (P:2366); the filter row wraps (search `1 1 220px`, select `0 1 170px` min 140, dates, segments);
plan and journal rows wrap their buttons under the text (`flex-wrap`, text `1 1 220px` / `1 1 200px`); lake cards one
column (`min(100%,300px)`). All buttons min-height 44 except the journal «Ləğv» (40) and the segments (36).

## Live checks

2026-11-30, owner export `agri-data-2026-11-03.json`, today 30.11.2026: `SHOOMLA_OWNER_DATA=… node
scripts/parity/s4-irr/irr-proto.mjs 1280|390`, output `scripts/parity/s4-irr/out/irr-proto-1280.txt`, `-390.txt`
(fresh seeded contexts; the writes never reach the owner file).
- Quba (f1) as Sahib: «Bu gün suvarma günü yoxdur», «Aktiv (0)», «Bitmiş (1)», empty-filter text; «Bitmiş»: «Alma bağı
  · 1-ci kvartal», «Müddəti bitib», «hər gün · 2 saat», «19.10.2026-dən 22.10.2026-dək · Yaradan: Elçin Şəfa · 19.10.2026
  19:36», «Test ucundur», «Təkrarla», «Sil».
- Form: the five errors in order, preview «Suvarma günləri: 30.11.2026, 01.12.2026, 02.12.2026» (end 02.12) and «…
  03.12.2026 …» (open); saved «hər gün · 2,5 saat», chip «Bu gün suvarma günü», due line «1 kvartal bu gün
  suvarılmalıdır», buttons «Suvarıldı», «Sonlandır»; «Suvarıldı» dialog (kvartal fixed, 460 wide) → toast «Suvarma
  yazıldı», chip «Bu gün suvarılıb». End dialog stays after Escape and an outside click; «ab» grey, nothing happens;
  «  sınaq  » → toast, «Sonlandırdı: … · səbəb: sınaq». «Təkrarla» prefills `f1k1, 1, 2,5, 2026-11-30, '', ''`;
  «Sil» → «Qrafik silindi — jurnal qeydləri qalır».
- Jurnal: «2026 il: 6 suvarma işi · 6,5 saat», module and Sİ rows, «LƏĞV — Test (Elçin Şəfa)», «göl yoxdur»; log
  dialog errors «Kvartal seçin.», «Gələcək tarixə suvarma yazılmır.»; same-day warning «Bu gün bu kvartala artıq
  yazılıb: suvarma, 2,5 saat (Elçin Şəfa) — yenə yazırsınız? Saat iki dəfə sayılacaq.»; lake options «— göl yoxdur /
  bilinmir», «QA-Göl», «Testtttt»; 14 responsible names; cancel → «Suvarma qeydi ləğv edildi», year line «5 … · 4
  saat»; search «zzzz» → «Süzgəc: 0 suvarma · 0 saat», «Süzgəcə uyğun suvarma qeydi yoxdur.».
- Göllər: QA-Göl «12 000 m³», «50 × 80 × 3 m», «Kanal / çay», «Bu il suvarma 2 saat»; no move buttons; «Yeni göl»
  880 wide, save grey not-allowed, «qa-göl» → duplicate text, volume warning, dims 10 × 20 × 2,5 → «= 500 m³», saved
  «Map-Göl» «500 m³» «10 × 20 × 2.5 m»; QA-Göl «Sil / Arxiv» → «Gölü arxivə göndər: QA-Göl», «Bu gölün 5 qeydi var …»,
  «ab» grey not-allowed, «sınaq gölü» → «Göl arxivə göndərildi», «▾ Arxiv göllər (1)», «arxiv: 30.11.2026 23:42 · Elçin
  Şəfa · səbəb: sınaq gölü», «Geri qaytar» → «Göl arxivdən qaytarıldı»; Map-Göl → «Gölü sil: Map-Göl», «Bu gölün heç bir
  qeydi yoxdur — tam silinir.» → «Göl silindi».
- QA-SEZON: overdue «Gilas bağı · 2-ci kvartal», «Növbəti: 02.12.2026», «7 gündən bir · 6 saat», «Gecikib: 25.11.2026
  suvarma günü idi, iş yazılmayıb», due line «Bu gün suvarma günü yoxdur · 1 gecikmə»; expired «3 gündən bir · 4,5
  saat»; jurnal «2026 il: 3 suvarma işi · 16,5 saat» with the fertigation work Sİ-087 «6 saat»; three lakes, «QA-S Göl
  Cənub» «8 501 m³» «bu il suvarma yazılmayıb»; land card «Doluluq ölçü yoxdur · 12 000 m³».
- «Test» farm (empty): the three empty texts, «2026 il: 0 suvarma işi · 0 saat», segments «Aktiv (0)», «Bitmiş (0)».
- Roles: qa-aqronom and qa-baxis see the banner and no write buttons; qa-muhasib has no nav item; qa-operator sees
  «Yeni qrafik», «Suvarıldı», «Sonlandır», «Suvarma yaz», «Ləğv», «Yeni göl», «Redaktə».
- 390: no overflow, dialogs 350 / 358, lake dialogs 350.
- Not verified live: the alerts page texts, «Bütün bağlar» scope (farm labels, N2 select), the lake numeric-error
  toast, `irTried` reopen defect, Escape on the lake dialogs, a lake used only by module logs being hard-deleted,
  journal paging past 30 rows, the «Başlayır:» chip, a pending field-work row «gözləyir».

## Backend mapping

Backend `main` `cdf4568` (2026-11-26), read-only clone; summary `docs/backend/main-2026-11/bx1-b-fieldwork.md` §3
item 8. Units: hours as `hoursMilli` (thousandths), volume `volumeMilli` (thousandths of m³), dimensions in cm.

| prototype | backend | notes |
|---|---|---|
| Qrafik rows, segments Aktiv / Bitmiş / Hamısı, product, from, to | `GET /v1/irrigation/plans?farmId(all)&status=ACTIVE\|FINISHED\|ALL&productId&from&to&page&limit` (`irrigation-plan.controller.ts`) | row: `parcelId, parcelNo, everyDays, hoursMilli, startOn, endOn, note, status ACTIVE\|ENDED, state FUTURE\|WAIT\|DUE\|DONE\|EXPIRED\|ENDED, nextOn, overdueSince, createdById, createdAt, endedOn, endedAt, endedById, endReason`; order start ↓, id |
| chip, «Növbəti», «Gecikib: {prev}» | `state`, `nextOn`, `overdueSince` | the frontend only formats |
| due line, segment counts | `GET /v1/irrigation/plans/summary` → `active, finished, dueToday, overdue` | farm scope only, no filters |
| «Qrafiki yarat», «Təkrarla» | `POST /v1/irrigation/plans {clientUuid, farmId, parcelId, everyDays 1..365, hoursMilli 1..24000, startOn, endOn?, note? ≤500}` | no edit; repeat = new POST; 422 `3.18-plan-days` end < start, `3.10.5-fk` parcel |
| «Sonlandır» | `POST /v1/irrigation/plans/{id}/end {farmId, reason 3..200}` | 409 when already ended; UPDATE right |
| «Sil» (finished) | `DELETE /v1/irrigation/plans/{id}?farmId` | 422 `3.18-plan-finished` when running; VOID right |
| «Yaradan: {who} · {when}», «Sonlandırdı: …» | `createdById`, `createdAt`, `endedById`, `endedAt` | names from the users read |
| Jurnal rows | `GET /v1/irrigation/journal?farmId(all)&from&to&productId&parcelId&lakeId&page&limit (30)` | row `source LOG\|WORK, id, day, parcelId, parcelNo, lakeId, hoursMilli, responsibleUserId \| responsibleEmployeeId, docNo, taskTypeId, note, cancelledAt, cancelReason`; completed WATER works only (fertigation included) |
| year line, filter line | `GET /v1/irrigation/journal/summary` → `filtered {count, hoursMilli}`, `year {year, count, hoursMilli}` | cancelled logs in neither |
| «Suvarma yaz», «Suvarıldı» | `POST /v1/irrigation/logs {clientUuid, farmId, parcelId, irrigatedOn ≤ today, hoursMilli 1..24000, lakeId?, responsibleId?, note?}` | response `sameDay [{source, docNo, hoursMilli}]`; lake live and active; responsible = an active employee of the farm or a user on it (422 `3.6.5-responsible`), default the writer |
| same-day warning before save | `GET /v1/irrigation/journal?parcelId&from=day&to=day` (live rows, the frontend drops cancelled ones) | a read, no new route |
| «Ləğv» a log | `POST /v1/irrigation/logs/{id}/cancel {farmId, reason 3..200}` | VOID right; 409 when already cancelled |
| lake cards | `GET /v1/lakes?farmId&active&page` (`lake.controller.ts`) → `name, capacity, source, status PLANNED\|UNDER_CONSTRUCTION\|ACTIVE, active, volumeMilli, dimensions {widthCm, lengthCm, depthCm}, note, archiveReason, archivedAt, archivedById` | farmId required (no `all`) |
| «Suvarır», «Bu il suvarma» | `GET /v1/irrigation/lakes?farmId(all)` → `[{lakeId, yearHoursMilli, parcelIds}]` | parcels bound to the lake or with a fact from it |
| «Yeni göl» / «Redaktə» | `POST /v1/lakes {clientUuid, farmId, name ≤200, capacity?, source? text, status?, volumeMilli? or dimensions?, note? ≤500}`; `PATCH /v1/lakes/{id} {farmId, updatedAt, …}` | 422 `3.10.5-unique` duplicate name, `3.3.5-lake-volume` both volume and dims; 409 stale |
| «Arxivə göndər» / «Geri qaytar» | `PATCH /v1/lakes/{id} {active:false, archiveReason 3..200}` / `{active:true}` | needs LAKES VOID (owner by default) |
| «Sil» a lake | `DELETE /v1/lakes/{id}?farmId` | 422 R-33 `parcelCount` when a live parcel uses it, 422 `factCount` when logs or works used it |
| kvartal «Su mənbəyi» link | parcel `lakeId` (create / update parcel) | one lake per parcel |
| «Bu sezon su» | `GET /v1/irrigation/parcels/{id}/season-water` → `{seasonStartOn, count, hoursMilli}` | includes module logs |
| alerts | `irrigation_due_today`, `irrigation_overdue`, `irrigation_plan_ended_by_other` (alerts module) | texts are frontend |
| roles | IRRIGATION: Owner / Manager / Operator R C U VOID, Agronomist / Viewer R, Accountant none; LAKES: Owner FULL, Manager / Operator R C U, Agronomist R, Viewer R + export, Accountant R (`rbac-matrix.ts:156-391`); IRRIGATION needs FIELD_WORK (`grant-rules.ts:104`) | matches §9; archive / restore / delete = VOID = owner |

### Prototype features the backend lacks (backend requests, «frontend logic first»)

1. Text search on schedules and journal (F1): no `q` (journal «No text search (W12-10)»; plans none). IQ-2.
2. Schedule order «running, due first, then parcel» (backend start ↓) and counts under the active filters
   (summary takes no filters). IQ-3.
3. Day preview «Suvarma günləri: …» before save: no preview route. IQ-4.
4. Pending water works «gözləyir» in the journal and the «{k} ləğv/gözləyən» part of the filter line: the journal lists
   completed works only; the summary has no cancelled / pending count. IQ-5.
5. Lake sources as a multi-choice of four kinds (N4): backend `source` is free text. IQ-6.
6. Served parcels chosen on the lake (N10, many parcels, a parcel on several lakes): backend binds one lake per parcel
   on the parcel; no `parcelIds` on the lake write. IQ-7 (see AN-180).
7. The delete-or-archive choice and «Bu gölün {n} qeydi var» before the action: no count read; DELETE only answers
   422 with `factCount` / `parcelCount`. IQ-8.
8. Lakes of «Bütün bağlar» with farm labels: `GET /v1/lakes` needs one `farmId`. IQ-11.
9. Responsible options «users + farm staff» as one list readable by the Operator: not verified that the Operator may
   read user names (`bx1-b-fieldwork.md:79`).

### Backend features the prototype lacks

`clientUuid` retries; paging of schedules; journal filters by parcel and by lake; `sameDay` in the log answer;
optimistic lock on lake edits (409); lake `capacity` free text; volume computed from dimensions server-side; limits
(hours ≤ 24 per fact / schedule, every ≤ 365 days, note ≤ 500, reason 3..200, lake name ≤ 200); a deactivated lake
stays on its parcels (R-25); delete refused for a lake a parcel uses; season water counting module logs; the
irrigation alerts read with the caller's farms (`alert.service.ts:172`); responsible stored as user or employee id.

## Open questions (each with a default)

- IQ-1 Legacy lake moves (fill, level, balance, low-level alerts, pump m³; §8): build? Default: n-a, not built (N5,
  owner 19.10: «çıxan su ölçülə bilmir»; no trigger in the prototype; no backend route). The land card «Doluluq» then
  always shows «ölçü yoxdur».
- IQ-2 Search on Qrafik and Jurnal: a) backend request `q` on both lists, the field is built against it; b) drop the
  search. Default a.
- IQ-3 Order and counts: a) backend request: plans sorted running → due → parcel name, and `/plans/summary` with the
  list's filters; b) backend order and unfiltered counts. Default a.
- IQ-4 «Suvarma günləri» preview: a) backend request `GET /v1/irrigation/plans/preview` (first 4 days); b) the frontend
  steps the dates itself (pure date arithmetic, owner exception to «backend calculates»). Default a; the line waits
  for the route.
- IQ-5 Pending water works and the «ləğv/gözləyən» count: a) backend request (journal rows for PENDING WATER works
  with hours null, summary `cancelled` and `pending` counts); b) show what the backend gives. Default a.
- IQ-6 Lake sources: a) backend request `sources: (CANAL | WELL | RAIN | PUMP_FROM_LAKE)[]` next to `source`; b) send
  the labels joined « + » as `source` text and parse them back. Default a.
- IQ-7 Served parcels on the lake form: a) backend request `parcelIds[]` on the lake write (a served list, separate
  from the parcel's own `lakeId`, as AN-180); b) drop N10, binding only from the parcel wizard. Default a.
- IQ-8 Delete or archive: a) backend request: `factCount` and `parcelCount` on the lake read (or an impact read) so the
  dialog is chosen before the action; b) try DELETE, on 422 switch to the archive dialog. Default a.
- IQ-9 A lake bound to parcels but without facts: prototype deletes it (binding lost), backend refuses (R-33). a)
  backend rule: the dialog offers archive; b) prototype rule (backend change). Default a (no silent loss of the
  parcel's water source).
- IQ-10 Upper limits (hours ≤ 24, every ≤ 365, note ≤ 500): the prototype has no text. a) frontend checks with new
  texts for the owner to confirm, e.g. «Suvarma müddəti 24 saatdan çox ola bilməz.» (proposal, not a prototype text);
  b) only the backend 422 as a field error. Default a.
- IQ-11 Lakes in «Bütün bağlar»: a) backend request `farmId=all` on `GET /v1/lakes`; b) one read per farm. Default a.
- IQ-12 Lakes empty text names «nasosun sərfi» although the pump field is gone: a) keep verbatim; b) drop those words.
  Default a (no silent text change).
- IQ-13 Who archives / restores a lake: prototype checks the role name «Sahib»; backend checks LAKES VOID (owner by
  default, grantable). Default: the permission (same result by default).
