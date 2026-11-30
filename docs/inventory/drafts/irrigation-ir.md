# Inventory: Suvarma & Göllər (irrigation) - the whole module (IR1 .. IR3)

Status: draft (IR1 built 2026-12-01; IR2 Qrafik and IR3 Göllər to build)
Prototype: P:2362-2517 (view), P:3614-3707 (lake modals), P:10310-10587 (logic), P:7847-7849, P:7615-7629,
P:7864-7869, P:8585-8588, P:14687-14688, P:6994 (nav)
Gate: docs/inventory/gates/irrigation-ir.md

Map: `wiki/prototype/Irrigation Logic.md` (67 elements, ids H1 .. X3 below in brackets). Owner Q590 (2026-12-01, not
answered: built on its defaults): IQ-1 lake moves n-a; IQ-2 .. IQ-8 and IQ-11 kept in the frontend and requested (BR-81,
AN-315 .. AN-323); IQ-9 archive a lake bound to parcels; IQ-10 frontend upper limits with proposed texts; IQ-12 the empty
text verbatim; IQ-13 the archive right by permission. Owner decision 7a (2026-11-30, `MORNING_QUESTIONS.md:3293`): no
irrigation without field-work read. Backend `main` `cdf4568` (read-only clone, paths under its `src/modules/irrigation/`).

Columns: status = the outcome (IR1 rows final; IR2 / IR3 rows the planned outcome, ref «IR2» / «IR3» until built).

## Page, tabs, roles

| id   | element                                                                                                                | prototype                           | status | ref                                                                | slice                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------ | ------------------------------------------------------------------ | --------------------------------- |
| I-1  | Nav item «Suvarma & Göllər», icon `waves`                                                                              | P:6994                              | built  | src/app/layout/navItems.ts:27                                      | IR1                               |
| I-2  | Title «Suvarma & Göllər» 22 / 700                                                                                      | P:2365                              | built  | src/features/irrigation/components/IrrigationView.tsx:47           | IR1                               |
| I-3  | Sub «Suvarma qrafiki, suvarma jurnalı və göllər — ölçü saatla»                                                         | P:2365                              | built  | src/features/irrigation/components/IrrigationView.tsx:47           | IR1                               |
| I-4  | [H1] tab «Suvarma qrafiki» (default tab)                                                                               | P:2367, P:10324                     | built  | src/features/irrigation/components/IrrigationView.tsx:56           | IR1 (content IR2)                 |
| I-5  | [H2] tab «Jurnal»                                                                                                      | P:2367, P:10417                     | built  | src/features/irrigation/components/IrrigationView.tsx:56           | IR1                               |
| I-6  | [H3] tab «Göllər»                                                                                                      | P:2367, P:10417                     | built  | src/features/irrigation/components/IrrigationView.tsx:56           | IR1 (content IR3)                 |
| I-7  | Tab style: min-height 44, 13.5px, active 700 ink + 2px green bottom border, else 500 muted                             | P:10416                             | built  | src/features/irrigation/components/IrrigationView.tsx:56           | IR1                               |
| I-8  | Qrafik and Göllər tab content until IR2 / IR3: the module placeholder text «Bu modul növbəti mərhələdə qurulacaq.»     | P:2375, P:2473                      | built  | src/features/irrigation/components/IrrigationView.tsx:100          | IR1 (replaced in IR2 / IR3, Q590) |
| I-9  | [H4] «Yeni qrafik» (Qrafik tab, writer)                                                                                | P:2369                              | built  | IR2                                                                | IR2                               |
| I-10 | [H5] «Suvarma yaz» (Jurnal tab, writer, a farm picked)                                                                 | P:2370, P:10414                     | built  | src/features/irrigation/components/IrrigationView.tsx:80           | IR1                               |
| I-11 | [H6] «Yeni göl» (Göllər tab, writer)                                                                                   | P:2371                              | built  | IR3                                                                | IR3                               |
| I-12 | Shell «+» header button hidden on this view                                                                            | P:16791                             | n-a    | the app shell has no «+» header button (src/app/layout/TopBar.tsx) | IR1                               |
| I-13 | Read-only banner «Bu modulda rolunuz yalnız baxışdır — …» (Aqronom, Baxış, a «Baxır» level)                            | P:8587, P:7864-7869                 | built  | src/features/irrigation/components/IrrigationView.tsx:48           | IR1                               |
| I-14 | Roles: Sahib / Menecer / Operator write; Aqronom / Baxış read; Mühasib no nav                                          | P:7864-7869, P:10312                | built  | src/features/irrigation/permissions.ts:12                          | IR1                               |
| I-15 | Decision 7a: no irrigation without field-work read (nav, route)                                                        | P:7864 (prototype has no such rule) | built  | src/features/auth/permissions.ts:117                               | IR1                               |
| I-16 | «Bütün bağlar»: view only, rows of every farm, a notice why (owner OQ-2 c, Q407 b pattern; the prototype writes to f1) | P:10393, P:10380                    | built  | src/features/irrigation/components/IrrigationView.tsx:52           | IR1                               |
| I-17 | Tab kept on a farm switch; filters kept while the page lives (farm-bound filters reset)                                | P:10324, map §1                     | built  | src/features/irrigation/components/IrrigationView.tsx:35           | IR1                               |
| I-18 | Phone 390: tab bar and the add button wrap, no overflow                                                                | P:2366, map §12                     | built  | src/features/irrigation/components/IrrigationView.tsx:56           | IR1                               |

