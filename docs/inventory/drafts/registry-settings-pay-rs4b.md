# Inventory: registry - «Tənzimləmələr» «Əmək & Ödəniş» (pay period, pay day, salary start month and its confirm modal) and the «Brauzer yaddaşı» card (group RS, slice RS4b, audit AR-02 part 2)

Status: draft
Scope: group RS (registry part 2), slice RS4b, audit AR-02 part 2 (`docs/AUDIT_2026-11-03.md:170`). RS4b builds the
«Əmək & Ödəniş» section of the settings tab: the worker pay period and pay day (option segments) and the salary start
month per orchard with its one-time confirm modal; and it places the prototype's «Brauzer yaddaşı» card (Sahib only).
The tab frame, the row frame, the option segment control, the save mechanics, the read-only form and the roles are
RS4a (`registry-settings-rs4a.md`): rows here say «frame: RS4a» and list only what this section adds.
Prototype: P:2753-2777 (storage card), P:2798-2803 (month control), P:4042-4047 (confirm modal); logic P:6963,
P:7593 (`cfgPayPeriod`, `cfgPayDay`, `userSalStart` persisted), P:7595 (storage-full toast), P:7653-7666 (storage
values P:7653-7664, clean P:7665-7666; map fix: the map ends at P:7663), P:8427-8429 (pay period / day load), P:9993-9995 (`_cfgSeg`), P:10007-10016 (section rows),
P:10061 (read-only rows), P:16875-16877 (confirm modal state and save); readers P:7799-7828 (`paySchedDueOf`,
`paySchedLbl`), P:9238 (per-party cycle chip), P:7905-7914 (`_salPending`), P:14661 (alert «Maaş uçotunun başlanğıc
ayı yazılmayıb …»), P:16383 (staff form hire-date label). Every P:line above was re-read in the 2026-11-03 file on
2026-11-18.
Map: `wiki/prototype/Registry Settings Logic.md` §3.3 (`:77-98`), §5 (`:127-141`), Live checks (`:143-166`).
Gate: docs/inventory/gates/registry-staff-settings-rs.md
API: AN-103 (pay schedule, R-38), AN-109 (salary start month per orchard), AN-12 (permissions); proposed
AN-new-RS4-1 / -2 (RS4a, settings read / write) and AN-new-RS4-4 (salary start month write).

Draft convention: as RS4a (and the RC drafts, `a6fdfad`).

## Live runs (2026-11-18)

Script `scripts/parity/s3-rs/rs4-proto.mjs [width] [part]` (parts seg, month, storage, roles); outputs
`scripts/parity/s3-rs/out/rs4-proto-1280-{seg,month,storage,roles}.txt`, `rs4-proto-390-{month,storage,roles}.txt`.
Owner data: Quba Bağı (f1) has the start month `{month:'2026-07', who:'Elçin Şəfa', when:'26.10.2026 14:25'}`, no
other orchard has one; `cfgPayPeriod` / `cfgPayDay` unset (weekly, Friday).

### Prototype, observed (live)

- L-1 Section `cfgsec-emek` «Əmək & Ödəniş» (icon `wallet`) 984×294 at 1280 (362×496 at 390). Rows «İşçi ödəniş
  dövrü» (83 high), «Maaş uçotunun başlanğıc ayı» (100), «Ödəniş günü (həftəlik dövrdə)» (65); descriptions verbatim as
  P:10008, P:10009, P:10015.
- L-2 Pay period segment «Həftəlik» (on, 68×28) / «2 həftəlik» (76×28) / «Aylıq» (52×28); pay day «B.e» 42, «Ç.a» 43,
  «Ç.» 36, «C.a» 43, «C.» (on) 36, «Ş.» 35, «B.» 35, all 28 high, 11.5px / 700, padding 7px 12px, on #16a34a white,
  off white #64748b.
- L-3 Picks (`rs4-proto-1280-seg.txt`): «2 həftəlik» → toast «İşçi ödəniş dövrü: 2 həftəlik», audit «Tənzimləmələr ·
  dəyişdirildi · İşçi ödəniş dövrü: Həftəlik → 2 həftəlik», stored «biweekly»; again → no audit. «B.» → toast
  «İşçi ödəniş günü: B.» (the toast / audit label differs from the row label), audit «İşçi ödəniş günü: C. → B.»,
  stored 0; again → no audit. After a reload «2 həftəlik» and «B.» are still on.
