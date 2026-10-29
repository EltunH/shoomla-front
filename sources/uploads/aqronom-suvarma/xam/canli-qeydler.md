# N9 live notes (raw, English) — Agromanager tests (1429), v8.0 AGRO-1429, 2026-09-25

Brief: "Agromanager çıxarış tapşırığı №7 — Aqronom · Suvarma · Göllər · Hava" (renamed N9; N7/N8 taken). Prefix AZ-N9-.
Logged in as eltun.huseynov17@gmail.com, role Beheerder (tenant admin). UI machine-translated to AZ; Dutch read from raw HTML via fetch.

## Map
- Packs (/Packs): Spuitschrift(/Spraybook) · Oogst(/Harvest) · GPS · Certificering · Tijdsregistratie · Koeling(/ColdStorage) · Sorteren&Verpakken · Facturatie · Algemeen(/MyCompany). No irrigation/water/weather pack.
- Packs page tabs: Modules · Applicaties · Ondersteuning · Marketplace -> external shop.agromanager.eu (/my/home, /event, /shop).

## A1 — roles
- /MyCompany (Gebruikers): users AgromanagerBVBA (type Ondersteuning = support), eltun... (type Gratis). Second table "OVERZICHT KLANT GEBRUIKERS" (client users) empty.
- User create /MyCompany/Account/Register: UserName, GroupID (Rol), LanguageISO, Tel*, Email*.
  GroupID options: 7 Adviseur · 5 Bedrijfs Administratie · 1 Beheerder · 3 Fruit Administratie · 4 Fruit Medewerker · 2 Personeels Administratie · -1 Aangepast.
  Help text (verbatim NL): "Adviseur: Deze gebruiker heeft toegang tot de Teelt en GPS module. Deze gebruiker kan geen teelt rapporten uitdraaien maar wel teelten toevoegen/bewerken en alle acties onder de GPS module."
  Other roles: Beheerder all + only one who can create users; Personeels adm only HR; Fruit adm fruit only, NO Facturatie, NO HR; Bedrijfs adm all administration, no users; Fruit medewerker fruit only, no invoicing, no HR, cannot print reports; Aangepast = manual pick.
- Role->rights mapping is server-side: RegisterUser.js only shows #securityColumn for -1 and clears checkboxes otherwise. 263 SecurityRoles checkboxes (pack / area / screen). Notable: "Spuitschrift / Behandelingen / Goedkeuren" (approve treatments), "Spuitschrift / Behandelingen / Planning", "Spuitschrift / Waarnemingen", "GPS / GPS / Taakkaart", "GPS / GPS / Spraycontroller", "GPS / GPS / Boomdata", "Oogst / Oogst Prestaties / PlukoTrac", "... / MijnBedrijf / Lijsten / Watertype" (in several packs). No finance items in Adviseur description -> Adviseur does not see Facturatie [from text; not logged in as adviser].
- Not tested live: creating an Adviseur user creates an SSO account (sso.agromanager.eu) and needs e-mail + phone -> outward effect, not deletable by prefix. Skipped deliberately.
- Screen: N9-A1-01-user-create-roles-adviseur.png

## A5 — multi-client
- Delen: /MyCompany/SharingRuleV2/CompanySelection -> IndexForCompany?ownCompanyID=1. Table "OVERZICHT CONTACTEN": Bedrijfsnaam | Koppeling | Teeltfiche | Spuitschrift | Oogstregistratie | Oogstschatting | Voorraad Gesorteerd | Voorraad Ongesorteerd | Certificiering | Sorteerloten | Acties. Empty (no coupled contact).
- Contact detail (/MyCompany/Contact/Details/2, Tack Fruit): CONTACT TYPE (Teler, Sorteeropdrachtgever, Klant, Leverancier, Gewasbeschermingsleverancier, Transporteur); KOPPELING block: "Agromanager koppeling status: Koppeling is niet actief", "AGRO-ID: Onbekend", link "wijzigen"; GEGEVENS DELING (Item|Status) + Bewerken -> /MyCompany/ShareTypeContact/ChangeStatusBulk?ContactID=2; "Nieuwe gebruiker" -> /MyCompany/Account/Register?ContactID=2 (GroupID only option -2 "Sharing"); TEELTEN (Nr|Naam|Varieteit|Land) + "Nieuwe teelt" -> /MyCompany/Teelt/CreateContactTeelt?contactID=2 (CultivationNr, CultivationName, VarietyID, CountryID, SelectedCertificateIds).
- ShareTypeContact items (Aan/Uit[/Beperkt]): Stock Overzicht (Gesorteerd) A/U/B · Stock Overzicht (Ongesorteerd) A/U/B · Percelen A/U · Teelten A/U · Verkoopplanningen A/U · Sorteerloten A/U/B · Frigoplannen A/U/B · Verpakkingen A/U · Leeggoed A/U. No spray journal item here (spray journal only in SharingRuleV2 columns).
- Contacts list: "PARTNERS 26" = pre-seeded NL/BE companies (Agrifirm, Fyto Vrancken, Agritech, The Greenery, Fruitmasters...) with "Toevoegen".
- Screen: N9-A5-01-delen-sharing-rules.png

