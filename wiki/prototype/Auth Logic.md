---
type: prototype
updated: 2026-11-06
tags: [prototype, auth, logic-map]
---
# Auth - prototype logic map

The exact logic of signing in and out in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03,
repo copy 2026-11-03): the login screen, «Parolu bərpa et» and «E-poçt göndərildi», the sign-in checks (deactivated,
frozen tenant, unknown e-mail, role without modules), the role and farm-scope model the session starts with, logout,
and the two Super Admin pieces that show on this screen (frozen card, support session banner). Owner rule
[[Working Rules]] «Prototype logic map»: a slice reads this page, not the prototype code; the live check stays. Re-check
the P:lines after a new owner export.

Covered: markup P:77-161, logic P:7051-7057, P:7536-7571, P:7853-7898, P:8384-8391, P:8466-8474, P:8505-8517,
P:8585-8601, P:16712-16742, P:17022. Only referenced: the shell after sign-in ([[Shell Logic]]), the users table, the
role matrix and the deactivate switch that write what the sign-in reads ([[Registry Users Logic]]), the global write
gate `persistUser` ([[Shell Logic]] §9).

## 1. State and helpers

| name | P:line | default / exact effect |
|---|---|---|
| `loggedIn` | P:6954 | `false`; not persisted (not in `agriUserData.v1`), so every reload opens the login screen |
| `email`, `password` | P:6959 | `'sahib@agroshefa.az'`, `'demo1234'`; raw input text, kept after logout |
| `authMode` | P:6960 | `'login'`; `'forgot'`, `'sent'` |
| `resetEmail` | P:6960 | `''` |
| `lang` | P:6954 | `'az'`; not persisted |
| base users | P:7051-7057 | `{Elçin Şəfa, Sahib, Bütün bağlar}`, `{Rəşad Hüseynov, Operator (briqadir), Quba Bağı}`, `{Zaur Əliyev, Aqronom, Bütün bağlar}`, all `aktiv` |
| `currentUserName()` | P:7853-7855 | e-mail lower-cased; a `userSysUsers` row with that e-mail → its name; else the fixed map `sahib@` Elçin Şəfa, `gunel@` Günel Rəhimova, `tural@` Tural Babayev, `resad@` Rəşad Hüseynov, `aqronom@` Zaur Əliyev (all `@agroshefa.az`); else the local part with a capital first letter; empty → «İstifadəçi» |
| `allSysUsers` | P:7857 | base users + `userSysUsers` |
| `currentUserRole()` | P:7890 | role of the `allSysUsers` row whose name equals `currentUserName()`, else `''` |
| `roleNamesAll` | P:7858 | unique `['Sahib','Operator (briqadir)','Aqronom','Baxış', ...userRoles names]`. No «Menecer» (a user with role «Menecer» is an unknown role: full rights, see below) |
| `_rolePermDefault(role, nav)` | P:7864-7870 | Sahib 2; role starting «Operator» 2 on `emeliyyatlar`, `materiallar`, `goller`, else 0; Aqronom 2 on `aqronom`, 1 on `goller`, `xeberdarliqlar`, `fermalar`, `emeliyyatlar`, else 0; Mühasib 2 on `maliyye`, 1 on `dashboard`, `fermalar`, `materiallar`, `texnika`, `reyestr`, `xeberdarliqlar`, `audit`, else 0; Baxış 1 everywhere; any other role 0 |
| `_permOf(role, nav)` | P:7878 | Sahib 2; else `cfgRolePerms[role][nav]` when set, else the default; 0 «görmür», 1 «baxır», 2 «tam» |
| `canSeeMoney()` | P:7871 | no role, Sahib or unknown role → true; else `_permOf(role,'maliyye') > 0` |
| `scopeFarmIds()` | P:7893-7896 | logged out, Sahib, no user row, empty scope or «Bütün bağlar» → null (no limit); else the farm ids whose labels are in the comma list; no label matches (farm renamed / deleted) → null (open, not locked) |
| `nowStr()` | P:7923 | «DD.MM.YYYY HH:MM» local |

