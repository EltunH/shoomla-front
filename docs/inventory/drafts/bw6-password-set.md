# BW6 - Password-set page `/parol-teyin-et?token=` (invite and reset link target, Q457 a) - inventory and behaviour table

Status: built (BW6, 2026-11-20; defaults Q473 .. Q477 a; see «BW6 build» at the end). Group BW has no gate
(`task_plan.md:781`); the builder's own live run is `scripts/parity/s3-bw/bw6-app.mjs` (out: `bw6-app-1280.txt`,
`bw6-app-390.txt`). Draft text below kept as written on 2026-11-19.

Line numbers in `src/` were read on 2026-11-19 from the working tree while another agent was editing `src/`: grep again
before editing. The backend repo (`Zami`, branch `w9`, head `15faf63`) is not on this machine: every backend fact below
is copied from the w9 comparison reports, not re-read in the backend code.

## Backend facts re-read in the code (2026-11-20, clone of `w9` head `82533ed`; these win over the rows below)

- Link: `account-mail.service.ts:49` `${APP_PUBLIC_URL}/parol-teyin-et?token=${encodeURIComponent(token)}` (confirmed).
- `POST /v1/auth/reset-password` body `ResetPasswordRequestDTO {token, password}` (both required). Success is **200**
  `{data: {passwordSet: true}, meta}` (openapi `PasswordSetResponseDTO`), not 204: the mock answers 200 with that body.
- Refusals: 401 `UNAUTHORIZED` message «The link is invalid or has expired» for a missing, used, expired or wrongly
  signed token (`password-reset.service.ts:150-155`, `:230-231`); 422 `VALIDATION` «Password does not meet the policy»
  with `details: {requirements: [...]}` (`password.service.ts:45-68`), no `field` key. The policy is checked before the
  token, so a refused password does not spend the link. Requirement strings: `at least N characters`, `at most 72
bytes` (an «ə» is two bytes), `at least one letter`, `at least one digit`.
- Policy is env-configured (`auth.config.ts:52-54`); `.env.example:68-70` has min 8, letter false, digit false (= vault
  Dəq 3). P-15 therefore shows the 422 under «Yeni parol» by mapping `details.requirements` (72 bytes -> «Parol çox
  uzundur», letter / digit -> their own texts) instead of `ApiError.field`.
- Success revokes every live session of the user (openapi description, §3.1.4 №6): no sign-in after the save (Q-BW6-3 a).

## Source decisions

- Owner Q457 a (`docs/questions/backend-w9.md:326-338`): «Dəvət olunmuş istifadəçinin parol səhifəsi» is built «Q442-dəki
  ümumi hissə ilə birlikdə (giriş dəyişikliyi ilə eyni slice)». Fact quoted there: the backend sends the
  `/parol-teyin-et?token=` link in the invite and the reset mail (`account-mail.service.ts:49`); the frontend has no
  such page, so an invited person can never sign in. Q442 b (`backend-w9.md:43-56`): start now with the common part.
- Contract (BR-03, `docs/backend/w9/BACKEND_REQUESTS.md:62-71`; `docs/backend/w9/cmp-core.md:22` row 10): `POST
/v1/auth/reset-password {token, password}` sets the password for both an invite and a reset; the mail link is
  `${APP_PUBLIC_URL}/parol-teyin-et?token=` (`auth.controller.ts:92-104` per the report). BR-03 asks the backend to
  confirm it; «No backend change is expected». Listed as «not called yet» in `cmp-core.md:91`.
- Unknown body keys are refused 422 (`whitelist + forbidNonWhitelisted`, `cmp-core.md` row 5, `BE:src/app.module.ts:120-121`
  per the report): the body is exactly `{token, password}`, never a confirm field.
