# Agromanager (agromanager.eu, AM8) - public web research: advisor, advice, PHI, irrigation, weather

Research date: 2026-09-25. Method: WebSearch + WebFetch only (no browser/Playwright). Read-only, no accounts, nothing added to cart.

## Method notes (read first)

- **Help center access.** The Zendesk help center HTML pages (`support.agromanager.eu/hc/...`) return HTTP 403 to WebFetch. The same articles were read through Zendesk's public Help Center API (`support.agromanager.eu/api/v2/help_center/...`). Each finding below gives the canonical article URL (`html_url`) plus the API URL that was actually fetched. Help-center locales: `de-de, en-gb, fr, nl, zh-cn`, default `nl` (https://support.agromanager.eu/api/v2/help_center/locales.json).
- **Quote fidelity.** WebFetch hands the page text to a small model. I asked for verbatim Dutch, split into sentences. The Dutch quotes below are what the tool returned. Spelling errors in the originals (for example "gegenereerd word", "agromanger.eu") were kept. A few long quotes were cut short by the tool, and these are marked "(truncated by tool)". Where the tool translated an article to English, I fetched the key paragraphs again in Dutch.
- **Labels.** "snippet only" means the text comes from a search-result summary and the page was not opened or did not render. "Inference" marks my own conclusion, not a statement in the source.
- **Two search-summary claims were checked and found wrong** (details in Q5):
  - "Agromanager has a standard connection to RIMpro": not supported by the source PDF.
  - "Agromanager offers couplings with RIMpro and irrigation computers": in the source, this sentence is about the WolkyTolky weather station, not about Agromanager.

---

## Q1. Advisor role / login, multi-client view, advisory-organisation integrations

### 1.1 Advisory-organisation integrations exist: CAF, Delphy, Fruitconsult (shop category "Integraties > Adviseur")

The shop category "Adviseur" lists three free integrations. The shop description of each is "Advies en Onderzoeksinstelling" (EN: "Advisory and research institution").
- Integratie: Fruitconsult, 0,00 EUR/yr - https://shop.agromanager.eu/shop/integratie-fruitconsult-169
- Integratie: Delphy, 0,00 EUR/yr - https://shop.agromanager.eu/shop/integratie-delphy-168
- Integratie: CAF, 0,00 EUR/yr - https://shop.agromanager.eu/shop/integratie-caf-167

Source: https://shop.agromanager.eu/shop/category/integraties-adviseur-45. The same items appear in the English shop at https://agromanager.odoo.com/en_GB/shop/page/3.

The research category is empty: "Geen product gedefinieerd in deze categorie" (EN: no product defined in this category). Source: https://shop.agromanager.eu/shop/category/integraties-onderzoek-47.

**pcfruit / Proefcentrum Fruitteelt integration: NOT FOUND.** Not in the shop, the help center or the press.

**Integration with independent "bedrijfsadviseurs" (farm business consultants): NOT FOUND.**

### 1.2 What CAF advisors see/do (Dutch verbatim, sentence by sentence)

Source: https://shop.agromanager.eu/shop/integratie-caf-167 (English version: https://agromanager.odoo.com/en_GB/shop/integration-caf-advisor-167)

- "Wanneer jouw adviseur toegang heeft tot jouw teeltregistratie, dan beschikt hij automatisch ook over alle parameters die belangrijk zijn tijdens het teeltproces."
  - EN: when your advisor has access to your crop registration, he automatically has all the cultivation parameters.
- "Hierdoor kan hij nog beter en efficiënter teeltadvies geven."
- "Kortom, met deze koppeling kan jouw adviseur veel eenvoudiger toegang krijgen tot al jouw teeltdata."
- "Door in te loggen in jouw Agromanager krijgen ze een beter zicht op jouw bedrijf enkele van deze voordelen zijn:"
  - EN: **by logging into YOUR Agromanager** they get a better view of your farm.
- Benefits listed on the page:
  - "Meer inzicht in elke individuele teelt"
  - "Meer gerichte bedrijfsbezoeken"
  - "Validatie van behandelingen aan de hand van de bespuitingen"
  - "Registreren van waarnemingen in het veld."
- "Wanneer je de koppeling met CAF activeert, dan wordt er voornamelijk data met hen gedeeld."
- "Adviseurs van de CAF hebben toegang tot:"
  - Teelt: "Waar liggen jouw teelten?" / "Welke variëteiten staan hier?" / "Wat is het plantsysteem?"
  - "Op basis van de teelt data kan de CAF adviseur veel gerichter advies verlenen."
  - "Ook de weersgegevens van weerstations worden gebruikt om gerichter te adviseren." (EN: weather-station data is also used for advice.)
  - Spuitschrift: "Wanneer CAF toegang heeft tot jouw spuitschrift, dan weten ze hoe nauwkeurig een advies wordt opgevolgd of welke wijzigingen een teler nog aanbrengt ten opzichte van het advies."
    - EN: with access to the spray log they see how exactly the advice was followed, or what the grower changed. **This implies the advice itself is issued outside Agromanager and checked afterwards against the spray log.** (Inference.)
  - GPS: "In de GPS module staat alle boomdata beschikbaar." / "Boomdata kan geraadpleegd worden door CAF ten behoeve van een nieuwe taakkaart die gemaakt worden." / "De CAF kan in samenspraak met de teler beslissen om een dataprovider aan te spreken om een nieuwe dataset te genereren."

### 1.3 Fruitconsult and Delphy (same three data blocks: Teelt, Spuitschrift, GPS)

**Fruitconsult.** Source: https://shop.agromanager.eu/shop/integratie-fruitconsult-169 (EN: https://agromanager.odoo.com/en_GB/shop/integration-fruitconsult-advisor-169)
- "Fruitconsult is een onafhankelijk, privé adviesbureau voor fruitteelt met klanten over de hele wereld."
- "Gevalideerd door Agromanager" / "Verstuur data via een beveiligde verbinding" / "Gegevens versturen gebeurt met één klik"
- Benefits are the same four as CAF, including "Registreren van waarnemingen in het veld".

**Delphy.** Source: https://shop.agromanager.eu/shop/integratie-delphy-168 (EN: https://agromanager.odoo.com/en_GB/shop/integration-delphy-advisor-168)
- "Delphy is een adviespartij die wereldwijd actief is in de teelt van fruit & Groenten."
- "Ontvang taakkaarten die reeds in klassen onderverdeeld zijn." (EN: receive task maps already divided into classes.)
- "Resultaten worden teruggekoppeld, en als basis gebruikt voor volgend jaar"
- "Meerdere databronnen worden gecombineerd in één model"
- "Behandelingsdata en teeltdata wordt gebruikt om taakkaarten verder te optimaliseren."
- In the English page, the Spraybook block says the advisor can determine "how accurately advice is followed or any changes made by the grower".

