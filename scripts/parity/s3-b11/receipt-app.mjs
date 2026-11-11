// S3 B11d1 «Tara qəbzi» on the app (MSW mock): counterpart of scripts/parity/s3-b11/receipt-proto.mjs, same steps and
// probes. Usage: node scripts/parity/s3-b11/receipt-app.mjs [width] [write]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });

const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    const save = [...c.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz');
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      labels: [...c.querySelectorAll('label')].filter(vis).map((l) => l.innerText.trim().replace(/\s+/g, ' ')),
      lines: c.innerText.split('\n').map((t) => t.trim()).filter((t) => /—|seçin|yazın|çatmır|eyni|Dəyər|yoxdur|bilməz/.test(t)),
      inputs: [...c.querySelectorAll('input')].filter(vis).map((i) => `${i.type}=${i.value}`),
      selects: [...c.querySelectorAll('select')].filter(vis).map((s) => s.value),
      save: save ? `${getComputedStyle(save).backgroundColor} ${save.disabled ? 'disabled' : 'enabled'}` : null,
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role=status], [role=status]')].map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const box = (p, label) => dialog(p).getByRole('combobox', { name: label });
async function field(p, label, value) {
  const el = dialog(p).getByLabel(label);
  await el.fill(value);
  await wait(p);
}
async function pick(p, label, item) {
  const input = box(p, label);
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
const kind = (p, k) => dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(k).then(() => wait(p));
const type = (p, label) => dialog(p).getByRole('combobox', { name: /^Tara növü/ }).selectOption({ label }).then(() => wait(p));
const open = async (p) => { await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click(); await dialog(p).getByTestId('tara-balance').waitFor(); };
const cancel = async (p) => { await dialog(p).getByRole('button', { name: 'İmtina' }).click(); await wait(p); };
const styles = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const st = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopColor} pad ${s.padding} rad ${s.borderRadius} m ${s.margin}`; };
    const err = c.querySelector('[role=alert]');
    return {
      balance: st(c.querySelector('[data-testid=tara-balance]')),
      value: st(c.querySelector('[data-testid=tara-value]')),
      errorBox: st(err), errorText: st(err?.querySelector('span')), errorIcon: st(err?.querySelector('svg')),
      label: st(c.querySelector('label')),
      input: st(c.querySelector('input[type=number]')),
      head: st(c.firstElementChild), foot: st(c.lastElementChild),
    };
  });

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 800);

  await open(p);
  show('A1 open', await modal(p));
  await p.keyboard.press('Escape');
  await wait(p);
  show('A1 after Escape open', !!(await modal(p)));
  await p.mouse.click(4, 450);
  await wait(p);
  show('A1 after outside click open', !!(await modal(p)));
  await field(p, /^Say/, '99999');
  await pick(p, /^Hara\b/, 'Bakı Marketləri ASC');
  show('A2 styles over', await styles(p));
  show('A2 over', await modal(p));
  await field(p, /^Say/, '1.5');
  show('A2b 1.5', (await modal(p)).lines);
  await field(p, /^Say/, '1');
  await field(p, /^Tarix/, '');
  show('A3 empty date', await modal(p));
  await field(p, /^Tarix/, '2026-11-11');
  await field(p, /^Depozit/, '5');
  await field(p, /^Qeyd/, 'x1');
  await kind(p, 'satis');
  show('A4 gonder→satis kept', await modal(p));
  await kind(p, 'qayit');
  show('A5 →qayit (from cleared, to farm)', await modal(p));
  show('A5 qayit to options', await pick(p, /^Hara\b/, ''));
  await pick(p, /^Haradan/, 'Bakı Marketləri ASC');
  await type(p, 'Taxta palet · 15 ₼');
  show('A6 qayit type change clears from', await modal(p));
  show('A6 qayit Taxta palet holders', await pick(p, /^Haradan/, ''));
  await type(p, 'Bim · 1 ₼');
  show('A7 qayit Bim', await modal(p));
  show('A7 styles', await styles(p));
  await kind(p, 'itki');
  await type(p, 'Plastik yeşik · 3 ₼');
  show('A8 itki from options', await pick(p, /^Haradan/, ''));
  show('A8 itki state', await modal(p));
  await kind(p, 'gonder');
  show('A9 gonder from options', await pick(p, /^Haradan/, ''));
  await kind(p, 'alis');
  await field(p, /^Say/, '1.5');
  show('A10 alis 1.5', await modal(p));
  await kind(p, 'kocur');
  show('A12 kocur to options', await pick(p, /^Hara\b/, ''));
  await cancel(p);
  show('A13 after İmtina open', !!(await modal(p)));

  const balance = p.locator('section', { has: p.getByRole('heading', { name: /Balans/ }) });
  await balance.getByRole('button', { name: /^Bakı Marketləri ASC/ }).click();
  await wait(p);
  await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).first().click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await wait(p);
  show('Q1 Qaytar prefill', await modal(p));
  await cancel(p);

  if (write) {
    await open(p);
    await kind(p, 'itki');
    await field(p, /^Say/, '1');
    await field(p, /^İtki səbəbi/, 'sındı');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 700);
    show('W1 itki saved', await toasts(p));
    const top = () => p.evaluate(() => { const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı'); return [...s.querySelectorAll('tbody tr')].slice(0, 1).map((tr) => [...tr.cells].map((c) => c.innerText).join(' | ')); });
    show('W1 journal top', await top());
    await open(p);
    await kind(p, 'kocur');
    await field(p, /^Say/, '1');
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 700);
    show('W2 kocur saved', await toasts(p));
    show('W2 journal top', await top());
  }

  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(p, 800);
  // «Bütün bağlar» is view only (owner OQ-2 c): no «Yeni tara qəbzi», no «Qaytar».
  show('B1 all farms header button', await p.getByRole('button', { name: 'Yeni tara qəbzi' }).count());
  await balance.getByRole('button', { name: /^Bakı Marketləri ASC/ }).click();
  await wait(p);
  show('B1 all farms Qaytar', await p.getByRole('dialog').getByRole('button', { name: 'Qaytar' }).count());
} finally {
  await browser.close();
}
