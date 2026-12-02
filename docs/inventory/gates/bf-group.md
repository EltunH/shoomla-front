# Gate: BF - alerts, materials import, tara credit (group gate, round 1)

Date: 2026-12-02
Checked: three fresh worker-medium checkers on the common brief `scripts/parity/gates/bf/BRIEF.md` (A: bf1 + bf3,
B: bf2a + bf2b, C: bf2c + bf2d), 16:39 - 17:10 AST; scripts and outputs in `scripts/parity/gates/bf/`. Sections joined
verbatim by the builder; only the id cell of each findings row is renumbered, prose keeps the checker ids:
A-1 = G-1, A-2 = G-2, A-3 = G-3, A-4 = G-4, A-5 = G-5, A-6 = G-6, A-7 = G-7, A-8 = G-8, B-1 = G-9, B-2 = G-10, B-3 = G-11, B-4 = G-12, B-5 = G-13, B-6 = G-14, C-1 = G-15, C-2 = G-16, C-3 = G-17, C-4 = G-18, C-5 = G-19, C-6 = G-20, C-7 = G-21. Owner questions keep their ids A-q1 .. A-q3.
Overall: fail (4 bug, 6 risk, 11 nit, 0 q in tables; 3 owner questions).

## bf1-materials-import.md

Checked: prototype P:271-276, P:4640-4689, P:9409-9444, P:9484-9505, P:9522-9538, P:9572-9573, P:14289-14321 (read);
prototype live Reyestr › Materiallar at 1280 with the owner export `agri-data-2026-11-03.json` (Sahib, Mühasib test):
`scripts/parity/gates/bf/A-bf1-proto.mjs` → `out/A-bf1-proto-1280.txt`. App `/registry/materials` at 1280 and 390:
`A-bf1-app.mjs` → `out/A-bf1-app-1280.txt`, `out/A-bf1-app-390.txt`. Roles: sahib@, muhasib@, baxis@, menecer@,
aqronom@, sahib@ «Bütün bağlar», teskilat@, sezonbaxis@, Sahib on an archived Quba Bağı (FARMS status flipped in the
page). Code: `CatalogView.tsx:57-118`, `importConfig.ts:64-146`, `ImportModal.tsx:138-160`, `MaterialImportDialog.tsx:88-166`.
Result: pass

Holds (measured): header «İmport» 93 × 34 and «İxrac» 83 × 34 at y 98 for Sahib, Menecer and teskilat@ (all three also
get «Yeni material», so they write the catalogue); only «İxrac» for Mühasib, baxis@, sezonbaxis@, Aqronom, «Bütün
bağlar» and the archived farm (Q161 b, Q162 a, Q131 b, decision 6a); prototype shows Mühasib «İmport», «İxrac» (B-15,
live R), app follows Q161 b. Modal «İmport — Materiallar» texts equal the prototype's (sub, «Nümunə şablon (CSV)», «İlk
sətir başlıqdır», empty note, «Bağla», «Yaz — 0 qeyd» disabled); 880 × 732 with the preview at 1280 (prototype 880 ×
726), 350 × 792 at 390, page overflow 0 on both widths. Template file `import-sablon-materials.csv` = BOM + the owner's
`sources/import-sablonlar/4-materiallar.csv` byte for byte (CRLF). Edge paste: «a» and an empty name XƏTA «ad boş və ya
çox qısadır», «ab» YENİ, 120 × «U» YENİ, 121 × «V» XƏTA «ad 120 simvoldan uzundur», «LİTR» accepted (Q637 a, case
free), «xyz» dose unit XƏTA (Q637 a; prototype keeps «xyz», live), « 7 » → 7, «Parsinka (stolba)» (az base label) and
«Trellis post» (stored base name) both DƏYİŞİKSİZ (Q640 a, M-11), «Yaz — 0 qeyd» disabled while any XƏTA (Q160 b). PHI
mapped from «PHI (gün)» (Q638 a: preview «… · 14 · 300 ·»; prototype loses it, live «Bordo qarışığı · litr · 20 · 300»).
Write: a double click sends one `POST /v1/imports/materials` with `dryRun:false`, the button is disabled + `aria-busy`
at once, toast «İmport: 1 yeni, 0 ötürüldü», the row is listed «istifadəçi əlavəsi»; a 500 keeps the modal open with
«Xəta baş verdi. Yenidən cəhd edin.» (`ImportModal.tsx:149-153`). An outside click closes the modal (OQ-24; the
prototype keeps it on Escape and outside click, live). Export: `agri-reyestr-materials-2026-12-02.csv`, BOM, quoted
cells, «;», CRLF, head as P:14301, base rows with the az labels («Parsinka (stolba)», «Anker» …, Q640 a), «Doza vahidi»
only with a dose (P:14303), «deaktiv» for an off row; toast «CSV yükləndi — import formatı ilə uyğundur»; a double click
sends one `GET /v1/materials/catalog/export`; a 500 toasts «Fayl hazırlanmadı — yenidən cəhd edin.» with no file;
«Bütün bağlar» asks `farmId=all`; baxis@ downloads the same file. AN-9 (`docs/API_NEEDS.md:22`), BR-96 / BR-97
(`BACKEND_REQUESTS.md:965`, `:982`) exist; Q160 b, Q161 b, Q162 a, Q637, Q638, Q640 exist with the cited defaults.

