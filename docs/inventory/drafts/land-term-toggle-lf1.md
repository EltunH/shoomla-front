# Inventory: land - «TERMİNOLOGİYA» toggle on the orchard list (group LF, slice LF1, audit LND-13 toggle part)

Status: draft
Scope: group LF (land, field-work and materials leftovers), slice LF1, audit LND-13 (`docs/AUDIT_2026-11-03.md:191`), the
toggle part only (the sort finder is built: B14a `fb13628`, B14b `3eb7136`, B14c `81b3799`). The two level-name buttons
above the land KPIs stop being «Tezliklə» and write the orchard's level name, the same setting that Registry ›
Tənzimləmələr writes since RS4a (`1d2136f`, `src/features/registry/components/SettingsView.tsx:197-223`, `:300-301`).
Not here: the Tənzimləmələr rows themselves (RS4a, draft, gate pending), the texts that read the term (built in F1 / F2,
owner Q128, Q146 c; re-checked live below as readers of the changed setting).
Prototype: P:486-495 (markup), P:8823-8843 (logic: `tt`, `termToggle`), P:7572-7585 (`persistUser`, toast, view-role
gate), P:10830 (`landShowCards`), P:9987-9992 (`_cfgTerm`, the same `terminology` value).
Map: `wiki/prototype/Land Orchards Logic.md` §3 (`:69-82`), §1 roles (`:44-55`), Live checks (`:276`, `:286`);
`wiki/prototype/Registry Settings Logic.md` `:47`, `:67-68`, `:114`. Every P:line above was confirmed in
`sources/agri FMS.dc.html` on 2026-11-19 (P:489-494 markup, P:8840-8843 logic).
Gate: docs/inventory/gates/leftovers-lf.md (one group gate, repo `CLAUDE.md` «Group run order»)
API: AN-269 (settings read, terminology per orchard), AN-270 (settings PATCH, `terminologyL2 / L3`, null = base name),
AN-271 (Manager write still `RBAC_PENDING`). Backend: `sources/uploads/agri/texniki-hesabat/03-modullar/3.16-cross-cutting.md:40`
(GET every role), `:41` (PATCH Sahib, Menecer ⏳), `:73` (blank = back to the base name), `:147` (terminology not yet a
column); `3.03-land.md:69` (relabel is UI only, API field names do not change).
Owner answers used: N5 a «the term is set per farm» (`MORNING_QUESTIONS.md:85`); Q340 a «Sahib and Menecer write,
Mühasib and Baxış read» (BW4 2026-11-19: Q340 b, the Sahib alone; the toggle reads `canWriteSettings`) (`docs/questions/registry-staff-settings-rs.md:731-746`, «mənbə cavablayır»; RS answers pending);
Q338 a «save only when the value changes» (`:694-707`); OQ-2 c «Bütün bağlar view only» (`docs/OWNER_QUESTIONS_2026-11-03.md:11`);
owner rule «request buttons busy» (memory, 2026-11-09). Open: Q392, Q393 (`docs/questions/leftovers-lf.md`).
Live: `scripts/parity/s3-lf/out/lf1-proto-1280-base.txt`, `-settings.txt`, `-farms.txt`, `-roles.txt`,
`lf1-proto-390-base.txt`; app today `lf-app-today-1280.txt`, `-390.txt` (rows «LND-13 …», «viewer toggle»).

Draft convention (as the RS drafts): the first five columns are the guard's; `status` / `ref` are the planned final
status and the file the slice changes (current line); the column `now / plan` says what the app does today and what
the slice does. Element rows: 20.

