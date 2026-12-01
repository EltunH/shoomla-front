# Inventory: registry - «Tənzimləmələr» tab frame, save mechanics, «Bağ & Torpaq defaultları», «Aqro nəzarət hədləri», «Xəbərdarlıq hədləri» (group RS, slice RS4a, audit AR-02 part 2)

Status: draft
Scope: group RS (registry part 2), slice RS4a, audit AR-02 part 2 (`docs/AUDIT_2026-11-03.md:170`, «Tənzimləmələr» is one of
the 11 missing Registry sections). RS4a builds the settings tab (`registryTab==='config'`): the tab entry and route, the
page frame (one column of section cards, no list, no search, no primary), the row frame and the three controls (number
input with the ✓ button, level-name segment with input, option segment), the save mechanics (blur / ✓, audit, toast),
the read-only form of every row, and the rows of three sections: «Bağ & Torpaq defaultları» (start point, row spacing,
level 2 / level 3 names), «Aqro nəzarət hədləri» (dose and norm thresholds per orchard), «Xəbərdarlıq hədləri» (lease,
tara, fuel, lot, below-norm window). RS4b (`registry-settings-pay-rs4b.md`) has «Əmək & Ödəniş» (pay period, pay day,
salary start month and its confirm modal) and the «Brauzer yaddaşı» card. Not here: the «Sistem» group head of the
sub-nav and the users tab (RS3), the period lock (finance, `PeriodLockDialog.tsx`, built), the land page terminology
toggle (audit LND-13, land).
RS4a has 33 element rows (above the ~15-20 slice size): the rows are 11 instances of three controls that share one
save path, so a further split would only separate the control from its rows. If the owner wants it smaller: RS4a1 frame

- save mechanics + «Bağ & Torpaq» (S-1 .. S-19), RS4a2 thresholds (S-20 .. S-33).
  Prototype: P:2750-2826 (markup: column, storage card RS4b, section cards, rows, controls, hint line), P:285-287
  (read-only banner); logic P:6963 (state defaults), P:7593 (persisted keys, `||undefined`), P:7756 (`pctOf`),
  P:8440-8450 (load: blank values dropped), P:9959-9995 (dirty, prev, `_cfgAud`, `_cfgNum`, `_cfgPctF`, `_cfgTerm`,
  `_cfgSeg`), P:9996-10007, P:10016-10024 (sections and rows), P:10061-10063 (read-only rows, no section nav),
  P:7136-7139, P:8613-8614, P:2680 (tab, sub-nav, phone select), P:16755-16758, P:16791 (title, subtitle, no primary);
  readers P:7925, P:8823-8843, P:15053-15107, P:15127-15145, P:15242, P:17043, P:10678, P:14751-14757, P:11462-11559,
  P:14739-14740, P:11275, P:14722-14723, P:12312-12322, P:14350-14351, P:14764. Every P:line above was re-read in the
  2026-11-03 file on 2026-11-18.
  Map: `wiki/prototype/Registry Settings Logic.md` §1-§4 (`:19-125`), Live checks (`:143-166`), backend (`:168-174`).
  Map corrections found live are marked «map fix».
  Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS, repo `CLAUDE.md` «Group run order»)
  API: AN-23 (start point, row spacing), AN-12 (effective permissions), AN-90 (tara warning days), AN-111 (lot
  `defaultWarnDays`), AN-163 (stored dose / below-norm figures); proposed AN-new-RS4-1 .. AN-new-RS4-6 (section «Proposed
  API needs», not filed in `docs/API_NEEDS.md`). Backend spec: `sources/uploads/agri/texniki-hesabat/03-modullar/3.16-cross-cutting.md:26-27`
  (`farm_settings`, per orchard, owner 2026-09-30 §30), `:41` (PATCH Sahib, Menecer ⏳), `:58` (semantics), `:72`, `:74`
  (validation), `:147` (in code: `norm_pct` 1-99, `dose_pct` 1-1000; terminology, start point, row space, tara, lot, fuel
  not yet columns).