| id  | severity | finding                                                                                                                                                                                                                          | prototype                | app                                                            |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------- |
| G-1 | nit      | M-18 «now» says «no «baza» rows (backend starts empty)», but the built export lists seven «baza» rows (the mock seeds base rows on every farm, the inventory's own M-11 note). Superseded row text.                              | P:14302 base rows «baza» | `out/A-bf1-app-1280.txt` «E line» rows 2-8 «baza»              |
| G-2 | nit      | The builder's evidence file `scripts/parity/bf/out/bf1-materials-import-app-1280.txt` shows English base names («Trellis post», «Anchor») in the export; today's app writes the az labels (Q640 a). The cited out file is stale. | -                        | `out/A-bf1-app-1280.txt` «E line» «Parsinka (stolba)», «Anker» |
| G-3 | nit      | Behaviour row B-4 / M-7 «length limit as the form (Q542 b)»: the measured limit is 120 (Q168 a, `importConfig.ts:70-73`), the inventory still lists the form's limit as not verified.                                            | P:9486 (90)              | live rows 11 / 12                                              |

Owner questions: none (Q637, Q638, Q640 cover the differences found).

Not verified: the header switch «İlk sətir başlıqdır» toggled (my locator found no checkbox role; the text is present);
the prototype export file in my own run (download timed out, `out/A-bf1-proto-1280.txt` «E export FAILED»; the builder's
prototype run has it); whether the «Bütün bağlar» export carries the user materials of Şamaxı Bağı too (14 lines, the
same count as Quba Bağı alone); a `.xlsx` file pick; YENİLƏMƏ in the prototype (as the inventory says).

## bf3-q631-tara-credit.md

Checked: prototype P:2153, P:8300-8334 (ledger, `lastIso`), P:9209-9231, P:16085-16104 (read); prototype live with the
owner export: a credit tara purchase without supplier (Alış, 3 × Plastik yeşik, Nisyə), Kassa «Verəcək — kənar» opened
before / after, the Sərmayə detail: `A-bf3-proto.mjs` → `out/A-bf3-proto.txt`. App `/materials` (Tara receipt),
`/finance?tab=capex` (row, detail), `/finance?tab=cash` (Kassa): `A-bf3-app.mjs` → `out/A-bf3-SE-1280.txt`,
`A-bf3-SA-1280.txt` (Sahib, second write, «Bütün bağlar»), `A-bf3-F-1280.txt` (500 / 409 / 423 / 422), `A-bf3-FX-1280.txt`
(archived orchard), `A-bf3-M-1280.txt` (Mühasib, baxis@, Menecer in the same page after sign-out), `A-bf3-PS-390.txt`
(390, picker list, add). Code: `ExpenseDetailDialog.tsx:91-160`, `:328-418`; `mocks/handlers/finance.ts:808-821`,
`:473-479`, `:2349-2356`, `:5848-5886`; `mocks/session.ts:139-160`; `finance/permissions.ts:17-40`.
Result: fail

Holds (measured): the tara form writes TA-035 on «Nisyə» without supplier (toast «TA-035 yazıldı · TA-035 sərmayəyə
düşdü (nisyə → verəcək)»); the Sərmayə row «— · veriləcək · 9 ₼», buttons eye and × only; the detail «Tərəf —», «Status
veriləcək», «Ödənilib 0 ₼», «QALIQ 9 ₼» (state and remaining agree, before and after the write; GET answers
`state OWED`, `remaining 900`); «Təchizatçını yaz» disabled (`cursor: not-allowed`) until a pick and a forced click sends
nothing; the list = the farm's customers and suppliers sorted («Aaf Meyvə MMC» … «Yara Azerbaijan»), search «box» →
«Box Pak MMC», «+ Yeni təchizatçı əlavə et… (tam forma)» opens «Yeni təchizatçı»; a double click sends ONE `PATCH
/v1/finance/events/ev-ta-TA-035/party` with `{farmId, updatedAt, partyId}`, the button disabled + `aria-busy` at once;
toast «Box Pak MMC bu qeydə yazıldı — borc onun «Verəcək» qalığındadır»; then «Tərəf Box Pak MMC», no picker; a second
PATCH with the fresh stamp answers 422 `party-fix` (T-11); the row gets «Ödə — Box Pak MMC»; Kassa «Verəcək — kənar»
10 425 → 10 434 ₼, Box Pak 1 200 → 1 209 ₼. Escape and an outside click while picking close the dialog and write
nothing. Failures: 500 «Xəta baş verdi. Yenidən cəhd edin.», 409 «Qeyd başqa istifadəçi tərəfindən dəyişdirilib …» and
the detail re-reads, 423 «Dövr bağlıdır (Quba Bağı): 31.12.2026 və əvvəli kilidlidir …», 422 `3.10.5-fk` «Bu tərəf artıq
aktiv deyil — başqasını seçin.» under the field with no toast; the pick and the enabled button stay in every case.
Roles: Mühasib gets the block; baxis@, Menecer and «Bütün bağlar» get no block (T-9, B-11, B-12). 390: detail 350 × 860,
save 128 × 33, page overflow 0.

Owner risks (verdicts):

1. «son ödəniş» moves after the supplier write without a payment: confirmed live, Box Pak «son ödəniş 15.09.2026» →
   «02.12.2026», the only write was the PATCH (`out/A-bf3-SA-1280.txt` «K before» / «K after»). Cause: the date is the
   last movement, not the last payment: the mock takes the latest ledger item or live payment (`mocks/handlers/finance.ts:473-479`),
   the backend document defines `lastMovementDate` the same way (`docs/backend/FINAL-2026-12.md:5517`), and the prototype
   does the same (P:8325 an unpaid «sərmayə» record sets `lastIso`; live: its «—» row reads «son ödəniş 02.12.2026» for a
   debt nobody paid, `out/A-bf3-proto.txt` «K1 row of 02.12.2026»). Not a BF3 defect: any new credit record moves it.
   The label «son ödəniş» (P:2153) misnames it → A-q1.
2. Two contradictory hints in the detail: confirmed → A-4 (bug). The state badge never disagrees with the remaining
   (veriləcək / QALIQ 9 ₼ before and after).
3. Archived orchard (T-9): the write is allowed and works: the page shows «Bu bağ arxivdədir — yalnız baxış. Burada yalnız
   hesablaşma yazılır: ödənişlər, kassa əməliyyatları, ləğvlər, maaş hesabl…», the block is there (`canSettle`,
   `ExpenseDetailDialog.tsx:146-149`), one PATCH, «Tərəf Box Pak MMC», the row «Ödə» (`out/A-bf3-FX-1280.txt` «X …»;
   the mock lets it through `session.ts:146-147`, BR-98 asks the same). Reading a party write as a «settlement» is the
   builder's extension of decision 6a (the backend's `@AllowsArchivedFarm` list has no such route today); without it a
   party-less debt on an archived farm could never be paid (Q631 a pays only after the supplier) → A-q2. The same detail
   also shows the no-edit note next to the block (A-4).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                                                | app                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-4 | bug      | The detail shows two contradicting hints at once. Sahib / Mühasib on an active farm: the «TƏCHİZATÇI YAZ» block («… Təchizatçı bir dəfə yazılır …») sits directly above «TARİXİ DÜZƏLT» «Məbləğ, tərəf və kateqoriya dəyişmir — səhv qeyd üçün «Ləğv et» + yenidən yarat …», which tells the user the party cannot change while the block above changes it. On an archived farm the block sits next to «Bu qeyd redaktə olunmur: avto-yaranan (iş haqqı · yanacaq · tara) …». The builder noted it in the inventory «Build result» and left it. | P:16104 (the text was true there: no party write exists) | `ExpenseDetailDialog.tsx:146-158`; `az.json:5182`, `:5187`, `:5193`; `out/A-bf3-SE-1280.txt` «D all lines», `out/A-bf3-FX-1280.txt` «X all lines»                                                                                                                                                                                                                                                                                  |
