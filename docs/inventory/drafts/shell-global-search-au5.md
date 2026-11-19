# Inventory: shell - header global search (group AU, slice AU5, optional, audit AR-17)

Status: draft
Scope: group AU, slice AU5, optional (Q421). Audit AR-17 «Global search is a disabled input (prototype: results for
customer / supplier / kvartal / doc №)» (`docs/AUDIT_2026-11-03.md:175`). The app shows the input disabled inside
`ComingSoon` (`src/app/layout/TopBar.tsx:54-66`, comment «needs a search endpoint (AN-25)»; owner Q17 «show them, disabled,
with a «tezliklə» hint», `MORNING_QUESTIONS.md:249-251`; OQ-1 a «build against the mock» since 2026-11-03). The search
reads every built module (land, plantings, materials, field work, finance, registry), so the slice is large: one mock
endpoint over six seeds.
Prototype: P:205-219 (box, dropdown, rows, «Nəticə tapılmadı»), P:14323-14344 (`gq`, `gqHas`, `gqHits`, sources, roles),
P:8539 (hidden on the phone), P:7521 (`matVisible`).
Map: `wiki/prototype/Shell Logic.md` §4 (`:103-117`), Live checks `:280-282`. P:205-219 and P:14323-14344 confirmed in
`sources/agri FMS.dc.html` on 2026-11-19.
Gate: docs/inventory/gates/auth-shell-au.md
API: AN-25 (`docs/API_NEEDS.md:38`, «Global search endpoint (parties, parcels, document numbers)»). To add at commit: `GET
/v1/search?q=&farmId=` → up to 8 hits `{kind: PARCEL | PLANTING | MATERIAL | WORK | FINANCE | PARTY, id, label, sub,
farmId, target}` in the prototype's source order; the backend filters by the user's modules (AN-12), money rule and farm
scope (Q432), folds the case and the letters i/ı/İ, ə/e (Q434). The frontend sends the query (≥ 2 characters trimmed) and
renders the rows; it computes nothing (owner rule «the backend calculates everything»).
Owner answers used: Q17 a, OQ-1 a, OQ-2 c, OQ-18 / OQ-24 (app pop-ups close on Escape and an outside click), Q128 (the
placeholder carries the term, built `TopBar.tsx:62`). Open: Q432, Q433, Q434.
Live: prototype `scripts/parity/s3-au/out/au5-proto-1280.txt`, `au5-proto-390.txt`; app today `au-app-today-1280.txt` «Q
search box» (disabled, title «Tezliklə»), `-390.txt` (hidden).

Element rows: 20.

