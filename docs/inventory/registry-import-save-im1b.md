# Inventory: registry - import dry-run preview, «Yaz — N qeyd», save, «Bütün bağlar», roles (S3 IM1b, audit AR-16 import part)

Status: complete (2026-11-17, group IM gate pass, docs/inventory/gates/registry-import-im.md round 2)
Scope: group IM (`task_plan.md:654-660`), slice IM1b: the second half of the registry import (audit AR-16,
`docs/AUDIT_2026-11-03.md:174`): the dry run of the mapped rows, the preview (counts, row list, badges, the 40 / 60
limit, the error text per rule), the info note, «Yaz — N qeyd», the save and its effects, «Bütün bağlar», read-only
roles, the Torpaq sahibləri tab. The modal frame, parse and mapping are IM1a (`registry-import-modal-im1a.md`); the
export is IM2.
Prototype: P:4667-4681 (preview markup), P:4685 (save button), P:9445-9451, P:9484-9497, P:9520-9522 (row rules for
customers / suppliers, counts), P:9523-9529, P:9562-9564 (save), P:9567-9571 (badges, preview rows, counts line),
P:7572-7585 (`persistUser` write gate), P:17123 (`impInfoStr`), P:17132-17134 (save style, label). Map:
`wiki/prototype/Registry Import Logic.md` §3.2-§3.4 (`:66-124`); `wiki/prototype/Registry Logic.md` §1 (write gate,
roles on Reyestr).
Gate: docs/inventory/gates/registry-import-im.md (one group gate for IM)
API: AN-9 (open), AN-11 (name rule), AN-196 (landowner import), AN-197 (dry run per row), AN-198 (all-or-nothing
write). Owner N2 a (`MORNING_QUESTIONS.md:82`), OQ-1 a, Q142 a (party `source`, `docs/questions/registry-parties.md:54-61`).

Client or backend (map `:166-171`): every status (YENİ / DƏYİŞİKSİZ / XƏTA), every error with its value, the normalised
values (e.g. «hüquqi» → «Hüquqi»), the counts and N of «Yaz» (`writable`) come from the dry run; the write and the
toast counts from the write answer. The client only shows them: the badge per status, the line of non-empty values cut
to 90, and which rows are listed (the 40 / 60 display rule). The mock (MSW, `src/mocks/handlers/parties.ts`
`POST /v1/imports/parties`) runs the dry run as the backend would; the frontend never derives a status.

## Owner answers (`docs/questions/import-im.md`, 2026-11-17)

- OQ-IM-6 → Q160 b: all or nothing. «Yaz» only with no XƏTA row (and N > 0); an existing party of the same type is
  DƏYİŞİKSİZ (skipped) and never filled, so YENİLƏMƏ never occurs. New counts, info and toast texts: Q182; the badge
  Q183; «Yaz — 0» with errors Q184.
- OQ-IM-4 → Q161 b, OQ-IM-5 → Q162 a: «İmport» hidden without party write and in «Bütün bağlar» (IM1a,
  `src/features/registry/components/PartiesView.tsx:65-76`); the mock still answers 403 / 422 / 404.
- OQ-IM-7 → Q167 a: customers «Növ» only Fiziki / Hüquqi (Azerbaijani case: «FİZİKİ» accepted, Q186) → `legalForm`;
  suppliers «Növ» free text → `category`.
- OQ-IM-8 → Q168 a: the form's name rule: folded match across all party types of the orchard (same type = DƏYİŞİKSİZ,
  another type = XƏTA «bu ad başqa tərəfdə var»), in-file duplicates folded, name max 120.
- Q169 a: one leading «'» dropped from every cell (`src/shared/lib/importTable.ts:50`).
- Q165 b: «Torpaq sahibləri» imports landowners (AN-196). Q142 a: created rows carry `source: 'IMPORT'`.
- Phone: the form's 20-character limit applies in the import too (Q185).

## Live runs (2026-11-17)