Draft convention (as the RC drafts, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line` (a shared part the slice reuses unchanged); every other row is `api-need` with the proposed AN it needs, or
`n-a` with evidence; the column `plan` says what the slice does (build / reuse / extend). The guard reads the first
five columns only; refs are re-read after the build.

## Live runs (2026-11-18)

Script (prototype served from `sources/` on 8090, owner data `agri-data-2026-11-03.json`, Sahib on Quba Bağı unless
named, a throw-away browser context per part): `scripts/parity/s3-rs/rs4-proto.mjs [width] [part]` with helpers
`scripts/parity/s3-rs/rs-h.mjs`; parts layout, inputs, terms, pct, seg, month, storage, roles, allfarms. Outputs
`scripts/parity/s3-rs/out/rs4-proto-1280-{layout,inputs,terms,pct,seg,month,storage,roles,allfarms}.txt` and
`rs4-proto-390-{layout,month,inputs,storage,roles}.txt`.

### Prototype, observed (live)

- L-1 Page (`rs4-proto-1280-layout.txt`): title «Tənzimləmələr», subtitle «Reyestr · Sistem», no header button (no
  primary, no İmport / İxrac), no banner for Sahib, no list card, no search; no horizontal scroll at 1280 or 390.
  Cards in one column at x 266 width 984 (1280) / x 14 width 362 (390), 14 px apart: «Brauzer yaddaşı» (Sahib only,
  RS4b), then `cfgsec-torpaq` «Bağ & Torpaq defaultları» (icon `trees`) 984×340, `cfgsec-aqro` «Aqro nəzarət hədləri»
  (`sprout`) 984×228, `cfgsec-emek` «Əmək & Ödəniş» (`wallet`, RS4b), `cfgsec-xeber` «Xəbərdarlıq hədləri» (`bell`)
  984×426. Card border #e2e8f0, radius 14, white; head 44 high, padding 13px 20px, bottom border #f1f5f9, gap 9, title
  14px / 700 #0f172a.
- L-2 Rows: padding 14px 20px, bottom border #f8fafc, gap 20, wrap; 67 high (one-line description) to 100 (dose);
  label 13px / 600 #0f172a; description 11.5px #94a3b8, line 17.25px, max-width 460, margin-top 3; control column x 989,
  min 240, max 420. At 390 the control drops under the text (row 360 wide, 123-175 high; control at x 35).
- L-3 Number input: `type=text`, class `tnum`, 240×33, 12.5px, border #e2e8f0, radius 8, padding 8px 10px; values and
  placeholders: «Kənd tərəfi» / «məs. kənd tərəfi», «3.8» / «2.2», «20» / «20», «20» / «20», «180» / «180», «30» /
  «30», «2» / none, «90» / none. The hint line under every control is empty (no «defolta qaytar» anywhere).
- L-4 Level names: segment «Kvartal» (on, #16a34a white, 64×28) / «Parsel» (white #64748b, 59×28), 11.5px / 700,
  padding 7px 12px, box border #e2e8f0 radius 9; input 150×33 «Kvartal», placeholder «öz adını yaz…» (no `tnum`); hint
  «default: Kvartal» 10.5px / 600 #cbd5e1. Level 3: «Seksiya» / «Blok», «default: Seksiya».
- L-5 Number save (`rs4-proto-1280-inputs.txt`, same at 390): every typed value is kept and stored as typed: '' → audit
  «Tənzimləmələr · dəyişdirildi · İcarə bitmə xəbərdarlığı: 180 → —», field empty, placeholder 180; «0» stored; «-3»
  stored; «abc» stored; «12.5» stored; «1,5» stored; each blur toasts «Yadda saxlanıldı» (success). The ✓ (30×30,
  #16a34a, radius 8) shows while dirty and goes after the save. The same value again («180» over «180»): no ✓ (no
  change event) but the blur still audits «1,5 → 180» (stale previous value) and toasts.
- L-6 Focus + Tab without typing: one audit «İcarə bitmə xəbərdarlığı: 1,5 → 180» and a toast; tabbing on through
  «Kənar tara …» adds «Kənar tara xəbərdarlığı: 30 → 30» (3 audits for 2 Tabs, incl. «Yanacaq sayım toleransı: — → 2»).
  Enter while dirty: nothing saved, ✓ stays (stored 180, field 190). Escape: nothing. ✓ click: exactly one audit
  «180 → 190».
- L-7 Empty then reload (same tab, the seed not re-applied): before the reload `cfgLeaseDays`, `cfgStartPoint`,
  `cfgRowSpace` are absent from the stored data and `cfgTaraDays`, `cfgFuelTol`, `cfgLotDays` are '' (map fix: only
  the first three go through `||undefined`, P:7593); after the reload every field shows the default: «180», «Kənd
  tərəfi», «2.2» (the owner's 3.8 is gone), «30», «2», «90» (P:8446-8449 drop blank values).
- L-8 Level names (`rs4-proto-1280-terms.txt`): chip «Parsel» → stored `{l2:'Parsel', l3:'Seksiya'}`, toast «Yadda
  saxlanıldı», audit «Reyestr · dəyişiklik · avto-qeyd: terminology, tənzimləmə» (map fix: the generic auto audit of
  module «Reyestr», not a «Tənzimləmələr» diff); the same chip again toasts and audits again (no guard, P:9989). The
  land page then reads «Bağlar, parsellar və onların sahəsi», «Parsel əlavə et», «8 parsel · 21,3 ha · 18 262 ağac».
  Typing «Sahə» changes titles at once (✓ shown); blur → stored «Sahə»; « » + blur → «Kvartal» (base); level 3 chip
  «Blok», then empty + ✓ → «Seksiya». The row label «Kvartal başlanğıc nöqtəsi» and its description keep «kvartal»
  under «Parsel» (static text, P:9998).
- L-9 Thresholds per orchard (`rs4-proto-1280-pct.txt`): Quba «15» → `cfgDozaPctF {f1:'15'}`, audit «Doza kənarlaşma
  həddi — Quba Bağı: 20 → 15»; '' → field shows «20» again (falls back to `cfgDozaPct`), stored `{f1:''}`; «abc», «0»,
  «-5» stored as typed. Şamaxı Bağı shows «20». «Bütün bağlar» shows Quba's «15» (the first orchard) and «25» writes all
  seven orchards `{f1 … uf1792578918311: '25'}`, audit «… — bütün bağlar: 15 → 25»; back on Quba «25».
- L-10 Below-norm window (`rs4-proto-1280-seg.txt`): «Son 7 gün» → toast «Norma-altı pəncərə: Son 7 gün», audit
  «Norma-altı pəncərə: Hamısı → Son 7 gün», stored «7»; the same chip again: no audit (P:9993 guard). Survives a reload.
  The Xəbərdarlıqlar page chips were not reached by the script (0 chips found; they show only when a below-norm line
  exists, P:14763).
- L-11 Read-only Mühasib (`rs4-proto-{1280,390}-roles.txt`): banner «Bu modulda rolunuz yalnız baxışdır — yazı
  düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.», no storage card, 0 inputs, values as 13px / 600
  text («Kənd tərəfi», «3.8», «Kvartal» + «default: Kvartal», «20», «180» …); the option rows (below-norm window, pay
  period, pay day) read «—» (map fix: `_cfgSeg` has no `v`, P:10061 falls back to «—»).
- L-12 Non-Sahib writer (1280 only): in the throw-away context «QA-Rol» got Reyestr «Tam» (audit «İstifadəçilər · icazə
  dəyişdi · QA-Rol · Reyestr: görmür → tam») and a user «QA Yazan Rol» with it; signed in, the tab shows the four
  sections without the storage card, inputs and chips; «İcarə …» «150» → stored, audit «180 → 150». At 390 the role
  modal pencil was not reachable by the script (timeout), so the phone writer run is missing.
- L-13 «Bütün bağlar» (`rs4-proto-1280-allfarms.txt`): no banner; every row keeps its control and writes (number rows
  write the global key, the thresholds every orchard, L-9).

### App today

Code read (2026-11-18), not run (the lead runs the only app check): the Registry has the party and catalogue tabs only;
`src/pages/RegistryPage.tsx:14-25` sends any other segment (so `/registry/config`) to `/registry/customers`;
`src/shared/config/routes.ts:47-53` `CATALOG_TABS` has no system tab. Settings data: `src/features/farm-scope/api/farmSettings.ts:16-26`
`farmSettingsSchema` per orchard (`GET /v1/farm-settings?farmId`): `terminologyL2`, `terminologyL3`, `lockDate`,
`updatedAt`, `defaultRowSpacingCm`, `defaultStartPoint` (AN-23); no write call except the lock (`PUT
/v1/farm-settings/lock-date`, `PeriodLockDialog.tsx:57`). Mock `src/mocks/handlers/farmSettings.ts` (GET, lock preview,
lock PUT), seed `src/mocks/fixtures.ts:123-167` (f1 «Kənd tərəfi» 220 cm, f2 «Parsel» / «Blok», «Yol tərəfi» 200 cm).
The thresholds are fixed numbers in the mocks: dose 20 % `src/mocks/materials.ts:547` (sent as `thresholdPct`,
`:614`), below norm «fact × 5 < median × 4» = 20 % `src/mocks/handlers/fieldWork.ts:618`, lease 180 days
`src/mocks/tenure.ts:10`, `:68` (the backend's fixed rule, 3.04 §7 «kilidli»), tara 30 days
`src/mocks/handlers/tara.ts:60`, lot 90 days `src/mocks/handlers/finance.ts:5115`. No fuel tolerance and no
below-norm window anywhere (Texnika and Xəbərdarlıqlar are `ModulePlaceholderPage`).

## Elements

| id   | element                                                                                                                                                                                                                      | prototype                         | status   | ref                                                  | plan                                                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1  | Tab «Tənzimləmələr»: last item of the «Sistem» group in the sidebar sub-nav, last option of the phone «Bölmə» select; route `/registry/config`; today redirected to customers                                                | P:8613-8614, P:2680, P:7136-7139  | built    | src/pages/RegistryPage.tsx:23                        | extend: a `config` segment (group head «Sistem» with RS3)                                                                                                             |
| S-2  | Title «Tənzimləmələr», subtitle «Reyestr · Sistem»; no primary, no İmport / İxrac, no list card, no search (L-1)                                                                                                             | P:16755-16758, P:16791, P:17101   | api-need | AN-new-RS4-1                                         | build: a settings view; reuse the page header frame                                                                                                                   |
| S-3  | Column of cards, gap 14; order storage card (Sahib, RS4b), «Bağ & Torpaq defaultları», «Aqro nəzarət hədləri», «Əmək & Ödəniş» (RS4b), «Xəbərdarlıq hədləri»; no section nav                                                 | P:2751-2753, P:2780, P:10063      | api-need | AN-new-RS4-1                                         | build                                                                                                                                                                 |
| S-4  | Section card: white, border #e2e8f0, radius 14; head padding 13px 20px, bottom border #f1f5f9, icon 16 #16a34a (`trees`, `sprout`, `wallet`, `bell`), title 14px / 700                                                       | P:2781-2784, P:9996-10024         | api-need | AN-new-RS4-1                                         | build                                                                                                                                                                 |
| S-5  | Row: label 13px / 600 #0f172a, description 11.5px #94a3b8 line 1.5 max 460; control column min 240 max 420; padding 14px 20px, border #f8fafc; wraps under the text at 390 (L-2)                                             | P:2786-2791                       | api-need | AN-new-RS4-1                                         | build                                                                                                                                                                 |
| S-6  | Number input: text, `tnum`, 240×33, 12.5px, border #e2e8f0, radius 8, padding 8px 10px; placeholder = the default (none for fuel and lot)                                                                                    | P:2792-2794, P:9973-9975          | api-need | AN-new-RS4-2                                         | build; input rules per RSQ-RS4-2 (Q337: backend ranges dose 1-1000, norm 1-99, 3.16-cross-cutting.md:147; fuel 0-100, 3.10-registry.md:153)                           |
| S-7  | ✓ button while the field is dirty: 30×30 #16a34a radius 8, icon `check` 15 white, title «Yadda saxla»; gone after the save                                                                                                   | P:2795, P:9966-9969               | api-need | AN-new-RS4-2                                         | build; busy while saving (owner request-buttons rule)                                                                                                                 |
| S-8  | Hint line under every control 10.5px / 600 #cbd5e1 (only the level names have text); «defolta qaytar» never shown (dead code)                                                                                                | P:2817-2820, P:9976               | api-need | AN-new-RS4-1                                         | build the level hints; «defolta qaytar» n-a per RSQ-RS4-2 (empty = default)                                                                                           |
| S-9  | Save on blur and on ✓: one write, audit «{label}: {old or —} → {new or —}», toast «Yadda saxlanıldı»; Enter does not save (L-6)                                                                                              | P:9972-9978                       | api-need | AN-new-RS4-2                                         | build per RSQ-RS4-3 (save only a change; Enter saves; Q338 source: save when dirty, 3.10-registry.md:117)                                                             |
| S-10 | No change still writes: focus + Tab audits «1,5 → 180» (stale previous value), «30 → 30» (L-6)                                                                                                                               | P:9975-9977                       | api-need | AN-new-RS4-2                                         | per RSQ-RS4-3 (default: nothing is sent)                                                                                                                              |
| S-11 | Empty value: field empty until a reload, then the default (L-7)                                                                                                                                                              | P:7593, P:8440-8450               | api-need | AN-new-RS4-2                                         | per RSQ-RS4-2 (default: empty = back to the default at once)                                                                                                          |
| S-12 | Read-only role: every control as text 13px / 600 #334155 (value or «—»), level hints kept; option rows read «—» (map fix L-11)                                                                                               | P:10061, P:2791                   | api-need | AN-new-RS4-5                                         | build; option rows show the current label (RSQ-RS4-6)                                                                                                                 |
| S-13 | Read-only banner «Bu modulda rolunuz yalnız baxışdır — …»                                                                                                                                                                    | P:285-287                         | built    | src/features/registry/components/PartiesView.tsx:112 | reuse `common.readOnlyRole`                                                                                                                                           |
| S-14 | Write roles: any role with Reyestr «Tam» (Sahib; a custom role, L-12); Mühasib / Baxış read; Operator / Aqronom no Registry                                                                                                  | P:8587, P:9746, P:7864-7878       | api-need | AN-new-RS4-5                                         | per RSQ-RS4-5 (Q340, source answer: Sahib and Menecer write, Mühasib and Baxış read, 04-rollar-rbac.md:141-146)                                                       |
| S-15 | «Kvartal başlanğıc nöqtəsi»: description «Yeni kvartal formasına avto düşür; mövcud kvartallara toxunmur.», placeholder «məs. kənd tərəfi», default «Kənd tərəfi»; label keeps «Kvartal» under another term (L-8)            | P:9998                            | api-need | AN-23                                                | build; the label and text carry the orchard's term (owner Q138 a, Q128)                                                                                               |
| S-16 | «Cərgə arası məsafə (m)»: «Yeni kvartal formasının başlanğıc dəyəri.», placeholder «2.2», default «2.2»                                                                                                                      | P:9999                            | api-need | AN-23                                                | build; app stores cm (`defaultRowSpacingCm`, farmSettings.ts:25): metres with a comma in the UI                                                                       |
| S-17 | «2-ci səviyyənin adı»: «Bütün başlıq və formalarda işlənir — hazır seçimi bas və ya öz adını yaz.», segment Kvartal / Parsel + input 150 «öz adını yaz…», hint «default: Kvartal» (L-4)                                      | P:10000, P:9987-9992, P:2804-2814 | api-need | AN-new-RS4-2                                         | build; value = `terminologyL2` of the orchard (farmSettings.ts:17)                                                                                                    |
| S-18 | Level name save: chip → stored at once, toast; typing renames every title live; blur / ✓ store the trimmed text or the base name when blank (L-8)                                                                            | P:9988-9992                       | api-need | AN-new-RS4-2                                         | build: titles follow after the save (useTerm reads the server); RSQ-RS4-3 for the same chip again                                                                     |
| S-19 | «3-cü səviyyənin adı»: «Boş qalsa «Seksiya» işlənir.», segment Seksiya / Blok + input, hint «default: Seksiya»                                                                                                               | P:10001                           | api-need | AN-new-RS4-2                                         | build; `terminologyL3` (farmSettings.ts:18)                                                                                                                           |
| S-20 | «Doza kənarlaşma həddi (±%)», description verbatim P:10004 («… Hər bağın öz həddi var — yuxarıdan bağı seçin; «Bütün bağlar»da yazılan dəyər hamısına tətbiq olunur.»), placeholder «20»                                     | P:10004, P:9980-9986              | api-need | AN-new-RS4-1                                         | build; backend `dose_pct` 1-1000 (3.16:147); description per RSQ-RS4-1                                                                                                |
| S-21 | «Norma kənarlaşma həddi (%)»: «Adambaşı məhsuldarlıq normadan bu qədər aşağı olanda səbəb məcburidir. Norma: Reyestr → Əməliyyatlar.», placeholder «20»                                                                      | P:10005                           | api-need | AN-new-RS4-1                                         | build; backend `norm_pct` 1-99 (3.16:147)                                                                                                                             |
| S-22 | Threshold per orchard: value of the orchard, else the global value, else «20»; audit label «{label} — {orchard}» (L-9)                                                                                                       | P:7756, P:9980-9986               | api-need | AN-new-RS4-1                                         | build: every setting is per orchard in the backend (owner §30, 3.16:26)                                                                                               |
| S-23 | «Bütün bağlar»: threshold shows the first orchard's value and a write goes to every orchard («… — bütün bağlar»); other rows write the global value (L-9, L-13)                                                              | P:9980-9984                       | deferred | OQ-2 (owner c: «Bütün bağlar» view only)             | per RSQ-RS4-1 (Q336: view only is a source answer, OQ-2 c)                                                                                                            |
| S-24 | «İcarə bitmə xəbərdarlığı (gün)»: «İcarənin bitməsinə bu qədər gün qalanda Xəbərdarlıqlarda siqnal yanır.», placeholder «180»                                                                                                | P:10018                           | api-need | AN-new-RS4-3                                         | build; the backend rule is a fixed 180 today (3.04 §7, `src/mocks/tenure.ts:10`): RSQ-RS4-4 (Q339: the row is the owner's D-09, `sources/wiki/Backlog arxivi.md:281`) |
| S-25 | «Kənar tara xəbərdarlığı (gün)»: «Tərəfə göndərilən tara bu qədər gündən çox qayıtmayanda Xəbərdarlıqlarda siqnal yanır.», placeholder «30»                                                                                  | P:10019                           | api-need | AN-90                                                | build; mock `TARA_DAYS` (tara.ts:60) reads the setting                                                                                                                |
| S-26 | «Yanacaq sayım toleransı (%)»: «Çən sayımında fakt ilə gözlənilən arasındakı fərq bu faizdən böyük olanda Xəbərdarlıqlarda siqnal yanır (fərq dəyəri FIFO ilə itki sayılır).», no placeholder, default 2                     | P:10020, P:6963                   | api-need | AN-new-RS4-3                                         | per RSQ-RS4-4 (reader Texnika not built; backend field `fuel_tol_pct` 0-100 exists, 3.10-registry.md:153)                                                             |
| S-27 | «Saxlama lotu xəbərdarlığı (gün) — DEFAULT»: «Yalnız YENİ lot formasının ilkin dəyəridir — hər lot öz həddini daşıyır (lot açılanda yazılır); konfiqin sonrakı dəyişməsi köhnə lotlara toxunmur (R-45).», no placeholder, 90 | P:10021, P:6963                   | api-need | AN-111                                               | build; `defaultWarnDays` of the lot form (finance.ts:5115) reads the setting                                                                                          |
| S-28 | «Norma-altı siqnal pəncərəsi»: «Norma-altı iş siqnallarının baxılan dövrü — Xəbərdarlıqlar tabındakı seçici ilə eynidir.», segment Bu gün 1 / Son 7 gün 7 / Son 30 gün 30 / Hamısı 0, default 7                              | P:10022, P:2804-2814              | api-need | AN-new-RS4-3                                         | per RSQ-RS4-4 (reader Xəbərdarlıqlar not built; owner §40: default 7, selectable, OWNER-QERARLAR-2.md:221)                                                            |
| S-29 | Option pick: the current option again does nothing; else stored, audit «{label}: {old} → {new}», toast «{label}: {new}» (label «Norma-altı pəncərə») (L-10)                                                                  | P:9993-9995                       | api-need | AN-new-RS4-2                                         | build                                                                                                                                                                 |
| S-30 | Option segment style: box border #e2e8f0 radius 9, buttons padding 7px 12px 11.5px / 700, current #16a34a white, others white #64748b, 28 high                                                                               | P:2806-2808                       | api-need | AN-new-RS4-2                                         | build                                                                                                                                                                 |
| S-31 | Settings are one value for the organisation in the prototype (terminology, start point, row space, lease, tara, fuel, lot, window); thresholds per orchard                                                                   | P:6963, P:7593, P:7756            | api-need | AN-new-RS4-1                                         | build per orchard (owner §30 «ayarlar bağ-bağdır», 3.16:26); not asked again                                                                                          |
| S-32 | Phone 390: same rows, control under the text, no horizontal scroll (L-1, L-2)                                                                                                                                                | P:2786                            | api-need | AN-new-RS4-1                                         | build                                                                                                                                                                 |
| S-33 | Audit rows of every save (module «Tənzimləmələr», level names the auto audit «Reyestr · dəyişiklik»)                                                                                                                         | P:9972, P:7596                    | api-need | AN-new-RS4-2                                         | backend writes the audit (field diff, 3.16:58)                                                                                                                        |

## Behaviour table (from the prototype source and the live runs; tests red first)

| row  | input / action                                             | prototype result                                                                                                     | P:line              |
| ---- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------- |
| B-1  | lease days '' + blur                                       | live: audit «180 → —», toast, field empty, placeholder 180; after a reload «180»                                     | P:9977, P:8446      |
| B-2  | lease «0»                                                  | live: stored «0», audit, toast                                                                                       | P:9977              |
| B-3  | lease «-3»                                                 | live: stored «-3»                                                                                                    | P:9977              |
| B-4  | lease «abc»                                                | live: stored «abc»; readers fall back to 180 (`_pnum` or 180, P:10678)                                               | P:9977, P:10678     |
| B-5  | lease «12.5» / «1,5»                                       | live: stored as typed                                                                                                | P:9977              |
| B-6  | the same value again («180» over «180») + blur             | live: no ✓, but an audit «1,5 → 180» and a toast                                                                     | P:9975-9977         |
| B-7  | focus + Tab without typing                                 | live: audit (stale previous value) + toast; Tab through the next field audits «30 → 30»                              | P:9977              |
| B-8  | Enter while dirty                                          | live: nothing saved, ✓ stays                                                                                         | P:2794              |
| B-9  | Escape while dirty                                         | live: nothing; value stays typed                                                                                     | P:2794              |
| B-10 | ✓ click                                                    | live: one audit (the click blurs first)                                                                              | P:9978              |
| B-11 | start point / row spacing / tara / fuel / lot '' and «abc» | live: audits «… → —», «— → abc»; stored as typed; fuel and lot show no placeholder                                   | P:9998-10021        |
| B-12 | every number field '' then a reload                        | live: lease, start point, row space absent; tara, fuel, lot ''; all show the default after the reload (L-7)          | P:7593, P:8440-8449 |
| B-13 | level 2 chip «Parsel»                                      | live: stored, toast «Yadda saxlanıldı», auto audit «Reyestr · dəyişiklik · avto-qeyd: terminology, tənzimləmə»       | P:9989              |
| B-14 | the same chip again                                        | live: toast and audit again                                                                                          | P:9989              |
| B-15 | level 2 typed «Sahə»                                       | live: titles change while typing, ✓ shown; blur stores «Sahə»                                                        | P:9990-9991         |
| B-16 | level 2 « » + blur                                         | live: «Kvartal» stored and shown                                                                                     | P:9991              |
| B-17 | level 3 '' + ✓                                             | live: «Seksiya» stored                                                                                               | P:9992              |
| B-18 | term «Parsel», land page                                   | live: «Bağlar, parsellar …», «Parsel əlavə et», «8 parsel · …»; the settings label still «Kvartal başlanğıc nöqtəsi» | P:8823-8843, P:9998 |
| B-19 | dose «15» on Quba Bağı                                     | live: `{f1:'15'}`, audit «… — Quba Bağı: 20 → 15»; Şamaxı still 20                                                   | P:9981-9983, P:7756 |
| B-20 | dose '' on Quba Bağı                                       | live: field shows 20 (global), stored ''                                                                             | P:7756              |
| B-21 | dose «abc», «0», «-5»                                      | live: stored as typed; reader: `pctOf` gives the text, the complete dialog parses it (code)                          | P:9981, P:15053     |
| B-22 | dose in «Bütün bağlar»                                     | live: shows Quba's 15; «25» writes all seven orchards, audit «— bütün bağlar»                                        | P:9980-9984         |
| B-23 | window «Son 7 gün»                                         | live: toast «Norma-altı pəncərə: Son 7 gün», audit, stored «7»; survives a reload                                    | P:9993-9995         |
| B-24 | the same window chip again                                 | live: no audit; code: no toast (early return)                                                                        | P:9993              |
| B-25 | window chip on the Xəbərdarlıqlar page                     | code: writes the same key, toast «Norma-altı dövrü: {label}», no audit; not driven (no below-norm line on Quba)      | P:14764             |
| B-26 | Mühasib (Reyestr baxır)                                    | live: banner, text values, option rows «—», no storage card                                                          | P:10061, P:285-287  |
| B-27 | a custom role with Reyestr «Tam»                           | live: writes every row; no storage card                                                                              | P:8587, P:7657      |
| B-28 | Operator / Aqronom                                         | code: no Registry nav (P:7864-7869; live in RC1 `rc1-proto-1280-nav.txt`)                                            | P:7864-7878         |
| B-29 | «Bütün bağlar»                                             | live: no banner; every control writes (global / every orchard)                                                       | P:9980, P:9403      |
| B-30 | double click ✓                                             | code: the first click saves and hides ✓; nothing for the second                                                      | P:2795, P:9978      |
| B-31 | failed request                                             | n-a in the prototype (local data); app: inline error, value back to the stored one, ✓ re-enabled                     | —                   |
| B-32 | 390                                                        | live: same rows, control under the text, no sideways scroll                                                          | P:2786              |

## Readers (what a settings change must reach; the builder live-checks each before the commit)

App (grep `useFarmSettingsQuery`, `useTerm(`, `defaultStartPoint`, `defaultRowSpacingCm`, `thresholdPct`,
`defaultWarnDays`, `TARA_DAYS`, `EXPIRING_DAYS`):

- Level names: `src/features/farm-scope/hooks/useTerm.ts:17-34` (per orchard, base name when blank); 55 component
  files call `useTerm(` (e.g. `src/app/layout/TopBar.tsx:25`, `src/features/land/components/LandView.tsx:23`,
  `ParcelTable.tsx:144`, `src/features/field-work/components/JournalCard.tsx:76`, `src/features/finance/components/CostPriceView.tsx:65`,
  `src/features/exports/components/ExportDrawer.tsx:50`). A save must invalidate `farmSettingsKeys.detail(farmId)`
  (`farmSettings.ts:58-60`) so they rename.
- Start point, row spacing: `src/features/land/components/ParcelWizard.tsx:79-116` (prefill only for a new parcel,
  not while the field is dirty), `src/features/land/components/wizard/StepPlace.tsx` (being edited by another agent,
  not read for lines), `ParcelDetailView.tsx:174` (settings query).
- Dose threshold: `src/features/field-work/components/CompleteDialog.tsx:1305`, `:1374` (`dose.thresholdPct` of the
  complete preview; mock `src/mocks/materials.ts:547`, `:614`); stored limit on the line `src/mocks/handlers/fieldWork.ts:1576`
  (old lines keep their own limit, 3.16:58).
- Norm threshold: `CompleteDialog.tsx:389` (`norm.belowNorm` from the preview; mock fixed 20 % at
  `src/mocks/handlers/fieldWork.ts:618`).
- Lease days: `src/features/land/components/ParcelAttributes.tsx:145-162` (banner from the backend), mock
  `src/mocks/tenure.ts:10`, `:68`.
- Tara days: `src/features/materials/components/TaraBalance.tsx:126`, `:150` (`isWarn`), mock
  `src/mocks/handlers/tara.ts:60`, `:106`, `:129`.
- Lot days: `src/features/finance/components/StorageLotForm.tsx:86` (`defaultWarnDays`), mock
  `src/mocks/handlers/finance.ts:5115`.
- Fuel tolerance, below-norm window: no app reader (Texnika, Xəbərdarlıqlar not built).

Prototype readers (map §4): `_kvFormDefault` P:7925 (start point, row space; '' → defaults), `tt` P:8823-8843 (terms),
dose P:15053-15107, P:15242, P:17043, norm P:15127-15145, lease P:10678, P:14751-14757 (`_pnum` or 180), tara
P:11462-11559, P:14739-14740 (> 0 else 30), fuel P:11275, P:14722-14723 (≥ 0 else 2), lot P:12312-12322 (> 0 else
90), window P:14350-14351, P:14764.

## Proposed API needs (to file in `docs/API_NEEDS.md` with the build; not filed by this draft)

- AN-new-RS4-1 Settings read per orchard (extends AN-23; backend `farm_settings`, 3.16:26-27, `:147`): `GET
/v1/farm-settings?farmId` adds `dosePct`, `normPct` (columns exist: `dose_pct`, `norm_pct`), `leaseWarnDays`,
  `taraWarnDays` (AN-90), `fuelTolerancePct`, `lotWarnDays` (AN-111 `defaultWarnDays` source), `belowNormWindowDays`
  (1 · 7 · 30 · 0), plus the existing terms, start point, row spacing; each with its default when unset (the UI needs
  the default for the placeholder and the read-only text). Names inferred.
- AN-new-RS4-2 Settings write: `PATCH /v1/farm-settings {farmId, updatedAt, <field>}` (3.16:41); validation per field
  (RSQ-RS4-2; backend today: `dose_pct` 1-1000, `norm_pct` 1-99, `cfg_row_space` > 0, start point may be empty,
  3.16:72-74, `:147`; `fuel_tol_pct` 0-100, 3.10-registry.md:153); null = back to the default; 409 on a stale `updatedAt` (3.0.4); audit field diff only when a
  value changes (3.16:58); returns the new row.
- AN-new-RS4-3 The backend readers use the settings: lease banner and alerts read `leaseWarnDays` (3.04 §7 is a fixed
  180 today), tara `isWarn` reads `taraWarnDays`, the lot options' `defaultWarnDays`, the complete preview's dose and
  below-norm thresholds, the alerts window, the fuel count tolerance.
- AN-new-RS4-5 Settings write permission in the effective permissions (AN-12, as AN-207): who may PATCH (RSQ-RS4-5;
  backend: Sahib, Menecer ⏳ `RBAC_PENDING`, 3.16:147).
- AN-new-RS4-6 «Bütün bağlar»: per orchard values for the view (only if RSQ-RS4-1 b).
- (AN-new-RS4-4 salary start month: RS4b.)

## Mock seed needs (every prototype state reachable)

- `FARM_SETTINGS` (`src/mocks/fixtures.ts:123`) gets every key per orchard f1 .. f5: f1 the prototype defaults (20,
  20, 180, 30, 2, 90, window 7), f2 other values (dose 15, lease 90, window 30) and its terms «Parsel» / «Blok» (exists),
  one orchard with a custom free-text term.
- PATCH handler with the validation and `updatedAt` check; the mocks that use fixed numbers read the setting:
  `materials.ts:547`, `handlers/fieldWork.ts:618`, `tenure.ts:10`, `handlers/tara.ts:60`, `handlers/finance.ts:5115`.
- Roles: Sahib, Menecer (`menecer@`), Mühasib (`muhasib@`), Baxış (`baxis@`) on f1; «Bütün bağlar» users (`teskilat@`,
  `bos@`).

## Open questions (for the group question file `docs/questions/registry-staff-settings-rs.md`)

Mapped, not asked again: level names per orchard and every setting per orchard = owner §30 «ayarlar bağ-bağdır»
(`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:60`, `:69`, 3.16:26); the settings texts carry the orchard's term with
no case ending (owner Q128, Q138 a, `docs/questions/followups-f1.md:48`); «Bütün bağlar» texts use the base term
(owner Q137 a); Escape / outside click of modals follow the RC1 frame (RC1 I-29).

- RSQ-RS4-1 «Bütün bağlar» on this tab. Prototype: every row writes; a threshold typed there goes to every orchard,
  the other rows write the one organisation value (L-9, L-13). The app keeps every setting per orchard (owner §30), and
  OQ-2 c makes «Bütün bağlar» view only. Choices: a) view only, every per-orchard row reads «Bağ seçin — hər bağın öz
  dəyəri» (as the prototype's salary month row, P:10010), no inputs; b) view only with a list «{orchard}: {value}» per
  row (as Q238 a for the task norm); c) as the prototype (write to every orchard). Default a. Recommendation a: one
  rule with the month row and Q200 a; a list of 13 rows × every orchard is a report, not a settings page. Same family as
  Q200.
  Source check 2026-11-18 (Q336): «view only» is a source answer (owner OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`;
  c contradicts it); a vs b is an open display choice.
- RSQ-RS4-2 Input rules. Prototype stores anything typed: '', «0», «-3», «abc», «12.5», «1,5» (L-5, B-1 .. B-5), and
  the readers then fall back to the default. Choices: a) per field: day fields (lease, tara, lot) whole numbers ≥ 1;
  fuel tolerance a number ≥ 0 (comma or dot); row spacing a number > 0 in metres (comma or dot); dose 1-1000 and norm
  1-99 whole percent (the backend ranges, 3.16:147); start point free text; empty = back to the default at once (the
  field shows the default); an invalid value is an inline error and nothing is saved; b) as the prototype; c) numbers ≥
  0 only, no upper limits. Default a. Recommendation a: a typo like «abc» must not silently become «180» in the
  readers; the backend already validates these ranges.
  Source check 2026-11-18 (Q337): a refined: fuel tolerance 0-100 (backend `fuel_tol_pct`, 3.10-registry.md:153; the
  question text said ≥ 0 with no top); dose / norm / row spacing / start point from 3.16-cross-cutting.md:72, :74, :147.
  The day fields (lease, tara, lot) have no source range.
