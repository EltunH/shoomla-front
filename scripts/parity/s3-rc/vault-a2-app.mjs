// Vault fix A2 (R-25, 3.10-registry.md:73; owner Q249 a): a work line keeps the task name it was written with. As
// sahib@ on Şamaxı Bağı: renames the user task «Tor çəkmə» (2 completed lines) in «Reyestr › Əməliyyatlar» to
// «Tor çəkmə X», then moves inside the app (history push, no reload: a reload resets the MSW data) to «Sahə işləri»,
// clears the range and prints every journal line naming «Tor çəkmə», one line's detail title, and the registry row.
// Usage: node scripts/parity/s3-rc/vault-a2-app.mjs [width=1280]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const inApp = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

try {
  const p = await openApp(browser, '/registry/tasks', width, 900);
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
  const row = p.locator('main tbody tr').filter({ hasText: 'Tor çəkmə' }).first();
  await row.waitFor();
  await row.getByRole('button', { name: 'Redaktə et: Tor çəkmə' }).click();
  const form = p.getByRole('dialog', { name: 'Redaktə — əməliyyat növü' });
  await form.getByLabel(/^Ad/).fill('Tor çəkmə X');
  await form.getByRole('button', { name: 'Yadda saxla' }).click();
  await p.getByText('Tor çəkmə X yeniləndi').waitFor();
  show(
    'registry.rows',
    (await p.locator('main tbody tr td:first-child').allInnerTexts()).filter((v) => v.startsWith('Tor')),
  );

  await inApp(p, '/field-work');
  await p.getByRole('heading', { name: 'Sahə işləri jurnalı' }).waitFor();
  const clear = p.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(1200);
  // The journal is a table at every width (scrolling sideways on a phone).
  const lines = p.locator('main tbody tr');
  const texts = (await lines.allInnerTexts()).map((v) => v.replace(/\s+/g, ' ')).filter((v) => v.includes('Tor çəkmə'));
  show('journal.lines', texts.map((v) => v.slice(0, 120)));
  const doc = texts[0]?.match(/Sİ-\d+/)?.[0];
  show('journal.firstDoc', doc);
  if (doc) {
    await lines.filter({ hasText: doc }).first().getByRole('button', { name: new RegExp(doc) }).first().click();
    const dialog = p.getByRole('dialog', { name: new RegExp(doc) });
    await dialog.waitFor();
    show('detail.title', (await dialog.locator('h2').first().innerText()).replace(/\s+/g, ' '));
  }
  show('hScroll', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
} finally {
  await browser.close();
}
