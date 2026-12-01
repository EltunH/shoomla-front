# BG3 round 1 - checker B (bw8e-land-tenure, bw5-subicare + OA1)

Start: 2026-12-01 21:36:44 · End: 2026-12-01 22:09:30 (wall about 33 min, much of it waiting for the gate's browser lock)

Scripts (all browsers through `../lock.mjs`): `B-openapi.py` (openapi facts), `B-own.mjs` (BW5 / OA1 rows, writes on
the wire, readers, «Bütün bağlar», en), `B-edge.mjs` (wizard step 1 edge set on «Subicarə»), `B-proto.mjs` (prototype
step 1 on «İcarə», edge set), `B-fail.mjs` (failure states injected with the page's own MSW `worker.use`: page.route
never sees MSW requests), `B-run.mjs` (re-runs a builder script unchanged with the lock). Outputs `out/`: `B-openapi.txt`,
`B-own-{1280,390}.txt`, `B-edge-{1280,390}.txt`, `B-proto-{1280,390}.txt`, `B-fail-{1280,390}.txt`,
`B-rerun-bw5-proto-1280.txt`, `B-rerun-bw5-app-1280.txt`, `B-rerun-bw8e{1,2,3,4}-app-1280.txt`, `B-rerun-bw8e3-app-390.txt`,
`B-vitest.txt` (landSubicareBw5, contractBW8e1..4, landKvartalExport: 6 files, 121 tests green).

## 1. bw8e-land-tenure.md

Checked: openapi `api/openapi.json` (`cdf4568`, `api/SOURCE.md`) for every request / response DTO the rows name
(`out/B-openapi.txt`); `src/mocks/contractDrift.ts:401-468` (BW8e entries); BR cites in `docs/backend/w9/BACKEND_REQUESTS.md`
and `docs/backend/REQUESTS-2026-12.md`; AN cites in `docs/API_NEEDS.md` (all 37 cited AN exist); app `/orchards`
(Quba, Şamaxı, «Bütün bağlar»), `/orchards/f1k1`, `f1k2`, `f1k3`, `f2k1`, `f2k2`, `f2k4`, the create / edit wizard, «Sil»,
archive, restore, lakes card, field-work plan drawer and completion, Əkinlər drawer; widths 1280 (all builder scripts) and
390 (`bw8e3` writes, `B-own`, `B-fail`); roles sahib, aqronom, muhasib, baxis, sezon, teskilat. Prototype: BW8e is a
contract slice with no prototype element of its own; the lease cell format P:553-554 / P:10689-10693 was read in code
only (not opened live on a leased kvartal of the owner data: not verified).
Result: fail

Holds (measured): list read `GET /v1/parcels?farmId,page,limit` (no `status`), `GET /v1/farms/f1`, `/parcels/groups`;
«Bütün bağlar» `GET /v1/farms/rollup` and detail `?farmId` (`B-rerun-bw8e1-app-1280.txt`); KPI, group headers, archive
row of sezon@, the Aqronom list / detail view only. Create body keys `clientUuid, farmId, irrigation, productId, rowGroups,
rowSpacingCm, sectionGapCm, startPoint, tenure, treeSpacingCm` (no null, no `trellis`), nested tenure the eight
`ParcelTenureFieldsDTO` keys with `contractAreaM2`, then `POST /parcels/{id}/trellis` `{cablesPerRow, custom, farmId,
lines, wireRows}`; one POST on a double click of «Kvartal yarat» (`B-own-*.txt` A8); edit PATCH keys inside
`UpdateParcelRequestDTO`, `materialNote: ""`, `sectionLengthsCm: null`, 423 clip / block dialogs and `applyImpact: true`;
«Sil» f2k4 `links` → DELETE `?farmId` 200 → list; archive refuses «ab» with the toast and sends `{archiveReason, farmId,
status, updatedAt}`, restore `{farmId, status, updatedAt}` (`B-rerun-bw8e3-app-{1280,390}.txt`). Tenure PATCH keys =
`UpdateParcelTenureRequestDTO` (ten keys, `contractAreaM2`, no `leaseAreaM2`), first edit of owned f1k1 `updatedAt: null`,
450 001 ₼ 422 with the amount text under the fee, the pai f2k2 «— haqq qeyd olunmayıb» (`B-rerun-bw8e2-app-1280.txt`).
Lakes: create `?farmId&active=true&page&limit`, the edit keeps a switched-off lake's name, the answer has the DTO keys
(`B-rerun-bw8e4-app-1280.txt`). The four rows the builder left «not live» now run live with injected failures, both
widths (`B-fail-*.txt`): E3-15 links 404 → «Bu parsel arxivə göndərilsin?» with «Səbəb (məcburi)», buttons «İmtina» /
«Arxivə göndər» only; E3-16 DELETE 422 `3.3.5-fuel` → toast «Parsel silinmədi: … (YD-0007)…», kvartal stays; E1-14 /
E1-15 row-list and timeline 404 → two «Məlumat yüklənmədi … Yenidən cəhd et» blocks, the detail renders; E2-12 tenure
422 `3.10.5-fk` → «Bu torpaq sahibi artıq aktiv deyil — başqasını seçin.» in the open form; E3-5 preview 404 → «—» in the
summary and «Kvartal yarat» still creates. No page overflow at 1280 or 390. The 404s in the runs are the scripts' own
orchard switch on a kvartal URL and the deleted f2k4's refetch, as the build notes say.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-1 | risk | The inventory describes the contract of `82533ed`, but the app follows `cdf4568` since FX2 (`ab3ae823`, 2026-11-30) and BW8f4; rows and facts now contradict the app: header «Backend: `82533ed` (= `api/openapi.json`)» (SOURCE.md says `cdf4568`); section 2 tenure GET (`leaseFee` / `leasePay` now optional, absent for a role without the finance read) and lease-schedule (403 for such a role); `LakeResponseDTO` W12 keys; **E4-4** «Aqronom … tenure, schedule read as today» and the BW8e4 build line «the Aqronom sees … illik ≈ 475 ₼» - live the Aqronom reads only `/tenure`, no `lease-schedule`, and the cell shows «müqavilə: 1 Mart 2021 → 1 Mart 2031» without fee, annual sum or pay; **E4-5** «`GET /lakes/options` still sent (#1 `pending`, BR-45)» - the entry is gone and the completion reads `GET /v1/lakes?active=true`; `REQUESTS-2026-12.md:33` lists that part of BR-45 as done and `:241` BR-45 is now «Water correction rights», so the BR-45 cite in drift #1, E4-5 and section 9 is stale; **E4-8** «`PUT /parcels/{id}/maturity` unchanged, #19 `BW8f`» - the test now asserts `PATCH /seasons/{id}/parcels/{parcelId}` (#19 removed by BW8f4); **E1-8** / section 4 `seasonWater` as a parcel extra - now its own read `GET /v1/irrigation/parcels/{id}/season-water`; section 1 «Q463 open (built a)» - Q463 b is built (OA3, `MORNING_QUESTIONS.md:1905-1906`). | n-a (contract) | `api/SOURCE.md`; `out/B-openapi.txt`; `src/features/land/components/ParcelAttributes.tsx` LeaseTerms (`readsFinance`); `src/test/contractBW8e4.test.tsx:229`, `:247-248`, `:334`; `out/B-own-1280.txt` «B aqronom»; `out/B-rerun-bw8e4-app-1280.txt` «aqronom lease cell» |
| B-2 | nit  | Section 10 names the tests `src/test/landContractBw8e<n>.test.tsx`; the files are `src/test/contractBW8e<n>.test.tsx` (the build notes use the real names). | n-a | `src/test/contractBW8e1.test.tsx` .. `4` |
| B-3 | nit  | The wiki API table still documents the old tenure / schedule shapes (`{annualAmount}` «inferred», no `ownerName`, `contractAreaM2`, `areaBasis`); the BW8e2 build note lists it as «Not done» (conflict 9), still open. | n-a | `wiki/modules/Orchards and Land.md:501-502` |

## 2. bw5-subicare.md (with OA1, owner Q472 b)

Checked: P:5404-5445 (step 1 markup), P:12903, P:13057-13073 (tenure options, `kvLeaseBad`, `kvStepOk`, `kvIsLease`),
P:553-554, P:10687-10693 (detail lease cell), prototype live step 1 on «İcarə» with owner data at 1280 / 390
(`B-rerun-bw5-proto-1280.txt`, `B-proto-*.txt`); app wizard create / edit at 1280 / 390 as sahib (`B-own-*.txt`,
`B-edge-*.txt`), en locale, readers aqronom / muhasib / baxis on f1k2, teskilat «Bütün bağlar»; owner answers Q471, Q472
(`MORNING_QUESTIONS.md:1974-1991`, `docs/questions/open-2026-11-23.md:257-268`), OQ-2 c, OQ-18, OQ-19; OA1 commit
`4d68943`, `task_plan.md:796`, `:810`, `progress.md:117`; `oa-small-slices.md` (no OA1 rows).
Result: fail

Holds (measured): options «Mülkiyyət, İcarə, İcarə (pai), Subicarə», default Mülkiyyət; select 774,383 458×43 at 1280
and 24,638 342×43 at 390 = prototype boxes (prototype three options, P:12903, Z-21.1 a adds the fourth); on «Subicarə»
the field reads «İcarəyə verən *» (304,512 928×43 / 24,806 342×43), the same three options as «İcarə», panel 928×237 at
304,668 (= prototype) and 342×237 at 24,979 (prototype 976, the 3 px the BW5 build already recorded); pay «İllik /
Rüblük» only; owner focused and left → «Bu sahə məcburidir»; fee «abc» / «-5» → «0 və ya daha böyük rəqəm yazın» and
«Növbəti» disabled, «0» / «1,5» accepted; start after end → «Başlama tarixi bitmə tarixindən sonra ola bilməz.» and
«Növbəti» disabled (prototype same text, P:13057 / P:13060 blocks the step); Escape keeps the wizard (= prototype P4).
Create: one POST on a double click, nested `tenure: SUBLEASE`, `contractAreaM2: 30000`, `leaseFee: 12000`, QUARTERLY;
detail «Subicarə — Quba Bələdiyyəsi», «120 ₼/ha/il · illik ≈ 360 ₼ (müqavilə 3 ha) · Rüblük · …» and the amber area box.
Edit of that kvartal opens on «Subicarə» with «İcarəyə verən *»; to «Mülkiyyət» sends the tenure PATCH `tenure: OWNED`
with every lease key null and the detail reads «Mülkiyyət»; f1k2 «İcarə» → «Subicarə» keeps the fee, pay and dates.
muhasib@ / baxis@ read «120 ₼/ha/il · illik ≈ 475 ₼ …», no write button. en: «Sublease», «Lessor *». No console error,
no overflow. Tests landSubicareBw5 green (`out/B-vitest.txt`).

| id   | severity | finding | prototype | app |
| ---- | -------- | ------- | --------- | --- |
| B-4  | risk | OA1 (owner Q472 b, `4d68943`) has no inventory rows: `oa-small-slices.md` has no OA1 section, `task_plan.md:796` / `:810` and `progress.md:117` name none, and the test cites rows «OA1-1, OA1-2» that exist in no file. The BW5 inventory, which is its home, still says Q472 a: line 3 «defaults Q471 a, Q472 a», S-2 «Torpaq sahibi *», Q-BW5-2 «Default: a»; the wiki says the same (`wiki/modules/Orchards and Land.md:655-658` «the counterparty label stays «Torpaq sahibi» (Q472 a …)»). The app shows «İcarəyə verən *» on «Subicarə» only (measured). | P:5417 «Torpaq sahibi» (prototype has no Subicarə) | `src/features/land/components/wizard/TenureFields.tsx:56`; `az.json:1598`, `en.json:1598`; `src/test/landSubicareBw5.test.tsx:64-87`; `out/B-own-1280.txt` A2, A10, A12 |
| B-5  | risk | S-16 says aqronom@ reads the «Subicarə» type **and the terms**; since FX2 the Aqronom (no finance read) gets no fee, pay or annual sum: the cell reads only «müqavilə: 1 Mart 2021 → 1 Mart 2031» and no `lease-schedule` is requested. The row (and its built line, which checked muhasib@ only) does not match the app. | P:553-554 (the cell shows the fee to every reader; no role gate) | `ParcelAttributes.tsx` LeaseTerms (`readsFinance`, `tenure.leaseFee === undefined` left out); `src/mocks/handlers/tenure.ts` `cardFor`; `out/B-own-1280.txt` «B aqronom» |
| B-6  | risk | S-17 built line says «teskilat@ «Bütün bağlar» opens the same wizard with the four kinds»; it does not. teskilat@ lands on «Sezon Bağı» (where the builder's count of 1 add button came from); after choosing «Bütün bağlar» there is no «Kvartal əlavə et» (0), the note «Bütün bağlar seçilib — … yalnız baxış …» shows, and a kvartal (f4k1) has 0 write buttons, as OQ-2 c requires. The behaviour is right; the inventory claim is unsupported. | P:280-282 (prototype opens it; OQ-2 c overrides) | `src/features/land/components/LandView.tsx` (`canWrite = roleCanWrite && farmId !== null`); `out/B-own-{1280,390}.txt` C; `scripts/parity/s3-bw/out/bw5-app-1280.txt` S-17 |
| B-7  | q    | Should the Aqronom see the lease fee, pay and annual sum on a kvartal? The prototype shows them to every role that opens the detail; LND-27 says the Aqronom reads Bağlar & Torpaq fully; the backend `cdf4568` (C 2.1) leaves `leaseFee` / `leasePay` out and refuses `lease-schedule` 403 for a role without the finance read, and the app follows it. Nearest answers: Q120 a (Aqronom amounts masked in field work, `MORNING_QUESTIONS.md:1237`), `:352` (roles without money read see no money), LND-27 (reads, view only). None names the lease fee. Default: a) keep it hidden (the Q120 a pattern; the backend cannot send it); b) show it and file a BR for the Aqronom's tenure money read. | P:553-554, P:10689 | `ParcelAttributes.tsx` LeaseTerms; `docs/inventory/drafts/fx2-contract-main.md:31` FX2-19 |
| B-8  | nit  | Under «İcarəyə verən *» the placeholder still reads «— torpaq sahibini seçin» and the hint «Reyestr → Tərəflər → Torpaq sahibləri …» (en «— choose the landowner»). Q472 b keeps the same list; it does not decide the placeholder wording, so the field mixes two names for one person. | P:5417-5419 | `TenureFields.tsx:59`, `:81`; `az.json:1599-1600`; `out/B-own-1280.txt` A2, D |
| B-9  | nit  | BW5 says the stale P:12733 cite was fixed in `LAND_SPEC.md`; `:251` was, `:478` (L-10) still reads «3: Mülkiyyət, İcarə, İcarə (pai) (P:12733)». | P:12903 | `docs/design/LAND_SPEC.md:478` |
| B-10 | nit  | The builder's re-run script `scripts/parity/s3-bw/bw5-app.mjs` no longer runs since OA1: it looks the owner field up as «Torpaq sahibi» (S-1 .. S-6 time out) and seeds `leaseAreaM2` for S-16 (renamed `contractAreaM2` in BW8e2), so S-16 reads nothing. PARITY_GATE point 6 wants the scripts re-runnable. | n-a | `out/B-rerun-bw5-app-1280.txt` |
| B-11 | nit  | «Prototype facts» say every non-Mülkiyyət kind is a lease (P:13073, P:13098, P:14755) but miss the detail rule `isLease: (meta.tenure||'').indexOf('İcarə')>-1`, under which a «Subicarə» kvartal would show no terms in the prototype. The app shows them (Q471 a: the İcarə form and money flow), which is right; the fact list is incomplete. | P:10687 | `ParcelAttributes.tsx` (lease terms for every non-OWNED kind) |

