# Finance extraction N8 — live notes (raw, 2026-09-24)

## A. Map (Invoicing pack, Dutch names)
- Facturen: /Invoicing/Factuur/IndexOverzicht?type=Invoice — cols Status|Type|Factuurnummer|Prijs Excl|Prijs Incl|Datum|Vervaldatum|Klant|Referentie|BTW nr|Verwerking|Acties; btn Nieuwe factuur (#btnNew)
- Openstaand: /Invoicing/FacturatieOpenstaand?ContactID=1&From=&To= — cols Naam|Oudste openstaande factuur|Laatst verstuurde herinnering|Aantal openstaand|Aantal vervallen|Totaal openstaand|Totaal vervallen
- Aankoopborderel: /Invoicing/Factuur/IndexAankoopborderel?type=Receipt — cols Status|Type|Aankoopborderelnummer|Prijs Excl|Prijs Incl|Datum|Leverancier|Referentie|BTW nr|Verwerking
- Betalingen: /Invoicing/FactuurBetaling?active=True — cols Factuur|Bedrag|Datum|Opmerkingen; create /Invoicing/FactuurBetaling/Create
- Prijslijst: /Invoicing/FacturatiePrijsLijst — Globale lijst + per contact (Tack Fruit, Tests)
- BTW: /Invoicing/Btw — 0,6,21 (Percent*, BillingText*, UblTypeID, Description)
- Email templates: Facturatie, Herinnering Facturatie (subject "Herinnering: {factuurnummer}"), Levering, Pickorder
- Order line types: /Invoicing/FacturatieOrderLineType (empty) — Name*, CreateNewInvoiceLineType, FactuurLijnTypeID
- Invoice line types (10): Ongesorteerd, Gesorteerd, Leeggoed, Algemeen, Koeling, Sortering, Fruit verkoop, Transport, Na oogst behandelingen, Credit
- Orders: SaleOrder, CoolingOrder, SortingOrder, PurchaseOrder (create /Invoicing/FacturatieOrders/Create?type=...)
- Analyse, LotStatus, LeveringStatus, SortingLot (Sortering / Ompak), Fust, FustItem (Leeggoed), FustVerpakkingswijze (LOS, GELEGD, GELEGD & BESTICKERD, INDUSTRIE, ROT, HALF BESTICKERD)
- Contacts: seeded NL traders with VAT nrs (Vogelaar Vredehof, Van Wesemael, CZAV, The Greenery, Van Iperen, Mertens) — "Toevoegen" (add to own contacts); export contacts

## B. Masters
- Price list per contact + global. Global: Losse items prijs (Naam|Prijs|Standaard eenheid), Losse items Incl/Excl (Naam|Facturatie type|Inclusief?), BTW (Factuurlijn type|BTW Naam|BTW %), Grootboekrekeningen (Factuurlijn type|Grootboekrekening).
  Per contact adds: Leeggoed prijzen (Aankoop|Verkoop|Huur), Leeggoed incl/excl (per Aankoop/Verkoop/Huur), Leeggoed BTW (BTW, BTW huur).
  No manual add UI on page; entries created by "Prijslijst update" modal when an invoice is saved (store price per Klant / Globaal / Overslaan).
- FustItem (empties) finance: BuyPrice, SellPrice, RentPrice, IsInclusiveRenting, BtwID, BtwRentID, CountableAsInvoiceUnit, IsInclusiveBuying/Selling/Sortering/Cooling; TarraWeight, Retour, ReusableAfterSorting.
- Own company: name, address, email, email boekhouding, KCB, GLN, BTW nr, KVK nr, PEPPOL scheme/id, logo.
- Contact finance: ContactTypeSelected (Teler, Klant sortering, Klant, Leverancier, Leverancier gewasbescherming, Transporteur); KredietLimiet; BTWNummer*; KVKNummer; IBAN; BetaalPeriode (days); PeppolSchemaID (0208, 9925, 0204, 9930, 0060, 0130, 9913, 9957, 0088...), PeppolIdentifier; FacturatieOrderLineTypeValue discounts: Korting Fruit %, Korting leeggoed %, Korting leeggoed ompak %; PickorderIncludeRent; EmailLeveringBon, EmailFacturatie, EmailAfrekening (";" separated); Language; OrganizationID (Belorta, BFV, Coforta, Fruitmasters, The Greenery); ContactIDParent; certificates list (GlobalGAP, BRC, Tesco Nurture, PlanetProof, GRASP, BIO, QS, Vegaplan, ...).

## D. Invoice live tests (invoice AZ-N8-F1, ID 2, customer Tack Fruit)
- Create: "Nieuwe factuur" swal asks only customerField + invoiceNrField. Invoice number is FREE TEXT typed by user (no auto numbering seen). Editor /Invoicing/Factuur/Edit/{id}.
- Header fields: SenderId, CustomerId, Date, InvoiceNumber, Statement (free / structured msg), Reference, PaymentPeriod* (default 30 from settings), Comments (default text from settings).
- Line fields: Reference, Name, Price, Amount, DiscountPercentage (column hidden until "Korting (%)" toggle), Total (gross, hidden) + Total (net), BtwID (0/6/21). Hidden: Type=Algemeen TypeId=4, Unit (Kg/Stuk), VrijeInvoer, Rank.
- Line type chooser (swal "Kies een type"): Algemeen 4, Credit 10, Fruit verkoop 7, Gesorteerd 2, Koeling 5, Leeggoed 3, Na oogst behandelingen 9, Ongesorteerd 1, Sortering 6, Transport 8.
- Decimal input: Dutch comma ("1234,5"); "1234.5" typed into Amount became 0 (silent).
- New line row inherits previous row's discount % (12.5% copied) — UX trap.
- Arithmetic (editor): line gross = price x qty rounded 2dp; net = gross x (1-disc) rounded 2dp; VAT per RATE on sum of nets, rounded (150.12 x 21% = 31.53, per-line would be 31.52).
- Saved (server): stores unrounded; total 801.8883 -> shows 801.89 while displayed parts 738.23+32.14+31.53 = 801.90. Editor showed 801.90. PDF overview row 535.61 + 32.14 shows 567.74.
- Bulk "Voltooien" list shows same invoice 805.99 (unit prices rounded to 2dp first: 0.46, 20.00).
- Re-opening editor loads unit price rounded (0.4567 -> 0.46); saving without touching line changes line total 535.61 -> 539.48 (data corruption). Server raw after save 795.3317.
- Credit line type does NOT change sign: +10 adds +8.75. Negative price (-10) required -> -8.75, VAT reduces.
- Price list update modal on every save: per line Klant / Globaal / Overslaan (+ "one action for all"), plus "BTW tarief wijzigingen" section.
- Detail: status Concept ("can still be changed and deleted; cannot be paid yet"), buttons Documenten, Afdrukken (PDF / Excel via /Invoicing/Factuur/PrintInvoice?factuurID=&ExportType=), Verzenden (#verzendButton), Dupliceren (/Edit/{id}?duplicate=True), Bewerken, Verwijderen, Voltooien (#voltooiButton, swal confirm). Logs block (created/edited by user+time).
- PDF: header own company, customer box, invoice nr/date/reference/delivery date, line table (struck-through gross when discount), "General Total (Excl. VAT)" with qty per unit, OVERVIEW per type+VAT rate (excl, VAT%, VAT amount, total), page 2 payment slip: Account number (empty — no IBAN on own company), Amount, Statement, Payment deadline = date + 30.
- Send dialog (#sendModal): EmailCheck (PDF via email; EmailInput, EmailTemplateTypeID Facturatie/Herinnering, EmailSubject default "{nr} {company}", body), PeppolCheck (sender/customer PEPPOL ids; warns sender has none), BookInCheck "Inboeken" (Exact Online). NOT executed.
- Complete JS: isCreditFactuurWithFactuur -> "Auto tegen" (credit invoice auto-offset against its invoice on completion); var totalCreditFactuur = raw total.
- Index bulk actions: Voltooien (complete), Betalen (pay), Inboeken (book) via #mdlActionOnMultipleInvoices. Pay modal: cols Factuurnummer|Totaalprijs|Openstaand bedrag|Ontvangen bedrag|Datum betaling|Klant|Referentie|Betalingsnotitie; warning "automatic offsetting of selected credit notes not possible here, do it on the credit note detail page". Pay/Book lists empty for concept invoices.
- Payment create /Invoicing/FactuurBetaling/Create: Date, Bedrag*, GestructureerdeMedeling* (mask +++ 999/9999/99999 +++, Belgian OGM), Comments. Matching is BY STRUCTURED MESSAGE, no invoice picker.
  - Free text message -> client error "Niet alle velden hebben een geldige waarde".
  - Valid OGM matching no invoice -> HTTP 500 error page.
  - Valid OGM matching a CONCEPT invoice -> HTTP 500 too. Nothing saved (payments list empty).

## C. Orders (live)
- Create wizard step 1 (all 4 types): FruitTypeId (Gesorteerd/Ongesorteerd/Leeggoed; cooling: no Leeggoed; sorting: only Gesorteerd), OrderReferenceTypeId split per (Geen/Leveringsbon/Sorteerlot/Uitvoeringsdatum; sorting default Sorteerlot), KlantID* (purchase: Leverancier), SenderID (purchase: Koper), Referentie.
  Cost types (Is*/Split*): Fruit, Leeggoed, Transport, Naoogstbehandelingen, Startvergoeding; Cooling adds Koeling. Validation: "min 1 kostentype", "min 1 fruitgroep".
  Fruit grouping: Varieteit, Maat, Klasse, Teelt, Teler, Verpakkingsnaam, Verpakkingswijze, Sorteerwijze, Gewicht/colli, Certificaat, Land van oorsprong; cooling also Koelcel, Gewas. IncludeDeliveryAdress.
  Cooling period block: ImportPeriodSelection (Koeling / Leveringsbon / Manueel), ExportPeriodSelection (Koeling / Leveringsbon / Sorteerlot / Manueel), From, Till, FacturatieOrderPeriodeTypeID (Dag/Week/Maand) -> storage billed per period.
- Step 2 = CodeFilter (sources: Oogstregistratie, Frigo's, Naoogstbehandelingen, Sorteerlotten, Leveringsbonnen, Voorraad, Teler, Klant). Order can only be built from registered codes.
- Live: sale order VKO/2026/0001 from 8 active codes of INV/2026/0001 (8 x 300 kg; 2 inactive codes not offered as active). Auto lines: Fruit "Elstar (Teelt: AZ Alma 1)" 2400 kg; Leeggoed "Voorraadkist" 8 st; Extra "Transport" 1 order. Prices 3 decimals. Discounts: Fruit %, Leeggoed %.
  Set 0,65/kg, crate 2,50 (Exclusief), transport 75, fruit discount 3% -> fruit 1560, discount -46.80, net 1513.20, price/kg 0.631 (net fruit / kg). Leeggoed & extras "Exclusief" = billed on top; "Inclusief" = inside fruit price.
  Order detail: status "Niet gefactureerd" -> after invoicing "Gefactureerd"; buttons Documenten, Herberekenen, Factureren (#btnInvoice), Afdrukken, Bewerken, Verwijderen; codes table.
- Order -> invoice modal (#createInvoiceModel): AfzenderId*, KlantId*, IncludeInclusiveOrderLines (show inclusive items on invoice), Date, PaymentPeriod*, cost types to include (Fruit, Leeggoed, Transport, Koeling, Naoogst), InvoiceNumber* (manual), Statement, Reference (prefilled order ref), Comments.
  Result invoice 3 "AZ-N8-F2": lines typed Fruit verkoop(7) "8 x 300" 2400 kg 0.65 disc 3% = 1513.20; Leeggoed(3) 8 x 2.50 = 20; Transport(8) 1 x 75. VAT EMPTY by default (price list has no VAT per line type) -> had to set 6%/21% manually. Total 1608.20 + 90.79 + 19.95 = 1718.94. Invoice shows block "Orders" linking VKO/2026/0001 (€1513.20, 2400 kg, €0.63/kg).
  Invoice lines from order remain EDITABLE (price, qty, discount) -> invoice can diverge from order/codes.
- DOUBLE INVOICING: order status "Gefactureerd" still shows "Factureren"; second invoice (ID 4, "AZ-N8-F3-dubl") created from same order with identical lines, no warning.

## D2. Purchase statement (Aankoopborderel) live
- Swal (Leverancier + number) -> /Invoicing/Factuur/Create?type=Receipt&afzenderID=1&customerID=2&invoiceNr=...
- Create page: purchase-order list (Gefactureerd / Niet gefactureerd / Alles), Koper*, Leverancier*, IncludeExclusiveOrderLines, Date, Nummer*, Referentie, Comments, cost types.
- Save without orders -> prompt "set changed payment term as default for this customer?" (answered No) -> editor (ID 5) with free lines, same as invoice editor.
- 1000 x 0,40 + 6% = EUR 424. Status Concept. Same table as invoices (IDs 2,3,4,5 shared).

## D3. Outstanding (FacturatieOpenstaand)
- KPIs: outstanding count + total, overdue count + total. Per-customer rows: Naam | Oudste openstaande factuur | Laatst verstuurde herinnering | counts | totals.
- Concept invoices NOT counted. Default filter ContactID=1 + calendar year.

## R. Invoicing reports (all PDF / Excel)
- Leveringsverslag: LotID, OrderType SaleOrder/SortingOrder, GrossPrice Bruto/Netto, MidPrice.
- Partijverslag (IndexBatchReport?addPrices=true): SortOrder, SupplierID, CultivationID, GrossPrice.
- Sorteerverslag: display flags, FruitInvoerViewID, FruitRegistratieViewID, WeergaveID, DisplaySortingPrice / SellPrice / PackagePrice, UsedReturnableCostDisplay, lot selection.

## E. Payroll / labour cost (TimeRegistration pack) — list level
- Transacties (/TimeRegistration/Loonvoorschot/IndexGroup): Datum|Id|Badge-ID|Naam|Voornaam|Bedrag|Opmerkingen. Seed row 31/01/2018 JANSENS JAN -50 EUR "Voorschot". Create: beneficiary, Date, LoonvoorschotTypeID (Kost (-) / Bonus (+)), Bedrag.
- LoonFiche: Status|Id|Badge-ID|Naam|Datum|Periode start|Periode einde|Transacties (EUR)|Verblijfsdagen|Verblijfskosten|Aantal gewerkte uren|Uurloon (EUR)|INSZ/BSN|Totaal (EUR). Buttons Afdrukken, Verwijderen, Betalen, Nieuwe loonberekeningen (/TimeRegistration/Loonfiche/CreateGroup). Empty.
- WageComponent: Naam|Type|Waarde; create /TimeRegistration/WageComponent/Upsert. Empty.
- Contracttypes: Interim 1, Seizoensarbeider 2, Vast 3; column Prijs (EUR/uur) empty.
- Personeel: 1 employee JANSENS JAN (Roemeen). Detail /TimeRegistration/Personeel/Details/1 blocks: basic data, address, general (IBAN, INSZ/BSN, FIN, email, phone, workplace, contract type, lodging "Verblijf", manager, user), photo, trainings, competences, PAYMENT DATA -> "unpaid transactions" table (31/01/2018 Voorschot -50, total -50), time registrations (00:00), wage-calculation overview (Status|Naam|Periode start|Periode einde|Transacties|Totaal|Activiteiten) + button "Nieuwe loonfiche".
- Personeel edit finance fields: RSZNumber (INSZ/BSN), PersoneelContractTypeID (Interim/Seizoensarbeider/Vast), LoodsId (Verblijf 1), IBAN. No hourly-rate field on the employee.
- Hours overview 2026: daily grid, all zero.

## E2. Payroll live test (AZ-N8, 24/09/2026)
- Contract type create (/PersoneelContractType/Create): Type, Cost "Kost (EUR/uur)", SequenceNr. Cost is <input type=number>: typed "12,5" -> stored 125 (x10, silent). "12.5" -> 12.5. (Invoice editor is the opposite: needs comma.)
- Employee create required: Name, LastName, dateOfBirth, NationaliteitId. Created ID 2 "AZ-N8 Werknemer", contract AZ-N8-Contract, lodging Verblijf 1. Employee form also has IBAN, AccountHolder, BIC, Bedrijfsvoorheffing, INSZ/BSN, FIN.
- Time registration (Uurregistratie/Create?PersoneelID=): datum, ActiviteitModuleID (Teelten / Percelen / SorteerLot / LeveringsBon / Geen), ActiviteitID, TeeltIDs (selectize, loaded by GetItemsOfActiviteit?ActiviteitID&datum&ActiviteitModuleID), Start/Stop/Pauze. Made 22/09 08:00-17:00 pause 1:00 (8h) and 23/09 08:00-12:30 (4.5h) on AZ Alma 1, Plukken.
- Transactions (Loonvoorschot/CreateGroup): multi-person, Date, Type Kost(-)/Bonus(+), Bedrag (positive; sign from type), Mededeling. Made -20 "AZ-N8 voorschot", +15 "AZ-N8 bonus".
- Wage component (WageComponent/Upsert): Name, Type Kost/Bonus, Waarde + unit (Percentage / EUR), Activiteit, Standaard aangevinkt, and a FORMULA editor (CodeMirror) -> CalculationString. Without a formula the save silently does nothing.
  Formula language: one binary op per line "x = a op b", result in {Output}. Variables: {Waarde}, {#GU} hours worked on the fiche, {#GD} days with >=1 registration, {#VU} hours stayed, {#VD} days stayed, {#WW} weeks worked, {#VW} weeks stayed, {#WM} months worked, {#VM} months stayed, {Brln} = worked hours x hourly wage. Functions COUNTIF(DAY|WEEK, v1, op, v2, LOONFICHE|CURRENT_YEAR), SUM(DAY|WEEK|MONTH|CURRENT_YEAR, var|this), LIMIT(v, max).
  Made AZ-N8-Premie Bonus 10 % "{Output} = {Brln} * {Waarde}" and AZ-N8-Huisvesting Kost 5 EUR "{Output} = {#GD} * {Waarde}".
- UI machine translation also translates user-entered names (AZ-N8-Premie shown as "AZ-N8-Premium", AZ-N8-Huisvesting as "AZ-N8-Menzil", Tack Fruit as "Tack Meyvesi").
- Loonfiche/CreateGroup: persons (DataTable rows; count from tr.active), Uurloon (ONE rate for all selected, default 0), Begin/End date (begin < end, not equal), CalculateDaysStay (Laatst gewerkte dag / Einde loonsperiode / Volledige loonsperiode / Enkel gewerkte dagen / Per gewerkt uur; tenant default = Laatst gewerkte dag), VerblijfKostPerDag, WageComponentIDs, PrintLayout (Week/Dag/Registratie details/Dag details). Client checks: overlap endpoint CheckLoonFichesPersoneel (toast only), CheckRegisteredHours -> swal "Er zijn nog niet gevalideerde uren".
- Run 1 (Uurloon 0, stay 8/day, only worked days): contract cost 12.5 NOT used. Fiche: hours 12:30, wage 0, transactions -5, stay 2 x 8 = -16, Premie 0, Huisvesting -10, TOTAL -31.00 (negative net accepted, no warning). Payslip PDF auto-downloaded and stored as a document: "PAYSLIP ... TAXABLE SALARY ... EXPENSES (Transactions, Accomodation costs, Components) ... NET INCOME ... Scan with your mobile banking app". Period printed as 22/09-23/09 (worked days), not the requested 21/09-24/09. No tax / social-security lines.
- Employee detail block shows the same fiche total as -21.00 (excludes components) -> two totals for one fiche.
- Fiche detail (Loonfiche/Details/{id}): ALGEMEEN (Uurloon, # Verblijfsuren/-dagen label switches, cost per stay unit, status), TRANSACTIES, UURREGISTRATIES (Updated flag), LOONSFICHE lines Loon | Voorschot (net of all transactions, incl. bonus) | Verblijfskost | components | TOTAAL. Edit form: LoonFicheStatusID (Betaald / Berekenen), PersoneelID (changeable), Uurloon, VerblijfKostPerDag, VerblijfDagen (manual), WageComponentIDs.
- Edit Uurloon "11,5" -> auto-converted 11.5; recalculated: 11.5 x 12:30 = 143.75; Premie 14.38 (10 % of Brln, so Percentage divides by 100); TOTAL 127.13 (arithmetic checked).
- Overlap: second fiche for 22/09-23/09 (inside 21/09-24/09) was CREATED (client check does not block). It was empty (0 h, 0 transactions) because hours/transactions already belong to fiche 1 -> no double counting, but duplicate fiches allowed.
- Change detection: editing a registration (23/09 end 12:30 -> 13:00) set list status "Wijziging Gebeurd"; detail showed Loon live (149.50) but Premie stale (14.38) -> total 132.88 mixed; employee block 128.50. "Herberekenen" (= Edit + Save) -> Premie 14.95, TOTAL 133.45, status Berekenen.
- Betalen: swal "Betaald? ... uren & transacties kunnen hierna niet meer bewerkt worden" -> CloseFiche/{id}?deactivate=False&deleteFiche=False&convertToTimeRegistration=False; also "Voltooien & deactiveren" (deactivates employee). Status "Betaald", only Print + delete-after-pay remain. Registration edit URL -> HTTP 500 (lock). Paid transactions disappear from the Transacties list.
- LOCK BYPASS: opening /Loonfiche/Edit/{id} of the PAID fiche still works; status dropdown preselects "Berekenen"; Save -> fiche back to Berekenen AND components silently reset to 0.00 -> total 133.45 -> 128.50.
- Delete (normal): "uren en transacties komen opnieuw beschikbaar". After pay -> reopen -> delete: transactions hidden but still attachable to a new fiche (fiche 3 picked up -5); time registrations stay LOCKED as paid, attached to no fiche; delete via DeleteGroup/{id} -> HTTP 500; transaction Delete/{id} -> HTTP 500.
- Hard delete after pay: CloseFiche/{id}?deleteFiche=True&convertToTimeRegistration=True ("gepresteerde uren worden omgezet naar tijdsregistraties") - not used.
- Labour cost reports (Tijdsregistratie: Activiteitkosten / Teeltkosten, PDF v2 / Excel, stored as documents): rate = contract type "Kost (EUR/uur)" (12.5), plus "Prijs onbekend (EUR/uur)" for types without cost. NOT the payslip Uurloon (11.5). Activity report: AZ Alma 1 (1168.33 ha) 13 h -> 162.50 EUR. Cultivation report: hours split across varieties by net area (Elstar 1168.26 ha -> 12.999 h 162.49 EUR; Akane 0.07 ha -> 0.001 h 0.01 EUR). Cost/kg printed = total cost when yield is 0 kg (no n/a).
- Employee delete = soft (removed from lists, Details/2 still opens). Orphan registrations still counted in the Activiteitkosten report after the employee delete (13 h, 162.50 EUR).

## F. Stock valuation (live, AZ-N8)
- Product stock (Spraybook, /Spraybook/Locatie/IndexVoorraad -> MiddelLocatieLog/IndexVoorraad?LocatieID=2): cols Categorie | Middel | Toelatingsnummer | Datum voorraadtelling | Voorraadtelling | Invoer | Verbruikt | Hoeveelheid. QUANTITY ONLY, no value. Actions: Invoer, Uitvoer, Restvloeistof, Voorraadtelling. Before test: Affirm -1.75 kg (negative, from 14/08 treatment).
- Invoer form (MiddelLocatieLog/Create?type=Import): Date, Handelaar (optional, "< Nieuwe handelaar >"), Opmerkingen, product rows Naam | Hoeveelheid | Eenheidsprijs (EUR); comma auto-converted to dot. Logbook cols Datum | Type | Middel | Toelatingsnr | Categorie | Hoeveelheid | Handelaar | Prijs/Eenheid | Opmerkingen.
- Test: 01/08 Invoer 10 kg @ 20; 14/08 treatment -1.75 kg (existing); 01/09 Invoer 5 kg @ 26. Stock 13.25 kg. Real purchase cost 330.00.
- Financial overview (/Spraybook/Report/FinancialOverviewSpraybookReport), tab PERIODE (FinancialOverviewTreatmentPartial): Start/End, gross/net area, cultivation tree (jstree), treatment types. Submitting with no tree selection silently does nothing. Output (PDF v2 / Excel, stored document): group | product | qty | price EUR | qty/ha | price/ha.
  - 01/01-31/12/2026: Affirm 1.75 -> 38.50 EUR (= 1.75 x 22.00, weighted average of ALL purchases in the period, including the purchase dated AFTER the usage).
  - 01/01-31/08/2026: 35.00 (= 1.75 x 20, only the 01/08 purchase is in the period).
  - 10/08-31/08/2026 (no purchase in period): 45.50 (= 1.75 x 26) with footnote "Geen registraties in de geselecteerde periode. Laatst gekende prijs wordt gebruikt" -> "last known" = the 01/09 purchase, dated AFTER the period and after the usage.
  - Same consumption, three costs depending on report dates. qty/ha printed "0" (0.0015 rounded away); price/ha 0.03-0.04.
- Tab VOORRAAD (FinancialOverviewTreatmentStockPartial): only LocationID; always "as of today" (no date parameter). Affirm 13.25 x 26 (LAST purchase price) = 344.50. FIFO would be 295.00, weighted average 291.50.
  - Consumption (38.50) + stock (344.50) = 383.00 vs purchases 330.00 -> 53.00 EUR (16 %) appears from nothing.
- Stock overview is cached (setting "Middelvoorraad: vervalt na 15 minuten"): after deleting both purchases the overview still showed Invoer 15 / 13.25 kg.
- Fruit stock (Harvest: Voorraadkisten / Colli-Pallet, ongesorteerd + gesorteerd, Stockcorrectie): quantity only (# Kisten, # Kg), no value. Unsorted stock still shows 8 bins / 2400 kg of INV/2026/0001 AFTER sale order VKO/2026/0001 and two invoices -> orders/invoices do not move stock (only delivery notes do).
- Invoicing Analyse (/Invoicing/FacturatieOrdersAnalyse -> /Data): From/To + column sections Orders (Ordertype, Orderdatum, Ordernummer, Klant, Status), Fruit (Code, Teelt/Partij, Teler, Varieteit, Gewas, Klasse, Verpakking, Gewicht, Type, Maat, Land van herkomst, Registratiedatum), Sortering (Sorteerlot, Sorteerstatus, Opdrachtgever, Verpakkingswijze), Levering (Leveringsdatum, -type, -bon, -land, Klant, Bedrijf), Facturatie (Factuurnummer), Tijd (Jaar, Kwartaal, Maand, Week), Totaal (# Colli, Totaal Gewicht, Bruto, Netto, All-in Prijs), Prijs/KG (Bruto, Netto, All-in). Summary rows Verkoop / Sortering / Koeling / Aankoop / Marge.
  - Test order: per code Gewicht 300 but Totaal Gewicht 360.0; Bruto 234.0 (= 360 x 0.65); Netto 234.0 (3 % discount ignored); All-in 248.25; /kg 0.65 / 0.65 / 0.69. Verkoop total 8 colli, 2880 kg, 1872.00 / 1872.00 / 1986.00. Order says 2400 kg, fruit 1560 gross / 1513.20 net. Cause of 360 not found.
  - Factuurnummer column lists "AZ-N8-F2, AZ-N8-F3" (the double invoicing is visible only here).
  - Each code also shows Sorteerlot "AZ-N8-Lot-1" status "Bezig" (pre-existing lot) -> the same bins are in an open sorting lot and in the sale order; no conflict warning.
  - Marge = Verkoop - (Sortering + Koeling + Aankoop): revenue side only, no production cost.

## D4. Late invoice checks
- Numbering (CORRECTS the earlier "manual only" note): "Nieuwe factuur" swal pre-fills window.suggestedInvoiceNr = last number + 1 (AZ-N8-F4 after F3; receipts AZ-N8-AB2 after AB1). Check GET /Invoicing/Factuur/CheckInvoiceNumber?senderID=1&invoiceNr= -> {"Result":false} for AZ-N8-F1, az-n8-f1 and "AZ-N8-F1 " (case/space-insensitive), true for a new number. Message "Factuurnummer is niet uniek!".
- Order -> invoice modal: number is suggested only after the sender (Afzender) is chosen; changing the sender OVERWRITES a typed number (my first attempt typed AZ-N8-F1, then set the sender -> saved as AZ-N8-F4 = a third invoice from the same order). Proper test: "Nummer moet uniek zijn!" -> blocked.
- Editor path: changing an existing invoice number to AZ-N8-F1 -> server re-renders Edit with InvoiceNumber marked input-validation-error and an EMPTY hidden validation summary -> user sees only a red border, no text.
- Order-generated invoice cannot be re-saved in the editor until every line has a VAT rate ("This field is required." x3, "Gelieve de factuur correct in te vullen").
- Invoice list shows amounts with 3 decimals (EUR 733.288 / 795.332 / 1 718.942) despite the 2-decimal setting.
- Dupliceren (/Factuur/Edit/{id}?duplicate=True, title "Dubbel Factuur"): new suggested number (AZ-N8-F5), today's date, statement cleared, all lines copied incl. the already rounded unit price 0.46. Not saved.
- Contact detail (/Invoicing/Contact/Details/2) blocks: CONTACT TYPE, CONTACT GEGEVENS, KOPPELING (link to another Agromanager company by AGRO-ID; "niet actief"), FACTURATIE GEGEVENS (Krediet limiet, BTW, KVK, IBAN, Betaal periode, PEPPOL), FACTUREN (Status | Nummer | Vervaldatum | Openstaand; listed ALL 4 concept invoices as open: 795.33, 1718.94, 1608.2, 1608.2; "Alle klant facturen"), PICKORDER discounts, CONTACTPERSONEN, CERTIFICATEN, COMMUNICATIE (Email Leveringsbon / Facturatie / Aankoopborderel), GEGEVENS DELING, TEELTEN, AFLEVERLOCATIES, LEVERINGBON.
- Email template editor (/Invoicing/EmailTemplate/Edit/2): Type, Naam, Onderwerp ("{factuurnummer} {bedrijfsnaam}"), body; placeholders {bedrijfsnaam} {factuurtype} {factuurnummer} {url} {url-full} {adres} {postcode} {stad} {land} {telefoonnummer} {email}. No amount / due date / outstanding placeholder.
- LotStatus (/Invoicing/LotStatus, "Facturatie status"): SOL/2026/0001 Sortering 14/08 order status Geen, invoice status Wachten, 0 codes. LeveringStatus ("Betalingsstatus"): delivery notes Invoer + Uitvoer 14/08 Tack Fruit, order Geen, invoice Wachten. = "not yet ordered / invoiced" monitors for lots and delivery notes.
- Order "Herberekenen" (/FacturatieOrders/RecalculateUnits/1): no change (2400 kg, 1513.20, 0.631). Code weights shown as "+- 300" (estimated from packaging standard Elstar 300 kg/Vrk).
- Exact Online surface = 4 settings only (Facturen inboeken Ja; Exact Online Belgie / Nederland; inboeken als Boeking (SalesEntry) / Factuur (SalesInvoice) -> SalesEntry; contact aanmaken indien onbestaand Ja). No connection / OAuth page found in Invoicing or MyCompany settings; /Applications loads by AJAX (empty in capture).
- Other Invoicing settings seen today: Vrije invoer (not structured message); Inclusieve items weergeven Ja; Standaard opmerking; Credit nota standaard opmerking (empty); Aankoopborderel standaard opmerking (empty); Betaal periode 30; "# colli x kg/colli in omschrijving" Nee; Sorteerverslag bij sorteerorder Nee; Korting terminologie "Korting"; PDF bijlage Ja; UBL bijlage Nee; Verkoopsvoorwaarden bijlage Nee; Leveringsdatum weergeven Nee; decimals total 2 / unit price 2; Leeggoed factureren op origineel sorteerlot Nee; Levering: leveringsreferentie = factuurreferentie Ja; Korting op pickorder-afdruk Nee. Currency setting per tenant (EUR; list includes AZN).

## G. Cleanup (24/09/2026)
- Deleted from lists: invoices ID 2 (F1), 3 (F2), 4 (F3), 6 (F4), purchase statement ID 5 (AB1), sale order ID 1 (VKO/2026/0001), price-list VAT override ID 1 (Tack Fruit, Algemeen -> 6 %), 4 invoice documents, 6 TimeRegistration documents, 4 Spraybook report documents, stock entries ID 8 + 9, wage components 1 + 2, contract type 4, loonfiches 1, 2, 3.
- Soft delete: Factuur/Details/2..6 and FacturatieOrders/Details/1 still open by ID; Personeel/Details/2 still opens.
- NOT deletable: transactions ID 2 (-20) and 3 (+15) (hidden, Delete/{id} -> 500); time registrations ID 1 (22/09, 8 h) and 2 (23/09, 5 h) locked as paid (DeleteGroup/{id} -> 500); still counted in Activiteitkosten / Teeltkosten.
- Stock overview returned to -1.75 kg only after the stock-count page recalculated it (no count saved).
- Not touched: 14/08 records (SOL/2026/0001 AZ-N8-Lot-1, delivery notes), N7 residue, JANSENS JAN and his -50 transaction.
