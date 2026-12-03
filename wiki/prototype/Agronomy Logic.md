---
type: prototype
updated: 2026-12-03
tags: [prototype, agronomy, aqronomluq, logic-map]
---
# Aqronomluq - prototype logic map

The exact logic of the «Aqronomluq» screen (view `aqronom`, app route `/agronomy`) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy): the head («Açıq: N», «N gecikmiş», «+ Tövsiyə yaz»),
the search, the recommendation cards (AQ-№, priority, derived status, structured lines, late line, linked work, fact,
evaluation, execution buttons), the observation feed, the footer, the «Yeni tövsiyə» modal (also the «Təkrar» form),
the «Tövsiyə görülüb?» modal, «İş qeydinə çevir», «Təsirli oldu» / «Təkrar lazımdır», what each write stores and which
screens read it, each role and orchard, 1280 vs phone, and what the real backend gives. Owner rule [[Working Rules]]
«Prototype logic map»: the AG slices read this page, not the prototype code; the live check stays. Every line names its
P:line (prototype), a backend file:line (repo `C:\Users\user\Desktop\Shoomla Backend`, head `cdf45683`) or a measured
value; re-check the P:lines after a new owner export.

Covered: markup P:2232-2311 (`vAqronom`), modals P:3559-3612; logic P:11817-11936 (block «A8 AQRONOMLUQ»); bindings
P:16867-16872; role flag `isAgronom` P:8515; role cells P:7858-7869; view and write gates P:8583-8593; nav P:6993;
modal CSS P:36-59; read-only banner P:285-287; `farmMatch` P:8364; `formFarms` P:7898; `finFarmOpts` P:15395; scroll
lock P:8492; links out: field work P:11026-11031, P:14113-14117, P:14241, P:15055-15107, P:16655; alerts P:14699-14700;
global search P:14329; bell P:14785, P:16879; state load P:8422-8426, P:8439.

Neighbours (not repeated here): [[Shell Logic]] (page head frame, nav, view guard, read-only banner, `M`),
[[Field Work Drawer Logic]] (the drawer «İş qeydinə çevir» opens and its `agId` prefill row),
[[Field Work Complete Materials Logic]] (completion: material row from the recommendation, the recommendation diff box, the dose from the
recommendation), [[Field Work Journal Logic]] (journal and export column «Aqronom tövsiyəsi»), [[Alerts Logic]] A20 / A21
(late and not-evaluated recommendations), [[Audit Logic]] §9 (the four Aqronomluq journal actions).

## 1. Where it lives, roles, page head

| element | P:line | value |
|---|---|---|
| nav item | P:6993 | id `aqronom`, «Aqronomluq» / «Agronomy», icon `leaf`, 7th of 12 (after Maliyyə) |
| view flag | P:16868 | `vAqronom = view === 'aqronom'` |
| shell title / sub | P:8656-8670 | no `titleMap` entry: empty title and subtitle, no page button (live, [[Shell Logic]]); the view's own head (§2) carries the title |
| read-only banner | P:285-287, P:16791 | a role whose `aqronom` cell is 1 sees «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» above the view |
| write gate | P:8587-8588 | `_cwCur = Sahib ∨ unknown role ∨ cell(aqronom) ≥ 2` |
| `agCanAdd` | P:16869 | `_cwCur`: «+ Tövsiyə yaz» |
| `agCanExec` | P:16869 | `!isAgronom ∧ _cwCur`: «İş qeydinə çevir», «Görülüb» |
| evaluation | P:11837, P:11867 | `(isAgronom ∨ role Sahib) ∧ _cwCur`: «Təsirli oldu», «Təkrar lazımdır» |
| scroll lock | P:8492 | `agAddOpen` or `agDoneAsk` locks the page scroll |
| global search | P:14329 | the header search returns nothing for an Aqronom |
| bell | P:14785, P:16879 | hidden for an Aqronom (and Operator); its click does nothing for them |

Role cells (`_rolePermDefault` P:7864-7869, overridden by `cfgRolePerms` in the owner data):

| role | P:line | `aqronom` cell | what the screen shows |
|---|---|---|---|
| Sahib | P:7864 | 2 | everything: add, execute, evaluate |
| Aqronom | P:7866 | 2 | add and evaluate; no execution buttons (`isAgronom`); its other cells: Göllər, Xəbərdarlıqlar 1, Bağlar & Torpaq, Sahə işləri 1 (QS-022, P:7859-7862) |
| Operator (briqadir) | P:7865 | 0 | no nav item; view guard P:8591-8593 sends it to the first allowed view with toast «Bu modul rolunuza açıq deyil.» |
| Mühasib | P:7867 | default 0; owner data `cfgRolePerms.Mühasib.aqronom = 1` (`ag0-owner-data.txt`) | in the owner data: nav item, read-only page (banner, no buttons) |
| Baxış | P:7868 | 1 | read-only page; a custom role starts at 0 (P:7869); owner data «QA-S Baxış» = 1 |
| Menecer | P:7858 | no such role in the prototype (`roleNamesAll` = Sahib, Operator (briqadir), Aqronom, Baxış + custom roles) | backend MANAGER: reads, executes, does not write (§12) |
| unknown role | P:8586 | sees every module, writes everything | old demo accounts |

Live per role (1280, `-1280-roles.txt`): Operator kamran and qa-operator: nav «Sahə işləri, Materiallar & Anbar, Suvarma &
Göllər», no Aqronomluq. Mühasib test: nav «İdarə paneli, Bağlar & Torpaq, Maliyyə, Aqronomluq, Texnika, Reyestr»; the page
read-only (banner, no «+ Tövsiyə yaz», no card buttons, the feed shown). qa-muhasib and qa-baxis (scope QA-SEZON, toast «Bağ
əhatəniz «QA-SEZON» ilə məhdudlaşır.»): the same read-only page, «Açıq: 1», «1 gecikmiş», AQ-008, AQ-007, AQ-009, AQ-010, no
buttons. qa-aqronom: lands on «Bağlar & Torpaq» (first allowed view), nav «Bağlar & Torpaq, Sahə işləri, Aqronomluq, Suvarma &
Göllər, Xəbərdarlıqlar»; no banner; «+ Tövsiyə yaz» shown; no «İş qeydinə çevir» / «Görülüb»; AQ-009 shows «Təsirli oldu» and
«Təkrar lazımdır»; the modal's Bağ select has only «QA-SEZON».