| id   | element                                                                                                                                         | prototype                  | status   | ref                                                                 | now / plan                                                                                                                                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1  | Row only on the list (not on the kvartal detail), also on an empty orchard; right-aligned, gap 8, margin-bottom 10                              | P:489-490, P:10830         | built    | src/features/land/components/LandView.tsx:43                        | now: rendered by `LandView`, the detail is its own route; live proto B5 «detail: toggle row null», F «Test» (empty orchard) shows it. plan: reuse                                                                |
| T-2  | Label «TERMİNOLOGİYA» 10.5px / 700 #94a3b8, letter-spacing .03em                                                                                | P:491                      | built    | src/features/land/components/TermToggle.tsx:12                      | now: same; plan: reuse                                                                                                                                                                                           |
| T-3  | Level-2 button: white, border #e2e8f0, radius 8, padding 5px 10px, 11.5px / 700 #334155, icon `repeat-2` 11 #94a3b8, 78×26, pointer             | P:492                      | built    | src/features/land/components/TermToggle.tsx:18-25                   | now: same box (app 78×26) but `disabled` inside `ComingSoon` (title «Tezliklə»); plan: enabled button                                                                                                            |
| T-4  | Level-3 button, same style, 82×26                                                                                                               | P:493                      | built    | src/features/land/components/TermToggle.tsx:18-25                   | as T-3                                                                                                                                                                                                           |
| T-5  | Title on both buttons «Bölgənizdə fərqli deyilirsə — dəyişin»                                                                                   | P:492-493                  | built    | src/features/land/components/TermToggle.tsx:17                      | now: the `ComingSoon` title «Tezliklə»; plan: new key in az + en                                                                                                                                                 |
| T-6  | Button text = the stored name of the level (raw, a custom name too: «Sahə»)                                                                     | P:8840 `l2:term.l2`        | built    | src/features/land/components/TermToggle.tsx:9                       | now: `useTerm` (stored or the base name, `useTerm.ts:31-32`); plan: reuse                                                                                                                                        |
| T-7  | Level-2 click: «Kvartal» → «Parsel»; any other name («Parsel», a custom «Sahə») → «Kvartal»                                                     | P:8841                     | api-need | AN-270                                                              | now: disabled; plan: PATCH `terminologyL2` of the selected orchard; base / alt from `farm.terms.level2` / `registry.settings.rows.level2.alt`                                                                    |
| T-8  | Level-3 click: «Seksiya» → «Blok»; any other name → «Seksiya»                                                                                   | P:8842                     | api-need | AN-270                                                              | as T-7 for `terminologyL3`                                                                                                                                                                                       |
| T-9  | Toast «Yadda saxlanıldı» after the write                                                                                                        | P:7572                     | built    | src/features/registry/components/SettingControls.tsx:298            | plan: the same toast key `registry.settings.saved` as the Tənzimləmələr chip                                                                                                                                     |
| T-10 | Every term text of the screen renames at once: subtitle, «{Term} əlavə et», KPI label, orchard / group summaries, row labels                    | P:8829-8836                | built    | src/features/farm-scope/hooks/useTerm.ts:17-23                      | now: renames when the setting changes (RS4a, `farmSettings.ts:144-147` invalidates every query); plan: re-check live, 61 `useTerm` readers (grep)                                                                |
| T-11 | Static texts not renamed in the prototype: ledger header «KVARTAL», «SEKSİYA BÖLGÜSÜ», empty-orchard card                                       | P:8836, live F «Test»      | n-a      | owner Q128 (texts carry the term; app header `ParcelTable.tsx:152`) | app texts follow the owner's Q128 rule, not the prototype's partial `T()` wrapping; nothing to build                                                                                                             |
| T-12 | Same value as Tənzimləmələr: a land click changes the Tənzimləmələr chips, a Tənzimləmələr name shows on the land buttons                       | P:8842, P:9987-9992        | built    | src/features/registry/components/SettingsView.tsx:197-223           | live proto S1, S2; plan: one setting, both screens read `useFarmSettingsQuery`                                                                                                                                   |
| T-13 | Per orchard: switching the orchard shows that orchard's names                                                                                   | prototype global, live F   | deferred | N5 a (`MORNING_QUESTIONS.md:85`)                                    | the prototype has one user-wide value (live F: «Parsel» on Quba, Şamaxı, Test, «Bütün bağlar»); the owner chose per farm                                                                                         |
| T-14 | «Bütün bağlar»                                                                                                                                  | live F «Bütün bağlar»      | deferred | Q392 (open)                                                         | prototype: the global buttons, writable; app: no orchard to write (OQ-2 c) — question Q392                                                                                                                       |
| T-15 | View roles (Mühasib, Baxış, Aqronom): buttons shown, a click → toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», nothing changes | P:7579-7585, live R        | deferred | Q393 a (`docs/questions/OPEN-2026-11-19.md:1746`)                   | built (Q393 a): every role without `canWriteSettings` (Menecer, Mühasib, Baxış, Aqronom; Q340 b) sees the two names as text, no button (`TermToggle.tsx:60`)                                                     |
| T-16 | Writer: the Sahib only (Q340 b, BW4 `e750c820`; was Q340 a «Sahib and Menecer»); Operator has no land module                                    | P:7864-7869, live R        | api-need | AN-271                                                              | `canWriteSettings` (`registry/permissions.ts:29`, `isOwner && !isArchived`), read at `TermToggle.tsx:60`; not `landPermissions` (the Menecer writes land, not this setting); live proto: qa-operator no land nav |
| T-17 | Double click                                                                                                                                    | live B3 (two writes, back) | built    | owner rule «request buttons busy» (2026-11-09)                      | prototype writes twice and ends where it started; app: disabled while the PATCH runs, one write (as `TermSetting` `useInFlight`, `SettingControls.tsx:285`)                                                      |
| T-18 | Failed write: error toast, names unchanged; 409 (stale `updatedAt`): every settings read refetched, conflict toast                              | none (no failure)          | api-need | AN-270                                                              | as the Tənzimləmələr rows (`farmSettings.ts:144-147`, `errorMessageKey`)                                                                                                                                         |
| T-19 | Phone 390: same row and sizes (78×26 / 82×26)                                                                                                   | live 390 B0                | built    | src/features/land/components/TermToggle.tsx:11                      | app 390: 78×26 / 82×26 (`lf-app-today-390.txt`); plan: reuse                                                                                                                                                     |
| T-20 | Stale comment «Writes need the settings PATCH (L-36), so disabled (Q17)»                                                                        | -                          | n-a      | src/features/land/components/TermToggle.tsx:6                       | delete with the change (A4 2026-11-19 §1 LND-13)                                                                                                                                                                 |

