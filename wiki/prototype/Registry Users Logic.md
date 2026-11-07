---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, users, roles, logic-map]
---
# Registry «Sistem girişi & Rollar» - prototype logic map

The exact logic of the Registry tab «Sistem girişi & Rollar» (`registryTab==='users'`) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy 2026-11-03): the users table, user add / edit, account
deactivation (write side), the «Kassa icazəsi» modal with the period-lock delegation, the role matrix, «Yeni rol» and the
role permission modal, and the permission model `_permOf`. Owner rule [[Working Rules]] «Prototype logic map»
(2026-11-05): a slice reads this page, not the prototype code; the live check stays. Re-check the P:lines after a new
owner export.

Covered: markup P:2706-2732, P:4145-4179, P:4411-4443; logic P:7051-7056, P:7580-7585, P:7853-7869, P:7876-7890,
P:9594-9614, P:10070-10120, P:16331-16332, P:16343-16344, P:16478-16480, P:16585-16593, P:16629, P:17140-17141.
Only referenced: the sign-in side of a deactivated account and of a role without modules (P:16719-16734, [[Auth Logic]]),
nav visibility and the read-only banner from `_permOf` (P:8586-8587, [[Shell Logic]]), the add / edit modal frame and
the tab frame ([[Registry Logic]] §2, §7), the period-lock modal itself (finance, [[Finance Period Lock Logic]]).

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| `users` (base) | P:7051-7056 | 3 login accounts without an `email` field: «Elçin Şəfa» Sahib «Bütün bağlar», «Rəşad Hüseynov» «Operator (briqadir)» «Quba Bağı», «Zaur Əliyev» Aqronom «Bütün bağlar», all `status:'aktiv'` |
| `userSysUsers[]` | P:16589 | user-created accounts `{name, email (lower case), role, scope, note}` |
| `allSysUsers` | P:7857 | base 3 + `userSysUsers` |
| `currentUserName` | P:7853-7856 | the signed-in e-mail: a `userSysUsers` match → its name; base map sahib@ «Elçin Şəfa», resad@ «Rəşad Hüseynov», aqronom@ «Zaur Əliyev» (+ legacy gunel@, tural@); else the e-mail's local part capitalised |
| `currentUserRole` | P:7890 | role of the `allSysUsers` row with that name, else '' (unknown role = full rights everywhere, P:8586-8587) |
| `roleNamesAll` | P:7858 | unique list «Sahib», «Operator (briqadir)», «Aqronom», «Baxış», then `userRoles[].name` in order |
| `_rolePermDefault(role, nav)` | P:7864-7869 | Sahib 2; a role starting «Operator»: emeliyyatlar, materiallar, goller 2, else 0; Aqronom: aqronom 2, goller / xeberdarliqlar / fermalar / emeliyyatlar 1, else 0; Mühasib: maliyye 2, dashboard / fermalar / materiallar / texnika / reyestr / xeberdarliqlar / audit 1, else 0; Baxış 1 everywhere; any other role 0 |
| `_permOf(role, nav)` | P:7878 | Sahib 2; else `cfgRolePerms[role][nav]` when set, else the default; coerced to 0 / 1 / 2 (0 görmür, 1 baxır, 2 tam) |
| one-time migrations | P:7860-7863, P:7876-7877 | QS-022 (Mühasib Maliyyə tam, Aqronom Bağlar & Torpaq + Sahə işləri baxır) and Operator Maliyyə → görmür; silent system audits «Sistem · İstifadəçilər · icazə dəyişdi …» |
| `_isSahibName(n)` | P:7881 | some system user with that name has role Sahib |
| `kassaCan(n, dir, fid)` / `canLock(n)` | P:7886-7888 | readers of `userRegOff['kperm|…']` and `['lockmgr|n']` (person pickers, period lock) |

Nav modules of the matrix and the role modal, in order (P:6986-6999): İdarə paneli, Bağlar & Torpaq, Əkmələr &
Mövsümlər, Sahə işləri, Materiallar & Anbar, Maliyyə, Aqronomluq, Suvarma & Göllər, Texnika, Reyestr, Xəbərdarlıqlar,
Audit jurnalı (ids dashboard, fermalar, ekmeler, emeliyyatlar, materiallar, maliyye, aqronom, goller, texnika, reyestr,
xeberdarliqlar, audit).

