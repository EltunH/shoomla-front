# Inventory: audit - the journal table: head, sort, cells, action badge, «Bax», phone layout (group LG, slice LG2)

Status: draft (group gate `docs/inventory/gates/lg-group.md` passed 2026-12-04 in round 2, nits R2-1 .. R2-4 → Phase LGF4, G-6 = Q685 for the owner; built 2026-12-03, round 1 fixes `7c58debb`, `daaef18d`)
Scope: group LG (`task_plan.md` «Phase LG»), LG2: the table under the filter bar of `/audit` (LG1 builds the page and
the card): the scroller with its top scrollbar, the head row, the four sortable heads and their arrows, a row and its
click, the six cells (Kim with initials, Nə vaxt, Modul, Əməliyyat badge, Köhnə → Yeni one line, «Bax»), the labels of
the backend codes, the 390 layout. Paging is LG3, the modal the row opens LG4.
Prototype: P:2868-2888 (table markup), P:10169-10182 (sort, rows, badge class, initials), P:9025-9031 (sort helpers),
P:6958 (sort state).
Map: `wiki/prototype/Audit Logic.md` §5, §9 (module · action words), §11 (commit `511eb6af`).
Gate: docs/inventory/gates/lg-group.md
API: `GET /v1/audit` rows (`AuditEntryResponseDTO`, backend `src/modules/audit/models/audit-entry/audit-entry-response.dto.ts:15-70`):
`actorKind` USER / SYSTEM / PLATFORM (`audit-actor-kind.enum.ts:5-12`), `actorName` (USER only, the account's current
name), `actorRole`, `occurredAt`, `sourceModule` (codes `audit.constant.ts:7-37`; refusal rows the route's permission
subject), `operation` (codes in the `*_OPERATION` constants of each backend module, e.g. `field-work` :6, `finance`
:29, `land` :9, `plantings` :24, `registry` :15, `users` :48), `diff[{field, old, new}]` raw, `docNo`, `reason`.
Always newest first (repo `audit.repo.ts:76`); no sort parameter, and an undeclared query key is refused with 422
(`src/app.module.ts:122-123` `whitelist` + `forbidNonWhitelisted`; the mock's `src/mocks/contractGuard.ts:7-11` does
the same).
Live: prototype `scripts/parity/lg/lg2-audit-table-proto.mjs` (out `scripts/parity/lg/out/lg2-audit-table-proto-1280.txt`,
`-390.txt`, 2026-12-03, owner export, range from 2026-01-01) with the map run `lg0-audit-proto-1280.txt` (S sort, D head
widths) and `-390.txt`. Line tags: T table, B badges, I initials, L long diff, H hover, C clicks, K keyboard, S sort, W
phone scroll.
App today: no table (placeholder page, LG1). Reusable: `Table` parts (`src/shared/ui/Table.tsx`: shape differs, see
LG2-3), the sortable head pattern with `aria-sort` (`src/features/finance/components/IncomeView.tsx:66-72`, `:195-200`),
the eye view button (`src/features/field-work/components/JournalCard.tsx:456`: `border-view-border bg-selected
text-view`), initials «first letter of the first two words» (`src/features/registry/components/UsersView.tsx:31-38`, case
kept; `src/app/layout/TopBar.tsx:12-19` upper-cases, so it does not fit: the audit copy is the second of the
case-kept rule), `formatDateTime` (`src/shared/lib/format.ts:133`),
colour tokens `brand-100` / `brand-700`, `danger-soft` / `danger-strong`, `divider` / `ink-3`, `canvas`, `subtle`
(`src/app/styles.css:18-78`). `Badge` (`src/shared/ui/Badge.tsx`) is round-pill 10px / 3px: the audit badge (r 6, 2px
9px, 11.5px) needs its own classes.
Owner answers used: `docs/questions/lg.md` «sual olmayanlar» (column sort kept with a backend request). New questions:
two, below.

Element rows: 27. Planned ending: built 24 (LG2-26 with a stated deviation from the measured phone quirk), api-need 3
(LG2-7 sort, LG2-17 finance kind, LG2-21 names for ids), n-a 0. Open questions 2 (below: sort on today's backend,
labels without a source).

## Scroller and head (map §5)

