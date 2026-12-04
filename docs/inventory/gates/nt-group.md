# Gate: NT - open gate nits of BF, BF1x, FX5, DS, AG (group gate, round 1)

Date: 2026-12-04
Checked: one fresh checker on `scripts/parity/gates/nt/BRIEF.md`, 10:46 - 11:01 AST (wall time about 15 min); scripts
`scripts/parity/gates/nt/r1-mock.mjs`, `r1-proto.mjs`, `r1-real.mjs`, outputs `scripts/parity/gates/nt/out/r1-*.txt`.
Inventory `docs/inventory/drafts/nt-gate-nits.md` NT-1 .. NT-33 (table, «NT1 build», «NT2 build»), commits `16e92b05`
(NT3 docs), `381c46c7` (NT1), `0cdcf0de` (NT2); working-tree `src/` diff is line endings only
(`git diff --ignore-cr-at-eol --stat -- src/` empty). Prototype `sources/agri FMS.dc.html` P:38-39, P:285-287, P:2683-2686,
P:6255, P:7777-7778, P:9512-9513, P:16791 read; live with the owner export `agri-data-2026-11-03.json` as `qa-baxis@`
and `qa-muhasib@` on Reyestr › Tənzimləmələr (`r1-proto-390.txt`; 1280 tab click failed, `r1-proto-1280.txt`). App mock
5173 at 1280 / 390: `baxis@` banners on the ten pages + `/registry/config` (`r1-mock-banner-*.txt`), `baxis@` `/alerts`
(`r1-mock-alerts-1280.txt`), `sahib@` kvartal wizard NT-7 / NT-8 with and without a held `GET /v1/varieties`
(`r1-mock-wizard-*.txt`), Sortlar import NT-6 / NT-9 (`r1-mock-import-*.txt`). Real backend 5180: one `sahib@shoomla.az`
login, 1280 then 390, in-app navigation only, no write sent (`r1-real.txt`). Tests: `nt1ReadOnlyBanner`, `nt2GateNits`,
`bf3TaraCreditParty`, `fx3bP1Fixes`, `bf1cVarietiesImport`, `fx5cGeometryLossSalary` 6 files / 67 passed
(`r1-vitest.txt`); `npm run i18n:check` ok, 5067 keys (`r1-i18n.txt`). e2e before the gate 42 / 42
(`scripts/parity/nt/out/e2e-pre-gate.txt`).
Result: pass

Overall: 0 bug, 0 risk, 4 nit, 0 q (open owner questions stay as filed: Q647 for NT-3 / NT-24, Q657 for NT-28, Q702
for NT-6).

## Findings

