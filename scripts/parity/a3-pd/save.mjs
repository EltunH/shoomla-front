// A3-PD slice D5: «Əkim tarixi» / «Ağac yaşı» / «Məhsuldar ömür», geometry box, save grey state, future date, save,
// double click, both sides. Map: wiki/prototype/Planting Drawer Logic.md §7-§8.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/save.mjs [proto|app] [width] [part]
// part: fields (default) | gate | save
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'fields';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const AGE = 'məs. 1 (0 = qələmə/toxmacar)';

/** The date / age / lifespan cells, the 1990 warning, the geometry box and the save button. */
const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const inputs = [...document.querySelectorAll('input')].filter(vis);
    const date = inputs.find((i) => i.type === 'date' && !i.title);
    const age = inputs.find((i) => i.placeholder === 'məs. 1 (0 = qələmə/toxmacar)');
    const life = inputs.find((i) => /^boşsa/.test(i.placeholder));
    const warn = [...document.querySelectorAll('div, p')].find((e) => vis(e) && /^Tarix 1990-dan əvvəldir/.test(e.innerText.trim()));
    const cap = [...document.querySelectorAll('div, p')].find((e) => vis(e) && e.innerText.trim() === 'Kvartal qeydindən — həndəsə buradan gəlir, burada dəyişilmir');
    const geo = cap?.parentElement;
    const save = [...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()));
    const css = (e, ...ps) => (e ? ps.map((k) => getComputedStyle(e)[k]).join(' / ') : null);
    return {
      date: date && { value: date.value, box: box(date), max: date.max || null, min: date.min || null },
      age: age && { value: age.value, box: box(age) },
      life: life && { value: life.value, placeholder: life.placeholder, box: box(life) },
      warn: warn && { text: warn.innerText.trim(), css: css(warn, 'fontSize', 'fontWeight', 'color', 'marginTop') },
      geo: geo && {
        text: geo.innerText.replace(/\s+/g, ' ').trim(),
        css: css(geo, 'backgroundColor', 'borderTopColor', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft'),
        cap: css(cap, 'fontSize', 'fontWeight', 'color'),
        line: css(cap.nextElementSibling, 'fontSize', 'fontWeight', 'color', 'marginTop'),
        box: box(geo),
      },
      save: save && `${save.innerText.trim()} ${css(save, 'backgroundColor', 'color', 'cursor')} disabled=${save.disabled}`,
      toast: [...document.querySelectorAll('div, li, [role="status"]')]
        .filter((e) => vis(e) && /^\W*(Əkmə tarixi gələcəkdə ola bilməz — tarixi yoxlayın\.|Yadda saxlanıldı)\W*$/.test(e.innerText.trim()))
        .map((e) => e.innerText.trim())
        .slice(0, 2),
      open: Boolean([...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()))),
    };
  });

