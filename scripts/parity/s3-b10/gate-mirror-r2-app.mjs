// Gate S3 B10b round 2 on the app (MSW mock): the Anbar view state now in `useStockViewStore` (category card, machine
// card, state card filter, search). Every control that reads it across a farm switch («Bütün bağlar» too), a module
// round trip, a reload, a sign-out + sign-in as another user, and the export drawer's file query.
// Usage: node scripts/parity/s3-b10/gate-mirror-r2-app.mjs [width] [farm|trip|signout|export|expand]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'farm';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
const requests = [];
p.on('request', (r) => { if (/\/v1\/exports/.test(r.url())) requests.push(r.url().replace(/^.*\/v1/, '')); });
const ready = () => p.getByRole('button', { name: /^Texnika/ }).first().waitFor({ timeout: 10000 });
await ready();

const isPhone = width < 820; // app `md` = 820: below it the button opens the menu, above it collapses the sidebar
const openNav = async () => {
  if (!isPhone) return;
  await p.getByRole('button', { name: /menyu|Menu|naviq/i }).first().click().catch(() => {});
  await p.waitForTimeout(300);
};
const pickFarm = async (f) => {
  await p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(f, { exact: true }).last().click();
  await p.waitForTimeout(1000);
};
const card = (label) => p.getByRole('button', { name: new RegExp(`^${label}`) }).first();
const click = async (label) => { await card(label).click(); await p.waitForTimeout(400); };
const input = () => p.getByRole('textbox', { name: 'Materiallarda axtar' });

/** Everything on the Anbar tab that reads the moved state. */
const snap = () => p.evaluate(() => {
  const main = document.querySelector('main') ?? document.body;
  const pressed = [...main.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0].trim());
  const search = main.querySelector('input[aria-label="Materiallarda axtar"]');
  const buttons = [...main.querySelectorAll('button')].map((b) => b.innerText.trim());
  const groups = [...main.querySelectorAll('h2')].map((h) => {
    const head = h.closest('div')?.parentElement;
    const tail = head?.lastElementChild;
    return `${h.innerText}${tail && /qeyd$/.test(tail.innerText) ? ' [' + tail.innerText + ']' : ''}`;
  });
  const txt = main.innerText;
  return {
    pressed,
    search: search ? search.value : null,
    clear: buttons.filter((b) => b === 'Təmizlə').length,
    groups,
    banner: (txt.match(/\d+ material qeydinin alış qiyməti yoxdur/) ?? [null])[0],
    bulk: buttons.filter((b) => b === 'Toplu qiymət ver').length,
    transfer: buttons.filter((b) => b === 'Transfer').length,
    count: buttons.filter((b) => b === 'Sayım').length,
    orphanChips: (txt.match(/diqqət/g) ?? []).length,
    noMatch: /Axtarışa uyğun material tapılmadı/.test(txt),
    mirror: /Reyestrə güzgü/.test(txt),
    machineRows: [...main.querySelectorAll('section a')].map((a) => a.innerText.split('\n')[0]),
    strip: (txt.match(/Anbar dəyəri:\s*[^\n]*/) ?? [null])[0],
  };
});
/** Expand every row of «Sahədə işlək» and count the orphan pills (anbara qaytar / ziyan yaz). */
const pills = async () => {
  const toggles = p.locator('main button[aria-expanded="false"]');
  for (let i = 0, n = await toggles.count(); i < n; i++) await toggles.nth(0).click().catch(() => {});
  await p.waitForTimeout(300);
  return p.evaluate(() => {
    const b = [...document.querySelectorAll('main button')].map((x) => x.innerText.trim());
    return { returnPill: b.filter((x) => x === 'anbara qaytar').length, lossPill: b.filter((x) => x === 'ziyan yaz').length };
  });
};

if (mode === 'farm') {
  show('A0 Quba default', await snap());
  await click('İnventar');
  await click('Yararsız');
  await input().fill('a'); await p.waitForTimeout(400);
  show('A1 Quba İnventar + Yararsız + «a»', await snap());
  await pickFarm('Şamaxı Bağı');
  show('A2 → Şamaxı', await snap());
  await pickFarm('Bütün bağlar');
  show('A3 → Bütün bağlar', await snap());
  await pickFarm('Quba Bağı');
  show('A4 → Quba', await snap());
  await p.getByRole('button', { name: 'Təmizlə' }).first().click(); await p.waitForTimeout(300);
  show('A5 × Təmizlə', await snap());
  await click('Yararsız');
  await click('Anbarda');
  show('A6 Anbarda on', await snap());
  await pickFarm('Bütün bağlar');
  show('A7 Anbarda on, Bütün bağlar (no Transfer / Sayım)', await snap());
  await pickFarm('Quba Bağı');
  await click('Anbarda');
  await click('Sahədə işlək');
  show('A8 Sahədə işlək, Quba', await snap());
  show('A8 pills Quba', await pills());
  await pickFarm('Bütün bağlar');
  show('A9 Sahədə işlək, Bütün bağlar', await snap());
  show('A9 pills Bütün bağlar', await pills());
  await pickFarm('Şamaxı Bağı');
  show('A10 Sahədə işlək, Şamaxı', await snap());
  await click('Sahədə işlək');
  await input().fill('zzzz'); await p.waitForTimeout(300);
  await pickFarm('Quba Bağı');
  show('A11 «zzzz» kept on Quba', await snap());
  await input().fill('   '); await p.waitForTimeout(300);
  show('A12 spaces', await snap());
  await input().fill(''); await click('Ting');
  await pickFarm('Şamaxı Bağı');
  show('A13 Ting, Şamaxı', await snap());
  await click('Ting');
}

