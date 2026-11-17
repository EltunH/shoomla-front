// IM3 materials «İmport» (`anb`, audit M-04) on the app (MSW mock): the header of «Materiallar & Anbar» per role,
// farm scope and tab, before the slice is built. Counterpart of anb-proto.mjs.
// Usage: node scripts/parity/s3-im/anb-app.mjs [width]   (dev server on :5173; read-only, nothing is saved)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const head = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && b.getBoundingClientRect().y < 220 && b.innerText.trim()).map((b) => { const r = b.getBoundingClientRect(); return [b.innerText.trim(), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), b.disabled, b.title]; }));

try {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'aqronom@shoomla.az', 'teskilat@shoomla.az']) {
    const p = await openApp(browser, '/materials', width, 900, email);
    await p.waitForTimeout(1200);
    const url = p.url();
    show(`A ${email} url`, url.replace('http://localhost:5173', ''));
    if (!/materials/.test(url)) { await p.context().close(); continue; }
    show(`A ${email} header Anbar`, await head(p));
    show(`A ${email} import text anywhere`, await p.getByText('İmport', { exact: true }).count());
    const tara = p.getByRole('button', { name: 'Tara', exact: true });
    if (await tara.count()) { await tara.first().click(); await p.waitForTimeout(600); show(`A ${email} header Tara`, await head(p)); }
    if (email === 'teskilat@shoomla.az') {
      await p.getByRole('button', { name: 'Anbar', exact: true }).first().click();
      await p.locator('header button').filter({ hasText: /Bağı|Bütün bağlar/ }).first().click();
      await p.getByText('Bütün bağlar', { exact: true }).last().click();
      await p.waitForTimeout(900);
      show('A teskilat Bütün bağlar header', await head(p));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