- L-4 Start month (`rs4-proto-1280-month.txt`, same texts at 390): Quba Bağı text «İyul 2026-dən · Elçin Şəfa ·
  26.10.2026 14:25» 13px / 600 + hint «dəyişdirilmir»; «Bütün bağlar» text «Bağ seçin — hər bağın öz ayı»; Şamaxı Bağı
  a `type=month` input 170×44 (radius 8, 13px, border #e2e8f0) and «Təsdiqlə…» 93×44 (radius 8, padding 0 14px,
  12.5px / 700, white text) #cbd5e1 `not-allowed` while empty; a click opens nothing.
- L-5 «2026-08» → button #16a34a pointer → modal z 90, 440×187 at 420,356 (350×187 at 390), card radius 14 padding
  20: title «Maaş uçotunun başlanğıc ayı» 15px / 700 #0f172a; text «Şamaxı Bağı: maaş uçotu Avqust 2026-dən başlayır.
  Bundan əvvəlki aylar heç vaxt yoxlanmayacaq. Tarix sonra DƏYİŞDİRİLMİR.»; «Geri» 62×44 (white, #334155, border
  #e2e8f0, 14px / 600) and «Təsdiq edirəm» 133×44 (#16a34a, white). Escape and a click outside keep it open; «Geri»
  closes, nothing stored, the draft «2026-08» stays in the input.
- L-6 «Təsdiq edirəm» → stored `f2: {month:'2026-08', who:'Elçin Şəfa', when:'18.11.2026 21:40'}`, toast «Maaş uçotu
  Avqust 2026-dən başlayır», audit «Tənzimləmələr · maaş uçotu başlanğıcı · Şamaxı Bağı · — → Avqust 2026 (dəyişməz)»,
  the row turns into the text with «dəyişdirilmir».
- L-7 No limit on the month: QA-Bağ «2019-01» → «QA-Bağ: maaş uçotu Yanvar 2019-dən başlayır. …», «2099-12» →
  «… Dekabr 2099-dən başlayır. …» (not confirmed). The draft is one value for the session: after QA-Bağ «2099-12» +
  «Geri», the orchard «Test» shows «2099-12» in its input.
- L-8 Non-Sahib writer (custom role with Reyestr «Tam», 1280, `rs4-proto-1280-roles.txt`): pay period and pay day
  chips are live; the Quba row shows the set month; Şamaxı Bağı reads «yazılmayıb — yalnız Sahib yazır».
- L-9 Mühasib (`rs4-proto-{1280,390}-roles.txt`): pay period «—», pay day «—» (map fix, RS4a L-11), the month row text
  «İyul 2026-dən · …» + «dəyişdirilmir».
- L-10 Storage card (`rs4-proto-{1280,390}-storage.txt`): Sahib only (not for Mühasib or the custom writer); 984×111 at
  1280, 362×127 at 390; head `hard-drive` «Brauzer yaddaşı»; «İstifadə: 0,56 MB (limit ≈ 5 MB) · real data 0,53 MB» 13px
  / 600, «Köhnə test nüsxəsi yoxdur.» 11.5px #64748b, no button. With one seeded `__probeParity` key: «İstifadə: 0,58 MB
  (limit ≈ 5 MB) · real data 0,53 MB · test nüsxələri 1 ədəd, 0,02 MB», the long description, button «Köhnə test
  nüsxələrini sil (1)» 210×44 (white, #b91c1c, border #fecaca); click → «Təsdiqlə — sil» 120×44 (#b91c1c white) and
  «Ləğv et» 80×44; «Ləğv et» brings the first button back; confirm → key removed, toast «1 test nüsxəsi silindi · 0,02 MB
  boşaldı», audit «Tənzimləmələr · təmizləndi · brauzer yaddaşı: 1 test nüsxəsi silindi (0,02 MB); real data
  toxunulmadı», card back to «Köhnə test nüsxəsi yoxdur.».

### App today

Code read (2026-11-18), not run: no settings tab (`src/pages/RegistryPage.tsx:23` redirects). Pay schedule: the
balances rows carry `schedule {period WEEKLY · BIWEEKLY · MONTHLY, nextDue}` (`src/features/finance/schemas.ts:115-118`,
AN-103), shown as the chip in `src/features/finance/components/PayablesSection.tsx:166-176`; the mock fixes it at
weekly, due 7 days after the work day (`src/mocks/handlers/finance.ts:442`, `:470`, `:500`), not «the next pay day».
Salary start month: mock `SALARY_START = { f1: '2026-10' }` (`src/mocks/handlers/finance.ts:2422`; the owner data has
2026-07) feeds the «Bu gün» salary groups (`:2429-2433`, `:4717`, `src/features/finance/components/TodaySection.tsx:42`,
AN-109); no screen writes it. No storage card (the app keeps data on the server; the mock's own storage is the dev MSW
`db`).

## Elements

| id   | element                                                                                                                                                                                                                                                              | prototype                     | status   | ref                                                                             | plan                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| P-1  | Section «Əmək & Ödəniş», icon `wallet`, third card (L-1)                                                                                                                                                                                                             | P:10007                       | api-need | AN-new-RS4-1                                                                    | frame: RS4a                                                                                 |
| P-2  | «İşçi ödəniş dövrü»: «Günəmuzd borcunun ödəniş günü bu qrafikdən törəyir; briqada istisnası Kassa & Balanslardadır.»; segment Həftəlik / 2 həftəlik / Aylıq, default Həftəlik                                                                                        | P:10008                       | api-need | AN-103                                                                          | build; per orchard (owner §30)                                                              |
| P-3  | Period pick: toast «İşçi ödəniş dövrü: {label}», audit «İşçi ödəniş dövrü: {old} → {new}»; the current one again: nothing; kept after a reload (L-3)                                                                                                                 | P:9993-9995, P:8428           | api-need | AN-new-RS4-2                                                                    | build (option save of RS4a)                                                                 |
| P-4  | «Ödəniş günü (həftəlik dövrdə)»: «Pulun verildiyi həftə günü; aylıq dövrdə ayın son günü götürülür.»; segment B.e 1, Ç.a 2, Ç. 3, C.a 4, C. 5, Ş. 6, B. 0, default C.                                                                                                | P:10015                       | api-need | AN-103                                                                          | build; per orchard                                                                          |
| P-5  | Day pick: toast / audit label «İşçi ödəniş günü» («C. → B.»); Sunday stored as 0 and kept after a reload (L-3)                                                                                                                                                       | P:10015, P:8429               | api-need | AN-new-RS4-2                                                                    | build                                                                                       |
| P-6  | «Maaş uçotunun başlanğıc ayı»: description verbatim P:10009 («Bir dəfə yazılır, sonra dəyişmir. … Hər bağın öz ayı var — yuxarıdan bağı seçin.»)                                                                                                                     | P:10009                       | api-need | AN-109                                                                          | build                                                                                       |
| P-7  | «Bütün bağlar»: text «Bağ seçin — hər bağın öz ayı» (L-4)                                                                                                                                                                                                            | P:10010                       | api-need | AN-109                                                                          | build                                                                                       |
| P-8  | Orchard with a month: text «{Ay} {YYYY}-dən · {who or —} · {when}» 13px / 600 + hint «dəyişdirilmir» (L-4)                                                                                                                                                           | P:10011                       | api-need | AN-new-RS4-4                                                                    | build; who / when from the backend                                                          |
| P-9  | Not Sahib, no month: text «yazılmayıb — yalnız Sahib yazır» (L-8)                                                                                                                                                                                                    | P:10012                       | api-need | AN-new-RS4-4                                                                    | build; Sahib only                                                                           |
| P-10 | Sahib, no month: `type=month` input 170×44 + «Təsdiqlə…» 93×44, #cbd5e1 `not-allowed` until a `YYYY-MM` value, then #16a34a pointer (L-4, L-5)                                                                                                                       | P:10013-10014, P:2798-2803    | api-need | AN-new-RS4-4                                                                    | build; month limits per RSQ-RS4-7 (Q342: once, Sahib only, owner `sources/wiki/log.md:204`) |
| P-11 | «Təsdiqlə…» while empty: nothing                                                                                                                                                                                                                                     | P:10014                       | api-need | AN-new-RS4-4                                                                    | build (button disabled)                                                                     |
| P-12 | Confirm modal: overlay rgba(15,23,42,.5) z 90, card radius 14 padding 20 max 440 gap 12; title 15px / 700; text 13px #334155 line 1.55 «{orchard}: maaş uçotu {Ay YYYY}-dən başlayır. Bundan əvvəlki aylar heç vaxt yoxlanmayacaq. Tarix sonra DƏYİŞDİRİLMİR.» (L-5) | P:4042-4047, P:16875-16876    | built    | src/shared/ui/ConfirmDialog.tsx:34                                              | reuse the confirm dialog frame                                                              |
| P-13 | «Geri» (outline, 44 high) closes, nothing stored, the draft stays (L-5)                                                                                                                                                                                              | P:4046, P:16876               | built    | src/shared/ui/ConfirmDialog.tsx:34                                              | reuse                                                                                       |
| P-14 | Escape and a click outside keep the modal open (L-5)                                                                                                                                                                                                                 | P:4043                        | built    | src/shared/ui/ConfirmDialog.tsx:34                                              | frame rule RC1 I-29 (Escape closes in the app)                                              |
| P-15 | «Təsdiq edirəm»: writes `{month, who, when}`, audit «Tənzimləmələr · maaş uçotu başlanğıcı · {orchard} · — → {Ay YYYY} (dəyişməz)», toast «Maaş uçotu {Ay YYYY}-dən başlayır», draft cleared (L-6)                                                                   | P:16877                       | api-need | AN-new-RS4-4                                                                    | build; busy while saving                                                                    |
| P-16 | The orchard already has a month (two tabs): «Təsdiq edirəm» only closes                                                                                                                                                                                              | P:16877                       | api-need | AN-new-RS4-4                                                                    | backend 409, the row reloads                                                                |
| P-17 | No limit on the month: «2019-01» and «2099-12» accepted (L-7)                                                                                                                                                                                                        | P:10013                       | api-need | AN-new-RS4-4                                                                    | per RSQ-RS4-7                                                                               |
| P-18 | The month draft is one session value: it survives an orchard switch (L-7)                                                                                                                                                                                            | P:10013, P:16877              | api-need | AN-new-RS4-4                                                                    | per RSQ-RS4-8                                                                               |
| P-19 | Read-only role: pay period / pay day «—» (map fix), the month text as for Sahib (L-9)                                                                                                                                                                                | P:10061                       | api-need | AN-new-RS4-5                                                                    | per RSQ-RS4-6 (show the chosen option)                                                      |
| P-20 | Readers: the alert «Maaş uçotunun başlanğıc ayı yazılmayıb — maaşlar avtomatik hazırlanmır» for an orchard with monthly staff and no month; the staff form's hire-date label names the start month                                                                   | P:14661, P:7910-7912, P:16383 | api-need | AN-109                                                                          | the alert with Xəbərdarlıqlar (not built); the label in RS1                                 |
| P-21 | «Brauzer yaddaşı» card (Sahib only): usage line, description, no button without test copies (L-10)                                                                                                                                                                   | P:2753-2777, P:7653-7664      | n-a      | prototype tooling: localStorage (P:7655-7657); the app keeps data on the server | per RSQ-RS4-9 (default n-a)                                                                 |
| P-22 | «Köhnə test nüsxələrini sil (n)» → «Təsdiqlə — sil» / «Ləğv et»; confirm removes the `__snap/pre/probe/fp/post/rv` keys, toast «{n} test nüsxəsi silindi · {MB} boşaldı», audit (L-10)                                                                               | P:2764-2774, P:7664-7666      | n-a      | prototype tooling: browser keys `^__(snap\|pre\|probe\|fp\|post\|rv)` (P:7656)  | per RSQ-RS4-9                                                                               |
| P-23 | Toast «Yadda saxlanılMADI — brauzer yaddaşı doludur. …» on a failed browser write                                                                                                                                                                                    | P:7595                        | n-a      | browser storage quota; the app reports failed requests (B-15)                   | none                                                                                        |

## Behaviour table (from the prototype source and the live runs; tests red first)

| row  | input / action                                           | prototype result                                                                                         | P:line          |
| ---- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| B-1  | period «2 həftəlik»                                      | live: toast, audit «Həftəlik → 2 həftəlik», stored biweekly                                              | P:9993-9995     |
| B-2  | the same period again                                    | live: no audit; code: no toast                                                                           | P:9993          |
| B-3  | pay day «B.» (Sunday)                                    | live: toast «İşçi ödəniş günü: B.», stored 0; after a reload still «B.»                                  | P:10015, P:8429 |
| B-4  | the same day again                                       | live: no audit                                                                                           | P:9993          |
| B-5  | period «Aylıq», then a day chip                          | code: the day is stored but due dates use the month's last day                                           | P:7804          |
| B-6  | month row, «Bütün bağlar»                                | live: «Bağ seçin — hər bağın öz ayı»                                                                     | P:10010         |
| B-7  | month row, orchard with a month                          | live: «İyul 2026-dən · Elçin Şəfa · 26.10.2026 14:25» + «dəyişdirilmir»                                  | P:10011         |
| B-8  | month row, custom writer role, no month                  | live: «yazılmayıb — yalnız Sahib yazır»                                                                  | P:10012         |
| B-9  | «Təsdiqlə…» with an empty input                          | live: #cbd5e1 not-allowed, no modal                                                                      | P:10014         |
| B-10 | «2026-08» + «Təsdiqlə…»                                  | live: modal z 90 440×187 with the text                                                                   | P:16876         |
| B-11 | Escape / click outside the modal                         | live: stays open                                                                                         | P:4043          |
| B-12 | «Geri»                                                   | live: closes, nothing stored, input keeps «2026-08»                                                      | P:16876         |
| B-13 | «Təsdiq edirəm»                                          | live: stored, toast «Maaş uçotu Avqust 2026-dən başlayır», audit «— → Avqust 2026 (dəyişməz)», text row  | P:16877         |
| B-14 | double click «Təsdiq edirəm»                             | code: the first click writes and closes; the second finds no modal (and a month already set only closes) | P:16877         |
| B-15 | failed request                                           | n-a in the prototype; app: error toast, modal stays, button re-enabled                                   | —               |
| B-16 | «2019-01» / «2099-12»                                    | live: accepted in the modal text (not confirmed)                                                         | P:10013         |
| B-17 | draft, then switch orchard                               | live: the other orchard's input shows the draft                                                          | P:10013         |
| B-18 | Mühasib                                                  | live: pay period / day «—», month text, no storage card                                                  | P:10061, P:7657 |
| B-19 | 390                                                      | live: section 362 wide, rows wrap, modal 350×187                                                         | P:2786, P:4043  |
| B-20 | storage card with a seeded copy: ask, «Ləğv et», confirm | live: as L-10                                                                                            | P:7664-7666     |

## Readers (what a change of this section must reach)

App: pay period / day → the balances schedule chip (`PayablesSection.tsx:166-176`) and the wage due dates of «Bu gün»
and «Verəcəyik» (`TodaySection.tsx`, mock `src/mocks/handlers/finance.ts:442`, `:470`, `:500`; AN-103); start month →
the pending salary groups (`src/mocks/handlers/finance.ts:2422`, `:2433`, `TodaySection.tsx:42`), the salary dialog months
(`src/features/finance/components/SalaryDialog.tsx:60`, `:73`; whether it hides months before the start is not
verified), the staff form hire-date label (RS1). Prototype: `paySchedDueOf` / `paySchedLbl` P:7799-7828, the
per-party cycle chip P:9238, `_salPending` P:7905-7914, the alert P:14661.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

- Pay period and pay day in the settings read / write (AN-new-RS4-1, AN-new-RS4-2 of RS4a); the backend derives the
  wage due dates from them (AN-103).
- AN-new-RS4-4 Salary start month per orchard (extends AN-109): `salaryStart {month, setByName, setAt}|null` on `GET
/v1/farm-settings?farmId`; `PUT /v1/farm-settings/salary-start {farmId, month}` Sahib only, 409 when the orchard
  already has one, 422 for a month outside the rule of RSQ-RS4-7; audit «maaş uçotu başlanğıcı».

## Mock seed needs

- f1 start month 2026-07 as the owner data (the mock has 2026-10, `finance.ts:2422`), f2 none (the input state), a
  third orchard none; pay period / day per orchard (f1 weekly Friday, f2 biweekly Sunday); the balances schedule mock
  reads them.

## Open questions (for the group question file)

Mapped, not asked again: pay period, pay day and the start month are per orchard (owner §30, 3.16:26; the prototype
keeps period / day for the whole organisation); the confirm modal's Escape follows the app modal frame (RC1 I-29);
read-only option rows show the chosen option (RSQ-RS4-6 of RS4a).

- RSQ-RS4-7 Salary start month limits. Prototype: any month, also «2019-01» and «2099-12» (L-7), and it can never be
  changed («Tarix sonra DƏYİŞDİRİLMİR»). Choices: a) not later than the current month, any earlier month; never changed
  afterwards (as the prototype); b) as the prototype (any month); c) as a, and the Sahib may correct it while the orchard
  has no salary record yet. Default a. Recommendation a: a future month silently stops the monthly salary preparation
  until then, and the write cannot be undone; c needs a backend rule nobody specified yet.
  Source check 2026-11-18 (Q342): «written once, never changed» is the owner's 25.10 decision (`sources/wiki/log.md:204`;
  `sources/wiki/Regression Checklist.md:455`: Sahib only, once), so c contradicts it; the future-month limit stays an
  open choice; a kept.
