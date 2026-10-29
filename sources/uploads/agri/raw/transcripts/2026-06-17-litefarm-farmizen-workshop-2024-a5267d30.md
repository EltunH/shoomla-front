---
title: "LiteFarm — 'Unlocking Farm Management' workshop w/ Farmizen (raw, cleaned)"
type: raw-transcript
product: LiteFarm
source_kind: webinar/workshop recording (cleaned to paragraphs; partial — truncated ~50k)
content_date: 2024-04-19
captured: 2026-06-17
speakers: ["David Costa (LiteFarm Farmer Success Manager, based in Brazil)", "Shamik (Farmizen, host)", "Q&A: many attendees (~30)"]
note: "⚠ PARTIAL — original truncated mid task-completion section. Cleaned from timestamped ASR."
---

# RAW — do not edit (cleaned, partial)

## Intro (Shamik, Farmizen)
Second session David + Shamik have done together (also did it with the first boot-camp cohort). Organic-farming context; certification agencies mentioned (Mr Roberto present). LiteFarm = a farm-management app. Farmizen boot camp stresses **recordkeeping** — being a diligent record keeper is one of the top-3 factors separating a successful organic farmer from one who can't sustain: it shows what's going wrong and lets you act. ~60–70% of the cost structure is **labor**, so unless you log effort per activity you can't tell profit centers from loss-making centers. People use Excel/written journals; LiteFarm gives a simple tool. From the organic-certification angle, LiteFarm generates documents you can export immediately; you can upload receipts/diaries/seed-purchase records and export in a format certifiers can assimilate; integrated with a few certifiers.

## David Costa — LiteFarm
Career more agricultural than programming; based in Brazil, doing a masters in organic agriculture; 3 years at LiteFarm as **Farmer Success Manager** (works directly with farmers).

### History & strategy (slides)
- Started at **University of British Columbia, 2016** (idea by Zabi, working with **Hannah Wittman**). Proof of concept **2019**; **open source 2020**; product lead **Kevin Cussin hired 2020**.
- Tool to assist primarily **small-scale diversified farmers** worldwide with registration + organic-certification support (documentation, tracking) — there weren't tools for farmers in that sphere.
- Goal: LiteFarm into the hands of **10,000 diversified farmers**. Strategy: (1) usability/utility for diversified & sustainable farmers; (2) help farmers generate more income (track all inputs + all sales to know where you make/lose money); (3) provide knowledge & tools to improve practices (in development, not the strongest part yet).
- **Adoption today (Apr 2024): 150+ countries, 4,500 farms, 6,000 users.** India hotspots — largely the Farmizen partnership.
- **100% free for users, always will be — grant-funded.** Recognizes cost is prohibitive on many platforms for small-scale farmers.

### Platform overview (slides)
- **Map**: add up to **15 area types** (fields, greenhouses, barn, house, … 15 elements). Mark grow-areas organic / in-transition / non-organic, editable as you progress through certification. Export/share map as **PDF**; filter by area type (e.g. only crop-production areas, or only greenhouses).
- **Crop catalog**: **375+ pre-loaded crops**; add new crops; indicate by **variety** (crop = tomato, click in → varieties). Can **nominate** a crop to LiteFarm's global catalog when adding; otherwise a user-added crop is visible only to that user (reduces messiness/duplicates). Document: organic or not, seeds genetically modified, treated, supplier, annual/perennial, custom photos.
- **Crop plan**: method + date of seeding, transplanting, harvesting; tasks (apply a product, watering, bed prep, …); default tasks through transplant + customized tasks; notes throughout.
- **Tasks**: per task type a standard set of attributes (date, area, crop or not) plus type-specific details (Pest Control → product applied + to what crops; fieldwork → bed prep where/how).
- **Finances**: document expenses & revenues; personalized expense/revenue types; export a finance report.
- **Documents**: upload + export/download — purchasing invoices, pest-control methods, soil-sample results, any file type; relevant for certification.
- **Certification export**: large export; list of crops (variety, supplier, organic or not); two exports — cultivation products (pest-preventative / fertilizer) and cleaning products; plus list of all farm areas; done in **Excel**.
- **Users**: invite in **4 roles** — farm owner, farm manager, extension officer, worker. See nearby LiteFarm users' **sale prices anonymously**. Generate a **biodiversity report** via integration with **iNaturalist** (citizen-science platform; sightings of plants/animals on your farm are included).