Orchards (P:11821, P:8364): the list is `userAgroTasks` filtered by `farmMatch(t.farm || 'f1')`: one orchard → its
recommendations; «Bütün bağlar» → every orchard's. A user with a farm scope (`scopeFarmIds`, the qa-* users, scope
QA-SEZON) cannot pick another orchard or «Bütün bağlar» ([[Shell Logic]] farm gate). The AQ number and the target list
are global (all orchards, §3, §6).

## 2. Head (markup P:2235-2238)

| element | P:line | value |
|---|---|---|
| row | P:2235 | flex, space-between, align center, gap 12, margin-bottom 14, wrap |
| title | P:2236 | «Aqronom tövsiyələri» 15px 700 `#0f172a` |
| sub | P:2236, P:11871 | «Açıq: {N} — bağ rəhbəri icra edir: «İş qeydinə çevir» və ya «Görülüb»» 12px `#64748b`, margin-top 2. N = recommendations of the orchard(s) on screen whose derived status is `open` or `work` (§4); executed («icra olunub») and closed ones do not count; the search does not change N. Live: Quba Bağı 3, QA-SEZON 1, Bütün bağlar 4, Test / Şamaxı Bağı 0 |
| late pill | P:2236, P:11836, P:16870 | only when N late > 0: «{N} gecikmiş», inline-flex, margin-top 6, 12px 700 `#92400e` on `#fffbeb`, border 1px `#fde68a`, radius 999, padding 3px 10px. N = open / work recommendations with `due < today` (live QA-SEZON and Bütün bağlar «1 gecikmiş», AQ-008) |
| «+ Tövsiyə yaz» | P:2237 | only with `agCanAdd`; min-height 44, no border, `#16a34a` / white, radius 9, padding 10px 16px, 13px 600 (live 119 × 44, `rgb(22,163,74)`); click opens the empty form (§6) |

## 3. Data: the recommendation record

| element | P:line | value |
|---|---|---|
| store | P:8422, P:11820 | `userAgroTasks` (array, newest first: every save prepends); there is no base seed: a fresh prototype has none |
| record | P:11922 | `{id: 'ag' + Date.now(), docNo: 'AQ-nnn', date: today ISO, farm, kvId, sorts?, target, mats: [{name, dose: number or null, unit}], method or null, due ISO or null, text (trimmed, may be ''), prio 'adi' / 'vacib' / 'təcili', status 'açıq', createdBy: user name, when: 'DD.MM.YYYY HH:mm'}` |
| closed | P:11934 | `status: 'görülüb', doneBy, doneWhen, doneNote` (trimmed or null) |
| evaluated | P:11844, P:11926 | `eval: {res: 'təsirli oldu' / 'təkrar lazımdır', who, when, repeat?: 'AQ-nnn'}` |
| old records | owner data | 5 records of 07.07.2026 have no `docNo`, `target`, `mats`, `method`, `due` (text only; `kvId` null = whole orchard) |
| AQ number | P:11825-11827 | every record of every orchard sorted by `id` (string compare); a record keeps its `docNo`, one without gets «AQ-{index + 1, 3 digits}»; the next number = highest trailing number + 1 (live: the 5 old records are AQ-001 .. AQ-005, the next save AQ-011). Not per orchard |
| linked work | P:11828 | field-work lines (`fwList`) with `agId === id` and status ≠ «ləğv»; the link is written by «İş qeydinə çevir» (§8) |
| targets | P:11884-11886, P:8426 | base list (9): «Alma meyvə qurdu», «Unlu şeh», «Qotur (parsha)», «Yarpaq biti», «Gənə», «Monilioz», «Mildiu (üzüm)», «Qidalanma çatışmazlığı», «Alaq otu»; then `userAgTargets` (strings, owner data «QA-S Armud psillası»), deduplicated |
| owner data | `ag0-owner-data.txt` | 10 records (8 «açıq», 2 «görülüb»); Quba Bağı AQ-001 .. AQ-006, QA-SEZON AQ-007 .. AQ-010; 4 field-work lines carry `agId` (Sİ-069, Sİ-073, Sİ-086, Sİ-087); 6 observation lines |

## 4. Derived status, lateness, evaluation due (P:11829-11846)

| value | P:line | rule |
|---|---|---|
| status | P:11829 | `status ≠ 'açıq'` → `done`; else linked lines: any «tamamlandı» or «yarımçıq» → `exec`; any other (e.g. «gözləyir») → `work`; none → `open`. `exec` and `work` are never stored |
| label / chip | P:11833 | open «açıq» `#f1f5f9` / `#475569`; work «iş qeydində» `#eff6ff` / `#1d4ed8`; exec «icra olunub» `#f0fdf4` / `#15803d`; done «görülüb» `#f0fdf4` / `#15803d` |
| late | P:11831 | status open or work ∧ `due` set ∧ `due < today` (ISO string compare). An executed recommendation is never late |
| days | P:11830 | `round((today 12:00 − day 12:00) / 86 400 000)` |
| execution day | P:11838 | the latest date of the completed / partial linked lines |
| evaluation due | P:11839 | exec ∧ no `eval` ∧ days since the execution day ≥ 5 → that number; else 0 |
| feeds alerts | P:11836, P:11846, P:14699-14700 | late → A20 «{AQ} — tövsiyə gecikib {N} gün»; evaluation due → A21 «{AQ} — nəticə qiymətləndirilməyib ({N} gün)» ([[Alerts Logic]]) |

