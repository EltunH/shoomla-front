// Gate BG1a round 1, checker B: the warn (used row) delete of a loss reason and of a sort, reached through their readers
// (a reason typed in the tree-loss dialog, a sort typed in the planting drawer). Usage: node .../B-warn-app.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1300);
};
const dialogText = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1)?.innerText.split('\n').filter(Boolean) ?? null);
const dialog = (p) => p.locator('[role=dialog], [role=alertdialog]').last();
const item = (p, name) =>
  (phone ? p.locator('li') : p.locator('table tbody tr')).filter({ has: p.getByText(name, { exact: true }) }).first();
const deleteOf = async (p, name, pencil) => {
  if (phone) await item(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  else await (pencil === 'aria' ? p.getByRole('button', { name: `Redaktə et: ${name}` }) : item(p, name).locator('button[title="Redaktə et"]')).click();
  await wait(p, 600);
  await dialog(p).getByRole('button', { name: 'Sil' }).click();
  await wait(p, 1000);
  const text = await dialogText(p);
  await dialog(p).getByRole('button', { name: 'Sil' }).click();
  await wait(p, 1000);
  return { text, toasts: await toasts(p) };
};

try {
  const p = await openApp(browser, '/plantings', width);
  await wait(p, 1200);
  // A tree loss with a typed reason, Əkmələr › 1-ci kvartal › «İtki / köçür».
  const kv = p.getByRole('button', { name: '1-ci kvartal' }).first();
  if (await kv.count()) {
    await kv.click();
    await wait(p, 800);
  }
  const btn = p.getByRole('button', { name: 'İtki / köçür' }).first();
  if (!(await btn.isVisible().catch(() => false))) {
    await p.getByRole('button', { name: /Fuji/ }).first().click();
    await wait(p, 500);
  }
  await btn.click();
  await wait(p, 700);
  const m = p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  await m.getByLabel(/İtən ağac sayı/).fill('1');
  await m.getByLabel('Səbəb', { exact: true }).selectOption({ label: '+ Başqa səbəb…' });
  await wait(p, 300);
  await m.getByPlaceholder(/Səbəbi yazın/).fill('Su basması test');
  await m.getByRole('button', { name: 'İtkini qeyd et' }).click();
  await wait(p, 1200);
  show('loss saved', { open: await m.count(), toasts: await toasts(p) });
  await go(p, '/registry/losses');
  show('losses row', await item(p, 'Su basması test').innerText().catch(() => 'missing'));
  show('loss reason delete (warn)', await deleteOf(p, 'Su basması test'));

  // A planting with a typed sort, then its delete in Sortlar.
  await go(p, '/plantings');
  await p.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await wait(p, 1000);
  const d = p.getByRole('dialog', { name: 'Yeni əkmə' });
  await d.getByLabel(/^Kvartal/).first().click();
  await d.getByRole('option', { name: 'Alma bağı · 3-cü kvartal' }).click();
  await wait(p, 500);
  await d.getByLabel(/^Sort/).first().click();
  await d.getByRole('option', { name: 'Digər sort…' }).click();
  await d.getByPlaceholder('Sortun adını yazın — məs. Qırmızı Gala').fill('Aport test');
  await d.getByLabel('başlanğıc').first().fill('43');
  await d.getByLabel('son').first().fill('44');
  await d.getByLabel('ağac/cərgə').first().fill('5');
  await d.getByRole('button', { name: 'Əkməni yarat' }).click();
  await wait(p, 1500);
  show('planting saved', { toasts: await toasts(p), open: await d.count() });
  await go(p, '/registry/varieties');
  show('sort row', await item(p, 'Aport test').innerText().catch(() => 'missing'));
  show('sort delete (warn)', await deleteOf(p, 'Aport test', 'aria'));
  show('sort row after delete', await item(p, 'Aport test').innerText().catch(() => 'missing'));
  await go(p, '/plantings');
  show('plantings still name it', await p.getByText('Aport test').count());
} finally {
  await browser.close();
}