## Filter bar (shared by Qrafik and Jurnal, P:2377-2383 / P:2454-2459)

| id   | element                                                                                                                                  | prototype                                                           | status   | ref                                                       | slice |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------- | --------------------------------------------------------- | ----- |
| I-19 | [F1] search «Axtar: kvartal, məsul, qeyd, göl…» on the Jurnal, sent as `q` (no backend `q`, IQ-2)                                        | P:2455, P:10383                                                     | api-need | AN-315                                                    | IR1   |
| I-20 | [F1] search on Qrafik                                                                                                                    | P:2378, P:10342                                                     | api-need | AN-315                                                    | IR2   |
| I-21 | [F2] product select «Bütün bağlar» + «{product} bağı» (products of the scope's active kvartals, sorted «az»)                             | P:2456, P:10424                                                     | built    | src/features/irrigation/components/JournalFilters.tsx:131 | IR1   |
| I-22 | [F3 / F4] dates «Başlanğıc tarix» — «Son tarix»                                                                                          | P:2457                                                              | built    | src/features/irrigation/components/JournalFilters.tsx:142 | IR1   |
| I-23 | [F5] «Təmizlə» when a filter is set: clears them and the paging                                                                          | P:2458, P:10426                                                     | built    | src/features/irrigation/components/JournalFilters.tsx:160 | IR1   |
| I-24 | Kvartal and lake filters (backend `parcelId`, `lakeId`; not in the prototype, brief IR1): «{Term}: hamısı», «Göl: hamısı», one farm only | P:10383 (backend extra, map «Backend features the prototype lacks») | built    | src/features/irrigation/components/JournalFilters.tsx:138 | IR1   |
| I-25 | [F6 .. F8] segments «Aktiv ({n})» · «Bitmiş ({n})» · «Hamısı» (counts under the filters, IQ-3)                                           | P:2382, P:10427                                                     | api-need | AN-316                                                    | IR2   |

## Qrafik tab (IR2)

| id   | element                                                                                                               | prototype          | status   | ref    | slice |
| ---- | --------------------------------------------------------------------------------------------------------------------- | ------------------ | -------- | ------ | ----- |
| I-26 | Due line «{n} kvartal bu gün suvarılmalıdır» / «Bu gün suvarma günü yoxdur» · «{o} gecikmə» (under the filters, IQ-3) | P:2376, P:10431    | api-need | AN-316 | IR2   |
| I-27 | Row order running → due → kvartal (backend start ↓, IQ-3)                                                             | P:10346            | api-need | AN-316 | IR2   |
| I-28 | Row kvartal «{product} bağı · {label}»                                                                                | P:2404             | built    | IR2    | IR2   |
| I-29 | State chip (Bu gün suvarma günü / Bu gün suvarılıb / Növbəti / Başlayır / Müddəti bitib / Sonlandırılıb)              | P:10347            | built    | IR2    | IR2   |
| I-30 | Rule «hər gün» / «{N} gündən bir» · «{h} saat»                                                                        | P:2405, P:10336    | built    | IR2    | IR2   |
| I-31 | Period and meta «{start}-dən {end}-dək» / «… · bitmə tarixi yoxdur» · «Yaradan: {who} · {when}»                       | P:2406, P:10348    | built    | IR2    | IR2   |
| I-32 | Note line                                                                                                             | P:2407             | built    | IR2    | IR2   |
| I-33 | Overdue «Gecikib: {prev} suvarma günü idi, iş yazılmayıb»                                                             | P:2408, P:10349    | built    | IR2    | IR2   |
| I-34 | Ended «Sonlandırdı: {who} · {when} · səbəb: {reason}»                                                                 | P:2409, P:10350    | built    | IR2    | IR2   |
| I-35 | [R1] «Suvarıldı» → log dialog with the kvartal fixed (shares IR1 dialog)                                              | P:2411, P:10356    | built    | IR2    | IR2   |
| I-36 | [R2] «Təkrarla» → form prefilled                                                                                      | P:2412, P:10354    | built    | IR2    | IR2   |
| I-37 | [R3] «Sil» (finished) → delete dialog                                                                                 | P:2413             | built    | IR2    | IR2   |
| I-38 | [R4] «Sonlandır» (running) → end dialog                                                                               | P:2414             | built    | IR2    | IR2   |
| I-39 | Form panel «Yeni suvarma qrafiki»                                                                                     | P:2384-2386        | built    | IR2    | IR2   |
| I-40 | [P1] «Kvartal *» select «— kvartal seçin»                                                                             | P:2388             | built    | IR2    | IR2   |
| I-41 | [P2] «Neçə gündən bir *» placeholder «1 = hər gün»                                                                    | P:2389             | built    | IR2    | IR2   |
| I-42 | [P3] «Neçə saat *» placeholder «məs. 2»                                                                               | P:2390             | built    | IR2    | IR2   |
| I-43 | [P4] «Başlama *» (default today)                                                                                      | P:2391             | built    | IR2    | IR2   |
| I-44 | [P5] «Bitmə (istəyə bağlı)»                                                                                           | P:2392             | built    | IR2    | IR2   |
| I-45 | [P6] «Qeyd (istəyə bağlı)» placeholder «məs. aqronom tövsiyəsi — isti havada»                                         | P:2393             | built    | IR2    | IR2   |
| I-46 | [P7] «Ləğv et»                                                                                                        | P:2397             | built    | IR2    | IR2   |
| I-47 | [P8] «Qrafiki yarat» grey / green                                                                                     | P:2397, P:10433    | built    | IR2    | IR2   |
| I-48 | Form errors (five, in order, after a try)                                                                             | P:10365            | built    | IR2    | IR2   |
| I-49 | Upper limits every ≤ 365, hours ≤ 24, note ≤ 500 (IQ-10 a, proposed texts)                                            | P:10365 (no limit) | built    | IR2    | IR2   |
| I-50 | Preview «Suvarma günləri: …» (IQ-4, no preview route)                                                                 | P:10435            | api-need | AN-317 | IR2   |
| I-51 | Save toast «Suvarma qrafiki yaradıldı»                                                                                | P:10369            | built    | IR2    | IR2   |
| I-52 | Delete dialog «Qrafiki sil», line, body                                                                               | P:2418-2422        | built    | IR2    | IR2   |
| I-53 | [D1] «Bağla»                                                                                                          | P:2420             | built    | IR2    | IR2   |
| I-54 | [D2] «Sil» → toast «Qrafik silindi — jurnal qeydləri qalır»                                                           | P:2420, P:10372    | built    | IR2    | IR2   |
| I-55 | End dialog «Qrafiki sonlandır», line, note                                                                            | P:2423-2426        | built    | IR2    | IR2   |
| I-56 | [E1] «Səbəb *» placeholder «məs. havalar düzəldi, yağış başladı»                                                      | P:2425             | built    | IR2    | IR2   |
| I-57 | [E2] «Bağla»                                                                                                          | P:2427             | built    | IR2    | IR2   |
| I-58 | [E3] «Sonlandır» → toast «Qrafik sonlandırıldı — xəbərdarlıq çıxmayacaq»                                              | P:2427, P:10376    | built    | IR2    | IR2   |
| I-59 | Empty «Hələ suvarma qrafiki yoxdur. …» / no match «Bu süzgəcə uyğun qrafik yoxdur. …»                                 | P:2400-2401        | built    | IR2    | IR2   |

## Jurnal tab (IR1)

| id   | element                                                                                             | prototype                | status   | ref                                                   | slice |
| ---- | --------------------------------------------------------------------------------------------------- | ------------------------ | -------- | ----------------------------------------------------- | ----- |
| I-60 | Year line «{YYYY} il: {n} suvarma işi · {h} saat» (unfiltered summary `year`; hours to one decimal) | P:2453, P:10438          | built    | src/features/irrigation/components/JournalTab.tsx:63  | IR1   |
| I-61 | Filter line «Süzgəc: {n} suvarma · {h} saat» when a filter is set (filtered summary)                | P:2460, P:10428          | built    | src/features/irrigation/components/JournalTab.tsx:80  | IR1   |
| I-62 | « · {k} ləğv/gözləyən» part of the filter line (no cancelled / pending count, IQ-5)                 | P:10428                  | api-need | AN-318                                                | IR1   |
| I-63 | Rows day ↓ (backend day ↓, id ↑)                                                                    | P:10381                  | built    | src/features/irrigation/components/JournalTab.tsx:99  | IR1   |
| I-64 | LOG row: kvartal; «{date} · Suvarma · {note or «qeyd yoxdur»} · məsul: {resp}»                      | P:2465, P:10384          | built    | src/features/irrigation/components/JournalRow.tsx:35  | IR1   |
| I-65 | Cancelled LOG row: «LƏĞV — {reason}», hours grey line-through, no «Ləğv»                            | P:10384                  | built    | src/features/irrigation/components/JournalRow.tsx:55  | IR1   |
| I-66 | «({who})» of the cancelled LOG row (the journal row has no `cancelledById`)                         | P:10384                  | api-need | AN-319                                                | IR1   |
| I-67 | WORK row: «{date} · {docNo} · {type} · məsul: {resp or —}», no «Ləğv»                               | P:2465, P:10385-10387    | built    | src/features/irrigation/components/JournalRow.tsx:34  | IR1   |
| I-68 | Pending WORK row «gözləyir» (journal lists completed works only, IQ-5)                              | P:10386                  | api-need | AN-318                                                | IR1   |
| I-69 | Lake cell: name, «göl yoxdur»                                                                       | P:2466, P:10384, P:10387 | built    | src/features/irrigation/components/JournalRow.tsx:50  | IR1   |
| I-70 | Hours cell «{h} saat» (comma, no rounding)                                                          | P:10384, P:10386         | built    | src/features/irrigation/components/JournalRow.tsx:55  | IR1   |
| I-71 | Responsible names: me and the farm's staff by id; another user «—» (no user-name read)              | P:10384, P:10395         | api-need | AN-299                                                | IR1   |
| I-72 | [J6] «Ləğv» (title «Ləğv et», min-height 40): a live LOG row, writer                                | P:2467                   | built    | src/features/irrigation/components/JournalRow.tsx:67  | IR1   |
| I-73 | No match «Süzgəcə uyğun suvarma qeydi yoxdur.»                                                      | P:2461                   | built    | src/features/irrigation/components/JournalTab.tsx:94  | IR1   |
| I-74 | Empty «Hələ suvarma yazılmayıb. «Suvarma yaz» və ya qrafikdə «Suvarıldı» ilə yazın.»                | P:2462                   | built    | src/features/irrigation/components/JournalTab.tsx:92  | IR1   |
| I-75 | [J7] «Daha 30 göstər ({rest} qalıb)», pages of 30                                                   | P:2469, P:10439          | built    | src/features/irrigation/components/JournalTab.tsx:115 | IR1   |
| I-76 | A failed journal read: error state with retry (no prototype state, local storage)                   | P:2463 (map §10)         | built    | src/features/irrigation/components/JournalTab.tsx:89  | IR1   |

## «Suvarma yaz» dialog (IR1; P:2430-2444, P:10391-10404)

| id   | element                                                                                                                                       | prototype                | status   | ref                                                                        | slice |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- | -------------------------------------------------------------------------- | ----- |
| I-77 | Dialog frame 460, title «Suvarma yaz»                                                                                                         | P:2430-2431              | built    | src/features/irrigation/components/LogDialog.tsx:109                       | IR1   |
| I-78 | [L1] «Kvartal *» select «— kvartal seçin» + active kvartals (free mode); change clears the lake                                               | P:2433, P:10414          | built    | src/features/irrigation/components/LogDialog.tsx:139                       | IR1   |
| I-79 | [L1] fixed kvartal name (opened from a schedule «Suvarıldı»)                                                                                  | P:2432                   | built    | IR2                                                                        | IR2   |
| I-80 | [L2] «Tarix *» default today                                                                                                                  | P:2435                   | built    | src/features/irrigation/components/LogDialog.tsx:153                       | IR1   |
| I-81 | [L3] «Neçə saat *» decimal text, comma accepted                                                                                               | P:2436                   | built    | src/features/irrigation/components/LogDialog.tsx:163                       | IR1   |
| I-82 | [L4] «Göl (istəyə bağlı)» «— göl yoxdur / bilinmir» + the farm's active lakes                                                                 | P:2438, P:10393          | built    | src/features/irrigation/components/LogDialog.tsx:174                       | IR1   |
| I-83 | [L5] «Məsul şəxs *» me first + the farm's staff, default me (other system users: no user-name read)                                           | P:2439, P:10395          | api-need | AN-299                                                                     | IR1   |
| I-84 | [L6] «Qeyd (istəyə bağlı)», trimmed, ≤ 500 (input limit, IQ-10)                                                                               | P:2440                   | built    | src/features/irrigation/components/LogDialog.tsx:202                       | IR1   |
| I-85 | [L7] «Bağla»                                                                                                                                  | P:2443                   | built    | src/features/irrigation/components/LogDialog.tsx:109                       | IR1   |
| I-86 | [L8] «Yadda saxla» grey when invalid, green when valid; a try shows the first error                                                           | P:2443, P:10396, P:10414 | built    | src/features/irrigation/components/LogDialog.tsx:117                       | IR1   |
| I-87 | Errors «Kvartal seçin.» · «Tarix yazılmalıdır.» · «Gələcək tarixə suvarma yazılmır.» · «Neçə saat suvarıldığını yazın.» · «Məsul şəxs seçin.» | P:10394                  | built    | src/features/irrigation/components/LogDialog.tsx:41                        | IR1   |
| I-88 | Upper limit 24 h, proposed text «Suvarma müddəti 24 saatdan çox ola bilməz.» (IQ-10 a, backend 1..24000)                                      | P:10394 (no limit)       | built    | src/features/irrigation/components/LogDialog.tsx:50                        | IR1   |
| I-89 | Same-day warning (amber, never blocks), suffix-free with the term (owner Q128)                                                                | P:2441, P:10401-10404    | built    | src/features/irrigation/components/LogDialog.tsx:210                       | IR1   |
| I-90 | Save: `POST /v1/irrigation/logs` with `clientUuid`, toast «Suvarma yazıldı»                                                                   | P:10396-10399            | built    | src/features/irrigation/components/LogDialog.tsx:93                        | IR1   |
| I-91 | `planId` of a log opened from a schedule (never shown; backend log has none)                                                                  | P:10397                  | n-a      | not shown anywhere (map §5.3); `CreateIrrigationLogRequestDTO` has no plan | IR1   |

## «Suvarma qeydini ləğv et» dialog (IR1; P:2445-2450, P:10405-10411)

| id   | element                                                                                   | prototype       | status | ref                                                       | slice |
| ---- | ----------------------------------------------------------------------------------------- | --------------- | ------ | --------------------------------------------------------- | ----- |
| I-92 | Frame 440, title, line «{kv} · {date} · {h} saat», note «Qeyd silinmir — …»               | P:2445-2448     | built  | src/features/irrigation/components/CancelLogDialog.tsx:63 | IR1   |
| I-93 | [C1] «Səbəb *» placeholder «məs. səhv kvartal seçilmişdi», trimmed ≥ 3, ≤ 200             | P:2447, P:10406 | built  | src/features/irrigation/components/CancelLogDialog.tsx:82 | IR1   |
| I-94 | [C2] «Bağla»                                                                              | P:2449          | built  | src/features/irrigation/components/CancelLogDialog.tsx:66 | IR1   |
| I-95 | [C3] «Ləğv et» red when ok, else grey; `POST …/cancel`; toast «Suvarma qeydi ləğv edildi» | P:2449, P:10408 | built  | src/features/irrigation/components/CancelLogDialog.tsx:67 | IR1   |
| I-96 | Escape and an outside click keep both dialogs open (no overlay handler)                   | P:2430, P:2445  | built  | src/features/irrigation/components/CancelLogDialog.tsx:60 | IR1   |

## Göllər tab (IR3)

| id    | element                                                                                             | prototype             | status   | ref    | slice |
| ----- | --------------------------------------------------------------------------------------------------- | --------------------- | -------- | ------ | ----- |
| I-97  | Card grid `minmax(min(100%,300px),1fr)`                                                             | P:2481                | built    | IR3    | IR3   |
| I-98  | Icon + name; farm label in «Bütün bağlar» (`GET /v1/lakes` needs one farm, IQ-11)                   | P:2485                | api-need | AN-323 | IR3   |
| I-99  | Status chip Aktiv / Tikilir / Plan                                                                  | P:2486, P:10318       | built    | IR3    | IR3   |
| I-100 | «Həcm» «{vol} m³» / «yazılmayıb» + dims line                                                        | P:2489, P:10319       | built    | IR3    | IR3   |
| I-101 | «Mənbə» chips (four kinds, IQ-6; backend free text)                                                 | P:2492-2493           | api-need | AN-320 | IR3   |
| I-102 | «Suvarır» kvartal names (`/v1/irrigation/lakes` `parcelIds`) or «kvartal seçilməyib»                | P:2495, P:10534       | built    | IR3    | IR3   |
| I-103 | Note                                                                                                | P:2496                | built    | IR3    | IR3   |
| I-104 | «Bu il suvarma» «{h} saat» / «bu il suvarma yazılmayıb» (`yearHoursMilli`)                          | P:2497, P:17013       | built    | IR3    | IR3   |
| I-105 | [K1] «Redaktə»                                                                                      | P:2498, P:10322       | built    | IR3    | IR3   |
| I-106 | Empty «Hələ göl yoxdur» + text verbatim (IQ-12 a)                                                   | P:2474-2479           | built    | IR3    | IR3   |
| I-107 | Lake dialog «Yeni göl» / «Gölü redaktə et» frame                                                    | P:3614-3618           | built    | IR3    | IR3   |
| I-108 | [N1] «Ad *» placeholder «məs. Göl №1», duplicate «Bu bağda bu adla göl artıq var.»                  | P:3619                | built    | IR3    | IR3   |
| I-109 | [N2] «Bağ» select (only «Bütün bağlar»; the app writes from one farm, OQ-2 c)                       | P:3621, P:10446       | built    | IR3    | IR3   |
| I-110 | [N3] «Status» chips                                                                                 | P:3622                | built    | IR3    | IR3   |
| I-111 | [N4] «Necə dolur — bir neçəsini seçmək olar» chips (IQ-6)                                           | P:3623, P:10311       | api-need | AN-320 | IR3   |
| I-112 | [N5] volume mode chips                                                                              | P:3624                | built    | IR3    | IR3   |
| I-113 | [N6] m³ input                                                                                       | P:3625                | built    | IR3    | IR3   |
| I-114 | [N7 .. N9] dimensions + «= {v} m³» line (volume computed by the backend; line needs a preview, map) | P:3626, P:10448       | built    | IR3    | IR3   |
| I-115 | Volume warning «Həcm məlumat üçündür — istəyə bağlı.»                                               | P:3627                | built    | IR3    | IR3   |
| I-116 | [N10] «Suvardığı kvartallar» chips (IQ-7)                                                           | P:3631, P:10452       | api-need | AN-321 | IR3   |
| I-117 | [N11] «Qeyd»                                                                                        | P:3632                | built    | IR3    | IR3   |
| I-118 | [N12] «Sil / Arxiv» (archive / delete right, IQ-13)                                                 | P:3634, P:10460       | built    | IR3    | IR3   |
| I-119 | [N13] «İmtina»                                                                                      | P:3635                | built    | IR3    | IR3   |
| I-120 | [N14] «Yadda saxla» + numeric error toast + toasts «Göl əlavə edildi» / «Göl yeniləndi»             | P:3636, P:10476-10489 | built    | IR3    | IR3   |
| I-121 | Delete or archive chosen by the record count before the action (IQ-8)                               | P:10461               | api-need | AN-322 | IR3   |
| I-122 | Delete dialog «Gölü sil: {name}» → «Göl silindi»                                                    | P:3642-3654           | built    | IR3    | IR3   |
| I-123 | Archive dialog «Gölü arxivə göndər: {name}», body with n                                            | P:3642-3654           | built    | IR3    | IR3   |
| I-124 | [A1] «Səbəb *» placeholder «məs. test gölü»                                                         | P:3648                | built    | IR3    | IR3   |
| I-125 | [A2] «İmtina»                                                                                       | P:3650                | built    | IR3    | IR3   |
| I-126 | [A3] «Arxivə göndər» → «Göl arxivə göndərildi»                                                      | P:3650, P:10469       | built    | IR3    | IR3   |
| I-127 | IQ-9: a lake bound to parcels without facts goes to the archive (backend R-33)                      | P:10461               | built    | IR3    | IR3   |
| I-128 | [K2] «▸ Arxiv göllər ({n})» toggle                                                                  | P:2503                | built    | IR3    | IR3   |
| I-129 | Archived row «arxiv: {when} · {who} · səbəb: {reason}»                                              | P:2507                | built    | IR3    | IR3   |
| I-130 | [K3] «Geri qaytar» → «Göl arxivdən qaytarıldı»                                                      | P:2508, P:10473       | built    | IR3    | IR3   |

## Entries from other screens, alerts, dead code

| id    | element                                                                                                                       | prototype                  | status | ref                                                                                                       | slice            |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------ | --------------------------------------------------------------------------------------------------------- | ---------------- |
| I-131 | [X1] «Göllər bölməsi →» on the land lakes card                                                                                | P:886                      | built  | src/features/land/components/LakesCard.tsx:27                                                             | built before IR1 |
| I-132 | [X2] «Bu sezon su» cell → the module on its «Jurnal» tab                                                                      | P:559-560, P:10701         | built  | src/features/land/components/ParcelAttributes.tsx:156                                                     | IR1              |
| I-133 | [X3] alerts «… bu gün suvarma günüdür» / «… suvarma gecikib» / «… sonlandırdı» (alerts module, backend `irrigation_*` alerts) | P:10358-10360, P:14688     | n-a    | the alerts module is a placeholder screen (src/app/router.tsx BUILT_MODULES); its slice lists these texts | Bildirişlər      |
| I-134 | Legacy lake moves (fill, level, irrigate m³, cancel, balance, low-level alerts)                                               | P:10490-10580, P:3655-3707 | n-a    | IQ-1 (Q590 default): no trigger in the markup since N5, owner 19.10 «çıxan su ölçülə bilmir» (P:14687)    | -                |
| I-135 | `rowOpacity` of finished schedules (computed, never bound)                                                                    | P:10351                    | n-a    | not bound in the markup (map §4.2)                                                                        | -                |
| I-136 | `_lkAlerts` (computed, never added)                                                                                           | P:10503-10520              | n-a    | removed by N5 (P:14687)                                                                                   | -                |

## IR1 behaviour table (Jurnal tab, the two dialogs, roles)

Live: `scripts/parity/s4-irr/out/irr-proto-1280.txt` (map run 2026-11-30) and `scripts/parity/s4-irr/out/ir1-proto-*.txt`
(IR1 run). Backend: `services/irrigation-log.service.ts`, `repos/irrigation-fact.repo.ts`, `irrigation.constant.ts`.

| row  | input / action                                     | expected (prototype → app)                                                                                                                                                                                                                 | source                                                                                |
| ---- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| B-1  | open the module as Sahib                           | title, sub, tabs «Suvarma qrafiki» (bold, green underline) · «Jurnal» · «Göllər»; Qrafik selected                                                                                                                                          | P:2365-2367, P:10416-10417; live `head+qrafik`, `tab styles`                          |
| B-2  | click «Jurnal» (writer, one farm)                  | «Suvarma yaz» in the head row; the journal rows                                                                                                                                                                                            | P:2370, P:10414 `irAddBtnJ`                                                           |
| B-3  | journal with facts                                 | «{YYYY} il: {n} suvarma işi · {h} saat» from `GET …/journal/summary?farmId` (no filter) `year`; hours `round(x·10)/10`, comma                                                                                                              | P:10438; BE `repos/irrigation-fact.repo.ts` summary                                   |
| B-4  | a live LOG row                                     | «{kv}»; «{DD.MM.YYYY} · Suvarma · {note or «qeyd yoxdur»} · məsul: {resp}»; lake name or «göl yoxdur»; «2,5 saat»; «Ləğv» for a writer                                                                                                     | P:10384; live `jurnal`                                                                |
| B-5  | a cancelled LOG row                                | «… · Suvarma · LƏĞV — {reason} · məsul: …»; hours grey, line-through; no «Ləğv»                                                                                                                                                            | P:10384; live `jurnal after cancel`                                                   |
| B-6  | a WORK row                                         | «{DD.MM.YYYY} · {Sİ-nnn} · {task type} · məsul: {resp or —}»; lake or «göl yoxdur»; no «Ləğv»                                                                                                                                              | P:10385-10387; live «17.10.2026 · Sİ-073 · Suvarma · məsul: —»                        |
| B-7  | search «zzzz»                                      | `q=zzzz` on journal and summary (drift `pending`, BR-81); «Təmizlə» shows; «Süzgəc: 0 suvarma · 0 saat»; «Süzgəcə uyğun suvarma qeydi yoxdur.»                                                                                             | P:10425, P:10428, P:2461; live `jurnal no match`                                      |
| B-8  | product select                                     | first «Bütün bağlar», then «{product} bağı» sorted; a pick sends `productId`, paging back to 30                                                                                                                                            | P:10424, P:10427 `onIrFP`                                                             |
| B-9  | from / to                                          | `from` / `to` sent                                                                                                                                                                                                                         | P:2457, P:10382                                                                       |
| B-10 | «Təmizlə»                                          | search, product, dates (and kvartal / lake) cleared; the button goes; filter line goes                                                                                                                                                     | P:10426                                                                               |
| B-11 | a farm without facts (yeni@ «Test Bağı»)           | «2026 il: 0 suvarma işi · 0 saat»; «Hələ suvarma yazılmayıb. «Suvarma yaz» və ya qrafikdə «Suvarıldı» ilə yazın.»                                                                                                                          | P:2462; live «Test» farm                                                              |
| B-12 | 31 facts                                           | 30 rows, «Daha 30 göstər (1 qalıb)»; click → 31 rows, button gone                                                                                                                                                                          | P:2469, P:10439                                                                       |
| B-13 | «Suvarma yaz»                                      | dialog: «Kvartal *» «— kvartal seçin»; «Tarix *» today; «Neçə saat *» empty; «Göl (istəyə bağlı)» «— göl yoxdur / bilinmir» + active lakes; «Məsul şəxs *» me first, staff, default me; «Qeyd (istəyə bağlı)»; «Bağla», «Yadda saxla» grey | P:2430-2443, P:10414 `irLogNew`; live `log dialog free`                               |
| B-14 | «Yadda saxla» at once                              | «Kvartal seçin.»; no request                                                                                                                                                                                                               | P:10394, P:10396; live `log err empty`                                                |
| B-15 | kvartal + tomorrow                                 | «Gələcək tarixə suvarma yazılmır.»                                                                                                                                                                                                         | P:10394; live `log err future`                                                        |
| B-16 | kvartal + date cleared                             | «Tarix yazılmalıdır.»                                                                                                                                                                                                                      | P:10394                                                                               |
| B-17 | hours '' / «0» / «abc»                             | «Neçə saat suvarıldığını yazın.»                                                                                                                                                                                                           | P:10394 (`_pnum` > 0)                                                                 |
| B-18 | hours «25»                                         | «Suvarma müddəti 24 saatdan çox ola bilməz.»; no request (IQ-10 a proposal; BE `hoursMilli` max 24000)                                                                                                                                     | Q590 IQ-10; BE `irrigation.constant.ts` `IRRIGATION_LIMIT`                            |
| B-19 | hours «2,5», kvartal, today                        | button green; body `hoursMilli 2500`                                                                                                                                                                                                       | P:10394, P:10414; K-04                                                                |
| B-20 | before any try                                     | no error text even when invalid                                                                                                                                                                                                            | P:10414 `irLErrHas`                                                                   |
| B-21 | lake picked, then another kvartal                  | lake back to «— göl yoxdur / bilinmir»                                                                                                                                                                                                     | P:10414 `irLH.kv`                                                                     |
| B-22 | valid save                                         | `POST /v1/irrigation/logs {clientUuid, farmId, parcelId, irrigatedOn, hoursMilli[, lakeId][, responsibleId when not me][, note trimmed]}`; toast «Suvarma yazıldı»; dialog closes; the row shows                                           | P:10396-10399; BE `services/irrigation-log.service.ts` create                         |
| B-23 | kvartal + day that already has a live log          | amber «Bu gün bu {term} üçün artıq yazılıb: suvarma, 2,5 saat (Elçin Şəfa) — yenə yazırsınız? Saat iki dəfə sayılacaq.»; save still allowed (read `GET …/journal?parcelId&from=day&to=day`)                                                | P:10401-10404; live `log dup warning`; map backend row «same-day warning»             |
| B-24 | double click on a valid save                       | one POST                                                                                                                                                                                                                                   | owner rule 2026-11-09                                                                 |
| B-25 | «Bağla»                                            | closes, no request                                                                                                                                                                                                                         | P:10414 `irLogClose`                                                                  |
| B-26 | Escape / outside click on the log or cancel dialog | stays open                                                                                                                                                                                                                                 | P:2430, P:2445 (no overlay handler); live end dialog `after Escape: 1`; IR1 proto run |
| B-27 | save refused 422                                   | toast of the error, dialog stays                                                                                                                                                                                                           | BE create refusals `3.0.9-3`, `3.10.5-fk`, `3.6.5-responsible`                        |
| B-28 | «Ləğv» on a live LOG                               | «Suvarma qeydini ləğv et»; «{kv} · {DD.MM.YYYY} · {h} saat»; «Səbəb *» placeholder «məs. səhv kvartal seçilmişdi»; note; «Bağla», «Ləğv et» off                                                                                            | P:2445-2449, P:10411; live `cancel dialog`                                            |
| B-29 | reason «ab» / « sınaq »                            | «ab» off; «sınaq» → `POST …/logs/{id}/cancel {farmId, reason:'sınaq'}`, toast «Suvarma qeydi ləğv edildi», row struck                                                                                                                      | P:10406-10408; live `cancel toasts`                                                   |
| B-30 | cancel answers 409 (already cancelled)             | error toast, dialog closes, list read again                                                                                                                                                                                                | BE `services/irrigation-log.service.ts` cancel 409                                    |
| B-31 | roles                                              | Operator, Menecer: «Suvarma yaz», «Ləğv»; Aqronom, Baxış: banner, no write button; Mühasib: no nav, the address goes to the landing module                                                                                                 | P:7864-7869; live `qa-* jurnal buttons`                                               |
| B-32 | a level with irrigation but field work «Görmür»    | no nav item, the address goes to the landing module                                                                                                                                                                                        | decision 7a; BE `grant-rules.ts:104`                                                  |
| B-33 | «Bütün bağlar»                                     | `farmId=all`; rows of every farm; no «Suvarma yaz» / «Ləğv»; notice                                                                                                                                                                        | OQ-2 c; P:10380                                                                       |
| B-34 | phone 390                                          | no horizontal overflow; dialogs within the screen                                                                                                                                                                                          | map §12; live `390`                                                                   |
| B-35 | journal read fails                                 | error state with «Yenidən cəhd et»                                                                                                                                                                                                         | app rule (no prototype state)                                                         |

## IR1 built (2026-12-01)

Code in the working tree, NOT committed: the build is over the bundle limit (app 670.5 / 670 KB gzip, was 663.1; the
new lazy chunk `IrrigationPage` is 5.7 KB gzip). The raise is the owner's / coordinator's call in its own commit.

- Tests `src/test/irrigationIr1.test.tsx`: 30, RED 29 / 30 on the old code (the Mühasib redirect already held), GREEN
  30 / 30. Related suites green: apiContractBw8a, contractRE1, contractRE5, permsParityRe5, fx1MePermissions,
  fx2ContractMain, fx3aRoleEditorContract, landDetailCellsA, contractBW8e4, landEmptyCard, fieldWorkRoles,
  authNoModule (220 tests).
- Live: `scripts/parity/s4-irr/ir1-proto.mjs` → `out/ir1-proto-{1280,390}.txt`; `scripts/parity/s4-irr/ir1-app.mjs`
  → `out/ir1-app-{1280,390}.txt` (no /v1 ≥ 400, no console error, no overflow; dialogs 460 / 440 at 1280, 358 / 350 at
  390, as the prototype).
- Mock: `src/mocks/irrigation.ts` (seed logs), `src/mocks/handlers/irrigation.ts` (journal, summary, logs, cancel,
  `/v1/irrigation/lakes`); «Bu sezon su» now counts the live logs (W12-11); the guard reads `/v1/irrigation/*` as the
  `irrigation` module; drift `pending` `q` on journal and summary (BR-81, AN-315).
- Deviations: kvartal and lake filters added (backend filters, brief IR1; texts «{Term}: hamısı» as field work, «Göl:
  hamısı» new); filters bound to a farm (product, kvartal, lake) reset on a farm switch, search and dates stay; under
  «Bütün bağlar» a product name two farms share shows « · {farm}»; another user's name «—» (AN-299: the Operator /
  Menecer / Aqronom / Baxış see «məsul: —» on the Sahib's logs); the 24 h limit and its text (IQ-10 a, proposal; the
  prototype saved «25»); the same-day text suffix-free «Bu gün bu {term} üçün artıq yazılıb: …» (owner Q128, was «bu
  kvartala»); no «({who})» after a cancel reason (AN-319); no « · {k} ləğv/gözləyən» (AN-318); Qrafik / Göllər show the
  module placeholder text until IR2 / IR3.
- Not built in IR1 (next slices): Qrafik (IR2: plans routes need mock handlers), Göllər (IR3).