| id    | element                                                                                                                       | prototype (map / P)       | prototype live (2026-12-03)                                                                                                  | backend source | app plan                                                                      | ending |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------- | ------ |
| LG2-1 | Scroller `overflow-x: auto`, box and table both `scaleY(-1)`: the horizontal scrollbar on top                                 | §5, P:2868, P:10169-10170 | T: box and table `matrix(1, 0, 0, -1, 0, 0)`, `overflow-x: auto`; 1280 box 982 = scroll width; 390 box 360, scroll width 900 | -              | same flip on the box and the table (`-scale-y-100` twice)                     | built  |
| LG2-2 | Table: width 100 %, collapse, `table-layout: fixed`, min-width 900                                                            | §5, P:2868                | T 1280: 982 wide, fixed, min 900; 390: 900 inside the 360 box, page 390 (no overflow)                                        | -              | `min-w-[900px] table-fixed`                                                   | built  |
| LG2-3 | Head row `#f8fafc`; head cells 10.5px / 700, ls .06em, uppercase, `#94a3b8`, nowrap, pad 9px 8px                              | §5, P:2869, P:10173-10176 | T: row `rgb(248,250,252)`; th 10.5px / 700 ls 0.63px uppercase `rgb(148,163,184)` nowrap pad 9px 8px                         | -              | own `th` classes (the shared `Th` is 12px-ish `px-5 py-3`, `Table.tsx:19-31`) | built  |
| LG2-4 | Widths: Kim 180 (pad-left 20), Nə vaxt 140, Modul 120, Əməliyyat 132 centred, «Köhnə → Yeni» the rest (346 at 1280), «Bax» 64 | §5, P:2869-2872           | T 1280: 180 / 140 / 120 / 132 / 346 / 64; Kim pad 9px 8px 9px 20px; Əməliyyat `text-align: center`                           | -              | `colgroup` widths; Əməliyyat `text-center`; pad `ps-5`                        | built  |
| LG2-5 | «Köhnə → Yeni» head: not sortable (cursor auto); a click changes nothing                                                      | §5, P:2871                | T cursor `auto`, user-select auto; S click: arrows unchanged                                                                 | -              | plain `th`, no button                                                         | built  |
| LG2-6 | «Bax» head: right, pad-right 16, sticky right 0, bg `#f8fafc`; not sortable                                                   | §5, P:2872                | T: 64 wide, `position: sticky; right: 0`, `rgb(248,250,252)`, pad 9px 16px 9px 8px, right-aligned; S click: no change        | -              | `sticky end-0 bg-canvas text-end pe-4`                                        | built  |

## Sort (map §5 «Sort»)

