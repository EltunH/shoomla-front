## bw8c-parties-employees.md

Checked: contract `api/openapi.json` (every BW8c operation: `GET/POST/PATCH/DELETE /v1/parties`, `/v1/employees`,
`PUT /v1/employees/{id}/cash-permission`, `GET/PUT /v1/users/{id}/cash-permission`, `GET /v1/users/cash-persons`,
`/v1/finance/opening-balances` (+ cancel), `POST /v1/imports/parties`, `/v1/balances`; DTOs raw, `out/G-contract.txt`,
`out/G-contract2.txt`); drift `src/mocks/contractDrift.ts` (0 `slice: 'BW8c'`; pending #3 `:238`, #5 `:219`, #6 `:226`,
#7 `:232` with BR-25 / BR-09 / BR-30 present in `docs/backend/w9/BACKEND_REQUESTS.md:326`, `:152-163`, `:377`); code
`partiesApi.ts`, `cashPermissionsApi.ts`, `KassaPermissionDialog.tsx`, `registry/schemas.ts` (party / staff DTO
schemas), `field-work/schemas.ts:94-136`, `StaffFormDialog.tsx:166-232`, `PartyImportDialog.tsx`, MSW
`handlers/parties.ts:64-77`, `:350-530`, `handlers/employees.ts:175-200`, `:389-422`, `handlers/users.ts:281`; i18n of
the new keys az + en (`out/G-i18n.txt`); owner answers Q507 .. Q514, Q542 (`MORNING_QUESTIONS.md:2375-2432`,
`:2750-2759`), `docs/questions/open-2026-11-23.md:3018-3088`. Live app at 1280 / 390 with a wire checker
(`G-h.mjs` `wire`: every parties / employees / users / imports / opening-balances request matched to its openapi
operation: undeclared or missing query / body keys, `q` < 2, `limit` > 100, unknown route): `/registry/customers`,
`/suppliers`, `/landowners`, `/registry/staff`, `/registry/users` kassa dialog, `/finance?tab=cash` (cash operation
payer / receiver, «İlkin qalıq»), `/finance?tab=income` drawer customer / receiver pickers, `/materials` «Alış»
supplier picker; roles sahib, muhasib, menecer, baxis, teskilat (Sezon Bağı and «Bütün bağlar»). Scripts
`G-parties.mjs`, `G-staff.mjs`, `G-flows.mjs`, `G-opening.mjs`, `G-roles.mjs`, `G-teskilat.mjs`; outputs
`out/G-parties-1280.txt`, `-390.txt`, `out/G-staff-1280.txt`, `-390.txt`, `out/G-flows-1280.txt`,
`out/G-opening-1280.txt`, `out/G-roles-1280.txt`, `-390.txt`, `out/G-teskilat-1280.txt`. Prototype: P:7888-7889
(`kassaCan`), P:15408-15416 (`_persOptsFor`), P:17104 (registry search) read in source; not opened live (this inventory
has no prototype rows, §14).
Result: fail

Holds (measured): openapi matches the §2 table (party texts `oneOf string max 200 | null`, `q` minLength 2, `limit`
max 100, `similarTo` 1..200, employee create keys optional non-nullable, PATCH nullable, `SetCashPermissionRequestDTO
{farmId, pay, receive}`, `VoidFinanceRequestDTO reason 3..200`, `PartyImportRequestDTO partyType SUPPLIER / CUSTOMER`,
csv max 102400). On the wire, no request of the people / parties / cash / import / opening routes carries an undeclared
or missing key: the only checker hits are the four `pending` routes (`/parties/{id}/summary`, `/delete-impact`,
`/employees/{id}/delete-impact`, export `type` as `{id}`), each with a BR. Lists: `GET /v1/parties?farmId=f1&type=CUSTOMER
&page=1&limit=20`, no `sort`, rows by name (az collation true at 1280 / 390); «B» sends no `q`, «Ba» sends `q=Ba`;
pickers `active=true&limit=100`; «Bütün bağlar» `farmId=all`, 0 write buttons / switches (sahib and teskilat). Party
create body = the openapi set with one `clientUuid`; double click one POST; 201-char address field error «Ən çox 200
simvol yazın», no request; the same name as a supplier 422 `3.10.5-unique` with the AU2 clash toast; PATCH carries
`farmId` + `updatedAt`; switch-off `{farmId, updatedAt, active: false}` and the income drawer no longer offers «Aaf
Meyvə MMC»; delete free 200 → «silindi», balance 12 100 ₼ blocks with «Sil» disabled; export `GET /parties/export?type=
SUPPLIER&farmId=f1`. Import: CSV `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd`, body `farmId, partyType, dryRun, csv`; Q542 b rules
back (another type / one letter / phone «abc» = XƏTA, «Yaz — 0 qeyd» disabled); a repeat «DƏYİŞİKSİZ — faylda təkrar»;
write toast «1 yeni, 1 ötürüldü» and the purchase supplier picker lists the new row. Opening: `GET /v1/finance/
opening-balances?farmId=f1&page=1&limit=100`, create `{farmId, partyId, direction: RECEIVABLE, amount: 50000,
businessDate, clientUuid}` (no empty `note`), double click one POST, amount 0 «Məbləğ 0-dan böyük olmalıdır» and «Yaz»
off, a second live one blocked in the form «artıq var (500 ₼)», a 2-letter reason keeps «Ləğv et» off, cancel `{farmId,
reason}` once on double click, the row «ləğv edilib — səhv». Staff: `GET /v1/employees?farmId=f1&page=1&limit=100`;
create monthly `{farmId, isDriver, name, gender, payMode, salary, payday, clientUuid}` (no nulls, no `hiredOn`), daily
driver `{…, payMode: DAILY, dayRate}`; empty and salary 0 keep «Əlavə et» off; edit PATCH with `farmId`, `updatedAt`;
delete `DELETE /v1/employees/{id}?farmId=f1` once on double click. Kassa: double click «Pul verir» one PUT `{farmId:
'f1', pay: true, receive: false}`; taking away asks «… alınsın?», Escape keeps it, confirm sends `{pay: false, receive:
true}`; switching a granted person off clears the summary to «İcazə yoxdur»; a grant on a switched-off person 422 →
«Deaktiv şəxsə kassa icazəsi verilmir.»; user Rəşad `GET /v1/users/u-op/cash-permission?farmId=f1`, PUT `{farmId, pay:
false, receive: true}`, then he is in the cash operation's «Qəbul edən» list (refetch); the Sahib's row «Sahib — hər
yerdə». Roles: muhasib / menecer / baxis see no kassa buttons; menecer's party detail has no «Sil», muhasib's has;
baxis no write controls; teskilat opens on «Sezon Bağı» (writes allowed, empty registry) and «Bütün bağlar» is view
only. No page overflow at 1280 / 390 on any screen or dialog above; no console error except the intended 422s.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| G-1 | risk | AN-288 (opening row `partyName`) and AN-289 (stable code per import row error) are cited by the code as the backend's fix but are filed nowhere: no row in `docs/API_NEEDS.md` (grep 0 hits for AN-286 .. AN-289) and no BR (BR-80 `BACKEND_REQUESTS.md:867-876` / `REQUESTS-2026-12.md:600-601` file only AN-284, AN-286, AN-287). Inventory §9 / BW8c2 note say «stay proposed (not filed)». The backend never hears either request (owner rule 2026-11-30: a frontend need the backend lacks goes to the BR file). Same class as BG1a G-29. | n-a (contract) | `OpeningBalanceDialog.tsx:90`; `finance/schemas.ts:866`; `usePartyPickerQuery.ts:18`; `PartyImportDialog.tsx:19`; `registry/schemas.ts:85`; `materials/components/StockImportDialog.tsx:18`; `materials/schemas.ts:524` |
| G-2 | risk | Party search columns: openapi `GET /v1/parties` «q to names holding a piece» (names only); the prototype filters every row cell (name, phone, VÖEN, note, …); the mock still matches seven fields (`handlers/parties.ts:64-77`: name, phone, taxId, note, category, address, farm label), so the app finds a party by phone with the mock and would find nothing on the real backend. The mock does not follow the contract here (Q441 a / Q442 b), no inventory row covers it (C1-3 covers only the length), and no BR asks the backend for the other columns (AN-8 «which columns `q` searches» is still `open`, grep 0 hits for AN-8 in both BR files). | P:17104 `registryRows.filter(… cells … indexOf(regQ))` | live `q=012+345` → «Araz Market ASC \| — \| 012 345 67 89» (`out/G-parties-1280.txt`, `-390.txt`); `PartiesView.tsx:25-35` |
| G-3 | nit | Superseded row text: BW8c2 note says the prototype import rules «are gone from the preview» (Q542 open); Q542 is now b (OA13, 2026-12-01, `MORNING_QUESTIONS.md:2758-2759`, BR-76) and the app shows them (live: another-type name / «X» / phone «abc» = XƏTA). | P import rules (Q542 context) | `PartyImportDialog.tsx:31-37`; `out/G-flows-1280.txt` «Q542 preview» |
| G-4 | nit | Superseded row text: BW8c3 / BW8c4 notes say the mock has no `cashDirection` filter and `GET /v1/users/cash-persons` is not mocked and read by no screen (Q512 a); BW8j1 since serves both (`handlers/employees.ts:227-231`, `handlers/users.ts:281`) and the cash operation / payment dialog read it (`CashOperationDrawer.tsx:159-160`, `PaymentDialog.tsx:65`; live payer list «Elşən Quliyev, Rauf Hüseynov, Elçin Şəfa, Leyla Məmmədova»). The income / expense / purchase pickers still list employees only (Q512 a). | P:15408-15416 (`_persOptsFor`: users + Sahib) | `out/G-staff-1280.txt`, `out/G-flows-1280.txt` «income receiver options» |
| G-5 | nit | Stale citations: §5 cites `contractDrift.ts:133-198` and `:313`; the four pending entries now sit at `:219-242` and d17 is gone. | n-a | `src/mocks/contractDrift.ts:219-242` |
| G-6 | nit | C2-10 names only the 400 `BAD_REQUEST` body limit (cmp-core #30); openapi also states «csv at most 102400 characters (422 VALIDATION)» (`POST /v1/imports/parties` description). `failureText` maps only 400 to `registry.importTooLarge`; a 422 VALIDATION over-size answer would show the generic error. Whether the body limit always fires first is not verified. | n-a | `PartyImportDialog.tsx:126-131`; `out/G-contract2.txt` |

Owner questions: none new. One-letter search (C1-3) is Q508 a; the payer / receiver pickers without system users in
the income / expense / purchase drawers are Q512 a (built on «Tövsiyəm», no «Cavab:» yet); G-2's choice (mock names
only + BR, or the search stays wider) maps onto AN-8 and the 2026-11-30 «frontend logic first» rule, so it goes to the
builder as a BR, not to the owner.

Not verified: the Agronomist (C3-3: no `/employees` request) and the Operator money-less rows (C3-2) live (roles outside
this brief; code `useFieldWorkQueries.ts:88-91`, mock `employees.ts:175-200` read only); C1-16 fuel refusal and C3-13
driver refusal (test-stubbed, the mock models neither); C1-18 / C3-15 similar-name hint live (the 30 s `useSimilarNames`
cache answered empty for a name typed before it existed, the noted live-run behaviour; `useSimilarNames.ts` is modified
in the working tree); C1-2 second page of 130 landowners; C2-2 `.xlsx`; C2-5 `IM-format` and C2-8 landowner import
live; C4-12 R-53 403 field error live; whether the backend refuses `hourRate: null, dayRate: null` sent with
`payMode: MONTHLY` on a PATCH (`StaffFormDialog.tsx:174-175`; openapi «null clears none that the mode needs» suggests
not); the prototype screens live (no P:line rows in this inventory).
