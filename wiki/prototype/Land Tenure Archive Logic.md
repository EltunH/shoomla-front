---
type: prototype
updated: 2026-11-06
tags: [prototype, land, tenure, archive, logic-map]
---
# Land: tenure (Mülkiyyət / İcarə), kvartal delete and archive - prototype logic map

The exact logic of tenure data on «Bağlar & Torpaq» (where it is stored, how lease terms, contract area, annual fee
and expiry warnings show, the alerts it feeds) and of the kvartal lifecycle end: «Sil» with its two outcomes (hard
delete or archive), the «Arxiv kvartallar» section and «Geri qaytar», in the canonical prototype `sources/agri
FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29). Owner rule [[Working Rules]] «Prototype logic map».
Re-check the P:lines after a new owner export.

Covered: markup P:551-555, P:565-570, P:852-878, P:6897-6924; logic P:7393, P:7884-7885, P:7942-7949,
P:10675-10694, P:13219-13264, P:14751-14759, P:16945. Referenced only: tenure input fields of the wizard step 1
(`kvTenureOpts` P:12903 «Mülkiyyət · İcarə · İcarə (pai)», lease fields, `docs/inventory/land-parcel-wizard.md`),
tenure split KPI, ledger badge and export columns ([[Land Orchards Logic]] §5, §6.1, §9), the attribute card
([[Land Kvartal Detail Logic]] §2), landowners registry ([[Registry Logic]]).

## 1. Tenure data model

| name | P:line | exact effect |
|---|---|---|
| `kvartalMeta[id]` | P:7393 | base table P:7942-7949 merged with every user-saved kvartal: `{tenure (or «—»), owner (or «—»), irrigation (or «—»), leaseFee, leaseHa, leaseStart, leaseEnd, leasePay}`; a user record replaces the base one whole (so an edited base kvartal keeps only what the wizard saved) |
| base meta | P:7942-7949 | f1k1 Mülkiyyət / AgroŞəfa MMC; f1k2 İcarə / Quba Bələdiyyəsi, 120 ₼, 2021-03-01 → 2031-03-01, İllik; f1k3 İcarə 110 ₼ 2016-11-15 → 2026-11-15; f1k4 Mülkiyyət; f2k1 İcarə 95 ₼; f2k2 İcarə (pai) / Vüqar Nəsibov 80 ₼ Rüblük |
| tenure values | P:12903 | «Mülkiyyət», «İcarə», «İcarə (pai)»; display tests differ: detail lease block `tenure` contains «İcarə»; KPI split and badge colour: contains «Mülk» = own, anything else (incl. «—») = lease; alerts: `tenure ≠ 'Mülkiyyət'` |
| `cfgLeaseDays` | P:6963 | '180' (owner data 180): warning threshold in days |

## 2. Lease display on the kvartal detail (P:553-555, P:10687-10694)

Shown only when `meta.tenure` contains «İcarə» («İcarə (pai)» gets the same block). Cell label «İcarə şərtləri»;
value `tnum` 13px / 600 #0f172a: «{leaseFeeStr} · {leasePayStr} · müqavilə: {leaseTermStr}».

| part | P:line | rule |
|---|---|---|
| `leaseFeeStr` | P:10689 | `leaseFee != null` → «{fee, dot → comma} ₼/ha/il · illik ≈ {fmt(round(fee × ha))} ({«müqavilə » \| «sistem »}{round(ha × 100) / 100, comma} ha)» with `ha` = `leaseHa` when > 0 else the system area `+kvAreaOf.toFixed(2)`; `fmt` = whole manat with a no-break thousands space + « ₼». Fee null → «— haqq qeyd olunmayıb». An empty-string fee is not null (code read: « ₼/ha/il · illik ≈ 0 ₼ …») |
| `leasePayStr` | P:10693 | `leasePay` («İllik», «Rüblük», …) or «—» |
| `leaseTermStr` | P:10692 | «{dateAz(start) or —} → {dateAz(end) or —}»; `dateAz` «2031-03-01» → «1 Mart 2031» (P:7974). A missing start prints «— → 1 Mart 2031» (live, audit LND-04) |
| contract-area warning | P:554, P:10690 | `leaseHa > 0` ∧ area > 0 ∧ `|leaseHa − area| / area > 0.02` → box under the value: margin-top 6, 12px #92400e, #fffbeb, border #fde68a, radius 8, padding 7px 10px, line 1.5: «Müqavilədəki sahə ({leaseHa, comma} ha) sistemin hesabladığından ({area.toFixed(2), comma} ha) fərqlidir — icarə müqavilə ilə hesablanır; cərgə/uzunluq məlumatını və ya müqaviləni yoxlayın.» Not blocking. Exactly 2 % → no warning |

### 2.3 Expiry warning (P:565-570, P:10675-10678)
Only when the tenure contains «İcarə» and `leaseEnd` is set. `days = round((new Date(leaseEnd) − now) / 86400000)`
(end at UTC midnight against the current clock):
- `days < 0` → «İcarə müqaviləsinin vaxtı keçib ({dateAz(end)}) — yenilənməlidir.»
- `days < cfgLeaseDays` (parsed, fallback 180) → «İcarə müqaviləsi {days} günə bitir ({dateAz(end)}) — yeniləməni
  planlaşdırın.» (0 days → «0 günə bitir»)
- else none.
Box: margin-top 12, #fff7ed, border #fed7aa, radius 9, padding 9px 12px, `calendar-clock` 14 #ea580c, text 12px / 600
#9a3412 line 1.5. Mülkiyyət never warns.

## 3. Alerts fed by land (P:14751-14759), referenced
Per kvartal of the active scope (archived kvartals are NOT excluded here):
- tenure ≠ «Mülkiyyət» with `leaseEnd`: end < today (ISO text) → red «{product} bağı · {label} — icarə müqaviləsinin
  vaxtı keçib», sub «bitmə: {dateAz(end)} — yenilənməlidir»; else days (local midnight) < threshold → amber «… —
  icarənin bitməsinə {days} gün qalır», sub «bitmə: {dateAz(end)}»;
- rows without a planting (`plantedRowsOf`) > 0 → amber «… — {n} cərgə sortsuz», sub «əkməni qeyd edin (boş cərgə
  aqro-plana düşmür)».
Each alert click opens the kvartal detail (`view fermalar, landSel {kvartal}`); an archived one opens the list.

## 4. «Sil»: delete or archive dialog (markup P:6897-6924, logic P:13219-13252)

Opened by «Sil» on the detail (`kvDeleteAsk = id`, any role). Linked records (P:13225-13231):
- plantings of the kvartal (`ekmeler`, base included);
- field work entries whose block = «{product} bağı · {label}» on the same orchard (or with no orchard);
- materials with `kvId` = id, except the wizard's own structure lines (state «sahede» with price «—»);
- finance records with any line `kvId` = id.
`kvDelHasLinks` = any count > 0.

Overlay fixed `rgba(15,23,42,.44)`, z 60, padding 20, no outside-click / Escape close (live). Card
`.agri-modal-card` white radius 16 padding 22 max-width 440; global CSS P:38-40 / P:56-59 (≥ 960px padding 0 34px,
26px borders; ≥ 5 direct children → `min(880px,92vw)`): live the archive variant is 880 wide at 1280, the plain
delete 440; at 390 both 350.

| element | P:line | no links (delete) | links (archive) |
|---|---|---|---|
| icon tile 38×38 radius 10 | P:6903, P:6911 | #fee2e2, `trash-2` 18 #dc2626 | #fef3c7, `archive` 18 #d97706 |
| title 16px / 700 | P:6904, P:6912 | «Kvartalı sil?» | «Kvartalı arxivə göndər?» |
| body | P:6906-6907, P:6914 | 13.5px #334155 line 1.55 «{orchard} — {product} bağı · {label} silinəcək.» + 12px #64748b «Bu kvartala bağlı qeyd yoxdur, ona görə tam silinir.» | box #fff7ed, border #fed7aa, radius 9, padding 9px 12px, 12.5px #9a3412 line 1.5: «Bağlı qeydlər: {parts joined « · »}. Kvartal silinmir, arxivə keçir: siyahılarda və yeni qeyd formalarında görünmür, köhnə hesabatlarda və mayada qalır. Geri qaytarmağı yalnız Sahib edə bilər.»; parts «{n} əkmə», «{n} iş qeydi», «{n} material», «{n} maliyyə qeydi» (zero parts left out) |
| reason | P:6915-6916 | none | label «Səbəb (məcburi)» 12.5px / 600 #334155; textarea rows 2, placeholder «məs. ağaclar çıxarıldı, sahə icarəyə qaytarıldı», border #e2e8f0 radius 9 padding 10px 12px 14px, resize vertical |
| «İmtina» | P:6919 | outline, min-height 44 → `kvDeleteAsk null`, reason cleared | same |
| confirm | P:6920, P:13252 | «Sil» #dc2626 white pointer, min-height 44 | «Arxivə göndər»: reason `trim().length ≥ 3` → #d97706 pointer, else #cbd5e1 not-allowed |

Texts pass `tt()` (terminology). Confirm (P:13238-13251):
- Archive, reason < 3 after trim: toast «Arxivə göndərmə səbəbini yazın.», dialog stays (live with «ab»).
- Archive ok: `userKvArchive[id] = {who, when «DD.MM.YYYY HH:MM», iso today, reason trimmed}`; audit «Bağlar & Torpaq ·
  arxivə göndərildi · {product} bağı · {label} ({orchard}) · səbəb: {reason}»; closes, `landSel {}` (list), toasts
  «Yadda saxlanıldı» (persist default) then «{product} bağı · {label} arxivə göndərildi.».
- Delete: removes the user kvartal record, tomb-stones a base id (`deletedKvartals`), drops materials with that
  `kvId` (the wizard structure lines) and user plantings of it; audit «silindi · {product} bağı · {label} ({orchard})
  → — (boş kvartal)»; closes, list; toast «Yadda saxlanıldı» only.
- Role: no own check. A «Baxır» role (Aqronom, Mühasib, Baxış) is refused by `persistUser` (toast «Rolunuz bu
  modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»), but the handler still closes the dialog and fires «… arxivə
  göndərildi.» although nothing was written (live, prototype defect: do not copy).

## 5. Archive section and restore (P:852-878, P:13253-13264)

Shown on the list only (`landShowCards`) when the scope has archived kvartals (`farmMatch`: active orchard or all).
Box white, border #e2e8f0, radius 14, margin-top 14, overflow hidden.

| element | P:line | style | value / rule |
|---|---|---|---|
| head button | P:854-859 | full width, min-height 44, flex gap 9, padding 11px 16px, #f8fafc, no border | caret «▸» closed / «▾» open (13px #64748b, width 12); `archive` 16 #94a3b8; «Arxiv kvartallar ({n})» 13.5px / 700 #475569; right «hesabatda qalır · siyahıda yox» 11.5px #94a3b8. Click toggles `kvArchOpen` (default false, global) |
| row | P:862-874 | flex wrap gap 10, padding 12px 16px, top border #f1f5f9; text column flex `1 1 220px` gap 3 | title «{product} bağı · {label}» 13.5px / 600 #334155; sub «{orchard} · arxivə: {when} · {who}» 11.5px #94a3b8; «Səbəb: {reason or —}» 12px #64748b |
| «Geri qaytar» | P:868-870 | Sahib only; min-height 44, border #bbf7d0, white, radius 9, padding 8px 14px, 13px / 600 #15803d | removes `userKvArchive[id]`; audit «arxivdən qaytarıldı · {product} bağı · {label} ({orchard})»; toasts «Yadda saxlanıldı» then «{product} bağı · {label} arxivdən qaytarıldı.»; no confirm; the kvartal goes back to the list with its old label |
| non-Sahib note | P:871-873 | 11.5px #94a3b8 | «geri qaytarma — yalnız Sahib» (a direct call would toast «Arxivdən yalnız Sahib qaytara bilər.») |

Rows keep insertion order (oldest archive first). Texts here are not passed through `tt()`.

Effects of an archived kvartal (`kvArch`, P:7884, 16 call sites): out of the land list and KPIs, detail cannot open;
still in the sort finder chips and hits ([[Land Orchards Logic]] §7, code read); out of the planting / work / irrigation /
agronomy pickers (P:10363, P:11881, P:13273 keeps it only when already chosen, P:13963), lake «Suvarır», cost groups
split only to kvartals not archived before the record date (`kvArchAfter`, P:7885, P:12135, P:12574); the export keeps
it with status «arxiv»; alerts still evaluate it.

## Live checks
2026-11-06, owner export `agri-data-2026-11-03.json`: `SHOOMLA_OWNER_DATA=… node scripts/parity/land/detail.mjs
proto 1280 delete`, `… proto 390`, `node scripts/parity/land/list.mjs proto 1280|390`, `node
scripts/parity/land/roles.mjs proto 1280`.
- Lease: «Alma bağı · 2-ci kvartal» (Quba) «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: — → 1
  Mart 2031»; «Alma bağı · 4-cü kvartal» «1200 ₼/ha/il · illik ≈ 144 ₼ (sistem 0,12 ha) · İllik · müqavilə: — → 6
  İyul 2026» + «İcarə müqaviləsinin vaxtı keçib (6 İyul 2026) — yenilənməlidir.»; QA-SEZON «Alma bağı · 2-ci kvartal»
  «120,5 ₼/ha/il · illik ≈ 590 ₼ (müqavilə 4,9 ha) · Rüblük · müqavilə: 1 Mart 2021 → 15 Dekabr 2026» + «Müqavilədəki
  sahə (4,9 ha) sistemin hesabladığından (4,70 ha) fərqlidir — …» (12px #92400e) + «İcarə müqaviləsi 39 günə bitir (15
  Dekabr 2026) — yeniləməni planlaşdırın.»; «Qoz-fındıq bağı · 1-ci kvartal» (İcarə (pai)) «80 ₼/ha/il · illik ≈ 864 ₼
  (müqavilə 10,8 ha) · Rüblük · müqavilə: 10 Yanvar 2022 → 30 Sentyabr 2026» + «… vaxtı keçib (30 Sentyabr 2026) …».
- Archive dialog «Alma bağı · 1-ci kvartal»: «Bağlı qeydlər: 4 əkmə · 16 iş qeydi · 23 maliyyə qeydi. …», z 60, 880
  wide; reason «», «ab», « ab » grey not-allowed, «abc» #d97706 pointer; «ab» click → toast «Arxivə göndərmə səbəbini
  yazın.»; Escape and an outside click keep it open; «İmtina» then «Sil» again shows an empty reason.
- Delete «Albalı bağı · 4-cü kvartal» (QA-SEZON, no links): «Kvartalı sil?», «QA-SEZON — Albalı bağı · 4-cü kvartal
  silinəcək.», 440×235, «Sil» #dc2626; confirm → toast «Yadda saxlanıldı», back to the list.
- Archive «Alma bağı · 3-cü kvartal» (QA-SEZON, «2 əkmə · 1 iş qeydi · 1 maliyyə qeydi») with reason «  sınaq  »
  → toasts «Yadda saxlanıldı», «Alma bağı · 3-cü kvartal arxivə göndərildi.»; section «Arxiv kvartallar (2)», new row
  «QA-SEZON · arxivə: 06.11.2026 12:42 · Elçin Şəfa», «Səbəb: sınaq»; «Geri qaytar» → «… arxivdən qaytarıldı.»,
  «Arxiv kvartallar (1)».
- Archive section head 13.5px / 700 #475569, button 44 high #f8fafc; row title 13.5px / 600 #334155, sub 11.5px
  #94a3b8, reason 12px #64748b; «Geri qaytar» 100×44 #15803d border #bbf7d0. Roles qa-aqronom / qa-muhasib /
  qa-baxis: «geri qaytarma — yalnız Sahib»; their archive try → two reject toasts + «Alma bağı · 1-ci kvartal arxivə
  göndərildi.» while the count stays «Arxiv kvartallar (1)».
- Not verified live: alerts texts (Xəbərdarlıqlar page not opened), a lease ending within 0 days, a fee given as an
  empty string, the hard delete of a base kvartal (tomb-stone path), the restore toast for a non-Sahib (button not
  rendered).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». From the API: tenure type, owner and lease fields per parcel
(`parcel_tenures`, AN-24), the annual fee and its basis (contract or system area) and the > 2 % contract-area
mismatch flag (audit LND-05, not yet listed: new need), the expiry state and days left against the configured
threshold (new need, the same rule as the alerts), linked-record counts per kind before delete and the delete-or-
archive outcome with reason, who and when (AN-17), archived list and restore (AN-16, AN-17; restore role per owner
Q15: Sahib and Menecer), the alerts list. Pure input checks may stay in the form: archive reason trimmed ≥ 3 as a
first check (the backend repeats it).
