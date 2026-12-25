---
type: questions
updated: 2026-12-24
tags: [questions]
---
# Open Questions

All owner questions from the repo `C:\Users\user\Desktop\Shoomla Front\MORNING_QUESTIONS.md` (Q1..Q24), open ones with
the default currently applied, answered ones with the answer; then open backend questions and contradictions between
sources. Ids are stable: code comments cite them (for example Q1, Q3). Decisions grouped by topic: [[Decision Log]].
Back to [[index]].

## Still open (default applied in code)

### Q20 - Plantings: «Sezonlar» sort table on a phone
- Problem: the prototype keeps the six-column table (SORT · PƏNCƏRƏ · STATUS · YIĞIM · XƏRC · MAYA) at 390px. With
  the prototype's «0 kq» values it fits; with real figures («5 000 kq (+120 cavan)», «0,1601 ₼/kq») each cell is
  ~30-60px wide and numbers wrap mid-figure (checked side by side 2026-10-27).
- **Default applied:** same grid as the prototype; figures wrap inside their cell instead of overlapping.
- Alternative: on phones one card per variety (name on top, harvest / cost / maya below), like the Kvartallar list -
  easier to read, but a deviation from the prototype.
- Files: `src/features/plantings/components/SeasonsPanel.tsx`. See [[Plantings and Seasons]].

### Q21 - Field work: who sees the module (Aqronom, Mühasib)
- Problem: the prototype (QS-022, 25.10) shows Sahə işləri to the Aqronom view-only and hides it from the Mühasib;
  the backend gives the Aqronom nothing (D26, 403) and the Mühasib read + export (FIELD_WORK_SPEC F-30, F-31).
- **Default applied:** Aqronom hidden (a visible page would only show 403 errors); Mühasib hidden, as for plantings
  (Q19).
- Alternative: ask the backend to open the Aqronom read (3.11 recommendation chain) and show the journal read-only.
- Files: `src/features/auth/permissions.ts` (fieldWork column). See [[Field Work]], [[Roles and Permissions]].

### Q23 - Field work: the Operator's parcel and variety lookups
- Problem: the Operator (briqadir, crew leader) is the main user of the plan drawer, but the backend gives the
  Operator no land / plantings read (3.03:130 open, 3.05 Operator 403); 3.03:54 itself says field-work forms need a
  parcel reference read. Without it the Operator cannot pick a parcel or a variety.
- **Default applied:** the mock lets the Operator read the plantings list (parcels and varieties were already open to
  all roles); backend asked for a narrow reference read (AN-59). Nav unchanged (no Plantings / Land for the Operator).
- Alternative: a field-work lookup endpoint (`GET /v1/work-entries/lookups`) returning parcels with their planted
  varieties.
- Files: `src/mocks/handlers/plantings.ts` (`LIST_READERS`), `src/features/field-work/hooks/useFieldWorkLookups.ts`.
  See [[Field Work]].

### Q25 - Field work 15e: driver pay against the mock
- Default applied: Yes, behind AN-63 / AN-64 (owner rule: prototype features, mocked endpoint); backend moved R-39 to a later wave (OQ2:169).
- Source: repo `MORNING_QUESTIONS.md` Q25, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q26 - Field work 15e: water volume m³
- Default applied: Hours only everywhere («Su: {göl} · {h} saat»), no m³ input - follows the owner's N5 note (P:4827).
- Source: repo `MORNING_QUESTIONS.md` Q26, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q27 - Field work 15e: Operator and driver rates
- Default applied (revised 2026-10-28): roles without money read see the driver and pay mode, never the rate or the
  amount (consistent with PF F-12); alternative = show the amount (OQ2:66).
- Source: repo `MORNING_QUESTIONS.md` Q27, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q28 - Field work 15e: machine busy check scope
- Default applied: Same farm (machines are farm-bound, S12:174), any date; prototype checks every farm.
- Source: repo `MORNING_QUESTIONS.md` Q28, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q29 - Field work 15e: fuel over the tank balance
- Default applied: Block submit from the complete preview `fuel.short`; backend 409 R-47. Prototype greys the button but still saves (bug).
- Source: repo `MORNING_QUESTIONS.md` Q29, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q30 - Field work 15e: who writes / corrects the water fact
- Default applied: Field-work writers S M O; a correction needs a reason of at least 3 characters.
- Source: repo `MORNING_QUESTIONS.md` Q30, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q31 - Field work 15e: motor-hours above 24 per line
- Default applied: Keep the backend cap 24 000 milli; show its 422 under the field.
- Source: repo `MORNING_QUESTIONS.md` Q31, `docs/design/FIELD_WORK_SPEC.md` 11.8.

### Q32 - Field work 15f: PHI at harvest
- Default applied: Amber + required reason (owner 18.10 «blokdansa xəbərdarlıq»); show the 423 when a farm runs block mode.
- Source: repo `MORNING_QUESTIONS.md` Q32, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q33 - Field work 15f: re-entry stored as PHI
- Default applied: Separate «Sahəyə çıxış» flag, no chip; PHI chip, filter and resolve only for harvest (the prototype mixes them, P:14856).
- Source: repo `MORNING_QUESTIONS.md` Q33, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q34 - Field work 15f: «tövsiyəsiz dərmanlama»
- Default applied: Build only the «differs from the recommendation» case; turn on the no-recommendation case with the agronomy module.
- Source: repo `MORNING_QUESTIONS.md` Q34, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q35 - Field work 15f: late-season reason
- Default applied: Keep the prototype UI (reason in «Qeyd»); the note is also sent as `lateReason`. Built in 15f-1.
- Source: repo `MORNING_QUESTIONS.md` Q35, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q36 - Field work 15f: re-entry units
- Default applied: Three fields as the prototype (hand / machine days, wash hours), asked from the backend (AN-74).
- Source: repo `MORNING_QUESTIONS.md` Q36, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q37 - Field work 15f: PHI resolve
- Default applied: Sahib only, reason ≥ 5, undo without a reason but with an audit line.
- Source: repo `MORNING_QUESTIONS.md` Q37, `docs/design/FIELD_WORK_SPEC.md` 12.8.