## 5. List: search, order, cards (markup P:2239-2299, logic P:11847-11872)

### Empty state (P:2239-2245)

| element | P:line | value |
|---|---|---|
| condition | P:11872 | `agEmpty` = no recommendation in the orchard(s) on screen (search ignored) |
| block | P:2240-2243 | bg `#fff`, border 1px dashed `#cbd5e1`, radius 14, padding 30, centred; icon `leaf` 32 `#94a3b8`; «Hələ tövsiyə yoxdur» 14px 700 `#0f172a` margin-top 8; «Aqronom sahəni gəzib nə edilməli olduğunu yazır — bağ rəhbəri buradan icra edir.» 12px `#64748b` margin-top 4, line-height 1.5 |
| with it | P:2246, P:11872 | no search box; the head stays («Açıq: 0»), the feed shows if the orchard has observations, the footer stays (live Test and Şamaxı Bağı) |

### Search (P:2246-2253)

| element | P:line | value |
|---|---|---|
| box | P:2247 | shown when the list is not empty; flex, gap 8, bg `#fff`, border 1px `#e2e8f0`, radius 10, padding 0 12, min-height 44, margin-bottom 12, max-width 520 (live 520 at 1280); icon `search` 16 `#94a3b8` |
| input | P:2249 | placeholder «Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…», 13.5px, no border; each change sets `agQ` (no debounce) |
| × | P:2250 | only while the trimmed query is not empty; 18px `#64748b`, 44 × 44, no border; click `agQ = ''` |
| no hit | P:2253 | «Uyğun tövsiyə tapılmadı.» 13px `#64748b`, padding 14px 2px, when the list is not empty, the query is not blank and nothing matches |
| match | P:11847 | the trimmed lower-cased query is a substring of the lower-cased join of: AQ-№, target, text, `note`, preparation line (§5 cards), method, prio, status label, where line (orchard · kvartal · sorts), `by`, `who`, date DD.MM.YYYY, due DD.MM.YYYY |
| live | 1280 read | «AQ-006» and «aq-006» 1; «monilioz», «Test derman», «fertiqasiya» 1; «vacib» 2; «açıq» 3; «icra olunub» 2; «görülüb» 1; «3-cü kvartal» 2; «Quba» 6; «07.07.2026» 5; «11.10.2026» (due) 1; «  wdadw  » 1 (trimmed); «zzz» 0 → «Uyğun tövsiyə tapılmadı.» |
| quirks | P:11847, P:11922 | records have `createdBy`, not `by` / `who`, so the author is not searchable (live «Elçin» 0 although every card says «yazdı: Elçin Şəfa»); the close note is not searched (live «Hell oldu» 0) |

### Order (P:11848)

Rank 0 = late (open / work past due), rank 1 = other open / work, rank 2 = executed and closed; inside a rank by `date`
descending (ISO string). Equal dates: the comparator returns −1 both ways, so the order is not defined (live Quba: AQ-003,
AQ-004, AQ-005 all 07.07.2026 in that order; two saves of the same day showed AQ-011 above AQ-012). Live Quba: AQ-003,
AQ-004, AQ-005 (open), AQ-006 (exec), AQ-001 (done), AQ-002 (exec); QA-SEZON: AQ-008 (late), AQ-007, AQ-009, AQ-010.

### Card (P:2256-2297, P:11849-11870)