- RSQ-RS4-8 The typed month follows an orchard switch (L-7: QA-Bağ's «2099-12» appeared on «Test»). Choices: a) the
  input is empty for each orchard (cleared on a switch); b) as the prototype. Default a. Recommendation a: the write is
  permanent, so a value typed for another orchard must not be one click away from being confirmed here.
- RSQ-RS4-9 «Brauzer yaddaşı» card. It measures and cleans the prototype's own browser storage (localStorage keys of
  test copies, P:7655-7663); the app keeps its data on the server. Choices: a) not built (n-a: prototype tooling); b)
  build an equivalent (nothing to measure in the app). Default a. Recommendation a: the card has no meaning without the
  prototype's localStorage; no silent cut, so it is asked.

## Not verified live

- The wage due dates after a period / day change (readers P:7799-7828, P:9238: code only).
- The alert P:14661 (Xəbərdarlıqlar page not opened).
- A double click on «Təsdiq edirəm» (code P:16877 only).
- The salary dialog's months before the start month in the app (not run; the lead runs the app).

## Build (2026-11-19, commit 2f1ff5c; gate pending, not pushed)

Built on the «Tövsiyəm» line of owner Q341 a (readers see «Həftəlik», «C.»), Q342 a (not after the current month,
written once: owner 25.10 `sources/wiki/log.md:204`, `sources/wiki/Regression Checklist.md:455` «yalnız Sahib, bir
dəfə»), Q343 a (the typed month is cleared on an orchard switch: the row is keyed by the orchard) and Q344 a (no
«Brauzer yaddaşı» card); the frame, the option save and the roles are RS4a. AN-new-RS4-4 is AN-273; the pay period /
day read and write are AN-269 / AN-270, their readers AN-272.