const dateInput = (p) => d(p).locator('input[type="date"]:not([title])').first();
const setDate = async (p, v) => {
  await dateInput(p).fill(v);
  await p.waitForTimeout(500);
};
const fillRange = async (p, from, to, tpr) => {
  await d(p).getByPlaceholder('başlanğıc').first().fill(from);
  await d(p).getByPlaceholder('son').first().fill(to);
  if (tpr !== undefined) await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill(tpr);
  await p.waitForTimeout(900);
};
const saveBtn = (p) => p.getByRole('button', { name: /^(Əkməni yarat|Yadda saxla)$/ });
// The app mock's free rows are on Şamaxı Bağı rows 1-20 (f2k4, «Alma bağı · 2-ci parsel»); the owner data's on «Şaftalı bağı ·
// 2-ci kvartal» 52-65.
const FREE = side === 'app' ? { kv: 'Alma bağı · 2-ci parsel', a: '1', b: '2' } : { kv: 'Şaftalı bağı · 2-ci kvartal', a: '52', b: '53' };
const toFree = async (p) => {
  if (side === 'app') {
    await d(p).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(800);
  }
  await pick(p, side, 'kvartal axtar…', FREE.kv);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  if (part === 'fields') {
    show('F1 open', await state(p));
    for (const v of ['1989-12-31', '1990-01-01', '']) {
      await setDate(p, v);
      show(`F2 date «${v}»`, await state(p));
    }
    await setDate(p, '2024-03-15');
    for (const v of ['-3', '2.7', '', '0', '5']) {
      await d(p).getByPlaceholder(AGE).fill(v);
      await p.waitForTimeout(300);
      await d(p).getByPlaceholder(AGE).blur();
      await p.waitForTimeout(300);
      show(`F3 age «${v}»`, (await state(p)).age);
    }
    for (const kv of side === 'app' ? ['Alma bağı · 1-ci kvartal', 'Şaftalı bağı · 1-ci kvartal'] : ['Alma bağı · 1-ci kvartal', 'Şaftalı bağı · 2-ci kvartal', 'Nar bağı · 1-ci kvartal']) {
      await pick(p, side, 'kvartal axtar…', kv);
      const s = await state(p);
      show(`F4 ${kv}`, { life: s.life, geo: s.geo });
    }
  } else if (part === 'gate') {
    await toFree(p);
    show('G1 no rows', (await state(p)).save);
    await fillRange(p, FREE.a, FREE.b);
    show('G2 free rows', (await state(p)).save);
    await setDate(p, '');
    show('G3 empty date', (await state(p)).save);
    await setDate(p, '2099-01-01');
    show('G4 future date', (await state(p)).save);
    await saveBtn(p).click();
    await p.waitForTimeout(600);
    show('G5 future date save', await state(p));
    await setDate(p, '2024-03-15');
    await d(p).getByPlaceholder(AGE).fill('');
    await p.waitForTimeout(500);
    show('G6 empty age', (await state(p)).save);
    await d(p).getByPlaceholder(AGE).fill('1');
    await d(p).locator('input[placeholder^="boşsa"]').fill('0');
    await p.waitForTimeout(500);
    show('G7 lifespan 0', (await state(p)).save);
    await d(p).locator('input[placeholder^="boşsa"]').fill('');
    await pick(p, side, 'sort axtar…', 'Digər sort…');
    await p.waitForTimeout(500);
    show('G8 custom sort empty', (await state(p)).save);
  } else if (part === 'save') {
    // Prototype: free owner rows Şaftalı 2-ci 52-53. App: the screen's own orchard, f1k3 Gala 1-2 with 5 a row (an
    // «add» next to Golden), so the kvartal panel can open on this screen.
    if (side === 'app') {
      await pick(p, side, 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
      await pick(p, side, 'sort axtar…', 'Gala');
      await fillRange(p, '1', '2', '5');
    } else {
      await toFree(p);
      await fillRange(p, FREE.a, FREE.b);
    }
    await setDate(p, '2024-03-15');
    show('S1 before', (await state(p)).save);
    // App: every planting create sent (the mock answers in the browser, so count the page's requests).
    const posts = [];
    p.on('request', (req) => {
      if (req.method() === 'POST' && /\/v1\/plantings$/.test(req.url())) posts.push(req.url());
    });
    await saveBtn(p).dblclick();
    await p.waitForTimeout(1500);
    const s = await state(p);
    show('S2 after double click', { save: s.save, toast: s.toast, open: s.open, posts: posts.length });
    if (side === 'proto') {
      // Records written by the save: the prototype keeps user plantings in localStorage (`userEkmeler`).
      show('S3 records on rows 52-53', await p.evaluate(() => {
        const out = [];
        for (const k of Object.keys(localStorage)) {
          let v; try { v = JSON.parse(localStorage.getItem(k)); } catch { continue; }
          const list = v && Array.isArray(v.userEkmeler) ? v.userEkmeler : null;
          if (list) out.push(...list.filter((e) => JSON.stringify(e.rowRanges) === '[[52,53]]').map((e) => ({ id: e.id, sort: e.sort, date: e.plantDateIso, age: e.treeAge, life: e.lifespan })));
        }
        return out;
      }));
    }
    // What the screen shows after the drawer closed. Not evidence of what a save opens: in the prototype the second
    // click of the double click lands on the list row under the closed drawer and opens that kvartal (gate D5 G-1);
    // a single-click save is `gate-d5/panel.mjs`, the edit save `gate-d5/lifeedit.mjs`.
    const ROWS = side === 'app' ? '1–2' : '52–53';
    show('S4 screen after save', await p.evaluate((ROWS) => [...document.querySelectorAll('div, tr, li')].filter((e) => e.offsetParent && e.children.length < 6 && e.innerText.includes(ROWS)).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).slice(-2), ROWS));
  }
} finally {
  await browser.close();
}