| G-5 | risk     | False prototype claim in the inventory: the header («Kassa «Verəcək — kənar» lists no such debt»), T-12 («live K») and B-15 («none») say the prototype Kassa does not show the party-less debt. Live it does: after the write «Verəcək — kənar» lists a «—» Təchizatçı row «son ödəniş 02.12.2026 · 9 ₼ · Ödə» (from `r.party                                                                                                                                                                                                                   |                                                          | '—'`, P:8325). The builder's script never expanded the list (`scripts/parity/bf/bf3-capex-noparty-proto.mjs` step K reads the collapsed headers only). Q631 was answered with a context that lacks this fact; the prototype's way (pay the «—» row) is close to Q631 choice b. The app follows Q631 a (no row, the 9 ₼ is in no Kassa total) — correct against the answer, but the decision rests on an incomplete context → A-q3. | live `out/A-bf3-proto.txt` «K1 row of 02.12.2026»; P:8325, P:9231 | `out/A-bf3-SA-1280.txt` «K before» / «K after» (no «—» row, 10 425 ₼ until the supplier) |
| G-6 | nit      | Empty search («zzz») opens an empty listbox with no «nothing found» text, though `emptyText` is passed (`ExpenseDetailDialog.tsx:384`). Prototype tara picker not compared.                                                                                                                                                                                                                                                                                                                                                                     | not verified                                             | `out/A-bf3-PS-390.txt` «P zzz popup ["listbox:"]»                                                                                                                                                                                                                                                                                                                                                                                  |
| G-7 | nit      | Q639 a names the button «Yadda saxla»; the app says «Təchizatçını yaz» (`az.json:5192`). Wording only.                                                                                                                                                                                                                                                                                                                                                                                                                                          | -                                                        | `out/A-bf3-SE-1280.txt`                                                                                                                                                                                                                                                                                                                                                                                                            |
| G-8 | nit      | The archived-farm notice lists the settlement writes («ödənişlər, kassa əməliyyatları, ləğvlər, maaş hesabl…») without the supplier write the page allows.                                                                                                                                                                                                                                                                                                                                                                                      | -                                                        | `out/A-bf3-FX-1280.txt` «X archived notice»                                                                                                                                                                                                                                                                                                                                                                                        |

Owner questions:

- A-q1 (risk 1; no existing answer covers the label): Kassa balans sətrində «son ödəniş {tarix}» əslində son hərəkətin
  tarixidir (son qeyd və ya ödəniş; prototip P:8325, backend `lastMovementDate`), ona görə ödəniş olmadan da dəyişir
  (təchizatçı yazılanda 15.09 → 02.12). a) mətn «son hərəkət {tarix}» olsun; b) yalnız ödəniş tarixi göstərilsin
  (backend-ə yeni sahə); c) prototip kimi qalsın. Tövsiyəm: a [Ehtimal].
- A-q2 (T-9; Q639 a's text says nothing about archived farms, only its «Built» line does): arxivdəki bağda təchizatçısız
  nisyə qeydinə təchizatçı yazmaq «hesablaşma» sayılıb icazəlidir (qərar 6a-nın genişlənməsi). a) icazəli qalsın (yoxsa
  bu borc heç vaxt ödənə bilməz); b) arxivdə yazılmasın. Tövsiyəm: a [Ehtimal].
- A-q3 (Q631 context gap, A-5): prototipdə tərəfsiz nisyə borcu Kassa «Verəcək — kənar»da «—» təchizatçı sətri kimi
  «Ödə» ilə görünür; app Q631 a ilə onu heç bir siyahıda / cəmdə göstərmir. Q631 a qalırmı, yoxsa borc Kassa cəmində
  (məs. «Təchizatçısız — 9 ₼» sətri, «Ödə»siz) görünsün? Tövsiyəm: a qalsın, amma Kassa cəmində «təchizatçısız» sətri
  ödənişsiz görünsün [Təxmin edirəm].

