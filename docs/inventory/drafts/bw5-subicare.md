# BW5 - «Subicarə» offered again on the kvartal tenure (Z-21.1 a) - inventory and behaviour table

Status: built 2026-11-19 (S-1 .. S-18, defaults Q471 a, Q472 a; see «BW5 build» below). Owner Q472 b (2026-11-30,
`MORNING_QUESTIONS.md:1985-1991`) replaced Q472 a: OA1 `4d68943` labels the field «İcarəyə verən» on «Subicarə» (rows
OA1-1, OA1-2 below). Group BW has no gate
(`task_plan.md:781`); the builder's own live run stays.

Line numbers in `src/` were read on 2026-11-19 from the working tree while another agent was editing `src/`: grep again
before editing.

## Source decisions

- Z-21.1 a (`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:313`: «1 a (Subicarə qalır) · 2 a (Aylıq qalır) · 3 b»;
  question and answer `code-sessions/SUALLAR-2026-11-04.md:238-250`, «Cavabın (1, 2, 3): 1 - a, 2 - a, 3 - b»).
- Vault after the answer: `texniki-hesabat/03-modullar/3.04-tenure.md:108` («1 a — Subicarə qalır; 2 a — «Aylıq»
  kanonik enum-a girmir, indiki kimi»), `:113`, `:121` (enum `OWNED · LEASE · SHARE_LEASE · SUBLEASE`, `leasePay`
  `ANNUAL · QUARTERLY`); `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:189` (backend: «kod dəyişmədi (Subicarə enum-da, «Aylıq»
  yoxdur)»).
- Sublease meaning in the vault: `3.04-tenure.md:59` «Subicarə semantikası: biz kirayəçiyik — `owner` = bizə icarəyə
  verən qarşı tərəf (ilkin icarəçi) … maliyyə axını İcarə ilə tam eynidir … Bizim icarəyə VERMƏYİMİZ scope-dan
  kənardır»; landowner required on İcarə / İcarə(pai) / Subicarə (`:29`), the counterparty is picked from «Torpaq
  sahibləri» (`:125`); lease fee allowed on Subicarə (`:30`); register statuses as İcarə (`:64`).
- Recheck: `docs/backend/w9/recheck-2026-11-19.md:154-160` (c) 6 «Offer SUBLEASE on new kvartals». Z-21.2 «Aylıq»: both
  sides have no monthly option, nothing changes (same lines).