| id   | element                                                                                                                                                                | prototype                                | status   | ref                              | now / plan                                                                                     |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------- | -------------------------------- | ---------------------------------------------------------------------------------------------- |
| G-1  | Box `flex:1; max-width:340px`, `#f8fafc`, border, radius 9, `search` 16, placeholder «Axtarış: müştəri, kvartal, sənəd №…»                                             | P:205-207, P:8539; live S box 255 × 34   | built    | src/app/layout/TopBar.tsx:54-66  | built as a disabled box; plan: enabled, no `ComingSoon`                                        |
| G-2  | Hidden below 820 px (no phone search)                                                                                                                                  | P:8539; live 390 «hidden or absent»      | built    | src/app/layout/TopBar.tsx:55     | built (`hidden md:flex`)                                                                       |
| G-3  | Results only when the trimmed query has ≥ 2 characters («G», « », « g » none)                                                                                          | P:14327; live Q                          | api-need | AN-25                            | plan: the request only from 2 trimmed characters                                               |
| G-4  | Dropdown under the box, white, border, radius 12, shadow, z 60, `max-height:340px` scroll                                                                              | P:209; live Q 253 × 340                  | built    | src/app/layout/TopBar.tsx:54     | plan: a listbox under the box                                                                  |
| G-5  | At most 8 hits                                                                                                                                                         | P:14329 (`out.length>=8`); live Q «Go» 8 | api-need | AN-25                            | the backend's cut                                                                              |
| G-6  | Hit row: icon 14 `#16a34a`, label 12.5px / 600 ellipsis, sub 11px `#94a3b8` ellipsis, padding 10px 13px, border-top `#f8fafc`                                          | P:210-213                                | built    | src/app/layout/TopBar.tsx:54     | plan: row markup                                                                               |
| G-7  | Kvartal hit «{məhsul} bağı · {kv}» / «{bağ} · kvartal», `map-pin`; click → Bağlar & Torpaq on that farm and kvartal                                                    | P:14330; live Q «1-ci kvartal», C        | api-need | AN-25                            | plan: switch the farm, open the kvartal (live C: farm «Quba Bağı», Bağlar & Torpaq)            |
| G-8  | Planting hit «{sort} — {məhsul}» / «{bağ} · {kv} · əkmə», `sprout`; click → Əkmələr with the sort as search                                                            | P:14331; live Q «Go»                     | api-need | AN-25                            | plan: Əkmələr with `?q={sort}`                                                                 |
| G-9  | Material hit grouped by name + state «{ad}» / «{vəziyyət} · {miqdar} {vahid} · {yer, yer} +n», `package`; follows the active farm                                      | P:14332-14338, P:7521; live Q / A «Ting» | api-need | AN-25                            | plan: Materiallar filtered to the state, the row opened                                        |
| G-10 | Work entry hit «{Sİ-n} · {növ}» / «{blok} · {tarix} · {status}», `clipboard-list`; click opens the detail                                                              | P:14339; live Q «Sİ-0»                   | api-need | AN-25                            | plan: Sahə işləri detail                                                                       |
| G-11 | Finance hit «{GS-n} · {tərəf / kateqoriya}» / «{Gəlir / Məsrəf / Sərmayə / Kassa} · {məbləğ}», `receipt`; click → that tab                                             | P:14340; live Q «GS-01», C               | api-need | AN-25                            | plan: the Maliyyə tab (live C: Gəlir)                                                          |
| G-12 | Party hit «{ad}» / «Müştəri · Reyestr» / «Təchizatçı · Reyestr», `users`; click → that Registry tab                                                                    | P:14341-14342; live Q «bakı», C          | api-need | AN-25                            | plan: the Registry tab (live C: «Müştərilər · 16 qeyd» under «Bütün bağlar»)                   |
| G-13 | No hit: «Nəticə tapılmadı» 12px `#64748b`                                                                                                                              | P:216, P:14344; live Q «zzzz»            | built    | src/app/layout/TopBar.tsx:54     | plan: the text (az + en)                                                                       |
| G-14 | A hit click clears the query and closes the list                                                                                                                       | P:14329 (`globalQ:''`); live C value «»  | built    | src/app/layout/TopBar.tsx:54     | plan: clear on navigate                                                                        |
| G-15 | No Escape, no outside-click close, no arrow keys: the list closes only under 2 characters or on a hit                                                                  | P:205-219; live K                        | n-a      | OQ-18 / OQ-24 (owner); a11y rule | app: Escape and an outside click close the list, arrow keys and Enter move and pick (combobox) |
| G-16 | Roles: Aqronom no hits; Operator only Sahə işləri and Materiallar hits; every other role every source (Mühasib also work entries; a scoped Baxış other farms' records) | P:14329; live R                          | deferred | Q432 (open)                      | default a: the backend returns only what the role and scope may read                           |
| G-17 | Farm: only materials follow the active farm; kvartals, entries, finance and parties of every farm                                                                      | P:14330-14342; live Q / A                | deferred | Q433 (open)                      | default a: the selected farm, every farm of the scope in «Bütün bağlar»                        |
| G-18 | Case and letters: lower-cased `includes`, no İ/ı or ə folding («BAKI», «aaf meyve» find nothing)                                                                       | P:14328; live Q                          | deferred | Q434 (open)                      | default a: fold as the name rule (Q9)                                                          |
| G-19 | The placeholder names the term of the selected farm («müştəri, {term}, sənəd №»)                                                                                       | P:207 (fixed «kvartal»)                  | built    | src/app/layout/TopBar.tsx:62     | built (owner Q128)                                                                             |
| G-20 | A request per typed character                                                                                                                                          | n-a (local)                              | api-need | AN-25                            | plan: debounce about 250 ms, the last answer wins (no frontend figure; UI rule)                |

## Behaviour table

| row  | input / action                           | prototype result                                                                                                                  | P:line / live    |
| ---- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| B-1  | «G», « », « g »                          | no list                                                                                                                           | P:14327; au5 Q   |
| B-2  | «Go»                                     | 8 hits: 7 «Golden — Alma» plantings (Quba 4, QA-Bağ, QA-SEZON …) + «GS-037 · QA-S Alıcı Soyuducu Quba (daxili) / Gəlir · 5 000 ₼» | au5 Q            |
| B-3  | «bakı»                                   | 4 Gəlir rows + «Bakı Marketləri ASC / Müştəri · Reyestr»                                                                          | au5 Q            |
| B-4  | «BAKI»; «aaf meyve»                      | «Nəticə tapılmadı»                                                                                                                | P:14328; au5 Q   |
| B-5  | «GS-01»; «Sİ-0»; «1-ci kvartal»          | 8 sales; 8 work entries; 8 kvartals of five farms                                                                                 | au5 Q            |
| B-6  | «Ting» on Quba; on «Bütün bağlar»        | Quba materials only, then entries; under «Bütün bağlar» also Şamaxı and QA-SEZON materials                                        | P:7521; au5 Q, A |
| B-7  | ArrowDown + Enter; Escape; outside click | nothing; the list stays open with «bakı»                                                                                          | au5 K            |
| B-8  | click a party / kvartal / sale hit       | Registry Müştərilər (farm unchanged «Bütün bağlar»); Bağlar & Torpaq with the farm switched to Quba; Maliyyə Gəlir; query cleared | au5 C            |
| B-9  | Operator kamran «bakı», «Ting», «GS-01»  | none; materials + entries; none                                                                                                   | P:14329; au5 R   |
| B-10 | qa-aqronom                               | none for every query                                                                                                              | au5 R            |
| B-11 | Mühasib test@ (no Sahə işləri module)    | finance and party hits, also «Sİ-…» work entries                                                                                  | au5 R            |
| B-12 | qa-baxis (scope QA-SEZON)                | QA-SEZON material, but also Quba's «Sİ-081 · Scouting» entries and every farm's sales                                             | au5 R            |
| B-13 | 390                                      | no search box                                                                                                                     | au5 390          |
| B-14 | failed request, slow answer              | n-a (local); app: the list shows nothing new, no toast (a search error is not a write)                                            | -                |

## Not verified

- G-9's click target (the material row opened in its state) and G-10's detail open: not clicked live today.
- G-8: the Əkmələr search filled with the sort (map `:108`), not clicked live today.
- The hit order inside one source (the prototype iterates its arrays; the backend's order is its own).
