// Phase OA slice OA10 (owner Q499 b, Q229 a, 2026-11-30): a system variety changed on this farm reads «baza qeydi ·
// yetişmə/saxlama override edilib» (P:9878) in the detail's «Mənbə», fed by the backend flag `overridesBase` (BR-75).
// Measured on http://localhost:5173 (dev server: npx vite), Reyestr › Sortlar: the Sahib's detail of Golden Delicious
// before and after the edit form changes its ripening, Fuji's detail, the rows' `overridesBase` in the read, the PATCH
// body; the Mühasib's detail after the change; the en text; /v1 answers >= 400, console errors, page overflow.
// Usage: node scripts/parity/s3-bw/oa10-app.mjs [width] > scripts/parity/s3-bw/out/oa10-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

function watch(page) {
  const seen = { errors: [], bad: [], bodies: [], flags: null };
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text()));
  page.on('request', (r) => {
    if (r.method() === 'PATCH' && /\/v1\/varieties\/[^/]+$/.test(new URL(r.url()).pathname)) seen.bodies.push(r.postData());
  });
  page.on('response', async (r) => {
    if (!r.url().includes('/v1/')) return;
    if (r.status() >= 400) seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
    if (/\/v1\/varieties\?/.test(r.url()) && r.ok()) {
      const json = await r.json().catch(() => null);
      if (json?.data?.length) seen.flags = Object.fromEntries(json.data.map((row) => [row.name, row.overridesBase]));
    }
  });
  return seen;
}
const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
/** The pencil of Golden Delicious: «{table}: Golden Delicious» in the table, the first card's «{card}» on a phone. */
const editGolden = (page, card, table) =>
  (width < 768
    ? page.getByRole('button', { name: card, exact: true })
    : page.getByRole('button', { name: `${table}: Golden Delicious` })
  )
    .first()
    .click();
/** Opens a sort's detail from its name, reads «Mənbə» (az «Mənbə», en «Source»), closes it. */
async function sourceOf(page, name) {
  // The name opens the detail: the table's name button at 1280, the card's name on a phone.
  await page.getByText(name, { exact: true }).filter({ visible: true }).first().click();
  const detail = page.getByRole('dialog', { name });
  await detail.waitFor();
  const text = await detail.evaluate((root) =>
    [...root.querySelectorAll('dl > div')].map((row) => [...row.children].map((part) => part.textContent)).find(([label]) => /^(Mənbə|Source)$/.test(label))?.[1] ?? null);
  const fits = await overflow(page);
  await page.keyboard.press('Escape');
  await detail.waitFor({ state: 'detached' });
  return { text, overflow: fits };
}

{
  const page = await openApp(browser, '/registry/varieties', width);
  const seen = watch(page);
  await page.waitForLoadState('networkidle');
  console.log(`== sahib@ az @${width}`);
  show('Golden Delicious before', await sourceOf(page, 'Golden Delicious'));
  show('Fuji', await sourceOf(page, 'Fuji'));
  await editGolden(page, 'Redaktə', 'Redaktə et');
  const form = page.getByRole('dialog');
  await form.waitFor();
  await form.getByLabel(/^Yetişmə/).selectOption({ label: 'Yay' });
  await form.getByRole('button', { name: 'Yadda saxla' }).click();
  await form.waitFor({ state: 'detached' });
  await page.waitForTimeout(800);
  show('Golden Delicious after the edit', await sourceOf(page, 'Golden Delicious'));
  show('read overridesBase (last list)', seen.flags);
  show('PATCH bodies', seen.bodies);
  show('overflow', await overflow(page));

  // The same page in English.
  await page.evaluate(() => {
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 }));
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
  console.log(`== sahib@ en @${width} (mock reloaded: the edit is gone, the seed values)`);
  show('Golden Delicious en before', await sourceOf(page, 'Golden Delicious'));
  await editGolden(page, 'Edit', 'Edit');
  const formEn = page.getByRole('dialog');
  await formEn.waitFor();
  await formEn.getByLabel(/^Ripening/).selectOption({ label: 'Late summer' });
  await formEn.getByRole('button', { name: 'Save' }).click();
  await formEn.waitFor({ state: 'detached' });
  await page.waitForTimeout(800);
  show('Golden Delicious en after the edit', await sourceOf(page, 'Golden Delicious'));
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
  await page.context().close();
}

{
  // A reader in its own browser (its own mock state: the Sahib's edit is not there; the reader's marker is a unit test).
  const page = await openApp(browser, '/registry/varieties', width, 900, 'muhasib@shoomla.az');
  const seen = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  console.log(`== muhasib@ az @${width}`);
  show('Golden Delicious', await sourceOf(page, 'Golden Delicious'));
  show('read overridesBase', seen.flags);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
  await page.context().close();
}
await browser.close();
