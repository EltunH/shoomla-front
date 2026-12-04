# Inventory: shared ui - ConfirmDialog frame (slice CF1)

Status: draft (built 2026-12-05: CF1a variants B-F, CF1b variant G, Q710, focus return; gate
`docs/inventory/gates/cf1-confirm-frame.md` round 1 fail (1 risk), fixes CF1F `9fffd52f`, round 2 pass; nits G-3, G-5
left, G-6 fixed)
Scope: audit row F2-05 (`docs/AUDIT_2026-11-03.md:485`, pattern 7 `:90`), backlog row 49
(`docs/process/BACKLOG-2026-12-04.md:69`), scan `docs/inventory/drafts/A4-open-2026-11-19.md:145`: the frame of the shared
`ConfirmDialog` (`src/shared/ui/ConfirmDialog.tsx:51` `width = 'wide'` default, `:65-74` icon tile on every confirm, `:78`
«Ləğv et» default) and of the `Modal variant="confirm"` it draws (`src/shared/ui/Modal.tsx:42`, `:163-257`). Every one of the
24 callers reads it, so the slice is one shared change with every caller live-checked.
Prototype: P:36-59 (`.agri-modal-card` CSS: padding 0 / borders 16, from 960px padding 0 34 / borders 26, five or more direct
children widen to min(880px, 92vw)), confirm markups P:4106-4143 (registry delete), P:4446-4458 (shipment close / reopen),
P:4463-4475 (lot close), P:4478-4495 (lot reopen), P:3642-3654 (lake delete / archive), P:6798-6813 (Ziyan delete), P:4042-4047
(salary start), P:2418-2428 (irrigation plan delete / end), P:2445-2450 (irrigation log cancel).
Gate: docs/inventory/gates/cf1-confirm-frame.md
Design note: `docs/design/PATTERNS.md:358-368` §12 (registry and planting deletes are the reference confirm).
Live: prototype `scripts/parity/cf/cf1-proto.mjs` → `scripts/parity/cf/out/cf1-proto-1280.txt` (REG, LOT, SAL, LAKE),
`cf1-proto-1280-ship.txt` (SHIP), `cf1-proto-1280-irdel.txt` (IRDEL), `cf1-proto-390.txt` (LOT, SHIP, LAKE, IRDEL),
`cf1-proto-390-reg.txt`, `cf1-proto-390-sal.txt`; app (mock 5173, sahib@, SAL as yeni@ because «Test Bağı» has no salary start
yet, `src/mocks/fixtures.ts:238` / `:265`) `scripts/parity/cf/cf1-app.mjs` → `cf1-app-1280.txt` (PARTY, DEACT, SAL, LOT,
SHIP, LAKE, IRDEL), `cf1-app-390.txt` (DEACT, SAL, LOT, SHIP, LAKE, IRDEL). Probe and behaviour run: `scripts/parity/cf/cf-lib.mjs`
(frame measure, Tab x3, Escape, outside click, cancel). No confirm button was clicked on either side.
Owner answers used: OQ-18 / OQ-24 (`docs/OWNER_QUESTIONS_2026-11-03.md:22-28`: a dialog closes on an outside click), Q691 a
(`docs/questions/ag.md:100`: forms stay open), the TX decision «sadə təsdiq dialoqları OQ-18 / OQ-24 kimi»
(`docs/questions/tx.md:16`), owner rule «confirm destructive actions» (memory, 2026-10-29: never one click), owner rule
2026-11-09 (request buttons busy, one request).
New questions: Q709, Q710 (`docs/questions/cf.md`).

