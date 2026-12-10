# Inventory: finance / dashboard / registry - Phase OC owner answers (OC1 .. OC7) and the AGV OC fixes

Status: draft
Prototype: P:1445-1455 (Gəlir «Satış xülasəsi» markup, note at P:1455), P:12700-12705 and P:10197 (its note text),
P:15651 (PHI text `giPhiStr`), P:12051-12053 (salary month), P:16344 / P:7858 (role placeholder, built-in names),
P:7747 / P:16591 (role name fold); `sources/Super Admin.dc.html` P:609, P:726-727, P:888-904, P:1100-1101, P:1118 (DOC3)
Gate: docs/inventory/gates/oc-owner-answers.md (not run: written after the fact for audit `docs/audit/parts/agv-oc.md`
P-1; the parity gate is the orchestrator's call)

Owner answers (each the rule; question lines from `MORNING_QUESTIONS.md`, cited as the audit checked them,
`docs/audit/parts/agv-oc.md:19-21`; Q730 opened here): Q604 b :3655, Q616 b :3842, Q617 b :3861-3862, Q673 b :4660,
Q667 b :4570, Q728 a :4791, Q589 a :3421-3422, Q730 a :4835-4836 (default a, «Built: a (AGV3)» :4840).

OC1 .. OC7 were built before this inventory (commit f6b01b6a, tests and code in one commit), so their own «red first»
cannot be shown (audit P-1); the rows below record them with their refs, and the AGV fixes carry the red evidence.

| id    | element                                                                                                          | prototype                                        | status | ref                                                         |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------ | ----------------------------------------------------------- |
| OC-1  | Salary row sub-line «{n} gün gəlib · {m} iş günü» (Q604 b)                                                       | n-a (owner Q604)                                 | built  | src/features/finance/components/SalaryDialog.tsx:596        |
| OC-1a | en plural of that line («1 day attended · 1 work day»), az / en `_one` / `_other` (AGV OC1-1)                    | n-a                                              | built  | src/shared/i18n/locales/az.json:5070                        |
| OC-2  | Gəlir head «Maya dəyəri» / «Xalis marja» = Σ season read `costOfSold` / revenue (Q616 b, BR-179)                 | P:1445-1455                                      | built  | src/mocks/handlers/finance.ts:6494                          |
| OC-2a | Head note states the rule, per-fruit ₼/kq clause removed (Q730 a, AGV OC2-1)                                     | P:1455, P:12705                                  | built  | src/features/finance/components/IncomeCards.tsx:54          |
| OC-2b | Empty note while no harvest fact (kept)                                                                          | P:10197                                          | built  | src/features/finance/components/IncomeCards.tsx:54          |
| OC-2c | No double count: the fruit clause leaves the head, tests stop asserting it (AGV OC2-2)                           | n-a                                              | built  | src/test/finance.test.tsx:2973                              |
| OC-2d | `uncosted.products` names the variety (bare name = itself) (BR-179 DOC2:1895, AGV OC2-3)                         | n-a                                              | built  | src/mocks/handlers/finance.ts:6516                          |
| OC-2e | Head mock = season read's view and variety match (bare name, outside open season) (AGV OC2-4)                    | n-a                                              | built  | src/mocks/handlers/finance.ts:6494                          |
| OC-2f | Head tests compare against `seasonIncome`, not a recomputed formula (AGV OC2-5)                                  | n-a                                              | built  | src/test/finance.test.tsx:2917                              |
| OC-3  | 422 PHI refusal opens the reason box, re-send carries `phiReason` (Q617 b)                                       | P:15651                                          | built  | src/features/finance/components/IncomeDrawer.tsx:539        |
| OC-3a | JSDoc of `phiText` back above `phiText` (AGV OC3-1)                                                              | n-a                                              | built  | src/features/finance/components/IncomeDrawer.tsx:157        |
| OC-3b | Tests: plain text, preview with phi null, six clears, field without rule (AGV OC3-2)                             | P:15651                                          | built  | src/test/phaseOcFinance.test.tsx:258                        |
| OC-4  | Dashboard chart sub-manat axis ticks «0, 0,4, 0,8, 1,2» (Q673 b)                                                 | n-a (owner)                                      | built  | src/test/phaseOcRest.test.tsx:20                            |
| OC-5  | Chart without money: title + «Məbləğlər gizlidir», no retry (Q667 b)                                             | n-a (owner)                                      | built  | src/features/dashboard/components/IncomeExpenseChart.tsx:46 |
| OC-5a | Front-gated path tested: Operator with dashboard «Baxır», no money, no chart read (AGV OC5-2)                    | n-a                                              | built  | src/test/phaseOcRest.test.tsx:99                            |
| OC-5b | Hidden title's year from the client clock (AGV OC5-1): kept, see note N-1                                        | n-a                                              | n-a    | no backend year when hidden (N-1)                           |
| OC-6  | Mock agronomy: spraying by `systemKey === 'SPRAYING'` (Q728 a); test restores `TASK_TYPES` (OC6-1)               | n-a                                              | built  | src/test/phaseOcRest.test.tsx:142                           |
| OC-7  | «Yeni rol»: max 60, system names refused locally (Q589 a)                                                        | P:7747, P:16591                                  | built  | src/features/registry/components/NewRoleDialog.tsx:10       |
| OC-1b | Mock serves the figures: `attendanceDays` / `workDays` = the month sheet's came / closed-work days (gate OC G-1) | n-a (owner Q604; backend figure)                 | built  | src/mocks/handlers/finance.ts:3553                          |
| OC-1c | Salary «Ay» switch alone does not make the form dirty (gate OC G-5, decision N-4)                                | P:12051-12053                                    | built  | src/features/finance/components/SalaryDialog.tsx:202        |
| OC-7d | «Rol adı» placeholder is an accepted name: «məs. Anbardar» / «e.g. Storekeeper» (gate OC G-2)                    | P:16344, P:7858                                  | built  | src/shared/i18n/locales/az.json:651                         |
| OC-7a | Hard-coded system name list (AGV OC7-1): kept, see note N-2                                                      | P:7747                                           | n-a    | no shared source for both locales (N-2)                     |
| OC-7b | RE3-5 a live custom-role duplicate → backend 422 `3.10.5-unique` under the field (AGV RE3-A)                     | P:16591                                          | built  | src/test/contractRE3.test.tsx:182                           |
| OC-7c | RE3-1 title «max 60» (AGV RE3-C)                                                                                 | n-a                                              | built  | src/test/contractRE3.test.tsx:147                           |
| DOC3  | D-1 .. D-6 corrected in `docs/backend/DOC3-2026-12.md` (BR-163 .. BR-173)                                        | P:609, P:726-727, P:888-904, P:1100-1101, P:1118 | n-a    | backend document, no UI (N-3)                               |

Notes:

- N-1 (OC5-1): when money is hidden the chart read is not sent (`seesMoney` false) or answers 403, so no backend year
  exists; the title keeps `new Date().getFullYear()` (`IncomeExpenseChart.tsx:27`). A tab open over New Year shows the
  old year until reload. Left as is.
- N-2 (OC7-1): `shell.roles.*` holds only one locale's labels per file and no «Operator (briqadir)»; the refusal must
  fold the names of both locales, so there is no shared source to read. Left as is.
- N-3 (DOC3): D-1 chip counts after `q` only (P:897-903); D-2 INACTIVE needs a sign-in and has no status condition
  (P:726-727); D-3 export times follow DOC2 BR-124 (the caller's zone), day counts' «today» labelled Proposal; D-4
  `Satış AZN` whole manat (P:1101), `Son aktivlik` date only (P:609, P:1101), file names as P:1100 / P:1118 (date
  suffix a Proposal); D-5 missing expiry first (P:904); D-6 `Math.floor`, 20 codes, rule id, owner tie-break, alert
  tie-breakers, statistics window labelled Proposal.
- Mock rule kept from before: a variety row with harvest but nothing sold adds nothing, so `cost` stays null while no
  costed variety sold (as before OC2). BR-179's «per-kg lines unchanged» keeps `costPerKgByFruit` in the DTO; the app
  reads it only for the empty-note test.
- Not covered: the sixth refusal clear, a lots change (`IncomeDrawer.tsx` `IncomeLotBlock` onChange), has no test: the
  lot block needs a preview with own lots, which the refusal fixtures (preview 404) do not reach.

## Behaviour table

N-4 (gate OC G-5, decided 2026-12-10): in the prototype the salary month is a view switch, not a typed value: changing it
drops the draft without asking (`onSalaryMonth` P:12053 sets `salaryDraft: {}`) and the month survives a close (the
open keeps `salaryMonth`, P:12051). So a month change alone does not make the dialog dirty under Q717 a; a typed amount,
person or reason still does (B21).

Red = the failing line seen before the code (or, for tests that cover code already built in f6b01b6a, under a
temporary mutation of that code, reverted after; marked «mut»).

| #   | input / action                                                                        | expected                                                                                                     | source                             | test                                    | Red                                                                                              |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| B1  | Gəlir head with sales, mock seed                                                      | note «Maya dəyəri = satılan sortların öz mayasının cəmi … Maya paneli.»; no ₼/kq                             | Q730 a :4835                       | finance.test.tsx:3042, :2326            | «Unable to find an element with the text: Maya dəyəri = …»                                       |
| B2  | Same, one fruit one orchard; «Bütün bağlar» list                                      | the same rule sentence, no «Canlı maya», no per-kg figure                                                    | Q730 a :4835                       | finance.test.tsx:3042                   | same                                                                                             |
| B3  | Head with no harvest fact (`costPerKgByFruit` empty)                                  | empty note kept                                                                                              | P:10197                            | finance.test.tsx:3042                   | (passed before; kept behaviour)                                                                  |
| B4  | Seed head f1, then + peach sale                                                       | `cost` / `margin` = Σ season read `costOfSold` / revenue − cost                                              | Q616 b, BR-179 DOC2:1891-1894      | finance.test.tsx:2929                   | (equal on the seed before the fix: audit OC2-4)                                                  |
| B5  | + «Alma — Gala» 0,5 t (no harvest)                                                    | uncosted `['Armud', 'Gala']`, 0,8 t, 610 ₼; head = season read                                               | BR-179 DOC2:1895                   | finance.test.tsx:2973                   | «expected { products: [ 'Alma', 'Armud' ] … } to deeply equal { products: [ 'Armud', 'Gala' ] …» |
| B6  | «Bütün bağlar»: f2 «Üzüm — Mədrəsə» no harvest                                        | uncosted names «Şamaxı Bağı · Mədrəsə»                                                                       | BR-179 DOC2:1895, Q71 a            | finance.test.tsx:3020                   | «expected [ 'Quba Bağı · Armud', …(1) ] to deeply equal …»                                       |
| B7  | + bare «Golden» 0,4 t and «Alma — Golden» dated 2025-06-10                            | head = season read (91 026); uncosted `['Armud','Gala','Golden']`, 1,8 t                                     | BR-179 DOC2:1891-1895 (AGV OC2-4)  | phaseOcFinance.test.tsx:66              | «expected 119472 to be 91026»                                                                    |
| B8  | en `attended` / `workDays` with 1 and 22 / 18; az the same                            | «1 day attended · 1 work day», «22 days attended · 18 work days»; az unchanged                               | AGV OC1-1                          | phaseOcFinance.test.tsx:54              | «Received: "finance.salary.attended · finance.salary.workDays"»                                  |
| B9  | Save → 422 `details.field: 'phiReason'`, no rule, no range (preview 404)              | reason box opens, plain text «bu satış gözləmə müddəti bitmədən …», no «FIFO»                                | Q617 b; ApiError.ts:58-62          | phaseOcFinance.test.tsx:258             | mut (field check dropped): «Unable to find role="textbox" and name "Səbəb (məcburi) …"»          |
| B10 | Preview answered with phi null, save → 422 R-30 with range                            | box with «FIFO: 0 kq – 50 kq», a fresh preview POST after the refused save                                   | Q617 b; IncomeDrawer.tsx:544       | phaseOcFinance.test.tsx:265             | mut (refetch removed): «expected false to be true»                                               |
| B11 | Refused, then type in «Miqdar»                                                        | box gone                                                                                                     | IncomeDrawer.tsx quantity onChange | phaseOcFinance.test.tsx:321 «quantity»  | mut (clears removed): «expected <input …(4)></input> to be null»                                 |
| B12 | Refused, then change «Tarix»                                                          | box gone                                                                                                     | IncomeDrawer.tsx date onChange     | phaseOcFinance.test.tsx:321 «date»      | mut: same                                                                                        |
| B13 | Refused, then «Xidmət / Digər gəlir» and back to «Satış»                              | box does not come back                                                                                       | IncomeDrawer.tsx kind onClick      | phaseOcFinance.test.tsx:321 «sale type» | mut: same                                                                                        |
| B14 | Refused, then product → «Digər məhsul…»                                               | box gone                                                                                                     | IncomeDrawer.tsx product onChange  | phaseOcFinance.test.tsx:321 «product»   | mut: same                                                                                        |
| B15 | Refused, then farm → f2                                                               | box gone                                                                                                     | IncomeDrawer.tsx farm onChange     | phaseOcFinance.test.tsx:321 «farm»      | mut: same                                                                                        |
| B16 | Operator with dashboard «Baxır», money off, opens İdarə paneli                        | no `GET /dashboard/monthly-chart`; title «Gəlir və xərc · {year}» + «Məbləğlər gizlidir»                     | Q667 b; DashboardView.tsx:45       | phaseOcRest.test.tsx:99                 | mut (`seesMoney` forced on): «Unable to find … heading … "Gəlir və xərc · 2026"»                 |
| B17 | OC6 test ends                                                                         | `TASK_TYPES` has no `tt-f1-custom-spray-name`                                                                | AGV OC6-1                          | phaseOcRest.test.tsx:142                | «expected true to be false»                                                                      |
| B18 | «Yeni rol»: «BAGBAN kömekçisi» while «Bağban Köməkçisi» exists                        | one POST, 422 `3.10.5-unique` → ««BAGBAN kömekçisi» adlı rol artıq var.»; form stays                         | P:16591, BR-180                    | contractRE3.test.tsx:182                | mut (rule mapping changed): «Unable to find … «BAGBAN kömekçisi» adlı rol artıq var.»            |
| B19 | Salary dialog, f1, month 2026-10 (seed: emp-f1-1 on 22.10 + 25.10, emp-f1-2 on 22.10) | «2 gün gəlib · 1 iş günü», «1 gün gəlib · 1 iş günü»; December «1 gün gəlib · 0 iş günü» ×2 (today's record) | gate OC G-1; attendance.ts:107-110 | phaseOcFinance.test.tsx:67              | «expected +0 to be 2» (2026-12-10, before the fix)                                               |
| B20 | Salary dialog: «Ay» → 2026-10, nothing typed, Escape                                  | dialog closes, no «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?»                                              | P:12053; N-4                       | phaseOcFinance.test.tsx:81              | failed before the fix (the ask stayed open; 2026-12-10)                                          |
| B21 | Salary dialog: an amount typed, Escape                                                | the ask (Q717 a)                                                                                             | Q717 a                             | live fix-oc.mjs `typedEscape`           | n-a (unchanged behaviour, re-run live 1280 / 390: ask 1)                                         |
| B22 | «Yeni rol»: type the placeholder's example «Anbardar», «Əlavə et»                     | no refusal, one POST, «Yadda saxlanıldı»; «Mühasib» still refused, 0 POST                                    | P:16344, P:7858; Q589 a            | phaseOcRest.test.tsx:202                | «expected [ 'Mühasib', 'Accountant' ] to not include 'Mühasib'»                                  |
