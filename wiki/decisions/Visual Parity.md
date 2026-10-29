---
type: decision
updated: 2026-10-28
tags: [decision, design, parity, playwright]
---
# Visual Parity

## The rule

Owner rule (2026-10-27): **every screen must look exactly like the rendered prototype**
`C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` - modals, drawers, spacing, button order, texts.
Measure, never guess, and never design from a text spec («hazır şablon ola ola özbaşına dizayn dəyişmə»).

Why: on 2026-10-27 the owner caught screens built from agent-written specs: a registry modal at 420px with buttons on
the right where the prototype has 880px with buttons on the left, invented subtitles, an extra «remember me».

Consequences:

- Before building or changing a screen, open that screen in the prototype and measure it. Specs in
  `docs/design/*_SPEC.md` and `PATTERNS.md` help to find things; the rendered page decides.
- A prototype element whose backend is missing is **shown disabled** with a «tezliklə» hint through [[ComingSoon]]
  (owner answer Q17 in [[Open Questions]]); it is not hidden and not faked with frontend maths.
- Every difference that remains goes to `docs/design/VISUAL_DIFF.md` with its reason, and into the summary below.
- Allowed differences: prototype-only tooling (device preview toggle, demo data), the Shoomla logo instead of the
  «agri» placeholder, a visible focus ring (accessibility), and anything the backend-calculates rule forbids
  (ADR 0002 in [[ADR Index]]).

Source: `C:\Users\user\Desktop\Shoomla Front\progress.md` «RESUME HERE»; owner feedback memory
`prototype-visual-parity`; `docs\design\VISUAL_DIFF.md` header.

## Measuring method

### 1. Serve both sides

- Prototype: serve the export **read-only** from a shell (keep it running in the background):
  `python -I -m http.server 8090 --bind 127.0.0.1 --directory "C:/Users/user/Desktop/Layihə analizi və hesabat"`
  then open `http://127.0.0.1:8090/agri%20FMS.dc.html`. The login form is prefilled (`sahib@agroshefa.az` /
  `demo1234`); click «Daxil ol». Use `python`, not `python3` (on this machine `python3` is a Store stub).
- Do **not** use the claude.ai design link: it freezes the browser tab. The local export (2026-10-26) is the source.
- App: `npm run dev` (http://localhost:5173, MSW mock backend), demo login `sahib@shoomla.az` / `demo1234` (other
  roles: `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`).

### 2. Same viewport, same screen

- Compare at **1280px** (desktop) and **390px** (phone). Use the same height (e.g. 900) on both sides.
- Set the width **before** loading the prototype. Resizing a running prototype page crashes it (`removeChild`
  error); to change width, resize then reload / navigate again.
- Prototype on a phone: there is no visible nav at 390px; open it with the `panel-left` button in the top bar.
- Check that both tabs report the same pointer mode (`matchMedia('(pointer: coarse)').matches`): the touch rules
  (44px controls, 16px inputs) change sizes. Playwright device presets with touch (the repo's e2e `phone` project
  uses Pixel 7) probably switch to coarse; a plain `browser_resize` does not. Not verified, so check it.

### 3. Measure, do not eyeball

Use Playwright (MCP tools `browser_navigate`, `browser_resize`, `browser_click`, `browser_evaluate`,
`browser_take_screenshot`, `browser_tabs`) with one tab per side.

- **Computed styles** of the element: size, padding, gap, font size / weight / line height, colours, radius,
  border, shadow. Example snippet for `browser_evaluate`:

```js
(sel) => {
  const el = document.querySelector(sel);
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height, font: cs.fontSize, weight: cs.fontWeight,
    lh: cs.lineHeight, color: cs.color, bg: cs.backgroundColor, pad: cs.padding, gap: cs.gap,
    radius: cs.borderRadius, border: cs.border, shadow: cs.boxShadow };
}
```