- RSQ-RS4-3 When a row saves. Prototype: every blur saves, audits and toasts, also without a change (focus + Tab
  writes «1,5 → 180»); Enter does not save; a level chip saves again when picked again (L-6, L-8). Choices: a) save on
  blur, Enter or ✓ only when the value changed: one request, one toast, the backend audit only for a change; the same
  chip again sends nothing; b) as the prototype. Default a. Recommendation a: same as Q237 a (task norm); a false audit
  row «30 → 30» is noise in the audit log.
  Source check 2026-11-18 (Q338): «save only when dirty» is in the source (3.10-registry.md:117, audit field diff :84);
  Enter is not.
- RSQ-RS4-4 Rows whose reader screen does not exist yet. «Yanacaq sayım toleransı» feeds Texnika and «Norma-altı
  siqnal pəncərəsi» feeds Xəbərdarlıqlar, both `ModulePlaceholderPage`; «İcarə bitmə xəbərdarlığı» conflicts with the
  backend's fixed 180-day lease banner (3.04 §7 «kilidli»). Choices: a) build every row; the mock stores them; lease
  days drive the lease banner through the backend (AN-new-RS4-3); fuel and window are stored and read when their
  modules come; b) as a, but fuel and window shown disabled with «tezliklə» (Q17) until Texnika / Xəbərdarlıqlar; c)
  leave fuel and window out until their modules. Default b. Recommendation b: a setting that changes nothing visible
  misleads; «tezliklə» keeps the row visible (no silent cut). The lease row stays in (a reader exists: the kvartal lease
  banner).
  Source check 2026-11-18 (Q339): b kept. The lease row is the owner's D-09 (`sources/wiki/Backlog arxivi.md:281`:
  lease threshold configurable, default 180), so the 3.04-tenure.md:59 fixed 180 is a backend gap (AN-new-RS4-3), not
  an app rule; fuel has a backend field (`fuel_tol_pct`, 3.10-registry.md:153); the window is owner §40 (default 7,
  selectable, `OWNER-QERARLAR-2.md:221`).