### Q38 - Field work 15f: a no-material spray on a recommendation-linked line
- Default applied: as the prototype, both the no-material reason and the recommendation-diff reason.
- Source: repo `MORNING_QUESTIONS.md` Q38.

### Q39 - Materials: Operator on Materiallar & Anbar: view or full?
- Owner answer 2026-10-29: as proposed - **view** - page readable, no «Alış», «Sayım», «Transfer», «Toplu qiymət», money hidden (backend READ_ONLY; prototype hides the same buttons)
- Source: repo `MORNING_QUESTIONS.md` Q39, `docs/design/MATERIALS_SPEC.md` 11.

### Q40 - Materials: Batches with the same location and price: one row or many?
- Owner answer 2026-10-29: as proposed - **one row per batch** («MA-№ · tarix», price, qty) as the backend returns
- Source: repo `MORNING_QUESTIONS.md` Q40, `docs/design/MATERIALS_SPEC.md` 11.

### Q41 - Materials: «Vəziyyət: Yararsız (silinmə qeydi)» in the purchase drawer?
- Owner answer 2026-10-29: as proposed - **drop it** - every purchase goes to «Anbarda»; unusable stock is written as a disposal (Ziyan)
- Source: repo `MORNING_QUESTIONS.md` Q41, `docs/design/MATERIALS_SPEC.md` 11.

### Q42 - Materials: «Sahədə işlək» before the backend has `IN_FIELD`?
- Owner answer 2026-10-29: as proposed - **card shown with «tezliklə» in iteration 1, built in iteration 3 against AN-87 mocks**
- Source: repo `MORNING_QUESTIONS.md` Q42, `docs/design/MATERIALS_SPEC.md` 11.

### Q43 - Materials: Show the reason field by comparing typed count with the shown system value?
- Owner answer 2026-10-29: as proposed - **yes** - an equality check, not arithmetic; the difference text and value come from the preview (AN-85)
- Source: repo `MORNING_QUESTIONS.md` Q43, `docs/design/MATERIALS_SPEC.md` 11.

### Q44 - Materials: «Nağd» purchase with an empty price?
- Owner answer 2026-10-29: as proposed - **not allowed** - price required unless «Köhnə qeyd» (backend 422)
- Source: repo `MORNING_QUESTIONS.md` Q44, `docs/design/MATERIALS_SPEC.md` 11.

### Q45 - Materials: Where are purchases listed and voided?
- Owner answer 2026-10-29: as proposed - **in the finance Məsrəf / Sərmayə lists when the finance module is built** (prototype)
- Source: repo `MORNING_QUESTIONS.md` Q45, `docs/design/MATERIALS_SPEC.md` 11.

### Q46 - Materials: Bulk price list: include fully spent unpriced batches?
- Owner answer 2026-10-29: as proposed - **yes** - they make maya incomplete; show qty 0 with «tam sərf olunub» **(inferred text)**
- Source: repo `MORNING_QUESTIONS.md` Q46, `docs/design/MATERIALS_SPEC.md` 11.

### Q47 - Materials: «Bütün bağlar» mode on this page?
- Owner answer 2026-10-29: «Bütün bağlar» shows the org total, view only; writes need one farm (P:9374); AN-92.
- Source: repo `MORNING_QUESTIONS.md` Q47, `docs/design/MATERIALS_SPEC.md` 11.

### Q48 - Materials: Store category source?
- Withdrawn 2026-10-29: the prototype settles it (category chosen in Registry -> Materials, Task 15b, P:7953); backend gap AN-79.
- Source: repo `MORNING_QUESTIONS.md` Q48, `docs/design/MATERIALS_SPEC.md` 11.

### Q49 - Materials: Tara (N1) timing?
- Owner answer 2026-10-29: as proposed - **iteration 3 against mocks, segment «Tara» shown «tezliklə» until then**
- Source: repo `MORNING_QUESTIONS.md` Q49, `docs/design/MATERIALS_SPEC.md` 11.

### Q50 - Finance: Gəlir «Satış xülasəsi» totals strip
- Default applied (continuous mode 2026-10-30): **keep the strip with server totals in ₼ (sales, maya of what was sold, margin) and no average maya**
- Source: repo `MORNING_QUESTIONS.md` Q50, `docs/design/FINANCE_SPEC.md` 11.

### Q51 - Finance: Transfer «Borc münasibəti» toggle
- Default applied (continuous mode 2026-10-30): **keep the toggle, default on**
- Source: repo `MORNING_QUESTIONS.md` Q51, `docs/design/FINANCE_SPEC.md` 11.

### Q52 - Finance: Kassa opening balance in the Kassa drawer
- Default applied (continuous mode 2026-10-30): **offer «Açılış qalığı» as a fifth operation until the farm has one**
- Source: repo `MORNING_QUESTIONS.md` Q52, `docs/design/FINANCE_SPEC.md` 11.

### Q53 - Finance: Void of a kassa operation
- Default applied (continuous mode 2026-10-30): **× on KS rows in «Kassa hərəkətləri», same as ÖD rows (P:9218), into the void modal**
- Source: repo `MORNING_QUESTIONS.md` Q53, `docs/design/FINANCE_SPEC.md` 11.

## Answered