**Historic link, Fruitconsult to REGpro to Agromanager (2019):**
- "Omdat Agromanager samenwerkt met Fruitconsult is spuitschrift ook opgenomen in het systeem." (agf.nl, 14 Mar 2019) - https://www.agf.nl/article/9081908/met-agromanager-heeft-de-handelaar-alle-informatie-uit-de-fruitketen-in-handen/
- Snippet only: REGpro was integrated into Agromanager over 2019-2020 "through an agreement between Fruitconsult and Agromanager", and "For the spray record function, Regpro was used as a basis and modernized." Pages returned 404:
  - https://www.nfofruit.nl/nieuws/regpro-en-agromanager-gaan-samenwerken/
  - https://www.nfofruit.nl/nieuws/regpro-wordt-agromanager/
- CAF: "CAF en Agromanager hebben de afgelopen periode samengewerkt aan een toekomstbestendig platform." (3 Sep 2024, Fruitregistratiewijzer; the rest of the article is behind a login) - https://www.caf.nl/artikel/advies/9876/website-fruitregistratiewijzer-is-vernieuwd

### 1.4 Advisor as a user of the grower's environment (help center)

The only help-center statement about an advisor login is in the Observations article: "Hoe gebruik ik de optie Waarnemingen?"
- Canonical: https://support.agromanager.eu/hc/nl/articles/29060198501148-Hoe-gebruik-ik-de-optie-Waarnemingen
- Fetched via: https://support.agromanager.eu/api/v2/help_center/nl/articles/29060198501148.json
- Updated 2026-07-29.

Quote: "Geef jij jou gewasbeschermingsadviseur toegang tot jouw Agromanager, dan kan hij ook waarnemingen voor jou registreren."
- EN: if you give your crop-protection advisor access to your Agromanager, he can also register observations for you.
- English locale: "If you give your crop protection advisor access to your Agromanager, they can also register observations" - https://support.agromanager.eu/hc/en-gb/articles/29060198501148-How-do-I-use-observations (search snippet from the API)

### 1.5 User / role model (who can log in)

**Users are per environment and have a role.** Source: "Waar vind ik een overzicht van de gebruikers en hoe bewerk en verwijder ik een gebruiker?"
- https://support.agromanager.eu/hc/nl/articles/25797931266588 (API .../articles/25797931266588.json, updated 2026-08-25)
- "In deze lijst zie je dus met welke e-mailadressen kan ingelogd worden in jouw omgeving."
- "Aan de rechterzijde van het scherm zie je per rol duidelijk tot welke onderdelen van jouw omgeving deze toegang heeft." (EN: per role you see which parts of the environment it can access.)
- "Hier zie je de gebruikersnaam, rol, taal, e-mailadres en telefoonnummer van de gebruiker."
- The article does not name the roles. **A named "adviseur" role: NOT FOUND.**

**Named roles that ARE documented:**
- "teelt manager" (approves planned treatments; see Q2).
  - https://support.agromanager.eu/hc/nl/articles/26861356607772-Verklaring-instellingen-Spuitschrift
- "Afdelingen" manager, from V8.3. "Elke afdeling heeft ook één manager, die een beperkte weergave van het systeem krijgt die uitsluitend betrekking heeft op zijn of haar eigen afdeling."
  - https://support.agromanager.eu/hc/nl/articles/20143485428764-Afdelingen-instellen-vanaf-V8-3 (API .../20143485428764.json, updated 2026-09-15)
- AM8 video chapter: "Certificeringsmodule aparte inlog auditers" (EN: separate login for auditors).
  - https://www.youtube.com/watch?v=mVcM--8P4zI (description read from the channel RSS feed)

**Login model (V8).** "Typ in de adresbalk van je internetbrowser de naam van je omgeving, gevolgd door ".agromanger.eu"." The login is an e-mail code: "Deze code is 15 minuten geldig", and "Na een succesvolle aanmelding blijft je sessie 6 maanden actief".
- https://support.agromanager.eu/hc/nl/articles/25797232642460-Hoe-kan-ik-inloggen-op-Agromanager-V8 (API .../25797232642460.json)

**Data sharing with a customer ("gegevensdeling").** Contact > tab "gegevensdeling" > "Nieuwe Gebruiker":
- "Via Nieuwe Gebruiker kan je een klant toegang geven tot gegevens in je omgeving waaraan deze klant is verbonden."
- "Aan geeft de klant toegang tot alle gegevens niet enkel deze waar hij aan verbonden is, beperkt geeft enkel toegang tot gegevens waar de klant aan gekoppeld is."
- "Met de knop voorbeeld kan je het scherm met gedeelde gegevens opvragen zoals je klant deze ziet."
- Source: https://support.agromanager.eu/hc/nl/articles/11149035662109-Hoe-maak-ik-een-gegevensdeling-aan-met-een-klant (API .../11149035662109.json, updated 2026-06-22)
- The article is written for a "klant" (customer). It does not say this can be used for an advisor.

### 1.6 Multi-client advisor view (one advisor, many growers)

**A dedicated multi-client or advisor dashboard: NOT FOUND.**

Closest evidence:
- **One login can reach several environments.** In the Aurea Imaging "Inloggen met Agromanager" flow: "Na het inloggen verschijnt een overzicht van de Agromanager-omgevingen waartoe je toegang hebt." / "Selecteer de omgeving die je aan Aurea wilt koppelen."
  - https://support.agromanager.eu/hc/nl/articles/29343058923292 (API .../29343058923292.json, updated 2026-08-17)
  - Inference: one e-mail identity can hold access to several grower environments, so an advisor would switch between environments rather than see a combined view. Not confirmed for advisors.
- **The AM8 release video has a chapter "Gebruikersselectie en profielen"** (EN: user selection and profiles). The chapter content was not viewable.
  - https://www.youtube.com/watch?v=yNHkwGZZ8AM (description from RSS)
- **One environment can hold several companies/growers:**
  - "Hoe voeg ik meerdere bedrijven toe aan mijn Agromanager?" - https://support.agromanager.eu/hc/nl/articles/26099398127900
  - The treatment screen can group "per teelt, per perceel, per behandelingseenheden, per teler of biologisch" - https://support.agromanager.eu/hc/nl/articles/24957203285916
  - Inference: this fits cooperatives, or a grower with several legal entities, inside one environment. It is not an advisor multi-tenant view.