## Withdrawn

- Outside click on the dark backdrop closes the kvartal wizard at 1280 with the data typed (`out/B-edge-1280.txt` E5),
  where the prototype keeps it (`out/B-proto-1280.txt` P5): owner OQ-18 covers it (`docs/inventory/land-parcel-wizard.md:28`
  I-8 deferred). At 390 the click lands inside the full-width drawer, which stays.
- Fee «-5» refused in the app, accepted in the prototype (`type=number`, no message, `out/B-proto-1280.txt` P2): OQ-19 a
  (`land-parcel-wizard.md:172` I-152).
- Lease panel 3 px lower at 390 (979 vs 976): pre-existing on İcarə, recorded in the BW5 build note.
- The Aqronom's hidden lease money as a bug against LND-27: the backend sends none (C 2.1) and Q120 a masks the
  Aqronom's amounts elsewhere, so it is not a code bug; the open point is B-7 (q) and the stale rows B-1 / B-5.

## Owner questions

- B-7 (Aqronom and the lease fee): mapped onto Q120 a, `MORNING_QUESTIONS.md:352`, LND-27; none covers the lease fee
  directly, so it is asked. Blocks only S-16 / E4-4's money part.

## Not verified

- The prototype's lease cell live (P:553-554) on a leased kvartal of the owner data.
- Whether the real backend accepts `tenure: OWNED` with every lease key sent as `null` (openapi: «Null or absent: none»
  for `contractAreaM2`; the backend helper was not available to read). The mock accepts it (`out/B-own-1280.txt` A11).
- `bw8e1`, `bw8e2`, `bw8e4` builder scripts at 390 (not re-run: lock queue); `oa1-app.mjs` re-run timed out in the queue,
  its two rows were measured by `B-own` instead.