- RSQ-RS4-5 Who writes the settings. Prototype: any role with Reyestr «Tam» (live, a custom role wrote «150», L-12).
  Backend: PATCH Sahib only, Menecer pending (3.16:41, `:147`). App matrix: Registry full = Sahib and Menecer
  (`src/features/auth/permissions.ts:16-23`), the same rule as Q201 a for catalogues. Choices: a) Sahib and Menecer
  write, Mühasib and Baxış read (as Q201 a; backend permission AN-new-RS4-5); b) Sahib only, Menecer reads. Default a.
  Recommendation a: owner Q3 (Menecer mirrors Sahib) and one rule with the catalogues; the backend's «Menecer ⏳» is an
  open item, not a refusal.
  Source check 2026-11-18 (Q340): source answer a: the RBAC matrix gives the Tənzimləmələr column Sahib D, Menecer D,
  Mühasib «— (O)», Baxış O (04-rollar-rbac.md:141-146); the backend code still has Menecer `RBAC_PENDING`
  (3.16-cross-cutting.md:147): AN-new-RS4-5. The period lock stays Sahib only (3.16-cross-cutting.md:165).
- RSQ-RS4-6 Read-only option rows. Prototype: a Mühasib sees «—» for the pay period, pay day and below-norm window
  instead of the chosen option (L-11, P:10061 reads a value the option control lacks). Choices: a) show the chosen
  option as text («Həftəlik», «C.», «Son 7 gün»); b) as the prototype («—»). Default a. Recommendation a: the other rows
  show their value to the same role; «—» says «not set», which is wrong.