- Vault `sources/uploads/agri/texniki-hesabat/03-modullar/3.01-auth.md`:
  - `:46` endpoint «reset token + yeni parol», public (token ilə); `:42-47` six auth endpoints, none validates a token
    before the submit.
  - `:68` refusal: token exists + `used_at IS NULL` + `expires_at > now()`, «əks halda 401»; password policy checked.
  - `:57` policy: min 8 characters, no letter / digit rule, no leaked-password list (Dəq 3, 2026-09-24); bcrypt 72-byte
    limit «⏳» (Argon2id or refuse > 72 bytes, backend choice).
  - `:32` tokens: reset link 1 hour, invite link 72 hours; a new link or any successful use cancels every other link of
    the user (P7); «link vəziyyəti backend-də enum/const ilə ifadə olunur, istifadəçi mesajı frontend-dədir».
  - `:49` `reset-password` is IP-throttled, refusal `429 RATE_LIMITED`.
  - `:58` a successful reset revokes every refresh token of that user (no automatic sign-in is described anywhere).
  - `:59` `forgot-password` answers the same whether the e-mail exists or not.
- Vault `3.02-users.md:84` invite flow: passwordless account, «ilk girişdə parol təyini» (min 8, the letter / digit rule
  struck by Dəq 3); `:35` `password_hash` NULL = «dəvət gözləyir»; `:72` invite acceptance / password set lives in 3.01.
- Every UI string in az and en (repo `CLAUDE.md` non-negotiables); request buttons busy (owner 2026-11-09,
  `src/shared/lib/useInFlight.ts:3-8`).

## Prototype facts (read from `sources/agri FMS.dc.html` and `wiki/prototype/Auth Logic.md`, not checked live in this draft)

- The prototype has three auth screens only: login (P:107-132), «Parolu bərpa et» (P:134-145), «E-poçt göndərildi»
  (P:147-155); state `authMode` login / forgot / sent (P:16736), `sendReset` only switches to «sent» (P:16741). Vault
  `3.01-auth.md:87` says the same («3 auth ekranı»). There is no password-set screen, no token handling and no invite
  text in the prototype (grep of the file for «parol», «password», «dəvət», «invite», «token»: only the login field
  P:116-117 and the forgot link P:121). So every row below is `n-a` for prototype parity and takes its frame from the
  forgot screen: back link, 24px title, 14px muted text, 13px labels, block button (P:134-145), the centred result tile
  of the sent screen (P:147-155), the shared footer (P:157).
- New system users are created with Ad Soyad, E-poçt (giriş açarı), Rol, Bağ əhatəsi, Qeyd (P:16343); the prototype has
  no invite mail step (vault `3.02-users.md:122`: «prototipdə dəvət axını icra olunmayıb — demo login fake-dir»).

## Code paths today (file:line, what changes)

1. `src/shared/config/routes.ts:77-78` `login`, `forgotPassword` only → add `setPassword: '/parol-teyin-et'` (the path is
   fixed by the backend mail, not an app choice).
2. `src/app/router.tsx:58-71` public routes (`/login`, `/forgot-password`, outside `AppLayout`, with
   `RouteErrorBoundary`) → one more lazy route for `src/pages/SetPasswordPage.tsx` (new, as `ForgotPasswordPage.tsx:1-9`).
3. `src/features/auth/api/authApi.ts:28-29` `forgotPassword` pattern → `setPassword({token, password})`:
   `apiCommand('/auth/reset-password', { method: 'POST', body, skipAuth: true })`. `skipAuth` is load-bearing:
   `src/shared/api/apiClient.ts:119` runs the session refresh only for a 401 without `skipAuth`, so an expired link
   must not start a refresh or a sign-out.
4. `src/features/auth/schemas.ts:53-55` / `types.ts:16` → a `setPasswordFormSchema` (password, confirm; refine for the
   match); only `password` goes into the request.
5. `src/features/auth/components/ForgotPasswordFlow.tsx:34-128` is the template: `useInFlight` (`:47`, `:93`),
   `Callout tone="danger"` for a request error (`:105-109`), `Field` / `Input` (`:111-121`), `Button loading` (`:123`),
   the centred result tile (`:51-86`). New component `SetPasswordFlow.tsx` in the same folder, exported from
   `src/features/auth/index.ts`.
6. Error text: `src/shared/api/errorMessage.ts:4-16` maps `UNAUTHORIZED` to `common.errors.sessionExpired`, which is wrong
   here; the page maps a 401 to its own invalid-link state, like `LoginForm.tsx:22-28` (`loginErrorKey`). `RATE_LIMITED`
   → `common.errors.rateLimited`, `NETWORK` → `common.errors.network` stay as mapped.
