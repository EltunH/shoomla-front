---
type: domain
updated: 2026-10-28
tags: [domain, glossary, terminology]
---
# Glossary

Every domain term a Shoomla screen, API field or rule uses: Azerbaijani term verbatim, English gloss, meaning, and
where it appears (frontend screen, code identifier, or the product module that will show it). Code identifiers follow
the repo rule "one English identifier per Azerbaijani term; Azerbaijani words only in locale files and fixtures".
Related: [[Roles and Permissions]], [[Business Rules]], [[Product Map]]. Back to [[index]].

**Source keys** (used in every «Sources» line below):

| Key | Full path |
|---|---|
| REPO | `C:\Users\user\Desktop\Shoomla Front\` |
| PW | `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\` (product wiki) |
| BV | `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\` (backend vault) |
| BM | `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\texniki-hesabat\03-modullar\` (backend module specs) |
| GR | `C:\Users\user\Desktop\Layihə analizi və hesabat\hesabat\` (reports, gap report, QA) |

## 1. Organisation and scope

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Bağ | orchard | Top level: one physical location = one business unit with its own kassa (cash box), anbar (warehouse) and registry. Formerly "Ferma". A bağ may grow several fruits. | Code `farm` (`farmId`, `features/farm-scope`); EN copy "orchard" (owner Q6). Top-bar orchard switcher. |
| Bütün bağlar | all orchards | Switcher value that shows every orchard the user may see. Users scoped to one orchard lose it and cannot create orchards. | Orchard switcher in the shell ([[Auth and Shell]]). |
| Bağ-scope | orchard scope | Which orchards a user may see (`all_farms` or a list). A server-side security filter, separate from the role. `activeFarmId` (switcher) is only a UX filter. | Set in Reyestr → «Sistem girişi & Rollar» (Sahib only). Demo Operator is scoped to `f1`. |
| Təşkilat / org | organisation (tenant) | The customer account; `org_id` comes only from the JWT. One org = many orchards. | Never shown; backend tenancy (K-03). |
| Bağ sayı = lisenziya | orchard count = licence | Creating an orchard is a paid licence right (`farmLimit`); over the limit the backend answers 422 `R-51`. | «Yeni bağ» in the switcher (land spec L-41). |
| AgroŞəfa MMC | the pilot customer | Prototype demo company; demo orchards Quba Bağı (apple + peach) and Şamaxı Bağı (grape). | Prototype only; repo mocks use their own data. |

Sources: REPO `docs/GLOSSARY.md`; PW `Product Overview.md`, `concepts/Land Hierarchy.md`; BM `3.02-users.md` §3.2.2;
BV `texniki-hesabat/04-rollar-rbac.md` §4.4; PW `Backend Handoff.md` «bağ sayı = lisenziya»; REPO `src/mocks/fixtures.ts`.

## 2. Land hierarchy

`Bağ → Meyvə (fruit group, derived name layer) → Kvartal → Seksiya → Cərgə → Ağac / Tənək` (rule R-14). Seksiya and
cərgə are perpendicular: one row runs the full kvartal length and crosses every seksiya; the atomic unit is the
segment (cərgə N × seksiya M).

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Meyvə / Məhsul | fruit / product | Fruit kind (Alma apple, Üzüm grape, Şaftalı peach…). Kvartals are numbered **within each fruit** ("Şaftalı bağı · 1-ci kvartal", not "4-cü kvartal"). Product, like sort, is resolved at segment level. | Code `product` (`productId`); Registry → Məhsullar. |
| Kvartal / Parsel | quarter / parcel (level 2) | Main division of an orchard. Name is configurable per tenant. Created by a 4-step wizard with row groups, spacing, sections, trellis materials. | Code record `parcel` (`/v1/parcels`), label via `useTerm().level2`. [[Orchards and Land]]. |
| Seksiya / Blok | section / block (level 3) | Optional lengthwise band of a kvartal, cut so machinery can turn; one quarter-wide cut pattern, clipped per row. Not a per-100 m rule; rows keep their numbers across sections. | Code `section` (`sectionLengthsCm`), label `useTerm().level3`. Land wizard step 2. |
| Seksiya arası (`seksGap`) | turning gap | 5-9 m gap between sections; land, not planting: excluded from tree maths, included in area. | Land wizard. |
| Cərgə | row | Runs the whole kvartal length. Row length = sum of its section lengths. | Code `row`. Land detail rows card, plantings row ranges, field-work target rows. |
| Cərgə qrupu | row group | Rows sharing one length inside a kvartal (e.g. 15 × 150 m + 5 × 180 m). | Land wizard step 1. |
| Ağac / Tənək | tree / vine | Lowest unit; carries product and sort. "Tənək" is used for grapes. | Code `tree` / `vine`. |
| Tutum | capacity | Geometric tree count from row length ÷ tree spacing - **not** planted trees. The UI says «Ağac (tutum)». Planted counts are asked from the backend (AN-13, Q13). | Code `treeCount`. Land list column and KPI. |
| Cərgə arası / ağac arası | row spacing / tree spacing | Distances (m) entered per kvartal; defaults come from Reyestr → Tənzimləmələr. Stored as integer cm by the backend (K-04). | Land wizard. |
| Başlanğıc nöqtəsi (`startPoint`) | start point | Where row 1 is counted from ("kənd tərəfi", "yol tərəfi"); required per kvartal. | Land wizard; rows card caption «Cərgə 1 · başlanğıc: …». |
| Sortsuz cərgə | sortless row | A row with no planting recorded; shown amber with an «Əkmə qeyd et» shortcut. | Land detail rows card; alert «sortless rows». |
| Mülkiyyət / İcarə / İcarə (pai) | owned / lease / share lease | Tenure of a kvartal (per kvartal, no cadastre layer). Backend enum `OWNED · LEASE · SHARE_LEASE · SUBLEASE` («Subicarə» offered again since BW5, owner Z-21.1 a; we are the sublessee, Q471). Non-owned needs a landowner and lease terms. | Land wizard tenure step, lease card, lease-expiry banner (< `cfgLeaseDays`, default 180). |
| Torpaq sahibi | landowner | A party of type LANDOWNER (own registry type since 19.10, rule R-61/R-62). | Registry → Torpaq sahibləri; land tenure select. |
| Arxiv (kvartal) | archive | Kvartals are archived/tombstoned, never physically deleted; restore by Sahib and Menecer (Q15). | Land list archive filter. |
| Ənənəvi / İntensiv / Superintensiv | traditional / intensive / super-intensive | Orchard intensity class by trees per ha and fruit; drives the default maturity year in R-07e (Alma intensive 3, traditional 5). | Product research; not in the frontend yet. |

Sources: PW `concepts/Land Hierarchy.md`, `Glossary.md`; REPO `docs/GLOSSARY.md`, `docs/design/LAND_SPEC.md` §1-2,
tenure table; REPO `MORNING_QUESTIONS.md` Q13, Q15; BM `3.03-land.md` §3.3.1; BV `CONVENTIONS.md` K-04;
PW `Backend Handoff.md` §2 (R-07e, R-14).

## 3. Terminology config (level names)

Different orchards call levels 2 and 3 differently. Level 2 presets «Kvartal» / «Parsel», level 3 presets «Seksiya» /
«Blok», or any free text. The name replaces the canonical word everywhere at render time; historic data never
changes. Configured in Reyestr → Tənzimləmələr (prototype also has a quick toggle in Bağlar & Torpaq).

- Frontend: farm settings fields `terminologyL2` / `terminologyL3`, read through `useTerm()` (`level2`, `level3`) in
  `features/farm-scope`. Never hard-code "Kvartal" in copy that refers to the level.
- Known trade-off: word-level replacement can make Azerbaijani suffixes read oddly with custom names (accepted by the
  owner).

Sources: PW `concepts/Terminology Config.md`; REPO `docs/GLOSSARY.md` (rows Kvartal / Parsel, Seksiya / Blok),
`task_plan.md` Phase 4.

## 4. Plantings and seasons

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Əkmə | planting | Record that a sort was planted on given rows (multi-interval, optionally per section) of a kvartal. | Code `planting`; [[Plantings and Seasons]] drawer «+ Əkmə». |
| Sort | variety | Variety (Golden, Fuji, Mədrəsə…). Lives at tree level; a row may hold several sorts counted by trees. Sort catalogue has an active flag. | Code `variety`; Registry → Sortlar. |
| Ting | sapling | Planted tree stock; bought into the warehouse and drawn by a "Yeni əkin". | Code `sapling`; Materials (Ting category). |
| Yeni əkin / Mövcud əkinin qeydi | new planting / record of an existing planting | Two planting modes: new draws saplings from stock (same transaction); retrospective record never touches stock. | Planting drawer mode. |
| Seqment, carve-out | segment, carve-out | A section-scoped planting over a whole-row planting automatically carves the segment out (audited). Same sort twice on one segment is blocked (R-15). | Backend answers 409/422; planting drawer shows the error. |
| İtki | loss | Trees lost (with a reason from Registry → İtki səbəbləri); live count = recorded − losses (R-16). Losses go to the damage journal, not to maya. | Planting panel «İtki / köçür». |
| Yeri doldurulub / replant | gap filled | Replant of lost trees; stamps the loss as filled. | Replant dialog (plantings iteration 2). |
| Mövsüm / Sezon | season | Cost-price period keyed by `(bağ, məhsul)`, not by kvartal. Closed manually by the Sahib; reopen = Sahib + reason + audit, only the last closed season. Distinct from the period lock (money period). | Seasons panel «İdarə et» in [[Plantings and Seasons]]. |
| Sort yığım pəncərəsi | variety harvest window | `MM-DD` from-to per (orchard, sort); signal only (out-of-window harvest is amber), not a season boundary. | Seasons panel «PƏNCƏRƏ» column. |
| Cavan kvartal / məhsuldar il | young kvartal / bearing year | Before its bearing year a kvartal's costs are capital ("cavan bağ qoyuluşu"), not maya (R-07e). | Seasons panel «Bu sezondan məhsuldar». |
| Maya dəyəri (maya) | cost price | Per-kg cost of produce: season costs ÷ harvested kg, per (kvartal, sort) and (orchard, sort), 4 decimals; no blended average; missing data shows «—». Always backend-computed. | Code `costPrice`; seasons panel «MAYA»; Maliyyə → Maya dəyəri (not built). |
| Proqnoz maya | forecast cost price | Accrued season cost ÷ manually entered expected tonnes per kvartal (`userForecast`); facts untouched. | Product only (D-12). |
| Yığım bitdi | harvest done | Per-sort mark inside a season (`sortDone`); seasons close for all sorts of the fruit together. | Seasons panel note. |

Sources: PW `concepts/Season Model.md`, `concepts/Cost Price.md`, `concepts/Land Hierarchy.md`,
`modules/Damage Journal.md`; PW `Backend Handoff.md` §2 R-07…R-16; REPO `docs/GLOSSARY.md`,
`src/shared/i18n/locales/az.json` (plantings keys); BM `3.05-plantings.md` §3.5.1.

## 5. Field work and labour

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Sahə işləri | field work | Two-phase work day: morning plan → evening actual; one record = the operation and its labour. | Code `fieldWork`; route `/field-work`; [[Field Work]]. |
| Sİ-№ | field-work record number | Document number of a journal line, display prefix `Sİ-`, 3 digits (`Sİ-001`, then `Sİ-1000`); never reused. One plan over N kvartals = N lines with consecutive Sİ-№. | Journal table, detail dialog. |
| Səhər plan / axşam fakt | morning plan / evening actual | Plan is filed as «gözləyir» (pending); the actual is added later by «Tamamla» on each line. | Plan drawer «Yeni əməliyyat», complete dialog «İşi tamamla — axşam faktı». |
| Tamamla | complete | Evening action on a pending line: fact quantity, harvest split, materials, wage step. | Journal row action. |
| Gözləyir / Tamamlandı / Ləğv | pending / completed / cancelled | Line statuses. Cancel only on pending lines, with a reason; the line stays in the journal. | Status chips, cancel dialog. |
| Davam et | continue | Remaining work = a new line referencing the source Sİ-№ (R-18). Prototype has the logic but renders no button; frontend keeps it out (owner 2026-10-28). | Not built. |
| Briqadir | foreman | Crew leader; in the product the Operator role. | Role Operator (briqadir). |
| Briqada | crew | Crew lines in a plan: day-worker category × count × gender × rate, or named monthly staff. | Plan drawer crew lines. |
| Günəmuzd | daily wage / day worker | Anonymous day worker paid per day; rate per category and gender (kişi `rate`, qadın `rateF`). | Plan drawer segment «Günəmuzd»; i18n `dayWage`. |
| Günəmuzd kateqoriyası | day-worker category | Registry group of day workers by origin (e.g. "Həmyəlidən gələnlər"), each with its rates and a payment schedule (R-38). | Registry → Günəmuzd kateqoriyaları (not built). |
| Aylıq maaşlı | monthly-salaried staff | Named staff (Registry → İşçilər) paid by month; no daily wage on the line. | Crew line toggle; attendees on complete. |
| Alətli işçi | tool-bringing worker | Worker who brings own tools, separate rate. | Product concept. |
| Sürücü | driver | Staff flagged `isDriver`, paid monthly or per motor-hour (R-39). | Field work 15e (next). |
| İşə görə | piece pay | Pay by output: one rate per task type with unit (rows or trees); «Briqadaya ümumi» or «Hər işçiyə ayrıca». Day workers only; the Operator cannot pick it (Q24). | Plan drawer segment «İşə görə», complete block «İŞƏ GÖRƏ ÖDƏNİŞ». |
| Verildi / Veriləcək | paid / to be paid | Wage step on complete: paid now from the orchard cash (needs persons, R-01) or a payable. Operator's completion is always «veriləcək». | Complete dialog wage step. |
| Məsul şəxs | responsible person | Person responsible for the plan line. | Plan drawer (AN-51). |
| Tapşırıq verən / Ödəyən / Qəbul edən | assigned by / payer / receiver | The two-person money trail (R-26): picked from users + staff, never typed. | Wage step; every money form. |
| Norma altı | below norm | Fact per head < median × (1 − norm %) of the last 10 completed lines of the same task, orchard and unit; needs a reason, status unchanged (R-27). | Journal flag «norma altı», complete dialog reason. |
| Adam-gün | person-day | Unit of labour: output per head per day (R-27 productivity = fact ÷ crew head count); attendance report counts person-days of day workers. | Attendance card "day workers: person-days + earned". |
| Doza kənarı | dose deviation | Actual dose vs catalogue norm beyond `cfgDozaPct` (default ±20 %); amber + reason, never a hard block (R-36). | Complete dialog «DOZA YOXLAMASI», journal flag «doza kənarı». |
| Materialsız tamamla | complete without materials | Completing a task that normally needs materials (`needMat`) without any; needs a reason. | Complete dialog. |
| Tam ölçü | full size | One-tap fill of the fact with the whole kvartal or the target rows («Bütün kvartal · N cərgə»). | Complete dialog (AN-54). |
| Məhsul yığımı | harvest | Task whose fact is the sum of per-sort kg lines (split mandatory, R-09); the only source of sort maya. | Complete dialog harvest split «CƏMİ». |
| Müşahidə / skautinq | observation / scouting | Task whose outcome is a note; feeds the agronomist's observation feed. | Plan drawer observation note; Aqronomluq feed. |
| Fertiqasiya | fertigation | Not its own task type: Suvarma + «suya material qatılıb» switch. | Plan drawer parcel line. |
| Davamiyyət tabeli | attendance sheet | Monthly report layer (R-32): staff by name, day workers by category + gender; no effect on maya. Daily record PENDING → CONFIRMED by the Sahib. | Field work tab «Davamiyyət tabeli» (15a). |
| Motor-saat | motor-hour | Machinery working hour; counter = base hours + Σ hours on completed lines; basis of hourly driver pay and service due. | [[Machinery]] card (TX2), field work 15e. |
| Özügedən / Aqreqat | self-propelled / implement | Machinery kinds: tractor and the implement attached to it. | [[Machinery]] (TX1 .. TX5; fuel only to self-propelled). |

Sources: PW `concepts/Field Work and Brigadier.md`, `modules/Field Work.md`, `Glossary.md` (11.10 additions);
PW `Backend Handoff.md` §2 R-09, R-18, R-26, R-27, R-32, R-36, R-38, R-39; BM `3.00-evrensel-qaydalar.md` §3.0.5;
REPO `docs/design/FIELD_WORK_SPEC.md`, `MORNING_QUESTIONS.md` Q24, `src/shared/i18n/locales/az.json`; vault [[Field Work]].

## 6. Materials and stock

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Anbar | warehouse | Per-orchard stock; everything bought enters the anbar first. | Code `materials`; Materiallar & Anbar (not built). |
| Anbarda / Sahədə işlək / Yararsız | in stock / in use in the field / unusable | The three material states. «Sahədə işlək» now applies to trellis materials and derived standing-tree rows only. | Materials state chips (not built). |
| Partiya | batch | A purchase lot with its own unit price; consumption picks a batch, default oldest (FIFO); price travels into maya (R-08). | Complete dialog material lines (`GET /v1/materials/batches`). |
| Qiymətsiz | unpriced | Batch without a price; consumption from it makes maya «NATAMAM» (incomplete), fixed by «Toplu qiymət» (bulk retro price). | Complete dialog shows «qiymətsiz». |
| Sayım | stock count | Physical count of «anbarda» state; differences need a reason, no money effect (R-12). | Materials (not built). |
| Transfer (TR-№) | inter-warehouse transfer | Partial qty between orchards, FIFO, price travels, creates inter-orchard debt, no cash effect, no void (R-34). | Materials (not built). |
| minQ | minimum quantity | Catalogue minimum; stock below it raises an «Anbar» alert (R-31). | Alerts (not built). |
| İnventar · Gübrə-dərman · Ting · Texnika&Aqreqat | stock view categories | Four display categories of the warehouse (D-13); a classification layer, not a data model change. | Materials (not built). |
| Parsinka (stolba) · Anker · Məftil · Tros · Gripler · Turba · Suvarma şlanqı | trellis post · anchor · wire · cable · wire clips · pipe · drip hose | Trellis / irrigation materials recorded per row or per kvartal (main line). | Land wizard step 4 (trellis). |
| PHI | pre-harvest interval | Days from spraying to allowed harvest, stored on the preparation; R-30. | Field work 15f (next). |
| Sahəyə çıxış (REI) | re-entry interval | Wait before entering the field after spraying, separate for manual and machine work; plus irrigation wait (hours). | Field work 15f (next). |
| Doza norması | dose norm | Catalogue `doza_norma` + unit (ml/100L, q/100L, l/ha, kq/ha). | Dose check (R-36). |
| Tara / bim | crate / large crate | Containers for produce; movements are receipts (TA-№); tara types belong to one orchard; returned tara is amortised into maya. | Product only. |

Sources: PW `concepts/Materials and Stock.md`, `concepts/PHI and Waiting Periods.md`, `concepts/Tara.md`,
`Glossary.md`; PW `Backend Handoff.md` §2 R-08, R-10, R-12, R-31, R-34, R-36; vault [[Field Work]] 15b.

## 7. Money and finance

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Qəpik | qəpik (1/100 AZN) | All money in the API is integer qəpik; formatted as AZN (₼) by `formatMoney`. | Code `...Qepik`, `balance`. |
| Sərmayə | capital expenditure (capex) | One-time investment (trees, posts, wire, irrigation line, planting labour). Never enters maya. Classification of a purchase, not a separate flow (R-06). | Code `capex`; Maliyyə → Sərmayə; complete wage step «capex» toggle. |
| Məsrəf | operating cost (opex) | Recurring yearly spend; feeds maya. | Code `opex`; Maliyyə → Məsrəf. |
| Gəlir / Xərc / Mənfəət | income / expense / profit | Sales income, expenses, profit on paper. | Maliyyə, Dashboard. |
| Alacaq / Verəcək | receivable / payable | Balance sign: > 0 = they owe us. Balances are kept per (party, orchard) and are always derived. | Code `receivable` / `payable`; Registry party balances. |
| Debitor borc | debtor balance | Amount a customer owes. | Kassa & Balanslar. |
| Nisyə | credit sale / purchase on credit | Goods left, cash pending; carries a due date; closes FIFO from the oldest sale (R-03, R-28). | Code `creditSale`; Gəlir, purchases. |
| Beh | down payment | Optional advance on a credit sale or purchase; record is booked in full, the beh is a targeted payment (R-37). | Gəlir / purchase forms. |
| Gəlir | income | Sales `GS-` and other income. | Code `income`; Maliyyə → Gəlir. |
| Ziyan | loss (write-off) | Value lost (stocktake shortage, tree loss, lot close); not in maya. | Code `writeOff` (not `loss` = İtki); Maliyyə → Ziyan. |
| Kassa | cash (cash box) | Cash on hand; one kassa per orchard (kassa = bağ), never chosen by the user (R-02); cannot go negative (R-01). | Code `cash`; Maliyyə → Kassa & Balanslar. |
| Köhnə qeyd (retro) | historic record | Entry of a past fact: enters lists and maya, never touches cash or debt (R-04). | Every money form, payment segment. |
| Ödə / Ödəniş al | pay / receive payment | Targeted payment from a row (`recId`): covers its own record first, then FIFO (R-24). Receipt document ÖD-№. | Finance lists. |
| Köçürmə | transfer | Cash transfer between orchards = "bring / send money" + inter-orchard receivable / payable. | Kassa. |
| Mədaxil / Məxaric | cash in / cash out | Kassa operations (KS-№); every OUT needs a reason. | Kassa. |
| Sahibkar çıxışı | owner withdrawal | Dividend-type cash out. | Kassa & Balanslar. |
| Bağlararası | inter-orchard | Debt between orchards; netted per pair (R-35). | Balances, Dashboard «Verəcək — bağlararası». |
| Əldə olan pul / Olacaq pul | cash now / cash to be | Real cash in all kassas; cash + receivables + nisyə − payables. Dashboard hero cards. | Dashboard (not built). |
| Dövr kilidi | period lock | Per-orchard lock date: every write dated on or before it is refused (423 `LOCKED`, R-52). Only the Sahib sets it (or a delegate may move it forward, R-54). | Any write form (423 handling); Tənzimləmələr. |
| Kassa sayımı | cash count | Count of a kassa; difference needs a reason and equalises the balance; no effect on maya (R-60). | Kassa (not built). |
| Ziyan | damage / loss | Losses never enter maya or profit and never touch cash; separate journal (D-23). | Maliyyə → Ziyan. |
| Saxlama lotu | storage lot | Unsold produce stored (usually third-party cold storage); storage, sorting, tara costs accumulate on the lot (R-40…R-45). | Maliyyə → Saxlama lotları. |
| Göndərmə | shipment | One sale = one shipment; status Açıq / Sonlandırılmış (open / finalised, Sahib only). | Maliyyə → Göndərmələr. |
| Satış növü: Yerli / İxrac | sale kind: local / export | Replaced the old «Kanal» on 06.10; export needs a destination (R-44). | Gəlir form. |
| Zay | reject produce | Unusable / low-grade produce; Task 22 still waits for field answers. | Product backlog. |

Document series (display prefixes; DB stores ASCII codes): `Sİ-` field work · `MA-` material purchase · `GS-` sale ·
`MS-` expense · `SR-` capex · `KS-` cash operation · `ÖD-` payment receipt · `TR-` inter-warehouse transfer · `MW-`
monthly salary · `YN-` fuel movement. Numbers are never reused after a void.

Sources: PW `concepts/Finance Model.md`, `concepts/Cash Position.md`, `concepts/Shipments and Storage Lots.md`,
`concepts/Sales Channels.md`, `modules/Damage Journal.md`, `Glossary.md`; PW `Backend Handoff.md` §2;
BM `3.00-evrensel-qaydalar.md` §3.0.5; BV `CONVENTIONS.md` K-04; REPO `docs/GLOSSARY.md`.

## 8. Registry, agronomy, water, system

| Term (AZ) | Gloss | Meaning | Where it appears |
|---|---|---|---|
| Reyestr | registry | Master data, per orchard: parties, staff, catalogues, users, settings (13 tabs). | Code `registry`; [[Registry]]. |
| Tərəf (Müştəri / Təchizatçı / Torpaq sahibi) | party (customer / supplier / landowner) | One party registry; name unique per orchard across types (owner rule Q9, AN-11). | Code `party` (`CUSTOMER` / `SUPPLIER` / `LANDOWNER`). Registry tabs. |
| Fiziki / Hüquqi şəxs | individual / legal entity | Party legal form. | Code `legalForm: INDIVIDUAL / LEGAL`. |
| VÖEN | tax ID | Azerbaijani taxpayer number. | Code `taxId`. |
| Aktiv | active | Inactive catalogue items and parties stay in history but drop out of every picker (R-25). | Registry active switch. |
| Tənzimləmələr | settings | Per-orchard settings: terminology, defaults (row spacing, start point), norm %, dose %, fuel tolerance, lock date, lease warn days, time zone. | Registry → Tənzimləmələr (not built). |
| Sistem girişi & Rollar | system login & roles | Users, roles, orchard scope, cash permission, lock delegation; Sahib only. | Registry tab (not built). |
| Aqronomluq | agronomy | Agronomist's surface: recommendations, observation feed. | Code `agronomy` (not built). |
| Tövsiyə (AQ-№) | recommendation | Structured agronomist task (target, preparation + dose, method, due date, sorts); linked to a work line by id. | Aqronomluq (not built). |
| Suvarma / Göl / Damla / Su çəni / Kanal | irrigation / reservoir / drip / water tank / canal | Lakes with fill and level records; irrigation water is written by field-work completion, not in the lakes screen. | Code `irrigation` / `lake` (not built). |
| Xəbərdarlıqlar | alerts | Derived signals from all modules (never stored); header bell count. | Code `alerts` (not built). |
| Audit jurnalı | audit log | Append-only trail of every mutation, session events and 403 refusals. | Code `audit` (not built). |
| AKEA | subsidy agency | Agency giving subsidies (requires a post-spacing rule); completed work feeds the agronomic journal used for it. | Product only. |
| tezliklə | coming soon | Disabled prototype control whose backend does not exist yet (owner rule Q17). | [[ComingSoon]]. |

Role names (Sahib, Mühasib, Menecer, Aqronom, Operator, Baxış): see [[Roles and Permissions]].

Sources: PW `Glossary.md`, `modules/Aqronomluq.md`, `concepts/Water Management.md`; REPO `docs/GLOSSARY.md`,
`docs/design/REGISTRY_SPEC.md` §1.1, `MORNING_QUESTIONS.md` Q9, Q17; BV `CONVENTIONS.md` K-20.6.