## Behaviour table

| row  | input / action                                             | prototype result                                                                                                                             | P:line / live                   |
| ---- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| B-1  | Sahib, Quba, level 2 «Kvartal», click                      | «Parsel»; toast «Yadda saxlanıldı»; subtitle «Bağlar, parsellar …», «Parsel əlavə et», KPI «Parsel», «8 parsel · 21,3 ha · …», «1-ci parsel» | P:8841; lf1 B1                  |
| B-2  | same button again («Parsel»)                               | «Kvartal», toast again                                                                                                                       | P:8841; lf1 B2                  |
| B-3  | double click on «Kvartal»                                  | two writes, ends «Kvartal» (one toast visible)                                                                                               | lf1 B3; app: one write (T-17)   |
| B-4  | level 3 «Seksiya», click                                   | «Blok», toast; detail «2 blok · 105 + 105 m»                                                                                                 | P:8842; lf1 B4, B5              |
| B-5  | custom name «Sahə» typed in Tənzimləmələr                  | land button «Sahə», texts «Sahə əlavə et», «8 sahə · …»                                                                                      | P:9987-9992; lf1 S2             |
| B-6  | click on the custom «Sahə»                                 | «Kvartal» (the custom name is replaced)                                                                                                      | P:8841; lf1 S2                  |
| B-7  | blank name (spaces) in Tənzimləmələr                       | the base name «Kvartal»                                                                                                                      | P:8829; lf1 S3; backend 3.16:73 |
| B-8  | open a kvartal                                             | no toggle on the detail                                                                                                                      | P:10830; lf1 B5                 |
| B-9  | another orchard (Şamaxı, Test) after B-1                   | prototype: «Parsel» everywhere (one value); app: that orchard's own name (N5 a)                                                              | lf1 F; N5 a                     |
| B-10 | «Bütün bağlar»                                             | prototype: the same buttons, writable                                                                                                        | lf1 F; app Q392                 |
| B-11 | qa-baxis / qa-aqronom / qa-muhasib / test@ (Mühasib) click | toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», labels stay                                                                 | P:7580-7581; lf1 R; app Q393    |
| B-12 | qa-operator                                                | no «Bağlar & Torpaq» nav                                                                                                                     | P:7865; lf1 R                   |
| B-13 | failed PATCH / 409                                         | n-a in the prototype                                                                                                                         | app T-18                        |
| B-14 | Escape, outside click, focus + Tab                         | n-a: plain buttons, no popover, no input                                                                                                     | P:492-493                       |
| B-15 | 390                                                        | same row, 78×26 / 82×26                                                                                                                      | lf1-proto-390-base B0           |