| Id | Question | Answer (date) | Pages |
|---|---|---|---|
| Q1 | Token transport: httpOnly refresh cookie or tokens in the body? | httpOnly refresh cookie (2026-10-27). Implemented in frontend and MSW mock; backend change AN-1; ADR 0004 revised. Earlier default: body tokens in a non-persisted store, so every reload signed the user out | [[Auth and Shell]], [[ADR Index]] 0004 |
| Q2 | Backend repo, `openapi.json`, dev API URL | Not available yet; continue on the Zod + MSW contract, ADR 0003 stays (2026-10-27). When available: openapi-typescript, replace `schemas.ts` response parts, `VITE_API_BASE_URL` to the dev API, `VITE_API_MOCKING=false` | [[API Needs]] AN-0, [[ADR Index]] 0003 |
| Q3 | Six roles in the backend vs four in the brief; what does MANAGER see? | Six roles; MANAGER sees everything OWNER sees; feature write rules follow backend RBAC (MANAGER cannot delete parties) (2026-10-27) | [[Auth and Shell]], [[Roles and Permissions]] |
| Q4 | Registry form: prototype modal or brief's right-side drawer? | Modal, as in the prototype; rule for all modules: use what the prototype screen uses (2026-10-27) | [[Registry]], [[Modal]], [[Drawer]], ADR 0005 |
| Q5 | Hosting / deploy target and git remote | No decision yet; stay local, no remote, no push; revisit with backend hosting (2026-10-27) | [[Frontend Overview]] |
| Q6 | `farm` in code vs "orchard" / "bağ" in the UI | Keep `farm` in code (matches the API); "orchard" only in EN copy (2026-10-27) | [[Glossary]] |
| Q7 | English copy review | Keep Claude's EN copy; one review pass when the modules are done (2026-10-27) | [[Frontend Overview]] |
| Q8 | Accountant on Registry: view-only (prototype) or write (backend RBAC)? | Backend RBAC (create, update, delete) stays; the owner can change permissions anyway; backend v1 roles are fixed in code (editable matrix is v2); long term the UI reads effective permissions from the API (AN-12) (2026-10-27) | [[Registry]], [[Roles and Permissions]] |
| Q9 | Party name uniqueness: owner rule or backend rule? | Owner rule: unique per orchard across all party types, diacritics folded («Aaf Meyvə» = «Aaf Meyve»); backend change AN-11; the mock already follows it; no frontend UI change (2026-10-27) | [[Registry]], [[API Needs]] AN-11 |
| Q10 | Active switch on mobile cards | Keep it (the prototype had no way to toggle active on phones, G-25) (2026-10-27) | [[Registry]] |
| Q11 | Registry import / export | Wait for the backend (registry CSV export and import rules, AN-9) (2026-10-27) | [[Registry]], [[API Needs]] AN-9 |
| Q12 | Version pins below latest (TS 6.0, ESLint 9, @hookform/resolvers 5.9) | Closed as technical (2026-10-27): pins stay until typescript-eslint and eslint-plugin-jsx-a11y support the newer majors; re-check with `npm view` | [[ADR Index]] 0001 |
| Q13 | Land: what does the tree column mean? | Keep «Ağac (tutum)» ("trees (capacity)") with a hint; planted counts requested as AN-13 (2026-10-27). Backend `treeCount` is capacity, the prototype's «Ağac» is planted trees (L-5) | [[Orchards and Land]] |
| Q14 | R-29 edge rule: prototype or backend formula? | Backend rule `length >= trees × spacing`; the prototype rounding is retired; no frontend check (2026-10-27) | [[Orchards and Land]], [[Business Rules]] |
| Q15 | Who may restore an archived kvartal? | Sahib and Menecer (backend RBAC), not only Sahib as in the prototype (2026-10-27) | [[Orchards and Land]] |
| Q16 | Orchards & Land iteration 2 order | Tenure next, then «Yeni bağ»; live wizard preview and hard delete wait for AN-15 / AN-17 (2026-10-27) | [[Orchards and Land]] |
| Q17 | Prototype elements without backend data | Show them disabled with a «tezliklə» (coming soon) hint; built 2026-10-27 (9832b20). Earlier default: not shown | [[ComingSoon]], [[Visual Parity]] |
| Q18 | Plantings: enable «Sil» before the backend delete guard exists? | Wait for the backend guard (AN-39); «Sil» stays disabled «tezliklə» (2026-10-27). Reason: delete would orphan maya, harvest and work history | [[Plantings and Seasons]] |
| Q19 | Plantings: Mühasib access | Keep the module hidden for the accountant (prototype matrix P:7758), although the backend allows read (2026-10-27) | [[Plantings and Seasons]], [[Roles and Permissions]] |
| Q22 | Field work: running sums in the plan drawer and harvest split | The prototype is the reference; the backend computes every figure; live sums come from backend preview endpoints (AN-52, AN-57), mocked in MSW (2026-10-27). Earlier default (no running sums) withdrawn | [[Field Work]], [[API Needs]] |
| Q24 | Field work: may the Operator plan «İşə görə» (piece pay)? | No; and monthly staff can never be paid by the piece - piece pay is for day workers only (2026-10-28). Built: Operator cannot pick it; in piece mode «Aylıq maaşlı» is off and a monthly line blocks save; mock 422 `piece-monthly` | [[Field Work]] |
| OQ-30 | Planting drawer: keep the create form between opens (prototype P:16651)? | Yes, as the prototype, but a cancelled edit never fills the next create (a, 2026-11-05) | [[Plantings and Seasons]] |
| OQ-31 | Planting edit: may «Bağ» / «Kvartal» change (prototype yes, backend P-l no)? | Owner: research it. Read-only on edit; a physical move is the loss dialog «Başqa yerə köçürmə» (P:6576-6584) that keeps both kvartals' history; GAP record keeping keeps a permanent per-location record; sources in repo `docs/OWNER_QUESTIONS_2026-11-03.md` (2026-11-05) | [[Plantings and Seasons]] |
| OQ-33 | Planting drawer: a row number typed as «1.5» (prototype reads it as row 1, P:13321) | Refused at once with the field error, the live calculation counts that range as nothing, no save (b, 2026-11-05) | [[Plantings and Seasons]] |
| OQ-34 | Planting drawer: an empty range, a half range «56»–«» and «ağac/cərgə» 0 (the prototype skips / saves row 56 / reads automatic, P:13320-13325); the app refused them at save | As the prototype: skipped, that row, automatic; every range empty saves nothing (a, 2026-11-05) | [[Plantings and Seasons]] |
| OQ-32 | Escape in a drawer (prototype: nothing) | An open search list closes first, a second Escape closes the drawer; every drawer and dialog except the kvartal wizard (a, 2026-11-05) | [[Drawer]], [[SearchSelect]] |

## Open backend questions (not owner questions)

