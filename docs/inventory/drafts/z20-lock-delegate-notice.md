# Inventory: finance - period-lock delegate moves forward, the Sahib's notice (slice Z-20, owner Z-20 b)

Status: built 2026-11-20 as BW8d2 (`docs/inventory/drafts/bw8d-farm-settings-users.md` «BW8d2 built»; owner Q501 .. Q504
all a)
Scope: slice Z-20. The period-lock delegate moves the lock date FORWARD only through
`PUT /v1/farm-settings/lock-date/forward` (no reason, never null, refused 403 rule `R-52-forward` when earlier than the
farm's lock); the Sahib reads `lockNotice` on the farm settings and clears it with `PUT /v1/farm-settings/lock-notice`
(«Gördüm»). The delegate grant itself is `PUT /v1/users/{id}/period-lock-delegate {enabled}` (the app calls
`/lock-manager {allowed}` today: cmp-core row 13, Q-Z20-1 says whether the rename is in this slice).
Not here: the pre-save open-items dry run (no backend route, stays AN-107 / contractDrift `route`), the Xəbərdarlıqlar
alert `period_lock_changed` (the Alerts screen is not built: Q-Z20-2), the 423 `LOCKED` guard on every money write
(built), the Sahib's own set / move / clear (built, F9).

## Source decisions

| #    | decision                                                                                                                                                                                                                                                                                                                                                 | source                                                                                                                                                                                                    |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | Z-20 b: the Sahib delegates the lock to a person; the delegate only moves it forward; the Sahib is told                                                                                                                                                                                                                                                  | `sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:312`; `SUALLAR-2026-11-04.md:229-236` «b»; confirmed again `docs/questions/backend-w9.md:427` (Q452, «Müzakirə 2026-11-19»)                       |
| D-2  | Backend is right on the paths (settled): delegate calls `/lock-date/forward`; the owner sees `lockNotice` and «Gördüm»                                                                                                                                                                                                                                   | `docs/backend/w9/recheck-2026-11-19.md:69` (core#14), `:110-111` (finance#28, #29); `docs/backend/w9/cmp-core.md:25-27` rows 13-15; `docs/backend/w9/cmp-finance.md:75-77` rows 28-30                     |
| D-3  | Forward body `{farmId, updatedAt, lockDate, alsoFarms?}`: no `reason` (the contract guard refuses the key, 422), `lockDate` never null; answer `{farms[FarmSettingsResponseDTO + openItems]}` like the owner's PUT                                                                                                                                       | `api/openapi.json` `ForwardLockDateRequestDTO`, `LockDateResponseDTO`; `src/mocks/contract.gen.ts:192-199` (body keys `farmId updatedAt lockDate alsoFarms`)                                              |
| D-4  | Forward refusals: no grant / deactivated → 403 `FORBIDDEN_SCOPE` without a rule; a farm outside the scope → 403; `lockDate` ≥ the farm's today → 422 `R-52-date`; earlier than a farm's lock → 403 `R-52-forward`, no farm changes (one bad farm refuses all, P:16118 `some`); same date → 200, nothing written; a changed farm with a stale token → 409 | spec `sources/uploads/agri/texniki-hesabat/03-modullar/3.16-cross-cutting.md:181-183`, `:260-265`; BE `src/modules/settings/services/farm-settings.service.ts:260-300` (clone `zami`, HEAD `82533ed`)     |
| D-5  | The owner may call `/forward` too: it runs the owner's path with no notice                                                                                                                                                                                                                                                                               | BE `farm-settings.service.ts:261-263`; openapi description of `FarmSettingsController_forwardLockDate`                                                                                                    |
| D-6  | `lockNotice {byUserId, byName, at, oldDate                                                                                                                                                                                                                                                                                                               | null, newDate}`on every settings answer, to the OWNER only (null to every other role, fail-closed); one per farm; a newer forward move replaces it but keeps the first unseen`oldDate` (A → C, not B → C) | openapi `LockNoticeDTO`, `FarmSettingsResponseDTO.lockNotice`; BE `farm-settings.service.ts:312`, `:497-507`; spec 3.16 `:184`, R52-D24 / D25 `:302-303` |
| D-7  | «Gördüm» `PUT /lock-notice {farmId, at}`: owner only; clears only while `at` is still the notice read; a newer move or an already-seen notice → 409 `STALE_UPDATE` and the notice stays; `updatedAt` of the settings does not change; answer `FarmSettingsResponseDTO`                                                                                   | openapi `SeeLockNoticeRequestDTO`; BE `farm-settings.service.ts:477-494`; spec 3.16 `:184`, `:247`                                                                                                        |
| D-8  | The Sahib's own later move does not clear the notice (the owner's PUT never touches `lock_notice_*`); same in the prototype (P:7887 skips the Sahib's own audit rows)                                                                                                                                                                                    | BE `setLockDate` (no `lockNotice*` write; grep `lockNotice` in `farm-settings.service.ts` hits only :312, :488-507); live N2                                                                              |
| D-9  | `openItems` fields are `integer                                                                                                                                                                                                                                                                                                                          | null` (null where the caller's role does not read them; a delegate gets nulls) and there are 4 (`unbookedSalaryMonths`)                                                                                   | openapi `OpenItemsDTO`; cmp-core row 15 (`docs/backend/w9/cmp-core.md:27`); BE `farm-settings.service.ts:330-335`                                        |
| D-10 | The grant: `PUT /v1/users/{id}/period-lock-delegate {enabled}` → `UserResponseDTO.periodLockDelegate`; `/auth/me` `periodLockDelegate` («the client shows that button»); 422 `R-52-delegate` on an owner, 422 `3.2.5-inactive` granting a deactivated person                                                                                             | openapi `SetPeriodLockDelegateRequestDTO`, `MeResponseDTO.periodLockDelegate`; spec 3.16 `:176-182`; cmp-core row 13                                                                                      |
| D-11 | Under «Bütün bağlar» nobody writes in the app's lock modal: each farm's lock is read, the writer is sent to one farm (owner Q479 a, OQ-2 c)                                                                                                                                                                                                              | `src/features/finance/components/PeriodLockDialog.tsx:43-57`, `:64-65`                                                                                                                                    |
| D-12 | Owner reason minimum on a pull back: backend 3 (`settings.constant.ts:54`), app 5 (`PeriodLockDialog.tsx:21`); recheck says «changed: backend right»                                                                                                                                                                                                     | `docs/backend/w9/recheck-2026-11-19.md:112` (finance#30); Q-Z20-4                                                                                                                                         |

## Prototype facts (live, owner data `agri-data-2026-11-03.json`)

Script `scripts/parity/s3-z20/z20-proto.mjs`, outputs `scripts/parity/s3-z20/out/z20-proto-1280.txt`, `z20-proto-390.txt`
(2026-11-20; prototype served from `sources/` on 8090, stopped by PID afterwards). Delegate = «Test Testov»
(`test@agroshefa.az`, Mühasib, scope Quba Bağı) with `userRegOff['lockmgr|Test Testov']`, Quba lock 30.09.2026.
Map: `wiki/prototype/Finance Period Lock Logic.md` (§3 rows «not allowed», «delegate note», «back blocked», «notice»;
§5 «Gördüm»; delegate switch). P:lines re-read in `sources/agri FMS.dc.html` today.

| id   | fact                                                                                                                                                                                                                                                                       | P:line                                         | live (line tag)                                       |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| P-1  | `canLock(n)`: Sahib, or a system user with `lockmgr                                                                                                                                                                                                                        | {name}`                                        | P:7886                                                | D1  |
| P-2  | Delegate note (grey `#475569` on `#f8fafc`): «Sizə həvalə edilib: kilidi yalnız irəli çəkə bilərsiniz (yeni dövrü bağlamaq). Dəyişiklik Sahibə bildirilir.»                                                                                                                | P:3429, P:16895 `lockDelegHas`                 | D1 (1280 card 880x408; 390 card 350x540, no overflow) |
| P-3  | Delegate has no «Kilidi götür (tarixi boşalt)» (`lockClearShow` = lock on and Sahib)                                                                                                                                                                                       | P:3425, P:16895                                | D1 buttons                                            |
| P-4  | Delegate earlier date (or a date emptied by hand) → red box «Seçilən tarix hazırkı kiliddən əvvəldir — bu, bağlı dövrü açmaq deməkdir. Bunu yalnız Sahib edə bilər.», «Saxla» grey; a click toasts «Bağlı dövrü açmaq (kilidi geri çəkmək) yalnız Sahibin səlahiyyətidir.» | P:3430, P:16118, P:16139                       | D2, D3                                                |
| P-5  | No reason field for a delegate (only `lockNeedReason` = back and Sahib)                                                                                                                                                                                                    | P:3431, P:16118                                | D6 inputs `["date=2026-10-31                          | "]` |
| P-6  | Same date → «Saxla» grey; a click closes the modal, nothing written                                                                                                                                                                                                        | P:16119, P:16139                               | D4                                                    |
| P-7  | A future date (2099-01-01) is allowed for the delegate in the prototype («Saxla» amber)                                                                                                                                                                                    | P:16120                                        | D5 (backend: 422 `R-52-date`)                         |
| P-8  | Forward save → toast «Dövr bağlandı (Quba Bağı): 31.10.2026 və əvvəli», modal closes, chip «Kilid: 31.10.2026»; audit `{who: Test Testov, rol: Mühasib, action: dövr bağlandı, diff: dövr kilidi · Quba Bağı: 30.09.2026 → 31.10.2026}`; a double click gives one toast    | P:16140-16142, P:7593 (`rol` stamp)            | D6                                                    |
| P-9  | A delegate with a one-farm scope has no «Bütün bağlar» in the switcher, yet the modal offers «Bütün bağlara eyni (7)» (every farm of the organisation)                                                                                                                     | P:8651 (`farmOptions` by scope), P:16128-16133 | D7, D1 buttons                                        |
| P-10 | The Sahib's modal shows «Test Testov dövr kilidini dəyişdi: dövr kilidi · Quba Bağı: 30.09.2026 → 31.10.2026 · 20.11.2026 05:23» + «Gördüm» (white, `#b45309`, 73x36 at 1280 and 390)                                                                                      | P:3432, P:16136-16137, P:7887                  | N1                                                    |
| P-11 | The Sahib's own later move keeps the notice                                                                                                                                                                                                                                | P:7887                                         | N2                                                    |
| P-12 | Sahib alert in Xəbərdarlıqlar (Maliyyə, amber): «Test Testov dövr kilidini dəyişdi» / «dövr kilidi · Quba Bağı: 30.09.2026 → 31.10.2026 · 20.11.2026 05:23 — Maliyyədəki kilid çipində «Gördüm»»; click opens Maliyyə + the lock modal                                     | P:14657                                        | N3                                                    |
| P-13 | «Gördüm» → toast «Bildiriş bağlandı», notice gone, modal stays open; audit «kilid bildirişi görüldü»; a double click gives one toast; gone after a reload                                                                                                                  | P:16138                                        | N4, N5                                                |
| P-14 | A Mühasib without the grant: «Dövr kilidini yalnız Sahib və ona həvalə edilən şəxs dəyişə bilər — sizin yalnız baxış hüququnuz var.», «Saxla» grey; the delegate never sees the notice                                                                                     | P:3428, P:16135                                | N6, N7                                                |
| P-15 | Kassa icazəsi box «Dövr kilidini idarə edir» + note «Yalnız irəli çəkə bilər … Hər dəyişiklik sizə xəbərdarlıq kimi gəlir.»; toggles at once both ways (no confirm), toasts «Rəşad Hüseynov — dövr kilidi həvaləsi verildi / alındı»                                       | P:4433-4437, P:9611-9613                       | K1 (1280 only)                                        |

Prototype vs backend gaps the app follows the backend on (no question, D-2): one notice per farm (prototype: one
org-wide line from the newest audit row); the notice text built from `byName / oldDate / newDate / at`; future dates
refused (P-7); the old date of an unseen chain kept (D-6).

## Code paths today (file:line)

- `src/features/farm-scope/api/farmSettings.ts:16-27` `farmSettingsSchema` has no `lockNotice`; `:64-68`
  `lockOpenItemsSchema` 3 non-null ints (a delegate's forward answer with nulls fails the parse: CONTRACT); `:84-90`
  `LockDateRequest` (has `reason`); `:221-231` `useSetLockDateMutation` → `PUT /farm-settings/lock-date` only; no forward
  or notice mutation; `:200-215` preview (AN-107, contractDrift `route`).
- `src/features/finance/components/PeriodLockDialog.tsx:60-65` delegate = `lockManager === true` from `useCurrentUser`;
  `:83-86` back / blocked / reason; `:135-176` save → `useSetLockDateMutation` for owner AND delegate; `:165-173` errors
  (R-52-date, else generic); `:263-271` clear for the owner only; `:279-292` notes: no delegate note (P-2) and no notice
  (P-10). `:21` `MIN_REASON = 5`.
- `src/features/finance/components/FinanceView.tsx:155` lock dates, `:266` chip opens, `:277` the dialog.
- `src/features/registry/components/UserKassaCell.tsx:12-66` `LockBox` (switch; off asks `ConfirmDialog`, owner rule
  «confirm destructive actions»); `src/features/registry/api/usersApi.ts:24` `lockManager`, `:86-90`
  `PUT /users/{id}/lock-manager {allowed}`; `src/features/auth/schemas.ts:33-37` `lockManager` on `/auth/me`.
- Mock: `src/mocks/handlers/farmSettings.ts:178-229` lock-date PUT lets a delegate move forward (`:182-185`) and answers
  a delegate pull back 403 rule `R-54` (`:210-214`); no `/lock-date/forward`, no `/lock-notice`; the settings answer has no
  `lockNotice`. `src/mocks/handlers/auth.ts:93-96` `/me` `lockManager`; `src/mocks/handlers/users.ts:268-280`
  `/lock-manager`; `src/mocks/users.ts:19`, `:35` `lockManager`.
- Contract: `src/mocks/contract.gen.ts:192-201` (`/lock-date/forward`, `/lock-notice`), `:639` (`period-lock-delegate`);
  `src/mocks/contractDrift.ts` entries `POST /v1/farm-settings/lock-date/preview` (route) and
  `PUT /v1/users/{id}/lock-manager` (route, slice BW8d; :632 and :666 in the working copy of 2026-11-20, which another session is editing). The ratchet test fails on a drift entry no longer needed
  (`contractDrift.ts:4`), so the slice that renames removes the `lock-manager` entry.
- Types already generated: `src/shared/api/openapi.gen.ts:879` (forward), `:899` (lock-notice), `:3182` (delegate),
  `:4145` (`MeResponseDTO.periodLockDelegate`), `:5320`, `:5387` (`lockNotice`).
- Tests today: `src/test/registryUsersRs3a.test.tsx:318-360` (delegate through `/lock-date`, 403 `R-54`; dialog without
  the not-owner note), `src/test/finance.test.tsx:248-308` (F9 readers, 409, no token).

## Behaviour table

Tests: planned file `src/test/financeLockDelegateZ20.test.tsx` (T-n); live script for the build
`scripts/parity/s3-z20/z20-app.mjs` (not written yet).

| #   | input / action                                                                              | expected result                                                                                                                                                                                                       | source                                                  | test                |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------- |
| 1   | Delegate (`periodLockDelegate: true`, Mühasib) opens the lock modal on Quba (lock 30.09)    | delegate note P-2 (grey box), no «Kilidi götür», no not-owner note; «Saxla» disabled until the date changes                                                                                                           | P:3429, P:3425; D1; `/auth/me` D-10                     | T-1                 |
| 2   | Delegate picks 31.10                                                                        | no reason field; «Saxla» enabled; open-items line shows only the non-null parts                                                                                                                                       | P:16118 (P-5); D-9                                      | T-2                 |
| 3   | Delegate saves 31.10 (one farm)                                                             | `PUT /v1/farm-settings/lock-date/forward` body exactly `{farmId, updatedAt, lockDate}` (no `reason`, no `alsoFarms`); toast «Dövr bağlandı (Quba Bağı): 31.10.2026 və əvvəli»; modal closes; chip «Kilid: 31.10.2026» | D-3; P:16140-16142; live D6                             | T-3                 |
| 4   | Delegate «Bütün bağlara eyni (N)» with every farm's lock ≤ the date                         | one PUT, `alsoFarms` each with its own token; toast scope «bütün bağlar (N)»                                                                                                                                          | D-3, D-4; P:16128-16133                                 | T-4                 |
| 5   | Delegate picks 31.08 (earlier), or empties the date                                         | red back-blocked box P-4, «Saxla» disabled, nothing sent (the app never sends null on `/forward`)                                                                                                                     | P:3430, P:16118; D-4                                    | T-5                 |
| 6   | The Sahib moved the lock to 15.11 after the delegate opened the modal; delegate saves 31.10 | 403 rule `R-52-forward` → toast with the back-blocked text (`finance.lockDialog.backBlocked`, not the generic error); settings re-read, the info line shows 15.11                                                     | BE `farm-settings.service.ts:294-299`; spec 3.16 `:261` | T-6                 |
| 7   | Delegate saves the same date as the lock                                                    | «Saxla» disabled (`isChanged` false), nothing sent                                                                                                                                                                    | P:16119 (P-6); D-4 same date 200                        | T-7                 |
| 8   | Delegate picks today or later (2099-01-01)                                                  | 422 `R-52-date` → toast «Kilid tarixi bu gündən əvvəl olmalıdır …» (existing key); the modal stays                                                                                                                    | D-4; prototype allows it (P-7, backend wins D-2)        | T-8                 |
| 9   | Double click «Saxla»                                                                        | one PUT (`useInFlight`), one toast                                                                                                                                                                                    | owner rule «request buttons busy»; D6 one toast         | T-9                 |
| 10  | The grant was taken away meanwhile (403 `FORBIDDEN_SCOPE`, no rule)                         | generic forbidden toast; `/auth/me` re-read so the modal turns read-only (not-owner note)                                                                                                                             | D-4; spec 3.16 `:181`                                   | T-10                |
| 11  | 409 `STALE_UPDATE` on `/forward`                                                            | toast + settings re-read, the picked date stays (as the owner's PUT, `farmSettings.ts:226-229`)                                                                                                                       | D-4                                                     | T-11                |
| 12  | Sahib opens the modal on Quba with `lockNotice` set                                         | amber line «{byName} dövr kilidini dəyişdi: dövr kilidi · Quba Bağı: {oldDate or —} → {newDate} · {at as dd.mm.yyyy HH:mm}» + «Gördüm» (white, amber text, min-height 36)                                             | P:3432, P:16136-16137 (P-10); D-6                       | T-12                |
| 13  | Sahib moves / pulls back the lock himself while a notice is unseen                          | the notice stays (the owner's PUT does not clear it)                                                                                                                                                                  | D-8; P:7887 (P-11)                                      | T-13                |
| 14  | Sahib clicks «Gördüm»                                                                       | `PUT /v1/farm-settings/lock-notice {farmId, at}`; toast «Bildiriş bağlandı»; the line goes; the modal stays open; settings re-read                                                                                    | D-7; P:16138 (P-13)                                     | T-14                |
| 15  | Double click «Gördüm»                                                                       | one PUT (the button busy from the click to the answer); no 409 toast                                                                                                                                                  | owner rule «request buttons busy»; N4 one toast         | T-15                |
| 16  | «Gördüm» answers 409 (a newer forward move since)                                           | settings re-read; the newer notice shows (new `at`, kept `oldDate`); no success toast                                                                                                                                 | D-7; BE `farm-settings.service.ts:482-484`              | T-16                |
| 17  | Reload after «Gördüm»                                                                       | no notice (server cleared it)                                                                                                                                                                                         | D-7; P-13 (N5)                                          | e2e / live          |
| 18  | Delegate, Mühasib without the grant, Baxış open the modal                                   | never a notice (`lockNotice` null for non-owners); non-delegate sees the not-owner note, «Saxla» disabled                                                                                                             | D-6; P:3428 (P-14)                                      | T-17                |
| 19  | «Bütün bağlar» (Sahib)                                                                      | read-only modal (Q479 a); farms' notices per Q-Z20-3                                                                                                                                                                  | D-11; Q-Z20-3                                           | T-18                |
| 20  | 390 px: delegate modal and the Sahib's notice                                               | card inside 390 (prototype 350 wide, no horizontal scroll); the notice text wraps, «Gördüm» stays ≥ 36 high                                                                                                           | live D1 / N1 at 390                                     | live                |
| 21  | Kassa icazəsi «Dövr kilidini idarə edir» on / off (Sahib)                                   | `PUT /v1/users/{id}/period-lock-delegate {enabled}`; off keeps the app's confirm (owner rule; prototype toggles at once, P-15); toasts «{name} — dövr kilidi həvaləsi verildi / alındı»                               | D-10; P:9612-9613                                       | T-19 (if Q-Z20-1 a) |

## Open questions

### Q-Z20-1 - The grant rename in this slice or in BW8d?

Fact: the app sends `PUT /v1/users/{id}/lock-manager {allowed}` and reads `lockManager` on `/auth/me` and the users row
(`usersApi.ts:86-90`, `auth/schemas.ts:37`); the backend has `PUT /v1/users/{id}/period-lock-delegate {enabled}` and
`periodLockDelegate` (cmp-core row 13, openapi). The drift entry `PUT /v1/users/{id}/lock-manager` in `contractDrift.ts` belongs to BW8d. Without the
flag the dialog cannot tell a delegate (row 1).

- a) Z-20 does the rename (flag, grant call, mock, the drift entry removed).
- b) BW8d does it first; Z-20 waits.

Default: a
Tövsiyəm: a - the flag and the forward call are one feature; splitting them leaves a slice that cannot be checked live.
Cavab:

### Q-Z20-2 - Where the Sahib sees the notice before the Alerts screen exists

Fact: the prototype shows it in the lock modal (P:3432) and as an amber Maliyyə alert in Xəbərdarlıqlar (P:14657, live
N3); the backend has the alert `period_lock_changed` (3.13-alerts.md:130). The app's Alerts screen is a route only
(`src/shared/config/routes.ts:31`), not built.

- a) Lock modal now; the alert comes with the Alerts slice (row of that inventory).
- b) Also mark the lock chip (not in the prototype).

Default: a
Tövsiyəm: a - prototype parity, no invented UI; the risk (the Sahib does not open the modal) closes with the Alerts slice.
Cavab:

### Q-Z20-3 - Several farms' notices and «Bütün bağlar»

Fact: the backend keeps one notice per farm (D-6); the prototype shows one org-wide line (P:7887). The app's modal reads
every farm's settings (`PeriodLockDialog.tsx:66`) and is read-only under «Bütün bağlar» (Q479 a). «Gördüm» is not a lock
write.

- a) On a farm: that farm's notice. Under «Bütün bağlar»: every farm's notice, each with its own «Gördüm».
- b) On a farm: every farm's notice. «Bütün bağlar»: the same list.
- c) Only on the farm, never under «Bütün bağlar».

Default: a
Tövsiyəm: a - one line per farm matches the backend; «Gördüm» under «Bütün bağlar» is an acknowledgement, not a write,
so Q479 a does not stop it.
Cavab:

### Q-Z20-4 - Owner pull-back reason minimum 5 → 3 in this slice?

Fact: app 5 (`PeriodLockDialog.tsx:21`, prototype P:16118 «≥ 5»), backend 3 (`settings.constant.ts:54`); recheck
finance#30 «changed: backend right» (`docs/backend/w9/recheck-2026-11-19.md:112`).

- a) Change to 3 here (same dialog, one test).
- b) Leave it for its own slice.

Default: a
Tövsiyəm: a - one constant in the dialog this slice already opens; the toast text «ən azı 5 simvol» changes with it.
Cavab:

## Not verified

- The app side live (no delegate in the seed; the grant is a mock write per page): the build's own script will run it.
- The prototype modal for a Baxış delegate (the canLock check is by name for any system user; not opened).
- The prototype's «Bütün bağlar» as a delegate with an unscoped user (Test Testov is scoped to Quba).