Prototype: script `scripts/parity/s3-im/reg-import-proto.mjs` (owner data, Sahib, Quba Bağı unless named); outputs in
`scripts/parity/s3-im/out/`: `reg-import-proto-1280-sahib-{parse,rules,many,save,file,land,allfarms}.txt`,
`reg-import-proto-390-sahib-{parse,save,allfarms}.txt`, `reg-import-proto-1280-{muhasib,baxis}.txt`; base demo
`reg-baza-proto-1280.txt` (`scripts/parity/s3-im/reg-baza-proto.mjs`).

App (IM1b build): `scripts/parity/s3-im/im1b-app.mjs` → `out/im1b-app-1280-sahib.txt` (U1, G1, U2, M1-M4, S0-S4),
`out/im1b-app-1280-sahib-land.txt` (T1-T5), `out/im1b-app-390-sahib-save.txt` (S0-S4 at 390).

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

### App, observed (live, IM1b build) and the differences

- Same as the prototype: card 880 × 732 (U1, M1-M4) and 880 × 662 (U2); list max-height 230 with scrollHeight 713 for
  the 22 U1 rows and 1330 for M3 (both equal to the prototype); badge colours of YENİ / DƏYİŞİKSİZ / XƏTA; the head
  11px / 700 #94a3b8 (12px above), counts 11.5px / 600 #334155 tabular, list margin 7, border #f1f5f9, radius 10; row
  padding 7px 11px, gap 8, border #f8fafc; number 10.5px #94a3b8 width 26, margin-top 2; badge 10px / 800, padding 2px
  8px, radius 6; line 11.5px #0f172a; error #b91c1c / 600; info 11px #94a3b8, margin-top 9, icon 13; «Yaz» 918,751
  128 × 39, 10px 18px, radius 9, #16a34a / #cbd5e1 not-allowed (G1). U1 rows 3-11, 13-16, 18, 19 identical. Many rows:
  40 / 60 / 42 listed with the same last lines (M1-M3). 390: card 350 × 792 as the prototype.
- Differences, each from an owner answer: U1 row 2 «ad 120 simvoldan uzundur» on a 121-char name (Q168 a); row 12
  «FİZİKİ» accepted as «Fiziki» (Q167 a, Q186); row 17 DƏYİŞİKSİZ, not YENİLƏMƏ (Q160 b); rows 20, 22 folded in-file
  duplicates (Q168 a); row 21 «AgroKimya MMC» XƏTA «bu ad başqa tərəfdə var» (Q168 a); U2 «Bakı Marketləri ASC» the
  same; counts «N yeni · N dəyişiksiz (ötürülür) · N xəta» and the new info note (Q160 b, Q182); «Yaz — 0 qeyd» with
  any XƏTA row (M2, M3, U1, S0; Q160 b, Q184); save toast «İmport: 2 yeni, 2 ötürüldü» (Q182), «Reyestr · 4 qeyd» → «6
  qeyd» (the app seed has 4 customers on Quba Bağı), «Bakı Marketləri ASC» keeps its empty address (Q160 b); the
  re-import S4 is DƏYİŞİKSİZ for both rows; Torpaq sahibləri: «İmport — Torpaq sahibləri», the row in the landowner
  list, not in Təchizatçılar (Q165 b).
- Seed differences, not behaviour: U1 row 23 «Fermer dostu» and U2 «Test» are YENİ in the app (parties of the owner
  data, not of the MSW seed).
- 390 double click (S1b, S2): 150 ms after the double click the modal is still open with «Yaz» disabled and busy; then
  one write, one toast, the modal closed, no other dialog open and the URL unchanged (the prototype opened an overlay).

## Elements