| id     | element                                                                                                                                                | prototype (map / P)            | prototype live (2026-12-03)                                                                                                                     | backend source                                                                         | app plan                                                                                                                                                                                                                                                                                                                                  | ending   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| LG2-7  | Four sortable heads Kim, Nə vaxt, Modul, Əməliyyat: cursor pointer, user-select none; the sort covers the whole filtered journal, then the page is cut | §5, P:10172-10178, P:9025-9031 | T: pointer, user-select none, `tabIndex -1` (heads not focusable); lg0 S: Nə vaxt ↑ starts with the seed 11.05.2026 08:50 (the oldest of 1 882) | none: always newest first (repo :76); `sort` → 422 (`app.module.ts:122-123`)           | each head a `button` in the `th` with `aria-sort` (`IncomeView.tsx:66-72` pattern; a stated deviation: keyboard reachable, as DS1-18); sends `sort` = `occurredAt` / `actorName` / `sourceModule` / `operation` and `dir` (mock answers; `pending` drift entry naming the BR); today's backend: question «Column sort on today's backend» | api-need |
| LG2-8  | Click cycle: the same key while `asc` → `desc`, anything else → `asc`; no «off» state                                                                  | §5, P:9025-9031                | lg0 S Kim: ↑, ↓, ↑ (third click asc again)                                                                                                      | -                                                                                      | same cycle                                                                                                                                                                                                                                                                                                                                | built    |
| LG2-9  | Arrow « ↑» / « ↓» after the active head's label                                                                                                        | §5, P:10173-10176              | S «NƏ VAXT ↑»; lg0 «KIM ↓»                                                                                                                      | -                                                                                      | arrow text after the label, `aria-sort` on the `th`                                                                                                                                                                                                                                                                                       | built    |
| LG2-10 | Order rule: `when` as «YYYY-MM-DD HH:mm», others lower-cased text, plain code-point compare (not locale)                                               | §5, P:10171-10172              | lg0 S Əməliyyat ↓ starts «⛔ giriş cəhdi»; Modul ↑ «Anbar», Modul ↓ «Əməliyyatlar»                                                              | backend order would be by code, not by the Azerbaijani label (question «Column sort…») | the order is the backend's (the frontend never re-sorts a page)                                                                                                                                                                                                                                                                           | built    |
| LG2-11 | The sort survives a search, a range change and «× Təmizlə»                                                                                             | §5                             | S: «NƏ VAXT ↑» kept after search «Elçin» and after «× Təmizlə»                                                                                  | -                                                                                      | sort state lives in the page, not reset by the filters; leaving the page drops it (the prototype drops it on another table's sort click)                                                                                                                                                                                                  | built    |

## Rows and cells (map §5)

| id     | element                                                                                                                                                                                          | prototype (map / P)       | prototype live (2026-12-03)                                                                                                                                                                                               | backend source                                                                                             | app plan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | ending   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| LG2-12 | Row: border-top 1px `#f1f5f9`, cursor pointer, hover `#f8fafc`; click opens the detail (LG4)                                                                                                     | §5, P:2876, P:10180       | T row 53 high, `rgb(241,245,249)` top border, pointer; H hover `rgb(248,250,252)`; C row click → 1 overlay «Audit qeydinin təfsilatı»                                                                                     | -                                                                                                          | `tr` with `onClick`; not focusable (the «Bax» button is the keyboard path, as the prototype)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | built    |
| LG2-13 | Kim: cell pad 10px 8px 10px 20px; avatar 32 circle `#f1f5f9` with initials 10px / 700 `#475569`; name 13px / 600 `#0f172a`, ellipsis, `title` = name                                             | §5, P:2877, P:10182       | T: cell pad as written; initials 10px / 700 `rgb(71,85,105)`; name 13px / 600 `rgb(15,23,42)`, `title="Elçin Şəfa"`; circle size and colour not measured (the script read the text node)                                  | USER `actorName`; SYSTEM / PLATFORM no name (dto :10-14, :28-29)                                           | name: USER `actorName` (null → «—»), SYSTEM «Sistem» (P:7863), PLATFORM «Shoomla dəstək» (P:7560); circle `size-8 rounded-full bg-divider`                                                                                                                                                                                                                                                                                                                                                                                                                                              | built    |
| LG2-14 | Initials: first letter of each of the first two words, case kept                                                                                                                                 | §5, P:10182               | I: «EŞ» Elçin Şəfa, «TB» Tural Babayev, «QA» QA-S Aqronom Orxan, «r» resadd@agroshefa.az, «S» Sistem                                                                                                                      | -                                                                                                          | the rule of `UsersView.tsx:31-38`, no upper-casing (second copy; extract on a third)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | built    |
| LG2-15 | Nə vaxt: stored text «DD.MM.YYYY HH:mm», 12px `#64748b`, nowrap, `tnum`                                                                                                                          | §5, P:2878, P:7923        | T: 12px `rgb(100,116,139)` nowrap tabular-nums pad 10px 8px; «03.12.2026 18:34»                                                                                                                                           | `occurredAt` ISO instant                                                                                   | `formatDateTime(occurredAt)` (local «DD.MM.YYYY HH:MM», `format.ts:133`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | built    |
| LG2-16 | Modul: 12.5px `#475569`, ellipsis, `title`                                                                                                                                                       | §5, P:2879                | T: 12.5px `rgb(71,85,105)` ellipsis nowrap, `title="Giriş"`                                                                                                                                                               | `sourceModule` code                                                                                        | label per code in i18n `audit.modules.*` (az from the prototype nav labels and §9: `land` «Bağlar & Torpaq», `plantings` «Əkmələr & Mövsümlər», `field-work` «Sahə işləri», `materials` «Materiallar & Anbar», `finance` «Maliyyə», `agronomy` «Aqronomluq», `irrigation` «Suvarma & Göllər», `machinery` «Texnika», `fuel` «Yanacaq», `auth` «Giriş», `report` «Hesabat», `settings:farm` «Tənzimləmələr», `registry:users` «İstifadəçilər», other `registry:*` «Reyestr»; refusal subjects by their part before «:»); `tenure`, `platform`: question «Labels the sources do not give» | built    |
| LG2-17 | Finance rows named by record kind: Gəlir, Məsrəf, Sərmayə, Kassa & Balanslar, Maliyyə, Maya, Ziyan                                                                                               | §9, P:16317               | lg0: «Kassa & Balanslar · ödənildi», «Məsrəf · yaradıldı»                                                                                                                                                                 | one `finance` code; `fin_event_recorded` does not say the kind                                             | «Maliyyə» for every finance row until the backend names the kind                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | api-need |
| LG2-18 | Əməliyyat badge: pad 2px 9px, r 6, 11.5px / 600; colour by the whole text: `ləğv edildi` / `silindi` `#fee2e2` / `#b91c1c`, `təsdiqləndi` `#dcfce7` / `#15803d`, any other `#f1f5f9` / `#475569` | §5, P:2880, P:10181       | B: «ləğv edildi», «silindi» `rgb(254,226,226)` / `rgb(185,28,28)`; «təsdiqləndi» `rgb(220,252,231)` / `rgb(21,128,61)`; «maaş təsdiqləndi (avto)», «yaradıldı (maaş)», «rədd edildi», «⛔ giriş cəhdi», «giriş etdi» grey | `operation` code                                                                                           | label per code in `audit.operations.*` (az words from §9; the full code list dumped from the backend constants by a script, as `fx1-dump-be-me.cjs`); colour by code: `*_voided`, `*_cancelled` → red («ləğv edildi»), `*_deleted` → red («silindi»), `*_approved` → green, else grey                                                                                                                                                                                                                                                                                                   | built    |
| LG2-19 | Refusal and failed sign-in rows: «rədd edildi», «⛔ giriş cəhdi», grey                                                                                                                           | §9, P:7585, P:16721-16733 | B grey; lg0 M «rədd edildi · YALNIZ BAXIR rejimində yazı cəhdi — bloklandı»                                                                                                                                               | `forbidden_<action>` with `errorCode`, `rule` (lg0-backend :24); failed logins: dto says so, not seen live | every `forbidden_*` → «rədd edildi» grey; a failed-login code (not verified which) → «⛔ giriş cəhdi»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | built    |
| LG2-20 | «Köhnə → Yeni»: the whole change on one line, 12.5px `#475569`, ellipsis, `tnum`, `title` = full text                                                                                            | §5, P:2881                | T: 12.5px `rgb(71,85,105)` ellipsis nowrap tabular-nums, `title="sahib@agroshefa.az"`; L: «— → ÖD-066 …» clipped at 1280 with the full `title`                                                                            | `diff[{field, old, new}]` raw, `docNo`, `reason`                                                           | one line made by the app (shared with the modal parts, LG4): `docNo` first, then «{field label}: {old} → {new}» joined « · »; a create (every `old` null) as «— → {values}»; `reason` last; `title` = the line                                                                                                                                                                                                                                                                                                                                                                          | built    |
| LG2-21 | Names in the change (party, worker, orchard, …) as written at the time                                                                                                                           | §5, §9                    | lg0 «ödəyən: Elçin Şəfa · kassa: Quba Bağı»                                                                                                                                                                               | raw uuids (`parcel_created` `productId`, lg0-backend :18)                                                  | an id value shows «—» until the backend sends its name (the «—» rule of `docs/questions/lg.md:20`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | api-need |
| LG2-22 | «Bax» cell: sticky right 0, white, border-left 1px `#f1f5f9`, pad 8px 16px 8px 8px                                                                                                               | §5, P:2882                | T: sticky right 0, `rgb(255,255,255)`, `rgb(241,245,249)` left border, pad as written                                                                                                                                     | -                                                                                                          | `sticky end-0 bg-surface border-s border-divider`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | built    |
| LG2-23 | «Bax» button 32 × 32, border `#bfdbfe`, bg `#eff6ff`, r 7, icon `eye` 13 `#2563eb`, title «Ətraflı bax»; its click does not also fire the row click                                              | §5, P:2883, P:10180       | T: 32×32 `rgb(191,219,254)` / `rgb(239,246,255)` r 7, `eye` `rgb(37,99,235)`, title «Ətraflı bax»; C: «Bax» click → 1 overlay                                                                                             | -                                                                                                          | `button` with `aria-label` and `title` «Ətraflı bax» (`JournalCard.tsx:456` classes), `stopPropagation`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | built    |
| LG2-24 | Keyboard: heads and rows are not Tab stops; every «Bax» is; Enter and Space open the detail                                                                                                      | -                         | K: after «× Təmizlə» the Tab walk goes «Ətraflı bax» × n; Enter → 1 overlay, Space → 1 overlay                                                                                                                            | -                                                                                                          | same, plus the head buttons (LG2-7 deviation)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | built    |
| LG2-25 | Same table for every reader role (Sahib, Mühasib, Menecer, Baxış), «Bütün bağlar» too                                                                                                            | §1                        | lg0 R qa-baxis rows in the same columns                                                                                                                                                                                   | rows per the reader rule (LG1-5)                                                                           | no role branch in the table                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | built    |

## Phone 390 (map §5, §10)

| id     | element                                                                            | prototype (map / P) | prototype live (2026-12-03)                                                                                                                                                                                                                            | backend source | app plan                                                                                                                                                                                                          | ending |
| ------ | ---------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| LG2-26 | 390: the table scrolls inside its 360 box; «Bax» sticky at the right edge          | §5, P:2868, P:2872  | W: box 15..375, table 900; the row grows to 1 434 (the «Köhnə → Yeni» cell 810 wide, overlapping «Bax»); «Bax» sits at the box edge only at the scroll end (scrollLeft 540: 319..375) and leaves the box part-way (scrollLeft 200: 659..715); docW 390 | -              | the table stays 900 (no cell wider than its column) and «Bax» is stuck to the box's end edge at every scroll position (P:2872 `sticky right 0`, the prototype's intent; stated deviation from the measured quirk) | built  |
| LG2-27 | Text at 390: «Köhnə → Yeni» not clipped (its cell is wide), head arrows as at 1280 | §5                  | L 390 `clipped: false`; S same arrows                                                                                                                                                                                                                  | -              | follows LG2-26: the column keeps its width, the text clips with ellipsis and `title`                                                                                                                              | built  |

## Behaviour table

| row   | input / action                                                                         | prototype result                       | P:line / live           | app plan (test)                                               |
| ----- | -------------------------------------------------------------------------------------- | -------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| B2-1  | rows arrive                                                                            | six cells per row, newest first        | P:2876-2883 · T         | six cells per row in the backend order (T1)                   |
| B2-2  | USER row, two-word name                                                                | «EŞ» + «Elçin Şəfa», `title`           | I                       | same (T2)                                                     |
| B2-3  | one-word name / e-mail                                                                 | «r» + «resadd@agroshefa.az»            | I                       | same, case kept (T2)                                          |
| B2-4  | SYSTEM row / PLATFORM row / USER with `actorName` null                                 | «S Sistem» / «Shoomla dəstək» (P:7560) | I, P:7560               | «Sistem», «Shoomla dəstək», «—» (T2)                          |
| B2-5  | `occurredAt` 2026-12-03T14:30:56Z (Baku +04:00)                                        | «03.12.2026 18:30»                     | P:7923                  | same (T3)                                                     |
| B2-6  | operation `fin_event_voided` / `*_deleted` / `*_approved` / `login` / `forbidden_read` | red / red / green / grey / grey        | B                       | same colours and labels (T4)                                  |
| B2-7  | operation code with no label                                                           | n-a                                    | -                       | question «Labels…» default a: the code as sent, grey (T4)     |
| B2-8  | long change                                                                            | one line, ellipsis, full `title`       | L                       | same (T5)                                                     |
| B2-9  | diff with an id value                                                                  | n-a (prototype stores names)           | lg0-backend :18         | «—» for that value (T5)                                       |
| B2-10 | empty diff and no `docNo` / `reason` (a sign-in row has one field; a refusal none)     | «—» (P:10145)                          | P:10145                 | «—» (T5)                                                      |
| B2-11 | click a row                                                                            | detail opens                           | C                       | detail (LG4) (T6)                                             |
| B2-12 | click «Bax»                                                                            | one detail (no double open)            | C                       | one dialog (T6)                                               |
| B2-13 | double click a row                                                                     | one detail                             | C                       | one dialog (T6)                                               |
| B2-14 | Tab to «Bax», Enter / Space                                                            | detail opens                           | K                       | same (T6)                                                     |
| B2-15 | click «Kim» once, twice, three times                                                   | ↑, ↓, ↑                                | lg0 S                   | requests `sort=actorName&dir=asc`, `desc`, `asc`; arrows (T7) |
| B2-16 | click «Nə vaxt» after «Kim ↓»                                                          | «Nə vaxt ↑», «Kim» plain               | lg0 S                   | `sort=occurredAt&dir=asc` (T7)                                |
| B2-17 | click «Köhnə → Yeni» / «Bax» head                                                      | nothing                                | S                       | not a button, no request (T7)                                 |
| B2-18 | search or «× Təmizlə» while sorted                                                     | sort kept                              | S                       | the next request keeps `sort` / `dir` (T8, with LG3)          |
| B2-19 | Tab to a head, Enter                                                                   | n-a (heads not focusable, K)           | T `tabIndex -1`         | sorts (deviation LG2-7) (T7)                                  |
| B2-20 | sort request refused (today's backend: 422 on `sort`)                                  | n-a                                    | `app.module.ts:122-123` | question «Column sort…» (default a: the list error)           |
| B2-21 | 390 scroll to the middle                                                               | «Bax» out of view (quirk)              | W                       | «Bax» stays at the end edge (live app run at 390)             |
| B2-22 | Mühasib / Baxış / «Bütün bağlar»                                                       | same table                             | lg0 R                   | same (T1)                                                     |

## Tests to write first (`src/test/lg2AuditTable.test.tsx`, red before the code)

1. T1 «B2-1, B2-22: rows render in the backend order with six cells, the same for Viewer» (LG2-3, LG2-4, LG2-12, LG2-25)
2. T2 «B2-2 .. B2-4: Kim shows the initials of the first two words, case kept, and «Sistem», «Shoomla dəstək», «—»»
   (LG2-13, LG2-14)
3. T3 «B2-5: Nə vaxt is the local DD.MM.YYYY HH:MM of occurredAt» (LG2-15)
4. T4 «B2-6, B2-7: the badge label and colour come from the operation code; an unknown code shows as sent, grey»
   (LG2-16, LG2-18, LG2-19)
5. T5 «B2-8 .. B2-10: the change line puts docNo first, joins field changes with « · », «— → » on a create, «—» for an id
   value and for an empty diff; the full line is the title» (LG2-20, LG2-21)
6. T6 «B2-11 .. B2-14: a row click, a «Bax» click, a double click and Enter / Space on «Bax» each open one detail»
   (LG2-12, LG2-23, LG2-24)
7. T7 «B2-15 .. B2-17, B2-19: the four heads cycle asc / desc with the arrow and send sort / dir; the other two heads
   do nothing» (LG2-7 .. LG2-9)
8. T8 «B2-18: a search and «× Təmizlə» keep the sort» (LG2-11)

## Mock the build needs

The `/v1/audit` handler of LG1 (`docs/inventory/drafts/lg1-audit-shell.md` «MSW mock»), plus: `sort` in `occurredAt` /
`actorName` / `sourceModule` / `operation` and `dir` `asc` / `desc` (default `occurredAt desc`), applied before the page
cut, as the backend request words it; a `pending` entry in `src/mocks/contractDrift.ts` for each key (`GET /v1/audit`
`sort`, `dir`) naming the BR. Rows include one of each colour class (`*_voided`, `*_deleted` if the backend has one,
`*_approved`), a SYSTEM row, a USER row whose account was removed (`actorName` null), a refusal row, a diff with a uuid
value and one long diff.

## New questions (for `docs/questions/lg.md`, not numbered)

### Column sort on today's backend

- Context: the owner kept the four sortable heads with a backend request (`docs/questions/lg.md:19-21`). Today's backend
  has no `sort` and refuses any undeclared query key with 422 (`Shoomla Backend/src/app.module.ts:122-123`
  `forbidNonWhitelisted`), so a head click against the real backend fails the whole list. The prototype also orders
  Modul and Əməliyyat by the Azerbaijani label (P:10171-10172, live «Anbar» first); a backend sorts by its stored code
  (`land`, `finance`, `parcel_created`), a different order, unless it knows the labels.
- a) Heads send `sort` / `dir` from now (the mock answers); on today's backend a head click shows the list error until
  the backend adds the keys; Modul and Əməliyyat follow the backend's code order.
- b) Until the backend has `sort`, a head click re-orders only the rows already loaded in the browser (wrong once
  «Daha 50 göstər» is used); the request is switched on later.
- c) As a), and the backend request also asks Modul / Əməliyyat to sort by the label the app shows (the app sends its
  label list, or the backend keeps the Azerbaijani labels).