| id  | severity | inventory row                      | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | evidence                                                                                                                                                                                                                    |
| --- | -------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | NT-10 (split of the neutral tone)  | The split is right for the «Bütün bağlar» banner (its own frame P:2683-2686: flex-start, pad 10px 13px, 14px icon #94a3b8, 12px text) but not for `SettingsView.tsx:120`. On Reyestr › Tənzimləmələr a non-writer (`baxis@`) gets no role banner, only the neutral note «Tənzimləmələri yalnız Sahib yazır…» in the old frame (flex-start, pad 10px 13px, border #f1f5f9, text #64748b, eye 14px, 984x40.8 / 362x59.5). The prototype shows the P:286 shell banner on that tab too: `roBannerHas` is per view, not per tab (P:16791 `!_cwCur && !isExportView && view!=='dashboard'`), measured for Baxış and Mühasib on «Tənzimləmələr» (362x50, pad 9px 12px, border #e2e8f0, text #475569, centred). Fix: give that note `tone="readOnly"` (its app text can stay: it names the Sahib-only rule).                                                                                                                                                                                                                                                                                                 | `r1-mock-banner-1280.txt` / `-390.txt` «B /registry/config»; `r1-proto-390.txt` «qaBaxis config», «qaMuhasib config»; `SettingsView.tsx:119-121`.                                                                           |
| G-2 | nit      | NT-10 (completeness)               | NT-10 says the banner is the same «on every module», but `/alerts` has none: `baxis@` on Xəbərdarlıqlar sees the list without the role banner, while the prototype shows the P:286 banner there for the Baxış user (builder's own measurement). `src/features/alerts` has no view-only check at all. Either add the banner (if the Baxış user's alerts view is view-only, as in the prototype) or record why not.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `r1-mock-alerts-1280.txt` «B /alerts banner: null»; `scripts/parity/nt/out/nt1-proto-1280.txt` «B Xəbərdarlıqlar» (984x35 at 266,148, the P:286 frame); grep `readOnlyRole` in `src/` lists ten callers, none in `alerts/`. |
| G-3 | nit      | NT-9, «Seen while measuring» (NT2) | The builder's side note is a real defect, same cause class as FX5 G-12, outside the NT-9 fix. `useUpdateParcelMutation` returns its refresh from `onSettled` (`useParcelMutations.ts:60-64`: farm land keys, the org keys, materials, and `['plantings', farmId]`, which holds the full `GET /v1/varieties` read, `plantingsApi.ts:62`, `:98-99`), and TanStack awaits `onSettled` before `mutateAsync` settles (`@tanstack/query-core` 5.105.0 `mutation.ts:391` success, `:441` error). So the wizard's refusal text, and on success the drawer close, wait for every refetch. Measured: refusal text 188 ms (390: 168 ms) after «Yadda saxla»; with `GET /v1/varieties` held 4 s, 4 471 ms (390: 4 498 ms). The same awaited refresh stays in the journal import (`useFieldWorkMutations.ts:59-65` `onSuccess: invalidate`, `:24-38` `Promise.all`) and the opening-stock import (`useMaterialsMutations.ts:130-134` `onSettled: refreshAfter`), so NT-9 closed the wait for the catalogue imports only. A fix must keep the 409 path fresh (await only the parcel's own detail, start the rest). | `r1-mock-wizard-1280.txt` / `-390.txt` «W gap», «W gapSlow» (`GET /v1/varieties 40..4080`); code lines as cited. Journal / stock import waits: code read, not measured live.                                                |
| G-4 | nit      | NT-6, Count, NT-2 (docs)           | The inventory says the NT-6 owner question is «not filed in `MORNING_QUESTIONS.md`» (NT-6 row :93, Count :126-127), but Q702 is filed there (`MORNING_QUESTIONS.md:4705-4717`, Default a, Built a NT2) - in the working tree only, not in a commit yet. The wiki still names the button «Təchizatçını yaz» (`wiki/modules/Finance.md:683`, `wiki/questions/Open Questions.md:277`); due in the NT wiki ingest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `git diff --ignore-cr-at-eol MORNING_QUESTIONS.md` (Q701, Q702 added, uncommitted); grep «Təchizatçını yaz» in `wiki/`: 2 hits, in `src/`: 0.                                                                               |

## Holds (measured)

- NT-10: the `readOnly` tone gives all ten banners the P:286 frame at 1280 and 390 as `baxis@`: 984x35 / 362x50,
  `align-items:center`, gap 8px, pad 9px 12px, margin -6px 0 14px, border 1px #e2e8f0, bg #f8fafc, radius 10px, 12.5px
  #475569, line height normal, eye 15x15 #64748b; 16 px under the element above where it has one, 14 px above the next,
  no overflow (`r1-mock-banner-1280.txt`, `-390.txt`), equal to the prototype (`nt1-proto-1280.txt` / `-390.txt` «B»).
  No other `Callout` caller changed: the NT1 diff touches only the ten `common.readOnlyRole` callers; the base and the
  neutral / info / success / warning / danger classes are byte-equal, and the non-readOnly icon class set is the same
  (`shrink-0 mt-px size-[14px]`). The three remaining no-tone callers are the two «Bütün bağlar» banners
  (`CatalogView.tsx:127-133`, `PartiesView.tsx:120-126`, own className for P:2683-2686) and `SettingsView.tsx:120` (G-1).
- NT-11 n-a: right. P:38-39 gives every `.agri-modal-card` first child `border-bottom:1px solid #eef2f7;
padding-bottom:10px` and the last child a top line; prototype «Tövsiyə görülüb?» head 332x31 bb 1px rgb(238,242,247),
  footer bt the same; the app's card the same (`nt1-proto-modal-1280.txt`, `nt1-app-modal-1280.txt`). Left as recorded:
  20 px above the buttons vs 16 (card 400x245.5 vs 241.5), the AG closeout's accepted leftover.
- NT-1 n-a: right. `mkSel` P:7777-7778 `none:(items.length===0&&!addShow)`, P:6255 prints «Tapılmadı.» only on `none`;
  the live typed «zzz» list holds only the add row (`nt1-proto-1280.txt` «P typed «zzz»»); the app's rule is the same
  (`SearchSelect.tsx:91`, `:217`).
- NT-4 n-a: right. `src/main.tsx:29` wraps the app in `StrictMode`; the double-effect code exists only in React's
  development client (`react-dom-client.development.js`: `doubleInvokeEffects` 6 hits, `StrictEffectsMode` 12;
  `react-dom-client.production.js`: 0 / 0, react-dom 19.3.1); the alert queries pass the abort `signal`
  (`alertsApi.ts:51-54`, `:69-72`). Real backend `r1-real.txt` «R /alerts mount»: the first summary + list pair
  `ERR_ABORTED`, then one of each answered: the dev remount pattern. (Production build not run: code path instead.)
- NT-5 n-a: right. Reached through the users screen without a seed change (`scripts/parity/nt/out/nt1-app-lock-1280.txt`
  L1 toast «dövr kilidi həvaləsi verildi», L3 row «Leyla Məmmədova dövr kilidini dəyişdi · — → 30.11.2026»).
- NT-2: az «Yadda saxla», en «Save» (`finance.expenseDetail.partyFix.save`); test T-6 asserts the accessible name
  (red `nt1-red.txt` «Təchizatçını yaz», green now). NT-33: no «Təchizatçını yaz» left in `src/`.
- NT-3: az «…, maaş hesablanması, dövr kilidi və təchizatçının sonradan yazılması.», en «…, the period lock and setting
  the supplier later.»; FX3b-7 asserts it; depends on Q647 (Default a, «Cavab:» blank, `MORNING_QUESTIONS.md:4213-4226`).
- NT-6: mock 1280 / 390: «Heyva G · Heyva — məhsul «Heyva» deaktivdir», lower-case «heyva» the same, «Banan» «naməlum
  məhsul «Banan»», «Aktiv G · Alma» YENİ; «Yaz — 0 qeyd» (all-or-nothing write, Q160 b). Prototype P:9512-9513 accepts an
  off product (no `regOff` filter): the app's refusal is the backend's rule, put to the owner as Q702 (Default a).
- NT-7: refused save on f1k2 (no sections) goes to «Addım 3 / 4» with the Q656 text, no gap input, no overflow at
  1280 / 390 (`r1-mock-wizard-*.txt` «W gap»); `wizardErrors.ts:135` only adds `sectionGap && !hasSections` to the step
  branch, `ParcelWizard.tsx:159` passes `form.getValues('hasSections')`. Escape keeps the wizard open: by design
  (`ParcelWizard.tsx:237` `closeOnEscape={false}`, owner OQ-18 b) - this explains the builder's real-run Escape note.
- NT-8: `POST /v1/parcels/preview` at 1e12 m spacing answers 422, no contract warning, «Növbəti» enabled (1280 / 390).
- NT-9: with `GET /v1/varieties` held 4 s, toast 362 / 371 ms and close 496 / 503 ms after «Yaz» (1280 / 390); a second
  click is refused (busy); the new row appears after the held read.
- NT-27: AN-368 (`docs/API_NEEDS.md:378`) and BR-139 (`BACKEND_REQUESTS.md:1550`, index `:1714`) exist.
- NT3 doc rows NT-12 .. NT-22, NT-32: every recorded grep re-run gives the «after» count (NT-12 0, NT-13 2, NT-14 0
  files, NT-15 0 + wiki 0, NT-16 0, NT-17 0/0/0, NT-18 0, NT-19 0, NT-21 0/0, NT-22 0, NT-32 0); S-9 and T-13 both
  `api-need` (BR-101 / BR-103). Spot checks: `schemas.ts:146` `NAME_MAX = 120`, `ImportModal.tsx:140-143` `isCurrent` /
  `writable`, `alerts.ts:598` `taraAlerts`, `:173` `demoAlerts`, `MORNING_QUESTIONS.md:83` N3 a,
  `bf2cAlertsFieldLand.test.tsx:143` `phi_sold`, `BACKEND_REQUESTS.md:1062` BR-101 / `:1095` BR-103, P:16879 alerts count,
  P:226-229 bell, `registry/importConfig.ts:72` «over 120 (Q168 a)»: all match their rows.
- Real backend (`r1-real.txt`): the eleven touched pages and a kvartal detail open at 1280 and 390 (detail at 1280 only),
  no role banner for the Sahib, no overflow, Sortlar «İmport» opens and closes; no contract / Zod warning; no write sent;
  the failed reads are the known pending routes (`REAL_BACKEND.md:124` `alerts/summary` `seen`; 404 / 422 of
  `parcels/groups`, `plantings/kpis`, `materials/stock-summary`, `finance/other-income`, …).

## Not verified

- Prototype Reyestr › Tənzimləmələr at 1280 (the tab click failed); 390 measured, and the banner rule is per view, not
  per width (P:16791).
- The «Bütün bağlar» neutral banners not re-measured live (code unchanged by NT1, see Holds).
- NT-2 / NT-3 texts not opened live (no party-less credit record / archived farm reached); i18n and tests only.
- G-3: the journal and opening-stock import waits read from code, not measured; NT-8 save path at a huge spacing not
  tried.
- Real backend: kvartal detail at 390 (link click timed out); NT-6 / NT-9 dry run and NT-7 refusal not run (no write;
  builder: `POST /v1/imports/varieties` 404, BR-101).
- NT-4 production build not run (`npm run build` skipped; React production client read instead). Full vitest not run (6
  NT files only).