| element | P:line | value |
|---|---|---|
| card | P:11859 | bg `#fff`, border 1px `#fde68a` when late else `#e2e8f0`, radius 12, padding 13px 15px, column, gap 7; opacity .7 for exec and done (live `rgb(253,230,138)` AQ-008; opacity 0.7 AQ-006, AQ-001, AQ-002); cards gap 10 (P:2254) |
| line 1 | P:2257-2261 | flex, gap 8, wrap: AQ-№ 12px 700 `#0f172a` tnum; priority chip; status chip; meta 11.5px `#64748b` tnum |
| priority chip | P:11822, P:11854 | padding 2px 9px, radius 6, 10.5px 700, border 1px: «təcili» `#dc2626` / `#fef2f2` / `#fecaca`; «vacib» `#b45309` / `#fffbeb` / `#fde68a`; «adi» `#475569` / `#f8fafc` / `#e2e8f0`; unknown → «adi» colours (live these exact rgb values) |
| status chip | P:11855 | padding 2px 9px, radius 6, 10.5px 700, no border, §4 colours |
| meta | P:2261, P:11834, P:11853 | «{date DD.MM.YYYY} · {where} · yazdı: {createdBy or —}»; where = orchard label + (kvartal ? « · {product} bağı · {kvartal label}») + (sorts ? « · {sorts joined ', '}») (live «21.10.2026 · QA-SEZON · Gilas bağı · 1-ci kvartal · QA-S Regina · yazdı: Elçin Şəfa»; «07.07.2026 · Quba Bağı · yazdı: Zaur Əliyev» for a whole-orchard record) |
| structured | P:2263-2270, P:11849 | when `target` or a material exists: target 14px 700 `#0f172a` (or «—»); a wrap row gap 4px 16px, 12.5px `#334155` lh 1.5 with «Preparat: {name[ dose unit] + …}» (dose only when > 0; live «QA-S Fungisid Kaptan 250 q/100L»), «Üsul: {method or —}», «Son tarix: {due DD.MM.YYYY or —}»; labels 600 `#64748b` |
| late line | P:2271, P:11852 | «Gecikib {N} gün — son tarix {DD.MM.YYYY} idi» 12px 600 `#92400e` on `#fffbeb`, border `#fde68a`, radius 8, padding 6px 10px (live «Gecikib 36 gün — son tarix 28.10.2026 idi») |
| text | P:2272-2273 | not structured: the text as the main line 13.5px `#0f172a` 500 lh 1.55; structured with text: 12.5px `#475569` lh 1.5 under the line |
| linked work | P:2274, P:11856 | when linked lines exist: 12px 600 `#0369a1` tnum, exec «✓ icra olunub — » else «İş qeydində: », then «{Sİ-№} · {date} · {status}» joined « · » (live «✓ icra olunub — Sİ-073 · 17.10.2026 · tamamlandı») |
| fact | P:2275, P:11840-11842, P:11866 | completed / partial linked lines: «Fakt: {Sİ-№}: {material} {used} {unit}[ → {actual} {unit} ({±pct}%)] + … or «material sərfi yazılmayıb»[ · fərq səbəbi: …][ · doza səbəbi: …]», lines joined « · »; 12px `#334155` on `#f8fafc`, radius 8, padding 6px 10px. Live «Fakt: Sİ-087: QA-S Gübrə NPK 15-15-15 50 kq → 10.64 kq/ha (-96%) · doza səbəbi: QA-S ilk dövr, az doza»; «Fakt: Sİ-069: material sərfi yazılmayıb» |
| result | P:2276, P:11869 | when `eval`: «Nəticə: {res}[ → {repeat}] — {who} · {when}» 12px 700, `#15803d` for «təsirli oldu» else `#b45309` (live «Nəticə: təsirli oldu — Elçin Şəfa · 21.10.2026 18:35») |
| evaluation block | P:2277-2285, P:11867 | exec ∧ no `eval` ∧ evaluation role ∧ write: column gap 7; when due ≥ 5 days «İcradan {N} gün keçib — nəticəni qiymətləndirin» 12px 600 `#92400e`; buttons «Təsirli oldu» (border `#bbf7d0`, bg `#f0fdf4`, `#15803d`) and «Təkrar lazımdır» (`#fde68a` / `#fffbeb` / `#92400e`), min-height 44, radius 8, padding 0 14, 12.5px 700, gap 8 (§9) |
| execution buttons | P:2286-2293, P:11857 | open or work ∧ `agCanExec`: «İş qeydinə çevir» only when open (icon `clipboard-list` 14, `#bbf7d0` / `#f0fdf4` / `#15803d` 700) and «Görülüb» (icon `check` 14, `#e2e8f0` / `#fff` / `#334155` 600); min-height 44, radius 8, padding 0 14, 12.5px, gap 8. An executed recommendation has no «Görülüb»: it stays «açıq» in storage for ever |
| closed line | P:2294-2296, P:11858 | done: «✓ görülüb — {doneBy} · {doneWhen}[ · {doneNote}]» 11.5px 600 `#15803d` (live «✓ görülüb — Elçin Şəfa · 07.07.2026 16:08 · Hell oldu») |
| no click | P:2256 | the card itself has no click and no detail view; there is no edit, delete or reopen anywhere |

## 6. «Yeni tövsiyə» modal (markup P:3560-3599, logic P:11877-11927)