## 2. Users table (markup P:2712-2720, logic P:10070-10089)

Info banner P:2706-2711 ([[Registry Logic]] §3), verbatim: «**Proqrama girənlər və görə bildikləri** — işçi əməyi bura
aid deyil (ona **İşçilər** / **Günəmuzd kateqoriyaları** baxır). İşdən çıxan istifadəçinin hesabı silinmir — deaktiv
edilir (dünya praktikası). Yeni istifadəçi «+ Yeni qeyd» ilə yaradılır və e-poçtu ilə girir — MVP-də parolsuz demo, real
parol backend-də (R-21). «İşçi qeydi» sütunu körpüdür: login sahibi eyni zamanda İşçilər tabında qeyddirsə «qeydə bax»
keçidi çıxır, deyilsə «—».» No search card and no generic list on this tab; page subtitle «Reyestr · Sistem».

Card white, border #e2e8f0, radius 14, `margin-bottom:18px`; head «İstifadəçilər» 15/600, padding 15px 20px, bottom border
#f1f5f9; table in `overflow-x:auto`. Header row #f8fafc, th 11px uppercase #94a3b8 600, padding 10px 20px (first, last)
/ 10px 12px. Columns «Ad», «Rol», «Bağ əhatəsi», «Status», «Kassa icazəsi», «İşçi qeydi», ''. Rows = `allSysUsers` in
order (base 3 first), class `agri-row`, top border #f1f5f9, td padding 11px 20px / 11px 12px. No sort, no search.

