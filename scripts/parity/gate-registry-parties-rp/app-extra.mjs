// Gate RP round 1, app extras: «Bütün bağlar» row order after parties created on two orchards in turn (the prototype
// lists in creation order, P:9789-9806), searches waited on their response, the outside click on the detail and the
// delete dialog (Escape measured in app-gate.mjs), and a rename in Quba seen from a cached «Bütün bağlar» list.
// Usage: node scripts/parity/gate-registry-parties-rp/app-extra.mjs [width]
import { chromium, log, openApp, settle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const dialogs = (p) => p.locator('[role="dialog"]').count();
const rows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main table tbody tr')].map((r) => r.cells[0]?.innerText.trim()));
const head = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').filter(Boolean).slice(0, 3));

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await settle(p);
  await p.locator('main table tbody tr').first().waitFor();
}
async function create(p, name) {
  await p.getByRole('button', { name: 'Yeni müştəri' }).click();
  await p.getByRole('dialog').waitFor();
  await p.getByRole('dialog').getByLabel(/^Ad/).fill(name);
  await p.getByRole('dialog').getByRole('button', { name: 'Əlavə et' }).click();
  await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  await settle(p);
}
async function search(p, q) {
  const box = p.locator('main').getByRole('searchbox').first();
  const resp = p.waitForResponse((r) => r.url().includes('/v1/parties?') && new URL(r.url()).searchParams.get('q') === q.trim());
  await box.fill(q);
  await resp;
  await settle(p);
  return { sub: (await head(p))[1], rows: await rows(p) };
}

try {
  const p = await openApp(browser, '/registry/customers', width);
  await p.locator('main table tbody tr').first().waitFor();
  await pickFarm(p, 'Şamaxı Bağı');
  await create(p, 'Gate Şamaxı Alıcı');
  await pickFarm(p, 'Quba Bağı');
  await create(p, 'Gate Quba Alıcı');
  await pickFarm(p, 'Bütün bağlar');
  log('A order after Şamaxı then Quba create', await rows(p));
  for (const q of ['test', 'şamaxı', 'Şamaxı', 'hərəkət', 'hüquqi', 'quba', '12 100', 'gate']) log(`A search «${q}»`, await search(p, q));
  await p.locator('main').getByRole('searchbox').first().fill('');
  await settle(p);
  // outside click on the detail
  await p.locator('main table tbody tr').first().getByRole('button').first().click();
  await p.getByRole('dialog').waitFor();
  await settle(p);
  await p.mouse.click(5, 5);
  await settle(p);
  log('A detail after outside click: dialogs', await dialogs(p));
  if (await dialogs(p)) await p.keyboard.press('Escape');
  // Quba: outside click on the delete dialog
  await pickFarm(p, 'Quba Bağı');
  await p.locator('main table tbody tr', { hasText: 'Gate Quba Alıcı' }).getByRole('button').first().click();
  await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
  await p.getByText('Silinsin?').waitFor();
  await settle(p);
  await p.mouse.click(5, 5);
  await settle(p);
  log('X delete dialog after outside click: dialogs', await dialogs(p));
  if (await dialogs(p)) await p.keyboard.press('Escape');
  await settle(p);
  // rename in Quba with «Bütün bağlar» cached (visited above), back within the stale time
  await p.getByRole('button', { name: 'Redaktə et: Gate Quba Alıcı' }).click();
  await p.getByRole('dialog').waitFor();
  await p.getByRole('dialog').getByLabel(/^Ad/).fill('Gate Quba Alıcı 2');
  await p.getByRole('dialog').getByRole('button', { name: /Yadda saxla/ }).click();
  await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  await settle(p);
  log('Quba rows after rename', await rows(p));
  await pickFarm(p, 'Bütün bağlar');
  log('A rows after Quba rename (cached list)', await rows(p));
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
