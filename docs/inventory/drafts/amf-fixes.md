# AMF - AM group gate nits G-5 and G-8

Status: draft (built 2026-12-04, fix slice AMF of group AM; gate `docs/inventory/gates/am-group.md` round 1 pass)

Sources: `docs/inventory/gates/am-group.md:38` (G-5), `:41` (G-8); NT gate G-3 fix `79039938` (the pattern: await only
the read the next screen needs, start the rest unawaited); `docs/questions/am.md` Q708 (a built, button off until
`carrySeasonId`, AN-380 / BR-151); backend `finance/models/maya/maya-response.dto.ts:159-177` (`eventId` null for
material and some TARA rows, `workEntryId` nullable, no season on CARRY rows).

## Behaviour table

| id    | input / action                                                                                           | expected result                                                                                                                                                         | source                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| AMF-1 | Reyestr › Tənzimləmələr, Sahib, fuel tolerance «7» + blur while `GET /v1/auth/me` (another read) is held | toast «Yadda saxlanıldı» and the field shows 7 (save check gone) before that read answers                                                                               | G-5; `farmSettings.ts` `onSettled`; `SettingControls.tsx` `TypedSetting.save`              |
| AMF-2 | Torpaq «TERMİNOLOGİYA», Sahib, «Kvartal» click while `GET /v1/auth/me` is held                           | toast «Yadda saxlanıldı», the button reads «Parsel» and is enabled again before that read answers                                                                       | G-5; `TermToggle.tsx` `toggle`, `disabled={inFlight.pending}`                              |
| AMF-3 | Xəbərdarlıqlar › Sahə period chips, Sahib, «Bu gün» while `GET /v1/auth/me` is held                      | toast «Norma-altı dövrü: Bu gün», the chips enabled again before that read answers                                                                                      | G-5; `AlertsView.tsx` `PeriodRow`                                                          |
| AMF-4 | guard: «Kvartal» click while `GET /v1/farm-settings` is held                                             | no toast and the button stays busy for 1.5 s (the farm's own settings read is still awaited: the toggle and the terms show the new name with the toast); release: toast | G-5 «await only the read the next screen needs»; `useTerm.ts:21` reads the settings detail |
| AMF-5 | Maya izahatı, a CARRY_IN line without `carrySeasonId` (the real backend today)                           | «Tam qeydə bax» stays off and its `title` says why: «Sezon keçidinin sezonu backend-dən hələ gəlmir»                                                                    | G-8; `MayaExplain.tsx` `openerOf` / `LineDialog`; Q708 Built line; AN-380 / BR-151         |
| AMF-6 | the same for a CARRY_OUT line                                                                            | the same title                                                                                                                                                          | G-8                                                                                        |
| AMF-7 | a MATERIAL line without `workEntryId`                                                                    | off, title «Bu material sərfinin iş qeydi göndərilməyib»                                                                                                                | G-8 «any other source with no target»; DTO `workEntryId` nullable                          |
| AMF-8 | an EVENT line without `eventId`                                                                          | off, title «Bu sətirin qeydi göndərilməyib»                                                                                                                             | G-8; schema `eventId` nullable                                                             |
| AMF-9 | a line with a target (CARRY with season, MATERIAL with entry, EVENT, FUEL, TARA)                         | enabled, no title (as before)                                                                                                                                           | AM2 T4 tests                                                                               |

Disabled-button reason pattern of the app: a native `title` on the disabled button
(`ExpenseCards.tsx:134-135` «Maaşı hesabla» → `finance.salary.pickFarm`); the same is used here.

Callers of `useUpdateFarmSettingsMutation` (all checked): `SettingsView.tsx:165` (RS4a / RS4b rows, BW8d5, AM5 fuel
tolerance: they show the full settings, written by `onSuccess` `setQueryData` and refetched awaited), `TermToggle.tsx:29`
(reads the settings detail: awaited), `AlertsView.tsx:212` (the window from the full settings; the alerts list re-reads
on its own key change and the global `MutationCache.onSuccess`). Every other read is still refetched, unawaited.

## Build evidence

- Code: `src/features/farm-scope/api/farmSettings.ts` `useUpdateFarmSettingsMutation` `onSettled` starts the full
  refresh unawaited and returns only the farm's settings detail + full refresh (`cancelRefetch: false` joins the started
  fetches); `src/features/finance/components/MayaExplain.tsx` `LineDialog` gives the off «Tam qeydə bax» a `title` per
  source (carry / material / event); keys `finance.maya.explain.line.noTarget.*` in az + en (`npm run i18n:check`: en ok,
  5448 keys, `scripts/parity/am/out/amf-i18n.txt`).
- Tests `src/test/amfGateNits.test.tsx` (5): red before the code `scripts/parity/am/out/amf-red.txt` (AMF-1, AMF-2,
  AMF-3: the toast waited for the held `/v1/auth/me`; AMF-5 .. AMF-9: no title); AMF-4 is a guard, green before and
  after (it pins the read that stays awaited). Green with the related files (am2 Maya source, am5 tolerance, LF1 toggle,
  BF2a alerts, RS4a settings): 6 files, 89 tests, `scripts/parity/am/out/amf-green.txt`.
- Live on the mock 5173 (`scripts/parity/am/amf-app.mjs`; extra handlers go into the page's own MSW worker, page.route
  does not see its answers): `out/amf-live-1280.txt`, `out/amf-live-390.txt`. Fuel tolerance 2 → 7: PATCH 200 at +45 ms,
  both farm-settings reads +84 ms, toast +107 ms, the held `/v1/auth/me` answers +3088 ms; the field shows 7; set back
  to 2. Term toggle «Kvartal»: toast +127 ms, `/v1/auth/me` +3072 ms; the button reads «Parsel», enabled; set back.
  390 the same order. Carry in / carry out / material lines without a target: disabled, `cursor: not-allowed`, title as
  AMF-5 .. AMF-7, no horizontal overflow (1280/1280, 390/390). The one console 401 is the refresh before login (also in
  `out/am1-app-mock-1280.txt`).
- Not changed (same pattern, outside G-5's hook): `useSetSalaryStartMutation` and `useSetInitialInvestmentMutation`
  (`farmSettings.ts`) still return `invalidateQueries()` from `onSettled`.
