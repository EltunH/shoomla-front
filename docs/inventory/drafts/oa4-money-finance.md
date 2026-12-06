# Inventory: «Pul məbləğlərini görür» and the Finance level (group OA, slice OA4)

Status: draft (built 2026-12-06, group OA; group gate `docs/inventory/gates/oa-group.md` Result: pass in round 1 (0 bug / 0 risk / 4 nit); G-1 / G-2 fixed in OAF `ca047770`, G-3 / G-4 kept, see the gate report)
Gate: docs/inventory/gates/oa-group.md
Scope: the owner's 2026-12-06 rule for Q611 (`MORNING_QUESTIONS.md:3770` «Cavab:», `scripts/parity/oa/BUILD-BRIEF.md`
«Q611» points 1-5): Finance «Baxır» / «Tam» ⇒ no money switch and the money is on; money off ⇒ Finance «Görmür» and a
raise is refused with a toast; to switch money off Finance goes to «Görmür» first; stored Finance ≥ «Baxır» with money
off reads as money on; the backend enforces the same on save (BR).

## Sources

- Prototype: no separate switch, `canSeeMoney` = Finance ≥ view (P:7871; Q488 context `MORNING_QUESTIONS.md:2144`). The
  rule is close to it; Q488 a stays for Finance «Görmür» (money with Finance «Görmür», e.g. the Operator's driver pay).
- App before OA4: the editor `src/features/registry/components/RolePermissionsDialog.tsx:152-233` shows the money switch
  under Maliyyə at every level (`requiresFull: false`, `src/features/auth/permissions.ts:47`), a level pick writes at once
  (`:82-85`). The readers take the switch alone: `toggleOn` `permissions.ts:341-346` (money needs no module), used by
  `allowsToggle` (field work `field-work/permissions.ts:45`, materials `materials/permissions.ts:18`, exports, land,
  audit, dashboard, finance write-offs) and by the mock (`src/mocks/session.ts:1,238,323`, `handlers/alerts.ts:111`,
  `search.ts:150`, `tenure.ts:40`). One function, so one change covers every reader.
- Mock store `src/mocks/roles.ts:113-136` (seed), handlers `src/mocks/handlers/roles.ts:206-267` (level / toggle PUT).
  Seed check: Finance column of `DEFAULT_LEVELS` (`permissions.ts:25-34`, index 5) vs money in `DEFAULT_TOGGLES`
  (`:62-77`): Sahib F + on, Menecer F + on, Mühasib F + on, Aqronom N + off, Operator N + off, Baxış V + on; a created role
  N + off (`roles.ts:101-110`). The seed is already consistent; T8 pins it.
- Real backend (read only): money is the Finance read itself, no separate flag: `seesMoney(principal)` =
  `permissions[FINANCE].includes(READ)` (`Shoomla Backend/src/modules/auth/models/rbac/money-visibility.helper.ts:15-17`).
  Cells that carry money are gated by it (`grant-rules.ts:23-29`, `MoneyClass`); a body cell the gate cuts is 422
  `4.3-money` / `4.3-parent` (`users/services/role.service.ts:341-358`, `users.constant.ts:34-36`). So on today's backend
  Finance ≥ «Baxır» ⇔ money on holds by construction; the app's org rows show no money switch (`rolesApi.ts:108-125`:
  its subject is the Finance module cell) and the app reads money from the Finance read (`permissions.ts:194`). The
  separate switch (Q488 a, money with Finance «Görmür») is BR-10 / BR-10c; BR-159 adds the Q611 coupling to it.
- Other places a role's levels are edited: «Başqa bağdan köçür» copies whole rows (`roles.ts:174-189`, consistent rows
  in, consistent rows out); «Yeni rol» starts at «Görmür» + money off. No user-level level / toggle override exists
  (grep `modules` writes: only `handlers/roles.ts`); the person grant «Kassa icazəsi» is not a level.

## Rows

