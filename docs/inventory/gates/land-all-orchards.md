# Gate: land-all-orchards

Date: 2026-11-13
Checked: prototype P:266-289, P:489-495, P:759-903, P:10582-10600, P:10853-10910, P:16973 (maps `wiki/prototype/Land
Orchards Logic.md` §1-§8, `Land Tenure Archive Logic.md` §5); app /orchards with «Bütün bağlar» (and /orchards/{id} after a
row click), widths 1280 / 390, scroll width 820-1280 (820, 850, 880, 900, 940, 960, 1024, 1100, 1128, 1200, 1280); roles
app sahib, menecer, muhasib, baxis, aqronom, operator, teskilat, bos, sezon, sezonbaxis, yeni; prototype Sahib (the
owner data roles are scoped to QA-SEZON and get no «Bütün bağlar»); owner data agri-data-2026-11-03.json
Result: fail

Round 1 (full pass). Inventory under gate: `docs/inventory/drafts/land-all-orchards.md` (I-1 .. I-26, B-1 .. B-21),
commit cfbcbd0. Unit file `src/test/landAllOrchards.test.tsx`: 14 passed (run by the gate). Outputs:
`scripts/parity/s3-b13/out/r1-*.txt`.

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | prototype                                                                                                                                                        | app                                                                                                                                                 |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug                             | Every row / card link of the new list leads to a page that contradicts it. Under «Bütün bağlar» a click on «1-ci parsel» opens `/orchards/f2k1`, which shows only the header and «Bütün bağlar seçilib. Torpaq bağ-bağ aparılır — siyahını görmək və əlavə etmək üçün yuxarıdan bir bağ seçin.» Since B13a the list IS shown under «Bütün bağlar», so «siyahını görmək üçün … bir bağ seçin» is false. Same at 1280 and 390 (`r1-app-rowclick-1280.txt`, `r1-app-rowclick-390.txt`); also reached by the second click of a double click on a phone paging button (`/orchards/f4k30`, `r1-app-paging-390.txt` step 3). The detail itself is I-23 (later slice); the wrong sentence is a defect now.                                                                                                                                                                                                                                                    | P:10878, P:10598-10600: the row opens the kvartal detail (live `out/page-proto-1280.txt`: «Quba Bağı › Alma bağı › 1-ci kvartal … Əkmə qeyd et · Redaktə · Sil») | src/features/land/components/ParcelDetailView.tsx:223 (`land.allFarmsNotice`), src/shared/i18n/locales/az.json:255, en.json:255                     |
| G-2 | risk                            | I-23 is `n-a` «next slice B13b», but B13b is not a planned slice: `docs/inventory/drafts/A4-group-b-status.md:166` names only «B13 - Land «Bütün bağlar» ledger: LND-07», and `task_plan.md` has no B13 entry at all (grep «B13»: no hit). The same state is filed as `api-need` AN-22 in `docs/inventory/land-detail-switch.md:76`. Per the brief an `n-a` row needs its slice named in A4 or task_plan; as written the «Bütün bağlar» kvartal detail can drop out unseen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | P:10598-10600                                                                                                                                                    | docs/inventory/drafts/land-all-orchards.md:64                                                                                                       |
| G-3 | risk                            | Per-orchard reads under «Bütün bağlar» fail silently and the behaviour table has no row for it (B-16 / B-17 cover only the lists and the organisation rollup). Measured with a 500 on Şamaxı's read after the switch: `/farms/f2` → header «Şamaxı Bağı Üzüm · Alma» with no summary, no error, no retry, still so at 9 s (`r1-fail-farm-f2.txt`); `/products?farmId=f2` → «Şamaxı Bağı — · —», «— BAĞI», no error (`r1-fail-products-f2.txt`); `/farm-settings?farmId=f2` → Şamaxı reads «4 kvartal», «ÜZÜM BAĞI 2 kvartal» instead of «parsel», no error (`r1-fail-settings-f2.txt`); `/parcels/groups?farmId=f2` → bare group headers (`r1-fail-groups-f2.txt`, the B12a B-26 rule). With one orchard the orchard rollup is the KPI query, so its failure shows the KPI ErrorState; under «Bütün bağlar» the KPI reads AN-177 and the orchard failure has no visible trace. Add the rows and decide error / retry or accepted bare state for each. | n-a (local data)                                                                                                                                                 | src/features/land/components/ParcelList.tsx:123-129, src/features/land/components/OrchardSummary.tsx:101, src/features/land/hooks/useProductName.ts |
| G-4 | nit                             | B-21 says «no horizontal page scroll» on both sides; measured otherwise at the narrow end. Prototype under «Bütün bağlar»: document 924 wide at 820, 850, 880, 900 (the top bar avatar group «EŞ», right edge 924), 940 and up equal to the window. App: 834 at 820 (avatar group right 834), equal from 840. Both come from the top bar (owner Q106 open, default a applied), not the ledger, which clips inside its box on both sides. The own-run note has the 834; the row should carry the measured numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                     | P:778; `r1-scroll-proto.txt`, `r1-scroll-proto-head.txt`                                                                                                         | `r1-scroll-app-sahib.txt`, `r1-scroll-app-teskilat.txt`, `r1-scroll-app-head.txt`                                                                   |
| G-5 | nit                             | No behaviour row for the edge-set double click on a paging button under «Bütün bağlar». Live: prototype 1280 and 390, double click on «Daha 2 kvartal göstər (2 qalıb)»: the second click opens the row now under the pointer («QA-SEZON › Armud bağı › 5-ci kvartal»). App 390: the same kind of result (`/orchards/f4k30`, then G-1's sentence). App 1280: the list stays (Qoz-fındıq 5, Albalı «Göstər — 4 kvartal»), because a desktop row opens only from its name (audit LND-31, as land-list-b12b B-24).                                                                                                                                                                                                                                                                                                                                                                                                                                       | `r1-proto-edges-1280.txt`, `r1-proto-edges-390.txt`                                                                                                              | `r1-app-paging-1280.txt`, `r1-app-paging-390.txt`                                                                                                   |
| G-6 | nit                             | Archive rows under «Bütün bağlar» carry no orchard name: «Şaftalı bağı · 1-ci kvartal», «Üzüm bağı · 1-ci parsel» (sahib, after archiving f1k4 and f2k1; `r1-app-archive-1280.txt`). The prototype sub-line starts with the orchard («QA-SEZON · arxivə: 21.10.2026 18:04 · Elçin Şəfa»). I-18 defers the sub-line to B17 (accepted: A4 line 172, LND-19), but the orchard part needs no AN-17 field (the app has `parcel.farmId`); two orchards with the same word and label would read as two identical rows (not reachable with the demo seed: sahib's two orchards use different words).                                                                                                                                                                                                                                                                                                                                                          | P:862-866                                                                                                                                                        | src/features/land/components/ArchivedParcels.tsx:168-180                                                                                            |
| G-7 | nit                             | No unit test for B-19 (one orchard → «Bütün bağlar» → back) and B-18 (loading skeletons); `e2e/land.spec.ts` has no «Bütün bağlar» case. Live both pass (below).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | -                                                                                                                                                                | src/test/landAllOrchards.test.tsx                                                                                                                   |

## Checked and equal (no finding)

- B-1 / I-5 / I-6 sahib 1280: KPI grid 5 × 187 (187.188 / 187.203 px tracks, as the prototype), cards 88 high, «Bağ 2 ·
  Kvartal 8 · 20,7 ha · 43 288 · Mülkiyyət 36% · İcarə 64%», bars 56 / 99 of 155 px (#16a34a / #38bdf8); 390: 2 × 175,
  bars 51 / 92 of 143; the KPI block is 362 × 294 at 390 on both sides (app split card 94 high; the prototype's single
  card heights not read).
  Figures add up with the per-orchard rollups (11,1 + 9,6 ha; 15 616 + 27 672). No «Kvartal əlavə et», no «İxrac»;
  «Filtr» disabled with «Tezliklə» (I-1, AN-19 exists, B14 named in A4 line 167). `r1-app-sahib-1280.txt`.
- Page blocks 1280: header mb 22, notice 41 + mb 14 (Q109 open, default a applied, cited truthfully; 55 px offset
  measured: ledger at y 347 against 292), terminology row 26 mb 10, KPI 88 mb 14, ledger, archive mt 14, lakes mt 18.
- B-2 / I-8 / I-9 / I-11: sections in the user's orchard order; orchard headers 982 × 42 then 982 × 49 with a 7px top
  line (rgb 238,242,247 against 238,242,246, the known `hairline` token nit of land-list-b12a G-4); icon 16 #16a34a at
  x 283, name 13.5px / 800 rgb(21,128,61) at x 309, fruits 11.5px / 400 rgb(148,163,184) at x 387, summary 11.5px / 600
  at the end (right 1233) on both sides (`r1-heads-*-1280.txt`).
- I-10 / B-13 phone: orchard headers 358 × 39, padding 11px 13px, gap 9, radius 11, margins `2px 2px 11px` /
  `22px 2px 11px`, icon 17, name 14px / 800, summary 11px / 600, no fruits line; fruit headings 358 × 31, margin-top 2
  for the first of every orchard (Şamaxı «ÜZÜM BAĞI» too) and 20 for later ones (`r1-heads-*-390.txt`,
  `r1-app-sahib-390.txt`). Scroll width 390 / 390.
- B-3 / I-12: first group of each orchard 33 high with the 1px rgb(229,234,240) top line, later groups 41 with the 9px
  white line; rows 53; paging rows 61 (44 + 16 + 1) as in B12b; buttons 146 × 44 at x 685.
- B-4: reached live by archiving all four Şamaxı parcels (f2k1 .. f2k4): no Şamaxı section, «Bağ 1 · Kvartal 4 · 11,1 ha
  · 15 616 · 48% / 52%», «Arxiv · 4» (`r1-app-archive-empty-orchard-1280.txt`). Prototype: «Bağ 4» of 7 orchards, «Test»,
  «qa-bağ», «QA-SEZON-2» without a section (`r1-proto-edges-1280.txt` step 1).
- B-5 / I-15 bos@: notice, toggle, «Bağ 0 · Kvartal 0 · 0,0 ha · 0 · Mülkiyyət 0% · İcarə 100%» (bars 0 / 155),
  desktop header row only, then lakes «Hələ göl yoxdur — …» 18 px below; phone: nothing between the KPI row and lakes; no
  empty-orchard card (`r1-app-bos-1280.txt`, `r1-app-bos-390.txt`).
- B-6 / B-7 / I-14 teskilat@ 1280 and 390: Alma 10, Armud 6, Gilas 8, Şaftalı / Qoz-fındıq «Göstər — 5 kvartal», Albalı
  «Göstər — 4 kvartal», Böyük Bağ «Göstər — 40 parsel», «Göstər — 3 parsel»; one click opens Şaftalı only. Same
  `_pgBudget` result as the prototype's QA-SEZON sequence (prototype: after the Quba / Şamaxı / QA-Bağ groups take 11,
  Armud 4 + «Daha 2 kvartal göstər (2 qalıb)», then «Göstər — 8 / 5 / 5 / 4 kvartal»).
- B-8: Albalı opened under «Sezon Bağı» stays open under «Bütün bağlar» (4 rows) and back; groups opened under «Bütün
  bağlar» stay open under «Sezon Bağı» (`r1-app-paging-*.txt` steps 4a-4c). Prototype: `s3-b12/out/proto-1280.txt`
  «Bütün bağlar after QA-SEZON clicks».
- B-19: all → Sezon Bağı → all: only the scope's rows, no stale section (step 4a, 5). Reload under «Bütün bağlar»: the app
  keeps the scope (persisted switcher, session cookie ADR 0004) and closes the groups (Q100 default a); the prototype
  goes back to the login screen and then the dashboard on Quba (`r1-proto-edges-*.txt` step 4), so no paging state to
  compare.
- B-9 / I-16: Quba rows «1-ci kvartal», summary «4 kvartal»; Şamaxı «1-ci parsel», «4 parsel · 9,6 ha · 27 672 ağac»;
  Böyük Bağ «Göstər — 40 parsel»; column header «KVARTAL», KPI label «Kvartal», terminology toggles «Kvartal» /
  «Seksiya» (Q110 open, default a applied, cited truthfully).
- B-10 / I-17 / I-19: after archiving one parcel of each orchard (sahib 1280, menecer 390): «Arxiv · 2 hesabatda qalır ·
  siyahıda yox», rows «Şaftalı bağı · 1-ci kvartal», «Üzüm bağı · 1-ci parsel», no «Geri qaytar» under «Bütün bağlar»;
  back on Quba «Arxiv · 1» with «Geri qaytar» (`r1-app-archive-*.txt`). The open / closed state carries over the switch
  on both sides (prototype `kvArchOpen` is global). Head style differs from «▸ Arxiv kvartallar (1)» (13.5px / 700
  #475569, #f8fafc, 44 high) as listed under I-18 / LND-19 (B17).
- B-11 / I-20: «Göl №1», «Göl №2» for sahib; «Hələ göl yoxdur — …» for teskilat and bos. Lake tiles I-21 n-a (L-52 exists
  in `docs/design/LAND_SPEC.md:520`).
- B-12 / I-22: row and card links `/orchards/{id}` (8 for sahib, 24 for teskilat at first view); see G-1 for what opens.
- B-14 / I-24 / I-25: muhasib@, baxis@: read-only banner, no all-orchards notice, everything else as sahib; menecer@: as
  sahib with the notice; aqronom@ 1280 / 390: banner, toggle, sections with fruit groups and group totals, no KPI row, no
  orchard summary, no archive, no lakes, 0 links (Q98 open, default a applied); operator@: no «Bütün bağlar» in the
  switcher and no land module (sent to /field-work); sezon@, sezonbaxis@, yeni@ (scoped): no «Bütün bağlar» option.
- B-16: Şamaxı list 500 → ErrorState «Məlumat yüklənmədi … Yenidən cəhd et» in place of the ledger, KPI and lakes stay;
  retry reads again, 15 rows (`r1-fail-list-f2.txt`).
- B-17: organisation rollup 503 → skeleton 984 × 62 while the read retries, ErrorState at 4.5 s, ledger stays; retry →
  KPI row (`r1-fail-orgrollup.txt`).
- B-18: rollup and Şamaxı list slowed 4 s → KPI skeleton 984 × 62 and five list skeleton rows, then the page
  (`r1-slow.txt`).
- Archive read 500 → ErrorState under the ledger, retry recovers; lakes read 500 → ErrorState inside the lakes card,
  retry recovers (`r1-fail-archived.txt`, `r1-fail-lakes-f2.txt`).
- B-20: archiving a parcel under one orchard updates the organisation KPI at once (8 → 6, 20,7 → 14,0 ha, 43 288 → 24 688);
  create / tenure writes go through the same `useInvalidateFarmLand` with `landKeys.orgRollup()`
  (src/features/land/api/useParcelMutations.ts:18; create not run live). The query cache is cleared on sign-in and
  sign-out (useLoginMutation.ts:15, useLogoutMutation.ts:29), so the org-rollup key without a user id does not leak
  between logins.
- Inventory references: AN-16, AN-17, AN-19, AN-22, AN-156, AN-157, AN-158, AN-177 exist in `docs/API_NEEDS.md`; OQ-2 c
  answered (`docs/OWNER_QUESTIONS_2026-11-03.md:11`); N5 a answered 2026-11-08 (`MORNING_QUESTIONS.md:85`); B14, B17,
  B18 named in A4 (lines 167, 172, 173). Every cited file:line points at the named code.
- Live-run claims of the inventory re-measured: prototype KPI «Bağ 4 · Kvartal 49 · 186,1 ha · 119 414 · 78% / 22%»,
  bars 121 / 34; orchard headers 42 / 49; sections Quba, Şamaxı, QA-Bağ, QA-SEZON; five lake tiles; no «Bütün bağlar»
  notice in the prototype; app 834 at 820 from the avatar group.

## Not verified

- Prototype B-5 (no kvartal in any orchard under «Bütün bağlar»): no such data set; code only (as the inventory says).
- Prototype roles other than Sahib under «Bütün bağlar»: the owner data's role users are scoped to QA-SEZON and get no
  «Bütün bağlar» (P:7893-7896); I-25 for those roles rests on the app's role model.
- B-20 create path live (code read only); the B-7 store key `f4|prd-f4-saftali` (behaviour checked, key not read).
- Hover / focus styles of rows and paging buttons under «Bütün bağlar» (same components as the B12b gate, not re-run).
- Seed note S-2 (other modules answer teskilat@ with Quba + Şamaxı): not opened.

## Scripts (round 1)

- `scripts/parity/s3-b13/gate-app-dump.mjs` [width] [login] [scope]: callouts, header buttons, KPI, ledger rows / phone
  headings, paging, archive, lakes, scroll width, requests, console.
- `scripts/parity/s3-b13/gate-app-fail.mjs` <pattern> [500|503|net|slow] [width] [login]: one read fails or is slow after
  the switch; states at time points and retry.
- `scripts/parity/s3-b13/gate-app-paging.mjs` [width] [login]: paging clicks, double click, switch both ways, reload.
- `scripts/parity/s3-b13/gate-app-archive.mjs` [width] [login] [parcel ...]: archive parcels, then the archive section
  under «Bütün bağlar» and back on one orchard.
- `scripts/parity/s3-b13/gate-app-rowclick.mjs` [width] [login] [row text]: row link → detail → Back.
- `scripts/parity/s3-b13/gate-proto-edges.mjs` [width]: prototype groups, double click, switch, reload, «Kvartal əlavə et».
- `scripts/parity/s3-b13/gate-heads-style.mjs` proto|app [width] [login]: orchard / group header computed styles.
- `scripts/parity/s3-b13/gate-scroll.mjs` proto|app [login] [widths]: document scroll width and the widest element.