| element | P:line | value |
|---|---|---|
| open | P:11917-11918 | «+ Tövsiyə yaz» → form `{farm: activeFarm or 'f1' under «Bütün bağlar», kvId '', prio 'adi', text '', tgtSel '', tgtOther '', method 'çiləmə', due: today + 5 days, mats: [one empty row]}`; due is `toISOString().slice(0, 10)` of today 12:00 + 5 days (live 2026-12-08 on 2026-12-03) |
| overlay | P:3561 | fixed, inset 0, `rgba(15,23,42,.42)`, z 60, centred, padding 20; no click handler: live an outside click and Escape keep it open |
| card | P:3562, P:36-59 | `agri-modal-card`, bg `#fff`, radius 16, padding 22px 24px, max-width 540, max-height 85vh, scroll, shadow `0 24px 70px rgba(15,23,42,.28)`; global CSS: sticky head and button row, ≥ 960 px padding 0 34px with 26 px white borders and, having ≥ 5 direct children, width `min(880px, 92vw)` (live 880 × 704 .. 765 at 1280) |
| head | P:3563 | icon box 34, radius 9, `#f0fdf4`, `leaf` 18 `#16a34a`; «Yeni tövsiyə» 16px 700 (the same title for the «Təkrar» form) |
| labels | P:3565 | 12px 600 `#334155`, margin-bottom 6; required mark « *» `#dc2626`; inputs and selects min-height 44, border 1px `#e2e8f0`, radius 9, padding 0 11px, 13.5px |
| Bağ | P:3565, P:11908, P:15395, P:7898 | select of `formFarms` (the user's scope, else every orchard; live Sahib: Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2); change sets the orchard and clears kvartal and sorts. Row 1 is a grid `repeat(auto-fit, minmax(150px, 1fr))` gap 12 with Kvartal |
| Kvartal * | P:3566, P:11881 | «— kvartal seçin» + the orchard's non-archived kvartals in `kvOptsSorted` order, label «{product} bağı · {label}» (live QA-SEZON 38, Quba 8: «Alma bağı · 1-ci kvartal» .. «Şaftalı bağı · 3-cü kvartal»); change clears sorts. No «bütün bağ» option: a kvartal is required |
| Sort | P:3568, P:11900-11907 | only when the kvartal has sorts (plantings of the kvartal + its row sorts); label «Sort — bir neçəsini seçmək olar; heç biri seçilməsə bütün kvartal» (hint `#94a3b8` 500); a full-width button min-height 44, radius 8, 12.5px, text = picked sorts joined ', ' (`#0f172a`) or «Bütün sortlar (bütün kvartal)» (`#64748b`); it toggles a list (border `#e2e8f0`, radius 10, shadow, max-height 220 scroll): row «Bütün sortlar (bütün kvartal)» (✓ when none, click clears) and one row per sort (click toggles, ✓ when picked); rows min-height 44, picked `#f0fdf4` / `#15803d` 700; footer «Bağla» closes the list. Live QA-SEZON Alma 1-ci kvartal: Golden, Fuji, Gala; one pick «Golden», two «Golden, Fuji», «Bütün sortlar» back. Saved only when 1 ≤ picked < all (P:11922) |
| Hədəf (nəyə qarşı) * | P:3569-3570, P:11886-11887 | «— hədəf seçin» + targets (§3) + «Başqa (yaz) — siyahıya əlavə olunur…»; «Başqa» shows a text input placeholder «məs. Şaftalı yarpaq qıvrımı» (margin-top 8); value trimmed |
| Preparat və doza * | P:3571-3584, P:11888-11898 | hint «— çən qarışığı üçün bir neçə preparat» `#64748b` 500. Options: names of registry materials ∪ the orchard's catalogue (`userRegMats`) whose category is «gubre» (Gübrə-dərman), sorted `localeCompare(…, 'az')` (live QA-SEZON 6 «QA-S …», Quba 1 «Test derman»). None → amber note «Kataloqda «Gübrə-dərman» kateqoriyalı material yoxdur — Reyestr → Materiallar → Kateqoriya.» 12px `#92400e` on `#fffbeb` (live Şamaxı Bağı) |
| material row | P:3575-3579 | grid `minmax(0,1fr) 76px 92px auto`, gap 6: name select; dose text input `inputmode=decimal` placeholder «doza»; unit select «L/ha», «kq/ha», «ml/100L», «q/100L» (default L/ha); × (title «Sil», border `#fecaca`, `#dc2626` 16px, 44 × 44) only with ≥ 2 rows. «+ preparat» adds an empty row (dashed `#cbd5e1`, min-height 44, 12.5px 600) |
| name pick | P:11895 | dose ← catalogue `dozaN` when the dose is empty and `dozaN` > 0; unit ← catalogue `dozaU` when it is one of the four units, else the unit stays (live «QA-S Akarisid Vertimek» 75 ml/100L, «QA-S Fungisid Kaptan» 250 q/100L, «QA-S Gübrə Kalium nitrat» no dose and the previous unit kept) |
| safety line | P:3581, P:11893 | when the name is in the orchard catalogue: icon `shield-alert` 13 `#b45309`, 11.5px `#475569` on `#f8fafc`, border `#e2e8f0`, radius 8, padding 6px 9px: «PHI {n} gün (yığıma qədər)» or «PHI yazılmayıb»; « · sahəyə çıxış: əl {n} gün»; « · maşın {n} gün»; « · suvarma gözləməsi {n} saat»; « · sahəyə çıxış yazılmayıb» when neither hand nor machine (live «PHI 21 gün (yığıma qədər) · sahəyə çıxış: əl 24 gün · maşın 12 gün», «PHI yazılmayıb · sahəyə çıxış yazılmayıb») |
| Üsul | P:3585, P:11899 | chips «çiləmə», «fertiqasiya», «kök altı»: min-height 44, padding 0 14, radius 9, 13px 600; picked border `#16a34a`, `#f0fdf4` / `#15803d`, else `#e2e8f0`, `#fff` / `#334155`; a click on the picked chip clears it (live fertiqasiya on, off) |
| Son icra tarixi | P:3587 | date input; may be emptied (saved null). A past day shows «Son tarix keçmişdədir — tövsiyə dərhal «gecikmiş» görünəcək.» 12px `#92400e` margin-top 6 (live `rgb(146,64,14)`); no block |
| Prioritet | P:3588, P:11882 | select «adi», «vacib», «təcili» (default adi) |
| Qeyd | P:3591 | text input, placeholder «istəyə görə — məs. küləksiz səhər saatlarında»; trimmed at save |
| validation | P:3592, P:11911-11915 | 12px `#b91c1c` margin-top 10: two rows with the same name → ««{name}» iki dəfə seçilib — bir sətirdə saxlayın, dozanı orada yazın» (wins); else «Doldurun: {kvartal, hədəf, preparat}» naming the missing ones in that order (live on open «Doldurun: kvartal, hədəf, preparat»). Rows without a name are ignored; the dose is never required or checked |
| İmtina | P:3594, P:11919 | closes; drops a pending «Təkrar» evaluation (§9); the form is rebuilt on the next open |
| Tövsiyəni yaz | P:3595, P:16871 | ok: `#16a34a` / white / pointer; not ok: `#cbd5e1` / white / `not-allowed` (no `disabled` attribute; a click does nothing, live the modal stays) |

Save (P:11920-11927): the record of §3 with `farm` = the form orchard, `sorts` (§6), `mats` = rows with a name, dose =
`_pnum(dose) > 0 ? number : null` (live «1,5» → 1.5; «0» → null, card «Preparat: Test derman»), `method` or null,
`due` or null. Writes in one `persistUser`: the new record first; a new «Başqa» target not yet in the list is appended to
`userAgTargets` (live «  Yeni zərərverici  » → «Yeni zərərverici», then offered in the list); journal rows (newest first):
the pending evaluation row (§9), «Aqronomluq · hədəf siyahısı · — → {target}» for a new target, and «Aqronomluq · tövsiyə ·
— → {AQ} · {target} · {kvartal label} · {materials}[ · {method}][ · son tarix {DD.MM.YYYY}] · {prio}» (live «— → AQ-011 ·
Unlu şeh · 1-ci kvartal · Test derman 1.5 L/ha · çiləmə · son tarix 08.12.2026 · adi»). Toast ✓ «Tövsiyə yazıldı —
{AQ}». The modal closes. Double click: one record (live: the first click closes the modal).

## 7. «Tövsiyə görülüb?» modal (markup P:3600-3612, logic P:11928-11936)

| element | P:line | value |
|---|---|---|
| open | P:11870 | «Görülüb» on a card → `{agDoneAsk: {id}, agDoneNote: ''}` |
| overlay | P:3601 | as §6; Escape and an outside click keep it open (live) |
| card | P:3602 | max-width 400, padding 22px 24px, radius 16 (live 400 × 242 at 1280); no head icon |
| texts | P:3603-3604 | «Tövsiyə görülüb?» 16px 700; «Bağlayan şəxs profildən yazılır; istəsəniz qeyd əlavə edin (məs. hansı iş qeydi ilə görüldü).» 12.5px `#64748b` lh 1.5 |
| note | P:3605 | input placeholder «qeyd — istəyə bağlı», margin-top 12, radius 9, padding 10px 12px, 13px; optional, no limit |
| İmtina | P:3607 | closes, nothing written (live record unchanged) |
| Görülüb | P:3608, P:11933-11936 | `#16a34a` / white; always enabled: `status 'görülüb'`, `doneBy` = signed-in user, `doneWhen` = now, `doneNote` = trimmed note or null (live «   » → null; «  Sİ-090 ilə  » → «Sİ-090 ilə»); journal «Aqronomluq · görülüb · {text} → görülüb[ · {note}]» (uses `text` only: a structured record with an empty text gives « → görülüb»); toast ✓ «Tövsiyə bağlandı»; the card turns «görülüb», opacity .7, «✓ görülüb — Elçin Şəfa · 03.12.2026 21:00[ · Sİ-090 ilə]» |

## 8. «İş qeydinə çevir» (P:11860-11865)

Shown on an open recommendation for a role with `agCanExec`. Click: `view 'emeliyyatlar'`, the field-work drawer opens
with `opForm = {farm, date: today, agId: id, kvartals: [{kvartal: kvId or the orchard's first kvartal, task: structured ?
(method 'fertiqasiya' ? 'Suvarma' : 'Dərmanlama') : '', plan: structured ? 'Aqronom tövsiyəsi {AQ}: {target}[ · {materials}][
· {method}][ · {text}]' : 'Aqronom tövsiyəsi: {text}', sorts, sort (when one), fert (fertigation)}], workers: [the first
non-monthly worker, 4 people, the orchard's rate or 25, 'Kişi']}` (details: [[Field Work Drawer Logic]]). Nothing is
written on the recommendation; the link is the saved line's `agId`, after which the card shows «iş qeydində» (line
«gözləyir») or «icra olunub» (line completed). Live (`-1280-write.txt` W5, W6): page head «Sahə işləri», drawer «Yeni
əməliyyat»; AQ-005 (text only): orchard Quba Bağı, date today, kvartal «Alma bağı · 1-ci kvartal» (the orchard's first,
the record has none), task empty, plan «Aqronom tövsiyəsi: dwawdwa», workers «Həmyəlidən gələnlər» 4 × 25; AQ-008
(structured): QA-SEZON, «Gilas bağı · 1-ci kvartal», task «Dərmanlama», «Sort: QA-S Regina», plan «Aqronom tövsiyəsi
AQ-008: Unlu şeh · QA-S Fungisid Kaptan 250 q/100L · çiləmə», workers «QA-S Dəvəçi briqadası» 4 × 25. Escape does not
close the drawer; its head × does.

