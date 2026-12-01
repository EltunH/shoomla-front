// Gate BG1a round 1, checker C: «Bütün bağlar» on «Məhsullar» and «Əməliyyatlar» (view only, OQ-2 c / Q200 a /
// Q221 a / Q238 a): header «+», chips' pencil / × / «Yeni kateqoriya», switches, toggles, norm inputs, row actions,
// the detail buttons, the GET scope. Usage: node scripts/parity/gates/bg1a/C-allfarms-app.mjs [width] [email]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'teskilat@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/products', width, 900, email);
  const gets = []; const bad = []; const errors = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (/\/v1\/(products|product-categories|task-types)$/.test(u.pathname)) gets.push(`${r.method()} ${u.pathname}${u.search}`); });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && bad.push(`${r.status()} ${new URL(r.url()).pathname}`));
  page.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && errors.push(m.text().slice(0, 160)));
  const wait = (ms = 700) => page.waitForTimeout(ms);
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(1500);
  const state = () => page.evaluate(() => ({
    h1: document.querySelector('h1')?.innerText,
    sub: document.querySelector('h1')?.parentElement?.innerText.replace(/\n/g, ' / '),
    rows: [...document.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => {
      const i = td.querySelector('input'); return i ? `input[${i.value}]` : td.innerText.trim().replace(/\n/g, ' ');
    }).join(' | ')),
    cards: [...document.querySelectorAll('[aria-label="Siyahının qeydləri"] li')].map((li) => li.innerText.replace(/\n/g, ' · ')),
    switches: document.querySelectorAll('main [role=switch]').length,
    inputs: document.querySelectorAll('main table input').length,
    rowButtons: [...document.querySelectorAll('main table tbody button, [aria-label="Siyahının qeydləri"] button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()).filter((x) => !/^[A-ZƏÜÖÇŞĞİa-zəüöçşğı -]+$/.test(x) || /Redaktə|Sil|Tələb/.test(x)),
    chips: [...document.querySelectorAll('[role=group][aria-label="Kateqoriyalar"] button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()),
    primaryButtons: [...document.querySelectorAll('main button')].map((b) => b.innerText.trim()).filter((x) => /^Yeni/.test(x)),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  console.log(`== ${email} «Bütün bağlar» @${width}`);
  show('products', await state());
  show('products gets', gets.splice(0));
  // Detail of a merged row.
  const first = page.locator('table').getByRole('button', { name: 'Alma', exact: true });
  if (await first.count()) {
    await first.click(); await wait();
    show('products detail Alma', (await page.getByRole('dialog').last().innerText()).split('\n').filter(Boolean));
    await page.keyboard.press('Escape'); await wait(400);
  }
  await page.evaluate(() => { history.pushState({}, '', '/registry/tasks'); dispatchEvent(new PopStateEvent('popstate')); });
  await wait(1600);
  show('tasks', await state());
  show('tasks gets', gets.splice(0));
  const b = page.locator('table').getByRole('button', { name: 'Budama', exact: true });
  if (await b.count()) {
    await b.click(); await wait();
    show('tasks detail Budama', (await page.getByRole('dialog').last().innerText()).split('\n').filter(Boolean));
    await page.keyboard.press('Escape'); await wait(400);
  }
  show('/v1 >= 400', [...new Set(bad)]);
  show('console errors', errors);
} finally {
  await browser.close();
}
