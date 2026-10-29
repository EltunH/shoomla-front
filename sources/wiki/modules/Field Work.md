---
type: module
updated: 2026-07-15
tags: [module, labor, operations]
---
# Field Work (Sahə işləri)

> **MODEL CHANGE — 2026-07-07 (A3/A4, owner decision):** the morning plan is **quantity-less** and the
> **morning material-take cycle is gone**. Quantity (fakt) and material consumption are recorded ONLY at
> **Tamamla**, straight from anbar. Control moved from plan-vs-fakt diff to a **derived norm (rolling
> MEDIAN)**. Old records keep their plan/fakt/fərq numbers (paper-ledger honesty); legacy pending
> records close under the old rules. → [[Decisions]] 2026-07-07, [[Backend Handoff]] R-10/R-11/R-27.

> **2026-07-14 — Journal in Məsrəf table format; Fərq retired:** the journal is a real fixed-layout table
> now (top scrollbar via scaleY(-1), ellipsis+tooltip) with a **sticky right «Əməliyyat» column** of fixed
> slots (Tamamla 96 / göz 26 / X 26 — columns never shift row-to-row) and **Status as its own centered
> column** — pending rows show a «gözləyir» badge (+ norma-altı chip); the work-type column header is
> «İş». The **Fərq column and the detail modal's «Fərq (fakt − plan)» row were REMOVED** (owner: «fərq
> teması yoxdur daha» — quantity-less plans made it always «—»); legacy `diff` data stays on old records,
> shown nowhere. Each kvartal line in the drawer also shows the quarter's **başlanğıc nöqtəsi hint**
> («cərgə 1 oradan sayılır») → [[Orchards and Land]].
> **Yarımçıq decision (same day):** owner considered dropping the status; research (FarmQA in-progress→
> continue model, Agrio coverage-as-data) recommended binary statuses, but the **owner kept «Baxıldı /
> Yarımçıq» for scouting (müşahidə) closes** — so the journal's status filter keeps «Yarımçıq» too
> (it was briefly removed, then restored). → [[Decisions]] 2026-07-14.

Merged operations + labour module (one entry = the operation; see [[Decisions]], [[Field Work and Brigadier]]).
The three worker-type info cards were removed (Plan B B3) — the journal sits at the top of the page.

## New entry — "Yeni iş qeydi" (morning plan, quantity-less)
A side-drawer form: **Bağ · Tarix**, a shared **crew**, one or more **kvartal lines**, optional **texnika**.
- **Kvartal line targeting (2026-07-15, owner ask):** each kvartal line carries an optional **sort**
  (select from sorts present in that kvartal; empty = all) and an optional **cərgə intervals** text
  («1-10»; empty = whole kvartal). Validation mirrors the Operating-Cost target rules: interval format +
  within the kvartal's row count; a sort absent from the given rows BLOCKS save (`rowsOfSort`). Changing
  the kvartal resets the sort. Saved on the record as `sort`/`rows`; the journal shows a purple
  «cərgə 1–10 · Golden» sub-line, the detail header appends «· cərgə 1–10 · yalnız Golden», and
  «Davam et» prefills both. **Cost effect:** the auto wage expense carries the target
  (`lines[{kvId, amount, sort, rows}]`) — so «only Golden pruning» wages hit Golden's maya directly
  instead of the quarter pool. **Dose effect:** /ha dose checks use the selected rows' real area.