## A2 — advice object
- No "Advies" menu/object. Spraybook nav: Teelt(Overzicht, Percelen, Kassen, Kaart, Certificering) · Machines · Waarnemingen · Behandelingen(Overzicht, Planning, Tankregistraties, Tijdlijn, Fenologie, EMOD, Teeltfiche) · Na-Oogst · Voorraad Middelen · Mestbank · Algemeen · Configuratie · Rapportages · Delen. Extra: "Opnieuw inplannen" /Spraybook/Behandeling/BehandelingenOpnieuwInplannen (reschedule list: Type|Datum|Machines|Water/ha|Gewassen|Middelen).
- Advice exists only as a reason tag on a treatment: DETAILS "Aanleiding" = Details.SelectedInterventions checkboxes 1 Advies · 2 Waarneming · 3 Model · 4 Monsteranalyse. No advisor name, no signature, no advice date, no link to an observation.
- Product row target: Products.SelectedProducts[i].ReasonID = pest/disease catalogue (192 entries, e.g. 27 Appelzaagwesp). So a pest catalogue exists on the treatment side (N6: none on observations).

## A3 — planned -> executed (live)
- Created planned treatment ID 5 (/Spraybook/Behandeling/Create?LandID=16&BehandelingTypeID=1&Planned=True): Elstar -> 1.01 AZ Alma 1, 1168.26 ha, Affirm 25/ha (auto) = 29206.5, ReasonID Appelzaagwesp, no machine, Aanleiding=Advies, remark "AZ-N9-plan...". Saved -> /DetailsPlanned/5: Status "Gepland", "Totale hoeveelheid water 0 l", "Aanleiding Advies", "EMOD Appel: Nog niet berekend", Controle "Niet gecontroleerd"; buttons Afdrukken (TankregistratieReport?BehandelingID=5&ForceZonderTankmix=True), Behandelingen controleren, Bewerken, Verwijderen, "Behandeling is uitgevoerd" -> /Spraybook/Behandeling/Duplicate/5?planned=False.
- Planning list columns: Datum|Status|Machine|Water/ha|Uitvoerder|Teler|Gewassen|Middelen|Dos/ha|Acties (Details, Dupliceer). Planning page buttons: Behandelingen controleren · Behandelingen voltooien · Behandeling inplannen.
- Execute = Duplicate/5?planned=False: executed form prefilled from plan, hidden TreatmentPlannedID=5, fully editable. BehandelingZonderMachine NOT checked by default again (machine row empty) -> had to check. Changed dose 25 -> 20 (amount 23365.2), typed water 500 L/ha (field hidden when no machine; JS computed total 584130), efficiency Goed, remark "AZ-N9-fakt...". Saved -> /DetailsExecuted/6 status "Uitgevoerd".
- After execution: planned 5 gone (DetailsPlanned/5 redirects to empty planning list). Executed 6 shows no plan reference; Edit/6 has TreatmentPlannedID empty. Plan values (25/ha) are not kept anywhere -> NO plan vs fact comparison in UI. Water saved as 0 l (Edit/6 WaterPerHa empty) -> water on machine-less treatment not persisted when field hidden.
- Executed detail shows "De behandeling is uitgevoerd." + #voltooiButton (Voltooien) hidden+disabled; voltooiURL /Spraybook/Behandeling/VoltooidBehandeling/6?behandelingDoeltreffendheidID=... Not pressed.
- Differs from N5 (27.08): N5 executed via /Behandeling/VoltooiGepland/2 with only efficiency; today the detail button goes to Duplicate?planned=False (full form). Both create a NEW id.
- Screens: N9-A3-01..05