- **AN-48:** replant writes a same-variety planting on the source rows without R-15, but PATCH re-checks R-15 - does a
  later edit answer 409 SAME? The mock answers SAME; a review finding on this was kept as "the backend's own rule".
  See [[API Needs]], [[Plantings and Seasons]].
- **AN-60:** the attendance sheet joins (came, unassigned, idle / over per category) and a pending-day read without a
  date range are mocked; the backend report has work facts only. See [[Field Work]].
- **AN-61:** material lines of the complete modal - batch item names (`materialName`, `unit`, `inStockMilli`, ...)
  and a complete preview that takes `materials[]`, `solutionMilli`, `tankCount` and answers `stockShort[...]` and the
  dose figures; mocked meanwhile. See [[Field Work]].
- The full list of backend gaps (AN-0 onwards) is in [[API Needs]].

## Contradictions between sources (and how each was resolved)

| Contradiction | Resolution |
|---|---|
| Brief: "right-side drawer for create forms" vs prototype Registry modal | Q4: follow the prototype per screen |
| Brief: four roles vs backend six roles | Q3: six roles, MANAGER = OWNER |
| Prototype: Accountant view-only on Registry vs backend RBAC write | Q8: backend RBAC |
| Owner 19.10 name rules vs backend `catalogue_name_key` (per type, folds only `İ I ı`) | Q9: owner rule, backend change AN-11 |
| Prototype «Ağac» (planted) vs backend `treeCount` (capacity) | Q13: «Ağac (tutum)» + AN-13 |
| Prototype R-29 rounding vs backend `length >= trees × spacing` | Q14: backend rule |
| Prototype: only Sahib restores a kvartal vs backend Sahib + Menecer | Q15: backend RBAC |
| Prototype hides plantings from Mühasib vs backend read | Q19: prototype (hidden) |
| Prototype shows field work to Aqronom vs backend 403 | Q21: open, hidden by default |
| Plantings live calculation: backend spec says client-side (S5:60), project rule says the backend computes | Project rule wins (ADR 0002); request AN-26 |

Sources: `C:\Users\user\Desktop\Shoomla Front\MORNING_QUESTIONS.md` Q1-Q24; previous version of this page;
`progress.md` (review notes for AN-48).

### Q54 - Finance: «Canlı maya X ₼/kq» in the Gəlir note

Answered 2026-10-30, owner: «prototip necədirsə proqram elə olmalıdır». 17j removed the figure citing a ban; product
`Decisions.md:26` (2026-10-19) had already changed that decision. The note is back as in the prototype. Source: repo
`MORNING_QUESTIONS.md` Q54.

### Q25-Q71 - answered 2026-11-08 / 2026-11-09

All open questions are answered. Owner choices that differ from the recommendation or the default: Q27 b (the Operator
sees the driver pay amount, not the rate), Q30 b (water fact from the detail: Sahib and Menecer), Q37 b (PHI resolve:
Sahib and Menecer), Q59 a (whole heads), Q67 c (monthly staff by name), N6 a (old-record imports on the mock now).
Added after the S2 gate: Q70 a (sales without a maya stay out of the margin and are named), Q71 a (Gəlir maya per
orchard × fruit). The rest as recommended. Source: repo `MORNING_QUESTIONS.md` «Owner answers 2026-11-08», Q70, Q71.

### Q611, Q618 .. Q631 - open on 2026-12-02 (AU5 and the final backend document BX4)

All have an empty «Cavab:» in repo `MORNING_QUESTIONS.md`; Q620 .. Q631 are also in the owner file
`docs/questions/open-2026-11-23.md` (from line 3769; Q611 is referenced there as OD-X-1, Q618 / Q619 are not in it). The
owner's rule is that a blank «Cavab:» accepts the «Tövsiyəm», so each is built at its default except where «Built»
says otherwise. Q620 .. Q629 are the «Owner decisions needed» (OD-…) of `docs/backend/FINAL-2026-12.md`; OD-X-1 = Q611,
OD-a-1 = Q578, OD-e-1 = Q593 reuse earlier questions.

| Id | Question | Default (= Tövsiyəm) | Built | Pages |
|---|---|---|---|---|
| Q611 | Finance amounts for a role whose «Pul məbləğlərini görür» is off (OD-X-1) | a: «—», the backend leaves them out (also Dashboard / Alerts) | b (Finance ≥ Baxır sees every amount); a = FF-X-5, own slice after the answer | [[Finance]], [[Registry]] |
| Q618 | Header search: a failed answer | a: «Axtarış alınmadı» in the list, no toast | a | [[Auth and Shell]] |
| Q619 | Header search: material hits under «Bütün bağlar» and the click | a: one row per farm; the click clears the Anbar filters and opens the row | a | [[Auth and Shell]], [[Materials and Stock]] |
| Q620 | Agronomist's day-wage figures: tied to the role or the money toggle (OD-X-2) | b: the toggle | b (`cbb4971c`) | [[Field Work]] |
| Q621 | Export file language for an English UI (OD-X-3) | a: always Azerbaijani | a | - |
| Q622 | How a system user is linked to an İşçilər person (OD-a-2) | a: «İşçi» picker on the user form, `employeeId` | a (`49827884`) | [[Registry]] |
| Q623 | Party note and address length (OD-b-1) | a: 200 | a | [[Registry]] |
| Q624 | Planting «Tarixçə»: how a season's harvest, income and margin are shared (OD-c-1) | a: parcel·sort figures by live-tree share | a's view with fixed mock figures; the real backend has no route (c) | [[Plantings and Seasons]] |
| Q625 | Lake archive / restore / delete right in the per-farm role model (OD-d-1) | b: a right of its own outside the role editor | b (right check; the Operator / Manager defaults not checked) | [[Irrigation]] |
| Q626 | Crew payment above the open wages (OD-f-1) | a: the excess stays an advance | a (mock) | [[Finance]] |
| Q627 | One sale part from lots, the rest own crop (OD-g-1) | a: yes | a | [[Finance]] |
| Q628 | Sale with `taraLines` voided: are its `TA-` moves reversed (OD-g-2) | a: yes, same transaction | a (`752842ac`) | [[Finance]], [[Materials and Stock]] |
| Q629 | Unnamed payment dated before the payee's oldest open record (OD-g-3) | a: no (`minDate`) | a | [[Finance]] |
| Q630 | Sale void that would push tara below zero | a: refused (409, «Satışın tarası artıq qaytarılıb …») | a (`a1ac198f` text) | [[Finance]] |
| Q631 | Credit tara purchase without a supplier: where the debt sits, how it is paid (OD-e-1) | a: the debt stays on the event, a supplier written later makes it an ordinary supplier debt | a (BF3 `1bd5b971`, 2026-12-02; the earlier «built c» was wrong: the app showed «ödənilib») | [[Finance]], [[Materials and Stock]] |