- Tövsiyəm: a (the same as the alerts «Görüldü» key kept as a `pending` request, `src/mocks/contractDrift.ts:31-37`; c
  makes the backend own UI words) [Ehtimal].
- Default: a

### Labels the sources do not give

- Context: the app labels backend codes itself. Two module codes have no prototype word: `tenure` (lease records) and
  `platform` (the vendor's acts in the organisation; the prototype re-stamps such rows «Shoomla dəstək», P:7557-7563,
  but names no module). A code added later by the backend has no label at all.
- a) `tenure` «Bağlar & Torpaq» (the lease lives on the kvartal card), `platform` «Shoomla dəstək»; an unknown code is
  shown as sent (e.g. `lake_archived`), grey.
- b) `tenure` «İcarə», `platform` «Sistem»; an unknown code «—».
- Tövsiyəm: a (the user still sees what happened) [Subyektiv].
- Default: a

## API needs to file

- Sort (P:10172-10176): `sort` = `occurredAt` / `actorName` / `sourceModule` / `operation` and `dir` on `GET /v1/audit`,
  applied before the page cut (wording per the answer to «Column sort on today's backend»).
- Finance record kind (§9, P:16317): a kind or sub-module on `finance` rows (income, expense, capital, cash / balances,
  cost, damage) so the Modul cell can name it.
- Names for referenced ids in `diff` (§5, §11): the display name of each id value as at the time of the write (a
  snapshot label per field), so a rename or delete does not lose it.

## Build evidence (LG2, 2026-12-03)

Endings as planned: built 24 (LG2-1 .. LG2-6, LG2-8 .. LG2-16, LG2-18 .. LG2-20, LG2-22 .. LG2-27), api-need 3 (LG2-7
AN-348 / BR-120, LG2-17 AN-349 / BR-121, LG2-21 AN-350 / BR-122), deferred 0, n-a 0. Code:
`src/features/audit/components/AuditTable.tsx`, `labels.ts` (module / operation words, badge tone, initials),
`change.ts` (the one line), `api/auditApi.ts` (`sort` / `dir`), `AuditView.tsx` (sort state, the detail shell);
mock `src/mocks/handlers/audit.ts` (sort before the cut, 422 on another value), `src/mocks/audit.ts` (approved
attendance days → green rows), `src/mocks/contractDrift.ts` (`pending` `sort`, `dir`, BR-120).

Built differently from the plan, with the reason:

- LG2-12 / B2-11: the row opens the shell of «Audit qeydinin təfsilatı» (title and ×, only × closes it, owner Q679 a);
  its parts are LG4.
- LG2-18: the operation words go by the code's last part (`parcel_created` → «yaradıldı»), plus whole auth codes and
  `forbidden_*` → «rədd edildi»: 154 backend codes have 46 distinct last parts
  (`scripts/parity/lg/lg2-dump-be-operations.cjs`, out `lg2-be-operations.txt`); the module cell names the object, as
  the prototype's «Bağlar & Torpaq · yaradıldı». An unknown last part shows the code as sent, grey (B2-7).
- LG2-19: the backend writes no failed sign-in row (grep of `src/modules/auth`: only `login`, `logout`,
  `password_reset`, `refresh_reuse_detected`), so «⛔ giriş cəhdi» has no code to label; it stays with LG4-25 (api-need).
- LG2-20: a refusal row's English `reason` is left out of the line («—»); its Azerbaijani text per `errorCode` is LG4-24.
  Field names are shown as sent (`rowSpacingCm: 400`); field words and units are LG4-23. Changed by the gate round 1
  fix G-1 (below): the line now names what the detail names.
- LG2-21: an id value shows raw, not «—»: owner Q681 a (written after this inventory) wins over the plan's «—».
- LG2-16: the nav modules reuse the menu words `shell.nav.*`; `fuel`, `auth`, `report`, `settings:*`, `registry:users`,
  `platform` have their own (`audit.modules.*`).
- Head text: the app's `lang="az"` upper-cases «Kim» to «KİM» and «Əməliyyat» to «ƏMƏLİYYAT» (dotted İ, Azerbaijani
  rule); the prototype showed «KIM». Not changed (every uppercase head of the app does the same).

