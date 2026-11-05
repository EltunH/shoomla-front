// Gate D5 (round 1): what a save writes (empty age, custom lifespan), what the next «Yeni əkmə» starts with, the edit
// of the new record (fields shown, double click on «Yadda saxla», toasts), both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/saveflow.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const AGE = 'məs. 1 (0 = qələmə/toxmacar)';

const fields = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const inputs = [...document.querySelectorAll('input')].filter(vis);
    const val = (pred) => inputs.find(pred)?.value;
    const toasts = [...document.querySelectorAll('div, li')]
      .filter((e) => vis(e) && e.children.length <= 3 && /^[✓!]\s/.test(e.innerText.trim()))
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim());
    return {
      open: [...document.querySelectorAll('button')].some((x) => vis(x) && /^(Əkməni yarat|Yadda saxla)$/.test(x.innerText.trim())),
      kv: val((i) => i.placeholder === 'kvartal axtar…'),
      sort: val((i) => i.placeholder === 'sort axtar…'),
      from: val((i) => i.placeholder === 'başlanğıc'),
      date: val((i) => i.type === 'date' && !i.title),
      age: val((i) => i.placeholder === 'məs. 1 (0 = qələmə/toxmacar)'),
      life: val((i) => /^boşsa/.test(i.placeholder)),
      lifePh: inputs.find((i) => /^boşsa/.test(i.placeholder))?.placeholder,
      toasts,
    };
  });

const protoRecords = (p) =>
  p.evaluate(() => {
    const v = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
    return (v.userEkmeler || [])
      .filter((e) => /\[\[52,5[23]\]\]/.test(JSON.stringify(e.rowRanges)))
      .map((e) => ({ id: e.id, sort: e.sort, date: e.plantDateIso, age: e.treeAge, life: e.lifespanYears, custom: e.lifespanCustom }));
  });

const bodies = [];
try {
  const p = await openPlantings(browser, side, width);
  p.on('request', (req) => {
    if (/\/v1\/plantings(\/[^/]+)?$/.test(new URL(req.url()).pathname) && ['POST', 'PATCH'].includes(req.method()))
      bodies.push(`${req.method()} ${req.postData()}`);
  });
  await openHeaderCreate(p, side);
  if (side === 'app') {
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
    await pick(p, side, 'sort axtar…', 'Gala');
    await d(p).getByPlaceholder('başlanğıc').first().fill('1');
    await d(p).getByPlaceholder('son').first().fill('2');
    await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
  } else {
    await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
    await d(p).getByPlaceholder('başlanğıc').first().fill('52');
    await d(p).getByPlaceholder('son').first().fill('53');
  }
  await d(p).locator('input[type="date"]:not([title])').first().fill('2024-03-15');
  await d(p).getByPlaceholder(AGE).fill('');
  await d(p).locator('input[placeholder^="boşsa"]').fill('7');
  await d(p).locator('input[placeholder^="boşsa"]').blur();
  await p.waitForTimeout(1000);
  show('V1 before save', await fields(p));
  await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
  await p.waitForTimeout(1500);
  show('V2 after save', await fields(p));
  if (side === 'proto') show('V2 proto record', await protoRecords(p));
  else show('V2 app body', bodies);

  // The next header create.
  await openHeaderCreate(p, side);
  show('V3 next create', await fields(p));
  await p.getByRole('button', { name: /^Ləğv et$/ }).click();
  await p.waitForTimeout(800);

  // Round 2: a header save opens no panel (G-1); open the saved kvartal, where the new record is expanded.
  if (!(await p.getByRole('button', { name: /^Redaktə$/ }).filter({ visible: true }).count())) {
    const row = p.getByText(side === 'app' ? '3-cü kvartal' : '2-ci kvartal', { exact: true }).filter({ visible: true });
    await (side === 'app' ? row.first() : row.nth(1)).click();
    await p.waitForTimeout(900);
  }
  // Edit of the new record: the expanded card's «Redaktə».
  const edits = p.getByRole('button', { name: /^Redaktə$/ });
  show('V4 Redaktə buttons visible', await edits.evaluateAll((els) => els.filter((e) => e.offsetParent).length));
  await edits.filter({ visible: true }).last().click();
  await p.waitForTimeout(1200);
  show('V5 edit open', await fields(p));
  await p.waitForTimeout(4500); // let the create toast go (4 s)
  const before = bodies.length;
  await p.getByRole('button', { name: /^Yadda saxla$/ }).dblclick();
  await p.waitForTimeout(1500);
  show('V6 after edit double click', { ...(await fields(p)), requests: bodies.slice(before) });
  if (side === 'proto') show('V6 proto records', await protoRecords(p));
} finally {
  await browser.close();
}
