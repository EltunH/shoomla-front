# BW4 - Manager defaults: no farm settings write, no salary amount change (Q340 b, W8-26) - inventory and behaviour table

Status: draft (2026-11-19, written while BW2b was being built; not built, no tests yet). Group BW has no gate
(`task_plan.md:781`); the builder's own live run stays.

Line numbers in `src/` were read on 2026-11-19 from the working tree while another agent was editing `src/`: grep again
before editing.

## Source decisions

- Settings: owner design answer ⑧ (`sources/wiki/Decisions.md:22`, 2026-10-18): «Tənzimləmələr, Rollar və bütün Reyestr —
  … default Sahib, Sahib verə bilər». Q448 (`docs/questions/backend-w9.md:149-165`) was answered with the role window
  image (`docs/questions/image.png`: per-role module levels Görmür / Baxır / Tam); Müzakirə (`backend-w9.md:425`):
  «Q448: tənzimləmələr Reyestr-in içindədir; Menecerin default-u prototipdəki kimi». Resolution of Q340 from these:
  **b** «default yalnız Sahib yazır, Sahib bağda Menecerə açır» (`docs/questions/OPEN-2026-11-19.md:1726`). Backend:
  PATCH owner only, Manager `RBAC_PENDING` (`docs/backend/w9/cmp-core.md:28` row 16).
- Salary: W8-26 (`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:359`): «işçinin maaş məbləğini default olaraq
  Menecer dəyişə bilməz (yalnız maaş rolları — Sahib, Mühasib) … ayrıca RBAC xanası … Maaş günü artıq maaş rollarınadır».
  Vault: `finance:salary-amounts` Sahib, Mühasib; Menecer none; creating a person with a salary is the Registry create
  cell, not this one (`sources/uploads/agri/texniki-hesabat/04-rollar-rbac.md:104`; `3.08-finance.md:211`;
  `3.10-registry.md:29`). Backend code facts (from the w9 comparison, backend code not re-read here): the Manager gets 403
  `3.10.5-pending-salary` on a changed `payday` or `salary`, on leaving monthly pay, on back-dated hire / leave / return
  days; a value sent back unchanged is dropped (`docs/backend/w9/cmp-registry.md:59` row 25); switching a driver to
  monthly pay is a SALARIES READ right, Manager 403 (W8-45, `3.10-registry.md:155`); driver day / hour rates stay with
  the Manager (W8-52, owner default a, `code-sessions/SESSION-STATE.md:77`).