| id   | element                                                                                                                                                                    | prototype                                                    | status   | where / why                                                                                                                                                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | dry run of the mapped rows (type, orchard, `{line, name, nov, phone, addr, voen, note}` per body row) after every change of text, file, switch or mapping                  | P:9446-9450                                                  | built    | src/shared/ui/ImportModal.tsx:107-126 (debounced 300 ms, keyed on the payload and the retry attempt: a stale answer is ignored); src/features/registry/api/partiesApi.ts:73 `importDryRun`; mock src/mocks/handlers/parties.ts:196, :446; AN-197 |
| I-2  | preview head «ÖNİZLƏMƏ» 11px / 700 #94a3b8; counts 11.5px / 600 #334155 (`tnum`)                                                                                           | P:4667-4670, P:9571                                          | built    | src/shared/ui/ImportModal.tsx:310-320; counts text per Q160 b «{new} yeni · {unchanged} dəyişiksiz (ötürülür) · {error} xəta» (Q182)                                                                                                             |
| I-3  | row list: border #f1f5f9, radius 10, max-height 230, scrolls; row padding 7px 11px, number 10.5px #94a3b8 width 26                                                         | P:4671-4679                                                  | built    | src/shared/ui/ImportModal.tsx:326-338                                                                                                                                                                                                            |
| I-4  | badges 10px / 800, radius 6, padding 2px 8px: «YENİ», «DƏYİŞİKSİZ», «XƏTA» with the live colours                                                                           | P:9567-9569                                                  | built    | src/shared/ui/ImportModal.tsx:67-71, :339-346; «YENİLƏMƏ» n-a (Q160 b); badge text Q183                                                                                                                                                          |
| I-5  | row line: the row's non-empty values (normalised by the backend) joined « · », cut to 90; error « — {text}» #b91c1c / 600                                                  | P:9570, P:4676                                               | built    | src/shared/ui/ImportModal.tsx:347-360; error texts src/features/registry/components/PartyImportDialog.tsx:32                                                                                                                                     |
| I-6  | rows listed: every XƏTA row or one of the first 40, at most 60                                                                                                             | P:9568                                                       | built    | src/shared/ui/ImportModal.tsx:132-135                                                                                                                                                                                                            |
| I-7  | row number = the file line (switch on: index + 2, off: + 1)                                                                                                                | P:9449                                                       | built    | src/shared/lib/importTable.ts:55-56 (IM1a: the client sends the line with the row, src/shared/ui/ImportModal.tsx:107-114); the backend echoes it (mock src/mocks/handlers/parties.ts:236)                                                        |
| I-8  | name rule: empty or < 2 → «ad boş və ya çox qısadır»; > 120 → «ad 120 simvoldan uzundur»                                                                                   | P:9485-9486                                                  | built    | src/mocks/handlers/parties.ts:221-222 (mock; `IMPORT_NAME_MAX` :182); 120 per Q168 a (the prototype 90); AN-197                                                                                                                                  |
| I-9  | a folded name earlier in the file → «faylda təkrar ad», also after an earlier XƏTA row                                                                                     | P:9487                                                       | built    | src/mocks/handlers/parties.ts:216, :223-225 (mock, `nameKey`, Q168 a); AN-197                                                                                                                                                                    |
| I-10 | customers «Növ»: «Fiziki» / «Hüquqi» in any Azerbaijani case → stored in that spelling (`legalForm`); else ««Növ» yalnız …: {raw}»; suppliers «Növ» free text → `category` | P:9491                                                       | built    | src/mocks/handlers/parties.ts:185-189, :207, :226 (mock); Q167 a, Q186; AN-197                                                                                                                                                                   |
| I-11 | phone (when filled): only `+`, digits, spaces, `(`, `)`, `-`, at least 5 digits, at most 20 characters, else «telefon düzgün deyil: {raw}»                                 | P:9492                                                       | built    | src/mocks/handlers/parties.ts:227-230 (mock); the 20 limit is the form's (Q185); AN-197                                                                                                                                                          |
| I-12 | the orchard's party with the folded name: same type → DƏYİŞİKSİZ (skipped, never filled); another type → XƏTA «bu ad başqa tərəfdə var»; else YENİ                         | P:9493-9497                                                  | built    | src/mocks/handlers/parties.ts:217-219, :231, :234 (mock); Q160 b, Q168 a; YENİLƏMƏ never occurs; AN-197, AN-198                                                                                                                                  |
| I-13 | «BAZA — keçilir» badge and status                                                                                                                                          | P:9497, P:9567                                               | n-a      | only before the party migration, which runs at login on the owner data and on the base demo (`reg-baza-proto-1280.txt`); the backend starts empty                                                                                                |
| I-14 | info note (icon `info` 13, 11px #94a3b8), only with body rows                                                                                                              | P:4680, P:17123                                              | built    | src/shared/ui/ImportModal.tsx:365-368; text `registry.importInfo` per Q160 b (Q182)                                                                                                                                                              |
| I-15 | «Yaz — {N} qeyd»: N = the backend's `writable` (0 with any XƏTA row); N > 0 #16a34a; 0 or before the answer → #cbd5e1 `not-allowed`, disabled                              | P:4685, P:17133-17134                                        | built    | src/shared/ui/ImportModal.tsx:128-131, :217-227 (0 and grey until the answer for the current text, gate IM G-7: B-23); Q160 b, Q184                                                                                                              |
| I-16 | save: new rows created on the active orchard with the file's fields, `source` IMPORT; existing names skipped; all or nothing                                               | P:9526-9529                                                  | built    | src/mocks/handlers/parties.ts:446-489 (mock); client src/features/registry/api/usePartyMutations.ts:42; AN-198                                                                                                                                   |
| I-17 | after the save: toast «İmport: {created} yeni, {skipped} ötürüldü», modal closed, the list and «Reyestr · N qeyd» refreshed                                                | P:9563-9564                                                  | built    | src/features/registry/components/PartyImportDialog.tsx:33-37 (toast), src/shared/ui/ImportModal.tsx:139-154 (close), usePartyMutations.ts (invalidate); text Q182                                                                                |
| I-18 | audit «Reyestr · import · …» line                                                                                                                                          | P:9562                                                       | api-need | AN-198 (the backend writes it; PLAN-import IM-b «sətir başına audit»)                                                                                                                                                                            |
| I-19 | «Bütün bağlar»: «Yaz» → «Əvvəl bağ seçin …»                                                                                                                                | P:9526                                                       | n-a      | Q162 a: «İmport» hidden in «Bütün bağlar» (IM1a); the mock refuses a write without an orchard (422) or with an unknown one (404)                                                                                                                 |
| I-20 | read-only role: «Yaz» → «Rolunuz bu modulda YALNIZ BAXIR …»                                                                                                                | P:7580-7585, P:9563-9564                                     | n-a      | Q161 b: «İmport» hidden without party write (IM1a); the mock answers 403 to a non-writer (src/mocks/handlers/parties.ts:386)                                                                                                                     |
| I-21 | Torpaq sahibləri: the import writes landowners                                                                                                                             | P:9423, P:9526                                               | built    | src/features/registry/importConfig.ts:32 (`PARTY_IMPORT_FIELDS.LANDOWNER`); Q165 b, AN-196; the mock writes the body's `type` (src/mocks/handlers/parties.ts:473)                                                                                |
| I-22 | double click on «Yaz»: one write; the second click must not reach the page                                                                                                 | P:9564                                                       | built    | src/shared/ui/ImportModal.tsx:137-154 (`useInFlight`, `loading`, the modal kept 400 ms after the click: `CLICK_LOCK_MS` :65)                                                                                                                     |
| I-23 | a failed dry run or write                                                                                                                                                  | P:9446-9450 (the dry run; the prototype has no failure path) | built    | src/shared/ui/ImportModal.tsx:321-324 (dry run: error line in the preview; the next input, the same text too, tries again :116-120, :237-239, gate IM G-6: B-24); write: error toast, the modal stays, the dry run refetched (:144-148)          |

## Behaviour table (IM1b, with the owner answers)

| row  | input / action                                                                                               | app result (expected = built)                                                                                                          | prototype                                                | test                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| B-1  | name 121 chars; exactly 120                                                                                  | XƏTA «ad 120 simvoldan uzundur» (line cut to 90); YENİ                                                                                 | 90 limit (P:9486); Q168 a                                | registryImportIm1b «B-1 .. B-6»                                                              |
| B-2  | name «C»; name of spaces only                                                                                | XƏTA «ad boş və ya çox qısadır» (both)                                                                                                 | same (P:9485)                                            | «B-1 .. B-6»                                                                                 |
| B-3  | «Ab», «Ab», «ab»; «Baki Yeni Alıcı», «Bakı Yenı Alıcı»                                                       | YENİ, then «faylda təkrar ad» twice; YENİ, then «faylda təkrar ad» (folded)                                                            | no folding (P:9487); Q168 a                              | «B-1 .. B-6»                                                                                 |
| B-4  | «Cüt Ad;Şirkət» then «Cüt Ad»                                                                                | XƏTA «Növ», then XƏTA «faylda təkrar ad»                                                                                               | same (P:9487, P:9491)                                    | «B-1 .. B-6»                                                                                 |
| B-5  | Növ «hüquqi»; «FİZİKİ»; «Şirkət»                                                                             | YENİ «Hüquqi»; YENİ «Fiziki»; XƏTA «…: Şirkət»                                                                                         | «FİZİKİ» XƏTA (P:9491); Q167 a, Q186                     | «B-1 .. B-6»                                                                                 |
| B-6  | phone «12-34»; «(050) 1-2»; «+994 50 ABC»; «050.123.45.67»; 26 characters                                    | XƏTA; YENİ; XƏTA; XƏTA; XƏTA                                                                                                           | no length limit (P:9492); Q185                           | «B-1 .. B-6»                                                                                 |
| B-7  | existing «Bakı Marketləri ASC» (no Ünvan) with Ünvan / VÖEN in the file                                      | DƏYİŞİKSİZ; after the save its address and VÖEN stay empty                                                                             | YENİLƏMƏ, filled (P:9494); Q160 b                        | «B-7 .. B-9», «B-14»                                                                         |
| B-8  | existing «Aaf Meyvə MMC» written «Aaf Meyve MMC;Hüquqi»; «Araz Market ASC»; deactivated «Fermer Kooperativi» | DƏYİŞİKSİZ (folded), DƏYİŞİKSİZ, DƏYİŞİKSİZ                                                                                            | «Aaf Meyve» YENİ (P:9493); Q168 a                        | «B-7 .. B-9»                                                                                 |
| B-9  | «BAKI MARKETLƏRİ ASC»; supplier «AgroKimya MMC», landowner «Quba Bələdiyyəsi» on Müştərilər                  | DƏYİŞİKSİZ; XƏTA «bu ad başqa tərəfdə var» twice                                                                                       | YENİ (P:9493); Q168 a                                    | «B-7 .. B-9»                                                                                 |
| B-10 | Təchizatçılar: «Gübrə-dərman» Növ; «Yara Azerbaijan»; «Bakı Marketləri ASC»                                  | YENİ (Növ free); DƏYİŞİKSİZ; XƏTA «bu ad başqa tərəfdə var»                                                                            | the customer YENİ (P:9493); Q168 a                       | «B-10»                                                                                       |
| B-11 | 100 valid rows                                                                                               | 40 listed, «100 yeni», «Yaz — 100 qeyd» enabled                                                                                        | same (P:9568)                                            | «B-11»                                                                                       |
| B-12 | 30 valid + 70 XƏTA; 60 valid + XƏTA at lines 52 and 63                                                       | 60 listed; 42 listed (40 + the two errors); «Yaz — 0 qeyd»                                                                             | listed same (P:9568); «Yaz» Q160 b                       | «B-12»                                                                                       |
| B-13 | only XƏTA rows; then a header line only                                                                      | «Yaz — 0 qeyd» disabled; no preview, no info                                                                                           | same (P:9523, P:4680)                                    | «B-13»                                                                                       |
| B-14 | «Yaz — 2 qeyd» (2 YENİ + 1 DƏYİŞİKSİZ), double click                                                         | one write, one toast «İmport: 2 yeni, 1 ötürüldü», modal closed, «4 qeyd» → «6 qeyd», rows `source: IMPORT`; 390: nothing behind opens | one save; 390 opened an overlay (P:9563-9564)            | «B-14»; live S1b / S2 at 390                                                                 |
| B-15 | re-import a saved row with another Növ                                                                       | DƏYİŞİKSİZ, «Yaz — 0 qeyd»                                                                                                             | YENİLƏMƏ (P:9494); Q160 b                                | «B-15»                                                                                       |
| B-16 | «Bütün bağlar»                                                                                               | no «İmport» (IM1a); mock 422 without `farmId`, 404 for an orchard not held                                                             | modal + toast (P:9526); Q162 a                           | IM1a «I-2 (Q162 a)»; «I-19, I-20»                                                            |
| B-17 | Viewer                                                                                                       | no «İmport» (IM1a); mock 403                                                                                                           | modal + toast (P:7580-7585); Q161 b                      | IM1a «I-2 (Q161 b)»; «I-19, I-20»                                                            |
| B-18 | Torpaq sahibləri, 1 row, «Yaz»                                                                               | toast «İmport: 1 yeni, 0 ötürüldü»; a LANDOWNER party in Torpaq sahibləri                                                              | a supplier (P:9423); Q165 b                              | «B-18»; live T1-T5                                                                           |
| B-19 | Operator, Aqronom                                                                                            | no «Reyestr» (no import)                                                                                                               | same (P:7864-7869, map)                                  | existing nav tests                                                                           |
| B-20 | the dry run fails; the write fails                                                                           | «Yoxlama alınmadı: {message}», «Yaz» disabled; error toast, the modal stays, nothing written                                           | n-a (local)                                              | «B-20, I-23»                                                                                 |
| B-21 | a write with an error row sent anyway (race)                                                                 | mock 422 `import-all-or-nothing`, nothing written                                                                                      | -; Q160 b                                                | «I-19, I-20»                                                                                 |
| B-22 | a cell «'+994 12 555 10 21» (exported by AN-195); «''İki Dırnaq»                                             | «+994 12 555 10 21» valid; «'İki Dırnaq» (one «'» dropped)                                                                             | - ; Q169 a                                               | «Q169 a»; importTable.test.ts «Q169 a»                                                       |
| B-23 | gate IM G-7: «Yaz — 1 qeyd» on, then the text edited                                                         | at once «Yaz — 0 qeyd» grey (#cbd5e1, no colour fade) and disabled; the new answer's count after the dry run                           | the count follows the text synchronously (P:17133-17134) | «B-23, I-15 (gate IM G-7)»; live `scripts/parity/gate-im/out/fix/reg-app-1280-sahib.txt` E15 |
| B-24 | gate IM G-6: the dry run fails, then the same text again (paste over it)                                     | the dry run runs again on that input (one request after the 300 ms pause); the preview comes back, the error line goes                 | n-a (local; the prototype has no failure path, P:9446)   | «B-24, I-23 (gate IM G-6)»; live `out/fix/misc-app-1280.txt` D2                              |

## Seed needs (MSW)

- S-1 done: `POST /v1/imports/parties` in src/mocks/handlers/parties.ts (dry run and write, writer guard, held orchard).
- S-2: reachable states: the seed has an existing customer with an empty address (Bakı Marketləri ASC), a deactivated
  one (Fermer Kooperativi), a supplier and a landowner on Quba Bağı for the cross-type error; «Bütün bağlar» and the
  Viewer are hidden (IM1a). No new seed rows needed.

## API needs

- AN-197 (new, `docs/API_NEEDS.md`): the dry run's per-row answer (status, error code + raw value, stored values, counts
  with `writable`), the same shape for IM3 / IM4.
- AN-198 (new): the write, all or nothing (Q160 b), existing names skipped, `{created, skipped}`, writer guard, audit.
- AN-196 (exists): landowners in the import (Q165 b). AN-11 (exists): the import uses the form's name rule (Q168 a).

## Not verified

- An audit row of the import in «Audit» (I-18, api-need; not opened).
- The prototype preview with the many-rows list at 390 (only its 1280 runs of B-11 / B-12); the app ran the many rows at
  1280 only.
- Rows with Ünvan / Qeyd longer than the 90-char line (code: the line is cut, the stored value is not, P:9570).