## Not verified live

- The Xəbərdarlıqlar page window chips (no below-norm line on the tested orchard; code P:14764 only).
- The term change on every other screen (only the land page was read, L-8).
- A non-Sahib writer at 390 (the script could not reach the role pencil on the phone; 1280 seen).
- The prototype readers' fall-backs for «abc» / «-3» (code P:10678, P:14739, P:11275, P:12312 only).
- Level names being one value for every orchard: code (P:6963, P:9987); the live run reset the name before switching
  orchard, so Şamaxı's «Kvartal» proves nothing.

## Build (2026-11-19, commits cde0198 budget, 1d2136f; gate pending, not pushed)

Built on the «Tövsiyəm» line of owner Q336 a («Bütün bağlar» view only: every row «Bağ seçin — hər bağın öz dəyəri»;
source OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`), Q337 a (per-field rules from
`sources/uploads/agri/texniki-hesabat/03-modullar/3.16-cross-cutting.md:89-91`, `:105` and `3.10-registry.md:153`),
Q338 a (save on blur / Enter / ✓ only on a change; `3.10-registry.md:117`, audit field diff `3.16:58`), Q339 b (fuel
and window disabled «tezliklə»), Q340 a (Sahib and Menecer write, Mühasib and Baxış read; `04-rollar-rbac.md:141-146`; changed to Q340 b by BW4,
2026-11-19: the Sahib alone writes, every other reader sees `registry.settings.readOnly`, Q468 a)
and Q341 a (a reader sees the chosen option). Settings per orchard: owner §30 (`3.16-cross-cutting.md:43`,
`OWNER-QERARLAR-2.md` §30). The proposed AN-new-RS4-1 .. -5 are AN-269 (read), AN-270 (write), AN-272 (readers),
AN-271 (Manager write); AN-new-RS4-6 is not needed (Q336 a). Texts: the start point and row spacing rows carry the
orchard's term with no case ending (Q128, Q138 a: «Yeni {term} formasına avto düşür; mövcud {term} qeydlərinə
toxunmur.»), the dose text drops the «Bütün bağlar» clause (Q336 a); both filed as Q358.

Mock seed: `src/mocks/fixtures.ts` `SETTING_DEFAULTS` (the prototype defaults: Kənd tərəfi, 220 cm, 20, 20, 180, 30,
2, 90, window 7, weekly, Friday) and `settingOf`; every orchard starts with the new keys null (= default), f2 keeps
«Parsel» / «Blok» / «Yol tərəfi» / 200 cm; the other states are reached by the PATCH (tests and live runs). No seed
value was changed for f1 / f2 so the other modules' figures stay (dose 15 / lease 90 of the draft's seed note not
seeded; reachable through the tab).

Tests: `src/test/registrySettingsRs4a.test.tsx` 28 (seen red: 28 failed before the code; the UI rows on the missing
heading, the mock rows on `expected { terminologyL2: null, …(5) } to match object { dosePct: 20, …}`, the MSW
unhandled PATCH, and `expected 20 to be 35` for the dose limit reader). Live `scripts/parity/s3-rs/rs4a-app.mjs` at
1280 / 390 (`out/rs4a-app-*.txt`).

| row  | status                       | ref                                                                                                                         |
| ---- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| S-1  | built (Q340 b)               | `routes.ts` `systemTabsFor`, `SidebarNav.tsx`, `RegistrySectionSelect.tsx` (last option), `RegistryPage.tsx` `config`       |
| S-2  | built                        | `SettingsView.tsx` `PageHeader` without actions; no list card, no search (live L title / header buttons 0)                  |
| S-3  | built                        | one column gap 14 (live 14, 14); order Bağ & Torpaq, Aqro, Əmək (RS4b), Xəbərdarlıq; no storage card (RS4b Q344 a)          |
| S-4  | built                        | `Card` radius 14 border #e2e8f0; head 13px 20px #f1f5f9 gap 9; icons `Trees`, `Sprout`, `Wallet`, `Bell` 16 #16a34a         |
| S-5  | built                        | `SettingControls.tsx` `SettingRow`: label 13 / 600, description 11.5 #94a3b8 max 460, control min 240 max 420; wraps at 390 |
| S-6  | built (Q337 a, AN-270)       | `TypedSetting`: 240×33, 12.5px, radius 8, padding 8px 10px, `tnum`; placeholder = the backend default (none for fuel, lot)  |
| S-7  | built                        | `SaveCheck` 30×30 #16a34a radius 8, busy spinner while the request runs, gone after the save                                |
| S-8  | built                        | level hints «default: Kvartal» / «default: Seksiya» 10.5 / 600 #cbd5e1; «defolta qaytar» is dead code in the prototype      |
| S-9  | built (Q338 a)               | blur, Enter or ✓ saves a change once, toast «Yadda saxlanıldı»; the ✓ keeps the focus (one save)                            |
| S-10 | built (Q338 a)               | focus + Tab and the same value send nothing (live: patches unchanged, no toast)                                             |
| S-11 | built (Q337 a)               | empty = null = the default shown at once (live «» + ✓ → «180»)                                                              |
| S-12 | built (Q341 a)               | reader: `SettingText` 13 / 600 #334155, level hints kept, the window as «Son 7 gün»                                         |
| S-13 | built                        | `Callout` `common.readOnlyRole`                                                                                             |
| S-14 | built (Q340 b, AN-271)       | `permissions.ts` `canWriteSettings` OWNER (BW4); mock PATCH 403 others                                                      |
| S-15 | built (Q138 a, Q128)         | «{Term} başlanğıc nöqtəsi», placeholder «məs. kənd tərəfi»; live «Parsel / Sahə başlanğıc nöqtəsi» after the rename         |
| S-16 | built                        | metres with a comma or a dot, at most 2 decimals, stored as cm (`defaultRowSpacingCm`); shown «2,2» (Q359)                  |
| S-17 | built                        | `TermSetting` chips Kvartal / Parsel + input 150 «öz adını yaz…»                                                            |
| S-18 | built (Q338 a)               | chip saves at once, the same chip sends nothing; typed name trimmed, blank = base; titles rename after the save             |
| S-19 | built                        | Seksiya / Blok, «Boş qalsa «Seksiya» işlənir.»                                                                              |
| S-20 | built (Q336 a, Q358)         | dose 1-1000 whole; text without the «Bütün bağlar» clause                                                                   |
| S-21 | built                        | norm 1-99 whole                                                                                                             |
| S-22 | built (AN-269)               | the orchard's value from GET (stored, else the default); live Şamaxı keeps 20 after Quba «15»                               |
| S-23 | deferred (OQ-2 c; Q336 a)    | «Bütün bağlar»: every row «Bağ seçin — hər bağın öz dəyəri», no input (live A rows)                                         |
| S-24 | built (AN-272)               | lease days whole ≥ 1; the mock lease banner reads it (`src/mocks/tenure.ts`)                                                |
| S-25 | built (AN-90, AN-272)        | tara days whole ≥ 1; the mock `isWarn` reads it (`src/mocks/handlers/tara.ts` `taraDays`)                                   |
| S-26 | coming-soon (Q339 b, AN-272) | input disabled in `ComingSoon`, value «2» from the backend                                                                  |
| S-27 | built (AN-111, AN-272)       | lot days whole ≥ 1, no placeholder; the lot options' `defaultWarnDays` reads it                                             |
| S-28 | coming-soon (Q339 b, AN-272) | segment disabled in `ComingSoon`, «Son 7 gün» on                                                                            |
| S-29 | built                        | `OptionSetting`: the current option sends nothing, else PATCH + toast «{label}: {option}» (used by RS4b)                    |
| S-30 | built                        | `OptionSegment` border #e2e8f0 radius 9, 7px 12px 11.5 / 700, on #16a34a white, 28 high                                     |
| S-31 | built (owner §30)            | every row per orchard                                                                                                       |
| S-32 | built                        | 390: rows wrap, control at x 35, no sideways scroll (live 390 / 390)                                                        |
| S-33 | api-need (AN-270)            | the backend writes the audit field diff; the mock keeps no audit log                                                        |

Counts: 29 built, 2 coming-soon, 1 deferred, 1 api-need (33).

Readers re-checked after a save: live (1280 and 390) the level name renames the land page title and the «Parsel əlavə
et» button and the settings labels; the start point and row spacing prefill the new kvartal form («Çay tərəfi»,
«3,5»); Şamaxı's dose / norm / lease stay at their own value after Quba's change. In the mock tests: the complete
dialog's dose limit (`doseCheck` `thresholdPct`), the below-norm check (`normCheck` at 5 %), the lease banner
(`tenureCard`), the lot form default (`GET /v1/finance/storage-lots/options`) and the tara warning (`GET
/v1/tara/balances`). Not re-checked live: the complete dialog, the tara page and the lot form on screen.

Differences left (live vs `rs4-proto-*`): row spacing shows «2,2» with a comma (prototype «3.8» / «2.2» as typed;
Q359); rows are 65 / 83 high against 67 / 100 (shorter dose text, Q358); the prototype saves '' / «0» / «abc» and
audits every blur (Q337 a, Q338 a); Enter saves (Q338 a); a failed save keeps the typed value with the error (Q360).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

Tests `src/test/bg1bFixR1.test.tsx` (seen red before the fix); live `scripts/parity/gates/bg1b/fix-r1/settings-fix.mjs`,
outputs `out/settings-fix-1280.txt`, `-390.txt`.

| row                    | input / action                                                                                | expected (source)                                                                                                                                                                                                                                                | P:line           |
| ---------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| S-G36 (gate BG1b G-36) | Sahib, Quba: lease «100», then the tara row typed «25» and left before the first answer lands | prototype: every blur persists, no conflict. App: the saves run one at a time and the second sends the first answer's `updatedAt` (cache written from the answer): two PATCH 200, no «Qeyd başqa istifadəçi …» error; live both 200, second token `2026-12-01T…` | P:9972-9978      |
| S-G37 (gate BG1b G-37) | Mühasib / Menecer / Baxış on «Tənzimləmələr»                                                  | the note «Tənzimləmələri yalnız Sahib yazır. Dəyişiklik lazımdırsa Sahibə müraciət edin.» (en «Only the Owner writes the settings. …»): no promise of a path no control opens (Q578 a)                                                                           | P:285-287 banner |
| S-G8 (gate BG2 G-8)    | Sahib (and any role) on an archived farm                                                      | only the shell's farm notice «Bu bağ arxivdədir — yalnız baxış. …»; no role note (FX3b design); inputs none                                                                                                                                                      | n-a              |