7. Field errors: `src/shared/i18n/validation.ts:4-18` `VALIDATION_KEYS` gets `passwordTooShort` and `passwordMismatch`
   (or the keys live under `auth.setPassword`); `useFieldError` as in `LoginForm.tsx:32`. A backend 422 on `password`:
   `ApiError.field` reads `details.field` of an object (`src/shared/api/ApiError.ts:53-57`) while the backend sends an
   array for DTO failures (`cmp-core.md` row 6): until the BW8 common layer, the page shows a 422 as a field error
   only if the field can be read; else the callout (row P-15).
8. Mock `src/mocks/handlers/auth.ts:49` has `forgot-password` only → add `reset-password`: strict body `{token,
password}` (unknown key 422, as the backend), password shorter than 8 → 422 `VALIDATION` `details.field =
'password'`; unknown / expired / used token → 401 `UNAUTHORIZED`; success 204, sets `invitePending = false`
   (`src/mocks/users.ts:11-12`, `:55` Aysel), clears the user's other tokens and refresh cookie (3.01 `:32`, `:58`). The
   mock login checks one shared password (`auth.ts:23`, `MOCK_PASSWORD`): to sign in with the new password the mock
   needs a per-user password (builder's choice; without it P-10 is checked with `demo1234`). Seeded tokens for the
   live run and tests, e.g. `demo-invite-aysel` (valid, 72 h), `demo-reset-sahib` (valid, 1 h), `demo-expired`.
9. Stays: `LoginPage.tsx:28`, `:44` (a signed-in visitor of `/login` goes to the dashboard), `AuthLayout.tsx:13-50`
   (language toggle, brand bar on phones, footer), the Registry actions that send the mails
   (`src/features/registry/components/UserFormDialog.tsx:228` reset-password, `:235` resend-invite; mock
   `src/mocks/handlers/users.ts:257-266`).
10. i18n (az + en, `src/shared/i18n/locales/az.json:72-97` `auth` block, en same lines): `auth.setPassword.title`,
    `.text`, `.newPassword`, `.confirmPassword`, `.hint`, `.submit`, `.doneTitle`, `.doneText`, `.invalidTitle`,
    `.invalidText`, `.inviteHint`, `.requestLink`, `.rejected`; validation `passwordTooShort`, `passwordMismatch`. Reused:
    `auth.backToLogin`, `auth.submit` («Daxil ol»), `auth.footer`, `common.errors.*`. `npm run i18n:check` after.
11. Docs the builder updates (not edited here): `docs/API_NEEDS.md` new AN «reset-password refusal shape» (code and
    rule for an unknown / expired / used token, success status 204 or a body, the 422 shape for the policy and the
    72-byte choice); `wiki/modules/Auth and Shell.md:87`, `:308` («Reset-password page … not built»).

Tests that flip: none known (grep of `src/test` for `reset-password` and `parol-teyin`: no match).

## Behaviour table

| #    | input / action                                                                                   | expected result                                                                                                                                                                                | source                                                                           | test (planned name)      |
| ---- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------ |
| P-1  | signed out, open `/parol-teyin-et?token=demo-invite-aysel`                                       | `AuthLayout`; title, one neutral text (Q-BW6-1 default a), «Yeni parol» + «Parolu təkrarla» (Q-BW6-5), hint (Q-BW6-2), block button «Parolu təyin et», «Girişə qayıt» link; no request on open | Q457 a; `3.01-auth.md:42-47` (no token check endpoint); frame P:134-145          | `authSetPasswordBw6` P-1 |
| P-2  | open `/parol-teyin-et` with no `token`, or `?token=` empty                                       | no form; the invalid-link state (P-11 text) with «Yeni bərpa linki istə» → `/forgot-password` and «Girişə qayıt» → `/login`; no request                                                        | Q-BW6-4 default a                                                                | P-2                      |
| P-3  | P-1, click the button with both fields empty                                                     | «Bu sahə məcburidir» under both fields; no request                                                                                                                                             | form rule as `loginFormSchema` (`schemas.ts:47-51`)                              | P-3                      |
| P-4  | P-1, focus the first field, Tab, Tab, no typing                                                  | no error shown before a submit (resolver on submit, as login / forgot)                                                                                                                         | `LoginForm.tsx:35-39`, `ForgotPasswordFlow.tsx:41-44`                            | P-4                      |
| P-5  | password `abc1234` (7), confirm the same, submit                                                 | Q-BW6-2 default a: «Ən azı 8 simvol» under «Yeni parol»; no request                                                                                                                            | `3.01-auth.md:57` (min 8)                                                        | P-5                      |
| P-6  | password `bagbag2026`, confirm `bagbag2025`, submit                                              | «Parollar uyğun gəlmir» under «Parolu təkrarla»; no request                                                                                                                                    | frontend-only check (confirm is not sent)                                        | P-6                      |
| P-7  | password and confirm `bagbag2026`, click                                                         | one `POST /v1/auth/reset-password`, body exactly `{"token":"demo-invite-aysel","password":"bagbag2026"}` (no confirm key, no `Authorization`); the button disabled + spinner until the answer  | BR-03; `cmp-core.md` row 5 (unknown key 422); owner rule 2026-11-09              | P-7                      |
| P-8  | P-7 with a double click, then Enter twice fast                                                   | still one request (in-flight ref guard)                                                                                                                                                        | `useInFlight.ts:9-33`                                                            | P-8                      |
| P-9  | P-7 answered 204                                                                                 | Q-BW6-3 default a: result tile «Parol təyin edildi» + text + block button «Daxil ol» → `/login` (replace: Back does not return to the spent link); no session is started                       | `3.01-auth.md:58` (reset revokes sessions, no sign-in described); tile P:147-155 | P-9                      |
| P-10 | after P-9, sign in as `aysel@shoomla.az` with `bagbag2026` (mock per-user password, code path 8) | signed in, lands on her module; the Registry users list shows her as active, not «dəvət gözləyir»                                                                                              | `3.02-users.md:35`, `:102` (status derived from `password_hash`)                 | P-10 (mock flow)         |
| P-11 | the same link again after P-9 (used), submit valid passwords                                     | 401 → the form is replaced by the invalid-link state: «Link etibarsızdır və ya vaxtı keçib.» + invite hint + «Yeni bərpa linki istə» + «Girişə qayıt» (Q-BW6-4 default a)                      | `3.01-auth.md:68` (401), `:32` (single use)                                      | P-11                     |
| P-12 | `?token=demo-expired`, submit valid passwords                                                    | as P-11                                                                                                                                                                                        | `3.01-auth.md:32` (1 h reset, 72 h invite), `:68`                                | P-12                     |
| P-13 | `?token=abc` (unknown), submit                                                                   | as P-11                                                                                                                                                                                        | `3.01-auth.md:68`                                                                | P-13                     |
| P-14 | P-11 .. P-13                                                                                     | no `/v1/auth/refresh` and no `/v1/auth/logout` request; no redirect; an open session in another tab is untouched                                                                               | `apiClient.ts:119` (`skipAuth`)                                                  | P-14                     |
| P-15 | mock 422 `VALIDATION` on `password` (backend policy, e.g. the 72-byte rule)                      | «Parol qəbul edilmədi — başqa parol yazın.» under «Yeni parol» when the field is readable, else in the danger callout; typed values kept, button active again                                  | `3.01-auth.md:57` (72-byte ⏳), `:68`; `ApiError.ts:53-57`, `cmp-core.md` row 6  | P-15                     |
| P-16 | mock 429 `RATE_LIMITED`                                                                          | danger callout «Çox sayda cəhd — bir az sonra yenidən yoxlayın.»; values kept; a later submit is sent                                                                                          | `3.01-auth.md:49`; `errorMessage.ts:13`                                          | P-16                     |
| P-17 | network failure, then submit again                                                               | callout `common.errors.network`; values kept; the second submit is sent and can succeed                                                                                                        | `errorMessage.ts:5`                                                              | P-17                     |
| P-18 | mock 500                                                                                         | callout `common.errors.generic`; values kept                                                                                                                                                   | `errorMessage.ts:19-22`                                                          | P-18                     |
| P-19 | P-1, type in both fields, click «EN»                                                             | every text in English; the URL keeps the token; the typed values stay                                                                                                                          | `AuthLayout.tsx:39-41`                                                           | P-19                     |
| P-20 | signed in as sahib@, open `/parol-teyin-et?token=demo-invite-aysel`                              | the page shows (public route, no redirect, the current session is not used or changed); after success «Daxil ol» → `/login`, which sends a signed-in user to the dashboard as today            | `LoginPage.tsx:28`, `:44`                                                        | P-20                     |
| P-21 | both password inputs                                                                             | `type="password"`, `autoComplete="new-password"`; the token is sent exactly as read from the URL (no trim, no case change)                                                                     | browser password managers; BR-03                                                 | P-21                     |
| P-22 | mock unit: `reset-password` handler                                                              | strict body; < 8 → 422 field `password`; unknown / expired / used → 401; success 204 → `invitePending` false, other tokens of the user and the refresh cookie cleared; a second use → 401      | `3.01-auth.md:32`, `:57`, `:58`, `:68`                                           | P-22 (mock unit)         |
| P-23 | 390 px: P-1, P-5, P-9, P-11                                                                      | brand bar on top, fields and button full width, callout wraps, no sideways scroll; button ≥ 44px high                                                                                          | `AuthLayout.tsx:16-37`; mobile rule                                              | live only                |
| P-24 | `npm run i18n:check`                                                                             | az / en parity with the new keys                                                                                                                                                               | repo `CLAUDE.md`                                                                 | i18n check               |

## Live check plan

- No prototype run: the prototype has no password-set screen (prototype facts above); the reference for the frame is the
  forgot / sent screen (P:134-155), compared by eye at 1280 and 390 against the app's own `/forgot-password`.
- App (`npx vite`, never `npm run dev`) at 1280 and 390: P-1 .. P-21 with the seeded tokens of code path 8; P-10 with
  `aysel@shoomla.az` (Accountant, invite pending, `src/mocks/fixtures.ts:139-143`, `src/mocks/users.ts:55`); P-20 after
  signing in as `sahib@shoomla.az`. Network panel for P-7, P-8, P-14 (one request, body keys, no refresh). A saved script
  under `scripts/parity/` (new file; existing scripts are not edited).
- Against the real backend: not possible until BR-02 / BR-03 are answered (`BACKEND_REQUESTS.md:49-71`); the mock rows
  follow the vault and are re-checked when the backend confirms the contract.

## Open questions (filed in MORNING_QUESTIONS.md as Q473 .. Q479)

- **Q-BW6-1 - one page for the invite and the reset.** The link carries only `token`; the endpoint is the same
  (BR-03); no read tells the page which kind it is. Choices: a) one neutral page: title «Yeni parol təyin edin», text
  «Hesabınız üçün parol yazın. Sonra e-poçtunuz və bu parolla daxil olun.»; b) the backend tells the kind (a `kind`
  in the link or a token read endpoint) and an invite gets «Xoş gəldiniz» text (backend change, new AN). Default: a
  (no backend change; BR-03 says none is expected).
