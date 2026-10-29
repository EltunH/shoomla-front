# Findings — N7 season model (Agromanager live, 2026-09-22)

## No season object anywhere [live]
- Teelt (cultivation) edit form: only `PlantDate` (Əkin Tarixi). No end date field, no season, no year.
- Teelt detail header: "KULTİVASİYA TARİXİ 01/01/2020 - Bu gün" (open-ended lifetime, same as agri).
- Teelt end is set via delete dialog: `/Spraybook/Teelt/Delete/2?date=X&setEndDate=True` (end date, keep history) vs `setEndDate=False` (full delete). NL prompt: "Alle behandelingen na deze datum kunnen niet meer deze teelt bevatten." Also `FollowUpCultivationV2/2?date=&GewasID=&PlantsystemID=` (successor cultivation). -> only close-then-block mechanism = cultivation LIFETIME end.
- Full settings list (164 labels, /MyCompany/Instellingen): no crop year, season, period close, cost price, allocation key setting.
- Keyword sweep afsluit/afgesloten/vergrendel/heropen/archief/jaarafsluiting/definitief: zero. Only document-level "Voltooien" ("Opslaan en voltooien" on delivery notes, treatments, lots).
- Period = global per-module user filter `#btnPackPeriodFilter`, cookie `PeriodeFilterPreset_{pack}`; dialog "Dövr seçin: 2023 2024 2025 2026 2027 | Bu gün | Son 30 gün | Bu ay | Bu rübdə" + fromDateFilter/toDateFilter. Default 01/01/2026-31/12/2026.
- Yield per cultivation: `/Spraybook/Teelt/GetYieldBarChartData/2` -> yieldsPerYear [{Year:2022..2026, TotalWeight, TotalCrates}] (2026: 2400 kg, 8 crates). Activity data Period "01/01/2026 - 01/01/2027". Calendar-year buckets.
- Settings: "Levering: jaarnummer (leeg = huidig jaartal)" = empty -> year is only a document-numbering prefix (INV/2026/0001, MIX/2026/0001, SOL/2026/0001).

## Accounting is external [live]
- Settings 7. Facturatie: "Exact Online: Facturen inboeken?" = Ja; "factuur inboeken als?" = "Order (Verkoopboeking)"; "Exact Online: contact aanmaken indien onbestaand?". Payment term 30. Currency EUR. -> GL / period lock lives in Exact Online, not Agromanager.

## Harvest [live]
- Harvest registration `/Harvest/Ongesorteerd/CreateVracht`: teler, CustomerID, Date, **Pluk** (pick nr, default 1), PersonResponsible, **VarieteitID*** (required), TeeltID, TagID, FustType/Fust, Amount, ColliAmount, IsExactWeight (Dəqiq/Haqqımızda=estimated), Weight. No season/year field.
- Setting "Oogstregistratie: Aantal plukken" = 3.
- Harvest estimate `/Harvest/Oogstschatting/Create` (Ton/Ha) and `/CreateTelling` (fruit count): **per variety** (VarieteitID*), applies to that variety's cultivations; TonPerHa*; GewichtPerVerpakking; **Pluks[0..2].Percentage + ExpectedDate** (1st/2nd/3rd pick %, expected pick date). Setting: expected pick date required = Ja; storage term required = Ja. -> variety-level HARVEST WINDOW exists, not variety-level cost season.
- Estimate list filtered by period: "Seçilmiş dövr ... (01/01/2026 - 31/12/2026)".

## Cost reporting [live]
- Financial overview `/Spraybook/Report/FinancialOverviewSpraybookReport`: tabs Periode/Voorraad; StartDate/EndDate (default calendar year), gross/net area, crop/variety tree, treatment types, PDF/Excel. Async -> stored document.
- Excel content: one sheet per cultivation ("BECƏRMƏ - AZ ALMA 1"): product group | product | qty | price EUR | qty/ha | price/ha. Only product (spray) costs. No overhead, no labour, no harvest weight, no cost per kg.
- Test: backdated treatment 01/03/2026 accepted silently (no warning). New report qty 29 208.25 (= 1.75 + 29 206.5), per ha 25.0. Old generated doc #4 still 1.75 -> live recalculation, generated files are frozen snapshots.
- Invoicing analysis `/Invoicing/FacturatieOrdersAnalyse`: From/To (calendar default), column groups Orders/Fruit/Sorting/Delivery/Invoicing/Time/Total/Price per KG.

