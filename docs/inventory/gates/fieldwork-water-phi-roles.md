# Gate: fieldwork-water-phi-roles

Date: 2026-11-09
Checked: owner answers Q30 b, Q37 b (`MORNING_QUESTIONS.md:71-72`); prototype P:8587-8588 (`_canWriteView`, `_cwCur`),
P:15303-15329 (detail water, PHI); app `/field-work` entry detail (Sİ-018 irrigation without water, Sİ-017 with water,
Sİ-027 PHI harvest); widths 1280 / 390; roles Sahib (tests), Menecer, Operator, Baxış live (Mühasib and Aqronom have
no Sahə işləri, `src/features/auth/permissions.ts:18-22`); owner data not needed (rows judged against the owner answer)
Result: pass

Round 1 of 2. Open findings: one nit.

## How it was checked

- `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/water-phi.mjs <width> <email> [act]`
- `npx vitest run src/test/fieldWork.test.tsx src/test/finance.test.tsx src/shared/ui/Toaster.test.tsx`: 3 files,
  232 tests passed (includes every test the inventory names).

## Behaviour table, live

| row     | measured                                                                                                                                                                                                                                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1 | Menecer 1280 and 390: Sİ-018 buttons `["Su faktını yaz","Bağla"]`; with `act`, 2 h saved, the detail then reads «Su: Göl №1 · 2 saat» + «Su faktını düzəlt»; Sİ-017 (stored fact) `["Su faktını düzəlt","Bağla"]`                                                                                                                                                         |
| for I-2 | Operator 1280 and 390, Baxış 1280: Sİ-018 «Su yazılmayıb — göl qalığı …» as text, buttons `["Bağla"]`; Sİ-017 `["Bağla"]`                                                                                                                                                                                                                                                 |
| for I-3 | test «Q30 b: the Operator reads the water fact but cannot write it; the API refuses» (403) green; mock guard `MANAGERS` at `src/mocks/handlers/fieldWork.ts:1314` (const `:27` = OWNER, MANAGER)                                                                                                                                                                          |
| for I-4 | Menecer 1280 and 390: Sİ-027 `["Partiya həll edildi","Bağla"]`; reason «abcd» → alert «Səbəb yazın (ən azı 5 simvol) …»; «Partiya ayrıca satıldı» → `["Geri al","Bağla"]`, text «… HƏLL EDİLDİ: Partiya ayrıca satıldı (Tural Quliyev, 09.11.2026)»; «Geri al» + confirm → `["Partiya həll edildi","Bağla"]`. Operator 1280 / 390 and Baxış 1280: Sİ-027 `["Bağla"]` only |
| for I-5 | PUT and DELETE both `guard(request, MANAGERS)` (`src/mocks/handlers/fieldWork.ts:1278`, `:1301`); API 403 for the Operator in the test                                                                                                                                                                                                                                    |
| for I-6 | test «Q30 b keeps the «Tamamla» path …» green; complete handler `guard(request, PLANNERS)` (`:1012`)                                                                                                                                                                                                                                                                      |

Other entry points that read the same rule: `water.write` / `water.correct` / `phi.resolve` appear only in
`EntryWaterBlock.tsx:63-64` and `EntryPhiBlock.tsx:100` (grep), both fed from `permissions.ts:17`, `:19`. Page width
at 390: `scrollWidth 390 = clientWidth 390`. Console: only the 401 of the refresh probe before the sign-in.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                          | prototype                                    | app                           |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ----------------------------- |
| G-1 | nit      | Prototype lines in the inventory: I-1 cites P:15313 «(S M O)», which is the PHI reason check (`rs.length<5`); the detail water gate is P:15315 (`dwCan = dIsIrr && _cwCur && !lockBad`, `_cwCur` P:8588). I-6 cites P:4827, which is `</sc-if>` of the material block; the «Tamamla» water fields are P:4911 (markup) and P:15153-15161 (logic). | `sed -n` of P:4827, P:4911, P:15313, P:15315 | inventory I-1, I-6 (doc only) |

Not verified: the role rule red before the code (needs the old code); the period-lock part of `dwCan` (not in this
slice).

Result: pass