Not verified: what the prototype's «Ödə» on the «—» row pays (not clicked); whether the prototype's «Verəcək — kənar»
total includes the 9 ₼; T-13 (no overdue alert for a party-less due date) live; B-13 with many suppliers; the void (×)
of the party-less event (T-14) live; the «+ Yeni təchizatçı» save path back into the picker.

## bf2a-alerts-screen.md

Checked: prototype P:226-229, P:2312-2359 (markup read), P:14660, P:14765-14785, P:16879 (code read); prototype live 390
(`scripts/parity/bf/bf0b-alerts-proto.mjs 390`, owner data `agri-data-2026-11-03.json`, out `B-proto-390.txt` in my
scratchpad, summary below). App http://localhost:5173 routes `/`, `/alerts`, `/finance`, `/registry/staff`,
`/field-work`, `/materials`, `/orchards`, widths 1280 / 390; roles sahib@, muhasib@, menecer@, baxis@, aqronom@,
operator@, teskilat@ («Bütün bağlar»), sezonbaxis@, yeni@, bos@. Scripts `scripts/parity/gates/bf/B-bell.mjs` (parts a, b,
c, d), `B-stale.mjs`, the builder's `scripts/parity/bf/bf2-alerts-app.mjs` re-run by me (steps S, E, B, R at 390; A, M, K
Maliyyə at 1280). Outputs `scripts/parity/gates/bf/out/B-bell-a.txt`, `B-bell-b.txt`, `B-bell-c.txt`, `B-bell-d.txt`,
`B-stale.txt`, `B-app-390.txt`, `B-app-k.txt`. Code: `src/app/layout/TopBar.tsx`, `src/features/alerts/api/alertsApi.ts`,
`src/features/alerts/components/AlertsView.tsx`, `src/mocks/alerts.ts`, `src/mocks/handlers/alerts.ts`,
`src/shared/api/queryClient.ts`, `src/features/auth/api/useLogoutMutation.ts`.
Result: fail