- **Text positions** with `Range.getBoundingClientRect` on the text node, in both tabs (the prototype has almost no
  ids or classes, so find elements by their text). Example:

```js
(text) => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.textContent.trim() !== text) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const b = range.getBoundingClientRect();
    const cs = getComputedStyle(n.parentElement);
    return { x: b.x, y: b.y, w: b.width, h: b.height, font: cs.fontSize, weight: cs.fontWeight, color: cs.color };
  }
  return null;
}
```

- Target: text positions within **0-1.5px** of the prototype (what the 2026-10-27 pass reached).
- Computed colours come back as `rgb()`. Common ones: `rgb(15, 23, 42)` = `#0f172a` ink, `rgb(51, 65, 85)` =
  `#334155`, `rgb(71, 85, 105)` = `#475569`, `rgb(100, 116, 139)` = `#64748b`, `rgb(148, 163, 184)` = `#94a3b8`,
  `rgb(226, 232, 240)` = `#e2e8f0`, `rgb(241, 245, 249)` = `#f1f5f9`, `rgb(248, 250, 252)` = `#f8fafc`,
  `rgb(22, 163, 74)` = `#16a34a`, `rgb(21, 128, 61)` = `#15803d`, `rgb(240, 253, 244)` = `#f0fdf4`. Token names:
  [[Design System]].
- Screenshots of both at the same viewport for anything a number does not catch (weights, icon shapes, wrapping).

### 4. Read the prototype's own code

- Grep the html for the visible text to find the template line (`P:n`) and its inline style. Then check the three
  places that change what the inline string says:
  - the `R` object, P:8404-8458: viewport-dependent styles (`M = vw < 820`), e.g. `R.pageHead`, `R.drawerPanel`;
  - global `<style>` P:23-73 with `!important` rules: modal card padding / sticky header and footer (P:36-40,
    P:57-59), drawer padding from 960px (P:50-55), touch sizes (P:64-72), phone tables (P:63);
  - helper functions such as `statusBadge` (P:8229), `mkSel` (P:7658), `titleMap` / `actionMap` (P:8534-8564).
- The computed style is the truth; the inline string is only a hint.

### 5. Known traps

- **Typography first.** The prototype renders Inter 400-700 with `line-height: normal`. The app had no Inter (fell
  back to Segoe UI) and Tailwind's 1.5 line height, which shifted every measurement. Fixed by self-hosting Inter
  (`@fontsource-variable/inter`) and `html { line-height: normal }` (commit 419fd19); then every built screen was
  re-measured. If numbers drift everywhere, check fonts and line height before touching components.
- **Font weight 800**: the prototype asks for 800 in 34 places but loads only 400-700, so it renders 700. Computed
  styles report 800 on both sides; only a screenshot shows that the app's variable Inter renders a real 800.
- **Flex shares of the page-header buttons**: the prototype's `flex:1` / `flex:2` buttons keep their padding and
  border outside the 0% basis; the app reproduces this with `basis-7` (28px) in `PageHeader`.
- **MSW dies in a background tab**: the mock service worker of the app stops when its Playwright tab is in the
  background, and requests then fail with `ERR_CONNECTION_REFUSED`. Reload the app tab before measuring.
- **Playwright MCP browser locked** by another session: run a scratch `@playwright/test` `chromium` script from the
  repo root instead (screenshots + computed styles). The file must sit inside the repo so that `@playwright/test`
  resolves from `node_modules`; delete it afterwards and never commit it. Outline (the script used on 2026-10-27
  was not kept, so this is an example, not a copy):

```js
// measure.tmp.mjs in the repo root: node measure.tmp.mjs
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
await page.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
await page.getByText('Daxil ol', { exact: true }).click();
await page.screenshot({ path: 'C:/path/to/scratch/proto-390.png', fullPage: true });
console.log(await page.evaluate(() => getComputedStyle(document.body).fontFamily));
await browser.close();
```

### 6. Record