Render-side role flags (P:8512-8517, P:8585-8587): `curRole`, `isOperator` (role starts «Operator»), `isAgronom`,
`curUserNameStr`, `curUserRoleStr` (role or «İstifadəçi»), `curUserInitials` (first letters of the first two words of
the name: «Elçin Şəfa» → «EŞ»); `_roleKnown = roleNamesAll includes curRole`; `_navAllowed` = null for Sahib or an
unknown role, else the nav ids with `_permOf > 0`; `_canWriteView(v)` = Sahib ∨ unknown role ∨ `_permOf(role, v) ≥ 2`.

## 2. Login screen (markup P:86-161)

Layout `R.loginWrap` (P:8527-8528): desktop `min-height:100vh; display:grid; grid-template-columns:1.1fr 1fr;
background:#f8fafc`; phone (`M` = width < 820 or the phone preview) a column. `M` is the 820 px breakpoint of the
whole shell (P:8519), not 960.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| brand column | P:88, P:8529 | `linear-gradient(135deg,#14532d 0%,#15803d 55%,#16a34a 100%)`, padding 48 (phone 22px 22px), column space-between, overflow hidden | |
| stripes | P:89 | absolute, opacity .16, `repeating-linear-gradient(135deg,#ffffff 0 2px,transparent 2px 26px)` | |
| logo | P:90-93 | box 40×40 radius 11 `rgba(255,255,255,.16)`, icon `sprout` 24 white; word «agri» 22px / 700, letter-spacing -.02em | |
| headline | P:94-97 | hidden on the phone (`R.loginHeadline` P:8530); 34px / 700 line 1.18 max-width 440 | «Bağ və üzümlüyü tək sistemdə idarə edin.» |
| sub-line | P:96 | margin-top 18, 15px `#dcfce7` line 1.6 max-width 430 | «Çox-bağ, tək təşkilat. Torpaq → əkmə → əməliyyat → mənfəət. AgroŞəfa MMC üçün operasiya platforması.» |
| stats | P:98-100, P:8531 | hidden on the phone; flex gap 28, `#bbf7d0` 13px / 500 | «{farms} bağ · {nav} modul · AZ / EN» (P:17022: `farms.length` incl. user farms, `nav.length` = 12); the dots are separate spans |
| form column | P:102-103, P:8532 | centred, padding 40 (phone 26px 20px 44px); inner `max-width:380px` | |
| language button | P:104-105 | right-aligned, margin-bottom 28; border `#e2e8f0`, white, radius 8, padding 6px 12px, 13px / 600 `#334155` | «EN» while az, «AZ» while en; `toggleLang` flips `lang` only: no login text changes |
| title | P:109-110 | 24px / 700 letter-spacing -.02em; sub 14px `#64748b` margin-top 6 | «Daxil olun» / «Hesabınıza giriş edin» |
| «E-poçt» | P:111-113 | label 13px / 600 `#334155` margin-bottom 7; input border `#e2e8f0` radius 9 padding 11px 13px 14px, no placeholder, no `type=email` | `email` (prefilled sahib@agroshefa.az) |
| «Parol» | P:115-117 | same, `type=password` | `password` (prefilled demo1234); never checked |
| «Parolu unutmusunuz?» | P:119-121 | right side of a space-between row, 13px `#16a34a` / 600, `span` (not a button) | `goForgot` |
| frozen card | P:123-129 | only `saFrozenOn` (§5); `#fef2f2` border `#fecaca` radius 10 padding 12px 14px, column gap 4 | «Hesabınız dondurulub» 14px / 700 `#991b1b`; «Panelə giriş üçün lisenziya tələb olunur. Lisenziyanı yeniləmək üçün Shoomla ilə əlaqə saxlayın. Məlumatlarınız silinmir.» 13px `#7f1d1d` line 1.5; «Səbəb: {reason}» 12px `#b91c1c` (empty when no reason) |
| «Daxil ol» | P:130 | full width, margin-top 22, `#16a34a` white, radius 9, padding 12, 15px / 600; hover `#15803d` | `login` (§3); never disabled, no Enter-key submit (no form element) |
| footer | P:157 | margin-top 22, centred 12px `#64748b` | «© 2026 AgroŞəfa MMC · agri FMS» |