- Recheck list: `docs/backend/w9/recheck-2026-11-19.md:78` (registry#25), `:150-153` (c) 5.
- Both are interim: the per-farm role editor (Q458 b, Müzakirə 1a: «maaşı dəyişə bilər» is one of the extra toggles,
  `backend-w9.md:417-419`; BR-10 `docs/backend/w9/BACKEND_REQUESTS.md:170-190`; AN-12) later replaces the hard-coded
  role lists below.
- «Bütün bağlar» view only: OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`).

## Prototype facts (read from `sources/agri FMS.dc.html`, not checked live in this draft)

- The prototype has no built-in Menecer role: `roleNamesAll` = Sahib, Operator (briqadir), Aqronom, Baxış + the
  user-made roles (P:7858); `_rolePermDefault` gives a role it does not name 0 = Görmür (P:7864-7869); a new role starts
  «default: heç nə görmür» (P:16592). So «Menecerin default-u prototipdəki kimi» has no literal prototype row to copy.
- Settings write = the role's Reyestr level «Tam» (`_canWriteReg`, P:9746); a «Baxır» role sees the settings controls as
  value text (P:10060-10061). Salary start month «yalnız Sahib, bir dəfə» (P:14661).
- Staff form: «Aylıq maaş (₼)» and «Ödəniş günləri» fields on a monthly person (P:16382), pay-mode select for a driver
  (P:16379), hire day (P:16383); no role condition on these lines.

## Code paths today (file:line, what changes)

Settings:

1. `src/features/registry/permissions.ts:20-23` `SETTINGS_WRITERS = ['OWNER', 'MANAGER']` → Owner only; comment
   «owner Q340 a» → Q340 b.
2. `src/features/registry/components/SettingsView.tsx:92-97` doc, `:103` `canWrite`, `:112` read-only banner
   `common.readOnlyRole` (az / en `:32`) - Manager now sees it (Q-BW4-1 for the wording).
3. `src/features/land/components/TermToggle.tsx:17-22`, `:59` reads `landPermissions(role).canWrite` (Owner, Manager,
   `src/features/land/permissions.ts:6`) for a settings PATCH → must read `canWriteSettings`; else the Manager gets 403.
4. `src/mocks/handlers/farmSettings.ts:105-111` PATCH allows MANAGER → Owner only (403 `FORBIDDEN_SCOPE`).
   `:136-141` salary start already Owner only (no change).
5. Comments naming «Q340 a»: `src/pages/RegistryPage.tsx:26`, `src/app/layout/SidebarNav.tsx:77`,
   `src/shared/config/routes.ts:66`, `src/features/registry/components/RegistrySectionSelect.tsx:26` - the tab stays for
   every Registry reader; only the reference changes.
6. `docs/API_NEEDS.md` AN-271 «Settings write for the Manager» - reword to «Manager write only when the Sahib opens it
   (per-farm cell, AN-12)». Not edited in this draft (builder).

Salary (W8-26):

7. `src/features/registry/permissions.ts:4-11`, `:25-31` staff segment = party rights (Owner, Accountant, Manager write)
   - add a salary flag (Owner, Accountant) for the form.
8. `src/features/registry/components/StaffFormDialog.tsx:130-131` state, `:148-154` `canSave`, `:156-167` `fields()`,
   `:321-334` driver pay-mode select, `:351-367` salary and payday fields, `:368-378` hire day, `:381-` leave day: the
   Manager's edit locks salary and payday, the monthly ↔ other switch (rows M-9 .. M-13).
9. `src/features/registry/components/StaffStatusCell.tsx:50`, `:87-88` leave day of the status switch (M-15).
10. `src/mocks/handlers/employees.ts:29` `WRITERS` incl. MANAGER, `:223-278` PATCH merges every field → Manager 403
    `3.10.5-pending-salary` (no `details`) on a changed `salary` / `payday`, on MONTHLY → DAILY / HOURLY, on DAILY /
    HOURLY → MONTHLY; an unchanged value passes. `:186-219` create unchanged (Manager may create with a salary).
11. Stays: `src/features/finance/permissions.ts:5-21` (Maaş dialog: finance writers Sahib, Mühasib; Manager pays wages
    only), `src/features/registry/components/SalaryStartRow.tsx:66` (Owner only), `RoleMatrixCard.tsx` (module levels
    only, no extra cells until the role editor).

Tests that flip (red after the change, then rewritten): `src/test/registrySettingsRs4a.test.tsx:108` «Menecer writes
(Q340 a)», `src/test/landTermToggleLf1.test.tsx:125` «Menecer writes too (Q340 a)».

## Behaviour table

| #    | input / action                                                                                | expected result                                                                                                                                                             | source                                                                           | test (planned name)                                    |
| ---- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------ |
| M-1  | menecer@, Reyestr › Tənzimləmələr, Quba Bağı                                                  | read-only callout (Q-BW4-1 text); every typed row as text («—» when empty), level names as text + «default» hint, pay period / day as the chosen label; no input, no button | Q340 b (`OPEN-2026-11-19.md:1726`); ⑧ `Decisions.md:22`; P:10060-10061 read mode | `registryManagerDefaultsBw4` M-1                       |
| M-2  | menecer@, same page, salary start row                                                         | text as for Mühasib: set → «{ay} {il}-dən · {who} · {when}», unset → «yazılmayıb — yalnız Sahib yazır»                                                                      | P:14661; `SalaryStartRow.tsx:51-66`                                              | M-2                                                    |
| M-3  | sahib@, same page: change «Norma altı» 70 → 75, Enter                                         | saved as today, toast; nothing else changes                                                                                                                                 | RS4a (unchanged)                                                                 | existing RS4a (re-run)                                 |
| M-4  | muhasib@ / baxis@, same page                                                                  | read as today (callout, texts)                                                                                                                                              | Q341 a (unchanged)                                                               | existing RS4a «Mühasib reads» (re-run)                 |
| M-5  | menecer@ in «Bütün bağlar»                                                                    | every row «Bağ seçin …» prompt, no write                                                                                                                                    | Q336 a; OQ-2 c                                                                   | M-5                                                    |
| M-6  | mock: `PATCH /v1/farm-settings` as Manager (stale tab, direct call)                           | 403 `FORBIDDEN_SCOPE`; the app shows the error toast, the row keeps the stored value                                                                                        | backend PATCH owner only (`cmp-core.md:28`)                                      | M-6                                                    |
| M-7  | menecer@, Bağlar & Torpaq › Quba Bağı, terminology row above the KPIs                         | the two level names as plain text (no switch buttons), as for a reader (Q393 a)                                                                                             | Q340 b; LF1 (`TermToggle.tsx:59`)                                                | `landTermToggleLf1` «Menecer reads» (was «writes too») |
| M-8  | sahib@, same toggle                                                                           | switches as today (one PATCH, busy state)                                                                                                                                   | LF1 (unchanged)                                                                  | existing LF1 (re-run)                                  |
| M-9  | menecer@, Reyestr › İşçilər › Elşən Quliyev (monthly) → edit                                  | «Aylıq maaş» and «Ödəniş günləri» show the stored values, not editable, with the hint of Q-BW4-2; name, surname, gender, position, hire day editable                        | W8-26 OQ2:359; `cmp-registry.md:59`; fields P:16382                              | M-9                                                    |
| M-10 | menecer@, M-9 form: change the position only, save                                            | 200, toast «{name} yeniləndi»; the body sends salary and payday unchanged (or leaves them out), the backend drops them                                                      | `cmp-registry.md:59` («a value sent back unchanged is dropped»)                  | M-10                                                   |
| M-11 | menecer@, a driver on «Aylıq maaş» → edit                                                     | pay-mode select locked on «Aylıq maaş» (leaving monthly is refused); salary / payday as M-9                                                                                 | W8-26 `3.10-registry.md:155` («MONTHLY-dən çıxış … Menecer 403»)                 | M-11                                                   |
| M-12 | menecer@, Kamran Əliyev (driver, DAILY) → edit                                                | select offers «Günəmuzd» and «Saatlıq» only (no «Aylıq maaş»); day / hour rate editable; save 200                                                                           | W8-45 (`3.10-registry.md:155`); W8-52 default a (`SESSION-STATE.md:77`)          | M-12                                                   |
| M-13 | menecer@, «+ Yeni işçi» monthly: Ad «Test», salary 800, payday 5                              | created as today (Registry create), the list shows 800 ₼                                                                                                                    | `04-rollar-rbac.md:104` («Yeni işçinin maaşı … Reyestrin Y xanasıdır»)           | M-13                                                   |
| M-14 | muhasib@ and sahib@, M-9 edit: salary 800 → 850, payday 5 → 1-8                               | both editable and saved, as today                                                                                                                                           | W8-26 (salary roles)                                                             | M-14                                                   |
| M-15 | menecer@, status switch off with a leave day before today / edit of a past hire day           | per Q-BW4-3 default: sent; the backend refusal 403 `3.10.5-pending-salary` shows under the date field (text from `errorMessageKey`, no client date rule)                    | `cmp-registry.md:59` (back-dated hire / leave / return days)                     | M-15                                                   |
| M-16 | mock: Manager `PATCH /v1/employees/:id` with a changed `salary`, then with a changed `payday` | 403 `FORBIDDEN_SCOPE` rule `3.10.5-pending-salary`, no `details`; the record unchanged                                                                                      | `3.08-finance.md:211`; `cmp-registry.md:59`                                      | M-16 (mock unit)                                       |
| M-17 | mock: Manager PATCH with the same salary as stored                                            | 200 (not a change)                                                                                                                                                          | `3.08-finance.md:211` («saxlanmış dəyəri geri göndərmək dəyişiklik deyil»)       | M-17                                                   |
| M-18 | menecer@, Maliyyə › Maaş                                                                      | no change: no «Hazırla / Təsdiqlə» (finance write Sahib, Mühasib)                                                                                                           | `finance/permissions.ts:5-10`                                                    | existing finance salary tests (re-run)                 |
| M-19 | menecer@, İşçilər list in «Bütün bağlar»                                                      | no change from BW4 (list and its write buttons as today; verify live)                                                                                                       | OQ-2 c                                                                           | live only                                              |
| M-20 | 390 px: M-1 and M-9                                                                           | callout wraps; locked fields keep their width; no sideways scroll                                                                                                           | mobile-first rule                                                                | live only                                              |

## Live check plan

- No prototype run for M-1 .. M-17: the prototype has no Menecer (P:7858, P:7864-7869); the reference states are the
  Mühasib read mode (P:10060-10061) for M-1 / M-2 and the staff form (P:16379-16383) for the field layout. If the read
  mode is compared live: `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources`, a role with Reyestr
  «Baxır», stop the server by its PID.
- App (`npx vite`) at 1280 and 390: menecer@shoomla.az (M-1, M-2, M-5, M-7, M-9 .. M-13, M-15, M-18, M-19),
  sahib@shoomla.az (M-3, M-8, M-14), muhasib@shoomla.az (M-4, M-14). M-5 / M-19 use menecer@ with the farm switcher on
  «Bütün bağlar» (menecer@ holds every farm, `src/mocks/fixtures.ts:105`). A driver on
  monthly pay (M-11) is not in the f1 seed (Elnur Məmmədov HOURLY, Kamran Əliyev DAILY): create one as sahib@ first.

## Open questions (filed in MORNING_QUESTIONS.md as Q464 .. Q472)

- **Q-BW4-1 - the read-only callout for the Manager in Tənzimləmələr.** `common.readOnlyRole` says «Bu modulda rolunuz
  yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» (az `:32`); the Manager
  writes the other Registry tabs, so «bu modulda» is wrong for him. Choices: a) a settings-only text «Tənzimləmələri
  Sahib yazır; Sahib bu bağda sizə aça bilər. Dəyişiklik lazımdırsa Sahibə müraciət edin.» (az / en) for every reader;
  b) keep the common text. Default: a.
- **Q-BW4-2 - how the Manager sees the locked salary and pay day.** No source names the state (the prototype has no
  Manager). Choices: a) disabled inputs with the stored value and one hint «Maaşı və ödəniş gününü Sahib və ya Mühasib
  dəyişir.»; b) plain text rows instead of inputs; c) hide both fields. Default: a (the form keeps its layout; c would
  hide a figure the Manager may read, he sees money).
- **Q-BW4-3 - back-dated hire / leave / return day for the Manager.** The backend refuses them (`cmp-registry.md:59`),
  the vault line that defines «back-dated» was not found in this pass (not verified). Choices: a) the app sends and shows
  the refusal as the field error, no date rule in the app (rules live in the backend); b) the date inputs take
  `min = today` for the Manager. Default: a.

## Conflicts found

- «Menecerin default-u prototipdəki kimi» (`backend-w9.md:425`) cannot be read literally: the prototype has no Menecer and
  gives any unnamed role «Görmür» everywhere (P:7864-7869, P:16592), which would contradict Q3 (Manager mirrors the
  Owner, `src/features/auth/permissions.ts:5-7`). The builder follows the resolution Q340 b in
  `OPEN-2026-11-19.md:1726` (settings) and W8-26 (salary), nothing more; the module levels stay Q3.
- The vault RBAC table still gives the Manager settings write: `04-rollar-rbac.md:147` (Reyestr › Tənzimləmələr: Menecer
  «D») vs ⑧ `Decisions.md:22` and Q340 b; the backend code follows ⑧ (owner only).
- `task_plan.md:772-773` calls it «Q340 b»; `src/` and the RS4a / LF1 drafts still say «Q340 a»
  (`docs/inventory/drafts/registry-settings-rs4a.md:302-308`, `docs/questions/leftovers-lf.md:88`, `:268`).