- **Q-BW6-2 - the minimum length in the form.** The backend decides (min 8, `3.01-auth.md:57`) and refuses with 422.
  Choices: a) the form shows the hint «Ən azı 8 simvol» and checks it before sending (a pure input check, as the
  reason length `MIN_REASON` in `PeriodLockDialog.tsx` and `VALIDATION_KEYS.reasonTooShort`); the backend stays the
  authority (P-15); b) hint only, the backend 422 is the only check; c) neither. Default: a.
- **Q-BW6-3 - after a successful save.** Choices: a) a result tile «Parol təyin edildi» with «Daxil ol» → `/login`, like
  the «E-poçt göndərildi» tile (P:147-155); b) straight to `/login` with a success toast; c) signed in at once (needs the
  backend to answer with a session; `3.01-auth.md:58` revokes sessions instead). Default: a [Subyektiv] (the user sees
  the result; the login screen cannot prefill the e-mail, the page does not know it).
- **Q-BW6-4 - text for a refused link.** The vault keeps the link state in the backend and the message in the
  frontend (`3.01-auth.md:32`), but the refusal is one 401 (`:68`); whether a reason comes with it is not verified.
  Choices: a) one text for every refusal: «Link etibarsızdır və ya vaxtı keçib. Parol bərpası üçün yeni link istəyin;
  dəvət linkidirsə, Sahibdən dəvəti yenidən göndərməsini xahiş edin.» + «Yeni bərpa linki istə» + «Girişə qayıt»;
  b) separate texts for expired / used / unknown (needs a backend rule per reason, new AN). Default: a. Note: whether
  `forgot-password` sends a link to an account whose invite is still pending is not verified (the mock admin action
  refuses it, `src/mocks/handlers/users.ts:257-260`), hence the Sahib line.
