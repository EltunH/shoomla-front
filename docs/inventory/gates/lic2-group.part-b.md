# Gate: lic2-licence-payments, LIC2 group - Round 1, part B

Date: 2026-12-10 (23:51 .. 00:00 local, wall time about 10 min)
Checked: inventory `docs/inventory/drafts/lic2-licence-payments.md` section «LIC2b» (B-1 .. B-25, behaviour b1 .. b19),
«Questions» (Q746 .. Q749 answered by default a, `docs/questions/lic2.md` «Cavab:» empty), «Not verified live»;
prototype P:164, P:332-347, P:879-886, P:904-905, P:1100 (code) and the inventory's saved prototype runs
`scripts/parity/lic/out/proto-lic-1280.json` / `-390.json` (not re-run); app `/platform/licences`, `/platform`,
`/platform/customers` on the mock :5173, widths 1280 x 900, 390 x 844 (fine pointer) and 390 x 844 touch
(`hasTouch` + `isMobile`, `(pointer: coarse)` true); role Super Admin (`admin@shoomla.az`); code diff of 08f7bf37.
Result: pass

What ran (scripts `scripts/parity/gates/lic/r1/part-b/`, outputs in its `out/`, uncommitted):

- `gate-b.mjs main` - İcmal cards, «Lisenziya» KPIs / rows / buttons / overflow, customers sort options, column, CSV
  download at 1280, 390, 390 touch (`out/gate-b-main.json`, `b-licences-*.png`, `b-customers.csv`). Its `states`
  section used `page.route`, which MSW's service worker bypasses: those results are void and replaced by:
- `states-b.mjs` - in-page fetch interception: list / statistics 500 and retry, zero / empty / 1 234 567 qəpik
  statistics, 30 customers pager, «Ödəniş» from a row (busy, Escape while busy, failed POST, double click, refresh),
  «Limit», customers column, CSV busy and CSV failure (`out/states-b.json`).
- `b6-b.mjs` - an ACTIVE customer without a record (org-1 patched to `paidUntil: null`) on both lists (`out/b6-b.json`).
- `csv-btn-b.mjs` - «CSV ixrac» and «Sıralama» sizes (`out/csv-btn-b.json`).
- `npm run i18n:check`: «en: ok (5874 keys, parity with az)». `node scripts/check-rtl.mjs`: «rtl: ok».
- `npx vitest run src/test/lic2bLicencesPage.test.tsx`: 13 / 13 passed (`out/vitest-lic2b.txt`).

## Findings

