# Inventory: registry - import dry-run preview, «Yaz — N qeyd», save, «Bütün bağlar», roles (S3 IM1b, audit AR-16 import part)

Status: draft
Scope: group IM (`task_plan.md:654-660`), slice IM1b: the second half of the registry import (audit AR-16,
`docs/AUDIT_2026-11-03.md:174`): the dry run of the mapped rows, the preview (counts, row list, badges, the 40 / 60
limit, the error text per rule), the info note, «Yaz — N qeyd», the save and its effects, «Bütün bağlar», read-only
roles, the Torpaq sahibləri pseudo-tab. The modal frame, parse and mapping are IM1a (`registry-import-modal-im1a.md`);
the export is IM2.
Prototype: P:4667-4681 (preview markup), P:4685 (save button), P:9445-9451, P:9484-9497, P:9520-9522 (row rules for
customers / suppliers, counts), P:9523-9529, P:9562-9564 (save), P:9567-9571 (badges, preview rows, counts line),
P:7572-7585 (`persistUser` write gate), P:17123 (`impInfoStr`), P:17132-17134 (save style, label). Map:
`wiki/prototype/Registry Import Logic.md` §3.2-§3.4 (`:66-124`); `wiki/prototype/Registry Logic.md` §1 (write gate,
roles on Reyestr).
Gate: docs/inventory/gates/registry-import-im.md (one group gate for IM)
API: AN-9 (open, `docs/API_NEEDS.md:22`), AN-11 (name rule, `:24`), AN-new-r1 (dry-run result per row), AN-new-r2
(write semantics). Owner N2 a (`MORNING_QUESTIONS.md:82`), OQ-1 a, Q142 a (party `source`, `docs/questions/registry-parties.md:54-61`).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built.

Client or backend (map `:166-171`): every status (YENİ / YENİLƏMƏ / DƏYİŞİKSİZ / XƏTA), every error with its value,
the normalised values (e.g. «hüquqi» → «Hüquqi»), the fields a YENİLƏMƏ fills, the counts and N of «Yaz» come from
the dry run; the write, the audit line and the toast counts from the write answer. The client only shows them: the
badge per status, the line of non-empty values cut to 90, and which rows are listed (the 40 / 60 display rule). The
mock (MSW) runs the dry run as the backend would; the frontend never derives a status.

## Live runs (2026-11-17)

Script `scripts/parity/s3-im/reg-import-proto.mjs` (owner data, Sahib, Quba Bağı unless named); outputs in
`scripts/parity/s3-im/out/`: `reg-import-proto-1280-sahib-{parse,rules,many,save,file,land,allfarms}.txt`,
`reg-import-proto-390-sahib-{parse,save,allfarms}.txt`, `reg-import-proto-1280-{muhasib,baxis}.txt`; base demo
`reg-baza-proto-1280.txt` (`scripts/parity/s3-im/reg-baza-proto.mjs`).

### Prototype, observed (live)

- Preview at 1280 (card 880): «ÖNİZLƏMƏ» 11px / 700 #94a3b8; counts 11.5px / 600 #334155, e.g. «1 yeni · 0 yeniləmə ·
  0 baza (keçilir) · 0 dəyişiksiz · 5 xəta»; list max-height 230, scrolls (scrollHeight 713 for 22 rows). Badges:
  YENİ rgb(240,253,244) / rgb(21,128,61), YENİLƏMƏ rgb(239,246,255) / rgb(29,78,216), DƏYİŞİKSİZ rgb(248,250,252) /
  rgb(148,163,184), XƏTA rgb(254,242,242) / rgb(185,28,28). Info 11px #94a3b8: «Dublikat qaydası: mövcud qeydlə eyni
  adda sətir YALNIZ BOŞ sahələri doldurur (mövcud dəyər əzilmir); baza qeydləri toxunulmur. XƏTA sətirləri yazılmır —
  qalanlar yazılır.» (shown only with body rows).
