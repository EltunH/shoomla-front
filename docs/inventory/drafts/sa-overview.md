# Inventory: Super Admin - İcmal (overview)

Status: draft
Prototype: P:83-158 (markup), P:719-730 (alert rules), P:866-894 (logic)
Gate: docs/inventory/gates/sa-overview.md

Live runs: `scripts/parity/agv/sa/proto-a.mjs` -> `out/proto-a-1280.json`, `out/proto-a-390.json` (owner data: 7
customers); `scripts/parity/agv/sa/app-a.mjs` -> `out/app-a-1280.json`, `out/app-a-390.json` (MSW: 4 orgs). Figures differ
by seed; only shape and texts are compared.

Part A fix (commit 0f31663f): on this page it changed only the crop names. Bars and table show a code that is not a
system product key by the backend's name (BR-181, `cropLabel(row.crop, t, stats.cropNames)` at
src/features/platform/components/PlatformOverviewView.tsx:201 and :252); the mock now uses backend codes, so
`src/test/sa2PlatformOverview.test.tsx:18` expects «Digər» (:37) instead of «Fındıq». No agv3SaPartA test covers this page.
The live runs above were made before 0f31663f and were not repeated. SA-14, SI-4 and SI-12 are left as they were (another
builder works on them).

## Rows

| id    | element                                                             | prototype (P:line)            | status   | ref                                                                                            | gap                                                                                                   |
| ----- | ------------------------------------------------------------------- | ----------------------------- | -------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| OV-1  | Title «İcmal»                                                       | P:84                          | built    | src/features/platform/components/PlatformOverviewView.tsx:94                                   |                                                                                                       |
| OV-2  | Source line «1 real müştəri … və 6 demo müştəri.»                   | P:85, P:894                   | n-a      | prototype demo-data note; app subtitle «Platforma üzrə bütün müştərilərin ümumi göstəriciləri» |                                                                                                       |
| OV-3  | «DEMO müştərilər daxil» toggle                                      | P:87                          | n-a      | prototype tooling (agv-sa.md:22)                                                               |                                                                                                       |
| OV-4  | KPI «Müştərilər» N + «a aktiv · s sınaq · d dondurulub»             | P:89-90, P:879                | built    | src/features/platform/components/PlatformOverviewView.tsx:96                                   |                                                                                                       |
| OV-5  | KPI «Ümumi sahə» + «N bağ»                                          | P:91, P:880                   | built    | src/features/platform/components/PlatformOverviewView.tsx:96                                   | sub «6 aktiv bağ» vs «21 bağ» (SI-12)                                                                 |
| OV-6  | KPI «Əkilmiş» + «sahənin N%-i»                                      | P:92, P:881                   | built    | src/features/platform/components/PlatformOverviewView.tsx:96                                   | label «Əkilmiş sahə», sub «92,7% əkilib» (SI-12)                                                      |
| OV-7  | KPI «Yığım» + «satılıb N t»                                         | P:93, P:882                   | built    | src/features/platform/components/PlatformOverviewView.tsx:96                                   | sub «Satılıb: 885 t» (SI-12)                                                                          |
| OV-8  | KPI «Satış» + «orta N ₼/kq» (2 decimals)                            | P:94, P:883                   | open     | src/features/platform/components/PlatformOverviewView.tsx:96                                   | SI-4: «Orta: 2,1876 ₼/kq», 4 decimals                                                                 |
| OV-9  | KPI «Aylıq gəlir»                                                   | P:95, P:885                   | deferred | Q723 c (no price / monthly)                                                                    |                                                                                                       |
| OV-10 | KPI «Lisenziya» «21 / 26» + «N müştəridə limit dolub»               | P:96, P:886                   | built    | src/features/platform/components/PlatformOverviewView.tsx:96                                   | label «Lisenziya istifadəsi», sub «2 müştəri limitdə» (SI-12)                                         |
| OV-11 | «Diqqət tələb edir» card + count                                    | P:99-100, P:888               | built    | src/features/platform/components/PlatformOverviewView.tsx:150                                  |                                                                                                       |
| OV-12 | Alerts empty text «Hamısı qaydasındadır — açıq xəbərdarlıq yoxdur.» | P:101                         | built    | src/features/platform/components/PlatformOverviewView.tsx:153                                  | not reached live in the app (mock always has alerts)                                                  |
| OV-13 | Alert row «title — customer» + sub + «›»                            | P:102-108, P:889-891          | open     | src/features/platform/components/PlatformOverviewView.tsx:160                                  | SA-14: org name + one text line, no «›»                                                               |
| OV-14 | Alert order red > amber > blue, top 8                               | P:719-730, P:892              | built    | src/features/platform/components/PlatformOverviewView.tsx:160                                  | order from backend; cap 8 not reachable live (7 alerts)                                               |
| OV-15 | Alert click -> customer profile                                     | P:105, P:890                  | built    | src/features/platform/components/PlatformOverviewView.tsx:160                                  |                                                                                                       |
| OV-16 | «Məhsul üzrə sahə» bars planted / total                             | P:110-118, P:874              | built    | src/features/platform/components/PlatformOverviewView.tsx:184                                  |                                                                                                       |
| OV-17 | Bars legend «əkilmiş / əkilməmiş»                                   | P:119-122                     | open     | src/features/platform/components/PlatformOverviewView.tsx:184                                  | SA-14                                                                                                 |
| OV-18 | Crop table, 8 columns, «sahə · yığım · satış» sub, units in headers | P:142-156                     | built    | src/features/platform/components/PlatformOverviewView.tsx:224                                  | headers «SATIŞ (T)», «MƏBLƏĞ», «ORTA QİYMƏT», units in cells, no sub (SI-12); price 4 decimals (SI-4) |
| OV-19 | Crop table «Cəmi» row                                               | P:154-156                     | built    | src/features/platform/components/PlatformOverviewView.tsx:268                                  |                                                                                                       |
| OV-20 | Phone: crop cards (no Satılıb, no Cəmi)                             | P:128-141                     | open     | src/features/platform/components/PlatformOverviewView.tsx:234                                  | SI-8: 775 px table in a scroll wrapper (agv-sa.md:42 «not a finding»); not changed by 0f31663f        |
| OV-21 | Footnote «Hesab qaydası: …»                                         | P:158                         | open     | src/features/platform/components/PlatformOverviewView.tsx:224                                  | SA-14: missing                                                                                        |
| OV-22 | Failed read                                                         | n-a in prototype (local data) | built    | src/features/platform/components/PlatformOverviewView.tsx:94                                   | ErrorState + «Yenidən cəhd et»                                                                        |

