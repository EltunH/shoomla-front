# LT settings - fate table (owner 2026-12-20, Phase LT)

Scope: `src/features/auth` (login, forgot / set password), `src/features/exports` (export drawer),
`src/features/farm-scope` (switcher, farm create dialog, archived notice), shell header (`src/app/layout/TopBar.tsx`,
`AppLayout.tsx`). No farm / profile settings page exists in the customer app (`src/app/router.tsx`, `src/pages/`).
Test: `src/test/ltSettingsText.test.tsx`. Live: `scripts/parity/lt/settings-check.mjs`.

| Row   | Key                                                                                     | az text                                                                   | file:line (before)                                            | Fate    | Reason                                                                       |
| ----- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------- |
| SET-1 | `auth.loginSubtitle`                                                                    | Hesabınıza giriş edin                                                     | `auth/components/LoginForm.tsx:101`                           | removed | repeats the h1 «Daxil olun»; key deleted az + en                             |
| SET-2 | `exports.subtitle`                                                                      | Sistem mövcud datadan hesabatı özü çıxarır                                | `exports/components/ExportDrawer.tsx:115`                     | removed | drawer description that restates the title; key deleted az + en              |
| SET-3 | `exports.hint_one/_other/hintUnknown/hintCapped` (suffix)                               | «İxrac et» faylı yükləyir.                                                | `ExportDrawer.tsx:169-172`                                    | removed | usage instruction; the type, scope and row count stay                        |
| SET-4 | `exports.note`                                                                          | Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx ... | `ExportDrawer.tsx:175`                                        | «i»     | file format fact, once, in the count box «i»; backend-stage sentence dropped |
| SET-5 | `auth.forgotText`, `auth.sentText`, `auth.setPassword.*`                                | parol / bərpa mətnləri                                                    | `ForgotPasswordFlow.tsx`, `SetPasswordFlow.tsx`               | kept    | password / security notices (brief)                                          |
| SET-6 | `auth.footer`, `auth.brand*`                                                            | © {{year}} Shoomla, brand panel                                           | `AuthLayout.tsx`                                              | kept    | legal line; brand panel is the login page itself                             |
| SET-7 | `shell.farmCreate.note`                                                                 | Bağ yaradılandan sonra ilk kvartalı ...                                   | `farm-scope/components/FarmCreateDialog.tsx:139`              | kept    | dialog body hint about the next step, not a title repeat                     |
| SET-8 | `shell.farmKind`, `shell.allFarmsKind`, `shell.archivedFarmNotice`, `auth.supportBar.*` | switcher kind, archived notice, support bar                               | `FarmSwitcher.tsx`, `ArchivedFarmNotice.tsx`, `AppLayout.tsx` | kept    | data / status / a notice that asks to act                                    |

Live 2026-12-21 (`settings-check.mjs`): overflow 0 at 1280 and 390 on login and the drawer; the «i» opens at
x 1012..1272 (vw 1280) and x 122..382 (vw 390).
