# Web findings: season / crop-year modelling (gap fill)

Date of research: 2026-09-22. Scope: only the 8 gap sources named in the brief. Question keys [Q1]-[Q10] as in the brief.

Method note (read first):
- PDFs (Farm Works manual, FarmENGAGE guides, Cornell, Penn State, IAS 2, IAS 41, KPMG, Agrivi brochure) were downloaded and text-extracted with pdftotext. Quotes from them are **verbatim**.
- HTML pages fetched with WebFetch are summarised by a helper model; quotes from those are "as returned" and may be lightly paraphrased. Marketplace pages were read with a real browser (Playwright), so their text is verbatim.
- Search-engine snippets are **not** used as findings. Where a snippet was the only trace, it is labelled "snippet only, unverified".

---

## Gap 1 — FarmERP (farmerp.com)

- Finding [Q1]: The Grow10X product page lists finance features "Plot-wise P&L", "COGS tracking", "WIP/CWIP/BWIP monitoring", "Budget control + Plan vs Actuals", and field features "Harvest Tracking, Tree-Wise Data". The unit named for P&L is the **plot**. (source: https://www.farmerp.com/farm-management-software ; same list on https://www.farmerp.com/digital-transformation-in-agriculture/grow-10x/)
- Finding [Q1]: Blog copy: the system gives "complete visibility across plots, crops, and seasons" and helps "plan, monitor, and analyse crop activities across fields and seasons". (source: https://www.farmerp.com/blog/crop-management-system-vs-manual-crop-tracking/)
- Finding [Q1]: "Planning multiple crop cycles across regions and seasons". The page never defines a season. (source: https://www.farmerp.com/blog/crop-planning-yield-prediction-technology/)
- Finding [Q5]: "Track costs by crop, plot, or activity"; "Inputs such as labour, fertilisers, equipment usage, and utilities must be allocated accurately to crops or operations". No allocation basis is given. (source: https://www.farmerp.com/blog/farm-accounting-software-reporting-and-financial-management/)
- Finding [Q7]: Budget vs actual reports are named as a feature; nothing on comparing seasons. (source: https://www.farmerp.com/blog/8-reasons-why-farm-accounting-software-is-a-must-have-for-agribusinesses/)
- Finding [Q8]: "WIP/CWIP/BWIP monitoring" is listed, but no FarmERP page I opened spells out the acronyms. (source: https://www.farmerp.com/farm-management-software)
- Finding [Q10]: "Lot-level traceability from arrival to dispatch" and "F-QR codes for finished goods" (source: https://www.farmerp.com/farm-management-software). A post-production blog describes "generating specific batch codes" and consumer QR codes that trace product "back to its origin". It names cleaning, grading and packing as post-production stages, but does not say whether those costs are added to crop cost. (source: https://www.farmerp.com/blog/streamlining-post-production-operations-for-a-profitable-agribusiness/)
- Interpretation (mine): "BWIP" most likely means biological work-in-progress, and "CWIP" most likely means capital work-in-progress (for example orchard establishment). That would fit a model where growing crops are carried as WIP. The public pages do not confirm this.
- NOT FOUND: how a FarmERP season or crop cycle is defined (dates, per plot or per crop), how a season is closed, cost after close, which season a backdated cost goes to, the overhead allocation key, and variety-level seasons. Searches run: "FarmERP crop cycle season cost of cultivation"; "farmerp.com crop plan season cost of production closing"; "FarmERP \"crop cycle\" costing plot"; "FarmERP orchard management software season block tree-wise cost"; "FarmERP \"cost of cultivation\" season plot-wise report"; "FarmERP BWIP biological work in progress plantation crop costing"; "farmerp.com blog crop planning season-wise"; "farmerp \"crop cycle\" \"cost\" blog agribusiness plan vs actual". Also opened FarmERP modules page, FAO STI-portal entry and plantation blog: nothing on season mechanics. No public help centre or documentation was found. Everything public is marketing.
- Confidence: low. The pages are marketing feature lists, so the underlying data model cannot be seen.

## Gap 2 — Trimble Ag Software (current PTx Trimble "FarmENGAGE") and Trimble Farm Works Accounting (desktop "Ag Business" lineage)

### 2a. PTx Trimble FarmENGAGE (successor of cloud Trimble Ag Software)

- Finding [Q1][Q2]: A crop season is set up under Setup > Crops > Crop Seasons tab: "Select Harvest Year, Crop, Activities Start Date and Activities End Date. Select Subcrop if desired". So a crop season is keyed by **harvest year + crop** (optionally subcrop) and has **predefined activity start and end dates**. It is defined at organization level, per crop. It is not per farm and not per field. (source: https://cdn.bfldr.com/7M6SII1K/as/b63wgcnh82qrmh5f5kqb55q/Crops_and_Crop_Seasons, reached from https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crops-and-Crop-Seasons.html ; doc AGDOCS-501, (c) 2024 PTx/AGCO)
- Finding [Q1]: Deletion rule: "If the crop season has associated crop zones it cannot be deleted ... until crop zones are removed". Crop zones hang off the crop season. (same source)
- Finding [Q1]: A crop zone is created inside a field in Field Manager. Its required fields are "Name, Crop Year, Crop"; optional fields are "Sub Crop, Tillable Area, Sequence". A crop zone can be split or copied. (source: https://www.ptxag.com/us/en/resources/product-resources/FarmEngage-Field-Manager.html)
- Finding [Q7]: For crop-zone activities you "Select your year and crop zone at the top of the page" and then open tabs for Profitability ("overall Net Income of each crop zone"), Seeding, Fertility, Crop Protection, Harvest and Irrigation. Views are therefore per year. (source: https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crop-Zone-Activities.html)
- Finding [Q7]: The older Trimble Ag Software datasheet lists "Define cost of production and compare projected costs to actual performance", "Track harvest events across the entire farm operation including yield and price" and "Plan crop rotations across multiple seasons". (source: https://ag.ptxtrimble.com/hubfs/Andy/dealer-resources/english/022503-2019A_Trimble%20Ag%20Software%20-%20Datasheet%20-%20USL_1123_LR_SEC.pdf?hsLang=en)
- Finding: A third-party summary says the "Cost Per Unit of Production Transparency feature calculates and reports operating costs throughout the growing season". (source: https://agtecher.com/en/software/trimble-ag-software-farming/)
- Snippet only, unverified: "keep track of fields with or without a fixed crop year ... transfer fields between crop years", and that start/end dates can be set "outside of standard seasonal cycles". The source pages (Trimble How-To Central, Software FAQs) now 301-redirect to the PTx home or resources page.
- NOT FOUND (FarmENGAGE): how a season is closed or locked; cost after the end date; which season a backdated cost goes to; the overhead allocation key; what "Subcrop" means (it may or may not be variety).

### 2b. Trimble Farm Works Accounting User Guide (v2015, Rev B, Trimble Navigation)

- Finding [Q1][Q9]: "You can set up multiple Crop Enterprises under one Field ... There is a new Enterprise for each year within a given crop. To compare records and profitability of one crop to another, and one year to another, they must have separate Enterprises. For example, if you grow several types of one crop (soybeans and low linolenic soybeans), and you want to compare the two, they must all have separate Enterprises." Also: "Each crop consists of a year, commodity, account, and harvested unit of measure ... The selected commodity can be used to track varieties and small grains, whereas you can use the account to group commodities." So the cost object is **field x crop(commodity) x year**, and the commodity may be a variety. (source: https://www.farmworks.com/files/manuals/FW_Accounting_English.pdf, pp. 53-55 and 359)
- Finding [Q2]: "The Year defaults to the current year. You can select a different year from the drop-down list." Plant date is optional and "entered automatically when a planting farming operation is recorded". Enterprises carry an "Open or Closed status" (Allocate Inputs: "Click Show Me to restrict the allocation to a particular Year, Open or Closed status, Commodity, Field and/or Landlord"). The manual does not say how an enterprise gets Closed. No auto-close at harvest is described. (same source, pp. 53, 360)
- Finding [Q3][Q6]: Fiscal year-end close is a separate, manual, irreversible step: "once closed, you cannot reopen a year to post transactions. The only thing that you can do for a prior year is print reports or record manual journal entries." Checklist item: "Allocate all expenses and revenues to your enterprises. They cannot be allocated once the year is closed." Inventory adjustments: "you can make adjustments for any year not yet closed." Advice: "leave your books open until after your tax return has been filed ... you can record transactions for the new year without affecting the prior year." (same source, pp. 300-302, 381-383)
- Finding [Q3][Q10], the post-harvest split: "At the time of the harvest, crops are given a value and are transferred to a Marketing Enterprise. When the crops are sold, the revenue for the sale is shown on the Marketing Enterprise. By doing this, the Field Enterprise Statements are designed to reflect the profit/loss for each field excluding any profit/loss from the actual marketing of the crop. The value assigned to the crop is the value that the crop could have been sold at if it were sold at the time it was harvested ... This profit is then adjusted for any additional expenses (such as drying and storage costs) and income (such as hedging gains) to come up with the actual Marketing Gain/Loss." Also: "Adjusting Harvested Crop Inventories affects the marketing enterprise as a gain or loss ... such as Grain Shrinkage. Any adjustment to the actual harvested quantity must be corrected on the harvest job itself." (same source, pp. 74-75, 300, 359-361)
- WHY (stated): the field enterprise should show production profit "excluding any profit/loss from the actual marketing of the crop". (same source, p. 359)
- Finding [Q4][Q8], prior-year costs: "You can use the initial setup of field inventories to enter the cost of any fieldwork you completed in the previous year for the crop or a field. These figures are required for the field enterprise statements since you cannot enter prior year farming actions. You can include the cost of seed and chemicals for crops such as winter wheat. Even fields that do not have crops in them may have costs related to fall fertilizer and tillage actions." You choose the target by selecting "the year and commodity in the Crop list (for example, 2010 Corn)". (same source, p. 146)
- Finding [Q8], opening balances: harvested-crop opening stock is entered as quantity plus cost per unit "at the beginning of the fiscal year (that is, crops that are harvested but not sold)". Supplies and Prepaid accounts are also opening items. "You can return to and exit Initial Setup at any time until you do a year-end closing." (same source, pp. 146-150, 3822 of extracted text)
- Finding [Q8], growing crops as WIP: the inventory report "Growing Crops: Crops by field. All fields with growing crops are listed with the commodity and total cost." Harvested-crop reports value stock at "the cost to raise and harvest the crop from the enterprise statement". The GL option "Allocation Entry Only" shows "the entry that values the growing crops, harvested crops, and livestock inventories" in accrual books. (same source, inventory reports and GL reports sections)
- Finding [Q5]: "Overhead costs are allocated by acre by default." The recipe sets up "Overhead - Crops" as a passive machine with "acre" as the costing unit, applied once "usually on the first day of the year". "Overhead - Livestock" is allocated by "number of animals sold" on "the last day of the year". Marketing-enterprise allocations (drying, interest, hedging) use a user-entered percentage "Unit Split". (same source, pp. 361-366)
- Finding [Q4]: Unallocated expenses are pushed later via Allocate Inputs with an explicit "Allocation Date" and a user-selected enterprise (which carries its own year). The target is chosen by the user, not derived from the date. (same source, pp. 359-360)
- Finding [Q7]: Enterprise statements can be printed "At any time during the year", filtered "to a certain year, commodity, client, farm, field, or county", and combined across enterprises. "After you record the crop harvest, you will have costs on a per-bushel basis ... a break-even section that computes the price needed to get to break even on any remaining unsold crops." (same source, pp. 374-375)
- Finding [Q10]: "All sales are allocated directly to the crop's marketing enterprise". The link from harvest to sale is at **commodity/marketing-enterprise level**, not per lot. The Bin Activity report "shows from where the crop in the bin came as well as where it goes". (same source, inventory chapter)
- Finding [Q8]: Home-grown crop reused as seed or feed: "the software records a sale back to the fields that the crop was harvested from, while applying the cost to the livestock or next year's crop enterprises for the same amount." (same source, inventory chapter)
- Interpretation (mine): Farm Works is built for annual row crops, and its costing is legacy desktop (2015). Even so, it is the clearest documented example I found of three rules: (i) the crop-year cost object sits independently of the fiscal close, (ii) production cost stops at harvest (transfer at harvest-date value), and (iii) post-harvest storage and drying go to a separate marketing object.
- NOT FOUND: a "Trimble Ag Business" document separate from Farm Works. The "Trimble Ag Software—Business" datasheet link on ctfassets returns 404.
- Confidence: high for Farm Works (verbatim manual), though the product is old. Medium for FarmENGAGE, because the documentation is thin and says nothing on closing or costs.

## Gap 3 — AgriWebb

- Finding: AgriWebb is livestock/grazing-first. Its public help centre has **no season or crop-year object**. Reports use a date range. The default is the account-level financial year: "If 6+ months of data exist ... it will default to the start of your financial year", which is set under Account > Farm Management > Settings > Financial Year. "the date range selected on a report will persist across all your farms". (source: https://help.agriwebb.com/en/articles/3153281-reporting-guide)
- Finding [Q1][Q5]: The Paddock Cost of Production and Gross Margin report shows "cultivation, sowing, harvest and yield costs for each paddock". Metrics are "Cost ($/ha) = total costs / paddock ha" and "Cost / T ($) = total costs / yield tonnage". No overhead allocation is described. (source: https://help.agriwebb.com/en/articles/3791657-paddock-cost-of-production-and-gross-margin-report)
- Finding [Q10]: A harvest record stores harvest "on or off farm" and lets you "Add your transport costs as well as your applicator costs". No season, lot or sale link is mentioned. (source: https://help.agriwebb.com/en/articles/3287908-harvest-record)
- Interpretation (mine): AgriWebb is largely irrelevant for orchard cost seasons. At most it is an example of a pure date-range/financial-year model with cost per tonne computed over any window.
- Confidence: medium. The pages were read, but a season concept could exist in logged-in areas.

## Gap 4 — Cornell University (CCE Lake Ontario Fruit / Dyson Fruit Farm Business Summary)

- Finding [Q5]: A 2018 FFBS analysis presentation states: "Assumption: Cash Operating Expenses per acre are equal for fresh apples, processing apples, and other crops at $7,183 per bearing acre." Cost per bushel is then derived by dividing by yield per acre (784 fresh, 1,352 processing), giving $9.16 per bushel fresh and $5.31 per bushel processing. Allocation between crops is by **bearing acre**, not weight. (source: https://rvpadmin.cce.cornell.edu/uploads/doc_850.pdf , M. Wiltberger, LOF Winter Fruit School 2020)
- Finding [Q5][Q9]: "Expenses are much more stable on a per acre basis than a per bushel basis. Yields vary block to block, year to year, variety to variety, so cost per bushel varies widely. Use costs per acre to analyze profit block by block." The block-analysis table has columns Block / Variety / Fresh-or-Process / Acres / Yield / Gross/Acre / Cash Operating Expenses/Acre / Net/Acre. Every row carries the same $7,183 per acre cost, so variety shows up on the revenue side only. (same source)
- WHY (stated): per-acre cost is stable, while per-bushel cost swings with yield by block, year and variety. (same source)
- Finding: caveats listed include "Includes non-bearing acres", "Does not include depreciation / capital expenditures e.g. new orchard planting", and "Does not include owner draws". (same source)
- Finding [Q1][Q3][Q8], how the cost year is cut: the FFBS is a whole-farm annual accrual analysis on a **calendar year** ("value of assets and liabilities for December 31, 2004 and December 31, 2005"). It aligns cost with production through inventory and prepaid adjustments: "Change in Inventory: An increase in inventory is subtracted in computing accrual expenses; it represents inputs that were purchased but not actually used during the year ... Changes in Prepaid Expenses ... for example, next year's rent paid this year ... subtracted from expenses ... Accrual Expenses are the costs of inputs actually used for this year's production." On receipts: "Changes in crop and livestock inventories are calculated", and the balance sheet carries "Fruit & other crops in inventory" at the beginning and end of year. Asset values should reflect "conservative adjustments for price changes". (sources: https://publications.dyson.cornell.edu/outreach/extensionpdf/2006/Cornell_AEM_eb0611.pdf ; https://db.nyfvi.org/documents/2897.pdf , E.B. 2009-19)
- Finding [Q7]: FFBS reports compare "My Farm" with a benchmark average and track multi-year history (for example average apple price per bushel by year). (source: https://db.nyfvi.org/documents/2897.pdf)
- Interpretation (mine): Cornell cuts the **financial** year on the calendar and does not define a crop season at all. Stored fruit and prepaid inputs are used to move value across the year boundary. For crop costing it recommends per-acre cost by block and does not recommend per-bushel allocation.
- NOT FOUND: a Cornell apple enterprise budget that states an explicit general-overhead rule (for example a percent of variable costs). The Cornell Dyson broccoli budget, which a search snippet said uses "9% of total variable costs", redirected to the Dyson home page and could not be read, so that figure is unverified. Searches run: "Cornell apple cost of production study orchard overhead allocation"; "Cornell Dyson \"cost of establishment and production\" apples New York"; "Cornell Cooperative Extension apple orchard enterprise budget overhead per acre tall spindle".
- Confidence: high (verbatim Cornell documents). The per-acre equal-cost statement comes from a presentation, not a formal methodology note.

## Gap 5 — Penn State Extension (tree fruit budgets)

- Finding [Q5]: Every budget is a "Summary of estimated costs per acre" for one year of a given system. Examples: "Table 9-4. Fresh-market apple production budget, 1,210 trees per acre, with mating disruption, Pennsylvania, 2021"; "Table 9-5. Processing apple production budget, 272 trees per acre, Pennsylvania, 2021"; "Table 9-2-B. Apple orchard planting budget, high density orchard". Fixed costs (tractors, equipment, "Land charge") are entered **per acre**. Harvesting is a variable cost per **bushel** ($1.50 per bushel x 1,210). There is no separate general-farm-overhead line. (sources: https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets/fresh-market-apple-production-with-mating-disruption.pdf ; .../processing-apple-production-budget.pdf ; .../apple-high-density-planting-budget.pdf)
- Finding: the purpose, per the index page, is to "calculate your potential costs" and "production costs on a per acre basis" when establishing or replanting. Separate budgets exist for land preparation, planting and mature production. (source: https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets)
- Interpretation (mine): the budgets use a single production year per acre, with establishment kept in separate planting and land-prep budgets. Harvest cost scales with volume and is a direct cost, not an overhead allocation.
- NOT FOUND: any statement on how the cost year is cut (calendar vs harvest year) or on overhead allocation between crops. extension.psu.edu pages (Tree Fruit Budget Tools, Models for the Future apple budget) returned HTTP 405 to both WebFetch and curl.
- Confidence: high for per-acre structure. There is no methodology text beyond the tables.

## Gap 6 — IAS 2 Inventories: agricultural produce

- Finding [scope]: IAS 2.2(c): the Standard applies to all inventories except "biological assets related to agricultural activity and agricultural produce at the point of harvest (see IAS 41 Agriculture)". IAS 2.3(a): measurement does not apply to "producers of agricultural and forest products, agricultural produce after harvest ... to the extent that they are measured at net realisable value in accordance with well-established practices in those industries". IAS 2.4 gives the example "when agricultural crops have been harvested ... and sale is assured under a forward contract or a government guarantee, or when an active market exists". (source: https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-2-inventories.pdf)
- Finding [Q3] (cost accumulation stops at harvest): IAS 2.20: "inventories comprising agricultural produce that an entity has harvested from its biological assets are measured on initial recognition at their fair value less costs to sell at the point of harvest. This is the cost of the inventories at that date for application of this Standard." IAS 41.13 mirrors this. IAS 41.3 says "Thereafter, IAS 2 Inventories or another applicable Standard is applied ... this Standard does not deal with the processing of agricultural produce after harvest". IAS 41.4 table: "Fruit trees | Picked fruit | Processed fruit". IAS 41.5: "Harvest is the detachment of produce from a biological asset". (sources: IAS 2 PDF above; https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-41-agriculture.pdf)
- Finding [Q3] (post-harvest costs): IAS 2.16 excludes from inventory cost "(b) storage costs, unless those costs are necessary in the production process before a further production stage; (c) administrative overheads that do not contribute to bringing inventories to their present location and condition; and (d) selling costs", plus "(a) abnormal amounts of wasted materials". IAS 2.12 includes in conversion cost "a systematic allocation of fixed and variable production overheads". So post-harvest processing (sorting, grading, packing) is added to harvested-produce inventory, while plain storage is normally a period expense. (source: IAS 2 PDF)
- Finding [Q5]: IAS 2.13: "The allocation of fixed production overheads to the costs of conversion is based on the normal capacity of the production facilities. Normal capacity is the production expected to be achieved on average over a number of periods or seasons under normal circumstances ... The amount of fixed overhead allocated to each unit of production is not increased as a consequence of low production or idle plant. Unallocated overheads are recognised as an expense in the period in which they are incurred." (source: IAS 2 PDF)
- Finding [Q5] (joint products or grades): IAS 2.14: "When the costs of conversion of each product are not separately identifiable, they are allocated between the products on a rational and consistent basis. The allocation may be based, for example, on the relative sales value of each product ... Most by-products ... are often measured at net realisable value and this value is deducted from the cost of the main product." (source: IAS 2 PDF)
- Finding: ACCA DipIFR article: "Fair value less costs to sell at the point of harvest forms 'cost' for the purposes of IAS 2"; bearer plants such as "tea bushes, grape vines and rubber trees" fall under IAS 16, while produce from bearer plants uses IAS 41 and then IAS 2. (source: https://www.accaglobal.com/gb/en/student/exam-support-resources/dipifr-study-resources/technical-articles/ias-41.html). Moore Global summarises the same scope exclusions and says storage costs are not capitalised "unless necessary for the production process". (source: https://www.moore-global.com/services/ifrs/ias-2-inventories/)
- WHY (implied by the standard): IAS 41.32 says "the fair value of agricultural produce at the point of harvest can always be measured reliably". Harvest is therefore a clean measurement boundary, and cost accumulation before it is replaced by a fair-value deemed cost.
- Interpretation (mine), for an FMS computing cost_price = season cost / kg:
  1. Under IFRS, the statutory cost of harvested fruit is fair value less costs to sell at harvest, not the accumulated season cost. A season-cost-per-kg figure is therefore a management-accounting measure and does not map one-to-one to IFRS.
  2. IAS 2.13 (normal capacity) is the only authoritative text found that addresses the low-yield-year problem: fixed overhead per kg should not balloon in a bad year, and the excess goes to expense. This applies strictly to IAS 2 conversion (post-harvest) overhead. Using it for pre-harvest orchard costs would be an analogy, not a requirement.
  3. For a harvest split into grades (extra, class I, juice), IAS 2.14 points to relative sales value, not weight, when costs are joint.
- Confidence: high (primary IFRS text, 2021 issued PDFs).

## Gap 7 — Granular (granular.ag) and Agrivi help centre (retry)

- Granular, NOT FOUND. granular.ag now redirects (301) to us.insights.granular.ag and then (307) to us.app.granular.ag, which is a login app with no marketing or docs content. The help centres (support.insights.granular.ag, support.agronomy.granular.ag) redirect to a Zendesk sign-in page. support.granular.ag fails with an SSL error. Wikipedia describes Granular Business only as software that "allows farmers to track the profitability of their farms ... tracks input and crop inventories" (source: https://en.wikipedia.org/wiki/Granular_Inc.). Snippet only, unverified: the "Add a Planting Plan" help article reportedly says "Crop Season is selected based on the Crop year you are currently in". The article itself is behind a login. Searches run: "Granular help center \"crop year\" plan field season granular.ag"; "Granular Business crop year \"cost per bushel\" crop plan field profitability help article".
- Agrivi help centre, NOT FOUND. The help centre is agrivi.zendesk.com; both the index and the article "Reports in Agrivi" redirect to "Sign in to AGRIVI". help/support/docs/knowledge/academy.agrivi.com gave no response, and agrivi.com/help and agrivi.com/support return 404. Searches run: "Agrivi help center season \"close season\" OR \"new season\""; "\"agrivi\" knowledge base \"production\" season settings"; "agrivi.zendesk.com season".
- Supplementary (public, not help-centre): the Agrivi brochure says "Analyze finances per farm, crop and season to understand your return on investment" and "Identify ... which crop varieties bring you higher profits" (source: http://docs.agrivi.com/brochures/farm_management.pdf). A 2026 Agrivi blog, as returned by the fetch, says "Real-time cost tracking per block" and "Yield data by variety, by block, and by quality grade is tracked", and that knowing which blocks are profitable "requires tracking inputs, labor, and overhead at a level that farm-wide accounting cannot provide" (source: https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/). No allocation key and no closing mechanics are given.
- Confidence: n/a for the help centres (not reachable). Low for the Agrivi marketing statements.

## Gap 8 — Business Central / D365 agriculture ISV apps (Microsoft Marketplace / AppSource)

- Finding: a Marketplace search (Business Central filter) for "crop" returned 5 results. Only one is agricultural production or trade: **easy AgroTrade** (rEVOLUTION Software Kft., Hungary, Hungarian only), tagged "Agricultural Crop and Season Management, Contract Management". Its description: "Crop and Season Management: Enables classification of products and transactions by crop type and agricultural season, supporting accurate planning, tracking, and profitability analysis aligned with biological production cycles." Also "indirect margin allocation using standard Business Central dimensions", seed-lot traceability, and grower settlement with harvested crops. In this app **season is a classification attribute on products and transactions** (dimension-like), not a period with open or close. (source: https://marketplace.microsoft.com/en-us/product/PUBID.revolutionsoftware%7CAID.rw_easy_agrotrade%7CPAPPID.1b330d18-ab52-41a7-b053-87c7d5f6e383)
- Finding [Q10]: **Aptean Grower Return for Food and Beverage** calculates supplier (grower) purchase price by the "grade out" or "pack out" method and offers "a graphical overview that shows all pricing from raw material to packed and finished goods on a per lot basis". This is a hard lot-level link in a packhouse/buyer context. (source: https://marketplace.microsoft.com/en-us/product/PUBID.foodware365%7CAID.grower_return%7CPAPPID.8219f535-1117-473d-bd15-98232deca0b2)
- Finding: **Agrio** (NEWMINDS; potatoes, onions, field vegetables trade and processing): "Calculations based on grading and quality", "Tracing of a lot has never been easier", "The whole season is secure in AGRIO Software". No crop-year cost model is described. (source: https://marketplace.microsoft.com/en-us/product/PUBID.nm%7CAID.agriosoftware%7CPAPPID.0514c11e-b3be-45c9-9fae-e2e1aaa9da1d)
- Finding: other BC apps found (Agriware 365 for horticulture with "Lot No. tracking" and job inventory; Dynamics Agro for grain producers and traders; CallioAgri for French cooperatives and négoce) describe contracts, weighing, lot traceability and production. **None describes a crop-year cost season or cost per kg per season.** (sources: https://marketplace.microsoft.com/en-us/product/dynamics-365-business-central/pubid.mpriseagriwarebv%7Caid.agriware-pack%7Cpappid.4a7c9967-388a-49bb-984e-c2c2354e8d00?tab=overview ; https://marketplace.microsoft.com/en-us/product/PUBID.intelligentsystems%7CAID.bcdynamicsagro-is%7CPAPPID.a5a0196b-3858-459c-953d-f41f3131a00d ; https://marketplace.microsoft.com/en-us/product/PUBID.3libusinesssolutions1587501154351%7CAID.d365bc-callioagri%7CPAPPID.8a58a7db-669b-449f-bc72-15e6e54d2324 ; search pages https://marketplace.microsoft.com/en-us/marketplace/apps?product=dynamics-365-business-central&search=crop , ...&search=farm , ...&search=grower , ...&search=agriculture , ...&search=harvest)
- Finding [Q1][Q3][Q5], partner guidance (not an app; publisher reported as Folio3 Dynamics, July 2026, so it may overlap the Folio3 blog covered earlier): "Crop-year cost cycles don't fit inside a fiscal year without deliberate design. A crop-year financial dimension or a project structure that spans years is the fix." It recommends Field, Crop and Crop-Year dimensions, plus "one project per field-crop-season, such as Field-07-Corn-2026" with WBS categories for land prep through harvest. Shared costs are allocated with statistical measures: "Acres per field allocates tractor passes; head-days ... allocates livestock facility costs." "Harvest quantities post from the production module or from a scale integration to the same crop-year cost object." Native lot tracking breaks on "commingled lot traceability". (source: https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/ ; WebFetch summary)
- NOT FOUND: any AppSource or Business Central app with a documented "crop year" object that has open/close semantics or season cost per kg for orchards.
- Confidence: medium. Marketplace listings are marketing text, and a missing feature in a listing does not prove it is missing from the product.

---

## Does anything contradict the earlier conclusions?

**(a) Season belongs to the crop, not the farm, not the variety.**
- **Supports.** In FarmENGAGE, a crop season = Harvest Year + Crop (+ optional Subcrop) with dates, defined per crop. Farm Works has one crop enterprise per field x commodity x year. The Folio3 D365 guidance uses a crop-year dimension and a project per field-crop-season. easy AgroTrade classifies transactions by crop type and season.
- **Nuance, not a contradiction.** Cornell FFBS uses a farm-level calendar year for whole-farm accrual benchmarking and has no crop season at all. AgriWebb uses an account-level financial year. Both are financial or reporting periods, not cost seasons.
- **Partial tension.** Farm Works lets the commodity be a variety, so a season can be variety-level if the user chooses (see (e)). FarmENGAGE "Subcrop" is undefined.

**(b) No system auto-closes the season at last harvest; post-harvest costs belong to the harvested crop.**
- First half **supported**. FarmENGAGE ends a season on a predefined "Activities End Date". Farm Works has an enterprise Open/Closed status with no automatic trigger described, and fiscal close is manual. No source describes auto-close at last harvest.
- Second half **partly contradicted, or at least refined**:
  - Farm Works transfers the crop at harvest to a separate Marketing Enterprise at harvest-date market value. Drying and storage costs, shrink and hedging then go to that marketing object, not to the field/crop production enterprise. Post-harvest costs stay with the same crop and year, but they are **excluded from production cost per bushel**.
  - IAS 2/IAS 41: pre-harvest cost accumulation is replaced at harvest by fair value less costs to sell as deemed cost. Post-harvest conversion (processing, packing) is added to inventory. **Storage is normally expensed** (IAS 2.16(b)).
  - Neither source puts post-harvest costs into the next season, which is consistent with (b). Both, however, argue for a two-stage cost (production to harvest, then post-harvest), not one pooled season cost.

**(c) Money lock and cost season are separate axes.**
- **Supported.** Farm Works keeps the crop-enterprise year (user-selected) independent from the fiscal year-end close. The Folio3 guidance says crop-year cycles need a dimension or project "that spans years", separate from fiscal calendars.
- **Caveat.** Farm Works shows the two axes interact: after fiscal close, expenses of that year "cannot be allocated" to enterprises and nothing can be posted. The money lock therefore freezes cost allocation of that fiscal year's expenses, even to a still-open crop enterprise.

**(d) No methodology allocates general overhead by weight; orchard budgets use acres.**
- **Supported.** Farm Works: "Overhead costs are allocated by acre by default". Cornell: equal cash operating cost per bearing acre across fresh, processing and other crops, with the explicit advice not to reason per bushel. Penn State: all budgets per acre, fixed costs and land charge per acre. Folio3: statistical acres.
- **Additions.**
  - IAS 2.14 suggests relative sales value, not weight, for joint products such as fruit grades.
  - IAS 2.13 requires fixed overhead per unit to be based on normal capacity, so a low harvest must not inflate unit cost. This is a volume-based unit rule, not a weight allocation between crops.
  - Penn State charges harvest labour per bushel, but that is a direct variable cost, not an overhead allocation.
  - AgriWebb's "Cost/T" is total cost divided by tonnage, which is output costing, not allocation.

**(e) Nobody tracks variety-level cost seasons.**
- **Partly contradicted.** The Farm Works manual says: "if you grow several types of one crop ... and you want to compare the two, they must all have separate Enterprises", and "The selected commodity can be used to track varieties". A documented system therefore supports variety x year cost objects as an opt-in modelling choice.
- **Mostly supported elsewhere.** Cornell analyses by block and variety but applies the same per-acre cost to every variety (variety differs only in revenue and yield). Agrivi tracks yield by variety and block. FarmENGAGE "Subcrop" is undefined. No source makes variety-level seasons the default.

**(f) GlobalG.A.P. requires traceability plus annual mass balance, not a hard per-sale lot link.**
- **New sources say nothing about the GlobalG.A.P. requirement.**
- They do show that both link styles exist in practice:
  - Soft, commodity-level: Farm Works allocates sales to the crop's marketing enterprise and traces bins, not lots.
  - Hard, lot-level: FarmERP "Lot-level traceability from arrival to dispatch", Aptean Grower Return "per lot basis" pricing from raw material to packed goods, Agrio lot tracing.
- The Folio3 guidance adds that commingling (silos, drying batches) breaks native lot traceability.
- None of this contradicts (f). Hard lot links appear as a packhouse/processor feature, not as a certification requirement.

---

## Source list (opened and readable)

FarmERP
- https://www.farmerp.com/
- https://www.farmerp.com/digital-transformation-in-agriculture/grow-10x/
- https://www.farmerp.com/farm-management-software
- https://www.farmerp.com/digital-agribusiness/robust-erp-engine/modules/
- https://www.farmerp.com/blog/streamlining-post-production-operations-for-a-profitable-agribusiness/
- https://www.farmerp.com/blog/farm-accounting-software-reporting-and-financial-management/
- https://www.farmerp.com/blog/8-reasons-why-farm-accounting-software-is-a-must-have-for-agribusinesses/
- https://www.farmerp.com/blog/crop-planning-yield-prediction-technology/
- https://www.farmerp.com/blog/crop-management-system-vs-manual-crop-tracking/
- https://www.farmerp.com/blog/5-proven-practices-to-scale-up-your-plantation-management-successfully/
- https://sti-portal.fao.org/innovations/farmerp-plantation-and-farms-pack

Trimble / PTx / Farm Works
- https://www.farmworks.com/files/manuals/FW_Accounting_English.pdf (downloaded; WebFetch refused because the file exceeds 10 MB)
- https://ptxag.com/us/en/resources/product-resources
- https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crops-and-Crop-Seasons.html -> https://cdn.bfldr.com/7M6SII1K/as/b63wgcnh82qrmh5f5kqb55q/Crops_and_Crop_Seasons
- https://www.ptxag.com/us/en/resources/product-resources/FarmENGAGE-Crop-Zone-Activities.html
- https://www.ptxag.com/us/en/resources/product-resources/FarmEngage-Field-Manager.html
- https://ag.ptxtrimble.com/hubfs/Andy/dealer-resources/english/022503-2019A_Trimble%20Ag%20Software%20-%20Datasheet%20-%20USL_1123_LR_SEC.pdf?hsLang=en
- https://ag.ptxtrimble.com/hubfs/PTx%20Datasheets/022503%E2%80%902054_PTx%20Trimble_TAS_DATA_DS_USL_0724_LR%20-SEC.pdf?hsLang=en (nothing relevant)
- https://agtecher.com/en/software/trimble-ag-software-farming/

AgriWebb
- https://help.agriwebb.com/en/articles/3153281-reporting-guide
- https://help.agriwebb.com/en/articles/3791657-paddock-cost-of-production-and-gross-margin-report
- https://help.agriwebb.com/en/articles/3287908-harvest-record

Cornell
- https://rvpadmin.cce.cornell.edu/uploads/doc_850.pdf
- https://db.nyfvi.org/documents/2897.pdf
- https://publications.dyson.cornell.edu/outreach/extensionpdf/2006/Cornell_AEM_eb0611.pdf
- https://cpb-us-e1.wpmucdn.com/blogs.cornell.edu/dist/c/7021/files/2016/06/Cider_Apple_Prod_Econ_Galinato_and_Peck-1e44sqk.pdf (opened; no overhead rule; not used)

Penn State
- https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets
- https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets/fresh-market-apple-production-with-mating-disruption.pdf
- https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets/processing-apple-production-budget.pdf
- https://agsci.psu.edu/research/centers-facilities/extension/frec/resources/tree-fruit-budgets/apple-high-density-planting-budget.pdf

IAS 2 / IAS 41
- https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-2-inventories.pdf
- https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-41-agriculture.pdf
- https://www.accaglobal.com/gb/en/student/exam-support-resources/dipifr-study-resources/technical-articles/ias-41.html
- https://www.moore-global.com/services/ifrs/ias-2-inventories/
- https://assets.kpmg.com/content/dam/kpmg/pdf/2014/07/ITH-2014-12.pdf (bearer plants only; already-covered topic; not used for findings)

Granular / Agrivi
- https://en.wikipedia.org/wiki/Granular_Inc.
- http://docs.agrivi.com/brochures/farm_management.pdf
- https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/

Business Central / D365
- https://marketplace.microsoft.com/en-us/marketplace/apps?product=dynamics-365-business-central&search=crop (also &search=harvest, &search=farm, &search=grower, &search=agriculture)
- https://marketplace.microsoft.com/en-us/product/PUBID.revolutionsoftware%7CAID.rw_easy_agrotrade%7CPAPPID.1b330d18-ab52-41a7-b053-87c7d5f6e383
- https://marketplace.microsoft.com/en-us/product/PUBID.foodware365%7CAID.grower_return%7CPAPPID.8219f535-1117-473d-bd15-98232deca0b2
- https://marketplace.microsoft.com/en-us/product/PUBID.nm%7CAID.agriosoftware%7CPAPPID.0514c11e-b3be-45c9-9fae-e2e1aaa9da1d
- https://marketplace.microsoft.com/en-us/product/dynamics-365-business-central/pubid.mpriseagriwarebv%7Caid.agriware-pack%7Cpappid.4a7c9967-388a-49bb-984e-c2c2354e8d00?tab=overview
- https://marketplace.microsoft.com/en-us/product/PUBID.intelligentsystems%7CAID.bcdynamicsagro-is%7CPAPPID.a5a0196b-3858-459c-953d-f41f3131a00d
- https://marketplace.microsoft.com/en-us/product/PUBID.3libusinesssolutions1587501154351%7CAID.d365bc-callioagri%7CPAPPID.8a58a7db-669b-449f-bc72-15e6e54d2324
- https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/

## URLs attempted but unreadable

- https://www.farmerp.com/blog/what-is-a-crop-management-system/ (404, with and without trailing slash)
- https://shivrai-technologies.medium.com/how-farmerp-is-digitally-transforming-agribusinesses-f5eb57cdd437 (403)
- https://agriculture.trimble.com/support-article/create-compare-field-plan-budgets/ (301 -> ptxag.com home)
- https://ww2.agriculture.trimble.com/software-user-guide/managing-fields/ (301 -> ptxag.com home)
- https://ww2.agriculture.trimble.com/software/support/how-to-central/ (301 -> ptxag.com home)
- https://ptxtrimble.com/en/learn/support/software-faqs (301 -> product-resources listing)
- https://assets.ctfassets.net/npb3dl1oqqgh/1KR83FFJ8NHaahcuwzPG0x/c926f823287e0b31e95383a54cbab50e/agriculture-tas-business-datasheet-en-us.pdf (404)
- https://dyson.cornell.edu/wp-content/uploads/sites/5/2021/02/EB_2020-12_Eastern_Broccoli_Production_Enterprise_Budgets_2020-VD.pdf (301 -> Dyson home)
- https://extension.psu.edu/tree-fruit-budget-tools (405)
- https://extension.psu.edu/models-for-the-future-apple-budget (405; curl got a 431-byte stub)
- https://www.iasplus.com/en/standards/ias/ias2 (no content returned)
- https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/ (landing page without the relevant text; the standard PDF was used instead)
- https://www.pwc.com/gx/en/ifrs-reporting/pdf/a_practical_guide_to_accounting_for_agricultural_assets.pdf (403; curl got an HTML stub)
- https://granular.ag/ -> https://us.insights.granular.ag/ -> https://us.app.granular.ag/ (login app)
- https://support.insights.granular.ag/hc/en-us/articles/4406229514900-Add-a-Planting-Plan (403 / Zendesk sign-in)
- https://support.agronomy.granular.ag/hc/en-us/categories/115001271346-Enrollment-Setup (Zendesk sign-in)
- https://support.granular.ag/hc/en-us (SSL version/cipher mismatch)
- https://agrivi.zendesk.com/hc/en-us (403) and https://agrivi.zendesk.com/hc/en-us/articles/115004866073-Reports-in-Agrivi (sign-in)
- https://help.agrivi.com , https://support.agrivi.com , https://knowledge.agrivi.com , https://docs.agrivi.com , https://academy.agrivi.com (no response); https://www.agrivi.com/help , https://www.agrivi.com/support/ (404)
- https://msdynamicsworld.com/blog/managing-agriculture-and-food-operations-dynamics-365-native-capabilities-and-gaps-and-how (403)
- https://marketplace.microsoft.com/en-us/product/dynamics-365-business-central/pubid.mpriseagriwarebv|aid.agriware-w1|pappid.41602dbb-b7fe-4ce5-9eb9-0783dda7f345?tab=overview (403 via WebFetch; a sibling Agriware listing was read in the browser instead)