- Fix what can be fixed; write every remaining difference into `docs/design/VISUAL_DIFF.md` («Remaining
  differences and why») with the backend need (AN-n, L-n, P-n) or rule that blocks it, and «checked 1280 / 390,
  date» when a screen was compared.
- At ingest, update the summary below, the module page and [[log]].

Source: `C:\Users\user\Desktop\Shoomla Front\progress.md` «RESUME HERE» (lines 54-75) and phase 14c / 15d notes;
`docs\design\VISUAL_DIFF.md`; `src\shared\ui\PageHeader.tsx`; `playwright.config.ts`; prototype P:18-75.

## What is aligned

Aligned and re-measured on 2026-10-27 / 28: shell (scrollbars, 30px top-bar gutter, 212px logo block, 32px orchard
switcher, 44px Reyestr row, sidebar collapse to an icon rail, mobile menu), page header, modals (420px / 880px from
960px, 34 / 26px padding, sticky header and footer with `#eef2f7` hairlines, form buttons left, confirm buttons
right), form controls, registry form / detail / table / phone list, login / forgot / sent, land list / detail /
wizard (desktop and phone), archive dialog, plantings, field-work journal, plan drawer, complete F2 materials
(880px), piece pay, attendance. Patterns with their values: [[UI Patterns]].

Source: `C:\Users\user\Desktop\Shoomla Front\docs\design\VISUAL_DIFF.md` «Aligned», «Typography and second pass».

## Remaining differences (summary of VISUAL_DIFF.md, 2026-10-28)

| Where | Prototype | App | Reason |
|---|---|---|---|
| Top bar | desktop / phone preview toggle | not shown | prototype tooling |
| Brand | «agri» tile | Shoomla logo | brief: logo from `brend/` |
| All screens | no focus style | 2px green focus ring | accessibility |
| All screens | pointer on buttons only | pointer also on selects, checkboxes, labels; not-allowed when disabled | owner 2026-10-28 |
| Numbers | «0,2 ₼», «2100 ağac», «2,5 L» | «0,20 ₼», «2 100 ağac», «2,50 L» | shared number format |
| Registry sidebar | İşçilər, Kataloq and other groups | only Tərəflər | those tabs not built |
| Registry detail | «Mənbə», «Əlaqəli qeydlər — canlı» | not shown | AN-3, source field |
| Registry delete | «Heç bir qeyddə istifadə olunmayıb» | not shown | AN-3 |
| Land list | «Meyvə · Sort» variety band, group totals | fruit only, no totals | AN-19, AN-22 |
| Land phone cards | variety band | figures under the title | AN-19 |
| Land detail | Sıxlıq, Yaradan, per-row list | not shown | AN-13, AN-19, L-27 |
| Land wizard | owner picker for Mülkiyyət | hidden for owned land | backend rejects it (L-11) |
| Land wizard | «4-cü kvartal», «~1515 ağac/ha», position select | «yeni kvartal», no density, appended | frontend must not compute (L-6, L-21, L-32) |
| Land wizard step 4 | trellis norm lines | note only | materials module (L-43) |
| Archive dialog | «Kvartalı arxivə göndər?», linked count | «Arxivə göndərilsin?», effect text | tenant term accusative unsafe; AN-17 |
| 404 / placeholders | no counterpart | own pages | nothing to compare |
| Plantings list | «3,88 ha» + «5 880 ağac» | area only | AN-13, AN-29 |
| Plantings panel | sort colour, stage chip, life bar, «Sahə» | not shown | AN-40, AN-28, AN-27 |
| Plantings drawer | live calculation, row strip, R-15 banners, multi-variety | answer after submit, one variety per save | AN-26, AN-19, P-11 |
| Plantings Tarixçə | per-season yield / income | losses only | backend dropped per-planting seasons (P-38) |
| Sezonlar panel | «açıq · N/M sort bitdi», PƏNCƏRƏ / STATUS, clickable rows | «açıq», «—», not clickable | AN-43 |
| Sezonlar panel | «Kvartallar (N)» maturity list | not shown | AN-44 |
| Sezonlar archive | who / when / why, «məxrəc şübhəli» | range + «bağlı»; «Mayaya bax» tezliklə | AN-42; maya is finance |
| Close season F7 | 5-item checklist before submit | warnings after first submit (422) | checks are the backend's (AN-46) |
| Replant F5 | «maksimum N», blocked before submit | no maximum; blocked after 409 | AN-31, AN-47 |
| Sezonlar phone | six-column grid at 390px | same grid, long figures wrap | real figures would overflow |
| Field-work drawer | search-as-you-type pickers with «+ Yeni …» | native selects, same height / radius | registry writes out of scope |
| Field-work drawer | rate prefilled 25, save greyed until valid | catalogue rate as placeholder, errors after submit | untouched rate = no override; repo validates on submit |
| Field-work drawer | machinery / driver / day-over rows, agronomy / PHI banners | not shown | 15e, F-27, iteration 2 |
| Complete F2 | «Plan qədər», irrigation hours, motor-hours, fuel, agronomy / PHI gates | not shown | A3; sub-phases 15e-15f |
| Complete F2 materials | searchable batch picker | native select | same as drawer pickers |
| Complete F2 materials | error under the empty seeded line from the start | error after submit or typed value | no red line on an untouched form |
| Complete F2 materials | default line by recommendation / category | first batch (FIFO) | 15f; AN-61 |
| Complete F2 dose | drum × tank «Yaz», per-tank ml | not shown; material unit | machinery tank 15e; no unit conversion in frontend |
| Complete F2 dose | «… tövsiyə ilə …» | «… norma ilə …» | no recommendations yet (15f) |
| Fertiqasiya task | no «Materialsız tamamla» | allowed with a reason | 15e; no backend rule yet |
| Piece pay, Operator | open to every planner | disabled with a hint | rate is money (Q24) |
| Journal | text search | client filter on loaded range | no backend text search (F-20) |
| Attendance F5 | sum of typed counts; picker stays open | backend counts; picker opens on focus | no frontend sums |
| Attendance sheet | drivers from machinery lines | not mentioned | 15e |
| Attendance staff rows | do not wrap, page grows wider | wrap on a phone | prototype overflows with real names |

