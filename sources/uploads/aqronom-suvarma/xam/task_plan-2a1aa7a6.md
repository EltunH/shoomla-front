# Task plan — Agromanager extraction N9 (brief labelled "N7", 2026-09-25)

Brief: Agronomist (advisor) flow · irrigation and water sources · weather. Pasted by owner 2026-09-25.
Renamed N9: N7 (season, 22.09) and N8 (finance, 24.09) already exist; `hesabat\agromanager-screens-n7\` is taken.
Test data prefix: `AZ-N9-`. Delete everything at the end; record soft-delete residue.
Forbidden: writes to spuitschrift.agromanager.eu (shared registry) · invoice Voltooien/Verzenden · touching 14.08 records, N7/N8 residue, owner's teelt "AZ Alma 1".

## Phase 1 — Session + map
Status: complete (packs, users/roles, settings sweep)

## Phase 2 — A. Advisor role (Q1-Q5)
Status: complete (Adviseur role text; advice = Aanleiding tag; live planned 5 -> executed 6; approval setting; Delen/Databases)

## Phase 3 — B. PHI + active substance (Q6-Q7)
Status: complete (harvest INV/2026/0002 saved without warning; control modal asks expected harvest dates; EMOD overview). Open: final Controleren not run (would write status on 14.08 record).

## Phase 4 — C. Irrigation + water sources (Q8-Q12)
Status: complete (sweep 16 pages; GlobalG.A.P. CB05 12 points; reports; Behandelingen Excel read; GeneralCriteria; Watertype broken)

## Phase 5 — D. Weather (Q13)
Status: complete (WeatherDetails 12:00 empty; AWS not connected; no risk model)

## Phase 6 — Cleanup + residue check
Status: complete (harvest, treatment 6, doc 21 deleted; stock recomputed; list sweep 0 hits; soft residue listed)

## Phase 7 — Report + README + self-audit
Status: complete
- Brief check: Q1-Q13 each has VAR/YOXDUR + screen or evidence file (report §1); not-found list §17; summary table §1; soft-delete residue §18.
- Deliberate deviations: number N9 instead of N7; output in hesabat\aqronom-suvarma\ (not hesabat root / agromanager-screens-n7) to avoid overwriting N7 season files.
- 18 screenshots present in ekranlar\ (all referenced in §19).

# Round 2 — owner 25.09: "heçnə cavabsız qalmasın, tam formada hazırla"
Sandbox rule: round-2 test treatments/harvests dated 2027, so a "Controleren" run for year 2027 does not touch the 14.08.2026 record.
Excluded (permission denied, left for owner): creating an Adviseur user account.

## Phase 9 — A4 approval flow
Status: blocked — settings change denied by the permission layer; setting verified unchanged (Nee). Left for owner (report §17).

## Phase 10 — B6/B7 PHI with real PHI data
Status: complete — BE perceel/teelt/locatie + DELAN 70 WG (PHI 42) treatment 01/07/2027, harvest 20/07/2027 (no warning, also after activation), EMOD 13/08/2027 on treatment/teeltfiche/overview (no flag), control 2027 -> "Veiligheidstermijn incorrect" + result format.

## Phase 11 — C9/C12 leftovers
Status: complete — template PDF read (Fruitconsult GG V5.2), flags mandatory + no effect, help-center has no text; Watertype still server error.

## Phase 12 — D13 weather platform (read-only)
Status: complete — AWS row status only; GetWeatherData -> weerFound false.

## Phase 13 — cleanup + report v2
Status: complete — harvest 3, treatment 7, teelt 4, perceel 3 deleted; locatie 3 undeletable (+ "België" in Landen); stock recomputed; period filter 2026; Weglot az; report v2 + README v2; 29 screenshots; no checkmark symbols in md files.