Mock: `PUT /v1/farm-settings/salary-start` (Sahib only, 409 when set, 422 after the current month or a bad month); the
«Bu gün» salary groups start at the orchard's stored `salaryStart` (the fixed `SALARY_START` map is gone); f1 keeps
the mock's 2026-10 with «Elçin Şəfa · 26.10.2026 14:25» (the owner data has 2026-07: not changed, the finance seed and
tests rest on October), f2 has none. Wage lines of a category without its own schedule are due on the orchard's
general schedule (`generalDue`, P:7799-7807) and the crew chip carries its period; a category schedule still dates
+7 days (AN-254). `src/test/finance.test.tsx` overdue chip 22 → 28 days (the crew's oldest line is due the Friday after
its Thursday).

Tests: `src/test/registrySettingsPayRs4b.test.tsx` 13 (seen red: 13 failed before the code; the UI rows on the missing
heading, the PUT on the MSW unhandled request, the salary groups on `expected false to be true`, the due dates on
`wageRows is not a function`). Live `scripts/parity/s3-rs/rs4b-app.mjs` at 1280 / 390 (`out/rs4b-app-*.txt`).

| row  | status                    | ref                                                                                                                  |
| ---- | ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| P-1  | built                     | `SettingsView.tsx` third card «Əmək & Ödəniş», icon `Wallet` (live heads order)                                      |
| P-2  | built (AN-269)            | `optionRow('payPeriod')` Həftəlik / 2 həftəlik / Aylıq, per orchard                                                  |
| P-3  | built (AN-270)            | toast «İşçi ödəniş dövrü: 2 həftəlik»; the same chip sends nothing                                                   |
| P-4  | built (AN-269)            | B.e 1 .. Ş. 6, B. 0                                                                                                  |
| P-5  | built                     | toast «İşçi ödəniş günü: B.»; Sunday stored 0                                                                        |
| P-6  | built                     | description verbatim P:10009                                                                                         |
| P-7  | built                     | «Bütün bağlar»: «Bağ seçin — hər bağın öz ayı»                                                                       |
| P-8  | built (AN-273)            | «{Ay} {YYYY}-dən · {setByName} · {setAt}» + «dəyişdirilmir»                                                          |
| P-9  | built                     | not Sahib, no month: «yazılmayıb — yalnız Sahib yazır» (live Menecer on Şamaxı)                                      |
| P-10 | built (Q342 a)            | `SalaryStartRow.tsx` `type=month` 170×44 `max` = this month; «Təsdiqlə…» 93×44 #cbd5e1 not-allowed → #16a34a pointer |
| P-11 | built                     | the button is disabled while empty (live: no dialog)                                                                 |
| P-12 | built                     | `ConfirmDialog` width `salaryStart` 440 (P:4043), the text verbatim; the app frame adds the icon tile (242 high)     |
| P-13 | built                     | «Geri» (`cancelLabel`) closes, nothing sent, the month stays                                                         |
| P-14 | built (RC1 I-29)          | Escape and an outside click close (the app modal frame); the prototype keeps it open                                 |
| P-15 | built (AN-273)            | PUT once (double click sends one), toast «Maaş uçotu Avqust 2026-dən başlayır», the row turns into the text          |
| P-16 | built (AN-273)            | a 409 shows its error and refetches the row (code; no test drives the 409 from the UI)                               |
| P-17 | built (Q342 a)            | a month after this one: the button off and «Cari aydan sonrakı ay seçilə bilməz.»; the backend 422                   |
| P-18 | built (Q343 a)            | `SalaryStartRow` keyed by the orchard: the input is empty after a switch (live «»)                                   |
| P-19 | built (Q341 a)            | Mühasib: «Həftəlik», «C.», the month text                                                                            |
| P-20 | api-need (AN-109, AN-272) | the alert waits for Xəbərdarlıqlar; the hire-date label is RS1's                                                     |
| P-21 | n-a (Q344 a)              | prototype tooling: its own localStorage                                                                              |
| P-22 | n-a (Q344 a)              | prototype tooling                                                                                                    |
| P-23 | n-a                       | browser storage quota; a failed request shows its error                                                              |

Counts: 19 built, 1 api-need, 3 n-a (23).

Readers re-checked after a save (live, 1280 and 390): the period pick changes the Kassa crew chips to «qrafik: 2
həftəlik» and, after «Aylıq», «qrafik: aylıq (ay sonu)» (a category with its own schedule keeps «həftəlik», AN-254);
the start month Avqust 2026 on Şamaxı brings its «Avqust / Sentyabr / Oktyabr 2026 maaşları · 3 işçi» groups into
Kassa «Bu gün». In the mock tests: the due dates of the general schedule (monthly = the month's last day, weekly = the
pay weekday within 7 days). Not re-checked: the salary dialog's months (`SalaryDialog.tsx`), the staff form label.

Differences left: the confirm is 242 high with the app's icon tile and 39-high buttons (prototype 187 / 44); Escape
and an outside click close it (app frame); the seed month is Oktyabr, the owner data İyul.

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                              | input / action                                                       | expected (source)                                                                                                                                                                                                                                                                                                                                                        | P:line  |
| -------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| P-G41 (gate BG1b G-41 = BG2 G-7) | Sahib on an archived farm (Şamaxı archived in the mock), month unset | no month input, no «Təsdiqlə…»; the row reads «yazılmayıb — arxivdəki bağa yazılmır» (owner decision 6a; BE `PUT /farm-settings/salary-start` has no `@AllowsArchivedFarm`, `farm-settings.controller.ts:136-138`). The mock's PATCH, salary-start and initial-investment writes answer 422 `F09-1` there. Test `bg1bFixR1` «G-41»; live `fix-r1/out/settings-fix-*.txt` | n-a     |
| P-G41b                           | Sahib on the same farm active                                        | the month input and «Təsdiqlə…» stay (P-1 .. P-12 unchanged)                                                                                                                                                                                                                                                                                                             | P:10014 |
