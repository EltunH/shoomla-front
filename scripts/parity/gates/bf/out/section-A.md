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

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-1 | nit | M-18 «now» says «no «baza» rows (backend starts empty)», but the built export lists seven «baza» rows (the mock seeds base rows on every farm, the inventory's own M-11 note). Superseded row text. | P:14302 base rows «baza» | `out/A-bf1-app-1280.txt` «E line» rows 2-8 «baza» |
| A-2 | nit | The builder's evidence file `scripts/parity/bf/out/bf1-materials-import-app-1280.txt` shows English base names («Trellis post», «Anchor») in the export; today's app writes the az labels (Q640 a). The cited out file is stale. | - | `out/A-bf1-app-1280.txt` «E line» «Parsinka (stolba)», «Anker» |
| A-3 | nit | Behaviour row B-4 / M-7 «length limit as the form (Q542 b)»: the measured limit is 120 (Q168 a, `importConfig.ts:70-73`), the inventory still lists the form's limit as not verified. | P:9486 (90) | live rows 11 / 12 |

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

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-4 | bug | The detail shows two contradicting hints at once. Sahib / Mühasib on an active farm: the «TƏCHİZATÇI YAZ» block («… Təchizatçı bir dəfə yazılır …») sits directly above «TARİXİ DÜZƏLT» «Məbləğ, tərəf və kateqoriya dəyişmir — səhv qeyd üçün «Ləğv et» + yenidən yarat …», which tells the user the party cannot change while the block above changes it. On an archived farm the block sits next to «Bu qeyd redaktə olunmur: avto-yaranan (iş haqqı · yanacaq · tara) …». The builder noted it in the inventory «Build result» and left it. | P:16104 (the text was true there: no party write exists) | `ExpenseDetailDialog.tsx:146-158`; `az.json:5182`, `:5187`, `:5193`; `out/A-bf3-SE-1280.txt` «D all lines», `out/A-bf3-FX-1280.txt` «X all lines» |
| A-5 | risk | False prototype claim in the inventory: the header («Kassa «Verəcək — kənar» lists no such debt»), T-12 («live K») and B-15 («none») say the prototype Kassa does not show the party-less debt. Live it does: after the write «Verəcək — kənar» lists a «—» Təchizatçı row «son ödəniş 02.12.2026 · 9 ₼ · Ödə» (from `r.party||'—'`, P:8325). The builder's script never expanded the list (`scripts/parity/bf/bf3-capex-noparty-proto.mjs` step K reads the collapsed headers only). Q631 was answered with a context that lacks this fact; the prototype's way (pay the «—» row) is close to Q631 choice b. The app follows Q631 a (no row, the 9 ₼ is in no Kassa total) — correct against the answer, but the decision rests on an incomplete context → A-q3. | live `out/A-bf3-proto.txt` «K1 row of 02.12.2026»; P:8325, P:9231 | `out/A-bf3-SA-1280.txt` «K before» / «K after» (no «—» row, 10 425 ₼ until the supplier) |
| A-6 | nit | Empty search («zzz») opens an empty listbox with no «nothing found» text, though `emptyText` is passed (`ExpenseDetailDialog.tsx:384`). Prototype tara picker not compared. | not verified | `out/A-bf3-PS-390.txt` «P zzz popup ["listbox:"]» |
| A-7 | nit | Q639 a names the button «Yadda saxla»; the app says «Təchizatçını yaz» (`az.json:5192`). Wording only. | - | `out/A-bf3-SE-1280.txt` |
| A-8 | nit | The archived-farm notice lists the settlement writes («ödənişlər, kassa əməliyyatları, ləğvlər, maaş hesabl…») without the supplier write the page allows. | - | `out/A-bf3-FX-1280.txt` «X archived notice» |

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