- «Bütün bağlar» view only: OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`).

## Prototype facts (read from `sources/agri FMS.dc.html`, not checked live in this draft)

- The tenure select offers three kinds: `kvTenureOpts = ['Mülkiyyət','İcarə','İcarə (pai)']` (P:12903). The app comment
  and LAND_SPEC cite P:12733 for it (`TenureFields.tsx:14`, `docs/design/LAND_SPEC.md:251`, `:478`); P:12733 in today's
  copy is a count-dialog line, so that citation is stale.
- Every kind other than «Mülkiyyət» is a lease: `kvIsLease = tenure !== 'Mülkiyyət'` (P:13073) shows the lease panel
  (P:5427 `sc-if kvIsLease`); the save keeps fee, contract ha, dates and pay for any non-Mülkiyyət kind (P:13098); the
  lease-end warning runs for any non-Mülkiyyət kind (P:14755).
- «Subicarə» appears only in a static detail object (`a2 … ['Tip','Subicarə']`, P:7166-7168); whether that object is
  rendered anywhere: not verified.
- So showing «Subicarə» is an owner decision over the prototype's select (P:12903), and its behaviour is the prototype's
  lease behaviour (P:13073, P:13098, P:14755).

## Code paths today (file:line, what changes)

1. `src/features/land/components/wizard/TenureFields.tsx:14-15` `OFFERED = ['OWNED', 'LEASE', 'SHARE_LEASE']`, comment
   «SUBLEASE is shown only for a parcel that already has it (L-10)» → offer all four; `:23` the «keep the stored kind»
   branch becomes dead → remove with it.
2. `src/features/land/schemas.ts:558` comment «SUBLEASE awaits owner confirmation (LAND_SPEC L-10)» → Z-21.1 a.
   `:11` enum already has SUBLEASE (no change).
3. i18n: `land.tenure.types.SUBLEASE` exists in both locales (az `:1423` «Subicarə», en `:1423` «Sublease»): no new key.
4. Already lease-generic, no change (checked): `TenureFields.tsx:51` owner field and `:116` lease panel (`tenure ===
'OWNED'` hides), `src/features/land/schemas.ts:569-581` validation, `src/features/land/hooks/useSaveParcel.ts:52`,
   `src/features/land/parcelFields.ts:229`, `src/features/land/components/ParcelAttributes.tsx:193`, `:228-240`,
   `src/features/land/components/TenureBadge.tsx:17` (blue for every lease kind), mocks `src/mocks/tenure.ts:30-48`
   (`tenureViolation`: owner required, LANDOWNER of the farm), `src/mocks/handlers/tenure.ts:56-57`,
   `src/mocks/handlers/land.ts:286-291` (KPI owned share: SUBLEASE counts as leased), `:382` (export «İstifadə» text).
5. Docs (builder, not edited here): `docs/design/LAND_SPEC.md:251`, `:433`, `:478` (L-10 «pending» → Z-21.1 a, P:12903),
   `wiki/domain/Glossary.md:56`, `wiki/modules/Orchards and Land.md:568` («SUBLEASE not offered L-10»),
   `docs/inventory/land-parcel-wizard.md:50` I-30 (three options: becomes four by Z-21.1 a).
6. No mock seed has a SUBLEASE kvartal (grep `SUBLEASE` in `src/mocks`: 0 hits): the live run creates one through the
   wizard (rule «states reachable»).

## Behaviour table

| #    | input / action                                                              | expected result                                                                                                                                                                                                                                                                                                       | source                                                                                                     | test (planned name)                 |
| ---- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| S-1  | sahib@, Bağlar & Torpaq › «+ Yeni kvartal», step 1, open «Mülkiyyət»        | four options in this order: Mülkiyyət, İcarə, İcarə (pai), Subicarə; default Mülkiyyət                                                                                                                                                                                                                                | Z-21.1 a OQ2:313; 3.04:121 enum order; P:12903 (three, overruled)                                          | `landSubleaseBw5` S-1               |
| S-2  | pick «Subicarə»                                                             | «Torpaq sahibi *» (since OA1, Q472 b: «İcarəyə verən *», row OA1-1) appears (Registry landowners + «+ Yeni torpaq sahibi…»), the «İCARƏ ŞƏRTLƏRİ» panel appears with fee, contract ha, İllik / Rüblük, start, end, Müqavilə №                                                                                         | P:13073, P:5427 (lease = not Mülkiyyət); 3.04:29                                                           | S-2                                 |
| S-3  | «Subicarə», owner empty, focus the owner select and Tab away                | «Bu sahə məcburidir» under the owner (only after leaving the field)                                                                                                                                                                                                                                                   | 3.04:29; I-33 (`land-parcel-wizard.md:53`)                                                                 | S-3                                 |
| S-4  | «Subicarə», owner picked, fee «abc» / «-5»                                  | the fee error as on İcarə; step blocked                                                                                                                                                                                                                                                                               | `schemas.ts:574-577`                                                                                       | S-4                                 |
| S-5  | «Subicarə», start after end                                                 | the date-order error under the panel                                                                                                                                                                                                                                                                                  | `schemas.ts:578-580`                                                                                       | S-5                                 |
| S-6  | «Subicarə», owner, fee 120, contract ha 3, Rüblük, dates, finish the wizard | one parcel; `PATCH …/tenure` with `tenure: SUBLEASE`; toast as on any save                                                                                                                                                                                                                                            | 3.04:121; `useSaveParcel.ts:52`                                                                            | S-6                                 |
| S-7  | the detail of that kvartal                                                  | «İstifadə» reads «Subicarə — {owner}»; the lease terms block with the fee, the annual amount from the backend (contract ha basis, Z-21.3 b), Rüblük, dates                                                                                                                                                            | `ParcelAttributes.tsx:228-240`; Z-21.3 b                                                                   | S-7                                 |
| S-8  | that kvartal with an end date inside the warning days / past                | the expiry banner («bitir» / «bitib») as on İcarə                                                                                                                                                                                                                                                                     | P:14755; `ParcelAttributes.tsx:146-162`                                                                    | S-8                                 |
| S-9  | list and card views                                                         | the tenure badge «Subicarə» in blue (every lease kind blue)                                                                                                                                                                                                                                                           | `TenureBadge.tsx:17`                                                                                       | S-9                                 |
| S-10 | KPI row of the orchard                                                      | the Subicarə area counts on the leased side of «Mülkiyyət / İcarə»                                                                                                                                                                                                                                                    | `handlers/land.ts:286-291` (AN-158)                                                                        | S-10                                |
| S-11 | edit that kvartal: «Subicarə» → «Mülkiyyət», save                           | owner and lease panel hidden; the stored tenure becomes OWNED, lease values dropped                                                                                                                                                                                                                                   | `handlers/tenure.ts:56`; 3.04:125 (İcarə → Mülkiyyət)                                                      | S-11                                |
| S-12 | edit an İcarə kvartal: «İcarə» → «Subicarə», save                           | the lease values stay; tenure SUBLEASE                                                                                                                                                                                                                                                                                | 3.04:125 (whole segment replaced)                                                                          | S-12                                |
| S-13 | the pay select on «Subicarə»                                                | İllik, Rüblük only (no «Aylıq»)                                                                                                                                                                                                                                                                                       | Z-21.2 a; 3.04:121 (`ANNUAL · QUARTERLY`)                                                                  | S-13                                |
| S-14 | kvartal export (CSV) of that orchard                                        | «İstifadə» column «Subicarə», owner name, contract ha, fee                                                                                                                                                                                                                                                            | `handlers/land.ts:382`; B20c export                                                                        | `landKvartalExport` S-14 (new case) |
| S-15 | en locale, S-1                                                              | «Sublease» in the select, badge and detail                                                                                                                                                                                                                                                                            | en `:1423`                                                                                                 | S-15                                |
| S-16 | muhasib@ / aqronom@ / baxis@ open the S-6 kvartal                           | read the type «Subicarə» and the dates; Mühasib / Baxış also the fee, pay and annual sum; the Aqronom gets no lease money since FX2 (FX2-19: backend `cdf4568` sends no `leaseFee` / `leasePay`, `lease-schedule` 403 without the finance read): money part `deferred` Q608 (default a, built a); no wizard (readers) | LND-27; `land/permissions.ts`; FX2-19 (`fx2-contract-main.md:31`); Q608 (`MORNING_QUESTIONS.md:3703-3713`) | existing reader tests + S-16        |
| S-17 | «Bütün bağlar» (teskilat@)                                                  | n-a OQ-2 c: view only, no «Kvartal əlavə et» (0 buttons), the view-only note, a kvartal (f4k1) has 0 write buttons; no wizard to open                                                                                                                                                                                 | OQ-2 c; `LandView.tsx` (`canWrite = roleCanWrite && farmId !== null`); gate BG3 G-16                       | live only                           |
| S-18 | 390 px: step 1 with «Subicarə»                                              | the select shows the longest label without cut; lease panel two columns as today; no sideways scroll                                                                                                                                                                                                                  | mobile-first rule; P:5430 two columns                                                                      | live only                           |

## Live check plan

- Prototype (only for the lease panel behaviour that «Subicarə» copies from «İcarə»): serve with
  `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources`, open «+ Yeni kvartal», pick «İcarə»; stop the
  server by its PID. The prototype select has no «Subicarə» (P:12903): S-1 is compared with this table, not the
  prototype.
- App (`npx vite`) at 1280 and 390: sahib@shoomla.az on Quba Bağı (S-1 .. S-15), muhasib@ / aqronom@ / baxis@ (S-16),
  teskilat@shoomla.az (S-17).

## BW5 build (2026-11-19)

Prototype live check (owner data, `scripts/parity/s3-bw/bw5-proto.mjs`, `out/bw5-proto-{1280,390}.txt`): the select
offers three kinds, default «Mülkiyyət» (P:12903 confirmed); «İcarə» and «İcarə (pai)» show «Torpaq sahibi *» and the
«İCARƏ ŞƏRTLƏRİ» panel (Haqq, Müqavilə sahəsi, Ödəniş qrafiki İllik / Rüblük, başlayır, bitir); select 774,383 458 × 43
and panel 304,668 928 × 237 at 1280, 24,638 342 × 43 and 24,976 342 × 237 at 390. Corrections to the table: S-2 the
prototype panel has no «Müqavilə №» (the app's İcarə panel has «Müqavilə nömrəsi», pre-existing, same 237 px height);
S-6 a new kvartal carries its tenure in `POST /v1/parcels` (`useSaveParcel`), `PATCH …/tenure` is the edit (S-11, S-12).

| #    | status                                            | reference                                                                                                                                                                                                                                                                                                    |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S-1  | built                                             | `src/features/land/components/wizard/TenureFields.tsx` `OFFERED` four kinds; test landSubicareBw5 S-1; live 1280 / 390 = prototype box                                                                                                                                                                       |
| S-2  | built                                             | owner + panel already lease-generic; test S-2; live panel 928 × 237 (1280) / 342 × 237 (390), same as İcarə                                                                                                                                                                                                  |
| S-3  | built                                             | test S-3; live «Bu sahə məcburidir» after Tab                                                                                                                                                                                                                                                                |
| S-4  | built                                             | `src/features/land/schemas.ts` lease checks; test S-4                                                                                                                                                                                                                                                        |
| S-5  | built                                             | test S-5                                                                                                                                                                                                                                                                                                     |
| S-6  | built                                             | create with `tenure: SUBLEASE` (POST); test S-6; live created                                                                                                                                                                                                                                                |
| S-7  | built                                             | test S-7; live «Subicarə — Quba Bələdiyyəsi», «120 ₼/ha/il · illik ≈ 360 ₼ (müqavilə 3 ha) · Rüblük · …»                                                                                                                                                                                                     |
| S-8  | built                                             | test S-8 (green before: reader)                                                                                                                                                                                                                                                                              |
| S-9  | built                                             | test S-9; live badge 11px / 600 rgb(3, 105, 161) on rgb(224, 242, 254), as İcarə                                                                                                                                                                                                                             |
| S-10 | built                                             | test S-10 (`ownedPercent` falls)                                                                                                                                                                                                                                                                             |
| S-11 | built                                             | test S-11 (the «keep the stored kind» branch it used is removed)                                                                                                                                                                                                                                             |
| S-12 | built                                             | test S-12                                                                                                                                                                                                                                                                                                    |
| S-13 | built                                             | test S-2 (İllik / Rüblük only)                                                                                                                                                                                                                                                                               |
| S-14 | built                                             | test landKvartalExport «BW5 S-14»                                                                                                                                                                                                                                                                            |
| S-15 | built                                             | test S-1 (en «Sublease»)                                                                                                                                                                                                                                                                                     |
| S-16 | built; money part for the Aqronom `deferred` Q608 | test S-16; live muhasib@ reads the type and terms, no «Redaktə». aqronom@ (gate BG3 G-15, `scripts/parity/gates/bg3/B/out/B-own-1280.txt` «B aqronom»): only «müqavilə: 1 Mart 2021 → 1 Mart 2031», no fee / pay / annual sum, no `lease-schedule` request (FX2-19; owner question Q608, default a, built a) |
| S-17 | n-a OQ-2 c                                        | gate BG3 G-16 (`B-own-{1280,390}.txt` C): teskilat@ on «Bütün bağlar» has 0 «Kvartal əlavə et», the view-only note, 0 write buttons on f4k1; the builder's 1 add button came from «Sezon Bağı», not «Bütün bağlar» (the earlier «opens the same wizard» line was wrong)                                      |
| S-18 | built                                             | live 390: select 342 wide, «Subicarə» not clipped, no page overflow                                                                                                                                                                                                                                          |

Tests seen red before the code: S-1, S-2 + S-13, S-3, S-4 + S-5, S-6 + S-7, S-12 (6 of 10); S-8, S-9 + S-10, S-11, S-16 and
the export S-14 were green before (the readers were lease-generic). Pre-existing, not from BW5: at 390 the lease panel sits
3 px lower than the prototype's (979 vs 976) on İcarə too. Docs updated: `docs/design/LAND_SPEC.md` (L-10, tenure rows),
`docs/inventory/land-parcel-wizard.md` I-30; the wiki pages (`wiki/domain/Glossary.md:56`, `wiki/modules/Orchards and
Land.md:568`) wait for the wiki ingest.

## Open questions (filed in MORNING_QUESTIONS.md as Q464 .. Q472)

- **Q-BW5-1 - which direction «Subicarə» means.** The owner's question described it as «icarəyə götürdüyün torpağı
  başqasına vermək» (`SUALLAR-2026-11-04.md:240`: we lease land out); the vault spec says we are the sublessee and leasing
  out is out of scope (`3.04-tenure.md:59`), and the backend kept that code (`DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:189`).
  The two readings differ in money: as the sublessee we pay the fee (a cost, as İcarə); leasing out would be income and
  the kvartal is not ours to work. Choices: a) vault reading: we took the land from a lessee, the fee is our cost, the
  form is the İcarə form; b) the question's reading: we lease our leased land out (a new money flow and no field work on
  it; a backend change, `3.04-tenure.md:59` «⏳ #25»). Default: a.
- **Q-BW5-2 - the counterparty label on «Subicarə».** The field says «Torpaq sahibi» while on a sublease the counterparty
  is the first lessee (`3.04-tenure.md:59`), still picked from «Torpaq sahibləri» (`:125`). Choices: a) keep «Torpaq
  sahibi» (one field, one list, no new text); b) on Subicarə only, label «İcarəyə verən» with the same list. Default: a.
  Answered: Q472 b (owner 2026-11-30, `MORNING_QUESTIONS.md:1991`); built in OA1 `4d68943` (rows OA1-1, OA1-2).

## OA1 - «İcarəyə verən» on a sublease (owner Q472 b, commit `4d68943`)

The label of the counterparty field follows the kind: «Subicarə» names the first lessee, the other lease kinds keep
«Torpaq sahibi»; the list stays the Registry landowners (`3.04-tenure.md:125`). Prototype: P:5417 «Torpaq sahibi»
(the prototype has no «Subicarə», P:12903), so the label is the owner's decision. Code
`src/features/land/components/wizard/TenureFields.tsx:55-56`; keys `land.wizard.sublessor` az «İcarəyə verən», en
«Lessor» (`az.json:1598`, `en.json:1598`). Test `src/test/landSubicareBw5.test.tsx:64-88` («S-2, S-13», comment «OA1-1,
OA1-2»).

| #     | input / action                                    | expected result                                                                                                         | source                         | status | test                             |
| ----- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------ | -------------------------------- |
| OA1-1 | sahib@, «+ Yeni kvartal», step 1, pick «Subicarə» | the field reads «İcarəyə verən *» (en «Lessor *»), no «Torpaq sahibi»; options the landowners + «+ Yeni torpaq sahibi…» | Q472 b; `TenureFields.tsx:56`  | built  | `landSubicareBw5.test.tsx:68-73` |
| OA1-2 | same wizard, switch «Subicarə» → «İcarə»          | the field reads «Torpaq sahibi *» again, no «İcarəyə verən»                                                             | Q472 b (Subicarə only); P:5417 | built  | `landSubicareBw5.test.tsx:85-87` |

Live: gate BG3 `scripts/parity/gates/bg3/B/out/B-own-1280.txt` A2, A10, A12 («İcarəyə verən *» on «Subicarə» only).
Not covered here: the placeholder «— torpaq sahibini seçin» and hint under the field keep the landowner wording (gate
BG3 G-18, nit; Q472 b does not decide it).

## Conflicts found

- Owner question text vs vault on the sublease direction (Q-BW5-1).
- Stale prototype line P:12733 in `TenureFields.tsx:14` and `LAND_SPEC.md:251`, `:478`; today's line is P:12903.