- **Q-BW6-5 - second field.** Choices: a) «Yeni parol» + «Parolu təkrarla» (typo guard, nothing shows the typed
  password); b) one field with a show / hide eye. Default: a [Subyektiv].

## Conflicts found

- Q457 a says «giriş dəyişikliyi ilə eyni slice» (the common part of Q442 b, i.e. the BR-02 cookie login), while
  `task_plan.md:773-774` lists BW6 as its own slice before BW8 (codegen + common layer). Building BW6 first is fine for
  the page and the mock; its API call is re-typed when BW8 generates the auth types. The builder records the order.
- `3.02-users.md:84` and SRS §02 still name «≥1 hərf + ≥1 rəqəm» in struck text; the live rule is min 8 only
  (`3.01-auth.md:57`, Dəq 3). The page follows `:57`.
- `errorMessageKey` maps every `UNAUTHORIZED` to «session expired» (`errorMessage.ts:15`): reused blindly it would tell a
  signed-out visitor that a session ended. The page needs its own 401 mapping (code path 6).
- A 422 on `password` can only reach the field after the BW8 error layer (`ApiError.ts:53-57` object vs backend array,
  `cmp-core.md` row 6); until then P-15 falls back to the callout.
- Backend facts (`account-mail.service.ts:49`, `auth.controller.ts:92-104`, the 401 and its body) come from the w9
  reports and the vault; the backend code was not read for this draft (not on this machine): not verified.