## Time / allocation [live + secondary]
- Group time registration `/TimeRegistration/Uurregistratie/Create?Group=True`: ActiviteitModuleID = Teelten / Percelen / Sorteerlot / Leveringsbon / **Geen**; TeeltIDs multi-select; PerceelIDs multi-select. Start/End/Break.
- Area-proportional split of hours across selected fields: from AM8 video transcript (agri wiki research 2026-08-12), NOT verified live (tenant has one selectable cultivation). GetActivityData returns TotalHoursPerUnit (hours per ha).
- "Geen" category = time tied to no object -> overhead labour stays unallocated.

## Harvest -> sale link [live]
- Export delivery note `/ColdStorage/Leveringsbon/CreateExport`: header only (Date, Afzender*, Klant*, Transporteur, Opdrachtgever, Referentie, plates).
- Loading step `/Invoicing/Leveringsbon/EditUitvoer/2`: blocks Unsorted loaded / Sorted loaded / Empties loaded; lines added only via `/Invoicing/CodeFilter?...AllowCodesFromStock=True` — "Selecteer Codes (01/01/2026-31/12/2026)", filter sources: Harvest registration / Cold rooms / Post-harvest treatments / Delivery notes / Stock / Grower. Source list showed INV/2026/0001 (Elstar, AZ Alma 1, pick 1, 8 of 10 activated).
- Setting "Levering: Vrije tekstinvoer mogelijk" = Nee (free-text lines disabled; escape hatch exists but off).
- Setting "Los ingevoerd zonder leveringsbon meetellen in saldo rapport" = Ja.
- Third-party fruit enters via incoming delivery note (Invoer, e.g. Tack Fruit) -> becomes stock codes -> sellable. Sale without registered stock impossible; sale without OWN harvest possible via receipt.
- Sales order `/Invoicing/FacturatieOrders/Create?type=SaleOrder`: FruitTypeId (sorted/unsorted/empties), OrderReferenceTypeId split per (None / Delivery note / Sorting lot / Execution date), grouping by variety/size/class/teelt/grower/packaging/certificate/origin. Sale order is built from delivery notes / lots.
- Invoice status tracking: /Invoicing/LotStatus, /Invoicing/LeveringStatus (order status, invoice status "Wachten").

## Migration [live]
- Opening fruit stock: `/Harvest/StockCorrectie/Create` — type Unsorted/Sorted, grower, variety, teelt, cold room, size, class, packaging. Warning "stock correction not possible for an already active type".
- Teelt can be created with a past PlantDate (01/01/2020) — history is open-ended.

## Side findings
- Treatment form now has `ExecutionWithoutMachine.WaterPerHa`, `WaterPerHaProvidedByUser`, `WaterTotal` — refines N3 ("water only on machine row").
- Executed treatment form (Planned=False): `BehandelingZonderMachine` NOT checked by default here -> MachineID required -> silent save block again (Empty Reference / hidden-required pattern). Differs from N3 note (default checked).
- Direct URL `/Spraybook/Behandeling/Create?LandID=16&BehandelingTypeID=1` (no Planned) -> server error page.
- Treatment delete = hard (DetailsExecuted/4 redirects to list).
- Report documents: Download/{id} still serves blob (Azure SAS, 10-min) after document deleted -> soft delete. N6 had left 3 "Bitki hesabatı" documents (Teeltfiche export calls create stored documents) — deleted today, blobs likely still retrievable by ID.

## Cleanup (N7)
- Treatment ID 4 (AZ-N7 backdated): deleted, hard.
- Documents: 2 today + 3 from N6: removed from list; Download/4 and /5 still resolve (blob retained).
- Delivery note 2: codes 0 (nothing added). No time registration created.
