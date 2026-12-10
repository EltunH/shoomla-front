// G-6 probe: which field-work read returns rows of a farm the Aqronom no longer reads (role row f2 every module NONE).
import { api, chromium, go, newPage, signIn } from '../gates/upr/r1/lib.mjs';

const MODS = ['dashboard', 'orchards', 'plantings', 'fieldWork', 'materials', 'finance', 'agronomy', 'irrigation', 'machinery', 'registry', 'alerts', 'audit'];
const browser = await chromium.launch();
try {
  const { page } = await newPage(browser, 1280, 900, 'all');
  await signIn(page, 'sahib@shoomla.az');
  const roleRow = async (farm) => (await api(page, 'GET', `/roles?farmId=${farm}`)).body.data.find((r) => r.role === 'AGRONOMIST');
  for (const m of MODS) {
    const row = await roleRow('f2');
    if (row.modules[m] === 'NONE') continue;
    const r = await api(page, 'PUT', `/roles/AGRONOMIST/modules/${m}`, { farmId: 'f2', level: 'NONE', updatedAt: row.updatedAt });
    console.log('PUT', m, r.status, JSON.stringify(r.body).slice(0, 200));
  }
  console.log('f2 row after', JSON.stringify((await roleRow('f2')).modules));
  await page.getByRole('button', { name: 'Çıxış' }).first().click();
  await page.waitForTimeout(800);
  if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
  await page.getByLabel('E-poçt').fill('aqronom@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(2000);
  const me = (await api(page, 'GET', '/auth/me')).body?.data;
  console.log('me farms', me?.farms?.map((f) => f.id), 'perms', JSON.stringify(me?.permissions?.map((p) => [p.farmId, p.modules?.fieldWork ?? p.modules])));
  for (const path of ['/work-entries?farmId=all&limit=200', '/work-entries?limit=200', '/work-entries?farmId=f2&limit=5']) {
    const r = await api(page, 'GET', path);
    console.log(path, r.status, JSON.stringify([...new Set((r.body?.data ?? []).map((e) => e.farmId))]));
  }
  const urls = [];
  page.on('response', async (res) => {
    if (!/\/v1\//.test(res.url())) return;
    const body = await res.json().catch(() => null);
    const data = body?.data;
    const farms = Array.isArray(data) ? [...new Set(data.map((e) => e?.farmId).filter(Boolean))] : [];
    if (farms.includes('f2')) urls.push(`${res.status()} ${res.url().replace(/^.*\/v1/, '')} ${JSON.stringify(farms)}`);
  });
  await go(page, '/field-work');
  await page.waitForTimeout(2500);
  console.log('responses with f2 rows:', JSON.stringify(urls, null, 1));
  console.log('crashed', (await page.locator('body').innerText()).includes('Gözlənilməz xəta'));
} finally {
  await browser.close();
}