Shown disabled with «tezliklə» (Q17): top-bar search (AN-25), bell count (AN-6), registry İmport / İxrac (Q11), land
«Filtr» (L-35), terminology toggle (L-36), «Bağ» / «Mülkiyyət / İcarə» KPIs (L-31), archive «Səbəb» (L-24, AN-17),
plantings KPIs (AN-29, AN-30), status chip / yield cells (AN-30, AN-44), «İdarə et ›» seasons panel, «Cərgə
xəritəsi» (AN-19), planting «Sil» (AN-39, Q18), «Yeni əkin» mode / loss «köçürmə» (AN-32, AN-36), field-work
İmport / İxrac (S6:186, S6:197), «Davamiyyət tabeli» when the role has no attendance read, «İşə görə» pay mode
(AN-53, now built for day workers).

Unverified gaps noticed while writing the design pages (not yet in VISUAL_DIFF, measure before changing): the
read-only banner (P:270 `#e2e8f0` border, `#475569` text, 15px eye) vs the neutral `Callout`; `Modal.tsx` applies
no `shadow-modal`; toast icon circle and progress bar not reproduced by `sonner`; five `font-extrabold` uses.

Source: `C:\Users\user\Desktop\Shoomla Front\docs\design\VISUAL_DIFF.md` «Shown disabled» and «Remaining
differences and why».

Affects [[Modal]], [[Drawer]], [[Field]], [[KpiCard]], [[Registry]], [[Orchards and Land]],
[[Plantings and Seasons]], [[Field Work]], [[Auth and Shell]]. Related: [[Design System]], [[UI Patterns]], [[Working Rules]].
Back to [[index]].
