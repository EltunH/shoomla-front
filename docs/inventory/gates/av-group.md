# Gate: AV - the 25 open «not verified» audit rows (group gate, round 1)

Date: 2026-12-05
Checked: one fresh checker on `scripts/parity/gates/av/BRIEF.md`, 16:38 - 17:07 AST (wall time about 29 min). Inventories
`docs/inventory/drafts/av1-shell-fieldwork.md` (AR-20, AR-22, FW-18, FW-21, M-13), `av2-finance-income-expense.md` (F-10,
D-11, D-12, D-14 .. D-17), `av3-finance-records-maya.md` (M-12, M-14, M-15, M-20, M-22, M-23, Y-11, Y-12),
`av4-finance-part2.md` (F2-04, F2-08, F2-11, F2-12, F2-16); questions `docs/questions/av.md` Q711 .. Q715 and its decided
list. Commits AV1 `9b8cf117` .. AV4 `707acc03`; the `M` src files of the working tree equal HEAD (`git diff
--ignore-cr-at-eol --stat -- src` empty). Code read: the whole AV src diff `9b8cf117~1..707acc03` (42 files).
Live, my own runs (outputs `scripts/parity/gates/av/out/`): (a) the builder's two-sided probes re-run by me, prototype
8090 with the owner data (Sahib) and app mock 5173 (`sahib@`), 1280 and 390: `r1-shell-ar20/ar21/ar22.log`,
`r1-fw18.log`, `r1-fw21.log`, `r1-m13.log`, `r1-fin-{f10,d11,d12,d17}-{1280,390}.log`, `r1-exp-d14.log`,
`r1-exp-d15.log`, `r1-bproto-{1280,390}.log` (every part B row on the prototype), `r1-av2app-*`, `r1-av3app-*`,
`r1-av4app-*` (`r1-rerun.sh`); (b) my own probes `r1-gate.mjs` (parts `auth`, `fw`, `exp`, `capex`, `roles`, `lot`):
`r1-auth-*`, `r1-fw-*`, `r1-exp-*`, `r1-exp2-1280`, `r1-capex-1280`, `r1-role-<role>-1280` for `sahib@`, `muhasib@`,
`menecer@`, `aqronom@`, `operator@`, `baxis@`, `teskilat@`, `r1-role-{sahib,operator,muhasib}-390`, `r1-lot-*`;
(c) real backend 5180 / API 5000, one `sahib@shoomla.az` login, in-app navigation only, 1280 then 390 in the same page,
no write (`r1-backend.mjs`, `r1-backend.log`). Tests: `npx vitest run` of the four `av*` files plus `fieldWork.test.tsx`
and `fieldWorkNormDose.test.tsx`: 6 files, 143 passed (`r1-vitest.txt`); `npm run i18n:check` ok, 5454 keys
(`r1-i18n.txt`); `scripts/check-rtl.mjs` ok (`r1-rtl.txt`). Builder e2e `scripts/parity/av/out/e2e-pre-gate.txt` 42
passed (read, not re-run). Backend read: `machinery/controllers/machine.controller.ts:42`, `:57`,
`models/machine/machine-response.dto.ts:28`, `settings/models/farm-settings/farm-settings-response.dto.ts:47`,
`finance/repos/shipment.repo.ts:108`.
Result: pass

Overall: 0 bug, 0 risk, 6 nit, 0 q.

## Findings

