# LT land: «Bağlar & Torpaq» text pass (owner 2026-12-20)

Brief: `scripts/parity/lt/BUILD-BRIEF.md`. Module `src/features/land` (list, parcel detail, row card, sort finder,
lakes, archive; the parcel wizard is a drawer: only form hints, all kept). Test: `src/test/ltLandText.test.tsx`.

| #      | key                                                  | az text                                                                                    | file:line (before)                 | fate   | reason                                                                                  | state |
| ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------- | ------ | --------------------------------------------------------------------------------------- | ----- |
| LTL-1  | `land.subtitle`                                      | Bağlar, {{term}} siyahısı və sahələr                                                       | LandHeader.tsx:34                  | remove | page subtitle repeats the title / nav (list and detail)                                 | built |
| LTL-2  | `land.lakes.subtitle`                                | — hansı göl hansı ərazini suvarır                                                          | LakesCard.tsx:62                   | remove | repeats the «Suvarır:» line every lake card shows                                       | built |
| LTL-3  | `land.finder.subtitle`                               | — sort seçin: hansı {{term}}, hansı cərgələr                                               | SortFinder.tsx:130                 | remove | usage instruction; the chips and the hit list say it                                    | built |
| LTL-4  | `land.rows.hint`                                     | Cərgəyə klikləyin — sort bölgüsü və materiallar açılır.                                    | ParcelRowList.tsx:211              | remove | usage instruction («klikləyin»)                                                         | built |
| LTL-5  | `land.rowCard.subtitle`                              | Sort hər {{term}} üzrə · material bütöv cərgəyə                                            | ParcelRowCard.tsx:335              | «i»    | rule how the card counts (once), beside the «Cərgə N» title                             | built |
| LTL-6  | `land.archived.note`                                 | hesabatda qalır · siyahıda yox                                                             | ArchivedParcels.tsx:139            | keep   | only place this fact shows; inside `<summary>`, a button there would toggle the section | kept  |
| LTL-7  | `land.archived.sub`                                  | {{farm}} · arxivə: {{when}} · {{who}}                                                      | ArchivedParcels.tsx:82             | keep   | data (orchard, when, who)                                                               | kept  |
| LTL-8  | `land.archived.noRestore`                            | (permission notice)                                                                        | ArchivedParcels.tsx:94             | keep   | permission notice                                                                       | kept  |
| LTL-9  | `land.empty.text`                                    | Başlamaq üçün ilk {{term}} qeydini yaradın: …                                              | ParcelList.tsx:130                 | keep   | empty-state text                                                                        | kept  |
| LTL-10 | `land.detail.seasonWaterSub`                         | {{count}} suvarma · sezon {{date}}-dən                                                     | ParcelAttributes.tsx:144           | keep   | data                                                                                    | kept  |
| LTL-11 | `land.detail.rowGroups`                              | Cərgə qrupları — hər qrupun öz uzunluğu və {{term3}} sayı                                  | ParcelAttributes.tsx:308           | keep   | the label of the group chips                                                            | kept  |
| LTL-12 | `land.rowCard.sectionsTail`                          | — hər {{term3}} üzrə sortlar və ağac sayı                                                  | ParcelRowCard.tsx                  | keep   | caption of the section tiles, part of their head                                        | kept  |
| LTL-13 | `land.kpi.tenureSplit`                               | (owned / leased %)                                                                         | LandKpis.tsx:88                    | keep   | numbers                                                                                 | kept  |
| LTL-14 | «Bütün bağlar seçilib — …» notice                    | (read-only notice, asks to pick an orchard)                                                | LandView                           | keep   | warning that asks the user to act                                                       | kept  |
| LTL-15 | `land.delete.note`, `land.impact.*`, wizard hints    | (dialog / drawer form notes)                                                               | DeleteParcelDialog, wizard/*       | keep   | form hints that prevent a wrong entry; `stepOf` is the step counter                     | kept  |
| LTL-16 | `land.rowCard.sectionsTail`, `splitTail`, `lossTail` | — hər {{term3}} üzrə sortlar və ağac sayı / — cərgə üzrə cəmi / — bu cərgəyə düşən qeydlər | ParcelRowCard.tsx:29, 88, 195, 283 | remove | repeat what the tiles, chips and loss lines below show (found in the live screenshot)   | built |

LTL-12 is superseded by LTL-16. Not touched (another module): the row card's materials block
(`materials.rowShare.captionTail`, `materials.rowShare.info`, `src/features/materials/components/ParcelRowMaterials.tsx`).

Layout: nothing removed sits in a card row, so no grid change. Seen live, not caused here: at 390 the 5th KPI card
(«Mülkiyyət / İcarə») sits alone in its row; on the empty «Test Bağı» it reads «Mülkiyyət 0% · İcarə 100%».

Live (`scripts/parity/lt/land-check.mjs`, 2026-12-20): 1280 / 390 list and detail, `sezon@`, `yeni@`: overflow 0, no
removed text left, the row card «i» opens inside the viewport (1280: x 365..625; 390: x 113..373).