### Live demo
- LiteFarm is **not a downloadable native app** — it's a **web platform designed for Google Chrome**; usable on laptop or phone with Chrome + signal. Account creation ~3–5 min; farm setup ~2–3 min up to 2–3 hours. Learning curve up front, minimal day-to-day use; many farmers plan/register on a Sunday for the week.
- **Map**: up to 15 area types — barn, field, garden, **buffer zone** (standard organic-cert requirement), fences, water courses, **sensors** (linked with **ESCI** — an ESCI sensor pulls data real-time into LiteFarm), **water valve**. Draw: pick area type → drop points → close → redraw/confirm or drag points → name → status (non-organic/organic/transitioning; **transitioning → eligible transition date, set manually, not automatic**) → total **area + perimeter auto-calculated** (editable) → notes → save.
- Area shows active/planned/past crops + tasks. **Notification center** (task assignment notifications). No Google Calendar integration (wanted). 
- **Greenhouse** cert attributes: supplemental lighting? CO2 enrichment? heated? A **green leaf icon** throughout the app marks a typical organic-cert requirement. (Shamik: even playing with LiteFarm for half an hour teaches you the ~20 things you must track for organic cert.)
- **Farm site boundary**: recommended — some biodiversity calculators are linked to the farm-state boundary. You can include a **rented field** as another area on the same farm.
- **Map export**: download or email; comes as a **PNG**. (NB: slides said PDF — discrepancy.) Filter/hide labels. Any drawn area can be **retired** (drew by mistake / not using this year) or moved.
- **Crops**: catalog of crops; add new (e.g. beet) — common name, varietals/cultivar, custom images, supplier (required for organic cert), annual/perennial; "is the seed/crop certified organic" → if no, extra questions; if yes, "have the seeds been treated"; save. Add a new variety to tomatoes similarly. **Colored indicators** on a crop = crop-plan status: active / planned / past / needs-a-plan. Filter crop catalog by plan status or supplier.
- **Crop plan flow = question→answer, each answer generates more questions**: planted or already in-ground? → if planting: how (from seed / bringing seedling-planting-stock from off-farm) → approximate age of seedling; if in-ground: approximate age of crop; can mark **wild crop**. Will it be transplanted? Seeding date → **days seed→germination (e.g. 7), days→transplant (e.g. 63–68), days→initial harvest (e.g. 124)** → calendar shows seeding/germination/transplant/initial-harvest dates. Where starting (e.g. greenhouse). Planting method (container → number of containers, plants per container, seeding trays). Many **optional inputs** (planting depth, potting soil, container type, est. seed required) so a farm manager can capture detail for the assignee instead of back-and-forth. Where transplant to (field 1) → method (rows → same length? yes: number of rows + length; no: total length). **Estimated annual harvest** pre-filled from behind-the-scenes crop specs (derived from scholarly articles using crop, rows, plant spacing, row length) — editable. Name the plan; assign someone.
- **Repeat crop plans** (succession planting): mark plan as repeat → set start, **frequency** (weekly / monthly / every 14 days), end **after N repetitions or on a specific date**. Avoids creating a plan per planting (e.g. CSA lettuce).
- Crop plan → generated tasks (planting, transplant, harvest) with dates; edit task dates; **delete** the plan, or **abandon** it (reason + optional rating).
- **Tasks**: harvest, planting, cleaning, pest control, soil amendment, fieldwork, irrigation, transplant; create **custom** task type (e.g. delivery). Standard inputs date + area; type-specific details.
  - **Irrigation**: date, area, crop, type (drip), measure by **volume or depth**, estimated water usage; **water-usage calculator** (flow rate × duration, e.g. 5 L/min × 45 min); assign.
  - **Pest control**: date, method (foliar spray), product (neem oil), supplier, quantity (e.g. 5 g).
  - **Soil amendment**: nutrient availability, product (compost), supplier, quantity (e.g. 50 kg). Adding a task **within a crop plan** pre-selects crop/area.
- **Product tracker (not inventory)**: products documented in tasks are saved & reusable, and exported for certification within a chosen **date range** (completed tasks in range are included). A true **product inventory** (purchased quantity + low-stock notification, e.g. alert at <15%) is **planned, not yet built**.
- **Task completion flow**: mark complete → "did you make any changes to this task?" → completion date (original due date / today / another date; **cannot be future**; can backdate) → duration (e.g. 1h45m) → "did you enjoy this task?" rating or "prefer not to say" → optional completion notes. **Hourly salary per individual** → **labor cost auto-calculated** (duration × hourly wage; flows into Finance).
- **Limitations stated**: maps use **Google Maps / Google Images**; want **drone-image import** (not built); want **real-time communication** (only in-app notifications + email invites now; thinking WhatsApp); **cannot edit an area's shape after saving** — can edit details but must **retire + redraw** to change shape.

(⚠ transcript truncated mid task-completion / finance section.)