- **Marketing only:** "Met Agromanager integreer al jouw leveranciers, machines, klanten, adviseurs in één systeem." / "Door proactief samen te werken met professionele adviseurs, zijn wij steeds op de hoogte van de nieuwste ontwikkelingen en wetgeving." - https://www.agromanager.eu/onze-aanpak/

---

## Q2. Advice object ("advies", "spuitadvies") to planned treatment; approval, notifications

### 2.1 A separate advice / spray-recommendation object: NOT FOUND

No help-center article, shop page or press item describes an "advies" / "spuitadvies" / "bespuitingsadvies" record that an advisor writes inside Agromanager and the grower converts. Searches of the help-center API returned 0 hits for:
- "adviseur" (nl)
- "adviseur" (all locales)
- "teeltmanager" (one word)

"advies" returned only three hits, all using the reason field below:
- https://support.agromanager.eu/api/v2/help_center/articles/search.json?query=advies&locale=nl&per_page=50

### 2.2 "Advies" exists only as a reason ("Aanleiding") on a treatment or planning

The field appears in both the planned and the executed-treatment forms:
- "Aanleiding: Hier duid je aan waarom je deze behandeling uitvoert. De mogelijkheden zijn:"
- "Advies: je voorlichter heeft je aangeraden om deze behandeling te doen." (EN: Advice - your advisor recommended this treatment.)
- "Waarneming: Je hebt iets waargenomen, waardoor je deze behandeling doet."
- "Model: gebaseerd op wetenschappelijke analyses."
- "Monsteranalyse: Er is een monster afgenomen van je teelt. Hier uit is gebleken dat je een behandeling moet uitvoeren."

Sources:
- Planning: https://support.agromanager.eu/hc/nl/articles/25265843322396-Hoe-maak-ik-een-spuitplanning-in-Agromanager (API .../25265843322396.json, updated 2026-07-29)
- Executed treatment: https://support.agromanager.eu/hc/nl/articles/24957203285916-Hoe-registreer-ik-mijn-uitgevoerde-behandeling (API .../24957203285916.json, updated 2026-07-29)

### 2.3 Planning ("Planning" / "Behandeling inplannen") workflow

Source for the steps below: https://support.agromanager.eu/hc/nl/articles/25265843322396

- **Intro:** "In Agromanager kunt u naast het registreren van behandelingen ook behandelingen inplannen via de planningsfunctie. Met deze functie kunt u gemakkelijk behandelingen inplannen, vooraf controleren en tankregistraties afdrukken."
- **Create:** green button "Behandeling inplannen". Treatment types:
  - Gewas
  - Natuurlijke Bestrijders
  - Onkruid
  - Bemesting
  - "Fertigatie: Voor de toegift in fertigatie"
  - Divers
- **Stock:** "De gebruikte hoeveelheid middel wordt na de invoer NIET verrekend met de voorraad in de gekozen voorraad locatie. Dit gebeurt pas na het voltooien van de planning."
- **Execution fields:** Machine, Configuratie, Uitvoerder, "Water/ha: Berekent automatisch hoeveel water per hectare er nodig is".
- **Completion:** "Zodra een geplande behandeling is uitgevoerd, dien je deze te voltooien. Hiermee komt de geplande behandeling in het behandelingen overzicht te staan en wordt uw middel voorraad automatisch her berekend."
- **Bulk vs single completion:**
  - Bulk: orange button "Behandeling Voltooien". "In het volgende scherm staan alle geplande behandelingen automatisch aangevinkt zodat u ze met 1 druk op de knop kunt voltooien." Efficacy must be chosen: Goed / Middelmatig / Slecht.
  - Single: green button "Behandeling is uitgevoerd". The fields "Fenelogisch stadium", "Weer" (auto) and "Doeltreffendheid" must be filled.
  - Source: https://support.agromanager.eu/hc/nl/articles/29058346882588-Hoe-zet-ik-mijn-geplande-behandeling-op-uitgevoerd (API .../29058346882588.json, updated 2026-07-29)
- **Tank registration:** "Onder het kopje behandelingen klik je op Tank Registratie." / "In de details van je tankregistratie zie je welke teelten al behandeld zijn en welke nog uitgevoerd moeten worden." / "Zodra alle teelten zijn behandeld, kan je de behandeling in de tankregistratie op Uitgevoerd zetten."
  - https://support.agromanager.eu/hc/nl/articles/360003713138-Hoe-maak-ik-een-nieuwe-tankregistratie-aan (API .../360003713138.json)

### 2.4 Approval flow: "Planning: Controleren" by a "teelt manager"

Raw HTML returned by the tool:

> "Planning: Controleren: Deze optie maakt het mogelijk om ingevoerde planningen te laten controleren door een toegewezen teelt manager. Behandelingen kunnen door de toegewezen gebruikers worden aangemaakt maar kunnen enkel voltooid worden na controle door een gebruiker die is toegewezen als teelt manager."

EN: planned treatments can be created by assigned users, but can only be completed after review by a user assigned as crop manager.

Sources:
- https://support.agromanager.eu/hc/nl/articles/26861356607772-Verklaring-instellingen-Spuitschrift (API .../26861356607772.json, updated 2026-07-29)
- Duplicate article: https://support.agromanager.eu/hc/nl/articles/26546126656284-Verklaring-instellingen-2-Spuitschrift (updated 2026-08-25)

**Notifications or e-mail for planning or approval: NOT FOUND.** Neither article mentions notifications. The spray-planning article does not mention sending a planning to an app, a driver, e-mail or notifications (checked explicitly).

### 2.5 Legal checks on planning

- **Help center:** Planning > white button "Behandeling controleren". "Als je op deze knop hebt geklikt, krijg je een scherm waarin je kan kiezen welk teeltjaar en welke regels je wilt controleren."
  - https://support.agromanager.eu/hc/nl/articles/25267214257948-Hoe-controleer-ik-mijn-behandelingen (API .../25267214257948.json, updated 2026-07-29)
- **Setting "Behandeling: direct controleren":** "Met deze instelling op ja, controleert Agromanager direct na het opslaan de nieuw ingevoerde registratie in het behandelingen overzicht of planning."
  - https://support.agromanager.eu/hc/nl/articles/26861356607772
