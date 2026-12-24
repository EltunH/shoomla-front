---
type: domain
updated: 2026-12-24
tags: [domain, roles, rbac, permissions]
---
# Roles and Permissions

Who sees which module, who may write, and who sees money. Three sources disagree in places - the prototype default
matrix, the backend RBAC matrix, and the frontend code that has to pick one; every pick is listed with its reason and
open question. **The frontend permission code is UX only** (hide nav items and buttons); the backend enforces every
permission and answers 403. Related: [[Glossary]], [[Business Rules]], [[Product Map]], [[Auth and Shell]],
[[Open Questions]]. Back to [[index]].

Source keys: REPO = `C:\Users\user\Desktop\Shoomla Front\`; PW = `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\`;
BV = `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\`; BM = `BV\texniki-hesabat\03-modullar\`.

## 0. As measured on the finished backend (2026-12-24)

Source: repo `docs/backend/sync-2026-12/a1.md` (levels, toggles), `b4.md` (lakes), `c2.md` (deposit), `bs1-notes.md` part E. Wins over the lines below.

- Levels per module and toggles come from `/v1/auth/me` per orchard; roles can be edited and created (`/v1/custom-roles`). The
  copied matrix is only the default the role lists were written for.
- Money = the toggle `finance.SEE_MONEY` alone: by default on for Sahib, Menecer, Mühasib, Baxış, off for Aqronom and Operator.
- Paying wages: Sahib, Menecer, Mühasib by default; a created or changed role only at Finance «Tam».
- A level raised to «Baxır» gives no write. Seven catalogue deletes and the fuel purchase void are the Sahib's always.
- The Mühasib reads plantings in the backend only for the pickers of other forms; the menu level is «none» on both sides.
- The role run (`scripts/security/roles.mjs`: 193 writes, 6 roles and 2 created ones) found no write above a role's level.

## 1. Model: role = what, scope = which orchard

- **Role** decides which actions a user may perform. Six static roles (enum, no custom roles in backend v1; the owner
  wants an editable matrix later, #35 - "after MVP-1").
- **Scope** decides which orchards a user's data covers: «Bütün bağlar» (`all_farms`) or a list. Server-side second
  filter (403 `FORBIDDEN_SCOPE`). The top-bar orchard switcher (`activeFarmId`) is only a UX filter inside the scope.
- The backend reads the principal (role, active, scope) from the DB on every request, so a role change applies at the
  next request.
- Farm-scoped users lose «Bütün bağlar» and cannot create orchards (backend 403 `FORBIDDEN_SCOPE`).
- Unauthorised direct URL or API call → 403 + an audit refusal row.
- Long term the frontend should read effective permissions from the API instead of a copied matrix (AN-12).

Sources: BV `texniki-hesabat/04-rollar-rbac.md` §4.1, §4.4; BM `3.00-evrensel-qaydalar.md` §3.0.7;
BM `3.02-users.md` §3.2.4; REPO `src/features/auth/permissions.ts`; REPO `docs/design/LAND_SPEC.md` §1.4.

## 2. The six roles

| AZ | Enum | Demo login (mock) | Purpose | Money visibility (backend) | Landing after login |
|---|---|---|---|---|---|
| Sahib | `OWNER` | `sahib@shoomla.az` (Elçin Şəfa) | Full rights in every module; the only user manager (users, roles, scope, unlock, reset link). Last active Sahib cannot be demoted / deactivated (409 `LAST_OWNER`). | Full read + write | Dashboard |
| Mühasib | `ACCOUNTANT` | `muhasib@shoomla.az` (Leyla Məmmədova) | Finance full (incl. cash count and inter-orchard transfer); operational modules read + export; registry parties / finance categories / staff create-edit-delete. | Full read + write | first visible module |
| Menecer | `MANAGER` | `menecer@shoomla.az` (Tural Quliyev) | Operations full (land, plantings, field work, materials); finance read only, except the wage «verildi» choice and paying employee debts. | Read only (+ wage exception) | first visible module (frontend shows all, = Owner) |
| Aqronom | `AGRONOMIST` | `aqronom@shoomla.az` (Zaur Əliyev) | "Writes recommendations, does not see money" (owner 2026-07-07). Backend default D26 item 6: sees only Aqronomluq. | Hidden | Aqronomluq is not first in the list; frontend lands on Bağlar & Torpaq (first visible) |
| Operator (briqadir) | `OPERATOR` | `operator@shoomla.az` (Rəşad Hüseynov, scoped to orchard `f1`) | Field data entry: morning plan + evening complete; narrow nav (Sahə işləri + Anbar). | Hidden (server-side masking), except wage figures in field work | Sahə işləri |
| Baxış | `VIEWER` | `baxis@shoomla.az` (Nigar Həsənova) | Read + export everywhere except users & roles; no action buttons. | Sees money | Dashboard (first visible) |

- All demo passwords: `demo1234` (mock only). The session survives a reload via the mock httpOnly refresh cookie.
- Landing rule (frontend): Sahib → Dashboard; everyone else → first visible module in `MODULES` order
  (`landingModule`, prototype L16516).
- The prototype's own demo logins are `…@agroshefa.az`; not used by the frontend.

Sources: REPO `CLAUDE.md` (demo logins); REPO `src/mocks/fixtures.ts`; REPO `src/features/auth/permissions.ts`;
BV `texniki-hesabat/04-rollar-rbac.md` §4.2; BM `3.02-users.md` §3.2.3-3.2.4; REPO `docs/design/PATTERNS.md`
«Role-based visibility».

## 3. Module access matrix (frontend nav)

Frontend levels: **F** = full (write buttons shown), **V** = view only (write buttons hidden, banner
«Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.»),
**–** = hidden from nav; `RequireModule` redirects a direct URL to the user's landing module.

| Module (route) | Sahib | Menecer | Mühasib | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| İdarə paneli `/` | F | F | V | – | – | V |
| Bağlar & Torpaq `/orchards` | F | F | V | V | – | V |
| Əkmələr & Mövsümlər `/plantings` | F | F | – (Q19) | – | – | V |
| Sahə işləri `/field-work` | F | F | – (Q21) | – (Q21) | F | V |
| Materiallar & Anbar `/materials` | F | F | V | – | V (Q39) | V |
| Maliyyə `/finance` | F | F | F | – | – | V |
| Aqronomluq `/agronomy` | F | F | – | F | – | V |
| Suvarma & Göllər `/irrigation` | F | F | – | V | F | V |
| Texnika `/machinery` | F | F | V | – | – | V |
| Reyestr `/registry` | F | F | V | – | – | V |
| Xəbərdarlıqlar `/alerts` | F | F | V | V | – | V |
| Audit jurnalı `/audit` | F | F | V | – | – | V |

How the rows were chosen:
- **Sahib, Mühasib, Aqronom, Operator, Baxış**: prototype default matrix `_rolePermDefault` (P:7755-7760).
- **Menecer**: no built-in role in the prototype; mirrors the Sahib (owner answer Q3, 2026-10-27). Per-feature write
  rules still follow backend RBAC (section 5).
- **Baxış**: prototype default (view everywhere).
- **Deviation from the prototype**: Aqronom on Sahə işləri is hidden (prototype: view, QS-022) because the
  backend gives the Aqronom no field-work read (D26 item 6, a page would only show 403). Default of open question **Q21**.
- Operator on Materiallar & Anbar is view (prototype: full, but no create, Sayım or Transfer, P:16579, P:10146): the
  backend gives READ_ONLY; owner answer **Q39 a** (2026-10-29, applied in 16e).
- Mühasib on Əkmələr and Sahə işləri: hidden like the prototype although the backend allows read + export (Q19
  answered «keep hidden»; Q21 open).
- In the prototype Mühasib is not a built-in role (its defaults apply only to a custom role named «Mühasib»); the
  backend has it as a fixed role.
- Prototype extras: money visibility follows the Maliyyə permission (`canSeeMoney`); Operator cannot «create» on
  Materiallar; the header bell is hidden for Operator and Aqronom; toast «Bu modul rolunuza açıq deyil.» on redirect.

Sources: REPO `src/features/auth/permissions.ts` (MATRIX), `src/features/auth/components/RequireModule.tsx`,
`src/shared/config/routes.ts`; REPO `docs/design/PATTERNS.md` «Role-based visibility»; REPO `MORNING_QUESTIONS.md`
Q3, Q19, Q21; REPO `src/shared/i18n/locales/az.json` `common.readOnlyRole`.

## 4. Backend RBAC matrix (6 roles × 11 nav modules)

Legend: O read · Y create · D edit · L void · İ export · — no access. Göllər has no row of its own here (in the
backend it belongs to `land`, 3.03).

| Module | Sahib | Mühasib | Menecer | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| Dashboard | O İ | O İ | O İ | — | — | O İ |
| Bağlar & Torpaq | O Y D L İ | O İ | O Y D L İ | — (list of parcels only, owner §33) | — (list of parcels only, owner §16 Q4) | O İ |
| Əkmələr & Mövsümlər | O Y D L İ | O İ | O Y D L İ | — | — | O İ |
| Sahə işləri (journal + attendance) | O Y D L İ | O İ | O Y D L İ | — | O Y D (D = complete only) | O İ |
| Materiallar & Anbar | O Y D L İ | O İ | O Y D L İ | — | O (consumption only via complete) | O İ |
| Maliyyə (7 sub-tabs) | O Y D L İ | O Y D L İ | O | — | — | O İ |
| Aqronomluq | O Y D L İ | — | O + execution («İş qeydinə çevir», «Görülüb») | O Y (execution hidden) | — | O |
| Texnika | O Y D L İ | O | O Y D (no delete) | — | — | O |
| Reyestr (13 tabs) | O Y D L İ | O; parties, landowners, finance categories, staff: Y D + delete | O Y D | — | — (no screen; form lookups O without money fields) | O İ |
| Xəbərdarlıqlar | O | O | O | — | — | O |
| Audit jurnalı | O İ | O İ | O İ | — | — | O İ |

Notes from the backend:
- Users & roles (Reyestr tab «Sistem girişi & Rollar», `/v1/users`, `/v1/roles`): Sahib only, all 10 endpoints.
- Code cells without a source are `RBAC_PENDING` (fail-closed → 403).
- Three versions of the role matrix exist (SRS 5×12 approved, demo behaviour 6×11, demo registry display 5×7); the
  table above is the backend synthesis and still needs owner review into SRS v2.
- The product wiki page `modules/Aqronomluq.md` (07.07) lists a wider Aqronom nav (Aqronomluq, Sahə işləri, Bağlar,
  Əkmələr, Materiallar view) - superseded by D26 item 6 in the backend and by the prototype matrix in the frontend.

Sources: BV `texniki-hesabat/04-rollar-rbac.md` §4.3, §4.3.1; BM `3.02-users.md` §3.2.3; BM `3.00-evrensel-qaydalar.md`
§3.0.7 (D26 items 1-6); REPO `docs/design/LAND_SPEC.md` §1.4; PW `modules/Aqronomluq.md`.

## 5. Action rules per built module (frontend helpers)

Each feature has a `permissions.ts` that mirrors the backend for its write buttons.

**Registry - parties** (`features/registry/permissions.ts`):

| Action | Sahib | Menecer | Mühasib | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| Create / edit / active switch | yes | yes | yes | – | – | – |
| Delete | yes | no | yes | – | – | – |

The prototype's "Mühasib = view only" is superseded by backend RBAC (REGISTRY_SPEC G-17; Q8 answered: keep backend
RBAC).

**Bağlar & Torpaq** (`features/land/permissions.ts`): write (wizard, edit, archive, restore) = Sahib, Menecer.
Mühasib and Baxış read everything. Aqronom and Operator may only read the parcel list (detail, rows, history, farm
rollup answer 403), so the frontend disables detail and rollup for them. Restore of an archived kvartal: Sahib and
Menecer (Q15, backend RBAC; prototype said Sahib only). Creating an orchard: only users scoped to all orchards.

**Əkmələr & Mövsümlər** (`features/plantings/permissions.ts`): write plantings and losses = Sahib, Menecer.
Season close / reopen / date edit, sort window, maturity year = **Sahib only** (R-07a, Q13 a; Menecer gets 403).
Delete planting is on since the backend has its check (2026-12-24, [[Plantings and Seasons]]). Money columns (XƏRC, MAYA,
«qoyuluş») need finance read: maya endpoints are Sahib, Mühasib, Menecer, Baxış; Aqronom and Operator 403.

**Sahə işləri** (`features/field-work/permissions.ts`):

| Action | Sahib | Menecer | Mühasib | Aqronom | Operator | Baxış |
|---|---|---|---|---|---|---|
| Plan («Yeni əməliyyat») | yes | yes | – | – | yes | – |
| Complete («Tamamla»), any pending line of own orchard | yes | yes | – | – | yes (D26 item 5) | – |
| Cancel a pending line | yes | yes | – | – | no | – |
| Wage step (Verildi / Veriləcək, persons, capex), rate override | yes | yes | – | – | no → always «veriləcək» (R-21) | – |
| Sees rates and wage figures (`seesMoney`) | yes | yes | (yes) | no | no | yes |
| Pick «İşə görə» piece pay | yes | yes | – | – | no (Q24 answered: no; day workers only) | – |
| Monthly attendance report (3 cards) | yes | yes | yes | – | pending in backend | pending in backend |
| Daily attendance record: read | yes | yes | yes | – | yes | pending («tezliklə») |
| Daily attendance record: write | yes | yes | – | – | yes | – |
| Approve PENDING attendance day | yes only | – | – | – | – | – |

Backend nuance on field-work money: per owner decision §16 Q2 = b the Operator **does** see `wageTotal`, worker
`rate` and line `wageShare` in the journal and plan; material values and staff `salary` stay hidden, and the Operator
cannot change a rate (422 `3.6.4-rate`). The frontend `seesMoney` is stricter (false for Operator and Aqronom) and
hides rate inputs from the Operator. Source conflict: the product wiki (18.10) says "Operator tarifi dəyişir;
kateqoriyadan fərq auditdə" (the prototype lets the Operator change the rate, the difference is audited); the backend
refuses it. The frontend follows the backend.

Sources: REPO `src/features/registry/permissions.ts`, `src/features/land/permissions.ts`,
`src/features/plantings/permissions.ts`, `src/features/field-work/permissions.ts`; REPO `docs/design/PLANTINGS_SPEC.md`
§1.4, `docs/design/FIELD_WORK_SPEC.md` §1.3, `docs/design/REGISTRY_SPEC.md` §1; REPO `MORNING_QUESTIONS.md` Q8, Q15,
Q18, Q24; BV `CONVENTIONS.md` K-10 (money visibility notes); BV `texniki-hesabat/04-rollar-rbac.md` §4.5.1;
PW `Backend Handoff.md` §2 «18.10 əlavələri».

## 6. Money visibility

- Rule: a role sees money if it is Sahib or has Maliyyə read (`canSeeMoney` in the prototype). Operator does not by
  default; the Sahib could open it from the matrix (product rule 18.10). Aqronom sees Xəbərdarlıqlar with finance rows
  hidden (prototype 18.10).
- Backend masking is **server-side**: for roles without FINANCE READ (Operator; Aqronom has no access anyway) money
  keys are **absent** from responses, not `null` (stock, batches, unusable stock, purchases, counts). Frontend schemas
  must therefore treat money fields as optional where these roles read.
- Exceptions: field-work wage figures (above). Export: a role without finance permission cannot export finance /
  maya / audit files and gets no ₼ columns in other exports (R-63).
- Not yet decided (pending, registry #24): finance-origin alerts for Operator / Aqronom if their alerts access opens; Texnika purchase
  price / depreciation for roles without money.

Sources: PW `Backend Handoff.md` §2 «18.10 əlavələri», R-63; BV `CONVENTIONS.md` K-10 («Pul göstərən oxu
NavModule.FINANCE READ tələb edir»); BV `texniki-hesabat/04-rollar-rbac.md` §4.5.1.

## 7. Sahib-only and special-permission actions

| Action | Who | Rule |
|---|---|---|
| Users, roles, scope, unlock, reset link, resend invite | Sahib | 3.02 |
| Season close / reopen (reopen needs reason) | Sahib | R-07a |
| Period lock set / clear | Sahib; a delegate (`lock_managers`) may only move it forward; pull back = Sahib + reason ≥ 5 | R-52, R-54 |
| Cash permission per (person, orchard, direction) | Sahib assigns; Sahib always allowed; payer / receiver without it → 403 | R-53 (kassa) |
| Storage lot «Yekunlaşdır» / reopen | Sahib | R-42 |
| Shipment finalise / reopen with reason | Sahib | Göndərmə rules |
| Attendance day approval (PENDING → CONFIRMED) | Sahib | PF F-u |
| Lake delete / archive / restore | Sahib | Göllər v1 |
| Cash count | Sahib, Mühasib (role with Maliyyə full) | R-60 |
| Inter-orchard cash transfer | Sahib, Mühasib | 04 §4.3 LINT 2026-07-04 |
| Wage «verildi» / pay employee debts | Sahib, Mühasib, Menecer (Menecer only employee debts) | D26 item 4, #8 |
| Inter-warehouse transfer | not decided (pending) | R-34 |

Sources: BV `texniki-hesabat/04-rollar-rbac.md` §4.3 notes; PW `Backend Handoff.md` §2 R-07a, R-42, R-52, R-53, R-54,
R-60; PW `concepts/Shipments and Storage Lots.md`; PW `concepts/Water Management.md` «İcazələr»;
REPO `src/features/field-work/permissions.ts`.

## 8. Open points

| Id | Question | Frontend default now |
|---|---|---|
| Q21 | Field work for Aqronom (prototype view, backend none) and Mühasib (prototype none, backend read + export) | both hidden |
| Q23 | Operator needs parcel and variety lookups for the plan drawer; backend gives it no land / plantings read | mock lets Operator read the plantings list (`LIST_READERS`); asked backend AN-59 |
| AN-12 | Effective permissions from the API | copied matrix in `permissions.ts` files |
| pending | `RBAC_PENDING` cells: attendance report for Operator / Baxış, daily records for Baxış, inter-warehouse transfer | treated as no access |

Answered and built: Q3 (six roles, Menecer = Sahib nav), Q8 (Mühasib writes parties), Q15 (restore by Sahib +
Menecer), Q19 (plantings hidden for Mühasib), Q24 (no piece pay for Operator, day workers only). Full list in
[[Open Questions]].

Sources: REPO `MORNING_QUESTIONS.md` Q3, Q8, Q15, Q19, Q21, Q23, Q24; REPO `docs/API_NEEDS.md`; BV
`texniki-hesabat/04-rollar-rbac.md` §4.3 (attendance subjects table).