Tests: `src/test/lg2AuditTable.test.tsx` T1 .. T9, all 9 seen red before the code (2026-12-03), then green; T9's
attendance part seen red with the attendance rows taken out. Out `scripts/parity/lg/out/lg2-vitest.txt` (with LG1 and
the contract ratchet: 43 passed).

Live (`scripts/parity/lg/lg2-audit-table-app.mjs`): mock 1280 `lg2-audit-table-app-1280.txt`, 390 `-390.txt` (Sahib,
plus Baxış, Mühasib, «Bütün bağlar» teskilat); real backend `lg2-audit-table-backend.txt` (one Sahib login, 1280 then
390 in the same session). Equal to the prototype measurements: scroller and table flip, 982 / min 900 / fixed, head
row and cells (10.5px / 700 / .63px / `#94a3b8`, paddings, widths 180 / 140 / 120 / 132 / 346 / 64, «Bax» sticky
`#f8fafc`), row 53 with the `#f1f5f9` border and `#f8fafc` hover, avatar 32 at 287 and the name at 328, «Nə vaxt» 12px
`#64748b` tnum, «Modul» 12.5px ellipsis with title, badge 66×18 at 740 with the three colour pairs, the change cell
12.5px ellipsis tnum with title, «Bax» cell and button 32×32 at 1201. Clicks: row, «Bax», double click, Enter, Space
each one dialog; Escape keeps it. Sort: ↑ ↓ ↑ on Kim with `sort` / `dir` sent, the other heads do nothing, the sort
kept after a range change and «× Təmizlə». 390: table 900 in the 360 box, page 390, «Bax» 311..375 at scrollLeft 0,
200 and 540 (LG2-26 deviation). Real backend: every row parses, labels shown (`giriş etdi`, `tamamlandı`, `rədd
edildi`, `yaradıldı`), a head click is a 422 `VALIDATION` and the list error (owner Q682 a).