## BW6 build (2026-11-20)

- Tests: `src/test/authSetPasswordBw6.test.tsx`, 27 tests (P-1 .. P-21 and five P-22 mock units), 26 red before the code
  (the contract-guard key test passed already), all green after.
- Rows P-1 .. P-21: `built`; P-22: `built` (mock); P-23: live at 390 (brand bar 390x80 on top, column 350px, fields and
  button full width, button 44px on a touch phone, no sideways scroll); P-24: `npm run i18n:check` ok.
- Deviations from the rows above, all from the verified backend facts at the top or the repo's text style:
  - Success is 200 `{data: {passwordSet: true}, meta}` (P-9, P-22), not 204.
  - P-15: the 422 carries `details.requirements` and no `field`; each requirement gets its own text under «Yeni parol»
    («Ən azı N simvol olmalıdır.», «Parol çox uzundur.», «Ən azı bir hərf olmalıdır.», «Ən azı bir rəqəm
    olmalıdır.»), an unknown one or a DTO failure on `password` «Parol qəbul edilmədi — başqa parol yazın.»; any other
    422 goes to the callout. The mock refuses below 8 characters and above 72 bytes, before the token.
  - P-5 error text «Ən azı 8 simvol yazın» (as `nameTooShort` / `reasonTooShort`); the hint «Ən azı 8 simvol» gives way
    to the field's error in the same place, so the two never show together.
  - P-22: a refused password does not spend the link; the mock keeps a per-account password (`AccountMeta.password`,
    absent = `demo1234`), so P-10 signs in with the new one.
  - `BackToLogin` moved out of `ForgotPasswordFlow.tsx` into its own file (used by both pages).
- `docs/API_NEEDS.md`: no new AN; the backend code (w9 `82533ed`) already answers the status, the refusal and the 422
  shape that code path 11 asked about.
