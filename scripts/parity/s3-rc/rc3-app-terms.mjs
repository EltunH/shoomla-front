// Group RC, RC3 fix A2 (owner Q128): the product detail «{Term}» count and the blocked delete text carry the selected
// orchard's own term, no case ending after it. App side only (the prototype hard-codes «Kvartallar» / «kvartal/sortda»).
// Cases: Quba Bağı (Kvartal) and Şamaxı Bağı (Parsel) «Alma» detail; «Bütün bağlar» (teskilat@) «Alma» detail (base
// term); Sezon Bağı (Kvartal) «Gilas» blocked delete; Böyük Bağ (Parsel) has no used user product in the seed, so a
// product added there gets the backend's blocked impact through a worker override (the only constructed state).
// Usage: node scripts/parity/s3-rc/rc3-app-terms.mjs [width=1280]  (output saved as out/rc3-app-{width}-terms.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dlg = (p) => p.locator('[role="dialog"], [role="alertdialog"]').last();
const text = async (p) => (await dlg(p).innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
const box = (p) => dlg(p).evaluate((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}|hScroll ${document.documentElement.scrollWidth > window.innerWidth}`; });
const rowByName = (p, name) => p.locator('main table tbody tr').filter({ has: p.locator('td:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
const cardByName = (p, name) => p.locator('main ul[aria-label] > li').filter({ has: p.locator('span:first-child', { hasText: new RegExp(`^${esc(name)}$`) }) }).first();

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 800);
}
async function openProducts(email, farm) {
  const p = await openApp(browser, '/registry/customers', width, 900, email);
  await wait(p, 600);
  if (farm) await pickFarm(p, farm);
  if (phone) await p.locator('#registry-section').selectOption('products');
  else await p.locator('nav a[href="/registry/products"]').click();
  await wait(p, 700);
  return p;
}
async function detail(p, name) {
  if (!phone) await rowByName(p, name).locator('td').first().click();
  else await cardByName(p, name).locator('button').first().click();
  await wait(p, 900);
  return { box: await box(p), text: await text(p) };
}
async function blocked(p, name) {
  if (!phone) await rowByName(p, name).locator('button[title="Redaktə et"]').click();
  else await cardByName(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  await wait(p, 400);
  await dlg(p).getByRole('button', { name: 'Sil', exact: true }).click();
  await wait(p, 900);
  const sil = dlg(p).getByRole('button', { name: 'Sil', exact: true });
  return { box: await box(p), text: await text(p), silDisabled: await sil.isDisabled() };
}
/** The backend answers «used, blocked» for a product's delete impact (worker override, as gate-im `mswUse`). */
const blockedImpact = (p) => p.evaluate(async () => {
  const src = await (await fetch('/src/mocks/handlers/parties.ts')).text();
  const url = /from\s+["'](\/node_modules\/\.vite\/deps\/msw\.js[^"']*)["']/.exec(src)?.[1];
  const { http, HttpResponse } = await import(url);
  const main = await (await fetch('/src/main.tsx')).text();
  const browserUrl = /import\(["'](\/src\/mocks\/browser\.ts[^"']*)["']\)/.exec(main)?.[1];
  const { worker } = await import(browserUrl);
  worker.use(http.get('*/v1/products/:id/delete-impact', () => HttpResponse.json({ data: { linkedCount: 3, blocked: true } })));
});

try {
  for (const [email, farm, tag] of [['sahib@shoomla.az', null, 'Quba Bağı (Kvartal)'], ['sahib@shoomla.az', 'Şamaxı Bağı', 'Şamaxı Bağı (Parsel)'], ['teskilat@shoomla.az', null, 'Bütün bağlar']]) {
    const p = await openProducts(email, farm);
    show(`D «Alma» detail, ${tag}`, await detail(p, 'Alma'));
    await p.context().close();
  }
  {
    const p = await openProducts('sezon@shoomla.az', 'Sezon Bağı');
    show('B «Gilas» blocked, Sezon Bağı (Kvartal)', await blocked(p, 'Gilas'));
    await p.context().close();
  }
  {
    const p = await openProducts('sezon@shoomla.az', 'Böyük Bağ');
    await p.locator('main').getByRole('button', { name: 'Yeni məhsul', exact: true }).click(); await wait(p, 300);
    await dlg(p).getByLabel(/^Ad/).fill('Termin');
    await dlg(p).getByRole('button', { name: 'Əlavə et', exact: true }).click(); await wait(p, 900);
    await blockedImpact(p);
    show('B «Termin» blocked (override), Böyük Bağ (Parsel)', await blocked(p, 'Termin'));
    await p.context().close();
  }
} finally {
  await browser.close();
}