Left: focus after × goes to the page body, not back to «Bax» (focus return is the stated LG4 deviation).

## Map findings (measured)

- §5 «390: card 362, box 360, table 900 (scrolls inside)» is incomplete: at 390 the row is wider than the table (1 434
  against 900, the «Köhnə → Yeni» cell 810), and the sticky «Bax» is at the box edge only at the scroll end; part-way
  (scrollLeft 200) it is at 659..715, outside the 15..375 box (`lg2-audit-table-proto-390.txt` «W»). The map's «column
  widths at 390 do not add up» note is this.
- §5 badge rule: the colour compares the whole action text (P:10181), so «maaş təsdiqləndi (avto)» is grey, not green
  (B). The map's wording «`təsdiqləndi` green» is right but easy to read as «contains».

## Not verified

- The avatar circle's size and colour (P:2877 says 32, `#f1f5f9`; the script read the initials' text node only).
- The top scrollbar's position: headless Chromium draws overlay scrollbars (the box's scrollbar height measured 0).
- Which backend operation code a failed sign-in writes (no failed login made on the real backend).
- Whether the backend has any `*_deleted` or `*_approved` code: the badge rule is from the map §11, the code list is
  dumped at build time.

## Gate round 1 fix (G-1, 2026-12-03)

Finding G-1 (`docs/inventory/gates/lg-group.md`): the line showed field codes and values raw while the detail of the same
row named them (`amount: 185000`, a UTC ISO instant, «fileName: … · rowCount: 1»). Decision (orchestrator, Q681 a «app
adlandıra bildiyini adlandırsın»): the line names what the detail names, with the same code (`change.ts`
`namedValue` / `fieldLabel`, shared by `changeLine` and `detailParts`).