## 9. Evaluation («Təsirli oldu» / «Təkrar lazımdır», P:11843-11845)

| element | P:line | value |
|---|---|---|
| Təsirli oldu | P:11844 | `eval = {res: 'təsirli oldu', who, when}`; journal «Aqronomluq · nəticə · {AQ} · {target or text} → təsirli oldu»; toast ✓ «Nəticə yazıldı — {AQ}» (live AQ-006: «Nəticə: təsirli oldu — Elçin Şəfa · 03.12.2026 21:00», buttons gone) |
| Təkrar lazımdır | P:11845 | writes nothing yet: opens «Yeni tövsiyə» prefilled `{farm, kvId, sorts, target (list value, or «Başqa» + text when it is not in the list), method or 'çiləmə', prio 'vacib', text 'Təkrar: {AQ}', mats copied (dose as text, unit or L/ha) or one empty row}`, due today + 5, and remembers `agEvalPend = id` |
| its save | P:11925-11926 | the new record (§6) and on the old one `eval = {res: 'təkrar lazımdır', who, when, repeat: new AQ}`; journal row «Aqronomluq · nəticə · {AQ} · {target} → təkrar lazımdır ({new AQ})» above the «tövsiyə» row; the old card shows «Nəticə: təkrar lazımdır → {new AQ} — …» in `#b45309` |
| its İmtina | P:11919 | nothing written (owner 17.10: «× / Ləğv → heç nə yazılmır»); the buttons stay |
| live | W7 | AQ-009 «Təkrar lazımdır»: form QA-SEZON, «Alma bağı · 2-ci kvartal», «Qidalanma çatışmazlığı», «QA-S Gübrə NPK 15-15-15» 300 kq/ha, fertiqasiya, due 2026-12-08, «vacib», «Təkrar: AQ-009»; İmtina → `eval` still none; save → AQ-013, toast «Tövsiyə yazıldı — AQ-013», AQ-009 `eval {res 'təkrar lazımdır', repeat 'AQ-013'}`, journal «nəticə · AQ-009 · Qidalanma çatışmazlığı → təkrar lazımdır (AQ-013)» then «tövsiyə · — → AQ-013 · …»; head «Açıq: 2» |

## 10. Observation feed (markup P:2300-2307, logic P:11873-11876)

| element | P:line | value |
|---|---|---|
| rows | P:11874 | field-work lines with `obs`, status not «gözləyir» / «ləğv» («yarımçıq» counts), of the orchard(s) on screen; the first 8 in journal storage order (no sort) |
| card | P:2301 | bg `#fff`, border `#e2e8f0`, radius 14, overflow hidden, margin-top 18; hidden with no row |
| head | P:2302 | padding 13px 18px, border-bottom `#f1f5f9`, 14px 600, icon `eye` 15 `#2563eb`: «Müşahidə lenti» + « — skautinq işlərinin son nəticələri» 12px 500 `#64748b` |
| row | P:2304 | padding 10px 18px, border-top `#f8fafc`; «{date} · {Sİ-№} · {block}» 11.5px `#94a3b8` tnum; the result (`actual` or «—») 12.5px `#334155` lh 1.5 margin-top 3 |
| live | 1280 read | Quba: Sİ-064 23.09.2026 (yarımçıq) «dwadqd», Sİ-044, Sİ-037, Sİ-036, Sİ-034; QA-SEZON: «03.05.2026 · Sİ-081 · Şaftalı bağı · 1-ci kvartal» «QA-S Şaftalı: yarpaq qıvrımı 5% ağacda, müalicə tövsiyə olunur»; Test, Şamaxı Bağı: none |

