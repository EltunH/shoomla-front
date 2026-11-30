// Phase OA slice OA9 (owner Q496 a, 2026-11-30): «dəst» is the ninth system unit (`systemKey: SET`, BR-74), read-only
// like the other system rows, named by its key in az («dəst») and en («Set» / «set»). Measured on http://localhost:5173
// (dev server: npx vite): Reyestr › Vahidlər as the Sahib (az, en) and the Viewer (az): the units read's SET row, the
// row texts after «Manat», the row's switch / pencil, the detail's delete button; Reyestr › Materiallar «Yeni material»
// unit options (Sahib, az and en); /v1 answers >= 400, console errors, page overflow.
// Usage: node scripts/parity/s3-bw/oa9-app.mjs [width] > scripts/parity/s3-bw/out/oa9-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const runs = [
  ['sahib@shoomla.az', 'az', 'dəst'],
  ['sahib@shoomla.az', 'en', 'Set'],
  ['baxis@shoomla.az', 'az', 'dəst'],
];
for (const [email, lang, label] of runs) {
  const page = await openApp(browser, '/registry/units', width, 900, email);
  const errors = [];
  const bad = [];
  let setRow = null;
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', async (r) => {
    if (!r.url().includes('/v1/')) return;
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
    if (/\/v1\/units\?/.test(r.url()) && r.ok()) {
      const json = await r.json().catch(() => null);
      setRow = json?.data?.find((row) => row.systemKey === 'SET') ?? setRow;
    }
  });
  await page.evaluate((language) => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language }, version: 1 }));
  }, lang);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  console.log(`== ${email} ${lang} @${width}`);
  show('SET row of GET /v1/units', setRow);
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('table tbody tr')]
      .filter((tr) => tr.offsetParent !== null)
      .map((tr) => [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.textContent.trim())),
  );
  show('rows (name, Tip, short)', rows);
  const row = page.locator('table tbody tr', { has: page.getByRole('button', { name: label, exact: true }) }).locator('visible=true').first();
  if (await row.count()) {
    show('row switch count', await row.getByRole('switch').count());
    show('row pencil count', await row.getByRole('button', { name: /Redaktə et|Edit/ }).count());
    await row.getByRole('button', { name: label, exact: true }).click();
  } else {
    // Phone: one card per row (li), its button named by the name and the short.
    const cards = await page.evaluate(() =>
      [...document.querySelectorAll('li')]
        .filter((li) => li.offsetParent !== null && li.querySelector('button'))
        .map((li) => ({
          text: li.textContent.replace(/\s+/g, ' ').trim(),
          switches: li.querySelectorAll('[role=switch]').length,
          buttons: li.querySelectorAll('button').length,
        })),
    );
    show('phone cards (text, switches, buttons)', cards);
    const card = page.locator('li', { hasText: new RegExp(`^${label}`) }).locator('visible=true').first();
    await card.getByRole('button').first().click();
  }
  const detail = page.getByRole('dialog', { name: label });
  await detail.waitFor();
  show('detail delete count', await detail.getByRole('button', { name: /^(Sil|Delete)$/ }).count());
  show('detail text', (await detail.innerText()).replace(/\s+/g, ' ').slice(0, 220));
  await page.keyboard.press('Escape');
  if (email.startsWith('sahib')) {
    await page.goto(`${new URL(page.url()).origin}/registry/materials`);
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: lang === 'az' ? 'Yeni material' : /New material/ }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor();
    await page.waitForTimeout(600);
    const options = await dialog.evaluate((d) => {
      const select = [...d.querySelectorAll('select')].find((s) =>
        [...s.options].some((o) => o.value === 'unit-set'),
      );
      return select ? [...select.options].map((o) => `${o.text}=${o.value}`) : null;
    });
    show('material form unit options', options);
    await page.keyboard.press('Escape');
  }
  show(
    'overflow',
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  );
  show('/v1 >= 400', [...new Set(bad)]);
  show('console errors', errors);
  await page.context().close();
}
await browser.close();