Source: repo `MORNING_QUESTIONS.md:3857-4057`, `docs/backend/FINAL-2026-12.md` «Owner decisions needed» (lines 23-140).

### Q632 .. Q649 - group BF, open on 2026-12-02

Owner file `docs/questions/bf.md` (Q632 .. Q639 also in `MORNING_QUESTIONS.md`); every «Cavab:» empty, so each is
built at its «Default». Note Q648: Default a, Tövsiyəm b.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q632 | Alerts «Görüldü»: now, and for whom | a: now, per user (BR-90) | a | [[Alerts]] |
| Q633 | Chip for the irrigation alerts | a: «Suvarma · N» instead of «Göllər» | a | [[Alerts]] |
| Q634 | «Aqronom» chip and its two alerts | a: with the Aqronomluq module; no chip now | a | [[Alerts]] |
| Q635 | Below-norm period: who changes it, «Bütün bağlar» | a: the farm's setting, Sahib writes, each farm its own (BR-92) | a | [[Alerts]], [[Registry]] |
| Q636 | Alert list paging | a: pages of 20 | a | [[Alerts]] |
| Q637 | Material import «Vahid» / «Doza vahidi» text | a: an active unit of the farm, else XƏTA; four dose units | a | [[Registry]] |
| Q638 | Material import «PHI (gün)» column not auto-mapped | a: the app recognises it | a | [[Registry]] |
| Q639 | Where the supplier of a party-less credit tara purchase is written later | a: once, in the Sərmayə record detail, Sahib / Mühasib | a (button «Yadda saxla» since NT-2 `381c46c7`, 2026-12-04; was «Təchizatçını yaz») | [[Finance]] |
| Q646 | Kassa «son ödəniş» is really the last movement date | a: text «son hərəkət {tarix}» | a (FX5d `040902e7`, 2026-12-02; was c, the prototype text) | [[Finance]] |
| Q647 | Supplier write on a party-less record of an archived farm | a: allowed (settlement write) | a | [[Finance]] |
| Q648 | Show the party-less credit debt in Kassa «Verəcək — kənar» | a: not shown (Q631 a); Tövsiyəm b: a «Təchizatçısız» row without «Ödə», in the total | a | [[Finance]] |

Q649 (alerts for an archived kvartal) is withdrawn (gate BF round 2 G-23): the backend vault decides it,
`sources/uploads/agri/texniki-hesabat/03-modullar/3.13-alerts.md` #15 («cərgə sortsuz» only for an ACTIVE kvartal) and
#22 (an archived kvartal keeps its field signals and lease); built so in `10242f6d` ([[Alerts]]).

Q640 («Material ixracında baza materialların adı», base material names in the export and import file; default a,
built a) is in `MORNING_QUESTIONS.md:4133` only.

### Q641 .. Q645, Q650, Q651 - group BF1x, open on 2026-12-02

