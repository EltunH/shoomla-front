// Gate S3 B11d1 (round 2) on the app: re-check of the G-2 / G-6 / G-7 fixes and the controls that read the changed data
// («Haradan» visibility, the type select, the deposit field). A MutationObserver logs every distinct state of the card
// (from shown, height, type select, deposit field, error, save) so a one-frame flash is not missed.
// Usage: node scripts/parity/s3-b11/gate-receipt-r2-fixes.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });

const SNAP = () => {
  const c = [...document.querySelectorAll('[role=dialog]')].find((d) => /Tara qəbzi/.test(d.innerText));
  if (!c) return 'closed';
  const labels = [...c.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => l.innerText.trim());
  const sel = [...c.querySelectorAll('select')][1];
  const save = [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Qəbzi yaz');
  const dep = labels.find((l) => /^Depozit/.test(l));
  const depInput = dep ? [...c.querySelectorAll('input[type=number]')].at(-1)?.value : null;
  return `h=${Math.round(c.getBoundingClientRect().height)} from=${labels.some((l) => /^Haradan/.test(l))} type=${sel ? `${sel.value}«${sel.options[sel.selectedIndex]?.text}»` : '-'} dep=${dep ? `«${dep}» ${depInput}` : '-'} bal=${c.querySelector('[data-testid=tara-balance]')?.innerText ?? '-'} err=${c.querySelector('[role=alert]')?.innerText.trim() ?? '-'} save=${save ? (save.disabled ? 'off' : 'on') : '-'}`;
};
const startLog = (p) =>
  p.evaluate((snapSrc) => {
    const snap = new Function(`return (${snapSrc})()`);
    window.__t0 = performance.now(); window.__last = snap(); window.__log = [`+0ms ${window.__last}`];
    window.__obs?.disconnect();
    window.__obs = new MutationObserver(() => { const s = snap(); if (window.__last !== s) { window.__last = s; window.__log.push(`+${Math.round(performance.now() - window.__t0)}ms ${s}`); } });
    window.__obs.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  }, SNAP.toString());
const readLog = (p) => p.evaluate(() => { window.__obs?.disconnect(); return window.__log; });
const state = (p) => p.evaluate((snapSrc) => new Function(`return (${snapSrc})()`)(), SNAP.toString());

async function pick(p, label, item) {
  const input = dialog(p).getByRole('combobox', { name: label });
  if (!(await input.count())) return `(no picker ${label})`;
  await input.click();
  await wait(p, 250);
  const list = input.locator('xpath=..').getByRole('option');
  const items = await list.allInnerTexts();
  const hit = list.filter({ hasText: new RegExp(`^${item}$`) });
  if (item && (await hit.count())) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p);
  return items;
}
const kind = (p, k) => dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(k);
const type = (p, label) => dialog(p).getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label });
const fill = (p, label, v) => dialog(p).getByLabel(label).fill(v);
async function page(scope) {
  const p = await openApp(browser, '/materials', width);
  p.__bodies = [];
  p.on('request', (r) => { if (r.method() === 'POST' && /tara\/receipts$/.test(r.url())) p.__bodies.push(r.postData()); });
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);
  if (scope) {
    await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await p.getByText(scope, { exact: true }).last().click();
    await wait(p, 1000);
  }
  return p;
}
async function open(p) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await wait(p, 400);
}
async function saveAndBody(p) {
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 900);
  return { closed: (await state(p)) === 'closed', body: p.__bodies.at(-1) ?? null };
}