## Behaviour tables

### OV-11..15 Alerts

| #   | input / action     | prototype result (P:line, live y/n)                                                                      | app result today (live)                                                                                         | same?          |
| --- | ------------------ | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------- |
| 1   | open İcmal         | count 11, 8 rows «Lisenziya bitib — Göyçay Nar Kooperativi / 25 gün əvvəl · 15.11.2026 ›» (P:888-892, y) | count 7, 7 rows «Zaqatala Qoz-Fındıq / Lisenziya 15 gün əvvəl bitib (25.11.2026)» (`app-a-390.json` icmal.main) | partly (SA-14) |
| 2   | click first alert  | profile of that customer (P:890, y)                                                                      | /platform/customers/org-4 (icmal.alertClick)                                                                    | yes            |
| 3   | no alerts          | P:101 text (source, n: owner data always has alerts)                                                     | not reachable with the mock                                                                                     | not verified   |
| 4   | more than 8 alerts | shows 8, count 11 (y)                                                                                    | not reachable (7 alerts)                                                                                        | not verified   |
| 5   | failed request     | n-a                                                                                                      | «Məlumat yüklənmədi … Yenidən cəhd et», retry loads (login.okDoubleClick_overviewFail)                          | n-a            |
| 6   | 390 px             | list full width, no overflow (y)                                                                         | no overflow (`app-a-390.json` icmal.measure.doc)                                                                | yes            |

### OV-16..21 Crop bars and table

| #   | input / action | prototype result                                                                          | app result today (live)                                                                      | same?     |
| --- | -------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------- |
| 1   | 1280 read      | bars with legend, table 8 cols + Cəmi, footnote (y)                                       | bars, no legend, table 8 cols + Cəmi, no footnote                                            | partly    |
| 2   | 390 read       | cards per crop without Satılıb / Cəmi, footnote 358x74 (`proto-a-390.json` icmal.measure) | table 775 px wide inside wrapper, doc not overflowing (`app-a-390.json` icmal.measure.table) | no (SI-8) |
| 3   | KPI grid 390   | 7 cards, grid 358x408                                                                     | 6 cards one column, 358x708                                                                  | partly    |

## Gaps

| id          | severity | prototype vs app                                                                                                                                                                                                              | evidence                                                                     |
| ----------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| SA-14       | nit      | alert row format, no legend, no footnote                                                                                                                                                                                      | P:102-108, P:119-122, P:158; `app-a-390.json` icmal.main                     |
| SI-4 (NEW)  | nit      | average price shown with 4 decimals («2,1876 ₼/kq», table «4,9467 ₼/kq») vs 2 («0,99 ₼/kq»)                                                                                                                                   | `proto-a-1280.json` icmal.main; `app-a-390.json` icmal.main                  |
| SI-8 (NEW)  | nit      | phone: tables scroll sideways instead of the prototype cards (prototype rule allows «kart və ya scroll-wrapper», `sources/CLAUDE.md`, so nit). Kept open: not done in part A 0f31663f (allowed layout, no budget spent on it) | `proto-a-390.json` icmal.measure; `app-a-390.json` icmal.measure.table w 775 |
| SI-12 (NEW) | nit      | KPI labels and sub lines and crop table headers worded differently (see OV-5..7, OV-10, OV-18)                                                                                                                                | `proto-a-1280.json` icmal.main vs `app-a-390.json` icmal.main                |