Owner file `docs/questions/bf1x.md`; every «Cavab:» empty, so each is built on «Default» (BF1x, gate
`docs/inventory/gates/bf1x-group.md` passed), except Q651, built c until FX5.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q641 | Day-labour import: empty «Kişi ₼/gün» | a: XƏTA «Kişi ₼/gün boşdur» (as the form); women's rate may be empty | a (BF1b, BR-99) | [[Registry]] |
| Q642 | Variety import «Yetişmə» text | a: season name or month name (İyun, İyul → Yay; Avqust → Yay sonu; Sentyabr .. Noyabr → Payız; the table is a proposal), else XƏTA | a (BF1c, BR-101; the month table awaits the owner's confirmation) | [[Registry]] |
| Q643 | Variety import «Saxlama» text | a: «5» / «5 ay» → 5-5, «4-6» → 4-6, empty → none, else XƏTA | a (BF1c, BR-101) | [[Registry]] |
| Q644 | Task type import: empty «Vahid» | a: the farm's «cərgə» unit; «müşahidə (kəmiyyətsiz)» → observation task | a (BF1d, BR-103) | [[Registry]] |
| Q645 | «Bütün bağlar» export of these catalogues | a: one row per farm with a last «Bağ» column; import does not read it | a on all four tabs (BR-100, BR-102, BR-104; materials BR-97 moved in `a599bf9f`, gate G-3) | [[Registry]] |
| Q650 | Day-labour import: a category name equal to an İşçilər person's name | a: XƏTA «bu ad İşçilər siyahısında var» (one name space, Q318 a) | a (BF1b, BR-99) | [[Registry]] |
| Q651 | A «Bütün bağlar» export file imported back into one orchard (gate round 2 G-11: every shared name is XƏTA «faylda təkrar ad», 0 written) | a: import recognises «Bağ», skips other orchards' rows («başqa bağ — N»); b: refuse the whole file; c: leave as is | a (FX5d `040902e7`, AN-333, BR-96; was c); the Q645 «import does not read it» no longer holds | [[Registry]] |

### Q652 .. Q658 and Q385 - group FX5, open on 2026-12-03

Owner file `docs/questions/fx5.md` (Q652 .. Q658); every «Cavab:» empty, so each is built on «Default» a (group FX5,
gate `docs/inventory/gates/fx5-group.md` round 2 pass). Q385 is in `MORNING_QUESTIONS.md` (FC5, 2026-11-19), built a
in FX5d. Q646 and Q651 (tables above) were built a in the same group.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q385 | A negative «Mənfəət» on the Əkmə season card (prototype always green `#15803d`, P:1179) | a: red when negative, as F-9 | a (FX5d, `PlantingHistory.tsx:65-72`; mock season e9 2024 −1 500 ₼) | [[Plantings and Seasons]] |
| Q652 | Task type with water hours moved out of «Suvarma» (422 `3.10.5-water-facts`) | a: own text under «Qrup» | a (FX5a, `TaskTypeFormDialog.tsx:142`) | [[Registry]] |
| Q653 | Daily mail limit 100 / 24 h (429 `3.2.5-mail-limit`) | a: own text, toast, dialog stays | a (FX5a, `UserFormDialog.tsx:95`, `:313`) | [[Registry]] |
| Q654 | Import file caps checked before sending | a: rows, characters and body bytes checked before sending, the same texts on a backend refusal | a (FX5b `src/shared/lib/importCaps.ts`; gate G-4 added the UTF-8 body byte check, `24f14398`) | [[Registry]], [[Materials and Stock]], [[Field Work]] |
| Q655 | Amount caps: day-labour rate, purchase / tara amount, late price | a: rate ≤ 1 000 000 ₼ in the form; own texts on the backend refusals | a for the rate and the late price; purchase / tara api-need (AN-331, BR-105) | [[Registry]], [[Materials and Stock]] |
| Q656 | Kvartal size change pushes the yearly lease amount past the cap (422 `3.4.5-amount`) | a: own text under the named size field on its step | a (FX5c, `wizardErrors.ts:131-136`; BR-106) | [[Orchards and Land]] |
| Q657 | Employee with an owed salary month: own text instead of «icazəniz yoxdur» (403 `3.10.5-pending-salary`) | a: own text on delete, edit dates, status | a (FX5c; gate nit G-8: the text names roles, the rule is the «Maaşı dəyişə bilər» toggle) | [[Registry]] |
| Q658 | «Bağ» cell empty or naming an unknown orchard | a: empty = the picked orchard; unknown = XƏTA «bu bağ tapılmadı», all or nothing | a (FX5d, mock `farmScopedRecords`) | [[Registry]] |

### Q659 .. Q673 - group DS (Dashboard), open on 2026-12-03

Owner file `docs/questions/ds.md` (in Azerbaijani); every «Cavab:» empty, so each is built on its «Default» (group DS,
gate `docs/inventory/gates/ds-group.md` round 2 pass). Q669 .. Q673 came up during the build. A different answer opens
its own fix slice.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q659 | Chart Y axis in an empty year (prototype «0, 0, 1, 1», P:8768-8771) | b: «0» only | b (DS4 `911269b1`) | [[Dashboard]] |
| Q660 | S1 «nəfər/briqada» count the backend does not give | b: prototype text, count «—» until BR | b (DS2, AN-336, BR-109) | [[Dashboard]] |
| Q661 | Empty «Son əməliyyatlar» | a: header only, as the prototype | a (DS5 `33f884cb`) | [[Dashboard]] |
| Q662 | Yield «8035 kq» without the thousands space (P:8807) | b: «8 035 kq» | b (DS5) | [[Dashboard]] |
| Q663 | Click on a recent row | a: no click | a (DS5) | [[Dashboard]] |
| Q664 | Toast when a role opens a module it cannot see (P:8591-8593) | a: in `RequireModule`, app-wide | a (DS1 `a8872b2d`) | [[Dashboard]], [[Auth and Shell]] |
| Q665 | Inter-farm debt figure before the backend has it | c: read `/balances/summary` `receivableInterFarm` / `payableInterFarm` (BR-62), else «—» | c (DS3 `bf8bf454`; real backend 422 → «—») | [[Dashboard]] |
| Q666 | Tooltip on future months (backend null) | c: no tooltip | c (DS4) | [[Dashboard]] |
| Q667 | Chart for a role that does not see money | b: head and «Məbləğlər gizlidir» | nothing to build until Q611 (a 403 today shows the card error) | [[Dashboard]] |
| Q668 | «Son əməliyyatlar» for a role without field-work read (403) | a: card hidden | a (DS5) | [[Dashboard]] |
| Q669 | S0 pay-day card while the backend gives no total / names | a: card shown, sum and count «—», no names | a (DS2 `213cdda3`, AN-335, BR-108) | [[Dashboard]] |
| Q670 | Strip when `payroll-today` fails | a: the whole strip shows the error | a (DS2) | [[Dashboard]] |
| Q671 | «Sərmayə (capex)» without «İlkin sərmayə» | a: `capexAllYears`, sub «birdəfəlik investisiya · bütün illər» | a (DS3, AN-338, BR-111) | [[Dashboard]] |
| Q672 | «Ziyan — {il}» without a backend figure | a: «—», sub «mənfəətə/mayaya girmir» | a (DS3, AN-339, BR-112) | [[Dashboard]] |
| Q673 | Chart axis when the year's largest total is between 0 and 1,5 ₼ | a: leave it (Tövsiyəm b: fractions) | a (DS4) | [[Dashboard]] |

### Q674, Q675, Q684 - group FF (Kassa party-less line), open on 2026-12-03

Owner file `docs/questions/ff.md`. Built on Default. A blank «Cavab:» means the «Tövsiyəm» is accepted; where it
differs from «Built» (Q674, Q684) a fix slice follows.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q674 | Dashboard «Verəcək» counts the party-less debt too (P:8703)? | a: Kassa only (Tövsiyəm b) | a | [[Finance]], [[Dashboard]] |
| Q675 | Where the «Təchizatçısız» line sits, which type chips show it | a: last; «Hamısı» and «Təchizatçı» | a (FF1) | [[Finance]] |
| Q684 | «Bütün bağlar»: one line or one per orchard (P:8317)? | a: one line (Tövsiyəm b) | a (FF1) | [[Finance]] |

### Q676 .. Q683, Q685 - group LG (Audit log), open on 2026-12-03

Owner file `docs/questions/lg.md` (Q685 in `MORNING_QUESTIONS.md`). Built on Default in LG1 .. LG4 (2026-12-03). A
blank «Cavab:» means the «Tövsiyəm» is accepted; where it differs from «Built» (Q678, Q679, Q685) a fix slice follows
(gate `lg-group.md` G-6, q for the owner; Q685 first: on the real backend a sort leaves the user stuck).

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q676 | Search: how many characters, by what | a: `q` from 3 letters / digits, hint below; word search asked (BR-123) | a (LG3, AN-351) | [[Audit]] |
| Q677 | Backend filters the prototype lacks (module, operation, «Rədd») | a: the prototype's set only (dates + search) | - (nothing to build) | [[Audit]] |
| Q678 | Header orchard narrows the journal? | a: no, the reader's farms (Tövsiyəm b) | a (LG1, LG4 export) | [[Audit]] |
| Q679 | How the detail modal closes | a: only × (Tövsiyəm b: Escape, outside click) | a (LG4) | [[Audit]] |
| Q680 | Rows after a sign-out | a: every opening 50 | a (LG3) | [[Audit]] |
| Q681 | Ids and raw units in the change text | a: name what the app can, rest raw | a (LG4; table and CSV after G-1) | [[Audit]] |
| Q682 | Column sort on today's backend | a: send `sort` / `dir` now; real backend 422 | a (LG2, BR-120) | [[Audit]] |
| Q683 | Module names the sources lack | a: `tenure` «Bağlar & Torpaq», `platform` «Shoomla dəstək», unknown grey as sent | a (LG2) | [[Audit]] |
| Q685 | Heads gone in the list error after a refused sort | a: leave it until BR-120 (Tövsiyəm b: keep heads / reset) | a (LG2 `aebefe18`) | [[Audit]] |

### Q686 .. Q700, Q701 - group AG (Agronomy), open on 2026-12-03 / 2026-12-04

Owner file `docs/questions/ag.md` (15 questions; Q686 .. Q693 from the map [[Agronomy Logic]], Q694 .. Q700 from the
inventories AG1 .. AG6) and `MORNING_QUESTIONS.md:4689` Q701 (from gate AG G-2). Built 2026-12-04 on Default a
(group AG, [[Agronomy]]); every «Cavab:» empty. Topics: structured recommendation, AQ-№, kvartal required (Q688 Default
a, Tövsiyəm b), text, evaluation, modal close, search scope, «Bütün bağlar», footer text, feed order, search kept in the
URL, drugs after an orchard switch, dose check, «Başqa» target, «Təkrar» note; Q701 the structured fields folded into
`text` on the real backend. Q688 is gate G-9: blank «Cavab:» = «Tövsiyəm» b ≠ built a, so a fix slice follows if b
stands (`docs/questions/ag.md:9`, `ag-group.closeout.md`).

### Q702, Q703 - group NT and the backlog audit, open on 2026-12-04

Both in `MORNING_QUESTIONS.md` (Q702 :4706, Q703 :4721; filed in commit `db41eb25`); «Cavab:» empty, built at Default.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q702 | Sortlar import: a variety of a switched-off product. The prototype accepts it as «YENİ» (P:9512, no `regOff` check); the real backend refuses an inactive product (`catalogue-check.service.ts:47-62`); the pickers hide it (P:7956-7959) | a: refuse, with the right text «məhsul «X» deaktivdir»; b: accept as the prototype (needs a BR); Tövsiyəm a | a (NT-6, NT2 `0cdcf0de`) | [[Registry]] |
| Q703 | When `feat/finance-17i` goes to `main` (`origin/main` still at `f2a02ca5`, Materials 16h / 16i) | b: stay on the branch until Super Admin and the backend document are sent; a: open the PR now; c: owner decides; Tövsiyəm a. Merging is the owner's job | b (nothing changes) | [[index]] |

Source of Q703: backlog audit `docs/process/BACKLOG-2026-12-04.md` row 55.

### Q704 .. Q706 - group TX (Machinery), open on 2026-12-04

Owner file `docs/questions/tx.md` (three questions from the inventories TX1 .. TX8 and the TX1 build); «Cavab:» empty,
built 2026-12-04 on Default a ([[Machinery]]). Tövsiyəm = Default = Built for all three, so no fix slice is owed.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q704 | Implement card «İş tarixçəsi»: the «traktor: …» line at 390 (the prototype hides it there) | a: show it on the phone too; b: hide as the prototype | a (TX3 `6629902b`, test tx3 T6) | [[Machinery]] |
| Q705 | Party type of a new «Kənar şəxs» typed in the fuel issue | a: Müştəri; b: Təchizatçı; c: no quick add | a (TX8 `bd0effcf`, `CUSTOMER`, test tx8 T4) | [[Machinery]] |
| Q706 | Machine model in the Operator's Materiallar mirror (`/machines/options` has no model) | a: no model; b: a BR for `model` | a (TX1 `36324745`) | [[Machinery]], [[Materials and Stock]] |

### Q707 .. Q708 - group AM (audit rows the mock carries), open on 2026-12-04

Owner file `docs/questions/am.md` (from inventories AM1, AM2); «Cavab:» empty, built 2026-12-04 on Default a
([[Finance]]). Tövsiyəm = Default = Built for both, so no fix slice is owed. The file's decided list also records the
Owner-only chip rule (gate AM G-1 doc fix).

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q707 | How the Kassa «Verəcək» crew pay schedule chip binds to the backend's category schedule | a: the chip writes the crew's own period exception (həftəlik / 2 həftəlik / aylıq / general), mock + BR; b: writes the category's own schedule; c: not clickable, opens the category edit | a (AM1 `f69fa28d`, AN-378 / BR-149; clickable for the Owner only, backend `writesPaySchedules`) | [[Finance]] |
| Q708 | Where Maya «Tam qeydə bax» leads on a season carry line (CARRY_IN / CARRY_OUT) | a: opens that season's Maya view; b: no button on these lines; c: shown, off, with a reason | a (AM2 `dbcc72d0`; off with a reason `title` until `carrySeasonId`, AN-380 / BR-151, AMF `92368002`) | [[Finance]] |

### Q711 .. Q715 - group AV (the open «not verified» audit rows), open on 2026-12-05

Owner file `docs/questions/av.md` (its decided list also covers M-20 «Bütün bağlar» = OQ-2 c, D-15 links kept and
blocking, D-16 term text); «Cavab:» empty, built 2026-12-05 on Default. Tövsiyəm = Default = Built for all five, so no
fix slice is owed. (Q709, Q710 of phase CF are in `docs/questions/cf.md`, see [[ConfirmDialog]].)

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q711 | Expense dated in a closed season: Save on with a toast, or off until the note is written | a: as the prototype (on, «(istəyə görə)», toast); b: as the app was («Qeyd *», off) | a (AV2 `7e411618`, audit D-14) | [[Finance]] |
| Q712 | Ziyan written ₼ value: a button or plain text | a: button for writers (fix a wrong value); b: plain text as the prototype | a (AV4 `c63a5ce7`; card 360, audit F2-11) | [[Finance]] |
| Q713 | Field-work complete: open the «spray without a recommendation» box now (Q34's condition) | a: now, mock + BR; b: wait for the backend | a (AV1 `05c1a191`, AN-382 / BR-153, audit FW-21) | [[Field Work]] |
| Q714 | Expense load links: list other farms' loads too | a: every farm as the prototype; b: the form's farm only | b (AV4 `c63a5ce7`, audit F2-16) | [[Finance]] |
| Q715 | PHI entry text of the sale preview until the backend sends the spray day and PHI days | a: nullable `sprayedOn` / `phiDays`, mock sends, prototype text; b: today's text | a (AV2 `7e411618`, AN-383 / BR-154, audit D-16) | [[Finance]] |

### Owner answers 2026-12-06 (all 29 open questions answered)

The owner answered every question of `docs/questions/owner-open-2026-12-05.md` (Q611, Q674 .. Q685, Q688, Q701 .. Q715)
on 2026-12-06; the answers are copied into each group file (`ff.md`, `lg.md`, `ag.md`, `tx.md`, `am.md`, `cf.md`,
`av.md`, `MORNING_QUESTIONS.md`; commit `b3a750f6`). The tables above keep their history; where they say «open» for
these ids, this section wins. Changes from what was built, built in group OA (gate `docs/inventory/gates/oa-group.md`
round 1 pass):

| Id | Answer | Built in | Pages |
|---|---|---|---|
| Q611 | owner rule: Finance ≥ «Baxır» ⇒ money on and no switch; money off ⇒ Finance «Görmür», a raise refused with a toast | OA4 `0b38ff60` (`seesMoneyWith`, AN-388 / BR-159) | [[Registry]], [[Finance]] |
| Q674 | b: dashboard «Verəcək» counts the party-less debt | OA2 `1870350b` (AN-386 / BR-157) | [[Finance]], [[Dashboard]] |
| Q684 | b: one «Təchizatçısız» line per orchard under «Bütün bağlar» | OA2 `1870350b`, date OA5 `df75fce0` (AN-387 / BR-158) | [[Finance]] |
| Q677 | b: audit filters module / operation / «Yalnız rədd» | OA1 `4029eacc` (AN-385 / BR-156) | [[Audit]] |
| Q678 | b: the header orchard narrows the journal and export | OA1 `4029eacc`, `totalAll` scope OAF `ca047770` (BR-119 amended) | [[Audit]] |
| Q679 | b: audit detail closes on Escape / outside click | OA1 `4029eacc` | [[Audit]] |
| Q688 | b: kvartal optional, «— bütün bağ» | OA3 `9d2ba9f8` | [[Agronomy]] |
| Q703 | a, in the owner's words: Claude merges itself | `main` = the branch: fast-forward of `feat/finance-17i` into `main` after each verified push | [[Decision Log]] |
| Q685 | a: stays as built; the backend is asked for what is missing | nothing to build | [[Audit]] |

Every other id of the file was answered with the built letter (a; Q714 b; Q682 «as recommended»; Q701 with the note
«ask the backend for that shape, readable code»); nothing to build. Q683 (a) asked
for a clearer question (now Q716), Q710 added the one-close-rule question (now Q717).

### Q716 .. Q719 - group OA, open on 2026-12-06

Owner file `docs/questions/oa.md`; «Cavab:» empty, built on Default.

| Id | Question | Default | Built | Pages |
|---|---|---|---|---|
| Q716 | Audit «Modul» names of the backend codes `tenure` and `platform` (Q683 made clear) | a: `tenure` «Bağlar & Torpaq», `platform` «Shoomla dəstək» (today); Tövsiyəm b for `tenure`: «Mülkiyyət / İcarə» | a | [[Audit]] |
| Q717 | One close rule for every dialog (Q710 a follow-up) | c: today's two rules (simple / read-only / Drawer close on outside click, forms with text do not); a: all close, an unsaved-changes guard asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?»; b: none close on outside click. Tövsiyəm a = a big change (34 Modal files + 9 Drawer files) | c | [[Modal]], [[ConfirmDialog]] |
| Q718 | Audit «Əməliyyat» filter on the real backend until BR-156 | a: leave it (most words give 0 rows); b: offer only words with an exact code; c: send nothing. Tövsiyəm b | a (OA1) | [[Audit]] |
| Q719 | «bütün bağ» on the card of a whole-orchard recommendation | a: keep it; b: only the orchard name as the prototype (P:11834). Tövsiyəm a | a (OA3) | [[Agronomy]] |

### Q752 .. Q762 - Phase BS (backend sync), 2026-12-24

Owner file repo `docs/questions/bs.md`; every «Cavab:» empty, the recommended option is in force; Q762 answered. Table with reasons:
[[Decision Log]] section 13.

- **Q762 answered a (owner 2026-12-25), built**: tara receipt or count, another orchard's place picked, no type of the same name
  there: the type stays empty («Tara növü seçin»), the typed count is kept, nothing is saved until a pick. See [[Materials and Stock]].
- Built or in force on the default: Q752 .. Q757 (a). Not built on the default: Q758 .. Q761 (a).
- Wait for the owner: the design answers Q763 .. Q765 (`design/unslop`) and the merge into `main` (owner 2026-12-25: «I will tell you later»).