- Rules, Müştərilər (`…-rules.txt` U1, 22 rows): «2 XƏTA AAAA…(91) — ad 90 simvoldan uzundur»; «3 YENİ BBBB…(90)»;
  «4 XƏTA C — ad boş və ya çox qısadır»; «5 XƏTA — ad boş və ya çox qısadır» (spaces only); «6 YENİ Ab»; «7 XƏTA Ab —
  faylda təkrar ad»; «8 XƏTA ab — faylda təkrar ad»; «9 XƏTA Cüt Ad · Şirkət — «Növ» yalnız Fiziki və ya Hüquqi ola
  bilər: Şirkət»; «10 XƏTA Cüt Ad — faylda təkrar ad» (an earlier XƏTA row still counts); «11 YENİ Kiçik növ · Hüquqi»
  (normalised); «12 XƏTA FİZİKİ böyük · FİZİKİ — «Növ» …: FİZİKİ» (JS lower case of «İ» is not «i»); «13 XƏTA Dörd
  rəqəm · 12-34 — telefon düzgün deyil: 12-34»; «14 YENİ Beş rəqəm · (050) 1-2»; «15 … +994 50 ABC», «16 …
  050.123.45.67» telefon errors; «17 YENİLƏMƏ Bakı Marketləri ASC · Bakı, Nizami küç.»; «18 DƏYİŞİKSİZ Aaf Meyvə MMC ·
  Hüquqi»; «19 XƏTA aaf meyvə mmc — faylda təkrar ad»; «20 YENİ BAKI MARKETLƏRİ ASC · x»; «21 YENİ AgroKimya MMC» (a
  supplier name); «22 YENİ Aaf Meyve MMC» (e for ə); «23 DƏYİŞİKSİZ Fermer dostu». Counts «7 yeni · 1 yeniləmə · 0 baza
  (keçilir) · 2 dəyişiksiz · 12 xəta», «Yaz — 8 qeyd».
- Təchizatçılar (U2): «Növ» free («Gübrə-dərman» YENİ); «Test» DƏYİŞİKSİZ; «Bakı Marketləri ASC» (a customer) YENİ.
- Many rows (`…-many.txt`): 100 YENİ → 40 listed (lines 2-41), «Yaz — 100 qeyd»; 30 YENİ + 70 XƏTA → 60 listed (the
  first rows of the list up to 60, XƏTA rows anywhere); 50 YENİ + XƏTA at lines 52 and 63 → 42 listed (40 + both errors).
- Save (`…-save.txt`): «2 yeni · 1 yeniləmə · 0 baza (keçilir) · 1 dəyişiksiz · 1 xəta», «Yaz — 3 qeyd», double click:
  one toast «İmport: 2 yeni, 1 yeniləndi», modal closed, «Reyestr · 6 qeyd» → «8 qeyd», the rows in the list, «Bakı
  Marketləri ASC» now with «Bakı, Nizami küç.» and «1401234567» (phone kept). Re-import of the saved rows: «İmport Yeni
  İki;Fiziki» YENİLƏMƏ, «İmport Yeni Bir;Hüquqi;;Bakı» DƏYİŞİKSİZ (filled values not overwritten). 390: the same save;
  the second click of the double click reached the page behind and opened one more overlay (`…-390-sahib-save.txt` S2
  `otherOverlay: 1`).
- «Bütün bağlar» (`…-allfarms.txt`, 1280 and 390): «İmport» shown (16 parties), preview «2 yeni», «Bakı Marketləri ASC»
  YENİ (no orchard to match); «Yaz» → toast «Əvvəl bağ seçin — tərəflər bağa məxsusdur.», modal stays open.
- Read-only (Mühasib `test@agroshefa.az`, QA-S Baxış `qa-baxis@qa.az`): «İmport» shown, preview works, «Yaz» → toast
  «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», the modal closes, nothing written («Rol Alıcı» absent).
- Torpaq sahibləri (`…-land.txt`): «İmport — Təchizatçılar»; save toast «İmport: 1 yeni, 0 yeniləndi»; the row is in
  Təchizatçılar, not in Torpaq sahibləri.