| row    | input / action                                       | result (app)                                                                       | source                               |
| ------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------ |
| B2-G1a | update row, `amount` 185000 → 200000 (qəpik)         | «Məbləğ: 1 850 ₼ → 2 000 ₼» (field word, ₼ from qəpik)                             | Q681 a; LG4-23; detail `detailParts` |
| B2-G1b | `lastLoginAt` instants                               | «Son giriş: 30.11.2026 11:40 → 03.12.2026 23:09» (local, as the detail)            | LG4 «Built differently» dates        |
| B2-G1c | create: `rowSpacingCm` 400, `farmId` f1, a day, uuid | «— → Cərgə arası: 4 m · Bağ: Quba Bağı · Əkin tarixi: 27.10.2026 · Məhsul: {uuid}» | LG4-21, LG4-23; uuid raw AN-350      |
| B2-G1d | the export's own row (`fileName`, `rowCount`)        | «— → agri-audit-2026-12-03.csv (26 sətir)»                                         | P:14284                              |
| B2-G1e | unknown field code                                   | the code as sent («phone: …»)                                                      | AN-352                               |

LG2-20 ending: built (unchanged), now «{field word}: {named old} → {named new}»; the cell `title` is the same line.
Tests: `src/test/lgR1Fix.test.tsx` R1-1 (B2-G1a .. c), R1-2 (B2-G1d), R1-3 (table cell `title` and the audit file), red
first (`scripts/parity/lg/out/r1fix-red.txt`), green (`r1fix-green.txt`); `lg2AuditTable.test.tsx` T5 updated to the
named words. Live: `scripts/parity/gates/lg/fix-r1.mjs` mock (`out/fix-r1-mock.txt` «S», «X», «W») and real backend
(`out/fix-r1-backend.txt` «S», «B»: «Son giriş: 03.12.2026 23:12 → 03.12.2026 23:41», «Sİ-003 · Status: PENDING →
CANCELLED · DS5 live run», days as «03.12.2026»), 1280 and 390.
