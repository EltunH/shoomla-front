// S3 B6 (audit D-5): «Yeni məsrəf» split lines with the farm-wide and per-product kvartal group options.
// Map: wiki/prototype/Finance Expense Drawer Logic.md §3, §5 (closed season), §6 (save); Finance Maya Logic.md (group lines).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b6/proto.mjs [width] [opts|save|all]
import { chromium, openFin, modal, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const drawer = async (p) => {
  const m = await modal(p);
  return m ? { text: m.text, inputs: m.inputs, save: m.buttons.at(-1) } : null;
};
const fill = async (p, placeholder, v, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).fill(v);
  await p.waitForTimeout(250);
};
const pick = async (p, placeholder, label, nth = 0) => {
  await p.locator(`input[placeholder="${placeholder}"]`).nth(nth).click();
  await p.waitForTimeout(300);
  const items = await p.evaluate((label) => {
    const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
    if (!dd) return [];
    const kids = [...dd.children].filter((k) => k.innerText.trim());
    const hit = label ? kids.find((k) => k.innerText.trim() === label) : kids[0];
    if (hit) hit.click();
    return kids.map((k) => k.innerText.trim());
  }, label ?? null);
  await p.waitForTimeout(300);
  return items;
};
const btn = (p, name) => p.getByRole('button', { name, exact: true }).last().click().then(() => p.waitForTimeout(300));
const lineText = async (p) => (await drawer(p)).text.filter((x) => /CƏMİ|Bütün kvartallara|sort axtar|cərgə|₼$|Cərgə intervalı|BAĞLI/.test(x));

async function start(p) {
  await btn(p, 'Yeni məsrəf');
  await pick(p, 'işçi axtar…');
  await pick(p, 'işçi axtar…', null, 1);
  await btn(p, 'Kvartal üzrə bölgü');
}

try {
  if (on('opts')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    show('O1 kvartal options (all)', await pick(p, 'kvartal axtar…', 'Alma bağı — bütün kvartallar (4)'));
    show('O2 after a product group', await lineText(p));
    show('O2 inputs', (await drawer(p)).inputs);
    show('O2 sort options of a group', await pick(p, 'sort axtar… (boş = hamısı)', null));
    await fill(p, '₼ *', '30');
    show('O3 group + 30', { text: await lineText(p), save: (await drawer(p)).save });
    await btn(p, '+ Kvartal əlavə et');
    await pick(p, 'kvartal axtar…', 'Quba Bağı — bütün kvartallar (8)', 1);
    await fill(p, '₼ *', '20', 1);
    show('O4 + farm group 20', { text: await lineText(p), save: (await drawer(p)).save });
    // Switch the first line from the group to a single kvartal: sort and rows come back.
    await pick(p, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal', 0);
    show('O5 back to one kvartal', await lineText(p));
    // Search the group options.
    await p.locator('input[placeholder="kvartal axtar…"]').nth(0).fill('bütün');
    await p.waitForTimeout(300);
    show('O6 search «bütün»', await p.evaluate(() => {
      const dd = [...document.querySelectorAll('div[data-selbox] div')].find((d) => getComputedStyle(d).position === 'absolute' && d.offsetParent);
      return dd ? [...dd.children].map((k) => k.innerText.trim()).filter(Boolean) : [];
    }));
    await p.keyboard.press('Escape');
    await p.context().close();
    for (const farm of ['Şamaxı Bağı', 'Test']) {
      const q = await openFin(browser, width, { tab: 'Məsrəf', farm });
      await start(q);
      show(`O7 ${farm} options`, await pick(q, 'kvartal axtar…', null));
      await q.context().close();
    }
  }

  if (on('save')) {
    const p = await openFin(browser, width, { tab: 'Məsrəf', farm: 'Quba Bağı' });
    await start(p);
    await pick(p, 'kvartal axtar…', 'Alma bağı — bütün kvartallar (4)');
    await fill(p, '₼ *', '30');
    await btn(p, '+ Kvartal əlavə et');
    await pick(p, 'kvartal axtar…', 'Quba Bağı — bütün kvartallar (8)', 1);
    await fill(p, '₼ *', '20', 1);
    await btn(p, 'Məsrəfi qeyd et');
    show('S1 toasts', await toasts(p));
    show('S1 drawer open', Boolean(await modal(p)));
    const row = p.locator('main tr.agri-row', { hasText: '30 ₼' }).filter({ hasText: 'bütün' }).first();
    show('S1 rows with bütün', await p.locator('main tr.agri-row', { hasText: 'bütün' }).allInnerTexts().then((r) => r.map((t) => t.replace(/\s+/g, ' '))));
    show('S1 first row', await row.innerText().then((t) => t.replace(/\s+/g, ' ')));
    await row.click();
    await p.waitForTimeout(500);
    show('S2 detail', (await modal(p))?.text);
    await p.context().close();
  }
} finally {
  await browser.close();
}
