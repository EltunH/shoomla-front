# Inventory: auth - forgot prefill and resend, sign-in refusals (group AU, slice AU4, audit AR-25, AR-26)

Status: draft
Scope: group AU, slice AU4. Audit AR-25 «Forgot e-mail not prefilled; «Yenidən göndər» resends in place; placeholders
differ» (`docs/AUDIT_2026-11-03.md:393`) and AR-26 «Own login messages for deactivated account / unknown e-mail / role
without module, or one 401 message?» (`:288`), answered by the owner OQ-7 a: «Wrong e-mail or wrong password: one
message. After a correct password: own messages for deactivated, frozen and «no module». … the backend needs distinct
codes after the password check (API need)» (`docs/OWNER_QUESTIONS_2026-11-03.md:270-290`, answers `:11-12`). The
no-module refusal is built (`docs/inventory/auth-no-module.md`, complete). The frozen tenant (AR-29: the card «Hesabınız
dondurulub» and its message) is a tenant-side rule of Phase SA (`task_plan.md:794-796` SA0 «frozen login P:7554»):
question Q431 (source-answered). Not here: the login screen layout (built, A-rows of M6), the support banner (AR-30, SA).
Backend today: every refusal is one generic 401 (`sources/uploads/agri/texniki-hesabat/03-modullar/3.01-auth.md:51`,
`:90`); the reset answer is the same for any address (`:43`); «Yenidən göndər» calls `forgot-password` again under the
throttle (`:95`); lockout 5 tries / 15 min (`:18`), its own code is an open owner item (`:107`).
Prototype: P:104-161 (login, forgot, sent markup), P:16719-16742 (`login`, `goForgot`, `sendReset`), P:6959 (prefilled
demo values), P:7538 (`_toastKind`), P:4014 (toast stack inside the shell).
Map: `wiki/prototype/Auth Logic.md` §2 (`:45-85`), §3 (`:87-119`), Live checks `:147-173`. P:16719-16742 confirmed in
`sources/agri FMS.dc.html` on 2026-11-19. The deactivated toast was «not verified live» in the map (`:171`); measured today
by writing `userRegOff['sysusers|test@agroshefa.az']` into the throw-away context.
Gate: docs/inventory/gates/auth-shell-au.md
API: new need proposed (number at commit, «AN-AU-2»): after a correct password the login answers 403 `FORBIDDEN` with
`rule: '3.1-deactivated'` (deactivated account) and, for Phase SA, `rule: '3.1-suspended'` with `details.reason` (frozen
organisation); a wrong e-mail, a wrong password, a locked account (Q430) and an invite not yet accepted keep the generic 401. No new error code: K-10 keeps its registry (`sources/uploads/agri/CONVENTIONS.md:190-200`, «422 + rule» pattern).
Owner answers used: OQ-6 a (generic login page, no company name, `docs/OWNER_QUESTIONS_2026-11-03.md:264`), OQ-7 a,
Q62 a (a sign-in refusal shows on the login screen, `MORNING_QUESTIONS.md:636-644`), owner rule «request buttons busy».
Open: Q428, Q429, Q430; source-answered: Q431.
Live: prototype `scripts/parity/s3-au/out/au4-proto-1280.txt`, `au4-proto-390.txt`; app today `au-app-today-1280.txt`,
`-390.txt` (rows «P …», «L …»; mock accounts `src/mocks/users.ts:41-62`: `sebuhi@` deactivated, `elsen@` locked,
`aysel@` invite pending).

Element rows: 16.