Holds (measured): Bell request (owner risk 3): one `GET /v1/alerts/summary?farmId=f1&belowNormDays=7` on sign-in, none on
`/finance`, `/registry/staff`, `/field-work`, `/materials`, `/orchards`, `/` (staleTime 30 s, `queryClient.ts:6`), the bell
«44» on each (B-bell-a). Idle 70 s: exactly 1 read, at about +50 s of the idle window (60 s `refetchInterval`,
`alertsApi.ts:9`, `:75`); no tight loop. Farm switch Şamaxı: one read `farmId=f2`, bell «4»; back to Quba: no read (cache),
«44». «Bütün bağlar» (teskilat@): one read `farmId=all` with no `belowNormDays` (BR-92), bell «2»; Sezon Bağı start read
`farmId=f4` (B-bell-b). Logout: path `/login`, 0 summary reads in the next 70 s (`queryClient.clear()`,
`useLogoutMutation.ts`); the next user yeni@ in the same tab: bell never shows the old «2», «no bell» then «(no badge)» for
1.2 s and settled, one read `farmId=f3`. Failed read (500 stub from load): no badge, no toast, 1 read in 15 s (500 is not
retried, `queryClient.ts:9-12`); after the stub is lifted the next poll brings «44» back at +50 s (B-bell-d). Roles
(B-bell-c): operator@ and aqronom@ no bell and no summary read; muhasib@, baxis@, menecer@ bell «43» (the lock row is the
Sahib's, `src/mocks/alerts.ts:552`); sezonbaxis@ «2»; bos@ read `farmId=f3`, no badge. 390 (B-app-390): head «44 aktiv
siqnal» = bell = chip «Hamısı · 44», bell 36 × 36 badge rgb(239, 68, 68), rows 360 wide, overflow 0; prototype 390 rows
360 wide, overflow false. Empty farm (yeni@): green card «Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır», no badge.
Baxış reads `/alerts` (43); Operator → `/field-work`, no nav item. Seen toggle shows only with a seen row or in the seen
view (`AlertsView.tsx:115`), as P:14784 `alSeenHas`. List head hint «— sətrə klik aid səhifəyə aparır · həll olunan özü
itir» in `az.json:5592`, as P:2343.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                                                      | app                                                                                                                                          |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| G-9  | risk     | The bell count and the list head stay unchanged after a cause is solved in the app: the bell shows a count the screen's own hint denies («həll olunan özü itir»). Booking the November salary from the alert's own dialog (toast «2 maaş qeydi yaradıldı (2026-11) · ödənişlər ÖD-005, ÖD-006», the mock's `/finance/salaries/pending` then lists only 2026-10) leaves the `salary_pending` 2026-11 row and the bell at «44». Root cause is the mock's fixed finance set (see B-3 under bf2b); it is listed here because S-7 / S-13 count those rows.                                                                                                                                                                                                                                      | P:14765 «həll olunan özü itir», P:2343, P:16879 `bellCount` = the derived rows | `B-stale.txt` «3 toast», «3 salaries pending after», «3 alerts after booking» (row still there), «3 bell: 44»; `src/mocks/alerts.ts:169-391` |
| G-10 | nit      | Duplicate reads on opening `/alerts`: `summary?…&seen=true` twice and `/v1/alerts?…&page=1&limit=20` twice in one mount (1280 and 390). Not a loop; one extra round trip per open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | -                                                                              | `B-app-390.txt` «S reads», `B-bell-a.txt` «/alerts … reads» (seen=true ×2); `AlertsView.tsx:46`                                              |
| G-11 | nit      | Owner risk 2, AN-6 row: S-13 is `built` but its ref is `src/app/layout/TopBar.tsx, useAlertBellCount (AN-6 answered)` with no line (brief: a built row cites `file.tsx:line`; the bell is `TopBar.tsx:30-31`, `:62-78`, `alertsApi.ts:80-87`). AN-6 exists (`docs/API_NEEDS.md:19`, «Unread alert count endpoint», «answered by the contract (BF2a …) `GET /v1/alerts/summary` `total` (openapi:31831), polled every 60 s») and says what the row claims, but its status column is still `open` and its prototype cite «L16667» is a stale line (P:16667 is `_ekThou`; the bell binding is P:16879). `wiki/api/API Needs.md:37` still says «grey «–» placeholder, «tezliklə» (Q17) · open» (wiki ingest pending). Same missing-line ref on S-1, S-2, S-3, S-6, S-7, S-8, S-12, S-14, S-20. | P:16879, P:226-229                                                             | `docs/API_NEEDS.md:19`, `docs/inventory/drafts/bf2a-alerts-screen.md:50`                                                                     |
| G-12 | nit      | S-14 is `built`, yet the app differs from the prototype (prototype: bell shown, inert, no badge for Operator / Aqronom; app: no bell). The row cites a «shell precedent», not the owner answer that decides it: N3 a (`MORNING_QUESTIONS.md:83`, «the bell is hidden for Operator / Aqronom»). Status should cite N3 a.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | P:14785, P:16879 `bellHas`                                                     | `B-bell-c.txt` operator@ / aqronom@ «no bell», no read; `TopBar.tsx:30`                                                                      |

Owner questions: none (S-14 is covered by N3 a; the bell-polling interval by vault 3.13.10.4 №6 as cited at
`alertsApi.ts:8`).

Not verified:

- The prototype screen live at 1280 by my own run (I re-ran only the builder's prototype script at 390; the 1280
  elements were checked against the markup P:2312-2359 and the builder's `bf0-alerts-proto-1280.txt`).
- A network failure (code NETWORK, retried twice) on the bell read; only a 500 was stubbed.
- Period chips and the seen flow (S-4, S-5, S-18, B-5 .. B-10) by my own run; not re-run (the builder's out
  `bf2a-app-1280.txt` shows them).
- Hover / double click on the bell link.

## bf2b-alerts-finance.md

Checked: prototype P:14655-14675, P:14713-14721, P:7887, P:9255-9265 (code read), prototype live 390 rows 1-4
(`B-proto-390.txt`, my run of `bf0b-alerts-proto.mjs`); app `/alerts` at 1280 and 390, every «Maliyyə» row clicked
(`B-app-k.txt`: K Maliyyə 1-14), «Bütün bağlar» rows (A), muhasib@ (M); the ledger reads of the same mock at the same
moment (`B-stale.txt`: `/finance/salaries/pending`, `/balances/today`, `/balances/nisye`, `/finance/payroll-today`); one
cause solved in the app (salary booked) and the lock row's own dialog. Code `src/mocks/alerts.ts`,
`src/mocks/handlers/alerts.ts`, `src/mocks/handlers/finance.ts:582-610`, `:3330-3360`, `src/mocks/finance.ts`,
`src/mocks/fixtures.ts:254-266`.
Result: fail

Holds (measured): every «Maliyyə» row opens where its row says (K 1 salary dialog over `/alerts`; K 2, 3, 8
`section=payable`; K 4, 9 `section=receivable`; K 5 «Dövr kilidi» on `/finance`; K 6 `/registry/staff`; K 7
`/finance?tab=cash`; K 10 `tab=cost-price`; K 11 `tab=income`; K 12 the GS-001 card on `tab=shipments`; K 13 / 14 the LT-002 /
LT-001 cards on `tab=storage-lots`). «Bütün bağlar» appends « · Quba Bağı» to the salary title and «Quba Bağı · » before the
debt subs (A rows 1-4). Mühasib sees 13 «Maliyyə» (no lock row, OWNER only). Row texts follow the P:14660 / P:14666 /
P:14667 templates (title and sub wording equal to prototype 390 rows 1-4).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | prototype                                                                                                                                                  | app                                                                                                                               |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| G-13 | risk     | Owner risk 1 confirmed: the «Maliyyə» alerts are a fixed demo set in the seed, not derived from the mock's own ledger, and they contradict the reads the same mock serves at the same moment (2026-12-02, Quba Bağı): (a) `salary_pending` «Noyabr 2026 … 3 işçi · 1 900 ₼» while `/finance/salaries/pending` gives 2026-11 = 2 employees, 160 000 qəpik (1 600 ₼), and the dialog the row opens says «2 işçi · 1 600 ₼»; the pending 2026-10 month (31 days late) has no row at all, where the prototype shows one row per month (live 390 row 1 «Oktyabr 2026 …», row 2 «Noyabr 2026 …»); (b) `debt_overdue_out` «AgroKimya MMC — 92 gün, 1 200 ₼» while `/balances/today` gives AgroKimya 250 ₼, 17 days; «Kamran Əliyev — 31 gün, 1 600 ₼» and «Yara Azerbaijan — BU GÜN, 450 ₼» are not in `/balances/today` at all; (c) `debt_overdue_in` «Aaf Meyvə MMC … alacaq: 8 200 ₼» while `/balances/nisye` gives GS-002 open 1 300 ₼ (12 days); (d) `wage_payday_today` «BU GÜN … 450 ₼» while `/finance/payroll-today` gives both wage groups `today:false` (61 and 38 days late, 535 ₼ + 100 ₼); (e) `period_lock_changed` «Leyla Məmmədova … 2026-09-30 → 2026-10-31» while the lock dialog it opens says «Hazırkı kilid: Quba Bağı — yoxdur» with no «Gördüm» line (seed `lockDate: null`, no `lockNotice`, `fixtures.ts:259`), so the row can never be solved; (f) `shipment_open_long` «GS-001 — 40 gündür» while GS-001 is dated 2026-09-20 (73 days, `finance.ts:523`); (g) `lot_open_long` «LT-002 — 75 gündür (hədd 60)» while the lot card the row opens says «Tarix 05.10.» (58 days, under the 60-day limit, so no alert is due). Solving a cause does not drop its row: after the salary month was booked the 2026-11 row stayed with the same figures (B-1). The figures copy the prototype's owner data (1 900 ₼ / 3 işçi, 92 days / 1 200 ₼, 1 600 ₼ in prototype live rows 1-4), not the app's seed. The mock comment `src/mocks/alerts.ts:9-12` («the mock keeps no salary drafts, debts by due day …») is untrue: the same mock derives pending salaries (`handlers/finance.ts:3330-3360` `salaryGroups`), due debts (`:582-610` `dueRows`), lock notices (`handlers/farmSettings.ts:448-491`), shipments and storage lots (`db.storageLots`, `db.shipmentClosures`). Rows F-2 and F-5 .. F-13 rest on these fixed rows (inventory «Now» column, «live S row …»). | P:14765 («every alert is derived on render from live data; a solved cause drops its row by itself», map §3), P:14660 per farm × month, P:9113-9125, P:7887 | `B-stale.txt` lines «1 finance 1-11», «2 read …», «3 …», «4 lock dialog»; `B-app-k.txt` K 12, K 13; `src/mocks/alerts.ts:169-391` |
| G-14 | nit      | Inventory claims under «Live» / «now» describe the fixed rows as live measurements (F-6 «live K 2, 3», F-9 «live S row 12 qalıq borc: 12 400 ₼ (balans)»: the balance is the alert's own `balance: 1_240_000` extra, `alerts.ts:254`, not a read of the party's balance). Rewrite once B-5 is fixed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | -                                                                                                                                                          | `docs/inventory/drafts/bf2b-alerts-finance.md:39-42`                                                                              |

Owner questions: none (the prototype rule P:14765 and the brief's mock rule decide B-5).

Not verified:

- `maya_incomplete`, `sales_exceed_harvest`, `payday_missing`, `salary_start_missing` (Şamaxı), `lot_maya_incomplete`
  against the mock's maya / income / staff reads (they are in the same fixed block `alerts.ts:169-391`, so the same
  staleness is likely; I did not compare their figures).
- Each row at 390 apart from S rows 1-2 (salary 360 × 212, AgroKimya 360 × 196, the prototype's 212 / 196 for the same
  rows).
- A1 lock row and A3 / A4 / A9 / A10 / A25-A27 live in the prototype (no such state in the owner data, as the
  inventory says).
- The salary dialog's «Tapşırıq verən» / «Ödəyən» prefill (prototype P:14660: the Sahib's name; app: empty, I picked the
  first option to book). That dialog belongs to the finance slices, not BF2b.

## bf2c-alerts-field-land.md

Checked: P:14648-14686 (attendance, work rows, PHI), P:14687-14698 (irrigation, REI, wash), P:10355-10361 (irrigation
alert rules), P:14751-14759 (lease, rows), P:14765 («xəbərdarlıqlar CANLI törəmədir — həll olunan özü itir»), P:7864-7869
(role views). Code: `src/mocks/alerts.ts`, `src/mocks/handlers/alerts.ts`, `src/features/alerts/alertRoutes.ts`,
`src/mocks/attendance.ts`, `src/mocks/plantings.ts`, `src/mocks/fixtures.ts`, `src/mocks/finance.ts`. Routes `/alerts`
→ `/field-work`, `/orchards/:id`, `/irrigation?tab=schedule`. Widths 1280 and 390. Roles: sahib@ (Quba Bağı and «Bütün
bağlar»), muhasib@, aqronom@, baxis@, teskilat@ («Bütün bağlar» f4 + f5), yeni@ (empty Test Bağı), bos@ («Bütün bağlar»
over the empty orchard); prototype qa-aqronom. Scripts / out: `C-1-derived.mjs` → `out/C-1.txt` (feed + module reads +
writes), `C-2-links.mjs` → `out/C-2-{sahib,sahib-390,sahib-all,sahib-all-sahe,muhasib,aqronom,baxis,teskilat,yeni,bos}.txt`,
`C-3-data.mjs` → `out/C-3.txt`, `C-4-proto-roles.mjs` → `out/C-4.txt`, `C-5-rows-all.mjs` →
`out/C-5-{sahib,teskilat,yeni}.txt`, `C-6-season.mjs` → `out/C-6.txt`.

Result: fail

Holds (measured): the irrigation rows are derived: ending both f1 schedules through the mock API dropped
`irrigation_due_today` (ip-f1-due) and `irrigation_overdue` (ip-f1-late) from the next read (`out/C-1.txt` «W1»;
`handlers/alerts.ts:34-80`, «ended by other» `<= 7` days as P:10360). The norma-altı, plan-overdue and lease rows are
derived from `db.workEntries` / `tenureCard` (`alerts.ts:429-491`); the lease rows match the parcels (f1k3 expired, f2k2
39 days, `out/C-5-sahib.txt`). Every «Sahə» / «Torpaq» / «Suvarma» row click lands as the prototype click: work rows open
the entry detail (Sİ-019 / Sİ-011 .. Sİ-031 dialogs), PHI / REI / wash rows `/field-work` (P:14686 / P:14698 `view
emeliyyatlar` only), attendance rows the «Davamiyyət tabeli» on the row's month, lease / rows `/orchards/f1k3`,
`/orchards/f1k4`, `/orchards/f2k2` (also under «Bütün bağlar»), irrigation `/irrigation?tab=schedule` tab «Suvarma qrafiki»
(`out/C-2-sahib.txt`, `out/C-2-sahib-all*.txt`); same at 390, overflow 0 (`out/C-2-sahib-390.txt`). Roles: aqronom@ and
baxis@ land like sahib@ on «Sahə», «Torpaq», «Suvarma»; muhasib@ (no Sahə işləri / Suvarma, `permissions.ts:28`, P:7867)
clicking a «Suvarma» row lands on İdarə paneli, as the prototype sends a role without the view to its first view (live
qa-aqronom, `out/C-4.txt`). yeni@ and bos@: every chip 0, no parcel, no row (`out/C-2-yeni.txt`, `out/C-2-bos.txt`,
`out/C-5-yeni.txt`). The cited AN-326, AN-328, AN-272 exist in `docs/API_NEEDS.md`; Q633, Q635 in `docs/questions/bf.md`;
Q407 in `MORNING_QUESTIONS.md:1830`.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                                                                                                                                  | app                                                                                                                                                                                                                                                                                                                                                          |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-15 | bug      | «N cərgə sortsuz» (C-15) is a fixed demo row, not derived from the rows the mock keeps: the feed says f1k4 has 14 unplanted rows while the mock's own rows card read says 0 empty rows (f1k4 has 40 rows, plantings rows 1-24 + 25-40); f2k4 has 20 empty rows and no alert; teskilat@'s 38 + 44 parcels (f4, f5) all have empty rows and the feed has no rows row at all. Planting or clearing rows never changes the alert.                                                                                                                                                                                  | P:14758-14759 `emptyN = kv.rows - plantedRowsOf(kv).length` per kvartal; live qa-aqronom Q rows 17-23 (`scripts/parity/bf/out/bf0b-alerts-proto-1280.txt`) | `src/mocks/alerts.ts:386-389` (literal `rowsUnplanted: 14`); `fixtures.ts:673-680`, `plantings.ts:297-298`; `out/C-3.txt` «row-list f1k4 emptyRowCount 0», «f2k4 20», feed `f1k4:14`; `out/C-5-teskilat.txt` «parcelsWithEmptyRows 38 / 44, feedRowsUnplanted []»; `parcelRowList` (`plantings.ts:1109-1152`) already gives `emptyRowCount`                  |
| G-16 | bug      | Both attendance rows are fixed: (a) `attendance_pending` names 29.11.2026 by «Tural Quliyev» (today − 3), a day with no attendance record; the mock's only PENDING record is 26.10.2026 (by the Operator) and it has no alert. The row click opens «Davamiyyət tabeli» on November with nothing to approve; approving the real 26.10 record leaves the row unchanged. (b) `attendance_unassigned_today` lists 2 names (Elşən Quliyev, Rauf Hüseynov) while the mock's own attendance read gives 4 unassigned staff today (emp-f1-1 .. emp-f1-4).                                                               | P:14648-14650 (`_attTodayUn` from today's records minus today's work attendees), P:14672-14673 (`_attPendAll`, click `attDate` = the first pending day)    | `alerts.ts:263-271`; `attendance.ts:112-118` (PENDING 26.10), `attendance.ts:413` (`unassignedStaffIds` already derived); `out/C-1.txt` «attendance-day 2026-10-26 PENDING», «unassignedStaffIds [emp-f1-1 .. emp-f1-4]», «W2 approve 2026-10-26: 200» then the same `attendance_pending` 2026-11-29 row; click `out/C-2-sahib.txt` Sahə 2 → `month=2026-11` |
| G-17 | risk     | The PHI family is fixed and contradicts the work and sales data the mock keeps: `phi_window` (f1k1, Topaz, safe 07.12), `rei_hand_window` (f1k1, 04.12) and `wash_window` (f1k2, Mis kuporosu, 03.12) have no spray behind them (the f1 work entries of the last 40 days carry the last Topaz PHI on f1k3, safe from 04.11.2026; no completed spray on f1k1 / f1k2 in the window); `phi_sold` shows GS-002 on 28.11.2026 on f1k1, but GS-002 is a sale of 25.09.2026, before the 21.10 spray (the mock's `phiOfSale` derives PHI sales). The rows never go away when the window ends or the cause is resolved. | P:14680-14686, P:14689-14698 (windows from completed sprays × the preparation's days, only while `dl > today`)                                             | `alerts.ts:279-298` (`safeOn: dayOf(5)`, `dayOf(2)`, `dayOf(1)`, `businessDate: dayOf(-4)`); `out/C-1.txt` «we Sİ-027 / Sİ-035 phi safeOn 2026-11-04», feed rows F1 5, 6, 9, 10; `finance.ts:526-537` (GS-002 2026-09-25); `handlers/finance.ts:2839`                                                                                                        |
| G-18 | risk     | `dose_deviation` stays after the work's season is closed: closing sz-f1-alma through the mock API (200, CLOSED) leaves «Sİ-019 · Dərmanlama — doza kənarı» (21.10.2026, f1k3 Alma) in the feed. The inventory's B-2 «the mock keeps no season close» is not so: the mock closes seasons (`handlers/plantings.ts:1294-1341`).                                                                                                                                                                                                                                                                                   | P:14677-14678 (owner 18.10 ☐ 7i: the dose row only while the work's season is open)                                                                        | `alerts.ts:474-485` (no season check); `out/C-6.txt` «dose rows after: Sİ-019»                                                                                                                                                                                                                                                                               |

Owner questions: none (C-1 .. C-4 are covered by the prototype rule and the owner's «canlı törəmə» decision, P:14765; the
mock header `alerts.ts:9-12` says solved causes drop their rows by themselves).

Not verified: the «ended by another user» irrigation row live (no seeded ended plan; code `handlers/alerts.ts:47-59` and
test B-9 only); C-2 / C-3 rows live in the prototype (the builder's «Not verified» too); menecer@, sezon@, sezonbaxis@ link
runs (menecer@ has the Sahib's levels, `permissions.ts:27`; sezon@'s farms f4 / f5 are covered by teskilat@'s read in
`out/C-5-teskilat.txt`); the attendance farm under «Bütün bağlar» beyond the path (the inventory's own note, Q407).

## bf2d-alerts-stock-machinery.md

Checked: P:14699-14712 (agronomy, service, min stock), P:14722-14738 (fuel, inspection), P:14739-14750 (tara out long),
P:7864-7869. Code: `src/mocks/alerts.ts:340-426`, `src/mocks/machinery.ts:100-135`, `src/mocks/tara.ts:98-160`,
`src/features/alerts/alertRoutes.ts:97-115`. Routes `/alerts` → `/materials` (Anbar «Anbarda», Tara), `/machinery`.
Widths 1280 and 390. Roles as above plus prototype qa-aqronom. Out: `out/C-1.txt`, `out/C-3.txt`, `out/C-2-*.txt`,
`out/C-4.txt`.

Result: fail

Holds (measured): the min-stock row is derived: f2 «Topaz 100 EC» 1 L < min 2 L is in the feed, a purchase of 5 L through
the mock API (201) drops it on the next read (`out/C-3.txt` «W3 before / after []»; `alerts.ts:416-426` over
`stockRows`, batch-only as owner 07-09). Clicks: the stock row lands on Materiallar & Anbar with «Anbar» and «Anbarda»
pressed, the tara row on the Tara tab (`out/C-2-sahib-all.txt`, `out/C-2-sahib.txt`), every Texnika row on the `/machinery`
placeholder (Q17); same at 390 (overflow 0). Roles: muhasib@ and baxis@ land like sahib@; aqronom@ (no Materiallar /
Texnika, P:7866) clicking an Anbar or Texnika row stays on Bağlar & Torpaq, as the prototype does live for qa-aqronom
(`out/C-2-aqronom.txt`, `out/C-4.txt` ANBAR / TEXNIKA → «Bağlar & Torpaq»). Money: aqronom@ sees «tolerans 2% — YN-005»
without the loss value, muhasib@ / sahib@ with «itki dəyəri 13 ₼» (Q611 a). teskilat@ «Bütün bağlar»: one Texnika row
(Böyük Bağ inspection 10 days ahead, amber) → `/machinery` (`out/C-2-teskilat.txt`). yeni@ / bos@: no row. AN-329, AN-326
and BR-95 exist; Q634 a stands (`docs/questions/bf.md:63-77`).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                                                                     | app                                                                                                                                                                              |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-19 | bug      | `tara_out_long` (D-2) is a fixed demo row that contradicts the mock's own tara balances: the feed says «Bakı Marketləri ASC — tara 111 gündür kənarda / 20 Plastik yeşik», while the Tara read gives Bakı 35 Plastik yeşik, oldest batch 05.08.2026 (119 days, `isWarn: true`) and «Fermer Kooperativi» 8 Taxta palet 112 days (`isWarn: true`) with no alert at all. The numbers are the prototype owner data's (live S row 22), copied. A return or «onlarda qaldı» receipt never clears it. | P:14739-14750 (per party from `taraCalc` balances and the oldest batch, `days > cfgTaraDays`) | `alerts.ts:381-385` (literal `ageDays: 111`, `names: ['20 Plastik yeşik']`); `tara.ts` seed moves 4, 5, 7, 14, 15; `out/C-3.txt` «tara at party» rows vs «feed f1 tara_out_long» |
| G-20 | risk     | `fuel_tank_low` is fixed at 40 L for «Ehtiyat çən» while the mock's tank read gives 1 780 L for the same tank (and 500 L for «Əsas çən»); a reader sees «qalıq 40 L · hədd 100 L» next to a fuel select that offers 1 780 L. Texnika is not built (Q17), so the tank minimum has no screen, but the balance does.                                                                                                                                                                              | P:14725 (`b = fuelCalc.bal[t.id]` < `t.minL`)                                                 | `alerts.ts:340-344`; `machinery.ts:128-135` (`tankBalance`); `out/C-1.txt` «fuel-tanks/options f1 … tk-f1-reserve leftMilli 1780000» vs F1 12 `leftMilli 40000`                  |
| G-21 | nit      | Superseded / inaccurate row text: D-2 «mock demo row» and the mock header «the mock keeps no … fuel counts or machine counters» hide that the tara balances and tank balances are kept (C-5, C-6); the machine counters, inspection dates and fuel counts are not kept (Texnika not built), so D-3 / D-4 / D-6 / D-7 / D-8 / D-9 fixed rows are an accepted residual until Texnika (Q17), and should say so.                                                                                   | —                                                                                             | `alerts.ts:9-12`, `bf2d-alerts-stock-machinery.md` D-2 «now»                                                                                                                     |

Owner questions: none (C-5 / C-6 follow P:14739-14750 / P:14725 and the «canlı törəmə» rule P:14765).

Not verified: the stock row's «the material row open» part of D-1 (the DOM shows «Anbarda» pressed and the «Anbarda»
section; the opened row was not measured); the Texnika tab («Texnika» / «Yanacaq») of D-12 (placeholder page, Q17); D-9
live in the prototype (backend only); menecer@, sezon@, sezonbaxis@ link runs.