if (mode === 'trip') {
  await click('Gübrə-dərman');
  await click('Anbarda');
  await input().fill('b'); await p.waitForTimeout(300);
  show('T0 set', await snap());
  await openNav();
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click(); await p.waitForTimeout(700);
  await pickFarm('Şamaxı Bağı');
  await openNav();
  await p.getByRole('link', { name: /Materiallar/ }).first().click(); await ready(); await p.waitForTimeout(800);
  show('T1 after a trip with a farm switch outside', await snap());
  await p.reload(); await ready(); await p.waitForTimeout(800);
  show('T2 after reload', await snap());
  show('T2 farm', await p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().innerText());
  await click('Aqreqat');
  await p.goBack(); await p.waitForTimeout(500); await p.goForward(); await ready(); await p.waitForTimeout(600);
  show('T3 after back / forward', await snap());
}

if (mode === 'signout') {
  await click('Texnika');
  show('S0 Texnika on (sahib@)', await snap());
  await openNav();
  await p.getByRole('button', { name: 'Çıxış' }).first().click();
  await p.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  show('S1 after sign-out', new URL(p.url()).pathname);
  await p.getByLabel('E-poçt').fill('menecer@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  show('S2 landed', new URL(p.url()).pathname);
  if (!/materials/.test(p.url())) { await p.goto(p.url().replace(/\/[^/]*$/, '/materials')); }
  await ready(); await p.waitForTimeout(800);
  show('S3 menecer@ Anbar', await snap());
  // The other way: menecer sets İnventar + search, signs out, sahib signs in.
  await click('İnventar'); await input().fill('x'); await p.waitForTimeout(300);
  await openNav();
  await p.getByRole('button', { name: 'Çıxış' }).first().click();
  await p.getByLabel('E-poçt').waitFor({ timeout: 8000 });
  await p.getByLabel('E-poçt').fill('muhasib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  if (!/materials/.test(p.url())) { await p.goto(p.url().replace(/\/[^/]*$/, '/materials')); }
  await ready(); await p.waitForTimeout(800);
  show('S4 muhasib@ Anbar after menecer set İnventar + «x»', await snap());
}

if (mode === 'export') {
  await click('İnventar'); await click('Yararsız');
  await input().fill('a'); await p.waitForTimeout(300);
  for (const farm of ['Quba Bağı', 'Bütün bağlar', 'Şamaxı Bağı']) {
    await pickFarm(farm);
    requests.length = 0;
    await p.getByRole('button', { name: 'İxrac' }).first().click(); await p.waitForTimeout(900);
    const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await p.getByRole('button', { name: 'İxrac et' }).first().click();
    const file = await dl;
    await p.waitForTimeout(500);
    show(`E ${farm} requests`, requests);
    show(`E ${farm} file`, file && file.suggestedFilename());
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const open = await p.getByRole('button', { name: 'İxrac et' }).count();
    if (open) { await p.getByRole('button', { name: /Bağla|Ləğv/ }).first().click().catch(() => {}); await p.waitForTimeout(300); }
    show(`E ${farm} after close`, await snap());
  }
}

if (mode === 'expand') {
  // The prototype keeps `expandedMat` (page state, P:6970, P:10305) across a farm switch and a module round trip.
  const openRows = () => p.evaluate(() => [...document.querySelectorAll('main button[aria-expanded="true"]')].length);
  await click('Yararsız');
  await p.locator('main button[aria-expanded="false"]').first().click(); await p.waitForTimeout(300);
  show('X0 Yararsız, a row opened on Quba', await openRows());
  await pickFarm('Bütün bağlar');
  show('X1 → Bütün bağlar', await openRows());
  await pickFarm('Quba Bağı');
  show('X2 → Quba', await openRows());
  await p.locator('main button[aria-expanded="false"]').first().click(); await p.waitForTimeout(300);
  await openNav();
  await p.getByRole('link', { name: 'Sahə işləri' }).first().click(); await p.waitForTimeout(600);
  await openNav();
  await p.getByRole('link', { name: /Materiallar/ }).first().click(); await ready(); await p.waitForTimeout(800);
  show('X3 after a module round trip', await openRows());
}

show('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