| id  | severity | row                                      | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | evidence                                                                                                                                                                                                                                                                                                     |
| --- | -------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1 | nit      | B-16                                     | Row buttons «Ödəniş» / «Limit» are 31 px high with a fine pointer (1280 and 390), 44 px only on a coarse pointer; the prototype's «Dəyiş» is 44 high at every width. The row's element text asks «44 high»; its ref states the 31 / 44 split honestly. Same class as `sa-a-group.md` G-13 (nit). Fix if wanted: `className="min-h-11"` on the two buttons.                                                                                                                                                                              | P:344 `min-height:44px`; `proto-lic-1280.json` lic.firstRow «Dəyiş» 65 x 44 (390: 65 x 44); app `gate-b-main.json` 1280 «Ödəniş» 67 x 31, «Limit» 54 x 31; 390 fine 67 x 31 / 54 x 31; 390 touch 67 x 44 / 54 x 44; `PlatformLicencesView.tsx:195-208` `size="sm"`, `Button.tsx:9` `pointer-coarse:min-h-11` |
| B-2 | nit      | B-23 / B-22                              | CSV and screen disagree for a TRIAL customer: the file writes «—» in «Ödənilib (tarixə qədər)» for Göyçay (TRIAL), the licences row and the customers column show «Sınaq: 08.12.2026». The file follows DOC3 BR-165 (`paidUntil` or «—»), so this is a wording choice, not a defect; the inventory row B-23 does not say which.                                                                                                                                                                                                         | `out/b-customers.csv` line 4 `"Göyçay Nar Təsərrüfatı","TRIAL",…,"—","1","1"`; `states-b.json` cust1280 «Sınaq: 08.12.2026 / 1 / 1»; `docs/backend/DOC3-2026-12.md:225-231`; `handlers/platform.ts:847`                                                                                                      |
| B-3 | nit      | B-23                                     | Mock CSV ignores the sort it is sent: request `GET /exports?kind=organizations&sort=paidUntil`, file order Şəfa, Xaçmaz, Göyçay, Zaqatala while the table reads Zaqatala, Göyçay, Xaçmaz, Şəfa; the prototype exports its sorted list. The mock also writes «Status» as `ACTIVE` / `TRIAL` / `SUSPENDED` and «Satış AZN» `795000.00`, DOC3 BR-165 asks «Aktiv / Sınaq / Dondurulub» and whole manat. Mock only (the backend builds the file, BR-165) and older than LIC2 (status / sales cells in 3e560234); not counted against LIC2b. | P:904-905 `fl.sort(sorters[S.sort])`, P:1100 `fl.map`; `states-b.json` csvCalls; `out/b-customers.csv`; `handlers/platform.ts:833-856` (no sort), `DOC3-2026-12.md:225-228`                                                                                                                                  |
| B-4 | nit      | B-2, B-8, B-12, B-17, B-18 and test refs | Stale `file:line` refs. View: B-2 `:71` is now `:81`, B-8 `:66` is `:76`, B-12 `:126-144` is `:143-160`, B-17 `:89` is `:99`, B-18 `:45-51` / `:84-87` are `:48-54` / `:94-97`. Test `lic2bLicencesPage.test.tsx`: `:146` (b9 / b10) is `:148`, `:153` (b8) `:155`, `:159` (b11 / b12) `:161`, `:175` (Limit) `:177`, `:181` (b13) `:183`, `:192` (b16) `:198`, `:202` (b17 / b19) `:208`, `:217` (b18) `:223`, `:228` (CSV) `:234`.                                                                                                    | `PlatformLicencesView.tsx` read at HEAD; `grep -n "test("` of the test file                                                                                                                                                                                                                                  |
| B-5 | nit      | B-18                                     | Empty licences list reads «Süzgəcə uyğun müştəri yoxdur.» (the customers list's filter wording) on a page that has no filter, and the pager still shows «0» with «‹ Əvvəlki» / «Növbəti ›». No prototype state (n-a).                                                                                                                                                                                                                                                                                                                   | `states-b.json` zeroEmpty; `PlatformLicencesView.tsx:96` `platform.customers.emptyTitle`, `:218-223`                                                                                                                                                                                                         |
| B-6 | nit      | B-19 (b16)                               | «Bu ay daxil olan» is the 6th of 7 İcmal cards (order holds), but the İcmal grid is 2 columns of 494 at 1280 (4 rows) and 1 column of 358 at 390, where the prototype has 6 + 1 cards of 161 at 1280 and 2 columns of 174 at 390. The grid class predates LIC2 (LIC2b only added the card); why 1280 resolves to 2 columns under `lg:grid-cols-3` was not verified. Belongs to the sa-overview inventory, not LIC2.                                                                                                                     | `gate-b-main.json` overview 1280 x 256 / 762 w494, 390 w358; `proto-lic-1280.json` icmal.kpis gtc `161px x 6`; `PlatformOverviewView.tsx:106`                                                                                                                                                                |
| B-7 | nit      | B-23 (CSV)                               | «CSV ixrac» 115 x 34 at 1280 and 390 with a fine pointer; prototype min-height 44. Shared `Button`, older than LIC2 (same class as G-13).                                                                                                                                                                                                                                                                                                                                                                                               | P:164 `min-height:44px`; `out/csv-btn-b.json`                                                                                                                                                                                                                                                                |

No bug, no risk. Result pass for part B.

## Rows checked live (all hold unless a finding above says otherwise)

- B-1: h1 and nav «Lisenziya» (1280, 390). B-2: sub line «Limit aktiv bağ sayından az ola bilməz (R-51).», no price rule.
- B-3 .. B-8, b1: KPIs in order «Bu ay daxil olan 250 ₼ köçürmələr, ləğv edilənsiz», «Bağ istifadəsi 6 / 11 55% dolu»,
  «7 gündə bitən 1 ödəniş / sınaq», «Gecikən 2 ödəniş / sınaq», «Limiti dolan 2 əlavə bağ satışı imkanı».
- B-9, b15: 1280 five cards 190 x 100 in one row; 390 two columns 173 wide (prototype 174), page overflow 0 at both.
- B-10, b2: request `sort=paidUntil&page=1&limit=25`; order org-4 (25.11.2026), org-3 (trial 08.12.2026), org-2
  (15.12.2026), org-1 (13.06.2027). Null-first not reachable live with the seed (covered by the test at `:115`).
- B-11: link `/platform/customers/<id>`, status badge in its own column, no «Tarif». B-12: «2 / 2 100%» bar amber
  (oklch 0.769 0.188 70), «2 / 5 40%» brand green.
- B-14, b3 .. b7: org-2 «15.12.2026 · 5 gün» amber; org-1 «185 gün» ink rgb(15,23,42); org-4 «15 gün keçib» red;
  org-3 «Sınaq: 08.12.2026 · 2 gün keçib» red (B-15 alert days); patched org-1 without a record «—» + «Ödəniş qeydi
  yoxdur» amber at 1280 and 390, customers cell «—» over «2 / 5».
- b8 «0 ₼»; b10 «0 / 0», «0% dolu»; b9 1 234 567 qəpik reads «12 346 ₼» on the page and on İcmal.
- b11 / b12 / B-16: «Ödəniş» on the Xaçmaz row opens «Ödəniş qeyd et · Xaçmaz Aqro» (paid-on today, paid-until
  2027-01-15 prefilled); Escape clean closes; typed amount + Escape asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?»;
  outside click on a dirty form keeps it; «Yadda saxla» disabled + `aria-busy` while the request runs; Escape while busy
  keeps the dialog; a 500 shows «Ödənişi qeyd etmək mümkün olmadı» in the dialog, which stays; double click sends one
  POST `{"clientUuid":…,"paidOn":"2026-12-10","amount":10000,"paidUntil":"2027-01-15","reference":null}`; then GET
  organizations, statistics, audit; row «15.01.2027 · 36 gün», KPIs «350 ₼», «7 gündə bitən 0». «Limit» opens «Bağ limiti
  · Xaçmaz Aqro», Escape closes.
- b13: 30 customers (patched): page 1 25 rows, «Növbəti» sends `page=2`, 5 rows, «26–30 / 30».
- b14 / B-18: list 500 and statistics 500 each show «Məlumat yüklənmədi … Yenidən cəhd et»; retry loads 4 rows.
- B-17: 390 table in a scroll wrapper (777 in 356), page overflow 0 (allowed, row text).
- b16 / B-19: İcmal 7 cards, «Bu ay daxil olan 250 ₼ köçürmələr, ləğv edilənsiz» 6th (layout: B-6).
- b17 .. b19 / B-21 / B-22: sort options Sahə, Satış, Son aktivlik, Ödəniş tarixi, Ad (A–Z); «Ödəniş tarixi» sends
  `sort=paidUntil&page=1&limit=10`; head «Ödənilib / Bağ»; org-2 «15.12.2026» over «2 / 2» amber, org-3
  «Sınaq: 08.12.2026» over «1 / 1» amber, others muted; same at 390, overflow 0.
- B-23 CSV: file `shoomla-musteriler-2026-12-10.csv`, BOM, header `Ad,Status,Sahib,E-poçt,Rayon,Sahə ha,Satış AZN,
Ödənilib (tarixə qədər),Bağ,Limit` (no Tarif / Aylıq / Bitmə); request carries the list's sort; double click sends one
  request, button disabled + `aria-busy` meanwhile; a 500 gives the toast «CSV ixracı alınmadı».
- B-13, B-20 n-a hold (no «Aylıq» on the page or İcmal). B-25: mock statistics follow the records (250 → 350 after a
  payment, due-soon 1 → 0).

## Not reached / not verified

- Prototype pages were not re-run; the inventory's saved runs (`scripts/parity/lic/out/proto-lic-*.json`) were used.
- B-24 (plan leftovers, LIC2c3) not checked here (part C territory); `npm run lint` not run.
- Why the İcmal grid is 2 columns at 1280 (B-6).