«Parolu bərpa et» (`authForgot`, P:134-145): «Girişə qayıt» text button with `arrow-left` 15 (13px / 600 `#64748b`,
margin-bottom 18) → `authMode:'login'`; title «Parolu bərpa et»; text «E-poçt ünvanınızı daxil edin — bərpa linkini
göndərəcəyik.» (14px `#64748b` line 1.55); «E-poçt» input placeholder «ad@agroshefa.az» bound to `resetEmail`; button
«Bərpa linki göndər» → `authMode:'sent'` with no check (empty and invalid text pass).

«E-poçt göndərildi» (`authSent`, P:147-155): centred; circle 60 `#dcfce7` with `mail-check` 28 `#16a34a`; title 22px /
700; «Bərpa linki **{resetEmail}** ünvanına göndərildi. Gələnlər qutunuzu yoxlayın.» (strong `#334155`; empty e-mail
leaves «Bərpa linki  ünvanına …»); button «Girişə qayıt»; «Link gəlmədi? **Yenidən göndər**» where «Yenidən göndər» is
`goForgot`: it returns to the forgot form (it does not resend in place).

| handler | P:line | exact effect |
|---|---|---|
| `onEmail`, `onPass` | P:16718 | write the raw text |
| `goForgot` | P:16739 | `authMode:'forgot'`, `resetEmail = resetEmail or email` (so an empty reset e-mail is refilled from the login e-mail) |
| `backToLogin` | P:16740 | `authMode:'login'` |
| `sendReset` | P:16741 | `authMode:'sent'`; nothing sent, no audit |
| `onResetEmail` | P:16738 | writes the raw text |

## 3. Sign-in `login` (P:16719-16734)

`em` = e-mail lower-cased (not trimmed). Checks in this order; every blocked attempt writes an audit row through
`_sesAud` (`persistUser` with `_force` and `_silent`: it passes the write gate and shows no «Yadda saxlanıldı»):

1. Deactivated: `userRegOff['sysusers|'+em]` set → audit `{who: em, module:'Giriş', action:'⛔ giriş cəhdi', diff:'deaktiv
   hesab — giriş bloklanıb'}`, toast «Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.», stop.
2. Frozen tenant without a support session → audit «hesab dondurulub — lisenziya tələb olunur» (who em), toast «Hesabınız
   dondurulub — davam etmək üçün lisenziyanı yeniləyin.», stop.
3. Allow list: the three base e-mails `sahib@`, `resad@`, `aqronom@agroshefa.az` + every `userSysUsers` e-mail (lower
   case). Not in it → audit «qeydsiz e-poçt — hesab tapılmadı» (who em), toast «Bu e-poçtla hesab tapılmadı — Reyestr →
   Sistem girişi bölməsində istifadəçi yaradılmalıdır.», stop. Empty e-mail lands here. `gunel@` / `tural@` have a name
   but are not allowed.
4. Landing view: Sahib or an unknown role → `dashboard`. Else the first nav item (order P:6987-6999) with `_permOf > 0`;
   none → audit `{who: name, action:'⛔ giriş cəhdi', diff:'«{role}» rolunda heç bir modul icazəsi yoxdur'}`, toast
   ««{role}» roluna hələ heç bir modul icazəsi verilməyib — Sahib matrisdə açmalıdır.», stop.
5. Audit `{who: name, module:'Giriş', action:'giriş etdi', diff: em}`; `loggedIn:true, view:{landing}`.

The password is never read: any text, including empty, signs in. Upper-case e-mail signs in (lower-cased first); a
leading or trailing space does not (not trimmed, so it fails the allow list).

Toasts on the login screen are not visible: the toast stack (P:4014) sits inside the app shell (`showApp`, P:163-6949).
A blocked attempt's toast shows only if a sign-in follows within its life (4 s; 6 s for error). Its colour comes from
`_toastKind` ([[Shell Logic]] §8): the deactivated text is «error» (red, matches «bağlıdır»); the unknown e-mail, frozen
and no-module texts match no error word, so they are «success» (green tick). The same text twice within 1.5 s is
dropped (the empty and the unknown e-mail give one toast).