| id  | severity | inventory row                      | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | evidence                                                                                                               |
| --- | -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | F2-12 residual (outside AV: F2-06) | The lot card is 700 wide at 1280, the prototype's 880 (`width="record"`, `Modal.tsx:25` `max-w-[700px]`; prototype inline `max-width:700px` widened to `min(880px,92vw)` by the ≥ 5-children rule P:56-59, `wiki/prototype/Finance Lots Logic.md:83`). This is audit row F2-06, which `docs/inventory/drafts/A4-open-2026-11-19.md:146` marks `built` with exactly the 700 value it was filed for: that status is wrong, F2-06 is open. CF1a does not decide the lot card (it measured only the lot close 440 / reopen 880 confirms, `cf1-confirm-frame.md:227-228`). Not an AV row (F2-12, the 85vh cap, holds), so it does not block this gate; reopen F2-06 and fix it in its own slice (the 390 card is equal). AVF: fixed in `a8709ff6` (lot card `grows`, 880 at 1280, 350 at 390; `avf-gate-nits.md` AVF-1). | `r1-bproto-1280.log` «LOTCAP card 880x765»; `r1-av4app-1280.log` «LOTCAP card 700x765»; 390 both 350×765.              |
| G-2 | nit      | F2-11                              | The value card is 8 px taller than the prototype's: 360×252 vs 360×244 at 1280, 350×232 vs 350×224 at 390. Width, side padding (34 / 22), title, input and both buttons (İmtina 79.7×39, Saxla 72.8×39) are equal; the 8 px is the shared confirm frame's top / bottom padding (26 / 16 px) against the prototype's. Builder residual; acceptable here, a shared-frame slice if the owner wants it.                                                                                                                                                                                                                                                                                                                                                                                                                 | `r1-bproto-*.log` ZYVAL; `r1-av4app-*.log` ZYVAL.                                                                      |
| G-3 | nit      | F2-04 (mock data)                  | The mock machines without a seeded price carry 1 qəpik, so their options read «MTZ-80 — Traktor · alış 0,01 ₼» (f1) and «Kotan PLN-3 — Kotan · alış 0,01 ₼», «QA-Traktor — Traktor · alış 0,01 ₼» (f4). The code follows P:13843 (price only when > 0); the seed default in `src/mocks/machinery.ts` makes a price that no real card has. Mock data only; the real backend shows «TX0 MTZ-82 — Kombayn · alış 45 000 ₼». AVF: fixed in `a8709ff6` (every seed machine names a price, as the backend's NOT NULL `@Min(1)`; not null, see `avf-gate-nits.md` «Decision AVF-2»).                                                                                                                                                                                                                                       | `r1-role-sahib-1280.log`, `r1-role-teskilat-1280.log` «ZY options»; `r1-backend.log` «ZY 1280 options».                |
| G-4 | nit      | AV1 / AV3 / AV4 tests              | The red-first evidence is weak in places, as the builders say: AV1's 9th test (row 12) came after the code; AV3's M-15 test was rewritten for «alınacaq (nisyə)» and not re-run red, the M-20 matcher changed after the red run, the M-23 void half never failed alone; AV4's «register refused» test passed before the code. The live runs cover each of them now: GS-002 «qismən alınıb» without «Ödənilib» / «QALIQ» / FIFO note, the sub «— · qalıq 0 ₼», void card 16px 22px at 390, options without price under the options path (code read: `machineryApi.ts:79` `buyPrice: null`).                                                                                                                                                                                                                          | `scripts/parity/av/out/av1-red.txt`, `av3-red.txt`, `av4-red.txt`; `r1-av3app-*.log`.                                  |
| G-5 | nit      | FW-18                              | At 390 the «Əməliyyat» th rests at x 1031, the prototype's at 950, before and after a 400 px scroll (1031 → 631 vs 950 → 550): the behaviour is equal (both scroll away; the app's th is `static` below 820, the prototype's keeps `sticky` inside a box where it does not pin), the 81 px is the width of the columns before it. Builder residual, cause not located; the row's rule (scrolls with the table) holds.                                                                                                                                                                                                                                                                                                                                                                                               | `r1-fw18.log`; `r1-role-sahib-390.log` «FW th … pos static»; real backend `r1-backend.log` «FW 390 th @1031 … static». |
| G-6 | nit      | F2-08                              | «Ödəyən» is prefilled only when the signed-in user's id is one of the cash list's option values (`StorageLotForm.tsx:107-109`). The list drops a system user whose name equals an employee's (`useFinanceQueries.ts:112-114`), keeping the employee id, so an owner who is also on the staff list under the same name gets no prefill; the prototype prefills by name always (`buyOd:this.currentUserName()`, P:12322). Not reached in the seed (Sahib «Elçin Şəfa», Mühasib «Leyla Məmmədova», `teskilat@` «Fidan Abbasova» all prefilled); edge only. AVF: fixed in `a8709ff6` (id, else the option named as the user; `avf-gate-nits.md` AVF-3).                                                                                                                                                                 | code read; `r1-lot-sahib.log`, `r1-lot-muhasib.log`, `r1-lot-teskilat.log`.                                            |

## Holds (measured)

- AV1 AR-20 (`r1-shell-ar20.log`, `r1-role-*`): prototype rows 239×43 pad 12px at 74 / 119 / 299 / 479 (390), 211×39 pad
  10px 12px at 74 / 115 / 279 / 443 (1280); app anchors 43 pad 12px at 74 / 119 / 164 / 209 at 390 for Sahib, Mühasib,
  Operator, 39 pad 10px 12px at 1280 for all seven roles: equal. AR-21 (shared `SidebarNav`, not changed by the row) re-run:
  head 10px / 700 pad 8px 8px 2px, items 178×29 (390 206×37) pad 7px 10px / 11px 10px, 500 / 700 on both sides
  (`r1-shell-ar21.log`).
- AV1 AR-22 (`r1-shell-ar22.log`, `r1-auth-*.log`): 390 login brand bar 0..84 (logo 40 tall), column 390×484 at 84, form
  350×414 at 110 (prototype 350×413), input 271 (270); 1280 unchanged 380×414 at 243. The other `AuthLayout` page:
  «Parolu bərpa et» at 390 column 390×432.4 at 84, form at 110, no extra height (scrollH 900); 1280 centred form at
  268.8 in the 609.5×900 cell. The set-password page `/parol-teyin-et` was not opened (see Not verified).
- AV1 FW-21 (`r1-fw21.log`, `r1-fw-*.log`): prototype Sİ-202 and app Sİ-014 at open: «DOZA YOXLAMASI», «hədd ±20%», the
  no-recommendation text equal to P:14917 and the reason input; after 0,5 used the header stays «hədd ±20%». Ticking
  «Materialsız tamamla» removes the box and the input (owner Q38 b); a non-spray (Sİ-015 Budama) has no DOZA box, no
  header, no box; Sİ-031 (linked to AQ-001) has no no-recommendation text. No complete POST was sent without a reason. The
  reason rule: client `values.agronomyReason.trim().length < 3` (`CompleteDialog.tsx:794`), mock `reasonOk` ≥ 3
  (`handlers/fieldWork.ts:1940`, `:2058-2066`); the reason goes in the body as `agronomyReason` (`CompleteDialog.tsx:861`)
  and is stored on the entry `agronomy.reason` (`:2268`), as AN-382 / BR-153 ask. Effect of the mock change on other flows:
  only `POST …/complete` reads `agronomyOf` (one call site, `handlers/fieldWork.ts:2058`); the two pending sprays of the f1
  seed are Sİ-014 (now asks a reason) and Sİ-031 (linked); `e2e/fieldWork.spec.ts` fills «Tövsiyədən fərq səbəbi» on its
  Sİ-014 spray; it is the only e2e spec that completes an entry; builder e2e 42 / 42. `farmSettingsSchema.dosePct` is
  optional and the backend DTO sends a non-null integer (`farm-settings-response.dto.ts:47`); the mock GET fills the
  default 20 (`fixtures.ts:193`).
- AV1 M-13 (`r1-m13.log`): 1280 card 880×536.5, row 812×79, next row at 451.8 on both sides; 390 card 350×598, side
  padding 22, row 306×79 on both. Residual date input 38 vs 39 and the 147 / 147 split vs 142 / 152: accepted (no other
  box moves).
- AV2 F-10 (`r1-fin-f10-*.log`): inline-flex, pad 7px 12px, radius 9, border rgb(253,230,138), bg rgb(255,251,235), 32.8
  tall at 1280 (width follows the shorter mock text), 324×49.6 at 390: equal.
- AV2 D-11, D-12 (`r1-fin-d11-*`, `r1-fin-d12-*`): Müştəri 366×38 at 488,365 (390: 165×38 at 24,360) on both sides;
  Yerli / İxrac 180×42 (390: 79.5×42), 13px / 600, pad 0, radius 9, off rgb(71,85,105) / on rgb(21,128,61) bg
  rgb(240,253,244): equal on both sides and on the real backend.
- AV2 D-14 (Q711 a; `r1-exp-d14.log`, `r1-av2app-*`): app and prototype both keep «Qeyd (istəyə görə)», Save green and
  enabled, the click toasts «Tarix bağlı sezona düşür — Qeyd sahəsində səbəb yazın.» and sends 0 POST (1280 and 390).
- AV2 D-15 + AV4 F2-16 on one drawer (`r1-exp-d15.log`, `r1-exp2-1280.log`, `r1-av2app-*`): LT-002 kept after the farm
  change with the two prototype lines («Bağlı (YEKUN) lota …», «… BAŞQA BAĞIN lotuna …») and Save off, as the prototype's
  LT-008. GS-001 linked from its card, closed in the page's mock db, retro, 50 ₼, date 01.06.2025 (closed Alma 2025): no
  alert under the chips, Save on, the click toasts the closed-load text first (P:15848 order), again after the note «gec
  faktura»; written 17 → 17. Farm → Şamaxı: chip kept, «Bu göndərmələrə xərc bağlamaq olmur — bağlantıları yoxlayın.», Save
  off; back to Quba: no alert, Save on; still 17 → 17. The add list on GS-001 is Quba only (GS-002, GS-004; Q714 b), the
  prototype lists every farm (QA-SEZON GS-040 .. GS-031, `r1-bproto-1280.log` SHIP). The preview gate is fresh-only
  (`ExpenseDrawer.tsx:285` `figures = isFresh ? …`), so `isLoadMissing` cannot flash while a new link is asked.
- AV2 D-16 / D-17 (`r1-av2app-*`): PHI entry «Sİ-027 · 23.10.2026 · partiya 3 000 kq – 3 500 kq · PHI XƏBƏRDARLIĞI:
  «Topaz 100 EC» 21.10.2026-də bu kvartal sahəsinə vurulub, gözl» (the decided term text and dd.mm.yyyy); PHI input
  714×44 (390 312×44) border rgb(253,230,138); due-late text 11.5px / 600 rgb(146,64,14) 699×28 (390 297×42), reason
  718×44 (390 316×44) border rgb(252,211,77). Real backend: no `sales/preview` (404, AN-96), so no PHI box: old state.
- AV3 (`r1-bproto-*`, `r1-av3app-*`): M-12 «Təsvir — Yanacaq anbarına mədaxil (YN) — maya SƏRF olunanda düşür (R-46)»
  after «Status» on a fuel-move expense (YN-AV3), none on a hand-written Yanacaq one (YN-AV4), prototype MS-095 the same
  place; M-14 head 632×45 tile 34 + title, 0 buttons (prototype 0), footer «Bağla» 75.7×39, Escape closes, for every role
  that opens a record (Sahib, Mühasib, Menecer, Baxış at 1280; Sahib, Mühasib at 390); the other `Modal` callers keep
  their × (lot card «Bağla» 28×28 in the head, `r1-av3app-1280.log` CALLERS); `closeButton` has one caller. M-15 GS-002
  «qismən alınıb» without «Ödənilib» / «QALIQ» / FIFO note (prototype: 10 nisyə / void sales, none partial, none with the
  lines); an expense debt keeps them (MA-002 «qismən ödənilib» «Ödənilib», «QALIQ», FIFO note, `r1-capex-1280.log`; no
  capex debt in the seed). M-20 «— · qalıq 0 ₼» 11px / 600 rgb(148,163,184) on both sides, «Şamaxı Bağı · qalıq 3 000 ₼»
  after a pick; «Bütün bağlar» Haradan / Haraya n-a (OQ-2 c). M-22 «Bağla» 74.4×36 13.5px / 600 9px 18px both sides.
  M-23 pay / void 16px 22px at 390 (prototype 0 22px with 16px borders), 1280 unchanged. Y-11 141.5×30 11.5px / 700
  7px 11px, icon 14 rgb(22,163,74) both sides, also Menecer and Baxış. Y-12 Kvartal / sort / tip / search rgb(15,23,42)
  12.5px, first select rgb(51,65,85) 12px, both sides.
- AV4 (`r1-bproto-*`, `r1-av4app-*`, `r1-role-*`): F2-04 options «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼» equal
  to the prototype's; description «Belarus MTZ-82 — Traktor Trl-45»; hint with «Bu maşının alış qiyməti: 45 000 ₼.» for
  Sahib and Mühasib (1280 and 390) and `teskilat@` (f4 Kamaz 60 000 ₼); `/machines` and `/machines/options` both 200, no
  console error. Roles without the money read: the backend sends `/machines` only to Owner, accountant, manager and
  viewer (`machine.controller.ts:42`), unmasked (`machine-response.dto.ts:28`, no money-visibility use in machinery); the
  Operator reads `/machines/options` (`:57`, no money field) and the app maps it to `buyPrice: null` (no price text);
  the Operator cannot open Maliyyə (sent to `/field-work`), Menecer, Baxış and Aqronom have no Ziyan «Yeni». F2-08 «Ödəyən»
  prefilled for Sahib, Mühasib, `teskilat@`. F2-12 `max-height` 765 px, body scrolls (614 / 640 at 1280, 621 / 784 at
  390), prototype 765.
- Roles (mock, `r1-role-*`): no console error and no failed request on any changed screen for the seven roles; Aqronom has
  no Maliyyə; Mühasib has no Sahə işləri and no «Sezonları idarə et» (no plantings access); the journal th is sticky at
  1280 and static at 390 for every role that opens it.
- Real backend 5180 (`r1-backend.log`, one login, still logged in at the end, no write): journal th pinned 1065 at 1280,
  static 1031 at 390; a pending entry's complete dialog opens (not a spray: no DOZA box, no no-recommendation box;
  `complete-preview` 404, AN-382); Ziyan Texnika «TX0 MTZ-82 — Kombayn · alış 45 000 ₼» and the price hint at 1280 and
  390 (`/machines` parses with `buyPrice`); record YN-006 (a fuel purchase): head 0 buttons, no «Təsvir» (AN-384); Məsrəf
  drawer «Qeyd (istəyə görə)»; Gəlir Yerli / İxrac as the mock; «Sezonları idarə et» 141.5×30. HTTP ≥ 400 are the known
  ones (`docs/process/REAL_BACKEND.md:115-124`: `auth/refresh` 422 at start, `balances/summary`, `finance/summary`,
  `other-income`, `income-summary`, `maya/overview`, `storage-lots`, `wages/categories`, `finance/events` `group`) and the
  pending preview routes (`complete-preview`, `events/preview`, `sales/preview`, `write-offs/preview`, BR-08). No Zod /
  contract error. The React «two children with the same key» warning is the older Maya one (`am-group.md` «Holds», real backend; not AV).
- i18n parity ok (5454 keys), RTL guard ok; AN-382 .. AN-384 in `docs/API_NEEDS.md`, BR-153 .. BR-155 in
  `docs/backend/w9/BACKEND_REQUESTS.md:1719-1760`.

## Not verified

- FW-21 «hədd ±35%» from a changed farm `dosePct`: my probe set `FARM_SETTINGS.f1.dosePct = 35` in the page's mock, but the
  dialog still read the cached settings (20); covered by the AV1 test only (row 9).
- The set-password page `/parol-teyin-et` (the reset / invite link, `routes.ts:80`): my probe opened `/reset-password`,
  which is not a route (sent to `/login`); same `AuthLayout`, not measured.
- «Bütün bağlar» on the changed screens: `teskilat@` landed on a single orchard (f4) in my run; the OQ-2 c view-only rule
  was not re-checked there.
- Real backend: a spray's dose header and box (no pending spray), the lot purchase «Ödəyən», lots / loads / written Ziyan
  value (no data; `storage-lots` and `shipments` 404); D-14 / D-15 / F2-16 need a write or a second farm there.
- D-16 / D-17 PHI box on the prototype (no open PHI harvest in the owner data; compared from P:15651 / P:15047 / P:5796).
- e2e not re-run by me (builder's `e2e-pre-gate.txt`, 42 passed).

Overall round 1: pass - 0 bug, 0 risk, 6 nit (G-1 .. G-6), 0 q. Every inventory row (25) was walked on both sides; no
row is missing. G-1 is not an AV defect but an open audit row (F2-06) recorded as built; it should get its own slice.