Rows: callers 24 (CF1-C1 .. C24), frame 51 (variants A 10, B 8, C 7, D 11, E 6, F 5, G 4; F5 added in CF1b), behaviour 9
(CF1-B1 .. B9). Ending after CF1b: built 59, n-a 1 (F5, Q605 a).
Planned ending: frame and behaviour built 52, question 7 (Q709: G1-G4; Q710: B1, B2, B9), n-a 0; callers keep 24 (each
caller follows its variant's rows).

## Variants (grouped from the callers)

| variant | prototype frame                                                                                                                                | callers                                                          |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| A       | registry delete «Silinsin?» `.agri-modal-card` max 400, tile 34 trash, «Ləğv et» + «Sil» (P:4106-4143), five children → 880 ≥ 960              | C14 CatalogDelete, C16 DeleteParty                               |
| B       | lot close / reopen `.agri-modal-card` max 440, shadow, tile 38, dark confirm (P:4463-4495)                                                     | C5 StorageLot                                                    |
| C       | shipment close / reopen `.agri-modal-card` max 440, shadow, no tile, «İmtina» + dark «Təsdiqlə» 44 high (P:4446-4458)                          | C4 Shipment                                                      |
| D       | plain card (not `.agri-modal-card`): max 440, padding 20, r 14, gap 12, title 15px, no lines, buttons 44 high (P:4043, P:2418, P:2423, P:2445) | C20 SalaryStart, C10 PlanEnd, C11 PlanDelete, C7 CancelLog       |
| E       | lake delete / archive `.agri-modal-card` max 420, shadow, flex gap 12, no tile, buttons 44 high (P:3642-3654)                                  | C8 LakeRemove                                                    |
| F       | Ziyan delete `.agri-modal-card` max 380, tile 34 trash, «İmtina» + «Sil» (P:6798-6813), markup only (not opened live)                          | C6 WriteOff delete                                               |
| G       | no prototype frame: one click, an inline strip, or an app-only confirm (owner rule «confirm destructive actions»)                              | C1, C2, C3, C9, C12, C13, C15, C17, C18, C19, C21, C22, C23, C24 |

## Callers

| id      | caller (file:line)                                                           | props today (width / tone / icon / labels / dismissible)                                         | prototype it maps to                                                                                                                     | variant | ending                                                      |
| ------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------- |
| CF1-C1  | `src/features/field-work/components/EntryPhiBlock.tsx:190` PHI undo          | wide / danger / RotateCcw / «Ləğv et» / dismissible                                              | none: title «… PHI həlli geri alınsın?» has 0 hits in `sources/agri FMS.dc.html`; the comment's P:4484-4495 is now the lot reopen markup | G       | keep                                                        |
| CF1-C2  | `src/features/finance/components/CapexCards.tsx:206` capex clear             | wide / danger / trash / «Ləğv et» / dismissible                                                  | none: «İlkin sərmayə silinsin?» 0 hits (app-only confirm of a clear)                                                                     | G       | keep                                                        |
| CF1-C3  | `src/features/finance/components/MayaForecast.tsx:180` forecast clear        | wide / danger / trash / «Ləğv et» / dismissible                                                  | none: «Proqnoz silinsin?» 0 hits                                                                                                         | G       | keep                                                        |
| CF1-C4  | `src/features/finance/components/ShipmentCard.tsx:362` close / reopen        | wide / primary / check / «Ləğv et» / dismissible; isBlocked on a short reopen reason             | `shipActOpen` P:4446-4458, title P:16233                                                                                                 | C       | keep                                                        |
| CF1-C5  | `src/features/finance/components/StorageLotDialog.tsx:477` close / reopen    | wide / primary / Lock (ink) or LockOpen (warning) 18 / «Ləğv et» / dismissible                   | `lotCloseOpen` P:4463-4475, `lotReopenOpen` P:4478-4495                                                                                  | B       | keep                                                        |
| CF1-C6  | `src/features/finance/components/WriteOffDialogs.tsx:215` delete with reason | wide / danger / trash / «Ləğv et» / dismissible; isBlocked until the reason is complete          | `zyDelOpen` P:6798-6813                                                                                                                  | F       | keep                                                        |
| CF1-C7  | `src/features/irrigation/components/CancelLogDialog.tsx:57`                  | salaryStart (440) / danger / XCircle / «Bağla» / not dismissible; reason ≥ REASON_MIN            | `irCxOpen` P:2445-2450                                                                                                                   | D       | keep                                                        |
| CF1-C8  | `src/features/irrigation/components/LakeRemoveDialog.tsx:91`                 | compact (420) / danger / trash / «İmtina» / not dismissible                                      | `lkDelOpen` P:3642-3654, logic P:10459-10471                                                                                             | E       | keep                                                        |
| CF1-C9  | `src/features/irrigation/components/LakesTab.tsx:181` lake restore           | compact / primary / check / «İmtina» / dismissible                                               | none: «Geri qaytar» is one click (`back` P:10473)                                                                                        | G       | keep                                                        |
| CF1-C10 | `src/features/irrigation/components/PlanDialogs.tsx:54` plan end             | salaryStart / danger / XCircle / «Bağla» / not dismissible; reason ≥ REASON_MIN                  | `irEndOpen` P:2423-2428                                                                                                                  | D       | keep                                                        |
| CF1-C11 | `src/features/irrigation/components/PlanDialogs.tsx:123` plan delete         | salaryStart / danger / trash / «Bağla» / not dismissible                                         | `irDelOpen` P:2418-2422                                                                                                                  | D       | keep                                                        |
| CF1-C12 | `src/features/land/components/ArchivedParcels.tsx:40` restore                | wide / primary / ArchiveRestore / «Ləğv et» / dismissible                                        | none: archive `restore` is one click (P:13256-13259)                                                                                     | G       | keep                                                        |
| CF1-C13 | `src/features/registry/components/CatalogActiveSwitch.tsx:53` deactivate     | wide / danger / Ban / «Ləğv et» / dismissible                                                    | none: the switch toggles at once (`_regToggleOf` P:9737)                                                                                 | G       | keep                                                        |
| CF1-C14 | `src/features/registry/components/CatalogDeleteDialog.tsx:88`                | wide / danger / trash / «Ləğv et» / not dismissible; blocked by impact                           | `regDelOpen` P:4106-4143, logic P:9644-9704                                                                                              | A       | keep                                                        |
| CF1-C15 | `src/features/registry/components/CopyRolesDialog.tsx:43`                    | wide / danger / Copy / «Ləğv et» / dismissible; a Select inside                                  | none: no role copy in the prototype («Köçür» / «kopyala» 0 hits for roles)                                                               | G       | keep; CF1F (gate G-4): not dismissible, the select is input |
| CF1-C16 | `src/features/registry/components/DeletePartyDialog.tsx:95`                  | wide / danger / trash / «Ləğv et» / not dismissible (P:4108, gate G-7); blocked by impact / debt | `regDelOpen` P:4106-4143, logic P:9677                                                                                                   | A       | keep                                                        |
| CF1-C17 | `src/features/registry/components/KassaPermissionDialog.tsx:161` revoke      | wide / danger / trash / «Ləğv et» / dismissible                                                  | none: the kassa permission switch toggles at once (`_kpTgl` P:9604)                                                                      | G       | keep                                                        |
| CF1-C18 | `src/features/registry/components/MaterialFormDialog.tsx:519` clear values   | wide / danger / trash / «Ləğv et» / dismissible                                                  | none: «Dəyərlər silinsin?» 0 hits (owner answer OPEN-2026-11-19 :302 a, app-only confirm)                                                | G       | keep                                                        |
| CF1-C19 | `src/features/registry/components/PartyActiveSwitch.tsx:49` deactivate       | wide / danger / Ban / «Ləğv et» / dismissible                                                    | none: one click (P:9737)                                                                                                                 | G       | keep                                                        |
| CF1-C20 | `src/features/registry/components/SalaryStartRow.tsx:129`                    | salaryStart / primary / Check / «Geri» / dismissible                                             | `salStAskOpen` P:4042-4047                                                                                                               | D       | keep                                                        |
| CF1-C21 | `src/features/registry/components/RolePermissionsDialog.tsx:238` role delete | wide / danger / trash / «İmtina» (deleteCancel) / dismissible                                    | none as a frame: an inline red strip in the role modal footer (`rpDelAsk` P:4170-4175, «Bəli, sil» 12px buttons)                         | G       | keep                                                        |
| CF1-C22 | `src/features/registry/components/StaffStatusCell.tsx:84` leave              | wide / danger / Ban / «Ləğv et» / dismissible; a date field inside                               | none: the leave day is a form field (`leftOn` P:16384, P:16486)                                                                          | G       | keep; CF1F (gate G-4): not dismissible, the date is input   |
| CF1-C23 | `src/features/registry/components/UserKassaCell.tsx:63` lock delegation      | wide / danger / Ban / «Ləğv et» / dismissible                                                    | none: one click (`kpLockGo` P:4434, P:9612)                                                                                              | G       | keep                                                        |
| CF1-C24 | `src/features/registry/components/UserStatusCell.tsx:67` deactivate          | wide / danger / Ban / «Ləğv et» / dismissible                                                    | none: the user switch toggles at once (P:10080-10081)                                                                                    | G       | keep                                                        |

## Frame rows

Values: prototype live (P) and app live (A), 1280 then 390. «as P» = the app reads the same.

### Variant A - registry delete (C14, C16; measured REG / PARTY, DEACT stands in for the app at 390)

| id      | property        | prototype (P:line / live)                                                                                           | app live                                                                                     | plan                            | ending |
| ------- | --------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------- | ------ |
| CF1-A1  | card width      | P:4109 max 400, five children → P:58-59: 880×297 at 1280; 350×394 at 390                                            | PARTY 880×303 at 1280; DEACT 350 at 390 (PARTY at 390 not opened, row click opened no «Sil») | as P (`wide`)                   | built  |
| CF1-A2  | card padding    | P:38, P:56: padding 0 34 + white borders 26 (1280); 0 24 + borders 16 (390)                                         | 26 34 (1280); 16 24 (390): same box                                                          | as P                            | built  |
| CF1-A3  | radius / shadow | r 16, no shadow (P:4109)                                                                                            | r 16, none                                                                                   | as P                            | built  |
| CF1-A4  | overlay         | rgba(15,23,42,.5) z 85 pad 20 (P:4108)                                                                              | .5 z 60 pad 20                                                                               | as P (z is only stacking order) | built  |
| CF1-A5  | header strip    | 45 high, line 1px #eef2f7, padB 10, gap 10, 12 below (P:39, P:4110)                                                 | 45, 1px rgb(238,242,247), padB 10, gap 10, body pt 12                                        | as P                            | built  |
| CF1-A6  | tile            | 34×34 r 10 #fef2f2, trash-2 16 #dc2626 (P:4111)                                                                     | 34×34 r 10 rgb(254,242,242), trash-2 16 rgb(220,38,38)                                       | as P                            | built  |
| CF1-A7  | title           | «Silinsin?» 16px / 700 #0f172a (P:4112)                                                                             | 16 / 700 rgb(15,23,42)                                                                       | as P                            | built  |
| CF1-A8  | body            | name 13.5 / 700 #334155 lh 1.55; footnote 12 #64748b lh 18.6                                                        | 13.5 / 700 rgb(51,65,85); footnote 12 rgb(100,116,139)                                       | as P                            | built  |
| CF1-A9  | buttons         | «Ləğv et» 87.9×39 white, border #e2e8f0, r 9, 14 / 600, pad 10 18; «Sil» 52.4×39 (#cbd5e1 not-allowed when blocked) | as P; blocked «Sil» is `disabled` (P keeps it clickable, a no-op)                            | as P                            | built  |
| CF1-A10 | footer          | gap 10, right, line 1px #eef2f7, padT 10 (P:40)                                                                     | as P                                                                                         | as P                            | built  |

### Variant B - lot close / reopen (C5; measured LOT close)

| id      | property     | prototype                                                                                           | app live                                                      | plan                                                                              | ending |
| ------- | ------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ |
| CF1-B1f | card width   | P:4465 max 440, three children: 440×279 (1280), 350×279 (390)                                       | 880×281 (1280), 350×321 (390)                                 | 440 at every width (new width value, or `salaryStart` 440)                        | built  |
| CF1-B2f | card padding | 0 34 + borders 26 (1280); 0 22 + borders 16 (390; inline 22, P:4465)                                | 26 34; 16 24 at 390                                           | sides 22 below 960                                                                | built  |
| CF1-B3f | shadow       | 0 24px 70px rgba(15,23,42,.28)                                                                      | none                                                          | the shadow                                                                        | built  |
| CF1-B4f | overlay      | rgba(15,23,42,.42) z 65 (P:4464)                                                                    | .5                                                            | .42 (`overlay` value of the `Modal`)                                              | built  |
| CF1-B5f | tile         | close: 38×38 r 10 #f1f5f9, lock 18 #0f172a (P:4467); reopen: #fffbeb, lock-open 18 #b45309 (P:4484) | 34×34 r 10 rgb(240,253,244) (brand-50), lock 18 rgb(15,23,42) | 38 tile, slate / amber background                                                 | built  |
| CF1-B6f | header       | gap 11, 49 high, title 16 / 700 + sub 11.5 #94a3b8 lh normal (P:4468)                               | gap 10, 45; sub 11.5 rgb(148,163,184) lh 17.8 under the line  | gap 11, the sub inside the header strip under the title                           | built  |
| CF1-B7f | body         | 12.5 #334155 lh 1.6 (20px), 16 below (P:4470)                                                       | 12.5 rgb(51,65,85) lh 20                                      | as P                                                                              | built  |
| CF1-B8f | buttons      | «İmtina» 79.7×39; «Yekunlaşdır» 115.4×39 #0f172a white (P:4472-4473)                                | «Ləğv et» 87.9×39; «Yekunlaşdır» 115.4×39 rgb(22,163,74)      | «İmtina», a dark confirm tone; reopen «Yenidən aç» with `lotReopenStyle` (P:4492) | built  |

### Variant C - shipment close / reopen (C4; measured SHIP close)

| id      | property         | prototype                                                                  | app live                                             | plan                            | ending |
| ------- | ---------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------- | ------ |
| CF1-C1f | card width       | P:4448 max 440: 440×242 (1280), 350×242 (390)                              | 880×233 (1280), 350×273 (390)                        | 440 at every width              | built  |
| CF1-C2f | padding / shadow | 0 34 + 26 (1280), 0 22 + 16 (390); shadow .28                              | 26 34 / 16 24; no shadow                             | as variant B                    | built  |
| CF1-C3f | overlay          | .42 z 75 (P:4447)                                                          | .5                                                   | .42                             | built  |
| CF1-C4f | tile             | none (P:4449 title only)                                                   | 34 check tile rgb(240,253,244) / rgb(22,163,74)      | no tile                         | built  |
| CF1-C5f | title            | 16 / 700, 31 high header, 10 below (P:4449)                                | 16 / 700, 45 high header (tile)                      | as P                            | built  |
| CF1-C6f | body             | 12.5 #334155 lh 1.6, 14 below (P:4450)                                     | 12.5 rgb(51,65,85) lh 20                             | as P                            | built  |
| CF1-C7f | buttons          | «İmtina» 79.7×44 (min-height 44), «Təsdiqlə» 94.3×44 #0f172a (P:4456-4457) | «Ləğv et» 87.9×39, «Təsdiqlə» 94.3×39 rgb(22,163,74) | «İmtina», 44 high, dark confirm | built  |

### Variant D - plain card (C20, C10, C11, C7; measured SAL and IRDEL)

| id      | property              | prototype                                                                                                                                                                                 | app live                                                                         | plan                                     | ending |
| ------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------- | ------ |
| CF1-D1  | card width            | max 440: 440×187 SAL / 440×209 IRDEL (1280); 350 at 390 (P:4043, P:2418)                                                                                                                  | 440×242 SAL / 440×269 IRDEL (1280); 350 (390)                                    | as P                                     | built  |
| CF1-D2  | padding               | 20 on every side and width, no white borders (not `.agri-modal-card`)                                                                                                                     | 26 34 (1280), 16 24 (390)                                                        | 20 everywhere                            | built  |
| CF1-D3  | radius                | 14                                                                                                                                                                                        | 16                                                                               | 14                                       | built  |
| CF1-D4  | layout                | flex column, gap 12; no line under the title, none above the buttons                                                                                                                      | header line 1px + footer line 1px, 12 / 20 spacing                               | no lines, gap 12                         | built  |
| CF1-D5  | overlay               | .5 z 90 (SAL) / z 80 (IRDEL), pad 20                                                                                                                                                      | .5 z 60 pad 20                                                                   | as P                                     | built  |
| CF1-D6  | tile                  | none                                                                                                                                                                                      | 34 tile: check rgb(240,253,244) (SAL), trash rgb(254,242,242) (IRDEL)            | no tile                                  | built  |
| CF1-D7  | title                 | 15px / 700 #0f172a, 19 high                                                                                                                                                               | 16 / 700                                                                         | 15                                       | built  |
| CF1-D8  | body                  | SAL 13 #334155 lh 1.55; IRDEL line 13 #334155, note 12.5 #475569 lh 18.75                                                                                                                 | SAL 13.5 lh 20.9 (ConfirmDialog `text-control`); IRDEL 13 / 12.5 as P            | the frame's body text 13 in this variant | built  |
| CF1-D9  | buttons               | min-height 44, pad 0 16 (cancel, IRDEL «Sil») / 0 18 (SAL confirm): «Geri» 62×44, «Təsdiq edirəm» 133×44 #16a34a; «Bağla» 71.7×44, «Sil» 48.4×44 #dc2626                                  | «Geri» 66×39, «Təsdiq edirəm» 133×39; «Bağla» 75.7×39, «Sil» 52.4×39 (pad 10 18) | 44 high, side pad 16 / 18 as P           | built  |
| CF1-D10 | footer                | gap 8, right                                                                                                                                                                              | gap 10                                                                           | gap 8                                    | built  |
| CF1-D11 | plan end / log cancel | P:2423, P:2445 same markup (reason field 44 high inside); not opened live: the owner data has no active plan (`Aktiv (0)`, `cf1-proto-1280-irdel.txt`) and the log cancel was not reached | not measured                                                                     | same frame as D1-D10                     | built  |

### Variant E - lake delete / archive (C8; measured LAKE)

| id     | property         | prototype                                                                                                 | app live                                | plan           | ending |
| ------ | ---------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------- | ------ |
| CF1-E1 | card width       | max 420 (P:3644), four children: 420×320 (1280), 350×320 (390)                                            | `compact` 420×242 (1280), 350×222 (390) | as P           | built  |
| CF1-E2 | padding / shadow | 0 34 + 26 (1280), 0 24 + 16 (390; inline 22 24); flex gap 12; shadow .28                                  | 26 34 / 16 24; no shadow                | shadow, gap 12 | built  |
| CF1-E3 | overlay          | .42 z 62 (P:3643)                                                                                         | .5                                      | .42            | built  |
| CF1-E4 | tile / title     | no tile; 16 / 700, 31 high header (P:3645)                                                                | 34 trash tile; 45 high header           | no tile        | built  |
| CF1-E5 | body             | 13 #334155 lh 1.55 (P:3646)                                                                               | 13.5 rgb(51,65,85) lh 20.9              | 13             | built  |
| CF1-E6 | buttons          | «İmtina» 79.7×44, «Sil» / «Arxivə göndər» min-height 44 pad 0 18, #dc2626 / #cbd5e1 not-allowed (P:10466) | «İmtina» 79.7×39, «Sil» 52.4×39         | 44 high        | built  |

### Variant F - Ziyan delete (C6; markup only)

| id     | property              | prototype (markup P:6798-6813; not opened live: no opener found in this run)                                                                                                                                                                                                                                                                                                                                       | app (not opened live in this run)                                                                                                                                                                                                                                               | plan                                                                                                                                                              | ending       |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| CF1-F1 | card width            | max 380 pad 22 (P:6800); children: header, text, warn `sc-if`, note, buttons (count of rendered children not verified)                                                                                                                                                                                                                                                                                             | `wide` (ConfirmDialog default; 880 at 1280 as every default caller)                                                                                                                                                                                                             | measure live in the build slice, then 380 or the five-children 880                                                                                                | built        |
| CF1-F2 | overlay               | .44 z 71 (P:6799)                                                                                                                                                                                                                                                                                                                                                                                                  | .5 (code)                                                                                                                                                                                                                                                                       | .44                                                                                                                                                               | built        |
| CF1-F3 | tile / title          | 34 r 10 #fef2f2 trash-2 16 #dc2626, «Silinsin?» 16 / 700 (P:6802-6803)                                                                                                                                                                                                                                                                                                                                             | trash tile (code)                                                                                                                                                                                                                                                               | as P                                                                                                                                                              | built        |
| CF1-F4 | buttons               | «İmtina» + «Sil» #dc2626, pad 10 18 (P:6811-6812)                                                                                                                                                                                                                                                                                                                                                                  | «Ləğv et» (code default)                                                                                                                                                                                                                                                        | «İmtina»                                                                                                                                                          | built        |
| CF1-F5 | «stock moved» warning | only on a row that moved stock (`matMoved`): amber 12px #92400e on #fffbeb, border #fde68a, r 8, pad 8 11, «Bu qeyd stoku REAL azaldıb ({qty} {unit} {matName} {matSrcStr} → yararsız). Silmək stoku GERİ QAYTARMIR — …» (P:6806-6808, map `wiki/prototype/Finance Ziyan Dialogs Logic.md` §4; live in the map: «(50 ədəd Parsinka (stolba) anbardan → yararsız)»); the fifth child widens the card to 880 at 1280 | a stock-moving material loss is a DISPOSAL row (`POST /v1/stock-disposals`), and the app's × exists only on a record by hand (`src/features/finance/damageRows.ts:117`, `:139` `canDelete: byHand`): the confirm never opens on such a row, so the warning has no state to show | owner Q605 a (`MORNING_QUESTIONS.md:3660-3672`, built BW8j8): × only on a record by hand; the backend does not edit or delete a disposal («səhv sayımla düzəlir») | n-a (Q605 a) |

### Variant G - callers without a prototype frame (14; measured DEACT)

| id     | property      | prototype                                                                                                                                                                           | app live (DEACT, CatalogActiveSwitch)                         | plan                                                                        | ending         |
| ------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------- |
| CF1-G1 | card width    | none (one click / inline strip / app-only); the prototype's own rule: a card with fewer than five children stays at its base width (P:57-59 comment «kiçik modallar kompakt qalır») | 880×200 at 1280 (three children), 350×222 at 390              | Q709 a: 400 (P:4109); `grows` (880 from 960) for C15 / C22 (a field inside) | built (Q709 a) |
| CF1-G2 | tile          | none; the reference confirm (variant A) has one                                                                                                                                     | 34 tile, Ban / trash / custom, red or green                   | Q709 a: keep                                                                | built (Q709 a) |
| CF1-G3 | cancel label  | none; variant A says «Ləğv et», B / C / E / F «İmtina»                                                                                                                              | «Ləğv et» (C21 «İmtina»)                                      | Q709 a: keep                                                                | built (Q709 a) |
| CF1-G4 | rest of frame | -                                                                                                                                                                                   | variant A frame (padding, lines, 39 high buttons, overlay .5) | Q709 a: keep                                                                | built (Q709 a) |

Q709 decides the frame of all 14 variant G callers (C1 .. C3, C9, C12, C13, C15, C17 .. C19, C21 .. C24) at once.

## Behaviour table

| id     | input / action                          | prototype result (live, 1280 and 390)                                                                                  | app today (live)                                                                                                                          | plan                                                                                                                                                                                                                                                                             | ending         |
| ------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CF1-B1 | Escape                                  | every frame stays open (REG, LOT, SHIP, SAL, LAKE, IRDEL: «open after Escape: true»)                                   | stays: PARTY, LAKE, IRDEL (`dismissible={false}`); closes: DEACT, SAL, LOT, SHIP (closes the confirm only, the lot / shipment card stays) | Q710 a: plain closes, a typed reason or an input field stays (C4 / C5 reopen, C6, C7, C8 archive, C10; C15, C22 since CF1F, gate G-4)                                                                                                                                            | built (Q710 a) |
| CF1-B2 | outside click                           | every frame stays open                                                                                                 | stays: PARTY, LAKE, IRDEL; closes: the rest                                                                                               | Q710 a: as B1                                                                                                                                                                                                                                                                    | built (Q710 a) |
| CF1-B3 | Escape / outside while the request runs | -                                                                                                                      | ignored while busy (`ConfirmDialog.tsx:60`, test `src/shared/ui/requestButton.test.tsx:67`)                                               | keep                                                                                                                                                                                                                                                                             | built          |
| CF1-B4 | focus on open                           | stays on the page: the opener («Göndərməni sonlandır», «Təsdiqlə…», «Sil / Arxiv») or body; the confirm is not focused | the cancel button inside the card (PARTY, DEACT, LOT, SHIP, LAKE, IRDEL, SAL)                                                             | keep the app's (accessibility rule, as TX5-15)                                                                                                                                                                                                                                   | built          |
| CF1-B5 | Tab x3                                  | leaves the card: page buttons («Quba Bağı», «B.e»), or the parent card's «Bağla» then the confirm's buttons (no trap)  | stays in the card (trap): cancel ↔ confirm; a blocked confirm is skipped (PARTY: «Ləğv et» three times)                                   | keep the trap                                                                                                                                                                                                                                                                    | built          |
| CF1-B6 | Enter                                   | acts on the focused page element (the confirm has no focus)                                                            | acts on the focused cancel: closes without the action (not pressed live; follows from B4)                                                 | keep; a test asserts Enter on open does not confirm                                                                                                                                                                                                                              | built          |
| CF1-B7 | focus on close                          | body                                                                                                                   | body after cancel / Escape (Radix has no trigger to return to)                                                                            | back to the opener (`Modal onCloseAutoFocus`, `Modal.tsx:96`): accessibility; CF1F (gate G-1): the opener is the clicked control (a click that does not focus counts), the fallback is only the opener of the modal this confirm replaced in the same update, never an older one | built          |
| CF1-B8 | double click on the confirm             | the prototype writes once per click (state flip)                                                                       | one request, busy until it settles (`useInFlight`, owner rule 2026-11-09; `requestButton.test.tsx:67`)                                    | keep                                                                                                                                                                                                                                                                             | built          |
| CF1-B9 | blocked confirm (reason, impact)        | grey #cbd5e1, cursor not-allowed, click does nothing (REG, LAKE archive)                                               | `disabled`, grey, not-allowed (PARTY)                                                                                                     | keep; its Escape part per Q710 a (B1)                                                                                                                                                                                                                                            | built (Q710 a) |

CF1-B9 is under Q710 only for its Escape part: a confirm with a typed reason (C4 reopen, C5 reopen, C6, C7, C8 archive, C10)
is form-like (Q691 a keeps forms open) even if Q710 lets the plain confirms close.

## Tests to write first (`src/test/cf1ConfirmFrame.test.tsx`, red before the code)

- Variant per caller: width class, tile present or absent, cancel label, confirm tone, button height (A, B, C, D, E, F, G).
- D: no header / footer line, padding 20, radius 14, title 15px, gap 8 between buttons.
- B / C / E: overlay .42 (or .44 for F) and the shadow class.
- Enter on open does not call `onConfirm` (B6); focus returns to the opener on close (B7).
- Escape / outside click per Q710 answer (B1, B2), and never while busy (B3).
- Every caller's own test file still passes (the 24 callers have tests: `npm run test -- <file>` per caller touched).

## Not verified

- Variant F (Ziyan delete) and the plan end / log cancel (D11) were not opened live; values are from markup.
- PARTY at 390 in the app (the card click did not open a detail with «Sil» in this run); DEACT is the default-width frame at 390.
- Lot reopen (P:4478-4495) and shipment reopen were not opened; only the close confirms.
- The app's C1-C3, C9, C12, C15, C17-C19, C21-C24 were not opened one by one; they share the default frame measured on DEACT
  (same `ConfirmDialog` props apart from icon / tone / texts).

Differences found (for the build): 29 frame rows differ from the prototype (A 0, B 7, C 6, D 8, E 5, F 3 from code), plus
the behaviour rows B1 / B2 (Q710) and B7 (focus back to the opener, an app-side fix). Variant A already matches the prototype,
including 880 at 1280: the audit's «880 always» is a difference only for B, C, F and G (D and E already have 440 / 420).
The frame variants B / C / E (440 / 420 `.agri-modal-card` with shadow and .42 overlay) and D (the plain card) are not in
`ConfirmDialog` today; `Modal variant="card"` (`Modal.tsx:70-72`: overlay .45, padding 20, no lines, title 16) is the closest
existing frame to D but differs in overlay (.5), title (15) and gap (12).

## Build evidence (CF1a, 2026-12-05: variants B-F)

Code: `ConfirmDialog` `frame` prop (`lot` B, `shipment` C, `card` D, `lake` E, `ziyan` F; table `FRAMES` in
`src/shared/ui/ConfirmDialog.tsx`), `tone="dark"` (Button variant `dark`, `bg-ink`), `description` (the lot doc line in the
header), `grows` (five-child reopen cards), `confirmClassName` (plan delete «Sil» pad 0 16); `Modal` `classNames` per part.
Tokens only: `bg-overlay-import` (.42), `bg-overlay-agri` (.44), `shadow-modal`, `bg-divider`, `bg-warning-tint`,
`rounded-card` (14), `text-card-title` (15), `text-body` (13), `text-badge` / `text-subtle`. New i18n key
`common.actions.dismiss` («İmtina» / «Cancel»). Callers without `frame` (variant A and the 14 of G) are unchanged (DEACT and
PARTY re-measured identical to the inventory run).

Tests: `src/test/cf1ConfirmFrame.test.tsx` 10 tests. Red before the code: `scripts/parity/cf/out/cf1a-red.txt` (7 failed, 1
passed: the «no frame» pin, green before by design) and `cf1a-red-2.txt` (the reopen `grows` / line-height pair, 2 failed,
added after the prototype reopen run showed 880). The two line-height pins of the salary / lake texts (CF1-D8 / E5) were
added after the live run found them (not seen red). Green: 10 / 10; the caller test files (15 files, 321 tests) green.

Live (mock 5173, `scripts/parity/cf/cf1a-app.mjs`; prototype `cf1-proto.mjs` / `cf1a-proto.mjs`, owner data):

| row / caller           | prototype 1280          | app 1280 after                                                | prototype 390     | app 390 after    | result                                                    |
| ---------------------- | ----------------------- | ------------------------------------------------------------- | ----------------- | ---------------- | --------------------------------------------------------- |
| B lot close (LOT)      | 440×279, header 49, .42 | 440×279, header 49, .42                                       | 350×279           | 350×279          | as P                                                      |
| B lot reopen (LOTRE)   | 880×287.2 (5 children)  | 880×287.2                                                     | 350×323           | 350×323          | as P (every offset equal at 390)                          |
| C ship close (SHIP)    | 440×242, buttons 44     | 440×242, buttons 44                                           | 350×242           | 350×242          | as P                                                      |
| C ship reopen (SHIPRE) | 880×277 (5 children)    | 880×273                                                       | 350×297           | 350×293          | frame as P; −4 is the reason textarea (56 vs 60), a field |
| D salary (SAL)         | 440×187.4, Geri 62.1×44 | real backend 440×187.4                                        | 350×187.4         | 350×187.4        | as P (mock text is 2 lines: 440×167.3)                    |
| D plan delete (IRDEL)  | 440×208.5, Sil 48.4×44  | 440×192.5, Sil 48.4×44                                        | 350×227.3         | 350×227.3        | frame as P; 1280 height is the plan line's text length    |
| D plan end (IREND)     | not openable (Aktiv 0)  | 440×260, Sonlandır pad 0 18                                   | not openable      | 350×260          | app as the markup P:2423-2427; P live not verified        |
| D log cancel (IRCX)    | 440×246                 | 440×246                                                       | 350×260           | 350×260          | as P                                                      |
| E lake (LAKE)          | archive 420×319.6       | delete 420×222.4                                              | archive 350×319.7 | delete 350×202.4 | frame as P (sides 34 / 24, gap 12, 44 buttons, lh 1.55)   |
| F Ziyan (ZIYAN)        | 380×285 (4 children)    | 380×326 (334.3 was an uncommitted CF1a state; gate G-2 / G-6) | 350×265           | 350×306          | frame as P; the app's reason textarea is the extra height |

Real backend (5180, `cf1a-real.mjs`, one login, in-app navigation, read only): no lake and no plan on the demo farm; the
salary start ask (D) measured 440×187.4, «Geri» 62.1×44 at 636.9,479.7, «Təsdiq edirəm» 133×44: identical to the prototype;
cancelled, no write request (`cf1a-real-1280.txt`; the 422 of `/v1/auth/refresh` before the login and of
`/v1/balances/summary` are not from this slice).

Rows: B1f-B8f, C1f-C7f, D1-D11, E1-E6, F1-F4 built. Left as found (not frame rows): the Ziyan «stock moved» warning of a
material row (P:6806-6807, it makes five children and 880) has no app counterpart; the plan end / log cancel field label
is 12.5 in the app (`Field`) and 12 in the prototype; the shipment reopen textarea is 56 high in the app, 60 in the
prototype. Escape / outside click (B1, B2, B9) and focus return (B7) are CF1b (untouched: the app still closes LOT, SHIP,
SAL, ZIYAN on Escape and keeps LAKE, IRDEL, IREND, IRCX open, as before).

## Build evidence (CF1b, 2026-12-05: variant G, Q710, focus return)

Code: `ConfirmDialog` without a `frame` is `doneAsk` 400 (P:4109; its `width` prop is gone, the only caller that set it,
the lake restore C9, drops its 420); `grows` on C14 / C16 (registry deletes, 880 from 960 as before) and on C15 / C22 (a
field inside, owner Q709 a). Q710 a: `dismissible={false}` only on a confirm with a typed reason (C6, C7, C10 always; C8
on the archive `usage !== null`; C4 / C5 on the reopen); removed from C11, C14, C16. Focus return (B7): Radix returns focus
only to a `Dialog.Trigger` (`node_modules/@radix-ui/react-dialog/dist/index.mjs:174-177`: `event.preventDefault();
context.triggerRef.current?.focus()`), and no modal here has one, so focus fell to the body. `Modal` keeps the element
focused when it opened; with the new `returnFocus` (set by `ConfirmDialog`, so all 24 confirms) it focuses it on close (a
caller's own `onCloseAutoFocus` still wins). A confirm that replaced another modal (the party / catalog detail's «Sil»
opens the delete in its place, opener gone) falls back to the opener of the last modal that had one (the row's name
button). Not on every `Modal`: the first full vitest with focus return on all modals failed 8 quick-add tests (a «tam
forma» form opened from a search field refocused that field on close and reopened its list over the picked value;
first full run, 9 failed in 6 files: auFixReaders X-4, Rc5 I-55 x2, Rc6 I-43 x2, Rc7 D-6, Rs2b WF-25 x2, plus Rc2 I-18
below; that log was overwritten by the second, green run), so it stays a confirm behaviour.

Tests: `src/test/cf1ConfirmFrame.test.tsx` +7 (G 400, `grows`, caller pins for G widths and Q710, Escape plain vs reason,
Enter on open, focus return); old pins changed to Q710 a: `registryGateRp.test.tsx` G-7 (now closes, focus back to the
row), `registryCatalogRc1Dialogs.test.tsx` I-31, `irrigationIr2.test.tsx` C-17, `irrigationIr3.test.tsx` D-18. Red before
the code: `scripts/parity/cf/out/cf1b-red.txt` (9 failed: G1..G4, grows, G callers, Q710 pins, B7, G-7, C-17, D-18, I-31).
A fifth old pin, `registryCatalogRc2Dialogs.test.tsx` I-18 («Escape keeps it»), was found by the first full vitest and
dropped (Q710 a is pinned in `cf1ConfirmFrame.test.tsx`).
Green before the code by design: the Escape plain-vs-reason test and B6 Enter (today's behaviour, pinned). The fallback
for a replaced modal was added after the first green run failed G-7 with focus on the body (`cf1b-green.txt` history);
the final G-7 form (focus on the row) was not seen red on its own. Green: `cf1b-green.txt` 7 files, 90 tests;
`cf1b-green-2.txt` (after narrowing to confirms) 13 files, 159 tests; full vitest `cf1b-full-vitest.txt` (second run).
Live re-check after the narrowing: `cf1b-party-focus-1280.txt` (PARTY keyboard → the row), `cf1b-app-1280-deact-2.txt`,
`cf1b-app-1280-lake-2.txt` (focus to the opener, as before).

Live (mock 5173, sahib@; `cf1a-app.mjs` re-run → `cf1b-app-1280.txt` / `cf1b-app-390.txt`; G callers
`cf1b-app-g.mjs` → `cf1b-app-g-1280.txt` / `-390.txt`; `cf1b-party-focus.mjs` → `cf1b-party-focus-1280.txt`):

| caller                                               | 1280              | 390       | Escape / outside click      | focus after close                                                                                                  |
| ---------------------------------------------------- | ----------------- | --------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| LOT close (C5)                                       | 440×279           | 350×279   | closes                      | «Yekunlaşdır» (opener)                                                                                             |
| LOTRE reopen (C5)                                    | 880×287.2         | 350×323   | stays / stays               | cancel → «Yenidən aç (səbəblə)»                                                                                    |
| SHIP close (C4)                                      | 440×242           | 350×242   | closes                      | «Göndərməni sonlandır»                                                                                             |
| SHIPRE reopen (C4)                                   | 880×273           | 350×293   | stays / stays               | cancel → «Yenidən aç»                                                                                              |
| SAL (C20)                                            | 440×167.3         | 350×187.4 | closes                      | «Təsdiqlə…»                                                                                                        |
| LAKE delete (C8)                                     | 420×222.4         | 350×202.4 | closes (was: stays)         | «Sil / Arxiv»; the edit card stays                                                                                 |
| IRDEL (C11)                                          | 440×192.5         | 350×227.3 | closes (was: stays)         | «Sil»                                                                                                              |
| IREND (C10) / IRCX (C7)                              | 440×260 / 440×246 | 350×260   | stays / stays               | cancel → «Sonlandır» / «Ləğv»                                                                                      |
| ZIYAN (C6)                                           | 380×326           | 350×306   | stays / stays (was: closes) | cancel → the row's «— sil»                                                                                         |
| DEACT (C13, G)                                       | 400×241.8         | 350×221.8 | closes                      | the switch «Alma — aktivlik»                                                                                       |
| PARTY (C16)                                          | 880×303.3         | -         | closes (was: stays)         | keyboard-opened detail: the row «Aaf Meyvə MMC»; detail opened by a click on a bare cell: body (nothing had focus) |
| G: C1, C2, C3, C9, C12, C17, C18, C19, C21, C23, C24 | 400 wide          | 350       | closes                      | the opener each time                                                                                               |
| G: C15 copy roles, C22 leave                         | 880 (grows)       | 350       | closes                      | the opener                                                                                                         |

Real backend (5180, `cf1b-real.mjs`, one login, in-app navigation, nothing confirmed, no write request;
`cf1b-real-1280.txt`): DEACT 400×241.8, closes on Escape, focus to the switch; SAL 440×187.4, closes, focus to
«Təsdiqlə…»; PARTY 880×230.5, closes; focus body because the script opened the detail by a row click (as above). The
404s of `/v1/parties/{id}/summary` and `/delete-impact` and the 422s of `/v1/auth/refresh`, `/v1/balances/summary` are
not from this slice (reads the real backend lacks; the delete stays blocked there as before).

Rows: G1-G4, B1, B2, B9 built (Q709 a / Q710 a), B7 built; F5 n-a (Q605 a). The ZIYAN card at 1280 measured 380×326
(CF1a 380×334.3; the frame is unchanged by CF1b). Correction (CF1F, gate G-2): «the injected row's text» was wrong, both
runs injected the same row. The 334.3 of `cf1a-app-1280.txt` (00:19) is an uncommitted intermediate state of CF1a,
measured before `cf1a-red-2.txt` (00:22, the line-height pair) and `cf1a-app-1280-ziyan.txt` (00:23, already 380×326);
the 8.4 px sat in the 2-row reason textarea, at the page's 1.5 line height then (62.5 high) and at `leading-[normal]` of
the ziyan frame text in the commit `068e5722` (54 high). Nothing to change in the code. `cf1b-party-focus.mjs` «cell click» step and
its Ziyan material-row count were inconclusive (the cell locator timed out; the Ziyan tab listed no Material row on the
mock): F5 rests on the code lines and Q605 a, not on a live app count.

«Not verified» above, now opened live: Ziyan delete (CF1-F1: 4 children on a non-material row, so 380, not 880), the lot
and shipment reopen (five children: 880 from 960 px, built as `grows`), the log cancel (D11). Still markup only: the plan
end in the prototype (the owner data has no active plan); the app's plan end follows the same measured D frame.
