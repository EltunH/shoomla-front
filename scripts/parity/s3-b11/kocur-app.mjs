// S3 B11e2b on the app: the «Bağlararası köçürmə» block (inventory docs/inventory/drafts/materials-tara-interfarm.md
// B-1 .. B-17) live on the dev server with the MSW seed, Sahib. Counterpart of b11e2-proto-kocur.mjs (same block
// measure: box, head, every heading / row with its leaf parts). `write` adds Quba → Şamaxı «Taxta palet» 3.5, a Şamaxı
// loss of 2 and the returns (the mock lives in this page only).
// Usage: node scripts/parity/s3-b11/kocur-app.mjs [width] [write]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const write = process.argv[3] === 'write';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);

/** The block as the prototype script measures it; null when absent. */
const block = (p, deep = false) =>
  p.evaluate((deep) => {
    const h = [...document.querySelectorAll('h2')].find((e) => e.innerText.trim() === 'Bağlararası köçürmə');
    const b = h?.closest('section');
    if (!b) return null;
    const sty = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} pad ${s.padding}`; };
    const r = b.getBoundingClientRect();
    const items = [...b.querySelectorAll(':scope > h3, :scope > ul > li')];
    const rows = items.map((c) => {
      const line = c.innerText.replace(/\n+/g, ' · ');
      if (!deep) return line;
      const parts = [...c.querySelectorAll('span, button')].filter((e) => e.children.length === 0 || e.tagName === 'BUTTON').map((e) => `${e.tagName} «${e.innerText.trim()}» ${sty(e)}${e.tagName === 'BUTTON' ? ` bd ${getComputedStyle(e).borderTopColor} rad ${getComputedStyle(e).borderRadius} min-h ${getComputedStyle(e).minHeight} ${getComputedStyle(e).cursor}` : ''}`);
      const s = getComputedStyle(c);
      return { line, box: sty(c), borderTop: `${s.borderTopWidth} ${s.borderTopColor}`, wrap: s.flexWrap, ls: s.letterSpacing, parts: c.tagName === 'H3' ? [] : parts };
    });
    const o = { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows };
    if (deep) {
      const head = b.firstElementChild;
      const s = getComputedStyle(b);
      o.card = `bd ${s.borderTopColor} rad ${s.borderRadius} bg ${s.backgroundColor} mb ${s.marginBottom} overflow ${s.overflow}`;
      o.head = `${sty(head)} bb ${getComputedStyle(head).borderBottomColor}`;
      o.icon = (() => { const i = head.querySelector('svg'); const q = i.getBoundingClientRect(); return `${Math.round(q.width)} ${getComputedStyle(i).color}`; })();
      o.title = [...head.querySelectorAll('h2, p')].map(sty);
    }
    return o;
  }, deep);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const modal = (p) =>
  dialog(p).evaluate((c) => {
    const card = c.closest('[role="dialog"]');
    const r = card.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => t.length < 200),
      inputs: [...card.querySelectorAll('input')].map((i) => `${i.type} «${i.value}»`),
      selects: [...card.querySelectorAll('select')].map((s) => `${s.value}=${s.options[s.selectedIndex]?.text}`),
      save: (() => { const b = [...card.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Qəbzi yaz'); return `${b.disabled ? 'grey' : 'green'} ${getComputedStyle(b).backgroundColor}`; })(),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const journalTop = (p, n = 2) => p.locator('section', { has: p.getByRole('heading', { name: 'Qəbz jurnalı' }) }).locator('tbody tr').evaluateAll((a, n) => a.slice(0, n).map((tr) => [...tr.cells].map((c) => c.innerText).join(' | ')), n);
async function appFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}
async function say(p, v) {
  await dialog(p).getByRole('spinbutton', { name: /^Say/ }).fill(v);
  await wait(p, 700);
}
async function pick(p, label, item) {
  const box = dialog(p).getByRole('combobox', { name: label });
  await box.click();
  await p.getByRole('option', { name: item, exact: true }).click();
  await wait(p);
}
/** Select the option whose text starts with `name`. */
const selectByText = async (select, name) =>
  select.selectOption(await select.evaluate((s, n) => [...s.options].find((o) => o.text.split(' · ')[0] === n).value, name));
async function newReceipt(p, kind, typeName, qty) {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(p);
  await selectByText(dialog(p).getByRole('combobox', { name: /^Tara növü/ }), typeName);
  await wait(p);
  await say(p, qty);
}
const qaytar = (p, name) =>
  p.locator('section', { has: p.getByRole('heading', { name: 'Bağlararası köçürmə' }) }).locator('li', { hasText: name }).getByRole('button', { name: 'Qaytar' });

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 900);

  show('Q1 block Quba', await block(p, true));
  show('Q1 Qaytar buttons on the page', await p.getByRole('button', { name: 'Qaytar', exact: true }).count());
  await qaytar(p, 'Bim').click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await wait(p, 700);
  show('Q2 Qaytar receipt', await modal(p));
  await say(p, '60');
  show('Q3 qty 60 (> net 55)', await modal(p));
  await say(p, '6000');
  show('Q3 qty 6000 (> balance)', await modal(p));
  await p.keyboard.press('Escape');
  await wait(p);
  show('Q4 after Escape open', await dialog(p).count());
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);
  await qaytar(p, 'Bim').click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  show('Q4 reopen prefilled again', (await modal(p)).inputs);
  await dialog(p).getByRole('button', { name: 'İmtina' }).click();
  await wait(p);

  await appFarm(p, 'Bütün bağlar');
  show('A1 block Bütün bağlar', await block(p, true));
  await appFarm(p, 'Şamaxı Bağı');
  show('S1 block Şamaxı', await block(p, true));

  if (write) {
    await appFarm(p, 'Quba Bağı');
    await newReceipt(p, 'kocur', 'Taxta palet', '3.5');
    await pick(p, /^Hara\b/, 'Şamaxı Bağı');
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('W1 toasts', await toasts(p));
    show('W1 block Quba', await block(p));
    await appFarm(p, 'Şamaxı Bağı');
    show('W2 block Şamaxı', await block(p, true));
    await newReceipt(p, 'itki', 'Taxta palet', '2');
    await pick(p, /^Haradan/, 'Şamaxı Bağı');
    await dialog(p).getByRole('textbox', { name: /^İtki|^Qeyd/ }).fill('sındı test');
    await wait(p);
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('W3 itki toasts', await toasts(p));
    show('W3 block Şamaxı', await block(p));
    await qaytar(p, 'Taxta palet').click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await wait(p, 700);
    show('W4 Qaytar Taxta palet (qR = min(3.5, 1.5))', await modal(p));
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('W4 toasts', await toasts(p));
    show('W4 journal', await journalTop(p, 1));
    show('W4 block Şamaxı', await block(p));
    // Plastik yeşik 10: a type change away and back, then a double click; the receipt is a «Köçürmə».
    await qaytar(p, 'Plastik yeşik').click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    const type = dialog(p).getByRole('combobox', { name: /^Tara növü/ });
    await selectByText(type, 'Bim');
    await wait(p);
    await selectByText(type, 'Plastik yeşik');
    await say(p, '4');
    show('W5 after the type change', await modal(p));
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).dblclick();
    await wait(p, 900);
    show('W5 toasts (double click)', await toasts(p));
    show('W5 journal', await journalTop(p, 2));
    show('W5 block Şamaxı', await block(p));
    // The rest of the yeşik in full: the row leaves Şamaxı and the out row leaves Quba.
    await qaytar(p, 'Plastik yeşik').click();
    await dialog(p).getByTestId('tara-balance').waitFor();
    await wait(p, 700);
    show('W6 Qaytar Plastik yeşik', (await modal(p)).inputs);
    await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 900);
    show('W6 journal', await journalTop(p, 1));
    show('W6 block Şamaxı', await block(p));
    await appFarm(p, 'Quba Bağı');
    show('W7 block Quba', await block(p));
  }
} finally {
  await browser.close();
}