After sign-in, in the shell (P:8590-8601): an Operator / scoped user whose active farm is «Bütün bağlar» or outside the
scope is moved to the first scope farm with toast «Bağ əhatəniz «{farm}» ilə məhdudlaşır.» (green); a view the role
may not see is replaced by the first allowed one with toast «Bu modul rolunuza açıq deyil.» ([[Shell Logic]] §5).

Landing per role, owner data (live): Sahib → İdarə paneli; Operator (resad@, kamran@) → Sahə işləri; Aqronom → Bağlar &
Torpaq; Mühasib (test@) → İdarə paneli; «QA-S Baxış» (custom role, all modules 1, scope QA-SEZON) → İdarə paneli.

## 4. Logout `logout` (P:16735)

Sidebar row «Çıxış» ([[Shell Logic]] §6). Audit `{who: name, module:'Giriş', action:'çıxış etdi', diff: email}`
(`_force`, `_silent`). Sets `loggedIn:false, authMode:'login', view:'dashboard'` and closes `drawer, audDetail, kpAsk,
lockAsk, regDetail, catAdd, fdId, payAsk, confirmId, zyAsk, lotDetailId` (null), `lockReason:''`, `audLimit:100`. Kept:
`email`, `password` (the typed text, e.g. «SAHIB@agroshefa.az» / «yanlış»), `activeFarm`, `lang`, `registryTab`,
`globalQ`, `farmMenuOpen` and `mobileNavOpen`: on the phone the nav drawer is open again right after the next sign-in
(live). No confirm dialog.

Other ways out: a reload (state not persisted); a write by another tab to `agriUserData.v1` reloads this page
(`storage` listener P:8473-8474), which signs it out; the 15 s frozen check (§5).

## 5. Super Admin pieces (references; the Super Admin product is a later phase)

| piece | P:line | exact effect |
|---|---|---|
| `_saFrozen()` | P:7555 | `localStorage['saPlatform.v1'].tov.real.status === 'dondurulub'` → `{reason: statusReason or ''}` |
| frozen card | P:123-129, P:16714 | shown on the login form while frozen (§2) |
| 15 s check | P:8391 | every 15 s: no support session, logged in and frozen → `loggedIn:false, authMode:'login', view:'dashboard', drawer:null`, toast «Hesabınız dondurulub — lisenziya tələb olunur.»; a support session that ends → logged out |
| `_saImp()` | P:7551-7552 | a valid support session: `sessionStorage.saImpId` equals `saPlatform.v1.session.id`, `real`, not expired; else the id is removed |
| entry | P:8387-8390 | `#saImp=<id>` in the URL is moved to sessionStorage and removed from the URL; a valid session signs in as `sahib@agroshefa.az` on `dashboard` (frozen or not); mode A writes audit «Shoomla dəstək ({admin})» · «Giriş» · «dəstək girişi» · «səbəb: {reason or —}» once per session |
| banner | P:77-84, P:16715-16716 | full-screen frame `inset:0; border:3px solid #f59e0b; pointer-events:none; z 9998`; pill fixed bottom 14 centred, `max-width:calc(100% - 20px)`, `#78350f` white, radius 12, padding 6px 6px 6px 14px, 12.5px / 600, z 9999: «Shoomla dəstək · {admin} · A — auditli|B — səssiz · bitir HH:MM»; «+15 dəq» (outline `#fbbf24`, min-height 44); «Sessiyanı bitir» (white, `#78350f` text) |
| `_saImpExt` | P:7565-7567 | expiry + 15 min, capped at start + 120 min; at the cap toast «Uzatma limiti: sessiya ən çox 120 dəq — yeni səbəblə yeni sessiya açın» (warning); else platform audit `imp_extend`, toast «Sessiya +{n} dəq uzadıldı» |
| `_saImpEnd` | P:7569-7571 | platform audit `imp_end`, clears the session, signs out, goes to `Super Admin.dc.html` |
| `_saImpRoute` | P:7557-7562 | every new audit row during a session: mode A stamps `who:'Shoomla dəstək ({admin})', rol:'Shoomla dəstək'`; mode B removes it from the tenant audit and writes `imp_change` to the platform audit |