## A4 — approval / notifications
- Permission "Spuitschrift / Behandelingen / Goedkeuren" exists in the 263-item rights list. Endpoint /Spraybook/Behandeling/Approve answers HTTP 400 on GET without id (not called with an id: would hit the 14.08 record). No approve button on planned/executed/detail pages; no "goedkeur/approve" string in page HTML or custom JS bundles. No e-mail/notification option on planned treatment. Settings search: e-mail only in Facturatie section.

## B6 — PHI vs harvest (live)
- PHI (Veiligheidstermijn) lives only in shared registry spuitschrift.agromanager.eu per product x crop (Affirm id 10886: APPEL/PEER Veiligheidstermijn empty, re-entry, max # toepassingen, geldig van/tem, doseringen empty). Tenant cannot set it: "Middel aanvragen" -> spuitschrift.agromanager.eu/MiddelAanvraag/Create (GewasID, Email, MiddelName, LandID, Toelatingsnummer, Verkoper, Samenstelling) - no PHI field; request goes to Agromanager. Not submitted.
- Note: shared-registry product page shows "Toevoegen"/"Verwijder"/"Opslaan" buttons to a tenant user (Randvoorwaarden). Not clicked.
- Harvest create /Harvest/Ongesorteerd/CreateVracht (3-step wizard Fruit/Verpakking/Divers; JS CreateVracht.js has no PHI/treatment code). Created INV/2026/0002 (ID 2): Tests, 25/09/2026 (same day as treatment 6), Elstar, AZ Alma 1, Voorraadkist (test) 1 colli, 100 kg exact, PersonResponsible AZ-N9, EtiketLayout "Geen etiket". Saved with NO warning, NO block. Detail: code 1429262680000 "Niet-Actief"; delete options "Onbestaand" / "Verloren".
- Control modal (Behandelingen controleren): per-run rule checkboxes (CheckItems 1 Middel toelating ... ID 8 Veiligheidstermijn default unchecked). Ticking Veiligheidstermijn changes button to "Volgende" and loads /Spraybook/Behandeling/GetVarietyHarvestDates: "Opgelet! Wanneer u behandelingen wil controleren die tijdens of na de oogst hebben plaatsgevonden, is het beter om je veiligheidstermijn te controleren in het EMOD overzicht. Laat wel uw behandelingen controleren (eventueel zonder veiligheidstermijn), want dan worden de veiligheidstermijnen van de behandelingen berekend." + "Verwachte oogstdatums" table Varieteit|Datum: Elstar prefilled 14/08/2026, Akane empty. -> PHI is checked against an EXPECTED harvest date per variety entered at check time, not against harvest registrations.
- Final "Controleren" NOT run: it checks all 2026 treatments incl. the pre-existing 14.08 one (would write control status on a record we must not touch). Modal closed.
- Screens: N9-B6-01..06

## B7 — earliest harvest date
- Teeltfiche alert (NL): "Opgelet! De Eerst mogelijke oogstdatum is onbekend" (still after treatment 6 + harvest).
- Treatment detail: "EMOD Appel: Nog niet berekend" -> EMOD = Eerst Mogelijke OogstDatum, per crop.
- EMOD overview /Spraybook/Report/IndexEmodReportV2: "Zorg ervoor dat uw behandelingen gecontroleerd zijn voor een correcte berekening in dit scherm." Columns Status|Variëteit|Teelt|Pluk|Oogst gestart|Oogst geëindigd|Behandelingsdatum|EMOD|Behandeling. Rows: Akane/AZ Alma 1 (empty), Elstar/AZ Alma 1 (empty), Elstar/AZ Alma 1 pluk 1 14/08-14/08. Our INV/2026/0002 not listed (code inactive).
- Screen: N9-B7-01-emod-overview.png

## C8-C12 — irrigation / water
- Keyword sweep (beregen, irrigat, bevloei, watergift, druppel, waterbron, waterput, watermeter, vergunning, watertype, waterverbruik, pomp, vijver, bassin, reservoir, m3, neerslag, bodemvocht, sensor, weerstation, meteo, temperatuur) on 16 pages (settings x3, Activiteit, TeeltGroepering, Locatie, Perceel, Teelt list/edit, Perceel edit, Certification, GPS, reports, Machine, TimeRegistration, Harvest): hits ONLY on Teelt/Edit/2. Same result as N-fert 27.08 -> unchanged in current version.
- Teelt edit: attributes are generic "GeneralCriteria" (TeeltCriteria framework): [0] Bedekt (ID 8, bit) · [1] Grasstrook breedte (m) (10, double) · [2] Bufferzone (m) (11) · [3] Spuitfactor (%) (12, int 100) · [4] Irrigatie aanwezig? (ID 1, bit) · [5] Beregening aanwezig? (ID 2, bit) · [6] Waterweg aanwezig? (3) · [7] Windscherm aanwezig? (4) · Hagelnetten · Boomhoogte. Teeltfiche shows "Beregening aanwezig Neen / Irrigatie aanwezig Neen / Hagelnetten / Windscherm / Waterweg".
- Shared-registry Randvoorwaarden catalogue (27 options on Affirm page): water appears only as surface water ("oppervlaktewater" drift reductions, "Pirimor niet naast oppervlaktewater"), "Enkel toegelaten in gesloten waterrecirculatiesystemen", "grondwaterbeschermingsgebied". No condition keyed on Irrigatie/Beregening aanwezig. -> no visible consumer of these two flags [Ehtimal].
- "Watertype" list (permission "... / MijnBedrijf / Lijsten / Watertype" in 6 packs): /MyCompany/Watertype, /Certification/Watertype, /SortingAndGrading/Watertype, /ColdStorage/Watertype (+ /Index) all -> "Het spijt ons" server exception (LoggedError). Controller exists, page broken, content unknown.
- Certification module, category 2 "Plantaardige Productie" (GlobalG.A.P. IFA Crops Base codes): chapter "CB05 WATERBEHEER 0/12" -> /Certification/CertificaatChapterV2/Edit?certificaatChapterID=139&certificaatTypeCategoryID=2&auditMode=True. Sub-chapters: CB0501 Bepalen waterbehoefte (CB050101 MINOR) · CB0502 Irrigatie-/fertigatiebeheer (CB050201 MAJOR risk assessment, CB050202 MAJOR water management plan with maps of sources/wells/reservoirs/valves, CB050203 MINOR irrigation records) · CB0503 Waterkwaliteit (CB050301 MAJOR sewage water, 050302-050305 MINOR RA/analysis/ISO17025 lab/corrective) · CB0504 Aanvoer van irrigatiewater (CB050401 MINOR permits for extraction/storage/use/discharge, CB050402 MAJOR records prove permit limits) · CB0505 Wateropslagfaciliteiten (CB050501 AANBEVELING storage maintained/secured). Each point: ANTWOORD Ja/Nee, Bewijsstukken Upload, Toelichting, "Het antwoord is 364 dagen geldig", HISTORIEK/BESTANDEN/AUDIT tabs.
  - CB050203 NL: "De producent moet registraties bijhouden van het watergebruik voor gewasirrigatie/fertigatie met daarin de datum, cyclusduur, de feitelijke of geraamde stromingssnelheid, en het - maandelijks bij te werken - volume (per watermeter of per irrigatie-eenheid), op basis van het waterbeheerplan en een jaarlijks totaal. Dit kan ook gebaseerd worden op het aantal uren dat systemen volgens een timer werken." Tip: "Zie irrigatie registratie (zie hoofdstuk registratieformulieren)." Templates: "Registratie vochtspanning watergift" PDF (Openen) + EXCEL (Download) - download button disabled in this tenant.
  - CB050101 tip: "watermark sensoren of modelmatig via IRRY", LAI 1.5-2.0.
  - CB050202: plan must locate "waterbron(nen), vaste inrichtingen ... putten, sluizen, reservoirs, kleppen, retouren".
  - CB050401: "geldige vergunningen/licenties ... voor alle waterwinning op het bedrijf; de infrastructuur voor het opslaan van water ...".
  -> Agromanager has the REQUIREMENT (checklist + evidence upload + template), not the REGISTER.
- Reports (Spuitschrift): Perceel Overzicht · Behandelingen · Financieel overzicht · Financiele voorraad · Planet Proof · Verbruik (IndexBemestingplan: period, bruto/netto, product type, per teelt/varieteit/gewas/bedrijf) · Teelt Fiscaal · Teelt Werkfiche · EMOD. None has water fields.
- Generated "Spuitschrift: Behandelingen" Excel 2026 (Document 21), read in-browser: sheet2 columns Crop | Variety | Date | Cultivation | Net area (ha) | Gross area (ha) | Spray factor (%) | Surface type | Treatment type | Treated area (ha) | Reason | Authorization numbers | Products | Active Ingredients | Dos./ha | Total applied | Unit. No water column, no Aanleiding(Advies) column. Rows: 14/08 Akane 0.07 ha Weeds (pre-existing) + our 25/09 Elstar 20/ha 23365.2 kg. ("Reason" = target organism, e.g. Apple sawfly.)
- C11 fertigation: N-fert: Fertigatie = treatment type 5, same form; water only in machine row WaterPerArea or ExecutionWithoutMachine.WaterPerHa. Today: WaterPerHa hidden without machine and NOT persisted (A3). No irrigation record exists to link to -> water written only inside a treatment, if at all.
- Screens: N9-C8-01-cert-cb050203-irrigation-records.png, N9-C9-01-cert-cb050202-water-plan-sources.png

## D13 — weather
- Executed treatment block loaded by AJAX /Spraybook/Behandeling/WeatherDetails/6: "WEERSOMSTANDIGHEDEN (12h 's middags)" Station | Weertype | Temperatuur (°C) | Neerslag (mm) | Windrichting | Windsnelheid (m/s); row "Tests (1429)" all empty. Weather at 12:00 of the day, not at treatment time (08:00-18:00).
- No weather station page in tenant (/Spraybook/Weerstation etc. 404). Applicaties tile -> apps.agromanager.eu/Applications: 19 apps all "Not connected": Agridirect, AM Development/Quarterly/Stable version, Aurea Imaging, AWS, De Fruitregistratiewijzer (CAF), Staay Food Group, Dobry Jezko, Greenery, Oxin Growers, pcfruit, UMDL, Vergro, Vivid Machines, Vogelaar, VogelaarTEST, Xenia, Bakker.
- No disease/frost risk model screen; "Model" exists only as Aanleiding tag. Weather not linked to advice/planning.
- apps.agromanager.eu/Databases: URL | Company | AgroID | Status -> tests.agromanager.eu Connected (1 row). One SSO login lists all environments it can enter (A5).
- Screens: N9-D13-01-apps-platform-aws-not-connected.png, N9-A5-02-apps-databases-one-login-many-environments.png

## Cleanup (25.09)
- Harvest INV/2026/0002 (ID 2): "Verwijder oogstregistratie" -> Onbestaand -> gone from list. Soft: /Harvest/Vracht/DetailsOngesorteerd/2 and code /Harvest/Ongesorteerd/Details/11 (1429262680000) still open by ID.
- Executed treatment 6: Verwijderen -> gone from list, DetailsExecuted/6 redirects. BUT /Spraybook/Behandeling/Edit/6 still loads the record (AZ-N9 text) -> soft delete.
- Planned 5: vanished on execution; /Edit/5 still loads it ("Gewas inplannen", AZ-N9 text).
- CORRECTION of N5/N7: /Edit/2, /Edit/3 (AZ-N5) and /Edit/4 (AZ-N7) still load -> treatment deletes were soft, not "hard/full" as N5 and N7 reported (they checked only Details redirects).
- Stock: after conversion/deletion the "OVERZICHT GEPLANDE BEHANDELINGEN" table still showed Affirm Verbruik -29206.5 kg, Te bestellen 29209 kg (stale; planning list empty). Pressed "Herbereken voorraad" -> table empty; registered stock back to -1.75 kg (pre-existing state).
- Report document 21: deleted from Documenten list; /Spraybook/Document/Download/21 still returns the Azure blob (soft).
- Weglot switched to nl only in-page on the certification page; current language "az" (verified).
- Final sweep: AZ-N9 / 25-09-2026 count 0 on Executed, Planned, Harvest list, Tijdlijn, Fenologie, Users, Contacts, Uitvoerder, Machine, Tankmix.
- Not created: users, contacts, sharing rules, teelt, machines, fenology, observations. Not pressed: Voltooien, final Controleren, shared-registry buttons, Middel aanvraag submit.

# Round 2 (owner: "heçnə cavabsız qalmasın") — 25.09 12:00-12:35 CEST
Permission layer denied two actions (not attempted further): creating an Adviseur user (SSO account), changing tenant setting "Planning: Controleren" (settings form). Setting verified still Nee (type3Ids 217). Settings snapshot before: xam/spraybook-ayarlar-surəti-round2.json.
Sandbox: all round-2 records dated 2027 so that a 2027 control run touches only them.

## Product list is scoped by stock-location country
- /Spraybook/Behandeling/Create?LandID=20 embeds the Belgian catalogue in #product-row-template (page 2.8 MB vs 2.48 MB for LandID=16); /Spraybook/Middel/IndexLand?LandID=20 lists 1465 Belgian products with registry links.
- Surface tree is filtered by parcel country: LandID=20 form showed no cultivations (AZ Alma 1 is Azerbaijan).
- Product select in a row is built by BehandelingV2.js buildProductOptions(locationID): "Get location om enkel middelen van dat land te laten zien" -> products of the stock location's country only (Tests location = Azerbaijan -> only Affirm). "Bütün vasitələr" (.dropdown-meer-knop) did not add other countries.
- option attr data-defdosperha = last used dose (Affirm now 20, the dose used in round 1), not a catalogue value.
- Shared registry read: DELAN 70 WG (BE, 8850P/B, versie nieuw, id 10059, dithianon 70%): Appel Veiligheidstermijn 42, Peer 42, Abrikozen/Perzik/kersen 28; Appel dosing 0.45 (LWA) BBCH 57-77, 6 toep., interval 7 d; 1A 0.3 BBCH 73-77.

## Round-2 test objects (all AZ-N9, then deleted)
- Perceel ID 3 "AZ-N9-BE-perceel" (LandID 20 België; HasWaterExtractionArea default Ja).
- Teelt ID 4 "AZ-N9-BE-teelt" (Appel/Elstar, plant 01/01/2020, polygon drawn -> 135.5 ha, rij 3.5 m x 1 m -> 387 143 trees). Create form: polygon mandatory (save disabled until drawn); tree count derived; GeneralCriteria Irrigatie aanwezig?*, Beregening aanwezig?*, Waterweg aanwezig?*, Windscherm aanwezig?*, Hagelnetten aanwezig?* are REQUIRED (validation "Niet alle velden hebben een geldige waarde"). Set Irrigatie=Ja, Beregening=Ja, others Nee.
- Locatie ID 3 "AZ-N9-BE-locatie" (België, type Spuitschrift).
- Executed treatment ID 7: 01/07/2027 08-18, LandID 20, Elstar AZ-N9-BE-teelt 135.5 ha, DELAN 70 WG (versie nieuw, option 2536) 0.45 kg/ha = 60.98 kg from location 3, no machine, Aanleiding Advies, Goed. Reason (target) REQUIRED per row for this product ("Hər sətirdə müalicənin səbəbi olmalıdır"); list narrowed to label targets (only "Roest").
- Harvest INV/2026/0003 (ID 3): 20/07/2027 (19 days after DELAN, PHI 42), AZ-N9-BE-teelt, 100 kg, no label. Code number prefix "2026" = creation year, not harvest year.

## B7 — EMOD with real PHI [live]
- Treatment detail immediately: "EMOD Appel 13/08/2027 (Enkel deze behandeling)" = 01/07 + 42 d + 1 d. Computed before any control run.
- Teeltfiche (period 2027): "Opgelet! De Eerst mogelijke oogstdatum is 13/08/2027"; also shows "Bereging aanwezig Ja / Irrigatie aanwezig Ja"; ACTIEVE STOFFEN dithianon 70% 0.32 kg/ha, total 42.68 kg.
- EMOD overview (period 2027): before activation row "Elstar | AZ-N9-BE-teelt | - | - | - | 01/07/2027 | 13/08/2027". Code activated (Activeer codes -> sweetalert "Hoeveel wilt u er activeren" 1) -> new row "Elstar | AZ-N9-BE-teelt | pluk 1 | Oogst gestart 20/07/2027 | Oogst geëindigd 20/07/2027 | Behandelingsdatum 01/07/2027 | EMOD 13/08/2027". No colour, no flag, status "Actief" -> harvest 24 days before EMOD shown side by side without warning. Inactive codes are not counted (confirmed).

## B6 — harvest vs PHI [live]
- Harvest saved with no warning (inactive code) and activation gave no warning either.
- Control run (year selector only 2027, all 7 rules incl. Veiligheidstermijn): expected harvest date auto-filled 20/07/2027 for Elstar (= registered harvest). Result on treatment row: "Veiligheidstermijn incorrect — Klik op de foutmelding voor meer info." Modal (NL): "Er is een foutmelding op teelt: 2.01 - AZ-N9-BE-teelt (Elstar) · Veiligheidstermijn incorrect · Datum incorrect"; criteria chips: passed = Start datum, Eind datum, Giftig voor bijen, Gevaarlijk voor bijen, Waterwinningsgebied, Actieve stof, Certificaten, Max hoeveelheid, Max toepassingen, Middel toelating; failed = Veiligheidstermijn; tab Toelating: "Periode BBCH 57 - BBCH 77, Dosering 0.771 kg/Ha, Interval 7 dagen" vs Behandeling "Datum 01/07 (BBCH 9)" failed; "Dosering 0.45 kg/Ha", "Interval", "Behandelingsschema" passed. -> N6's open "Controleren result format" answered. No irrigation criterion in the list.
- Screens: N9-B6-07..10, N9-B7-02..05, N9-C12-01

## C8 template [live]
- CB050203 PDF template (Openen, enabled) = blob certificeringtemplates/CB050203_Registratie_vochtspanning_watergift.pdf, "Fruitconsult GG V5.2 Registratieformulier vochtspanning + waterverbruik, versie 1 01/01/2022", 2 pages: p1 weekly soil moisture tension weeks 14-41 + place of measurement; p2 weekly "Irrigatie gift (15 april tot eind september)": regenval verwacht/gevallen (1 mm = 10.000 l/ha), beregening, Fertigatie liters/boom of per ha, Totale hoeveelheid water liters per ha; signature. Text: subut/N9-C8-sablon-irrigatie-registratie.txt; screens N9-C8-02/03.

## C12 help-center
- Article 24669897985436 "Hoe maak ik een nieuwe teelt aan en hoe teken ik deze in?" (updated 2026-05-28): only "De bufferzone/teeltvrije zone is een niet behandelde strook van een terrein in de nabijheid van een wateroppervlak." No Irrigatie/Beregening text. Search "aanwezig": 14 results, none mention the flags.

## D13
- GET /Spraybook/Behandeling/GetWeatherData?Date=25/09/2026 and 14/08/2026 -> {"weerFound":false,"weerSummary":""}.
- AWS row on apps.agromanager.eu: status badge only, no detail link. Not connected (not attempted).

## Round-2 cleanup
- Harvest 3: Onbestaand -> list clean; soft: DetailsOngesorteerd/3, code Ongesorteerd/Details/12 open by ID. Fruit stock lists (VRK, ColliPallet, StockCorrectie, sorted/unsorted): code absent.
- Treatment 7: deleted; soft: Edit/7.
- Teelt 4: Onbestaand ("De teelt wordt volledig verwijderd") -> list clean; soft: Teelt/Details/4, Edit/4 open.
- Perceel 3: deleted (warning: all linked cultivations deleted, irreversible) -> list clean; soft: Details/3, Edit/3.
- Locatie 3 "AZ-N9-BE-locatie": NO delete in UI (Details: only Bewerken; Edit: no deactivate field) -> REMAINS in /Spraybook/Locatie. Side effect: /Spraybook/Middel (Landen) now lists "België" next to Azerbeidzjan (no remove action). Guessed delete endpoints not called.
- Stock: location 3 empty after recompute; location 2 Affirm -1.75 unchanged.
- Period filter (Spraybook) back to 01/01/2026-31/12/2026; Weglot back to az.
- Lists: AZ-N9 = 0 in Perceel, Teelt, Executed, Planned, Harvest, Middel, EMOD; Locatie = 2 (the residue).