- **Setting "Controle Middelen V2":** "In 2025 is er een herwerking geweest van de spuitschrift module waarbij een nieuwe en verbeterde middel controle is geïntroduceerd." (same source)
- **Press, FreshPlaza, 14 May 2024** (Berdien Rosmeulen, Customer Success Manager):
  - "It contains a link to the applicable crop protection regulations. That is done per country. It also offers a control function for Belgium and the Netherlands. Growers receive an error message if, in their planning, the dosage or interval doesn't comply with legislation."
  - https://www.freshplaza.com/north-america/article/9623675/traders-and-retailers-can-get-real-time-crop-insights/
- **Website:** "Bovendien onderwerpt Agromanager al jouw behandelingen automatisch aan een grondige controle. Met alle wettelijke vereisten in onze database, zien wij er nauwgezet op toe dat jij altijd in orde bent!" - https://www.agromanager.eu/spuitschrift/
- **The individual rule names in the check dialog: NOT FOUND.** Only "Veiligheidstermijn" is named.

### 2.6 What the advisor side does bring into Agromanager

- **Task maps.** Delphy: "Ontvang taakkaarten die reeds in klassen onderverdeeld zijn." (source 1.3). CAF uses tree data "ten behoeve van een nieuwe taakkaart".
- **Observations.** "Registreren van waarnemingen in het veld" (CAF/Fruitconsult pages), and the advisor-registered observations in 1.4.

---

## Q3. Pre-harvest interval: veiligheidstermijn, EMOD (eerst mogelijke oogstdatum)

### 3.1 EMOD overview

Source: "Waar vind ik een EMOD overzicht?"
- https://support.agromanager.eu/hc/nl/articles/360003768457-Waar-vind-ik-een-EMOD-overzicht (API .../360003768457.json, updated 2026-07-29)
- Path: Spuitschrift > Behandelingen > EMOD.

Quotes:
- "Je krijgt nu een overzicht van de variëteiten en de bijbehorende gegevens over behandelingen, oogstperiodes en de eerst mogelijke oogstdatum."
- Columns:
  - "Variëteit"
  - "Teelt"
  - "Pluk: de pluk waarop de berekening betrekking heeft."
  - "Oogst gestart"
  - "Oogst geëindigd"
  - "Behandelingsdatum"
  - "EMOD: de eerst mogelijke oogstdatum na de behandeling."
  - "Behandeling"
- **How it is computed:** "Agromanager bepaalt welke behandeling wordt getoond op basis van de veiligheidstermijn van de gebruikte producten. Daardoor kan een oudere behandeling bepalend zijn voor de EMOD en kan er dus een oudere datum worden weergegeven dan de datum van je laatst geregistreerde behandeling."
  - EN: the binding treatment is chosen by the products' safety intervals, so an older treatment with a longer interval can set the EMOD.
  - Inference: EMOD = max over products (treatment date + product PHI).
- **Precondition:** "De EMOD wordt pas weergegeven nadat de bijbehorende behandeling gecontroleerd is."

### 3.2 Veiligheidstermijn check

Source: https://support.agromanager.eu/hc/nl/articles/25267214257948

- "Veiligheidstermijn staat standaard niet aangevinkt."
- "Deze controle is enkel nuttig net voor de pluk om de EMOD (eerst mogelijke oogstdatum) te berekenen."
- "Zodra de oogst gestart is kan je een uitgebreider overzicht vinden onder het item EMOD in de map behandelingen."
- "Veiligheidstermijn moet niet aangevinkt zijn om een correct overzicht te krijgen onder de optie EMOD, dit gebeurt automatisch."

### 3.3 Does harvest registration check PHI / EMOD?

**NOT FOUND.** "Hoe registreer ik mijn oogst?" lists these harvest fields:
- Teler, Klant, Datum (plukdatum), Pluk, Verantwoordelijke, Variëteit, Teelt, Tag, Opmerkingen
- Packaging fields and activation method (Direct / Later / Scan)

It has no warning, block or check on veiligheidstermijn or EMOD.
- https://support.agromanager.eu/hc/nl/articles/28759180757276-Hoe-registreer-ik-mijn-oogst (API .../28759180757276.json, updated 2026-08-14)

The harvest settings article ("Verklaring instellingen 3. Oogst") has no setting on veiligheidstermijn, EMOD or blocking harvest.
- https://support.agromanager.eu/hc/nl/articles/26861398216988-Verklaring-instellingen-3-Oogst (API .../26861398216988.json)

Inference: harvest (pluk) data feeds the EMOD overview columns ("Pluk", "Oogst gestart/geëindigd"), so the check runs from the spray side after the fact. The harvest entry form does not appear to block it.

Related external source: CAF's Fruitregistratiewijzer lets growers filter products by "veiligheidstermijn" (snippet only, from the search result for https://nieuweoogst.nl/nieuws/2017/05/13/fruitregistratiewijzer-geeft-meer-actuele-informatie).

---

## Q4. Irrigation / water (beregening, irrigatie, fertigatie, watermeter, bron/put/bassin, m3, sensors)

### 4.1 An irrigation or water module: NOT FOUND

| Check | Result | Source |
|---|---|---|
| Help-center API search "beregening" | 0 results | https://support.agromanager.eu/api/v2/help_center/articles/search.json?query=beregening&locale=nl&per_page=50 |
| Help-center API search "irrigatie" | 0 results | https://support.agromanager.eu/api/v2/help_center/articles/search.json?query=irrigatie&locale=nl&per_page=50 |
| Help-center API search "water" | 4 hits, all spray-volume "Water/ha" or tank filling | https://support.agromanager.eu/api/v2/help_center/articles/search.json?query=water&locale=nl&per_page=50 |
| Website module menu | Spuitschrift, GPS, Koeling, Sortering, Tijdregistratie. No water module | https://www.agromanager.eu/ |
| Shop | No irrigation, water-meter or soil-moisture-sensor product in pages 1-4 or any category | https://agromanager.odoo.com/en_GB/shop, /page/2 to /page/4; https://shop.agromanager.eu/shop |
| Crop (teelt) form | No irrigation/water/soil field. Nearest: "Bufferzone of teeltvrije zone - Een niet behandelde strook van een terrein in de nabijheid van een wateroppervlak" | https://support.agromanager.eu/hc/nl/articles/24669897985436 (API .../24669897985436.json) |
| Searches "watermeter", "waterverbruik", "druppelirrigatie", "bodemvocht", "vorstberegening" with Agromanager | No Agromanager-specific result | web search |

**Also NOT FOUND:** waterbron / put / bassin / vijver records, m3 water reporting, irrigation scheduling.