## Live checks
2026-11-06, `node scripts/parity/shell/auth.mjs 1280` and `… 390`, owner export `agri-data-2026-11-03.json`:
- 1280: brand column 670 × 900 (padding 48), form 380 wide at x 785; texts as §2 with «7 bağ · 12 modul · AZ / EN»;
  inputs 41 px high, 14px, prefilled sahib@agroshefa.az / demo1234 (password type); «Daxil ol» 380 × 43 `#16a34a`
  15px / 600 radius 9; «EN» 44 × 29. 390: brand strip 390 × 84 (padding 22, logo only, headline and stats hidden), form
  350 wide at x 20, y 110.
- «EN» click → label «AZ», «Daxil olun» unchanged.
- Forgot: e-mail prefilled sahib@agroshefa.az; emptied and sent → «E-poçt göndərildi», «Bərpa linki ünvanına
  göndərildi. …»; «Yenidən göndər» → the forgot form again with the e-mail refilled (sahib@agroshefa.az).
- yox@agroshefa.az → no toast on the login screen; then empty e-mail; then sahib@ → in the app one green toast «Bu
  e-poçtla hesab tapılmadı — Reyestr → Sistem girişi bölməsində istifadəçi yaradılmalıdır.» (border-left `#16a34a`,
  360 wide at x 904, y 16; 390: 358 wide at x 16).
- «SAHIB@agroshefa.az» with password «yanlış» → signed in, İdarə paneli, header «Elçin Şəfa / Sahib / EŞ». Logout →
  login form with «SAHIB@agroshefa.az» and «yanlış» still in the fields. Reload while signed in → login screen.
- Roles: resad@ nav «Sahə işləri, Materiallar & Anbar, Suvarma & Göllər, Çıxış», lands on Sahə işləri; aqronom@ «Bağlar &
  Torpaq, Sahə işləri, Aqronomluq, Suvarma & Göllər, Xəbərdarlıqlar»; test@ (Mühasib) «İdarə paneli, Bağlar & Torpaq,
  Maliyyə, Aqronomluq, Texnika, Reyestr»; qa-baxis@qa.az all 12 + toast «Bağ əhatəniz «QA-SEZON» ilə məhdudlaşır.»
  (green), header farm «QA-SEZON». Mühasib on Reyestr: banner «Bu modulda rolunuz yalnız baxışdır — …» (`#f8fafc`,
  border `#e2e8f0`, 12.5px `#475569`, radius 10, padding 9px 12px), no create button, İmport / İxrac still shown.
- Phone: after logout and a new sign-in the nav drawer is open (`mobileNavOpen` kept).
- Frozen (written into the test context only): card texts as §2 with «Səbəb: ödəniş gecikib» (`#fef2f2`, border
  `#fecaca`, radius 10, padding 12px 14px); «Daxil ol» stays on the login screen. Support session (test context): signed
  in as Sahib despite the freeze; pill «Shoomla dəstək · Probe Admin · A — auditli · bitir 15:01» at the bottom (z
  9999) with the amber frame; «+15 dəq» → «bitir 15:16».
- Not verified live: the deactivated-account toast (no account is switched off in the owner data), a role with no
  module (no user holds «QA-Rol»), the 15 s frozen sign-out, «Sessiyanı bitir», the mode B audit routing, the
  cross-tab reload.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the password check, the allow list, the deactivated / frozen / unknown
answers (AR-26: one 401 or own codes is an owner question; frozen needs a 403 code + reason, AR-29, new need), the
session (AN-1, httpOnly refresh cookie: the app survives a reload, unlike the prototype), the user name, role, scope and
effective permissions per module (AN-12; the prototype's default matrix and `cfgRolePerms` are not frontend data), the
landing module and «no module» answer (AR-28), the sign-in / sign-out audit rows, the password-reset mail (the
prototype sends nothing), and the support session with its expiry and extension cap (Super Admin, AR-30, later phase).
Pure input checks may stay in the form: e-mail format and a non-empty password before the request.

AR-28 (2026-11-08): the «no module» refusal was measured live (gate `scripts/parity/shell/gate-ar28/`): a green success toast ««Operator (briqadir)» roluna …», only in the shell (P:4014), no session.