| id  | element                                                                                                                                                                | prototype                                                           | status   | ref                                                          | now / plan                                                                                                              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| P-1 | «Parolu unutmusunuz?» opens the forgot form with the e-mail typed on the login form                                                                                    | P:16739; live P                                                     | built    | src/features/auth/components/ForgotPasswordFlow.tsx:40       | now empty (`email: ''`; live «value ''»); plan: the login field's value goes to the forgot route (router state)         |
| P-2 | A forgot e-mail emptied, back to login, forgot again: refilled from the login e-mail                                                                                   | P:16739 (`resetEmail or email`); live P                             | built    | src/features/auth/components/ForgotPasswordFlow.tsx:40       | plan: each visit prefills from the login field                                                                          |
| P-3 | «Yenidən göndər» on the sent screen: back to the forgot form with the e-mail, nothing sent                                                                             | P:153, P:16739; live P                                              | deferred | Q428 (open)                                                  | now sends again in place (`ForgotPasswordFlow.tsx:64-73`, the backend's resend `3.01-auth.md:95`); default a: stays     |
| P-4 | Forgot e-mail placeholder «ad@agroshefa.az»                                                                                                                            | P:141; live P                                                       | n-a      | OQ-6 a (owner 2026-11-03)                                    | the app's generic «ad@sirket.az» (`az.json:78`): the page names no company                                              |
| P-5 | Login e-mail field: no placeholder, prefilled «sahib@agroshefa.az» / «demo1234»                                                                                        | P:113, P:6959; live P                                               | n-a      | OQ-6 a; demo values are not a product feature                | the app's empty fields with the placeholder «ad@sirket.az» stay                                                         |
| P-6 | «Bərpa linki göndər» with an empty or invalid e-mail: the sent screen «Bərpa linki ünvanına göndərildi.»                                                               | P:16741; live P                                                     | n-a      | map `Auth Logic.md:182` (format check may stay in the form)  | the app checks the format first («E-poçt ünvanı düzgün deyil», live P)                                                  |
| P-7 | The sent text shows the e-mail as typed (« yox@ » → «yox@» trimmed by the browser render)                                                                              | P:151; live P                                                       | built    | src/features/auth/components/ForgotPasswordFlow.tsx:58-64    | built (the schema trims)                                                                                                |
| P-8 | Double click on «Bərpa linki göndər» / «Yenidən göndər»: one request                                                                                                   | P:16741 (local, nothing sent)                                       | built    | src/features/auth/components/ForgotPasswordFlow.tsx:44       | built (`useInFlight`)                                                                                                   |
| L-1 | Unknown e-mail: the app's one message «E-poçt və ya parol yanlışdır.» (prototype «Bu e-poçtla hesab tapılmadı — …»)                                                    | P:16727; live U                                                     | n-a      | OQ-7 a (owner 2026-11-03)                                    | built (`LoginForm.tsx:20-24`, live L «unknown e-mail»)                                                                  |
| L-2 | Wrong password: the prototype signs in anyway (no password check); the app refuses with the one message                                                                | P:16719-16734; live W                                               | n-a      | OQ-7 a; map `Auth Logic.md:105` (the password is never read) | built (live L «wrong password»)                                                                                         |
| L-3 | Deactivated account: «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.», sign-in stops                                                                | P:16722; live X                                                     | api-need | AN-AU-2                                                      | now the one message for `sebuhi@` with the right password (live L); plan: own message after a correct password (OQ-7 a) |
| L-4 | Where the deactivated message shows: prototype a red error toast, visible only in the next user's shell                                                                | P:4014, P:7538; live X (border `#dc2626` after the Sahib's sign-in) | deferred | Q429 (open)                                                  | default a: the red callout above the fields, where the one message stands (`LoginForm.tsx:59-63`)                       |
| L-5 | Deactivated account with a wrong password                                                                                                                              | P:16722 (checked before any password)                               | n-a      | OQ-7 a («after a correct password»)                          | the one message (no account state leaks without the password)                                                           |
| L-6 | Locked account (5 failed tries) with the right password                                                                                                                | none (no lockout in the prototype)                                  | deferred | Q430 (open)                                                  | now the one message for `elsen@` (live L); default a: stays                                                             |
| L-7 | Invite not yet accepted (no password set)                                                                                                                              | none                                                                | n-a      | 3.01-auth.md:51 (no password = no correct password)          | the one message (live L `aysel@`)                                                                                       |
| L-8 | Frozen organisation: card «Hesabınız dondurulub» + «Səbəb: …» on the login form, toast «Hesabınız dondurulub — davam etmək üçün lisenziyanı yeniləyin.», 15 s sign-out | P:123-129, P:16726, P:8391; live Z                                  | deferred | Q431 (mənbə cavablayır: Phase SA)                            | not built until Phase SA                                                                                                |

## Behaviour table