- BAZA: not reachable. The base demo also runs the party migration at login (`userPartyMig: 1`,
  `reg-baza-proto-1280.txt`): «Bakı Marketləri ASC» is DƏYİŞİKSİZ, not BAZA.

## Elements

| id   | element                                                                                                                                                                                                | prototype                | status   | where / why                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | dry run of the mapped rows (type, orchard, `{line, name, nov, phone, addr, voen, note}` per body row) after every change of text, file, switch or mapping                                              | P:9446-9450              | api-need | AN-new-r1; mock `POST /v1/imports/parties` with `dryRun` (src/mocks/handlers/parties.ts); client debounce as the list search (PartiesView.tsx:19 `SEARCH_DEBOUNCE_MS`) |
| I-2  | preview head «ÖNİZLƏMƏ» 11px / 700 #94a3b8; counts «{yeni} yeni · {yen} yeniləmə · {baza} baza (keçilir) · {eyni} dəyişiksiz · {xeta} xəta» 11.5px / 600 #334155 (`tnum`)                              | P:4667-4670, P:9571      | api-need | AN-new-r1 (counts); the «baza» count is always 0 in the app (I-13)                                                                                                     |
| I-3  | row list: border #f1f5f9, radius 10, max-height 230, scrolls; row padding 7px 11px, number 10.5px #94a3b8 width 26                                                                                     | P:4671-4679              | to build | client                                                                                                                                                                 |
| I-4  | badges 10px / 800, radius 6, padding 2px 8px: «YENİ», «YENİLƏMƏ», «DƏYİŞİKSİZ», «XƏTA» with the live colours                                                                                           | P:9567-9569              | to build | client, one badge per backend status                                                                                                                                   |
| I-5  | row line: the row's non-empty values (normalised by the backend) joined « · », cut to 90; error « — {text}» #b91c1c / 600                                                                              | P:9570, P:4676           | to build | client join; values and error from AN-new-r1                                                                                                                           |
| I-6  | rows listed: every XƏTA row or one of the first 40, at most 60                                                                                                                                         | P:9568                   | to build | client display rule over the full backend list                                                                                                                         |
| I-7  | row number = the file line (switch on: index + 2, off: + 1)                                                                                                                                            | P:9449                   | to build | client sends it (IM1a I-12); the backend echoes it                                                                                                                     |
| I-8  | name rule: empty or < 2 → «ad boş və ya çox qısadır»; > 90 → «ad 90 simvoldan uzundur»                                                                                                                 | P:9485-9486              | api-need | AN-new-r1; OQ-IM-8 (the form allows 120, src/features/registry/schemas.ts:62)                                                                                          |
| I-9  | the same name earlier in the file (lower case) → «faylda təkrar ad», also after an earlier XƏTA row                                                                                                    | P:9487                   | api-need | AN-new-r1; OQ-IM-8 (folding)                                                                                                                                           |
| I-10 | customers «Növ»: «Fiziki» / «Hüquqi» in any case → stored in that spelling; else ««Növ» yalnız Fiziki və ya Hüquqi ola bilər: {raw}»; suppliers «Növ» free text                                        | P:9491                   | api-need | AN-new-r1; app fields: customers `legalForm` INDIVIDUAL / LEGAL, suppliers `category` (src/features/registry/schemas.ts:16-17); OQ-IM-7                                |
| I-11 | phone (when filled): only `+`, digits, spaces, `(`, `)`, `-` and at least 5 digits, else «telefon düzgün deyil: {raw}»                                                                                 | P:9492                   | api-need | AN-new-r1; the form has the same characters but no 5-digit minimum (src/features/registry/schemas.ts:60)                                                               |
| I-12 | an existing party of the type on the orchard with the name: YENİLƏMƏ when the file fills an empty field (Növ, Telefon, Ünvan, VÖEN, Qeyd), else DƏYİŞİKSİZ; filled values never overwritten; else YENİ | P:9493-9497              | api-need | AN-new-r1, AN-new-r2; OQ-IM-6 (the backend skips duplicates), OQ-IM-8 (name match)                                                                                     |
| I-13 | «BAZA — keçilir» badge and status                                                                                                                                                                      | P:9497, P:9567           | n-a      | only before the party migration, which runs at login on the owner data and on the base demo (`reg-baza-proto-1280.txt`); the backend starts empty                      |
| I-14 | info note (icon `info` 13, 11px #94a3b8), verbatim, only with body rows                                                                                                                                | P:4680, P:17123          | to build | text depends on OQ-IM-6                                                                                                                                                |
| I-15 | «Yaz — {N} qeyd»: N = new + update rows from the dry run; N > 0 #16a34a pointer; 0 → #cbd5e1 `not-allowed`, a click does nothing                                                                       | P:4685, P:17133-17134    | to build | N from AN-new-r1 (`writable`), never summed in the client; the app disables the button at 0                                                                            |
| I-16 | save: new rows created on the active orchard with the file's fields, update rows get only their empty fields; `source` IMPORT                                                                          | P:9526-9529              | api-need | AN-new-r2; `source` from Q142 a (src/features/registry/schemas.ts:28-29)                                                                                               |
| I-17 | after the save: toast «İmport: {yeni} yeni, {yen} yeniləndi», modal closed and reset, the list and «Reyestr · N qeyd» refreshed                                                                        | P:9563-9564              | to build | counts from the write answer; invalidate the parties query (src/features/registry/api/usePartiesQuery.ts)                                                              |
| I-18 | audit «Reyestr · import · {Müştərilər / Təchizatçılar} — CSV/paste: {yeni} yeni · {yen} yeniləndi · {baza} baza-keçildi · {eyni} dəyişiksiz · {xeta} xəta»                                             | P:9562                   | api-need | AN-new-r2 (the backend writes it; PLAN-import IM-b: «sətir başına audit»)                                                                                              |
| I-19 | «Bütün bağlar»: preview with no orchard (every valid row YENİ), «Yaz» → toast «Əvvəl bağ seçin — tərəflər bağa məxsusdur.», modal stays                                                                | P:9526                   | to build | OQ-IM-5                                                                                                                                                                |
| I-20 | read-only role: «İmport» and the preview work, «Yaz» → toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», modal closes, nothing written                                                  | P:7580-7585, P:9563-9564 | to build | app writers: Owner, Accountant, Manager (src/features/registry/permissions.ts:5, gate G-17); the Viewer: OQ-IM-4                                                       |
| I-21 | Torpaq sahibləri: the import works on suppliers                                                                                                                                                        | P:9423, P:9526           | to build | OQ-IM-3 (IM1a)                                                                                                                                                         |
| I-22 | double click on «Yaz»: one write                                                                                                                                                                       | P:9564                   | to build | in-flight guard + spinner (owner rule «request buttons busy», 2026-11-09); the 390 second click must not reach the page                                                |
| I-23 | a failed dry run or write                                                                                                                                                                              | -                        | to build | n-a in the prototype (local); app: error line in the preview / toast, modal stays with the text                                                                        |

## Behaviour table

| row  | input / action                                                        | prototype result (live unless «code»)                                                                                               | P:line            |
| ---- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| B-1  | name 91 chars; exactly 90                                             | XƏTA «ad 90 simvoldan uzundur»; YENİ                                                                                                | P:9486            |
| B-2  | name «C»; name of spaces only (empty)                                 | XƏTA «ad boş və ya çox qısadır» (both)                                                                                              | P:9485            |
| B-3  | «Ab», «Ab», «ab»                                                      | YENİ, then «faylda təkrar ad» twice                                                                                                 | P:9487            |
| B-4  | «Cüt Ad;Şirkət» then «Cüt Ad»                                         | XƏTA «Növ», then XƏTA «faylda təkrar ad»                                                                                            | P:9487, P:9491    |
| B-5  | Növ «hüquqi»; «FİZİKİ»; «Şirkət»                                      | YENİ with «Hüquqi»; XƏTA «…: FİZİKİ»; XƏTA «…: Şirkət»                                                                              | P:9491            |
| B-6  | phone «12-34»; «(050) 1-2»; «+994 50 ABC»; «050.123.45.67»; «+994 1»  | XƏTA; YENİ (5 digits); XƏTA; XƏTA; XƏTA                                                                                             | P:9492            |
| B-7  | existing «Bakı Marketləri ASC» (no Ünvan) with Ünvan in the file      | YENİLƏMƏ; after save the address and VÖEN are added, the phone stays                                                                | P:9494, P:9528    |
| B-8  | existing «Aaf Meyvə MMC» with «Hüquqi» (already set)                  | DƏYİŞİKSİZ                                                                                                                          | P:9495            |
| B-9  | «BAKI MARKETLƏRİ ASC»; «Aaf Meyve MMC»; «AgroKimya MMC» on Müştərilər | YENİ, YENİ, YENİ (no folding, no cross-type check; OQ-IM-8)                                                                         | P:9493            |
| B-10 | Təchizatçılar: «Gübrə-dərman» Növ; «Bakı Marketləri ASC»              | YENİ (Növ free); YENİ                                                                                                               | P:9491, P:9493    |
| B-11 | 100 valid rows                                                        | 40 listed, «100 yeni», «Yaz — 100 qeyd»                                                                                             | P:9568            |
| B-12 | 30 valid + 70 XƏTA; 50 valid + XƏTA at lines 52 and 63                | 60 listed; 42 listed (40 + the two errors)                                                                                          | P:9568            |
| B-13 | only XƏTA rows (header-only file is IM1a B-7)                         | «Yaz — 0 qeyd» grey, click does nothing                                                                                             | P:9523            |
| B-14 | «Yaz — 3 qeyd», double click                                          | one save, one toast «İmport: 2 yeni, 1 yeniləndi», modal closed, «6 qeyd» → «8 qeyd»; 390: the second click opens an overlay behind | P:9563-9564       |
| B-15 | re-import the saved rows                                              | YENİLƏMƏ for a newly filled field, DƏYİŞİKSİZ when nothing new                                                                      | P:9494-9495       |
| B-16 | «Bütün bağlar», 2 valid rows, «Yaz»                                   | toast «Əvvəl bağ seçin — tərəflər bağa məxsusdur.», modal open, nothing written                                                     | P:9526            |
| B-17 | Mühasib / QA-S Baxış, 1 valid row, «Yaz»                              | toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», modal closed, nothing written                                      | P:7580-7585       |
| B-18 | Torpaq sahibləri, 1 row, «Yaz»                                        | toast «İmport: 1 yeni, 0 yeniləndi»; the row in Təchizatçılar                                                                       | P:9423, P:9526    |
| B-19 | Operator, Aqronom                                                     | no «Reyestr» (no import)                                                                                                            | P:7864-7869 (map) |
| B-20 | the dry run or the write fails                                        | n-a (local)                                                                                                                         | -                 |

## Seed needs (MSW)

- S-1: a mock `POST /v1/imports/parties` (`dryRun`) in src/mocks/handlers/parties.ts running the rules I-8 .. I-12 on
  `db.parties` of the orchard (the name rule per OQ-IM-8), answering per row `{line, status, error?, values, fill?}`
  and the counts; without `dryRun` it writes (per OQ-IM-6) with `source: 'IMPORT'`, `guard` for the writers.
- S-2: reachable states: a party with an empty field next to filled ones (YENİLƏMƏ), a fully filled one (DƏYİŞİKSİZ);
  «Bütün bağlar» (teskilat@), Viewer (baxis@), Accountant (muhasib@).

## API needs

- AN-new-r1 (new): the dry run answers per row: status NEW / UPDATE / UNCHANGED / ERROR, the error as a code + raw
  value (NAME_SHORT, NAME_LONG, DUPLICATE_IN_FILE, KIND_INVALID, PHONE_INVALID, plus the cross-type clash of OQ-IM-8),
  the normalised values, the fields an UPDATE fills, and the counts with `writable`. PLAN-import IM-b
  (`sources/uploads/agri/code-sessions/PLAN-import.md:23`) gives only 422 `errors[{line, column, message}]` or
  `{created, skipped[{line, name, reason}]}`. Inferred.
- AN-new-r2 (new): the write: the non-error rows are written and an UPDATE fills only empty fields (prototype), while
  the backend writes all-or-nothing and skips duplicates (IM-b, IM-c; owner backend answers Q1 a and Q2 a,
  `sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:905`, `:911`); answer with the created / updated counts for the
  toast; audit line I-18. Follows OQ-IM-6.
- AN-11 (exists): the import must use the same name rule as the form.

## Not verified

- An audit row of the import in «Audit» (not opened).
- The preview with the many-rows list at 390 (only the 1280 runs of B-11 / B-12).
- Rows with Ünvan / Qeyd longer than the 90-char line (code: the line is cut, the stored value is not, P:9570).

## Owner questions

- OQ-IM-4 Viewer and «İmport». Context: the prototype shows «İmport» to read-only roles; the preview works and «Yaz»
  ends in «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (live B-17); today the app shows the disabled button
  to every role (gate RP G-20); in Əkmələr the owner hid write buttons from view roles (OQ-25 a,
  `docs/OWNER_QUESTIONS_2026-11-03.md:46-47`). Choices: a) as the prototype and G-20: shown, «Yaz» answers with the
  read-only toast; b) hidden for roles without party write (Viewer). Default: a; b is my pick (a preview that cannot be
  saved wastes the user's work).
- OQ-IM-5 «Bütün bağlar». Context: the prototype opens the modal and the preview, then refuses «Yaz» with «Əvvəl bağ
  seçin — tərəflər bağa məxsusdur.» and keeps it open (live B-16); its preview marks existing names YENİ because there
  is no orchard to match. «Bütün bağlar» is view only in the app (OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`). Choices: a) as the prototype; b) «İmport»
  disabled in «Bütün bağlar» with the hint to pick an orchard. Default: a.
- OQ-IM-6 What a save does. Context: the prototype writes every non-XƏTA row and fills only the empty fields of a party
  with the same name (YENİLƏMƏ, info note, live B-7); for the backend the owner chose «hamısı ya heç biri» (one XƏTA →
  nothing written, Q1 a) and «toxunulmur, ötürüldü siyahısında» for an existing name, with the prototype way offered as
  option b and not chosen (Q2 a, `OWNER-QERARLAR.md:899-911`). Choices: a) the prototype: valid rows written, empty
  fields filled; the backend changes (AN-new-r2); b) the backend answers: «Yaz» only with no XƏTA row, an existing name
  shown as skipped (DƏYİŞİKSİZ) and never filled; the info note and the counts text change (texts to confirm). Default:
  b (your later, explicit backend answer); a if the prototype's import should win.
- OQ-IM-7 Customers' «Növ». Context: the import accepts only Fiziki / Hüquqi (P:9491, owner R9 16.10 in the code
  comment P:9490), but your template `sources/import-sablonlar/2-musteriler.csv` has «Pərakəndə», «Topdan»: both rows
  fail (IM1a B-25). Choices: a) the rule stays, the template file is an old sample; b) another value goes into the
  customer's category (the app has `category` on every party, src/features/registry/schemas.ts:17, but the customer
  form does not show it). Default: a.
- OQ-IM-8 Name rule in the import. Context: the prototype import matches the lower-case name of the same type only:
  «Aaf Meyve MMC» and «BAKI MARKETLƏRİ ASC» become new parties beside «Aaf Meyvə MMC» / «Bakı Marketləri ASC», and the
  supplier «AgroKimya MMC» becomes a new customer (live B-9); a name may be 90 long. The app form uses your rule Q9
  (unique per orchard across all party types, folded, `src/mocks/handlers/parties.ts:40-61`, AN-11) and allows 120.
  Choices: a) the form's rule: a folded match on the same type is the existing party, on another type an XƏTA (text to
  confirm, e.g. «bu ad başqa tərəfdə var»), in-file duplicates folded too, max 120; b) as the prototype. Default: a.