### 4.2 What exists near "water"

- **Fertigation is a treatment type:** "Fertigatie: Voor de toegift in fertigatie" (EN: for additions in fertigation). It is logged like a spray and deducted from product stock. There is no water volume field for the fertigation water itself.
  - https://support.agromanager.eu/hc/nl/articles/24957203285916 and https://support.agromanager.eu/hc/nl/articles/25265843322396
- **Spray water volume only:** "Water/Ha: De hoeveelheid water in liters per hectare die in de behandeling wordt gespoten." (same sources) and "Water/ha: vul in hoeveel liter water je per hectare gebruikt" (machine configuration, search snippet via API, https://support.agromanager.eu/hc/nl/articles/360019797798).
- **Soil data via Soilmasters (free integration, "Boomdata" category):**
  - "SoilMasters brengt via de nieuwste, geavanceerde bodemscanners de bodem in kaart en bepaalt wat de beste punten zijn om deze te bemonsteren."
  - "... waarna een nauwkeurig bodemadvies, gekoppeld aan taakkaarten, wordt vastgesteld."
  - https://shop.agromanager.eu/shop/integratie-soilmasters-179
  - This is soil fertility and task maps, not moisture or irrigation.
- **Generic sensor datasets in GPS:** "Ook dataleveranciers kunnen aan de hand van dronebeelden, camerabeelden en sensoren datasets delen met jou." - https://www.agromanager.eu/gps/

### 4.3 Soil moisture and irrigation computers live on the weather-station vendor side, not in Agromanager

- **WolkyTolky products:**
  - WolkyTolky "Basic Weather & Soil" and "Pro" measure soil moisture at three depths with watermark sensors (tool summary, not a verbatim quote).
  - Verbatim: "Standaard koppeling naar Agromanager en RIMPro." / "De naadloze integratie in Agromanager zorgt voor automatische vastlegging van alle gegevens."
  - https://www.wolkytolky.com/producten/
- **Fruitteeltonline (April 2022):** "Koppelingen met RIMpro, beregeningscomputers én Agromanager behoren tot de mogelijkheden."
  - https://www.fruitteeltonline.nl/het-hele-proces-in-stand-14
  - The subject of this sentence is **WolkyTolky**. It does not say that Agromanager couples to irrigation computers. A search-engine summary misread it that way.
- **The Agromanager-side Wolky Tolky setup** names no reading types. **Whether soil-moisture readings map into Agromanager: NOT FOUND.**
  - https://support.agromanager.eu/hc/nl/articles/29102801644956-Hoe-koppel-ik-Mijn-Wolky-Tolky-weerstation (API .../29102801644956.json, updated 2026-07-29)

---

## Q5. Weather stations, weather on treatments, disease/frost models

### 5.1 Weather-station integrations

- **Shop "Integraties > Weerstations" (all free):**
  - Integratie: Davis - https://shop.agromanager.eu/shop/integratie-davis-204
  - Integratie: Sencrop - https://shop.agromanager.eu/shop/integratie-sencrop-203
  - Integration: Wolky Tolky - https://shop.agromanager.eu/shop/integration-wolky-tolky-202
  - Category page: https://shop.agromanager.eu/shop/category/integraties-weerstations-46
- **Shared description text (Davis, Sencrop and Wolky Tolky pages are identical):**
  - "Met deze koppeling worden jouw weerstations gekoppeld aan Agromanager."
  - "Alle data die door jouw weerstations gegeneerd word, word opgeslagen in jouw Agromanager omgeving."
  - "Hierdoor wordt het spuitschrift aangevuld met effectieve meetwaardes." (EN: the spray log is supplemented with actual measured values.)
  - "Modellen die gebruikt worden voor ziektedruk of oogstprognoses kunnen gebruik maken van jouw eigen data."
  - "Vanaf nu kan je als teler al deze modellen bekijken op basis van jouw eigen gemeten data."
  - "Ook voor adviseurs is dit een enorme meerwaarde." / "Zij kunnen met deze data veel gerichter te werk gaan."
- **Platform = "AWS (Agromanager Weather Station)"**, opened via the Applicaties tile. Source: "Hoe koppel ik een weerstation in Agromanager?"
  - https://support.agromanager.eu/hc/nl/articles/30469662708508-Hoe-koppel-ik-een-weerstation-in-Agromanager (API .../30469662708508.json, updated 2026-09-21)
  - "In Agromanager kunt u verschillende typen weerstations koppelen via het AWS Platform (Agromanager Weather Station). U kunt hierbij gebruikmaken van een fysiek weerstation op uw bedrijf of een virtueel weerstation op basis van OpenWeather."
  - Physical brands with guides: Sencrop and Wolky Tolky. "Heeft u een weerstation van Davis? Neem dan gerust contact op met onze helpdesk."
  - OpenWeather sensor mapping: Clouds, Dewpoint, FeelsLike, Humidity, Pressure, Rain, Summary, Temp, Visibility, WindDeg, WindSpeed.
  - "Een virtueel OpenWeather-station kan ook gebruikt worden naast een fysiek weerstation." For example, it can fill in missing wind speed.
  - "De weergegevens worden niet met terugwerkende kracht naar uw Agromanager omgeving doorgestuurd."
- **Sencrop article** ("Hoe koppel ik mijn Sencrop Weerstation?"):
  - https://support.agromanager.eu/hc/nl/articles/25264719698972-Hoe-koppel-ik-mijn-Sencrop-Weerstation (API .../25264719698972.json, updated 2026-08-14)
  - Connection starts in the Sencrop account: "Menu - Integratie & Partners ... zoek hier op Agromanager".
  - "Standaard staat er al een Open weather weerstation gekoppeld aan jouw Agromanager omgeving."
  - "Er worden standaard 4 parameters opgehaald vanuit het basisstation van Sencrop: Natte Bol Temperatuur, Luchtvochtigheid, Regen (precipitation), Temperatuur".
  - Optional: "Windsnelheid: Windspeed" and "Bladnat: leafwetness1".
  - The link to crops: "zodat het systeem ook weet welke weerpaal het moet gebruiken om weerdata op te halen voor de verschillende teelten."
- **Wolky Tolky:** Interface "Wolky Tolky (zonder API)", Interval 0.5 h, using the "Agromanager ID" shown in the Wolky Tolky app (API .../29102801644956.json).
- **Pessl/Metos (FieldClimate), Weenat: NOT FOUND.** Not in the shop, the help center or search.

### 5.2 How weather attaches to treatments

- **Executed treatment, Stap 7:** "Weer: Dit wordt automatisch ingevuld. De weergegevens worden elke dag om 12 uur opgehaald." (EN: auto-filled; weather data is fetched every day at 12:00.)
  - https://support.agromanager.eu/hc/nl/articles/24957203285916
  - The same sentence appears when completing a planned treatment: https://support.agromanager.eu/hc/nl/articles/29058346882588
- **Website:** "Er is een koppeling met weerstations, zodanig dat het spuitschrift weet welk weer het die dag van behandeling was." - https://www.agromanager.eu/spuitschrift/
- **The planning form has no weather field** (checked). Weather is attached only at execution or completion.

### 5.3 Disease / frost / infection models

- **A disease-model module inside Agromanager (schurft/scab, infectiemodel, RIMpro-type) and nachtvorst alerts: NOT FOUND in the help center.**
  - API search "ziekte": 1 hit (Observations: "haarden van ziekten en plagen").
  - API search "model": hits are the "Model" reason and templates only.
  - The only claim is the shop sentence about "Modellen ... voor ziektedruk of oogstprognoses" (5.1). No help article documents such a screen.
- **Link from models to treatments:** only the manual reason "Model: gebaseerd op wetenschappelijke analyses" (Q2). An automatic model-to-planning link: NOT FOUND.
- **RIMpro relation, as documented from the RIMpro side:**
  - RIMpro's weather-station list includes "Agromanager | Netherlands | https://www.agromanager.eu", under "Below is a list of weather stations that can be easily integrated with RIMpro." - https://rimpro.cloud/weather-stations/
  - Inference: RIMpro can ingest weather data from Agromanager's AWS platform.
  - The reverse flow (RIMpro risk back into Agromanager): NOT FOUND.
- **Checked and not supported: "Agromanager has a standard connection to RIMpro".** The cited PDF (CAF Gewasbeschermingsmonitor Fruitteelt 2025) lists them separately:
  - Agromanager as a registration tool: "detail registratie plagen per perceel (handboek / Agromanager / Tracemasters / Agrovision/Isagri ...)" and "Actuele registratie (oa.Agromanager,Tracemasters)".
  - RIMpro under DSS: "-RimPro Cloud Service (CAF) -RimCydia (CAF) -MijnMety.nl (Bodata) -Bloeiweer (CAF)".
  - https://www.agruniekrijnvallei.nl/media/cl5hccov/gewasbeschermingsmonitor-caf-2025.pdf (downloaded and text-extracted)
- **Frost alarm exists on the WolkyTolky side:**
  - "WolkyTolky biedt daarnaast een geavanceerd nachtvorstalarm" - https://www.fruitteeltonline.nl/het-hele-proces-in-stand-14
  - "... nattebol sensor die zorgt voor een telefonische waarschuwing bij nachtvorst" - https://www.wolkytolky.com/producten/

---

## Q6. Other agronomist-workflow items (field apps, work orders, task maps)

- **Spray app (Android & iOS, free):**
  - Help center: "Registreer je de waarneming via de Spray app op je telefoon, dan wordt de locatie van de waarneming via de GPS op +- 3m nauwkeurig opgeslagen." - https://support.agromanager.eu/hc/nl/articles/29060198501148
  - Website: "De spray app staat in de IOS en ANDROID store, met deze app kan je nog gemakkelijker je behandelingen registreren, terwijl je aan het werk bent. Zie je iets in het veld? Dan kan je dit registreren met behulp van de ingebouwde GPS in het toestel." - https://www.agromanager.eu/spuitschrift/
  - App Store: "Het Agromanager spuitschrift binnen handbereik". Version 1.1, 15/04/2020. - https://apps.apple.com/be/app/agromanager-spray/id1507239181
  - Play Store description (snippet only): "add observations and fill in your spray log while you fill [the tank]" - https://play.google.com/store/apps/details?id=eu.agromanager.sprayapp
  - The shop page has no feature text: https://shop.agromanager.eu/shop/application-spray-326
  - **Pushing a planned treatment or work order to the Spray app: NOT FOUND.**
- **Device / app types an environment can pair** (by QR): "Agromanager Mobile: alle fruit gerelateerde acties", "Agromanager Timer" (uurregistraties), "Agromanager Oogst App", "Spraycontroller", "Pluk-o-trac".
  - https://support.agromanager.eu/hc/nl/articles/26863282765084-Hoe-voeg-ik-een-nieuw-apparaat-toe (API .../26863282765084.json)
- **Timer app (hours booked to a crop by GPS):**
  - "Vervolgens geeft onze Timer-app met regelmaat jouw gps-locatie aan onze servers door, waardoor deze perfect kunnen opvolgen wanneer en hoelang je in welke teelt aan het werk bent." / "Alle gewerkte uren worden zo automatisch ingeboekt op de correcte teelt!" / "Door hun personeelsbadge in te scannen, weet je wie gestart is."
  - https://www.agromanager.eu/tijdregistratie/
  - apkpure description: "Register easy time registrations in the Agro Manager platform" - https://apkpure.com/agromanager-timer/be.agromanager.timeapp
- **Activities (V8):** "Categorie: tot welke categorie deze activiteit behoort; Teelten, Sorteerlot, ..." / "Werktijden: Hier kan je tijden invullen als sjabloon/model voor de uurregistratie."
  - https://support.agromanager.eu/hc/nl/articles/26150373757852-Nieuwe-activiteit-aanmaken-V8 (API .../26150373757852.json)
- **Departments (V8.3):** "Een afdeling groepeert de personen die erin werken, de activiteiten (werktaken) waarop zij hun uren kunnen registreren en de apparaten ..." - https://support.agromanager.eu/hc/nl/articles/20143485428764
- **Work orders to workers ("werkfiche", task lists assigned to named workers): NOT FOUND.** Search "opdracht" hits only sales Pick Opdrachten and a GPS task map.
- **Task maps (GPS) to the machine:**
  - "Taakkaarten kunnen aan de hand van beschikbare datasets aangemaakt worden." / "Deze taakkaarten kunnen gedownload worden en gekoppeld met je machine."
  - Own machine controller: "De machinecontroller kan je eenvoudig bedienen via smartphone of tablet, en via een 4G-connectie wordt alle data gecommuniceerd met de cloud." / "ALLE MACHINEPARAMETERS WORDEN GEREGISTREERD TIJDENS DE BEHANDELING." Feedback on "druk, debiet en snelheid".
  - https://www.agromanager.eu/gps/
  - "Na het aanpassen van de toepassingen kan je de kaart exporteren naar de gewenste machine voor uitvoering." - https://support.agromanager.eu/hc/nl/articles/7933300259869-Hoe-maak-ik-een-taakkaart-aan (API .../7933300259869.json, updated 2026-09-24)
  - Row start/stop map: https://support.agromanager.eu/hc/nl/articles/30556114682524
- **Orchard sprayer integrations** (paid, 392 EUR/yr each): Munckhof, BBleap, H.S.S., H.Hol & Zoon - https://agromanager.odoo.com/en_GB/shop/page/2 and /page/3
  - Nieuwe Oogst (26 Feb 2021): "Door de samenwerking met Agromanager kunnen fruittelers automatisch data, zoals geverifieerde spuitschriften, naar de boomgaardspuit sturen." / "Dezelfde Isobus-verbinding stuurt eveneens alle data over de uitgevoerde spuitopdracht, zoals urenregistratie, middelen- en brandstofverbruik, vanuit de Munckhof-spuit terug naar Agromanager." - https://www.nieuweoogst.nl/nieuws/2021/02/26/automatische-spuitregistratie-in-boomfruitteelt
  - Shop, Munckhof: "De Boomgaardspuit maakt gebruik van de 3D taakkaarten die in Agromanager gegenereerd worden" - https://shop.agromanager.eu/shop/integration-munckhof-orchardsprayer-200
  - This is the only documented "work order to machine" path.
- **Observations as a scouting log:** "Waarnemingen kun je perfect gebruiken om haarden van ziekten en plagen in Agromanager te registreren en bij te houden." Fields: location on map, Aantal meldingen, Waarde, Radius, Teelt, photo. - https://support.agromanager.eu/hc/nl/articles/29060198501148
- **Reports:**
  - Teeltfiche export as PDF or Excel: https://support.agromanager.eu/hc/nl/articles/360003731318
  - "Spuitschrift: Behandelingen" report: https://support.agromanager.eu/hc/nl/articles/360003770277
  - Neither mentions sending to an advisor.
- **Data-sharing portal, planned in 2024** (FreshPlaza, Berdien Rosmeulen): "When the grower receives an email asking, 'Do you agree to share this data?', a simple click on the yes button can give customers real-time insight ..." - https://www.freshplaza.com/north-america/article/9623675/traders-and-retailers-can-get-real-time-crop-insights/
- **AM8 / release notes ("Wat is nieuw"):**
  - No changelog or release-notes category in the help center (16 categories listed): https://support.agromanager.eu/api/v2/help_center/nl/categories.json
  - "Release" search: 0 results.
  - YouTube "Wat is nieuw in Agromanager 8?" (2026-02-18). Chapters: "Vereenvoudigd inloggen", "Gebruikersselectie en profielen", "Vereenvoudigde navigatie", "Agromanager koppelen aan externe applicaties", "Layout van rapporten aanpassen", "Agromanager is sneller geworden!" - https://www.youtube.com/watch?v=yNHkwGZZ8AM
  - "Nieuwe functies Agromanager 8 in detail" (2026-02-11). Chapters: "Spuitschrift nieuwigheden", "Uitgebreidere middelcontroles", "GPS module (meer types toegevoegd)", "Certificeringsmodule aparte inlog auditers", ... - https://www.youtube.com/watch?v=mVcM--8P4zI
  - "Webinar Spuitschrift - 20-04-2026". Chapters include "49:50 - Weerstation", "57:33 - Waarnemingen". No advisor chapter. - https://www.youtube.com/watch?v=NnopdIACYLg
  - "Webinar Fytolicentie-navorming - 04-06-2026". Chapters include "1:03:14 - Delen van data", "1:04:59 - Integraties", "1:57:50 - Agromanager 8 en uitleg overstap naar jaarlijkse Agromanager versies", "2:00:08 - Toekomstbeeld Agromanager: chatsysteem". - https://www.youtube.com/watch?v=V3UC1gH0ptg
  - Video content was not viewable; only chapter titles were read.
  - Launch timing: "Agromanager gaat vanaf begin februari een nieuwe productversie lanceren" - https://www.agf.nl/photos/album/12936/fruitteelt-vakbeurs-houten-2026/
  - Website: "Updates are performed weekly." - https://www.agromanager.eu/en/
- **Shop extras:**
  - Events page: "Nog geen evenementen gepland" - https://shop.agromanager.eu/event
  - "Modules" and "Begeleiding" categories: "Geen product gedefinieerd in deze categorie" - https://shop.agromanager.eu/shop/category/modules-52 and https://shop.agromanager.eu/shop/category/begeleiding-57

---

## Sources opened

Agromanager shop (Odoo; shop.agromanager.eu = agromanager.odoo.com)
- https://shop.agromanager.eu/shop
- https://shop.agromanager.eu/event
- https://shop.agromanager.eu/shop/category/modules-52
- https://shop.agromanager.eu/shop/category/integraties-adviseur-45
- https://shop.agromanager.eu/shop/category/integraties-weerstations-46
- https://shop.agromanager.eu/shop/category/begeleiding-57
- https://shop.agromanager.eu/shop/category/integraties-onderzoek-47
- https://shop.agromanager.eu/shop/category/integraties-boomdata-42
- https://shop.agromanager.eu/shop/category/applicaties-55
- https://shop.agromanager.eu/shop/category/integraties-overheid-48
- https://shop.agromanager.eu/shop/integratie-caf-167
- https://shop.agromanager.eu/shop/integratie-fruitconsult-169
- https://shop.agromanager.eu/shop/integratie-delphy-168
- https://shop.agromanager.eu/shop/integratie-sencrop-203
- https://shop.agromanager.eu/shop/integratie-davis-204
- https://shop.agromanager.eu/shop/integration-wolky-tolky-202
- https://shop.agromanager.eu/shop/integratie-soilmasters-179
- https://shop.agromanager.eu/shop/application-spray-326 (no feature text)
- https://shop.agromanager.eu/shop/application-timer-325 (no feature text)
- https://shop.agromanager.eu/shop/integration-munckhof-orchardsprayer-200
- https://agromanager.odoo.com/en_GB/shop and /page/2, /page/3, /page/4
- https://agromanager.odoo.com/en_GB/shop/integration-caf-advisor-167
- https://agromanager.odoo.com/en_GB/shop/integration-fruitconsult-advisor-169
- https://agromanager.odoo.com/en_GB/shop/integration-delphy-advisor-168

Agromanager website
- https://www.agromanager.eu/
- https://www.agromanager.eu/spuitschrift/
- https://www.agromanager.eu/gps/
- https://www.agromanager.eu/tijdregistratie/
- https://www.agromanager.eu/onze-aanpak/
- https://www.agromanager.eu/partners/ (no partner names on page)
- https://www.agromanager.eu/certificeringsmodule/
- https://www.agromanager.eu/en/
- https://www.agromanager.eu/en/spraying-journal/

Help center (Zendesk public API; canonical html_url in brackets)
- https://support.agromanager.eu/api/v2/help_center/locales.json
- https://support.agromanager.eu/api/v2/help_center/nl/categories.json
- https://support.agromanager.eu/api/v2/help_center/nl/sections.json?per_page=100
- https://support.agromanager.eu/api/v2/help_center/nl/articles.json?per_page=100 (pages 1-3, 237 articles; tool output truncated)
- Section article lists:
  - https://support.agromanager.eu/api/v2/help_center/nl/sections/4413908812049/articles.json
  - https://support.agromanager.eu/api/v2/help_center/nl/sections/4413908839441/articles.json
  - https://support.agromanager.eu/api/v2/help_center/nl/sections/4413934551313/articles.json
- Search queries: `https://support.agromanager.eu/api/v2/help_center/articles/search.json?query=<term>&locale=nl&per_page=50`
  - Terms: adviseur, advies, veiligheidstermijn, gepland, beregening, irrigatie, fertigatie, water, sensor, model, weerstation, voorlichter, gegevensdeling, gebruiker, rechten, oogst EMOD, teeltmanager, teelt manager, spray app, Delphy, ziekte, taakkaart, release, omgevingen, profiel, gewasbeschermingsadviseur, toegang, controle, opdracht
  - Also: advisor (en-gb), veiligheidstermijn (en-gb), adviseur (no locale)
- Articles, fetched as `https://support.agromanager.eu/api/v2/help_center/nl/articles/<id>.json` [html_url `https://support.agromanager.eu/hc/nl/articles/<id>`]. IDs:
  - 25265843322396, 24957203285916, 25267214257948, 360003768457
  - 29058346882588, 30469662708508, 25264719698972, 29102801644956
  - 11149035662109, 26861356607772, 26546126656284, 28759180757276
  - 26861398216988, 29060198501148, 25797931266588, 7933300259869
  - 360003713138, 26863282765084, 24669897985436, 29085111214876
  - 360003770277, 25797232642460, 26099398127900, 29343058923292
  - 26150373757852, 360003731318, 26146274293532, 20143485428764
  - 30556114682524

Apps and video
- https://apps.apple.com/be/app/agromanager-spray/id1507239181
- https://play.google.com/store/apps/developer?id=Agromanager (app list only)
- https://apkpure.com/agromanager-timer/be.agromanager.timeapp
- https://www.youtube.com/feeds/videos.xml?channel_id=UC_UHMd0ZPJbKXAf3PeXp10A (channel RSS: titles and descriptions of 15 recent videos)
- https://www.youtube.com/feeds/videos.xml?playlist_id=PLylz3v-_sO_G3pj-C-H1XFoCSjHtDFk3L ("Agromanager 8" playlist RSS)

Third-party and press
- https://www.agruniekrijnvallei.nl/media/cl5hccov/gewasbeschermingsmonitor-caf-2025.pdf (downloaded; text extracted locally with pypdf)
- https://rimpro.cloud/weather-stations/
- https://www.wolkytolky.com/producten/
- https://www.fruitteeltonline.nl/het-hele-proces-in-stand-14
- https://www.agf.nl/article/9081908/met-agromanager-heeft-de-handelaar-alle-informatie-uit-de-fruitketen-in-handen/
- https://www.agf.nl/photos/album/12936/fruitteelt-vakbeurs-houten-2026/
- https://www.caf.nl/artikel/advies/9876/website-fruitregistratiewijzer-is-vernieuwd (only 1 sentence public; rest behind login)
- https://www.freshplaza.com/north-america/article/9623675/traders-and-retailers-can-get-real-time-crop-insights/
- https://www.nieuweoogst.nl/nieuws/2021/02/26/automatische-spuitregistratie-in-boomfruitteelt

## Tried, not opened (or opened without usable content)

- https://support.agromanager.eu/hc/en-gb - HTTP 403 (all help-center HTML pages return 403; the API was used instead)
- https://support.agromanager.eu/hc/nl/articles/360003351517-Hoe-koppel-ik-een-weerstation-aan-mijn-Agromanager - HTTP 403; API .../360003351517.json - HTTP 404 (retired article)
- https://support.agromanager.eu/api/v2/help_center/nl/articles/360003751777.json ("Hoe plan ik een nieuwe behandeling?", old) - HTTP 404
- https://play.google.com/store/apps/details?id=eu.agromanager.sprayapp&hl=nl, &hl=en, &hl=nl&gl=US - page content truncated, description not readable (search snippet used, marked "snippet only")
- https://play.google.com/store/apps/details?id=be.agromanager.timeapp&hl=nl - content truncated. Snippet only: "100+ downloads", "last updated on February 8, 2024", "collects location data".
- https://www.youtube.com/channel/UC_UHMd0ZPJbKXAf3PeXp10A/videos - only footer rendered
- https://www.youtube.com/watch?v=58CIvcZFH0U ("Agromanager Spuitschrift Webinar") - only footer rendered
- https://www.youtube.com/playlist?list=PLylz3v-_sO_G3pj-C-H1XFoCSjHtDFk3L - only footer rendered (RSS used instead)
- https://marketplace.agromanager.eu/nl/Product/Details?categoryID=&id=134 - HTTP 404 (old marketplace)
- https://docplayer.nl/164030494-regpro-en-agromanager-gaan-samenwerken.html - DNS failure
- https://www.nfofruit.nl/nieuws/regpro-wordt-agromanager/ - HTTP 404 (snippet only used)
- https://www.nfofruit.nl/nieuws/regpro-en-agromanager-gaan-samenwerken/ - HTTP 404 (snippet only used)
- https://www.fruitteeltonline.nl/berichten/1/nvwa-vraagt-inzage-in-data-van-fruitteler-aan-agromanager/6290 - opened, article body not rendered
- Not attempted (search results only): https://www.kmoinsider.be/it/software/agromanager-vereenvoudigt-de-administratie-van-fruittelers, https://www.linkedin.com/company/agromanager, https://www.facebook.com/groups/AgromanagerUsers/
