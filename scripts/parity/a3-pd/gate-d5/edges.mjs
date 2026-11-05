// Gate D5 (round 1): the point 5 edge set on «Əkim tarixi», «Ağac yaşı», «Məhsuldar ömür» and the save, both sides, on
// free rows (prototype owner data «Şaftalı bağı · 2-ci kvartal» 52-53; app mock «Alma bağı · 2-ci parsel» 1-2).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/edges.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const AGE = 'məs. 1 (0 = qələmə/toxmacar)';

const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const inputs = [...document.querySelectorAll('input')].filter(vis);
    const date = inputs.find((i) => i.type === 'date' && !i.title);
    const age = inputs.find((i) => i.placeholder === 'məs. 1 (0 = qələmə/toxmacar)');
    const life = inputs.find((i) => /^boşsa/.test(i.placeholder));
    const errOf = (i) => {
      const cell = i.closest('div')?.parentElement;
      const msgs = [...(cell?.querySelectorAll('p, [role="alert"], div') ?? [])]
        .filter((e) => vis(e) && e.children.length === 0 && e !== i)
        .map((e) => e.innerText.trim())
        .filter((t) => t && !/^(Əkim tarixi|Ağac yaşı|Məhsuldar ömür|—|\*)/.test(t));
      return [...new Set(msgs)].join(' | ');
    };
    const save = [...document.querySelectorAll('button')].find((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim()));
    const toasts = [...document.querySelectorAll('div, li')]
      .filter((e) => vis(e) && e.children.length <= 3 && /^[✓!]\s/.test(e.innerText.trim()))
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim());
    return {
      date: date?.value,
      age: age?.value,
      ageErr: age && errOf(age),
      life: life?.value,
      lifeErr: life && errOf(life),
      save: save ? (getComputedStyle(save).backgroundColor === 'rgb(203, 213, 225)' ? 'grey' : 'green') : 'closed',
      toasts: [...new Set(toasts)],
    };
  });

/** Sets an input value the way a user's typing ends (native setter + input + change), for values `fill` refuses. */
const setRaw = (loc, v) =>
  loc.evaluate((e, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }, v);

const typeInto = async (p, loc, text) => {
  await loc.click();
  await p.keyboard.press('Control+A');
  await p.keyboard.press('Delete');
  if (text) await p.keyboard.type(text);
  await p.waitForTimeout(250);
  await loc.blur();
  await p.waitForTimeout(700);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  if (side === 'app') {
    await d(p).locator('select').first().selectOption({ label: 'Şamaxı Bağı' });
    await p.waitForTimeout(800);
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 2-ci parsel');
  } else await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
  const [a, b] = side === 'app' ? ['1', '2'] : ['52', '53'];
  await d(p).getByPlaceholder('başlanğıc').first().fill(a);
  await d(p).getByPlaceholder('son').first().fill(b);
  await p.waitForTimeout(900);
  show('E0 rows typed', await state(p));

  const date = d(p).locator('input[type="date"]:not([title])').first();
  const age = d(p).getByPlaceholder(AGE);
  const life = d(p).locator('input[placeholder^="boşsa"]');

  // Date edge set (raw values, then typed partial date).
  for (const v of ['', '0001-01-01', '1989-12-31', '1990-01-01', '20255-01-01', '2026-11-06', '2024-03-15']) {
    await setRaw(date, v);
    await p.waitForTimeout(700);
    const s = await state(p);
    show(`D date «${v}»`, { date: s.date, save: s.save, warn: await p.evaluate(() => [...document.querySelectorAll('div,p')].some((e) => e.offsetParent && /^Tarix 1990-dan əvvəldir/.test(e.innerText.trim()))) });
  }
  // A half-typed date (only the day): Chrome keeps value '' until complete.
  await date.click();
  await p.keyboard.press('Control+A');
  await p.keyboard.press('Backspace');
  await p.keyboard.type('15');
  await p.waitForTimeout(600);
  show('D date half typed', await state(p));
  await setRaw(date, '2024-03-15');
  await p.waitForTimeout(600);

  // Age edge set: typed like a user.
  for (const v of ['', '0', '-3', '2.7', 'abc', '1e2', '999', '1']) {
    await typeInto(p, age, v);
    show(`A age «${v}»`, await state(p));
  }
  // ArrowUp in the age field.
  await age.click();
  await p.keyboard.press('ArrowUp');
  await p.waitForTimeout(400);
  show('A age ArrowUp from 1', (await state(p)).age);
  await typeInto(p, age, '1');

  // Lifespan edge set.
  for (const v of ['0', '-1', '2.5', 'abc', '1', '999', '']) {
    await typeInto(p, life, v);
    show(`L life «${v}»`, await state(p));
  }

  // Escape inside the age field and a click outside the drawer.
  await age.click();
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  show('X Escape in age: drawer open', (await state(p)).save !== 'closed');
  await p.mouse.click(5, 450);
  await p.waitForTimeout(700);
  show('X outside click: drawer open', (await state(p)).save !== 'closed');
} finally {
  await browser.close();
}