## 11. Footer, phone, other screens

- Footer (P:2308): flex, gap 7, margin-top 14, 11px `#94a3b8` lh 1.5, icon `info` 13: «Aqronom (aqronom@agroshefa.az)
  YALNIZ bu səhifəni görür — tövsiyə yazır, müşahidə lentinə baxır; icra («İş qeydinə çevir» / «Görülüb») bağ
  rəhbərindədir. Rol icazələri backend-də sərtləşəcək (R-21).» Shown to every role. The claim «YALNIZ bu səhifəni görür»
  is out of date: QS-022 gave the Aqronom Bağlar & Torpaq and Sahə işləri (P:7859-7866).
- 1280: view 984 wide, cards 984, search box 520, no page overflow (live).
- Phone 390 (live `-390-read.txt`): view and cards 362, search box 362 (the 520 cap does not bind), «+ Tövsiyə yaz» 119 ×
  44, the new-recommendation modal 350 wide (one column, the material grid keeps 76 / 92 px dose / unit), no page overflow
  (document 390). No layout switch in the code: the view is the same markup at every width (no `M` branch in P:2232-2311).
- Other screens that read the records: field-work completion (material row and dose from the recommendation, the
  recommendation diff box, P:11026-11031, P:15055-15107), the REI planned-line warning naming the AQ (P:14113-14117), the
  field-work export column «Aqronom tövsiyəsi» (P:14241), alerts A20 / A21 (P:14699-14700). A new field-work line opened
  from the page button never carries `agId` (P:16655).

## Live checks

2026-12-03, owner export `agri-data-2026-11-03.json`, prototype served from `sources/` on 8090:
`scripts/parity/ag/ag0-agronomy-proto.mjs` (outputs in `scripts/parity/ag/out/`: `-1280-read.txt` Sahib head, cards,
search, orchards, modal fields, sort list, preparations, method, due; `-1280-write.txt` saves, new target, «Görülüb»,
«Təsirli oldu», «İş qeydinə çevir», «Təkrar lazımdır»; `-1280-roles.txt` six roles; `-390-read.txt`, `-390-roles.txt`
the same at 390), `ag0-owner-data.mjs` (the owner data facts, `ag0-owner-data.txt`). Everything marked «live» above is
from these files.

Not verified live: the duplicate-preparation line at 1280 (the 1280 read ran before a script fix; seen at 390: ««QA-S
Akarisid Vertimek» iki dəfə seçilib — bir sətirdə saxlayın, dozanı orada yazın»); roles at 390 (the phone menu blocked the
nav click after the first role, the same as in [[Audit Logic]]; 1280 covers them); the «iş qeydində» (work) state (no
linked line is «gözləyir» in the owner data); a structured record with an empty text closed by «Görülüb» (the journal
diff « → görülüb» is read from P:11935, not seen); the read-only write refusal (no role sees a write button without
write); a record with an unknown `prio` (none in the owner data).

## 12. What the app gets from the backend (not frontend formulas)

Backend `src/modules/agronomy/` (live `scripts/parity/ag/out/ag0-backend.txt`, demo orchard «Demo Bağı», empty before the
probe; the probe left 2 records: one DONE by Menecer, one OPEN by Sahib):

| route | backend | rule |
|---|---|---|
| `GET /v1/agro-tasks?farmId=&status=&priority=&page=&limit=` | `controllers/agro-task.controller.ts:28-40`, `@Requires(NavModule.AGRONOMY, READ)`, query `agro-task-list-query.dto.ts:8-18` | `farmId` required (missing → 403 «You have no access to this farm», not a uuid → 422, live); `status` OPEN / DONE, `priority` NORMAL / IMPORTANT / URGENT (other → 422); `limit` ≤ 100 (101 → 422); any other param → 422 «property q should not exist» (live). Order: status (OPEN first), `taskDate` DESC, `createdAt` DESC, id (`repos/agro-task.repo.ts:51-58`). `meta.total` with `status=OPEN` = the «Açıq: N» count (dto :9) |
| `POST /v1/agro-tasks` | controller :42-54, `@Requires(AGRONOMY, CREATE)`, body `create-agro-task-request.dto.ts:9-37`, service `agro-task.service.ts:56-98` | `{clientUuid, farmId, parcelId?, text, priority?}`; text trimmed 5..200 (`agronomy.constant.ts:17-21`; «  abcd  » → 422, live); parcel must be a live ACTIVE parcel of the farm or null = whole farm (422 `rule '3.10.5-fk'`, live); priority default NORMAL; `taskDate` = the farm's day; same `clientUuid` → the same record (201, live). `target`, `mats`, `due` → 422 «property … should not exist» (live) |
| `POST /v1/agro-tasks/{id}/done` | controller :56-74, `@Requires(AgronomySubject.EXECUTION, UPDATE)`, body `done-agro-task-request.dto.ts:8-19`, service :105-132 | `{farmId, doneNote?}` (trimmed, ≤ 200, blank = null; 201 chars → 422, live); OPEN → DONE once; again → 409 `STALE_UPDATE` `rule '3.0.4-2'` (live); another farm's id → 404 |
| response | `agro-task-response.dto.ts:9-39` | `{id, createdAt, updatedAt, farmId, parcelId, text, priority, status, taskDate, authorName, doneByName, doneAt, doneNote}` (live sample in `ag0-backend.txt`) |
| journal | service :87-94, :119-129, `agronomy.constant.ts:7-10` | `agro_task_created` (diff parcelId, text, priority, taskDate), `agro_task_done` (diff status, doneNote), module `agronomy` (live) |