| cell | P:line | value / style |
|---|---|---|
| avatar | P:10076, P:2717 | 30×30 circle #f0fdf4, #15803d, 11/700: first letter of the first two words («Elçin Şəfa» → «EŞ», «QA-İstifadəçi» → «Q») |
| name / e-mail / note | P:10077-10079 | name 13/600 #0f172a; e-mail 11px #94a3b8 (`u.email`, base names from the fixed map, else «—»); note only when non-empty, 11px #b45309, `max-width:260px`, cut to 45 chars + «…» |
| Rol | P:10089 | pill `padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#f0fdf4;color:#15803d` |
| Bağ əhatəsi | P:2717 | `scope` text 13px #475569 |
| Status | P:10080-10085 | Sahib viewing a row with an e-mail (user-created): the switch; otherwise a badge `statusBadge`: «aktiv» #dcfce7 / #15803d, «deaktiv» #f1f5f9 / #475569 (`padding:3px 10px;border-radius:999px;11.5px/600`); base rows always «aktiv» |
| Kassa icazəsi | P:10088, P:9600 | §4 summary button |
| İşçi qeydi | P:10074, P:10087 | a `userStaff` person whose full name equals the user name → «qeydə bax» (12.5/600 #0369a1, underline offset 3) → `registryTab:'staff'` + that person's detail modal; else «—» 12.5 #64748b |
| '' | P:10078, P:10086 | pencil 32×32 «Redaktə et» only for Sahib on user-created rows; base rows have no edit and no switch |

Footer (P:2719) 11.5 #94a3b8 line 1.55: «Rollar hazırda görünüş səviyyəsindədir — həqiqi giriş nəzarəti (auth + icra)
backend mərhələsində qurulacaq (R-21). «Kassa icazəsi»: hər bağ üçün ayrıca «Pul verir» / «Pul qəbul edir». İcazəsi
olmayan şəxs Ödəyən / Qəbul edən siyahısında görünmür (Sahib həmişə icazəlidir). Burada həm də «Dövr kilidini idarə
edir» həvaləsi verilir.»

Deactivate switch (P:10080-10084): key `userRegOff['sysusers|'+email lower]`; 40×22 as the staff switch, on #16a34a /
off #cbd5e1; titles on «Aktivdir — söndürsən girişi bağlanar (hesab silinmir)», off «Hesab deaktivdir — giriş bağlıdır;
klik → aktivləşdir». Click toggles; audit «İstifadəçilər · deaktiv edildi|aktivləşdirildi · {name} ({email})»; toast
«{name} deaktiv edildi — girişi bağlandı» / «{name} aktivləşdirildi». No confirm. Effects of the key: sign-in refused
(P:16722, [[Auth Logic]]), the person drops out of payer / receiver options (P:11339, P:15410). There is no delete of a
user (no `delFn`, live U19).

Primary button «Yeni istifadəçi» (P:16758): non-Sahib → toast «İstifadəçi idarəetməsi yalnız Sahibə açıqdır.» (P:16629);
Sahib → `catAdd = {kind:'sysuser', f:{}}`. Hidden for a role without «Tam» on Reyestr.

## 3. User form (`sysuser`, P:16343, P:16331-16332; frame [[Registry Logic]] §7)

Title «Yeni istifadəçi» / «Redaktə — istifadəçi». Fields:

| key | label | control | rule |
|---|---|---|---|
| name | «Ad Soyad *» | text «məs. Kamran Vəliyev», maxLength 120 | ≥ 2 chars trimmed |
| email | «E-poçt (giriş açarı) *» | text «məs. kamran@agroshefa.az» | ≥ 2 chars for the gate; «@» checked on save |
| role | «Rol *» | select: `roleNamesAll` without Sahib, then «Sahib» last (live: Operator (briqadir), Aqronom, Baxış, Mühasib, QA-Rol, QA-S Baxış, Sahib); shows the first option until changed | |
| scope | «Bağ əhatəsi *» | select «Bütün bağlar» + every farm label | |
| note | «Qeyd (istəyə bağlı)» | textarea rows 3 «sərbəst qeyd» | |

Save gate: name and e-mail ≥ 2 characters (selects always count as filled). So «qamap» is green and the error comes
only on save.

Create (P:16585-16590):
1. e-mail = trimmed lower case; `indexOf('@') < 1` → toast «E-poçt düzgün deyil — giriş açarıdır, məs. ad@agroshefa.az»
   (error kind, modal stays). Only the «@» position is checked: «a@» and «ab@c» pass.
2. Duplicate: the e-mail is one of `userSysUsers` e-mails or sahib@ / resad@ / aqronom@ / gunel@ / tural@agroshefa.az,
   or the normalized name equals any system user's name → toast «Bu e-poçt və ya ad artıq var — dublikat yaradılmadı.»
   (modal stays). Case-insensitive («SAHIB@agroshefa.az» caught).
3. Write `{name, email, role: chosen or «Operator (briqadir)», scope: chosen or «Bütün bağlar», note}`. Audit «Reyestr ·
   yaradıldı · — → istifadəçi: {name} ({email}) · rol {role} · {scope}», where an untouched select writes '' (live «· rol
   · »). Toast «Yadda saxlanıldı»; closes.

Edit (P:10086, P:16478-16480): Sahib, user-created rows; prefill name, e-mail, role (or Operator), scope (or Bütün
bağlar), note. Save: «@» check with the shorter toast «E-poçt düzgün deyil.»; NO duplicate check of e-mail or name (an
edit can take another account's e-mail); the off key moves `sysusers|old` → `sysusers|new`; record updated by the old
e-mail. Audit «Reyestr · redaktə edildi · istifadəçi: {old e-mail} → {new name}» (old is the e-mail key, so the arrow
always shows); toast «{name} yeniləndi». A signed-in user whose e-mail changes keeps the session but `currentUserName`
no longer finds the account.

## 4. «Kassa icazəsi» (cell P:9594-9602, modal markup P:4411-4443, logic P:9603-9614)

Summary text `_kpSumOf(n)`: Sahib name → «Sahib — hər yerdə»; else per farm of the person (system user: scope «Bütün
bağlar» or empty → every farm, a farm label → that farm, unknown label → every farm; staff → their farm; unknown name →
every farm) the part «verir, qəbul edir» / «verir» / «qəbul edir», prefixed «{farm label without « Bağı»}: » only when
the person has more than one farm; + «dövr kilidi» when `lockmgr|n` is set and n is a system user; joined « · »; nothing
→ «İcazə yoxdur». Button: no border / background, `padding:6px 0;min-height:32px;font-size:12.5px;font-weight:600`,
underline offset 3, colour #94a3b8 for «İcazə yoxdur» else #15803d; title «Kassa icazəsi — kim pul verə / qəbul edə
bilər». Click: Sahib name → toast «Sahib həmişə icazəlidir — dəyişdirilmir.»; signed-in role not Sahib → toast «Kassa
icazəsini yalnız Sahib dəyişə bilər.» (error kind); else opens `kpAsk = {name}`.

Modal: overlay `rgba(15,23,42,.42)`, z 65, padding 20, no outside-click handler; card white radius 16 padding 22
`max-width:440px` (widened to 880 at ≥960 by the global five-children rule), `max-height:90vh` scroll, shadow `0 24px 70px
rgba(15,23,42,.28)`. Head: 38×38 tile #f0fdf4 radius 10 with `wallet` 18 #15803d; «Kassa icazəsi» 16/700; name 12
#64748b. Text 12.5 #475569 line 1.55: «İcazəsi olan şəxs pul verən və ya qəbul edən kimi seçilə bilər. İcazəsi olmayan
həmin siyahılarda görünmür. Köhnə qeydlərə təsir etmir.» Per farm a box (border #e2e8f0 radius 12 padding 12px 14px,
label 13/700) with a grid `repeat(auto-fit,minmax(150px,1fr))` gap 8 of two buttons «Pul verir» / «Pul qəbul edir»
(min-height 44, border #e2e8f0, radius 10, 13/600 #334155) each with a 40×22 switch (#16a34a on / #cbd5e1 off).
Note 11.5 #64748b: system user «Bağlararası köçürmədə pul göndərən kimi yalnız sistem istifadəçiləri seçilir — bu şəxs
«Pul verir» icazəsi olan bağdan göndərə bilər.»; staff «Bu şəxs işçidir (sistem istifadəçisi deyil) — bağlararası
köçürmədə pul göndərən kimi seçilmir.» System users only: amber box (#fde68a / #fffbeb, radius 12) with the button
«Dövr kilidini idarə edir» + switch and the note «Yalnız irəli çəkə bilər (yeni dövrü bağlamaq). Bağlı dövrü açmaq
yalnız Sahibdədir. Hər dəyişiklik sizə xəbərdarlıq kimi gəlir.» (11.5 #92400e). «Bağla» #0f172a white, min-height
44. Escape does nothing.

| handler | P:line | exact effect |
|---|---|---|
| `_kpTgl(n, dir, fid)` | P:9604-9605 | Sahib only; toggles `userRegOff['kperm|'+dir+'|'+n+'|'+fid]`; audit «İstifadəçilər · kassa icazəsi verildi|alındı · {n} · {farm} · pul verir|pul qəbul edir»; toast «{n} — {farm}: pul vermə|pul qəbulu icazəsi verildi|alındı». No default permission for anyone but Sahib |
| `kpLockGo` | P:9612-9613 | Sahib only; toggles `userRegOff['lockmgr|'+n]`; audit «İstifadəçilər · dövr kilidi həvalə edildi|dövr kilidi həvaləsi alındı · {n}»; toast «{n} — dövr kilidi həvaləsi verildi|alındı». The delegate may only move the lock forward (finance map) |
| `kpClose` | P:9603 | «Bağla»: `kpAsk = null` |

## 5. Role matrix (markup P:2721-2731, logic P:10090-10103)

Card white radius 14. Head: «Rol – icazə matrisi» (en dash) 15/600; legend 11.5 #94a3b8, verbatim «· görmür · ◐ baxır
(yalnız oxu) · ✓ tam — Sahib xanaya klikləyib dəyişir; Sahib sütunu kilidlidir» («◐» #d97706 700, «✓» #16a34a 700).
The legend is stale: cells have no click handler (P:10094-10095: the matrix is read-only, editing is the role modal;
live U4). «Yeni rol» (Sahib only, `roleAddHas`): white, border #e2e8f0, radius 9, padding 7px 13px, 12/600 #334155,
icon `plus` 13, `margin-left:auto`, class `agri-btn` (hover turns it #15803d).

Table `min-width:520px` in `overflow-x:auto`; header #f8fafc, «Modul» left padding 12px 20px, one column per
`roleNamesAll` entry, centered, 11.5px uppercase #94a3b8, `white-space:nowrap`; non-Sahib columns get a pencil 12px
#64748b (title «Rolun icazələrini redaktə et») for Sahib → role modal. Rows = the 12 nav modules; module 13/500 #334155;
cell 15/700 centered `padding:12px 0`: 2 «✓» #16a34a, 1 «◐» #d97706, 0 «·» #cbd5e1; tooltip «{role} · {module}: tam|baxır
(yalnız oxu)|görmür».

## 6. Role modal «Rol icazələri — {role}» (markup P:4145-4179, logic P:10104-10120)

Overlay `rgba(15,23,42,.5)` z 80 padding 20, no outside click, no Escape; card `agri-modal-card` radius 16 padding 24
`max-width:520px` (880 at ≥960), `max-height:86vh` scroll. Title 17/700; close × 28×28 #94a3b8. Note 12 #64748b:
«Seçim dərhal yadda saxlanır və auditə düşür. **Baxır** = yalnız oxu (yazı-blok tətbiqi mərhələlidir), **Tam** =
əlavə/redaktə daxil.» One row per module (padding 7px 0, bottom border #f8fafc, label 13/500 #334155) with a segment
(border #e2e8f0 radius 9) «Görmür» / «Baxır» / «Tam»: buttons `padding:7px 12px;11.5px/700`; the current value filled
(Görmür #64748b, Baxır #d97706, Tam #16a34a, white text), others white #64748b.

| handler | exact effect |
|---|---|
| pick (P:10113-10115) | same value → nothing; else `cfgRolePerms[role][nav] = value`; audit «İstifadəçilər · icazə dəyişdi · {role} · {module}: {old word} → {new word}» (words «görmür», «baxır (yalnız oxu)», «tam»); toast «Yadda saxlanıldı». Applies at once to nav, write buttons and the write gate of users with that role |
| used note (P:10110-10111) | custom role (not Sahib / Operator (briqadir) / Aqronom) with a user → «Bu rolda istifadəçi var — rol silinə bilməz (əvvəl istifadəçilərin rolunu dəyişin).» 11.5 #94a3b8 |
| «Rolu sil» (P:10117, P:17141) | custom and unused only: red outline button, icon `trash-2`; → ask row #fef2f2 / #fecaca radius 10: «««{role}» rolu silinsin?» 12.5/600 #b91c1c, «İmtina» (outline) and «Bəli, sil» (#dc2626) |
| confirm (P:10119-10120) | still unused; removes the role from `userRoles` and `cfgRolePerms`; audit «İstifadəçilər · silindi · rol: {role}»; toast «{role} rolu silindi»; closes |
| «İmtina» / × | back to the modal / closes |

«Baxış» is a base role but counts as custom here: when no user has it, «Rolu sil» shows and the confirm only clears its
overrides (the name stays in `roleNamesAll`). Not verified live.

«Yeni rol» (`catAdd kind:'sysrole'`, P:16344, P:16591-16593): card 420 wide (two children only), title «Yeni rol»,
field «Rol adı *» «məs. Mühasib», gate ≥ 2 chars; duplicate (normalized against `roleNamesAll`) → toast ««{name}» adlı
rol artıq var.» (modal stays); else `userRoles += {name}`, audit «Reyestr · yaradıldı · — → rol: {name} (icazələr
matrisdə tənzimlənir — default: heç nə görmür)», toast «Yadda saxlanıldı». A new role sees nothing until set; a user
with it cannot sign in (P:16730-16731, [[Auth Logic]]).

## 7. Roles on this tab
- Sahib: everything above.
- Other role with Reyestr «Tam»: the tab, rows, read-only badges, no switch, no pencil, no «Yeni rol» / column pencils;
  «Yeni istifadəçi» shows but toasts «İstifadəçi idarəetməsi yalnız Sahibə açıqdır.»; kassa button toasts.
- Reyestr «Baxır» (e.g. Mühasib): as above without the primary button; read-only banner (Shell). Live R2-R3.
- Reyestr «Görmür»: no Registry in the nav ([[Shell Logic]]).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-system.mjs proto 1280
users`, `… proto 390 all`, `… proto 1280 readonly`; owner data, Sahib unless noted:
- Users table: 10 rows; base «EŞ / Elçin Şəfa / sahib@agroshefa.az · Sahib · Bütün bağlar · aktiv · Sahib — hər yerdə
  (#15803d) · —» (no switch, no pencil); «TT / Test Testov / test@agroshefa.az / Terbiyesiz adamdir · Mühasib» with the
  switch «Aktivdir — söndürsən girişi bağlanar (hesab silinmir)» and pencil; «QA-S Mühasib Aysel · QA-SEZON · verir,
  qəbul edir»; every «İşçi qeydi» «—» (no name match in the owner data).
- Matrix columns «Sahib, Operator (briqadir), Aqronom, Baxış, Mühasib, QA-Rol, QA-S Baxış»; İdarə paneli: ✓ · · ◐ ◐ · ◐
  with tooltips; a cell click changes nothing.
- Aqronom modal 880×673 (350×691 at 390); Texnika Baxır → «… Aqronom · Texnika: görmür → baxır (yalnız oxu)», Tam →
  «baxır (yalnız oxu) → tam», Tam again → no new audit / toast, Görmür → «tam → görmür»; toast «Yadda saxlanıldı»;
  Escape keeps it open. Mühasib modal ends with the used note, QA-Rol with «Rolu sil» → ««QA-Rol» rolu silinsin?» «İmtina»
  «Bəli, sil»; İmtina restores «Rolu sil» (not confirmed).
- «Yeni rol» 420×266, «aqronom» → toast ««aqronom» adlı rol artıq var.», modal stays.
- «Yeni istifadəçi» 880×623: role options as §3, scope «Bütün bağlar, Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ,
  QA-SEZON, QA-SEZON-2»; «qamap» → green, save → «E-poçt düzgün deyil — giriş açarıdır, məs. ad@agroshefa.az»; «@x.az»
  same; «SAHIB@agroshefa.az» and the name «Zaur Əliyev» → «Bu e-poçt və ya ad artıq var — dublikat yaradılmadı.»; valid →
  «Yadda saxlanıldı», audit «— → istifadəçi: QA Map İstifadəçi (qamap@agroshefa.az) · rol  · ».
- Switch off → toast «QA Map İstifadəçi deaktiv edildi — girişi bağlandı», key `sysusers|qamap@agroshefa.az`; on →
  «… aktivləşdirildi», key removed. Edit form «Redaktə — istifadəçi», no «Sil».
- Kassa: Sahib row → «Sahib həmişə icazəlidir — dəyişdirilmir.»; Kamran Vəliyev modal 880×448 (z 65): farm «Quba Bağı»,
  system-user note, lock box; «Pul verir» → «Kamran Vəliyev — Quba Bağı: pul vermə icazəsi verildi» / «… alındı»; lock →
  «Kamran Vəliyev — dövr kilidi həvaləsi verildi»; Escape keeps it open.
- Read-only Mühasib: rows without switch / pencil (badge «aktiv»), no «Yeni rol», no column pencils; kassa click →
  «Kassa icazəsini yalnız Sahib dəyişə bilər.».
- Not verified live: the edit e-mail clash, the «qeydə bax» link, deleting a role, «Baxış» deletion, a non-Sahib writer
  pressing «Yeni istifadəçi», sign-in of a deactivated account ([[Auth Logic]] checks it).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the effective permissions of the current user (AN-12) and the role ×
module matrix with editable roles (AN-12; audit AR-31 «nav must follow effective permissions»); the user list with
status, e-mail uniqueness (across all accounts, case-insensitive) and the «İşçi qeydi» link (new need); deactivation and
its sign-in block (backend auth, R-21); the cash-permission flags per person × farm × direction and the period-lock
delegates (AN-91, AN-116, AN-107); role deletion guard «role in use» (new need); the default permissions of a new role
(new need). Pure input checks may stay in the form: required name / e-mail, an «@» format check, role name length.
