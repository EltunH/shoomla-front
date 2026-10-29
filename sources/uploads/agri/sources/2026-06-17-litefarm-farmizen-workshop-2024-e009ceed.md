---
title: "LiteFarm — Farmizen workshop demo (Apr 2024)"
type: source
product: LiteFarm
source_kind: workshop recording (partial)
date: 2026-06-17
content_date: "2024-04-19"
raw: "[[raw/transcripts/2026-06-17-litefarm-farmizen-workshop-2024]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, demo, crop-plan, tasks, irrigation, finance, certification, integrations, limitations, reference]
quality: rich (partial — truncated)
---

# LiteFarm — Farmizen workshop demo (Apr 2024)

> **LiteFarm** (≠ SoftFarm). Comprehensive live demo by David Costa (Farmer Success Manager). ⚠ Truncated mid task-completion.
> Raw: [[raw/transcripts/2026-06-17-litefarm-farmizen-workshop-2024]] · Entity: [[entities/orgs/litefarm]]

## Org facts (new / updated)

- **History**: UBC 2016 (idea Zabi + Hannah Wittman) → PoC 2019 → **open source 2020** → product lead Kevin Cussin 2020.
- **Adoption (Apr 2024): 150+ countries, 4,500 farms, 6,000 users** — vs Dec 2021 (75 countries / 1200 / 1500) per [[sources/2026-06-17-litefarm-openteam-presentation-2021]]. India is a hotspot (Farmizen partnership).
- **100% free forever, grant-funded** — deliberate, since cost is prohibitive for small-scale farmers.
- **Web-only, designed for Google Chrome — NOT a native mobile app**; works on phone via Chrome + signal. Account ~3–5 min; farm setup minutes→hours; front-loaded learning curve, minimal daily use.

## Integrations (new — confirms/extends)

- **iNaturalist** — biodiversity report integration (citizen-science sightings on your farm). ✅ **Confirms** the garbled app name in [[sources/2026-06-17-litefarm-farm-boundary]]; some biodiversity calculators are tied to the **farm site boundary**.
- **ESCI sensors** — an ESCI sensor pulls data **real-time** into LiteFarm.
- **Maps = Google Maps / Google Images**.
- Integrated with a few **organic certifiers** (export in their format).

## Map / locations (new detail)

- **Up to 15 area types**: field, greenhouse, barn, house, **buffer zone** (organic-cert requirement), fence, water course, **sensor**, **water valve**, garden, …
- Status organic / non-organic / **transitioning → eligible transition date (manual, not automatic)**.
- **Area + perimeter auto-calculated** (editable).
- **Greenhouse cert attributes**: supplemental lighting, CO2 enrichment, heated.
- **Green-leaf icon** = marks an organic-certification-relevant field throughout the app.
- Export map: **PNG** in demo (slides said PDF — ⚠ discrepancy); filter/hide by area type.
- ⚠ **Limitation**: cannot edit an area's **shape** after saving — edit details only; to reshape, **retire + redraw**. (Retire = soft-delete, per [[sources/2026-06-17-litefarm-retire-location]].)
- Rented field can be added as another area on the same farm.

## Crops (new detail)