| row  | input / action                                        | prototype result                                                                                                                               | P:line / live             |
| ---- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| B-1  | login e-mail «qa@agroshefa.az», «Parolu unutmusunuz?» | forgot input «qa@agroshefa.az», placeholder «ad@agroshefa.az»                                                                                  | P:16739; au4 P            |
| B-2  | empty the forgot input, «Girişə qayıt», forgot again  | refilled «qa@agroshefa.az»                                                                                                                     | au4 P                     |
| B-3  | « yox@ », send                                        | «E-poçt göndərildi», «Bərpa linki yox@ ünvanına göndərildi. …»                                                                                 | P:16741; au4 P            |
| B-4  | «Yenidən göndər»                                      | the forgot form again, input « yox@ »                                                                                                          | P:16739; au4 P            |
| B-5  | empty input, send                                     | «Bərpa linki ünvanına göndərildi. …» (no check)                                                                                                | au4 P                     |
| B-6  | yox@agroshefa.az + demo1234                           | still the login screen, no toast there; after the Sahib's sign-in a green «✓ Bu e-poçtla hesab tapılmadı — …»; audit «Giriş · ⛔ giriş cəhdi»  | P:16727; au4 U            |
| B-7  | test@ (Mühasib) + «yanlış»                            | signed in, İdarə paneli                                                                                                                        | au4 W                     |
| B-8  | test@ switched off + demo1234; + «yanlış»             | login screen both times, no toast there; after the Sahib's sign-in a red «! Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.» | P:16722; au4 X            |
| B-9  | frozen (`saPlatform.v1` written in the context)       | card «Hesabınız dondurulub» / «Panelə giriş üçün lisenziya tələb olunur. …» / «Səbəb: ödəniş gecikib»; «Daxil ol» keeps the login screen       | P:123-129, P:16726; au4 Z |
| B-10 | double click «Daxil ol» on a refusal                  | one audit row per click (local); app: one request (built, `LoginForm.tsx:36`)                                                                  | -                         |
| B-11 | failed request (network)                              | n-a (local); app: the error key's text in the callout (`LoginForm.tsx:20-24`)                                                                  | -                         |
| B-12 | 390                                                   | the same texts; the sent and forgot screens without the brand column                                                                           | au4 390                   |

## Not verified

- The audit rows of B-6 and B-8 name «Giriş · ⛔ giriş cəhdi» (live), but their diff text («qeydsiz e-poçt …», «deaktiv
  hesab …», P:16722, P:16727) was not read from the audit screen (the line filter cut it).
- The 15 s frozen sign-out (P:8391) and a support session: Phase SA, not run.
- The app side after the build: AN-AU-2 must be mocked first (`src/mocks/handlers/auth.ts:19-23` answers 401 for all).

## Build (2026-11-19, commit bf65487)

Owner answers built on «Tövsiyəm»: Q428 a, Q429 a, Q430 a, Q431 a. Final status: P-1, P-2 `built` (router state
`authStateOf`: the login e-mail goes to the forgot form and back with «Girişə qayıt» on both screens; the redirect
origin `from` rides along); P-3 `built` (Q428 a, resend in place); P-4, P-5, P-6 `n-a`; P-7, P-8 `built`; L-1, L-2, L-5,
L-7 `n-a` (the one generic text, built); L-3 `api-need` AN-279 (built on the mock); L-4 `built` (Q429 a, the red box);
L-6 `built` (Q430 a, the generic text kept); L-8 `deferred` (Q431, Phase SA). Counts: 7 built, 7 n-a, 1 api-need,
1 deferred (16). AN-AU-2 is filed as AN-279 (`docs/API_NEEDS.md`).

Refs: `src/features/auth/components/LoginForm.tsx` (`loginErrorKey`: 401 → generic, 403 `3.1-deactivated` →
`auth.deactivated`; e-mail default from the state; the forgot link carries it), `ForgotPasswordFlow.tsx`,
`src/features/auth/schemas.ts` (`authStateOf`), mock `src/mocks/handlers/auth.ts` (locked, invite pending, wrong password
→ 401; then inactive → 403), `canSignIn` removed (unused).

Tests: `src/test/authRefusalsAu4.test.tsx` (8). Seen red first: P-1, P-2 («expected element to have value
qa@shoomla.az»), P-3 (no sent screen: the empty forgot field), L-3 («expected 'E-poçt və ya parol yanlışdır.' to be 'Bu
hesab deaktiv edilib …'»). The generic-refusal pin (seven cases: unknown e-mail with and without the right password, an
existing e-mail with a wrong password, deactivated with a wrong password, locked with and without the right password,
invite pending: the same text, the login page, no other alert), the eleven demo logins, the empty prefill and the network
error passed before (guards). `registryUsersRs3a.test.tsx`: the two sign-in checks of a deactivated account expect 403.

Live `scripts/parity/s3-au/au4-app.mjs`, out `au4-app-1280.txt` / `au4-app-390.txt`: forgot from «qa@shoomla.az» filled,
emptied → back → login still «qa@shoomla.az» → forgot filled again; a double click on «Bərpa linki göndər» one POST,
«Yenidən göndər» a second, the sent screen stays; back from the sent screen the login e-mail kept; `sebuhi@` + demo1234
«Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.» in the red box (border `rgb(254, 202, 202)`), every
other case «E-poçt və ya parol yanlışdır.», no toast; the eleven demo logins land on their module at both widths.