Roles (`auth/models/rbac/rbac-matrix.ts`): OWNER :142 AGRONOMY FULL, :144 EXECUTION READ + UPDATE; ACCOUNTANT :189-190
NONE (403, live); MANAGER :238 READ, :240 EXECUTION (create 403, done 200, live); AGRONOMIST :286 READ + CREATE, :288
EXECUTION NONE (done 403, live); OPERATOR :334-335 NONE (403, live); VIEWER :381 READ, :382 NONE (create 403, live). The
AGRONOMIST row is provisional (`RBAC_PENDING` :443-444). The Aqronom reads `GET /v1/parcels` (live 200) and the farm list
from `GET /v1/auth/me` (vault 3.11.8 «Bağ referens-oxusu»).

| element | backend field / route | note |
|---|---|---|
| list, orchard | `GET /v1/agro-tasks?farmId` | «Bütün bağlar» (every orchard's cards): no such call: api-need (to file) a list without `farmId` over the user's scope, or one call per orchard merged by the app |
| «Açıq: N» | `meta.total` of `status=OPEN` | the prototype N excludes executed ones (derived); the backend has no derived state |
| late, «N gecikmiş», late line | none | needs `due` (api-need, structured fields) |
| AQ-№ | none (vault 3.11.2 «Sənəd № YOXDUR») | api-need (to file) `docNo` AQ series, or the owner drops it (Q2) |
| priority | `priority` NORMAL / IMPORTANT / URGENT | app labels «adi» / «vacib» / «təcili» |
| status chip | `status` OPEN / DONE | «iş qeydində» / «icra olunub»: api-need (to file) linked work lines per record (`recommendationId` on the work line, AN-75) with Sİ-№, date, status, or a derived `state` |
| meta line | `taskDate`, `parcelId` (name from `GET /v1/parcels`), `authorName` | orchard label from the farm list; sorts: none (api-need) |
| target, preparations + dose + unit, method, due, sorts | none (422 «should not exist», live) | api-need (to file): structured fields `target`, `materials [{materialId or name, dose, unit}]`, `method` (SPRAY / FERTIGATION / ROOT), `dueDate`, `sorts []`; text optional when structured (today text ≥ 5 required) |
| target list + «Başqa» additions | none | api-need (to file) an organisation target catalogue (base 9 + additions, a journal row on add) |
| preparation options, safety line | materials catalogue (Gübrə-dərman category, PHI / REI / wash fields) | which route gives category + PHI / REI to the Aqronom: not verified here (BR-14, `FINAL-2026-12.md:1049`) |
| kvartal options | `GET /v1/parcels?farmId` (live 200 for the Aqronom) | label from product + position |
| sort options | not verified | plantings of a parcel (the Aqronom's plantings read: not verified) |
| fact line | none | api-need (to file) per linked line: used materials, actual dose and deviation %, dose / diff reasons (AN-75) |
| evaluation | none | api-need (to file) `POST /v1/agro-tasks/{id}/evaluation {result EFFECTIVE / REPEAT, repeatOf}` + `eval {result, byName, at, repeatDocNo}` in the row; roles Sahib + Aqronom; journal `nəticə` |
| «Görülüb» | `POST …/done {farmId, doneNote}` | `doneByName`, `doneAt` (app formats), `doneNote`; 409 → the card is already closed (refetch) |
| «İş qeydinə çevir» | none (vault 3.11.3 `to-work-entry` not built, owner 2026-09-30: the frontend fills it) | the app prefills the drawer; the saved work line must carry `recommendationId` (AN-75) |
| search | none (`q` → 422, live) | the app filters the loaded rows, or api-need (to file) `q` |
| observation feed | field-work lines with observation, completed / partial, newest 8 | route and the Aqronom's read of it: not verified in this probe (BR-14 says the Aqronom reads field work, `FINAL-2026-12.md:1049`) |
| A20 / A21 alerts | none (Q634 a: with this module) | need `due` and the evaluation state |

Prototype features the backend lacks (front-logic-first: the feature stays, the request goes to backend document 2):
structured fields (target, preparations with dose and unit, method, due date, sorts), the AQ number, the target list,
the derived «iş qeydində» / «icra olunub» states with the linked lines and the fact line, lateness, the evaluation with
«Təkrar», the list over «Bütün bağlar», search.

## Open questions for the owner (proposed, not filed)

- Q1 Structured recommendation (P:3564-3591: kvartal, target, preparations, method, due, sorts; backend: text +
  priority + optional parcel only): a) build the prototype form, backend request for the fields; b) text-only like the
  backend. Default a (front-logic-first).
- Q2 AQ number (P:11825-11827; vault 3.11.2 «Sənəd № YOXDUR»): a) keep AQ-№ (backend request); b) no number. Default a.
- Q3 Kvartal (prototype required; backend optional = whole orchard; 5 old prototype records have none): a) required as
  the prototype; b) optional with «— bütün bağ». Default a.
- Q4 Text (prototype optional «Qeyd»; backend `text` ≥ 5 required): a) optional when the structured fields are given
  (backend request); b) required ≥ 5. Default a.
- Q5 Evaluation «Təsirli oldu» / «Təkrar lazımdır» (P:11843-11845; no backend): a) build with a backend request; b) leave
  out. Default a.
- Q6 Escape and outside click on both modals (prototype: neither closes, live): a) same; b) Escape closes. Default a.
- Q7 Search haystack (P:11847: the author and the close note are not found, live «Elçin» 0): a) also match the author
  and the note; b) as the prototype. Default a.
- Q8 «Bütün bağlar» (prototype: every orchard's cards; backend: `farmId` required): a) backend request for the scope
  list; b) one call per orchard. Default a.