## Readers to re-check live after the change (shared setting)

The PATCH invalidates every query (`src/features/farm-scope/api/farmSettings.ts:144-147`), so every `useTerm` reader of the
orchard re-renders: 61 files (grep `useTerm` in `src`, 2026-11-19), among them land (`LandKpis`, `OrchardSummary`,
`ParcelTable`, `ParcelDetailView`, `ParcelRowCard`, `DeleteParcelDialog`), plantings, field-work (`PlanDrawer`,
`CompleteDialog`, `JournalCard`), finance (Maya, Ziyan, Məsrəf, Sərmayə, Kassa drawers), exports, `TopBar` (search
placeholder). The gate brief names: land list + detail, Tənzimləmələr, one plantings panel, the plan drawer, the Maya tab.

## Not verified

- The Manager on the mock (no live Manager run today; `menecer@` exists, `CLAUDE.md` demo logins). Closed in the build
  as two live buttons (Q340 a); since BW4 (Q340 b) the Menecer reads the two names as text: gate BG3
  `scripts/parity/gates/bg3/A/out/A-lf1-app-1280.txt` / `-390.txt` «B-11 menecer@shoomla.az» `SPAN Kvartal`,
  `SPAN Seksiya` (G-1).
- Whether a stored «Kvartal» (string) and a stored null behave the same on the backend (3.16:73 says blank → base; the
  mock stores the chip string).

## Build (2026-11-19, commit 1335f48)

Built on the «Tövsiyəm» lines: Q392 a, Q393 a (owner answers pending; no gate, not pushed). Final status per element
row: built 14 (T-1 .. T-6, T-9 .. T-10, T-12 .. T-15, T-17, T-19), api-need 4 (T-7, T-8, T-18 AN-270; T-16 AN-271; the
mock carries them), n-a 2 (T-11, T-20), coming-soon 0, deferred 0. The table above keeps the draft statuses; the code
per row:

| id   | final           | where                                                                                                                                                                                |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T-1  | built           | `LandView.tsx` renders `<TermToggle farmId>` on the list only; the detail is its own route (live B-8 «detail toggle: null»)                                                          |
| T-2  | built           | `TermToggle.tsx` label unchanged (live 10.5px / 700 rgb(148, 163, 184))                                                                                                              |
| T-3  | built           | enabled `<button>`, no `ComingSoon`; live 78×26, white, border rgb(226, 232, 240), radius 8, 11.5px / 700 rgb(51, 65, 85), pointer                                                   |
| T-4  | built           | as T-3, 82×26                                                                                                                                                                        |
| T-5  | built           | `title={t('land.termToggleTitle')}` «Bölgənizdə fərqli deyilirsə — dəyişin» (az + en)                                                                                                |
| T-6  | built           | `useTerm()` (stored or base, blank = base)                                                                                                                                           |
| T-7  | api-need AN-270 | click → `useUpdateFarmSettingsMutation` (the RS4a mutation) `{terminologyL2: name === base ? alt : base}`; base / alt from `farm.terms.level2` / `registry.settings.rows.level2.alt` |
| T-8  | api-need AN-270 | as T-7 for `terminologyL3` («Seksiya» ↔ «Blok»)                                                                                                                                      |
| T-9  | built           | `toast.success(t('registry.settings.saved'))` «Yadda saxlanıldı»                                                                                                                     |
| T-10 | built           | the mutation invalidates every query (`farmSettings.ts:144-147`); live: subtitle, «Parsel əlavə et», KPI, summaries, row labels, detail «2 blok»                                     |
| T-11 | n-a             | app texts follow Q128                                                                                                                                                                |
| T-12 | built           | one setting: live «settings chips: Kvartal / Parsel*», test T-12                                                                                                                     |
| T-13 | built           | per orchard (N5 a): `TermToggle` writes `farmId` of the selection; live B-9 (Şamaxı «Parsel» → «Kvartal», Quba keeps «Parsel / Blok»)                                                |
| T-14 | built (Q392 a)  | `farmId === null`: the text `registry.settings.allFarms` «Bağ seçin — hər bağın öz dəyəri» in place of the buttons                                                                   |
| T-15 | built (Q393 a)  | a non-writer (`canWriteSettings(access)` false, `TermToggle.tsx:60`: Menecer, Mühasib, Baxış, Aqronom; Q340 b) sees the two names as text, no button                                 |
| T-16 | api-need AN-271 | writer the Sahib only (`canWriteSettings`, `registry/permissions.ts:29`; Q340 b, BW4 `e750c820`; at build time Q340 a «Sahib and Menecer»); Operator has no land module (live B-12)  |
| T-17 | built           | one `useInFlight` for the row: both buttons disabled, `aria-busy`, spinner icon while the PATCH runs; a double click writes once                                                     |
| T-18 | api-need AN-270 | failure: `toast.error(t(errorMessageKey(…)))`, names unchanged; 409: «Qeyd başqa istifadəçi tərəfindən dəyişdirilib …», every read refetched                                         |
| T-19 | built           | live 390: 78×26 / 82×26 in a 362 row                                                                                                                                                 |
| T-20 | n-a             | stale comment deleted with the change                                                                                                                                                |

Behaviour table rows → result: B-1, B-2, B-4 .. B-7, B-9 built (test + live); B-3 one write (T-17); B-8 no toggle on
the detail; B-10 Q392 a; B-11 Q393 a; B-12 no land nav for the Operator; B-13 T-18; B-14 n-a; B-15 live 390.

Tests (seen red first, 14 of 14 failing before the code): `src/test/landTermToggleLf1.test.tsx`.

Live (`node scripts/parity/s3-lf/lf1-app.mjs {1280|390}`; `scripts/parity/s3-lf/out/lf1-app-1280.txt`, `-390.txt`):
every row above; readers after the toggle on Quba («Parsel / Blok»): land list and detail, Əkmələr («4 parsel»,
«Parsel siyahısı», «Parsel və ya sort axtar», row labels), Sahə işləri («Parsel: hamısı», «PARSEL» header, journal
labels), Materiallar (the note «parsel səviyyəsi»), the header search placeholder «Axtarış: müştəri, parsel, sənəd №…»
on every screen, Tənzimləmələr (labels and chips). İdarə paneli is the placeholder page «Bu modul növbəti mərhələdə
qurulacaq.» (no term reader beyond the header). The Sahə işləri plan text «Topaz, bütün kvartal» is the seed's typed
`planText`, not a term reader (n-a).

Differences left: the live «B-1 while pending» read came after the mock answered (150 ms), so the busy state is
verified by the test only; the readers' «Bütün bağlar» text is plain 11.5px / 700 (no prototype state to compare).