try {
  // G-2: a kind change / type change in Şamaxı Bağı (no holders): does «Haradan» flash in?
  {
    const p = await page('Şamaxı Bağı');
    await open(p);
    await startLog(p);
    await kind(p, 'qayit');
    await wait(p, 800);
    show('G2 Şamaxı gonder → qayit', await readLog(p));
    await startLog(p);
    await type(p, 'Bim · 1 ₼');
    await wait(p, 800);
    show('G2 Şamaxı qayit type → Bim', await readLog(p));
    await startLog(p);
    await kind(p, 'qaldi');
    await wait(p, 800);
    show('G2 Şamaxı qayit → qaldi', await readLog(p));
    await startLog(p);
    await dialog(p).getByLabel(/^Say/).focus();
    await p.keyboard.type('12', { delay: 120 });
    await wait(p, 800);
    show('G2 Şamaxı qaldi typing 12', await readLog(p));
    await p.context().close();
  }

  // G-6: a place in another farm takes that farm's same-name type, else its first
  {
    const p = await page();
    await open(p);
    await kind(p, 'alis');
    await fill(p, /^Say/, '1');
    await wait(p);
    await type(p, 'Taxta palet · 15 ₼');
    await wait(p);
    await startLog(p);
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await wait(p, 700);
    show('G6 alis Taxta palet → Hara Şamaxı (no same name)', await readLog(p));
    await startLog(p);
    await pick(p, /^Hara\b/, 'Quba Bağı');
    await wait(p, 700);
    show('G6 alis → Hara back to Quba', await readLog(p));
    await kind(p, 'gonder');
    await wait(p);
    await startLog(p);
    await pick(p, /^Haradan/, 'Şamaxı Bağı');
    await wait(p, 700);
    show('G6 gonder Haradan Şamaxı', await readLog(p));
    show('G6 gonder Hara options (Şamaxı side)', await pick(p, /^Hara\b/, 'Bakı Marketləri ASC'));
    show('G6 gonder state', await state(p));
    await kind(p, 'kocur');
    await wait(p, 700);
    show('G6 kocur after gonder Şamaxı (from reset to home)', await state(p));
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await wait(p, 700);
    show('G6 kocur Quba → Şamaxı', await state(p));
    await kind(p, 'qayit');
    await wait(p, 700);
    show('G6 qayit (to home)', await state(p));
    show('G6 qayit holders', await pick(p, /^Haradan/, 'Bakı Marketləri ASC'));
    await startLog(p);
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await wait(p, 900);
    show('G6 qayit Bakı Marketləri ASC → Hara Şamaxı (cross-farm return)', await readLog(p));
    await startLog(p);
    await pick(p, /^Hara\b/, 'Quba Bağı');
    await wait(p, 900);
    show('G6 qayit → Hara back to Quba', await readLog(p));
    await p.context().close();
  }
  {
    const p = await page();
    await open(p);
    await pick(p, /^Haradan/, 'Şamaxı Bağı');
    await fill(p, /^Say/, '1');
    await wait(p, 700);
    await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
    show('G6 gonder from Şamaxı before save', await state(p));
    show('G6 gonder from Şamaxı save', await saveAndBody(p));
    await p.context().close();
  }

  // G-7: a hidden deposit counts as empty; a party with an open deposit after one without, and the reverse
  {
    const p = await page();
    // a second holder of Plastik yeşik without an open deposit: gonder 10 to Box Pak MMC (a Quba registry party), no deposit
    await open(p);
    await fill(p, /^Say/, '10');
    await wait(p, 600);
    show('G7 seed hara', await pick(p, /^Hara\b/, 'Box Pak MMC'));
    show('G7 seed save', await saveAndBody(p));
    await open(p);
    await fill(p, /^Say/, '1');
    await fill(p, /^Depozit/, '5');
    await wait(p, 600);
    await kind(p, 'qayit');
    await wait(p, 700);
    show('G7 qayit, deposit 5 typed on gonder', await state(p));
    show('G7 qayit holders', await pick(p, /^Haradan/, 'Bakı Marketləri ASC'));
    await wait(p, 700);
    show('G7 qayit Bakı (open deposit)', await state(p));
    await startLog(p);
    await pick(p, /^Haradan/, 'Box Pak MMC');
    await wait(p, 900);
    show('G7 Bakı → Box Pak MMC (no open deposit)', await readLog(p));
    await startLog(p);
    await pick(p, /^Haradan/, 'Bakı Marketləri ASC');
    await wait(p, 900);
    show('G7 Fermer → Bakı (open deposit, the kept 5 comes back)', await readLog(p));
    await fill(p, /^Depozit/, '100');
    await wait(p, 900);
    show('G7 Bakı deposit 100 (open 90)', await state(p));
    await startLog(p);
    await pick(p, /^Haradan/, 'Box Pak MMC');
    await wait(p, 900);
    show('G7 deposit 100 → Fermer (hidden)', await readLog(p));
    show('G7 save at Fermer', await saveAndBody(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