- 375+ catalog crops; user-added crop is **private** unless **nominated** to the global catalog (anti-duplicate/messiness) — the productized side of the curation/audit idea in [[sources/2026-06-17-litefarm-openteam-presentation-2021]].
- Crop attributes: organic?, **genetically modified seed?**, treated?, supplier (req. for cert), annual/perennial, custom photos.
- Crop tile **color indicator** = plan status: active / planned / past / **needs-a-plan**.
- Filter catalog (filter icon → Apply / Clear all filters) by: **status** (multi-select: abandoned / active / complete / needs-plan), **location** (multi-select; only shown if the farm has multiple locations), and **supplier** (multi-select from suppliers you've added). *(Filter dimensions per "Filtering crops in the crop catalog" tutorial, 2026-06-17.)*

## Crop plan (new detail)

- **Q→A flow; each answer spawns more questions** (confirms [[sources/2026-06-17-litefarm-create-management-plan]]).
- Behind-the-scenes **crop specs** pre-fill: days seed→germination, →transplant, →initial harvest, and **estimated annual harvest** (derived from scholarly articles via crop + rows + spacing + row length) — all editable.
- Planting method detail: rows (same length → #rows + row length; different → total length), beds, **container** (# containers, plants/container, seeding trays). Many **optional inputs** (depth, potting soil, est. seed) so a manager captures detail for the assignee.
- **Repeat crop plans (succession)**: open the plan → **three-dot menu → "Repeat crop plan"**. Name **must be unique** (no duplicates). **Start date can be past or future** (unlike a plan's planting date, which must be future). Frequency weekly / monthly / every-14-days. End condition: after **N repetitions (max 20)** OR a fixed **end date**. Confirmation screen → save. *(Validation specifics from "Repeating crop plan" tutorial, 2026-06-17.)*
- Plan can be **deleted** OR **abandoned** (reason + optional rating). Editable task dates.

## Tasks (new detail)

- **Tasks page** ("Navigating the tasks page" tutorial, 2026-06-17): tasks categorized by **status — late / planned / completed / abandoned**. **Sort** by date or assignee. **Filter** by status, type, location, assignee, crop, or date range (active filters shown). Edit from the task review page: update date, reassign, assign unassigned tasks. **+** icon to create a task.
- Types: harvest, planting, transplant, cleaning, **pest control**, **soil amendment**, **fieldwork**, **irrigation** + **custom** (e.g. delivery). Standard inputs date + area; type-specific details.
  - **Custom task types** are managed in a dedicated registry: Tasks → **+** → task-type page → **"Manage your custom tasks"** → **Add custom task** → name (e.g. "feeding task") → Save. Reusable in future task creation. *(per "Creating a custom task type" tutorial, 2026-06-17.)*
  - **Irrigation**: type (drip), measure by **volume or depth**, est. usage + **water-usage calculator** (flow rate × duration).
  - **Pest control**: method (foliar spray), product (neem oil), supplier, quantity.
  - **Soil amendment**: nutrient availability, product (compost), supplier, quantity.
- Add task **within a crop plan** (crops → crop → variety → plan → "Add a task") → **location pre-populated** from the plan (changeable) and the **correct crop plan auto-selected**; if **other crop plans share that area**, they also appear for selection. Task options include **instructions for the assignee**, **hourly wage**, and assignee. Past-date task → **"late" label**. *(per "Adding a task to a crop plan" tutorial, 2026-06-17.)*
- **Completion flow**: "made changes?" → completion date (today / due date / other; **never future**, backdate ok) → **duration** → "enjoy this task?" rating or "prefer not to say" → notes.
- **Completion authorization** ("Completing a task" tutorial, 2026-06-17): a task can be opened from several places (an area's tasks page on the map, the crop plan, or the general Tasks page). ⚠ **Only the assigned user can complete a task** — tasks assigned to others or **unassigned cannot be completed by you**. **Exception**: a task assigned by a **farmworker-role** user **can be completed by any user of a different role** on their behalf. At completion you can edit task fields (except assignee / intended completion date) only by answering **"yes"** to the changes prompt. Mark complete → **labor expense auto-updates from the assignee's hourly wage**.
- **Abandoning a task** ("Abandoning a task" tutorial, 2026-06-17): task details → bottom → **Abandon task** → abandonment **date** → **reason** (crop failure / labor issues / market problems / other) → **time spent before abandoning** (if any) → **how much of the task was completed** (or "no work was completed") → optional **rating** / "prefer not to say" → **Abandon** again. Marked abandoned + recorded. *(Task-level abandon, distinct from plan-level abandon in [[sources/2026-06-17-litefarm-management-plan-overview]].)*
- **Labor cost auto-calc**: individual **hourly salary × task duration** → Finance. Ties [[sources/2026-06-17-litefarm-invite-user]] (hourly wage) to cost tracking.
- **Labor expenses page** ("Managing labour expenses" tutorial, 2026-06-17): Finances → **Labor expenses**, with two views — **Employees** (total labor cost per worker) and **Tasks** (labor cost per completed task). A labor expense appears only after a task is **completed AND assigned to an assignee who has an hourly wage set** (no wage → set it in People → worker profile). ⚠ **Wage edits are NOT retroactive**: changing a worker's wage does **not recalculate already-completed tasks** (the wage is effectively **snapshotted at completion**); the new wage applies only to future tasks.
- **Editing transactions** ("Editing expenses and revenues" tutorial, 2026-06-17): Transaction list → select entry → **View and edit** → Edit. Editable — **revenue**: customer name, notes, revenue type, amount; **expense**: expense type, amount, notes, date. ⚠ **Labor expenses are NOT editable** — clicking one opens the labor page (view-only), because they're **derived** from completed tasks (not manually-entered transactions).

## Finance / documents / certification (new detail)

- **Finance**: expenses + revenues (+ personalized types); export finance report. Finances → **Transaction list** overview ("Overview of the finances page" tutorial, 2026-06-17): **financial summary** = total revenue, total expenses, overall **profit & loss**; key indicators **labor costs + estimated harvest revenue**; **Add revenue / Add expense**; filter by **date range** (presets: last 14 days, current month, or custom) + search + expense/revenue **type**; **generate & export a financial report** (summary over time). **Add expense** flow ("Adding an expense" tutorial, 2026-06-17): Add transaction → Add expense → pick one or **multiple expense types** from a predefined list (searchable; custom types possible) → per item enter **date, name, value** → **"Add another item"** for more line items (same/different date) → Save. (i.e. a transaction is **multi-line-item**.) **Add revenue / sale** flow ("Adding a sale" tutorial, 2026-06-17): Add transaction → Add revenue → revenue type (**only default = "crop sale"**; custom types possible) → **customer** (an individual, an organization, or an **event** e.g. a farmers market) + sale date + notes → **per-crop line items**: choose crops sold, **quantity** + **total value** each → Save. **Financial report export** ("Exporting a financial report" tutorial, 2026-06-17): Finances → Transaction list → **Report** → date range (preset or custom) → choose **expense types** (All/specific) + **revenue types** (All/specific) → **Export** → **Excel** file (transaction list: category, date, amount; only selected types). Explicitly meant to be **copied into whatever accounting platform you prefer**. **Custom expense types** ("Creating a custom expense type" tutorial, 2026-06-17): Add expense → **"Manage your custom expenses"** → Add custom expense type → **unique name** (+ optional description) → Save. Editable (name/description). **Retire** a type → no longer selectable for new transactions, but **past transactions keep it, labeled "retired"** (soft-deactivate). ⚠ Once a transaction's retired type is changed to another and saved, you **cannot revert it back** to the retired type. **Custom revenue types** work the same (Manage your custom revenues; name + optional description; edit/retire identical) — with one extra field: **"crop-generated or not"**, which is **immutable after creation** (drives whether the revenue feeds crop-by-crop profitability; default "crop sale" is crop-generated).
- **Estimated revenues (forecast)** ("Setting estimated revenues" tutorial, 2026-06-17): Finances → **Estimated revenues** → pick a date range (custom; must cover the crop plans' dates) → system lists crops in range → per crop, enter **estimated annual harvest** + **estimated price per unit** → LiteFarm auto-computes **estimated annual revenue** → Update. This is **forecast** revenue (feeds the "estimated harvest revenue" indicator on the finances overview), distinct from actual **crop-sale** transactions.
- **Documents**: upload/download files (invoices, pest-control methods, soil-sample results) for cert. Page supports upload + filter + search. Upload flow ("Uploading and managing documents" tutorial, 2026-06-17): Add new document → pick file (**unsupported file type → error**, so there IS a supported-type list) → preview → **name** (required) + optional **document type** (dropdown) + optional **valid-until / expiry date** → optionally **add multiple pages** (remove a page via bin icon) → Save.
- **Managing documents** ("Managing uploaded documents" tutorial, 2026-06-17): ⚠ an uploaded document **CANNOT be deleted**, but it can be **archived, edited, or downloaded**. **Archive** → confirmation → moves to an **Archived section**; click again to **unarchive**. **Edit** allows: replace the uploaded **file**, **add pages**, **delete & replace a page**, change the **name**, modify the **expiry date** → Update. ⇒ the **no-delete rule is at the document-record level**; the file content + metadata are still editable (and archive = soft-hide).
- **Certification page** ("Reviewing the certification page" tutorial, 2026-06-17): Certifications tab → shows the current certification request (e.g. "third-party organic from Breathing Soil Organic certifier"). **Change certification preferences** flow: "Are you interested in certifications?" → **No** = back to page, **no document export**, but can still pick a certifier; **Yes** → choose a **certification type** then certifier. **Certification type enum**: **PGS (Participatory Guarantee System)** / **Third-party organic certification** / **Other**. PGS or third-party → list of **certifiers filtered by farm location** (e.g. Canada → Canadian certifiers). Not listed → **"Request a certifier"** → enter org name → continue. Then view/change certifier or export docs.
- **Certification export** over a **date range**: crop list (variety, supplier, organic?), **cultivation products** (pest-preventative/fertilizer) export, **cleaning products** export, **farm-areas** list — all in **Excel**. (4-Excel-sheet structure detailed in [[sources/2026-06-17-litefarm-tutorial-overview]].)
- **Export process** ("Exporting your certification documents" tutorial, 2026-06-17): requires a **selected certifier** first. Export → pick **reporting period** (start + end date) → **format**: if the certifier is **registered with LiteFarm** → a **tailored** export screen; if **custom / not pre-registered** → a **general** format (confirms OpenTEAM's "partnered certifiers get exact format, others get generic", [[sources/2026-06-17-litefarm-openteam-presentation-2021]]). Delivery: docs are **emailed** to the account address (must be logged into the requesting account) as a **ZIP folder** → extract to edit/save.
- **Export folder contents** ("Reviewing the certification export documents" tutorial, 2026-06-17): folder = **standardized LiteFarm documents + the user-uploaded documents**. The standard set is **5 key documents** (based on the **Canadian organic certification** process but generally applicable), using record codes:
  1. **Certification Export Overview** — explains the records + how data was compiled from task/crop-management flows.
  2. **Record A — Organic Status Allocations** — all farm locations + organic status during the period (site ID, name, area, organic status).
  3. **Record D — Seed & Planting Stock** — all seeds/planting stock used (supplier, organic-cert status, treatment info).
  4. **Record I — Crop Production Aids** — all soil amendments + pest control completed (product name, brand, quantity, date, location).
  5. **Cleaners** (record-coded) — cleaning + pest-control substances used in **non-organic areas** (product, source, locations applied).
  - Plus an **"Understanding your certification export"** explainer doc. (NB: the simpler "4 Excel sheets" view in [[sources/2026-06-17-litefarm-tutorial-overview]] is the same data minus the overview/explainer.)
- **Product tracker (not inventory)**: products from tasks are saved/reusable + exported within the date range. A real **inventory** (purchased qty + low-stock alert, e.g. <15%) is **planned, not built**.

## Stated limitations / roadmap

- No edit of area shape (retire+redraw); no Google Calendar integration; no real-time chat (only notifications + email invite; considering WhatsApp); no drone-image import yet; no product inventory yet.

## agri takeaways

- **100% free, grant-funded, web-only Chrome** positions LiteFarm very differently from agri (a real-client commercial-ish build) and SoftFarm — confirms it's a **data-model/UX reference**, not a market competitor ([[entities/orgs/softfarm]], [[syntheses/project-overview]]).
- **Q→A crop-plan wizard + pre-filled crop specs (editable) + manager-captures-detail-for-assignee** is the strongest reusable pattern for agri's season/operation setup ([[concepts/crop-season]], [[concepts/operation-log]]).
- **Repeat/succession plans** (frequency + end condition) — concrete recurrence model agri could adopt for repeated operations.
- **Task = unit of labor with duration + hourly wage → auto labor cost** directly informs agri operational finance + HR ([[concepts/accounting-vs-operational-finance]], [[concepts/financial-ratios]]); labor is ~60–70% of cost per Shamik.
- **Certification/document export over a date range** (crops, inputs, cleaning products, areas → Excel) — a clear blueprint if agri targets organic/AZ certification (currently out of scope; [[syntheses/open-questions]]). Concrete output = **5 record-coded documents (A/D/I + cleaners + overview)** modeled on the **Canadian organic** scheme; if agri ever does organic cert it should map to the **local AZ/EU certifier record schema** rather than copy Canada's.
- **Reshape-requires-retire+redraw** and **product-inventory-not-built** are explicit gaps — agri can do better (editable geometry; real inventory tie to [[concepts/stock-and-intake]]).
- **15 typed area types incl. buffer zone / sensor / water valve** extends agri's [[concepts/land-hierarchy]] toward non-crop infrastructure + IoT.
- **iNaturalist + ESCI** show the boundary-as-integration-enabler pattern from [[sources/2026-06-17-litefarm-farm-boundary]] in practice.
- **Wage snapshot at completion** (editing a worker's wage doesn't recalc completed tasks) is the right historical-accuracy rule for agri — a completed operation's labor cost is **frozen** at its as-done wage, not live-linked to the worker's current wage ([[concepts/financial-record-model]], [[concepts/operation-log]]). Same immutability spirit as financial records.
- **Manual vs derived transactions**: hand-entered expenses/revenues are **editable**, but **labor expenses are read-only/derived** (computed from completed tasks). agri should likewise separate hand-entered finance records from system-derived ones (labor, COGS) and forbid editing the derived ones ([[concepts/financial-record-model]]).
- **Task-completion authorization rule** (assignee-only, with a farmworker→other-role delegation exception) is a precise RBAC rule for agri's task/operation + HR design ([[sources/2026-06-17-litefarm-invite-user]], [[concepts/operation-log]]) — workers' tasks can be closed out by a manager on their behalf.
- **Finance entry model**: multi-line-item transactions; expense = typed line items (date/name/value); revenue = **crop sale** with a **customer** (individual / org / event) + per-crop quantity & value. Lighter than agri's double-entry debate ([[concepts/accounting-vs-operational-finance]]); customer-on-sale ties to [[concepts/customer-balance]], and per-crop sale lines feed crop-by-crop profitability. Note the **estimated (forecast) vs actual revenue** split — estimated annual harvest × price-per-unit drives a forecast indicator separate from booked sales; agri could mirror this planned-vs-actual distinction for crop-season revenue ([[concepts/crop-season]], [[concepts/financial-ratios]]). The **finance report exports to Excel to be copied into "whatever accounting platform you prefer"** — explicit confirmation LiteFarm is **operational/cost finance, NOT a system of record for accounting**; it expects an external accounting bridge. Directly informs agri's open question on accounting scope ([[syntheses/open-questions]]).
- **Document model**: record is **no-delete** but **editable** (file/pages/name/expiry) + **archivable** (soft-hide/unarchive) + **expiry/type** — a clean compliance-document model for agri matching its no-delete/audit stance ([[concepts/financial-record-model]]); archive (not delete) + expiry tracking is exactly the pattern for cert/contract docs.
