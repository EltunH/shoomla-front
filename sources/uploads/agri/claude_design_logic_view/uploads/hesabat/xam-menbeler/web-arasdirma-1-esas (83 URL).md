# Web findings: season / crop-year model for an orchard and vineyard cost-per-kg system

Research date: 2026-09-22. Every "Finding" line cites a URL that was actually opened (WebFetch, or a PDF downloaded and converted to text).
Conventions:
- "Finding" = what the source says (quoted or closely paraphrased).
- "Interpretation" = my own reading; it is labelled every time.
- "NOT FOUND" = searched, nothing reliable found. Treat this as a real result.
- Where a page could not be opened (403, redirect, DNS failure), this is stated and the claim is marked as weaker.

Context being evaluated: cost_price = season costs / harvested kg. Costs tagged to a variety go to that variety; shared costs are split by harvest-weight share. Today the season exists only at orchard (farm) level, as a start date only. The owner wants a start and end per crop (optionally per variety), a season close after full harvest, and apple and peach seasons that differ within one orchard.

---

## Q1 — At what level is the season / crop year stored? Who defines it?

- Finding: SAP Intelligent Agriculture makes "Season" its own master-data entity. Its fields are Name, optional Crop, Start Date, End Date, and a parent/sub-season hierarchy (up to 10 levels, max 20 children). "Seasons is a key entity ... as it defines the temporal aspect of Crop Zones." A Crop Zone combines season + crop + variety + farm + field + area. Only "active Crop Zones from open seasons" appear in the cockpit. (source: https://help.sap.com/doc/af8091a86fba483990e77ca3c7472228/SHIP/en-US/dddd8ddce4364f02902f26f17550440b.pdf , sections 1.1.3, 5.5.1, 5.5.2)
- Finding: In SAP, once a season is used by crop zones "you cannot change their Crop". Changing Start/End Date gives a warning that the timeframe of linked crop zones changes too. A season in use cannot be deleted. (same SAP PDF, 5.5.1)
- Finding: Farmbrite sets the season start date once, at ACCOUNT level (Settings > Season Start Date). It has no end date. "The season will be current for the next 364 days following the start date." Perennials ignore this: "they will always be considered current until you mark them complete regardless of your season start date." (source: https://help.farmbrite.com/help/season-start)
  - Interpretation: this is almost exactly the model the product has today (farm-level start, no end). The vendor itself had to carve out an exception for perennials.
- Finding: Traction Ag (which now owns Conservis and Granular Business) uses "Crop Zones" to assign "harvest products to fields for a particular year". This setup is "necessary to complete prior to recording field records or allocating costs to fields". The crop year is a year label per field and harvest product. No start or end dates are mentioned. (sources: https://success.tractionag.com/knowledge/how-do-i-set-up-crop-year-zone-management-in-traction ; https://www.tractionag.com/role/advanced-farm-management)
- Finding: Traction defines crop year as "The period of time it takes to raise and harvest a crop. This may happen within a Fiscal Year or overlap multiple calendar years", and fiscal year as "Your 12-month accounting year." (source: https://www.tractionag.com/blog/essential-farm-accounting-terms-explained) Its homepage says: "crop year accounting and calendar year bookkeeping are two very different things." (source: https://tractionag.com/)
- Finding: Conservis says a crop year "is not confined to 12 months ... could easily be 18 months" (from first activities through harvest to sale), and growers must tie costs and revenues to specific, overlapping crop years. Weak sourcing: the conservis.ag article now 301-redirects to tractionag.com, so the quote comes from the search-engine snippet of https://conservis.ag/why-a-comprehensive-cost-of-production-is-critical-on-farm/ and not from the page itself.
- Finding: For Dynamics 365, a Microsoft partner (Folio3, not Microsoft documentation) recommends two separate financial dimensions, Crop and Crop-Year: "Use two separate dimensions rather than one combined value, because you'll want to slice both ways in reporting." It also recommends "a separate cost accounting calendar that runs on the crop cycle ... planting to harvest close. Meanwhile, the financial calendar stays on the fiscal year." (source: https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/)
- Finding: Regulators define "crop year" per commodity and per purpose, not per farm:
  - US federal crop insurance, Basic Provisions: crop year = "The period within which the insured crop is normally grown ... designated by the calendar year in which the insured crop is normally harvested, unless otherwise specified in the Crop Provisions." (https://www.law.cornell.edu/cfr/text/7/457.8)
  - Apple provisions: insurance ends November 5 (https://www.law.cornell.edu/cfr/text/7/457.158).
  - Peach provisions: coverage begins November 21 and ends September 30 (https://www.law.cornell.edu/cfr/text/7/457.153).
  - Tart-cherry marketing order: crop year = July 1 to June 30 "or such other period as the Board ... may establish" (https://www.law.cornell.edu/cfr/text/7/930.4).
  - Interpretation: apple and peach already carry different official crop-year end dates in US regulation. This supports storing the season per crop, not per orchard.
- Finding: University cost studies cut the cost year per crop:
  - UC Davis 2009 fresh peach study: monthly cost table runs "Beginning DEC 08 / Ending NOV 09" (https://coststudyfiles.ucdavis.edu/uploads/cs_public/90/2f/902faeaa-5024-413d-92dd-927002909580/peachesvs09.pdf).
  - UC Davis 2023 organic apple study: monthly table runs DEC to OCT (https://coststudyfiles.ucdavis.edu/uploads/pub/2023/11/13/2023organicapplesccfullfinal-nov23.pdf).
- Finding: In multi-crop orchards, university budgets are built per crop or variety block inside a whole farm:
  - WSU Honeycrisp budget: a 27-acre Honeycrisp block within a 300-acre farm (225 ac apples, 48 ac sweet cherries, 27 ac pears) (https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB106E_2024-Honeycrisp-Enterprise-Budget.pdf).
  - Oregon State pear budget: a 70-acre farm with pears, apples, cherries or grapes (https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0066.pdf).
  - UC Davis apple: a 100-acre farm with apples, caneberries, strawberries and vegetables (UC Davis apple URL above).
- Finding: Government and subsidy calendars run on their own annual cycles:
  - EU IACS "covers an annual process, which starts with farmers lodging their online aid application" (https://agriculture.ec.europa.eu/common-agricultural-policy/financing-cap/assurance-and-audit/managing-payments_en).
  - EU FADN collects data per "accounting year". Standard Outputs "correspond to a production period of 12 months (calendar year or agricultural production year)". Crops whose production period is shorter or longer than 12 months are normalised to 12 months (Implementing Reg. 2015/220 annex: https://fadn.pl/wp-content/uploads/2016/07/220_2015_EN_implementing-regulation_eur-lex.europa.pdf). FADN inputs are defined as costs "related to the output of the accounting year" (https://fadn.pl/wp-content/uploads/2025/02/RICC-1750-Standard-Results-v-February-2025.pdf).
- Finding (Azerbaijan): Under the 2019 subsidy rules, farmers submit the electronic declaration on sown areas and perennial plantings "hər il iyun ayının 1-dək" (every year by 1 June). Delivery documents for product subsidy are due "dekabrın 15-dək" (by 15 December), and subsidy lists are published by 25 December each year (https://president.az/az/articles/view/33663). A 2021 news item puts the orchard lump-sum subsidy window at 1 February to 31 May 2021 and says the orchard sowing subsidy of 700 AZN/ha applies "for the first 4 years since an orchard's planting" (https://www.azernews.az/nation/175371.html). Caveat: these rules may have been amended since 2019/2021. Not verified for 2026.
- WHY (from sources):
  - Crop cycles do not fit the fiscal year, so costing needs its own crop-cycle calendar (Folio3/D365).
  - Crop year and calendar or fiscal year are "very different things", and tying operations to the crop year gives the "true breakeven" (Traction).
  - Regulators need a per-commodity period for insurance and marketing (CFR).
  - SAP ties season to planning ("how many fields of a specific crop should be grown in the next season").
- Interpretation:
  - Three different "years" exist side by side: (a) fiscal/tax year for the ledger; (b) regulatory/subsidy years, which are purpose-specific and calendar-oriented in AZ and the EU; (c) a crop/cost year, which is crop-specific and owned by management accounting.
  - No source ties the costing season to the subsidy calendar. The costing season is a management-accounting construct.
  - The strongest real-world pattern is: season = entity with crop + start + end (SAP), or crop year = label on field × crop (Traction). Season as a farm-level start date only is the small-farm pattern (Farmbrite), and it already breaks for perennials.
- NOT FOUND:
  - An EU primary-law definition of "claim year" as a calendar year (checked Delegated Reg. 640/2014 Art. 2: not there; Law Insider only shows UK legislation "a period of 12 months beginning with 1 January": https://www.lawinsider.com/dictionary/claim-year).
  - Microsoft first-party docs for a "crop year" feature in Business Central (none; only partner blogs and ISVs).
  - Agrivi help-center documentation on how its season object is stored (only marketing blogs).
- Confidence: high that the crop-specific season is the dominant pattern and that crop year is independent of the fiscal year. Medium on Azerbaijani subsidy dates (possibly superseded).

---

## Q2 — How is the season END set? Manual close, automatic after last harvest, or a predefined date pair?

- Finding (predefined date pair): SAP seasons are created "by providing dates" (Start Date, End Date). Dates can be edited later with a warning. Status is expressed as "open seasons". (SAP PDF above)
- Finding (predefined rolling window plus manual completion): Farmbrite ends the season automatically 364 days after the account-level start. Individual plantings can be ended manually with "Mark Complete". Perennials stay current "until you mark them complete". The docs describe no automatic completion at harvest. (https://help.farmbrite.com/help/season-start ; https://help.farmbrite.com/help/completing-plantings)
- Finding (predefined calendar end per crop): Crop insurance fixes calendar end dates per crop (apple Nov 5, peach Sep 30), "or such other date as specified in the Special Provisions" (CFR URLs in Q1).
- Finding (manual close with preconditions and reopen), from the analogous ERP mechanism: A Business Central inventory period is closed by a user action, and only if (a) there are no open outbound entries and (b) "The cost of all items was adjusted" (Adjust Cost batch job). A test report runs first. Closed periods can be reopened, and "Reopening a period also reopens all inventory periods with ending dates later than the period you reopen." (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-to-work-with-inventory-periods)
- Finding (harvest is not the economic end):
  - Conservis: the crop year spans activities "through harvest, to the time when you sell the crop", up to 18 months (snippet only; see Q1).
  - GlobalG.A.P.: "If the certification body (CB) audit is done during the harvest season, mass balance data from last year's harvest may be reviewed" (https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FV_v6_0_Sep22_en.pdf , FV-Smart 08.02). The harvest-year cycle is the unit of reconciliation, and it is reconciled after the harvest ends.
- Finding (post-harvest costs belong to the harvested crop in practice):
  - UC Davis apple study charges "Post Harvest Operations" (removing unharvested fruit, checking irrigation) in the same production-year cost table. It discounts their interest "back to the last harvest month", even though the operations are done "to help prevent overwintering diseases and pests for the next season's crop" (UC Davis apple URL).
  - AccountingTools, summarising US practice for crops: "Some costs associated with growing crops are not incurred until after the harvest ... These costs should be accrued and allocated to the harvested crop." (https://www.accountingtools.com/articles/accounting-for-crops)
- WHY:
  - Predefined dates support planning and filtering (SAP).
  - Manual close with preconditions protects valuation integrity: costs must be fully adjusted first (BC).
  - Automatic end-of-window closing is simple, but it breaks for perennials (Farmbrite's exception).
  - Harvest is a poor end-trigger because post-harvest work, late invoices and sales continue after it (Conservis, UC Davis, AccountingTools).
- Interpretation:
  - The evidence favours a planned date pair per crop plus an explicit, user-confirmed "close" step with preconditions (all harvest recorded, pending invoices posted), and a controlled reopen.
  - An automatic close on "last harvest" has no precedent in the sources, and it conflicts with the post-harvest-cost practice above.
- NOT FOUND: any FMS or ERP that closes a season automatically when the last harvest is recorded.
- Confidence: medium-high that planned dates plus manual close is the norm. High that auto-close on harvest has no precedent in what I found.

---

## Q3 — Cost posted after the season is closed: period lock vs crop-year boundary. Same mechanism or two axes?

Hypothesis tested: "the lock is a MONEY period; the season is a COST period".

- Finding (two calendars at once): "Cost accounting supports its own calendar. So a wheat-crop cost report runs October to July regardless of when the fiscal year closes. Financial statements still close on the fiscal calendar." (Folio3 D365 guide: https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/)
- Finding (money lock is purely date-based): BC posting periods (Allow Posting From/To) "specify when users can post to the general ledger". They work at company, user and journal-template level. The doc frames them as a tool "When you're closing an accounting period". (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-specify-posting-periods)
- Finding (a late cost is still attributed to the old cost object, but posted in the open period): In BC cost adjustment, "The new adjustment and rounding value entries have the posting date of the related invoice. Exceptions are if the value entries fall in a closed accounting period or inventory period or if the posting date is earlier than the date in the Allow Posting From field ... the batch job assigns the posting date as the first date of the next open period." Cost adjustment "updates the cost of goods sold (COGS) for historic sales entries". A freight invoice posted Feb 10 adjusts the Jan 15 sale's cost. (https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment)
- Finding (crop year chosen on the transaction, not taken from its date):
  - Traction: when allocating, users "Select 2021 for the year and make your crop selection" (https://success.tractionag.com/knowledge/how-do-i-allocate-expenses-to-multiple-years-farm-equipment).
  - CenterPoint Accounting for Agriculture: "You will be asked for the production year every time you run this allocation definition" (https://redwingsoftware.com/home/how2/agriculture/content/management-accounting.htm).
- Finding (accounting standard view): under US GAAP practice, growing-crop costs are accumulated until harvest, and post-harvest costs are "accrued and allocated to the harvested crop" (https://www.accountingtools.com/articles/accounting-for-crops). SOP 85-3 (source of ASC 905): "All direct and indirect costs of growing crops should be accumulated and growing crops should be reported at the lower of cost or market" (quoted at https://www.masa.ag/farm-management-software-blog/bid/108285/accounting-for-agricultural-inventories ; SOP record: https://egrove.olemiss.edu/aicpa_sop/7/).
- Finding (correcting closed periods): IAS 8 says a change in an estimate "is recognised prospectively ... in the period of the change". Material prior-period errors are corrected "retrospectively by restating the comparative amounts". (https://www.ifrs.org/issued-standards/list-of-standards/ias-8-accounting-policies-changes-in-accounting-estimates-and-errors/)
- WHY:
  - The ledger lock protects reported financial statements, so no new money may land in a closed month.
  - The cost object (crop year, production order, sale) is about economic attribution. It must still receive late costs, or unit cost is wrong (BC's stated purpose: "correct inventory valuation").
- Interpretation: The hypothesis is CONFIRMED by the sources.
  - The fiscal/posting lock (money axis: WHEN the entry hits the books) and the crop season (cost axis: WHICH crop cycle bears the cost) are independent axes. Mature systems keep them apart: separate calendars in D365, a posting-date shift that keeps the cost link in BC, a user-chosen crop year in Traction and CenterPoint.
  - The two axes interact in one way: a late cost for a closed season is posted with a date in the open money period, but it is tagged to the closed season.
- NOT FOUND: an agricultural FMS that treats "season closed" as a hard posting block, i.e. refuses any cost for a closed crop year.
- Confidence: high.

---

## Q4 — Backdated transactions inside a closed season: which season, document date or active season? Is retro change of an old cost/kg accepted?

- Finding (BC): The adjustment keeps its link to the original transaction. It only moves to the next open date if the original date is closed. It changes the historic COGS amount. (https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment)
- Finding (BC): For average-cost items, "Cost is forwarded by applying the costs to value entries with a later valuation date". The automatic-adjustment horizon is configurable (Day/Week/Month/Quarter/Year/Always); shorter horizons mean "unit costs may be less accurate". (same URL)
- Finding (farm software): the crop/production year is an explicit field chosen by the user (Traction, CenterPoint; URLs in Q3). It is not derived from the document date or the "active" season.
- Finding (Traction): an inventory adjustment for a selected crop year shows "the number of Field Records that would be impacted for the selected Crop Year". Carry-over lets the user "Make any adjustment to the Carry Over Unit Cost". (https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction)
- Finding (standards): IAS 8 treats estimate changes prospectively and material errors retrospectively (URL in Q3). Crop costs accrue to the crop they relate to, including post-harvest ones (AccountingTools, Q3).
- WHY:
  - Attribution follows economic cause (which crop the cost relates to), not the entry date.
  - The ledger date follows lock rules.
  - Retro changes to old unit cost are accepted in actual-costing systems because valuation accuracy is the goal (BC). They go through the current open period so closed statements stay unchanged.
- Interpretation:
  - Deriving the season from the document date (a date falling inside a closed season) is not what the sources do. Explicit tagging, with a date-based default, is the norm.
  - Letting a late cost change a closed season's cost/kg is accepted practice, provided it is (a) visible (audit trail, "impacted records" warning) and (b) posted in an open money period.
- NOT FOUND: a farm-specific source that states a rule like "a backdated cost defaults to the season active at posting time".
- Confidence: medium-high.

---

## Q5 — Overhead allocation in multi-crop farms. Is harvest-weight share known to distort?

- Finding (USDA ERS, official methodology): general farm overhead, taxes and insurance are allocated "to each commodity based on its relative contribution to total farm operating margin (i.e. value of production minus operating costs)". Before that, they were "allocated by relative value of production". (https://ers.usda.gov/data-products/commodity-costs-and-returns/documentation) The milk documentation gives the reason: these costs "cannot be directly attributed to a single farm enterprise" but must be paid by all enterprises (https://www.ers.usda.gov/data-products/milk-cost-of-production-estimates/documentation). The ERS/NASS presentation lists "Allocating whole-farm expenses: Rules are specified to allocate general farm business expenses" as a separate estimation step (https://www.fao.org/fileadmin/templates/ess/ess_test_folder/Workshops_Events/production_cost/McBride_The_USDA_Commodity_Costs_and_Returns__CAR__Estimation_Project.pdf).
- Finding (AAEA handbook reasoning, via EU FACEPA / FADN research): the two common methods are allocation "on the basis of gross value of farm production" and "on the basis of other allocated costs".
  - Value-based: "enterprises are impacted relative to their importance to overall farm profit" and enterprise decisions stay "neutral to general farm overhead". When an enterprise has a negative margin, "this method creates a mathematical problem". The fix is to use long-term expected gross margins.
  - Other-allocated-costs: can make high-variable-cost products look unprofitable.
  - Overhead allocations "in any case, are implemented in an arbitrary manner". Using arbitrary percentages of direct costs "causes distortions", and "when multiple products share common costs, there is a danger of one product subsidising another".
  - Land cost is usually split "on the basis of how much land each enterprise uses".
  - (all: https://rica.crea.gov.it/download.php?id=762 , FACEPA D1.1, 2008)
- Finding (FAO Handbook on Agricultural Cost of Production Statistics):
  - There is "no 'true' or 'false' way" to allocate. The algorithm must be uniform and transparent.
  - For overhead "such as some utilities, general business expenses, property taxes and insurance, it is generally accepted that these expenses be allocated based on the relative contributions to the whole farm net margins. If net margins are not available, gross margins or gross commodity receipts can be used."
  - Table 5.1 lists "Production quantity" as an allocator only for fertiliser and plant-protection inputs, with the restrictive assumption "Same application rate/yield across crops". It lists "Production value" for buildings with the caveat "Price differences may not reflect differences in the use of the building".
  - (https://openknowledge.fao.org/server/api/core/bitstreams/b8bacbd8-83c7-4b4f-adb4-7024d7d6b4f8/content , section 5.3)
- Finding (UK Farm Business Survey): "overhead" general farming costs are apportioned "based upon output levels". Land and property costs, including rent, are apportioned "based upon Gross Margins". The survey also says "it would be unlikely that any methodology ... would achieve definitively accurate results". (https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/423700/fbs-fixedcostmethod-23apr15.pdf)
- Finding (extension orchard budgets all use area):
  - UC Davis: cash overhead is "assigned to the whole farm ... In most cases costs are apportioned based on the number of crops produced per acre per year" (UC Davis apple URL).
  - WSU: fixed costs "will generally be calculated for the whole farm enterprise and allocated on a per-acre basis" (WSU Honeycrisp URL).
  - Oregon State: shared labour housing costs are "allocated across the 70 acres of orchard" (OSU URL).
- Finding (farm-management guidance):
  - Iowa State: overhead can be allocated "at the same proportion as all other costs", "in the same proportion as each enterprise's contribution to gross revenue", or by "some other logical formula". Machinery is allocated per acre, labour by time spent. Enterprise analysis "does not identify or value any complementary or detrimental interactions between enterprises." (https://www.extension.iastate.edu/agdm/wholefarm/html/c6-34.html)
  - Peoples Company uses a per-acre value "across all the acres in the operation" (https://peoplescompany.com/blog/farm-overhead-costs-accounting-for-the-full-picture).
- Finding (software):
  - CenterPoint offers "Per Acre", "Per Head", "Operations Per Acre", "Formula" (https://redwingsoftware.com/home/how2/agriculture/content/management-accounting.htm).
  - Harvest Profit offers "Per Acre, Total Amount or Per Unit Amount", with per-unit meant for production-based expenses such as per bushel (https://docs.harvestprofit.com/article/101-add-overhead-expenses).
  - Business Central cost accounting supports static bases ("square footage or an established allocation ratio") and dynamic bases ("number of employees ... sales revenue ... throughout a certain time period"), with date filters (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-define-and-allocate-costs).
  - The Folio3 D365 guide uses "acres as the statistical measure" for shared field inputs (Q1 URL).
- Finding (joint-cost theory on physical measures): the physical-measure method "allocates cost by the weight, volume ... You're not weighting the cost allocation based on sales value", so a low-value product carries the same per-unit cost as a high-value one (https://www.dummies.com/article/business-careers-money/business/accounting/general-accounting/two-joint-cost-allocation-methods-in-cost-accounting-164988/).
- WHY, summarised from sources:
  - Area: simple and stable. Correct for land-driven costs (rent, land tax, guarding by area).
  - Margin or value: overhead is "paid" by each enterprise in proportion to its economic contribution, and enterprise choice does not change total overhead (AAEA, ERS). Weakness: negative margins, and cost depends on price.
  - Output value (UK FBS): proxies resource use for mixed businesses.
  - Weight: acceptable only where the input really scales with tonnage (FAO's "same yield" assumption). Otherwise it ignores economic value.
- Interpretation (mine, labelled):
  - Weight share for general overhead has no support in any authoritative methodology I found. ERS, AAEA, FAO and UK FBS use margin, value or output. Extension orchard budgets use area.
  - In an apple + peach (+ cherry) orchard, the high-tonnage crop (apple) would absorb a large share of rent, security and admin. That lowers the apparent cost/kg of low-yield, high-value crops and raises it for apples. The FAO "same yield across crops" assumption is exactly what fails here.
  - Margin-based allocation is circular for a cost-price tool, because cost/kg becomes a function of selling price. That is fine for profitability ranking, bad for pricing floors.
  - Practical implication: allocation base per cost category (area for land/security, hours for labour, margin or area for admin), user-selectable and shown transparently. FAO: "make transparent the one that has been used".
- NOT FOUND:
  - A study that specifically measures distortion from harvest-weight allocation in multi-crop orchards.
  - Time or pro-rata by days as a recommended overhead key. BC offers date-filtered dynamic bases. FAO mentions "time/days of use" only for machinery and labour.
  - EU FADN itself allocating overheads to crops. FADN is whole-farm; crop cost needs extra allocation keys (FACEPA).
- Confidence: high for the ERS, FAO and extension practices. High that weight-based allocation lacks methodological support. Medium on the magnitude of distortion (my inference).

---

## Q6 — Is a closed season's cost frozen (snapshot/standard) or recalculated live?

- Finding (live actual cost, even across closed periods): BC cost adjustment keeps forwarding late costs to historic outbound entries and posts them in the next open period. Microsoft recommends running adjustment "as often as possible" so unit costs stay accurate (https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment).
- Finding (close gate): a BC inventory period can only be closed after all costs are adjusted, and reopening cascades to later periods (https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-to-work-with-inventory-periods).
  - Interpretation: "closed" means "values finalised unless explicitly reopened". It is not a separate stored snapshot.
- Finding (period-end actual price): SAP Material Ledger values goods movements at a standard price during the period. At period end it calculates the actual "Periodic Unit Price" and revalues inventory or posts to accruals (https://erpcorp.com/sap-controlling-blog/actual-costing-with-sap-material-ledger).
- Finding (frozen standard): Oracle JD Edwards frozen costs are updated "at the beginning of a new fiscal year". Updates follow a cascade (cost component, item cost ledger, item ledger, journal entry) to keep "integrity between the Item Ledger and the Account Ledger" (https://docs.oracle.com/cd/E26228_01/doc.93/e21775/ch_ud_frz_costs.htm).
- Finding (farm FMS marketing emphasises live):
  - Agrivi: "costs accumulate at the block level in real time" (https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/).
  - Harvest Profit: "Track your Cost of Production and Profitability Year-Round" (https://www.harvestprofit.com/).
- Finding (standards): IAS 8 allows no silent restatement of closed statements. Estimates change prospectively; material errors are restated retrospectively with disclosure (Q3 URL).
- Finding (published cost studies are fixed-year snapshots): UC Davis keeps "Archived studies" (UC Davis apple URL). ERS series carry "Last Updated / Next Update" dates (https://www.ers.usda.gov/data-products/commodity-costs-and-returns).
- WHY:
  - Freeze (standard or frozen cost): stable basis for pricing and decisions, a clean audit trail, and ledger integrity.
  - Live (actual cost): late invoices and item charges are normal, and an unadjusted cost is wrong (BC).
  - Middle path (SAP): provisional during the period, final at close.
- Interpretation:
  - The sources point to "live until closed, then final, with a controlled reopen". Any late change goes through an open period and is visible.
  - A separate snapshot table is optional. It is useful only if the product needs "as reported at close" vs "as of today" comparisons.
- NOT FOUND: an agricultural FMS that documents storing a frozen snapshot of season cost/kg at close.
- Confidence: medium.

---

## Q7 — Season archive and crop-year comparison: MVP or later?

- Finding: SAP's Field Planning and History app shows "current, previous, and planned seasons in one view" and supports historical data on crops, varieties, fields and seasons (SAP PDF, 1.1.3).
- Finding: Farmbrite moves completed plantings to a "History" tab while keeping them in "Planting Year" and "Harvested" tabs (https://help.farmbrite.com/help/completing-plantings).
- Finding: Harvest Profit markets "Compare profitability year over year" (https://www.harvestprofit.com/). Croptracker markets "Track yield patterns over time" (https://www.croptracker.com/product/farm-management-software/harvest-yield-records.html).
- Finding: Agworld customer McNab Orchards reports "greater understanding of their cost of production and the margins they are achieving per variety" (https://www.agworld.com/eu/resources/customers/mcnab-orchards/).
- Finding: the FAO handbook stresses comparability: costs and revenues must "refer to the same time period, such as the typical growing year or the calendar year", with inflation adjustment for cross-year comparison (FAO URL, section 5.2).
- WHY: growers use season comparison to choose blocks and varieties and to plan the next season (Agrivi: "this season's harvest data feeds directly into next season's planning", Agrivi block-level URL).
- Interpretation:
  - Comparison reports are standard in mature products.
  - The real prerequisite for them is the data model: a season must be a first-class key on costs and harvests from day one. The report itself can come later. If the season key is missing at launch, historical data cannot be compared afterwards without re-tagging.
- NOT FOUND: any source that classifies crop-year comparison as MVP vs later-phase.
- Confidence: medium on "common feature". Low on MVP timing (no data).

---

## Q8 — Migration: starting mid-season (opening balances, growing-crop WIP)

- Finding (Traction):
  - Initial input inventory: "Enter January 1st for the appropriate Crop Year".
  - Year-end carry-over: select the source crop year, choose inputs, "Make any adjustment to the Carry Over Unit Cost". (https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction)
  - Prior-year harvested crop: "add the crop year 2021" to fields and enter a harvest record dated at entity start. Because "Traction is currently cash based accounting, the harvest inventory values will not be reflected in your balance sheet." (https://success.tractionag.com/knowledge/how-do-you-enter-initial-harvested-crop-inventory-from-the-previous-year)
- Finding (valuation of growing crops at opening): Iowa State: "Growing crops generally should be given a value equal to the costs of production already incurred." Prepaid expenses are an asset "only if you have already paid for it". (https://www.extension.iastate.edu/agdm/wholefarm/html/c3-20.html) Accrual adjustments exist because products are sold in a different year from when they were produced; they allocate prepaid inputs "to the proper accounting year" (https://www.extension.iastate.edu/agdm/wholefarm/html/c3-26.html).
- Finding (EU FADN): the balance-sheet item "2010. Biological assets -- plants" means "Values of all plants that have not been harvested yet (all permanent and standing crops)". "Opening valuation ... has to be equal to the closing valuation of the previous year." (FADN Reg. 2015/220 URL)
- Finding (US GAAP lineage): SOP 85-3 requires accumulating "All direct and indirect costs of growing crops" (MASA URL). So a correct opening WIP includes labour and indirect costs, not only inputs "in the ground". MASA criticises the input-only "Investment in Growing Crops" shortcut.
- Finding (IFRS): bearer plants go under IAS 16, but "The produce growing on bearer plants will remain within the scope of IAS 41" (https://www.ifrs.org/news-and-events/news/2014/06/iasb-issues-amendments-to-ias-16-and-ias-41-for-bearer-plants/). Produce at harvest is measured at "fair value less costs to sell", and that becomes IAS 2 cost (https://www.ifrs.org/issued-standards/list-of-standards/ias-41-agriculture/ ; https://www.accaglobal.com/gb/en/student/exam-support-resources/dipifr-study-resources/technical-articles/ias-41.html).
- Finding (preproduction/establishment is a separate layer): FAO says preproduction costs run until the crop reaches "a substantial percent of its expected mature yield (usually 70-80 percent)" (citing the AAEA handbook). They are then spread over productive years by depreciation or annuity (FAO URL, section 5.9). WSU treats amortised establishment as a fixed cost from full production (WSU URL).
- WHY:
  - Without an opening balance for costs already incurred, the first season's cost/kg is understated.
  - Farm standards value growing crops at cost incurred (Iowa, SOP 85-3).
  - Under IFRS, growing produce is measured at fair value instead. The management-cost view and the statutory view differ.
- Interpretation:
  - A mid-season start needs an explicit "opening cost-to-date" entry per crop season, tagged as opening, with a note of what it covers. The sources do not describe this as a vendor feature.
  - Establishment/amortisation is a separate layer from seasonal cost and should not be mixed into season opening.
- NOT FOUND: a vendor document describing a "partial crop year" opening wizard with growing-crop WIP.
- Confidence: medium.

---

## Q9 — Does any real system track season dates per VARIETY?

- Finding (SAP): Season carries Crop, not Variety. Variety is an attribute of the Crop Zone and of the Perennial. A Variety record holds a name, description, optional "grow stage pattern" and a genetically-enhanced flag, with no season dates. Once crop zones exist, a perennial's "Crop, Variety, Farm, and Field become read-only". The season hierarchy (parent/sub-season) is the only way to express sub-periods. (SAP PDF, 5.2.4, 5.5.1, 5.5.2)
- Finding (Traction): crop zone = harvest product per field per crop year. No variety-level dates found (Q1 URL).
- Finding (crop insurance): dates are set per crop (apple, peach), not per variety (CFR URLs).
- Finding (variety as a reporting dimension, not a period):
  - Croptracker filters and reports yield "by the farm, field, block, or variety" (Croptracker harvest URL).
  - Hectre tracks "cost per acre, bins per acre, and cost per bin by variety and block" (https://hectre.com/crops/apples/).
  - Agworld: margins "per variety" (Agworld URL).
  - Agrivi: "Each variety has its own spray program, nutrition schedule, and harvest window" (Agrivi block-level URL).
  - InnoVint recommends "tracking grape costs by variety and vineyard block rather than as a single lump-sum input" (https://www.innovint.us/expert-talks/winery-cost-accounting/).
- Finding (variety-level agronomic windows, not cost periods): Tend stores per crop "DTM, harvest windows, plant spacing, and yields" in its crop library (https://www.tend.com/feature/crop-library). Farmbrite crop types hold "harvest attributes" (https://help.farmbrite.com/help/crops-fields).
- Finding (economics): WSU publishes separate budgets per variety (Honeycrisp, and a Cosmic Crisp TB104E listed on the WSU site). Each is still an annual cycle per variety block (WSU URL).
- WHY (interpretation, since sources do not state it):
  - Varieties of one crop share most season-wide costs (sprays, guarding, irrigation) and overlap in time.
  - A variety-level cost period would force splitting shared crop costs by date as well as by key.
  - Vendors keep one season per crop and use variety as a cost-attribution and reporting dimension. Harvest windows per variety serve agronomic planning.
- Interpretation: "Nobody tracks variety-level seasons as cost periods" is the answer the evidence supports. If early and late varieties truly need it, SAP's sub-season-under-crop-season pattern is the closest precedent.
- NOT FOUND: any FMS or ERP with a season start/end per variety used for cost accumulation.
- Confidence: medium-high. This is an absence of evidence across about 10 products, not proof of absence.

---

## Q10 — Harvest to sale linkage: hard lot link or soft? What does GlobalG.A.P. require? What is mass balance?

- Finding (GlobalG.A.P. IFA v6 Smart, FV, traceability FV-Smart 06.01, level Major Must): "A documented identification and traceability system shall allow registered products to be traced back to the registered farm ... and traced forward to the immediate customer (one step forward and one step back). Harvest information shall link a batch or lot to the production records or the farms of specific producers." It also requires records of an annual verification (real or mock recall). (https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FV_v6_0_Sep22_en.pdf) The GFS edition (valid from 6 Aug 2024, replacing v5.4-1-GFS from 1 Jan 2025) has the same wording (https://documents.globalgap.org/documents/240902_IFA_GFS_PCs_FV_v6_0_Aug24_en.pdf).
- Finding (GlobalG.A.P. mass balance, FV-Smart/GFS 08.01 and 08.02, both Major Must):
  - "Sales records are available for all quantities sold for all registered products ... The documents shall demonstrate the consistent balance between the input and the output of products originating from certified and noncertified production processes."
  - "Quantities (including information on volumes or weight) of incoming (including purchased products), outgoing (including reject, waste, pulp, etc.), and stored products ... shall be recorded and a summary maintained ... while accounting for industry acceptable gains and losses. The frequency of the mass balance verification ... shall be done at least annually for each product."
  - "N/A" is allowed for bulk product handed from harvest directly to the buyer, or harvested directly into containers and shipped, with justification.
  - (same two PDFs)
- Finding (GlobalG.A.P. parallel ownership, FV-Smart 07.x, Major Must): products from certified processes must be identifiable and segregated from non-certified ones. A documented final dispatch check is required (Smart PDF).
- Finding (US FSMA 204, for comparison): the FDA Food Traceability List covers cucumbers, herbs, leafy greens, melons, peppers, sprouts, tomatoes, tropical tree fruits and fresh-cut items. Whole fresh apples, peaches and grapes are not on it (https://www.fda.gov/food/food-safety-modernization-act-fsma/food-traceability-list).
- Finding (FMS behaviour is mostly soft):
  - Farmbrite: lot tracking is optional per item ("available on an individual item basis"). Each harvest creates a lot for lot-tracked items. When fulfilling orders you can "save and pick later", and removal follows FIFO. (https://help.farmbrite.com/help/tracking-inventory-in-lots ; https://help.farmbrite.com/help/traceability-from-harvest-to-sale)
  - Traction: harvest loads require crop year, origin/zone, harvest event and storage location. A link to a sale or contract is not described; price per load is informational. (https://success.tractionag.com/knowledge/how-do-i-manage-harvest-loads-and-scale-tickets)
  - Croptracker: the mock recall is keyed on "pack lot number" and traces "back to the harvest, all the way forward to the shipping event". CanadaGAP requires "a Lot ID ... assigned to all market product". (https://www.croptracker.com/blog/the-mock-recall-report-blog.html)
  - Tend: "Organize inventory into specific lots from harvest tasks", "Auto generate unique lot IDs" (https://www.tend.com/feature/farm-inventory-management). Whether lots are mandatory on orders is not stated (https://www.tend.com/feature/produce-traceability-software).
  - Dynamics 365 (partner view): native lot tracking "loses the upstream trace" when product is commingled, so an ISV extension is needed (Folio3 D365 URL).
- WHY:
  - GlobalG.A.P. needs recall capability (one step up and down) and fraud control (sold certified volume must not exceed produced plus purchased), hence traceability plus an annual mass balance.
  - FMS vendors keep the link soft because small farms often sell in bulk or before lots are formalised, and GlobalG.A.P. itself allows N/A for direct-from-field bulk.
- Interpretation:
  - GlobalG.A.P. mass balance = a periodic (at least annual, per product) QUANTITY reconciliation: produced + purchased + opening stock = sold + rejects/waste + closing stock ± accepted losses, split by certified and non-certified status.
  - Mass balance is not a per-transaction lot link. For certified producers, per-lot traceability to the immediate customer is a Major Must. It can be met with lot codes on harvest and dispatch records, not necessarily with a hard foreign key on every sale line.
  - A soft link (warning) plus a mass-balance report per crop season, with an optional hard lot-link mode for GlobalG.A.P.-certified customers, matches both the standard and vendor practice.
- NOT FOUND: an official GlobalG.A.P. glossary definition of "mass balance" (the General Regulations PDF I opened, https://documents.globalgap.org/documents/220929_GG_GR_Rules_for_IP_v6_0_Sep22_en.pdf , has no such entry). The definition above is taken from the control points.
- Confidence: high on GlobalG.A.P. text. Medium on the FMS "soft" generalisation (4 vendors checked).

---

## Surprises (things that should change a designer's mind)

1. The current product model is the small-farm FMS pattern, and even that vendor had to patch it. Farmbrite's account-level season start with no end is the same as the product's farm-level start date. Farmbrite needed a special rule for perennials ("current until you mark them complete"). Mature systems make season a separate entity with crop, start and end (SAP) or a crop-year label per field × crop (Traction). (Q1)
2. Crop year is purpose-specific, and regulators already set different dates for apple vs peach. US crop insurance ends apple coverage Nov 5 and peach Sep 30. Marketing orders, FADN, EU IACS and Azerbaijani subsidies each run their own annual calendars. A costing season should not be derived from the subsidy calendar or the fiscal year. (Q1)
3. Harvest is not the end of the cost season in practice. UC Davis charges post-harvest operations (done for next year's disease control) to the current year and discounts them back to the last harvest month. US crop-accounting guidance says post-harvest costs "should be accrued and allocated to the harvested crop". Conservis says a crop year can run about 18 months to sale. Closing automatically at last harvest and sending new costs to the next season contradicts these practices. (Q2)
4. Weight-based overhead allocation has no methodological backing. ERS/AAEA use operating margin (ERS earlier used value of production). FAO uses net margin, then gross margin or receipts. UK FBS uses output and gross margin. Every extension orchard budget found (UC Davis, WSU, Oregon State) uses acres. FAO explicitly attaches the assumption "same yield across crops" to quantity-based keys. In an apple + peach orchard, weight share pushes overhead onto the high-yield crop. (Q5)
5. The money lock and the cost season are different axes. The hypothesis is confirmed. BC moves the posting date of a late cost into the next open period but still charges it to the original transaction. D365 guidance runs a crop-cycle cost calendar next to the fiscal calendar. Farm tools make the user pick the crop year explicitly. (Q3, Q4)
6. Nobody tracks variety-level seasons as cost periods, in any product checked. Variety is a cost and reporting dimension (Hectre, Croptracker, Agworld, InnoVint) and an agronomic harvest window (Tend). SAP puts variety on the crop zone, not the season. The closest precedent for early/late varieties is SAP's sub-season under a crop season. (Q9)
7. GlobalG.A.P. "mass balance" is an annual quantity reconciliation, not a lot foreign key. A hard harvest-to-sale link is not strictly what the standard asks. Traceability one step up and down is a Major Must for certified producers. Whole apples and peaches are not on the US FSMA 204 list. (Q10)
8. "Closed" in mature ERPs is a gate with preconditions plus a reopen, not a frozen copy. BC closes an inventory period only after all costs are adjusted, and reopening cascades to later periods. Values stay live until then. (Q2, Q6)

---

## Source list (all opened in this session)

Standards, regulation, official methodology
1. https://ers.usda.gov/data-products/commodity-costs-and-returns/documentation
2. https://www.ers.usda.gov/data-products/milk-cost-of-production-estimates/documentation
3. https://www.ers.usda.gov/data-products/commodity-costs-and-returns
4. https://www.fao.org/fileadmin/templates/ess/ess_test_folder/Workshops_Events/production_cost/McBride_The_USDA_Commodity_Costs_and_Returns__CAR__Estimation_Project.pdf
5. https://openknowledge.fao.org/server/api/core/bitstreams/b8bacbd8-83c7-4b4f-adb4-7024d7d6b4f8/content (FAO Handbook on Agricultural Cost of Production Statistics)
6. https://rica.crea.gov.it/download.php?id=762 (FACEPA D1.1, Cost of production: definition and concept, 2008)
7. https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/423700/fbs-fixedcostmethod-23apr15.pdf
8. https://fadn.pl/wp-content/uploads/2016/07/220_2015_EN_implementing-regulation_eur-lex.europa.pdf
9. https://fadn.pl/wp-content/uploads/2025/02/RICC-1750-Standard-Results-v-February-2025.pdf
10. https://agriculture.ec.europa.eu/common-agricultural-policy/financing-cap/assurance-and-audit/managing-payments_en
11. https://www.legislation.gov.uk/eur/2014/640/article/2
12. https://www.lawinsider.com/dictionary/claim-year
13. https://www.ifrs.org/news-and-events/news/2014/06/iasb-issues-amendments-to-ias-16-and-ias-41-for-bearer-plants/
14. https://www.ifrs.org/issued-standards/list-of-standards/ias-41-agriculture/
15. https://www.ifrs.org/issued-standards/list-of-standards/ias-8-accounting-policies-changes-in-accounting-estimates-and-errors/
16. https://www.accaglobal.com/gb/en/student/exam-support-resources/dipifr-study-resources/technical-articles/ias-41.html
17. https://www.standardshub.in/usgaap/asc905/
18. https://egrove.olemiss.edu/aicpa_sop/7/ (AICPA SOP 85-3 record)
19. https://www.masa.ag/farm-management-software-blog/bid/108285/accounting-for-agricultural-inventories
20. https://www.accountingtools.com/articles/accounting-for-crops
21. https://www.accountingtools.com/articles/crop-development-costs
22. https://www.law.cornell.edu/cfr/text/7/457.8
23. https://www.law.cornell.edu/cfr/text/7/457.158
24. https://www.law.cornell.edu/cfr/text/7/457.153
25. https://www.law.cornell.edu/cfr/text/7/930.4
26. https://www.irs.gov/publications/p225
27. https://www.fda.gov/food/food-safety-modernization-act-fsma/food-traceability-list
28. https://documents.globalgap.org/documents/220929_IFA_Smart_PCs_FV_v6_0_Sep22_en.pdf
29. https://documents.globalgap.org/documents/240902_IFA_GFS_PCs_FV_v6_0_Aug24_en.pdf
30. https://documents.globalgap.org/documents/220929_GG_GR_Rules_for_IP_v6_0_Sep22_en.pdf
31. https://www.globalgap.org/news-and-press/us-ifa-v6-national-interpretation-guideline-published/
32. https://president.az/az/articles/view/33663 (AZ subsidy rules, 2019)
33. https://www.azernews.az/nation/175371.html

University extension / cost studies
34. https://coststudyfiles.ucdavis.edu/uploads/pub/2023/11/13/2023organicapplesccfullfinal-nov23.pdf
35. https://coststudyfiles.ucdavis.edu/uploads/cs_public/90/2f/902faeaa-5024-413d-92dd-927002909580/peachesvs09.pdf
36. https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB106E_2024-Honeycrisp-Enterprise-Budget.pdf
37. https://appliedecon.oregonstate.edu/sites/agscid7/files/oaeb/pdf/aeb0066.pdf
38. https://www.extension.iastate.edu/agdm/wholefarm/html/c6-34.html
39. https://www.extension.iastate.edu/agdm/wholefarm/html/c3-20.html
40. https://www.extension.iastate.edu/agdm/wholefarm/html/c3-26.html

ERP / accounting systems
41. https://learn.microsoft.com/en-us/dynamics365/business-central/design-details-cost-adjustment
42. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-specify-posting-periods
43. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-how-to-work-with-inventory-periods
44. https://learn.microsoft.com/en-us/dynamics365/business-central/finance-define-and-allocate-costs
45. https://erpsoftwareblog.com/2026/07/dynamics-365-farm-accounting-configuration/ (Folio3, Microsoft partner blog)
46. https://erpsoftwareblog.com/2026/08/dynamics-365-grower-accounting-configuration/ (Folio3; nothing usable on crop year)
47. https://help.sap.com/doc/af8091a86fba483990e77ca3c7472228/SHIP/en-US/dddd8ddce4364f02902f26f17550440b.pdf (SAP Intelligent Agriculture user guide, 2026-09-08)
48. https://erpcorp.com/sap-controlling-blog/actual-costing-with-sap-material-ledger
49. https://docs.oracle.com/cd/E26228_01/doc.93/e21775/ch_ud_frz_costs.htm
50. https://redwingsoftware.com/home/how2/agriculture/content/management-accounting.htm (CenterPoint)

Farm management software
51. https://tractionag.com/
52. https://www.tractionag.com/role/advanced-farm-management
53. https://www.tractionag.com/blog/essential-farm-accounting-terms-explained
54. https://success.tractionag.com/knowledge/how-do-i-allocate-expenses-to-multiple-years-farm-equipment
55. https://success.tractionag.com/knowledge/how-do-i-set-up-crop-year-zone-management-in-traction
56. https://success.tractionag.com/knowledge/how-do-i-manage-harvest-loads-and-scale-tickets
57. https://success.tractionag.com/knowledge/how-do-i-enter-initial-or-carryover-product-inventories-into-traction
58. https://success.tractionag.com/knowledge/how-do-you-enter-initial-harvested-crop-inventory-from-the-previous-year
59. https://success.tractionag.com/knowledge/how-do-i-deal-with-transactions-from-2020-posting-in-2021 (opened; nothing usable)
60. https://conservis.ag/why-a-comprehensive-cost-of-production-is-critical-on-farm/ (301 redirect; snippet only)
61. https://help.farmbrite.com/help/season-start
62. https://help.farmbrite.com/help/completing-plantings
63. https://help.farmbrite.com/help/crops-fields
64. https://help.farmbrite.com/help/traceability-from-harvest-to-sale
65. https://help.farmbrite.com/help/tracking-inventory-in-lots
66. https://www.tend.com/feature/crop-library
67. https://www.tend.com/feature/farm-inventory-management
68. https://www.tend.com/feature/produce-traceability-software
69. https://www.croptracker.com/blog/the-mock-recall-report-blog.html
70. https://www.croptracker.com/product/farm-management-software/harvest-yield-records.html
71. https://www.agrivi.com/blog/digital-agriculture/specialty-crop-farm-management-block-level-data/
72. https://www.agrivi.com/blog/cost-per-hectare-calculation-farm-management-fms/
73. https://www.agrivi.com/blog/farm-management-with-understanding-of-growing-period-occurrence/ (opened; no cost-season content)
74. https://docs.harvestprofit.com/article/101-add-overhead-expenses
75. https://docs.harvestprofit.com/article/154-faq (opened; no crop-year content)
76. https://www.harvestprofit.com/
77. https://www.agworld.com/eu/resources/customers/mcnab-orchards/
78. https://hectre.com/crops/apples/
79. https://www.innovint.us/expert-talks/winery-cost-accounting/
80. https://agtech.folio3.com/crop-management-software/agronomy-management/
81. https://uncommonfarms.com/blog/specialty-crop-accounting/
82. https://peoplescompany.com/blog/farm-overhead-costs-accounting-for-the-full-picture
83. https://www.dummies.com/article/business-careers-money/business/accounting/general-accounting/two-joint-cost-allocation-methods-in-cost-accounting-164988/

Attempted but not readable (not used as evidence): msdynamicsworld.com (403), academy.granular.ag (DNS), agbizdev.cosine.oregonstate.edu AAEA ch. 9 (DNS), ageconsearch AAEA handbook (403), SFASU SOP 85-3 paper (403), eGrove SOP 85-3 PDF (403), MSU FFSC guidelines PDF (blocked), extension.psu.edu cost calculator (405), azertag.az (403), web.archive.org (blocked).
