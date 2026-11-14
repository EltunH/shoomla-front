# Owner questions: group B14d + B15a .. B15d (land: Aqronom reads, kvartal detail cells, field materials, timeline)

Written 2026-11-14 under «Group run order» (repo `CLAUDE.md`). The builder waits for the answers here and nowhere
else. Write a letter (or your own words) on each «Cavab:» line; an empty line means the default stays.

Inventories behind these questions: `docs/inventory/drafts/land-aqronom-reads.md` (B14d),
`docs/inventory/drafts/land-detail-cells-b15a.md` .. `-b15d.md` (B15). Prototype = `sources/agri FMS.dc.html`, P:line =
its line. Live runs: `scripts/parity/s3-b14d/out/`, `scripts/parity/s3-b15/out/` (owner data 2026-11-03).

Not asked, because a source already answers (so nothing is cut silently):

- Aqronom reads the whole land module, view only: LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`). Live: qa-aqronom
  and qa-baxis are equal line for line inside «Bağlar & Torpaq» at 1280 and 390. This also closes Q98.
- View roles get no write button (the prototype shows «Əkmə qeyd et», «Redaktə», «Sil», «Anbara qaytar», «Yararsız» and
  refuses on save): OQ-25 a.
- «Sortlar» on the kvartal detail for Mühasib and Aqronom: the prototype shows it to both (live); the app hides it
  today because it is tied to the Əkmələr permission. It will be shown (B14d), no question.
- «Bütün bağlar» is view only: OQ-2 c. One line per stored field record: Q40 a. A catalogue material is needed for a
  move: Q84 a. One success toast per write (no «Yadda saxlanıldı» first): B9b gate decision.

Found outside this group (no question, added to the plan): the audit answer FW-19
(`docs/OWNER_QUESTIONS_2026-11-03.md:443`) says Aqronom sees «Sahə işləri» (view) and replaces the Q21 default, but no
plan file had it. It is filed in `task_plan.md` Phase S as its own slice after this group; it touches Q117 below.

---

## Q109 - the blue «view only» note under «Bütün bağlar» (open since 2026-11-13)

- Context: under «Bütün bağlar» the land list and the kvartal detail are view only (OQ-2 c). The app shows a role that
  may write a blue note: «Bütün bağlar seçilib — bütün bağların cəmi, yalnız baxış. Kvartal əlavə etmək və dəyişmək
  üçün yuxarıdan bir bağ seçin.» (as Materiallar). It moves the page 55 px down (phone 92).
- Prototype: no note; the write buttons work there (P:266-289, P:10598-10600).
- Choices: a) keep the note on the list and the detail; b) no note, the buttons are simply missing.
- Default (applied): a.
- Cavab:

## Q113 - which rows get the sort finder ring on the kvartal detail (B14c, built with B16, not in this group)

- Context: asked now so it does not wait later. When a sort is picked in the finder, the prototype rings the matching
  rows in the kvartal's rows card.
- Prototype: a row is ringed when its sort text contains the picked name, so «Gala» also rings «Galaxy»; it uses the
  label from before the losses (`docs/inventory/land-sort-finder.md` I-17; ring P:10643-10657, finder hits P:10831-10843).
- Choices: a) ring exactly the rows the finder hit lists for that kvartal; b) the prototype's text match.
- Default: a.
- Cavab:

## Q114 - the menu link «Bağlar & Torpaq» after another module (open since 2026-11-13)

- Context: a kvartal detail is open, the user goes to another module and comes back by the menu.
- Prototype: the detail stays open; the menu link shows it again (state, not an address).
- App: every page has its own address; the menu link opens the land list, the browser Back button returns to the
  detail. The finder panel and the picked sort are kept in both.
- Choices: a) the menu link opens the list, as every other module of the app; b) it reopens the last open detail.
- Default (applied): a.
- Cavab:

## Q115 - where «Bu sezon su» on the kvartal detail leads (B15a)

- Context: the new cell «Bu sezon su» («6 saat · 1 suvarma · sezon 01.01.2026-dən») is a button. The app has no
  «Suvarma & Göllər» module yet (a placeholder page).
- Prototype: opens «Suvarma & Göllər» on its «Jurnal» tab (P:10701, live). A role without that module (qa-muhasib)
  lands on «İdarə paneli» instead (live `scripts/parity/s3-b15/out/confirm-water-roles-1280.txt`); Aqronom and Baxış land
  on the module with the read-only banner.
- Choices: a) a link to the irrigation page for every role, as «Göllər bölməsi →» on the lakes card already is (a role
  without the module is sent to its start page, the same end as the prototype); b) a link only for roles with the
  irrigation module, plain text for the others; c) plain text for everyone until the module exists.
- Default: a.
- Cavab:

## Q116 - what the kvartal detail remembers between kvartals (B15b, B15d)

- Context: two new blocks on the detail open and close: «Sahədəki materiallar · N qeyd» and «Tarixçə» (with the filter
  chips «Hamısı», «Sahə işləri», «Əkmə & itki», «Struktur» and «Daha çox göstər»).
- Prototype: one open flag per block and one filter for the whole session: the next kvartal opens with the blocks open
  and the same filter; a page reload closes them (P:10709, P:10735, P:10746, live at 1280 and 390). It also keeps how
  many pages of the timeline were opened.
- Choices: a) keep the open flags and the filter for the session, but each kvartal starts at its first 15 events;
  b) also keep the page count; c) every kvartal opens closed, on «Hamısı».
- Default: a (the app reads the timeline page by page from the server; as Q100 a for the list).
- Cavab:

## Q117 - timeline events for a role without «Sahə işləri» or «Əkmələr» (new, B15d)

- Context: the merged «Tarixçə» lists structure changes, plantings, losses and field work (with crew and the
  materials used). In the app Mühasib has neither «Sahə işləri» nor «Əkmələr»; Aqronom has no «Əkmələr» (and no «Sahə
  işləri» until FW-19 is built).
- Prototype: the events are built with no role check (P:10721-10733). Live: qa-muhasib, whose menu has neither module,
  sees «Tarixçə · 13 hadisə · struktur, əkmə, itki, sahə işləri, yığım» on QA-SEZON «Alma bağı · 1-ci kvartal»
  (`scripts/parity/s3-b15/out/confirm-proto-all-1280.txt:134`).
- Choices: a) every role that reads the kvartal detail sees every event kind, as the prototype; b) the backend leaves
  out field-work events for roles without «Sahə işləri» and planting / loss events for roles without «Əkmələr»; c) as
  b, and those chips are hidden too.
- Default: a. Weak point: field-work details (crew, materials) reach a role that cannot open the field-work journal;
  the backend decides who reads what in the end (AN-183).
- Cavab:
