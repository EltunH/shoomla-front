// Group RC slices RC1 / RC2, app side today (MSW mock, before the build): the Registry sub-nav and the phone «Bölmə»
// select, what /registry/units and /registry/losses show, and the readers of the two catalogues: the tara type form
// unit options (Materiallar › Tara › «Tara növü») and the tree-loss dialog reasons (Əkmələr › Alma · 1-ci kvartal ›
// Fuji › «İtki / köçür»). Read only.
// Usage: node scripts/parity/s3-rc/rc1-app.mjs [width=1280] [email=sahib@shoomla.az]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const a = await openApp(browser, '/registry/customers', width, 900, email);
  await a.waitForTimeout(800);
  show('NAV url', a.url());
  if (width >= 768) {
    show('NAV sub-nav', await a.evaluate(() => { const n = document.querySelector('nav'); const links = [...(n?.querySelectorAll('a[href^="/registry/"]') ?? [])]; const head = links[0]?.parentElement?.querySelector('p'); return { head: head?.innerText, items: links.map((l) => l.innerText.trim()) }; }));
  } else {
    show('NAV select', await a.locator('#registry-section').evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`)).catch(() => null));
  }
  for (const seg of ['units', 'losses']) {
    await a.goto(`http://localhost:5173/registry/${seg}`); await a.waitForLoadState('networkidle'); await a.waitForTimeout(500);
    show(`ROUTE /registry/${seg}`, { url: a.url(), title: await a.locator('main h1').first().innerText().catch(() => null) });
  }
  if (width >= 768) {
    await a.goto('http://localhost:5173/materials'); await a.waitForLoadState('networkidle'); await a.waitForTimeout(500);
    await a.getByRole('tab', { name: 'Tara' }).or(a.getByRole('button', { name: 'Tara', exact: true })).first().click(); await a.waitForTimeout(600);
    const typeBtn = a.getByRole('button', { name: 'Tara növü' });
    if (await typeBtn.count()) {
      await typeBtn.first().click(); await a.waitForTimeout(1200);
      show('READER tara type unit options', await a.getByRole('dialog').locator('select').first().evaluate((s) => [...s.options].map((o) => o.text)).catch((e) => `err ${e.message.slice(0, 80)}`));
      await a.keyboard.press('Escape'); await a.waitForTimeout(300);
    } else show('READER tara type button', 'absent for this role');
    await a.goto('http://localhost:5173/plantings?parcel=f1k1'); await a.waitForLoadState('networkidle'); await a.waitForTimeout(800);
    const panel = a.locator('section[aria-label="Alma · 1-ci kvartal"]');
    if (await panel.count()) {
      await panel.locator('li > button').nth(1).click(); await a.waitForTimeout(300);
      const lossBtn = panel.getByRole('button', { name: 'İtki / köçür' });
      if (await lossBtn.count()) {
        await lossBtn.click(); await a.waitForTimeout(800);
        show('READER loss dialog reasons', await a.getByRole('dialog').locator('select').first().evaluate((s) => [...s.options].map((o) => o.text)));
      } else show('READER loss button', 'absent for this role');
    } else show('READER plantings panel', 'not found');
  }
} finally {
  await browser.close();
}