| id     | element                                                               | ending         | evidence               |
| ------ | --------------------------------------------------------------------- | -------------- | ---------------------- |
| OA4-1  | money switch hidden while Finance ≥ «Baxır» (system and created role) | built          | T1, T6; live B3, B4    |
| OA4-2  | Finance raise with money off: toast, nothing sent                     | built          | T2, T6; live B5        |
| OA4-3  | money on, then Finance raise: sent, the switch goes away              | built          | T3; live B6            |
| OA4-4  | Finance down to «Görmür»: money stays on, the switch is back, on      | built          | T3; live B7            |
| OA4-5  | mock 422 `4.3-money-finance` on both writes; the toast text           | built          | T4                     |
| OA4-6  | stored Finance ≥ «Baxır» + money off reads as money on (readers)      | built          | T5 (+ RE5 updates)     |
| OA4-7  | mock seed consistent                                                  | built (pinned) | T8 (green before code) |
| OA4-8  | today's backend (org rows): no switch, money = Finance read           | built (as is)  | T7; live real          |
| OA4-9  | backend save rule for the per-farm switch                             | api-need       | AN-388, BR-159         |
| OA4-10 | «Bütün bağlar»: no matrix (owner Q481 a); readers every farm          | n-a            | RE1-17 unchanged       |
| OA4-11 | «Başqa bağdan köçür»: rows copied whole                               | n-a            | consistent in and out  |
| OA4-12 | user-level overrides                                                  | n-a            | none in the app        |
| OA4-13 | Q611 a «—» on the Finance tabs (FF-X-5)                               | n-a (dropped)  | owner rule point 4     |

## Behaviour table

| #   | input / action                                                                  | expected                                                                                                                                                          | source                           |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| B1  | Operator (Finance «Görmür», money off) modal                                    | money switch shown, off, enabled                                                                                                                                  | Q488 a, owner point 2            |
| B2  | Aqronom with money on, Finance «Görmür»                                         | switch shown, on; switching it off sends one write, 200                                                                                                           | Q488 a                           |
| B3  | Baxış (Finance «Baxır», money on) modal                                         | no money switch; «Dövrü bağlaya bilər» / «Silə bilər» still under Maliyyə                                                                                         | owner point 1                    |
| B4  | Mühasib / Menecer (Finance «Tam»)                                               | no money switch                                                                                                                                                   | owner point 1                    |
| B5  | Operator, money off: click Maliyyə «Baxır» (and «Tam»)                          | no request; error toast «Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür» düyməsini açın.»; segment stays «Görmür» | owner point 2                    |
| B6  | Operator: money on, then Maliyyə «Baxır»                                        | one level write, 200, «Yadda saxlanıldı»; the switch disappears                                                                                                   | owner points 1, 2                |
| B7  | from B6: Maliyyə «Görmür»                                                       | one write; the switch is back and on (money kept)                                                                                                                 | owner point 3                    |
| B8  | from B7: money off, then Maliyyə «Tam»                                          | off writes; «Tam» refused as B5                                                                                                                                   | owner points 2, 3                |
| B9  | API: `PUT …/toggles/SEE_MONEY {on:false}` with Finance «Baxır»                  | 422 rule `4.3-money-finance`, nothing stored                                                                                                                      | owner point 3, BR-159            |
| B10 | API: `PUT …/modules/finance {level:VIEW}` with money off                        | 422 rule `4.3-money-finance`; the editor shows the B5 text for it (`roleErrorText`)                                                                               | owner point 2, BR-159            |
| B11 | stored: Operator Finance «Baxır», money stored off (arranged in the mock store) | modal: no switch, «Tam» pick allowed; readers: field-work `driverWage` present, `/me` money on                                                                    | owner point 4                    |
| B12 | created role (all «Görmür», money off): Maliyyə «Baxır»                         | toast B5, nothing sent; after money on the raise passes                                                                                                           | owner point 2                    |
| B13 | Operator with money on, Finance «Görmür» (readers)                              | money read as today (Q488 a: driver pay)                                                                                                                          | Q488 a                           |
| B14 | today's backend org rows (`answersBackendMe`)                                   | no money switch at any level; a Finance pick always sends (money follows the Finance read)                                                                        | money-visibility.helper.ts:15-17 |
| B15 | busy: a level / switch write in flight                                          | every control disabled, spinner on the clicked one (unchanged); the refused pick shows no spinner                                                                 | owner rule 2026-11-09            |
| B16 | 1280 / 390: Maliyyə block of Baxış and Operator                                 | no horizontal overflow; the toast visible                                                                                                                         | live                             |

## Tests to write first

`src/test/oa4MoneyFinance.test.tsx`:

- T1 B3, B4: Baxış and Mühasib modals have no «Maliyyə: Pul məbləğlərini görür» switch; Operator has it (B1).
- T2 B5: Operator, click «Maliyyə: Baxır» and «Maliyyə: Tam»: the toast text, no level PUT, «Görmür» still pressed.
- T3 B6, B7: money on → «Baxır» (one PUT, switch gone) → «Görmür» (switch back, on).
- T4 B9, B10: the two mock refusals with rule `4.3-money-finance`; `roleErrorText` gives the B5 text.
- T5 B11: stored Finance VIEW + money off: `toggleOn` money true; field-work rows carry `driverWage`; modal has no switch.
- T6 B12: a created role: toast, nothing sent; money on, then the raise passes.
- T7 B14: org rows: no money switch, a Finance pick sends the cells.
- T8 OA4-7: every system role's default Finance above «Görmür» has money in its defaults (green before code: a pin).

Older tests that encode the Q488-only behaviour (Finance raised with money off, money off at Finance ≥ «Baxır») are
updated to the rule in the same commit; each named in «Build evidence».

## Build evidence

- Code: one rule `seesMoneyWith` (`src/features/auth/permissions.ts`), read by `toggleOn` (every app and mock money
  reader), by the editor (`rolesApi.ts` `showsSwitch`, `financeNeedsMoney`; `RolePermissionsDialog.tsx` hides the switch,
  refuses the raise with the `registry.roles.errors.moneyOff` toast, `roleErrorText` maps 422 `4.3-money-finance` to the
  same text) and by the mock (`src/mocks/roles.ts` `rowSeesMoney`; `handlers/roles.ts` both 422s, Finance down keeps
  money and journals the switch «verildi» where a stored «off» turns on). az + en text, `npm run i18n:check` ok (5458 keys).
- Tests: `src/test/oa4MoneyFinance.test.tsx` T1 .. T8. Red `scripts/parity/oa/out/oa4-red.txt`: T1 .. T6 failed for
  the rule's reasons (switch shown at «Baxır», no toast, 200 instead of 422, `toggleOn` false); T7 (org rows have no
  switch) and T8 (seed pin) green before the code, as pins. Green `oa4-green.txt` 8 / 8.
- Older tests changed to the rule (each encoded Finance raised with money off, or money off at Finance ≥ «Baxır»):
  `contractRE2` RE2-12 (Baxış: no money switch); `contractRE5` RE5-9 (money first), FF-X-2 Mühasib (Finance «Görmür»
  first); `lg4AuditDetailExport` T13 (money first); `lgfAuditFollowups` T11, T11b (Finance «Görmür» first; the finance
  row is then not read at all, so no amount reaches the reader; T11c unchanged and green); `bg1bFixR1` G-28, G-28 / G-29
  (money first; «İxrac» now offers «fin», not «audit»), G-58 (only «Anbar balansı» is reachable without money; «Ziyan
  jurnalı» needs Maliyyə); `au5GlobalSearch` B-15 (amounts with Maliyyə «Baxır»; the «—» row through a stubbed hit,
  no mock role reaches it); `fx3aRoleEditorContract` FX3a-27 (the new text). Runs `oa4-related.txt`, `oa4-related2.txt`.
- Live (`scripts/parity/oa/oa4-app.mjs`): mock 1280 / 390 (`oa4-app-mock-1280.txt`, `-390.txt`): Baxış, Mühasib,
  Menecer without the switch; Aqronom, Operator with it; B5 toast (role alert, 360×83 at 1280, 358×83 at 390, in view),
  no write; B6 one switch write + one level write, switch gone; B7 «Görmür» write, switch back on; B8 off, «Tam» refused
  with the toast; overflow 0 / 0 at both widths. Real backend 1280 (`oa4-app-real-1280.txt`, one login, read only, no
  write): no money switch for any role (org rows), Finance levels Baxış «Baxır», Mühasib «Tam», Menecer «Baxır»,
  Aqronom / Operator «Görmür»; two 422 console lines of other reads, not investigated. Real 390 not run (a second login).
- Full vitest once (`oa4-full-vitest.txt`): 336 files, 5086 tests passed. Typecheck, lint ok (`oa4-typecheck.txt`,
  `oa4-lint.txt`).
- Bundle: app 805.9 KB, mock 344.7 KB gzip; limits raised in `chore(budget)` 758be1b6 (806.0 / 344.8).
- Commits: 758be1b6 (budget), 0b38ff60 (code and tests), then this docs commit.
- AN-388 (`scripts/parity/oa/oa4-append-an.mjs`), BR-159.