- **Crew lines** — each = worker **category + count + daily rate** (category is a select from Registry →
  *İşçi kateqoriyaları*); optional per-line **[Kişi|Qadın]** segment. **Gender→rate is AUTO (2026-07-09
  decision change — replaces A1's «no auto effect»):** a günəmuzd category carries a **kişi price (`rate`)
  and an optional qadın price (`rateF`)** in the catalog (user records only — base seeds untouched, B7;
  Registry label shows both); picking a gender snaps the line's rate to that gender's catalog price,
  manual override afterwards still stands. The chosen gender is stored on the record (`workers[].gender`,
  F-5 fix 2026-07-10 — older records have no gender and report as «cins seçilməyib»). «Aylıq maaşlı»
  toggle excludes a line from günəmuzd totals. Live **günəmuzd haqqı** = Σ count × rate. "+ əlavə et"
  buttons sit UNDER the last line (A1).
- **Kvartal lines** — each carries its **own kvartal + əməliyyat (task) + plan text** (a description of
  what will be done — NO quantity, NO materials, no «bütün kvartal» auto-plan). The task's **unit is a
  property of the task type** (read-only; catalog-driven) and is used later for the fakt input.
- **Texnika** (A7) — optional machine select (own orchard's machines); motor-hours are written at Tamamla.
- Saving files the **morning plan only** — journal row **"gözləyir"**, sequential **sənəd № (Sİ-001…)**;
  the warehouse is NOT touched. Harvest date rule (R-17) still blocks a «Məhsul yığımı» dated before the
  quarter's earliest planting.
- **Observational tasks** (Scouting-type, unit = null): no quantity ever; they close with a mandatory
  **result note** + **Baxıldı / Yarımçıq** choice.

## Evening confirm ("Tamamla") — everything lands here
- **Faktiki kəmiyyət** in the task's unit (harvest: fakt = Σ of the mandatory **sort breakdown** lines —
  the sole source of per-sort maya → [[Cost Price]]).
- **Material sərfi — birbaşa anbardan (A3):** for material-requiring tasks a consumption line is
  **auto-seeded** (batch select shows price, default = oldest batch, FIFO); sərf ≤ anbar qalığı
  (summed per batch); consumption deducts stock at save and prices into maya from ITS batch (R-08).
  **Material gate:** if consumption is empty (row left blank or deleted), an amber gate demands either
  materials or «Materialsız tamamla» + reason ≥3 chars (reason lands in the note as «[materialsız: …]»).
- **Norma nəzarəti (A4, R-27):** norm = MEDIAN of the last 10 completed records (same task + bağ + unit);
  passive under 5 records. Fakt/adam-gün < median × 0.8 → amber «norma altı» + mandatory reason;
  status does NOT change; the record stores `normaAlti {reason, val, avg, unit}` — journal chip +
  «Norma altı» status filter + detail block.
- **Motor-saat** (A7): if a machine is attached, hours are entered here; the machine's counter =
  baseHours + Σ completed work hours.
- **İştirak edən aylıq işçilər (attendance, 2026-07-09):** chip row listing the farm's active monthly
  staff — tapping marks who actually showed up; saved to the record as `attendees:[names]` (both
  measured and observational closes). This evening fact is the SOLE source of the monthly-staff
  attendance sheet; günəmuzd lines stay nameless (owner decision — category+gender+count suffices).
- **Haqq**: [Verildi → kassadan çıxır (overdraft blok, R-01) | Veriləcək → İşçi borcu] +
  «bağ salınma işidir → Sərmayə» (capitalization). **İki şəxs (R-26 v4):** «Tapşırıq verən» is mandatory
  whenever the wage obligation is created; «Ödəyən» only when cash actually leaves («verildi»).
  Operator never sees the wage step — auto «veriləcək» (R-21).
- **Status:** new records always close **«tamamlandı»** (avto-«yarımçıq» exists only on legacy records
  with a stored plan qty). Completion writes its own audit row (fakt + sərf + texnika + norma + haqq).

## Dose check (H2 doza modeli — 2026-07-15, R-36)
If a consumed material carries **doza_norma + doza_vahid** in its Registry entry (optional catalog
fields, like `phi`), Tamamla shows a **«DOZA YOXLAMASI»** box (limit ±`cfgDozaPct`%, default 20 —
configurable in Registry → Tənzimləmələr):
- optional **işçi məhlul** (total water, L) + **çən sayı** inputs — stored on the record as `solL`/`tankN`;
- **ml·q/100L** norms are checked ONLY when işçi məhlul is entered — fakt qatılıq = sərf ÷ su × 100
  (area-free; aqronom question form, proposal A: no water → no conversion);
- **l·kq/ha** norms are checked against the kvartal area (`kvAreaOf`), stating openly that the whole
  kvartal is assumed;
- deviation beyond the limit → amber row + **mandatory reason** (≥3 chars) — the record is NEVER
  blocked (owner decision 2026-07-10). Saved as `dozaKen{reason, limit, items[{name, act, norm, u, pct}]}`;
  the journal shows an amber **«doza kənarı»** chip beside the status (+ a «Doza kənarı» status-filter
  option), the detail modal a summary row, and the Xəbərdarlıqlar tab lists each flagged record.
Materials without dose fields are untouched — the box simply does not appear.

## Multi-quarter split
A crew across N quarters → N journal rows; **günəmuzd haqqı splits kopek-exact** (R-05:
first N−1 = round2(total/N), last takes the remainder — 125 ₼ ÷ 2 = 62.50 + 62.50). **No material
split** (A3): each journal row writes its own consumption in its own Tamamla (R-11).

## Field-work journal
Columns: **Tarix (+ sənəd №) · İş · Kvartal (bold) · Briqada/işçi · Səhər (plan) · Axşam (fakt) ·
Status (centered badge) · Əməliyyat (sticky right: Tamamla/göz/X fixed slots)**. Wage share shown
big/green with per-worker breakdown small. Fərq column REMOVED 2026-07-14 (legacy diff values remain
in data only).
- **Filters:** date range (default = last month; reversed range → red «Aralıq tərsdir» chip), kvartal,
  status (incl. **«Norma altı»**); count badge; Təmizlə.
- **Row click → details modal**; every row also carries an explicit **göz (view) icon** (B10). Detail
  shows crew (incl. gender suffix), texnika + motor-saat, material consumption list, norma-altı block,
  wage parties (verən/ödəyən), and for pending rows a **Tamamla** button; pending rows can be cancelled
  with a reason (record stays as 'ləğv').

## Attendance sheet (Davamiyyət tabeli — 2026-07-09, owner-approved design)
The page header carries a **«Jurnal | Davamiyyət tabeli»** segment + **month picker**. Source: completed/
yarımçıq records of the active farm (farmMatch) in the chosen month. Three cards — a REPORT layer only
(payment stays lump-sum per record; R-24 chain untouched):
1. **Aylıq maaşlı işçilər — adbaad iştirak:** each monthly worker with their attendance-day count for the
   month (from `attendees`) **plus the count of attended records — «1 gün · 3 iş» (2026-07-10, owner ask:
   same-day 50 jobs vs 5 jobs must differ at a glance)**; row click → modal listing the records they attended (each row jumps to the
   record's detail). Body-lock is tied to the modal.
2. **Günəmuzd — kateqoriya-cins üzrə:** adam-gün + earned ₼ per (category × gender); records without a
   stored gender group under «cins seçilməyib» (all pre-F-5 records land here — paper-ledger honesty).
3. **Günlük tabel:** day-by-day rows — attending monthly staff (names) + günəmuzd totals.

## Continuation ("Davam et")
Records are immutable (R-18). Every completed/yarımçıq record's detail offers **«Davam et»** — prefills a
NEW morning entry: kvartal + task + crew + texnika, plan text referencing the source sənəd №
(legacy records also mention the remaining qty as text). Wages stay per-day.
